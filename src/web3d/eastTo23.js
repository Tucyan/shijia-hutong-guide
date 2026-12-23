import {trafficStreet} from './trafficStreet.js'
// FUNC-VOXEL-01. The two views of 23 show one entrance at different dates.
export function eastTo23(helpers){
 const {scene,create,b,paint,part,run,masonry,roof,windowBay,sign,bike,frame,hood,grille,bay}=helpers
 scene.instances=scene.instances.filter(i=>{
  if(!i.position)return true
  const [x,,z]=i.position
  return !(x>480.5&&x<516.5&&z>-12&&z<4&&/^(lane-|prop-)/.test(i.assetId))
 })
 const [brick,dark,ink,red,wine,jade,gold,stone,white,blue,bark,wood]=
 '777879 454d58 252932 af342a 732524 327468 d4a445 aca99e e7e2d4 82b6d5 544136 b68653'.split(' ').map(paint)
 const sides=[-1,1]
 function tree(x,z){
  part('locust',x,1.8,z,.84)
  b(x,1.5,z,.45,3,.45,bark)
  b(x,.46,z,.47,.92,.47,white)
  b(x,.96,z,.48,.09,.48,gold)
 }
 function lamps(x){
  b(x,1.95,2,.09,3.9,.09,dark)
  b(x,3.84,2,.65,.08,.08,dark)
  for(const t of sides)for(let j=0;j<5;j++)part('lantern',x+t*.22,3.65-j*.32,2,.49)
 }
 function wear(x,w,h,count){
  for(let i=0;i<count;i++){
   const u=x+w*(.46*Math.sin(i*47)),v=.26+(h-.4)*((i*37%53)/53)
   b(u,v,.186,.046+i%5*.028,.05+i%3*.036,.022,brick)
   b(u+.034,v+.057,.189,.054,.082,.021,stone)
  }
 }
 // Local origin at the 23 gate. The projecting row continues from the meter corner.
 const north=create('lane23-north',510.5)
 masonry(-30,-22,3.19,brick,1.27,5.21)
 const first=north[0].length
 roof(-30,-22,3.24)
 hood(-26,7.9,2.78)
 for(const x of [-29,-27.4,-25.1,-23.5])bay(x)
 grille(-26.2,2.22)
 grille(-22.54,1.37,.94,2.61)
 for(const box of north[0].slice(first))box[2]+=1.27
 for(const x of [-29,-27.3,-11.6]){
  const z=x<-20?1.94:.67
  b(x,.24,z,1.56,.48,.59,wood)
  b(x,.51,z,1.61,.1,.62,jade)
 }
 bike(north,-24.8,2.04)
 lamps(-23)
 for(const x of [-26.1,-21.77,-11,-4.9,3.35])tree(x,x<-22?2.89:1.8)
 // Recessed wicket with a narrow side window and a separate iron double door.
 masonry(-22,-21.5,3.38,brick)
 masonry(-21.5,-20,3.38,brick,-.66)
 b(-20.75,1.31,-.54,1.5,2.62,.16,ink)
 b(-20.75,2.57,-.32,1.57,.27,.74,wine)
 masonry(-20,-18.2,3.38,brick)
 bay(-19.16)
 hood(-19.16,1.48)
 roof(-22,-18.2,3.43,true)
 masonry(-18.2,-2,3.61,brick)
 roof(-18.2,-2,3.66)
 b(-16.21,1.46,.11,3.22,2.92,.13,red)
 b(-16.21,3,.14,3.77,.22,.17,wine)
 b(-16.21,1.43,.19,.032,2.86,.03,wine)
 b(-16.21,1.22,.22,.56,.05,.08,dark)
 wear(-16.21,3.22,2.92,46)
 for(const x of [-13.7,-10,-5.9]){
  windowBay(x,2.89,.13,.85,.52,wine,3)
  hood(x,1.05,3.21)
 }
 // Two glazed notice boards and the red community display.
 for(const [x,w,m] of [[-12.62,2.27,jade],[-9,2.58,blue],[-5.97,1.81,jade]]){
  const border=x===-5.97?red:dark
  for(const t of sides)b(x+t*w/2,1.14,.59,.075,2.28,.08,border)
  b(x,1.41,.59,w,1.48,.1,white)
  frame(x,1.41,.66,w,1.48,border,.08)
  b(x,1.99,.67,w-.14,.17,.04,m)
  for(const t of sides)for(let j=0;j<6;j++)
   b(x+t*w*.236,1.72-j*.16,.67,w*(j%3===2?.28:.39),.045,.03,m)
  if(border===dark)for(let j=0;j<5;j++)b(x,2.4-.016*j*j,.39+j*.14,w+.23,.07,.17,stone)
 }
 b(-7.29,1.17,.65,.85,2.34,.21,red)
 b(-7.29,1.48,.78,.71,.76,.07,ink)
 b(-7.29,.67,.78,.71,.63,.07,white)
 for(let i=0;i<5;i++)b(-7.29,2.37+i*.05,.65,.83-i*i*.034,.06,.22,red)
 sign('社区之窗',-7.29,2.19,.78,.73,.2,white)
 lamps(-3.92)
 // One gate, with the earlier street view as the condition reference.
 masonry(2,6,3.45,brick)
 roof(2,6,3.5)
 grille(-2.74,2.03,1,1.34)
 grille(2.94,2.19,1.62,.97)
 masonry(-.79,.79,3.88,brick,-.28)
 for(const t of sides){
  masonry(Math.min(t*.79,t*2),Math.max(t*.79,t*2),3.88,stone)
  b(t*.39,1.49,-.17,.766,2.58,.18,red)
  b(t*.82,1.52,.04,.107,2.68,.21,wine)
  b(t*1.78,1.72,.14,.41,3.44,.28,brick)
  b(t*1.78,.49,.18,.43,.98,.33,stone)
  for(let j=0;j<4;j++)b(t*1.78,3.39+j*.12,.24,.44+j*.037,.115,.32+j*.13,dark)
  const x=t*.79
  b(x,.36,.42,.26,.5,.47,brick)
  for(const y of [.19,.57,.69])b(x,y,.43,.32,.093,.49,stone)
  b(x,.78,.45,.21,.17,.28,brick)
  b(x,.47,.68,.15,.19,.05,dark)
 }
 for(const [x,y] of [[.18,.46],[.14,.51],[.23,.75],[-.48,.34],[.56,.29]])
  b(x,y,-.073,.064,.042,.023,brick)
 b(0,.08,.35,3.61,.16,1.17,stone)
 b(0,2.86,.02,1.71,.22,.29,wine)
 for(const t of sides)b(t*.35,2.86,.21,.19,.18,.17,jade)
 b(.59,2.84,.21,.18,.14,.04,red)
 sign('23',.59,2.84,.248,.18,.125,white)
 frame(-.19,1.63,-.034,.135,.14,gold,.043)
 b(-.19,1.7,-.046,.086,.086,.08,gold)
 b(0,3.42,.1,3.34,.91,.27,dark)
 for(const y of [3.02,3.25,3.34,3.73])b(0,y,.27,3.38,.05,.09,brick)
 run(-1.59,1.59,.24,x=>{
  for(const t of sides)for(let j=0;j<4;j++)
   b(x+t*j*.028,3.07+j*.039,.265,.042,.047,.047,stone)
  frame(x,3.54,.26,.157,.155,brick,.032)
 })
 roof(-2,2,3.95,true)
 b(0,3.78,.51,.032,.26,.032,ink)
 b(0,3.65,.51,.34,.045,.32,stone)
 b(0,3.58,.51,.095,.12,.095,white)
 for(const [x,y,w,h,m] of [[-1.76,1.87,.39,.42,stone],[1.1,2.1,.42,.31,white],[1.05,1.65,.23,.49,stone],[1.4,1.72,.22,.54,blue],[1.77,1.57,.17,.52,dark]]){
  b(x,y,.34,w,h,.14,m)
  b(x,y+.06,.42,w*.69,.039,.025,ink)
 }
 // Looking south, east is on the left. Keep the long eave unbroken across 23.
 const south=create('lane23-south',510.5,1)
 for(const [a,c,h] of [[-6,8,3.29],[8,21,3.16],[21,29.98,3.07]]){
  masonry(a,c,h,dark)
  roof(a,c,h+.05)
 }
 for(const x of [-4.1,-1.42,.12,2.27,4.57,6.68,9,11.34,13.36,15.58,19.65,22,24.4,28.8]){
  if([.12,9,19.65,24.4].includes(x)){
   windowBay(x,2.18,.13,1.13,.89,wine,4)
   hood(x,1.4,2.72)
  }else grille(x,2.24,1.16,.95)
 }
 for(const x of [17.66,26.61]){
  b(x,1.22,.14,1.04,2.44,.16,dark)
  windowBay(x,1.78,.26,.58,.53,ink,4)
  hood(x,1.38,2.53)
 }
 b(-3,1.53,.11,.55,.86,.05,blue)
 for(const x of [-4.93,8.13,16.19,23.12,28.16])tree(x,1.68)
 bike(south,-3.95,.93)
 bike(south,18.68,.92)
 masonry(-9.02,-6,3.04,brick)
 roof(-9.02,-6,3.09)
 b(-7.54,1.66,.09,2.57,2.16,.06,stone)
 b(-7.96,1.09,.16,1.01,2.18,.13,ink)
 b(-7.74,1.09,.26,.54,2.18,.12,wine)
 b(-7.96,2.24,.26,1.46,.11,.39,red)
 b(-6.92,1.58,.17,.58,.72,.04,blue)
 trafficStreet({...helpers,lamps})
}
