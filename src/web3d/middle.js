import {westOfDorm} from './dormWest.js'
import {dormitory,hotelX,courtOffset} from './dormitory.js'
// FUNC-VOXEL-01. Viewer coordinates: +x is right when facing a facade.
// At the museum +x therefore points WEST. Only the street skin is replaced.
export function middleStreet({scene,plate,axis,b,part,paint,brickTone,sign,run,masonry,roof,windowBay,cage,planter,select,create,bike}){
 if(plate&&![22,24,41].includes(plate))return
 const [cream,red,wine,jade,blue,gold,wood,dark,iron,glass,ash,white,rose,leaf]=
 'eee8d9 b73321 722524 20634f 23528b edbc63 996038 261f21 424b56 324953 929da6 f6edd6 c8564b 69783d'.split(' ').map(paint)
 const sides=[-1,1],door=.79,stepHalf=2.12,porchHalf=4.8
 function cut(n,limit){
  const model=select(n)
  model[0]=model[0].flatMap(v=>{
   const back=v[2]-v[5]/2,end=Math.min(limit,v[2]+v[5]/2)
   if(v.wing||end<=back)return []
   v[2]=(back+end)/2;v[5]=end-back
   return [v]
  })
  model[1]=model[1].filter(c=>c.position[2]<limit)
 }
 function lattice(x,y,z,w,h,m){
  for(const t of sides){
   b(x+t*w/2,y,z,.048,h,.052,m)
   b(x,y+t*h/2,z,w+.04,.046,.052,m)
   b(x+t*w*.31,y,z,.028,h,.044,m)
   b(x,y+t*h*.32,z,w*.62,.03,.044,m)
   b(x+t*w*.13,y,z,.025,h*.64,.04,m)
   b(x+t*w*.4,y,z,w*.18,.03,.04,m)
  }
 }
 function lantern(x,y,z,k){
  part('lantern',x,y,z,k)
  b(x,y+.17,z,.024,.34,.024,dark)
 }
 function eaves(a,c,y,trim,tip){
  roof(a,c,y)
  b((a+c)/2,y-.14,.33,c-a,.21,.15,trim)
  run(a,c,.185,(u,j)=>{
   b(u,y-.27,.06,.094,.103,.78,trim,.73)
   b(u,y-.27,.46,.093,.098,.042,tip,j%2?.93:1.09)
  })
 }
 function museum(){
  cut(24,-4.56)
  const x=door
  for(const t of sides){
   const edge=x+t*1.64
   const a=t<0?-6.7:edge,c=t<0?edge:9.45
   masonry(a,c,3.8,0,0,4.56)
   if(t>0)roof(a,c,3.88)
   else for(let i=0;i<3;i++)b((a+c)/2,3.7+i*.11,-.15,c-a,.105,.51+i*.083,2)
   const p=x+t*1.89
   b(p,2.21,.18,.52,4.42,.58,0)
   for(let i=0;i<5;i++)b(p,3.78+i*.116,.26,.54+i*.024,.114,.58+i*.08,i%2?2:0)
   b(x+t*1.56,2.23,.34,.115,3.55,.17,wood)
   for(let j=0;j<5;j++)b(x+t*(1.48-j*.06),3.26+j*.072,.414,.18+j*.115,.075,.16,wood,1.06)
   for(let j=0;j<2;j++)b(x+t*1.14,1.67+j*.181,-1.023,.851,.035,.04,14)
   b(x+t*1.14,1.64,-1.19,.97,2.37,.22,14)
   for(let j=0;j<4;j++)b(x+t*(.78+j*.24),1.64,-1.062,.233,2.36,.05,wood,.75+j%2*.08)
   part('drum',x+t*.91,.46,-.73,.55)
   lantern(x+t*1.22,3.13,.05,.79)
   b(x+t*1.22,3.51,.05,.035,.25,.035,dark)
   b(x+t*1.22,3.6,.25,.045,.07,.46,wood)
   const u=x+t*2.78
   cage(u,2.33,.25)
   lattice(u,2.33,.524,.99,.87,ash)
   for(let j=0;j<4;j++)b(u+t*(.23+j*.09),.985,.13,.063,1.97,.072,ash)
   planter(u,.92,.94)
   for(let i=0;i<3;i++)b(x+t*(stepHalf-.14),.096+i*.15,1.41-i*.32,.28,.192+i*.3,.32,1)
  }
  b(x,.23,-1.91,3.32,.46,5.32,10)
  for(let i=0;i<3;i++)b(x,.075+i*.075,1.41-i*.32,3.68,.15+i*.15,.32,10)
  for(let j=0;j<3;j++)b(x,.075+j*.075,-5.31+j*.3,3.25,.15+j*.15,.3,10)
  b(x,.51,-1.18,1.38,.12,.21,14)
  b(x,4.37,-1.94,4.32,.2,4.23,14)
  b(x,3.51,-2.26,3.32,1.72,4.6,14)
  for(let i=0;i<4;i++)b(x,3.71+i*.163,.42,3.12,.157,.16,wood,1.1-i*.08)
  lattice(x,2.74,-1.03,1.33,.29,wood)
  b(x,3.19,.075,2.12,.644,.12,14)
  b(x,3.19,.19,2.12,.644,.14,dark)
  sign('史家胡同博物馆',x+.07,3.19,.281,1.99,.44,gold)
  b(x-1.89,2.76,.51,.45,.33,.064,gold)
  sign('史家胡同',x-1.87,2.827,.56,.41,.12,dark)
  sign('24',x-1.87,2.688,.56,.31,.19,dark)
  b(x+1.89,2.1,.51,.34,.22,.06,gold)
  b(x-3.78,2.34,.21,.88,.91,.39,iron)
  b(x-3.78,2.34,.41,.022,.87,.021,dark)
  cage(x-4.82,2.3,.23)
  windowBay(x+4.12,2.73,.11,1.13,.74,14)
  eaves(x-2.34,x+2.34,4.53,wood,gold)
 }
 function studio(){
  const model=select(22)
  model[0]=[];model[1]=[]
  masonry(-5,3.88,4.04,ash,0,4)
  eaves(-5,3.88,4.11,wine,14)
  b(4.44,3.23,-2.02,1.12,.68,3.96,ash)
  b(4.44,1.46,-2.38,1.12,2.92,3.24,2)
  b(4.44,1.21,-.73,.89,2.42,.09,dark)
  b(4.44,2.68,-.31,1.14,.13,1.11,4)
  b(-.56,.06,.98,8.88,.12,2.03,leaf,.8)
  for(const t of sides){
   const x=-.56+t*2.15
   b(x,3.18,.093,3.91,.89,.17,cream)
   b(x,3.18,.19,3.76,.76,.04,wine)
   sign(t>0?'史家胡同文创社':'朝阳门文创中心',x+.14,3.18,.23,3.49,.61,white)
   const u=x+.88
   b(u,1.43,.131,1.81,2.62,.14,wine)
   for(const k of sides){
    b(u+k*.42,1.36,.223,.74,2.14,.068,t>0?glass:14)
    lattice(u+k*.42,1.42,.27,.68,1.98,wine)
   }
   lattice(u,2.57,.24,1.66,.23,red)
   // Painted poster panels. No photographic textures or copied QR codes.
   const a=x-.93
   b(a,1.81,.122,1.68,1.82,.124,t>0?ash:cream)
   if(t>0){
    b(a+.31,2.39,.2,.3,.31,.04,rose)
    for(let j=0;j<8;j++){
     const h=.22+.087*(j*5%6)
     b(a-.67+j*.19,1.29+h/2,.204,.18,h,.036,[wine,blue,wood,white][j%4])
     b(a-.67+j*.19,1.29+h,.226,.198,.07,.033,iron)
    }
    b(a,1.09,.2,1.67,.35,.04,wine)
    for(let j=0;j<5;j++){
     const u=a-.61+j*.264
     b(u,1.43,.24,.176,.29,.025,[blue,cream,rose,wood,jade][j])
     b(u,1.65,.24,.127,.133,.025,cream)
     b(u,1.73,.24,.148,.066,.025,dark)
    }
    b(u-.91,1.25,.69,.094,2.26,1.03,wine)
   }else for(let j=0;j<8;j++)for(let i=0;i<9;i++)
    b(a-.72+i*.18,1.06+j*.21,.202,.161,.18,.04,[ash,wood,rose,glass,white][(i*7+j*j)%5])
   for(let k of sides)b(a+k*.65,.33,.58,.063,.42,.44,iron)
   for(let j=0;j<3;j++)b(a,.56+j*.15,j?.33:.58,1.67,.107,j?.09:.58,wood,1.25)
  }
  if(!plate){
   // Project the shop onto the east end of the short equipment wall.
   const [x,,z]=scene.frontages['yard-24'],r=axis(x)[1]*Math.PI/180
   scene.frontages['yard-22']=[x+11.7*Math.cos(r),0,z-11.7*Math.sin(r)]
  }
 }
 if(!plate||plate===24)museum()
 if(!plate||plate===22)studio()
 function paintedBeam(x,flowers){
  // Stepped half-round cartouches, ink hills at either end, blossoms in the middle.
  for(let j=-10;j<=10;j++){
   const h=.19+.36*Math.sqrt(1-(j/10)**2),u=x+j*.053
   b(u,3.91-h/2,.33,.054,h,.035,white)
   for(let k=0;k<3;k++)b(u,3.91-h+.035*k,.357,.054,.036,.028,[jade,cream,wine][k])
   if(Math.abs(j)<9){
    const y=3.62+.054*Math.sin(j*.8)+.035*Math.cos(j*1.5)
    b(u,y,.368,.054,.086,.02,flowers?jade:iron)
    if(!flowers)b(u,y+.083,.369,.054,.081,.021,ash)
   }
  }
  if(flowers)for(let j=-1;j<=1;j++){
   const u=x+j*.23,y=3.69+.062*j
   b(u,y,.39,.183,.09,.028,rose)
   b(u,y,.391,.091,.167,.028,rose)
   b(u,y,.41,.051,.053,.02,gold)
  }
 }
 // South frontage in the supplied eastbound panoramas. Local +X points west.
 function oppositeHotel(){
  create('south-inn',355,1)
  const tile=brickTone('d4d7d5'),black=paint('272631'),brown=brickTone('987d70'),yellow=paint('ffcf23')
  const sky=paint('779ca5'),curtain=paint('95aca4'),brass=paint('bd995c')
  function glazing(x,y,z,w,h,j){
   // Recessed dark reveal, reflected sky, offset curtain and projecting sill.
   b(x,y,z,w+.16,h+.17,.12,iron,.76)
   b(x,y,z+.07,w,h,.05,sky,.72+(j%5)*.08)
   b(x,y+h*.32,z+.1,w,.28*h,.015,sky,1.13)
   if(j%3)b(x+(j%2?1:-1)*w*.34,y,z+.11,w*.28,h,.02,curtain)
   for(const k of [-.5,-.12,.5])b(x+w*k,y,z+.13,.046,h,.052,cream)
   b(x,y-h/2,z+.11,w+.21,.09,.27,1)
   b(x,y+h/2,z+.08,w+.18,.07,.21,ash)
  }
  // Jointed granite screen with a recessed bronze band.
  b(12.35,2.03,-.57,12.3,4.06,1.06,iron)
  for(let i=1;i<7;i++)run(6.2,18.5,1.54,(x,j,d)=>
   b(x,.29+i*.58,-.024,d-.018,.569,.102,ash,(i%2?.87:.99)+.012*((i+3*j)%5)))
  for(const x of [6.55,17.98]){
   b(x,2.07,.04,.72,4.14,.37,ash,.94)
   b(x,.39,.08,.8,.78,.39,2)
   b(x,4.13,.04,.85,.12,.48,1)
  }
  b(12.35,4.07,0,12.4,.095,.29,1)
  b(12.35,.68,.08,12.4,.09,.23,ash)
  b(12.35,3.68,.144,12.34,.13,.024,dark)
  // Low planting stays inside the pavement edge.
  for(const x of [8.42,15.97]){
   b(x,.21,.48,2.46,.42,.56,wood)
   for(const y of [.08,.41])b(x,y,.48,2.55,.073,.62,iron)
   run(-1.19,1.19,.17,(u,j,d)=>{
    b(x+u,.24,.773,d-.013,.28,.038,wood,.84+.056*(j%4))
    for(const t of sides)b(x+u,.54+.054*Math.sin(j*4+t),.48+t*.139,.21,.24,.29,leaf,.82+.09*((j+t+4)%5))
   })
  }
  b(12.35,.32,.05,12.4,.64,.16,2)
  b(-1,.034,-3.7,18,.068,7.4,10)
  for(const [u,w,h,n] of [[3,15,12,7],[-12,14,9,5]]){
   b(u,h/2,-10.1,w,h,5.6,tile)
   b(u,h,-10.1,w+.24,.35,5.85,ash)
   b(u,h-.24,-7.23,w+.18,.14,.26,iron)
   b(u,h+.21,-7.2,w+.31,.11,.34,1)
   for(const t of sides)b(u+t*(w/2-.15),h/2,-7.22,.12,h,.14,ash)
   run(u-w/2,u+w/2,w/n,(x,j,d)=>{
    for(let y=1.55;y<h;y+=2.87){
     glazing(x,y,-7.26,1.42,1.39,j+Math.floor(y))
     if(n===7&&j&&y>2)for(let k=-2;k<=2;k++)
      b(x-d/2,y-1.41+k*.063,-7.26,.32-.11*Math.abs(k),.065,.07,dark)
     if(n===5&&j%2)part('cooler',x,y-.94,-7.01,.66)
    }
   })
  }
  part('ginkgo',-5.94,0,-4.73,1.09)
  for(let j=0;j<6;j++)b(3,.08+j*.15,-4.37-j*.25,4,.16+j*.3,.27,1)
  b(3,.45,-6.55,4,.9,1.5,2)
  b(3,1.93,-7.14,3.12,2.8,.24,wine)
  for(const t of sides){
   b(3+t*.68,2.08,-6.99,1.24,2.26,.1,glass)
   b(3+t*.16,1.97,-6.91,.046,.67,.076,brass)
   b(3+t*1.78,.57,-5.51,.49,1.14,.5,2)
   b(3+t*2.88,3.08,-4.34,2.54,.22,.21,wine)
   for(let i=0;i<17;i++){
    const dx=1.37+i*.18,y=3.91-i*.052
    b(3+t*dx,y,-5.88,.105,.12,3.69,jade,.92)
    b(3+t*dx,y-.14,-4.08,.119,.12,.13,jade,.64)
   }
   b(3+t*1.78,2,-5.51,.33,3.98,.33,red)
   b(3+t*3.79,1.55,-5.63,.16,3.1,.16,jade)
   for(let j=0;j<12;j++)b(3+t*(j+.5)*.36,4.19-j*.098,-5.9,.4,.19,3.43,jade,.78)
  }
  b(3,4,-4.11,4.4,1.27,.23,black)
  b(3,4,-3.98,4.25,1.13,.05,yellow)
  for(const [j,ch] of [...'速8酒店'].entries())sign(ch,1.5+j,4,-3.94,.99,1.08,j===1?black:red)
  // Two arched iron gates, globe lamps and the connecting fence.
  for(const x of [3,-8]){
   for(const t of sides){
    b(x+t*2.42,1,0,.49,2,.53,dark)
    b(x+t*2.42,.17,0,.6,.34,.63,iron)
    b(x+t*2.42,1.89,0,.55,.062,.57,brass)
    b(x+t*.07,1.15,.05,.075,2.27,.1,iron)
    b(x+t*.16,1.09,.142,.061,.25,.07,brass)
    for(let j=0;j<3;j++)lattice(x+t*.37,.61+j*.44,.06,.42,.38,iron)
    b(x+t*2.42,2.03,0,.59,.1,.61,iron)
    b(x+t*2.42,2.31,0,.38,.4,.38,white)
    b(x+t*2.42,2.31,0,.48,.26,.48,white)
   }
   run(-2.2,2.2,.14,(u,j,d)=>{
    const h=1.69+.6*Math.cos(u*.72)**2
    b(x+u,h/2+.1,0,.037,h-.2,.06,black)
    for(const y of [h,h-.23,.32])b(x+u,y,0,d+.01,.07,.08,black)
   })
  }
  for(const [a,c] of [[-5.4,.4],[5.6,6.2]]){
   run(a,c,.15,x=>b(x,.85,0,.038,1.7,.05,black))
   for(const y of [.2,1.68])b((a+c)/2,y,0,c-a,.08,.08,black)
  }
  b(-2.5,1.23,-2,5.3,2.46,2.71,1)
  run(-5.12,.12,.28,x=>b(x,1.21,-.631,.046,2.4,.058,ash))
  b(-2.5,2.51,-2,5.59,.14,2.95,2)
  // Low tiled wall with a stone plinth and barred windows.
  b(-17.08,1.87,-2,12.88,3.74,4,brown)
  b(-17.08,.31,.015,12.88,.62,.11,1)
  for(const y of [3.76,4.14])b(-17.08,y,0,12.88,.055,.07,black)
  run(-23.52,-10.64,.31,x=>b(x,3.95,0,.036,.39,.05,black))
  run(-23.4,-10.8,2.52,(x,j)=>{
   glazing(x,1.84,.05,1.55,1.68,j)
   if(j===4)lattice(x,1.83,.32,1.72,1.99,iron)
   for(let k=-4;k<=4;k++)b(x+k*.18,j===4?1.83:1.37,.25,.033,j===4?2.02:.59,.05,black)
   for(const y of [1.08,1.65])b(x,y,.25,1.51,.045,.056,black)
  })
 }
 function seniors(cx){
  create('north-porch',cx)
  const left=390.5-cx,right=415-cx
  for(const t of sides){
   const a=t<0?left:porchHalf,c=t<0?-porchHalf:right,w=c-a
   b((a+c)/2,1.81,-1.83,w,3.62,3.66,cream)
   b((a+c)/2,.49,.023,w,.98,.07,iron)
   eaves(a,c,3.78,red,jade)
   run(a+.17,c-.17,1.59,u=>{
    b(u,2.44,.074,1.14,1.12,.11,ash)
    windowBay(u,2.44,.138,.87,.85,wine,2)
    lattice(u,2.44,.28,.73,.73,jade)
   })
   b(t*4.62,2.13,-.62,.36,4.26,1.91,cream)
   b(t*4.62,.5,-.59,.37,1,1.92,iron)
   b(t*3,.18,-.43,3.6,.36,2.14,10)
   b(t*3,.093,.78,3.6,.186,.28,1)
   for(let i=0;i<5;i++)b(t*(1.51+i*.73),.36,-.44,.013,.01,2.12,2)
   const x=t*2.93
   b(x,1.98,-1.393,2.45,1.62,.137,wine)
   for(let j=-1;j<=1;j++){
    const u=x+.761*j
    b(u,1.98,-1.3,.678,1.42,.06,glass)
    lattice(u,1.98,-1.246,.599,1.29,jade)
   }
   for(let y of [1.84,2.28])b(t*1.445,y,-1.38,.34,.31,.111,wood,1.25)
   b(t*.61,1.4,-1.37,1.205,2.7,.17,red,.83)
   for(let j=0;j<3;j++)b(t*(.21+j*.39),1.4,-1.274,.018,2.63,.034,wine)
   b(t*.128,1.25,-1.24,.092,.103,.082,gold)
   for(let j=0;j<5;j++)b(t*(.06+j*.105),.45-j*.067,-1.242,.104,.79-j*.134,.048,dark)
   lantern(x,2.81,.123,.89)
  }
  b(0,2.06,-2.55,9.6,4.12,2.16,cream)
  b(0,.595,-1.46,8.91,1.19,.095,iron)
  b(0,.032,-.43,2.4,.064,2.14,10)
  b(0,3.66,.116,8.9,.65,.403,wine)
  b(0,4.04,-.58,9.15,.22,1.86,14)
  for(let j=-1;j<=1;j++){
   const x=j*2.88
   paintedBeam(x,j===0)
   for(let k=0;k<4;k++)b(x,2.99+k*.093,.12,2.88,.033,.068,k?jade:wine)
   for(let k=-2;k<=2;k++)b(x+k*.51,3.15,.139,.035,.363,.061,jade)
  }
  for(const x of [-4.32,-1.44,1.44,4.32]){
   b(x,1.89,.113,.275,3.06,.279,red)
   b(x,1.89,.113,.223,3.06,.33,red)
   b(x,3.646,.3,.48,.64,.21,blue)
   for(const t of sides){
    b(x+t*.17,3.64,.426,.067,.61,.047,jade)
    for(let j=0;j<6;j++)b(x+t*.101,3.39+j*.1,.432,.034,.039,.042,gold)
   }
   lattice(x,3.68,.435,.167,.31,gold)
  }
  eaves(-4.91,4.91,4.21,red,jade)
  // Raise the fork above the tiles and keep the trunk by the east pier.
  b(5.89,.435,1.62,.445,.87,.445,31)
  planter(3.36,1.35)
  planter(-3.51,1.37)
  b(-5.64,1.97,1.72,.08,3.94,.08,iron)
  b(-5.64,3.92,1.72,.96,.07,.08,iron)
  for(let j=0;j<5;j++)part('lantern',-5.64,3.9-j*.51,1.86,.48)
  part('locust',-7.84,0,1.69,.98)
  create('porch-tree',cx)
  part('locust',5.89,.86,1.62,1.06)
 }
 // A shallow voxel painting, kept flush with the blue-grey boards.
 function mural(x){
  const mist=paint('99abc6'),skin=paint('edb28a'),ochre=paint('cb802a')
  b(x,1.24,.093,3.24,2.48,.095,iron)
  for(let i=0;i<16;i++){
   const u=x-1.5+i*.2
   b(u,1.22,.146,.197,2.44,.035,mist,.92+.018*(i*7%6))
   b(u,1.47+.16*(i%4),.166,.014,.74,.009,ash)
  }
  for(let y of [.84,2.36])b(x,y,.169,3.21,.076,.017,ash)
  b(x,1.22,.176,.023,2.44,.016,iron)
  for(const t of sides){
   b(x+t*.081,1.2,.18,.047,.13,.019,iron)
   for(let j=0;j<4;j++)b(x+t*1.52,.56+j*.49,.18,.141,.038,.016,2)
  }
  for(let j=0;j<36;j++)b(x-1.49+(j*47%31)*.098,.21+(j*19%22)*.088,.174,.018,.042+j%5*.027,.008,2,.97)
  const stamps=[dark,skin,blue,ochre,white,iron]
  function pixels(u,y,k,rows){
   rows.forEach((line,j)=>[...line].forEach((v,i)=>{
    if(v!=='.')b(x+u+i*k,y-j*k,.184,k,k,.012,stamps[+v])
   }))
  }
  pixels(-1.28,1.38,.034,[
   '...00.0','..000000','..0000000','..1001100','..1111111','..1011011',
   '..1111111','...11111','11..11122','112222222'])
  pixels(-1.02,1.05,.043,[
   '..00000','..000000','.1100000','.1111000','..1111033','..51133333',
   '.33.3333333','.3333333333','..333333333','...53333333','....5333333',
   '....2222222','...22222222','..2222..222','..222...222','...222...222',
   '....222..222','.....222..222','......22...222','....4444....22','..........4444'])
  // Only the legible lower characters of the right column are transcribed.
  for(let j=0;j<6;j++)b(x+1.076+.023*Math.sin(j*3),1.99-j*.054,.19,.049+.041*(j%2),.021,.014,14)
  for(const [i,line] of ['  长别日','追忆少年时'].entries()){
   for(let j=0;j<line.length;j++)if(i||j>=2)sign(line[j],x+1.08-i*.214,1.96-j*.179-i*.1,.197,.154,.171,14)
  }
 }
 function courtyard33(){
  create('north-mural',418.8)
  masonry(-3.8,-1.51,3.42,0,0,3.7)
  masonry(1.51,7.7,3.42,0,0,3.7)
  for(const [a,c] of [[-3.8,-1.51],[1.51,7.7]])roof(a,c,3.5)
  b(0,.045,-1.65,3.04,.09,3.77,10)
  b(0,1.69,-2.51,3.04,3.38,2.08,14)
  for(const t of sides){
   b(t*.73,1.59,-1.396,1.448,3,.15,wine)
   b(t*.09,1.39,-1.28,.099,.104,.091,gold)
   b(t*1.52,1.93,.071,.38,3.86,.51,2)
   b(t*1.31,1.72,.064,.13,3.44,.21,14)
   for(let j=0;j<5;j++)b(t*1.52,3.29+j*.12,.17,.41+j*.041,.108,.41+j*.123,0)
   part('drum',t*1.088,.09,-1,.51)
   lantern(t*.67,3.21,-.18,.83)
  }
  for(let j=0;j<6;j++)b(0,.37+j*.1,-1.309,[.37,.45,.35,.19,.26,.13][j],.102,.034,wood,1.32)
  b(0,1.56,-1.284,.02,2.95,.02,dark)
  b(1.98,1.29,.24,.044,2.58,.056,iron)
  for(let j=0;j<8;j++)b(1.98+j*.037,2.54+j*.038,.24,.063,.063,.057,iron)
  b(0,3.61,-1.66,3.02,.65,3.86,14)
  eaves(-1.95,1.95,3.99,14,wood)
  b(1.52,1.91,.36,.34,.32,.07,cream)
  cage(-2.37,2.33,.3)
  cage(5.94,2.38,.31)
  b(2.25,2.9,.186,.61,.63,.28,iron)
  mural(3.43)
 }
 function hotel(){
  cut(41,-4.59)
  const brown=brickTone('70544a'),cap=paint('702e29')
  if(!plate){
   // Keep the existing courtyard intact and clear of the dorm's east gable.
   const rear=select(41)
   for(const v of rear[0])v[0]+=courtOffset
   for(const v of rear[1])v.position[0]+=courtOffset
   const [z,angle]=axis(hotelX)
   scene.frontages['yard-41']=[hotelX,0,z-6.09]
   scene.instances.find(i=>i.instanceId==='yard-41').yawDeg=angle
  }
  const oak=paint('633f30'),sand=brickTone('977867'),bronze=paint('382b28')
  function pier(x,z,w,d){
   b(x,1.33,z,w,2.66,d,brown)
   for(let t of sides){
    b(x+t*(w/2-.042),1.33,z+d/2,.084,2.66,.069,oak)
    b(x+t*w/2,1.33,z-d/2+.043,.067,2.66,.086,oak)
   }
   for(let j=0;j<25;j++){
    const y=.053+j*.106
    for(let l=-1;l<=1;l++){
     const span=w/3
     b(x+l*span,y,z+d/2+.011,span-.009,.099,.021,brown,.93+((j+l+3)*5%7)*.033)
    }
    for(let t of sides)run(-d/2,d/2,.24,(u,k,a)=>b(x+t*(w/2+.013),y,z+u,.029,.098,a-.009,brown,.92+(j+k)%4*.054))
   }
   for(let [j,v] of [.07,.16,.26,.33,.21,.1].entries())
    b(x,2.689+j*.081,z,w+v,.084,d+v,j===2?wine:cap,.84+j*.061)
  }
  // Splayed brick return from the forward left post to the recessed leaves.
  const back=-1.23
  pier(-5.65,1.02,.55,.56)
  pier(-1.965,-.94,.65,.72)
  pier(1.99,-.71,.71,1.33)
  run(-5.64,-1.97,.162,(u,j,d)=>{
   const z=1.02-(u+5.65)*.534
   b(u,1.264,z,d+.003,2.53,.344,brown)
   b(u,2.57,z,d+.003,.149,.422,cap)
   for(let k=0;k<17;k++)b(u,.075+k*.148,z+.18,d-.004,.141,.038,brown,.9+(j+k)%5*.042)
  })
  b(-5.89,1.15,.494,.18,2.3,1.22,2)
  b(-5.89,2.36,.494,.26,.13,1.22,1)
  b(-5.65,1.37,1.331,.26,.155,.041,wood)
  // Forecourt stops behind the existing curb.
  for(let j=0;j<5;j++)run(-5.45,2.35,.76,(u,k,d)=>{
   b(u,.049,-1.016+j*.683,d-.01,.091,.675,ash,.91+(j+k)%3*.022)
  })
  b(.09,.074,back+.03,3.44,.064,.28,2)
  for(const t of sides){
   for(let j=0;j<18;j++){
    const u=(j+.5)/18,x=t*u*1.635
    const h=2.45+.44*(1+Math.cos(Math.PI*u))/2
    b(x,h/2+.054,back,.089,h,.128,oak,.84+j%5*.056)
    b(x,h+.059,back,.094,.048,.16,bronze)
   }
   for(const y of [.56,1.31,2.18]){
    b(t*.819,y,back+.087,1.628,.062,.049,bronze)
    for(let j=0;j<13;j++)b(t*(.062+j*.124),y,back+.122,.031,.032,.027,iron)
   }
   b(t*.027,1.49,back+.097,.041,2.86,.044,bronze)
   b(t*.148,1.135,back+.123,.124,.158,.054,bronze)
   for(let k of sides)b(t*.148+k*.049,1.107,back+.172,.027,.116,.037,iron)
   b(t*.148,1.05,back+.172,.111,.027,.037,iron)
  }
  b(1.99,1.86,.031,.696,.64,.079,wood)
  b(1.99,1.86,.081,.652,.6,.03,cream)
  sign('车辆出入',2.018,2,.119,.619,.22,iron)
  sign('禁止停车',2.018,1.72,.119,.619,.22,iron)
  // The guardroom window wraps around its projecting corner.
  masonry(2.35,6.25,3.04,sand,-.59,4)
  for(let j=0;j<4;j++)b(4.17,3.095+j*.105,-1.73,4.49,.101,5.69,14,1+j*.046)
  b(4.215,.48,.03,1.865,.96,1.352,sand)
  b(4.215,1.978,.048,1.85,2.17,1.275,bronze)
  for(let y of [.96,2.94])b(4.214,y,.086,2.029,.112,1.47,14)
  for(let t of sides){
   const u=4.215+t*.455
   b(u,1.944,.693,.749,1.72,.061,cream,.75)
   for(let j=-1;j<=1;j++)lattice(u,1.944+j*.55,.746,.64,.533,bronze)
   b(4.215+t*.943,1.944,.049,.062,1.72,1.03,cream,.75)
   for(let j=-3;j<=3;j++)b(4.215+t*.989,1.944,.05+j*.148,.046,1.72,.034,bronze)
   for(let j=-1;j<=1;j++)b(4.215+t*.989,1.944+j*.55,.05,.046,.042,1.077,bronze)
   b(4.215+t*.927,.48,.68,.079,.96,.078,oak)
  }
  b(6.18,1.5,-.297,.14,3.0,.65,sand)
  b(7.83,1.43,-.19,3.16,2.86,.41,ash)
  for(let j=0;j<6;j++){
   b(6.6+j*.49,2.53,.026,.31,.101,.034,iron)
   b(6.6+j*.49,2.53,.027,.113,.31,.034,iron)
  }
  for(let x of [6.82,7.69])b(x,1.83,.153,.8,.74,.34,iron)
  for(let j=0;j<3;j++)b(6.51+j*.09,.8,.133,.076,1.6,.088,2)
  planter(-6.68,.6)
  planter(6.99,.65)
 }
 if(!plate||plate===41)hotel()
 if(plate)return
 dormitory({create,b,paint,brickTone,part,run,planter,bike})
 westOfDorm({create,b,paint,part,run,masonry,roof,planter,bike})
 scene.instances=scene.instances.filter(i=>{
  if(!i.position)return true
  const [x,,z]=i.position
  if(x>=337&&x<398&&z>axis(x)[0]&&z<axis(x)[0]+9&&/^(lane-|prop-|boundary)/.test(i.assetId))return false
  return !(x>390&&x<427&&z<axis(x)[0]&&z>axis(x)[0]-8&&/^(lane-|prop-)/.test(i.assetId))
 })
 // Keep the unverified 32 courtyard separate from the photographed sign.
 const [z32,yaw32]=axis(388)
 scene.frontages['yard-32']=[388,0,z32+6.09]
 scene.instances.find(i=>i.instanceId==='yard-32').yawDeg=yaw32+180
 const pending=select(32)
 for(const v of pending[0]){v[2]*=.48;v[5]*=.48}
 for(const c of pending[1])c.position[2]*=.48
 oppositeHotel()
 opposite20()
 // FUNC-VOXEL-01. North frontage across from No.20, +x east.
 // Replace the two stock nine-metre houses only. No inferred address.
 function opposite20(){
  scene.instances=scene.instances.filter(i=>!(i.position&&i.position[2]<0&&
   i.position[2]>-12&&[440,449].includes(i.position[0])&&/^lane-/.test(i.assetId)))
  create('opposite-20',444.5)
  const paintBlue=paint('628ba1'),grey=paint('757677'),rail=paint('414850'),timber=paint('812e24')
  const gate=6.82
  masonry(-9,5,3.12,grey,0,3.98)
  roof(-9,5,3.16)
  // Small tiled hoods and projecting iron window grilles.
  function hood(a,c){
   b((a+c)/2,2.65,.32,c-a,.092,.75,iron)
   run(a,c,.16,u=>b(u,2.71,.33,.094,.067,.79,4))
  }
  function grille(x,w,z){
   windowBay(x,1.69,.13,w,1.43,wood,3)
   run(x-w/2,x+w/2,.14,u=>b(u,1.7,z,.021,1.45,.028,rail))
   for(const y of [.99,1.68,2.41]){
    b(x,y,z,w,.047,.05,rail)
    for(const t of sides)b(x+t*w/2,y,z/2,.046,.05,z,rail)
   }
   for(const t of sides)b(x+t*w/2,1.7,z,.046,1.47,.05,rail)
  }
  grille(-7.83,1.35,.63)
  grille(-5.32,1.42,.4)
  grille(-2.84,1.85,.49)
  grille(1.25,1.12,.27)
  grille(3.68,1.31,.42)
  for(const [a,c] of [[-8.7,-7],[-6.24,-4.25],[-3.98,-.31],[.46,2.04],[2.85,4.66]])hood(a,c)
  run(-6.01,-4.62,.19,u=>b(u,1.23,.33,.16,.45,.06,paintBlue))
  cage(-4.68,2.03,.52)
  for(const y of [.58,2.02]){
   b(4.43,y,.37,.81,.88,.51,rail)
   for(const t of sides)b(4.43,y+t*.49,.44,.99,.064,.76,iron)
   run(3.96,4.9,.11,u=>b(u,y,.81,.026,.96,.03,grey))
   for(let j=-3;j<=3;j++)b(4.43,y+j*.12,.81,.96,.021,.03,grey)
  }
  b(-2.74,3.53,-.53,1.07,.12,.81,iron)
  part('cooler',-2.74,3.88,-.53,.94)
  // Single door under the shared hood, meter boxes and low step.
  const doorX=-1.19
  b(doorX,1.32,.12,1.24,2.59,.14,wine)
  b(doorX,1.22,.21,1.04,2.17,.08,timber)
  b(doorX,1.51,.26,.71,.78,.043,dark)
  lattice(doorX,1.51,.291,.71,.78,wood)
  b(doorX-.41,1.08,.31,.068,.24,.08,gold)
  b(doorX,.086,.36,1.52,.172,.81,ash)
  for(const x of [-.27,.09,8.78])b(x,1.45+x*.08,.17,.28,.46,.24,rail)
  // Recess the double leaves behind the brick piers and painted eaves.
  b(gate,1.72,-2.52,3.64,3.44,2.98,dark)
  for(const t of sides){
   const x=gate+t*.615
   masonry(gate+t*1.53-.29,gate+t*1.53+.29,3.46,grey,.23,4.23)
   b(x,1.47,-.91,1.216,2.84,.17,wine)
   b(x,1.48,-.81,1.09,2.62,.056,timber,.86)
   b(gate+t*.21,1.31,-.74,.146,.146,.091,gold)
   b(gate+t*1.19,1.52,-.76,.13,3.04,.25,wood)
   lantern(gate+t*.93,3.16,.38,.84)
  }
  b(gate,.09,-.32,2.54,.18,1.46,ash)
  b(gate,3.16,-.46,3.01,.51,1.18,wine)
  eaves(4.93,8.71,3.53,wine,jade)
  b(8.82,1.56,-2,.38,3.12,4,ash)
  roof(8.64,9,3.16)
  // Keep the existing street tree at x=449. Twin five-lantern strings.
  const pole=2.94
  b(pole,1.83,2.13,.112,3.66,.112,rail)
  b(pole,3.51,2.13,.78,.08,.11,rail)
  b(pole,3.73,2.13,.39,.22,.28,iron)
  b(pole,3.73,2.28,.32,.156,.036,cream)
  for(const t of sides)for(let j=0;j<5;j++)part('lantern',pole+t*.224,3.44-j*.321,2.13,.49)
  part('locust',.39,0,1.69,.86)
  b(3.81,.45,1.55,.53,.9,.47,rail)
  b(3.81,.915,1.55,.56,.05,.5,ash)
 }
 // Match the actual outside edges at the pavement after both yaw transforms.
 const [mx]=scene.frontages['yard-24'],angle=axis(mx)[1]*Math.PI/180
 const line=mx-(door+stepHalf)*Math.cos(angle)+1.09*Math.sin(-angle)
 seniors(line-porchHalf*Math.cos(angle)+.43*Math.sin(angle))
 courtyard33()
 create('studio-east',425.56,1)
 b(0,1.49,-1.96,3.93,2.98,3.92,ash)
 b(0,.44,.021,3.93,.88,.081,iron)
 roof(-1.965,1.965,3.04)
 for(const u of [-.96,.96])windowBay(u,2.05,.073,.87,.76,iron,2)
}
