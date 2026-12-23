const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width:1380,height:840},offline:true})
 const errors=[]
 p.setDefaultTimeout(70000)
 p.on('pageerror',e=>{console.log('page error',e.message.slice(0,120));errors.push(e.message)})
 await p.goto(pathToFileURL(path.resolve(process.argv[2]||'Chess Review.html')).href)
 await p.waitForSelector('#start:enabled')
 await p.click('#start')
 const result=await p.evaluate(async()=>{
  const raf=()=>new Promise(requestAnimationFrame)
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  await wait(220)
  function check(){
   const g=new Chess(pos[idx])
   for(const [square,node] of cells){
    const piece=g.get(square),image=node.pieceImage
    if((piece?piece.color+piece.type:'')!==(image?.alt||'')||(image&&image.parentNode!==node))throw Error('wrong board at '+square+' on '+idx)
    if(node.classList.contains('last')!==(square===ms[idx-1]?.from||square===ms[idx-1]?.to))throw Error('highlight at '+square)
   }
   if(review&&idx&&$('#moves .active')!==$('#moves').getElementsByTagName('button')[idx-1])throw Error('Wrong current move')
  }
  async function settled(){
    await wait(275);check()
    if(motions.size||boardEl.querySelectorAll('img').length!==new Chess(pos[idx]).board().flat().filter(Boolean).length)throw Error('unfinished animation or extra pieces at '+idx)
  }
  const posY=img=>img.getBoundingClientRect().top
  const piece=cell('e4').pieceImage,atEnd=posY(piece)
  go(0);await wait(65);await raf()
  const before=posY(piece),origin=cell('e2').getBoundingClientRect().top
  go(1)
  const after=posY(piece)
  check()
  if(before>atEnd+1&&before<origin-1&&Math.abs(before-after)>4)throw Error('Reversal snapped '+Math.round(before-after)+' pixels')
  await settled()
  const activeButton=$('#speakCoach')
  for(const step of [2,3,4,5,6,5,4,3,4,5,6,7,8,9,10,11,12]){
    go(step);check()
    if($('#speakCoach')!==activeButton)throw Error('Replaced playback control')
    await raf()
  }
  await settled()
  for(const n of [1,-1]){
    flip=!flip;render()
    go(n===1?0:ms.length)
    for(let j=0;j<ms.length;j++){
      go(idx+n);check()
      if(j%3===0)await raf()
    }
    await settled()
  }
  for(const pgn of ['1. e4 d5 2. exd5 Qxd5 3. Nc3','1. e4 a6 2. e5 d5 3. exd6','1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. O-O','[SetUp "1"]\n[FEN "1r5k/P7/8/8/8/8/8/K7 w - - 0 1"]\n\n1. axb8=Q+']){
   loadGame(pgn)
   for(let j=0;j<6;j++){go(ms.length-1);check();await raf();go(ms.length);check();await raf()}
   await settled()
   go(ms.length-1);await settled()
  }
  return {before,after,origin,atEnd}
 })
 console.log('Piece positions, fast reversals, rewind, controls and captures passed',result)
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,480));process.exitCode=1})
