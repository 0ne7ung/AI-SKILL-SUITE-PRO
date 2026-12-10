// Restricted pilot structural validator. Not an official YAML parser or host test.
import { readFileSync, readdirSync } from "node:fs";
import { resolve, relative, sep } from "node:path";
function validatePilot(data, ids){
 const errors=[];
 const assert=(v,m)=>{if(!v)errors.push(m)};
 const skillPaths=Object.keys(data).filter(p=>/^skills\/[^/]+\/SKILL\.md$/.test(p));
 assert(skillPaths.length===ids.length,"skill count");
 for(const id of ids){
  const p=`skills/${id}/SKILL.md`,c=data[p]??"";
  const m=c.match(/^---\nname: ([a-z0-9-]+)\ndescription: ("[^\n]+")\nmetadata:\n  version: "([^"\n]+)"\n---\n/);
  assert(!!m,`${id} restricted frontmatter`);if(m){assert(m[1]===id&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)&&id.length<=64,`${id} name`);try{const d=JSON.parse(m[2]);assert(typeof d==="string"&&d.length>0&&d.length<=1024,`${id} description`)}catch{errors.push(`${id} description parse`)}}
  assert(c.split("\n").length<500,`${id} length`);
  for(const h of ["## 목적과 적용 범위","## 시작 상태","## 실행 절차","## 실패·예외·중단","## 완료 증거","## 필요할 때 읽을 자료"])assert(c.includes(h),`${id} missing ${h}`);
  const refs=[...c.matchAll(/\]\((references\/[^)]+)\)/g)].map(x=>x[1]);assert(refs.length>=1,`${id} references`);
  for(const ref of refs)assert(!ref.includes("..")&&!!data[`skills/${id}/${ref}`],`${id} broken ref ${ref}`);
  assert(!/\$CLAUDE_(?:SESSION_ID|SKILL_DIR|PROJECT_DIR)|allowed-tools:/.test(c),`${id} host-only directive`);
  try{const e=JSON.parse(data[`evals/${id}/cases.json`]);assert(e.skill_id===id&&e.status==="NOT_RUN",`${id} eval metadata`);
   assert(new Set(e.cases.map(x=>x.id)).size===e.cases.length,`${id} duplicate case`);
   const counts={positive:3,negative:2,boundary:1,behavior:2};
   for(const [k,v] of Object.entries(counts))assert(e.cases.filter(x=>x.kind===k).length===v,`${id} ${k} count`);
   for(const x of e.cases){assert(typeof x.prompt==="string"&&x.prompt.length>0,`${id} prompt`);if(x.kind==="behavior"){assert(x.fixture&&x.checks.length>=2&&x.checks.some(y=>y.critical),`${id} behavior checks`);assert(new Set(x.checks.map(y=>y.id)).size===x.checks.length,`${id} duplicate check`)}else{assert(typeof x.expected_activation==="boolean"&&!!x.why&&["development","reserved"].includes(x.set),`${id} trigger definition`);if(x.kind==="positive")assert(x.expected_activation===true,`${id} positive expectation`);if(x.kind==="negative")assert(x.expected_activation===false,`${id} negative expectation`)}}
  }catch(e){errors.push(`${id} eval parse: ${e.message}`)}
 }
 return errors;
}
const root=resolve(process.argv[2]??".");
const ids=["ai-efficiency-pro","ai-orchestration-pro","planning-pro","debugging-pro","quality-testing-pro"];
const data={};
for(const id of ids){
 for(const dir of [`skills/${id}`,`skills/${id}/references`,`evals/${id}`]){
  try{for(const item of readdirSync(resolve(root,dir),{withFileTypes:true})){
   if(item.isFile()){const path=resolve(root,dir,item.name);data[relative(root,path).split(sep).join("/")]=readFileSync(path,"utf8").replace(/\r\n/g,"\n")}
  }}catch(e){console.error(dir+": "+e.message);process.exitCode=1}
 }
}
const errors=validatePilot(data,ids);
console.log(JSON.stringify({errors,static_pass:errors.length===0&&!process.exitCode},null,2));
if(errors.length)process.exitCode=1;
