const CACHE="travlzi-shell-v4";
const FILES=[
  "./","./index.html","./planner.html","./account.html","./destinations.html","./destination.html","./group-trips.html","./interlaken.html","./inverness.html","./travel-essentials.html","./privacy-policy.html",
  "./style.css","./planner.css","./features.css","./travlzi-ui.css","./account.css",
  "./script.js","./planner.js","./planner-destinations.js","./features.js","./auth-nav.js","./destination.js","./group-trips.css","./content.json",
  "./partners.json","./manifest.webmanifest","./images/travlzi-logo.svg"
];
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(key=>key.startsWith("travlzi-shell-")&&key!==CACHE).map(key=>caches.delete(key))))
      .then(()=>self.clients.claim())
  );
});
self.addEventListener("fetch",event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=="GET"||url.origin!==self.location.origin)return;
  const refreshFirst=request.mode==="navigate"||/\\.(html|js|css|json|webmanifest)$/.test(url.pathname);
  event.respondWith((async()=>{
    if(refreshFirst){
      try{
        const response=await fetch(request,{cache:"no-store"});
        if(response.ok){
          const cache=await caches.open(CACHE);
          await cache.put(request,response.clone());
        }
        return response;
      }catch(error){
        return (await caches.match(request))||(await caches.match("./index.html"));
      }
    }
    const cached=await caches.match(request);
    if(cached)return cached;
    try{
      const response=await fetch(request);
      if(response.ok){
        const cache=await caches.open(CACHE);
        await cache.put(request,response.clone());
      }
      return response;
    }catch(error){
      return caches.match("./index.html");
    }
  })());
});
