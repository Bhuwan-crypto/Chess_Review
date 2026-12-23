const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path'),url=require('url')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
try{
const p=await b.newPage({viewport:{width:1440,height:900},offline:true})
const errors=[];p.setDefaultTimeout(20000)
p.on('pageerror',e=>{errors.push(e.message);console.log('Page error',e.message.slice(0,160))})
await p.goto(url.pathToFileURL(path.resolve(process.argv[2]||'Chess Review.html')).href)
const ready=()=>p.waitForSelector('#start:enabled')
await ready()
const testData=async()=>{
  const rows=await p.evaluate(()=>{
    const keys=[m=>m.book,m=>!m.book&&(m.captured||m.san.includes('+')||m.san.includes('#')),m=>!m.book&&!m.captured&&!m.san.includes('+')&&!m.san.includes('#'),m=>Array.from(m.before.split(' ')[0]).filter(x=>'QRBNqrbn'.includes(x)).length<=4]
    const numbers=(moves)=>moves.length?(moves.map(i=>grade(i).acc).reduce((a,b)=>a+b)/moves.length).toFixed(1):'—'
    for(const [n,c] of ['w','b'].entries()){
      const indices=ms.map((m,i)=>m.color===c?i:-1).filter(i=>i!==-1)
      if(numbers(indices)!==document.querySelectorAll('.scoreLine b')[n].textContent)throw Error('Total score changed')
    }
    for(const row of document.querySelectorAll('.quality')){
      const title=row.querySelector('.qualityName').textContent
      for(const [n,c] of ['w','b'].entries()){
        const filtered=ms.filter((m,i)=>m.color===c&&(title==='Tricky'?tricky(i):labels[grade(i).k]===title))
        if(+row.querySelectorAll('b')[n].textContent!==filtered.length)throw Error('Wrong number of '+title+' moves')
      }
    }
    return [...document.querySelectorAll('.category')].flatMap((row,k)=>['w','b'].map((color,n)=>{
      const indices=ms.map((m,i)=>m.color===color&&keys[k](m)?i:-1).filter(i=>i!==-1)
      const cell=row.children[n+1]
      if(cell.matches('button,[onclick],[tabindex]')||cell.querySelector('small,button'))throw Error('Score must be read-only')
      if(!indices.length){if(cell.textContent!=='—')throw Error('Missing empty state');return null}
      const value=numbers(indices)
      if(cell.textContent!==value+'%')throw Error('Wrong category average '+k)
      return [k,n]
    })).filter(Boolean)
  })
  const ply=await p.evaluate(()=>idx)
  for(const [k,n] of rows){
    await p.click('.category:nth-child('+(k+1)+') .statValue:nth-child('+(n+2)+')')
    assert.equal(await p.evaluate(()=>idx),ply)
    assert.ok(await p.isVisible('#advancedSummary'))
  }
  assert.doesNotMatch(await p.innerText('#advancedSummary'),/moves?|lowest|select a score/i)
  console.log('Verified all averages, breakdown counts, missing groups and',rows.length,'read-only scores.')
}
await p.click('#movesLink')
const start=await p.evaluate(()=>idx)
await p.keyboard.press('ArrowRight')
assert.equal(await p.evaluate(()=>idx),start)
assert.ok(await p.isVisible('#advancedSummary'))
await p.click('#statsHelp')
assert.equal(await p.locator('#metricGuide dt').count(),4)

await p.keyboard.press('Escape')
await testData()
await p.click('#movesLink')
await p.click('#guideButton')
assert.ok(await p.isVisible('#guide'))
await p.keyboard.press('Escape')
await p.click('.quality:has-text("Brilliant")')
assert.ok(await p.evaluate(()=>grade(idx-1).k===BRILLIANT))
await p.click('#summary')
const problems=[]
for(const [width,height] of [[1920,1080],[1440,900],[1366,768],[1280,720],[1150,870],[1140,871],[1030,768],[980,701],[905,755],[900,950],[820,1180],[800,1024],[540,900],[414,886],[390,844],[360,740],[320,650]]){
 await p.setViewportSize({width,height})
 await p.evaluate(()=>{window.scrollTo(0,0);return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))})
 const metric=await p.evaluate(()=>{
   const issues=[]
   for(const tab of [true,false]){
     chooseStats(tab)
     for(const sel of ['header','#gameMenu','#summaryTabs','#detail','.scoreLine','#deck','aside','.reviewTools','#playersGrid','#movesLink','#statsLink','.qualityName','.category>span','.statValue','.scoreCard','.compareHead']){
       for(const el of document.querySelectorAll(sel)){
         if(el.scrollWidth>el.clientWidth+2)issues.push(sel+' over '+(el.scrollWidth-el.clientWidth))
       }
     }
     const part=$(tab?'.groupList':'.qualityList')
     if(part.scrollHeight>part.clientHeight+1)issues.push(part.className+' scroll '+(part.scrollHeight-part.clientHeight))
   }
   if(document.body.scrollWidth>document.documentElement.clientWidth+1)issues.push('body overflow')
   if($('#gameMenu').getBoundingClientRect().bottom>$('header').getBoundingClientRect().bottom)issues.push('menu outside')
   const {width,height}=$('#board').getBoundingClientRect()
   if(Math.abs(width-height)>1)issues.push('board')
   return [...new Set(issues)]
 })
 if(metric.length)problems.push([width,height,metric])

}
console.log('17 viewports. Issues:',JSON.stringify(problems))
await p.setViewportSize({width:1440,height:900})
await p.click('#settings')

await p.keyboard.press('Escape')
await p.click('header .primary')

await p.keyboard.press('Escape')
await p.evaluate(()=>{loadGame('[SetUp "1"]\n[FEN "7k/8/8/8/8/8/R7/6K1 w - - 0 1"]\n[White "Analysis & test"]\n[WhiteElo "1800"]\n[Black "Guest"]\n[BlackElo "1600"]\n\n1. Ra8+ Kg7 2. Ra5 *')})
await ready()
await p.click('#statsLink')
assert.ok(await p.isVisible('.category:nth-child(4) .statValue'))
assert.equal(await p.innerText('#top em'),'1600')
await testData()
assert.deepEqual(errors,[])
assert.deepEqual(problems,[])
console.log('All statistics and layout tests passed.')
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,420),e.stack.split('\n').slice(-4));process.exitCode=1})
