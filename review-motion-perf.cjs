'use strict'
const {chromium}=require('playwright-core'),{Chess}=require('chess.js'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const first='1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 O-O 8. c3 d5 9. exd5 Nxd5 10. Nxe5 Nxe5 11. Rxe5 c6 12. d4 Bd6 13. Re1 Qh4 14. g3 Qh3 15. Re4 g5 16. Qf1 Qh5 17. Nd2 Bf5'
const g=new Chess();g.loadPgn(first)
g.header('White','Ari','Black','Kay')
let seed=442
for(let i=34;i<100&&!g.isGameOver();i++){
 const legal=g.moves()
 seed=seed*16807%2147483647;g.move(legal[seed%legal.length])
}
const filename=path.resolve(process.argv[2]||'Chess Review.html')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
 const p=await b.newPage({offline:true,viewport:{width:1440,height:900}})
 p.setDefaultTimeout(120000)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message.slice(0,160))})
 await p.goto(pathToFileURL(filename).href);await p.waitForSelector('#start:enabled')
 await p.click('text=Import PGN');await p.fill('#input',g.pgn());await p.click('text=Review now');await p.waitForSelector('#start:enabled')
 await p.evaluate(()=>{
  window.timings={}
  for(const name of ['soundMove','variation','warmIdeas','coach','panel','go','animateMove','showCoach','render','paintPosition','hint','voiceBank','followMove','savePlace','decorate','currentPosition','clearMotions']){
   let fn=window[name];if(!fn)continue
   window[name]=function(...args){const t=performance.now();const x=fn(...args);(timings[name]??=[]).push(performance.now()-t);return x}
  }
  window.long=[]
  new PerformanceObserver(list=>long.push(...list.getEntries().map(e=>[Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask'})
  window.stats=a=>{a=a.slice().sort((x,y)=>x-y);return [a.length,...[a.reduce((x,y)=>x+y,0)/a.length,a[Math.floor(a.length*.95)],a.at(-1)].map(x=>+(x||0).toFixed(2))]}
 })
 await p.click('#start')
 console.log('Loaded',await p.evaluate(()=>[ms.length,appearance.coach,appearance.readAloud]))
 const output=await p.evaluate(async()=>{
  const res={},raf=()=>new Promise(r=>requestAnimationFrame(r))
  const job=async(label,list,spacing)=>{
    const frames=[],work=[],startDelays=[],created={board:0,panel:0}
    const obs=new MutationObserver(rows=>{for(const r of rows)created[boardEl.contains(r.target)?'board':'panel']+=r.addedNodes.length})
    for(const el of [boardEl,$('aside')])obs.observe(el,{childList:true,subtree:true})
    window.timings={};long.length=0
    let t=await raf()
    for(const i of list){
      const s=performance.now()
      go(i);work.push(performance.now()-s)
      const now=performance.now()
      let first=true
      do{const stamp=await raf();if(first)startDelays.push(performance.now()-s);first=false;frames.push(stamp-t);t=stamp}while(performance.now()-now<spacing)
    }
    obs.disconnect()
    res[label]={work:stats(work),frames:stats(frames),above20:frames.filter(v=>v>20).length,toNextFrame:stats(startDelays),created,long:long.slice(0,10),functions:Object.fromEntries(Object.entries(timings).map(([k,v])=>[k,stats(v)]))}
  }
  await job('paced',Array.from({length:24},(_,j)=>j+2),200)
  await job('fast',Array.from({length:ms.length-25},(_,j)=>26+j),0)
  await job('rewind',Array.from({length:ms.length},(_,j)=>ms.length-1-j),0)
  appearance.readAloud=true
  await job('spoken',[1,2,3,4,5,6],330)
  stopReading()
  return res
 })
 for(const [name,val] of Object.entries(output))console.log(name,JSON.stringify(val))
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(err=>{console.error(err.stack.slice(0,480));process.exitCode=1})

