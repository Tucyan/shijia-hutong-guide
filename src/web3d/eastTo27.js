// FUNC-VOXEL-01. Street scenery only. Local +z faces the street.
import {eastTo23} from './eastTo23.js'
export function eastTo27(helpers){
 const {scene,create,b,paint,part,run,masonry,roof,windowBay,sign,bike}=helpers
 scene.instances=scene.instances.filter(i=>{
  if(!i.position)return true
  const [x,,z]=i.position
  if(z< -6&&z> -12&&x>=453.5&&x<480.5)return !/^(lane-|prop-)/.test(i.assetId)
  return !(z>0&&z<4&&x>470&&x<480.5&&/^(boundary|lane-|prop-)/.test(i.assetId))
 })
 const [grey,iron,ink,red,wine,green,teal,blue,gold,stone,paper,sky,plaster,pink]=
 '777978 424955 232930 b42527 761e24 225445 1b9590 214498 e4b44d b6afa2 e5dcc7 85b1c0 788698 e8848a'.split(' ').map(paint)
 const sides=[-1,1]
 const north=create('lane27-north',471.5)
 function frame(x,y,z,w,h,m,d=.035){
  for(const t of sides){
   b(x+t*w/2,y,z,d,h,d,m)
   b(x,y+t*h/2,z,w+d,d,d,m)
  }
 }
 function hood(x,w,h=2.68){
  b(x,h,.32,w,.082,.76,iron)
  run(x-w/2,x+w/2,.157,u=>b(u,h+.05,.34,.078,.063,.81,4))
 }
 function grille(x,y,w=1,h=1){
  b(x,y,.28,w,h,.37,iron)
  frame(x,y,.51,w,h,stone,.052)
  run(x-w/2,x+w/2,.15,u=>b(u,y,.51,.025,h,.03,stone))
  run(y-h/2,y+h/2,.158,v=>b(x,v,.51,w,.026,.03,stone))
  frame(x,y,.54,w*.76,h*.74,stone)
 }
 // Low houses west of the garage.
 masonry(-18,-10.9,2.9,grey)
 roof(-18,-10.9,2.94)
 hood(-14.45,7.1,2.58)
 for(const x of [-17.29,-14.97,-12.68])windowBay(x,1.63,.14,1.12,1.46,x===-14.97?paper:wine,4)
 for(const x of [-16.12,-13.8,-11.47]){
  b(x,1.29,.16,.94,2.42,.16,x===-13.8?paper:wine)
  windowBay(x,1.84,.29,.81,1.1,x===-13.8?paper:red,2)
  b(x,.11,.34,1.17,.22,.65,stone)
 }
 part('cooler',-14.46,3.65,-.39,.97)
 part('locust',-15.76,0,1.75,.93)
 part('garden',-12.83,.05,.67,.72)
 // Red wicket, sectional garage, three elevated windows.
 masonry(-10.9,-10.32,3.29,grey)
 masonry(-10.32,-9.03,3.29,grey,-.45)
 b(-9.67,1.32,-.33,1.27,2.63,.13,red,.84)
 b(-9.67,2.75,.07,1.73,.23,.22,wine)
 b(-9.67,1.3,-.24,.034,2.6,.04,ink)
 masonry(-9.03,-8.01,3.29,grey)
 grille(-8.56,1.84,.88,1.65)
 part('locust',-8.65,0,1.83,.98)
 b(-8.54,.42,.48,.69,.84,.51,iron)
 b(-6.53,1.64,-2.12,2.96,3.28,3.49,grey)
 for(let i=0;i<6;i++){
  b(-6.53,.25+i*.45,-.29,2.92,.43,.14,iron)
  for(let j=0;j<4;j++)frame(-7.61+j*.72,.25+i*.45,-.21,.59,.31,grey,.023)
 }
 for(let j=0;j<4;j++)b(-7.61+j*.72,1.95,-.18,.45,.19,.04,gold)
 for(const x of [-8,-5.06])for(let i=0;i<9;i++)b(x,.09+i*.135,.08,.13,.135,.16,i%2?ink:gold)
 run(-.3,1.99,.11,z=>b(-6.53,.092,z,2.89,.035,.092,iron))
 hood(-6.53,3.08,2.77)
 masonry(-5.05,-1.34,3.29,grey)
 roof(-10.9,-1.34,3.34)
 function bay(x){
  b(x,2.07,.09,1.08,1.07,.09,ink)
  frame(x,2.07,.16,1.09,1.12,wine,.067)
  frame(x,2.07,.2,.89,.93,green,.056)
  for(const t of sides)frame(x+t*.2,2.07,.23,.26,.68,green,.042)
 }
 for(const x of [-4.48,-3.29,-2.13])bay(x)
 for(const x of [-4.48,-3.29])grille(x,2.07,.91,.98)
 hood(-3.2,3.69,2.77)
 bike(north,-2.58,1.03)
 b(-2.04,1.92,2.18,.103,3.84,.103,iron)
 b(-2.04,3.78,2.18,.76,.09,.18,iron)
 for(const t of sides)for(let j=0;j<5;j++)part('lantern',-2.04+t*.21,3.67-j*.316,2.18,.49)
 // Deep porch with a painted soffit, rear door and side panels.
 b(0,.09,-.64,2.94,.18,2.06,stone)
 b(0,1.92,-2.68,2.94,3.84,2.16,ink)
 for(const t of sides){
  const x=t*1.47
  masonry(x-.19,x+.19,3.88,grey,.19,4.13)
  b(x,.53,.21,.4,1.06,.12,stone)
  b(t*1.27,1.8,.09,.16,3.6,.21,red)
  b(t*1.27,1.86,-.81,.05,1.78,.99,teal)
  b(t*1.23,1.86,-.81,.05,1.66,.89,paper)
  for(let j=0;j<8;j++)b(t*1.19,1.24+j*.163,-.88+.18*Math.sin(j),.035,.17,.26,j%2?green:grey)
  b(t*.63,1.41,-1.52,1.25,2.51,.14,wine)
  b(t*.36,1.38,-1.42,.702,2.34,.09,red)
  frame(t*.36,1.38,-1.36,.71,2.34,gold,.023)
  for(const [y,h] of [[.59,.59],[1.13,.24],[1.92,1.13]])frame(t*.984,y,-1.43,.39,h,gold,.024)
  b(t*.135,1.44,-1.31,.124,.136,.066,gold)
  b(t*.135,1.4,-1.26,.071,.084,.035,ink)
  part('drum',t*.91,.18,-1.02,.59)
  part('lantern',t*.66,3.18,-.53,.78)
  b(t*.66,2.18,-.53,.025,.44,.024,red)
  for(let i=0;i<5;i++)b(x,3.37+i*.121,.24,.41+i*.063,.118,.35+i*.103,grey)
 }
 b(0,2.97,-1.48,2.46,.59,.11,sky)
 frame(0,2.97,-1.4,2.42,.56,gold)
 run(-1.17,1.17,.112,(x,j)=>{
  const h=.115+.1*Math.sin(j*.65)**2
  b(x,2.86+h/2,-1.39,.115,h,.04,green)
  b(x,2.79,-1.39,.115,.115,.04,teal)
 })
 b(0,3.63,-1.71,2.86,.78,4.02,green)
 for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){
  b(i*.49,3.221,-.12-j*.52,.45,.055,.47,ink)
  b(i*.49,3.182,-.12-j*.52,.15,.03,.15,pink)
 }
 b(0,3.6,.31,2.61,.74,.24,wine)
 b(0,3.39,.46,2.58,.24,.08,blue)
 frame(0,3.39,.51,2.56,.23,gold,.022)
 for(let i=-5;i<=5;i++){
  frame(i*.225,3.4,.54,.139,.116,gold,.019)
  b(i*.225,3.74,.46,.146,.15,.051,teal)
 }
 for(const t of sides){
  b(t*.99,3.21,.42,.61,.23,.27,blue)
  frame(t*.99,3.21,.57,.59,.21,gold,.022)
  for(let i=0;i<5;i++)b(t*(.79+i*.1),3.21+.04*Math.sin(i*2),.59,.09,.075,.038,i%2?teal:red)
 }
 for(let i=0;i<5;i++)b(0,3.51+i*.085,.57,[.48,.7,.78,.72,.55][i],.09,.09,i===0?gold:green)
 for(let i=-1;i<=1;i++)b(i*.19,3.73-.055*Math.abs(i),.635,.132,.125,.05,pink)
 roof(-1.87,1.87,4.06,true)
 b(1.47,2.34,.31,.392,.33,.067,stone)
 sign('史家胡同',1.47,2.42,.36,.35,.093,ink)
 sign('27',1.47,2.28,.36,.3,.18,ink)
 // The neighbour projects south. Its west-facing return carries the meters.
 masonry(1.34,5.43,3.29,grey)
 roof(1.34,5.43,3.34)
 hood(3.5,3.73,2.77)
 for(const x of [2.45,3.61,4.77])bay(x)
 grille(3.61,2.07,1.1,1.14)
 b(1.87,1.83,.18,.31,.72,.22,paper)
 const step=1.27
 masonry(5.43,9,3.19,grey,step,5.21)
 const first=north[0].length
 roof(5.43,9,3.24)
 bay(7.61)
 grille(6.46,2.04)
 for(const box of north[0].slice(first))box[2]+=step
 for(let j=0;j<18;j++)run(.04,step,.34,(z,i,d)=>b(5.417,.09+j*.177,z,.054,.165,d-.013,grey,.88+(i+j)%3*.062))
 for(const z of [.32,.94])b(5.3,2.39,z,.23,.52,.55,iron)
 b(5.31,1.78,1.03,.21,.32,.32,stone)
 for(const [x,w,h] of [[3.28,.57,.69],[4.01,.83,1.04],[4.9,.88,1.63]]){
  b(x,h/2,.52,w,h,.79,x>4.5?grey:stone)
  b(x,h+.04,.52,w+.08,.08,.97,iron)
 }
 run(4.42,5.39,.123,x=>b(x,.84,.98,.042,1.68,.055,stone))
 for(let j=0;j<6;j++){
  const z=.12+j*.19
  b(4.89,1.87-j*.034,z,1.12,.064,.21,grey)
  run(4.33,5.45,.153,x=>b(x,1.91-j*.034,z,.047,.046,.21,stone))
 }
 part('locust',6.07,0,2.64,1.04)
 // Across the road local +x points west. Meet the eastern end of No.20.
 const south=create('lane27-south',475.1,1)
 b(0,1.43,-1.96,10.84,2.86,3.92,plaster)
 b(0,.33,.03,10.84,.66,.12,iron)
 roof(-5.42,5.42,2.91)
 b(4.28,1.29,.1,1.47,2.54,.18,wine)
 for(const x of [-4.85,-2.24,-.72,.61,1.86,3.04]){
  windowBay(x,1.95,.14,.98,.88,wine,3)
  hood(x,1.15,2.51)
  if(x!==-.72)grille(x,1.95,1,.94)
 }
 const bark=paint('584537')
 for(const x of [-4.11,-1.43,2.57]){
  b(x,1.68,1.73,.44,3.36,.44,bark)
  b(x,.44,1.73,.46,.88,.46,paper)
  b(x,.94,1.73,.47,.12,.47,gold)
  part('locust',x,2,1.73,.78)
 }
 b(4.28,2.61,.19,2.08,.19,.46,iron)
 for(const t of sides)b(4.28+t*.84,1.27,.19,.19,2.54,.32,grey)
 b(4.28,1.27,.21,.035,2.54,.04,ink)
 bike(south,-2.92,.85)
 eastTo23({...helpers,frame,hood,grille,bay})
}
