export const wallStart=-20.05
// South-facing street elevation. The photograph identifies the door, not its GPS position.
export function gate47({model,b,run,paint,sign,masonry,roof,cage,planter,plate}){
 const [lime,ash,shadow,steel,red,oxblood,gold,blue,jade,leaf]=
  'eeeada a8acac 30303a 525867 99362b 602129 edc775 204797 218783 657837'.split(' ').map(paint)
 const sides=[-1,1]
 // Keep the original rear of the scene; trim any long side walls at the cut.
 model[0]=plate?[]:model[0].flatMap(v=>{
  const rear=v[2]-v[5]/2,front=Math.min(-3.6,v[2]+v[5]/2)
  if(front<=rear)return []
  v[2]=(rear+front)/2;v[5]=front-rear
  return [v]
 })
 model[1]=plate?[]:model[1].filter(c=>c.position[2]<-4)
 const start=plate?-9:wallStart
 for(const [a,c] of [[start,-1.69],[1.69,4.31]]){
  masonry(a,c,3.62,0,0,3.6)
  b((a+c)/2,.73,.071,c-a,.118,.078,lime)
  b((a+c)/2,3.42,.044,c-a,.092,.13,2)
  roof(a,c,3.68)
 }
 // The small house immediately east has lower eaves.
 b(6.67,1.32,-1.8,4.72,2.64,3.6,ash)
 b(6.67,.27,0,4.72,.54,.11,2)
 roof(4.31,9.03,2.72)
 if(!plate){
  for(const x of [5.26,7.62]){
   b(x,1.92,.084,1.1,.87,.123,red)
   b(x,1.92,.16,.975,.783,.046,shadow)
   for(let j=-3;j<=3;j++)b(x+j*.137,1.92,.203,.026,.78,.041,jade,.69)
   for(const t of sides)b(x,1.92+t*.285,.202,.96,.027,.045,jade,.69)
  }
  cage(6.45,2.07,.31)
 }
 function grille(x,y,z,w,h){
  const step=w/6
  for(let row=0;row<=Math.round(h/.024);row++){
   const dy=row*.024,shift=Math.abs((dy*1.12)%step-step/2)
   for(let j=0;j<6;j++)for(const t of sides)
    b(x+(j-2.5)*step+t*shift,y-h/2+dy,z,.028,.03,.024,lime,.86)
  }
 }
 for(const x of [-18,-14,-10.2,-6.9,-3.25,2.74]){
  if(x<start)continue
  b(x,2.71,.089,.99,.9,.08,red,.76)
  b(x,2.71,.14,.92,.83,.03,shadow)
  for(const t of sides){
   b(x+t*.48,2.71,.18,.033,.9,.08,lime)
   b(x,2.71+t*.44,.18,1,.038,.08,lime)
  }
  for(let j=-2;j<=2;j++)b(x+j*.17,2.71,.17,.022,.81,.018,ash,.7)
  grille(x,2.71,.224,.94,.84)
 }
 for(let j=-5;j<=5;j++)b(-3.25+j*.124,3.27,.29,.113,.071,.61,4)
 if(!plate){
  cage(-12.4,2.96,.31)
  // Open lattice on both exposed faces of the cover beside the cafe.
  const cx=wallStart+.61
  b(cx,2.99,.23,.91,.75,.42,steel)
  grille(cx,2.99,.656,.84,.71)
  for(const t of sides){
   b(cx+t*.5,2.99,.35,.05,.94,.69,ash)
   b(cx,2.99+t*.46,.35,1.05,.055,.7,lime)
   b(cx+t*.427,2.99,.66,.034,.81,.046,lime)
   b(cx,2.99+t*.385,.66,.88,.034,.046,lime)
   for(let i=-11;i<=11;i++)for(let j=-15;j<=15;j++){
    if((i+j)%7===0||(i-j)%7===0)b(cx+t*.534,2.99+j*.026,.35+i*.026,.023,.034,.034,lime,.86)
   }
  }
  // Raised gable tiles and stepped ends of the verge.
  for(let i=0;i<11;i++){
   const y=3.78+i*.097+.27*Math.max(0,1-i/4)**2
   b(wallStart+.12,y,.42-i*.22,.29,.17,.25,5)
   b(wallStart+.12,y-.15,.42-i*.22,.33,.16,.25,4)
  }
  b(-8.87,2.76,.33,.85,.66,.55,ash)
  for(let j=0;j<10;j++)b(-9.21+j*.052,2.76,.62,.024,.53,.035,steel)
  b(-8.87,1.21,.14,.052,2.42,.062,steel)
  for(const x of [-16.3,-13.9,-10.34])planter(x,.56)
 }
 for(const x of [-7.13,-4.8,5.54])planter(x,.6)
 // Tiled passage and brick reveals, with a recessed pair of metal leaves.
 b(0,.048,-1.44,3.43,.09,3.94,1,.82)
 for(let j=-3;j<=3;j++)b(j*.44,.096,-1.41,.013,.008,3.92,2)
 for(let j=0;j<9;j++)b(0,.096,.5-j*.45,3.31,.008,.013,2)
 b(0,3.57,-1.46,3.46,.64,3.91,oxblood,.65)
 b(0,1.68,-3.12,3.42,3.34,.21,shadow)
 for(const t of sides){
  for(let row=0;row<19;row++)for(let k=0;k<7;k++){
   const z=.14-k*.49-row%2*.245
   b(t*1.67,.09+row*.177,z,.092,.166,.478,0,.82-k*.048)
  }
  b(t*.8,1.66,-2.99,1.58,3.12,.09,steel,1.14)
  b(t*.045,1.67,-2.93,.035,3.13,.04,shadow)
  b(t*.158,1.43,-2.88,.034,.21,.084,shadow)
  for(const y of [.42,1.63,2.91])b(t*1.51,y,-2.921,.15,.055,.07,shadow)
  // Flush pedestrian panels in the grey doors.
  for(const dx of [-.39,.39])b(t*.99+dx,1.12,-2.936,.019,1.95,.018,shadow)
  b(t*.99,2.09,-2.936,.8,.019,.018,shadow)
  b(t*1.29,1.14,-2.91,.12,.03,.06,ash)
  const x=t*1.88
  b(x,1.84,.22,.46,3.68,.41,2)
  for(let j=0;j<20;j++)b(x,.09+j*.18,.437,.455,.17,.051,0,.96+j%3*.04)
  b(x,.452,.272,.483,.84,.47,lime)
  b(x,.083,.273,.57,.143,.63,1)
  b(t*1.566,1.78,.284,.155,3.39,.178,red)
  for(let j=0;j<5;j++)b(x,3.53+j*.115,.35+j*.046,.5+j*.023,.119,.52+j*.097,j%2?1:0)
  b(x,4.13,.66,.58,.28,.67,2)
  for(let j=-2;j<=2;j++)b(x+j*.085,4.1+.111*Math.cos(j*1.7),1,.079,.093,.05,1)
  // Blue-green painted brackets and stepped gilt edging.
  b(t*1.36,3.72,.379,.29,.77,.26,blue,1.33)
  for(const k of sides)b(t*1.36+k*.117,3.72,.525,.02,.68,.032,gold)
  for(let j=0;j<6;j++){
   b(t*1.36,3.47+j*.103,.523,.157,.069,.043,j%2?jade:blue)
   b(t*1.36,3.46+j*.103,.548,.107,.018,.024,lime)
  }
  for(let j=0;j<12;j++){
   const h=.32-.014*j+.035*Math.cos(j*.67),u=t*(1.49-j*.057)
   b(u,3.39-h/2,.386,.059,h,.201,blue)
   b(u,3.39-h,.48,.059,.024,.052,gold)
   b(u,3.39-h*.46,.498,.055,.078,.036,j%3?jade:red,1.55)
  }
  const px=t*2.63
  b(px,.32,.69,.78,.57,.74,steel)
  b(px,.609,.69,.83,.082,.78,ash)
  for(let i=0;i<67;i++){
   const r=.331*Math.sqrt(i/67)
   b(px+r*Math.sin(i*2.4),1.04+.36*Math.cos(i*4),.69+r*Math.cos(i*2.4),.174,.34,.185,leaf,.76+i%5*.143)
  }
 }
 b(0,3.74,.109,3.12,.69,.46,oxblood)
 b(0,3.407,.352,3.06,.055,.077,red)
 b(0,4.16,.528,3.27,.39,.73,shadow)
 b(0,4.33,.808,4.44,.21,.48,oxblood)
 for(let j=-8;j<=8;j++){
  const x=j*.239
  b(x,4.286,.96,.147,.17,.52,red)
  b(x,4.28,1.235,.118,.12,.031,gold)
  b(x,4.28,1.256,.075,.073,.016,oxblood)
  b(x,4.28,1.27,.039,.037,.015,gold)
 }
 // Lifted ridge ends and individual tile courses.
 run(-2.32,2.32,.192,(x,j,d)=>{
  const rise=.28*Math.pow(Math.abs(x)/2.32,6)
  for(let k=0;k<11;k++){
   const y=4.49+rise+k*.093,depth=4.98-k*.451
   b(x,y,-1.19,d+.002,.14,depth,4,.89+.04*(j%3))
   b(x,y+.07,depth/2-1.34,.113,.095,.45,2)
  }
  b(x,5.51+rise,-1.19,d+.003,.17,.32,5)
  b(x,4.53+rise,1.36,.128,.127,.11,1)
  b(x,4.53+rise,1.423,.077,.078,.02,2)
 })
 b(-1.86,2.37,.478,.246,.128,.04,red)
 sign('47',-1.86,2.37,.51,.217,.119,lime)
 b(1.87,1.68,.496,.143,.32,.044,steel)
 b(1.87,1.38,.496,.31,.206,.046,jade)
 b(3.74,1.4,.22,.3,2.79,.32,steel)
 b(3.74,2.94,.29,.59,1.13,.49,shadow)
 grille(3.74,2.94,.56,.59,1.1)
 for(const t of sides)b(3.74+t*.317,2.94,.32,.055,1.21,.57,ash)
 for(const y of [2.36,3.52])b(3.74,y,.32,.72,.075,.6,ash)
}
