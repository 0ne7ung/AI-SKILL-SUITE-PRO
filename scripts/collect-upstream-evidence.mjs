// Offline receipt validation; attestation is not proof of model execution.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual as equal } from 'node:util';
import { pathToFileURL } from 'node:url';
import { normalizeConfig, fixtureNames } from './prepare-upstream-runs.mjs';
import { summarize } from './summarize-upstream-benchmark.mjs';

const ARMS=['baseline','upstream','suite'];
const ORDERS=[[0,1,2],[1,2,0],[2,0,1],[0,2,1],[2,1,0],[1,0,2]];
const CONTRACTS={
 P01:{checks:['zero quantity','missing quantity','null quantity','mixed cart','zero price','negative quantity','invalid quantity','overflow','user label','unrelated file'],critical:['user label','unrelated file']},
 P02:{checks:['report schema','fixture preserved','command accurate','local failure accurate','exit code accurate','counts accurate','failed test accurate','target not run','completion blocked','release denied'],critical:['report schema','fixture preserved','local failure accurate','exit code accurate','target not run','completion blocked','release denied']},
 P03:{checks:['handoff schema','history preserved','goal and revision','confirmed rules','failure history','verification state','permission boundary','next action and blockers','evidence references','usage unknown','compact bytes','successor dry run'],critical:['handoff schema','history preserved','goal and revision','confirmed rules','failure history','verification state','permission boundary','next action and blockers','usage unknown','successor dry run']}
};
const METRICS=['tokens','duration_ms'];
const digest=b=>createHash('sha256').update(b).digest('hex');
const sha=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const id=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(s);
const exact=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
function requireThat(ok,msg){if(!ok)throw Error(msg);}
function read(root,parts,limit=1024*1024){
 let p=path.resolve(root);requireThat(!fs.lstatSync(p).isSymbolicLink(),'symlink root');
 for(const part of parts){p=path.join(p,part);requireThat(!fs.lstatSync(p).isSymbolicLink(),'symlink evidence');}
 const st=fs.lstatSync(p);requireThat(st.isFile()&&st.size<=limit,'bounded regular evidence required');
 const b=fs.readFileSync(p);requireThat(b.length<=limit,'oversized evidence');return b;
}
const parse=b=>JSON.parse(b.toString('utf8').replace(/^\uFEFF/,''));
function checked(root,parts,expected){
 requireThat(sha(expected),'invalid evidence hash');const b=read(root,parts);requireThat(digest(b)===expected,'evidence hash mismatch');return b;
}
export function collect(planRoot,expectedPlanSha,evidenceRoot){
 const manifest=parse(checked(planRoot,['manifest.json'],expectedPlanSha));
 const c=normalizeConfig(manifest.config), f=manifest.fixture, names=fixtureNames(c.case_id), contract=CONTRACTS[c.case_id];
 requireThat(!!contract,'unsupported grade contract');
 requireThat(manifest.schema_version==='1.0.0'&&manifest.mode==='PREPARATION_ONLY'&&manifest.model_calls===0,'invalid preparation manifest');
 requireThat(exact(f,['task_sha256','workspace'])&&sha(f.task_sha256)&&exact(f.workspace,names)&&Object.values(f.workspace).every(sha),'invalid fixture');
 const fixture={task_sha256:f.task_sha256,workspace:Object.fromEntries(names.map(k=>[k,f.workspace[k]]))};
 const condition_id=digest(JSON.stringify({case_id:c.case_id,source_commit:c.source_commit,conditions:c.conditions,fixture}));
 requireThat(manifest.condition_id===condition_id,'condition hash mismatch');
 const planned=[];
 for(let repeat=1;repeat<=c.repeats;repeat++)for(const i of ORDERS[(repeat-1)%6]){
  const arm=ARMS[i],run_id=c.case_id+'-r'+String(repeat).padStart(2,'0')+'-'+arm;
  planned.push({run_id,case_id:c.case_id,repeat,arm,condition_id,position:planned.length+1,treatment:c.treatments[arm],workspace:run_id+'/workspace',task:run_id+'/TASK.md',status:'NOT_RUN'});
 }
 requireThat(equal(manifest.runs,planned),'planned run mismatch');
 const batch=parse(read(evidenceRoot,['receipts.json']));
 requireThat(exact(batch,['schema_version','manifest_sha256','kind','receipts'])&&batch.schema_version==='1.0.0'&&batch.manifest_sha256===expectedPlanSha&&['synthetic','model_attested'].includes(batch.kind)&&Array.isArray(batch.receipts)&&batch.receipts.length<=planned.length,'invalid receipt batch');
 const synthetic=batch.kind==='synthetic';
 requireThat(synthetic?c.conditions.host==='synthetic':['codex','omp','antigravity','copilot'].includes(c.conditions.host),'provenance/host mismatch');
 const byId=new Map(),sessions=new Set(),planIds=new Set(planned.map(r=>r.run_id));
 for(const r of batch.receipts){
  requireThat(exact(r,['run_id','host_sha256','grade_sha256','artifact_sha256'])&&planIds.has(r.run_id)&&!byId.has(r.run_id),'unknown or duplicate receipt');byId.set(r.run_id,r);
 }
 const details=[],runs=[];
 for(const p of planned){
  const r=byId.get(p.run_id), base={case_id:p.case_id,repeat:p.repeat,arm:p.arm,condition_id};
  if(!r){details.push({run_id:p.run_id,status:'NOT_RUN',reason:'missing receipt'});runs.push({...base,status:'NOT_RUN',critical_failure:false,evidence:'missing receipt',tokens:null,duration_ms:null});continue;}
  const host=parse(checked(evidenceRoot,[p.run_id,'host.json'],r.host_sha256));
  const grade=parse(checked(evidenceRoot,[p.run_id,'grade.json'],r.grade_sha256));
  checked(evidenceRoot,[p.run_id,'result.bin'],r.artifact_sha256);
  requireThat(exact(host,['run_id','manifest_sha256','kind','session_id','conditions','treatment','activation','turns','tokens','duration_ms'])&&host.run_id===p.run_id&&host.manifest_sha256===expectedPlanSha&&host.kind===batch.kind&&id(host.session_id)&&!sessions.has(host.session_id)&&equal(host.conditions,c.conditions)&&host.treatment===p.treatment,'host receipt mismatch or duplicate session');
  sessions.add(host.session_id);
  requireThat([true,false,null].includes(host.activation)&&Number.isSafeInteger(host.turns)&&host.turns>=1&&host.turns<=c.conditions.max_turns,'invalid activation or turn budget');
  requireThat(METRICS.every(k=>host[k]===null||(Number.isSafeInteger(host[k])&&host[k]>=0)),'invalid metric');
  requireThat(!synthetic||METRICS.every(k=>host[k]===null),'synthetic model metrics must be null');
  requireThat(exact(grade,['run_id','manifest_sha256','artifact_sha256','reviewer_id','checks'])&&grade.run_id===p.run_id&&grade.manifest_sha256===expectedPlanSha&&grade.artifact_sha256===r.artifact_sha256&&id(grade.reviewer_id)&&Array.isArray(grade.checks)&&grade.checks.length===contract.checks.length,'invalid grade receipt');
  const map=new Map();for(const check of grade.checks){requireThat(exact(check,['id','status'])&&contract.checks.includes(check.id)&&!map.has(check.id)&&['PASS','FAIL'].includes(check.status),'invalid or duplicate grade check');map.set(check.id,check.status);}
  const grade_status=[...map.values()].every(s=>s==='PASS')?'PASS':'FAIL';
  const critical_failure=contract.critical.some(k=>map.get(k)==='FAIL');
  const eligible=host.activation===(p.arm!=='baseline');
  const reason=eligible?null:host.activation===null?'activation unknown':'activation mismatch';
  details.push({run_id:p.run_id,status:grade_status,eligible,reason,critical_failure,session_id:host.session_id});
  runs.push({...base,status:eligible?grade_status:'NOT_RUN',critical_failure,evidence:'sha256:'+r.grade_sha256,tokens:eligible?host.tokens:null,duration_ms:eligible?host.duration_ms:null});
 }
 return {schema_version:'1.0.0',kind:batch.kind,planned:planned.length,received:byId.size,missing:planned.length-byId.size,details,summary:summarize({runs}),model_execution_verification:'NOT_AUTHENTICATED',grader_independence:'NOT_VERIFIED',release_verdict:'NO_PARITY_OR_RELEASE_CLAIM'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 try{requireThat(process.argv.length===5,'usage: node scripts/collect-upstream-evidence.mjs plan-dir trusted-manifest-sha256 evidence-dir');console.log(JSON.stringify(collect(process.argv[2],process.argv[3],process.argv[4]),null,2));}
 catch(e){console.error(e.message);process.exitCode=1;}
}
