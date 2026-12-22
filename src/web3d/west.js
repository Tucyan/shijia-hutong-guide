import {eastOfHaoyuan} from './haoyuan.js'
import {kindergarten} from './kindergarten.js'
import {middleStreet} from './middle.js'
import {gate47} from './gate47.js'
// West to east, in scene metres. Only the frontages already in the catalogue
// are anchors. Intervening widths and setbacks are illustrative.
export function west(data,plate,kit,rand){
 const {models,scene,places,colors}=data
 const brickTones=data.brickTones=new Set()
 const paint=c=>colors.push('#'+c)-1
 const brickTone=c=>{const m=paint(c);brickTones.add(m);return m}
 const [chalk,cream,iron,blue,glass,wall,brick,lemon,butter,honey,wood,green,red,pink,sky,tar]=
 'fff9e8 e1ceaf 263140 315481 48647b b8bbc0 c47155 f2e4a2 edb63c c88548 77442c 315d45 a73520 d28a93 739aba 343339'.split(' ').map(paint)
 const both=[-1,1]
 let model
 const b=(...args)=>{if(args.length===7)args.push(1);model[0].push(args)}
 const part=(componentId,x,y,z,scale=1)=>model[1].push({componentId,position:[x,y,z],scale})
 const yard=n=>models[places['yard-'+n][0]]
 function run(a,c,spacing,fn){
  const count=Math.max(1,Math.round((c-a)/spacing)),step=(c-a)/count
  for(let j=0;j<count;j++)fn(a+(j+.5)*step,j,step)
 }
 function sign(text,x,y,z,w,h,m){
  const canvas=document.createElement('canvas')
  canvas.width=24*text.length;canvas.height=28
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.font='bold 22px "Microsoft YaHei", sans-serif'
  ctx.textBaseline='middle';ctx.fillText(text,0,14)
  const {width,height}=canvas, pixels=ctx.getImageData(0,0,width,height).data
  const k=Math.min(w/width,h/height)
  for(let j=0;j<height;j++){
   let l=-1
   for(let i=0;i<=width;i++){
    if(i<width&&pixels[(j*width+i)*4+3]>95){if(l<0)l=i}
    else if(l>=0){
     b(x+(i+l-width)*k/2,y+(13.5-j)*k,z,(i-l)*k,k,.039,m);l=-1
    }
   }
  }
 }
 function masonry(a,c,h,m=0,z=0,depth=3.5){
  b((a+c)/2,h/2,z-depth/2,c-a,h,depth,2)
  const rows=Math.round(h/.18),dy=h/rows
  for(let j=0;j<rows;j++){
   for(let x=a-(j%2)*.25;x<c;x+=.5){
    const l=Math.max(a,x),r=Math.min(x+.5,c)
    if(r-l<.02)continue
    b((l+r)/2,(j+.5)*dy,z+.016,r-l-.012,dy-.011,.054+rand()*.028,
      m===brick?brick:j<3?2:m,.89+rand()*.19+(m===brick&&rand()<.07?.23:0))
   }
  }
 }
 function roof(a,c,y,painted=false){
  const x=(a+c)/2,w=c-a
  for(let i=0;i<10;i++)b(x,y+i*.097,-1.83,w+.14,.135,4.55-i*.433,4,.85+i*.023)
  b(x,y+1.02,-1.83,w+.27,.18,.29,5)
  b(x,y-.136,.12,w,.21,.39,painted?red:5)
  run(a,c,.22,(u,j)=>{
   b(u,y+.014,.38,.145,.143,.35,4)
   b(u,y,.568,.093,.071,.047,2)
   if(painted)b(u,y-.24,.243,.1,.119,.21,j%2?23:24)
  })
 }
 function windowBay(x,y,z,w,h,frame=chalk,bars=4){
  b(x,y,z,w,h,.12,frame)
  b(x,y,z+.06,w-.1,h-.1,.061,glass,.86+rand()*.24)
  for(let j=1;j<bars;j++)b(x-w/2+j*w/bars,y,z+.104,.041,h,.04,frame)
  b(x,y-h/2,z+.05,w+.09,.065,.24,frame)
 }
 function cage(x,y,z=.19){
  b(x,y,z,.86,.67,.36,iron)
  for(let t of both){
   b(x+t*.475,y,z,.048,.85,.52,wall)
   b(x,y+t*.4,z,1,.048,.52,wall)
  }
  for(let j=-4;j<=4;j++){
   b(x+j*.102,y,z+.235,.025,.78,.04,wall)
   b(x,y+j*.087,z+.24,.94,.025,.041,wall)
  }
 }
 function planter(x,z,w=1.18){
  b(x,.24,z,w,.46,.55,wood)
  run(x-w/2,x+w/2,.123,(u,j,d)=>b(u,.259,z+.279,d-.014,.47,.038,wood,.8+rand()*.34))
  b(x,.501,z,w+.04,.08,.58,iron)
  run(x-w/2+.05,x+w/2-.05,.28,u=>b(u,.61,z,.31,.17+rand()*.2,.42,green,.85+rand()*.5))
 }
 function rail(a,c){
  const x=(a+c)/2
  b(x,.21,1.96,c-a,.058,.065,chalk)
  run(a,c,.36,(u,j,d)=>{
   for(const t of both)b(u+t*(d/2-.022),.45,1.96,.034,.52,.04,chalk)
   b(u,.72,1.96,d-.063,.046,.048,chalk)
   if(j%6===0)b(u,.12,1.96,.13,.19,.386,2)
  })
  run(a,c,2.2,u=>planter(u,1.43))
 }
 if(!plate||plate===59){
  model=yard(59)
  model[0]=model[0].filter(v=>v[2]<-10)
  model[1]=model[1].filter(p=>p.position[2]<-10)
  if(!plate){
   for(const v of model[0])v[0]-=17.4
   for(const c of model[1])c.position[0]-=17.4
  }
  const wing=(a,c,n,tall=false)=>{
   masonry(a,c,tall?6.55:3.67,brick,0,5)
   for(const y of tall?[1.95,4.86]:[2.12]){
    b((a+c)/2,y,.084,c-a,1.09,.098,chalk)
    b((a+c)/2,y,.108,c-a,.88,.114,lemon)
    run(a,c,(c-a)/n,x=>{windowBay(x,y,.218,1.45,.86,blue,3)
     for(let j=-4;j<=4;j++)b(x+j*.153,y,.346,.03,.86,.04,chalk)
    })
   }
   b((a+c)/2,tall?6.56:3.69,-2.45,c-a,.1,5.12,cream)
  }
  const end=plate?11.74:24.86
  if(!plate){
   // Looking north, shutter bays meet the taller west classroom block.
   const start=-42
   masonry(start,-18,6.55,brick,0,8)
   b(-30,6.58,-4,24.12,.14,8.15,cream)
   for(const upper of [false,true]){
    const y=upper?4.86:1.94,h=upper?1.64:1.12
    const a=upper?-40.9:-37.5,c=-20.9
    b((a+c)/2,y,.08,c-a,h+.29,.1,chalk)
    b((a+c)/2,y,.115,c-a,h,.119,lemon)
    for(let i=upper?0:1;i<5;i++){
     const x=-39.6+4.31*i
     windowBay(x,y,.22,2.18,h,blue,2)
     for(let j=-6;j<=6;j++)b(x+j*.164,y,.34,.033,h,.043,wall)
     if(upper)b(x,y,.35,2.18,.046,.043,wall)
    }
   }
   for(const x of [-39.6,-19.4]){
    b(x,1.29,.12,1.81,2.56,.12,iron)
    for(const t of both){
     const u=x+t*.43
     b(u,1.31,.21,.848,2.44,.12,wall)
     if(x< -30){
      windowBay(u,1.8,.32,.68,.87,2,8)
      for(let j=0;j<6;j++)b(u,1.49+j*.125,.434,.65,.023,.026,wall)
     }
     for(const y of [.6,1.02])b(u,y,.29,.6,.31,.052,1)
    }
    b(x+.079,1.18,.36,.052,.26,.07,iron)
    b(x,.11,.56,2.11,.2,.91,1)
   }
   windowBay(-19.3,4.52,.32,1.76,2.62,wall,4)
   for(const x of [-37.43,-24.51]){
    b(x,3.28,.29,.11,6.56,.119,chalk)
    for(let j=0;j<5;j++)b(x,.7+j*1.3,.29,.14,.055,.145,2)
   }
   masonry(-64,-42,4.77,cream,0,6)
   b(-53,4.81,-3,22.13,.13,6.14,wall)
   b(-53,2.95,.12,22,.26,.36,chalk)
   run(-64,-42,4.4,(x,i,w)=>{
    b(x,1.5,.12,w,3,.21,2)
    if(i<2){
     for(let j=-2;j<=2;j++)b(x+j*.8,1.52,.24,.792,2.57,.1,chalk)
    }else{
     b(x,1.48,.231,4,2.64,.08,wood)
     for(let j=0;j<28;j++)b(x,.209+j*.095,.3,3.94,.078,.085,butter,.83)
    }
   })
   b(-59.6,.69,.71,.93,1.38,.78,iron)
   for(let j=0;j<19;j++)b(-59.6,.11+j*.066,1.12,.92,.03,.041,2)
   rail(-63,-42.5);rail(-38,-20.8)
   for(let x=-62;x< -21;x+=2.2){
    if(x> -43&&x< -38)continue
    for(let j=0;j<6;j++)b(x+j*.142,.826+.04*Math.sin(j),1.53,.11,.11,.12,[pink,chalk,red,butter][j%4])
   }
  }

  wing(-Math.min(end,18),-5.6,plate?3:5)
  if(plate)wing(5.6,end,3)
  else{
   wing(5.6,14,3);wing(17.5,end,3)
   masonry(14,17.5,3.67,brick,0,5)
   b(15.75,1.25,.14,1.58,2.5,.19,wall)
   b(15.75,2.61,.36,5,.52,.84,brick)
   b(15.75,.12,.38,2.2,.24,.8,1)
   for(let j=0;j<4;j++){
    const x=7.6+j*.72
    b(x,1.18,.46,.71,1.13,.12,iron)
    b(x,1.18,.53,.64,1.02,.047,j===0?butter:chalk)
    b(x-.33,.36,.46,.049,.72,.064,iron)
    for(let k=0;k<5;k++)b(x,1.43-.107*k,.561,.39,.027,.019,2)
   }
   for(let x of [-16,-13.5]){
    b(x,3.23,.77,.23,6.46,.23,1)
    for(let i=0;i<3;i++)b(x,4.8+i*.19,.77,.38,.08,.38,iron)
   }
   b(-14.75,3.47,.77,2.25,1.22,.81,2)
   for(let j=0;j<15;j++)b(-15.79+j*.15,3.46,1.19,.073,1.13,.09,wall)
   b(-14.75,2.8,.77,3.12,.14,1.05,iron)
  }
  for(const t of both){
   for(let j=0;j<8;j++){
    const x=t*(2.43+j*.492),z=.46-Math.pow((7-j)/7,3)*1.66
    b(x,2.23,z-2.33,.5,4.44,4.66,chalk,.94+j*.008)
    b(x,.24,z,.5,.48,.086,iron)
    for(let y=1;y<4;y+=.56)b(x,y,z,.5,.017,.034,wall)
   }
   windowBay(t*4.7,2,.54,1.34,t>0?1.48:.82,blue,2)
   for(let j=0;j<9;j++)b(t*(1.31+j*.126),1.11,-1.67,.046,2.14,.07,wall)
   for(const y of [.18,2.1])b(t*1.82,y,-1.67,1.11,.085,.1,iron)
   if(!plate)rail(t<0?-18:5,t<0?-5:14)
   else rail(t<0?-11:5,t<0?-5:11)
  }
  if(!plate)rail(17.6,43)
  b(0,4.03,-1.91,10,.21,5.55,wall)
  b(0,4.85,-.6,9,1.84,3.07,butter,.76)
  for(let i=0;i<11;i++)b(0,4.02+i*.17,.985,9.13,.137,.21,butter,1.11)
  sign('史家小学',0,4.87,1.13,6.74,1.56,chalk)
  for(let i=-10;i<=10;i++)b(i*.21,.82,-4.74,.043,1.64,.06,iron)
  for(let y of [.24,1.49])b(0,y,-4.74,4.34,.054,.074,iron)
  for(let t of both)for(let i=0;i<8;i++)b(t*(2.43+i*.492),2.23,-3,.5,4.44,3.92,chalk)
  for(let y of [1.76,2.17])b(4.7,y,.67,1.27,.04,.046,blue)
  for(let i=0;i<6;i++)b(0,3.88,-i*.8,4.61,.05,.046,2)
 }

 function awning(x,y){
  for(let j=-4;j<=4;j++)b(x+j*.145,y,.31,.134,.102,.56,4)
 }
 for(let n of [55,53,51]){
  if(plate&&plate!==n)continue
  model=yard(n)
  if(n===53){
   model[1]=model[1].filter(p=>p.componentId!=='lattice'||p.position[0]<0)
   for(let x of [3.95,7.55]){windowBay(x,2.23,.16,.99,.67,wood);awning(x,2.71)}
   b(5.75,1.11,.13,1,2.22,.153,iron);awning(5.75,2.43)
   b(6.09,1.03,.24,.07,.19,.072,24)
   b(3.1,1.59,.15,.63,.55,.14,cream)
   cage(8.56,2.23)
   b(8.51,.68,.54,.64,1.36,.37,green)
   b(8.51,1.17,.74,.46,.055,.05,chalk)
  }
  if(n===55){
   for(let x of [-7.33,-4.86,-2.42,5.23,7.51])windowBay(x,2.14,.22,1.02,.69,x>0?chalk:wood,x>0?2:5)
   for(let x of [-6.1,6.38])cage(x,2.2,.34)
   model[1]=model[1].filter(p=>p.componentId!=='lantern')
   for(let t of both)part('lantern',1.47+t*1.16,3.09,1.02,.88)
  }
  if(n===51){
   // Align the visible opening with the west edge of the junction.
   // The catalogue coordinates remain the original parcel centre.
   if(!plate)scene.frontages['yard-51']=[179.8,0,-11.23]
   const saved=rand
   let seed=51
   rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
   eastOfHaoyuan({model,plate,b,paint,run,masonry,roof,kit})
   rand=saved
  }
 }
 if(!plate||plate===47){
  model=yard(47)
  gate47({model,b,run,paint,sign,masonry,roof,cage,planter,plate})
 }
 // Suppress generic infill in the replacement strips, leaving all POI keys intact.
 const axis=x=>{
  const pts=scene.centerline
  const i=pts.findIndex(p=>p[0]>x)
  const [a,z]=pts[i-1],[c,v]=pts[i]
  return [z+(v-z)*(x-a)/(c-a),Math.atan2(z-v,c-a)*180/Math.PI]
 }
 function middle(){
  // Use a separate seed so brick variation here cannot change unrelated lane houses.
  let seed=35
  rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const helpers={scene,plate,axis,b,part,paint,brickTone,sign,run,masonry,roof,windowBay,cage,planter,
   bike:(m,x,z)=>kit.tools(m[0]).bike(x,z),select:n=>model=yard(n),create:(id,x,side=-1)=>{group(id,x,side,6.09);return model}}
  middleStreet(helpers)
  if(!plate)kindergarten(helpers)
 }
 if(plate){middle();return}
 scene.instances=scene.instances.filter(i=>{
  if(i.assetId==='boundary'&&i.position[0]>=202&&i.position[0]<=204&&i.position[2]<0)return false
  if(i.assetId==='lane-3'&&i.position[0]===350&&i.position[2]<0&&i.position[2]>-15){
   // Trim only this rear roof edge where the hotel courtyard now begins.
   const [boxes,parts]=models[i.assetId]
   i.assetId='hotel-east-house'
   models[i.assetId]=[boxes.flatMap(v=>{
    const front=v[2]+v[5]/2,back=Math.max(-4.23,v[2]-v[5]/2)
    return front<=back?[]:[[v[0],v[1],(front+back)/2,v[3],v[4],front-back,v[6],v[7]]]
   }),parts.filter(c=>c.position[2]>-4.23)]
  }
  if(i.assetId==='osm-44')return false // same north-side footprint as the dorm
  if(i.position){
   const [u,,v]=i.position
   if(u>260&&u<346&&v< -8&&v> -16&&/^(lane-|boundary|prop-)/.test(i.assetId))return false
   if(u>=333&&u<=357&&v< -16&&v> -39&&/^(lane-|prop-)/.test(i.assetId))return false
  }
  if(i.assetId==='osm-41')return false // replaced below using the full footprint
  if(i.assetId==='osm-12')return false // superseded by the H-shaped mass
  if(i.instanceId==='yard-50')return false
  if(!i.position)return true
  if(i.assetId==='prop-locust'&&i.position[0]===35&&i.position[2]<0)i.position[0]=31.5
  const [x,,z]=i.position
  if(x>=230&&x<292&&z>axis(x)[0]+3&&z<40&&/^(lane-|prop-(garden|lamp|locust|ginkgo))/.test(i.assetId))return false
  if(x<=0||x>270)return true
  const dz=z-axis(x)[0]
  if(x>74&&x<110&&dz<-10&&dz>-46&&i.assetId.startsWith('lane-'))return false
  if(x>=143&&x<196&&dz>3&&dz<21&&/^(lane-|boundary$)/.test(i.assetId))return false
  // Leave the generic housing area west of the palace open.
  // Retain street trees, lights and the existing backdrop beyond the strip.
  if(x<62.5&&dz>3&&dz<74&&/^(lane-|prop-(boundary|garden)$)/.test(i.assetId))return false
  if(x<58&&dz<0&&dz> -24&&/^(lane-|prop-(garden|lamp)$)/.test(i.assetId))return false
  if(x>=62&&x<179&&dz>10&&dz<74&&/^(lane-|prop-locust)/.test(i.assetId))return false
  if(!/^(lane-|prop-(boundary|garden|lamp|locust|ginkgo))/.test(i.assetId))return true
  if(dz<0)return !(dz>-9&&((x>=53&&x<=205)||(x>=224&&x<=241)))
  return !(dz>3&&((x>=62&&x<=143&&dz<22)||(x>=197&&x<=260&&dz<21)))
 })
 function group(id,x,s=-1,offset=6){
  const [z,angle]=axis(x)
  model=models[id]=[[],[]]
  scene.instances.push({instanceId:id,assetId:id,position:[x,0,z+s*offset],scale:1,yawDeg:angle+(s>0?180:0)})
 }
 const bend=x=>x<=162||x>=218?0:x<178?(x-162)*.052:x<198?.832-(x-178)*.094:(x-218)*.0524
 scene.centerline=[...scene.centerline,...[162,178,198,218].map(x=>[x,axis(x)[0]])]
  .sort((a,b)=>a[0]-b[0]).map(([x,z])=>[x,z+bend(x)])
 // Retain the street sign and distant context without the old sloping wall.
 model=models['landmark-west-entrance']
 model[0]=model[0].filter(v=>v[0]<-10)
 b(-1.4,1.59,1.26,.103,3.18,.103,iron)
 b(-1.4,2.89,1.26,2.76,.69,.116,blue)
 sign('史家胡同',-1.4,2.89,1.34,2.36,.57,chalk)
 group('school-link',106.64)
 masonry(-5.68,5.68,3.22);roof(-5.68,5.68,3.31)
 for(let x of [-4.56,-1,1,3.4,5])windowBay(x,2.24,.13,.94,.63,x>2?wood:chalk)
 for(let x of [-3.87,.03,4.2])cage(x,2.32)
 b(-2.66,1.14,.11,.96,2.26,.17,red)
 group('garden-link',136)
 masonry(-5.8,5.08,3.28);roof(-5.8,5.08,3.33)
 for(let x of [-4.7,-2.4,.09,2.44,4.22]){
  windowBay(x,2.27,.16,1.12,.78,x<0?chalk:wood)
  if(x>0)awning(x,2.81)
 }
 rail(-12.6,10)
 group('garage',160.72)
 b(0,1.52,-.18,3.5,3.04,.22,wall)
 for(let i=-2;i<=2;i++)for(let j=0;j<6;j++){
  b(i*.586,.25+j*.49,-.048,.572,.477,.065,chalk,.92)
  b(i*.586,.25+j*.49,-.009,.476,.356,.03,chalk,.97)
 }
 b(0,2.97,.01,3.2,.26,.29,wood)
 for(let t of both)b(1.58*t,1.6,0,.21,3.2,.31,red)
 roof(-1.73,1.82,3.31,true)
 group('shops',192.45,-1,6.45)
 masonry(-10.76,1.6,3.21);roof(-10.76,1.6,3.29)
 b(-10.53,1.54,.29,.46,3.08,.91,2)
 for(let [x,name] of [[-8.91,'驴肉火烧'],[-5.72,'烟酒茶行']]){
  b(x,1.22,.13,2.98,2.44,.19,wood)
  b(x,1.24,.25,2.47,2.42,.1,x<-7?red:iron)
  b(x,3.05,.33,2.85,.68,.23,iron)
  sign(name,x,3.06,.477,2.38,.58,cream)
  b(x,2.47,.34,3.2,.37,.34,honey)
  run(x-1.56,x+1.56,.18,u=>b(u,2.47,.53,.094,.195,.041,cream))
  if(x<-7){
   for(let j=0;j<32;j++)b(x+Math.sin(j*31)*1.07,.36+j*.058,.314,.11,.12,.04,[pink,butter,sky,chalk][j%4])
   b(x,1.18,.34,.057,2.35,.04,wood)
  }else run(x-1.21,x+1.21,.16,u=>b(u,1.16,.35,.058,2.3,.062,red))
 }
 b(-2.33,1.66,.137,3.47,2.95,.11,wall);cage(-3.45,2.32,.37)
 windowBay(-2.2,2.19,.246,.81,.76,wood)
 b(.62,1.4,.26,2.33,2.8,.34,honey)
 b(.62,1.18,.44,1.76,2.34,.12,iron)
 b(.62,2.71,.49,2.51,.68,.39,honey)
 sign('品味928',.61,2.73,.71,2,.54,iron)
 b(1.8,2.31,.71,.42,.45,.12,butter)
 for(let j=0;j<4;j++)b(.13+j*.31,1.27,.53,.275,1.79,.047,green)
 b(.62,.48,.57,1.82,.093,.28,honey)
 b(1.2,1.18,.6,.057,2.26,.061,honey)
 sign('CAFE',1.8,2.31,.79,.4,.17,iron)
 // Return jamb at the change of setback from the cafe to the high wall.
 b(1.56,1.69,.41,.16,3.38,.88,wood)
 b(.67,.68,.627,1.88,.106,.36,honey)
 for(let j=0;j<7;j++)b(.04+j*.178,.8,.674,.113,.11+.032*(j%3),.13,j%2?cream:glass)
 // Two courts visible beyond the low school frontage. Keep the earlier
 // illustrative school block west of the play area, away from the markings.
 group('playground',92,-1,26.7)
 const courtGreen=paint('79af68'),track=paint('bc7964')
 b(0,.035,0,31.4,.12,29.2,track)
 function arc(x,z,r,from,to){
  const count=Math.ceil((to-from)*r/.083)
  for(let j=0;j<=count;j++){
   const a=from+j*(to-from)/count
   b(x+r*Math.cos(a),.168,z+r*Math.sin(a),.113,.019,.113,chalk)
  }
 }
 for(const z of [-7,7]){
  b(0,.125,z,28,.061,13.45,courtGreen)
  arc(0,z,1.69,0,Math.PI*2)
  b(0,.168,z,.104,.019,13.17,chalk)
  for(const t of both){
   b(0,.168,z+t*6.54,27.77,.019,.106,chalk)
   b(t*13.83,.168,z,.106,.019,13.17,chalk)
   for(const side of both)b(t*11.1,.168,z+side*2.17,5.5,.019,.092,chalk)
   b(t*8.37,.168,z,.085,.019,4.41,chalk)
   arc(t*8.37,z,1.7,0,Math.PI*2)
   const start=t>0?Math.PI/2:-Math.PI/2
   arc(t*12.2,z,6.13,start,start+Math.PI)
   for(const side of both)b(t*13,.168,z+side*6.13,1.65,.019,.092,chalk)
  }
 }
 // The image shows a narrow route along the west and north court edges.
 b(-15.23,.158,0,1.45,.068,29.4,wall)
 b(-12.8,.158,-14.43,55,.068,1.36,wall)
 b(-15.23,.122,14.97,1.45,.06,1.04,wall)

 // Continue the low stone planter to the side street. No verified gate
 // location exists here for yard-50, so keep its record without a 3D proxy.
 group('east-hedge',164.25,1,6.65)
 b(3.2,.47,-.68,30.14,.94,1.26,cream)
 b(3.2,.99,-.68,30.14,.14,1.39,chalk)
 run(-11.86,18.2,.45,(u,j)=>b(u,1.25,-.69,.47,.57+.071*Math.cos(j),.83,green))
 for(let j=0;j<=28;j++){
  const a=j*Math.PI/56,u=-11.86-3.85*Math.sin(a),v=-4.53+3.85*Math.cos(a)
  b(u,.52,v,1.26,1.04,1.26,cream)
  b(u,1.27,v,.84,.51,.84,green)
 }
 b(-15.71,.52,-12,1.26,1.04,15,cream)
 b(-15.71,1.27,-12,.84,.51,15,green)
 // Replace the two straight road ends with a flared T. World X east, Z south.
 const westCut=162,eastCut=218
 for(const i of scene.instances){
  if(!['road-1','road-2'].includes(i.assetId))continue
  const side=i.assetId==='road-1'?-1:1
  const limit=((side<0?westCut:eastCut)-i.position[0])/Math.cos(i.yawDeg*Math.PI/180)
  for(const v of models[i.assetId][0]){
   const far=v[0]+side*v[3]/2
   v[0]=(limit+far)/2;v[3]=Math.abs(far-limit)
  }
 }
 function worldGroup(id,x,z,yawDeg=0){
  group(id,x,1)
  Object.assign(scene.instances.at(-1),{position:[x,0,z],yawDeg})
 }
 worldGroup('east-junction',186,0)
 run(westCut,eastCut,.105,(x,j,d)=>{
  const u=x-186,side=Math.sign(u),r=side<0?7.2:4.6
  const gap=Math.abs(u)-4
  const center=axis(x)[0]
  const north=center-3.7
  const turn=gap<r
  const south=center+3.7+(turn?r-Math.sqrt(r*r-(r-Math.max(0,gap))**2):0)
  const end=gap<0?9:south
  b(u,-.084,(north+end)/2,d+.002,.15,end-north,9)
  for(const t of both){
   if(t>0&&gap<0)continue
   const edge=t<0?north:south
   b(u,.003,edge+t*1.17,d+.002,.066,2.34,10)
   b(u,.035,edge+t*.075,d+.002,.074,.16,1)
   if(t<0||!turn)b(u,-.01,edge-t*.28,d+.002,.018,.047,7)
  }
 })
 b(0,-.085,31,8,.15,44.1,9)
 run(53,64,.15,(z,j,d)=>{
  const half=4-1.55*(z-53)/11
  b(0,-.085,z,2*half,.15,d+.01,9)
  for(const t of both)b(t*(half+.08),.035,z,.16,.074,d+.01,1)
 })
 for(const t of both){
  const start=t<0?5.92:2.1
  for(const [offset,width,y,h,m] of [[4.08,.16,.035,.074,1],[4.98,1.77,.002,.066,10]])
   b(t*offset,y,(53+start)/2,width,h,53-start,m)
 }
 // The single-storey wall returns at the corner, ahead of the apartments.
 group('residential-corner',196.5,1,5.94)
 b(0,1.76,-1.79,7,3.52,3.58,wall,.78)
 b(0,.31,0,7,.62,.09,2)
 roof(-3.5,3.49,3.61)
 b(.32,1.53,.08,1.12,2.39,.16,red,.68)
 windowBay(.32,2.47,.17,.99,.37,wood,4)
 for(let j=0;j<3;j++)b(.32,.08+j*.13,.47-j*.12,1.54,.15,.94-j*.24,1)
 b(.32,2.81,.21,1.49,.13,.52,4)
 windowBay(-2.78,2.16,.07,.77,.91,wall,2)
 cage(-1.84,2.44)
 planter(2.8,.57)
 // Timber shelter on the east edge of the parking strip, along the gable.
 worldGroup('corner-arbour',191.65,5.64,180)
 for(let z of [-2.45,2.45]){
  for(let t of both)b(t*.94,1.19,z,.13,2.38,.13,wood)
  for(let j=-8;j<=8;j++)b(j*.13,2.69-.006*j*j,z,.15,.16,.17,wood)
 }
 for(let j=-4;j<=4;j++){
  b(j*.26,2.79-.024*j*j,0,.096,.1,5.32,wood)
  for(let k=0;k<4;k++)b(j*.26,2.51-.024*j*j-k*.17,2.46,.13,.14,.13,red)
 }
 b(-.74,.32,0,.44,.57,4.72,wood)
 for(let j=0;j<19;j++)b(-.74,.74+j%3*.08,j*.24-2.16,.21,.28,.19,pink)
 b(1.34,.47,0,.56,.91,5.3,green)
 // Local +X looks west. North faces at 23, crossbar at 39–56, rear at 71.
 group('palace',121,1,36)
 const dark=iron
 b(0,5.38,-11.5,58.2,10.76,17,cream)
 for(let j=0;j<12;j++)b(0,10.8+j*.224,-11.5,58.3,.25,17.5-j*.209,dark)
 for(let y of [.42,7.59,10.51,10.83])b(0,y,-3,58,.19,.52,chalk)
 run(-29,29,2.9,(x,j)=>{
  const curtain=Math.abs(x)>8
  b(x,5.27,-2.97,2.88,10.21,.46,cream,.97+.04*Math.cos(j))
  for(let y of [1.83,5.46,9.11])windowBay(x,y,-2.68,curtain&&y<7?2.72:1.37,y>7?1.85:3.46,dark,2)
  b(x-1.41,4,-2.52,.31,7.5,.6,chalk)
  if(curtain)for(let i=-3;i<=3;i++)b(x+i*.4,7.51,-2.39,.093,.19,1.42,dark)
  b(x,11.72,-3.23,1.51,1.78,1.66,cream)
  windowBay(x,11.72,-2.37,1.12,1.28,dark,2)
  for(let i=0;i<4;i++)b(x,12.62+i*.103,-3.11,1.83-i*.39,.11,1.95,chalk)
  for(let y of [2,5.5,9]){
   b(x,y,-20.08,1.64,2.1,.16,chalk)
   b(x,y,-20.19,1.42,1.91,.1,glass)
  }
 })
 for(const [x,w] of [[38,18],[-40.5,23]]){
  b(x,6.46,-11,w,12.92,48,cream)
  for(let y of [.49,8.72,12.7,13.1])b(x,y,-11,w+.55,.23,48.59,chalk)
  for(let j=0;j<10;j++)b(x,13.3+j*.217,-11,w-.34*j,.24,48-.34*j,dark)
  for(let t of both){
   const edge=x+t*w/2
   run(-35,13,3,(z,j)=>{
    if(t*x<0&&z<-3&&z> -20)return
    b(edge,6.55,z-1.44,.36,12.41,.31,chalk)
    for(let y of [1.92,5.33,8.98,11.55]){
     b(edge+.055*t,y,z,.22,2.1,1.74,chalk)
     b(edge+.19*t,y,z,.09,1.87,1.49,glass,.8+.1*(j%4))
     b(edge+.25*t,y,z,.054,1.87,.062,dark)
    }
    b(edge-.37*t,13.91,z,1.5,1.5,1.49,cream)
    b(edge+.41*t,13.91,z,.11,1.15,1.15,glass)
    b(edge-.37*t,14.72,z,1.73,.16,1.81,chalk)
   })
  }
  for(let t of both)for(let j=0;j<2;j++){
   const u=x+t*(4.55+3*j)
   b(u,6.37,13.18,.42,12.74,.45,chalk)
   for(let y of [2,5.5,8.83,11.52])windowBay(u+t, y,13.15,1.45,1.98,dark,2)
  }
  for(let j=-14;j<=14;j++){
   const h=6+Math.sqrt(196-j*j)*.22
   b(x+j*.224,2.21+h/2,13.16,.225,h,.26,j%4?glass:dark)
   b(x+j*.224,2.21+h,13.32,.24,.42,.34,chalk)
  }
  for(let y of [2.16,5,8.22])b(x,y,13.34,6.54,.21,.41,chalk)
 }
 for(let t of both){
  const x=t*6
  b(x,10.75,-4.6,3.4,4.53,4.15,cream)
  for(let j=0;j<10;j++){
   const d=3.66*Math.sqrt(1-(j/10)**2)
   b(x,13+j*.18,-4.6,d,.214,d+.64,dark)
  }
  b(x,14.9,-4.6,.29,.7,.29,dark)
  for(let j=-6;j<=6;j++){
   const h=Math.sqrt(45-j*j)*.243
   b(x+j*.12,9.37,-2.49,.128,h,.26,chalk)
   b(x+j*.092,9.37,-2.32,.1,h*.74,.11,glass)
  }
  for(let y of [8.29,10.46,12.9])b(x,y,-2.46,3.55,.16,.41,chalk)
  windowBay(x,11.84,-2.45,1.21,1.66,dark,2)
 }
 // Photograph-based height estimate. Scale only the building about grade.
 for(const box of model[0]){
  box[1]*=1.68
  box[4]*=1.68
 }
 // Paving, lawns and access drives aligned with the two gates.
 for(let [x,w] of [[56,5.8],[5,9.7]])b(x,.083,21,w,.058,18,10)
 b(5,.085,6,9.7,.07,18,10)
 for(let [x,w,z,d] of [[31,40,21,15],[-16,29,21,15],[-17,22,6,12],[19,17,6,12]]){
  b(x,.104,z,w,.16,d,cream)
  b(x,.184,z,w-.52,.064,d-.52,kit.fern)
  run(x-w/2+.8,x+w/2-.8,1.2,u=>b(u,.46,z+d/2-.52,1.23,.6,.68,green))
 }
 for(let x of [-24,-10,17,26,46])part('ginkgo',x,.2,22,.87)
 for(let x of [-22,-12,15,24])part('locust',x,.2,6,.86)
 group('north-one',65,1)
 for(let t of both){
  b(t*3.28,1.47,0,.52,2.94,.63,cream)
  b(t*3.28,3,0,.72,.19,.84,chalk)
 }
 run(-3,3,.17,x=>b(x,1.08,0,.08,2.16,.13,iron))
 for(let y of [.27,1.97])b(0,y,0,6.19,.11,.17,iron)
 group('north-two',116,1)
 for(let [a,c] of [[-30,-5],[7,47.5]]){
  b((a+c)/2,.47,-.68,c-a,.94,1.26,cream)
  b((a+c)/2,.99,-.68,c-a,.14,1.39,chalk)
  run(a,c,.45,u=>b(u,1.25,-.69,.47,.57+rand()*.21,.83,green))
 }
 for(let t of both){
  b(t*4.68,2.1,0,.49,4.2,.55,dark)
  for(let y of [.39,3.94])b(t*4.68,y,0,.69,.42,.71,dark)
 }
 run(-4.62,4.62,.16,(u,j,d)=>{
  const h=3.01+.35*Math.cos(u*.71)
  b(u,h/2,.04,d+.001,h,.17,dark,.81+.09*(j%2))
  b(u,h,.04,d,.096,.24,5)
 })
 b(0,4.26,-1.39,10.58,.49,4.41,dark)
 for(let j=0;j<9;j++)b(0,4.51+j*.117,-1.39,10.19,.134,4.15*Math.sqrt(1-(j/9)**2),iron,1.24)
 b(5.93,1.26,.61,1.73,2.52,1.18,wall)
 windowBay(5.93,1.72,1.23,1.62,.86,iron,2)
 b(5.93,2.58,.61,2.07,.14,1.57,chalk)
 kit.tools(model[0]).bike(-5.6,1)

 // From the café looking east. South-side local X points west.
 group('south-row',226.5,1,5.04)
 b(10.75,1.84,-1.8,31.5,3.68,3.61,wall)
 b(10.75,.33,.01,31.5,.65,.13,2);roof(-5,26.5,3.74)
 for(let x of [1,6,12,23,25])cage(x,2.51)
 windowBay(16,1.38,.097,4.2,2.76,2,22)
 for(let x of [21,24,25.7])planter(x,.6)
 // Locate the notice wall immediately west of the residential north gate.
 b(-12.5,1.71,-1.8,15,3.42,3.61,wall)
 roof(-20,-5,3.48)
 for(let x of [-16,-10])cage(x,2.38)
 group('notice-wall',254.5,1,5.04)
 masonry(-19,8,2.78);roof(-19,8,2.89)
 run(-19,8,2.8,(x,j,d)=>{
  b(x,1.66,.14,d-.014,1.73,.21,wood)
  b(x,1.66,.27,d-.13,1.56,.06,j<2?sky:j<6?pink:cream)
  for(let k=0;k<9;k++)b(x,2.22-k*.137,.311,1.19-rand()*.32,.044,.026,j<2?chalk:wood,1.39)
 })
 for(let t of both){
  const x=-21.5+t*2.12
  masonry(x-.36,x+.36,3.27,0,.34,.94)
  for(let j=0;j<6;j++)b(x,3.32+j*.105,0,1.1-j*.17,.124,1.1-j*.17,4)
  part('lantern',x-t*.37,2.99,.65,.93)
  b(x-t*.45,1,-.35,.95,2,.17,red)
 }
 masonry(-37,-24,3.2);roof(-37,-24,3.25)
 // OSM way 636389240 has no number. Its long axis agrees with the marked block.
 // Use the midpoint of its north edge, not the label or vertex mean.
 for(const [id,s,x,width,depth] of [['flats-west',1,213,29,7.22],['residential-east',1,262.865,48.57,12.28]]){
  group(id,x,s,12)
  if(id==='flats-west'){
   Object.assign(scene.instances.at(-1),{position:[213,0,6.72],yawDeg:180})
  }
  if(id==='residential-east'){
   const block=scene.instances.at(-1)
   block.position[2]=10.355
   block.yawDeg=180-Math.atan2(1.37,48.55)*180/Math.PI
  }
  b(0,7.52,-depth/2,width,15,depth,s>0?wood:brick)
  b(0,15.09,-depth/2,width+.24,.22,depth+.19,wall)
  run(-width/2,width/2,5,(u,j,d)=>{
   b(u,7.45,0,d*.64,14.9,1.69,s>0?cream:brick,.91+j%3*.044)
   b(u,15.12,0,d+.01,.29,2,wall)
   for(let y=2;y<15;y+=3){
    windowBay(u,y,.89,2.81,1.47,wall,4)
    windowBay(u+2,y,.05,.76,1.19,wall,2)
    if((j+y)%3)b(u+2,y-.91,.26,.73,.51,.39,wall)
   }
  })
 }
 // North gate leads to the long side, then bends around the east end.
 worldGroup('residential-path',263,0)
 b(13,.032,2.1,3.43,.054,9.1,2,.93)
 b(0,.031,6.65,49,.047,2.62,2,.93)
 b(26,.032,16.13,2.65,.053,15.1,2,.93)
 b(4,.031,25.64,40.84,.047,2.62,2,.93)
 for(let t of both)for(let j=0;j<=20;j++){
  const a=j*Math.PI/40
  b(23.75+2.25*Math.cos(a),.031,16.145+t*(7.245+2.25*Math.sin(a)),2.61,.047,2.61,2,.93)
 }
 function car(x,c,covered=false,parkingZ=null,hatch=false){
  if(parkingZ===null)group('auto'+x,x,1,x<180?3.04:2.32)
  else worldGroup('park-'+parkingZ,x,parkingZ,90)
  const axle=x>318?.309:.34
  for(let t of both)for(let u of both){
   b(t*1.29,axle,u*.761,.61,.61,.226,tar)
   b(t*1.29,axle,u*.885,.35,.35,.05,2)
  }
  b(0,.69,0,4.16,.65,1.68,c)
  b(-.12,1.18,0,2.69,.49,1.53,covered?c:glass)
  b(-.13,1.46,0,2.29,.159,1.42,c)
  for(const t of both){
   for(let j=0;j<4;j++)b(-.12+t*(1.51-.093*j),1.04+.115*j,0,.22,.123,1.48,covered?c:glass)
   b(.87,1.04,t*.88,.21,.14,.18,c)
   b(-.42,.86,t*.853,.19,.042,.038,wall)
   b(0,.382,t*.83,3.84,.097,.06,iron)
   b(t*2.062,.52,0,.113,.119,1.68,iron)
   b(t*2.091,.703,0,.055,.14,.43,blue)
   if(hatch){
    b(.22,1.56,t*.604,2.92,.052,.071,wall)
    b(1.688,1.226,t*.737,.102,.449,.094,c)
    b(1.13,1.23,t*.768,.092,.419,.059,iron)
    b(.69,.86,t*.853,.19,.042,.038,wall)
   }
   if(x>180&&x<318)b(t*2.32,.035,0,.065,.019,1.85,chalk)
  }
  if(hatch){
   b(1.48,1.207,0,.461,.419,1.48,glass)
   b(1.45,1.46,0,.672,.159,1.505,c)
   b(1.733,1.082,0,.048,.036,.65,tar)
  }
  for(let t of both){
   b(t*1.89,.88,0,.45,.19,1.61,c,1.11)
   b(0,1.21,t*.78,.101,.53,.07,c)
   for(let u of both)b(t*2.09,.71,u*.59,.05,.18,.4,covered?c:t>0?red:chalk)
  }
 }
 for(let [j,x] of [72,79,86,93,106,126,133,201,220,225,230,235,240,256].entries())
  car(x,x===201?blue:[iron,chalk,red,wall,tar][j%5],x===201||x===230)
 car(321.85,paint('8c2926'),false,null,true)
 car(326.86,iron)
 car(331.92,wall)
 for(let j=0;j<7;j++)car(188.55,[iron,wall,chalk][j%3],false,6+j*5.33)
 group('festoon',222,1,0)
 b(0,5.68,0,.048,.05,11.22,iron)
 for(let z of [-5.35,5.35])b(0,2.84,z,.11,5.68,.11,iron)
 for(let z of [-3.85,-2.42,-.89,.89,2.42,3.85]){
  for(let j=0;j<(Math.abs(z)<1?3:5);j++){
   const y=5.46-j*.398
   b(0,y,z,.38,.286,.38,13)
   b(0,y,z,.29,.39,.29,red,1.21)
   b(0,y-.207,z,.105,.11,.105,24)
   b(0,y,z,.426,.158,.29,13,1.1)
  }
 }
 for(let j=0;j<6;j++){
  const x=8+j*1.13
  for(let i=0;i<6;i++)b(x,.09+i*.099,-2,.31-i*.04,.1,.31-i*.04,i%2?butter:iron)
 }
 for(let x of [72,85,104,135,206,220,228,251,258]){
  const s=x>200?1.29:1.08
  const [z,yawDeg]=axis(x)
  scene.instances.push({instanceId:'tree'+x,assetId:'prop-ginkgo',position:[x,0,z+4.25],yawDeg,scale:s})
 }
 middle()
}
