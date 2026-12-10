// Offline JSON helper; no writes or external requests.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export function checkPlan(x){
 if(!x||!Array.isArray(x.steps)||!x.steps.length||x.steps.length>5000)throw Error("1..5000 steps required");
 const ids=new Map(),targets=new Set();
 for(const s of x.steps){if(!s||typeof s.id!=="string"||! /^[A-Za-z0-9_-]+$/.test(s.id)||ids.has(s.id)||typeof s.target!=="string"||!Array.isArray(s.depends_on)||new Set(s.depends_on).size!==s.depends_on.length||s.depends_on.some(d=>typeof d!=="string"))throw Error("invalid or duplicate step");
 const parts=s.target.split("/");if(parts.some(p=>!p||p==="."||p===".."||! /^[A-Za-z0-9_\-.]+$/.test(p)||p.endsWith(".")||/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(p)))throw Error("unsafe target");
 const key=s.target.toLowerCase();if(targets.has(key))throw Error("duplicate target");for(const t of targets)if(key.startsWith(t+"/")||t.startsWith(key+"/"))throw Error("overlapping targets");targets.add(key);ids.set(s.id,s);}
 const degree=new Map(),children=new Map();for(const s of ids.values()){degree.set(s.id,s.depends_on.length);for(const d of s.depends_on){if(!ids.has(d))throw Error("missing dependency");if(!children.has(d))children.set(d,[]);children.get(d).push(s.id)}}
 const queue=[...ids.keys()].filter(id=>degree.get(id)===0),order=[];for(let i=0;i<queue.length;i++){const id=queue[i];order.push(id);for(const child of children.get(id)??[]){degree.set(child,degree.get(child)-1);if(degree.get(child)===0)queue.push(child)}}if(order.length!==ids.size)throw Error("dependency cycle");
 return {order,checks_pass:true,actual_execution:"NOT_RUN",filesystem_verification:"NOT_RUN"};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){try{if(process.argv.length!==3)throw Error('usage: node check-plan.mjs input.json');const input=JSON.parse(readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));const result=checkPlan(input);console.log(JSON.stringify(result,null,2));if(result.checks_pass===false)process.exitCode=2;}catch(e){console.error(e.message);process.exitCode=1;}}
