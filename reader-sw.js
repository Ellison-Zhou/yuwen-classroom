'use strict';
const root=self.registration.scope,prefix='yuwen-teacher-shell-v1-';
const offlinePaths=/^(?:book\.svg|ex1\/entries\.bin|(?:lesson|library|teacher|student|desk)-[0-9a-f]{12}\.bin)$/;
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function lookup(path){
 const keys=(await caches.keys()).filter(x=>x.startsWith(prefix)).reverse();
 for(const key of keys){
  const c=await caches.open(key);
  if(!await c.match(root+'offline-ready'))continue;
  const s=await c.match(root+path);if(s)return s
 }
 return undefined
}
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 const u=new URL(req.url);
 if(!u.href.startsWith(root))return;
 const file=(u.origin+u.pathname).slice(root.length),page=(file===''||file==='index.html')&&req.mode==='navigate';
 if(!page&&!offlinePaths.test(file))return;
 if(!page&&req.cache==='reload')return;
 event.respondWith((async()=>{
  const path=page?'index.html':file;
  let local;try{local=await lookup(path)}catch{}
  if(!local)return fetch(req);
  if(!page)return local;
  const t=new AbortController(),timer=setTimeout(()=>t.abort(),4200);
  try{const live=await fetch(req,{signal:t.signal});return live.ok?live:local}
  catch{return local}
  finally{clearTimeout(timer)}
 })())
});

