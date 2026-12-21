// West to east, in scene metres. Only the frontages already in the catalogue
// are anchors. Intervening widths and setbacks are illustrative.
export function west(data,plate,kit,rand){
 const {models,scene,places,colors}=data
 const paint=c=>colors.push('#'+c)-1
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
  if(!plate)wing(-27.66,-18,4,true)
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
   if(!plate)rail(t<0?-27:5,t<0?-5:14)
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
   model[1]=model[1].filter(p=>p.componentId!=='lattice')
   for(let x of [-7.81,-5.98,-4.11,3.22])windowBay(x,2.1,.186,1.19,.79,iron,6)
   cage(2.42,2.24,.35)
  }
 }
 if(plate)return
 // Suppress generic infill in the replacement strips, leaving all POI keys intact.
 const axis=x=>{
  const pts=scene.centerline
  const i=pts.findIndex(p=>p[0]>x)
  const [a,z]=pts[i-1],[c,v]=pts[i]
  return [z+(v-z)*(x-a)/(c-a),Math.atan2(z-v,c-a)*180/Math.PI]
 }
 scene.instances=scene.instances.filter(i=>{
  if(!i.position)return true
  const [x,,z]=i.position
  if(x<44||x>270)return true
  const dz=z-axis(x)[0]
  if(!/^(lane-|prop-(boundary|garden|lamp|locust|ginkgo))/.test(i.assetId))return true
  if(dz<0)return !(dz>-9&&((x>=53&&x<=205)||(x>=224&&x<=241)))
  return !(dz>3&&((x>=62&&x<=143&&dz<22)||(x>=197&&x<=260&&dz<21)))
 })
 function group(id,x,s=-1,offset=6){
  const [z,angle]=axis(x)
  model=models[id]=[[],[]]
  scene.instances.push({instanceId:id,assetId:id,position:[x,0,z+s*offset],scale:1,yawDeg:angle+(s>0?180:0)})
 }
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
 b(0,1.52,-.36,3.5,3.04,.22,iron)
 for(let t of both)b(1.58*t,1.6,0,.21,3.2,.31,red)
 roof(-1.73,1.82,3.31,true)
 group('shops',192.45)
 masonry(-12,1.6,3.21);roof(-12,1.6,3.29)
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
 masonry(1.6,12.38,3.62);roof(1.6,12.38,3.71)
 b(7,.68,.074,10.81,.14,.11,chalk)
 for(let x of [3,5.5,8.1,10.7]){
  windowBay(x,2.51,.11,1.3,.66,iron)
  if(x<8)cage(x+1,2.72,.29)
  planter(x,.58)
 }
 group('palace',102.5,1)
 const dark=iron
 b(0,5.37,-8.21,79.98,10.74,9,cream)
 for(let j=0;j<12;j++)b(0,10.8+j*.224,-8.21,80-j*.17,.25,9.5-j*.209,dark)
 for(let y of [.42,7.59,10.51,10.83])b(0,y,-3.61,80,.19,.52,chalk)
 run(-39,39,3,(x,j)=>{
  const curtain=Math.abs(x)>8&&Math.abs(x)<27
  b(x,5.27,-3.53,2.92,10.21,.46,cream,.97+.04*Math.cos(j))
  for(let y of [1.83,5.46,9.11])windowBay(x,y,-3.23,curtain&&y<7?2.82:1.37,y>7?1.85:3.46,dark,2)
  b(x-1.41,4,-3.07,.31,7.5,.6,chalk)
  if(curtain)for(let i=-3;i<=3;i++)b(x+i*.4,7.51,-2.89,.093,.19,1.42,dark)
  b(x,11.72,-3.76,1.51,1.78,1.66,cream)
  windowBay(x,11.72,-2.91,1.12,1.28,dark,2)
  for(let i=0;i<4;i++)b(x,12.62+i*.103,-3.66,1.83-i*.39,.11,1.95,chalk)
  if(Math.abs(x)>5.1){
   b(x,.53,-.67,3.01,1.06,1.38,cream)
   b(x,1.08,-.67,3.02,.14,1.51,chalk)
   run(x-1.5,x+1.5,.37,u=>b(u,1.41,-.76,.41,.55+rand()*.39,.88,green,.81+rand()*.4))
  }
 })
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
 group('north-row',232.5)
 masonry(-9.56,9.56,3.18);roof(-9.56,9.56,3.26)
 for(let x of [-8,-5,-2,2,5,8]){
  windowBay(x,2.12,.15,1.38,.81,wood)
  cage(x+1,2.34,.31)
  if(x<4)planter(x,.62)
 }
 b(0,1.25,.13,1.61,2.5,.18,red)
 for(let t of both)part('lantern',t*.91,2.5,.52,.66)
 group('south-row',226.5,1,5.04)
 b(13,1.84,-1.8,36,3.68,3.61,wall)
 b(13,.33,.01,36,.65,.13,2);roof(-5,31,3.74)
 for(let x of [1,6,12,23,28])cage(x,2.51)
 windowBay(16,1.38,.097,4.2,2.76,2,22)
 for(let x of [21,24,27])planter(x,.6)
 masonry(-19,-5,2.78);roof(-19,-5,2.89)
 run(-19,-5,1.77,(x,j,d)=>{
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
 masonry(-31,-24,3.2);roof(-31,-24,3.25)
 for(let s of both){
  group('flats'+s,s>0?229:237,s,12)
  const width=s>0?60:25
  b(0,7.52,-3.61,width,15,7.22,s>0?wood:brick)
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
 function car(x,c,covered=false){
  group('auto'+x,x,1,x<180?3.04:2.32)
  for(let t of both)for(let u of both){
   b(t*1.29,.34,u*.761,.61,.61,.226,tar)
   b(t*1.29,.34,u*.885,.35,.35,.05,2)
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
   if(x>180)b(t*2.32,.035,0,.065,.019,1.85,chalk)
  }
  for(let t of both){
   b(t*1.89,.88,0,.45,.19,1.61,c,1.11)
   b(0,1.21,t*.78,.101,.53,.07,c)
   for(let u of both)b(t*2.09,.71,u*.59,.05,.18,.4,covered?c:t>0?red:chalk)
  }
 }
 for(let [j,x] of [69,76,83,91,114,122,133,201,220,225,230,235,240,256].entries())
  car(x,x===201?blue:[iron,chalk,red,wall,tar][j%5],x===201||x===230)
 group('festoon',214,1,0)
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
  const x=j*1.13
  for(let i=0;i<6;i++)b(x,.09+i*.099,-2,.31-i*.04,.1,.31-i*.04,i%2?butter:iron)
 }
 for(let x of [64,85,117,135,206,220,228,251,258]){
  const s=x>200?1.29:1.08
  const [z,yawDeg]=axis(x)
  scene.instances.push({instanceId:'tree'+x,assetId:'prop-ginkgo',position:[x,0,z+4.25],yawDeg,scale:s})
 }
}
