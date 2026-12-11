import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync,spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readInventory,planOrStage,verifyStage} from '../scripts/stage-pilot.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),script=path.join(root,'scripts/stage-pilot.mjs');
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const skills=['ai-efficiency-pro','ai-orchestration-pro','planning-pro','debugging-pro','quality-testing-pro'];
const helpers=['ai-efficiency-pro/scripts/context-pack.mjs','ai-efficiency-pro/scripts/session-guard.mjs','ai-efficiency-pro/scripts/usage-plan.mjs','ai-orchestration-pro/scripts/review-exchange.mjs','ai-orchestration-pro/assets/review.synthetic.json'];
function fixture(t){
 const dir=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'suite-stage-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const source=path.join(dir,'source'),parent=path.join(dir,'한글 test folder');fs.mkdirSync(source);fs.mkdirSync(parent);const dest=path.join(parent,'suite-pilot-demo'),inv=path.join(dir,'inventory.json');
 const m={schema_version:'1.0.0',mode:'DRAFT_PILOT_ONLY',source_commit:'a'.repeat(40),skills,files:[]};
 const put=(p,b)=>{const f=path.join(source,'skills',...p.split('/'));fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b);m.files.push({path:p,git_blob:blob(b),size:b.length});};
 for(const s of skills)put(s+'/SKILL.md',Buffer.from('# '+s+' — 가상 시험\n'));
 for(const p of helpers)put(p,fs.readFileSync(path.join(root,'skills',...p.split('/'))));
 const pin=()=>{const b=Buffer.from(JSON.stringify(m)+'\n');fs.writeFileSync(inv,b);return sha(b);};
 const p=pin();return {dir,source,dest,inv,p,m,pin,stage:()=>planOrStage(source,dest,inv,p,true),plan:()=>planOrStage(source,dest,inv,p),verify:()=>verifyStage(dest,inv,p)};
}
const cli=(...args)=>spawnSync(process.execPath,[script,...args],{encoding:'utf8'});
function child(...args){return new Promise((resolve,reject)=>{const p=spawn(process.execPath,[script,...args],{stdio:'ignore'});p.on('error',reject);p.on('close',resolve);});}
test('dry run creates no target and preserves source',t=>{const x=fixture(t),b=fs.readFileSync(x.inv);assert.equal(x.plan().status,'PLAN_ONLY');assert.equal(fs.existsSync(x.dest),false);assert.deepEqual(fs.readFileSync(x.inv),b);});
test('stage then verify all bytes with receipt and five skills',t=>{const x=fixture(t);assert.equal(x.stage().status,'STAGED_DRAFT_ONLY');const r=x.verify();assert.equal(r.files,10);assert.deepEqual(r.skills,skills);assert.equal(r.host_activation,'NOT_RUN');assert.equal(r.release,'NOT_APPROVED');});
test('existing target with user files is never overwritten',t=>{const x=fixture(t);fs.mkdirSync(x.dest);const f=path.join(x.dest,'AGENTS.md');fs.writeFileSync(f,'user');assert.throws(x.stage,/already exists/);assert.equal(fs.readFileSync(f,'utf8'),'user');});
test('same destination cannot be restaged',t=>{const x=fixture(t);x.stage();assert.throws(x.stage,/already exists/);assert.equal(x.verify().status,'VERIFIED_DRAFT_ONLY');});
test('changed source rejected before any write',t=>{const x=fixture(t);fs.appendFileSync(path.join(x.source,'skills',skills[0],'SKILL.md'),'x');assert.throws(x.stage,/source bytes differ/);assert.equal(fs.existsSync(x.dest),false);});
test('missing source rejected before any write',t=>{const x=fixture(t);fs.unlinkSync(path.join(x.source,'skills',skills[0],'SKILL.md'));assert.throws(x.stage);assert.equal(fs.existsSync(x.dest),false);});
test('inventory pin required and changed inventory rejected',t=>{const x=fixture(t);assert.throws(()=>readInventory(x.inv,'x'),/SHA-256/);fs.appendFileSync(x.inv,' ');assert.throws(x.stage,/inventory hash mismatch/);});
test('path traversal and Windows reserved names rejected',t=>{const x=fixture(t);for(const p of [skills[0]+'/scripts/../escape',skills[0]+'/scripts/con.txt',skills[0]+'/scripts/a:stream',skills[0]+'/scripts/a.']){x.m.files[0].path=p;assert.throws(()=>readInventory(x.inv,x.pin()),/inventory file/);}});
test('duplicate inventory entry and missing helper rejected',t=>{const x=fixture(t);x.m.files.push(x.m.files[0]);assert.throws(()=>readInventory(x.inv,x.pin()),/duplicate/);x.m.files.pop();x.m.files=x.m.files.filter(f=>!f.path.endsWith('context-pack.mjs'));assert.throws(()=>readInventory(x.inv,x.pin()),/dependency/);});
test('destination inside source and nonpilot target names rejected',t=>{const x=fixture(t);assert.throws(()=>planOrStage(x.source,path.join(x.source,'suite-pilot-a'),x.inv,x.p,true),/inside source/);assert.throws(()=>planOrStage(x.source,path.join(x.dir,'production'),x.inv,x.p,true),/target name/);});
test('staged tampering detected',t=>{const x=fixture(t);x.stage();fs.appendFileSync(path.join(x.dest,'.agents','skills',skills[0],'SKILL.md'),'x');assert.throws(x.verify,/staged Git blob mismatch/);});
test('extra files or even empty directories in staged skills rejected',t=>{const x=fixture(t);x.stage();const d=path.join(x.dest,'.agents','skills',skills[0]),f=path.join(d,'extra.txt');fs.writeFileSync(f,'x');assert.throws(x.verify,/unexpected or missing/);fs.unlinkSync(f);fs.mkdirSync(path.join(d,'unexpected'));assert.throws(x.verify,/unexpected staged directory/);});
test('missing completion receipt is not a valid installation',t=>{const x=fixture(t);x.stage();fs.unlinkSync(path.join(x.dest,'PILOT.json'));assert.throws(x.verify);});
test('changed receipt cannot assert release or host activation',t=>{const x=fixture(t);x.stage();const p=path.join(x.dest,'PILOT.json'),r=JSON.parse(fs.readFileSync(p));r.release='APPROVED';fs.writeFileSync(p,JSON.stringify(r));assert.throws(x.verify,/receipt mismatch/);});
test('symbolic link in source or target rejected',{skip:process.platform==='win32'},t=>{const x=fixture(t),f=path.join(x.source,'skills',skills[0],'SKILL.md'),old=path.join(x.dir,'old.md');fs.renameSync(f,old);fs.symlinkSync(old,f);assert.throws(x.stage,/regular file/);fs.unlinkSync(f);fs.renameSync(old,f);fs.symlinkSync(x.source,x.dest);assert.throws(x.stage,/already exists/);});
test('actual staged review helpers resolve sibling imports and run example',t=>{const x=fixture(t);x.stage();const r=path.join(x.dest,'.agents','skills','ai-orchestration-pro');const out=spawnSync(process.execPath,[path.join(r,'scripts','review-exchange.mjs'),'prepare',path.join(r,'assets','review.synthetic.json')],{encoding:'utf8'});assert.equal(out.status,0,out.stderr);assert.equal(JSON.parse(out.stdout).status,'READY_FOR_MANUAL_REVIEW');assert.equal(JSON.parse(out.stdout).model_calls,0);});
test('CLI requires explicit apply and separate verify',t=>{const x=fixture(t);assert.equal(cli('plan',x.source,x.dest,x.inv,x.p).status,0);assert.equal(cli('stage',x.source,x.dest,x.inv,x.p).status,1);assert.equal(fs.existsSync(x.dest),false);assert.equal(cli('stage',x.source,x.dest,x.inv,x.p,'--apply-synthetic').status,0);assert.equal(cli('verify',x.dest,x.inv,x.p).status,0);});
test('two simultaneous writers never overwrite each other',async t=>{const x=fixture(t),a=['stage',x.source,x.dest,x.inv,x.p,'--apply-synthetic'];const codes=await Promise.all([child(...a),child(...a)]);assert.deepEqual(codes.sort(),[0,1]);assert.equal(x.verify().status,'VERIFIED_DRAFT_ONLY');});

test('plan rejects an inventory missing the Context Pack dependency before staging', t => {
 const x = fixture(t);
 x.m.files = x.m.files.filter(file => !file.path.endsWith('/session-guard.mjs'));
 assert.throws(() => planOrStage(x.source, x.dest, x.inv, x.pin(), true), /dependency/);
 assert.equal(fs.existsSync(x.dest), false);
});

test('the current pilot inventory stages the checked-in skill versions', t => {
 const manifest = JSON.parse(fs.readFileSync(path.join(root, 'architecture/SKILL_MANIFEST_V2.json')));
 const inventory = path.join(root, manifest.pilot_inventory.path);
 const pin = manifest.pilot_inventory.sha256;
 const parent = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'pilot-current-'));
 t.after(() => fs.rmSync(parent, {recursive:true,force:true}));
 const target = path.join(parent, 'suite-pilot-current');
 const result = planOrStage(root, target, inventory, pin, true);
 assert.deepEqual(result.skills, manifest.packs.pilot);
 assert.equal(result.status, 'STAGED_DRAFT_ONLY');
 assert.equal(verifyStage(target, inventory, pin).status, 'VERIFIED_DRAFT_ONLY');
 for (const skill of result.skills) {
  const entry = manifest.skills.find(s => s.id === skill);
  for (const helper of entry.additional_helpers ?? []) {
   assert.ok(fs.statSync(path.join(target, '.agents', 'skills', skill, 'scripts', helper)).isFile());
  }
 }
});
