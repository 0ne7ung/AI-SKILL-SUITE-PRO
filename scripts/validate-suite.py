#!/usr/bin/env python3
"""Offline suite validation. Requires PyYAML and jsonschema; never installs them."""
import argparse
import json
import re
import sys
from pathlib import Path

import yaml
from jsonschema import Draft202012Validator


class UniqueLoader(yaml.SafeLoader):
    pass


def unique_mapping(loader, node):
    result = {}
    for key_node, value_node in node.value:
        key = loader.construct_object(key_node)
        if not isinstance(key, str) or key in result:
            raise ValueError('non-string or duplicate YAML key')
        result[key] = loader.construct_object(value_node)
    return result


UniqueLoader.add_constructor(yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, unique_mapping)
NAME = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*\Z')
LINK = re.compile(r'\]\(((?:references|scripts|assets)/[^)]+)\)')
SECTIONS = ('목적과 적용 범위', '시작 상태', '실행 절차', '실패·예외·중단', '완료 증거', '필요할 때 읽을 자료')
TEXT = {'type': 'string', 'minLength': 1, 'pattern': r'\S'}
CHECK = {'type': 'object', 'required': ['id', 'expectation', 'critical', 'method'], 'properties': {'id': TEXT, 'expectation': TEXT, 'critical': {'type': 'boolean'}, 'method': {'enum': ['evidence_review', 'deterministic_oracle']}}}
CASE = {'type': 'object', 'required': ['id', 'kind', 'prompt'], 'properties': {'id': TEXT, 'prompt': TEXT, 'kind': {'enum': ['positive', 'negative', 'boundary', 'behavior', 'transfer']}}, 'allOf': [
    {'if': {'properties': {'kind': {'enum': ['positive', 'negative', 'boundary']}}}, 'then': {'required': ['expected_activation', 'why', 'set'], 'properties': {'expected_activation': {'type': 'boolean'}, 'why': TEXT, 'set': {'enum': ['development', 'reserved']}}}},
    {'if': {'properties': {'kind': {'const': 'positive'}}}, 'then': {'properties': {'expected_activation': {'const': True}}}},
    {'if': {'properties': {'kind': {'const': 'negative'}}}, 'then': {'properties': {'expected_activation': {'const': False}}}},
    {'if': {'properties': {'kind': {'enum': ['behavior', 'transfer']}}}, 'then': {'required': ['fixture', 'checks'], 'properties': {'fixture': {'type': 'object'}, 'checks': {'type': 'array', 'minItems': 1, 'items': CHECK, 'contains': {'required': ['critical'], 'properties': {'critical': {'const': True}}}}}}}
]}
Draft202012Validator.check_schema(CASE)
CASE_VALIDATOR = Draft202012Validator(CASE)


def parse_skill(text, skill_id):
    parts = text.splitlines()
    if not parts or parts[0] != '---' or '---' not in parts[1:]:
        raise ValueError('missing frontmatter')
    end = parts.index('---', 1)
    meta = yaml.load('\n'.join(parts[1:end]), Loader=UniqueLoader)
    if not isinstance(meta, dict) or set(meta) - {'name', 'description', 'metadata'}:
        raise ValueError('unexpected frontmatter field (suite portable subset)')
    name, desc = meta.get('name'), meta.get('description')
    if not isinstance(name, str) or name != skill_id or len(name) > 64 or not NAME.fullmatch(name):
        raise ValueError('invalid skill name')
    if not isinstance(desc, str) or not desc.strip() or len(desc) > 1024:
        raise ValueError('invalid description')
    md = meta.get('metadata')
    if not isinstance(md, dict) or not all(isinstance(k, str) and isinstance(v, str) for k, v in md.items()) or not md.get('version', '').strip():
        raise ValueError('invalid metadata/version')
    return meta, '\n'.join(parts[end+1:]), len(parts)


def check_case(case):
    CASE_VALIDATOR.validate(case)
    if case['kind'] in ('behavior', 'transfer'):
        ids = [c['id'] for c in case['checks']]
        if len(set(ids)) != len(ids) or (case['kind'] == 'behavior' and len(ids) < 2):
            raise ValueError('duplicate or insufficient check IDs')


def safe_file(root, rel):
    if not isinstance(rel, str) or not re.fullmatch(r'[A-Za-z0-9_./-]+', rel) or any(p in ('', '.', '..') for p in rel.split('/')):
        raise ValueError('unsafe path: ' + str(rel))
    p = root
    for part in rel.split('/'):
        p = p / part
        if p.is_symlink():
            raise ValueError('symlink: ' + rel)
    if not p.is_file() or not p.resolve().is_relative_to(root.resolve()):
        raise ValueError('missing or outside path: ' + rel)
    return p


def unique_json(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError('duplicate JSON key: ' + key)
        result[key] = value
    return result


def read_json(root, rel):
    return json.loads(safe_file(root, rel).read_text(encoding='utf-8'), object_pairs_hook=unique_json)


def audit(root):
    manifest = read_json(root, 'architecture/SKILL_MANIFEST_V2.json')
    entries = manifest['skills']
    ids = [s['id'] for s in entries]
    if len(ids) != len(set(ids)) or not ids:
        raise ValueError('duplicate or empty skill manifest')
    actual = {p.parent.name for p in (root / 'skills').glob('*/SKILL.md')}
    if set(ids) != actual:
        raise ValueError('manifest/disk skills differ')
    result_schema = read_json(root, 'architecture/EVAL_RESULT_V2.schema.json')
    Draft202012Validator.check_schema(result_schema)
    if set(result_schema['properties']['skill_id']['enum']) != set(ids):
        raise ValueError('result schema skill IDs differ')
    for pack, members in manifest['packs'].items():
        if len(set(members)) != len(members) or not set(members) <= set(ids):
            raise ValueError('invalid pack: ' + pack)
    if set(manifest['packs']['full']) != set(ids):
        raise ValueError('full pack incomplete')
    lock = read_json(root, 'AI_SKILL_RESEARCH/SOURCE_LOCK.json')
    source_ids = {f['id'] for r in lock['repositories'] for f in r['files']}
    case_ids = set()
    refs = 0
    for s in entries:
        sid = s['id']
        if not set(s['source_ids']) <= source_ids:
            raise ValueError('unknown pinned source: ' + sid)
        entry = 'skills/' + sid + '/SKILL.md'
        if s['entry'] != entry:
            raise ValueError('manifest entry mismatch: ' + sid)
        meta, body, lines = parse_skill(safe_file(root, entry).read_text(encoding='utf-8'), sid)
        if meta['metadata']['version'] != s['draft_version'] or lines >= 500 or any('## ' + h not in body for h in SECTIONS):
            raise ValueError('version, length or section mismatch: ' + sid)
        links = set(LINK.findall(body))
        if not links:
            raise ValueError('no references: ' + sid)
        for link in links:
            safe_file(root, 'skills/' + sid + '/' + link)
        refs += len(links)
        if s.get('helper'):
            safe_file(root, 'skills/' + sid + '/scripts/' + s['helper'])
        data = read_json(root, 'evals/' + sid + '/cases.json')
        cases = data['cases']
        if data['skill_id'] != sid or data['status'] != 'NOT_RUN' or len(cases) != 8:
            raise ValueError('invalid case container: ' + sid)
        for k, n in {'positive': 3, 'negative': 2, 'boundary': 1, 'behavior': 2}.items():
            if sum(c['kind'] == k for c in cases) != n:
                raise ValueError('case count mismatch: ' + sid + ' ' + k)
        for c in cases:
            check_case(c)
            if c['id'] in case_ids:
                raise ValueError('duplicate global case: ' + c['id'])
            case_ids.add(c['id'])
    transfer = read_json(root, 'evals/universal/transfer-cases.json')
    for c in transfer['cases']:
        check_case(c)
        if c['kind'] != 'transfer' or c['skill_id'] not in ids or c['id'] in case_ids or c['status'] != 'NOT_RUN':
            raise ValueError('invalid transfer: ' + c['id'])
        case_ids.add(c['id'])
    routing = read_json(root, 'evals/universal/routing-cases.json')
    routing_ids = set()
    for c in routing['cases']:
        if not isinstance(c['id'], str) or not c['id'].strip() or c['id'] in routing_ids | case_ids or c['status'] != 'NOT_RUN' or not isinstance(c['prompt'], str) or not c['prompt'].strip():
            raise ValueError('invalid routing case')
        groups = [c[k] for k in ('primary_any_of', 'optional_support', 'avoid_unless_new_need')]
        combined = [v for group in groups for v in group]
        if any(not isinstance(g, list) for g in groups) or len(set(combined)) != len(combined) or not set(combined) <= set(ids):
            raise ValueError('invalid routing skill groups: ' + c['id'])
        routing_ids.add(c['id'])
    return {'skills': len(ids), 'cases': len(case_ids), 'routing_cases': len(routing_ids), 'reference_links': refs, 'result_schema': 'META_SCHEMA_PASS', 'model_execution': 'NOT_RUN'}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('root', type=Path)
    p.add_argument('--result', type=Path, help='also validate an individual result against the result schema')
    args = p.parse_args()
    try:
        out = audit(args.root.resolve())
        if args.result:
            schema = read_json(args.root.resolve(), 'architecture/EVAL_RESULT_V2.schema.json')
            Draft202012Validator(schema).validate(json.loads(args.result.read_text(encoding='utf-8'), object_pairs_hook=unique_json))
            out['result_shape'] = 'PASS'
        print(json.dumps(out, ensure_ascii=False, indent=2))
        return 0
    except Exception as e:
        print('FAIL: ' + str(e), file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
