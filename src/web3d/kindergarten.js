// FUNC-VOXEL-01. Street photograph faces east. On the south frontage,
// local +X is west, +Z faces the street. The opening is an estimate,
// distinct from the parcel centroid in the POI catalogue.
export const entranceX=317
export const openingHalf=1.35

export function kindergarten({scene,axis,select,create,b,paint,windowBay,roof,run,sign}){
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
 // The three westward references meet at the return of the taller brick wall.
 const endStone=7.21,endBrick=21.18,west=25.52
 const [soot,clay,brick,lintel,tile,brass,scarlet]=
  '393637 867975 786d69 65524a 494649 b68652 be3526'.split(' ').map(paint)
 const door=4.28
 b((span+endStone)/2,1.55,-2.18,endStone-span,3.1,4.36,joint)
 for(const [a,c] of [[span,door-1.04],[door+1.04,endStone]])courses(a,c,3.1,.302,stone,true)
 courses(door-1.04,door+1.04,.64,.302,stone,true,2.46)
 b(door,1.22,.044,2.16,2.44,.12,umber)
 b(door,.073,.183,2.23,.146,.42,lintel)
 for(const t of sides){
  const x=door+t*.472
  b(door+t*1.01,1.23,.155,.144,2.46,.219,walnut)
  b(x,1.25,.113,.919,2.25,.09,walnut)
  for(const [y,h] of [[.36,.37],[1.26,1.32],[2.133,.367]]){
   b(x,y,.17,.79,h,.033,umber)
   b(x,y,.187,.712,h-.07,.024,oak,y<.5?1.03:.81)
  }
  for(const edge of [-.424,.424])for(let j=0;j<16;j++)
   b(x+edge,.23+j*.134,.18,.023,.023,.021,brass,.68)
  b(x,1.31,.205,.096,.108,.053,umber)
 }
 b(door,2.5,.19,2.49,.224,.36,walnut)
 b(5.91,1.75,.175,.34,.243,.07,brass)
 // Overlapping pitched canopies with a slightly raised central bay.
 for(const [a,c,lift] of [[.85,2.52,0],[2.52,5.96,.17],[5.96,7.43,0]]){
  for(let j=0;j<12;j++){
   const d=5.25-j*.416
   b((a+c)/2,3.12+lift+j*.071,-1.76,c-a,.09,d,walnut)
   b((a+c)/2,3.17+lift+j*.071,-1.76+d/2,c-a,.039,.071,lintel)
  }
  b((a+c)/2,3.045+lift,.73,c-a,.135,.214,umber)
 }
 for(let j=0;j<9;j++)b(2.21,3.93+j*.134,-1.63,1.97,.086,.124,walnut)
 for(const x of [1.3,3.12])b(x,4.35,-1.72,.105,1.4,.12,umber)
 // Decorations in the supplied view, without implying year-round placement.
 function lantern(x,y,v,k){
  for(const [dy,w] of [[0,.53],[-.126,.391],[.126,.391]])
   b(x,y+dy*k,v,w*k,.156*k,w*k,scarlet,dy?.85:1)
  for(const t of sides){
   b(x,y+t*.203*k,v,.165*k,.064*k,.165*k,brass)
   b(x+t*.105*k,y,v+.267*k,.016*k,.18*k,.013*k,wine)
  }
 }
 for(const t of sides){
  const x=door+1.39*t
  b(x,2.99,.604,.024,.34,.024,umber)
  lantern(x,2.668,.604,1)
  b(x,2.235,.604,.031,.43,.031,scarlet)
  for(let i=0;i<5;i++)lantern(t*1.08,2.274-i*.235,.419,.526)
  b(t*1.08,1.89,.419,.018,1.31,.019,brass)
 }
 b(1.92,2.85,.96,.154,5.7,.154,metal)
 b(1.92,5.38,.96,.132,.097,.94,soot)
 for(const x of [-8.1,west])b(x,2.72,.96,.13,5.44,.13,metal)
 for(const x of [-8.1,west])b(x,5.37,.96,.13,.09,.84,soot)
 for(const t of sides){
  b(1.92,5.5,.96+t*.35,.089,.18,.096,ivory)
  run(-8.1,west,.24,(x,j,d)=>{
   const u=x<1.92?(1.92-x)/10.02:(x-1.92)/(west-1.92)
   b(x,5.59-u*.19-1.03*u*(1-u),.96+t*.35,d+.01,.025,.026,soot)
  })
 }
 b(1.92,4.78,.96,.42,.63,.241,soot)
 for(let i=0;i<3;i++)b(1.92,4.64+i*.13,1.091,.35,.03,.027,metal)

 // Warm grey brickwork returns towards the kerb. Leave the two openings
 // out of the actual brick courses so the timber frames sit in shadow.
 const windows=[13.07,18.71],face=.54
 b((endStone+endBrick)/2,1.89,-2.03,endBrick-endStone,3.78,4.66,soot)
 for(let j=0;j<36;j++){
  const y=(j+.5)*.105
  for(let i=0,u=endStone-j%2*.134;u<endBrick;i++,u+=.268){
   let a=Math.max(endStone,u),c=Math.min(endBrick,u+.268)
   if(j>=18&&j<29)for(const x of windows){
    if(a<x+.82&&c>x-.82){
     if(a<x-.82)c=x-.82
     else a=x+.82
    }
   }
   if(c-a<.017)continue
   const f=Math.sin(i*2.36+j*3.17+i*j*.73)
   b((a+c)/2,y,face-.098,c-a-.012,.095,.192+.018*f,brick,.98+.136*f+.048*Math.sin(i*.42+j*.17))
  }
  b(endStone+.044,y,.144,.092,.098,.73,brick,.93+.071*Math.cos(j))
 }
 for(const x of windows){
  b(x,2.468,.387,1.74,1.187,.135,umber)
  for(const t of sides)b(x+t*.784,2.468,.483,.079,1.155,.111,umber)
  b(x,2.465,.466,1.482,1.025,.037,lintel)
  for(let j=0;j<9;j++)b(x,2.028+j*.109,.49,1.44,.102,.016,clay,.72+.04*Math.cos(j))
  b(x,3.165,.538,2.48,.249,.173,lintel)
  b(x,1.869,.548,1.812,.092,.183,lintel)
  for(const t of sides)b(x+t*.63,3.145,.63,.043,.043,.028,soot)
 }
 roof(endStone,endBrick,3.84)
 b((endStone+endBrick)/2,3.738,.59,endBrick-endStone,.151,.31,soot)
 run(endStone,endBrick,.206,(x,j)=>{
  b(x,3.69,.72,.108,.116,.235,lintel)
  b(x,3.842,.62,.156,.13,.65,tile,j%2?.92:1)
  b(x,3.855,.948,.083,.064,.026,soot)
 })
 // Low adjoining bay with three transoms and a red paper diamond.
 const mid=(endBrick+west)/2
 b(mid,1.54,-2.23,west-endBrick,3.08,4.22,clay)
 for(const t of sides)b(mid+t*1.842,1.54,.056,.651,3.08,.41,brick)
 b(mid,1.44,.012,3.06,2.79,.283,umber)
 for(let i=0;i<3;i++){
  const x=mid+(i-1)*.975
  b(x,1.352,.161,.889,1.62,.062,i?walnut:stone)
  for(const t of sides){
   b(x+t*.441,1.42,.224,.076,2.53,.094,walnut)
   for(let k=0;k<3;k++){
    b(x+t*(.355-k*.063),2.446,.23,.032,.305,.045,oak)
    b(x,2.446+t*(.15-k*.064),.227,.754,.026,.042,oak)
   }
   b(x+t*.326,1.37,.224,.038,1.51,.049,umber)
   for(const y of [.81,1.92])b(x+t*.316,y,.239,.231,.037,.065,umber)
  }
 }
 for(const y of [.49,2.18,2.72])b(mid,y,.205,3.04,.094,.14,walnut)
 for(let j=-8;j<=8;j++)b(mid-.975,1.39+j*.036,.254,.613-Math.abs(j)*.072,.038,.025,scarlet)
 sign('福',mid-.963,1.39,.279,.327,.357,brass)
 for(let j=0;j<9;j++)b(mid,3.1+j*.065,-1.79,west-endBrick+.09,.089,4.72-j*.48,tile)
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
