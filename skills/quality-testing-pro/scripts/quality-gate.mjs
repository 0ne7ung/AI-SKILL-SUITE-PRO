// Synthetic read-only quality assessment. No execution, approval or release.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
const hash=b=>createHash('sha256').update(b).digest('hex');
const sha=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const id=s=>typeof s==='string'&&/^[a-z][a-z0-9-]{0,47}$/.test(s);
const text=s=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=1000&&!/[\x00-\x1f\x7f]/.test(s);
const exact=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const list=(a,max,min=0)=>Array.isArray(a)&&a.length>=min&&a.length<=max&&Array.from({length:a.length},(_,i)=>Object.hasOwn(a,i)).every(Boolean);
const unique=a=>new Set(a).size===a.length;
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const profiles={LOW:[168,['review']],MEDIUM:[72,['review','functional']],HIGH:[24,['review','functional','regression','target']],CRITICAL:[8,['review','functional','regression','target','security','recovery']]};
const kinds={review:'review',functional:'test',regression:'test',target:'test',security:'test',recovery:'test','release-review':'review'};
const releaseCats=['target','security','recovery','release-review'];
function time(s){need(typeof s==='string'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s,'canonical UTC timestamp required');return Date.parse(s);}
function read(p,limit=1024*1024){const st=fs.lstatSync(p);need(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=limit,'bounded regular file required');const b=fs.readFileSync(p);need(b.length>0&&b.length<=limit,'invalid file size');return b;}
function pinned(p,pin){need(sha(pin),'independent SHA-256 pin required');const b=read(p);need(hash(b)===pin,'input hash mismatch');return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));}
function rootDir(p){const r=path.resolve(p);need(fs.realpathSync(r)===r&&fs.lstatSync(r).isDirectory(),'trusted real directory required');return r;}
function resourcePath(root,rel){need(typeof rel==='string'&&rel.length<=240&&rel.split('/').every(s=>/^[A-Za-z0-9_.-]+$/.test(s)&&s!=='.'&&s!=='..'),'unsafe resource path');let p=root;for(const s of rel.split('/')){p=path.join(p,s);need(!fs.lstatSync(p).isSymbolicLink(),'symlink resource');}return p;}
// Narrow Node 22 flat TAP adapter. Nested suites and ambiguous/unsupported summaries fail closed.
function parseTap(raw,exitCode){
 if(typeof raw!=='string'||!integer(exitCode,0,255))return null;
 const lines=raw.replace(/\r\n/g,'\n').trimEnd().split('\n');
 if(lines[0]!=='TAP version 13'||lines.some(l=>/^\s*Bail out!/i.test(l)))return null;
 const footer=lines.slice(-9), plan=/^1\.\.(\d+)$/.exec(footer[0]);
 const names=['tests','suites','pass','fail','cancelled','skipped','todo'];
 if(!plan||footer.length!==9||!/^# duration_ms \d+(?:\.\d+)?$/.test(footer[8]))return null;
 const n=names.map((k,i)=>new RegExp('^# '+k+' (\\d+)$').exec(footer[i+1]));
 if(n.some(m=>!m))return null;
 const [total,suites,passed,failed,cancelled,skipped,todo]=n.map(m=>Number(m[1]));
 if(![total,suites,passed,failed,cancelled,skipped,todo].every(v=>integer(v,0,1000000))||suites!==0||cancelled!==0||todo!==0||Number(plan[1])!==total||total!==passed+failed+skipped)return null;
 const body=lines.slice(1,-9), results=[];
 let diagnostic=false;
 for(const l of body){
  if(diagnostic){
   if(l==='  ...') diagnostic=false;
   else if(l && !l.startsWith('  ')) return null;
   continue;
  }
  if(l==='  ---' && results.length){diagnostic=true;continue;}
  if(/^# (?:tests|suites|pass|fail|cancelled|skipped|todo) \d+/.test(l))return null;
  if(!l || l.startsWith('#'))continue;
  const m=/^(not ok|ok) (\d+)(?: - .*)?$/.exec(l);
  if(!m || Number(m[2])!==results.length+1)return null;
  results.push(/ # SKIP(?: |$)/i.test(l)?'skip':/ # TODO(?: |$)/i.test(l)?'todo':m[1]==='ok'?'pass':'fail');
 }
 if(diagnostic||results.length!==total||results.filter(x=>x==='pass').length!==passed||results.filter(x=>x==='fail').length!==failed||results.filter(x=>x==='skip').length!==skipped)return null;
 return {exit_code:exitCode,total,passed,failed,skipped};
}
function artifactResult(b,r,c,policyPin){
 let a;try{a=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));}catch{return null;}
 const base=['format','policy_sha256','check_id','observed_at','subjects'];
 const isTest=kinds[c.category]==='test';
 if(!exact(a,[...base,...(isTest?['exit_code','stdout']:['verdict','reviewer'])])||a.format!==(isTest?'node-tap-v1':'review-record-v1')||a.policy_sha256!==policyPin||a.check_id!==c.id||a.observed_at!==r.observed_at||!isDeepStrictEqual(a.subjects,r.subjects))return null;
 if(isTest){
  const result=parseTap(a.stdout,a.exit_code);
  return {result, raw_hash:result ? hash(a.stdout.replace(/\r\n/g,'\n').trimEnd()) : null,
   failed:integer(a.exit_code,1,255)};
 }
 if(!['PASS','FAIL'].includes(a.verdict)||!text(a.reviewer))return null;
 return {result:{verdict:a.verdict,reviewer:a.reviewer},raw_hash:null};
}
export function assess(policyFile,policyPin,evidenceFile,evidencePin,resourceRoot,artifactRoot,asOf){
 const now=time(asOf),p=pinned(policyFile,policyPin),e=pinned(evidenceFile,evidencePin);
 need(exact(p,['schema_version','data_class','project_id','risk','release_requested','author','target_environments','resources','checks'])&&p.schema_version==='2.0.0'&&text(p.author)&&list(p.target_environments,64)&&unique(p.target_environments)&&p.data_class==='synthetic'&&id(p.project_id)&&typeof p.risk==='string'&&Object.hasOwn(profiles,p.risk)&&typeof p.release_requested==='boolean'&&list(p.resources,64,2)&&list(p.checks,64,1),'invalid policy');
 const [ageLimit,required]=profiles[p.risk],rr=rootDir(resourceRoot),ar=rootDir(artifactRoot),current=new Map(),paths=new Set(),checks=new Map();let bytes=0;
 for(const r of p.resources){need(exact(r,['id','path'])&&id(r.id)&&!current.has(r.id)&&!paths.has(r.path),'invalid or duplicate resource');const b=read(resourcePath(rr,r.path));bytes+=b.length;need(bytes<=32*1024*1024,'resource total limit');current.set(r.id,hash(b));paths.add(r.path);}
 for(const c of p.checks){need(exact(c,['id','category','phase','environment','subjects','max_age_hours','finding_ids'])&&list(c.finding_ids,128)&&unique(c.finding_ids)&&c.finding_ids.every(id)&&id(c.id)&&!checks.has(c.id)&&typeof c.category==='string'&&Object.hasOwn(kinds,c.category)&&['completion','release'].includes(c.phase)&&current.has(c.environment)&&list(c.subjects,64,1)&&unique(c.subjects)&&c.subjects.every(s=>current.has(s)&&s!==c.environment)&&integer(c.max_age_hours,1,ageLimit),'invalid check policy');need(c.category!=='release-review'||c.phase==='release','release review must be release phase');checks.set(c.id,c);}
 need(p.target_environments.every(k=>current.has(k)),'invalid target environment');
 for(const c of checks.values())if(c.category==='target')need(p.target_environments.includes(c.environment)&&[...checks.values()].some(o=>o.category!=='target'&&!p.target_environments.includes(o.environment))&&[...checks.values()].filter(o=>!p.target_environments.includes(o.environment)).every(o=>current.get(o.environment)!==current.get(c.environment)),'target environment must be distinct from non-target environment');
 const covers=(cat,completion)=>p.checks.some(c=>c.category===cat&&(!completion||c.phase==='completion'));
 need(required.every(c=>covers(c,true)),'risk profile missing mandatory category');need(!p.release_requested||releaseCats.every(c=>covers(c,false)),'release profile missing mandatory category');
 need(exact(e,['schema_version','policy_sha256','receipts','findings'])&&e.schema_version==='2.0.0'&&e.policy_sha256===policyPin&&list(e.receipts,64)&&list(e.findings,128),'invalid evidence index or policy binding');
 const records=new Map(),artifacts=new Map(),rawOwners=new Map(),reviewers=new Map();bytes=0;
 function verify(h){need(sha(h),'output SHA required');if(!artifacts.has(h)){const b=read(path.join(ar,h+'.bin'));bytes+=b.length;need(bytes<=32*1024*1024,'output total limit');need(hash(b)===h,'output hash mismatch');artifacts.set(h,b);}return artifacts.get(h);}
 for(const r of e.receipts){need(exact(r,['check_id','status','observed_at','subjects','output_sha256','result','note'])&&checks.has(r.check_id)&&!records.has(r.check_id)&&['EXECUTED','NOT_RUN','UNSUPPORTED'].includes(r.status)&&text(r.note),'invalid or duplicate receipt');const c=checks.get(r.check_id);let status=r.status,reason=null;
  if(r.status==='EXECUTED'){
   const observed=time(r.observed_at);need(observed<=now,'future evidence');const keys=[c.environment,...c.subjects];need(exact(r.subjects,keys)&&Object.values(r.subjects).every(sha),'evidence scope mismatch');const artifact=verify(r.output_sha256);
   const v=r.result;if(kinds[c.category]==='test'){need(exact(v,['exit_code','total','passed','failed','skipped'])&&integer(v.exit_code,0,255)&&['total','passed','failed','skipped'].every(k=>integer(v[k],0,1000000))&&v.total===v.passed+v.failed+v.skipped,'invalid test counts');status=v.exit_code!==0||v.failed>0?'FAIL':v.total===0||v.skipped>0?'INSUFFICIENT':'PASS';}
   else {need(exact(v,['verdict','reviewer'])&&['PASS','FAIL'].includes(v.verdict)&&text(v.reviewer),'invalid review result');status=v.verdict;}
   const observedResult=artifactResult(artifact,r,c,policyPin);
   if(!observedResult?.result){
    if(observedResult?.failed)status='FAIL';
    else if(status!=='FAIL')status='INSUFFICIENT';
    reason='UNSUPPORTED_OR_UNBOUND_ARTIFACT';
   }
   else {
    const actual=observedResult.result;
    if(observedResult.raw_hash!==null){
     if(rawOwners.has(observedResult.raw_hash)){if(status!=='FAIL')status='INSUFFICIENT';reason='DUPLICATE_TEST_OUTPUT';const owner=records.get(rawOwners.get(observedResult.raw_hash));if(owner&&owner.status!=='FAIL'){owner.status='INSUFFICIENT';owner.reason='DUPLICATE_TEST_OUTPUT';}}
     else rawOwners.set(observedResult.raw_hash,c.id);
     if(actual.exit_code!==0||actual.failed>0)status='FAIL';
    }else{if(actual.verdict==='FAIL')status='FAIL';reviewers.set(c.id,actual.reviewer);if(actual.reviewer===p.author){if(status!=='FAIL')status='INSUFFICIENT';reason='AUTHOR_SELF_REVIEW';}}
    if(!isDeepStrictEqual(actual,v)){if(status!=='FAIL')status='INSUFFICIENT';reason='ARTIFACT_RESULT_MISMATCH';}
   }
   const stale=keys.some(k=>r.subjects[k]!==current.get(k))||now-observed>c.max_age_hours*3600000;
   if(stale){reason='SCOPE_CHANGED_OR_EXPIRED';if(status==='PASS')status='STALE';}
  }else need(r.observed_at===null&&r.subjects===null&&r.output_sha256===null&&r.result===null,'unexecuted receipt cannot claim results');
  records.set(r.check_id,{id:r.check_id,category:c.category,phase:c.phase,status,reason,output_sha256:r.output_sha256});
 }
 for(const [k,reviewer] of reviewers)if(checks.get(k).category==='release-review'&&[...reviewers].some(([other,v])=>checks.get(other).category==='review'&&v===reviewer)){const r=records.get(k);if(r.status!=='FAIL'){r.status='INSUFFICIENT';r.reason='RELEASE_REVIEWER_NOT_DISTINCT';}}
 const rows=[...checks.values()].map(c=>records.get(c.id)??{id:c.id,category:c.category,phase:c.phase,status:'MISSING',reason:null,output_sha256:null});
 const byId=new Map(rows.map(r=>[r.id,r])),findingIds=new Set(),findings=[];
 for(const f of e.findings){need(exact(f,['id','severity','status','description','resolution_checks'])&&id(f.id)&&!findingIds.has(f.id)&&['LOW','MEDIUM','HIGH','CRITICAL'].includes(f.severity)&&['OPEN','RESOLVED'].includes(f.status)&&text(f.description)&&list(f.resolution_checks,64)&&unique(f.resolution_checks)&&f.resolution_checks.every(k=>checks.has(k)),'invalid finding');findingIds.add(f.id);need(f.status==='OPEN'?f.resolution_checks.length===0:f.resolution_checks.length>0,'invalid finding resolution');const resolved=f.status==='RESOLVED'&&f.resolution_checks.every(k=>byId.get(k).status==='PASS'&&checks.get(k).finding_ids.includes(f.id))&&(!['HIGH','CRITICAL'].includes(f.severity)||f.resolution_checks.some(k=>kinds[checks.get(k).category]==='test'));findings.push({id:f.id,severity:f.severity,status:resolved?'RESOLVED':'OPEN_OR_UNVERIFIED',blocking:!resolved&&['HIGH','CRITICAL'].includes(f.severity)});}
 const serious=findings.some(f=>f.blocking),completion=rows.filter(r=>r.phase==='completion').every(r=>r.status==='PASS')&&!serious;
 const release=p.release_requested?(completion&&rows.every(r=>r.status==='PASS')&&findings.every(f=>f.status==='RESOLVED')?'REVIEW_REQUIRED':'BLOCKED'):'NOT_REQUESTED';
 return {project_id:p.project_id,risk:p.risk,as_of:asOf,policy_sha256:policyPin,evidence_sha256:evidencePin,checks:rows,findings,completion:completion?'EVIDENCE_READY':'BLOCKED',release_assessment:release,actual_completion:'NOT_CERTIFIED',release_ready:false,output_count:artifacts.size,evidence_authenticity:'CALLER_REVIEW_REQUIRED',scope_adequacy:'CALLER_REVIEW_REQUIRED',execution:'NOT_RUN_BY_TOOL',artifact_validation:'BOUND_NODE_TAP_OR_REVIEW_RECORD_ONLY',reviewer_identity:'CALLER_REVIEW_REQUIRED',model_calls:0};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){try{need(process.argv.length===9,'usage: quality-gate.mjs POLICY POLICY_SHA EVIDENCE EVIDENCE_SHA RESOURCE_ROOT ARTIFACT_ROOT AS_OF');const r=assess(...process.argv.slice(2));console.log(JSON.stringify(r,null,2));if(r.completion==='BLOCKED'||r.release_assessment==='BLOCKED')process.exitCode=2;}catch(e){console.error(e.message);process.exitCode=1;}}
