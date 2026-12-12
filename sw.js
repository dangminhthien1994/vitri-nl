const V='vtnl-v3';
const FILES=["./", "data.js", "icon-180.png", "icon-192.png", "icon-512.png", "index.html", "lang/eng.traineddata.gz", "lib/bc-worker.js", "lib/core/tesseract-core-lstm.wasm.js", "lib/core/tesseract-core-simd-lstm.wasm.js", "lib/tesseract.min.js", "lib/worker.min.js", "lib/xlsx.mini.min.js", "lib/zxing.min.js", "manifest.webmanifest"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// data.js & index: mạng trước (để nhận bản mới), lỗi mạng thì dùng bản lưu
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const fresh=/\/(index\.html|data\.js)?$/.test(u.pathname)||u.pathname.endsWith('data.js');
  if(fresh){e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));return}
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));
});
