"""Offline CSV quality and success-ratio profile; never rewrites source rows."""
import argparse
import csv
from decimal import Decimal, localcontext, ROUND_HALF_EVEN
import hashlib
import io
import json
from pathlib import Path
import re
import sys

LIMIT = 16 * 1024 * 1024
NUMBER = re.compile(r'[0-9]{1,18}(?:\.[0-9]{1,6})?\Z')


def profile(path, key, numerator, denominator, encoding='utf-8-sig', delimiter=','):
    if len({key, numerator, denominator}) != 3:
        raise ValueError('key and ratio columns must be distinct')
    if encoding not in {'utf-8-sig', 'utf-8', 'cp949'} or delimiter not in {',', '\t', ';'}:
        raise ValueError('unsupported encoding or delimiter')
    path = Path(path)
    if path.is_symlink() or not path.is_file() or path.stat().st_size > LIMIT:
        raise ValueError('expected local regular file at most 16 MiB')
    with path.open('rb') as f:
        data = f.read(LIMIT + 1)
    if len(data) > LIMIT:
        raise ValueError('file too large')
    reader = csv.reader(io.StringIO(data.decode(encoding), newline=''), delimiter=delimiter, strict=True)
    headers = next(reader, [])
    if not headers or len(headers) > 512 or any(not h.strip() for h in headers) or len(set(headers)) != len(headers):
        raise ValueError('empty, duplicate or oversized headers')
    if not {key, numerator, denominator} <= set(headers):
        raise ValueError('required column absent')
    k, n, d = (headers.index(x) for x in (key, numerator, denominator))
    seen = set()
    rows = missing_keys = duplicate_keys = invalid_ratio_rows = 0
    blank_counts = [0]*len(headers)
    with localcontext() as ctx:
        ctx.prec = 50
        total_n = total_d = Decimal(0)
        for row in reader:
            rows += 1
            if rows > 100000 or len(row) != len(headers):
                raise ValueError('row limit or inconsistent column count')
            for j, value in enumerate(row):
                blank_counts[j] += int(not value.strip())
            ident = row[k]
            if not ident.strip():
                missing_keys += 1
            elif ident in seen:
                duplicate_keys += 1
            else:
                seen.add(ident)
            if not NUMBER.fullmatch(row[n]) or not NUMBER.fullmatch(row[d]):
                invalid_ratio_rows += 1
                continue
            nv, dv = Decimal(row[n]), Decimal(row[d])
            if nv > dv:
                invalid_ratio_rows += 1
                continue
            total_n += nv
            total_d += dv
        valid = rows > 0 and missing_keys == duplicate_keys == invalid_ratio_rows == 0 and total_d > 0
        ratio = str((total_n / total_d).quantize(Decimal('0.000000000001'), rounding=ROUND_HALF_EVEN)) if valid else None
        return {'input_sha256': hashlib.sha256(data).hexdigest(), 'rows': rows, 'columns': len(headers), 'blank_counts_by_column_index': blank_counts, 'missing_keys': missing_keys, 'duplicate_keys': duplicate_keys, 'invalid_ratio_rows': invalid_ratio_rows, 'valid_row_numerator_sum': str(total_n), 'valid_row_denominator_sum': str(total_d), 'overall_ratio_rounded_12dp': ratio, 'status': 'CHECKS_PASS' if valid else 'CHECKS_FAIL', 'key_policy': 'exact text; whitespace-only is missing', 'ratio_policy': '0 <= numerator <= denominator; sum numerator / sum denominator; no imputation'}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('file')
    for name in ('key', 'numerator', 'denominator'):
        p.add_argument('--' + name, required=True)
    p.add_argument('--encoding', default='utf-8-sig')
    p.add_argument('--delimiter', choices=['comma', 'tab', 'semicolon'], default='comma')
    a = p.parse_args()
    try:
        result = profile(a.file, a.key, a.numerator, a.denominator, a.encoding, {'comma': ',', 'tab': '\t', 'semicolon': ';'}[a.delimiter])
        print(json.dumps(result, indent=2))
        return 0 if result['status'] == 'CHECKS_PASS' else 2
    except Exception as e:
        print('CSV inspection failed: ' + type(e).__name__, file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
