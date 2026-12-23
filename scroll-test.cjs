const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{const b=await chromium.launch({channel:'chrome'})
try{const p=await b.newPage({viewport:{width:1280,height:680}})
p.on('pageerror',e=>console.log(e.message))
await p.goto(require('url').pathToFileURL(require('path').resolve('Chess Review.html')).href)
await p.waitForSelector('#start:enabled')
for(const width of [1280,390]){
await p.setViewportSize({width,height:680})
await p.evaluate(()=>{review=false;go(0)})
console.log('summary',width,await p.locator('aside').boundingBox())
await p.evaluate(()=>{review=true;go(1);scrollTo(0,document.body.scrollHeight)})
const log=[]
for(let j=1;j<=33;j++){
await p.evaluate(i=>go(i),j)
await p.evaluate(()=>new Promise(requestAnimationFrame))
log.push(await p.evaluate(()=>[scrollY,document.querySelector('#board').getBoundingClientRect().top,document.querySelector('aside').offsetHeight,document.querySelector('#moves').clientHeight,document.querySelector('#start').getBoundingClientRect().top]))}
console.log('ranges',log[0].map((x,i)=>[Math.min(...log.map(t=>t[i])),Math.max(...log.map(t=>t[i]))]))
}
}finally{await b.close()}})()

