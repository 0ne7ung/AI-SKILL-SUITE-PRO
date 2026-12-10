// Offline semantic gate for individual trigger/behavior/transfer records.
// Does not execute a model, validate full JSON Schema, or authenticate evidence content.
import { readFileSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, relative, isAbsolute, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
const statuses=new Set(['PASS','FAIL','NOT_RUN','UNSUPPORTED']);
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
function verifyRef(ref,root){
 const m=typeof ref==='string'&&/^sha256:([a-f0-9]{64}):([A-Za-z0-9_./-]+)$/.exec(ref);
 if(!m)throw Error('invalid evidence reference');
 const parts=m[2].split('/');if(parts.some(p=>!p||p==='.'||p==='..'||p.endsWith('.')))throw Error('unsafe evidence path');
 let p=realpathSync(root);const base=p;
 for(const part of parts){p=resolve(p,part);if(lstatSync(p).isSymbolicLink())throw Error('symlink evidence');}
 const rel=relative(base,realpathSync(p));if(!rel||isAbsolute(rel)||rel==='..'||rel.startsWith('..'+sep))throw Error('outside evidence root');
 const st=lstatSync(p);if(!st.isFile()||st.size>10*1024*1024)throw Error('evidence must be a bounded regular file');
 const hash=createHash('sha256').update(readFileSync(p)).digest('hex');if(hash!==m[1])throw Error('evidence hash mismatch');
}
export function selectCase(container,record){
 if(!container||!record)throw Error('case and record required');
 if(!Array.isArray(container.cases))return container;
 const hits=container.cases.filter(c=>c&&c.id===record.case_id&&(c.skill_id??container.skill_id)===record.skill_id);
 if(hits.length!==1)throw Error('case selection must be unique');
 return {...hits[0],skill_id:hits[0].skill_id??container.skill_id};
}
export function validateEvidence(record,definition,root){
 const errors=[];const require=(condition,msg)=>{if(!condition)errors.push(msg)};
 if(!record||!definition||!Array.isArray(record.checks)||!record.activation)return ['invalid record or case definition'];
 const trigger=['positive','negative','boundary'].includes(definition.kind);
 const kind=trigger?'trigger':definition.kind;
 require(['trigger','behavior','transfer'].includes(kind),'unsupported case kind');
 require(record.case_id===definition.id&&record.skill_id===definition.skill_id&&record.case_type===kind,'case identity mismatch');
 require(['baseline','with_skill','explicit'].includes(record.mode),'unsupported mode');
 require(statuses.has(record.status),'invalid run status');
 const executed=['PASS','FAIL'].includes(record.status);
 require(executed?record.blocker===null:nonempty(record.blocker),'invalid blocker');
 const expected=record.mode==='baseline'?false:record.mode==='explicit'?true:trigger?definition.expected_activation:true;
 require(record.activation.expected===expected,'activation expectation mismatch');
 require([true,false,null].includes(record.activation.observed),'invalid activation observation');
 function evidence(refs,needed,label){
  if(!Array.isArray(refs)||(needed&&refs.length===0)){errors.push(label+' missing evidence');return;}
  for(const ref of refs){try{verifyRef(ref,root)}catch(e){errors.push(label+': '+e.message)}}
 }
 evidence(record.activation.evidence,record.activation.observed!==null,'activation');
 const expectedChecks=trigger?[{id:'activation',critical:true}]:definition.checks;
 if(!Array.isArray(expectedChecks)||!expectedChecks.length||new Set(expectedChecks.map(c=>c.id)).size!==expectedChecks.length)return [...errors,'invalid case checks'];
 const map=new Map(expectedChecks.map(c=>[c.id,c]));const seen=new Set();
 for(const c of record.checks){
  if(!c||typeof c.id!=='string'){errors.push('invalid check');continue;}
  require(!seen.has(c.id),'duplicate check: '+c.id);seen.add(c.id);
  require(map.has(c.id)&&map.get(c.id).critical===c.critical,'unexpected check or critical flag: '+c.id);
  require(statuses.has(c.status),'invalid check status: '+c.id);
  evidence(c.evidence,['PASS','FAIL'].includes(c.status),c.id);
 }
 if(executed)require(seen.size===map.size&&[...map.keys()].every(k=>seen.has(k)),'required checks missing');
 if(record.status==='PASS'){
  require(record.activation.observed===expected,'activation not proven');
  require(record.checks.every(c=>c&&c.status==='PASS'),'nonpassing check');
 }
 if(record.status==='FAIL')require(record.checks.some(c=>c&&c.status==='FAIL')||(record.activation.observed!==null&&record.activation.observed!==expected),'failure not demonstrated');
 if(trigger&&executed){const c=record.checks.find(c=>c&&c.id==='activation');if(c)require(record.activation.observed!==null&&c.status===(record.activation.observed===expected?'PASS':'FAIL'),'trigger result inconsistent');}
 return errors;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{if(process.argv.length!==5)throw Error('usage: node validate-eval-evidence.mjs result.json case.json evidence-root');
 const read=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''));const record=read(process.argv[2]);const errors=validateEvidence(record,selectCase(read(process.argv[3]),record),process.argv[4]);
 console.log(JSON.stringify({semantic_pass:errors.length===0,errors,model_execution:'NOT_RUN',evidence_authenticity:'NOT_VERIFIED'},null,2));if(errors.length)process.exitCode=2;
 }catch(e){console.error(e.message);process.exitCode=1;}
}
