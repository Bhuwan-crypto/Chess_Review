const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path'),url=require('url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width:1366,height:768},offline:true})
 p.setDefaultTimeout(40000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message.slice(0,200))})
 await p.goto(url.pathToFileURL(path.resolve(process.argv[2]||'Chess Review.html')).href)
 await p.evaluate(()=>{appearance.voiceChoices.hinata='willow'})
 const start=async()=>{await p.waitForSelector('#start:enabled');await p.click('#start')}
 await start()
 const spoken=await p.evaluate(()=>{
   const lines=[]
   for(let i=1;i<=ms.length;i++){
     go(i,true)
     const t=spokenComment()
     if(t!==gameNotes[i-1]||!generatedLine('willow',t,reactionType()).exact)throw Error('Missing narration at '+i)
     lines.push(t)
   }
   return lines
 })
 assert.equal(new Set(spoken).size,33)
 assert.match(spoken[21],/pinned/)
 assert.match(spoken[30],/bait/)
 if(process.env.PICTURES){
  for(const [i,id] of [[1,'opening'],[22,'pin'],[31,'queen']]){
   await p.evaluate(i=>go(i,true),i)
   await p.mouse.move(1,1)
   await p.locator('aside').screenshot({path:'hinata-'+id+'.png'})
  }
 }
 await p.evaluate(()=>loadGame('1. d4 d5 2. c4 e6 3. Nc3 Nf6 *'))
 await start()
 const found=await p.evaluate(()=>{
   const results=[]
   const check=(fen,san,expected)=>{
     const m=new Chess(fen).move(san)
     const text=willowLesson(0,m,m,null,key=>key)
     if(text!==expected)throw Error('For '+san+' expected '+expected+', got '+text)
     if(!generatedLine('willow',hinataPrompts[expected],expected).exact)throw Error('Missing audio for '+expected)
     results.push(text)
   }
   check('3q3k/8/8/4N3/8/8/8/K7 w - - 0 1','Nf7+','RoyalFork')
   check('4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1','Bb5','PinKing')
   check('3q3k/8/5n2/8/8/8/8/2B1K3 w - - 0 1','Bg5','PinQueen')
   check('4k3/8/8/8/8/8/4N3/K3R3 w - - 0 1','Nc3+','Discovered')
   check('4k3/8/8/8/8/8/8/4K2R w K - 0 1','O-O','Castle')
   check('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2','exd6','EnPassant')
   check('4k3/P7/8/8/8/8/8/4K3 w - - 0 1','a8=Q+','Promotion')
   check('4k3/8/8/8/8/8/8/K6R w - - 0 1','Rd1','OpenFile')
   for(let i=1;i<=ms.length;i++){
     go(i,true)
     const clip=generatedLine('willow',spokenComment(),reactionType())
     if(!clip?.exact||!$('.speech p').textContent.includes(clip.sentence))throw Error('Speech and position mismatch at '+i)
   }
   return results
 })
 console.log('All 33 annotations and a separate opening passed.',found)
 await p.evaluate(()=>loadGame('1. f3 e5 2. g4 Qh4# 0-1'))
 await start()
 await p.evaluate(()=>go(3,true))
 console.log('Imported game',await p.innerText('.speech p'))
 assert.match(await p.innerText('.speech p'),/Qh4#/)
 await p.evaluate(()=>go(4,true))
 assert.match(await p.innerText('.speech p'),/Checkmate/)
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,500));process.exitCode=1})
