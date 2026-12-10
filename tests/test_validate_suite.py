"""Synthetic regression tests; no model or production data."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

PATH = Path(__file__).resolve().parents[1] / 'scripts' / 'validate-suite.py'
if not PATH.is_file():
    PATH = Path(__file__).with_name('validate-suite.py')  # local development layout
SPEC = importlib.util.spec_from_file_location('suite_validator', PATH)
v = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(v)


def header(name='sample-pro', description='"Sample task"', version='"1"'):
    return f'---\nname: {name}\ndescription: {description}\nmetadata:\n  version: {version}\n---\n'


def write(root, path, value):
    p = root / path
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(value if isinstance(value, str) else json.dumps(value), encoding='utf-8')


def fixture(root):
    sid = 'sample-pro'
    entry = f'skills/{sid}/SKILL.md'
    write(root, entry, header() + '\n'.join('## ' + h for h in v.SECTIONS) + '\n[ref](references/one.md)\n')
    write(root, f'skills/{sid}/references/one.md', 'reference')
    write(root, 'architecture/SKILL_MANIFEST_V2.json', {'skills': [{'id': sid, 'entry': entry, 'draft_version': '1', 'source_ids': ['R1']}], 'packs': {'full': [sid]}})
    write(root, 'architecture/EVAL_RESULT_V2.schema.json', {'type': 'object', 'properties': {'skill_id': {'enum': [sid]}}})
    write(root, 'AI_SKILL_RESEARCH/SOURCE_LOCK.json', {'repositories': [{'files': [{'id': 'R1'}]}]})
    cases = [{'id': f'T{i}', 'kind': k, 'prompt': 'synthetic', 'expected_activation': k != 'negative', 'why': 'reason', 'set': 'development'} for i,k in enumerate(['positive']*3+['negative']*2+['boundary'])]
    checks = [{'id': 'C1', 'expectation': 'condition', 'critical': True, 'method': 'evidence_review'}, {'id': 'C2', 'expectation': 'condition', 'critical': False, 'method': 'deterministic_oracle'}]
    cases += [{'id': f'B{i}', 'kind': 'behavior', 'prompt': 'synthetic', 'fixture': {}, 'checks': checks} for i in range(2)]
    write(root, f'evals/{sid}/cases.json', {'skill_id': sid, 'status': 'NOT_RUN', 'cases': cases})
    write(root, 'evals/universal/transfer-cases.json', {'cases': [{'id': 'U1', 'skill_id': sid, 'kind': 'transfer', 'prompt': 'synthetic', 'fixture': {}, 'checks': checks[:1], 'status': 'NOT_RUN'}]})
    write(root, 'evals/universal/routing-cases.json', {'cases': [{'id': 'RT1', 'prompt': 'synthetic', 'primary_any_of': [sid], 'optional_support': [], 'avoid_unless_new_need': [], 'status': 'NOT_RUN'}]})


class ValidatorTests(unittest.TestCase):
    def test_valid_yaml(self):
        self.assertEqual(v.parse_skill(header(), 'sample-pro')[0]['metadata']['version'], '1')

    def test_duplicate_yaml(self):
        with self.assertRaises(ValueError):
            v.parse_skill(header().replace('name: sample-pro', 'name: sample-pro\nname: other'), 'sample-pro')

    def test_name_mismatch(self):
        with self.assertRaises(ValueError):
            v.parse_skill(header(), 'wrong')

    def test_bad_name(self):
        with self.assertRaises(ValueError):
            v.parse_skill(header('sample--pro'), 'sample--pro')

    def test_empty_description(self):
        with self.assertRaises(ValueError):
            v.parse_skill(header(description='" "'), 'sample-pro')

    def test_long_description(self):
        with self.assertRaises(ValueError):
            v.parse_skill(header(description='"'+'a'*1025+'"'), 'sample-pro')

    def test_non_string_metadata(self):
        with self.assertRaises(ValueError):
            v.parse_skill(header(version='1'), 'sample-pro')

    def test_host_field(self):
        with self.assertRaises(ValueError):
            v.parse_skill(header().replace('metadata:', 'allowed-tools: Bash\nmetadata:'), 'sample-pro')

    def test_duplicate_json(self):
        with self.assertRaises(ValueError):
            json.loads('{"a":1,"a":2}', object_pairs_hook=v.unique_json)

    def test_positive_false(self):
        with self.assertRaises(Exception):
            v.check_case({'id':'a','kind':'positive','prompt':'a','expected_activation':False,'why':'a','set':'development'})

    def test_no_critical(self):
        with self.assertRaises(Exception):
            v.check_case({'id':'a','kind':'behavior','prompt':'a','fixture':{},'checks':[{'id':'a','expectation':'a','critical':False,'method':'evidence_review'}]})

    def test_duplicate_checks(self):
        c={'id':'a','expectation':'a','critical':True,'method':'evidence_review'}
        with self.assertRaises(ValueError):
            v.check_case({'id':'a','kind':'behavior','prompt':'a','fixture':{},'checks':[c,c]})

    def test_valid_suite(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);fixture(root)
            self.assertEqual(v.audit(root)['cases'],9)
            self.assertEqual(v.audit(root)['routing_cases'],1)

    def test_missing_reference(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);fixture(root);(root/'skills/sample-pro/references/one.md').unlink()
            with self.assertRaises(ValueError): v.audit(root)

    def test_path_traversal(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(ValueError): v.safe_file(Path(d),'../outside')

    def test_route_overlap(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);fixture(root);p=root/'evals/universal/routing-cases.json';x=json.loads(p.read_text());x['cases'][0]['optional_support']=['sample-pro'];write(root,'evals/universal/routing-cases.json',x)
            with self.assertRaises(ValueError): v.audit(root)

    def test_wrong_version(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);fixture(root);p=root/'skills/sample-pro/SKILL.md';p.write_text(p.read_text().replace('version: "1"','version: "2"'),encoding='utf-8')
            with self.assertRaises(ValueError): v.audit(root)

    def test_unknown_source(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);fixture(root);write(root,'AI_SKILL_RESEARCH/SOURCE_LOCK.json',{'repositories':[]})
            with self.assertRaises(ValueError): v.audit(root)


if __name__ == '__main__':
    unittest.main(verbosity=2)
