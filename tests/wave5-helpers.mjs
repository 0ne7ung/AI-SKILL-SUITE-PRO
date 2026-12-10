import assert from 'node:assert/strict';
import { officeCheck } from '../skills/office-productivity-pro/scripts/check-office.mjs';
import { dataProfile } from '../skills/data-analytics-pro/scripts/profile-data.mjs';
import { checkPlan } from '../skills/automation-pro/scripts/check-plan.mjs';
import { reviewQueue } from '../skills/learning-pro/scripts/review-queue.mjs';
const cases=[
["office sum",officeCheck,{"rows":[20,30,50],"reported_total":100,"formula_cells":[]},r=>r.checks_pass&&r.sum===100],
["office wrong total",officeCheck,{"rows":[20,30,50],"reported_total":95,"formula_cells":[]},r=>!r.checks_pass&&r.difference===5],
["office missing cache",officeCheck,{"rows":[1],"reported_total":1,"formula_cells":[{"cell":"A2","formula":"=A1","cached":null}]},r=>!r.checks_pass&&r.recalculation==="NOT_RUN"],
["office formula error",officeCheck,{"rows":[],"reported_total":0,"formula_cells":[{"cell":"A1","formula":"=1/0","cached":"#DIV/0!"}]},r=>r.formula_issues.length===1],
["office overflow",officeCheck,{"rows":[9007199254740991,1],"reported_total":0,"formula_cells":[]},null],
["data weighted ratio",dataProfile,{"key":"id","rows":[{"id":"a","numerator":1,"denominator":2},{"id":"b","numerator":9,"denominator":10}]},r=>r.checks_pass&&Math.abs(r.ratio-10/12)<1e-12],
["data duplicate",dataProfile,{"key":"id","rows":[{"id":"a","numerator":1,"denominator":2},{"id":"a","numerator":1,"denominator":2}]},r=>r.duplicate_keys===1&&r.ratio===null],
["data missing key",dataProfile,{"key":"id","rows":[{"id":" ","numerator":1,"denominator":2}]},r=>r.missing_keys===1&&r.ratio===null],
["data zero denominator",dataProfile,{"key":"id","rows":[{"id":0,"numerator":0,"denominator":0}]},r=>!r.checks_pass&&r.ratio===null],
["data invalid input",dataProfile,{"key":"id","rows":[{"id":1,"numerator":"1","denominator":2}]},r=>r.invalid_fields===1&&r.ratio===null],
["plan topological",checkPlan,{"steps":[{"id":"b","target":"b.txt","depends_on":["a"]},{"id":"a","target":"a.txt","depends_on":[]}]},r=>r.order.join(",")==="a,b"&&r.actual_execution==="NOT_RUN"],
["plan collision",checkPlan,{"steps":[{"id":"a","target":"A.txt","depends_on":[]},{"id":"b","target":"a.txt","depends_on":[]}]},null],
["plan traversal",checkPlan,{"steps":[{"id":"a","target":"../a","depends_on":[]}]},null],
["plan cycle",checkPlan,{"steps":[{"id":"a","target":"a","depends_on":["b"]},{"id":"b","target":"b","depends_on":["a"]}]},null],
["plan missing dependency",checkPlan,{"steps":[{"id":"a","target":"a","depends_on":["b"]}]},null],
["plan overlapping",checkPlan,{"steps":[{"id":"a","target":"dir","depends_on":[]},{"id":"b","target":"dir/a","depends_on":[]}]},null],
["review due",reviewQueue,{"as_of":"2026-12-10","items":[{"id":"a","last_review":"2026-12-09","grade":"again"},{"id":"b","last_review":"2026-12-09","grade":"good"}]},r=>r.items[0].due===true&&r.items[1].due===false&&r.scheduled===false],
["review bad date",reviewQueue,{"as_of":"2026-02-30","items":[]},null],
["review future",reviewQueue,{"as_of":"2026-12-10","items":[{"id":"a","last_review":"2026-12-11","grade":"good"}]},null],
["review duplicate",reviewQueue,{"as_of":"2026-12-10","items":[{"id":"a","last_review":"2026-12-09","grade":"good"},{"id":"a","last_review":"2026-12-09","grade":"easy"}]},null],
];
let failed=0;for(const [name,fn,input,test] of cases){try{if(test)assert.ok(test(fn(input)));else assert.throws(()=>fn(input));console.log('PASS '+name);}catch(e){failed++;console.error('FAIL '+name+': '+e.message)}}
console.log(JSON.stringify({total:cases.length,failed}));if(failed)process.exitCode=1;
