// Offline preparation only. No model, grader, shell or network invocation.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ARMS = ['baseline', 'upstream', 'suite'];
const ORDERS = [[0,1,2],[1,2,0],[2,0,1],[0,2,1],[2,1,0],[1,0,2]];
const FIELDS = ['host','host_version','surface','provider','model','model_version','reasoning','permissions','tool_policy','metric_definition'];
const FIXTURES = { P01: ['cart.mjs','cart.test.mjs','notes.txt'], P02: ['checks.test.mjs'], P03: ['history.txt'] };
export function fixtureNames(id) {
  if (typeof id !== 'string' || !Object.hasOwn(FIXTURES,id)) throw Error('fixture not implemented');
  return [...FIXTURES[id]];
}
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const hash = value => createHash('sha256').update(value).digest('hex');
const exact = (x, keys) => x !== null && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x,k));
const label = x => typeof x === 'string' && x.trim() === x && x.length > 0 && x.length <= 256 && !/[\r\n\x00-\x1f]/.test(x);
const integer = (x, min, max) => Number.isSafeInteger(x) && x >= min && x <= max;

export function normalizeConfig(c) {
  if (!exact(c,['case_id','source_commit','repeats','max_runs','conditions','treatments'])) throw Error('unexpected config fields');
  fixtureNames(c.case_id);
  if (typeof c.source_commit !== 'string' || !/^[a-f0-9]{40}$/.test(c.source_commit)) throw Error('declared commit required');
  if (!integer(c.repeats,1,12) || !integer(c.max_runs,1,36) || c.repeats*3 > c.max_runs) throw Error('planned run budget exceeded or invalid');
  if (!exact(c.conditions,[...FIELDS,'max_turns']) || !FIELDS.every(k=>label(c.conditions[k])) || !integer(c.conditions.max_turns,1,100)) throw Error('explicit common conditions required');
  if (!exact(c.treatments,ARMS) || c.treatments.baseline !== 'none' || !ARMS.every(k=>label(c.treatments[k])) || new Set(ARMS.map(k=>c.treatments[k])).size !== 3) throw Error('distinct treatment labels required, baseline none');
  return {case_id:c.case_id,source_commit:c.source_commit,repeats:c.repeats,max_runs:c.max_runs,
    conditions:Object.fromEntries([...FIELDS,'max_turns'].map(k=>[k,c.conditions[k]])),
    treatments:Object.fromEntries(ARMS.map(k=>[k,c.treatments[k]]))};
}

// Trust the selected local fixture root, not arbitrary paths or concurrent writers.
function readBounded(root, parts) {
  let p = path.resolve(root);
  if (fs.lstatSync(p).isSymbolicLink()) throw Error('symlink fixture root');
  for (const name of parts) {
    p = path.join(p,name);
    if (fs.lstatSync(p).isSymbolicLink()) throw Error('symlink fixture entry');
  }
  const st = fs.lstatSync(p);
  if (!st.isFile() || st.size > 1024*1024) throw Error('fixture must be bounded regular file');
  const buf = fs.readFileSync(p);
  if (buf.length > 1024*1024) throw Error('fixture too large');
  return buf;
}

export function prepare(config, output, repoRoot=ROOT) {
  const c = normalizeConfig(config);
  const names = fixtureNames(c.case_id);
  const prefix = ['evals','upstream','fixtures',c.case_id];
  const task = readBounded(repoRoot,[...prefix,'TASK.md']);
  const files = names.map(name=>({name,bytes:readBounded(repoRoot,[...prefix,'workspace',name])}));
  const fixture = {task_sha256:hash(task),workspace:Object.fromEntries(files.map(f=>[f.name,hash(f.bytes)]))};
  const condition_id = hash(JSON.stringify({case_id:c.case_id,source_commit:c.source_commit,conditions:c.conditions,fixture}));
  const runs=[];
  for (let repeat=1; repeat<=c.repeats; repeat++) {
    for (const index of ORDERS[(repeat-1)%ORDERS.length]) {
      const arm=ARMS[index], run_id=`${c.case_id}-r${String(repeat).padStart(2,'0')}-${arm}`;
      runs.push({run_id,case_id:c.case_id,repeat,arm,condition_id,position:runs.length+1,treatment:c.treatments[arm],
        workspace:`${run_id}/workspace`,task:`${run_id}/TASK.md`,status:'NOT_RUN'});
    }
  }
  const manifest={schema_version:'1.0.0',mode:'PREPARATION_ONLY',config:c,fixture,condition_id,runs,
    model_calls:0,condition_verification:'DECLARED_ONLY',workspace_isolation:'SEPARATE_COPIES_NOT_SANDBOX',
    grader_execution:'NOT_RUN',skill_activation:'NOT_RUN',performance:'NOT_MEASURED'};
  // Output must be a fresh directory. No overwrite, no automatic deletion.
  fs.mkdirSync(output,{mode:0o700});
  for (const run of runs) {
    const base=path.join(output,run.run_id), ws=path.join(base,'workspace');
    fs.mkdirSync(base,{mode:0o700});fs.mkdirSync(ws,{mode:0o700});
    fs.writeFileSync(path.join(base,'TASK.md'),task,{flag:'wx',mode:0o600});
    for (const f of files) fs.writeFileSync(path.join(ws,f.name),f.bytes,{flag:'wx',mode:0o600});
  }
  fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx',mode:0o600});
  return manifest;
}

if (process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    if (process.argv.length!==4) throw Error('usage: node scripts/prepare-upstream-runs.mjs config.json new-output-dir');
    const configFile=process.argv[2], st=fs.lstatSync(configFile);
    if (!st.isFile() || st.size>64*1024) throw Error('bounded regular config required');
    const bytes=fs.readFileSync(configFile);
    if (bytes.length>64*1024) throw Error('config too large');
    const result=prepare(JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,'')),process.argv[3]);
    console.log(JSON.stringify({mode:result.mode,planned_runs:result.runs.length,model_calls:0,condition_id:result.condition_id}));
  } catch(e) {console.error(e.message);process.exitCode=1;}
}
