const {chromium}=require('playwright-core'),path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900},offline:true})
 p.setDefaultTimeout(30000)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,140))})
 await p.goto(url.pathToFileURL(path.resolve(process.argv[2]||'Chess Review.html')).href)
 await p.waitForSelector('#start:enabled');await p.click('#start');await p.click('#settings')
 const tab=id=>p.click('#'+id+'Tab')
 const snap=async label=>{
    if(!process.env.PICTURES)return
    await p.mouse.move(0,0)
    await p.locator('#looks').screenshot({path:'settings-'+label+'.png'})
 }
 assert.equal(await p.locator('#settingsTabs [aria-selected=true]').innerText(),'Coach')
 await p.keyboard.press('ArrowRight');assert.ok(await p.isVisible('#boardPage'))
 await p.keyboard.press('End');assert.ok(await p.isVisible('#soundPage'))
 await p.keyboard.press('ArrowRight');assert.ok(await p.isVisible('#coachPage'))
 for(const [width,height] of [[1440,900],[1280,720],[390,844],[320,640],[768,1024],[360,740],[1024,600],[915,412]]){
  await p.setViewportSize({width,height})
  for(const id of ['coach','board','sound']){
    await tab(id)
    if(width===1440||width===320||width===390)await snap(id+width)
    const issues=await p.evaluate(()=>{
      const out=[]
      for(const sel of ['#looks','#settingsBody','.settingsTop','#settingsTabs','.settingsActions','[role=tabpanel]:not([hidden])','#coachChoices','#boards','#pieceSets','#previews','#voiceOptions','#voiceChoice']){
        const el=$(sel)
        if(el.clientWidth&&el.scrollWidth>el.clientWidth+1)out.push([sel,el.scrollWidth-el.clientWidth])
      }
      if($('#saveSettings').getBoundingClientRect().bottom>innerHeight)out.push('save')
      if($('#settingsTabs').getBoundingClientRect().top<0)out.push('tabs')
      if($('#settingsBody').scrollTop>0)out.push('scroll')
      return out
    })
    if(issues.length)errors.push([id,width,issues])
  }
 }
 console.log('Layout issues',JSON.stringify(errors))
 await p.setViewportSize({width:1366,height:768})
 await tab('board');await p.getByText('Jade',{exact:true}).click();await p.selectOption('#hintStyle','cycle')
 await tab('sound');await p.selectOption('#soundStyle','studio');await p.locator('#volume').fill('23')
 await tab('coach');await p.click('[data-coach=naruto]');await p.click('.settingsActions button:first-child')
 assert.deepEqual(await p.evaluate(()=>[appearance.board,appearance.hintStyle,appearance.volume,appearance.coach]),['Forest','steady',15,'hinata'])
 await p.click('#settings');await tab('board');await p.getByText('Maple',{exact:true}).first().click()
 await p.selectOption('#hintStyle','off');await tab('sound');await p.locator('#volume').fill('24')
 await tab('coach');await p.click('[data-coach=goku]');await p.click('#saveSettings')
 await p.reload();await p.waitForSelector('#start:enabled');await p.evaluate(()=>coachReady)
 assert.deepEqual(await p.evaluate(()=>[appearance.board,appearance.hintStyle,appearance.volume,appearance.coach]),['Maple','off',24,'goku'])
 assert.deepEqual(errors,[])
 console.log('Tab keys, layout, draft persistence, cancellation and save passed.')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,550));process.exitCode=1})
