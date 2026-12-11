// Explicit local checkpoint journal. No agents, networking or automatic restore.
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
const GROUPS=['constraints','decisions','failed_attempts','verification','pending','sources'];
const FIELDS=['task_id','goal','revision','data_class','next_action',...GROUPS];
const MAX=128, LIMIT=256*1024;
const digest=b=>createHash('sha256').update(b).digest('hex');
const sha=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const text=(v,n=4000)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const exact=(v,ks)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const filename=n=>String(n).padStart(6,'0')+'.json';
export function normalizeCheckpoint(x){
 const scoped=x!==null&&typeof x==='object'&&(Object.hasOwn(x,'project_id')||Object.hasOwn(x,'access_boundary'));
 const fields=scoped?[...FIELDS.slice(0,5),'project_id','access_boundary',...GROUPS]:FIELDS;
 need(exact(x,fields),'unexpected or missing checkpoint fields');
 if(scoped)need(typeof x.project_id==='string'&&/^[a-z0-9][a-z0-9-]{0,47}$/.test(x.project_id)&&text(x.access_boundary,256),'invalid checkpoint binding');
 for(const k of ['task_id','goal','revision','next_action'])need(text(x[k]),'invalid '+k);
 need(['synthetic','approved_local'].includes(x.data_class),'unapproved data class');
 const seen=new Set(), out=Object.fromEntries(fields.filter(k=>!GROUPS.includes(k)).map(k=>[k,x[k]]));
 for(const g of GROUPS){
  need(Array.isArray(x[g])&&x[g].length<=100&&Array.from({length:x[g].length},(_,i)=>Object.hasOwn(x[g],i)).every(Boolean),'invalid checkpoint group '+g);
  out[g]=x[g].map(e=>{
   need(exact(e,g==='verification'?['id','detail','status']:['id','detail'])&&text(e.id,256)&&text(e.detail)&&!seen.has(e.id),'invalid or duplicate entry '+g);
   seen.add(e.id);
   if(g==='verification')need(['PASS','FAIL','NOT_RUN','BLOCKED'].includes(e.status),'invalid verification status');
   return {id:e.id,detail:e.detail,...(g==='verification'?{status:e.status}:{})};
  });
 }
 return out;
}
function projectDir(root,project){
 need(typeof project==='string'&&/^[a-z0-9][a-z0-9-]{0,47}$/.test(project),'invalid project ID');
 const base=path.resolve(root), st=fs.lstatSync(base);
 need(st.isDirectory()&&!st.isSymbolicLink(),'trusted existing root directory required');
 return path.join(base,'project-'+project);
}
function bounded(file){
 const st=fs.lstatSync(file);need(st.isFile()&&!st.isSymbolicLink()&&st.size<=LIMIT,'bounded regular file required');
 const b=fs.readFileSync(file);need(b.length<=LIMIT,'file too large');return b;
}
const parse=b=>JSON.parse(b.toString('utf8').replace(/^\uFEFF/,''));
function inspect(dir,project){
 const st=fs.lstatSync(dir);need(st.isDirectory()&&!st.isSymbolicLink(),'invalid project directory');
 const entries=fs.readdirSync(dir,{withFileTypes:true});need(entries.length<=MAX*4,'journal directory limit');
 const files=[],pending=[];
 for(const e of entries){
  need(e.isFile()&&!e.isSymbolicLink(),'unexpected journal entry');
  if(/^\d{6}\.json$/.test(e.name))files.push(e.name);
  else if(/^pending-[a-f0-9-]{36}\.tmp$/.test(e.name))pending.push(e.name);
  else throw Error('unexpected journal filename');
 }
 files.sort();need(files.length<=MAX,'journal snapshot limit');
 const records=[];let previous='GENESIS';
 for(let i=0;i<files.length;i++){
  need(files[i]===filename(i+1),'journal sequence gap');
  const bytes=bounded(path.join(dir,files[i])),r=parse(bytes);
  need(exact(r,['schema_version','project_id','sequence','previous_sha256','created_at','reason','checkpoint'])&&['1.0.0','2.0.0'].includes(r.schema_version)&&r.project_id===project&&r.sequence===i+1&&r.previous_sha256===previous&&text(r.reason,1000),'journal identity or chain mismatch');
  need(typeof r.created_at==='string'&&Number.isFinite(Date.parse(r.created_at))&&new Date(r.created_at).toISOString()===r.created_at,'invalid journal timestamp');
  const cp=normalizeCheckpoint(r.checkpoint), hash=digest(bytes);
  need(r.schema_version==='2.0.0'?cp.project_id===project:!Object.hasOwn(cp,'project_id'),'journal checkpoint binding mismatch');
  need(r.schema_version!=='1.0.0'||records.at(-1)?.schema_version!=='2.0.0','journal checkpoint scope downgrade');
  records.push({...r,checkpoint:cp,sha256:hash});previous=hash;
 }
 return {records,head:previous,pending:pending.length};
}
function checkHead(state,expected,allowUnpinned=false){
 need(expected==='GENESIS'||sha(expected)||(allowUnpinned&&expected==='UNPINNED'),'explicit expected head required');
 if(expected!=='UNPINNED')need(state.head===expected,'head mismatch; inspect and reconcile, do not overwrite');
}
export function save(root,project,expected,input){
 need(expected==='GENESIS'||sha(expected),'explicit expected head required');
 need(exact(input,['reason','checkpoint'])&&text(input.reason,1000),'invalid save input');
 const cp=normalizeCheckpoint(input.checkpoint),dir=projectDir(root,project);
 need(!Object.hasOwn(cp,'project_id')||cp.project_id===project,'journal checkpoint project mismatch');
 // Reject oversize state before creating any project directory.
 need(Buffer.byteLength(JSON.stringify(cp),'utf8')<=LIMIT-4096,'checkpoint too large');
 if(expected==='GENESIS'){try{fs.mkdirSync(dir,{mode:0o700});}catch(e){if(e.code!=='EEXIST')throw e;}}
 const state=inspect(dir,project);checkHead(state,expected);need(state.records.length<MAX,'journal snapshot limit; approved archive required');
 need(Object.hasOwn(cp,'project_id')||state.records.at(-1)?.schema_version!=='2.0.0','journal checkpoint scope downgrade');
 const sequence=state.records.length+1, record={schema_version:Object.hasOwn(cp,'project_id')?'2.0.0':'1.0.0',project_id:project,sequence,previous_sha256:state.head,created_at:new Date().toISOString(),reason:input.reason,checkpoint:cp};
 const bytes=Buffer.from(JSON.stringify(record)+'\n','utf8');need(bytes.length<=LIMIT,'snapshot too large');
 const pending=path.join(dir,'pending-'+randomUUID()+'.tmp'),dest=path.join(dir,filename(sequence));
 let fd,created=false,published=false,cleanup_pending=false;
 try{
  fd=fs.openSync(pending,'wx',0o600);created=true;fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;
  // Same-directory exclusive hard link publishes only fully written bytes. No overwrite fallback.
  try{fs.linkSync(pending,dest);published=true;}catch(e){if(e.code==='EEXIST')throw Error('concurrent save conflict; inspect head');throw e;}
 }finally{
  if(fd!==undefined)try{fs.closeSync(fd);}catch{}
  if(created)try{fs.unlinkSync(pending);}catch{cleanup_pending=true;}
 }
 need(published,'snapshot not published');
 const actual=bounded(dest);need(digest(actual)===digest(bytes),'publication verification failed; inspect journal');
 return {status:'SAVED',project_id:project,sequence,sha256:digest(actual),previous_sha256:expected,cleanup_pending,model_calls:0,durability:'FILE_SYNCED_DIRECTORY_NOT_SYNCED'};
}
export function readJournal(root,project,expected='UNPINNED',sequence=null,history=false){
 const state=inspect(projectDir(root,project),project);checkHead(state,expected,true);
 need(sequence===null||(Number.isSafeInteger(sequence)&&sequence>=1&&sequence<=state.records.length),'snapshot not found');
 const record=sequence===null?state.records.at(-1)??null:state.records[sequence-1];
 const base={project_id:project,head:state.head,head_verification:expected==='UNPINNED'?'UNPINNED':'MATCHED_CALLER_PIN',pending_files:state.pending,source_currentness:'RECHECK_REQUIRED',model_calls:0};
 if(history)return {...base,history:state.records.map(({sequence,sha256,previous_sha256,created_at,checkpoint})=>({sequence,sha256,previous_sha256,created_at,task_id:checkpoint.task_id,revision:checkpoint.revision}))};
 return {...base,status:record?'READ_ONLY':'EMPTY',snapshot:record};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 try{
  const [mode,root,project,head,arg]=process.argv.slice(2);
  let result;
  if(mode==='save'&&process.argv.length===7)result=save(root,project,head,parse(bounded(arg)));
  else if(['load','history'].includes(mode)&&process.argv.length===6)result=readJournal(root,project,head,null,mode==='history');
  else if(mode==='restore'&&process.argv.length===7&&/^\d+$/.test(arg)&&head!=='UNPINNED')result=readJournal(root,project,head,Number(arg));
  else throw Error('usage: project-memory.mjs save ROOT PROJECT HEAD INPUT.json | load/history ROOT PROJECT HEAD|UNPINNED | restore ROOT PROJECT HEAD SEQUENCE');
  console.log(JSON.stringify(result,null,2));
 }catch(e){console.error(e.message);process.exitCode=1;}
}
