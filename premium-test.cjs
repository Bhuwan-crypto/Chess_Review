const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
const p=await browser.newPage({viewport:{width:1440,height:970},deviceScaleFactor:.65})
const errors=[]
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
await p.addInitScript(()=>{window.hitCount=0;const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){window.hitCount++;return start.apply(this,args)}})
await p.goto(require('url').pathToFileURL(require('path').resolve('Chess Review.html')).href)
await p.waitForSelector('#start:enabled')
console.log(await p.locator('#detail').innerText())
await p.screenshot({path:'summary-new.png'})
await p.click('#start')
await p.locator('#moves button').nth(30).click()
assert.equal(await p.locator('.sq .badge').getAttribute('title'),'Brilliant')
await p.locator('#moves button').nth(32).click()
assert.equal(await p.locator('.sq .badge').getAttribute('title'),'Great')
console.log(await p.evaluate(()=>[hitCount,audioCtx.state]))
assert.ok(await p.evaluate(()=>hitCount>0&&audioCtx.state==='running'))
await p.locator('#moves button').nth(29).click()
await p.click('[data-square=b3]');await p.click('[data-square=b8]')
await p.waitForSelector('#variationGrade .badge')
assert.equal(await p.locator('#variationGrade .badge').getAttribute('title'),'Brilliant')
await p.click('#start')
await p.click('#settings');await p.click('#soundTab');await p.uncheck('#soundOn');await p.click('text=Save changes')
const num=await p.evaluate(()=>hitCount)
await p.click('[title=Next]')
assert.equal(await p.evaluate(()=>hitCount),num)
for(const board of ['Walnut','Forest','Slate','Maple','Metal','Amethyst']){
await p.evaluate(board=>{applyLook({board,set:board==='Maple'?'Maple':'Classic'});render()},board)
for(const width of [340,920,1440]){
await p.setViewportSize({width,height:width===1440?970:780})
await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
const layout=await p.evaluate(()=>({page:document.documentElement.scrollWidth-innerWidth,box:$('aside').scrollWidth-$('aside').clientWidth,
 wide:[...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,6).map(el=>[el.tagName,el.id,el.getBoundingClientRect().right])}))
assert.ok(layout.page<=0&&layout.box<=1,board+' '+width+' '+JSON.stringify(layout))
if(board==='Amethyst'&&width===340)await p.screenshot({path:'review-phone.png',fullPage:true})
}
}
await p.screenshot({path:'review-new.png'})
await p.reload();assert.ok(await p.evaluate(()=>appearance.sound===false))
assert.deepEqual(errors,[])
console.log('All passed')
}finally{await browser.close()}})()




