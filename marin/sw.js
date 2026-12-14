// 한 번 열면 인터넷 없이도 놀이 · 공부를 할 수 있어요.
const C='marin-mxnaqmr4',F=["./","index.html","data.js","chars.js","app.js","icon-192.png","lib/config.js","lib/hairline.min.js","lib/maumm-ai.js","lib/maumm-chat.js","lib/maumm-design.js","lib/maumm-errand.js","lib/maumm-kids.js","lib/maumm-share.js","lib/mexam-cloud.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(/\/(index\.html)?$/.test(u.pathname)||/\.js$/.test(u.pathname)){e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)));return}
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
