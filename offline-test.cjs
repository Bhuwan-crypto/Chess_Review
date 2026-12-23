// Run with node offline-test.cjs [https://.../Chess_Review/].
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const prefix='/Chess_Review/'
const types={'sw.js':'text/javascript','manifest.webmanifest':'application/manifest+json','index.html':'text/html; charset=utf-8',
 'icon-180.png':'image/png','icon-192.png':'image/png','icon-512.png':'image/png'}
const server=http.createServer((req,res)=>{
  const url=req.url.split('?')[0],file=url.slice(prefix.length)||'index.html'
  if(!url.startsWith(prefix)||!Object.hasOwn(types,file)){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':types[file],'Cache-Control':'no-cache'})
  fs.createReadStream(path.join(__dirname,file==='index.html'?'Chess Review.html':file)).pipe(res)
})
;(async()=>{
 const context=await chromium.launchPersistentContext('',{channel:'chrome',args:['--mute-audio'],isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
 try{
  if(!process.argv[2])await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const url=process.argv[2]||'http://127.0.0.1:'+server.address().port+prefix
  context.setDefaultTimeout(15000)
  const errors=[]
  const launch=async (suffix='',offline=false)=>{
    const p=await context.newPage()
    p.on('pageerror',err=>errors.push(err.message))
    const response=await p.goto(url+suffix,{timeout:120000})
    assert.equal(response.status(),200)
    if(offline)assert.ok(response.fromServiceWorker(),'not served from the offline cache')
    await p.waitForSelector('#start:enabled',{timeout:60000})
    return p
  }
  const page=await launch()
  const cdp=await context.newCDPSession(page)
  await cdp.send('Page.enable')
  await page.tap('#moreReview')
  await page.tap('#reviewLinks button:first-child')
  await page.waitForSelector('#offlineState.ready',{timeout:120000})
  console.log('Ready',await page.locator('#offlineState').innerText())
  if(process.env.APP_SHOTS)await page.screenshot({path:'app-install.png'})
  const manifest=await cdp.send('Page.getAppManifest')
  assert.equal(manifest.errors.length,0)
  assert.equal(JSON.parse(manifest.data).display,'standalone')
  const checks=await cdp.send('Page.getInstallabilityErrors')
  console.log('Installability',checks.installabilityErrors)
  assert.deepEqual(checks.installabilityErrors,[])
  await cdp.send('Network.clearBrowserCache')
  await context.setOffline(true)
  await page.close()
  if(server.listening)server.close()
  const p=await launch('',true)
  await p.tap('#settings')
  if(process.env.APP_SHOTS)await p.screenshot({path:'app-settings.png'})
  await p.tap('#openApp')
  await p.waitForSelector('#offlineState.ready')
  await p.tap('#appSheet .end')
  await p.tap('#looks .dismiss')
  await p.tap('header .primary')
  const pgn='[White "Offline Test"]\n[Black "Guest"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1'
  await p.setInputFiles('#pgnFiles',{name:'offline.pgn',mimeType:'application/x-chess-pgn',buffer:Buffer.from(pgn)})
  await p.waitForFunction(()=>document.querySelector('#input').value.includes('Offline Test'))
  await p.tap('#importer .saveButtons .primary')
  await p.waitForFunction(()=>activeGame&&ms.length===4&&ev.length===5,null,{timeout:60000})
  await p.tap('#start')
  await p.tap('[title="Next"]')
  await p.waitForSelector('#moves button.active')
  console.log('Offline PGN and Stockfish results',await p.evaluate(()=>[names,ev.length,idx]))
  if(process.env.APP_SHOTS)await p.screenshot({path:'app-review.png'})
  await p.waitForTimeout(650)
  await p.close()
  const again=await launch('index.html?check=offline',true)
  await again.tap('#historyBtn')
  await again.locator('.entryMain').filter({hasText:'Offline Test'}).tap()
  await again.waitForFunction(()=>activeGame&&ms.length===4&&ev.length===5)
  assert.deepEqual(errors,[])
  console.log('Offline restart and saved review passed')
 }finally{if(server.listening)server.close();await context.close()}
})().catch(err=>{console.error(err.stack.slice(0,950));process.exitCode=1})
