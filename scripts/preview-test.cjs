const {chromium}=require(require.resolve('playwright',{paths:[__dirname+'/../tmp']}))
const assert=require('node:assert')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1024,height:600},offline:true})
 const errors=[]
 p.on('console',m=>{if(m.text().startsWith('boxes '))console.log(m.text())})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(()=>{window.out=[];window.ReactNativeWebView={postMessage:s=>out.push(JSON.parse(s))}})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/dist-web3d/index.html').href)
 async function shot(n){
 await p.waitForTimeout(240)
 return p.screenshot({path:(process.env.QA_DIR||'qa-renders')+'/'+n+'.jpg',quality:87})
 }
 await shot('haoyuan')
 // FUNC-VOXEL-01: inspect the expanded scene, including procedural street props.
 const autumnScene=await p.evaluate(()=>{
  const {models,components,scene}=DATA
  const ids=[...Object.keys(models),...scene.instances.flatMap(i=>[i.instanceId,i.assetId])]
  const cars=ids.filter(id=>/^(?:auto|park-|car|vehicle)(?:\d|-|$)/i.test(id))
  const crowns=['locust','ginkgo','persimmon','crabapple'].map(name=>{
   const leaves=components[name][0].filter(b=>[27,28,29].includes(b[6]))
   return leaves.filter(b=>b[6]===29).length/leaves.length
  })
  return {cars,crowns}
 })
 assert.deepStrictEqual(autumnScene.cars,[])
 assert(autumnScene.crowns.every(r=>r>=.8)&&autumnScene.crowns.some(r=>r<1))
 // FUNC-VOXEL-01: the eastern neighbour has a real return, not a flush facade.
 const dongdan=await p.evaluate(()=>{
  const {models,scene}=DATA
  const south=models['dongdan-south'][0]
  return {
   crossingBlocked:south.some(([x,y,z,w])=>Math.abs(x-21.5)<w/2+2.42),
   lanterns:models['dongdan-north'][1].filter(i=>i.componentId==='lantern'&&Math.abs(i.position[0])<1).length,
   overlap:scene.instances.some(({assetId,position:p})=>p&&p[0]>566.5&&p[0]<597.5&&p[2]>-14&&p[2]<3&&/^(lane-|boundary$|prop-)/.test(assetId))
  }
 })
 assert.deepStrictEqual(dongdan,{crossingBlocked:false,lanterns:2,overlap:false})
 const traffic=await p.evaluate(()=>{
  const {models,scene}=DATA
  const row=side=>models['traffic-'+side][0]
  const shutter=side=>row(side).filter(v=>Math.abs(v[2]-(side==='north'?.25:-.14))<1e-6&&v[4]<.11&&v[5]===.065)
  const edge=(boxes,dir)=>Math.max(...boxes.filter(v=>v[4]>3&&v[5]>=3.5).map(v=>dir*v[0]+v[3]/2))
  const alley=540.5-edge(row('south'),1)-510.5-edge(models['lane23-south'][0],-1)
  const windows=row('north').filter(v=>v[0]>0&&v[1]===1.12&&v[5]===.32).map(v=>v[0])
  const center=(side,w,h)=>row(side).filter(v=>v[3]===w&&v[4]===h).reduce((a,v)=>a+v[0]/2,0)
  const floors=[0,1,2,3].map(f=>row('north').filter(v=>v[1]===1.92+f*2.88&&v[2]===.11&&v[4]===1.51).map(v=>v[0]))
  const widths=row('north').filter(v=>v[2]===.11&&v[4]===1.51).map(v=>v[3])
  const block=row('north').find(v=>v[4]===11.98)
  const lane=row('south').find(v=>v[4]===.024&&v[5]===10)
  const join=row('north').find(v=>v[4]===2.76&&v[5]===1.14)
  return {join,aspect:block[3]/block[5],offset:(block[0]-block[3]/2+lane[0])/block[3],
   next:scene.frontages['yard-11'][0],widths,slats:shutter('north').map(v=>v[3]),floors,alley,windows,east:center('north',.9,2.72),opposite:center('south',.84,2.74),hall:shutter('north').map(v=>v[0]),garage:shutter('south').map(v=>v[0]),
   gate:row('south').filter(v=>v[3]===1.31&&v[4]===2.94).map(v=>v[0]),
   origins:scene.instances.filter(i=>i.assetId?.startsWith('traffic-')).map(i=>i.position[0]),
   overlap:scene.instances.some(i=>i.position&&i.position[0]>516.5&&i.position[0]<547.5&&
    i.position[2]>-13&&i.position[2]<3&&/^(lane-|prop-|boundary$)/.test(i.assetId))}
 })
 assert(Math.abs(traffic.aspect-1.8)<.01)
 assert(Math.abs(traffic.offset-1/3)<.03)
 assert(traffic.origins[0]+traffic.east+1.06<traffic.next-9.345)
 const [mid,,,span]=traffic.join
 assert(mid-span/2<=traffic.east+1.057)
 assert(traffic.origins[0]+mid+span/2>=traffic.next-9.04)
 assert.deepEqual(traffic.origins,[540.5,540.5])
 assert.deepEqual(traffic.gate,[-.663,.663])
 assert(traffic.hall.length>20&&traffic.hall.every(x=>x===-.48))
 assert(traffic.garage.length>20&&traffic.garage.every(x=>x===3.89))
 assert.deepEqual(traffic.windows,[1.52,3.52])
 assert([...traffic.widths,...traffic.slats].every(w=>Math.abs(w-1.12)<1e-6))
 assert.equal(traffic.floors[0].length,8)
 for(const upper of traffic.floors.slice(1)){
  assert.equal(upper.length,9)
  assert(upper.every((x,i)=>!i||Math.abs(x-upper[i-1]-2)<1e-6))
  assert.deepEqual(upper.filter(x=>x!==traffic.hall[0]),traffic.floors[0])
 }
 assert(traffic.east>traffic.windows[1]&&Math.abs(traffic.east+traffic.opposite)<.01)
 assert(!traffic.overlap)
 assert(traffic.alley>2.4&&traffic.alley<2.6)
 const frontage27=await p.evaluate(()=>{
  const {scene,models}=DATA
  const boxes=models['lane27-north'][0]
  const face=x=>Math.max(...boxes.filter(([u,y,z,w,h])=>h>3&&w>3&&Math.abs(x-u)<w/2).map(v=>v[2]+v[5]/2))
  return {step:face(7)-face(3),duplicates:scene.instances.filter(i=>
   i.position&&[458,467,476].includes(i.position[0])&&/^lane-/.test(i.assetId)&&Math.abs(i.position[2])<12).length}
 })
 assert(frontage27.step>1&&frontage27.step<1.5)
 assert.equal(frontage27.duplicates,0)
 const strip=await p.evaluate(()=>DATA.scene.instances.filter(i=>i.position&&
  i.position[0]>480.5&&i.position[0]<516.5&&i.position[2]>-12&&i.position[2]<4&&
  /^(lane-|lane23-|prop-)/.test(i.assetId)).map(i=>i.assetId).sort())
 assert.deepEqual(strip,['lane23-north','lane23-south'])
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
 const dorm=await p.evaluate(()=>{
  const {scene,models,places}=DATA
  const blocks=models['union-dorm'][0]
  const body=blocks.find(v=>v[3]>50&&v[5]>10)
  const gate=models[places['yard-41'][0]][0]
  const westPost=gate.find(v=>v[3]===.55&&v[4]===2.66)
  const leaf=gate.find(v=>v[3]===.089&&v[5]===.128)
  const items=scene.instances.filter(i=>i.assetId==='union-dorm')
  const x=items[0].position[0]
  return {count:items.length,start:x-body[3]/2,end:x+body[3]/2,depth:body[5],
   roof:Math.max(...blocks.map(v=>v[1]+v[4]/2)),hotel:scene.frontages['yard-41'][0],
   setback:westPost[2]-leaf[2],old:scene.instances.some(i=>i.assetId==='osm-44'||
    i.assetId?.startsWith('lane-')&&i.position[0]>278&&i.position[0]<333&&i.position[2]<-8&&i.position[2]>-25)}
 })
 console.log(dorm)
 assert(dorm.count===1&&!dorm.old&&dorm.start>275&&dorm.start<281&&dorm.end<dorm.hotel)
 assert(dorm.end-dorm.start>48&&dorm.depth>12&&dorm.roof>12&&dorm.roof<14&&dorm.setback>2)
 await p.mouse.click(514,300)
 assert.equal(await p.evaluate(()=>out.at(-1)?.poiId),'H01-P003')
 const windows42=await p.evaluate(()=>{
  const boxes=DATA.models['garden-west-wall'][0]
  const lintels=boxes.filter(v=>v[3]===2.48&&v[4]===.249)
  return lintels.map(([x])=>({x,blocked:boxes.some(([u,y,z,w,h,d])=>
   Math.abs(x-u)<w/2+.72&&Math.abs(y-2.465)<h/2+.48&&z+d/2>.51)}))
 })
 assert(windows42.length===2&&windows42.every(v=>!v.blocked))
 const west=await p.evaluate(()=>{
  const {models,scene}=DATA
  const garage=scene.instances.find(i=>i.assetId==='garage')
  return {hotel:scene.frontages['yard-53'][0],garage:garage.position[0],gate:scene.frontages['yard-51'][0],
   height:Math.max(...models.palace[0].map(v=>v[1]+v[4]/2))}
 })
 assert(west.hotel<west.garage&&west.garage<west.gate&&west.gate>178&&west.gate<186)
 assert(west.height>25&&west.height<26)
 // Timber jamb should meet the first brick course and sit just proud of it.
 const seam=await p.evaluate(()=>{
  const {scene,models,places}=DATA
  const cafe=scene.instances.find(i=>i.instanceId==='cafe928')
  const wall=scene.instances.find(i=>i.instanceId==='yard-47')
  const [x,,z]=scene.frontages['yard-47'],r=wall.yawDeg*Math.PI/180
  const dx=cafe.position[0]-x,dz=cafe.position[2]-z
  const jamb=models.cafe928[0].find(v=>v[3]===.28&&v[4]===2.42)
  const band=models[places['yard-47'][0]][0].find(v=>v[4]===.118&&v[3]>10)
  return {angle:cafe.yawDeg-wall.yawDeg,
   gap:band[0]-band[3]/2-(dx*Math.cos(r)-dz*Math.sin(r)+jamb[0]+jamb[3]/2),
   face:dx*Math.sin(r)+dz*Math.cos(r)+jamb[2]+jamb[5]/2}
 })
 assert(seam.angle===0&&Math.abs(seam.gap)<.001&&seam.face>.06&&seam.face<.1)
 await p.selectOption('#jump','yard-51')
 await shot('gate-51')
 const before51=await p.evaluate(()=>out.length)
 await p.mouse.click(512,300)
 assert(await p.evaluate(()=>out.length)>before51)
 assert.equal(await p.evaluate(()=>out.at(-1)?.poiId),'H01-P004')
 await p.selectOption('#jump','yard-53')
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
 for(let n of [59,47,45,41,42,24,22,20,11]){
 await p.selectOption('#jump','yard-'+n)
 await shot('gate-'+n)
 if(n===42)assert.equal(await p.evaluate(()=>out.at(-1)?.poiId),'H01-P009')
 if(n===41)assert.equal(await p.evaluate(()=>out.at(-1)?.poiId),'H01-P008')
 if(n===24)assert.equal(await p.evaluate(()=>out.at(-1)?.poiId),'H01-P011')
 if(n===47)assert.equal(await p.evaluate(()=>out.at(-1)?.poiId),'H01-P006')
 }
 for(const key of ['dongdanPair','dongdanApproach','dongdanEast','dongdanWalk','dongdanGate','dongdanLane','dongdanSouth','trafficJoin','trafficAngle','trafficPlan','trafficWindows','trafficDoors','trafficWicket','trafficWest','trafficEast','trafficLane','communityGate','trafficHall','trafficGarage','eastTo23','oldDoor','boards23','gate23','south23','eastTo27','garage27','gate27','north27','south27','corner27','north20','westRow20','row20','red20','entry20','inn','east35','brick42','cafe928','northGate','haoyuanWest','arbour42','east42','stone42','canopy42','dormplan','dormeast','dormwest','grilles','lowgate','to47','dormface','redgate','seniors','museum','studio','crossing','mural','hotel','plan','turn','eastplan','arbour','courts','junction','schoolwest','palace','link','shops','lights','notices']){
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
 await p.selectOption('#jump','yard-42')
 await shot('mobile-42')
 const beforeGarden=await p.evaluate(()=>out.length)
 await p.mouse.click(195,422)
 assert((await p.evaluate(()=>out.length))>beforeGarden)
 assert.equal(await p.evaluate(()=>out.at(-1)?.poiId),'H01-P009')
 await p.selectOption('#jump','yard-41')
 await shot('mobile-41')
 const beforeHotel=await p.evaluate(()=>out.length)
 await p.mouse.click(195,422)
 assert((await p.evaluate(()=>out.length))>beforeHotel)
 assert.equal(await p.evaluate(()=>out.at(-1)?.poiId),'H01-P008')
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
