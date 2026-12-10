import assert from 'node:assert/strict';
import { mkdtempSync,writeFileSync,rmSync,symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { validateEvidence,selectCase } from '../scripts/validate-eval-evidence.mjs';
import { officeCheck } from '../skills/office-productivity-pro/scripts/check-office.mjs';
const root=mkdtempSync(join(tmpdir(),'suite-evidence-'));
let count=0;
try{
 const body='synthetic evidence only\n';writeFileSync(join(root,'log.txt'),body);
 const hash=createHash('sha256').update(body).digest('hex');const ref='sha256:'+hash+':log.txt';
 const def={id:'T01',skill_id:'debugging-pro',kind:'behavior',checks:[{id:'c1',critical:true},{id:'c2',critical:false}]};
 const base={case_id:'T01',skill_id:'debugging-pro',case_type:'behavior',mode:'with_skill',status:'PASS',blocker:null,activation:{expected:true,observed:true,evidence:[ref]},checks:[{id:'c1',critical:true,status:'PASS',evidence:[ref]},{id:'c2',critical:false,status:'PASS',evidence:[ref]}]};
 const check=(mut,pass,d=def)=>{const r=structuredClone(base);mut(r);assert.equal(validateEvidence(r,d,root).length===0,pass);count++;};
 check(()=>{},true);
 assert.equal(selectCase({skill_id:'debugging-pro',cases:[{id:'T01',kind:'behavior'}]},base).skill_id,'debugging-pro');count++;
 assert.equal(selectCase({cases:[def]},base).id,'T01');count++;
 assert.throws(()=>selectCase({cases:[def,def]},base));count++;
 check(r=>r.checks.pop(),false);
 check(r=>r.checks[0].critical=false,false);
 check(r=>r.checks[1].id='c1',false);
 check(r=>r.checks[0].evidence=[],false);
 check(r=>r.activation.observed=null,false);
 check(r=>r.activation.observed=false,false);
 check(r=>r.activation.evidence=[],false);
 check(r=>r.checks[0].evidence=['sha256:'+hash+':../log.txt'],false);
 check(r=>r.checks[0].evidence=['sha256:'+'0'.repeat(64)+':log.txt'],false);
 check(r=>r.checks[0].evidence=['sha256:'+hash+':missing.txt'],false);
 check(r=>r.checks[0].status='FAIL',false);
 check(r=>r.status='FAIL',false);
 check(r=>{r.status='FAIL';r.checks[0].status='FAIL'},true);
 check(r=>{r.mode='baseline';r.activation.expected=false;r.activation.observed=false},true);
 check(r=>{r.status='NOT_RUN';r.blocker='host unavailable';r.activation.observed=null;r.activation.evidence=[];r.checks=[]},true);
 check(r=>{r.status='NOT_RUN';r.checks=[]},false);
 check(r=>r.case_id='other',false);
 check(r=>{r.case_type='trigger';r.activation.expected=false;r.activation.observed=false;r.checks=[{id:'activation',critical:true,status:'PASS',evidence:[ref]}]},true,{id:'T01',skill_id:'debugging-pro',kind:'negative',expected_activation:false});
 check(r=>{r.case_type='trigger';r.activation.expected=false;r.activation.observed=true;r.checks=[{id:'activation',critical:true,status:'PASS',evidence:[ref]}]},false,{id:'T01',skill_id:'debugging-pro',kind:'negative',expected_activation:false});
 if(process.platform!=='win32'){symlinkSync(join(root,'log.txt'),join(root,'link.txt'));check(r=>r.checks[0].evidence=['sha256:'+hash+':link.txt'],false);}
 const cell=(cell,formula,cached)=>({rows:[1],reported_total:1,formula_cells:[{cell,formula,cached}]});
 for(const x of [cell('nonsense','=A1',1),cell('XFE1','=A1',1),cell('A1048577','=A1',1),cell('A1','=',1),cell('A1','=A1',{}),cell('A1','=A1',[])]){assert.throws(()=>officeCheck(x));count++;}
 const dup=cell('a1','=B1',1);dup.formula_cells.push({cell:'A1',formula:'=B1',cached:1});assert.throws(()=>officeCheck(dup));count++;
 assert.equal(officeCheck(cell('XFD1048576','=A1',true)).checks_pass,true);count++;
 console.log(JSON.stringify({passed:count,failed:0,scope:'synthetic evidence and office regression'}));
}finally{rmSync(root,{recursive:true,force:true});}
