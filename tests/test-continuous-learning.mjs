import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {propose,decide,lookup,inspectLearning} from '../skills/documentation-pro/scripts/continuous-learning.mjs';
import {save,readJournal} from '../skills/documentation-pro/scripts/project-memory.mjs';
const script=fileURLToPath(new URL('../skills/documentation-pro/scripts/continuous-learning.mjs',import.meta.url));
const digest=b=>createHash('sha256').update(b).digest('hex');
function setup(t){const dir=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'learn-')),root=path.join(dir,'store');fs.mkdirSync(root);t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));let n=0;
 function make(over={},eover={}){const c={id:'lesson-1',key:'import-retry',scope:{revision:'r1',environment:'linux'},kind:'FAILURE',lesson:'재시도 전 중복 ID 증거 확인',supersedes:null,restores:null,...over};const e={data_class:'synthetic',project_id:'demo',key:c.key,scope:c.scope,result:{FAILURE:'FAIL',IMPROVEMENT:'PASS',CORRECTION:'USER_CORRECTION'}[c.kind],observation:'observed synthetic error',...eover};const b=JSON.stringify(e),file=path.join(dir,'evidence-'+(++n)+'.json');fs.writeFileSync(file,b);c.evidence_sha256=digest(b);return {c,file};}
 const p=(v,head='GENESIS',project='demo')=>propose(root,project,head,v.c,v.file);
 const d=(v,r,action='APPROVE',head=r.sha256)=>decide(root,'demo',head,{id:v.c.id,candidate_sha256:r.candidate_sha256,action,reviewer:'owner',reason:'reviewed synthetic evidence'},action==='APPROVE'?v.file:null);
 const q=(v,head,over={})=>lookup(root,'demo',head,{key:v.c.key,scope:v.c.scope,evidence_sha256:v.c.evidence_sha256,...over},v.file);
 const get=(head,seq=null)=>inspectLearning(root,'demo',head,seq);
 const initial=()=>{const v=make(),r=p(v),a=d(v,r);return {v,r,a};};return {dir,root,make,p,d,q,get,initial};}
test('pending is not reusable; explicit approval yields advisory only',t=>{const x=setup(t),v=x.make(),r=x.p(v);assert.equal(x.q(v,r.sha256).status,'NO_MATCH');const a=x.d(v,r),q=x.q(v,a.sha256);assert.equal(q.status,'ADVISORY_ONLY');assert.equal(q.lesson,v.c.lesson);assert.equal(q.automatic_application,false);assert.equal(q.currentness,'CALLER_RECHECK_REQUIRED');assert.equal(q.kind,'FAILURE');});
test('wrong candidate pin blocks review',t=>{const x=setup(t),v=x.make(),r=x.p(v);assert.throws(()=>x.d(v,{...r,candidate_sha256:'0'.repeat(64)}),/pin mismatch/);assert.equal(x.get(r.sha256).records[0].status,'PENDING');});
test('stale head blocks decision',t=>{const x=setup(t),{v,r}=x.initial();assert.throws(()=>x.d(v,r),/head mismatch/);});
test('untrusted unpinned read denied',t=>{const x=setup(t);assert.throws(()=>x.get('UNPINNED'),/pinned head/);});
test('changed evidence rejected at proposal',t=>{const x=setup(t),v=x.make();fs.appendFileSync(v.file,' ');assert.throws(()=>x.p(v),/hash mismatch/);assert.equal(fs.readdirSync(x.root).length,0);});
test('changed evidence rejected at approval',t=>{const x=setup(t),v=x.make(),r=x.p(v);fs.appendFileSync(v.file,' ');assert.throws(()=>x.d(v,r),/hash mismatch/);assert.equal(x.get(r.sha256).records[0].status,'PENDING');});
test('changed evidence rejected at reuse',t=>{const x=setup(t),{v,a}=x.initial();fs.appendFileSync(v.file,' ');assert.throws(()=>x.q(v,a.sha256),/hash mismatch/);});
test('wrong project evidence rejected',t=>{const x=setup(t),v=x.make();assert.throws(()=>x.p(v,'GENESIS','other'),/scope or result/);});
test('wrong result or non-synthetic evidence rejected',t=>{const x=setup(t);for(const e of [{result:'PASS'},{data_class:'approved_local'},{scope:{revision:'r2',environment:'linux'}}])assert.throws(()=>x.p(x.make({},e)),/scope or result/);});
test('correction and improvement use distinct evidence statuses',t=>{const x=setup(t),v=x.make({kind:'CORRECTION'}),r=x.p(v),a=x.d(v,r);assert.equal(x.q(v,a.sha256).kind,'CORRECTION');const w=x.make({id:'lesson-2',key:'other',kind:'IMPROVEMENT'}),s=x.p(w,a.sha256),b=x.d(w,s);assert.equal(x.q(w,b.sha256).kind,'IMPROVEMENT');});
test('scope revision and environment are exact',t=>{const x=setup(t),{v,a}=x.initial();for(const s of [{revision:'r2',environment:'linux'},{revision:'r1',environment:'win'}])assert.equal(x.q(v,a.sha256,{scope:s}).status,'NO_MATCH');assert.equal(x.q(v,a.sha256,{evidence_sha256:'0'.repeat(64)}).status,'NO_MATCH');});
test('duplicate candidate ID and pending key conflict rejected',t=>{const x=setup(t),v=x.make(),r=x.p(v);assert.throws(()=>x.p(v,r.sha256),/duplicate/);assert.throws(()=>x.p(x.make({id:'lesson-2'}),r.sha256),/pending conflict/);});
test('replacement requires explicit supersedes and preserves old active until approved',t=>{const x=setup(t),{v,a}=x.initial();assert.throws(()=>x.p(x.make({id:'lesson-2'}),a.sha256),/supersedes/);const w=x.make({id:'lesson-2',supersedes:v.c.id,lesson:'new verified lesson'}),r=x.p(w,a.sha256);assert.equal(x.q(v,r.sha256).status,'ADVISORY_ONLY');const b=x.d(w,r);assert.equal(x.get(b.sha256).records[0].status,'SUPERSEDED');assert.equal(x.q(w,b.sha256).lesson,w.c.lesson);assert.equal(x.get(b.sha256).records[0].approval.reviewer,'owner');});
test('duplicate active lesson rejected',t=>{const x=setup(t),{v,a}=x.initial(),w=x.make({id:'lesson-2',supersedes:v.c.id});assert.throws(()=>x.p(w,a.sha256),/duplicate active/);});
test('rejection retains active record and never reuses rejected proposal',t=>{const x=setup(t),{v,a}=x.initial(),w=x.make({id:'lesson-2',supersedes:v.c.id,lesson:'different'}),r=x.p(w,a.sha256),b=x.d(w,r,'REJECT');assert.equal(x.get(b.sha256).records[1].status,'REJECTED');assert.equal(x.q(v,b.sha256).lesson,v.c.lesson);assert.throws(()=>x.d(w,r,'APPROVE',b.sha256),/only pending/);});
test('revocation prevents reuse and cannot approve old record again',t=>{const x=setup(t),{v,r,a}=x.initial(),b=x.d(v,r,'REVOKE',a.sha256);assert.equal(x.q(v,b.sha256).status,'NO_MATCH');assert.throws(()=>x.d(v,r,'APPROVE',b.sha256),/only pending/);});
test('revoked active invalidates pending replacement approval',t=>{const x=setup(t),{v,r,a}=x.initial(),w=x.make({id:'lesson-2',supersedes:v.c.id,lesson:'different'}),p=x.p(w,a.sha256),b=x.d(v,r,'REVOKE',p.sha256);assert.throws(()=>x.d(w,p,'APPROVE',b.sha256),/active conflict/);});
test('restore preview is read only and restoration is a fresh pending proposal',t=>{const x=setup(t),{v,r,a}=x.initial(),b=x.d(v,r,'REVOKE',a.sha256);assert.equal(x.get(b.sha256,2).records[0].status,'APPROVED');assert.equal(x.get(b.sha256).records[0].status,'REVOKED');const w=x.make({id:'lesson-2',restores:v.c.id},{observation:'fresh synthetic reproduction'}),p=x.p(w,b.sha256);assert.equal(x.q(w,p.sha256).status,'NO_MATCH');const c=x.d(w,p);assert.equal(x.q(w,c.sha256).status,'ADVISORY_ONLY');assert.equal(x.get(c.sha256).records[0].status,'REVOKED');});
test('restore with same evidence or changed lesson rejected',t=>{const x=setup(t),{v,r,a}=x.initial(),b=x.d(v,r,'REVOKE',a.sha256);assert.throws(()=>x.p(x.make({id:'lesson-2',restores:v.c.id}),b.sha256),/fresh evidence/);assert.throws(()=>x.p(x.make({id:'lesson-2',restores:v.c.id,lesson:'changed'},{observation:'new'}),b.sha256),/historical approved/);});
test('wrong historical link rejected',t=>{const x=setup(t);assert.throws(()=>x.p(x.make({restores:'missing'})),/historical approved/);});
test('normal checkpoint cannot be overwritten by learning',t=>{const x=setup(t),a=save(x.root,'demo','GENESIS',{reason:'normal',checkpoint:{task_id:'T1',goal:'normal',revision:'r1',data_class:'synthetic',next_action:'next',constraints:[],decisions:[],failed_attempts:[],verification:[],pending:[],sources:[]}});assert.throws(()=>x.p(x.make(),a.sha256),/not a learning journal/);});
test('tampered tail and deleted tail fail pinned lookup',t=>{const x=setup(t),{v,a}=x.initial(),f=path.join(x.root,'project-demo','000002.json'),b=fs.readFileSync(f);fs.appendFileSync(f,' ');assert.throws(()=>x.q(v,a.sha256),/head mismatch/);fs.writeFileSync(f,b);fs.unlinkSync(f);assert.throws(()=>x.q(v,a.sha256),/head mismatch/);});
test('unknown fields and invalid IDs rejected',t=>{const x=setup(t);for(const v of [{id:'../bad'},{extra:true},{lesson:'x'.repeat(801)}])assert.throws(()=>x.p(x.make(v)),/invalid candidate/);});
test('symlink evidence rejected',{skip:process.platform==='win32'},t=>{const x=setup(t),v=x.make(),f=path.join(x.dir,'link');fs.symlinkSync(v.file,f);assert.throws(()=>x.p({...v,file:f}),/regular input/);});
test('oversized evidence rejected',t=>{const x=setup(t),v=x.make();fs.writeFileSync(v.file,Buffer.alloc(65537));assert.throws(()=>x.p(v),/regular input/);});
test('CLI explicit proposal approval lookup and historical preview',t=>{const x=setup(t),v=x.make(),f=path.join(x.dir,'input.json'),run=(...args)=>spawnSync(process.execPath,[script,...args],{encoding:'utf8'});fs.writeFileSync(f,JSON.stringify(v.c));let a=run('propose',x.root,'demo','GENESIS',f,v.file);assert.equal(a.status,0,a.stderr);const r=JSON.parse(a.stdout);fs.writeFileSync(f,JSON.stringify({id:v.c.id,candidate_sha256:r.candidate_sha256,action:'APPROVE',reviewer:'owner',reason:'reviewed'}));assert.equal(run('decide',x.root,'demo',r.sha256,f).status,1);a=run('decide',x.root,'demo',r.sha256,f,v.file);assert.equal(a.status,0,a.stderr);const b=JSON.parse(a.stdout);fs.writeFileSync(f,JSON.stringify({key:v.c.key,scope:v.c.scope,evidence_sha256:v.c.evidence_sha256}));a=run('lookup',x.root,'demo',b.sha256,f,v.file);assert.equal(JSON.parse(a.stdout).status,'ADVISORY_ONLY');assert.equal(run('restore-preview',x.root,'demo',b.sha256,'1').status,0);});
test('two concurrent proposals at same head publish at most one',async t=>{const x=setup(t),v=x.make(),w=x.make({id:'lesson-2'});const run=z=>new Promise((resolve,reject)=>{const f=path.join(x.dir,z.c.id+'.json');fs.writeFileSync(f,JSON.stringify(z.c));const p=spawn(process.execPath,[script,'propose',x.root,'demo','GENESIS',f,z.file],{stdio:'ignore'});p.on('error',reject);p.on('close',resolve);});assert.deepEqual((await Promise.all([run(v),run(w)])).sort(),[0,1]);});

test('learning can read and append to an explicitly migrated journal without dropping its scope', t => {
 const x = setup(t), lesson = x.make(), first = x.p(lesson);
 const read = head => readJournal(x.root, 'demo', head).snapshot;
 const migrated = save(x.root, 'demo', first.sha256, {
  reason: 'approved synthetic scope migration',
  checkpoint: {...read(first.sha256).checkpoint, project_id:'demo', access_boundary:'test-local'}
 });
 const approval = x.d(lesson, first, 'APPROVE', migrated.sha256);
 assert.equal(x.q(lesson, approval.sha256).status, 'ADVISORY_ONLY');
 const next = x.p(x.make({id:'lesson-2',key:'another-key'}), approval.sha256);
 for (const entry of [approval, next]) {
  const snapshot = readJournal(x.root, 'demo', next.sha256, entry.sequence).snapshot;
  assert.equal(snapshot.schema_version, '2.0.0');
  assert.equal(snapshot.sha256, entry.sha256);
  assert.equal(snapshot.checkpoint.project_id, 'demo');
  assert.equal(snapshot.checkpoint.access_boundary, 'test-local');
 }
 assert.equal(x.get(next.sha256, 1).records[0].status, 'PENDING');
});
