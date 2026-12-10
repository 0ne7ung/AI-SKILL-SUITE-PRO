// Offline JSON helper; no writes or external requests.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export function dataProfile(x){
 if(!x||!Array.isArray(x.rows)||!x.rows.length||typeof x.key!=="string"||!x.key.trim())throw Error("nonempty rows and key required");
 const keys=new Set();let missing=0,duplicate=0,invalid=0,num=0,den=0;
 for(const r of x.rows){if(!r||typeof r!=="object"||Array.isArray(r))throw Error("row object required");const k=Object.hasOwn(r,x.key)?r[x.key]:null;if(k===null||typeof k==="string"&&!k.trim())missing++;else if(typeof k!=="string"&&!Number.isSafeInteger(k))invalid++;else{const tag=JSON.stringify([typeof k,k]);if(keys.has(tag))duplicate++;keys.add(tag);}
 if(!Number.isSafeInteger(r.numerator)||!Number.isSafeInteger(r.denominator)||r.numerator<0||r.denominator<0||r.numerator>r.denominator){invalid++;continue;}num+=r.numerator;den+=r.denominator;if(!Number.isSafeInteger(num)||!Number.isSafeInteger(den))throw Error("unsafe sum");}
 const valid=missing===0&&duplicate===0&&invalid===0&&den>0;
 return {rows:x.rows.length,missing_keys:missing,duplicate_keys:duplicate,invalid_fields:invalid,numerator_sum:num,denominator_sum:den,ratio:valid?num/den:null,checks_pass:valid};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){try{if(process.argv.length!==3)throw Error('usage: node profile-data.mjs input.json');const input=JSON.parse(readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));const result=dataProfile(input);console.log(JSON.stringify(result,null,2));if(result.checks_pass===false)process.exitCode=2;}catch(e){console.error(e.message);process.exitCode=1;}}
