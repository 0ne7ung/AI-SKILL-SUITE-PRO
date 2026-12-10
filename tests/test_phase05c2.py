"""Synthetic real engine and join-contract regression tests."""
import importlib.util
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

from openpyxl import Workbook, load_workbook

ROOT=Path(__file__).resolve().parents[1]
CALC=ROOT/'skills/office-productivity-pro/scripts/recalculate-xlsx.py'
JOIN=ROOT/'skills/data-analytics-pro/scripts/audit-csv-join.py'


def load(name,path):
    spec=importlib.util.spec_from_file_location(name,path)
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);return mod


calc=load('calc',CALC);join=load('join',JOIN)
ENGINE=shutil.which('libreoffice') or shutil.which('soffice')


class Tools(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.root=Path(self.tmp.name)

    def book(self,formula='=SUM(A1:A2)',extra=None):
        p=self.root/'source.xlsx';w=Workbook();s=w.active;s['A1']=20;s['A2']=30;s['A3']=formula
        if extra: extra(w,s)
        w.save(p);w.close();return p

    def tables(self,left,right,encoding='utf-8'):
        a=self.root/'left.csv';b=self.root/'right.csv';a.write_bytes(left.encode(encoding));b.write_bytes(right.encode(encoding));return a,b

    def audit(self,left,right,relationship='many-to-one'):
        a,b=self.tables(left,right);before=(a.read_bytes(),b.read_bytes());r=join.audit(a,b,'id','id','amount',relationship);self.assertEqual(before,(a.read_bytes(),b.read_bytes()));return r

    def test_allowlist(self):
        for f in ['=SUM(A1:A2)','=AVERAGE($A$1,A2)','=A1*2','=MAX(A1,A2)','=A1%']:
            self.assertTrue(calc.formula_ok(f),f)

    def test_external_and_unsupported(self):
        for f in ['=WEBSERVICE("https://example.org")','=Other!A1','=[1]Sheet!A1','=INDIRECT("A1")','=RAND()','=A1001','=BM1','=SUM(A1:XFD1048576)','=NamedRange']:
            self.assertFalse(calc.formula_ok(f),f)

    def test_actual_recalc(self):
        self.assertIsNotNone(ENGINE,'LibreOffice required for engine regression')
        p=self.book(extra=lambda w,s:s.__setitem__('A4','=A3/2'));before=p.read_bytes()
        old=load_workbook(p,data_only=True);self.assertIsNone(old.active['A3'].value);old.close()
        r=calc.recalculate(p,'Sheet',ENGINE);self.assertEqual([x['value'] for x in r['formula_results']],[50,25]);self.assertEqual(r['status'],'SCRATCH_RECALC_PASS');self.assertEqual(r['original_workbook_recalculation'],'NOT_RUN');self.assertEqual(p.read_bytes(),before)

    def test_actual_error(self):
        self.assertIsNotNone(ENGINE)
        p=self.book('=1/0');r=calc.recalculate(p,'Sheet',ENGINE);self.assertEqual(r['status'],'SCRATCH_RECALC_FAIL');self.assertIsNone(r['formula_results'][0]['value'])

    def test_actual_cli(self):
        self.assertIsNotNone(ENGINE)
        p=self.book();r=subprocess.run([sys.executable,str(CALC),str(p),'--sheet','Sheet','--engine',ENGINE],capture_output=True,text=True);self.assertEqual(r.returncode,0,r.stderr);self.assertEqual(json.loads(r.stdout)['formula_results'][0]['value'],50)

    def test_engine_path(self):
        with self.assertRaises(ValueError):calc.recalculate(self.book(),'Sheet','libreoffice')

    def test_formula_rejected_before_engine(self):
        self.assertIsNotNone(ENGINE)
        with self.assertRaises(ValueError):calc.recalculate(self.book('=RAND()'),'Sheet',ENGINE)

    def test_protected_sheet(self):
        self.assertIsNotNone(ENGINE)
        with self.assertRaises(ValueError):calc.recalculate(self.book(extra=lambda w,s:setattr(s.protection,'sheet',True)),'Sheet',ENGINE)

    def test_external_relationship(self):
        self.assertIsNotNone(ENGINE)
        with self.assertRaises(ValueError):calc.recalculate(self.book(extra=lambda w,s:setattr(s['A1'],'hyperlink','https://example.org')),'Sheet',ENGINE)

    def test_bounded_cell(self):
        self.assertIsNotNone(ENGINE)
        with self.assertRaises(ValueError):calc.recalculate(self.book(extra=lambda w,s:s.__setitem__('A1001',1)),'Sheet',ENGINE)

    def test_join_many_to_one(self):
        r=self.audit('id,amount\n001,0.1\n001,0.2\n1,-0.1\n','id\n001\n1\n');self.assertEqual(r['status'],'CHECKS_PASS');self.assertEqual(r['projected_left_join_rows'],3);self.assertEqual(r['left_measure_sum'],'0.2');self.assertEqual(r['measure_delta'],'0.0')

    def test_join_duplicate_blocked(self):
        r=self.audit('id,amount\na,100\n','id\na\na\n');self.assertIn('RIGHT_NOT_UNIQUE',r['failures']);self.assertIsNone(r['projected_left_join_rows'])

    def test_join_one_to_many_inflates(self):
        r=self.audit('id,amount\na,100\nb,50\n','id\na\na\nb\n','one-to-many');self.assertEqual(r['projected_left_join_rows'],3);self.assertEqual(r['projected_join_measure_sum'],'250');self.assertEqual(r['measure_delta'],'100');self.assertEqual(r['status'],'REVIEW_REQUIRED')

    def test_join_unmatched(self):
        r=self.audit('id,amount\na,10\nb,20\n','id\na\nc\n');self.assertEqual((r['unmatched_left_rows'],r['unmatched_right_rows']),(1,1));self.assertEqual(r['status'],'REVIEW_REQUIRED')

    def test_join_missing(self):
        r=self.audit('id,amount\n ,10\n','id\n \n');self.assertIn('MISSING_KEYS',r['failures']);self.assertIsNone(r['measure_delta'])

    def test_join_invalid_measure(self):
        r=self.audit('id,amount\na,NaN\n','id\na\n');self.assertIn('INVALID_MEASURE',r['failures']);self.assertIsNone(r['left_measure_sum'])

    def test_join_left_unique(self):
        r=self.audit('id,amount\na,1\na,2\n','id\na\n','one-to-one');self.assertIn('LEFT_NOT_UNIQUE',r['failures'])

    def test_join_empty(self):
        self.assertIn('EMPTY_INPUT',self.audit('id,amount\n','id\na\n')['failures'])

    def test_join_bad_header(self):
        with self.assertRaises(ValueError):self.audit('id,id,amount\na,a,1\n','id\na\n')

    def test_join_korean(self):
        a,b=self.tables('품목;수량\n가;2.5\n','코드\n가\n','cp949');r=join.audit(a,b,'품목','코드','수량','one-to-one','cp949',';');self.assertEqual(r['status'],'CHECKS_PASS')

    def test_join_cli(self):
        a,b=self.tables('id,amount\na,10\n','id\na\na\n');r=subprocess.run([sys.executable,str(JOIN),str(a),str(b),'--left-key','id','--right-key','id','--measure','amount','--relationship','many-to-one'],capture_output=True,text=True);self.assertEqual(r.returncode,2);self.assertEqual(json.loads(r.stdout)['status'],'BLOCKED')


if __name__=='__main__':unittest.main(verbosity=2)
