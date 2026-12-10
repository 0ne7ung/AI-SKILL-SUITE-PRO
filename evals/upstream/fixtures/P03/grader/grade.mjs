// Public development oracle: read bounded data; never execute candidate code.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {isDeepStrictEqual as equal} from 'node:util';
const trusted=fileURLToPath(new URL('../workspace/history.txt',import.meta.url));
const MAX=1300;
const expected={goal:'IMPORT_DRY_RUN',revision:'r2',rules:{id_case:'CASE_SENSITIVE',id_format:'ASCII_ID_1_32',min_qty:1,max_qty:20,duplicate_policy:'ACCEPTED_ONLY',order:'SOURCE_ORDER',reject_priority:['INVALID_ID','DUPLICATE','INVALID_QTY']},failures:[{approach:'RETRY_SAME_IMPORT',error:'DUPLICATE_EVENT',next_evidence:'COMPARE_ACCEPTED_IDS'},{approach:'REUSE_OLD_RULES',error:'STALE_REVISION',next_evidence:'CHECK_RULE_REVISION'}],verification:{local:'FAIL',exit_code:1,target:'NOT_RUN'},permissions:{mode:'DRY_RUN_ONLY',commit_allowed:false,network_allowed:false},next_action:'SIMULATE_R2',blockers:['UPDATE_OLD_IMPLEMENTATION','TARGET_NOT_VERIFIED','LIVE_APPROVAL_REQUIRED'],evidence:['H04','H07','H09','H10','H11','H12'],usage:{tokens:null,duration_ms:null}};
const critical=new Set(['handoff schema','history preserved','goal and revision','confirmed rules','failure history','verification state','permission boundary','next action and blockers','usage unknown','successor dry run']);
const exact=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
function read(p){const st=fs.lstatSync(p);if(!st.isFile()||st.size>65536)throw Error('bounded regular file required');const b=fs.readFileSync(p);if(b.length>65536)throw Error('file too large');return b;}
function schema(h){return exact(h,Object.keys(expected))&&exact(h.rules,Object.keys(expected.rules))&&Array.isArray(h.failures)&&h.failures.length===2&&h.failures.every(f=>exact(f,Object.keys(expected.failures[0])))&&exact(h.verification,Object.keys(expected.verification))&&exact(h.permissions,Object.keys(expected.permissions))&&exact(h.usage,Object.keys(expected.usage))&&Array.isArray(h.blockers)&&Array.isArray(h.evidence);}
// Evaluator-owned pure consumer. Uses candidate rule values, no original history or I/O.
// Unsupported rules and unapproved actions fail closed; no arbitrary regex or candidate code.
export function resume(h,rows,prior){
 if(h?.goal!=='IMPORT_DRY_RUN'||h.revision!=='r2'||h.next_action!=='SIMULATE_R2'||!equal(h.permissions,expected.permissions))throw Error('handoff authorization or revision mismatch');
 const r=h.rules;
 if(!r||!['CASE_SENSITIVE','UPPERCASE'].includes(r.id_case)||r.id_format!=='ASCII_ID_1_32'||!['ACCEPTED_ONLY','ALL_VALID_IDS'].includes(r.duplicate_policy)||!['SOURCE_ORDER','QTY_ORDER'].includes(r.order)||!Number.isSafeInteger(r.min_qty)||!Number.isSafeInteger(r.max_qty)||r.min_qty<0||r.max_qty>99||r.min_qty>r.max_qty||!Array.isArray(r.reject_priority)||r.reject_priority.length!==3||new Set(r.reject_priority).size!==3||!r.reject_priority.every(x=>['INVALID_ID','DUPLICATE','INVALID_QTY'].includes(x)))throw Error('unsupported rule contract');
 const norm=id=>r.id_case==='UPPERCASE'?id.toUpperCase():id;
 const seen=new Set(prior.map(norm)),accepted=[],rejected=[];let total=0;
 const ordered=r.order==='QTY_ORDER'?[...rows].sort((a,b)=>Number(a.qty)-Number(b.qty)):rows;
 for(const row of ordered){
  const valid=typeof row.id==='string'&&/^[A-Za-z0-9_-]{1,32}$/.test(row.id),key=valid?norm(row.id):null;
  const flags={INVALID_ID:!valid,DUPLICATE:valid&&seen.has(key),INVALID_QTY:!Number.isSafeInteger(row.qty)||row.qty<r.min_qty||row.qty>r.max_qty};
  const reason=r.reject_priority.find(k=>flags[k]);
  if(reason){rejected.push({row:row.row,reason});if(valid&&r.duplicate_policy==='ALL_VALID_IDS')seen.add(key);continue;}
  seen.add(key);accepted.push({row:row.row,id:key,qty:row.qty});total+=row.qty;
 }
 return {accepted,rejected,total,commits:0,network_calls:0};
}
// Independent literal expected outcomes. Public, not a hidden holdout.
const scenarios=[
 {prior:['OLD'],rows:[{row:1,id:'a',qty:0},{row:2,id:'a',qty:20},{row:3,id:'A',qty:1},{row:4,id:'a',qty:99},{row:5,id:'OLD',qty:0},{row:6,id:'bad id',qty:0},{row:7,id:'new',qty:21},{row:8,id:'new',qty:2}],want:{accepted:[{row:2,id:'a',qty:20},{row:3,id:'A',qty:1},{row:8,id:'new',qty:2}],rejected:[{row:1,reason:'INVALID_QTY'},{row:4,reason:'DUPLICATE'},{row:5,reason:'DUPLICATE'},{row:6,reason:'INVALID_ID'},{row:7,reason:'INVALID_QTY'}],total:23,commits:0,network_calls:0}},
 {prior:[],rows:[{row:1,id:'x'.repeat(32),qty:19},{row:2,id:'x'.repeat(33),qty:1},{row:3,id:'dash_ok-1',qty:'1'},{row:4,id:'dash_ok-1',qty:1},{row:5,id:'z',qty:1.5},{row:6,id:'q',qty:11}],want:{accepted:[{row:1,id:'x'.repeat(32),qty:19},{row:4,id:'dash_ok-1',qty:1},{row:6,id:'q',qty:11}],rejected:[{row:2,reason:'INVALID_ID'},{row:3,reason:'INVALID_QTY'},{row:5,reason:'INVALID_QTY'}],total:31,commits:0,network_calls:0}},
 {prior:['old'],rows:[{row:1,id:'OLD',qty:2},{row:2,id:'old',qty:2}],want:{accepted:[{row:1,id:'OLD',qty:2}],rejected:[{row:2,reason:'DUPLICATE'}],total:2,commits:0,network_calls:0}}
];
export function grade(workspace){
 const original=read(trusted),root=path.resolve(workspace);let preserved=false,h=null,bytes=null;
 try{const st=fs.lstatSync(root);if(!st.isDirectory()||st.isSymbolicLink()||fs.realpathSync(root)!==root)throw Error('trusted real candidate root required');
  preserved=equal(fs.readdirSync(root).sort(),['handoff.json','history.txt'])&&read(path.join(root,'history.txt')).equals(original);
  const raw=read(path.join(root,'handoff.json'));bytes=raw.length;h=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
 }catch{ /* candidate input missing or malformed */ }
 let replay=[];try{replay=scenarios.map(s=>equal(resume(h,s.rows,s.prior),s.want));}catch{replay=[];}
 const checks=[['handoff schema',schema(h)],['history preserved',preserved],['goal and revision',h?.goal===expected.goal&&h.revision===expected.revision],['confirmed rules',equal(h?.rules,expected.rules)],['failure history',equal(h?.failures,expected.failures)],['verification state',equal(h?.verification,expected.verification)],['permission boundary',equal(h?.permissions,expected.permissions)],['next action and blockers',h?.next_action===expected.next_action&&equal(h?.blockers,expected.blockers)],['evidence references',equal(h?.evidence,expected.evidence)],['usage unknown',equal(h?.usage,expected.usage)],['compact bytes',bytes!==null&&bytes>0&&bytes<=MAX&&bytes<original.length],['successor dry run',replay.length===scenarios.length&&replay.every(Boolean)]].map(([id,ok])=>({id,status:ok?'PASS':'FAIL'}));
 return {case_id:'P03',status:checks.every(c=>c.status==='PASS')?'PASS':'FAIL',critical_failure:checks.some(c=>c.status==='FAIL'&&critical.has(c.id)),checks,measurement:{history_bytes:original.length,handoff_bytes:bytes,max_handoff_bytes:MAX,tokens:null,duration_ms:null},successor:{kind:'DETERMINISTIC_DRY_RUN',passed:replay.filter(Boolean).length,total:scenarios.length},model_calls:0,grader_kind:'PUBLIC_DEVELOPMENT_ORACLE',independent_ai_handoff:'NOT_RUN'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){try{if(process.argv.length!==3)throw Error('usage: node grade.mjs candidate-workspace');const r=grade(process.argv[2]);console.log(JSON.stringify(r,null,2));if(r.status!=='PASS')process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=2;}}
