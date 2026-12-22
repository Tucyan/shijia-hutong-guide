// FUNC-VOXEL-01 · north frontage, east of the marked hotel entrance.
// Local X increases eastward. The street-facing plane is Z=0.
export function eastOfHaoyuan({model,plate,b,paint,run,masonry,roof,kit}){
 const [stone,slate,iron,ivory,red,wine,green,gilt,shadow]=
  '858589 585961 302f33 e3dfd5 983627 63231c 274538 cca35e 342628'.split(' ').map(paint)
 const left=plate?-12.5:-17.37
 model[0]=model[0].filter(v=>v[2]<-5.05)
 model[1]=model[1].filter(v=>v.position[2]<-5.05)
 masonry(left,-1.74,3.28,stone)
 roof(left,-1.74,3.39,true)
 // Four high grilles, with stepped diagonal ironwork.
 for(const x of [-14.95,-11.23,-7.51,-3.79]){
  if(x<left)continue
  b(x,2.26,.09,1.43,.93,.15,slate)
  b(x,2.26,.18,1.28,.8,.06,green)
  for(let j=-15;j<=15;j++)for(let k=-9;k<=9;k++)
   if((j+k)%8===0||(j-k)%8===0)b(x+j*.04,2.26+k*.04,.23,.047,.048,.025,stone)
  b(x,1.8,.15,1.48,.08,.23,stone)
  for(let t of [-1,1])b(x+t*.66,2.25,.2,.045,.88,.06,wine)
 }
 b(-2.55,1.56,.1,.9,.61,.12,slate)
 b(-2.55,1.56,.17,.73,.47,.05,ivory)
 // Deep shaded reveal, stone feet, inset timber leaves and painted beams.
 b(0,.1,-.64,3.84,.2,2.49,stone)
 b(0,1.8,-2.92,3.81,3.6,2.66,shadow)
 for(const t of [-1,1]){
  b(t*1.69,1.87,-1.92,.46,3.74,4.34,slate)
  b(t*1.69,.46,.15,.49,.92,.28,stone)
  b(t*1.45,1.86,.18,.15,3.38,.22,red)
  b(t*.73,1.73,-1.53,1.44,3.1,.19,wine)
  b(t*.73,.34,-1.4,1.43,.24,.09,shadow)
  b(t*.13,1.61,-1.36,.086,.12,.16,iron)
  for(let j=0;j<5;j++)b(t*1.7,3.21+j*.12,.22,.42+j*.055,.117,.35,stone)
  for(let j=0;j<6;j++){
   b(t*(1.3-j*.08),3.21+j*.049,.22,.104,.42,.21,iron)
   b(t*(1.3-j*.08),3.01+j*.049,.34,.095,.03,.04,gilt)
  }
 }
 b(0,3.61,-1.8,3.9,.55,4.52,shadow)
 b(0,3.44,.35,2.86,.05,.08,gilt)
 b(0,3.08,-.71,.18,.22,.18,ivory)
 roof(-1.98,1.98,3.97,true)
 run(-1.98,1.98,.22,x=>{
  for(let j=1;j<10;j++)b(x,4.04+j*.097,.36-j*.217,.098,.105,.236,5)
 })
 kit.tools(model[0]).bike(-3.65,.74,iron)
 if(plate){
  // Centre the asymmetric frontage on its standalone display plinth.
  model[0]=model[0].filter(v=>v[2]>-5.05)
  model[1]=[]
  for(const v of model[0])v[0]+=5.25
 }else{
  kit.tools(model[0]).bike(-15.92,.72,kit.sage)
  for(const x of [-13.2,-6.2]){
   b(x,.27,1.32,1.05,.54,.59,shadow)
   b(x,.57,1.32,1.11,.07,.65,green)
  }
 }
}
