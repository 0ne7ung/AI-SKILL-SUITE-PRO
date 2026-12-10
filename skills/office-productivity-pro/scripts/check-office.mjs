// Offline JSON helper; no writes or external requests.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export function officeCheck(x){
 if(!x||!Array.isArray(x.rows)||!Number.isSafeInteger(x.reported_total)||!Array.isArray(x.formula_cells))throw Error("expected rows, reported_total, formula_cells");
 if(x.rows.some(n=>!Number.isSafeInteger(n)))throw Error("only safe integer rows supported");
 let sum=0;for(const n of x.rows){sum+=n;if(!Number.isSafeInteger(sum))throw Error("unsafe sum")}
 const formulaIssues=[],seen=new Set();
 const errors=new Set(["#REF!","#DIV/0!","#VALUE!","#NAME?","#N/A","#NUM!","#NULL!","#SPILL!","#CALC!"]);
 for(const f of x.formula_cells){if(!f||typeof f.cell!=="string"||!f.cell||seen.has(f.cell)||typeof f.formula!=="string"||!f.formula.startsWith("=")||!Object.hasOwn(f,"cached"))throw Error("invalid formula snapshot");seen.add(f.cell);if(f.cached===null||f.cached==="")formulaIssues.push({cell:f.cell,issue:"EMPTY_OR_UNAVAILABLE_CACHE"});else if(errors.has(f.cached))formulaIssues.push({cell:f.cell,issue:"CACHED_ERROR"});}
 const delta=sum-x.reported_total;if(!Number.isSafeInteger(delta))throw Error("unsafe delta");
 return {sum,reported_total:x.reported_total,difference:delta,formula_issues:formulaIssues,checks_pass:delta===0&&formulaIssues.length===0,recalculation:"NOT_RUN",rendering:"NOT_RUN"};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){try{if(process.argv.length!==3)throw Error('usage: node check-office.mjs input.json');const input=JSON.parse(readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));const result=officeCheck(input);console.log(JSON.stringify(result,null,2));if(result.checks_pass===false)process.exitCode=2;}catch(e){console.error(e.message);process.exitCode=1;}}
