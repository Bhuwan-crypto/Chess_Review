// node mobile-test.cjs [published URL]
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const url=process.argv[2]||require('url').pathToFileURL(require('path').resolve(__dirname,'Chess Review.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
  const p=await browser.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:2,viewport:{width:390,height:844}})
  p.setDefaultTimeout(7000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const tap=selector=>p.locator(selector).tap()
  const frame=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const fit=async(guided=true)=>{
    await frame()
    const issues=await p.evaluate(guided=>{
      const failures=[]
      const rect=s=>document.querySelector(s)?.getBoundingClientRect()
      for(const s of ['header','#board','#top','#bottom','aside','#start','#deck','[title=Next]','#settings','header .primary','#moreReview',...(guided?['#moves','.reviewNotes','.speech .coach p']:[])]){
        const r=rect(s)
        if(!r||!r.width||!r.height||r.top<-.5||r.left<-.5||r.bottom>innerHeight+.5||r.right>innerWidth+.5)failures.push([s,r?.toJSON()])
      }
      if(scrollY||scrollX||document.documentElement.scrollHeight>innerHeight||document.documentElement.scrollWidth>innerWidth)failures.push('page overflow')
      const board=rect('#board')
      if(Math.abs(board.height-board.width)>1||board.width<Math.min(innerWidth,innerHeight)*.68)failures.push(['board',board.width,board.height])
      if(guided){
        const active=rect('#moves button.active'),list=rect('#moves')
        if(active&&(active.left<list.left-1||active.right>list.right+1))failures.push('selected move outside list')
        if(rect('.reviewNotes').bottom>list.top+1||rect('#start').bottom>rect('#deck').top+1)failures.push('overlap')
      }
      return failures
    },guided)
    assert.deepEqual(issues,[],JSON.stringify([p.viewportSize(),issues]))
  }
  await p.goto(url,{timeout:120000})
  await p.waitForSelector('#start:enabled',{timeout:30000})
  await fit(false)
  assert.equal(await p.locator('.phoneScore:visible').count(),2)
  await tap('#statsLink');await fit(false);await tap('#movesLink')
  await tap('#start');await fit()
  for(let n=0;n<11;n++)await tap('[title=Next]')
  await fit()
  assert.ok(await p.locator('#moves').evaluate(e=>e.scrollLeft>0))
  for(const [width,height] of [[320,568],[360,640],[375,667],[360,700],[412,915],[430,932],[768,1024],[844,390],[667,375],[568,320],[915,412],[390,844]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(120)
    await fit()
    console.log(width,height,'board',await p.locator('#board').evaluate(e=>e.offsetWidth))
  }
  await tap('[title=Last]');await fit()
  await tap('[title=First]');await fit(false)
  await tap('#moreReview');await p.waitForSelector('#reviewMenu[open]')
  await tap('#reviewMenu [aria-label=Close]')
  for(const [button,dialog] of [['#settings','#looks'],['#historyBtn','#library'],['#profileBtn','#profiles'],['header .primary','dialog']]){
    await tap(button)
    await p.waitForSelector(dialog+'[open]')
    await p.evaluate(()=>document.querySelector('dialog[open]').close())
  }
  const session=await p.context().newCDPSession(p)
  async function drag(a,b){
    const center=async square=>{
      const r=await p.locator('[data-square="'+square+'"]').boundingBox()
      return {x:r.x+r.width/2,y:r.y+r.height/2}
    }
    for(const [type,pt] of [['touchStart',await center(a)],['touchMove',await center(b)],['touchEnd',null]]){
      await session.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[pt]:[]})
      await frame()
    }
    await p.waitForTimeout(150)
    assert.equal(await p.locator('.heldPiece').count(),0)
  }
  await drag('e7','e5')
  assert.ok(await p.evaluate(()=>!mode&&idx===0))
  await drag('e2','e4')
  assert.ok(await p.evaluate(()=>mode==='analysis'&&branch[0].san==='e4'))
  await fit(false)
  await tap('[title="Flip board"]')
  await tap('[data-square="d7"]');await tap('[data-square="d5"]')
  assert.equal(await p.evaluate(()=>branch.map(m=>m.san).join(' ')),'e4 d5')
  await tap('#start')
  await fit(false)
  assert.deepEqual(errors,[])
  console.log('Touch review passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,750));process.exitCode=1})
