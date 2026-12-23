const {chromium}=require('playwright-core');
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{
const page=await browser.newPage({deviceScaleFactor:0.55});page.on('pageerror',e=>console.log(e.message));page.on('console',m=>console.log(m.text().slice(0,180)))
await page.goto(require('url').pathToFileURL(require('path').resolve('Chess Review.html')).href)
await page.waitForTimeout(2700);console.log((await page.locator('body').innerText()).slice(0,450))
await page.screenshot({path:'preview.png'})
await page.click('#start',{timeout:4000});await page.click('[title=Next]');console.log(await page.locator('#detail .card').innerText())
await page.evaluate(()=>loadGame("1. f3 e5 2. g4 Qh4#"));await page.waitForTimeout(3500);console.log(await page.locator('aside').innerText())
}finally{await browser.close()}})()


