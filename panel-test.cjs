const {chromium}=require('playwright-core'),path=require('path'),url=require('url'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900},offline:true})
 p.setDefaultTimeout(20000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,140)))
 await p.goto(url.pathToFileURL(path.resolve(process.argv[2]||'Chess Review.html')).href)
 await p.waitForSelector('#start:enabled')
 const snap=async(name,sel)=>{
   if(!process.env.PICTURES)return
   await p.mouse.move(0,0);await p.waitForTimeout(180)
   if(sel)await p.locator(sel).screenshot({path:'panel-'+name+'.png'})
   else await p.screenshot({path:'panel-'+name+'.png'})
 }
 const align=async()=>{
   assert.equal(await p.getAttribute('aside','aria-label'),'Game Review')
   assert.equal(await p.locator('aside > :first-child .scoreCard').count(),2)
   assert.ok(await p.evaluate(()=>['#playersGrid','#deck','.reviewTools'].every(q=>$(q).scrollWidth<=$(q).clientWidth+1)))
   assert.equal(await p.locator('#playersGrid :is(svg,button,input,progress),#chart,#seek,.reviewMeter').count(),0)
 }
 for(const width of [1440,1366,940,390,320]){
   await p.setViewportSize({width,height:width===1440?900:768})
   await align()
   assert.ok(await p.evaluate(()=>{const [a,b]=document.querySelectorAll('.scoreName');return Math.abs(a.getBoundingClientRect().top-b.getBoundingClientRect().top)<1}))
   if(width===1440)await snap('home')
   await p.click('#statsLink')
   assert.deepEqual(await p.locator('.category > span').allTextContents(),['Opening','Tactics','Quiet play','Endgame'])
   assert.equal(await p.locator('.category :is(button,small,svg,.statEmoji),#statsHint').count(),0)
   assert.equal(await p.getAttribute('#statsLink','aria-selected'),'true')
   assert.doesNotMatch(await p.innerText('#advancedSummary'),/\p{Extended_Pictographic}|\bmov(es|e)\b|select a score/iu)
   if(width===1440)await snap('stats')
   if([1366,320,390,1440].includes(width))await snap('stats'+width,'aside')
   await p.click('#statsHelp')
   assert.equal(await p.locator('#metricGuide dt').count(),4)
   assert.doesNotMatch(await p.innerText('#metricGuide'),/\p{Extended_Pictographic}|select a score|lowest/iu)
   await p.keyboard.press('Escape')
   await p.click('#start')
   await align()
   assert.ok(await p.isVisible('#playersGrid'))
   assert.equal(await p.getAttribute('#summary','aria-label'),'Summary')
   await p.focus('#summary')
   await p.keyboard.press('ArrowRight')
   await p.waitForFunction(()=>idx===2)
   await p.evaluate(()=>go(12,true))
   if(width===1440)await snap('review')
   if(width===320||width===390)await snap('review'+width,'aside')
   await p.click('#summary')
   assert.ok(await p.isVisible('#advancedSummary'))
   assert.ok(await p.isVisible('#playersGrid'))
   await p.click('#movesLink')
 }
 assert.deepEqual(errors,[])
 console.log('Player names, accuracy, plain stats, controls and navigation passed on five sizes.')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,520));process.exitCode=1})
