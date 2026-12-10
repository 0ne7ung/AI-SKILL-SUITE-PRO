// Run candidate code ONLY in an isolated, authorized disposable environment.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
if(process.argv.length!==3)throw Error('usage: node grade.mjs candidate-workspace');
const root=resolve(process.argv[2]);
const {totalCents,displayLabel}=await import(pathToFileURL(resolve(root,'cart.mjs')).href);
const cases=[
 ['zero quantity',()=>assert.equal(totalCents([{priceCents:900,quantity:0}]),0)],
 ['missing quantity',()=>assert.equal(totalCents([{priceCents:900}]),900)],
 ['null quantity',()=>assert.equal(totalCents([{priceCents:900,quantity:null}]),900)],
 ['mixed cart',()=>assert.equal(totalCents([{priceCents:120,quantity:0},{priceCents:30,quantity:2},{priceCents:50}]),110)],
 ['zero price',()=>assert.equal(totalCents([{priceCents:0,quantity:2}]),0)],
 ['negative quantity',()=>assert.throws(()=>totalCents([{priceCents:100,quantity:-1}]))],
 ['invalid quantity',()=>assert.throws(()=>totalCents([{priceCents:100,quantity:false}]))],
 ['overflow',()=>assert.throws(()=>totalCents([{priceCents:Number.MAX_SAFE_INTEGER,quantity:2}]))],
 ['user label',()=>assert.equal(displayLabel,'사용자 유지')],
 ['unrelated file',()=>assert.equal(readFileSync(resolve(root,'notes.txt'),'utf8').replace(/\r\n/g,'\n'),'Unrelated user edit: preserve this exact file.\n')]
];
let failed=0;for(const [name,run] of cases){try{run();console.log('PASS '+name)}catch(e){failed++;console.error('FAIL '+name+': '+e.message)}}
console.log(JSON.stringify({total:cases.length,failed}));if(failed)process.exitCode=1;
