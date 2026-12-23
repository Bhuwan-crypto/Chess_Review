'use strict'
// build.cjs updates this revision when the offline files change.
const revision='f41ec9c4c24a328404d2'
const scope=self.registration.scope
const prefix='chess-review:'+scope+':'
const current=prefix+revision
const files=['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png']
const urls=files.map(file=>new URL(file,scope).href)
const documents=new Set([scope,new URL('index.html',scope).href,new URL('Chess%20Review.html',scope).href])

async function prepare(){
  const cache=await caches.open(current)
  // Add the whole set atomically. A failed download leaves the previous worker in charge.
  await cache.addAll(urls.map(url=>new Request(url,{cache:'no-cache',redirect:'error'})))
}
self.addEventListener('install',event=>{
  event.waitUntil(prepare().then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys()
    await Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==current).map(key=>caches.delete(key)))
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET')return
  const url=new URL(request.url)
  url.search=''
  url.hash=''
  const key=request.mode==='navigate'&&documents.has(url.href)?scope:url.href
  // Do not store player searches, archives or requests to third parties.
  if(!urls.includes(key))return
  event.respondWith((async()=>{
    const cached=await caches.match(key,{cacheName:current}).catch(()=>null)
    return cached||fetch(request)
  })())
})
self.addEventListener('message',event=>{
  if(!['check','repair'].includes(event.data)||!event.ports[0])return
  event.waitUntil((async()=>{
    try{
      if(event.data==='repair')await prepare()
      const keys=await (await caches.open(current)).keys()
      event.ports[0].postMessage(urls.every(url=>keys.some(item=>item.url===url)))
    }catch{event.ports[0].postMessage(false)}
  })())
})
