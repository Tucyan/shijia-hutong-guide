// FUNC-VOXEL-01. Street photograph faces east. On the south frontage,
// local +X is west, +Z faces the street. The opening is an estimate,
// distinct from the parcel centroid in the POI catalogue.
export const entranceX=317
export const openingHalf=1.35

export function kindergarten({scene,axis,select,create,b,paint,windowBay}){
 const [oak,walnut,umber,stone,slab,joint,metal,ivory,wine,red,pink,blush,leaf,glass]=
  '674334 44302b 332626 997d66 b5a296 77685e 686268 e6ded0 6d2824 a33739 d86b96 f5b4c5 647847 42575a'.split(' ').map(paint)
 const sides=[-1,1]
 // Keep the old rear cut at its original position. Replace the generic
 // tiled entrance, its attached props and the narrow filler walls.
 const id='yard-42',model=select(42),original=scene.frontages[id]
 const rear=create('rear-42',original[0],1)
 scene.instances.at(-1).position=original
 rear[0]=model[0].flatMap(v=>{
  const back=v[2]-v[5]/2,end=Math.min(-5.42,v[2]+v[5]/2)
  return end<=back?[]:[[v[0],v[1],(back+end)/2,v[3],v[4],end-back,v[6],v[7]]]
 })
 rear[1]=model[1].filter(p=>p.position[2]<-5.42)
 scene.instances=scene.instances.filter(i=>{
  if(!i.position)return true
  const [x,,z]=i.position
  if(i.assetId==='boundary'&&x>=292&&x<=327&&z>-2&&z<1)return false
  return !(i.assetId.startsWith('lane-')&&(x===332&&Math.abs(z)<1||x===330&&z>7&&z<9))
 })
 const [z,yaw]=axis(entranceX)
 scene.frontages[id]=[entranceX,0,z+6.08]
 scene.instances.find(i=>i.instanceId===id).yawDeg=yaw+180
 select(42)
 model[0]=[];model[1]=[]

 // Open timber arbour, with rails and a low solid skirt along the sides.
 // Only model the portion visible from the street.
 const span=openingHalf
 for(const t of sides){
  const x=t*(span-.123)
  for(const v of [.16,-1.6,-3.36]){
   b(x,1.235,v,.128,2.47,.128,wine)
   b(x,.109,v,.161,.218,.161,walnut)
   b(x,2.364,v,.177,.14,.181,oak)
  }
  b(x,.21,-1.6,.099,.42,3.52,wine)
  b(x,.475,-1.6,.148,.101,3.52,glass)
  b(x,1.34,-1.6,.109,.076,3.52,oak)
  b(x,2.43,-1.6,.141,.133,3.96,wine)
  for(let j=0;j<8;j++){
   b(x,.91,-.052-j*.441,.05,.816,.045,walnut)
   b(x,1.98,-.052-j*.441,.068,.73,.068,wine)
  }
 }
 for(let j=0;j<11;j++){
  const v=.27-j*.37
  b(0,2.542,v,2.86,.108,.142,j%5?walnut:wine)
  for(const t of sides)b(t*1.39,2.533,v,.116,.077,.176,oak)
 }
 for(let i=-2;i<=2;i++)b(i*.408,2.617,-1.56,.069,.051,3.85,walnut)
 // Branches grow out of the beams. Each cluster shares the branch centre.
 function spray(x,y,v,dx,dy,dz,colour){
  const steps=Math.ceil(Math.hypot(dx,dy,dz)/.043)
  for(let k=0;k<=steps;k++){
   const f=k/steps,u=x+f*dx,h=y+dy*f+.09*Math.sin(Math.PI*f),w=v+dz*f
   b(u,h,w,.058,.058,.058,walnut)
   if(k%2||f<.13)continue
   const a=k*2.4+x
   b(u+.028*Math.sin(a),h+.019,w+.03*Math.cos(a),.085,.079,.09,leaf)
   b(u+.059*Math.sin(a),h+.057,w+.059*Math.cos(a),.103,.093,.097,colour,.83+.22*Math.cos(a))
   if(k%4===0)b(u+.067*Math.sin(a),h+.112,w+.061*Math.cos(a),.077,.054,.076,colour===pink?blush:colour)
  }
 }
 spray(-.8,2.59,.2,.32,.78,.12,pink)
 spray(-.46,2.59,.2,-.44,.6,.12,blush)
 spray(-.69,2.84,.25,.76,.22,.17,pink)
 for(let j=0;j<8;j++){
  const x=-1.22+j*.322
  spray(x,2.579,.284,.31,.074+.16*Math.sin(j*1.8),.135,pink)
  spray(x,2.555,.283,-.16,.24+.29*Math.cos(j*2.24),.034,j%3?pink:blush)
 }
 for(const t of sides)for(let j=0;j<5;j++){
  spray(t*1.23,2.485,.18-j*.67,-t*.23,.27,-.66,pink)
  spray(t*1.23,1.34,.06-j*.69,-t*.07,.295,-.61,red)
 }

 // Western neighbour. Rough stone courses, inset panelled wood doors,
 // horizontal tiled eaves and a screen above the fascia.
 create('garden-west-wall',entranceX,1)
 function courses(a,c,h,step,m,rough,base=0){
  const n=Math.round(h/step)
  for(let i=0;i<n;i++){
   const size=step*(rough?1.69:2.1)
   for(let j=0,u=a-i%2*size*.5;u<c;j++,u+=size){
    const l=Math.max(a,u),r=Math.min(c,u+size)
    if(r-l<.03)continue
    const f=Math.sin(i*42+j*17.39)
    b((l+r)/2,base+(i+.5)*h/n,.041,r-l-.017,h/n-.013,rough?.138+.052*f:.109,m,.969+f*(rough?.142:.061))
    if(rough&&r-l>.3)b((l+r)/2+.037*f,base+(i+.47)*h/n,.119,(r-l)*.67,h/n*.54,.061,m,.923+.105*f)
   }
  }
 }
 const west=25.52
 b((span+west)/2,1.53,-2.18,west-span,3.06,4.36,joint)
 for(const [a,c] of [[span,3.05],[6.07,west]])courses(a,c,3.05,.291,stone,true)
 b(4.56,1.36,.042,3.02,2.72,.101,umber)
 for(let i=0;i<4;i++){
  const x=3.44+i*.747
  b(x,1.325,.109,.723,2.638,.08,oak,.87+.04*(i%2))
  for(const [y,h] of [[.296,.344],[1.28,1.46],[2.32,.402]]){
   b(x,y,.159,.607,h,.033,walnut)
   b(x,y,.18,.536,h-.079,.029,oak,.91)
  }
  for(let j=0;j<6;j++)b(x-.27+j*.106,.174,.194,.021,.199+.12*Math.sin(i+2*j),.012,stone,.72)
 }
 for(const t of sides)b(4.56+t*.103,1.25,.213,.038,.245,.065,umber)
 b(4.56,2.809,.115,3.34,.273,.298,walnut)
 for(let j=0;j<10;j++)b(4.625,3.09+j*.085,-1.8,7.18,.117,5.12-j*.456,j%2?walnut:oak)
 for(let j=0;j<6;j++)b(4.625,3.94+j*.176,-1.61,6.69,.103,.136,walnut)
 for(let i=0;i<5;i++)b(1.45+i*1.59,4.32,-1.68,.105,1.05,.122,umber)
 b((8.22+west)/2,3.104,-2.06,west-8.22,.159,4.61,metal)

 // Eastern neighbour. Stone plinth, plain service door and curved canopy.
 create('garden-east-wall',entranceX,1)
 const east=-19.5
 b(-4.8,1.95,-2.25,6.9,3.9,4.5,joint)
 courses(-8.25,-span,3.03,.423,slab,false,.86)
 courses(-8.25,-span,.86,.292,stone,true)
 b(-4.8,.906,.129,6.91,.083,.148,joint)
 b(-4.8,3.54,.103,6.92,.129,.095,joint)
 b(-4.8,3.925,-2.21,6.94,.099,4.59,slab)
 for(let j=0;j<9;j++)b(-1.347,.22+j*.43,-2.24,.039,.415,4.45,slab,.96+j%3*.037)
 b(-5.71,1.166,.167,1.07,2.332,.122,joint)
 b(-5.71,1.14,.246,.943,2.238,.055,ivory,.91)
 b(-5.365,1.075,.308,.04,.205,.086,walnut)
 for(let y of [.25,1.19,2.09])b(-6.163,y,.285,.047,.127,.048,metal)
 b((east-8.25)/2,1.665,-2.3,-east-8.25,3.33,4.6,slab)
 b(-13.875,3.38,-2.33,11.35,.135,4.76,metal)
 for(let i=0;i<12;i++){
  const a=(i+.5)*Math.PI/24,d=1.02-.89*Math.cos(a)
  b(-12.72,2.622+.89*Math.sin(a),d/2,8.94,.129,d+.08,ivory,.8+i*.015)
 }
 for(let x of [-10.61,-13.95]){
  b(x,1.68,.073,3.22,1.48,.156,metal)
  for(const t of sides){
   b(x+t*.779,1.68,.162,1.492,1.315,.046,ivory,.84)
   b(x+t*.779,1.68,.189,1.36,1.19,.019,slab,.82)
  }
 }
 for(let x of [-9.07,-15.43]){
  b(x,.3,.464,.77,.6,.625,joint)
  for(let j=-2;j<=2;j++)spray(x,.58,.49,j*.241,.93-.13*Math.abs(j),.13*Math.sin(j),red)
 }
 // Upper white window band seen above the wall, without an inferred sign.
 b(-13.29,4.17,-6.41,11.88,8.34,3.64,ivory)
 b(-13.29,8.37,-6.41,12.08,.147,3.73,1)
 for(let j=0;j<2;j++){
  const y=5.02+2.09*j
  for(let i=0;i<7;i++)windowBay(-18.19+1.627*i,y,-4.585,.942,1.348,metal,2)
  for(let i=0;i<2;i++)b(-7.32,y,-5.51-i*1.65,.094,1.37,.911,glass)
 }
}
