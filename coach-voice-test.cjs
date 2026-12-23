const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path'),url=require('url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900},offline:true})
 p.setDefaultTimeout(30000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message.slice(0,180));console.log(e.message.slice(0,180))})
 const coaches={hinata:'willow',naruto:'spark',noelle:'gentle',goku:'stride',totoro:'cedar'}
 await p.addInitScript(()=>{
   Object.defineProperty(window,'speechSynthesis',{get(){throw Error('Unexpected device voice')}})
   if(!localStorage.getItem('review.appearance'))localStorage.setItem('review.appearance',JSON.stringify({
     coach:'hinata',coachVersion:3,voiceChoices:{hinata:'Zira',naruto:'David',goku:'Mark',totoro:'Old',noelle:'Old'}
   }))
 })
 const ready=async()=>{await p.waitForSelector('#start:enabled');await p.evaluate(()=>Promise.all([coachReady,lineReady]))}
 const open=()=>p.click('#settings')
 const choose=id=>p.click('#coachChoices [data-coach="'+id+'"]')
 const save=async()=>{await p.click('#saveSettings');await p.waitForSelector('#looks',{state:'hidden'})}
 const idle=async()=>{await p.waitForTimeout(350);assert.ok(await p.evaluate(()=>!reading&&!voiceTimer))}
 const playing=async(v,preview=false)=>{
   await p.waitForFunction(()=>!!reading?.source&&!!reading.generated)
   const info=await p.evaluate(()=>({voice:reading.generated.voice,preview:reading.preview,sentence:reading.generated.sentence,exact:reading.generated.exact}))
   assert.equal(info.voice,v)
   assert.equal(info.preview,preview)
   return info
 }
 await p.goto(url.pathToFileURL(path.resolve(process.argv[2]||'Chess Review.html')).href)
 await ready()
 assert.deepEqual(await p.evaluate(()=>appearance.voiceChoices),{})
 await p.click('#start');await idle()
 assert.equal(await p.evaluate(()=>readNotation('B00 · Nf3 exd5 O-O O-O-O+ e8=Q# R1e2')), 'knight to F three E pawn takes D five castles kingside castles queenside, check E eight, promotes to queen, checkmate rook from one to E two')
 await open()
 assert.equal(await p.getAttribute('#readOff','aria-pressed'),'true')
 await p.click('#readAuto')
 const previews=new Set(),lines=new Set()
 for(const [id,v] of Object.entries(coaches)){
   await choose(id)
   if(id==='hinata'){
     assert.equal(await p.inputValue('#voiceChoice'),'gentle')
     await p.selectOption('#voiceChoice','willow')
   }
   assert.equal(await p.inputValue('#voiceChoice'),v)
   assert.ok(await p.evaluate(()=>[...$('#voiceChoice').options].every(o=>Object.hasOwn(voiceNames,o.value))))
   await p.click('#previewVoice')
   const clip=await playing(v,true)
   previews.add(clip.sentence)
   assert.equal(await p.innerText('#previewVoice'),'Stop')
   await p.click('#previewVoice');await idle()
   if(process.env.PICTURES&&id==='hinata')await p.locator('.coachSettings').screenshot({path:'voice-settings.png'})
   await save()
   const actual=await playing(v)
   const text=await p.innerText('.speech p')
   lines.add(text)
   assert.equal(actual.sentence,await p.evaluate(v=>v==='willow'?spokenComment():readNotation(spokenComment()),v))
   console.log(id,v,text)
   if(process.env.PICTURES&&id==='hinata')await p.locator('.reviewNotes').screenshot({path:'voice-review.png'})
   await open();await idle()
 }
 assert.equal(previews.size,5);assert.equal(lines.size,5)
 await choose('naruto');await p.selectOption('#voiceChoice','cedar')
 await choose('goku');assert.equal(await p.inputValue('#voiceChoice'),'stride')
 await choose('naruto');assert.equal(await p.inputValue('#voiceChoice'),'cedar')
 await save();await playing('cedar')
 await open();await p.selectOption('#voiceChoice','stride');await p.click('#previewVoice');await p.keyboard.press('Escape')
 await idle()
 assert.equal(await p.evaluate(()=>appearance.voiceChoices.naruto),'cedar')
 await p.reload();await ready();await idle();await p.click('#start');await playing('cedar')
 await open();await choose('naruto');await p.selectOption('#voiceChoice','spark')
 await choose('hinata');await save();await playing('willow')
 await p.evaluate(()=>{go(2);go(3);go(4);go(5)})
 const skip=await playing('willow')
 assert.equal(skip.sentence,await p.evaluate(()=>spokenComment()))
 await p.click('#mute');await idle()
 await p.evaluate(()=>go(6));await idle()
 await p.click('#mute');await p.click('#speakCoach')
 await p.evaluate(()=>go(7));await idle()
 await p.click('#speakCoach');await playing('willow')
 await p.evaluate(()=>play());await p.waitForTimeout(1010)
 assert.equal(await p.evaluate(()=>idx),7)
 await p.evaluate(()=>stopReading());await p.waitForFunction(()=>idx===8)
 await p.evaluate(()=>stop());await idle()
 await p.evaluate(()=>practice('retry'))
 assert.match((await playing('willow')).sentence,/time/)
 await p.evaluate(()=>practice('best'))
 assert.match((await playing('willow')).sentence,/play this out/)
 await p.evaluate(()=>advance(1));await idle()
 await p.evaluate(()=>go(1));await open();await p.click('#readOff');await save();await idle()
 await p.reload();await ready();await p.click('#start');await idle()
 await open();await choose('none');assert.ok(await p.isHidden('#coachReading'))
 await choose('hinata')
 for(const width of [320,390,940,1366,1440]){
   await p.setViewportSize({width,height:width===1440?900:768})
   assert.ok(await p.evaluate(()=>['#looks','#coachReading','#voiceOptions'].every(s=>$(s).scrollWidth<=$(s).clientWidth+2)))
 }
 await p.keyboard.press('Escape')
 const health=await p.evaluate(async coaches=>{
   const counts={}
   for(const [id,v] of Object.entries(coaches)){
     appearance.coach=id
     const pack=voiceBank(v)
     let exact=0,peak=0,quietest=1
     for(let i=1;i<=ms.length;i++){
       go(i,true)
       const clip=generatedLine(v,spokenComment(),reactionType())
       if(!clip?.file.size)throw Error('Missing '+id+' move '+i)
       if(clip.exact)exact++
     }
     for(const type of [...labels,'Checkmate','Line','Try again','Retry','Solved','Tricky','Start','Preview']){
       const clip=generatedLine(v,'unseen game',type)
       if(!clip?.file.size||clip.exact||clip.sentence!==pack.reactions[type])throw Error(id+' '+type)
     }
     const one={},two={}
     const reaction=m=>generatedLine(v,'unseen game','Mistake',m).sentence
     if(reaction(one)!==reaction(one)||reaction(two)===pack.reactions.Mistake)throw Error('Repeated reaction '+id)
     for(const key of Object.keys(pack.samples)){
       const audio=await decodeLine(new Blob([decodeBytes(pack.samples[key])],{type:'audio/mpeg'}))
       if(audio.duration<.45||audio.duration>30)throw Error(v+' duration '+audio.duration)
       const data=audio.getChannelData(0)
       let sum=0
       for(const value of data){peak=Math.max(peak,Math.abs(value));sum+=value*value}
       quietest=Math.min(quietest,Math.sqrt(sum/data.length))
     }
     counts[v]={exact,clips:Object.keys(pack.samples).length,peak,quietest}
   }
   return counts
 },coaches)
 console.log(health)
 for(const result of Object.values(health)){
   assert.equal(result.exact,33)
   assert.ok(result.peak<1&&result.quietest>.01)
 }

 for(const width of [320,390,940,1366,1440]){
   await p.setViewportSize({width,height:width===1440?900:768})
   const overflow=await p.evaluate(()=>{
     const out=[]
     for(const id of ['hinata','naruto','noelle','totoro','goku']){
       appearance.coach=id
       for(let i=1;i<=ms.length;i++){
         go(i,true)
         for(const sel of ['.speech .coach p','.speech .coach','.reviewNotes','#detail','aside']){
           const el=$(sel)
           if(el&&(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+3))out.push([id,i,sel,el.scrollHeight-el.clientHeight,$('.speech p').innerText])
         }
         if($('.speech').innerText.includes('undefined'))throw Error('Invalid text')
       }
     }
     return out
   })
   if(overflow.length)console.log('Layout at '+width,overflow.slice(0,3))
   assert.equal(overflow.length,0,'Layout at '+width)
 }
 await p.evaluate(()=>loadGame('1. f3 e5 2. g4 Qh4# 0-1'))
 await p.waitForSelector('#start:enabled')
 await p.click('#start')
 for(const [id,v] of Object.entries(coaches)){
   await open();await choose(id);await p.click('#readAuto');await save()
   await p.evaluate(()=>go(1))
   assert.equal((await playing(v)).exact,v==='willow')
   await p.evaluate(()=>go(4))
   const mate=await playing(v)
   assert.equal(mate.sentence,await p.evaluate(v=>voiceBank(v).reactions.Checkmate,v))
 }
 await p.click('#speakCoach');await idle()
 assert.deepEqual(errors,[])
 console.log('Offline voices, coaching tone, previews, persistence, player, silence, notation, layout passed.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1})
