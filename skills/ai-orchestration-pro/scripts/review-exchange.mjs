// Manual, synthetic-only advisor pilot. No host invocation, write, network or merge.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { selectContext } from '../../ai-efficiency-pro/scripts/context-pack.mjs';
import { planUsage } from '../../ai-efficiency-pro/scripts/usage-plan.mjs';
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const text=(x,n=256)=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=n;
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const hash=x=>createHash('sha256').update(JSON.stringify(x),'utf8').digest('hex');
const PERSON=['provider','model','profile'];
const person=x=>exact(x,PERSON)&&PERSON.every(k=>text(x[k]));
const base={model_calls:0,host_execution:'NOT_RUN',provider_identity:'NOT_AUTHENTICATED',permission_enforcement:'NOT_VERIFIED',auto_apply:false};
function normalize(x){
 need(exact(x,['request_id','author','reviewer','criteria','transfer_approved','data_approved','context_input','usage_input'])&&id(x.request_id),'invalid request input');
 need(exact(x.author,['provider','model','session_id'])&&text(x.author.provider)&&text(x.author.model)&&id(x.author.session_id)&&person(x.reviewer),'invalid participant');
 need(typeof x.transfer_approved==='boolean'&&typeof x.data_approved==='boolean','invalid approval flags');
 need(Array.isArray(x.criteria)&&x.criteria.length>=1&&x.criteria.length<=12,'invalid criteria');
 const seen=new Set();const criteria=x.criteria.map(c=>{need(exact(c,['id','question'])&&id(c.id)&&!seen.has(c.id)&&text(c.question,1000),'invalid or duplicate criterion');seen.add(c.id);return {id:c.id,question:c.question};});
 return {author:{provider:x.author.provider,model:x.author.model,session_id:x.author.session_id},reviewer:Object.fromEntries(PERSON.map(k=>[k,x.reviewer[k]])),criteria};
}
// Fingerprint can be calculated before completing the attempt ledger; it is not approval.
export function fingerprint(x){
 const n=normalize(x);
 if(!x.transfer_approved||!x.data_approved||x.context_input?.checkpoint?.data_class!=='synthetic')return {...base,status:'BLOCKED',reason:'synthetic_and_explicit_transfer_approval_required'};
 const c=selectContext(x.context_input);
 if(c.status!=='PACK_READY')return {...base,status:'BLOCKED',reason:'context_not_ready',context_status:c.status};
 const review_input={request_id:x.request_id,author:n.author,reviewer:n.reviewer,criteria:n.criteria,context_packet:c.packet};
 return {...base,status:'FINGERPRINT_ONLY',input_sha256:hash(review_input),review_input};
}
export function prepareReview(x){
 const f=fingerprint(x);if(f.status==='BLOCKED')return f;
 const p=f.review_input.context_packet,u=x.usage_input,q=u?.request,i=q?.identity;
 need(u?.project_id===p.project_id&&u?.task_id===p.checkpoint.task_id&&u?.access_boundary===x.context_input.access_boundary,'ledger/context mismatch');
 need(i?.operation===x.request_id&&i?.revision===p.checkpoint.revision&&i?.input_sha256===f.input_sha256&&i?.effect==='read_only','ledger review identity mismatch');
 need(q.planned_agents===1&&q.usage_scope?.provider===f.review_input.reviewer.provider&&q.usage_scope?.model===f.review_input.reviewer.model,'advisor budget or reviewer scope mismatch');
 const plan=planUsage(u);
 if(plan.status!=='READY_PLAN')return {...base,status:'BLOCKED',reason:'usage_'+plan.status.toLowerCase(),usage_reason:plan.reason};
 const request={schema_version:'1.0.0',kind:'SYNTHETIC_MANUAL_ADVISOR',...f.review_input,scope:'READ_ONLY_REQUEST',review_input_sha256:f.input_sha256};
 return {...base,status:'READY_FOR_MANUAL_REVIEW',request_sha256:hash(request),request,independence_note:request.author.provider===request.reviewer.provider?'SAME_PROVIDER':'DIFFERENT_DECLARED_PROVIDER'};
}
export function acceptReview(request,expected,response){
 need(sha(expected)&&hash(request)===expected,'request hash mismatch');
 need(exact(request,['schema_version','kind','request_id','author','reviewer','criteria','context_packet','scope','review_input_sha256'])&&request.schema_version==='1.0.0'&&request.kind==='SYNTHETIC_MANUAL_ADVISOR'&&request.scope==='READ_ONLY_REQUEST'&&request.context_packet?.checkpoint?.data_class==='synthetic'&&person(request.reviewer)&&id(request.request_id)&&id(request.author?.session_id)&&Array.isArray(request.criteria)&&request.criteria.length>=1&&request.criteria.length<=12,'invalid pinned request');
 need(exact(response,['request_sha256','request_id','reviewer','writes_performed','findings'])&&response.request_sha256===expected&&response.request_id===request.request_id&&typeof response.writes_performed==='boolean','response binding mismatch');
 const r=response.reviewer;
 need(exact(r,[...PERSON,'session_id'])&&PERSON.every(k=>r[k]===request.reviewer[k])&&id(r.session_id)&&r.session_id!==request.author.session_id,'reviewer or session mismatch');
 const expectedIds=new Set(request.criteria.map(c=>c.id));
 need(expectedIds.size===request.criteria.length&&[...expectedIds].every(id)&&Array.isArray(response.findings)&&response.findings.length===expectedIds.size,'missing or invalid findings');
 const seen=new Set();const findings=response.findings.map(f=>{need(exact(f,['criterion_id','status','evidence','recommendation'])&&expectedIds.has(f.criterion_id)&&!seen.has(f.criterion_id)&&['PASS','FAIL','UNKNOWN'].includes(f.status)&&text(f.evidence,4000)&&text(f.recommendation,4000),'invalid or duplicate finding');seen.add(f.criterion_id);return {criterion_id:f.criterion_id,status:f.status,evidence:f.evidence,recommendation:f.recommendation};});
 if(response.writes_performed)return {...base,status:'BLOCKED',reason:'reported_write_outside_review_scope',request_sha256:expected};
 return {...base,status:'REVIEW_RECEIVED_UNVERIFIED',request_sha256:expected,reviewer_session_id:r.session_id,findings,reported_issues:findings.filter(f=>f.status==='FAIL').length,reported_unknowns:findings.filter(f=>f.status==='UNKNOWN').length,independent_validation:'REQUIRED',completion:'NOT_ESTABLISHED'};
}
function read(p){const st=fs.lstatSync(p);need(st.isFile()&&st.size<=4*1024*1024,'bounded regular input required');const b=fs.readFileSync(p);need(b.length<=4*1024*1024,'input too large');return JSON.parse(b.toString('utf8').replace(/^\uFEFF/,''));}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 try{const [mode,a,b,c]=process.argv.slice(2);let r;if(mode==='fingerprint'&&process.argv.length===4)r=fingerprint(read(a));else if(mode==='prepare'&&process.argv.length===4)r=prepareReview(read(a));else if(mode==='accept'&&process.argv.length===6)r=acceptReview(read(a),b,read(c));else throw Error('usage: review-exchange.mjs fingerprint|prepare input.json | accept request.json PIN response.json');console.log(JSON.stringify(r,null,2));if(r.status==='BLOCKED')process.exitCode=2;}catch(e){console.error(e.message);process.exitCode=1;}
}
