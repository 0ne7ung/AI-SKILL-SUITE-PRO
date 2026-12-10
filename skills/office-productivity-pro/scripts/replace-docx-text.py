"""Replace one complete plain Word text run in a new file; no broad find/replace."""
import argparse
from copy import copy
import hashlib
import io
import json
from pathlib import Path
import sys
import zipfile

from defusedxml import ElementTree as SafeET
from lxml import etree

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
XML_SPACE = '{http://www.w3.org/XML/1998/namespace}space'
LIMIT = 32 * 1024 * 1024
PART = 'word/document.xml'


def replace_text(source, output, old, new):
    source, output = Path(source), Path(output)
    if source.suffix.lower() != '.docx' or output.suffix.lower() != '.docx' or source.is_symlink() or not source.is_file() or output.exists() or output.is_symlink():
        raise ValueError('source must exist and output must be a new DOCX')
    if not all(isinstance(x, str) and x.strip() and len(x) <= 2000 and not any(ord(c) < 32 for c in x) for x in (old, new)) or old == new:
        raise ValueError('distinct single-line nonblank strings required')
    with source.open('rb') as f:
        data = f.read(LIMIT + 1)
    if len(data) > LIMIT:
        raise ValueError('file too large')
    out = io.BytesIO()
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        infos = z.infolist()
        names = [i.filename for i in infos]
        if len(infos) > 2048 or len(set(names)) != len(names) or sum(i.file_size for i in infos) > 96*1024*1024 or any(i.flag_bits & 1 or i.file_size > LIMIT for i in infos):
            raise ValueError('unsupported package limits or duplicate/encrypted entries')
        if any(n.lower().startswith('_xmlsignatures/') or n.lower().endswith('vbaproject.bin') for n in names):
            raise ValueError('signed or macro package unsupported')
        types = z.read('[Content_Types].xml')
        SafeET.fromstring(types, forbid_dtd=True, forbid_entities=True, forbid_external=True)
        if b'digital-signature' in types.lower() or b'macroenabled' in types.lower():
            raise ValueError('signed or macro package unsupported')
        if 'word/settings.xml' in names:
            settings = SafeET.fromstring(z.read('word/settings.xml'), forbid_dtd=True, forbid_entities=True, forbid_external=True)
            if any(e.tag in {W+'documentProtection', W+'trackRevisions'} for e in settings.iter()):
                raise ValueError('protected or tracked document unsupported')
        raw = z.read(PART)
        SafeET.fromstring(raw, forbid_dtd=True, forbid_entities=True, forbid_external=True)
        root = etree.fromstring(raw, parser=etree.XMLParser(resolve_entities=False, no_network=True, load_dtd=False))
        if root.tag != W+'document':
            raise ValueError('unsupported document namespace')
        if any(e.tag in {W+'ins', W+'del', W+'moveFrom', W+'moveTo', W+'pPrChange', W+'rPrChange'} for e in root.iter()):
            raise ValueError('existing tracked changes unsupported')
        hits = [e for e in root.iter(W+'t') if e.text == old]
        if len(hits) != 1:
            raise ValueError('exactly one complete matching text node required')
        target = hits[0]
        run = target.getparent()
        para = run.getparent()
        body = para.getparent()
        if run.tag != W+'r' or para.tag != W+'p' or body.tag != W+'body' or body.getparent() is not root or any(e.tag not in {W+'pPr', W+'r'} for e in para) or any(e.tag not in {W+'rPr', W+'t'} for r in para.findall(W+'r') for e in r) or len(run.findall(W+'t')) != 1:
            raise ValueError('only plain top-level paragraph runs supported')
        original = etree.tostring(root, method='c14n')
        prior_space = target.get(XML_SPACE)
        target.text = new
        if new != new.strip():
            target.set(XML_SPACE, 'preserve')
        changed = etree.tostring(root, encoding='UTF-8', xml_declaration=True, standalone=True)
        target.text = old
        if prior_space is None:
            target.attrib.pop(XML_SPACE, None)
        else:
            target.set(XML_SPACE, prior_space)
        if etree.tostring(root, method='c14n') != original:
            raise ValueError('unexpected XML change')
        with zipfile.ZipFile(out, 'w') as dst:
            dst.comment = z.comment
            for info in infos:
                dst.writestr(copy(info), changed if info.filename == PART else z.read(info.filename))
        candidate = out.getvalue()
        if len(candidate) > LIMIT:
            raise ValueError('output too large')
        with zipfile.ZipFile(io.BytesIO(candidate)) as check:
            if check.namelist() != names or any(check.read(n) != z.read(n) for n in names if n != PART) or check.read(PART) != changed:
                raise ValueError('package roundtrip mismatch')
    # Exclusive create: never overwrite a pre-existing target.
    with output.open('xb') as f:
        f.write(candidate)
    return {'source_sha256': hashlib.sha256(data).hexdigest(), 'output_sha256': hashlib.sha256(candidate).hexdigest(), 'changed_parts': [PART], 'other_member_bytes_match': True, 'status': 'EDIT_CREATED', 'visual_verification': 'NOT_RUN'}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('source')
    p.add_argument('output')
    p.add_argument('patch_json', help='local JSON object with old and new strings')
    a = p.parse_args()
    try:
        with open(a.patch_json, encoding='utf-8-sig') as f:
            patch = json.load(f)
        if not isinstance(patch, dict) or set(patch) != {'old', 'new'}:
            raise ValueError('patch must contain old and new')
        print(json.dumps(replace_text(a.source, a.output, patch['old'], patch['new']), indent=2))
        return 0
    except Exception as e:
        print('Edit failed: ' + type(e).__name__, file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
