/* 모든 스크립트와 페이지 안 <script>가 문법상 읽히는지 (브라우저 검사 없이도 바로 잡힘) */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const files=[];(function walk(d){for(const f of fs.readdirSync(d)){if(['.git','node_modules','supabase'].includes(f))continue;const p=path.join(d,f);if(fs.statSync(p).isDirectory())walk(p);else if(/\.(js|html)$/.test(f))files.push(p);}})(path.join(__dirname,'..'));
const bad=[];let n=0;
for(const f of files){
 const text=fs.readFileSync(f,'utf8'),rel=path.relative(path.join(__dirname,'..'),f);
 const chunks=f.endsWith('.html')?[...text.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>!/json|module/.test(m[1])).map(m=>m[2]):[text];
 for(const c of chunks){n++;try{new vm.Script(c,{filename:rel});}catch(e){bad.push(rel+': '+e.message);}}
}
assert.deepEqual(bad,[]);
console.log('Syntax ok in',n,'scripts');
