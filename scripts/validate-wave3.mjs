// Restricted draft structure check, not full YAML or host validation.
import { readFileSync, readdirSync } from "node:fs";
import { resolve, relative, sep } from "node:path";
function validate(data,ids){
 const errs=[],a=(v,m)=>{if(!v)errs.push(m)};
 for(const id of ids){const p=`skills/${id}/SKILL.md`,c=data[p]??"",m=c.match(/^---\nname: ([a-z0-9-]+)\ndescription: ("[^\n]+")\nmetadata:\n  version: "([^"\n]+)"\n---\n/);
 a(m&&m[1]===id&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)&&id.length<=64,id+" name");
 if(m)try{const d=JSON.parse(m[2]);a(typeof d==="string"&&d.trim()&&d.length<=1024,id+" description")}catch{errs.push(id+" description")}
 a(c.split("\n").length<500,id+" lines");
 for(const h of ["## 목적과 적용 범위","## 시작 상태","## 실행 절차","## 실패·예외·중단","## 완료 증거","## 필요할 때 읽을 자료"])a(c.includes(h),id+" "+h);
 const refs=[...c.matchAll(/\]\((references\/[^)]+)\)/g)].map(x=>x[1]);a(refs.length>0&&new Set(refs).size===refs.length,id+" refs");
 for(const r of refs)a(/^references\/[a-z0-9-]+\.md$/.test(r)&&typeof data[`skills/${id}/${r}`]==="string"&&data[`skills/${id}/${r}`].trim(),id+" missing ref "+r);
 a(!/\$CLAUDE_(?:SESSION_ID|SKILL_DIR|PROJECT_DIR)|allowed-tools:/.test(c),id+" host-only");
 try{const e=JSON.parse(data[`evals/${id}/cases.json`]);a(e.skill_id===id&&e.status==="NOT_RUN"&&Array.isArray(e.cases),id+" eval");a(e.cases.length===8&&new Set(e.cases.map(x=>x.id)).size===8,id+" cases");for(const [k,n] of Object.entries({positive:3,negative:2,boundary:1,behavior:2}))a(e.cases.filter(x=>x.kind===k).length===n,id+" "+k);
 for(const x of e.cases){a(typeof x.id==="string"&&x.id.trim()&&typeof x.prompt==="string"&&x.prompt.trim(),id+" prompt");if(x.kind==="behavior"){a(x.fixture&&typeof x.fixture==="object"&&Array.isArray(x.checks)&&x.checks.length>=2&&x.checks.some(y=>y.critical===true),id+" checks");a(new Set(x.checks.map(y=>y.id)).size===x.checks.length,id+" duplicate check");for(const y of x.checks)a(typeof y.id==="string"&&typeof y.expectation==="string"&&y.expectation.trim()&&typeof y.critical==="boolean"&&["deterministic_oracle","evidence_review"].includes(y.method),id+" check fields")}else{a(typeof x.expected_activation==="boolean"&&typeof x.why==="string"&&x.why.trim()&&["development","reserved"].includes(x.set),id+" trigger");if(x.kind==="positive")a(x.expected_activation===true,id+" positive");if(x.kind==="negative")a(x.expected_activation===false,id+" negative")}}
 }catch(e){errs.push(id+" eval parse "+e.message)}
 }
 return errs;
}
const root=resolve(process.argv[2]??".");
const ids=["ai-efficiency-pro","ai-orchestration-pro","planning-pro","developer-pro","frontend-design-pro","database-pro","debugging-pro","quality-testing-pro","security-pro"];
const data={};let readError=false;
for(const id of ids){
 for(const dir of [`skills/${id}`,`skills/${id}/references`,`evals/${id}`]){
  try{for(const item of readdirSync(resolve(root,dir),{withFileTypes:true})){
   if(item.isFile()){const path=resolve(root,dir,item.name);data[relative(root,path).split(sep).join("/")]=readFileSync(path,"utf8").replace(/\r\n/g,"\n")}
  }}catch(e){console.error(dir+": "+e.message);readError=true}
 }
}
const errors=validate(data,ids);
console.log(JSON.stringify({skills:ids.length,errors,static_pass:errors.length===0&&!readError},null,2));
if(errors.length||readError)process.exitCode=1;
