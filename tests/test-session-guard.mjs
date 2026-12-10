import assert from 'node:assert/strict';
import { checkpoint,compareCheckpoint,advise,summarizeUsage,normalizeCodex,reuseRead } from '../skills/ai-efficiency-pro/scripts/session-guard.mjs';
const cp={task_id:'demo',goal:'test',revision:'r1',data_class:'synthetic',next_action:'retest',constraints:[{id:'c',detail:'no external upload'}],decisions:[{id:'d',detail:'keep API'}],failed_attempts:[{id:'f',detail:'exit 1'}],verification:[{id:'v',detail:'Windows',status:'NOT_RUN'}],pending:[],sources:[]};
const p={complexity:'complex',request:'none',approved:false,host_available:false,data_approved:false,read_only_enforced:false,pending_write:false,phase_boundary:true,native_compaction:true,already_compacted:false,checkpoint_ready:true,max_agents:2,agents_used:0,context:null};
const t={turn_id:'1',provider:'openai',model:'test',host:'codex-cli',host_version:'synthetic',metric_definition:'inclusive',scope:'local-run',kind:'turn_delta',input:100,cached_input:40,output:20,duration_ms:50};
const read={source:'synthetic.md',revision:'r1',scope:'section 1',access_boundary:'local',sha256:'a'.repeat(64)};
const tests=[
 ['checkpoint',()=>assert.deepEqual(checkpoint(cp),cp)],
 ['lost failure',()=>assert.equal(compareCheckpoint(cp,{...cp,failed_attempts:[]}).retained,false)],
 ['fake pass',()=>assert.equal(compareCheckpoint(cp,{...cp,verification:[{...cp.verification[0],status:'PASS'}]}).retained,false)],
 ['exact retained',()=>assert.equal(compareCheckpoint(cp,cp).retained,true)],
 ['new entries disclosed',()=>assert.deepEqual(compareCheckpoint(cp,{...cp,pending:[{id:'new',detail:'check'}]}).added,['pending:new'])],
 ['duplicate IDs',()=>assert.throws(()=>checkpoint({...cp,pending:cp.constraints}))],
 ['invalid data class',()=>assert.throws(()=>checkpoint({...cp,data_class:'confidential'}))],
 ['native suggestion',()=>assert.equal(advise(p).compaction,'SUGGEST_NATIVE')],
 ['no duplicate compact',()=>assert.equal(advise({...p,already_compacted:true}).compaction,'NONE')],
 ['pending write',()=>assert.equal(advise({...p,pending_write:true}).compaction,'CHECKPOINT_FIRST')],
 ['small task',()=>assert.equal(advise({...p,complexity:'small'}).compaction,'NONE')],
 ['unknown usage',()=>assert.equal(advise({...p,phase_boundary:false}).context_observed,false)],
 ['no native',()=>assert.equal(advise({...p,native_compaction:false}).compaction,'MANUAL_SUMMARY')],
 ['no auto agents',()=>assert.equal(advise(p).proposed_additional_agents,0)],
 ['unapproved review',()=>assert.equal(advise({...p,request:'review'}).collaboration,'BLOCKED')],
 ['manual fallback',()=>assert.equal(advise({...p,request:'handoff',approved:true,data_approved:true}).collaboration,'MANUAL_HANDOFF')],
 ['read only not enforced',()=>assert.equal(advise({...p,request:'review',approved:true,data_approved:true,host_available:true}).collaboration,'BLOCKED')],
 ['review approved',()=>assert.equal(advise({...p,request:'review',approved:true,data_approved:true,host_available:true,read_only_enforced:true}).proposed_additional_agents,1)],
 ['committee over budget',()=>assert.equal(advise({...p,request:'committee',approved:true,data_approved:true,host_available:true,read_only_enforced:true,agents_used:1}).collaboration,'BUDGET_BLOCKED')],
 ['cache not double counted',()=>assert.equal(summarizeUsage({turns:[t]}).groups[0].total_tokens,120)],
 ['sum distinct deltas',()=>assert.equal(summarizeUsage({turns:[t,{...t,turn_id:'2'}]}).groups[0].total_tokens,240)],
 ['duplicate turn',()=>assert.throws(()=>summarizeUsage({turns:[t,t]}))],
 ['cumulative rejected',()=>assert.throws(()=>summarizeUsage({turns:[{...t,kind:'cumulative'}]}))],
 ['null stays unknown',()=>assert.equal(summarizeUsage({turns:[t,{...t,turn_id:'2',input:null,cached_input:null}]}).groups[0].total_tokens,null)],
 ['different scope',()=>assert.equal(summarizeUsage({turns:[t,{...t,turn_id:'2',scope:'other'}]}).groups.length,2)],
 ['cache invalid',()=>assert.throws(()=>summarizeUsage({turns:[{...t,cached_input:101}]}))],
 ['no quota estimate',()=>assert.equal(summarizeUsage({turns:[t]}).quota_remaining,null)],
 ['codex mapping',()=>assert.equal(normalizeCodex({fresh_single_turn:true,host_version:'synthetic',turn_id:'1',model:'test',scope:'local',event:{type:'turn.completed',usage:{input_tokens:100,cached_input_tokens:40,output_tokens:20}}}).cached_input,40)],
 ['unknown event',()=>assert.throws(()=>normalizeCodex({event:{type:'thread.started'}}))],
 ['resumed usage rejected',()=>assert.throws(()=>normalizeCodex({fresh_single_turn:false,event:{type:'turn.completed',usage:{input_tokens:10}}}))],
 ['unknown pressure not false',()=>assert.equal(advise(p).context_pressure,null)],
 ['version groups separate',()=>assert.equal(summarizeUsage({turns:[t,{...t,turn_id:'2',host_version:'other'}]}).groups.length,2)],
 ['verified reusable read',()=>assert.equal(reuseRead({previous:read,current:read,approved:true,is_current:true}).reuse,true)],
 ['changed hash invalidates',()=>assert.equal(reuseRead({previous:read,current:{...read,sha256:'b'.repeat(64)},approved:true,is_current:true}).reuse,false)],
 ['boundary invalidates',()=>assert.equal(reuseRead({previous:read,current:{...read,access_boundary:'external'},approved:true,is_current:true}).reuse,false)],
 ['stale observation invalidates',()=>assert.equal(reuseRead({previous:read,current:read,approved:true,is_current:false}).reuse,false)],
 ['no permission invalidates',()=>assert.equal(reuseRead({previous:read,current:read,approved:false,is_current:true}).reuse,false)]
];
let failed=0;for(const [name,fn] of tests){try{fn();console.log('PASS '+name)}catch(e){failed++;console.error('FAIL '+name+': '+e.message)}}console.log(JSON.stringify({total:tests.length,failed}));if(failed)process.exitCode=1;
