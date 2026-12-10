import test from 'node:test';
import assert from 'node:assert/strict';
import { planRoute } from '../skills/ai-efficiency-pro/scripts/route-plan.mjs';
const available=['ai-efficiency-pro','ai-orchestration-pro','planning-pro','developer-pro','frontend-design-pro','database-pro','debugging-pro','quality-testing-pro','security-pro','deep-research-pro','documentation-pro','gmp-manufacturing-pro','office-productivity-pro','data-analytics-pro','automation-pro','learning-pro'];
const run=(goal,changes={})=>planRoute({goal,needs:[],risks:[],source_scope:'provided_only',available,loaded:[],max_new_skills:3,...changes});
// Manual semantic inputs corresponding to the existing public RT01–RT12 cases.
// These are policy tests, not natural-language classification evaluations.
const cases=[['RT01','direct',null],['RT02','context','ai-efficiency-pro'],['RT03','record','documentation-pro'],['RT04','delegate','ai-orchestration-pro'],['RT05','design','frontend-design-pro'],['RT06','database','database-pro'],['RT07','analyze','data-analytics-pro'],['RT08','office','office-productivity-pro'],['RT09','automate','automation-pro'],['RT10','gmp','gmp-manufacturing-pro'],['RT11','learn','learning-pro'],['RT12','verify','quality-testing-pro']];
for(const [id,goal,primary] of cases)test(id+' primary only',()=>{const r=run(goal);assert.equal(r.primary,primary);assert.deepEqual(r.load,primary?[primary]:[]);assert.equal(r.agent_calls,0);assert.equal(r.approval,'NOT_GRANTED');});
test('same skill already loaded is not loaded again',()=>{const r=run('office',{loaded:['office-productivity-pro']});assert.deepEqual(r.load,[]);assert.deepEqual(r.reuse,['office-productivity-pro']);});
test('primary and identical support are deduplicated',()=>{const r=run('analyze',{needs:['data_analysis']});assert.deepEqual(r.load,['data-analytics-pro']);});
test('source restriction defers research support',()=>{const r=run('learn',{needs:['external_facts']});assert.equal(r.status,'REVIEW_DEFERRED');assert.deepEqual(r.deferred,[{skill:'deep-research-pro',reason:'source_scope'}]);});
test('research primary blocked even if loaded',()=>{const r=run('research',{loaded:['deep-research-pro']});assert.equal(r.status,'BLOCKED_REQUIRED');assert.deepEqual(r.load,[]);});
test('permitted research support is selectable not executable',()=>{const r=run('gmp',{source_scope:'external_permitted',needs:['external_facts']});assert.deepEqual(r.load,['gmp-manufacturing-pro','deep-research-pro']);assert.equal(r.execution,'NOT_RUN');});
test('risk reviews mandatory before optional work',()=>{const r=run('office',{risks:['gxp','security'],needs:['independent_checks']});assert.deepEqual(r.load,['office-productivity-pro','gmp-manufacturing-pro','security-pro']);assert.equal(r.deferred[0].reason,'budget');});
test('insufficient budget never silently removes risk review',()=>{const r=run('office',{risks:['gxp'],max_new_skills:1});assert.equal(r.status,'BLOCKED_REQUIRED');assert.deepEqual(r.load,[]);assert.equal(r.blocked[0].reason,'required_budget');});
test('unavailable risk blocks direct work',()=>{const r=run('direct',{risks:['security'],available:[]});assert.equal(r.status,'BLOCKED_REQUIRED');assert.deepEqual(r.blocked,[{skill:'security-pro',reason:'unavailable'}]);});
test('risk remains necessary even for direct task',()=>{assert.deepEqual(run('direct',{risks:['gxp']}).load,['gmp-manufacturing-pro']);});
test('missing optional skill stays deferred',()=>{const r=run('analyze',{needs:['document_format'],available:['data-analytics-pro']});assert.equal(r.status,'REVIEW_DEFERRED');assert.equal(r.deferred[0].reason,'unavailable');});
test('loaded optional does not consume new load budget',()=>{const r=run('analyze',{needs:['document_format'],loaded:['office-productivity-pro'],max_new_skills:1});assert.deepEqual(r.reuse,['office-productivity-pro']);assert.equal(r.status,'READY_PLAN');});
test('zero budget allows already loaded primary',()=>{assert.equal(run('context',{max_new_skills:0,loaded:['ai-efficiency-pro']}).status,'READY_PLAN');});
test('no inventory never assumes primary is installed',()=>{assert.equal(run('design',{available:[]}).status,'BLOCKED_REQUIRED');});
test('reject unknown inputs and prototype names',()=>{assert.throws(()=>run('__proto__'),/goal/);assert.throws(()=>run('direct',{extra:true}),/fields/);});
test('reject invalid needs, duplicate risks, conflicting inventory',()=>{assert.throws(()=>run('direct',{needs:['delegate']}),/support/);assert.throws(()=>run('direct',{risks:['gxp','gxp']}),/risk/);assert.throws(()=>run('direct',{available:[],loaded:['ai-efficiency-pro']}),/inventory/);});
test('reject invalid budget or scope',()=>{assert.throws(()=>run('direct',{max_new_skills:-1}),/budget/);assert.throws(()=>run('direct',{source_scope:'unknown'}),/scope/);});
