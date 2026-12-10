"""Real synthetic Office packages and CSV inputs; no network or company data."""
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import zipfile

from docx import Document
from openpyxl import Workbook
from pypdf import PdfWriter
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[1]
OFFICE = ROOT/'skills/office-productivity-pro/scripts'
CSV = ROOT/'skills/data-analytics-pro/scripts/profile-csv.py'


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


inspect = load('office_inspector', OFFICE/'inspect-office.py')
edit = load('office_edit', OFFICE/'replace-docx-text.py')
profile = load('csv_profiler', CSV)


class Files(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.addCleanup(self.tmp.cleanup)

    def doc(self, duplicate=False):
        p = self.root/'source.docx'
        d = Document()
        para = d.add_paragraph()
        para.add_run('before ')
        para.add_run('target').bold = True
        if duplicate:
            d.add_paragraph('target')
        d.sections[0].header.paragraphs[0].text = 'header'
        d.add_table(1, 1).cell(0, 0).text = 'table'
        d.save(p)
        return p

    def csv(self, content, encoding='utf-8'):
        p = self.root/'data.csv'
        p.write_bytes(content.encode(encoding))
        return p

    def ratio(self, data, **kwargs):
        return profile.profile(self.csv(data), 'id', 'n', 'd', **kwargs)

    def test_docx_inventory(self):
        p = self.doc(); before = p.read_bytes()
        r = inspect.inspect_file(p)
        self.assertEqual(r['inventory']['body_tables'], 1)
        self.assertEqual(r['inventory']['header_parts'], 1)
        self.assertEqual(r['input_sha256'], hashlib.sha256(before).hexdigest())
        self.assertEqual(p.read_bytes(), before)

    def test_docx_edit(self):
        p = self.doc(); before = p.read_bytes(); out = self.root/'out.docx'
        r = edit.replace_text(p, out, 'target', 'changed')
        d = Document(out)
        self.assertEqual(d.paragraphs[0].text, 'before changed')
        self.assertTrue(d.paragraphs[0].runs[1].bold)
        self.assertEqual(d.sections[0].header.paragraphs[0].text, 'header')
        self.assertEqual(d.tables[0].cell(0, 0).text, 'table')
        self.assertEqual(p.read_bytes(), before)
        self.assertTrue(r['other_member_bytes_match'])
        with zipfile.ZipFile(p) as a, zipfile.ZipFile(out) as b:
            self.assertEqual([n for n in a.namelist() if a.read(n) != b.read(n)], ['word/document.xml'])

    def test_docx_duplicate(self):
        p = self.doc(duplicate=True)
        with self.assertRaises(ValueError): edit.replace_text(p, self.root/'out.docx', 'target', 'changed')
        self.assertFalse((self.root/'out.docx').exists())

    def test_docx_partial_rejected(self):
        with self.assertRaises(ValueError): edit.replace_text(self.doc(), self.root/'out.docx', 'targ', 'changed')

    def test_docx_no_overwrite(self):
        p = self.doc()
        with self.assertRaises(ValueError): edit.replace_text(p, p, 'target', 'changed')

    def test_docx_table_rejected(self):
        with self.assertRaises(ValueError): edit.replace_text(self.doc(), self.root/'out.docx', 'table', 'changed')

    def test_docx_protected(self):
        from docx.oxml import OxmlElement
        p = self.doc(); d = Document(p)
        d.settings.element.append(OxmlElement('w:documentProtection')); d.save(p)
        with self.assertRaises(ValueError): edit.replace_text(p, self.root/'out.docx', 'target', 'changed')

    def test_xlsx_formula_cache(self):
        p = self.root/'book.xlsx'; w = Workbook(); s = w.active
        s['A1'] = 20; s['A2'] = 30; s['A3'] = '=SUM(A1:A2)'; w.save(p)
        before = p.read_bytes(); r = inspect.inspect_file(p)['inventory']
        self.assertEqual(r['worksheet_parts'][0]['missing_or_empty_cache'], 1)
        self.assertEqual(r['recalculation'], 'NOT_RUN'); self.assertEqual(p.read_bytes(), before)

    def test_xlsx_stored_and_error_cache(self):
        p = self.root/'book.xlsx'; w = Workbook(); w.active['A1']='=1+1'; w.active['A2']='=1/0'; w.save(p)
        q = self.root/'cache.xlsx'
        from lxml import etree
        with zipfile.ZipFile(p) as src, zipfile.ZipFile(q,'w') as dst:
            for info in src.infolist():
                data=src.read(info.filename)
                if info.filename=='xl/worksheets/sheet1.xml':
                    root=etree.fromstring(data); cells=list(root.iter(inspect.S+'c'))
                    cells[0].find(inspect.S+'v').text='2'; cells[1].set('t','e'); cells[1].find(inspect.S+'v').text='#DIV/0!'
                    data=etree.tostring(root)
                dst.writestr(info,data)
        r=inspect.inspect_file(q)['inventory']; c=r['worksheet_parts'][0]
        self.assertEqual((c['formulas'],c['stored_nonempty_cache'],c['error_typed_cache']),(2,1,1))
        self.assertEqual(r['cache_freshness'],'UNKNOWN')

    def test_pdf_text(self):
        p=self.root/'test.pdf'; c=canvas.Canvas(str(p)); c.drawString(50,750,'Synthetic document'); c.showPage(); c.save()
        r=inspect.inspect_file(p)['inventory']; self.assertGreater(r['pages'][0]['extracted_text_characters'],0)
        self.assertEqual(r['visual_verification'],'NOT_RUN')

    def test_pdf_blank(self):
        p=self.root/'blank.pdf'; w=PdfWriter(); w.add_blank_page(200,200); w.write(p)
        r=inspect.inspect_file(p)['inventory']; self.assertEqual(r['pages_without_extracted_text'],1)
        self.assertEqual(r['ocr'],'NOT_RUN')

    def test_pdf_encrypted(self):
        p=self.root/'protected.pdf'; w=PdfWriter(); w.add_blank_page(200,200); w.encrypt('test-only'); w.write(p)
        with self.assertRaises(ValueError): inspect.inspect_file(p)

    def test_invalid_package(self):
        p=self.root/'bad.docx'; p.write_bytes(b'invalid')
        with self.assertRaises(zipfile.BadZipFile): inspect.inspect_file(p)

    def test_csv_exact(self):
        r=self.ratio('id,n,d\n001,0.1,0.2\n1,0.9,1.0\n')
        self.assertEqual(r['overall_ratio_rounded_12dp'],'0.833333333333'); self.assertEqual(r['duplicate_keys'],0)
        self.assertEqual(r['valid_row_numerator_sum'],'1.0')

    def test_csv_duplicate(self):
        r=self.ratio('id,n,d\na,1,2\na,1,2\n'); self.assertEqual(r['duplicate_keys'],1); self.assertIsNone(r['overall_ratio_rounded_12dp'])

    def test_csv_missing_key(self):
        r=self.ratio('id,n,d\n ,1,2\n'); self.assertEqual(r['missing_keys'],1); self.assertIsNone(r['overall_ratio_rounded_12dp'])

    def test_csv_invalid_value(self):
        r=self.ratio('id,n,d\na,NaN,2\nb,3,2\nc,,2\n'); self.assertEqual(r['invalid_ratio_rows'],3); self.assertIsNone(r['overall_ratio_rounded_12dp'])

    def test_csv_zero_denominator(self):
        self.assertIsNone(self.ratio('id,n,d\na,0,0\n')['overall_ratio_rounded_12dp'])

    def test_csv_bad_header(self):
        with self.assertRaises(ValueError): self.ratio('id,n,d,n\na,1,2,3\n')

    def test_csv_bad_row(self):
        with self.assertRaises(ValueError): self.ratio('id,n,d\na,1,2,3\n')

    def test_csv_korean_cp949(self):
        p=self.csv('식별자;성공;전체\n가;1;2\n','cp949')
        self.assertEqual(profile.profile(p,'식별자','성공','전체','cp949',';')['overall_ratio_rounded_12dp'],'0.500000000000')

    def test_csv_quoted(self):
        self.assertEqual(self.ratio('id,n,d\n"a,b",1,2\n')['rows'],1)

    def test_csv_cli(self):
        p=self.csv('id,n,d\na,1,2\na,1,2\n'); before=p.read_bytes()
        cmd=[sys.executable,str(CSV),str(p),'--key','id','--numerator','n','--denominator','d']
        r=subprocess.run(cmd,capture_output=True,text=True)
        self.assertEqual(r.returncode,2); self.assertEqual(json.loads(r.stdout)['status'],'CHECKS_FAIL'); self.assertEqual(p.read_bytes(),before)

    def test_office_cli(self):
        r=subprocess.run([sys.executable,str(OFFICE/'inspect-office.py'),str(self.doc())],capture_output=True,text=True)
        self.assertEqual(r.returncode,0); self.assertEqual(json.loads(r.stdout)['status'],'INVENTORY_ONLY')

    def test_edit_cli(self):
        p=self.doc(); patch=self.root/'patch.json'; patch.write_text(json.dumps({'old':'target','new':'changed'})); out=self.root/'out.docx'
        r=subprocess.run([sys.executable,str(OFFICE/'replace-docx-text.py'),str(p),str(out),str(patch)],capture_output=True,text=True)
        self.assertEqual(r.returncode,0); self.assertEqual(Document(out).paragraphs[0].text,'before changed')


if __name__=='__main__':
    unittest.main(verbosity=2)
