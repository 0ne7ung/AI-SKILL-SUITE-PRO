"""Local read-only DOCX/XLSX/PDF inventory; not a security scanner or renderer."""
import argparse
import hashlib
import json
from pathlib import Path
import sys
import zipfile

from defusedxml import ElementTree as ET

LIMIT = 32 * 1024 * 1024
EXPANDED = 96 * 1024 * 1024
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
S = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'


def read_local(path):
    path = Path(path)
    if path.is_symlink() or not path.is_file() or path.stat().st_size > LIMIT:
        raise ValueError('expected local regular file at most 32 MiB')
    with path.open('rb') as f:
        data = f.read(LIMIT + 1)
    if len(data) > LIMIT:
        raise ValueError('file too large')
    return data


def inspect_package(data, kind):
    from io import BytesIO
    with zipfile.ZipFile(BytesIO(data)) as z:
        infos = z.infolist()
        names = [i.filename for i in infos]
        if len(infos) > 2048 or len(set(names)) != len(names) or sum(i.file_size for i in infos) > EXPANDED:
            raise ValueError('package limits or duplicate entries')
        if any(i.flag_bits & 1 or i.file_size > LIMIT for i in infos):
            raise ValueError('encrypted or oversized package member')
        def xml(name):
            return ET.fromstring(z.read(name), forbid_dtd=True, forbid_entities=True, forbid_external=True)
        xml('[Content_Types].xml')
        common = {'package_members': len(names), 'signature_parts_present': any(n.lower().startswith('_xmlsignatures/') for n in names), 'macro_parts_present': any(n.lower().endswith('vbaproject.bin') for n in names)}
        if kind == 'docx':
            doc = xml('word/document.xml')
            if doc.tag != W + 'document':
                raise ValueError('unsupported Word namespace')
            body = doc.find(W + 'body')
            if body is None:
                raise ValueError('missing document body')
            return dict(common, body_top_level_paragraphs=len(body.findall(W+'p')), body_tables=sum(1 for _ in body.iter(W+'tbl')), body_sections=sum(1 for _ in body.iter(W+'sectPr')), header_parts=sum(n.startswith('word/header') and n.endswith('.xml') for n in names), footer_parts=sum(n.startswith('word/footer') and n.endswith('.xml') for n in names), body_revision_markers=sum(1 for e in body.iter() if e.tag in {W+'ins', W+'del', W+'moveFrom', W+'moveTo', W+'pPrChange', W+'rPrChange'}), visual_verification='NOT_RUN')
        wb = xml('xl/workbook.xml')
        if wb.tag != S + 'workbook':
            raise ValueError('unsupported workbook namespace')
        sheets = wb.find(S+'sheets')
        if sheets is None:
            raise ValueError('missing sheet list')
        parts = []
        for n in sorted(names):
            if not n.startswith('xl/worksheets/') or n.count('/') != 2 or not n.endswith('.xml'):
                continue
            root = xml(n)
            if root.tag != S+'worksheet':
                raise ValueError('unsupported worksheet namespace')
            formulas = missing = errors = stored = 0
            for cell in root.iter(S+'c'):
                if cell.find(S+'f') is not None:
                    formulas += 1
                    v = cell.find(S+'v')
                    if cell.get('t') == 'e':
                        errors += 1
                    elif v is None or v.text is None or v.text == '':
                        missing += 1
                    else:
                        stored += 1
            parts.append({'part': n, 'formulas': formulas, 'missing_or_empty_cache': missing, 'error_typed_cache': errors, 'stored_nonempty_cache': stored})
        return dict(common, workbook_sheet_entries=len(sheets.findall(S+'sheet')), worksheet_parts=parts, external_link_parts=any(n.startswith('xl/externalLinks/') for n in names), recalculation='NOT_RUN', cache_freshness='UNKNOWN', visual_verification='NOT_RUN')


def inspect_file(path):
    from io import BytesIO
    kind = Path(path).suffix.lower().lstrip('.')
    if kind not in {'docx', 'xlsx', 'pdf'}:
        raise ValueError('supported extensions: .docx .xlsx .pdf')
    data = read_local(path)
    if kind == 'pdf':
        from pypdf import PdfReader
        reader = PdfReader(BytesIO(data), strict=True)
        if reader.is_encrypted:
            raise ValueError('encrypted PDF unsupported')
        if len(reader.pages) > 200:
            raise ValueError('PDF page limit exceeded')
        pages = [{'page': i, 'extracted_text_characters': len((p.extract_text() or '').strip())} for i, p in enumerate(reader.pages, 1)]
        result = {'pages': pages, 'pages_without_extracted_text': sum(p['extracted_text_characters'] == 0 for p in pages), 'ocr': 'NOT_RUN', 'visual_verification': 'NOT_RUN'}
    else:
        result = inspect_package(data, kind)
    return {'format': kind, 'input_sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data), 'inventory': result, 'status': 'INVENTORY_ONLY'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file')
    args = parser.parse_args()
    try:
        print(json.dumps(inspect_file(args.file), ensure_ascii=False, indent=2))
        return 0
    except Exception as e:
        print('Inspection failed: ' + type(e).__name__, file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
