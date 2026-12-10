// Offline JSON helper; no writes or external requests.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export function reviewQueue(x){
 const day=s=>{if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error("invalid date");const d=new Date(s+"T00:00:00Z");if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==s)throw Error("invalid calendar date");return d.getTime()};
 if(!x||!Array.isArray(x.items))throw Error("items required");const asOf=day(x.as_of),seen=new Set(),intervals={again:1,hard:2,good:4,easy:7};
 const result=x.items.map(i=>{if(!i||typeof i.id!=="string"||!i.id.trim()||seen.has(i.id)||!Object.hasOwn(intervals,i.grade))throw Error("invalid review item");seen.add(i.id);const start=day(i.last_review);if(start>asOf)throw Error("future review");const next=start+intervals[i.grade]*86400000;const iso=new Date(next).toISOString();if(!/^\d{4}-/.test(iso))throw Error("date overflow");return {id:i.id,next_review:iso.slice(0,10),due:next<=asOf}});
 return {items:result.sort((a,b)=>a.next_review.localeCompare(b.next_review)||a.id.localeCompare(b.id)),policy:"illustrative_fixed_intervals",scheduled:false};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){try{if(process.argv.length!==3)throw Error('usage: node review-queue.mjs input.json');const input=JSON.parse(readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));const result=reviewQueue(input);console.log(JSON.stringify(result,null,2));if(result.checks_pass===false)process.exitCode=2;}catch(e){console.error(e.message);process.exitCode=1;}}
