const {chromium}=require(require.resolve('playwright',{paths:[__dirname+'/../tmp']}))
const assert=require('node:assert')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1024,height:600},offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(()=>{window.out=[];window.ReactNativeWebView={postMessage:s=>out.push(JSON.parse(s))}})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/dist-web3d/index.html').href)
 async function shot(n){
 await p.waitForTimeout(240)
 return p.screenshot({path:'qa-renders/'+n+'.jpg',quality:87})
 }
 await shot('haoyuan')
 await p.mouse.click(514,300)
 assert.equal(await p.evaluate(()=>out.at(-1)?.poiId),'H01-P003')
 await p.click('#walk')
 let a=await shot('walk')
 async function move(key){
 await p.keyboard.down(key);await p.waitForTimeout(1050);await p.keyboard.up(key)
 }
 await move('w')
 assert(!a.equals(await shot('lane')))
 await p.keyboard.press('f')
 a=await shot('fly')
 await move('e')
 assert(!a.equals(await shot('above')))
 for(let n of [59,47,45,24,22,20,11]){
 await p.selectOption('#jump','yard-'+n)
 await shot('gate-'+n)
 if(n===47)assert.equal(await p.evaluate(()=>out.at(-1)?.poiId),'H01-P006')
 }
 for(const key of ['plan','turn','eastplan','arbour','courts','junction','schoolwest','palace','link','shops','lights','notices']){
  await p.selectOption('#jump',key)
  await p.waitForFunction(()=>document.getElementById('info').textContent.includes('街景示意'))
  assert.equal(await p.inputValue('#jump'),key)
  await shot(key)
 }
 await p.selectOption('#jump','yard-50')
 assert.match(await p.locator('#info').textContent(),/位置待考/)
 assert.equal(await p.inputValue('#jump'),'notices')
 assert.equal(await p.evaluate(()=>out.at(-1)?.poiId),'H01-P005')
 for(const n of [11,24,41,55]){
  await p.selectOption('#jump','court-'+n)
  await p.waitForTimeout(180)
  assert.equal(await p.locator('#jump').inputValue(),'court-'+n)
  assert.equal(await p.locator('#fly').getAttribute('class'),'active')
 }
 await p.click('#all');await shot('overview')
 await p.mouse.click(511,314)
 assert.equal(await p.locator('#fly').getAttribute('class'),'active')
 await p.setViewportSize({width:390,height:844})
 await p.selectOption('#jump','yard-47')
 await shot('mobile-47')
 await p.selectOption('#jump','yard-24')
 await shot('mobile')
 await p.evaluate(()=>document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
 await p.waitForTimeout(400)
 await shot('fallback')
 assert.equal(await p.evaluate(()=>out.at(-1)?.type),'fallback2D')
 console.log('errors',errors,'messages',await p.evaluate(()=>out.length))
 assert.equal(errors.length,0)
}finally{await browser.close()}
})()

