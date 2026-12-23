const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const first='[White "Casey"]\n[Black "Sam"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 O-O 8. c3 d5 9. exd5 Nxd5 10. Nxe5 Nxe5 11. Rxe5 c6 12. d4 Bd6 13. Re1 Qh4 14. g3 Qh3 15. Re4 g5 16. Qf1 Qh5 17. Nd2 Bf5 *'
const second='[White "Raj"]\n[Black "Kit"]\n\n1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 *'
const file=process.argv[2]||'Chess Review.html',preview=file==='warm-preview.html'
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}})
  const errors=[],requests=[]
  p.setDefaultTimeout(120000)
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,170))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  await p.goto(pathToFileURL(path.resolve(file)).href)
  await p.waitForSelector('#start:enabled')
  assert.equal(await p.evaluate(()=>coachVoice(appearance,'hinata')),'gentle')
  const load=async text=>{
   await p.click('text=Import PGN')
   await p.fill('#input',text)
   await p.click('text=Review now')
   await p.waitForSelector('#start:enabled')
   await p.click('#start')
  }
  await load(first)
  await p.click('#speakCoach')
  await p.waitForFunction(()=>reading?.source&&reading.generated?.exact)
  assert.ok(await p.evaluate(()=>reading.generated.sentence===spokenComment()&&reading.generated.voice==='gentle'))
  await p.click('#speakCoach')
  const inspect=()=>p.evaluate(()=>{
   const out=[]
   for(let i=1;i<=ms.length;i++){
    go(i,true)
    const text=spokenComment()
    const sample=generatedLine('gentle',text,reactionType(),ms[i-1])
    const topic=warmLessons.get(ms[i-1])?.topic
    if(!topic)throw Error('No lesson at '+i)
    out.push({san:ms[i-1].san,topic,text,exact:sample?.exact&&text===sample.sentence})
   }
   return out
  })
  const a=await inspect()
  console.log(a.map(m=>m.san+' '+m.topic).join(' / '))
  const count=new Set(a.map(x=>x.text)).size
  console.log('Distinct comments',count,'of',a.length,'missing clips',a.filter(x=>!x.exact).length)
  assert.deepEqual(await inspect(),a)
  assert.ok(count>=24)
  if(!preview)assert.ok(a.every(x=>x.exact))
  for(let i=1;i<a.length;i++)assert.notEqual(a[i].text,a[i-1].text)
  await p.evaluate(()=>go(3,true))
  if(process.env.PICTURES)await p.locator('aside').screenshot({path:'warm-panel.png'})
  for(const width of [1440,1050,390,320]){
    await p.setViewportSize({width,height:800})
    const overflow=await p.evaluate(()=>{
     const failures=[]
     for(let i=1;i<=ms.length;i++){
      go(i,true)
      for(const sel of ['.speech .coach p','.speech .coach','.reviewNotes','aside']){
       const el=$(sel)
       if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+3)failures.push([i,sel,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
      }
     }
     return failures
    })
    console.log('Layout',width,overflow.slice(0,4))
    if(!preview)assert.equal(overflow.length,0)
  }
  await p.setViewportSize({width:1440,height:900})
  await load(second)
  const b=await inspect()
  console.log('Sicilian',b.map(x=>x.topic))
  assert.equal(b[1].topic,'sicilian')
  if(!preview)assert.ok(b.every(x=>x.exact))
  await p.evaluate(()=>go(2,true))
  await p.click('#speakCoach')
  await p.waitForFunction(()=>reading?.source&&reading.generated?.exact&&reading.generated.sentence===spokenComment())
  await p.click('#speakCoach')
  await p.click('#settings')
  await p.selectOption('#voiceChoice','willow')
  await p.click('#saveSettings')
  await p.reload()
  await p.waitForSelector('#start:enabled')
  assert.equal(await p.evaluate(()=>coachVoice(appearance,'hinata')),'willow')
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
  console.log('Offline import, matching narration, alternate voice and persistence passed.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,580));process.exitCode=1})
