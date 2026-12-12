'use strict';

const SpecialStore=(()=>{
  const database='ibang-special-v1';
  const ttl=24*60*60*1000;
  const sessionKey='ibang-special-room';
  const request=r=>new Promise((resolve,reject)=>{
    r.onsuccess=()=>resolve(r.result);
    r.onerror=()=>reject(r.error);
  });

  async function transaction(stores,mode,task){
    const opening=indexedDB.open(database,1);
    opening.onupgradeneeded=()=>{
      opening.result.createObjectStore('rooms');
      opening.result.createObjectStore('issues');
    };
    const db=await request(opening);
    const tx=db.transaction(stores,mode);
    const end=new Promise((resolve,reject)=>{
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(tx.error||Error('발급 기록을 저장할 수 없어요.'));
    });
    try{
      const [result]=await Promise.all([task(tx),end]);
      return result;
    }catch(e){
      try{tx.abort();}catch{}
      throw e;
    }finally{db.close();}
  }

  async function prune(){
    return transaction(['rooms'],'readwrite',tx=>new Promise((resolve,reject)=>{
      const opening=tx.objectStore('rooms').openCursor(),now=Date.now();
      opening.onsuccess=()=>{
        const cursor=opening.result;
        if(!cursor){resolve();return;}
        if(cursor.value.expires<=now)cursor.delete();
        cursor.continue();
      };
      opening.onerror=()=>reject(opening.error);
    }));
  }

  async function saveRoom(room){
    const record=await transaction(['rooms','issues'],'readwrite',async tx=>{
      const issues=tx.objectStore('issues'),key='award|'+room.id;
      const prior=await request(issues.get(key));
      const saved={...room,award:prior||room.award,expires:Date.now()+ttl};
      await request(tx.objectStore('rooms').put(saved,room.id));
      if(!prior)await request(issues.add(saved.award,key));
      return saved;
    });
    sessionStorage.setItem(sessionKey,room.id);
    return record;
  }

  async function currentRoom(){
    await prune();
    const id=sessionStorage.getItem(sessionKey);
    if(!id)return null;
    return transaction(['rooms'],'readonly',tx=>request(tx.objectStore('rooms').get(id)));
  }

  function issue(roomId,personKey,choiceId,issuer,includePlayful){
    return transaction(['rooms','issues'],'readwrite',async tx=>{
      const issues=tx.objectStore('issues'),key=roomId+'|'+personKey;
      const [prior,room,counter]=await Promise.all([
        request(issues.get(key)),request(tx.objectStore('rooms').get(roomId)),request(issues.get('counter'))
      ]);
      if(prior)return {card:prior,created:false};
      if(!room||room.expires<=Date.now())throw Error('분석이 만료되었어요. 대화를 다시 분석해 주세요.');
      const person=room.people.find(p=>p.key===personKey);
      const claimed=await Promise.all(SpecialCards.roomExclusive.map(async id=>[id,await request(issues.get('claim|'+roomId+'|'+id))]));
      const unavailable=new Set(claimed.filter(([,key])=>key).map(([id])=>id));
      const choice=person&&SpecialCards.proposals(person,includePlayful,unavailable).find(c=>c.id===choiceId&&c.issuer===issuer);
      if(!choice)throw Error('발급할 수 없는 문서예요. 기관별 후보를 다시 확인해 주세요.');
      const {id,title,type,copy,crit,trait,evidence}=choice;
      const serial=(counter||0)+1;
      const card={id,title,type,copy,crit,trait,evidence,issuer,serial,roomId,personKey,room:room.name,name:person.name,pool:room.pool};
      await Promise.all([request(issues.add(card,key)),request(issues.put(serial,'counter'))]);
      if(SpecialCards.roomExclusive.includes(id))await request(issues.add(personKey,'claim|'+roomId+'|'+id));
      return {card,created:true};
    });
  }

  function collection(){
    return transaction(['issues'],'readonly',async tx=>{
      const records=await request(tx.objectStore('issues').getAll());
      return records.filter(r=>Number.isSafeInteger(r.serial)).sort((a,b)=>b.serial-a.serial);
    });
  }

  async function clear(){
    await transaction(['rooms','issues'],'readwrite',tx=>Promise.all([
      request(tx.objectStore('rooms').clear()),request(tx.objectStore('issues').clear())
    ]));
    sessionStorage.removeItem(sessionKey);
  }

  return {saveRoom,currentRoom,issue,collection,clear};
})();
