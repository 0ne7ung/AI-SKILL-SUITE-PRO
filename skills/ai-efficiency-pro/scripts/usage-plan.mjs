// Local, caller-attested attempt ledger and preflight. No dispatch or provider quota access.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const DIMS=['provider','model','host','host_version','metric_definition','scope'];
const IDENT=['operation','revision','input_sha256','method_sha256','environment_sha256','effect'];
const exact=(o,k)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(s=>Object.hasOwn(o,s));
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const label=x=>typeof x==='string'&&x.length<=256&&x.trim()===x&&x.length>0&&!/[\x00-\x1f]/.test(x);
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const count=x=>Number.isSafeInteger(x)&&x>=0;
const nullable=x=>x===null||count(x);
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const scopeKey=d=>JSON.stringify(DIMS.map(k=>d[k]));
const identityKey=d=>JSON.stringify(IDENT.map(k=>d[k]));
const validScope=d=>exact(d,DIMS)&&DIMS.every(k=>label(d[k]));
const validIdentity=d=>exact(d,IDENT)&&id(d.operation)&&label(d.revision)&&['input_sha256','method_sha256','environment_sha256'].every(k=>sha(d[k]))&&['read_only','write'].includes(d.effect);
function add(a,b){const n=a+b;need(count(n),'metric overflow');return n;}
export function planUsage(x){
 need(exact(x,['project_id','task_id','access_boundary','budget','attempts','request'])&&id(x.project_id)&&id(x.task_id)&&label(x.access_boundary),'invalid ledger identity');
 const b=x.budget,q=x.request;
 need(exact(b,['max_attempts','max_agents','max_tokens','token_scope'])&&count(b.max_attempts)&&b.max_attempts<=1000&&count(b.max_agents)&&nullable(b.max_tokens)&&(b.max_tokens===null?b.token_scope===null:validScope(b.token_scope)),'invalid budget');
 need(exact(q,['identity','usage_scope','planned_agents','planned_tokens','approved','reuse_approved','result_current','current_result_sha256','evidence_sha256','retry_reviewed','write_reconciled'])&&validIdentity(q.identity)&&validScope(q.usage_scope)&&count(q.planned_agents)&&nullable(q.planned_tokens)&&[q.approved,q.reuse_approved,q.result_current,q.retry_reviewed,q.write_reconciled].every(v=>typeof v==='boolean')&&(q.current_result_sha256===null||sha(q.current_result_sha256))&&(q.evidence_sha256===null||sha(q.evidence_sha256)),'invalid request');
 need(Array.isArray(x.attempts)&&x.attempts.length<=1000,'invalid attempts');
 const ids=new Set(),receipts=new Set(),groups=new Map(),effects=new Map();let agentSum=0,agentMissing=0;
 for(const a of x.attempts){
  need(exact(a,['attempt_id','project_id','task_id','access_boundary','identity','status','evidence_sha256','result_sha256','verified','additional_agents','usage'])&&id(a.attempt_id)&&!ids.has(a.attempt_id)&&a.project_id===x.project_id&&a.task_id===x.task_id&&a.access_boundary===x.access_boundary&&validIdentity(a.identity)&&['PASS','FAIL','RUNNING','UNKNOWN'].includes(a.status)&&(a.evidence_sha256===null||sha(a.evidence_sha256))&&(a.result_sha256===null||sha(a.result_sha256))&&typeof a.verified==='boolean'&&nullable(a.additional_agents),'invalid or duplicate attempt');
  ids.add(a.attempt_id);need(!a.verified||(a.status==='PASS'&&sha(a.result_sha256)),'invalid verified result');
  const op=a.identity.operation;need(!effects.has(op)||effects.get(op)===a.identity.effect,'operation effect mismatch');effects.set(op,a.identity.effect);
  if(a.additional_agents===null)agentMissing++;else agentSum=add(agentSum,a.additional_agents);
  const u=a.usage;
  need(exact(u,['receipt_id','dimensions','kind','input','cached_input','output','duration_ms'])&&id(u.receipt_id)&&!receipts.has(u.receipt_id)&&validScope(u.dimensions)&&u.kind==='attempt_delta'&&['input','cached_input','output','duration_ms'].every(k=>nullable(u[k]))&&(u.cached_input===null||(u.input!==null&&u.cached_input<=u.input)),'invalid or duplicate usage receipt');receipts.add(u.receipt_id);
  const key=scopeKey(u.dimensions);if(!groups.has(key))groups.set(key,{dimensions:Object.fromEntries(DIMS.map(k=>[k,u.dimensions[k]])),attempts:0,input:0,cached_input:0,output:0,duration_ms:0,missing:{input:0,cached_input:0,output:0,duration_ms:0}});
  const g=groups.get(key);g.attempts++;for(const k of Object.keys(g.missing)){if(u[k]===null)g.missing[k]++;else g[k]=add(g[k],u[k]);}
 }
 need(!effects.has(q.identity.operation)||effects.get(q.identity.operation)===q.identity.effect,'operation effect mismatch');
 const usage=[...groups.values()].map(g=>{const o={...g};for(const k of Object.keys(g.missing))if(g.missing[k])o[k]=null;o.total_tokens=o.input===null||o.output===null?null:add(o.input,o.output);return o;});
 const scoped=b.token_scope===null?null:usage.find(g=>scopeKey(g.dimensions)===scopeKey(b.token_scope));
 const tokenUsed=b.max_tokens===null?null:scoped?scoped.total_tokens:0;
 const agentUsed=agentMissing?null:agentSum;
 const base={attempts_recorded:x.attempts.length,agents_used:agentUsed,scoped_tokens_used:tokenUsed,usage_groups:usage,quota_remaining:null,quota_inference:'NOT_SUPPORTED',evidence_authenticity:'CALLER_ATTESTED',execution:'NOT_RUN',model_calls:0};
 const result=(status,reason,reuse_attempt_id=null)=>({...base,status,reason,reuse_attempt_id});
 if(!q.approved)return result('BLOCKED','approval_required');
 const related=x.attempts.filter(a=>a.identity.operation===q.identity.operation);
 if(related.some(a=>['RUNNING','UNKNOWN'].includes(a.status)))return result('REVIEW','unresolved_prior_attempt');
 if(q.identity.effect==='write'&&related.some(a=>a.status==='PASS'))return result('REVIEW','completed_write_no_replay');
 const same=related.filter(a=>identityKey(a.identity)===identityKey(q.identity));
 const latest=same.at(-1);
 if(latest?.status==='PASS'){
  if(q.identity.effect==='read_only'&&latest.verified&&q.reuse_approved&&q.result_current&&latest.result_sha256===q.current_result_sha256)return result('REUSE','exact_verified_current_result',latest.attempt_id);
  return result('REVIEW','completed_result_revalidate');
 }
 const failures=related.filter(a=>a.status==='FAIL');
 if(q.identity.effect==='write'&&failures.length&&!q.write_reconciled)return result('REVIEW','write_reconciliation_required');
 if(latest?.status==='FAIL'&&(q.evidence_sha256===null||latest.evidence_sha256===q.evidence_sha256||!q.retry_reviewed))return result('REVIEW','unchanged_failed_approach');
 if(failures.length>=2&&!q.retry_reviewed)return result('REVIEW','repeated_failure_review_required');
 if(x.attempts.length>=b.max_attempts)return result('BLOCKED','attempt_budget');
 if(agentUsed===null)return result('BLOCKED','agent_usage_unknown');
 if(add(agentUsed,q.planned_agents)>b.max_agents)return result('BLOCKED','agent_budget');
 if(b.max_tokens!==null){
  if(scopeKey(q.usage_scope)!==scopeKey(b.token_scope))return result('BLOCKED','token_scope_mismatch');
  if(tokenUsed===null||q.planned_tokens===null)return result('BLOCKED','token_usage_or_plan_unknown');
  if(add(tokenUsed,q.planned_tokens)>b.max_tokens)return result('BLOCKED','token_budget');
 }
 return result('READY_PLAN','within_declared_budget');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 try{need(process.argv.length===3,'usage: node usage-plan.mjs input.json');const p=process.argv[2],st=fs.lstatSync(p);need(st.isFile()&&st.size<=2*1024*1024,'bounded regular input required');const raw=fs.readFileSync(p);need(raw.length<=2*1024*1024,'input too large');const r=planUsage(JSON.parse(raw.toString('utf8').replace(/^\uFEFF/,'')));console.log(JSON.stringify(r,null,2));if(['BLOCKED','REVIEW'].includes(r.status))process.exitCode=2;}
 catch(e){console.error(e.message);process.exitCode=1;}
}
