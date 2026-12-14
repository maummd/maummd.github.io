const C='work-mxnaqmq8',F=["./","index.html","icon-192.png","lib/hairline.min.js","lib/maumm-ai.js","lib/maumm-design.js","lib/maumm-export.js","lib/maumm-share.js","lib/maumm-work.js","lib/mexam-cloud.js","lib/mexam-config.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(/\/(index\.html)?$/.test(u.pathname)||/\.js$/.test(u.pathname)){e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)));return}
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
