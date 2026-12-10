"""Audit exact-key CSV left joins without exporting raw rows or expanding joins."""
import argparse
from collections import Counter
import csv
from decimal import Decimal, localcontext
import hashlib
import io
import json
from pathlib import Path
import re
import sys

LIMIT = 16*1024*1024
NUM = re.compile(r'-?[0-9]{1,18}(?:\.[0-9]{1,6})?\Z')


def load(path, key, measure, encoding, delimiter):
    p = Path(path)
    if p.is_symlink() or not p.is_file() or p.stat().st_size > LIMIT:
        raise ValueError('expected local regular file <=16 MiB')
    with p.open('rb') as f:
        data = f.read(LIMIT+1)
    if len(data)>LIMIT:
        raise ValueError('input too large')
    r = csv.reader(io.StringIO(data.decode(encoding), newline=''), delimiter=delimiter, strict=True)
    h = next(r, [])
    if not h or len(h)>512 or any(not x.strip() for x in h) or len(set(h))!=len(h) or key not in h or (measure is not None and (measure==key or measure not in h)):
        raise ValueError('invalid headers or columns')
    k = h.index(key); m = h.index(measure) if measure else None
    counts, totals = Counter(), {}
    rows = missing = invalid = 0
    total = Decimal(0)
    for row in r:
        rows+=1
        if rows>100000 or len(row)!=len(h):
            raise ValueError('row limit or inconsistent width')
        ident = row[k]
        val = Decimal(0)
        if m is not None:
            if not NUM.fullmatch(row[m]):
                invalid+=1
            else:
                val=Decimal(row[m]); total+=val
        if not ident.strip():
            missing+=1
            continue
        counts[ident]+=1
        totals[ident]=totals.get(ident,Decimal(0))+val
    return {'hash':hashlib.sha256(data).hexdigest(),'rows':rows,'missing':missing,'invalid':invalid,'counts':counts,'totals':totals,'total':total}


def audit(left, right, left_key, right_key, measure, relationship, encoding='utf-8-sig', delimiter=','):
    if relationship not in {'one-to-one','many-to-one','one-to-many'} or encoding not in {'utf-8','utf-8-sig','cp949'} or delimiter not in {',',';','\t'}:
        raise ValueError('unsupported join contract')
    with localcontext() as ctx:
        ctx.prec=50
        l=load(left,left_key,measure,encoding,delimiter); r=load(right,right_key,None,encoding,delimiter)
        lc,rc=l['counts'],r['counts']
        ld=sum(n-1 for n in lc.values()); rd=sum(n-1 for n in rc.values())
        failures=[]
        if not l['rows'] or not r['rows']: failures.append('EMPTY_INPUT')
        if l['missing'] or r['missing']: failures.append('MISSING_KEYS')
        if l['invalid']: failures.append('INVALID_MEASURE')
        if relationship in {'one-to-one','one-to-many'} and ld: failures.append('LEFT_NOT_UNIQUE')
        if relationship in {'one-to-one','many-to-one'} and rd: failures.append('RIGHT_NOT_UNIQUE')
        matched=sum(n for k,n in lc.items() if k in rc)
        unmatched=sum(n for k,n in lc.items() if k not in rc)
        right_only=sum(n for k,n in rc.items() if k not in lc)
        projected=None; joined=None; delta=None; expanded_keys=None
        if not failures:
            projected=sum(n*max(rc.get(k,0),1) for k,n in lc.items())
            joined=sum((l['totals'][k]*max(rc.get(k,0),1) for k in lc),Decimal(0))
            delta=joined-l['total']
            expanded_keys=sum(rc.get(k,0)>1 for k in lc)
        status='BLOCKED' if failures else 'REVIEW_REQUIRED' if unmatched or right_only or projected!=l['rows'] or delta!=0 else 'CHECKS_PASS'
        return {'left_sha256':l['hash'],'right_sha256':r['hash'],'relationship':relationship,'left_rows':l['rows'],'right_rows':r['rows'],'left_missing_keys':l['missing'],'right_missing_keys':r['missing'],'left_duplicate_rows':ld,'right_duplicate_rows':rd,'invalid_measure_rows':l['invalid'],'matched_left_rows':matched,'unmatched_left_rows':unmatched,'unmatched_right_rows':right_only,'projected_left_join_rows':projected,'expanded_left_keys':expanded_keys,'left_measure_sum':str(l['total']) if not l['invalid'] else None,'projected_join_measure_sum':str(joined) if joined is not None else None,'measure_delta':str(delta) if delta is not None else None,'failures':failures,'status':status,'join_materialized':False,'key_policy':'exact text; blank keys block join'}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('left');p.add_argument('right')
    for arg in ('left-key','right-key','measure','relationship'):p.add_argument('--'+arg,required=True)
    p.add_argument('--encoding',default='utf-8-sig');p.add_argument('--delimiter',choices=['comma','tab','semicolon'],default='comma')
    a=p.parse_args()
    try:
        r=audit(a.left,a.right,a.left_key,a.right_key,a.measure,a.relationship,a.encoding,{'comma':',','tab':'\t','semicolon':';'}[a.delimiter])
        print(json.dumps(r,indent=2));return 0 if r['status']=='CHECKS_PASS' else 2
    except Exception as e:
        print('Join audit failed: '+type(e).__name__,file=sys.stderr);return 1


if __name__=='__main__':
    raise SystemExit(main())
