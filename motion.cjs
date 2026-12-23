const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{
const p=await browser.newPage(),errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(require('url').pathToFileURL(require('path').resolve('Chess Review.html')).href)
assert.equal(await p.title(),'Chess Review')
await p.waitForSelector('#start:enabled')
await p.click('#start')
await p.click('[title=Next]')
for(const [pgn,count] of [['1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. O-O',2],['1. e4 d5 2. exd5',2],['1. e4 a6 2. e5 d5 3. exd6',2],['[SetUp "1"]\n[FEN "7k/P7/8/8/8/8/8/7K w - - 0 1"]\n\n1. a8=Q+',3]]){
await p.evaluate(s=>{loadGame(s);flip=!flip;go(ms.length-1)},pgn)
for(const delta of [1,-1]){
assert.equal(await p.evaluate(d=>{go(idx+d);return $('#board').getAnimations({subtree:true}).length},delta),count)
await p.waitForTimeout(320)
assert.ok(await p.evaluate(()=>$('#board').querySelectorAll('img').length===new Chess(pos[idx]).board().flat().filter(Boolean).length))
}
console.log('passed',pgn.slice(-12))}
await p.emulateMedia({reducedMotion:'reduce'})
assert.equal(await p.evaluate(()=>{go(idx+1);return document.getAnimations().filter(a=>a.effect.target.tagName==='IMG').length}),0)
await p.setViewportSize({width:360,height:740})
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=360))
assert.deepEqual(errors,[])
console.log('Chrome tests passed')
}finally{await browser.close()}})()

