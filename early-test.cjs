const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({hasTouch:true,viewport:{width:1250,height:940}})
p.setDefaultTimeout(18000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(require('url').pathToFileURL(require('path').resolve('Chess Review.html')).href)
await p.evaluate(()=>{$('#depth').value='14';loadGame(sample)})
await p.click('[title=First]')
const center=async s=>{const r=await p.locator('[data-square="'+s+'"]').boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}}
const session=await p.context().newCDPSession(p)
async function move(a,b,t=false){
const start=await center(a),end=b?await center(b):{x:2,y:2}
if(t){
for(const [type,pt] of [['touchStart',start],['touchMove',end],['touchEnd',null]])await session.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[pt]:[]})
}else{
await p.mouse.move(start.x,start.y);await p.mouse.down();await p.mouse.move(end.x,end.y,{steps:5})
assert.equal(await p.locator('.heldPiece').count(),1)
await p.mouse.up()
}
await p.waitForTimeout(110)
assert.equal(await p.locator('.heldPiece').count(),0)
}
await move('e7','e5')
assert.ok(await p.evaluate(()=>!mode&&idx===0&&!branch.length))
await p.click('[data-square=g8]');await p.click('[data-square=f6]')
assert.ok(await p.evaluate(()=>!mode&&idx===0&&!branch.length))
await move('e2','e5');await move('e2',null)
assert.ok(await p.evaluate(()=>!mode&&idx===0))
await move('e2','e4')
assert.ok(await p.evaluate(()=>mode==='analysis'&&branch[0].san==='e4'))
await move('g1','f3',true)
assert.ok(await p.evaluate(()=>branch.length===1&&liveFen().split(' ')[1]==='b'))
await p.click('[title="Flip board"]')
await move('d7','d5',true)
await move('g8','f6')
assert.ok(await p.evaluate(()=>branch.length===2&&liveFen().split(' ')[1]==='w'))
await move('e4','d5')
assert.equal(await p.evaluate(()=>branch.map(m=>m.san).join(' ')),'e4 d5 exd5')
await p.evaluate(()=>{$('#depth').value='10';loadGame(sample)});await p.click('#start');await p.click('text=Retry')
await move('d7','d5',true);assert.ok(await p.evaluate(()=>!trial&&mode==='retry'));await move('e2','e4',true)
assert.ok(await p.evaluate(()=>trial.san==='e4'&&idx===1))
assert.deepEqual(errors,[])
console.log('Mouse, touch, illegal and outside drops, flip, capture, retry passed')
}finally{await browser.close()}})()

