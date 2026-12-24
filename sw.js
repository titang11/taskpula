const CACHE='taskpula-v8';
const FILES=[
  './',
  './index.html',
  './styles.css',
  './brand-glass.css',
  './homepage-ad.css',
  './platform-refurbishment.css',
  './taskpula-experience.css',
  './app.js',
  './modules.js',
  './watch.js',
  './circle.js',
  './admin.js',
  './admin-extensions.js',
  './ads.js',
  './navigation.js',
  './experience.js',
  './manifest.webmanifest',
  './assets/taskpula-logo.svg',
  './assets/taskpula-icon.svg'
];

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(key=>key.startsWith('taskpula-')&&key!==CACHE).map(key=>caches.delete(key))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;
  event.respondWith(
    caches.match(event.request).then(cached=>{
      if(cached)return cached;
      return fetch(event.request).then(response=>{
        if(response.ok&&response.type==='basic'){
          const copy=response.clone();
          caches.open(CACHE).then(cache=>cache.put(event.request,copy));
        }
        return response;
      });
    })
  );
});
