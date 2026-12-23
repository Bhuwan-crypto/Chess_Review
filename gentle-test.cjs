const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path'),url=require('url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900},offline:true})
 const errors=[]
 p.setDefaultTimeout(35000)
 p.on('pageerror',e=>{errors.push(e.message.slice(0,140));console.log(errors.at(-1))})
 await p.addInitScript(()=>{
   Object.defineProperty(window,'speechSynthesis',{value:null})
 })
 const ready=async()=>{await p.waitForSelector('#start:enabled');await p.click('#start')}
 const playing=async()=>p.waitForFunction(()=>reading?.source&&reading.generated)
 const silent=async()=>{await p.waitForTimeout(360);assert.ok(await p.evaluate(()=>!reading&&!voiceTimer))}
 const open=()=>p.click('#settings')
 const save=()=>p.click('#saveSettings')
 await p.goto(url.pathToFileURL(path.resolve(process.argv[2]||'Chess Review.html')).href)
 await ready();await silent()
 await open()
 assert.equal(await p.inputValue('#voiceChoice'),'gentle')
 assert.equal(await p.innerText('#voiceChoice option:checked'),'Gentle · warm')
 await p.click('#previewVoice');await playing()
 assert.match(await p.evaluate(()=>reading.generated.sentence),/Take your time/)
 await p.click('#previewVoice');await silent()
 await p.click('#readAuto')
 assert.equal(await p.locator('#recordOnly,#recordPanel').count(),0)
 assert.ok(await p.locator('#voiceHelp').isHidden())
 if(process.env.PICTURES)await p.locator('.coachSettings').screenshot({path:'gentle-settings.png'})
 for(const width of [320,390,940,1366]){
   await p.setViewportSize({width,height:790})
   assert.ok(await p.evaluate(()=>['#looks','#voiceOptions','#coachReading'].every(s=>$(s).scrollWidth<=$(s).clientWidth+1)))
 }
 await save();await playing()
 assert.ok(await p.evaluate(()=>reading.generated.exact&&reading.generated.sentence.startsWith('E four')))
 await p.evaluate(()=>{go(2);go(3);go(4);go(5)})
 await playing()
 assert.ok(await p.evaluate(()=>reading.generated.sentence===readNotation(spokenComment())))
 await p.click('#mute');await silent()
 await p.click('#mute')
 await p.evaluate(()=>practice('retry'))
 await playing()
 assert.ok(await p.evaluate(()=>reading.generated.sentence===voiceBank('gentle').reactions.Retry))
 await p.evaluate(()=>go(1))
 await p.click('#speakCoach');await silent()
 const result=await p.evaluate(async()=>{
   const gentlePack=voiceBank('gentle')
   const gentleLine=(text,type)=>generatedLine('gentle',text,type)
   let exact=0
   const errors=[]
   for(let i=1;i<=ms.length;i++){
     go(i,true)
     const selected=gentleLine(spokenComment(),reactionType())
     if(selected.exact)exact++
     else errors.push('move '+i)
   }
   for(const reaction of Object.keys(gentlePack.reactions)){
     const clip=gentleLine('unknown position',reaction)
     if(!clip.file.size||clip.exact)errors.push(reaction)
   }
   let shortest=Infinity,longest=0,loudest=0,quietest=1
   for(const text of Object.keys(gentlePack.samples)){
     const {file}=gentleLine(text,'Book')
     const a=await decodeLine(file),x=a.getChannelData(0)
     shortest=Math.min(shortest,a.duration)
     longest=Math.max(longest,a.duration)
     const rms=Math.sqrt(x.reduce((n,k)=>n+k*k,0)/x.length)
     quietest=Math.min(quietest,rms)
     loudest=Math.max(loudest,x.reduce((n,k)=>Math.max(n,Math.abs(k)),0))
   }
   return {exact,errors,lines:Object.keys(gentlePack.samples).length,shortest,longest,loudest,quietest}
 })
 console.log(JSON.stringify(result))
 assert.equal(result.exact,33);assert.deepEqual(result.errors,[])
 assert.ok(result.shortest>1&&result.longest<30&&result.loudest<1&&result.quietest>.012)
 await p.reload();await ready();await silent()
 await p.click('#speakCoach');await playing()
 await p.evaluate(()=>loadGame('1. f3 e5 2. g4 Qh4# 0-1'))
 await p.waitForSelector('#start:enabled');await p.click('#start')
 await playing()
 assert.ok(await p.evaluate(()=>reading.generated.exact&&reading.generated.sentence===spokenComment()))
 await p.evaluate(()=>go(4));await playing()
 assert.equal(await p.evaluate(()=>reading.generated.sentence),await p.evaluate(()=>spokenComment()))
 assert.match(await p.evaluate(()=>spokenComment()),/mate/i)
 await p.click('#speakCoach');await silent()
 assert.deepEqual(errors,[])
 console.log('Warm voice passed, including offline playback, preview, mute, skip, new PGN and checkmate.')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,420));process.exitCode=1})
