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
 // Compute world edges from the rendered stone blocks, not from POI anchors.
 const survey=await p.evaluate(()=>{
  const {scene,models,places}=DATA
  function edge(id,match,side){
   const item=scene.instances.find(i=>i.instanceId===id)
   const [x,,z]=item.position||scene.frontages[id],r=item.yawDeg*Math.PI/180
   const [u,,v,w]=models[item.assetId||places[id][0]][0].find(match)
   return [x+(u+side*w/2)*Math.cos(r)+v*Math.sin(r),z-(u+side*w/2)*Math.sin(r)+v*Math.cos(r)]
  }
  const porch=edge('north-porch',a=>a[0]>0&&a[3]===3.6&&a[4]===.36,1)
  const step=edge('yard-24',a=>a[0]>0&&a[3]===.28&&Math.abs(a[2]-1.09)<.001,1)
  const north=edge('north-porch',a=>a[3]===2.4&&a[4]===.064,0)
  const south=edge('yard-24',a=>a[3]===3.32&&a[4]===.46,0)
  return {porch,step,north,south,studio:scene.frontages['yard-22'][0]}
 })
 console.log(survey)
 assert(Math.abs(survey.porch[0]-survey.step[0])<.01)
 assert(survey.north[0]<survey.south[0]&&survey.north[1]<survey.south[1]&&survey.south[0]<survey.studio)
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
 if(n===24)assert.equal(await p.evaluate(()=>out.at(-1)?.poiId),'H01-P011')
 if(n===47)assert.equal(await p.evaluate(()=>out.at(-1)?.poiId),'H01-P006')
 }
 for(const key of ['seniors','museum','studio','crossing','mural','hotel','plan','turn','eastplan','arbour','courts','junction','schoolwest','palace','link','shops','lights','notices']){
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
 const beforeClick=await p.evaluate(()=>out.length)
 await p.mouse.click(195,422)
 assert((await p.evaluate(()=>out.length))>beforeClick)
 assert.equal(await p.evaluate(()=>out.at(-1)?.poiId),'H01-P011')
 await p.selectOption('#jump','seniors')
 await shot('mobile-35')
 await p.selectOption('#jump','yard-24')
 await p.evaluate(()=>document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
 await p.waitForTimeout(400)
 await shot('fallback')
 assert.equal(await p.evaluate(()=>out.at(-1)?.type),'fallback2D')
 console.log('errors',errors,'messages',await p.evaluate(()=>out.length))
 assert.equal(errors.length,0)
}finally{await browser.close()}
})()
