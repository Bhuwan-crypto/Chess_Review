const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{const p=await b.newPage({viewport:{width:1350,height:900}})
p.setDefaultTimeout(30000);p.on('pageerror',e=>console.log(e.message))
await p.goto(require('url').pathToFileURL(require('path').resolve('Chess Review.html')).href)
await p.click('[title=First]');await p.click('#settings');await p.click('#boardTab');await p.click('#boards button:nth-child(6)');await p.click('text=Save changes')
await p.waitForFunction(()=>Array.from(document.querySelectorAll('#board img')).every(i=>i.naturalWidth))
await p.locator('#board').screenshot({path:'wood.png'})
await p.reload()
assert.ok(await p.evaluate(()=>appearance.board==='Maple'&&pieces===sets.Maple))
await p.click('[title="Flip board"]')
await p.screenshot({path:'maple-preview.png'})
await p.setViewportSize({width:360,height:760});await p.click('#settings');await p.click('#boardTab')
await p.locator('#looks').screenshot({path:'settings-mobile.png'})
await p.click('#boards button:first-child');await p.click('text=Save changes')
assert.ok(await p.evaluate(()=>appearance.board==='Metal'&&pieces===sets.Metal))
console.log('Maple switch, reload and restore passed')
}finally{await b.close()}})()




