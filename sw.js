// Network first; saved copy when offline. Audio and other sites' data are never stored.
// D keeps books, hadith and tafsir already read, so a new release does not empty them; the network copy always replaces them
const D='nh-data',KEEP=/\.(json|woff2|webp)$/;
const N='nh-61',CORE=['/','/surahs.json','/quran.json','/i18n.json','/duas.json','/namaz.json','/hadith-index.json','/topics.json','/tafsir-index.json','/icon.png','/qw.json','/pages.json','/indopak.json','/ml-i15.json','/ml-i18.json','/terms.json','/sn.json','/fonts/nh-indopak.woff2','/fonts/amiri-quran.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(N).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>/^nh-\d+$/.test(x)&&x!=N).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!='GET'||q.headers.has('range'))return;
const font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(font){e.respondWith(caches.open(N).then(async c=>await c.match(q)||fetch(q).then(r=>{if(r.ok||r.type=='opaque')c.put(q,r.clone());return r})));return}
if(u.origin!=location.origin)return;const key=u.origin+u.pathname;
e.respondWith(fetch(q).then(r=>{if(r.ok&&r.status==200){const k=r.clone();e.waitUntil(caches.open(KEEP.test(u.pathname)&&!CORE.includes(u.pathname)?D:N).then(c=>c.put(key,k)).catch(()=>{}))}return r}).catch(async()=>{const c=await caches.open(N);return await c.match(key)||await(await caches.open(D)).match(key)||(q.mode=='navigate'?c.match('/'):Response.error())}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(c=>c[0]?c[0].focus():self.clients.openWindow('/')))});
