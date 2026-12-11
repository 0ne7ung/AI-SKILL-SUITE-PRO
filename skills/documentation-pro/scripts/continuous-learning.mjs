// Synthetic, explicitly reviewed advisory records. Reuses project-memory persistence.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual as equal} from 'node:util';
import {save,readJournal} from './project-memory.mjs';
const MARK='continuous-learning-v1', LIMIT=32, MAX_BYTES=65536;
const exact=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const id=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,47}$/.test(s);
const sha=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const text=(s,n)=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=n&&!/[\x00-\x1f\x7f]/.test(s);
const hash=b=>createHash('sha256').update(b).digest('hex');
const fingerprint=c=>hash(JSON.stringify(c));
const resultFor={FAILURE:'FAIL',IMPROVEMENT:'PASS',CORRECTION:'USER_CORRECTION'};
function scope(s){need(exact(s,['revision','environment'])&&text(s.revision,100)&&text(s.environment,100),'invalid scope');return {revision:s.revision,environment:s.environment};}
function candidate(c){
 need(exact(c,['id','key','scope','kind','lesson','evidence_sha256','supersedes','restores'])&&id(c.id)&&id(c.key)&&Object.hasOwn(resultFor,c.kind)&&typeof c.kind==='string'&&text(c.lesson,800)&&sha(c.evidence_sha256)&&[c.supersedes,c.restores].every(x=>x===null||id(x)),'invalid candidate');
 return {id:c.id,key:c.key,scope:scope(c.scope),kind:c.kind,lesson:c.lesson,evidence_sha256:c.evidence_sha256,supersedes:c.supersedes,restores:c.restores};
}
function read(p){const st=fs.lstatSync(p);need(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=MAX_BYTES,'bounded regular input required');const b=fs.readFileSync(p);need(b.length>0&&b.length<=MAX_BYTES,'invalid input size');return b;}
const parse=b=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
function evidence(file,project,c){
 const b=read(file);need(hash(b)===c.evidence_sha256,'evidence hash mismatch');const e=parse(b);
 need(exact(e,['data_class','project_id','key','scope','result','observation'])&&e.data_class==='synthetic'&&e.project_id===project&&e.key===c.key&&equal(scope(e.scope),c.scope)&&e.result===resultFor[c.kind]&&text(e.observation,2000),'evidence scope or result mismatch');
}
function review(x){need(exact(x,['reviewer','reason'])&&text(x.reviewer,80)&&text(x.reason,400),'invalid review');return {reviewer:x.reviewer,reason:x.reason};}
function checkpoint(records){return {task_id:MARK,goal:'Reviewed synthetic project lessons',revision:'1',data_class:'synthetic',next_action:'Explicit review and scoped advisory lookup only',constraints:[],decisions:records.map(r=>({id:r.candidate.id,detail:JSON.stringify(r)})),failed_attempts:[],verification:[],pending:[],sources:[]};}
function recordsFrom(cp){
 need(cp.task_id===MARK&&Array.isArray(cp.decisions)&&cp.decisions.length<=LIMIT,'not a learning journal');const records=[],ids=new Map(),active=new Set(),pending=new Set();
 for(const d of cp.decisions){const r=JSON.parse(d.detail),c=candidate(r.candidate);need(exact(r,['candidate','candidate_sha256','status','approval','resolution'])&&d.id===c.id&&r.candidate_sha256===fingerprint(c)&&!ids.has(c.id)&&['PENDING','APPROVED','REJECTED','SUPERSEDED','REVOKED'].includes(r.status),'invalid learning record');
  const approved=['APPROVED','SUPERSEDED','REVOKED'].includes(r.status);need(approved?equal(review(r.approval),r.approval):r.approval===null,'invalid approval state');
  const resolved=['REJECTED','SUPERSEDED','REVOKED'].includes(r.status);need(resolved?equal(review(r.resolution),r.resolution):r.resolution===null,'invalid resolution state');
  for(const link of [c.supersedes,c.restores])if(link!==null)need(ids.get(link)?.candidate.key===c.key,'invalid historical link');
  if(r.status==='APPROVED'){need(!active.has(c.key),'conflicting approvals');active.add(c.key);}if(r.status==='PENDING'){need(!pending.has(c.key),'conflicting proposals');pending.add(c.key);}ids.set(c.id,r);records.push(r);
 }
 // readJournal has already validated the version and project binding.
 const binding = Object.hasOwn(cp, 'project_id')
  ? {project_id: cp.project_id, access_boundary: cp.access_boundary}
  : {};
 need(equal(cp,{...checkpoint(records), ...binding}),'invalid learning checkpoint');
 return {records, binding};
}
function load(root,project,head,sequence=null){
 need(id(project)&&(head==='GENESIS'||sha(head)),'project and independently pinned head required');const base=path.resolve(root);need(fs.realpathSync(base)===base&&fs.lstatSync(base).isDirectory(),'trusted real root required');
 if(head==='GENESIS'&&sequence===null){try{fs.lstatSync(path.join(base,'project-'+project));}catch(e){if(e.code==='ENOENT')return {records:[],binding:{}};throw e;}}
 const r=readJournal(base,project,head,sequence);return r.snapshot?recordsFrom(r.snapshot.checkpoint):{records:[],binding:{}};
}
function persist(root,project,head,state,reason){const r=save(root,project,head,{reason,checkpoint:{...checkpoint(state.records), ...state.binding}});return {...r,status:'LEARNING_RECORD_SAVED',automatic_application:false,approval_authentication:'CALLER_REQUIRED'};}
const find=(rs,id)=>rs.find(r=>r.candidate.id===id);
const activeFor=(rs,key)=>rs.find(r=>r.candidate.key===key&&r.status==='APPROVED');
export function propose(root,project,head,input,evidenceFile){
 const c=candidate(input);evidence(evidenceFile,project,c);const state=load(root,project,head),rs=state.records;need(rs.length<LIMIT&&!find(rs,c.id),'record limit or duplicate ID');need(!rs.some(r=>r.candidate.key===c.key&&r.status==='PENDING'),'pending conflict; resolve first');
 const active=activeFor(rs,c.key);need(c.supersedes===(active?.candidate.id??null),'active conflict; explicit supersedes required');
 if(c.restores!==null){const prior=find(rs,c.restores);need(prior&&['SUPERSEDED','REVOKED'].includes(prior.status)&&prior.candidate.key===c.key&&prior.candidate.kind===c.kind&&prior.candidate.lesson===c.lesson&&prior.candidate.evidence_sha256!==c.evidence_sha256,'restore requires historical approved lesson and fresh evidence');}
 else need(!active||!equal({...active.candidate,id:c.id,supersedes:c.supersedes},c),'duplicate active lesson');
 const candidate_sha256=fingerprint(c);rs.push({candidate:c,candidate_sha256,status:'PENDING',approval:null,resolution:null});return {...persist(root,project,head,state,'propose '+c.id),candidate_sha256,record_status:'PENDING'};
}
export function decide(root,project,head,input,evidenceFile=null){
 need(exact(input,['id','candidate_sha256','action','reviewer','reason'])&&id(input.id)&&sha(input.candidate_sha256)&&['APPROVE','REJECT','REVOKE'].includes(input.action),'invalid explicit decision');const stamp=review({reviewer:input.reviewer,reason:input.reason});const state=load(root,project,head),rs=state.records,r=find(rs,input.id);need(r&&r.candidate_sha256===input.candidate_sha256,'candidate pin mismatch');
 if(input.action==='APPROVE'){need(r.status==='PENDING','only pending may be approved');evidence(evidenceFile,project,r.candidate);const a=activeFor(rs,r.candidate.key);need(r.candidate.supersedes===(a?.candidate.id??null),'active conflict; reject and repropose');if(a){a.status='SUPERSEDED';a.resolution=stamp;}r.status='APPROVED';r.approval=stamp;}
 else if(input.action==='REJECT'){need(r.status==='PENDING','only pending may be rejected');r.status='REJECTED';r.resolution=stamp;}
 else {need(r.status==='APPROVED','only active may be revoked');r.status='REVOKED';r.resolution=stamp;}
 return {...persist(root,project,head,state,input.action+' '+r.candidate.id),record_status:r.status};
}
export function lookup(root,project,head,query,evidenceFile){
 need(exact(query,['key','scope','evidence_sha256'])&&id(query.key)&&sha(query.evidence_sha256),'invalid lookup');const s=scope(query.scope),r=activeFor(load(root,project,head).records,query.key);
 const base={project_id:project,head,automatic_application:false,model_calls:0,currentness:'CALLER_RECHECK_REQUIRED',approval_authentication:'CALLER_REQUIRED'};
 if(!r||!equal(r.candidate.scope,s)||r.candidate.evidence_sha256!==query.evidence_sha256)return {...base,status:'NO_MATCH',lesson:null};
 evidence(evidenceFile,project,r.candidate);return {...base,status:'ADVISORY_ONLY',lesson:r.candidate.lesson,kind:r.candidate.kind,candidate_id:r.candidate.id,approval:r.approval};
}
export function inspectLearning(root,project,head,sequence=null){return {status:'READ_ONLY',project_id:project,head,sequence,records:load(root,project,head,sequence).records,automatic_application:false,model_calls:0};}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 try{const [mode,root,project,head,arg,ev]=process.argv.slice(2);const n=process.argv.length;let out;
  if(mode==='propose'&&n===8)out=propose(root,project,head,parse(read(arg)),ev);
  else if(mode==='decide'&&[7,8].includes(n)){const d=parse(read(arg));need((d.action==='APPROVE')===(n===8),'approval requires evidence; other decisions do not');out=decide(root,project,head,d,ev);}
  else if(mode==='lookup'&&n===8)out=lookup(root,project,head,parse(read(arg)),ev);
  else if(mode==='inspect'&&n===6)out=inspectLearning(root,project,head);
  else if(mode==='restore-preview'&&n===7&&/^\d+$/.test(arg)&&sha(head))out=inspectLearning(root,project,head,Number(arg));
  else throw Error('usage: continuous-learning.mjs propose|lookup ROOT PROJECT HEAD INPUT EVIDENCE | decide ROOT PROJECT HEAD DECISION [EVIDENCE] | inspect ROOT PROJECT HEAD | restore-preview ROOT PROJECT HEAD SEQUENCE');console.log(JSON.stringify(out,null,2));
 }catch(e){console.error(e.message);process.exitCode=1;}
}
