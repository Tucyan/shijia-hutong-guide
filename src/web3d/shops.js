// FUNC-VOXEL-01. Shop order follows the supplied street views, not a
// business directory. In particular the shuttered bay has no invented sign.
export function shopRow({b,run,sign,cage,paint,alignCafe}){
 const [ink,steel,ivory,ash,ochre,cedar,oak,red,wine,green,mint,gold,blue]=
  '242128 989797 f4e9cd a19ea3 c88050 a85b35 724331 b33331 782529 225347 488779 edbd63 83bccb'.split(' ').map(paint)
 const sides=[-1,1]
 // Narrow entry and projecting metal screens beside the courtyard.
 b(-10.34,1.62,.32,.86,3.24,.77,steel)
 for(const y of [.54,1.54,2.54])cage(-10.33,y,.58)
 b(-9.43,1.17,.09,.91,2.34,.07,ink)
 b(-9.79,1.13,.19,.16,2.26,.19,wine)
 cage(-9.43,2.66,.21)
 // Empty unit, flush infill and timber door with a narrow dark light.
 b(-7.52,1.19,.12,2.53,2.38,.11,ash)
 run(-8.76,-7.9,.095,(x,j,d)=>b(x,1.17,.21,d-.003,2.34,.09,ochre,.84+.05*(j%3)))
 b(-8.33,1.76,.27,.77,.33,.034,ink)
 for(const y of [.55,1.13,2.01])b(-8.33,y,.27,.86,.035,.032,oak)
 b(-8.66,1.08,.31,.044,.17,.065,steel)
 b(-7.43,1.75,.21,.73,.51,.07,oak)
 run(-7.77,-7.1,.069,x=>b(x,1.75,.26,.027,.45,.04,ivory))
 b(-6.89,1.74,.21,.18,.47,.05,ivory)
 // Shared patterned fascia, individual black plaques.
 b(-5.06,2.49,.32,7.86,.36,.45,cedar)
 for(const t of sides)b(-5.06,2.49+t*.161,.56,7.9,.031,.045,gold)
 run(-8.97,-1.15,.044,(x,j,d)=>{
  const dy=.034*Math.abs(j%6-3)
  for(const t of sides)b(x,2.49+t*(.024+dy),.56,d,.038,.03,gold)
 })
 for(const [x,name] of [[-5.03,'驴肉火烧'],[-2.68,'烟酒茶行']]){
  b(x,2.96,.31,1.94,.59,.23,ink)
  for(const t of sides)b(x,2.96+t*.267,.44,1.88,.016,.02,steel)
  sign(name,x+.07,2.96,.46,1.83,.49,ivory)
  b(x,1.15,.11,1.96,2.3,.09,ink)
  for(const t of sides)b(x+t*1.115,1.16,.32,.065,2.32,.09,steel)
 }
 // Floral curtain behind the glass, handles and centre rail.
 b(-5.03,1.28,.18,1.83,1.61,.05,wine)
 for(let j=0;j<36;j++){
  const x=-5.81+j%6*.297+.05*Math.cos(j),y=.62+Math.floor(j/6)*.257+.043*Math.sin(j)
  const m=[gold,blue,ivory][(j+Math.floor(j/6))%3]
  b(x,y,.222,.15,.065,.024,m)
  b(x,y,.222,.07,.15,.024,m)
  b(x,y,.24,.049,.049,.02,red)
 }
 b(-5.03,1.34,.27,1.92,.13,.06,red)
 for(const t of sides)b(-5.03+t*.076,1.17,.33,.031,.47,.053,steel)
 run(-3.66,-1.7,.138,(x,j,d)=>{
  b(x,1.15,.25,.034,2.3,.075,red,.8)
  for(let k=0;k<7;k++)for(const y of [.58,1.26,2.08])
   b(x+(k-3)*d/7,y+(j%2?1:-1)*(k-3)*.048,.29,.027,.061,.031,wine)
 })
 alignCafe()
 // Plaster return, threshold and timber backing close the angled infill.
 b(.28,1.61,-.24,3.01,3.22,.87,oak)
 b(-.95,1.57,.31,.63,3.14,.51,ash)
 b(-.95,1.44,.573,.62,2.88,.035,ivory)
 for(const y of [2.91,3.08])b(-.95,y,.58,.63,.055,.072,steel)
 b(.56,.045,.47,2.46,.09,.34,oak)
 b(.56,2.346,.45,2.44,.096,.32,oak)
 b(.56,3.24,.18,2.48,.12,.74,ink)
 b(1.71,1.2,.18,.15,2.4,.52,ochre)
 // 928. Recessed display on the left and a panelled door on the right.
 b(.56,1.23,.22,2.39,2.46,.22,ink)
 for(const [x,w] of [[-.4,.48],[-.09,.13],[.79,.11],[1.45,.12],[1.65,.28]])
  b(x,1.21,.44,w,2.42,.33,ochre)
 b(-.4,1.12,.617,.407,.69,.037,oak)
 b(-.4,1.12,.645,.355,.602,.025,ink)
 b(1.11,1.17,.38,.57,2.34,.1,cedar)
 b(1.11,1.67,.444,.46,1.07,.04,ink)
 b(1.11,.56,.45,.43,.84,.049,ochre)
 b(.9,1.06,.52,.047,.23,.1,ivory)
 b(1.51,1.19,.618,.032,2.36,.03,ivory)
 run(.001,.745,.062,(x,j,d)=>{
  b(x,1.28,.37,d+.001,1.23,.065,j%2?green:mint)
  for(let k=0;k<6;k++)b(x,.77+k*.197+.042*Math.sin(j*1.6+k),.409,.051,.023,.016,gold)
 })
 for(const y of [.32,.77]){
  b(.37,y,.53,.8,.048,.39,oak)
  for(let i=0;i<5;i++){
   const x=.065+i*.15,h=.075+.046*(i%3)
   b(x,y+.024+h/2,.58,.106,h,.095,[ivory,blue,red,green,gold][i])
   b(x,y+.04+h,.58,i%2?.064:.12,.035,.098,ivory)
  }
 }
 for(let j=0;j<6;j++)b(.56,2.44+j*.145,.49,2.52,.143,.46,cedar,.97+.05*(j%3))
 sign('品味928',.73,2.91,.754,2.25,.51,steel)
 sign('主题 cafe',1.21,2.52,.754,1,.18,ivory)
 // Round projecting sign with a stepped dark rim and a coffee cup.
 b(1.42,2.19,.84,.048,.049,.9,ink)
 for(let j=-8;j<=8;j++){
  const w=.025*Math.sqrt(8.5**2-j*j)
  b(1.42,2.13+j*.025,1.26,2*w,.026,.085,ink)
  b(1.42,2.13+j*.023,1.31,1.8*w,.024,.025,gold)
 }
 sign('CAFE',1.47,2.075,1.337,.41,.12,ink)
 b(1.42,2.193,1.334,.094,.055,.018,ink)
 b(1.42,2.155,1.334,.15,.012,.018,ink)
 b(1.477,2.202,1.334,.026,.027,.018,ink)
}
