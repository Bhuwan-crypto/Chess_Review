'use strict'
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
 const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:1300,height:850}})
 p.setDefaultTimeout(8000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,150))})
 p.on('dialog',async d=>{errors.push(d.message());await d.dismiss()})
 await p.goto(pathToFileURL(resolve(process.argv[2]||'Chess Review.html')).href)
 await p.waitForSelector('#start:enabled')
 const white='[SetUp "1"]\n[FEN "7k/P7/8/8/8/8/8/7K w - - 0 1"]\n\n1. a8=Q+'
 const black='[SetUp "1"]\n[FEN "7k/8/8/8/8/8/p7/1R5K b - - 0 1"]\n\n1... axb1=Q+'
 const sel=s=>'[data-square="'+s+'"]'
 const picker=p.locator('#promotion')
 const choose=key=>picker.locator('[data-piece="'+key+'"]')
 async function setup(c,flipped,retry=false){
   await p.evaluate(pgn=>loadGame(pgn),c==='w'?white:black)
   await p.waitForSelector('#start:enabled',{timeout:45000})
   await p.evaluate(([f,retry])=>{flip=f;review=true;go(retry?1:0,true);if(retry)practice('retry')},[flipped,retry])
 }
 async function reveal(c,method){
   const [a,z]=c==='w'?['a7','a8']:['a2','b1']
   const square=p.locator(sel(z))
   await p.locator('#board').scrollIntoViewIfNeeded()
   const before=await p.evaluate(()=>displayedFen())
   if(method==='drag'){
     const f=await p.locator(sel(a)).boundingBox(),t=await square.boundingBox()
     await p.mouse.move(f.x+f.width/2,f.y+f.height/2)
     await p.mouse.down()
     await p.mouse.move(t.x+t.width/2,t.y+t.height/2,{steps:7})
     await p.mouse.up()
   }else{
     await p.locator(sel(a))[method]()
     await square[method]()
   }
   await picker.waitFor({state:'visible'})
   await p.waitForFunction(()=>Array.from(document.querySelectorAll('#promotion img')).every(img=>img.complete&&img.naturalWidth>0))
   assert.equal(await p.evaluate(()=>displayedFen()),before)
   assert.deepEqual(await picker.locator('[data-piece]').evaluateAll(buttons=>buttons.map(btn=>btn.getAttribute('aria-label'))),['Queen','Rook','Bishop','Knight'])
   assert.ok(await p.evaluate(c=>Array.from(document.querySelectorAll('#promotion [data-piece]')).every(btn=>btn.firstElementChild.getAttribute('src')===pieces[c+btn.dataset.piece.toUpperCase()]),c))
   const q=await choose('q').boundingBox(),n=await choose('n').boundingBox(),dst=await square.boundingBox(),box=await picker.boundingBox()
   assert.ok(box.x>=0&&box.y>=0&&box.y+box.height<=p.viewportSize().height&&box.x+box.width<=p.viewportSize().width,JSON.stringify(box))
   assert.ok(Math.abs(q.y-dst.y)<Math.abs(n.y-dst.y),'Queen should be nearest to the destination')
   if(process.env.PREVIEW)await p.locator('body').page().screenshot({path:'promotion-'+c+'.png',clip:await p.locator('#board').boundingBox()})
   return before
 }
 async function result(c,k,retry=false){
   await picker.waitFor({state:'hidden'})
   const state=await p.evaluate(([s,retry])=>[cell(s).pieceImage?.alt,currentPosition().get(s)?.type,retry?trial?.promotion:branch.at(-1)?.promotion,mode],[c==='w'?'a8':'b1',retry])
   assert.deepEqual(state,[c+k,k,k,retry?'retry':'analysis'])
 }
 await setup('w',false)
 for(const cancel of ['escape','outside','button']){
   const before=await reveal('w','click')
   if(cancel==='escape')await p.keyboard.press('Escape')
   else if(cancel==='outside')await p.mouse.click(5,5)
   else await p.click('#promotion .cancel')
   assert.equal(await picker.isVisible(),false)
   assert.equal(await p.evaluate(()=>displayedFen()),before)
 }
 console.log('All cancellation paths preserved the position')
 for(const [c,flipped,method,k] of [['w',false,'click','q'],['w',true,'drag','n'],['b',false,'drag','r'],['b',true,'click','b']]){
   await setup(c,flipped)
   await reveal(c,method)
   await choose(k).click()
   await result(c,k)
   await p.keyboard.press('ArrowLeft')
   assert.equal(await p.evaluate(()=>currentPosition().get(liveFen().includes(' w ')?'a7':'a2')?.type),'p')
   console.log('Passed',c,k,method,flipped?'flipped':'normal')
 }
 await p.setViewportSize({width:360,height:720})
 await setup('b',false)
 await reveal('b','tap')
 await choose('n').tap()
 await result('b','n')
 await setup('w',true,true)
 await reveal('w','tap')
 await p.keyboard.press('b')
 await result('w','b',true)
 console.log('Touch, capture, undo, keyboard and retry passed')
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,680));process.exitCode=1})
