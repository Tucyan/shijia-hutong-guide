// FUNC-VOXEL-01. Both origins line up across the street in the westward view.
export function trafficStreet({scene,create,b,paint,part,run,masonry,roof,windowBay,sign,frame,hood,grille,bay,lamps}){
 scene.instances=scene.instances.filter(i=>{
  if(!i.position)return true
  const [x,,z]=i.position
  if(x<=516.5||z< -13||z>3)return true
  return !(x<(z< -4?547.5:552.5)&&/^(lane-|prop-|boundary$)/.test(i.assetId))
 })
 const [wall,slate,black,ivory,cream,blue,navy,red,wine,gold,green,metal,wood]=
 '868481 485260 262d35 ece8d9 e7c9af 7299b2 203e67 b73629 792326 d4a24a 32675f a7a9aa b48a59'.split(' ').map(paint)
 const sides=[-1,1]
 function bench(x,z){
  b(x,.23,z,1.19,.46,.52,wood)
  run(x-.55,x+.55,.14,u=>b(u,.23,z+.27,.018,.42,.025,gold))
  b(x,.49,z,1.24,.09,.56,green)
 }
 function plaque(x,y,text,m,c){
  b(x,y,.33,.32,1.95,.1,m)
  Array.from(text).forEach((ch,j)=>sign(ch,x,y+((text.length-1)/2-j)*.21,.397,.21,.21,c))
 }
 function shutter(x,w,h,z,m){
  b(x,h/2,z,w,h,.12,black)
  run(.04,h,.102,(y,j,d)=>b(x,y,z+.08,w-.12,d-.012,.065,m,j%2?.95:1))
  for(const t of sides)b(x+t*w/2,h/2,z+.14,.13,h,.27,slate)
 }
 const frontageX=540.5
 const frontage=create('traffic-north',frontageX)
 // Exhibition cases below the high windows west of the community entrance.
 masonry(-19.5,-13.6,3.54,metal)
 roof(-19.5,-13.6,3.59)
 for(const x of [-18.83,-16.62,-14.54]){
  bay(x)
  hood(x,1.25,2.83)
 }
 for(const x of [-17.76,-15.56,-13.91])grille(x,2.22,.86,.97)
 for(let j=0;j<5;j++){
  const x=-18.91+j*1.14
  b(x,1.14,.18,1.13,.85,.16,ivory)
  frame(x,1.14,.29,1.11,.84,wood,.052)
  b(x,1.39,.305,.84,.046,.03,red)
  for(const t of sides){
   b(x+t*.23,1.16,.31,.32,.21,.03,(j+t)%3?blue:cream)
   b(x+t*.23,.94,.31,.37,.03,.03,slate)
  }
 }
 for(const x of [-19.2,-16.45,-14.26])b(x,.39,.61,.46,.78,.37,metal)
 bench(-18,1.12)
 bench(-15.36,1.12)
 lamps(-13.99)
 // Deep porch. The paired lanterns hang in front of the recessed leaves.
 masonry(-13.6,-13.13,3.89,wall)
 masonry(-10.87,-10.4,3.89,wall)
 b(-12,1.95,-2.27,2.26,3.9,2.36,black)
 b(-12,.075,-.36,3.24,.15,1.96,wall)
 for(const t of sides){
  b(-12+t*.54,1.47,-1,1.064,2.68,.15,wine)
  frame(-12+t*.13,1.52,-.89,.12,.13,gold,.04)
  b(-12+t*1.08,1.58,-.38,.14,3.16,1.07,red)
  part('lantern',-12+t*.69,2.81,-.32,.91)
  for(let j=0;j<5;j++)b(-12+t*1.36,3.11+j*.15,.13,.46,.125,.41+j*.105,slate)
 }
 b(-12,3.51,-.36,2.34,.73,1.45,wine)
 roof(-13.66,-10.34,3.94,true)
 plaque(-13.36,1.64,'史家社区警务工作室',navy,ivory)
 plaque(-10.64,1.64,'朝阳门街道',gold,wine)
 masonry(-10.4,-9,3.38,metal)
 roof(-10.4,-9,3.43)
 grille(-9.62,2.29)
 b(-9.68,1.05,.14,.7,1.07,.15,navy)
 // Keep the community frontage at its full width, from 516.5 to 527.
 for(const box of frontage[0])box[0]-=4.5
 for(const item of frontage[1])item.position[0]-=4.5
 // User map: footprint about 1.8:1, west wall about one third of a
 // frontage east of the side lane. Illustrative metres, not OSM geometry.
 b(-4.5,5.99,-5,18,11.98,10,cream)
 b(-4.5,11.96,-5,18.18,.23,10.24,ivory)
 b(-4.5,.36,.03,18,.72,.09,slate)
 const hallX=-.48
 const w=1.12, pitch=2
 const columns=Array.from({length:9},(_,i)=>hallX+(i-6)*pitch)
 for(let floor=0;floor<4;floor++){
  const y=1.92+floor*2.88
  for(const x of columns){
   if(!floor&&x===hallX)continue
   windowBay(x,y,.11,w,1.51,ivory,2)
   b(x,y-.26,.23,w,.065,.065,ivory)
   if(floor)grille(x+.38,y-.93,.86,.64)
   else{
    b(x,1.12,.18,w+.09,.08,.32,ivory)
    run(x-w/2,x+w/2,.13,u=>b(u,y,.26,.022,1.47,.03,metal))
    run(1.21,2.63,.19,v=>b(x,v,.26,w,.017,.03,metal))
   }
  }
  for(const z of [-1,-3,-5,-7,-9]){
   b(-13.52,y,z,.09,1.53,1.29,ivory)
   for(const t of sides)b(-13.58,y,z+t*.3,.055,1.38,.55,blue)
  }
 }
 for(const x of [-13.39,-7.48,-3.48,2.38])b(x,5.83,.15,.092,11.66,.12,metal)
 for(const y of [1.72,2.24])b(2.66,y,.18,.27,.43,.23,ivory)
 bench(-11.12,.76)
 lamps(-9.48)
 bench(-6.51,.76)
 bench(-4.69,.76)
 lamps(hallX-3)
 shutter(hallX,w+.12,2.81,.17,metal)
 for(let i=0;i<3;i++)b(hallX,.055+i*.105,.58,w+.45,.11,1.47-i*.36,slate)
 b(hallX,3.05,.62,w+.56,.18,1.46,metal)
 b(hallX,2.93,1.28,w+.46,.11,.12,black)
 plaque(hallX+.93,1.76,'办公大厅',slate,ivory)
 b(hallX-1.04,1.58,.14,.62,1.04,.13,navy)
 sign('接待区',hallX-1.04,1.46,.23,.56,.22,ivory)
 // Recessed blue-grey gate at the eastern end, facing the low red wicket.
 const entrance=5.56
 // Lap the gatepost and the neighbouring west wall under its tiled cap.
 const joinStart=entrance+1.03
 const joinEnd=scene.frontages['yard-11'][0]-frontageX-8.97
 masonry(joinStart,joinEnd,2.76,wall,-.06,1.14)
 const mid=(joinStart+joinEnd)/2
 b(mid,2.81,-.24,joinEnd-joinStart,.16,.77,slate)
 run(joinStart,joinEnd,.15,x=>b(x,2.94,-.24,.102,.12,.84,slate))
 lamps(4.54)
 for(const t of sides){
  b(entrance+t*.46,1.36,-.31,.9,2.72,.17,blue)
  frame(entrance+t*.46,2.17,-.19,.72,.65,slate)
  b(entrance+t*.982,1.56,-.43,.15,3.12,1.33,wall)
  b(entrance+t*.09,1.31,-.19,.055,.18,.07,gold)
 }
 b(entrance,2.96,-.03,2.21,.45,.49,navy)
 sign('交通警察',entrance,2.96,.24,1.68,.32,ivory)
 b(entrance,3.24,-.23,2.26,.13,1.43,slate)
 plaque(6.49,1.23,'东单大队',navy,ivory)
 b(4.53,2.35,1.36,.51,.66,.1,navy)
 b(4.53,2.78,1.36,.49,.22,.1,ivory)
 // South local +x faces west. Leave a 2.5-unit lane after the small red wicket.
 create('traffic-south',540.5,1)
 b(19.74,.081,-3,2.5,.024,10,slate)
 bench(21.85,2.16)
 masonry(5.9,18.5,3.27,wall)
 roof(5.9,18.5,3.32)
 for(let j=0;j<10;j++)b(18.49,3.32+j*.097,-1.83,.18,.13,4.55-j*.433,wall)
 b(18.6,1.75,-1.87,.04,1.76,2.92,metal)
 b(18.64,2.5,-.82,.06,.2,.72,wine)
 b(17.83,1.22,.15,1.03,2.44,.2,black)
 b(17.83,.085,.37,1.32,.17,.72,wall)
 b(16.92,1.49,.13,.66,.94,.09,wine)
 for(const x of [7.54,9.65,12.93,15.63]){
  windowBay(x,2.19,.12,.91,.91,wine,3)
  hood(x,1.13,2.78)
 }

 grille(11.23,2.19,1.1,.96)
 part('cooler',14.36,2.14,.27,.76)
 part('cooler',6.53,2.14,.27,.76)
 // One brown garage west of the painted gate (views 7, 8 and 9).
 masonry(1.88,5.9,3.39,slate,-.36)
 roof(1.88,5.9,3.44)
 shutter(3.89,3.37,2.52,-.22,wood)
 b(3.89,2.96,-.13,4.02,.86,.46,wall)
 for(const x of [2.04,5.74])b(x,1.27,-.13,.31,2.54,.46,wall)
 masonry(-1.88,1.88,3.77,wall,-.58)
 roof(-1.88,1.88,3.82,true)
 for(const t of sides){
  b(t*1.61,1.73,-.14,.54,3.46,1,slate)
  b(t*.663,1.47,-.41,1.31,2.94,.21,wine)
  frame(t*.663,1.46,-.28,1.17,2.72,gold,.031)
  b(t*1.22,3.13,.23,.35,.6,.61,red)
  for(let j=0;j<4;j++)b(t*1.22,2.74+j*.079,.37,.16+j*.05,.08,.33,j%2?navy:gold)
 }
 b(0,3.29,.04,3.72,.53,1.21,navy)
 run(-1.76,1.76,.26,(x,j)=>frame(x,3.28,.67,.18,.19,j%2?gold:green,.036))
 for(let j=0;j<5;j++)b(0,3.12+j*.077,.72,.74-Math.abs(j-2)*.17,.08,.09,j%2?green:gold)
 masonry(-4.35,-1.88,3.34,slate)
 roof(-4.35,-1.88,3.39)
 grille(-2.4,2.17,.89,.97)

 const door=-entrance
 masonry(door-1.21,door+1.21,3.47,wall,-.69)
 roof(door-1.21,door+1.21,3.52,true)
 for(const t of sides){
  b(door+t*.43,1.37,-.53,.84,2.74,.16,wine)
  b(door+t*1.03,1.69,-.27,.35,3.38,.88,slate)
 }
 b(door,3.04,-.1,1.76,.65,.85,wine)
 b(door,.07,-.03,2.45,.14,1.25,wall)
 masonry(-12,door-1.21,3.34,slate)
 roof(-12,door-1.21,3.39)
 grille(-7.57,2.09,1.32,1.23)
 grille(-9.05,2.09,1.22,1.23)
 grille(-10.57,2.14,1.48,1.34)
 for(const x of [-3.14,-3.61,-4.08]){
  b(x,2.12,.23,.45,.79,.31,x===-3.14?red:ivory)
  b(x,1.99,.41,.37,.13,.06,black)
  b(x,1.12,.16,.044,1.25,.07,black)
 }
 // East of No. 11. Local zero is the paired-lantern gate in the panorama.
 scene.instances=scene.instances.filter(({assetId,position})=>{
  if(!position||!/^(lane-|boundary$|prop-)/.test(assetId))return true
  const [x,,z]=position
  return z< -14||z>3||x<(z< -5?566.4:552.5)||x>=597.5
 })
 const plaster=paint('949fab'),jade=paint('27665a')
 function row(a,c,m=plaster){
  b((a+c)/2,1.98,-1.75,c-a,2.76,3.5,m)
  masonry(a,c,.68,slate)
  roof(a,c,3.39)
 }
 function lattice(x){
  windowBay(x,2.03,.07,1.16,1.12,wine,1)
  frame(x,2.03,.19,.94,.91,jade)
  for(const t of sides){
   frame(x+t*.28,2.03,.21,.18,.74,jade)
   b(x,2.03+t*.27,.21,.93,.034,.04,jade)
  }
  hood(x,1.54,2.73)
 }
 // One lacquer throughout the row, independent of exposure in the references.
 function gate(x,open){
  masonry(x-1.82,x+1.82,3.65,black,-2.65)
  roof(x-1.82,x+1.82,3.69,true,wine)
  b(x,3.23,-.83,3.64,.78,2.06,wine)
  b(x,.055,-1,3.64,.11,2.65,wall)
  for(const t of sides){
   const u=x+t*1.54
   b(u,1.65,-1.21,.56,3.3,2.78,wall)
   for(let j=0;j<4;j++)b(u,2.82+j*.13,.16,.57+j*.045,.12,.23+j*.08,slate)
   b(x+t*1.21,1.48,-.21,.17,2.96,.32,wine)
   if(open&&t<0)b(x-1.04,1.46,-1.52,.14,2.8,1.15,wine)
   else b(x+t*.58,1.46,-.83,1.15,2.8,.16,wine)
   if(open){
    part('lantern',x+t*.89,2.88,.43,.92)
    b(x+t*1.02,.29,-.19,.24,.51,.44,slate)
    b(x+t*1.02,.58,-.19,.18,.13,.24,wall)
   }
  }
 }
 create('dongdan-north',582.5)
 // The green leaf folds back against the pier between two independent doors.
 masonry(-16.22,-12.87,3.28,wall)
 masonry(-11.55,-11,3.28,wall)
 roof(-16.22,-11,3.34)
 b(-13.61,3.03,.04,5.22,.43,.18,wine)
 windowBay(-14.56,1.72,.09,2.59,1.97,black,2)
 b(-14.56,1.72,.21,2.59,.09,.08,black)
 const shop=-12.21,leaf=-10.98
 b(shop,1.49,-1.09,1.34,2.98,.22,black)
 b(shop,.05,-.44,1.35,.1,1.28,wall)
 frame(shop,1.42,.09,1.29,2.84,slate,.1)
 b(shop,2.48,.06,1.23,.62,.1,black)
 for(const y of [2.19,2.31,2.44])b(shop,y,.14,1.23,.026,.04,metal)
 frame(shop,2.48,.16,1.22,.61,metal,.028)
 run(shop-.6,shop+.6,.12,x=>{
  b(x,2.32,.14,.025,.27,.03,metal)
  for(let j=0;j<9;j++)for(const t of sides)
   b(x+t*.014*(j-4),2.47+j*.034,.14,.025,.04,.035,metal)
 })
 for(const [i,char] of [...'细活里'].entries()){
  const y=1.67-i*.27
  b(shop,y,-.95,.23,.24,.05,wine)
  sign(char,shop,y,-.91,.19,.2,ivory)
 }
 b(leaf,1.09,.32,1.12,2.14,.11,green)
 // Offset the dark rebate from the lit edge so the panels read without shadows.
 const [mint,pine,rim,oxblood,glint]='548278 204840 98403c 49161b e4bb72'.split(' ').map(paint)
 function panel(x,y,z,w,h,light,shade){
  frame(x,y-.006,z,w,h,shade,.041)
  b(x,y+h/2+.005,z+.024,w,.021,.018,light)
  b(x-w/2-.005,y,z+.024,.018,h,.018,light)
 }
 panel(leaf,1.33,.385,.62,.86,mint,pine)
 panel(leaf,.48,.385,.85,.54,mint,pine)
 frame(leaf,1.09,.396,1.01,2.02,pine,.032)
 b(leaf+.43,.93,.41,.08,.28,.06,metal)
 b(leaf+.36,.98,.46,.21,.04,.06,black)
 b(leaf+.16,1.21,.43,.54,.17,.05,glint)
 frame(leaf+.16,1.21,.458,.53,.16,gold,.012)
 sign('史家13號',leaf+.16,1.21,.47,.49,.14,black)
 for(const y of [.34,1.12,1.9])b(leaf-.56,y,.24,.058,.14,.31,metal)

 const portal=-9.18
 roof(-11,-7.36,4.09,true,wine)
 masonry(-11,-10.56,4.04,wall)
 masonry(-7.8,-7.36,4.04,wall)
 b(portal,3.19,-.21,2.79,1.58,.6,wine)
 b(portal,2.48,-1.69,2.78,.18,2.62,oxblood)
 b(portal,2.415,.14,2.69,.055,.31,oxblood)
 b(portal,2.62,.28,2.68,.018,.04,rim)
 b(portal,2.52,.13,2.68,.2,.29,wine)
 b(portal,.045,-1.36,2.8,.09,3.12,slate)
 b(portal,1.36,-2.92,2.8,2.72,.18,black)
 const brass=paint('a57339'),silk=paint('c03a27')
 // Stepped shoulders, gilt ribs and short tassels under the tiled eave.
 function pendant(x){
  b(x,3.72,.46,.038,.44,.038,brass)
  for(const t of sides){
   b(x,3.25+t*.233,.46,.24,.055,.24,gold)
   b(x,3.25+t*.184,.46,.42,.06,.38,silk)
   b(x,3.25+t*.127,.46,.56,.06,.48,silk)
  }
  b(x,3.25,.46,.65,.2,.54,silk)
  for(const u of [-.23,-.085,.085,.23]){
   b(x+u,3.25,.735,.013,.2,.014,gold)
   for(const t of sides)b(x+u*.83,3.25+t*.127,.705,.014,.06,.014,gold)
  }
  for(let j=-2;j<=2;j++)b(x+j*.023,2.9,.46,.017,.22-.021*Math.abs(j),.043,gold)
 }
 for(const t of sides){
  b(portal+t*1.16,1.22,-.11,.45,2.44,.4,wine)
  b(portal+t*.94,1.22,-1.51,.12,2.44,2.81,oxblood)
  b(portal+t*.965,1.22,.098,.024,2.44,.046,rim)
  pendant(portal+t*1.04)
  const pier=portal+t*1.59
  for(let j=0;j<3;j++)b(pier,3.29+j*.13,.13,.44+j*.044,.102,.18+j*.062,slate)
  b(pier,.16,.12,.48,.32,.32,slate)
  b(pier,.35,.12,.51,.07,.36,wall)
  b(portal+t*1.06,1.25,.15,.15,.39,.12,blue)
 }
 // West leaf shut, east leaf turned into the passage.
 b(portal-.47,1.22,-.02,.94,2.44,.14,wine)
 b(portal+.86,1.22,-.48,.14,2.44,.96,wine)
 for(const y of [.54,1.74])panel(portal-.47,y,.06,.79,y<1?.79:1.14,rim,oxblood)
 b(portal-.022,1.22,.069,.044,2.44,.043,oxblood)
 b(portal+.86,1.22,.012,.024,2.44,.03,rim)
 for(const x of [-.18,.86]){
  b(portal+x,1.29,.095,.135,.135,.09,brass)
  b(portal+x,1.29,.154,.072,.072,.07,gold)
  for(let j=0;j<16;j++){
   const a=j*Math.PI/8
   b(portal+x+.063*Math.cos(a),1.216+.069*Math.sin(a),.189,.033,.033,.03,j<8?glint:gold)
  }
 }
 for(const x of [-.6,-.32]){
  b(portal+x,1.68,.093,.22,.32,.028,ivory)
  for(let j=0;j<6;j++)b(portal+x,1.78-j*.037,.11,j===0?.1:.16,.012,.008,metal)
 }
 for(const x of [-.72,-.24,.24,.72]){
  b(portal+x,2.56,.37,.14,.14,.32,wine)
  b(portal+x,2.56,.54,.15,.15,.04,jade)
  frame(portal+x,2.56,.565,.11,.11,brass,.012)
 }
 b(-7.59,1.24,.16,.33,.46,.22,metal)
 b(-7.59,1.85,.09,.33,.24,.04,green)
 row(-7.36,-1.82)
 for(const x of [-6.42,-4.72,-2.98])lattice(x)
 grille(-5.54,2.37,.69,.86)
 for(const x of [-14,-7,-2.98,6,14])bench(x,.61)
 lamps(-2.12)
 gate(0,true)
 b(1.61,.4,.52,.68,.8,.55,slate)
 // Recessed passage with one slatted leaf and a visible return wall.
 b(3.22,.02,-3,2.8,.04,6.4,wall)
 b(3.22,1.68,-6,2.8,3.36,.3,slate)
 masonry(4.08,4.62,3.08,wall)
 run(2.9,4.08,.13,x=>b(x,1.28,-.19,.105,2.56,.087,wood))
 frame(3.49,1.28,-.13,1.19,2.56,black,.095)
 for(const y of [.29,2.25])b(3.49,y,-.11,1.2,.074,.08,black)
 b(9.81,4.7,-5,10.38,9.4,9.12,paint('c9bba9'))
 b(9.81,9.41,-5,10.66,.18,9.46,wall)
 for(const y of [5.06,7.91]){
  for(const x of [5.94,8.52,11.1,13.68])windowBay(x,y,-.39,1.22,1.62,ivory,2)
  for(const z of [-1.89,-4.6,-7.31]){
   b(4.59,y,z,.11,1.61,1.26,ivory)
   for(const t of sides)b(4.52,y,z+t*.29,.06,1.49,.51,blue)
   b(4.4,y-.99,z,.44,.45,.74,cream)
  }
 }
 b(4.75,4.56,.13,.12,9.12,.13,metal)
 row(4.62,15,wine)
 b(9.81,3.01,.15,10.38,.48,.28,navy)
 run(4.62,15,1.75,x=>{
  for(let j=0;j<4;j++)b(x,2.72+j*.13,.34,.22+j*.17,.12,.26,j%2?jade:gold)
  part('lantern',x,2.43,.46,.61)
  if(Math.abs(x-10.67)>1){
   for(let j=-4;j<=4;j++){
    const w=.78-Math.max(0,Math.abs(j)-2)*.19
    b(x,1.58+j*.11,.07,w,.115,.09,black)
    b(x,1.58+j*.11,.13,w-.11,.11,.04,j===-2?blue:ivory)
   }
  }
 })
 b(10.67,1.36,.15,1.52,2.72,.24,wine)
 frame(10.67,1.36,.31,1.46,2.68,gold,.062)
 b(10.67,.09,.51,1.85,.18,1,slate)

 // South runs in reverse. Keep the existing cross street at world X=561.
 create('dongdan-south',582.5,1)
 row(24.13,30,slate)
 for(const x of [25,26.5,28,29.4])grille(x,2.1,1.19,1.45)
 row(12,18.87)
 for(const x of [13,16,18])grille(x,2.08,1.14,1.22)
 gate(10.18,true)
 row(-2,8.36)
 for(const x of [-1.07,2.47,5.62,7.4])lattice(x)
 grille(.32,2.07,1.09,1.06)
 b(4.16,1.68,.18,.71,.56,.35,slate)
 frame(4.16,1.68,.37,.67,.52,metal)
 for(const x of [4.64,4.77,4.9])b(x,1.55,.11,.085,3.1,.11,metal)
 gate(-3.82,false)
 masonry(-15,-5.64,3.32,wall)
 roof(-15,-5.64,3.36)
 part('locust',-11.7,1.73,1.44,1.08)
 b(-11.7,1.55,1.44,.52,3.1,.52,wood)
}
