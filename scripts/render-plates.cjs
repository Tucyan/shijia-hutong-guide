const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const fs=require('node:fs')
const scenes={inn:'红墙酒店对街',east35:'东望老年之家',brick42:'幼儿园西侧高窗',cafe928:'品味928',northGate:'路口北望院门',haoyuanWest:'车库西望好园',arbour42:'幼儿园花架入口',east42:'幼儿园门前向东',stone42:'入口西侧石墙',canopy42:'入口东侧雨棚',dormplan:'宿舍楼俯视',dormeast:'宿舍楼东端向西',dormwest:'宿舍楼西端向东',grilles:'灰砖高窗与花格罩',lowgate:'小门与双层花格罩',to47:'西望47号院',dormface:'宿舍楼临街面',redgate:'酒店门前回望',seniors:'35号全国妇联老年之家',museum:'24号博物馆正面',studio:'博物馆与文创社',crossing:'博物馆对街俯视',mural:'33号与墙画',hotel:'红墙酒店与宿舍楼东侧',turn:'丁字路口俯视',eastplan:'住宅区俯视',arbour:'支路转角',courts:'小学双球场',junction:'国赫宫东侧路口',plan:'国赫宫俯视',schoolwest:'小学西侧',palace:'国赫宫外观',link:'校墙与灰瓦',shops:'好园以东',lights:'灯笼街段',notices:'宣传栏与院门'}
const names={59:'史家小学',55:'广亮大门',53:'好园宾馆',51:'朱门院落',47:'荣毅仁旧居',45:'黑红净垂花门',41:'红墙花园',24:'史家胡同博物馆',22:'文创社',20:'人艺大院',11:'西式小楼'}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const out=process.env.PLATE_DIR||'作业交付/胡同秋色·重点建筑'
 const width=Number(process.env.WIDTH||2560)
 fs.mkdirSync(out,{recursive:true})
 try{
 const p=await b.newPage({viewport:{width,height:width*5/8},offline:true})
 p.on('pageerror',e=>console.error(e.message))
 p.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,350))})
 const file=pathToFileURL(path.resolve('dist-web3d/index.html')).href
 for(const id of process.argv.slice(2)){
  const scenic=scenes[id]||/^(inside|street)-/.test(id)
  const [n,kind]=scenic?id.split('-').reverse():id.split('-')
  const suffix=scenic?(kind==='street'?'街景':'院内') :kind==='court'?'院景':kind==='detail'?'砖墙特写':''
  await p.goto(file+'?render='+id+(scenic?'#view=':'#plate=')+id)
  await p.waitForSelector('body[data-ready=true]',{timeout:10000})
  await p.screenshot({path:path.join(out,(scenes[id]?'街景·'+scenes[id]:n+'号·'+names[n]+suffix)+'.png')})
  console.log(id)
 }
 }finally{await b.close()}
})()
