import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const HOSTS = { codex: 'codex', omp: 'omp', antigravity: 'agy', copilot: 'copilot', paseo: 'paseo' };

// Passive candidate discovery only; never execute commands or inspect credentials.
export function probeHosts({ platform = process.platform, pathValue = process.env.PATH || '', io = fs } = {}) {
  const windows = platform === 'win32';
  const p = windows ? path.win32 : path.posix;
  const suffixes = windows ? ['.exe', '.cmd', '.bat', '.com'] : [''];
  const dirs = new Set();
  let skipped = 0;
  for (const entry of pathValue.split(windows ? ';' : ':')) {
    const dir = windows ? entry.replace(/^"(.*)"$/, '$1') : entry;
    // Exclude current-directory, relative, and Windows UNC/device paths.
    if (!dir || !(windows ? /^[A-Za-z]:[\\/]/.test(dir) : p.isAbsolute(dir))) { skipped++; continue; }
    dirs.add(p.normalize(dir));
  }
  const hosts = Object.entries(HOSTS).map(([host, command]) => {
    let candidates = 0, unreadable = 0;
    for (const dir of dirs) for (const suffix of suffixes) {
      try {
        const candidate = p.join(dir, command + suffix);
        if (!io.statSync(candidate).isFile()) continue;
        if (!windows) io.accessSync(candidate, fs.constants.X_OK);
        candidates++;
      } catch (error) {
        if (!['ENOENT', 'ENOTDIR'].includes(error.code)) unreadable++;
      }
    }
    return { host, command, candidates, unreadable,
      discovery: candidates ? 'PATH_CANDIDATE' : unreadable ? 'INDETERMINATE' : 'NOT_FOUND_ON_SCANNED_PATH',
      version: null, authentication: 'NOT_RUN', native_skills: 'NOT_RUN',
      usage: 'NOT_RUN', compaction: 'NOT_RUN', handoff: 'NOT_RUN' };
  });
  return { schema_version: '1.0.0', platform, scanned_directories: dirs.size, skipped_entries: skipped,
    mode: 'PASSIVE_ONLY', executed_commands: 0, model_calls: 0, hosts };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  if (process.argv.length !== 2) { console.error('Usage: node scripts/probe-hosts.mjs'); process.exitCode = 1; }
  else console.log(JSON.stringify(probeHosts(), null, 2));
}
