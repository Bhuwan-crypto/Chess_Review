const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path'),url=require('url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900},offline:true})
 p.setDefaultTimeout(30000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message.slice(0,180));console.log(e.message.slice(0,180))})
 const ready=async()=>{await p.waitForSelector('#start:enabled');await p.evaluate(()=>coachReady)}
 const settings=()=>p.click('#settings')
 const choose=id=>p.click('#coachChoices button[data-coach="'+id+'"]')
 const save=async()=>{await p.click('#saveSettings');await p.waitForSelector('#looks',{state:'hidden'});await p.waitForTimeout(75)}
 const selected=()=>p.evaluate(()=>[$('.coachAvatar')?.title,appearance.coach,appearance.hintStyle])
 const start=async()=>{await p.click('#start');await p.waitForSelector('.coachAvatar',{state:'attached'})}
 await p.goto(url.pathToFileURL(path.resolve(process.argv[2]||'Chess Review.html')).href)
 await ready()
 assert.equal(await p.evaluate(()=>job),null)
 await start()
 await p.waitForFunction(()=>$('.coachAvatar img[alt=Hinata]')?.naturalWidth>0)
 assert.deepEqual(await selected(),['Hinata','hinata','steady'])
 assert.ok(await p.evaluate(()=>$('#hint g')&&!$('#hint').getAnimations({subtree:true}).length))
 await p.waitForTimeout(300);await p.mouse.move(0,0)

 for(const old of ['naruto','kai','yuna','rei','mei','satsuki']){
   await p.evaluate(coach=>localStorage.setItem('review.appearance',JSON.stringify({coach,coachVersion:2,volume:12,hintStyle:'steady'})),old)
   await p.reload();await ready();await start()
   assert.deepEqual(await selected(),['Hinata','hinata','steady'])
   assert.equal(await p.evaluate(()=>appearance.volume),12)
 }
 await settings()
 assert.deepEqual(await p.locator('#coachChoices button').allTextContents(),['Hinata','Naruto','Noelle','Goku','Totoro','Upload','Off'])
 assert.equal(await p.getAttribute('#coachChoices [aria-pressed=true]','data-coach'),'hinata')
 assert.equal(await p.locator('#moreCoaches').count(),0)

 await choose('totoro');await p.click('#boardTab');await p.selectOption('#hintStyle','off')
 await p.keyboard.press('Escape')
 assert.deepEqual(await selected(),['Hinata','hinata','steady'])
 for(const [id,name,w] of [['hinata','Hinata',225],['noelle','Noelle',218],['goku','Goku',200]]){
   await settings();await choose(id);await save()
   await p.waitForFunction(w=>$('.coachAvatar img')?.naturalWidth===w,w)
   assert.deepEqual(await selected(),[name,id,'steady'])
   await p.reload();await ready();await start()
   assert.deepEqual(await selected(),[name,id,'steady'])
   assert.equal(await p.getAttribute('.coachAvatar img','alt'),name)
   await settings()
   assert.equal(await p.getAttribute('#coachChoices [aria-pressed=true]','data-coach'),id)
   assert.equal(await p.getAttribute('#coachChoices [aria-pressed=true] img','class'),await p.getAttribute('.coachAvatar img','class'))
   assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.coachAvatar img,#coachChoices img')].every(el=>el.clientWidth===el.clientHeight)))
   await p.keyboard.press('Escape')
 }
 await settings();await choose('totoro');await p.click('#boardTab');await p.selectOption('#hintStyle','cycle')
 await save()
 assert.deepEqual(await selected(),['Totoro','totoro','cycle'])
 assert.ok(await p.evaluate(()=>getComputedStyle($('.coachAvatar .scenePortrait')).backgroundImage.includes('data:image/jpeg')))
 assert.ok(await p.evaluate(()=>$('#hint').getAnimations({subtree:true}).length>0))
 await p.reload();await ready();await start()
 assert.deepEqual(await selected(),['Totoro','totoro','cycle'])
 await settings();await choose('naruto');await p.click('#boardTab');await p.selectOption('#hintStyle','off');await save()
 assert.equal(await p.locator('#hint').count(),0)
 assert.deepEqual(await selected(),['Naruto','naruto','off'])
 await p.setViewportSize({width:360,height:760})
 await settings()
 await p.setInputFiles('#coachInput',{name:'test.png',mimeType:'image/png',buffer:Buffer.from('bad')})
 await p.waitForSelector('#coachError:not(:empty)')
 const file=await p.locator('#board img').first().getAttribute('src')
 await p.setInputFiles('#coachInput',{name:'sample.png',mimeType:'image/png',buffer:Buffer.from(file.split(',')[1],'base64')})
 await p.waitForSelector('#coachChoices [data-coach=custom][aria-pressed=true]')
 await p.click('#boardTab');await p.selectOption('#hintStyle','steady')
 assert.ok(await p.evaluate(()=>$('#looks').scrollWidth<=$('#looks').clientWidth+1))
 await save()
 await p.waitForFunction(()=>$('.coachAvatar img')?.naturalWidth>0)
 await p.reload();await ready();await start()
 await p.waitForFunction(()=>$('.coachAvatar img')?.naturalWidth>0)
 await settings()
 await choose('naruto');await p.keyboard.press('Escape');await p.waitForTimeout(100)
 assert.equal(await p.evaluate(()=>appearance.coach),'custom')
 await settings();await choose('naruto');await save()
 await p.reload();await ready();await start()
 assert.deepEqual(await selected(),['Naruto','naruto','steady'])
 assert.ok(await p.evaluate(()=>savedPortraits.custom.file.name==='sample.png'))
 await p.waitForFunction(()=>$('.coachAvatar img[alt=Naruto]')?.naturalWidth>0)
 await settings();await choose('custom');await save()
 assert.deepEqual(await selected(),['Custom','custom','steady'])
 await settings();await p.click('#removeCoach');await p.keyboard.press('Escape')
 await settings();assert.equal(await p.locator('[data-coach=custom][aria-pressed=true]').count(),1)
 await p.click('#removeCoach');assert.equal(await p.evaluate(()=>draft.coach),'hinata');await choose('none');await save()
 assert.ok(await p.isHidden('.coachAvatar'))
 assert.ok(await p.isVisible('.speech'))
 await p.reload();await ready();await start()
 assert.ok(await p.evaluate(()=>!savedPortraits.custom&&appearance.coach==='none'))
 await settings();await choose('naruto');await save()
 await settings()
 for(const width of [320,360,390,480,840,1440]){
   await p.setViewportSize({width,height:790})
   assert.ok(await p.evaluate(()=>['#looks','#coachChoices'].every(sel=>$(sel).scrollWidth<=$(sel).clientWidth+1)))
 }
 await p.keyboard.press('Escape')
 await p.click('.speech button:has-text("Best")')
 await p.click('.speech button:has-text("Play line")')
 assert.ok(await p.evaluate(()=>step===1&&mode==='best'))
 await p.click('.speech button:has-text("Return")')
 for(const width of [320,390,940,1366,1440]){
   await p.setViewportSize({width,height:width===1440?900:768})
   const overflow=await p.evaluate(()=>{
     const out=[]
     for(let i=0;i<=ms.length;i++){
       go(i,true)
       for(const sel of ['.speech .coach p','.speech .coach','.reviewNotes','#detail','aside']){
          const el=$(sel)
          if(el&&(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+3))out.push(i+' '+sel+' '+(el.scrollHeight-el.clientHeight))
       }
       if($('.speech').innerText.includes('undefined'))throw Error('Invalid text')
     }
     return out
   })
   assert.deepEqual(overflow,[],'Coach layout at '+width+'px')

 }
 assert.deepEqual(errors,[])
 console.log('Hinata default and upgrade passed. Coach choice, upload, cancellation, removal, reload, hiding, arrows, practice and reduced clutter passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,250),e.stack.split('\n').slice(-3));process.exitCode=1})
