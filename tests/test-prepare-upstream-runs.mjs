import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { prepare,normalizeConfig } from '../scripts/prepare-upstream-runs.mjs';

const config = () => ({case_id:'P01',source_commit:'a'.repeat(40),repeats:6,max_runs:18,
  conditions:{host:'synthetic',host_version:'1',surface:'cli',provider:'synthetic',model:'synthetic',model_version:'1',reasoning:'fixed',permissions:'fixed',tool_policy:'fixed',metric_definition:'fixed',max_turns:3},
  treatments:{baseline:'none',upstream:'pinned-upstream',suite:'pinned-suite'}});
const digest = b => createHash('sha256').update(b).digest('hex');
function setup(t) {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'suite-eval-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const fixture=path.join(root,'evals','upstream','fixtures','P01'), ws=path.join(fixture,'workspace');
  fs.mkdirSync(ws,{recursive:true});fs.writeFileSync(path.join(fixture,'TASK.md'),'synthetic task\n');
  for (const name of ['cart.mjs','cart.test.mjs','notes.txt']) fs.writeFileSync(path.join(ws,name),name+'\n');
  fs.mkdirSync(path.join(fixture,'grader'));fs.writeFileSync(path.join(fixture,'grader','grade.mjs'),'throw Error("must not run")');
  return {root,fixture,ws,out:path.join(root,'out')};
}
test('six permutations, each arm twice in each position',t=>{
  const {root,out}=setup(t), m=prepare(config(),out,root);
  assert.equal(m.runs.length,18);assert.equal(new Set(m.runs.map(r=>r.run_id)).size,18);
  const orders=[];for(let i=0;i<18;i+=3) orders.push(m.runs.slice(i,i+3).map(r=>r.arm));
  assert.equal(new Set(orders.map(x=>x.join(','))).size,6);
  for(let i=0;i<3;i++)for(const arm of ['baseline','upstream','suite'])assert.equal(orders.filter(o=>o[i]===arm).length,2);
});
test('first three repeats counterbalance positions',t=>{
  const {root,out}=setup(t),c=config();c.repeats=3;
  const m=prepare(c,out,root);for(let i=0;i<3;i++)assert.equal(new Set([m.runs[i].arm,m.runs[i+3].arm,m.runs[i+6].arm]).size,3);
});
test('reject over budget before writing',t=>{
  const {root,out}=setup(t),c=config();c.max_runs=17;
  assert.throws(()=>prepare(c,out,root),/budget/);assert.equal(fs.existsSync(out),false);
});
test('reject unsupported fixture',()=>assert.throws(()=>normalizeConfig({...config(),case_id:'P03'}),/fixture/));
test('reject invalid commit',()=>assert.throws(()=>normalizeConfig({...config(),source_commit:'main'}),/commit/));
test('reject unknown common condition field',()=>{const c=config();c.conditions.extra='x';assert.throws(()=>normalizeConfig(c),/conditions/);});
test('reject missing conditions',()=>{const c=config();delete c.conditions.model_version;assert.throws(()=>normalizeConfig(c),/conditions/);});
test('reject missing baseline isolation declaration',()=>{const c=config();c.treatments.baseline='suite';assert.throws(()=>normalizeConfig(c),/treatment/);});
test('reject identical arm labels',()=>{const c=config();c.treatments.upstream=c.treatments.suite;assert.throws(()=>normalizeConfig(c),/treatment/);});
test('copies match fixture hashes; modifying one never alters other copies or source',t=>{
  const {root,out,ws}=setup(t),m=prepare(config(),out,root);
  for(const r of m.runs){for(const [name,sha] of Object.entries(m.fixture.workspace))assert.equal(digest(fs.readFileSync(path.join(out,r.workspace,name))),sha);assert.equal(digest(fs.readFileSync(path.join(out,r.task))),m.fixture.task_sha256);}
  fs.writeFileSync(path.join(out,m.runs[0].workspace,'cart.mjs'),'changed');
  assert.equal(digest(fs.readFileSync(path.join(out,m.runs[1].workspace,'cart.mjs'))),m.fixture.workspace['cart.mjs']);
  assert.equal(digest(fs.readFileSync(path.join(ws,'cart.mjs'))),m.fixture.workspace['cart.mjs']);
});
test('grader not copied and not invoked; no model success claims',t=>{
  const {root,out}=setup(t),m=prepare(config(),out,root);
  for(const r of m.runs){assert.deepEqual(fs.readdirSync(path.join(out,r.workspace)).sort(),['cart.mjs','cart.test.mjs','notes.txt']);assert.equal(r.status,'NOT_RUN');}
  assert.equal(m.model_calls,0);assert.equal(m.grader_execution,'NOT_RUN');assert.equal(m.condition_verification,'DECLARED_ONLY');assert.equal(m.performance,'NOT_MEASURED');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out,'manifest.json'),'utf8')),m);
});
test('same conditions with reordered keys produce same id',t=>{
  const {root,out}=setup(t),c=config();const a=prepare(c,out,root);
  c.conditions=Object.fromEntries(Object.entries(c.conditions).reverse());
  assert.equal(prepare(c,path.join(root,'out2'),root).condition_id,a.condition_id);
});
test('changed model or fixture changes condition id',t=>{
  const {root,out,ws}=setup(t),c=config(),a=prepare(c,out,root);c.conditions.model='different';
  assert.notEqual(prepare(c,path.join(root,'out2'),root).condition_id,a.condition_id);c.conditions.model='synthetic';
  fs.writeFileSync(path.join(ws,'cart.mjs'),'changed');assert.notEqual(prepare(c,path.join(root,'out3'),root).condition_id,a.condition_id);
});
test('existing destination cannot be overwritten',t=>{
  const {root,out}=setup(t);fs.mkdirSync(out);fs.writeFileSync(path.join(out,'keep'),'original');
  assert.throws(()=>prepare(config(),out,root));assert.equal(fs.readFileSync(path.join(out,'keep'),'utf8'),'original');
});
test('missing source fails before output creation',t=>{
  const {root,out,ws}=setup(t);fs.unlinkSync(path.join(ws,'notes.txt'));
  assert.throws(()=>prepare(config(),out,root));assert.equal(fs.existsSync(out),false);
});
test('symlink fixture rejected before output creation',{skip:process.platform==='win32'},t=>{
  const {root,out,ws}=setup(t);fs.unlinkSync(path.join(ws,'notes.txt'));fs.symlinkSync(path.join(ws,'cart.mjs'),path.join(ws,'notes.txt'));
  assert.throws(()=>prepare(config(),out,root),/symlink/);assert.equal(fs.existsSync(out),false);
});
test('oversize fixture rejected',t=>{
  const {root,out,ws}=setup(t);fs.writeFileSync(path.join(ws,'notes.txt'),Buffer.alloc(1024*1024+1));
  assert.throws(()=>prepare(config(),out,root),/bounded/);assert.equal(fs.existsSync(out),false);
});
