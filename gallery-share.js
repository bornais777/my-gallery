self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='POST'||req.url!==new URL('receive-image',self.registration.scope).href)return;
  event.respondWith((async()=>{
    const id=crypto.randomUUID(),cache=await caches.open('huapu-inbox-v1');
    for(const key of await cache.keys()){
      const old=await cache.match(key);
      if(Number(old?.headers.get('saved'))<Date.now()-3600000)await cache.delete(key);
    }
    const headers={'content-type':req.headers.get('content-type'),saved:String(Date.now())};
    await cache.put(new URL('inbox/'+id,self.registration.scope),new Response(await req.blob(),{headers}));
    return Response.redirect(self.registration.scope+'?share='+id,303);
  })());
});
