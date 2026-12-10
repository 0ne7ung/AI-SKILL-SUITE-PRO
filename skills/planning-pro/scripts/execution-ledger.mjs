// Read-only execution tracking. No commands, writes, model calls or permission grants.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const digest=b=>createHash('sha256').update(b).digest('hex');
const sha=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const id=s=>typeof s==='string'&&/^[a-z][a-z0-9-]{0,47}$/.test(s);
const text=s=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=1000&&!/[\x00-\x1f\x7f]/.test(s);
const exact=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const list=(a,max,min=0)=>Array.isArray(a)&&a.length>=min&&a.length<=max;
const unique=a=>new Set(a).size===a.length;
function read(p,limit){const s=fs.lstatSync(p);need(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=limit,'bounded regular file required');const b=fs.readFileSync(p);need(b.length>0&&b.length<=limit,'file size invalid');return b;}
function pinned(p,pin){need(sha(pin),'independent SHA-256 pin required');const b=read(p,1024*1024);need(digest(b)===pin,'input hash mismatch');return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));}
function names(a){return list(a,64)&&a.every(id)&&unique(a);}
function definition(x){return exact(x,['id','description'])&&id(x.id)&&text(x.description);}
function planCheck(p){
 need(exact(p,['schema_version','data_class','project_id','revision','goal','requirements','steps'])&&p.schema_version==='1.0.0'&&p.data_class==='synthetic'&&id(p.project_id)&&text(p.revision)&&text(p.goal)&&list(p.requirements,64,1)&&list(p.steps,64,1),'invalid plan');
 const criteria=new Set(),reqs=new Set(),steps=new Map(),owners=new Map();
 for(const r of p.requirements){need(exact(r,['id','description','criteria'])&&id(r.id)&&!reqs.has(r.id)&&text(r.description)&&list(r.criteria,64,1),'invalid requirement');reqs.add(r.id);for(const c of r.criteria){need(definition(c)&&!criteria.has(c.id),'invalid or duplicate criterion');criteria.add(c.id);}}
 need(criteria.size<=256,'criterion limit');
 for(const s of p.steps){need(exact(s,['id','description','depends_on','criteria','preflight'])&&id(s.id)&&!steps.has(s.id)&&text(s.description)&&names(s.depends_on)&&names(s.criteria)&&s.criteria.length>0&&list(s.preflight,32,1)&&s.preflight.every(definition)&&unique(s.preflight.map(x=>x.id)),'invalid step');steps.set(s.id,s);for(const c of s.criteria){need(criteria.has(c)&&!owners.has(c),'unknown or multiply assigned criterion');owners.set(c,s.id);}}
 need(owners.size===criteria.size,'unassigned criterion');
 const done=new Set(),visiting=new Set();function visit(k){need(steps.has(k)&&!visiting.has(k),'unknown or cyclic dependency');if(done.has(k))return;visiting.add(k);for(const d of steps.get(k).depends_on)visit(d);visiting.delete(k);done.add(k);}for(const k of steps.keys())visit(k);
 return {steps,owners};
}
const terminalRetry=new Set(['PREFLIGHT_BLOCKED','FAILED','RESULT_BLOCKED','INTERRUPTED']);
export function evaluate(planFile,planPin,ledgerFile,ledgerPin,evidenceDir){
 const p=pinned(planFile,planPin),{steps,owners}=planCheck(p),l=pinned(ledgerFile,ledgerPin);
 need(exact(l,['schema_version','plan_sha256','events'])&&l.schema_version==='1.0.0'&&l.plan_sha256===planPin&&list(l.events,512),'invalid ledger or plan binding');
 const root=path.resolve(evidenceDir);need(fs.realpathSync(root)===root&&fs.lstatSync(root).isDirectory(),'trusted real evidence directory required');
 const state=new Map([...steps.keys()].map(k=>[k,{status:'PENDING',attempt:0,checks:[],preflight:[],used:new Set()}]));
 const artifactCache=new Set();let totalBytes=0;
 function artifact(h){need(sha(h),'artifact SHA required');if(!artifactCache.has(h)){const b=read(path.join(root,h+'.bin'),1024*1024);totalBytes+=b.length;need(totalBytes<=32*1024*1024,'total artifact limit');need(digest(b)===h,'artifact hash mismatch');artifactCache.add(h);}return h;}
 function checks(e,expected,st){need(list(e.checks,256,1)&&e.checks.length===expected.length,'incomplete checks');const found=new Set();for(const c of e.checks){need(exact(c,['id','status','artifact_sha256','note'])&&expected.includes(c.id)&&!found.has(c.id)&&['PASS','FAIL','NOT_RUN','UNSUPPORTED'].includes(c.status)&&text(c.note),'invalid check');found.add(c.id);if(['PASS','FAIL'].includes(c.status)){artifact(c.artifact_sha256);st.used.add(c.artifact_sha256);}else need(c.artifact_sha256===null,'unexecuted check cannot cite executed artifact');}return e.checks.map(c=>({...c}));}
 function deps(s){return s.depends_on.filter(k=>state.get(k).status!=='PASSED');}
 for(let i=0;i<l.events.length;i++){
  const e=l.events[i];need(exact(e,['seq','step_id','attempt','type','checks','artifact_sha256','note'])&&e.seq===i+1&&steps.has(e.step_id)&&Number.isSafeInteger(e.attempt)&&e.attempt>=1&&e.attempt<=8&&['PREFLIGHT','START','RESULT','INTERRUPT','REVIEW'].includes(e.type)&&text(e.note),'invalid event');
  const s=steps.get(e.step_id),st=state.get(e.step_id);
  if(e.type==='PREFLIGHT'){
   need(['PENDING','RETRY_REVIEWED'].includes(st.status)&&e.attempt===st.attempt+1&&deps(s).length===0&&e.artifact_sha256===null,'preflight transition or dependency blocked');
   st.preflight=checks(e,s.preflight.map(x=>x.id),st);st.attempt=e.attempt;st.checks=[];st.status=st.preflight.every(c=>c.status==='PASS')?'READY':'PREFLIGHT_BLOCKED';
  }else{
   need(e.attempt===st.attempt&&st.attempt>0,'attempt mismatch');
   if(e.type==='START'){need(st.status==='READY'&&deps(s).length===0&&list(e.checks,0)&&e.artifact_sha256===null,'start blocked');st.status='RUNNING';}
   if(e.type==='RESULT'){need(st.status==='RUNNING'&&e.artifact_sha256===null,'result requires running step');st.checks=checks(e,s.criteria,st);st.status=st.checks.every(c=>c.status==='PASS')?'PASSED':st.checks.some(c=>c.status==='FAIL')?'FAILED':'RESULT_BLOCKED';}
   if(e.type==='INTERRUPT'){need(['RUNNING','READY'].includes(st.status)&&list(e.checks,0),'interrupt transition blocked');st.used.add(artifact(e.artifact_sha256));st.status='INTERRUPTED';}
   if(e.type==='REVIEW'){need(terminalRetry.has(st.status)&&list(e.checks,0)&&st.attempt<8,'review transition blocked');need(!st.used.has(e.artifact_sha256),'review needs different evidence bytes');st.used.add(artifact(e.artifact_sha256));st.status='RETRY_REVIEWED';}
  }
 }
 const rows=[...steps.values()].map(s=>{const st=state.get(s.id),waiting=deps(s);const next=st.status==='PASSED'?'NONE':st.status==='RUNNING'?'RECONCILE_ACTUAL_STATE':st.status==='READY'?'RECHECK_PREFLIGHT_BEFORE_START':terminalRetry.has(st.status)?st.attempt>=8?'ATTEMPT_LIMIT':'REVIEW_NEW_EVIDENCE':waiting.length?'WAIT_DEPENDENCIES':'PREFLIGHT';return {id:s.id,status:st.status,attempt:st.attempt,waiting_on:waiting,next_action:next,preflight:st.preflight,checks:st.checks};});
 const requirements=p.requirements.map(r=>({id:r.id,criteria:r.criteria.map(c=>{const step=owners.get(c.id),st=state.get(step),check=st.checks.find(x=>x.id===c.id);return {id:c.id,step_id:step,status:check?.status??'NOT_RUN',artifact_sha256:check?.artifact_sha256??null};})}));
 const passed=rows.every(r=>r.status==='PASSED');
 return {project_id:p.project_id,revision:p.revision,plan_sha256:planPin,ledger_sha256:ledgerPin,events:l.events.length,steps:rows,requirements,artifact_count:artifactCache.size,status:passed?'EVIDENCE_COMPLETE':'INCOMPLETE',actual_completion:'NOT_CERTIFIED',release_ready:false,evidence_authenticity:'CALLER_REVIEW_REQUIRED',currentness:'RECHECK_REQUIRED',execution:'NOT_RUN_BY_TOOL',model_calls:0};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){try{need(process.argv.length===7,'usage: execution-ledger.mjs PLAN PLAN_SHA LEDGER LEDGER_SHA EVIDENCE_DIR');const r=evaluate(...process.argv.slice(2));console.log(JSON.stringify(r,null,2));if(r.status!=='EVIDENCE_COMPLETE')process.exitCode=2;}catch(e){console.error(e.message);process.exitCode=1;}}
