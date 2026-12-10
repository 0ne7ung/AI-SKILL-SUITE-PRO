// Descriptive paired summary; no model execution or parity verdict.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export function summarize(input){
 if(!input||!Array.isArray(input.runs)||!input.runs.length)throw Error("nonempty runs required");
 const arms=["baseline","upstream","suite"],groups=new Map();
 for(const r of input.runs){
  if(!r||typeof r.case_id!=="string"||!r.case_id||!Number.isSafeInteger(r.repeat)||r.repeat<1||!arms.includes(r.arm)||typeof r.condition_id!=="string"||!r.condition_id||!["PASS","FAIL","NOT_RUN","UNSUPPORTED"].includes(r.status)||typeof r.critical_failure!=="boolean"||typeof r.evidence!=="string"||!r.evidence.trim())throw Error("invalid run");
  for(const k of ["tokens","duration_ms"])if(r[k]!==null&&(!Number.isSafeInteger(r[k])||r[k]<0))throw Error("invalid metric");
  if(r.status==="PASS"&&r.critical_failure)throw Error("critical failure cannot pass");
  const key=JSON.stringify([r.case_id,r.repeat]);if(!groups.has(key))groups.set(key,new Map());const g=groups.get(key);if(g.has(r.arm))throw Error("duplicate arm");g.set(r.arm,r);
 }
 const paired=[],excluded=[];
 for(const [key,g] of groups){if(g.size!==3){excluded.push({key,reason:"missing arm"});continue}const rs=arms.map(a=>g.get(a));if(new Set(rs.map(r=>r.condition_id)).size!==1){excluded.push({key,reason:"condition mismatch"});continue}if(rs.some(r=>!["PASS","FAIL"].includes(r.status))){excluded.push({key,reason:"not executed"});continue}paired.push(rs);}
 const summary=Object.fromEntries(arms.map((a,i)=>[a,{n:paired.length,passes:paired.filter(rs=>rs[i].status==="PASS").length,success_rate:paired.length?paired.filter(rs=>rs[i].status==="PASS").length/paired.length:null}]));
 const metric=k=>{const m=paired.filter(rs=>rs.every(r=>r[k]!==null));return {n:m.length,means:Object.fromEntries(arms.map((a,i)=>[a,m.length?m.reduce((s,rs)=>s+rs[i][k],0)/m.length:null]))}};
 return {paired:paired.length,excluded,summary,paired_suite_minus_upstream:paired.length?summary.suite.success_rate-summary.upstream.success_rate:null,critical_suite_failures:input.runs.filter(r=>r.arm==="suite"&&r.critical_failure).length,tokens:metric("tokens"),duration_ms:metric("duration_ms"),verdict:"DESCRIPTIVE_ONLY_NO_PARITY_CLAIM"};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{if(process.argv.length!==3)throw Error('usage: node summarize-upstream-benchmark.mjs results.json');console.log(JSON.stringify(summarize(JSON.parse(readFileSync(process.argv[2],'utf8'))),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
