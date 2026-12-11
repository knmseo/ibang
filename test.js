const E=require('./engine.js');const vm=require('vm');const ctx={window:{}};vm.runInNewContext(require('fs').readFileSync(__dirname+'/data.js','utf8'),ctx);const SPEC=ctx.window.SPEC,TD=ctx.window.TD;
const db={serials:{},counter:38411};
for (const k of ['group','duo']){
  const t0=Date.now(); const chat=E.gen(E.ROOMS[k]); const r=E.run(chat,SPEC,TD,db);
  console.log('\n==',chat.room.name,'msgs',chat.msgs.length,'ms',Date.now()-t0,'fp',r.fp,'sessions',r.c.sessions.length);
  r.people.forEach(p=>{
    if(p.fallback){console.log(p.name,p.msgs,'FALLBACK',p.fallback.title,p.fallback.look.serial);return;}
    console.log(p.name,p.msgs,'REP',p.rep.main.s.id,p.rep.main.s.name,p.rep.main.score.toFixed(3),p.rep.look.finish,'#'+p.rep.look.serial,'| list',p.list.map(c=>c.main.s.id+(c.versions.length?'+'+c.versions.length:'')).join(' '));
  });
  console.log('shared',r.shared.map(s=>s.main.s.id).join(' '));
  if(r.battle) console.log('battle',r.battle.sa,':',r.battle.sb,r.battle.combo,r.battle.ra,r.battle.rb,r.battle.rounds.map(x=>x.name+'='+x.res+'('+x.a+'/'+x.b+')').join(', '));
}
// dedupe check
const before=db.counter; const r2=E.run(E.gen(E.ROOMS.group),SPEC,TD,db); console.log('\nre-upload counter',before,'->',db.counter);

require('node:assert/strict').equal(db.counter,before,'same chat must not issue new serials');

const audited=Array.from(require('node:fs').readFileSync(__dirname+'/docs/certificate-criteria-audit.md','utf8')
  .matchAll(/^\| (R\d{3}) \|/gm),m=>m[1]);
require('node:assert/strict').deepEqual(audited,Object.keys(SPEC),'audit must cover every active catalog rule');

const release=require('./version.json').version;
const homepage=require('node:fs').readFileSync(__dirname+'/index.html','utf8');
require('node:assert/strict').match(release,/^\d{4}\.\d{2}\.\d{2}\.[1-9]\d{0,3}$/);
require('node:assert/strict').equal(homepage.match(/id="siteVersionNumber">([^<]+)</)?.[1],release);
