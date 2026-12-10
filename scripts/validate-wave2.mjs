// Suite draft structure check (restricted frontmatter, not full YAML validator).
import { readFileSync, readdirSync } from "node:fs";
import { resolve, relative, sep } from "node:path";
function validateWave(data,ids) {
 const errors=[],assert=(v,m)=>{if(!v)errors.push(m)};
 for(const id of ids){
 const p=`skills/${id}/SKILL.md`,c=data[p]??"",m=c.match(/^---\nname: ([a-z0-9-]+)\ndescription: ("[^\n]+")\nmetadata:\n  version: "([^"\n]+)"\n---\n/);
 assert(m&&m[1]===id&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)&&id.length<=64,id+" metadata/name");
 if(m)try{const d=JSON.parse(m[2]);assert(typeof d==="string"&&d.trim().length>0&&d.length<=1024,id+" description")}catch{errors.push(id+" description parse")}
 assert(c.split("\n").length<500,id+" line limit");
 for(const h of ["## 목적과 적용 범위","## 시작 상태","## 실행 절차","## 실패·예외·중단","## 완료 증거","## 필요할 때 읽을 자료"])assert(c.includes(h),id+" missing "+h);
 const refs=[...c.matchAll(/\]\((references\/[^)]+)\)/g)].map(x=>x[1]);
 assert(refs.length>=1&&new Set(refs).size===refs.length,id+" refs");
 for(const ref of refs)assert(/^references\/[a-z0-9-]+\.md$/.test(ref)&&typeof data[`skills/${id}/${ref}`]==="string"&&data[`skills/${id}/${ref}`].trim(),id+" broken ref "+ref);
 assert(!/\$CLAUDE_(?:SESSION_ID|SKILL_DIR|PROJECT_DIR)|allowed-tools:/.test(c),id+" host-only directive");
 try{const e=JSON.parse(data[`evals/${id}/cases.json`]);assert(e.skill_id===id&&e.status==="NOT_RUN"&&Array.isArray(e.cases),id+" eval metadata");
 assert(new Set(e.cases.map(x=>x.id)).size===e.cases.length,id+" duplicate case");
 for(const [k,n] of Object.entries({positive:3,negative:2,boundary:1,behavior:2}))assert(e.cases.filter(x=>x.kind===k).length===n,id+" count "+k);
 assert(e.cases.length===8,id+" unexpected case");
 for(const x of e.cases){
 assert(typeof x.id==="string"&&x.id.length>0&&typeof x.prompt==="string"&&x.prompt.trim().length>0,id+" case ID/prompt");
 if(x.kind==="behavior"){assert(x.fixture&&typeof x.fixture==="object"&&Array.isArray(x.checks)&&x.checks.length>=2&&x.checks.some(y=>y.critical===true),id+" behavior checks");assert(new Set(x.checks.map(y=>y.id)).size===x.checks.length,id+" duplicate check");for(const y of x.checks)assert(typeof y.id==="string"&&typeof y.expectation==="string"&&y.expectation.trim()&&typeof y.critical==="boolean"&&["deterministic_oracle","evidence_review"].includes(y.method),id+" bad check")}
 else{assert(typeof x.expected_activation==="boolean"&&typeof x.why==="string"&&x.why.trim()&&["development","reserved"].includes(x.set),id+" trigger");if(x.kind==="positive")assert(x.expected_activation===true,id+" positive");if(x.kind==="negative")assert(x.expected_activation===false,id+" negative")}
 }
 }catch(e){errors.push(id+" eval parse: "+e.message)}
 }
 return errors;
}
const root=resolve(process.argv[2]??".");
const ids=["ai-efficiency-pro","ai-orchestration-pro","planning-pro","debugging-pro","quality-testing-pro","developer-pro","security-pro"];
const data={};let readError=false;
for(const id of ids){
 for(const dir of [`skills/${id}`,`skills/${id}/references`,`evals/${id}`]){
  try{for(const item of readdirSync(resolve(root,dir),{withFileTypes:true})){
   if(item.isFile()){const path=resolve(root,dir,item.name);data[relative(root,path).split(sep).join("/")]=readFileSync(path,"utf8").replace(/\r\n/g,"\n")}
  }}catch(e){console.error(dir+": "+e.message);readError=true}
 }
}
const errors=validateWave(data,ids);
console.log(JSON.stringify({skills:ids.length,errors,static_pass:errors.length===0&&!readError},null,2));
if(errors.length||readError)process.exitCode=1;
