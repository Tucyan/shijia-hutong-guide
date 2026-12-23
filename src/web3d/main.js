import {entranceX,openingHalf} from './kindergarten.js'
import {courtOffset,hotelX} from './dormitory.js'
import * as T from 'three'
import {autumn} from './autumn.js'
const plate=Number(location.hash.match(/^#plate=(\d+)/)?.[1])||0
const exhibit=autumn(DATA,plate)
const {models,components,places,scene,colors}=DATA
const $=id=>document.getElementById(id), canvas=$('view'), jump=$('jump')
const world=new T.Scene(), camera=new T.PerspectiveCamera(63,1,.06,1800)
const rad=Math.PI/180, V=T.Vector3, clamp=T.MathUtils.clamp
const site=scene.frontages, entries=Object.keys(places), keys=new Set()
const send=o=>window.ReactNativeWebView?.postMessage(JSON.stringify(o))
function street(x){
 const l=scene.centerline
 for(let i=1;i<l.length;i++){
  let [a,b]=l[i-1],[c,d]=l[i]
  if(x<=c)return b+(d-b)*(x-a)/(c-a)
 }
 return -7.18
}
for(let id of entries){
 let [,n,title,p]=places[id]
 jump.add(new Option(id==='yard-50'?'50号 · 位置待考（仅资料）':n+' · '+title+(p?'':'（区间示意）'),id))
}
for(let [id,name] of [['west','西口'],['east','东口']])jump.add(new Option(name,id))
const walks={
 arbour42:['幼儿园花架入口',entranceX-3.14,1.71,1.38,317.22,1.56,6.17],
 east42:['幼儿园门前向东',310.5,1.84,-0.95,322.87,1.96,1.42],
 stone42:['入口西侧石墙',312.83,1.78,1.74,312.78,1.81,6.08],
 brick42:['幼儿园西侧高窗',297.88,2.37,-2.82,298.83,1.99,5.62],
 canopy42:['入口东侧雨棚',319.32,2.31,-2.55,326.34,2.37,6],
 dormplan:['宿舍楼俯视',305,57,0,305,0,-9],
 dormeast:['宿舍楼东端向西',340.45,2.25,1.15,331.4,5.42,-6.54],
 dormwest:['宿舍楼西端向东',270.96,2.02,-.72,278.88,4.43,-6],
 grilles:['灰砖高窗与花格罩',272.05,1.84,-2.03,266.17,2.06,-6],
 lowgate:['小门与双层花格罩',231.52,1.83,-0.93,233.15,1.68,-6],
 to47:['西望47号院',224.31,1.83,.61,216.61,2.24,-5.21],
 dormface:['宿舍楼临街面',298,7.55,4.06,306,6.45,-7.8],
 redgate:['酒店门前回望',331.14,1.64,1.56,336.35,1.5,-6],
 inn:['红墙酒店对街',348.3,2.05,-3.47,352.8,3.89,12],
 east35:['东望老年之家',389,1.77,.18,400,2.06,-3.26],
 seniors:['35号全国妇联老年之家',398.45,1.94,2.64,399.3,2.17,-6],
 eastTo27:['20号向东',456.6,1.78,-.31,475,1.89,0],
 trafficPlan:['交管楼与巷口俯视',534,44,-5,534,0,-6],
 trafficWindows:['大厅东侧两窗',543.22,1.74,1.46,543.22,1.92,-6],
 dongdanEast:['东单大队向东',546.5,1.83,0,577,1.72,0],
 dongdanPair:['绿门与红门',571.86,1.64,-1.55,571.86,1.94,-6],
 dongdanApproach:['绿门向东',567.8,1.73,-2.9,574,1.85,-5.87],
 dongdanWalk:['灰墙小院向东',570,1.83,0,591,1.76,-.5],
 dongdanGate:['双灯笼院门',582.5,1.72,-1.7,582.5,1.91,-6],
 dongdanLane:['院口与彩檐',582.5,1.81,0,589,2.38,-6],
 dongdanSouth:['对街窗罩',582.5,1.75,1,583,1.75,6],
 trafficJoin:['东门接墙',546.6,1.68,-2.96,546.6,1.64,-6],
 trafficAngle:['东门斜视',549.15,1.9,-3.18,546.62,1.65,-6],
 trafficDoors:['楼东端向东',539.6,1.78,0,546,1.77,0],
 trafficWicket:['东门对街平房',546.06,1.72,1,546.06,1.92,6],
 trafficWest:['办公大厅向西',547.4,1.82,-1.24,524,1.8,.31],
 trafficEast:['23号向东',513,1.85,-1.2,534,1.77,0],
 trafficLane:['南侧巷口',518.85,1.74,.12,520,1.73,6],
 communityGate:['社区警务工作室',524,1.66,-1,524,2,-6],
 trafficHall:['办公大厅',540.5,1.79,1.5,540.5,3.12,-6],
 trafficGarage:['南侧车库与彩绘门楼',539.5,1.73,-1,538.5,2,6],
 eastTo23:['27号向东',478,1.85,0,503,1.68,0],
 oldDoor:['旧铁门',492,1.8,-1,492,1.83,-6],
 boards23:['社区橱窗',501,1.73,-1,503,1.7,-6],
 gate23:['23号门楼',510.5,1.72,-.32,510.5,2.12,-6],
 south23:['23号对面',510.5,1.9,0,511.5,1.96,6],
 garage27:['27号西侧',463.2,1.65,-1,463.2,1.71,-6],
 gate27:['27号门楼',471.5,1.75,-1.92,471.5,2.11,-6],
 north27:['27号朝北',474.12,2.04,-.58,474.12,2.34,-6],
 south27:['27号朝南',474.12,2.04,-.58,474.12,2.34,6],
 corner27:['27号东侧转折',474.5,1.7,-2,476.65,1.77,-6],
 north20:['20号对街院门',453.3,1.69,-.75,449.8,1.92,-6],
 westRow20:['20号对街向西看',444.2,1.72,-1.73,440.76,1.94,-6],
 row20:['20号对街灰砖平房',443.7,1.63,-.12,445.54,1.84,-6],
 red20:['20号院西段向南',446,1.76,-5,443,7.3,12],
 entry20:['20号院北门向西南',460.5,1.78,-4,455,4.85,10],
 museum:['24号博物馆正面',406.65,1.93,-1.35,406.24,2.27,6],
 studio:['博物馆与文创社',404.2,2.19,-2.87,411.11,2.02,6],
 crossing:['博物馆对街俯视',404.15,24,1,404.15,0,0],
 mural:['33号与墙画',420.43,1.76,1.21,420.38,1.9,-6],
 hotel:['红墙酒店与宿舍楼东侧',hotelX+2.61,1.73,.94,hotelX+.14,1.5,-6],
 schoolwest:['小学西侧',30,2.4,2.93,37,2.79,-6],
 courts:['小学双球场',91,47,1,91,0,-25],
 turn:['丁字路口俯视',186,39,9,186,0,8],
 eastplan:['住宅区俯视',286,77,23,286,0,22],
 arbour:['支路转角',189,2.2,-1,192,1.7,10],
 junction:['国赫宫东侧路口',175,4.2,-2,189,2.7,6],
 plan:['国赫宫俯视',121,106,29,121,0,28],
 palace:['国赫宫外观',105,4.3,-5,116,12,19],
 link:['校墙与灰瓦',92,2.1,1,102,1.9,-6],
 haoyuanWest:['车库西望好园',161.1,1.78,.48,155.7,2.14,-6],
 northGate:['路口北望院门',184,2.27,6.6,179.8,2.15,-11],
 cafe928:['品味928',191.27,1.68,-2.42,193.53,1.79,-5.92],
 shops:['好园以东',186.1,1.78,.13,186.5,1.69,-6],
 lights:['灯笼街段',204,1.85,-.75,223,2.45,-.63],
 notices:['宣传栏与院门',267,2.35,.15,274,2.15,5]
}
for(const [key,[title]] of Object.entries(walks))jump.add(new Option('街景 · '+title,key))
const interiors={24:'博物馆藤架',41:'红墙花园露台',55:'广亮门内影壁',11:'西式小楼外廊'}
for(const [n,name] of Object.entries(interiors))jump.add(new Option(n+'号 · '+name+'（院景）','court-'+n))
let renderer,mode='',selected='yard-53',yaw=0,pitch=0,dirty=true,broken=false
const light=new T.DirectionalLight(0xffefd5,2.53)
const pos=camera.position
function transform(p,a,k){
 return new T.Matrix4().makeRotationY((a||0)*rad).scale(new V(k,k,k)).setPosition(...p)
}
const geometry=new T.BoxGeometry()
const mat=new T.MeshLambertMaterial()
mat.onBeforeCompile=shader=>{
 shader.vertexShader='attribute float kind; varying float stoneKind; varying vec3 wp; varying vec3 wn;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 stoneKind=kind;
 wp=(instanceMatrix*vec4(position,1.)).xyz;
 wn=normalize(mat3(instanceMatrix)*normal);`)
 shader.fragmentShader='varying float stoneKind; varying vec3 wp; varying vec3 wn;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 float k=stoneKind;
 vec2 uv=abs(wn.z)>.6?wp.xy:wp.zy;
 if(abs(wn.y)>.6)uv=wp.xz;
 float fade=1.-smoothstep(10.,42.,distance(cameraPosition,wp));
 if(k<2.5 || k==18. || k==19. || k==31. || k==10.){
   vec2 p=uv/(k==10.?vec2(.94,.52):vec2(.43,.155));
   p.x+=.5*mod(floor(p.y),2.);
   float f=fract(sin(dot(floor(p),vec2(31.5,78.1)))*437.1);
   vec2 edge=min(fract(p),1.-fract(p));
   float joint=1.-smoothstep(.012,.048,min(edge.x*2.5,edge.y));
   diffuseColor.rgb*=1.+fade*(.22*(f-.5)+.27*joint);
 }
 if(k==4.){
   float tube=cos(wp.x*40.);
   diffuseColor.rgb*=1.+fade*(.3*tube-.17*abs(tube));
 }
 if(k==26.){
   diffuseColor.rgb*=.72+.44*smoothstep(1.2,2.7,wp.y);
 }
 // Darken the foot of masonry and the undersides of overhangs.
 if(abs(wn.y)<.55)diffuseColor.rgb*=.77+.23*smoothstep(.02,.54,wp.y);
 if(wn.y<-.6)diffuseColor.rgb*=.84;
 if(k==9.)diffuseColor.rgb*=1.+.12*fade*fract(sin(dot(floor(wp.xz*30.),vec2(45.,53.)))*442.);
 `)
}
function populate(){
 const batches=new Map()
 function add([boxes,parts],matrix,batch){
  for(let [x,y,z,w,h,d,m,s] of boxes){
   let mm=new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z).premultiply(matrix)
   batch.push([mm,new T.Color(colors[m]).multiplyScalar(s*s),DATA.brickTones.has(m)?19:m])
  }
  for(let c of parts)add(components[c.componentId],matrix.clone().multiply(transform(c.position,c.yawDeg,c.scale??1)),batch)
 }
 for(let i of (plate?[{instanceId:'yard-'+plate,position:[0,0,0],scale:1}]:scene.instances)){
  const id=i.instanceId,p=i.position||site[id],model=exhibit||models[i.assetId||places[id][0]]
  const key=i.poiId||id==='porch-tree'?id:Math.floor(p[0]/35)+'/'+Math.floor(p[2]/35)
  if(!batches.has(key))batches.set(key,[])
  add(model,transform(p,i.yawDeg,i.scale),batches.get(key))
  if(i.assetId?.startsWith('lane-')){
   const detail='near-'+Math.floor(p[0]/18)+'/'+Math.sign(p[2]-street(p[0]))
   if(Math.abs(p[2]-street(p[0]))>9)continue
   if(!batches.has(detail))batches.set(detail,[])
   const n=Math.abs(Math.round(p[0]/9)*17+(p[2]>street(p[0])?5:0))%13
   add(DATA.kits[n],transform(p,i.yawDeg,i.scale),batches.get(detail))
   add(models[i.assetId.replace('lane-','close-')],transform(p,i.yawDeg,i.scale),batches.get(detail))
  }
 }
 // Sparse, stepped overhead service lines only over the outer pavement.
 if(!plate){
  for(const [start,end,side] of [[24,61,1],[118,181.95,-1],[198,258,-1],[355,397,1],[478,542.96,-1],[592,657,1],[681,722,-1]]){
   const batch=[]
   const spans=Math.ceil((end-start)/24)
   // Keep the utility pole off the entrance to 47, with both cable spans attached.
   const pole=j=>start===118&&j===2?158:start===198&&j===1?219.8:start+(end-start)*j/spans
   const block=(x,y,z,w,h,d,c)=>batch.push([new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),new T.Color(colors[c]),c])
   for(let j=0;j<=spans;j++){
    const x=pole(j),span=pole(j+1)-x,z=street(x)+side*4.05
    block(x,3.29,z,.181,6.55,.181,6)
    block(x,.72,z,.225,1.39,.225,31)
    for(let h of [5.86,6.34]){
     block(x,h,z,.094,.105,1.33,5)
     for(let t of [-1,1])block(x,h+.114,z+t*.57,.093,.169,.092,8)
    }
    if(j===spans)continue
    for(let k=0;k<44;k++){
     const t=(k+.5)/44,u=x+t*span
     for(let a of [-1,1])block(u,6.51-.89*t*(1-t),street(u)+side*4.05+.57*a,span/44+.01,.024,.026,5)
    }
   }
   batches.set('power-'+start,batch)
  }
 }
 let count=0
 for(let [key,batch] of batches){
  const mesh=new T.InstancedMesh(geometry.clone(),mat,batch.length)
  const kinds=new Float32Array(batch.length)
  batch.forEach(([mm,c,k],i)=>{mesh.setMatrixAt(i,mm);mesh.setColorAt(i,c);kinds[i]=k})
  mesh.geometry.setAttribute('kind',new T.InstancedBufferAttribute(kinds,1))
  mesh.castShadow=mesh.receiveShadow=true
  mesh.name=key
  world.add(mesh)
  count+=batch.length
 }
 console.log('boxes',count)
 world.add(new T.HemisphereLight(0xfff9f0,0xcbd3e7,2.08),light,light.target)
 light.castShadow=true
 const r=plate?3072:innerWidth<800?1024:2048
 light.shadow.mapSize.set(r,r)
 Object.assign(light.shadow.camera,{left:-41,right:41,top:41,bottom:-41,near:.1,far:149})
 light.shadow.normalBias=.035
 light.shadow.bias=-.00022
 light.shadow.camera.updateProjectionMatrix()
}
const chart=document.createElement('canvas')
canvas.after(chart)
let pins=[]
function drawMap(){
 const w=innerWidth,h=innerHeight,c=chart.getContext('2d')
 chart.style.width=w+'px';chart.style.height=h+'px'
 chart.width=w*2;chart.height=h*2;c.scale(2,2)
 const cols=w>700?5:3,rows=15/cols,step=(h-(w>700?210:195))/rows
 pins=[]
 c.fillStyle='#f4eee1';c.fillRect(0,0,w,h)
 const poly=(points,fill)=>{
  c.fillStyle=fill;c.beginPath();for(let [x,y] of points)c.lineTo(x,y);c.closePath();c.fill()
 }
 for(let row=0;row<rows;row++){
  let y=(w>700?124:138)+(row+.5)*step
  c.fillStyle='#cebea4';c.fillRect(0,y,w,6)
  for(let j=0;j<cols;j++){
   const id=entries[row*cols+j],x=(j+.5)*w/cols
   let a=Math.min(43,w/cols*.31,step*.34),b=y-4
   pins.push([x,y,id])
   c.save();c.translate(x,b);c.scale(a,a)
   if(id==='yard-50'){
    c.fillStyle='#805c3a';c.textAlign='center';c.font='bold 1.1px system-ui';c.fillText('?',0,0)
   }else{
    poly([[-1,0],[0,.4],[1,0],[0,-.42]],'#b6aa95')
    poly([[-.8,-.65],[0,-.32],[0,.28],[-.8,-.05]],'#ada59a')
    poly([[0,-.32],[.8,-.65],[.8,-.05],[0,.28]],'#766557')
    poly([[-1,-.64],[-.59,-1.15],[.36,-.76],[0,-.24]],id===selected?'#a8442e':'#536468')
    poly([[0,-.24],[.36,-.76],[1,-.63]],'#35454b')
   }
   c.restore()
   c.textAlign='center';c.font='bold 13px system-ui';c.fillStyle=id===selected?'#a23c20':'#42382c'
   c.fillText(id==='yard-50'?'50号 · 待考':places[id][1]+(places[id][3]?'':' · 区间'),x,y+a*.43+14)
  }
 }
}
function setMode(next){
 mode=broken?'map':next
 chart.hidden=mode!=='map';canvas.hidden=!chart.hidden
 $('lift').hidden=mode!=='fly';$('stick').hidden=mode==='map'||mode==='all'
 for(let id of ['walk','fly','map','all'])$(id).classList.toggle('active',id===mode)
 $('guide').textContent=mode==='map'?'点选院落 · 按街序排列 · 区间示意定位 · 非实测坐标':
 mode==='all'?'点击街段飞往该处 · 滚轮拉近':'拖动环顾 · WASD 移动 · Shift 加速 · '+(mode==='fly'?'E 上升 / Q 下降 · H 隐藏界面':'沿主巷步行 · F 飞行')
 if(mode==='map')drawMap()
 dirty=true
}
function aim(x,y,z){
 const v=new V(x,y,z).sub(pos)
 yaw=Math.atan2(-v.x,-v.z);pitch=Math.atan2(v.y,Math.hypot(v.x,v.z))
}
function focus(id,notify=false){
 if(id==='yard-50'){
  jump.value=selected
  $('info').textContent='50号 · 位置待考，未在街景落位'
  if(notify)send({type:'selectPoi',poiId:places[id][4]})
  return
 }
 if(Object.hasOwn(walks,id)){
  if(broken){jump.value=selected;return}
  const [,x,y,z,a,h,d]=walks[id]
  selected=jump.value=id;setMode('fly')
  pos.set(x,y,street(x)+z);aim(a,h,street(a)+d);dirty=true
  return
 }
 if(id?.startsWith('court-')&&interiors[id.slice(6)]){
  const n=Number(id.slice(6)),uid='yard-'+n
  if(broken){focus(uid,notify);return}
  selected=uid;jump.value=id;setMode('fly')
  const instance=scene.instances.find(i=>i.instanceId===uid)
  const local=transform(site[uid],instance.yawDeg,1)
  const put=(x,y,z)=>new V(x+(n===41?courtOffset:0),y,z).applyMatrix4(local)
  const [eye,target]={
    24:[[.87,1.83,-4.26],[-.2,1.78,-11.5]],
    41:[[-1.78,2.22,-4.79],[.69,1.8,-11.4]],
    55:[[1.66,1.69,-2.34],[.1,1.43,-6.42]],
    11:[[3.84,2.04,-4.49],[0,3.1,-13.06]]
  }[n]
  pos.copy(put(...eye));aim(...put(...target).toArray())
  if(notify)send({type:'selectPoi',poiId:places[uid][4]})
  return
 }
 if(!places[id]&&!['west','east'].includes(id))return
 selected=jump.value=id
 const [x,,z]=site[id]||(id==='west'?[13,0,-6]:[737,0,-14])
 const t=Math.sign(street(x)-z)
 if(mode==='map')drawMap()
 else{
  if(mode!=='walk')setMode('fly')
  if(mode==='walk')pos.set(x-1.8*t,1.68,street(x)+2*t)
  else {
   const wide=Math.max(1,1.17/camera.aspect)*(id==='yard-59'?1.23:1)
   pos.set(x-3.55*t*Math.min(1.35,wide),3.19,street(x)+(camera.aspect<.8?1.92:3.12)*t)
  }
  if(id==='yard-42'){
   const narrow=camera.aspect<.8
   pos.set(x-(narrow?.45:2.47),mode==='fly'?1.82:1.68,street(x)-(narrow?2.89:.62))
   aim(x,1.55,z)
  }else if(id==='yard-41'){
   pos.set(x+(camera.aspect<.8?.04:2.6),mode==='fly'?2.13:1.68,street(x)+(camera.aspect<.8?3.39:1.53))
   aim(x,1.76,z-.8)
  }else if(id==='yard-24'){
   pos.set(x-.35,mode==='fly'?2.11:1.68,street(x)-(camera.aspect<.8?3.46:1.61))
   aim(x-.79,2.24,z)
  }else if(id==='yard-47'){
   pos.set(x,mode==='fly'?2.59:1.68,street(x)+(camera.aspect<.8?2.34:1.16))
   aim(x,2.58,z)
  }else if(mode==='fly'&&['yard-11','yard-20'].includes(id)){
   const tall=id==='yard-20'
   pos.set(x-5*t,tall?13:10,street(x)+1*t)
   aim(x,tall?6:3.4,z-6*t)
  }else aim(x,id==="yard-59"?2.88:2.3,z)
 }
 if(notify&&places[id])send({type:'selectPoi',poiId:places[id][4]})
 label(id)
 dirty=true
}
function label(id){
 if(walks[id]){$('info').textContent=walks[id][0]+' · 街景示意';return}
 let p=places[id]
 const far=mode!=='map'&&p&&Math.abs(pos.x-site[id][0])>18
 if(far){$('info').textContent='距西口约 '+Math.round(pos.x)+' 米';return}
 $('info').textContent=p?p[1]+'  ·  '+p[2]+(!p[3]?'　区间示意定位 · 非实测坐标':'')+(id==='yard-42'?'（入口示意 · 仅外观）':''):
 id==='west'?'西口 · 东四南大街':id==='east'?'东口 · 朝阳门南小街':'史家胡同　西 ← 746 m → 东'
}
function overview(){
 if(broken)return
 setMode('all')
 pos.set(373,Math.max(168,734/camera.aspect),67)
 aim(373,0,-4);label('')
}
function change(m){
 if(broken)return
 if(mode==='map'||mode==='all'){setMode(m);focus(selected);if(m==='fly')return}
 setMode(m)
 if(m==='walk'){
  pos.x=clamp(pos.x,1,745);pos.z=street(pos.x);pos.y=1.68;pitch=.09;yaw=pos.x<700?-Math.PI/2:Math.PI/2
 }else if(pos.y<3){pos.y=5;pitch=-.34}
}
$('walk').onclick=()=>change('walk')
$('fly').onclick=()=>change('fly')
$('map').onclick=()=>{setMode('map');label(selected)}
$('all').onclick=overview
$('info').onclick=()=>focus(selected)
jump.onchange=()=>{focus(jump.value,true);jump.blur()}
function fallback(reason){
 broken=true;setMode('map');label(selected);send({type:'fallback2D',reason})
}
function receive(e){
 try{
 const m=typeof e.data==='string'?JSON.parse(e.data):e.data
 if(m.type==='resetCamera')overview()
 if(m.type==='focusPoi'){
  const id=entries.find(i=>places[i][4]===m.poiId)
  if(id){if(!broken&&mode==='map')setMode('fly');focus(id)}
 }
 }catch{}
}
window.addEventListener('message',receive)
document.addEventListener('message',receive)
const ray=new T.Raycaster()
function pick(x,y){
 camera.updateMatrixWorld()
 ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera)
 if(mode==='all'){
  let point=ray.ray.intersectPlane(new T.Plane(new V(0,1,0),0),new V())
  if(point){
   setMode('fly')
   const a=clamp(point.x,0,746)
   pos.set(a,29,street(a)+17);aim(a,0,street(a))
  }
  return
 }
 const hit=ray.intersectObjects(world.children.filter(m=>m.isMesh&&m.visible),false)[0]
 // An open arbour has no solid door to raycast against. Only its visible
 // aperture is selectable, and only if no nearer object blocks the ray.
 const [gx,,gz]=site['yard-42']
 if(pos.z<gz&&ray.ray.direction.z>0){
  const distance=(gz-pos.z)/ray.ray.direction.z
  if(distance<(hit?.distance??Infinity)){
   const point=ray.ray.at(distance,new V())
   if(Math.abs(point.x-gx)<openingHalf&&point.y>=0&&point.y<=2.5){
    focus('yard-42',true);return
   }
  }
 }
 if(hit&&places[hit.object.name])focus(hit.object.name,true)
}
chart.onpointerdown=e=>{
 const pin=pins.find(([x,y])=>Math.abs(e.clientX-x)<55&&Math.abs(e.clientY-y)<52)
 if(pin)focus(pin[2],true)
}
let drag,dx=0,dy=0
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 drag=[e.clientX,e.clientY,yaw,pitch]
}
canvas.onpointermove=e=>{
 if(!drag||mode==='all')return
 yaw=drag[2]-(e.clientX-drag[0])*.005
 pitch=clamp(drag[3]-(e.clientY-drag[1])*.005,-1.55,1.52);dirty=true
}
canvas.onpointerup=e=>{
 if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5)pick(e.clientX,e.clientY)
 drag=null
}
canvas.onpointercancel=()=>drag=null
canvas.onwheel=e=>{
 if(mode==='all'){pick(e.clientX,e.clientY);return}
 pos.addScaledVector(camera.getWorldDirection(new V()),-Math.sign(e.deltaY)*1.4);dirty=true
}
const stick=$('stick')
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);joystick(e)}
function joystick(e){
 const rect=stick.getBoundingClientRect()
 dx=clamp((e.clientX-rect.left-55)/34,-1,1)
 dy=clamp((e.clientY-rect.top-55)/34,-1,1)
 stick.firstChild.style.transform='translate('+dx*31+'px,'+dy*31+'px)'
}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))joystick(e)}
stick.onlostpointercapture=()=>{dx=dy=0;stick.firstChild.style.transform=''}
for(let [id,key] of [['up','KeyE'],['down','KeyQ']]){
 $(id).onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);keys.add(key)}
 $(id).onlostpointercapture=()=>keys.delete(key)
}
window.onkeydown=e=>{
 if(e.target===jump)return
 if(e.code==='KeyH'&&!e.repeat)document.body.classList.toggle('clean')
 if(e.code==='KeyF'&&!e.repeat)change(mode==='fly'?'walk':'fly')
 keys.add(e.code)
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>keys.clear()
function resize(){
 camera.aspect=innerWidth/innerHeight
 camera.fov=clamp(2*Math.atan(.52/camera.aspect)/rad,63,102)
 camera.far=Math.max(1800,1400/camera.aspect)
 camera.updateProjectionMatrix()
 renderer?.setSize(innerWidth,innerHeight)
 if(mode==='map')drawMap()
 if(mode==='all')overview()
 dirty=true
}
window.onresize=resize
let last=0
const fog=new T.FogExp2(0xeee3ce,.0078)
function frame(time){
 const dt=Math.min(.05,(time-last)/1000)
 last=time
 if(mode==='map'||document.hidden)return
 const all=mode==='all',walk=mode==='walk'
 const k=s=>+keys.has(s)
 const speed=dt*(walk?3.3:10)*(k('ShiftLeft')?3:1)
 const f=k('KeyW')-k('KeyS')-dy,r=k('KeyD')-k('KeyA')+dx,u=k('KeyE')-k('KeyQ')
 if(!all&&(f||r||u)){
  pos.x+=speed*(-f*Math.sin(yaw)+r*Math.cos(yaw))
  pos.z+=speed*(-f*Math.cos(yaw)-r*Math.sin(yaw))
  pos.y+=u*speed;dirty=true
 }
 if(!dirty)return
 dirty=false
 if(!all){
  pos.x=clamp(pos.x,0,746)
  pos.y=walk?1.68:clamp(pos.y,1,155)
  pos.z=walk?clamp(pos.z,street(pos.x)-3.52,street(pos.x)+3.52):clamp(pos.z,-112,112)
  let near=entries.filter(id=>id!=='yard-50').reduce((a,b)=>Math.abs(site[a][0]-pos.x)<Math.abs(site[b][0]-pos.x)?a:b)
  if(pos.x<18)near='west'
  if(pos.x>730)near='east'
  if(Math.abs(pos.x-(walks[selected]?.[1]??site[selected]?.[0]??(selected==='west'?13:737)))>8){
   selected=jump.value=near
  }
  label(selected)
 }
 const near=all?Math.max(2,pos.y*.2):Math.max(.07,(pos.y-20)*.06)
 if(camera.near!==near){
  camera.near=near
  camera.updateProjectionMatrix()
 }
 camera.rotation.set(pitch,yaw,0,'YXZ')
 world.fog=all?null:fog
 renderer.shadowMap.enabled=!all&&pos.y<51
 light.target.position.set(pos.x,0,pos.z)
 light.position.copy(light.target.position).add(new V(-34,55,23))
 for(const mesh of world.children){
  if(!mesh.isInstancedMesh)continue
  if(!mesh.boundingSphere)mesh.computeBoundingSphere()
  const bounds=mesh.boundingSphere
  const distance=bounds.center.distanceTo(pos)-bounds.radius
  if(mesh.name==='porch-tree'&&selected==='crossing'&&pos.y>12&&mode==='fly'){
   mesh.visible=false
   continue
  }
  mesh.castShadow=distance<46
  mesh.visible=mesh.name.startsWith('near-')?!all&&distance<26:all||distance<(places[mesh.name]?88:184)+pos.y*2
 }
 renderer.render(world,camera)
 if(location.hash.startsWith('#view='))document.body.dataset.ready='true'
}
function scenicView(name){
 if(walks[name]){document.body.className='plate';focus(name);return}
 const [kind,n]=name.split('-')
 const uid='yard-'+n
 if(!places[uid])return
 document.body.className='plate'
 if(kind==='inside')focus('court-'+n)
 else{
  focus(uid)
  const [x,,z]=site[uid],t=Math.sign(street(x)-z)
  if(n==='47')return
  const offset=n==='45'?7.7:n==='22'?9:6.6
  pos.set(x-offset*t,1.72,street(x-offset*t)-t*.65)
  aim(x+.27*t,2.12,z+t*1.37)
 }
}
function showPlate(){
 document.body.className='plate'
 chart.hidden=true
 const court=location.hash.includes('court')
 const detail=location.hash.includes('detail')
 const az=(plate===24||plate===51||plate===11?-1:1)*(court?.86:detail?.99:({55:.33,45:.58,51:.38,53:.39,24:.33,11:.68,20:.59})[plate]??.49)
 const elevation=court?(plate===41?.56:.73):detail?.285:plate===20?.48:.34
 const dir=new V(Math.sin(az)*Math.cos(elevation),Math.sin(elevation),Math.cos(az)*Math.cos(elevation))
 const cam=new T.OrthographicCamera(-1,1,1,-1,.1,160)
 cam.position.copy(dir).multiplyScalar(85)
 cam.lookAt(0,0,0);cam.updateMatrixWorld()
 const bounds=new T.Box3()
 const mesh=world.children.find(m=>m.isInstancedMesh)
 const mm=new T.Matrix4()
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,mm)
  mm.premultiply(cam.matrixWorldInverse)
  for(let x of [-.5,.5])for(let y of [-.5,.5])for(let z of [-.5,.5])
   bounds.expandByPoint(new V(x,y,z).applyMatrix4(mm))
 }
 const ratio=innerWidth/innerHeight
 const size=bounds.getSize(new V()),center=bounds.getCenter(new V())
 if(detail)center.copy(new V(plate===24?-2.34:2.92,2.19,.48).applyMatrix4(cam.matrixWorldInverse))
 const w=detail?6.8:Math.max(size.x,size.y*ratio)*1.145
 Object.assign(cam,{left:center.x-w/2,right:center.x+w/2,top:center.y+w/ratio/2,bottom:center.y-w/ratio/2})
 cam.updateProjectionMatrix()
 const radius=court?22:plate===20?20:detail?10:16
 light.target.position.set(0,2,court?-13:plate===11||plate===20?-8:0)
 light.position.copy(light.target.position).add(new V(-26,45,31))
 Object.assign(light.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius})
 light.shadow.camera.updateProjectionMatrix()
 light.shadow.normalBias=.007
 light.shadow.bias=-.000025
 renderer.shadowMap.enabled=true
 renderer.render(world,cam)
 document.body.dataset.ready='true'
}
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio))
 renderer.shadowMap.type=T.PCFShadowMap
 canvas.addEventListener('webglcontextlost',()=>fallback('context-lost'))
 populate();resize()
 if(plate)showPlate()
 else{
  focus(selected)
  if(location.hash.startsWith('#view='))scenicView(location.hash.slice(6))
  renderer.setAnimationLoop(frame)
 }
 window.onpagehide=()=>{renderer.setAnimationLoop(null);renderer.dispose()}
 window.onpageshow=e=>{if(e.persisted)location.reload()}
}catch(err){console.error(err);fallback('webgl-unavailable')}

