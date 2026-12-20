// Keeps Corpus Mundi opening with no internet: the page, its entries and icon are
// saved on the device, and fonts, pictures and the listening library are kept once seen.
// Calls to AI services and Firebase always go live.
const CACHE='enc-v24',MEDIA='enc-media-v1';
const SHELL=['./','index.html','entries.json','manifest.json','icon.svg','icon-192.png','icon-512.png','icon-maskable-512.png'];
const KEEP=['cdn.jsdelivr.net','www.gstatic.com','fonts.googleapis.com','fonts.gstatic.com','upload.wikimedia.org','thumb.wikimedia.org'];
const FRESH=['en.wikipedia.org','commons.wikimedia.org'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==MEDIA&&k.startsWith('enc-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
function put(name,req,res){if(res&&(res.ok||res.type==='opaque')){const c=res.clone();caches.open(name).then(x=>x.put(req,c));}return res;}
// Things shared in from the phone's Share button (a picture, a TikTok, a link) are held for the page to pick up.
async function takeShare(req){try{const f=await req.formData();const c=await caches.open('cm-share');const m=f.getAll('media').find(x=>x&&x.size);
  const isBook=m&&(/epub|pdf|^text\//.test(m.type||'')||/\.(epub|pdf|txt|md)$/i.test(m.name||''));
  if(isBook){await c.put('./_share/book',new Response(m,{headers:{'Content-Type':m.type||'application/octet-stream','X-Name':encodeURIComponent(m.name||'book')}}));await c.delete('./_share/img');}
  else{await c.delete('./_share/book');if(m)await c.put('./_share/img',new Response(m,{headers:{'Content-Type':m.type||'image/jpeg'}}));else await c.delete('./_share/img');}
  await c.put('./_share/data',new Response(JSON.stringify({title:f.get('title')||'',text:f.get('text')||'',url:f.get('url')||''}),{headers:{'Content-Type':'application/json'}}));}catch(err){}
  return Response.redirect('./?shared=1',303);}
self.addEventListener('fetch',e=>{
  const req=e.request;const u=new URL(req.url);
  if(req.method==='POST'&&u.origin===location.origin&&u.searchParams.has('share')){e.respondWith(takeShare(req));return;}
  if(req.method!=='GET')return;
  if(u.origin===location.origin){e.respondWith(fetch(u.href,{cache:'no-cache',credentials:'same-origin'}).then(r=>put(CACHE,req,r)).catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));return;}
  if(KEEP.includes(u.hostname)){e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>put(MEDIA,req,r))));return;}
  if(FRESH.includes(u.hostname)&&!u.searchParams.has('gsrsearch')){e.respondWith(fetch(req).then(r=>put(MEDIA,req,r)).catch(()=>caches.match(req)));}
});
