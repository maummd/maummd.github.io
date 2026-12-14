// 한 번 열면 인터넷 없이도 사건 · 서면을 볼 수 있어요.
const C='selflaw-mxn1mbjm',F=["./","index.html","data.js","app.js","icon-192.png","lib/fflate.js","lib/hairline.min.js","lib/i18n-common.js","lib/maumm-ai.js","lib/maumm-design.js","lib/maumm-export.js","lib/maumm-i18n.js","lib/maumm-reader.js","lib/maumm-remind.js","lib/maumm-route.js","lib/maumm-share.js","lib/maumm-today.js","lib/pdf.min.js","lib/pdf.worker.min.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(/\/(index\.html)?$/.test(u.pathname)||/\.js$/.test(u.pathname)||/\/exam\/data\//.test(u.pathname)){e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)));return}
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
