"""Recalculate a restricted worksheet in a disposable LibreOffice scratch workbook."""
import argparse
import hashlib
import io
import json
import math
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import zipfile

from defusedxml import ElementTree as ET
from openpyxl import Workbook, load_workbook
from openpyxl.formula import Tokenizer
from openpyxl.utils.cell import range_boundaries

LIMIT = 16 * 1024 * 1024
REF = re.compile(r'\$?[A-Z]{1,3}\$?[1-9][0-9]{0,3}(?::\$?[A-Z]{1,3}\$?[1-9][0-9]{0,3})?\Z', re.I)
S = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
FUNCS = {'SUM(', 'AVERAGE(', 'MIN(', 'MAX(', 'COUNT('}


def formula_ok(formula):
    if not isinstance(formula, str) or not formula.startswith('=') or len(formula) > 256:
        return False
    tokens = Tokenizer(formula).items
    if not tokens or len(tokens) > 100:
        return False
    for t in tokens:
        if t.type == 'OPERAND' and t.subtype == 'RANGE' and REF.fullmatch(t.value):
            a, b, c, d = range_boundaries(t.value)
            if not (1 <= a <= c <= 64 and 1 <= b <= d <= 1000):
                return False
        elif t.type == 'OPERAND' and t.subtype == 'NUMBER':
            if not math.isfinite(float(t.value)):
                return False
        elif t.type == 'FUNC' and t.subtype == 'OPEN' and t.value.upper() in FUNCS:
            pass
        elif t.type in {'FUNC', 'PAREN'} and t.subtype == 'CLOSE' and t.value == ')':
            pass
        elif t.type == 'PAREN' and t.subtype == 'OPEN' and t.value == '(':
            pass
        elif t.type == 'SEP' and t.subtype == 'ARG' and t.value == ',':
            pass
        elif t.type == 'OPERATOR-INFIX' and t.value in {'+', '-', '*', '/', '^'}:
            pass
        elif t.type == 'OPERATOR-PREFIX' and t.value in {'+', '-'}:
            pass
        elif t.type == 'OPERATOR-POSTFIX' and t.value == '%':
            pass
        elif t.type == 'WHITE-SPACE':
            pass
        else:
            return False
    return True


def source_bytes(path):
    p = Path(path)
    if p.suffix.lower() != '.xlsx' or p.is_symlink() or not p.is_file() or p.stat().st_size > LIMIT:
        raise ValueError('expected local trusted XLSX <=16 MiB')
    with p.open('rb') as f:
        data = f.read(LIMIT + 1)
    if len(data) > LIMIT:
        raise ValueError('input too large')
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        infos = z.infolist()
        names = [i.filename for i in infos]
        if len(infos) > 1024 or len(names) != len(set(names)) or sum(i.file_size for i in infos) > 64*1024*1024 or any(i.flag_bits & 1 or i.file_size > LIMIT for i in infos):
            raise ValueError('unsupported package limits')
        if any(n.lower().startswith(('_xmlsignatures/', 'xl/externallinks/', 'xl/embeddings/', 'xl/activex/')) or n.lower().endswith('vbaproject.bin') for n in names):
            raise ValueError('external, active or signed package unsupported')
        for n in names:
            if n.endswith(('.xml', '.rels')):
                root = ET.fromstring(z.read(n), forbid_dtd=True, forbid_entities=True, forbid_external=True)
                if n.endswith('.rels') and any(e.get('TargetMode','').lower() == 'external' for e in root.iter()):
                    raise ValueError('external relationship unsupported')
                if n.startswith('xl/worksheets/') and root.tag == S+'worksheet':
                    for cell in root.iter(S+'c'):
                        addr = cell.get('r','')
                        if not REF.fullmatch(addr) or ':' in addr:
                            raise ValueError('invalid cell coordinate')
                        a,b,_,_ = range_boundaries(addr)
                        if not (1 <= a <= 64 and 1 <= b <= 1000):
                            raise ValueError('worksheet bounds exceeded')
    return data


def recalculate(path, sheet, engine):
    engine = Path(engine)
    if not engine.is_absolute() or not engine.is_file():
        raise ValueError('explicit approved absolute engine executable required')
    data = source_bytes(path)
    src = load_workbook(io.BytesIO(data), read_only=False, data_only=False, keep_links=False)
    scratch = Workbook()
    dst = scratch.active
    formulas = {}
    values = {}
    try:
        ws = src[sheet]
        if ws.max_row > 1000 or ws.max_column > 64 or ws.merged_cells.ranges or ws.protection.sheet or ws.tables:
            raise ValueError('unsupported sheet shape, merged cells, protection or tables')
        for row in ws.iter_rows():
            for c in row:
                v = c.value
                if v is None:
                    continue
                if c.data_type == 'f':
                    if not formula_ok(v) or len(formulas) >= 500:
                        raise ValueError('unsupported formula or formula count')
                    formulas[c.coordinate] = v
                    dst[c.coordinate] = v
                elif c.data_type == 'n' and type(v) in {int, float} and math.isfinite(v) and abs(v) <= 10**12:
                    values[c.coordinate] = v
                    dst[c.coordinate] = v
                elif c.data_type == 's' and isinstance(v, str) and len(v) <= 2000 and not any(ord(ch)<32 for ch in v):
                    values[c.coordinate] = v
                    dst[c.coordinate] = v
                    dst[c.coordinate].data_type = 's'
                else:
                    raise ValueError('unsupported cell type')
        if not formulas:
            raise ValueError('no supported formulas')
        with tempfile.TemporaryDirectory(prefix='suite-calc-') as temp:
            root = Path(temp)
            inp, out = root/'input', root/'output'
            inp.mkdir(); out.mkdir()
            book = inp/'scratch.xlsx'
            scratch.save(book)
            ver = subprocess.run([str(engine), '--version'], capture_output=True, text=True, timeout=15, check=True).stdout.strip()
            if not ver.startswith('LibreOffice'):
                raise ValueError('expected LibreOffice engine')
            cmd = [str(engine), '-env:UserInstallation='+(root/'profile').as_uri(), '--headless', '--convert-to', 'xlsx:Calc MS Excel 2007 XML', '--outdir', str(out), str(book)]
            run = subprocess.run(cmd, capture_output=True, timeout=45, check=False)
            result = out/book.name
            if run.returncode != 0 or not result.is_file():
                raise ValueError('calculation output absent or engine failed')
            fw = load_workbook(result, data_only=False)
            cw = load_workbook(result, data_only=True)
            try:
                if any(fw.active[a].value != v for a,v in formulas.items()) or any(fw.active[a].value != v for a,v in values.items()):
                    raise ValueError('scratch roundtrip changed source cells')
                checks = []
                for a in sorted(formulas):
                    c = cw.active[a]
                    ok = c.data_type == 'n' and type(c.value) in {int,float} and math.isfinite(c.value)
                    checks.append({'cell':a, 'value':c.value if ok else None, 'status':'NUMERIC_RESULT' if ok else 'ERROR_OR_UNSUPPORTED_RESULT'})
                return {'input_sha256':hashlib.sha256(data).hexdigest(), 'engine':ver, 'engine_exit':run.returncode, 'sheet':sheet, 'formula_results':checks, 'status':'SCRATCH_RECALC_PASS' if all(x['status']=='NUMERIC_RESULT' for x in checks) else 'SCRATCH_RECALC_FAIL', 'original_workbook_recalculation':'NOT_RUN', 'layout_verification':'NOT_RUN'}
            finally:
                fw.close(); cw.close()
    finally:
        src.close(); scratch.close()


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('file'); p.add_argument('--sheet', required=True); p.add_argument('--engine', required=True)
    a = p.parse_args()
    try:
        r = recalculate(a.file, a.sheet, a.engine)
        print(json.dumps(r, ensure_ascii=False, indent=2))
        return 0 if r['status']=='SCRATCH_RECALC_PASS' else 2
    except Exception as e:
        print('Scratch calculation failed: '+type(e).__name__, file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
