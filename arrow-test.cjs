const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:{width:1340,height:990}})
p.setDefaultTimeout(25000)
p.on('pageerror',e=>console.log(e.message))
await p.goto(require('url').pathToFileURL(require('path').resolve('Chess Review.html')).href)
await p.waitForSelector('#start:enabled')
await p.click('[title=First]')
await p.click('[title="Flip board"]')
await p.locator('#board').screenshot({path:'board.png'})
assert.ok(await p.evaluate(()=>document.querySelector('#hint').dataset.key===ev[0].best.from+ev[0].best.to+'true'))
await p.click('#start')
await p.click('text=Retry')
assert.equal(await p.locator('#hint').count(),0)
await p.locator('.coach button').nth(1).click()
assert.ok(await p.evaluate(()=>document.querySelector('#hint').dataset.key===ev[0].best.from+ev[0].best.to+'true'))
await p.click('text=Return')
await p.evaluate(()=>go(ev.findIndex(e=>candidates(e.rows,e.best).length>1)))
assert.ok(await p.locator('#hint path').count()>1)
async function verifyCycle(){
const result=await p.evaluate(async()=>{
  const groups=Array.from(document.querySelectorAll('#hint g')),seen=new Set()
  let hidden=false,peak=0,overlap=false
  for(let j=0;j<200;j++){
    const visible=groups.map(g=>Number(getComputedStyle(g).opacity))
    peak=Math.max(peak,...visible)
    if(visible.filter(n=>n>0).length>1)overlap=true
    if(visible.every(n=>n===0))hidden=true
    visible.forEach((v,i)=>{if(v>.4)seen.add(i)})
    if(hidden&&seen.size===groups.length&&j>50)break
    await new Promise(resolve=>setTimeout(resolve,35))
  }
  return {total:groups.length,seen:seen.size,hidden,peak,overlap}
})
console.log(result)
assert.ok(result.total===result.seen&&result.hidden&&!result.overlap&&result.peak<=.45)
}
await verifyCycle()
await p.evaluate(()=>go(ev.findIndex(e=>candidates(e.rows,e.best).length===1)))
await verifyCycle()
await p.locator('#board').screenshot({path:'arrows.png'})
await p.evaluate(()=>go(0))
await p.click('[data-square=e2]');await p.click('[data-square=e4]')
await p.waitForFunction(()=>live.depth>=10)
assert.ok(await p.evaluate(()=>document.querySelector('#hint').dataset.key===live.pv[0].from+live.pv[0].to+'true'))
await p.evaluate(()=>loadGame('1. f3 e5 2. g4 Qh4#'))
await p.waitForSelector('#start:enabled')
assert.equal(await p.locator('#hint').count(),0)
console.log('Arrows passed')
}finally{await browser.close()}})()

