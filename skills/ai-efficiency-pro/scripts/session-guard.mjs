// Local decision and evidence helpers. No host calls, credentials, or background jobs.
import { readFileSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const need=(v,msg)=>{if(!v)throw Error(msg)};
const text=v=>typeof v==='string'&&v.trim().length>0&&v.length<=4000;
const count=v=>Number.isSafeInteger(v)&&v>=0;
const flag=v=>typeof v==='boolean';
const groups=['constraints','decisions','failed_attempts','verification','pending','sources'];
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const dense=(a,max)=>Array.isArray(a)&&a.length<=max&&Array.from({length:a.length},(_,i)=>Object.hasOwn(a,i)).every(Boolean);
const identity=['task_id','goal','revision','data_class','next_action'];
export function checkpoint(x){
 const scoped=x!==null&&typeof x==='object'&&(Object.hasOwn(x,'project_id')||Object.hasOwn(x,'access_boundary'));
 const fields=[...identity,...(scoped?['project_id','access_boundary']:[]),...groups];
 need(exact(x,fields),'invalid checkpoint fields');
 need(['task_id','goal','next_action','revision'].every(k=>text(x[k])),'missing checkpoint identity');
 need(x.data_class==='synthetic'||x.data_class==='approved_local','unapproved data class');
 if(scoped)need(typeof x.project_id==='string'&&/^[a-z0-9][a-z0-9-]{0,47}$/.test(x.project_id)&&text(x.access_boundary)&&x.access_boundary.length<=256,'invalid checkpoint binding');
 const ids=new Set();
 const record=Object.fromEntries(fields.filter(k=>!groups.includes(k)).map(k=>[k,x[k]]));
 for(const g of groups){
  need(dense(x[g],100),'invalid checkpoint group '+g);
  record[g]=x[g].map(e=>{
   need(exact(e,g==='verification'?['id','detail','status']:['id','detail'])&&text(e.id)&&e.id.length<=256&&text(e.detail)&&!ids.has(e.id),'invalid or duplicate checkpoint entry');ids.add(e.id);
   if(g==='verification')need(['PASS','FAIL','NOT_RUN','BLOCKED'].includes(e.status),'invalid verification status');
   return {id:e.id,detail:e.detail,...(g==='verification'?{status:e.status}:{})};
  });
 }
 return record;
}
export function compareCheckpoint(before,after){
 const a=checkpoint(before),b=checkpoint(after),changes=[];
 for(const k of [...identity,'project_id','access_boundary'])if(a[k]!==b[k])changes.push(k);
 for(const g of groups){const m=new Map(b[g].map(e=>[e.id,e]));for(const e of a[g])if(JSON.stringify(m.get(e.id))!==JSON.stringify(e))changes.push(g+':'+e.id);}
 // Extra entries are not evidence of correctness; review them against the source.
 const added=groups.flatMap(g=>b[g].filter(e=>!a[g].some(f=>f.id===e.id)).map(e=>g+':'+e.id));
 return {retained:changes.length===0,changed_or_missing:changes,added,semantic_review:'REQUIRED',native_compaction:'NOT_RUN'};
}
export function advise(x){
 need(x&&['small','normal','complex'].includes(x.complexity)&&['none','review','committee','handoff'].includes(x.request),'invalid task');
 for(const k of ['approved','host_available','data_approved','read_only_enforced','pending_write','phase_boundary','native_compaction','already_compacted','checkpoint_ready'])need(flag(x[k]),'invalid flag '+k);
 need(count(x.max_agents)&&count(x.agents_used)&&x.agents_used<=x.max_agents,'invalid agent budget');
 need(x.context===null||(x.context&&count(x.context.used)&&count(x.context.window)&&x.context.window>0&&typeof x.context.threshold==='number'&&x.context.threshold>0&&x.context.threshold<=1),'invalid context observation');
 const pressure=x.context===null?null:x.context.used/x.context.window>=x.context.threshold;
 let compaction='NONE';
 if((pressure||x.phase_boundary)&&!x.already_compacted&&x.complexity!=='small')compaction=x.pending_write||!x.checkpoint_ready?'CHECKPOINT_FIRST':x.native_compaction?'SUGGEST_NATIVE':'MANUAL_SUMMARY';
 let agents=0,collaboration='NONE';
 if(x.request!=='none'){
  const n=x.request==='committee'?2:1;
  if(!x.approved||!x.data_approved||x.pending_write)collaboration='BLOCKED';
  else if(n>x.max_agents-x.agents_used)collaboration='BUDGET_BLOCKED';
  else if(!x.host_available)collaboration='MANUAL_HANDOFF';
  else if(x.request!=='handoff'&&!x.read_only_enforced)collaboration='BLOCKED';
  else{agents=n;collaboration='RECOMMEND_'+x.request.toUpperCase();}
 }
 return {compaction,collaboration,proposed_additional_agents:agents,context_pressure:pressure,context_observed:x.context!==null,execution:'NOT_RUN'};
}
export function summarizeUsage(x){
 need(x&&Array.isArray(x.turns)&&x.turns.length<=10000,'invalid turns');
 const ids=new Set(),buckets=new Map();
 for(const t of x.turns){
  need(t&&text(t.turn_id)&&!ids.has(t.turn_id),'duplicate or invalid turn ID');ids.add(t.turn_id);
  for(const k of ['provider','model','host','host_version','metric_definition','scope'])need(text(t[k]),'missing usage dimension '+k);
  need(t.kind==='turn_delta','only disjoint turn deltas supported');
  for(const k of ['input','cached_input','output','duration_ms'])need(t[k]===null||count(t[k]),'invalid metric '+k);
  need(t.cached_input===null||(t.input!==null&&t.cached_input<=t.input),'cached input outside inclusive input');
  const key=JSON.stringify([t.provider,t.model,t.host,t.host_version,t.metric_definition,t.scope]);
  if(!buckets.has(key))buckets.set(key,{dimensions:JSON.parse(key),turns:0,input:0,cached_input:0,output:0,duration_ms:0,missing:{input:0,cached_input:0,output:0,duration_ms:0}});
  const b=buckets.get(key);b.turns++;
  for(const k of Object.keys(b.missing)){if(t[k]===null)b.missing[k]++;else{b[k]+=t[k];need(count(b[k]),'metric overflow');}}
 }
 return {groups:[...buckets.values()].map(b=>{const r={dimensions:b.dimensions,turns:b.turns,missing:b.missing};for(const k of Object.keys(b.missing))r[k]=b.missing[k]?null:b[k];r.total_tokens=r.input===null||r.output===null?null:r.input+r.output;need(r.total_tokens===null||count(r.total_tokens),'total overflow');return r;}),quota_remaining:null,quota_inference:'NOT_SUPPORTED',source_authenticity:'NOT_VERIFIED'};
}
export function normalizeCodex(x){
 // Input is an explicitly selected, already sanitized turn.completed event, not a transcript scan.
 need(x&&x.fresh_single_turn===true&&x.event&&x.event.type==='turn.completed'&&x.event.usage,'fresh single-turn event required');
 const u=x.event.usage;
 const turn={turn_id:x.turn_id,provider:'openai',model:x.model,host:'codex-cli',host_version:x.host_version,metric_definition:'codex-exec-fresh-single-turn-inclusive-input-v1',scope:x.scope,kind:'turn_delta',input:u.input_tokens??null,cached_input:u.cached_input_tokens??null,output:u.output_tokens??null,duration_ms:x.duration_ms??null};
 summarizeUsage({turns:[turn]});return turn;
}
export function reuseRead(x){
 need(x&&x.previous&&x.current&&flag(x.approved)&&flag(x.is_current),'invalid read observation');
 const fields=['source','revision','scope','access_boundary','sha256'];
 for(const entry of [x.previous,x.current]){for(const k of fields)need(text(entry[k]),'missing read dimension '+k);need(/^[a-f0-9]{64}$/.test(entry.sha256),'invalid source hash');}
 const changed=fields.filter(k=>x.previous[k]!==x.current[k]);
 return {reuse:x.approved&&x.is_current&&changed.length===0,changed,source_verification:'CALLER_REQUIRED',execution:'NOT_RUN'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{const [mode,path]=process.argv.slice(2);need(process.argv.length===4,'usage: node session-guard.mjs checkpoint|compare|advise|usage|codex|reuse input.json');const st=statSync(path);need(st.isFile()&&st.size<=2*1024*1024,'input must be a bounded regular file');const raw=readFileSync(path);need(raw.length<=2*1024*1024,'input too large');const x=JSON.parse(raw.toString('utf8').replace(/^\uFEFF/,''));const modes={checkpoint,compare:v=>compareCheckpoint(v.before,v.after),advise,usage:summarizeUsage,codex:normalizeCodex,reuse:reuseRead};need(Object.hasOwn(modes,mode),'unknown mode');const r=modes[mode](x);console.log(JSON.stringify(r,null,2));if(r.retained===false)process.exitCode=2;}catch(e){console.error(e.message);process.exitCode=1;}
}
