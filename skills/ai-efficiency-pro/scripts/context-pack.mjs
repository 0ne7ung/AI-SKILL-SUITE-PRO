// Local, deterministic context selection. Does not read sources, call models, or modify memory.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
const GROUPS=['constraints','decisions','failed_attempts','verification','pending','sources'];
const META=['source','revision','scope','access_boundary','sha256'];
const exact=(x,ks)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===ks.length&&ks.every(k=>Object.hasOwn(x,k));
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const text=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n;
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(x);
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const digest=x=>createHash('sha256').update(x).digest('hex');
const size=x=>Buffer.byteLength(JSON.stringify(x),'utf8');
function core(x){
 const fields=['task_id','goal','revision','data_class','next_action',...GROUPS];
 need(exact(x,fields),'invalid checkpoint fields');
 for(const k of ['task_id','goal','revision','next_action'])need(text(x[k],4000),'invalid checkpoint identity');
 need(['synthetic','approved_local'].includes(x.data_class),'invalid data class');
 const seen=new Set(), out=Object.fromEntries(fields.slice(0,5).map(k=>[k,x[k]]));
 for(const g of GROUPS){
  need(Array.isArray(x[g])&&x[g].length<=100,'invalid checkpoint group');
  out[g]=x[g].map(e=>{
   need(exact(e,g==='verification'?['id','detail','status']:['id','detail'])&&text(e.id,256)&&text(e.detail,4000)&&!seen.has(e.id),'invalid or duplicate checkpoint entry');seen.add(e.id);
   if(g==='verification')need(['PASS','FAIL','NOT_RUN','BLOCKED'].includes(e.status),'invalid verification status');
   return {id:e.id,detail:e.detail,...(g==='verification'?{status:e.status}:{})};
  });
 }
 return out;
}
function metadata(m){return exact(m,META)&&META.slice(0,4).every(k=>text(m[k],256))&&sha(m.sha256);}
export function selectContext(x){
 need(exact(x,['project_id','expected_revision','access_boundary','budget_bytes','checkpoint','candidates']),'invalid input fields');
 need(typeof x.project_id==='string'&&/^[a-z0-9][a-z0-9-]{0,47}$/.test(x.project_id)&&text(x.expected_revision,4000)&&text(x.access_boundary,256),'invalid context identity');
 need(Number.isSafeInteger(x.budget_bytes)&&x.budget_bytes>=1&&x.budget_bytes<=1024*1024,'invalid byte budget');
 const cp=core(x.checkpoint);need(cp.revision===x.expected_revision,'checkpoint revision mismatch');
 need(Array.isArray(x.candidates)&&x.candidates.length<=100,'invalid candidates');
 const ids=new Set(), rows=[];
 for(const c of x.candidates){
  need(exact(c,['id','project_id','required','priority','approved','is_current','previous','observed','excerpt'])&&id(c.id)&&!ids.has(c.id)&&typeof c.project_id==='string'&&/^[a-z0-9][a-z0-9-]{0,47}$/.test(c.project_id)&&typeof c.required==='boolean'&&typeof c.approved==='boolean'&&typeof c.is_current==='boolean'&&Number.isSafeInteger(c.priority)&&c.priority>=0&&c.priority<=100&&metadata(c.previous)&&(c.observed===null||metadata(c.observed))&&text(c.excerpt,32768),'invalid or duplicate candidate');
  ids.add(c.id);
  const reason=c.project_id!==x.project_id?'project_mismatch':!c.approved?'not_approved':c.previous.access_boundary!==x.access_boundary||(c.observed!==null&&c.observed.access_boundary!==x.access_boundary)?'boundary_mismatch':!c.is_current||c.observed===null?'currentness_unknown':META.some(k=>c.previous[k]!==c.observed[k])?'source_changed':!c.required&&c.priority===0?'irrelevant':null;
  const key=JSON.stringify(META.map(k=>c.previous[k]));
  rows.push({c,reason,key,excerpt_sha256:digest(c.excerpt)});
 }
 // Different excerpts for the same exact source scope cannot be treated as duplicates.
 const versions=new Map();
 for(const r of rows)if(!r.reason){if(!versions.has(r.key))versions.set(r.key,new Set());versions.get(r.key).add(r.excerpt_sha256);}
 for(const r of rows)if(!r.reason&&versions.get(r.key).size>1)r.reason='scope_conflict';
 const packet={project_id:x.project_id,checkpoint:cp,excerpts:[]};
 const base={budget_bytes:x.budget_bytes,checkpoint_bytes:size(packet),token_usage:null,model_calls:0,source_verification:'CALLER_ATTESTED',checkpoint_currentness:'CALLER_RECHECK_REQUIRED',native_compaction:'NOT_RUN'};
 const blocked=[],deferred=[],duplicates=[];
 for(const r of rows)if(r.reason)(r.c.required?blocked:deferred).push({id:r.c.id,reason:r.reason});
 if(size(packet)>x.budget_bytes)blocked.push({id:null,reason:'checkpoint_budget'});
 const stop=()=>({...base,status:'BLOCKED_REQUIRED',packet:null,packet_bytes:null,blocked,deferred,duplicates:[]});
 if(blocked.length)return stop();
 const selected=new Map();
 const eligible=rows.filter(r=>!r.reason).sort((a,b)=>Number(b.c.required)-Number(a.c.required)||b.c.priority-a.c.priority|| (a.c.id<b.c.id?-1:a.c.id>b.c.id?1:0));
 for(const r of eligible){
  if(selected.has(r.key)){duplicates.push({id:r.c.id,selected_id:selected.get(r.key)});continue;}
  const item={id:r.c.id,source:Object.fromEntries(META.map(k=>[k,r.c.previous[k]])),excerpt:r.c.excerpt,excerpt_sha256:r.excerpt_sha256};
  packet.excerpts.push(item);
  if(size(packet)>x.budget_bytes){packet.excerpts.pop();(r.c.required?blocked:deferred).push({id:r.c.id,reason:'budget'});if(r.c.required)return stop();continue;}
  selected.set(r.key,r.c.id);
 }
 return {...base,status:deferred.length?'PACK_PARTIAL':'PACK_READY',packet,packet_bytes:size(packet),blocked,deferred,duplicates};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 try{need(process.argv.length===3,'usage: node context-pack.mjs input.json');const p=process.argv[2],st=fs.lstatSync(p);need(st.isFile()&&st.size<=4*1024*1024,'bounded regular input required');const b=fs.readFileSync(p);need(b.length<=4*1024*1024,'input too large');const result=selectContext(JSON.parse(b.toString('utf8').replace(/^\uFEFF/,'')));console.log(JSON.stringify(result,null,2));if(result.status==='BLOCKED_REQUIRED')process.exitCode=2;}
 catch(e){console.error(e.message);process.exitCode=1;}
}
