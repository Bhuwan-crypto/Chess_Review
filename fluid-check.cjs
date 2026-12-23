const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const path=require('node:path'),url=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width:1360,height:850},offline:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,130))})
 await p.goto(url.pathToFileURL(path.resolve(process.argv[2]||'Chess Review.html')).href)
 await p.waitForSelector('#start:enabled')
 await p.click('#start')
 await p.evaluate(async()=>{
   const wait=t=>new Promise(r=>setTimeout(r,t))
   const frame=()=>new Promise(requestAnimationFrame)
   const verify=()=>{
     const game=new Chess(displayedFen())
     for(const [sq,node] of cells){
       const piece=game.get(sq)
       if((node.pieceImage?.alt||'')!==(piece?piece.color+piece.type:''))throw Error('Position mismatch '+sq)
       if(node.pieceImage&&node.pieceImage.parentElement!==node)throw Error('Detached piece '+sq)
     }
   }
   const settle=async()=>{
     await wait(270);verify()
     if(motions.size||boardEl.querySelectorAll('img').length!==new Chess(displayedFen()).board().flat().filter(Boolean).length)throw Error('Animation left extra pieces')
   }
   for(const name of Object.keys(sets)){
     pieces=sets[name];flip=!flip;render()
     go(0,true)
     for(const n of [8,14,28,9,3,1,2,3,4,5,4,3,2,1]){
       go(n);verify()
       if(!motions.size)throw Error('Skipped slide to '+n)
       await frame()
     }
     await settle()
   }
   go(0,true)
   const capture=ms.findIndex((m,i)=>m.captured&&i>1)
   go(capture+1);await frame();go(capture);verify()
   const target=cell(ms[capture].to)
   if(target.querySelectorAll('img').length!==1)throw Error('Duplicate piece on reversing a capture jump')
   await settle()
   go(1,true)
   practice('best')
   for(let i=0;i<Math.min(line.length,5);i++){advance(1);verify();await frame()}
   while(step>0){advance(-1);verify();await frame()}
   await settle()
   go(0,true)
   const sequence=ms.slice(0,22)
   let button
   for(const m of sequence){
     pick(m.from);pick(m.to)
     button??=$('#playBest')
     if($('#playBest')!==button)throw Error('Replaced controls')
     verify();await frame()
   }
   await settle()
   while(branch.length){undoBranch();verify();await frame()}
   await settle()
   if($('#variationGrade').textContent||$('.tryMove'))throw Error('Stale moves')
   go(0,true);flip=false;render()
   pick('e2');pick('e4')
   await wait(60);await frame()
   const img=cell('e4').pieceImage
   const y=img.getBoundingClientRect().y
   undoBranch()
   if(Math.abs(img.getBoundingClientRect().y-y)>4)throw Error('Analysis reversal snapped')
   await settle()
   go(0,true)
   boardEl.addEventListener('pointerup',()=>{
     window.released=Array.from(motions.keys(),a=>[a.effect.target.parentNode?.dataset.square,a.effect.getTiming().duration])
   })
 })
 console.log('All piece styles, jumps, best line, analysis, rapid rewind and mid-move undo passed')
 const point=async sq=>p.locator('[data-square="'+sq+'"]').evaluate(el=>{
   const r=el.getBoundingClientRect()
   return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width}
 })
 async function drag(from,to,expected){
   const a=await point(from),z=await point(to)
   await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(z.x+z.w*.27,z.y+z.w*.18,{steps:4})
   const ghost=await p.locator('.heldPiece').boundingBox()
   assert.ok(Math.abs(ghost.x+ghost.width/2-z.x-z.w*.27)<2)
   await p.mouse.up()
   const effects=await p.evaluate(()=>window.released)
   if(expected)assert.ok(effects.some(([s,ms])=>s===expected&&ms<=165),JSON.stringify(effects))
   else assert.equal(effects.length,0)
   await p.waitForTimeout(210)
   assert.equal(await p.locator('.heldPiece').count(),0)
 }
 await drag('e7','e5','e7')
 await drag('e2','e5','e2')
 await drag('e2','e4','e4')
 await p.click('[title="Flip board"]')
 await drag('d7','d5','d5')
 await drag('e4','d5','d5')
 assert.equal(await p.evaluate(()=>branch.map(m=>m.san).join(' ')),'e4 d5 exd5')
 await p.emulateMedia({reducedMotion:'reduce'})
 await drag('b8','c6',null)
 await p.evaluate(()=>{go(14);go(15)})
 assert.equal(await p.evaluate(()=>motions.size),0)
 assert.deepEqual(errors,[])
 console.log('Pointer tracking, off-center landings, wrong-turn and illegal returns, capture, flip and reduced motion passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,780));process.exitCode=1})
