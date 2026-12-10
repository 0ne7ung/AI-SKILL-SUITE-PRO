import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { probeHosts } from '../scripts/probe-hosts.mjs';

const absent = () => { throw Object.assign(new Error('absent'), { code: 'ENOENT' }); };
const mock = (files, deny = []) => ({
  statSync: p => { if (deny.includes(p)) throw Object.assign(new Error('denied'), { code: 'EACCES' });
    if (!files.includes(p)) return absent(); return { isFile: () => true }; },
  accessSync: () => {}
});
const get = (r, host) => r.hosts.find(x => x.host === host);

test('empty PATH never searches cwd', () => assert.equal(probeHosts({ pathValue: '' }).scanned_directories, 0));
test('fixed five host entries', () => assert.equal(probeHosts({ pathValue: '' }).hosts.length, 5));
test('relative and duplicate POSIX entries', () => {
  const r = probeHosts({ platform: 'linux', pathValue: '/a:/a:.:relative:', io: mock([]) });
  assert.equal(r.scanned_directories, 1); assert.equal(r.skipped_entries, 3);
});
test('POSIX exact candidate', () => assert.equal(get(probeHosts({ platform: 'linux', pathValue: '/a', io: mock(['/a/codex']) }), 'codex').discovery, 'PATH_CANDIDATE'));
test('missing is not an installation verdict', () => assert.equal(get(probeHosts({ platform: 'linux', pathValue: '/a', io: mock([]) }), 'codex').discovery, 'NOT_FOUND_ON_SCANNED_PATH'));
test('denied is indeterminate', () => assert.equal(get(probeHosts({ platform: 'linux', pathValue: '/a', io: mock([], ['/a/codex']) }), 'codex').discovery, 'INDETERMINATE'));
test('Windows shim suffix and quoted path', () => {
  const r = probeHosts({ platform: 'win32', pathValue: '"C:\\Program Files\\bin";relative;\\\\server\\share', io: mock(['C:\\Program Files\\bin\\agy.cmd']) });
  assert.equal(get(r, 'antigravity').candidates, 1); assert.equal(r.skipped_entries, 2);
});
test('multiple candidates not conflated', () => assert.equal(get(probeHosts({ platform: 'linux', pathValue: '/a:/b', io: mock(['/a/omp','/b/omp']) }), 'omp').candidates, 2));
test('candidate does not prove version, login, capabilities or usage', () => {
  const r = probeHosts({ platform: 'linux', pathValue: '/a', io: mock(['/a/paseo']) });
  const h = get(r, 'paseo'); assert.equal(h.version, null);
  for (const key of ['authentication','native_skills','usage','compaction','handoff']) assert.equal(h[key], 'NOT_RUN');
  assert.equal(r.executed_commands, 0); assert.equal(r.model_calls, 0); assert.ok(!JSON.stringify(r).includes('/a'));
});
test('real temporary executable is not executed', { skip: process.platform === 'win32' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'host-probe-'));
  try {
    fs.writeFileSync(path.join(dir, 'codex'), '#!/bin/sh\nexit 97\n', { mode: 0o755 });
    fs.mkdirSync(path.join(dir, 'omp'));
    fs.writeFileSync(path.join(dir, 'agy'), 'not executable', { mode: 0o644 });
    const r = probeHosts({ pathValue: dir });
    assert.equal(get(r, 'codex').discovery, 'PATH_CANDIDATE'); assert.equal(get(r, 'omp').candidates, 0);
    assert.equal(get(r, 'antigravity').candidates, 0);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test('CLI JSON and argument rejection', () => {
  const script = fileURLToPath(new URL('../scripts/probe-hosts.mjs', import.meta.url));
  const ok = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(ok.status, 0); assert.equal(JSON.parse(ok.stdout).mode, 'PASSIVE_ONLY');
  assert.equal(spawnSync(process.execPath, [script, '--run']).status, 1);
});
