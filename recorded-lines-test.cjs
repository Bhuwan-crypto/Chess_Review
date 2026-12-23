const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path'),url=require('url')
function silence(name){
 const n=16000*2,buf=Buffer.alloc(44+n)
 buf.write('RIFF',0);buf.writeUInt32LE(36+n,4);buf.write('WAVEfmt ',8)
 buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22)
 buf.writeUInt32LE(8000,24);buf.writeUInt32LE(16000,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34)
 buf.write('data',36);buf.writeUInt32LE(n,40)
 return {name,mimeType:'audio/wav',buffer:buf}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900},offline:true})
 p.setDefaultTimeout(25000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message.slice(0,150));console.log(errors.at(-1))})
 await p.addInitScript(()=>{
   window.spoken=0
   Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{name:'Test',voiceURI:'voice',lang:'en-US',localService:true}],speak(){window.spoken++},cancel(){}}})
 })
 const ready=async()=>{await p.waitForSelector('#start:enabled');await p.evaluate(()=>lineReady);await p.click('#start')}
 const open=()=>p.click('#settings')
 const save=async()=>{await p.click('#saveSettings');await p.waitForSelector('#looks',{state:'hidden'})}
 const play=()=>p.waitForFunction(()=>reading?.source?.buffer?.duration===2)
 const attach=async name=>{await p.setInputFiles('#lineInput',silence(name));await p.waitForFunction(name=>$('#lineName').textContent===name,name)}
 const silent=async()=>{await p.waitForTimeout(370);assert.ok(await p.evaluate(()=>!reading&&!voiceTimer&&!window.spoken))}
 await p.goto(url.pathToFileURL(path.resolve(process.argv[2]||'Chess Review.html')).href)
 await ready();await open()
 assert.equal(await p.isVisible('#recordPanel'),false)
 await p.check('#recordOnly')
 assert.equal(await p.isVisible('#voiceChoice'),true)
 assert.equal(await p.innerText('label[for=voiceChoice]'),'Missing lines')
 assert.equal(await p.isEnabled('#previewVoice'),true)
 await p.selectOption('#voiceChoice','@silent')
 assert.equal(await p.isDisabled('#previewVoice'),true)
 assert.ok((await p.innerText('#lineQuote')).includes('book move'))
 const first=await p.inputValue('#lineTarget')
 await p.setInputFiles('#lineInput',{name:'bad.wav',mimeType:'audio/wav',buffer:Buffer.alloc(10)})
 await p.waitForFunction(()=>$('#voiceStatus').textContent.includes('playable'))
 await attach('exact.wav')
 await p.click('#previewVoice');await play()
 assert.equal(await p.innerText('#previewVoice'),'Stop')
 await p.click('#previewVoice');await silent()
 await p.selectOption('#lineTarget','Book');await attach('book.wav')
 await p.selectOption('#voiceChoice','willow')
 await p.click('#readAuto')
 if(process.env.PICTURES)await p.locator('.coachSettings').screenshot({path:'recorded-preview.png'})
 for(const width of [320,390,1366]){
   await p.setViewportSize({width,height:768})
   assert.ok(await p.evaluate(()=>['#looks','#recordPanel','#recordOption','#coachReading'].every(sel=>$(sel).scrollWidth<=$(sel).clientWidth+2)))
 }
 await save();await play()
 assert.ok(await p.evaluate(()=>reading.recorded&&!reading.generated))
 await p.click('#mute');await silent();await p.click('#mute')
 await p.reload();await ready();await play()
 assert.equal(await p.evaluate(()=>lineKeys().map(key=>savedLines[key]?.name).join()),'exact.wav,book.wav')
 await p.evaluate(()=>go(2));await play()
 assert.equal(await p.evaluate(()=>lineKeys().map(key=>savedLines[key]?.name).filter(Boolean).join()),'book.wav')
 await p.evaluate(()=>go(12));await p.waitForFunction(()=>reading?.source&&reading.generated?.exact)
 await open();await p.selectOption('#voiceChoice','@silent');await save()
 await p.evaluate(()=>go(12));await silent()
 await p.evaluate(()=>go(1));await play()
 await p.click('#speakCoach');await silent()
 await open();await p.selectOption('#lineTarget',first);await p.click('#lineRemove');await p.keyboard.press('Escape')
 assert.equal(await p.evaluate(()=>Object.keys(savedLines).length),2)
 await open();await p.selectOption('#lineTarget',first);await p.click('#lineRemove')
 await p.selectOption('#lineTarget','Book');await p.click('#lineRemove')
 await p.click('#coachChoices [data-coach=naruto]');assert.ok(await p.isHidden('#recordOption'));assert.ok(await p.isVisible('#voiceChoice'))
 await p.click('#coachChoices [data-coach=hinata]');await save()
 await p.reload();await ready();await silent()
 assert.equal(await p.evaluate(()=>Object.keys(savedLines).length),0)
 assert.deepEqual(errors,[])
 console.log('Silent local recordings passed. Validation, preview, exact vs type, reload, cancellation, removal, mute, no fallback, responsive layout.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,480));process.exitCode=1})
