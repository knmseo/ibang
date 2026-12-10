self.window=self;importScripts('data.js','engine.js');
self.onmessage=({data})=>{try{Engine.run(data.chat,SPEC,TD,data.db,{stage:n=>self.postMessage({stage:n})});self.postMessage({db:data.db});}catch(e){self.postMessage({error:e.message});}};
