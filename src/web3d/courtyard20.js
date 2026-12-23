// FUNC-VOXEL-01. Looking south, local +x runs west. The north entrance
// stays at x=0. Storeys obscured by the lane houses are illustrative.
export function courtyard20({select,scene,plate,b,paint,run,roof,windowBay}){
 const model=select(20)
 model[0]=[]
 model[1]=[]
 if(!plate)scene.instances=scene.instances.filter(i=>{
  if(i.assetId==='osm-58')return false
  if(!i.position)return true
  const [x,,z]=i.position
  return !(x>=428&&x<=470&&z>2&&z<10&&/^(boundary|lane-)/.test(i.assetId))
 })
 const [red,beam,white,brown,buff,wall,stone,door,iron,glass]=
 '923f49 b9b9bd e3dfd6 745044 b8a38a 737e89 495059 792e2a 36393f 536578'.split(' ').map(paint)
 // The long west block ends at the drive with a shallow framed gable.
 const front=-9,edge=2.6,pitch=2,bays=14,width=pitch*bays,mid=edge+width/2
 b(mid,5.6,front-4,width,11.2,8,red)
 for(let j=0;j<=bays;j++){
  const x=edge+j*pitch
  b(x,5.6,front,.26,11.2,.35,beam)
  if(j===bays)break
  const stair=j===3||j===10
  for(let k=0;k<4;k++){
   const y=1.45+k*2.8-(stair?.79:0)
   if(!stair||k===3)b(x+1,(k+1)*2.8,front,2,.26,.32,beam)
   if(stair&&k===0)continue
   b(x+1,y+.1,front+.01,1.02,1.48,.06,iron)
   windowBay(x+1,y,front+.07,.88,1.18,white,2)
   if((j*3+k)%7===0){
    b(x+1.34,y-.86,front+.26,.65,.41,.46,white)
    b(x+1.39,y-.86,front+.5,.29,.29,.04,stone)
   }else if((j+k*3)%5===0){
    for(let i=-3;i<=3;i++)b(x+1+i*.19,y,front+.43,.032,1.52,.04,iron)
    for(const t of [-1,1])b(x+1,y+t*.76,front+.22,1.29,.07,.52,stone)
   }
  }
 }
 for(const x of [edge,edge+width]){
  for(let k=1;k<=4;k++)b(x,k*2.8,front-4,.28,.27,8,beam)
  for(let i=0;i<4;i++)b(x,5.6,front-i*8/3,.3,11.2,.27,beam)
  b(x,11.86,front-4,.31,.47,.48,iron)
  for(let k=1;k<=3;k++)b(x,1.4+k*2.8,front-4,.32,1,.46,glass)
 }
 for(let i=0;i<9;i++){
  b(mid,11.4+i*.12,front-4,width,.13,8-i*.87,red)
  for(const t of [-1,1])b(mid,11.49+i*.12,front-4+t*(4-i*.47),width+.55,.18,.66,stone)
 }
 for(const dx of [1,2.3,16,26]){
  b(edge+dx,12.78,front-4,.68,1.84,.77,brown)
  b(edge+dx,13.72,front-4,.84,.13,.91,iron)
 }
 // Separate brown block beyond the east side of the entrance.
 b(-8,7,-14,10,14,9,brown)
 b(-8,14,-14,10.45,.25,9.45,stone)
 b(-8,14.48,-14,2,.8,2,buff)
 for(let i=0;i<5;i++){
  const y=1.5+i*2.8
  b(-8,y,-9.48,4.2,1.75,.14,buff)
  for(const d of [-2.36,0,2.36])windowBay(-8+d,y,-9.36,d?1.28:.95,d?1.51:.86,stone,2)
 }
 // Low tiled rooms west of the opening, flat roof and noticeboard east.
 b(14.9,1.51,-1.91,25.4,3.02,4,wall)
 b(14.9,.27,.11,25.4,.54,.11,stone)
 roof(2.2,19,3.04)
 roof(19,27.6,2.86)
 b(-7.6,1.52,-1.91,10.8,3.04,4,wall)
 b(-7.6,3.06,-1.91,11.15,.21,4.58,stone)
 for(const x of [-4.3,20.8]){
  b(x,1.31,.14,2.15,2.62,.17,door)
  b(x,1.31,.24,.046,2.62,.05,iron)
  b(x,2.77,.33,2.86,.18,.91,stone)
  for(const t of [-1,1])b(x+t*1.22,1.37,.16,.31,2.74,.43,stone)
 }
 for(const x of [-11,-8,4,7,10,13,16,24]){
  windowBay(x,1.64,.18,1.52,1.57,stone,3)
  run(x-.74,x+.74,.17,u=>b(u,1.64,.37,.035,1.61,.04,iron))
 }
 b(2.16,1.22,-2,.14,2.44,2.7,door)
 b(-2.16,1.65,-2,.14,1.28,2.92,stone)
 for(let i=0;i<3;i++)b(-2.07,1.65,-1.1-i*.9,.05,.92,.73,i===1?buff:white)
 b(0,.04,-9,4.3,.08,18,stone)
}
