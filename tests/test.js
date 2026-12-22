const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const E=require('../assets/js/engine/engine.js');const ctx={window:{}};vm.runInNewContext(fs.readFileSync(__dirname+'/../assets/js/engine/data.js','utf8'),ctx);const TD=ctx.window.TD;
// Sample rooms: no scene certificates any more (12-23); awards still computed; reopening keeps serials stable.
const db={serials:{},counter:38411};
for(const k of ['group','duo']){
  const chat=E.gen(E.ROOMS[k]),t0=Date.now(),r=E.runRecap(chat,TD,db);
  assert.equal(r.recap,true);assert.equal(r.deferred,true);
  assert.ok(r.people.every(p=>!p.evals.length),k+' has no scene certificates');assert.ok(r.awards);
  const ids=[];
  const first=E.issuePerson(r,TD,db,0),before=db.counter,again=E.issuePerson(r,TD,db,0);
  assert.equal(db.counter,before,'reopening must not issue new serials');
  assert.deepEqual(again.automatic.map(c=>c.look.serial),first.automatic.map(c=>c.look.serial));
  if(k==='duo')assert.ok(r.battle);
  console.log(chat.room.name,chat.msgs.length,'msgs',Date.now()-t0,'ms',ids.length,'certificates');
}
const release=require('../version.json').version;
const homepage=fs.readFileSync(__dirname+'/../index.html','utf8');
assert.match(release,/^\d+\.\d+\.\d+$/);
assert.equal(homepage.match(/id="siteVersionNumber">([^<]+)</)?.[1],release);
console.log('sample issuance, stable serials and site version passed');
