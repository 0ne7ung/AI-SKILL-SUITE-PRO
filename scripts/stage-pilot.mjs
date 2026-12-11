// Isolated test-project staging only. No host invocation, network, update or uninstall.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
const PILOT=['ai-efficiency-pro','ai-orchestration-pro','planning-pro','debugging-pro','quality-testing-pro'];
const LIMIT=1024*1024, TOTAL=16*LIMIT;
const sha256=b=>createHash('sha256').update(b).digest('hex');
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const hex=(x,n)=>typeof x==='string'&&x.length===n&&/^[a-f0-9]+$/.test(x);
const exact=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const bytes=(p,max=LIMIT)=>{const s=fs.lstatSync(p);need(s.isFile()&&!s.isSymbolicLink()&&s.size<=max,'bounded regular file required: '+p);const b=fs.readFileSync(p);need(b.length<=max,'file too large');return b;};
const fold=p=>process.platform==='win32'?p.toLowerCase():p;
const isInside=(base,p)=>{const rel=path.relative(fold(base),fold(p));return rel===''||(!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep));};
function realDir(p){const a=path.resolve(p),s=fs.lstatSync(a);need(s.isDirectory()&&!s.isSymbolicLink()&&fold(fs.realpathSync(a))===fold(a),'trusted real directory required: '+a);return a;}
function filename(s){return /^[a-z0-9][a-z0-9._-]{0,100}$/.test(s)&&!s.endsWith('.')&&!/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(s);}
function validPath(s){if(typeof s!=='string')return false;const a=s.split('/');return PILOT.includes(a[0])&&(a.length===2&&a[1]==='SKILL.md'||a.length===3&&['references','scripts','assets'].includes(a[1])&&filename(a[2]));}
export function readInventory(file,pin){
 need(hex(pin,64),'independent inventory SHA-256 required');const raw=bytes(file,128*1024);need(sha256(raw)===pin,'inventory hash mismatch');
 const m=JSON.parse(raw.toString('utf8'));
 need(exact(m,['schema_version','mode','source_commit','skills','files'])&&m.schema_version==='1.0.0'&&m.mode==='DRAFT_PILOT_ONLY'&&hex(m.source_commit,40)&&JSON.stringify(m.skills)===JSON.stringify(PILOT)&&Array.isArray(m.files)&&m.files.length>=PILOT.length&&m.files.length<=256,'invalid pilot inventory');
 const seen=new Set();let total=0;
 for(const f of m.files){need(exact(f,['path','git_blob','size'])&&validPath(f.path)&&!seen.has(f.path.toLowerCase())&&hex(f.git_blob,40)&&Number.isSafeInteger(f.size)&&f.size>=0&&f.size<=LIMIT,'invalid or duplicate inventory file');seen.add(f.path.toLowerCase());total+=f.size;}
 need(total<=TOTAL&&PILOT.every(s=>seen.has(s+'/skill.md')),'incomplete or oversized inventory');
 for(const p of ['ai-efficiency-pro/scripts/context-pack.mjs','ai-efficiency-pro/scripts/session-guard.mjs','ai-efficiency-pro/scripts/usage-plan.mjs','ai-orchestration-pro/scripts/review-exchange.mjs'])need(seen.has(p),'missing collaboration dependency');
 return {...m,files:m.files.map(f=>({path:f.path,git_blob:f.git_blob,size:f.size}))};
}
function safeRead(root,rel){const a=rel.split('/');let p=root;for(const part of a.slice(0,-1))p=realDir(path.join(p,part));return bytes(path.join(p,a.at(-1)));}
function inspectSource(source,m){const root=realDir(source),skillRoot=realDir(path.join(root,'skills'));return m.files.map(f=>{const b=safeRead(skillRoot,f.path);need(b.length===f.size&&gitBlob(b)===f.git_blob,'source bytes differ from pinned Git blob: '+f.path);return {path:f.path,git_blob:f.git_blob,size:b.length,sha256:sha256(b),bytes:b};});}
function target(source,destination){const dest=path.resolve(destination),parent=realDir(path.dirname(dest));need(!isInside(realDir(source),dest),'destination inside source repository');need(/^suite-pilot-[a-z0-9][a-z0-9-]{0,47}$/.test(path.basename(dest)),'new target name must start suite-pilot-');try{fs.lstatSync(dest);throw Error('target already exists; no overwrite');}catch(e){if(e.code!=='ENOENT')throw e;}return path.join(parent,path.basename(dest));}
function receipt(m,pin,files){return {schema_version:'1.0.0',mode:'DRAFT_PILOT_ONLY',source_commit:m.source_commit,inventory_sha256:pin,skills:m.skills,files:files.map(({bytes,...f})=>f),host_activation:'NOT_RUN',release:'NOT_APPROVED'};}
export function planOrStage(source,destination,inventory,pin,apply=false){
 need(typeof apply==='boolean','invalid apply flag');const m=readInventory(inventory,pin),dest=target(source,destination),files=inspectSource(source,m),r=receipt(m,pin,files);
 if(!apply)return {status:'PLAN_ONLY',destination:dest,files:r.files.length,skills:r.skills,model_calls:0,host_activation:'NOT_RUN',release:'NOT_APPROVED'};
 // Exclusive new root; no existing project or global configuration touched. Failure leaves incomplete scratch root for manual inspection.
 fs.mkdirSync(dest,{mode:0o700});const staged=path.join(dest,'.agents','skills');fs.mkdirSync(path.join(dest,'.agents'),{mode:0o700});fs.mkdirSync(staged,{mode:0o700});
 for(const f of files){const p=path.join(staged,...f.path.split('/'));fs.mkdirSync(path.dirname(p),{recursive:true,mode:0o700});fs.writeFileSync(p,f.bytes,{flag:'wx',mode:0o600});}
 for(const f of files)need(sha256(safeRead(staged,f.path))===f.sha256,'staged hash mismatch');
 fs.writeFileSync(path.join(dest,'PILOT.json'),JSON.stringify(r,null,2)+'\n',{flag:'wx',mode:0o600});
 return {...verifyStage(dest,inventory,pin),status:'STAGED_DRAFT_ONLY'};
}
function walk(root,expectedDirs,prefix=''){const out=[],entries=fs.readdirSync(root,{withFileTypes:true});need(entries.length<=256,'too many staged entries');for(const e of entries){const rel=prefix?prefix+'/'+e.name:e.name;const p=path.join(root,e.name);if(e.isDirectory()&&!e.isSymbolicLink()){need(expectedDirs.has(rel),'unexpected staged directory');out.push(...walk(realDir(p),expectedDirs,rel));}else {need(e.isFile()&&!e.isSymbolicLink(),'unexpected staged entry');out.push(rel);}need(out.length<=256,'too many staged files');}return out;}
export function verifyStage(destination,inventory,pin){
 const m=readInventory(inventory,pin),dest=realDir(destination),staged=realDir(path.join(realDir(path.join(dest,'.agents')),'skills'));
 const r=JSON.parse(bytes(path.join(dest,'PILOT.json'),128*1024).toString('utf8'));
 const expected=m.files.map(f=>f.path).sort(),dirs=new Set(expected.flatMap(p=>{const a=p.split('/');return a.slice(0,-1).map((_,i)=>a.slice(0,i+1).join('/'));})),actual=walk(staged,dirs).sort();need(JSON.stringify(actual)===JSON.stringify(expected),'unexpected or missing staged files');
 const records=m.files.map(f=>{const b=safeRead(staged,f.path);need(b.length===f.size&&gitBlob(b)===f.git_blob,'staged Git blob mismatch: '+f.path);return {...f,sha256:sha256(b)};});
 need(JSON.stringify(r)===JSON.stringify(receipt(m,pin,records)),'receipt mismatch');
 return {status:'VERIFIED_DRAFT_ONLY',destination:dest,files:records.length,skills:m.skills,model_calls:0,host_activation:'NOT_RUN',release:'NOT_APPROVED'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 try{const [mode,...args]=process.argv.slice(2);let result;if(mode==='plan'&&args.length===4)result=planOrStage(...args);else if(mode==='stage'&&args.length===5&&args[4]==='--apply-synthetic')result=planOrStage(...args.slice(0,4),true);else if(mode==='verify'&&args.length===3)result=verifyStage(...args);else throw Error('usage: stage-pilot.mjs plan SOURCE NEW_TARGET INVENTORY PIN | stage SOURCE NEW_TARGET INVENTORY PIN --apply-synthetic | verify TARGET INVENTORY PIN');console.log(JSON.stringify(result,null,2));}catch(e){console.error(e.message);process.exitCode=1;}
}
