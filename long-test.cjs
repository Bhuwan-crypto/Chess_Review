const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{const b=await chromium.launch({channel:'chrome'})
try{const p=await b.newPage({viewport:{width:1280,height:680}})
p.on('pageerror',e=>console.log(e.message))
await p.goto(require('url').pathToFileURL(require('path').resolve('Chess Review.html')).href)
await p.evaluate(()=>loadGame(Array.from({length:30},(_,i)=>(i*2+1)+'. Nf3 Nf6 '+(i*2+2)+'. Ng1 Ng8').join(' ')))
await p.waitForSelector('#start:enabled',{timeout:60000})
for(const width of [1280,390]){
await p.setViewportSize({width,height:680})
await p.evaluate(()=>{review=false;go(0)})
console.log('summary',width,await p.locator('aside').boundingBox())
await p.evaluate(()=>{review=true;go(1);scrollTo(0,document.body.scrollHeight)})
const log=[]
for(let j=1;j<=120;j++){
await p.evaluate(i=>go(i),j)
await p.evaluate(()=>new Promise(requestAnimationFrame))
log.push(await p.evaluate(()=>[scrollY,document.querySelector('#board').getBoundingClientRect().top,document.querySelector('aside').offsetHeight,document.querySelector('#moves').clientHeight,document.querySelector('#start').getBoundingClientRect().top]))}
for(const n of [0,1,2,4])assert.equal(new Set(log.map(row=>row[n])).size,1)
assert.ok(await p.evaluate(()=>{const list=document.querySelector('#moves');return list.scrollTop>0&&list.querySelectorAll('button').length===120}))
const y=await p.evaluate(()=>scrollY)
await p.locator('#moves').hover()
await p.mouse.wheel(0,700)
await p.waitForTimeout(200)
assert.equal(await p.evaluate(()=>scrollY),y)
await p.keyboard.press('ArrowLeft')
assert.equal(await p.evaluate(()=>idx),119)
assert.equal(await p.evaluate(()=>scrollY),y)
console.log('ranges',log[0].map((x,i)=>[Math.min(...log.map(t=>t[i])),Math.max(...log.map(t=>t[i]))]))
}
}finally{await b.close()}})()

