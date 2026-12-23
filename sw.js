const C='hp-v1';
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||![location.origin,'https://www.gstatic.com'].includes(u.origin)) return;
  e.respondWith(fetch(e.request).then(r=>{
    if(r.ok){const s=r.clone();caches.open(C).then(c=>c.put(e.request,s))}
    return r;
  }).catch(()=>caches.match(e.request)));
});
