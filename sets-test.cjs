const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
const p=await browser.newPage({viewport:{width:1340,height:880}})
p.setDefaultTimeout(30000)
p.on('pageerror',e=>console.log(e.message))
await p.goto(require('url').pathToFileURL(require('path').resolve('Chess Review.html')).href)
await p.evaluate(()=>localStorage.setItem('review.appearance',JSON.stringify({board:'Diamond',set:'Diamond',sound:false})))
await p.reload()
assert.ok(await p.evaluate(()=>appearance.board==='Forest'&&pieces===sets.Classic&&!appearance.sound&&Object.keys(palettes).length===12))
await p.click('[title=First]')
await p.locator('#board').screenshot({path:'forest.png'})
await p.click('#settings');await p.click('#boardTab')
await p.locator('#looks').screenshot({path:'options.png'})
for(const name of ['Metal','Walnut','Forest','Amethyst','Slate','Maple']){
await p.locator('#boards').getByText(name,{exact:true}).click()
await p.locator('#pieceSets').getByText(name==='Metal'?'Metal':name==='Maple'?'Maple':'Classic',{exact:true}).click()
await p.click('text=Save changes')
assert.equal(await p.locator('#board').getAttribute('data-theme'),name)
await p.waitForFunction(()=>Array.from(document.querySelectorAll('#board img')).every(img=>img.naturalWidth>0))
await p.click('#settings');await p.click('#boardTab')
}
await p.click('#boards button:nth-child(3)')
await p.click('#pieceSets button:nth-child(2)')
await p.click('text=Save changes')
await p.reload()
assert.ok(await p.evaluate(()=>appearance.board==='Forest'&&pieces===sets.Metal))
await p.setViewportSize({width:340,height:690})
await p.click('#settings');await p.click('#boardTab')
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=340))
console.log('All themes, mobile settings and reload passed')
}finally{await browser.close()}})()





