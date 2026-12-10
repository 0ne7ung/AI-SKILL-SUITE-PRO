// Structured local routing; never loads skills, invokes agents or authorizes actions.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const GOALS = Object.freeze({direct:null,context:'ai-efficiency-pro',delegate:'ai-orchestration-pro',plan:'planning-pro',implement:'developer-pro',design:'frontend-design-pro',database:'database-pro',debug:'debugging-pro',verify:'quality-testing-pro',security:'security-pro',research:'deep-research-pro',record:'documentation-pro',gmp:'gmp-manufacturing-pro',office:'office-productivity-pro',analyze:'data-analytics-pro',automate:'automation-pro',learn:'learning-pro'});
const SUPPORT = Object.freeze({document_format:'office-productivity-pro',data_analysis:'data-analytics-pro',code_integration:'developer-pro',failure_reproduction:'debugging-pro',independent_checks:'quality-testing-pro',database_contract:'database-pro',external_facts:'deep-research-pro',durable_record:'documentation-pro',implementation_plan:'planning-pro'});
const RISKS = Object.freeze({gxp:'gmp-manufacturing-pro',security:'security-pro'});
const SKILLS = new Set(Object.values(GOALS).filter(Boolean));
const own = (obj,k)=>typeof k==='string'&&Object.hasOwn(obj,k);
const unique = xs=>[...new Set(xs)];
const validList = (xs,has)=>Array.isArray(xs)&&xs.length<=16&&xs.every(has)&&unique(xs).length===xs.length;
const requireThat=(ok,msg)=>{if(!ok)throw Error(msg);};
export function planRoute(x){
 const keys=['goal','needs','risks','source_scope','available','loaded','max_new_skills'];
 requireThat(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k)),'invalid routing fields');
 requireThat(own(GOALS,x.goal),'unknown goal');
 requireThat(validList(x.needs,n=>own(SUPPORT,n)),'invalid or duplicate support need');
 requireThat(validList(x.risks,r=>own(RISKS,r)),'invalid or duplicate risk');
 requireThat(['provided_only','external_permitted'].includes(x.source_scope),'invalid source scope');
 requireThat(validList(x.available,s=>SKILLS.has(s))&&validList(x.loaded,s=>SKILLS.has(s)&&x.available.includes(s)),'invalid skill inventory');
 requireThat(Number.isSafeInteger(x.max_new_skills)&&x.max_new_skills>=0&&x.max_new_skills<=16,'invalid load budget');
 const primary=GOALS[x.goal], required=unique([primary,...x.risks.map(r=>RISKS[r])].filter(Boolean));
 const optional=unique(x.needs.map(n=>SUPPORT[n])).filter(s=>!required.includes(s));
 const reasons=s=>s==='deep-research-pro'&&x.source_scope==='provided_only'?'source_scope':!x.available.includes(s)?'unavailable':null;
 const blocked=required.flatMap(skill=>{const reason=reasons(skill);return reason?[{skill,reason}]:[];});
 const requiredNew=required.filter(s=>!x.loaded.includes(s));
 if(requiredNew.length>x.max_new_skills)blocked.push({skill:null,reason:'required_budget'});
 const base={primary,required,blocked,selected:[],load:[],reuse:[],deferred:[],agent_calls:0,execution:'NOT_RUN',classification:'CALLER_SUPPLIED',approval:'NOT_GRANTED'};
 if(blocked.length)return {...base,status:'BLOCKED_REQUIRED',deferred:optional.map(skill=>({skill,reason:'required_unresolved'}))};
 const selected=[...required],deferred=[];let remaining=x.max_new_skills-requiredNew.length;
 for(const skill of optional){
  const reason=reasons(skill)||(!x.loaded.includes(skill)&&remaining===0?'budget':null);
  if(reason){deferred.push({skill,reason});continue;}
  selected.push(skill);if(!x.loaded.includes(skill))remaining--;
 }
 return {...base,status:deferred.length?'REVIEW_DEFERRED':selected.length?'READY_PLAN':'DIRECT',selected,load:selected.filter(s=>!x.loaded.includes(s)),reuse:selected.filter(s=>x.loaded.includes(s)),deferred};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 try{requireThat(process.argv.length===3,'usage: node route-plan.mjs input.json');const p=process.argv[2],st=fs.lstatSync(p);requireThat(st.isFile()&&st.size<=65536,'bounded regular input required');const b=fs.readFileSync(p);requireThat(b.length<=65536,'input too large');const r=planRoute(JSON.parse(b.toString('utf8').replace(/^\uFEFF/,'')));console.log(JSON.stringify(r,null,2));if(r.status==='BLOCKED_REQUIRED')process.exitCode=2;}
 catch(e){console.error(e.message);process.exitCode=1;}
}
