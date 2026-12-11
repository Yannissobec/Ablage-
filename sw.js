// Ablage: die Seite kommt frisch aus dem Netz, damit Updates sofort da sind. Antwortet das Netz nicht
// innerhalb von 1,5 Sekunden (Funkloch, langsames Netz), startet die gespeicherte Kopie sofort und die neue
// Fassung wird im Hintergrund für den nächsten Start geholt. Deine Fotos liegen nicht hier, sondern in der App.
const V='ablage-v5';
const CORE=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  const ks=await caches.keys();const old=ks.filter(k=>k!==V);
  await Promise.all(old.map(k=>caches.delete(k)));
  await self.clients.claim();
  if(old.length){const cs=await self.clients.matchAll({type:'window'});for(const c of cs){try{await c.navigate(c.url);}catch(err){}}}
})());});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  const page=r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('.html');
  if(page){
    let put=null;
    const net=fetch(u.href,{cache:'no-cache',credentials:'same-origin'}).then(res=>{
      if(res&&res.ok&&!res.redirected){const cp=res.clone();put=caches.open(V).then(c=>c.put('./index.html',cp));}
      return res;
    });
    e.waitUntil(net.then(()=>put,()=>{}));
    e.respondWith(caches.match('./index.html').then(hit=>{
      const fresh=net.then(res=>{if(res&&res.ok&&!res.redirected)return res;if(res&&res.redirected)return fetch(r);return hit||res;},()=>hit||Response.error());
      if(!hit)return fresh;
      return Promise.race([fresh,new Promise(ok=>setTimeout(()=>ok(hit),1500))]);
    }));
    return;
  }
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));}return res;})));
});
