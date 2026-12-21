// Movable details are typical street furniture, not surveyed inventory.
export function streetKit(colors){
 const add=c=>colors.push('#'+c)-1
 const sage=add('60867a'),clay=add('ae6041'),fern=add('44613c'),lime=add('98a840')
 const iron=add('394343'),blue=add('497483'),reed=add('bd9860'),pink=add('c95f65')
 const potters=[clay,7,2,19,blue],green=[fern,27,28,lime]
 const sides=[-1,1]
 let seed=73
 const r=()=>((seed=seed*16807%2147483647)/2147483647)
 function tools(boxes){
  const b=(x,y,z,w,h,d,m,s=1)=>boxes.push([x,y,z,w,h,d,m,s])
  function line(x,y,u,v,z,d,m){
   const count=Math.ceil(Math.hypot(u-x,v-y)/d)
   for(let i=0;i<=count;i++)b(x+(u-x)*i/count,y+(v-y)*i/count,z,d,d,d,m)
  }
  function bike(x,z,paint=blue){
   for(let s of sides){
    const X=x+s*.56
    for(let i=0;i<40;i++){
     const a=i*Math.PI/20
     b(X+.339*Math.cos(a),.405+.339*Math.sin(a),z,.059,.059,.058,16)
     if(i%5===0)line(X,.405,X+.29*Math.cos(a),.405+.29*Math.sin(a),z,.021,6)
    }
    b(X,.404,z,.096,.089,.16,iron)
   }
   line(x-.56,.405,x-.14,.85,z+.035,.046,paint)
   line(x-.14,.85,x+.025,.357,z+.035,.063,paint)
   line(x+.025,.357,x+.409,.856,z+.035,.061,paint)
   line(x+.555,.405,x+.367,1.063,z+.035,.051,paint)
   b(x-.27,.396,z+.061,.6,.075,.067,iron)
   b(x+.123,.84,z,.6,.055,.071,paint)
   b(x-.158,.916,z,.261,.086,.155,14)
   b(x+.38,1.08,z,.051,.054,.54,iron)
   for(let s of sides)b(x+.326,1.087,z+s*.26,.166,.052,.066,14)
   b(x-.61,.787,z,.42,.037,.23,iron)
   b(x+.615,.802,z,.352,.046,.394,iron)
   for(let i=-2;i<=2;i++)b(x+.615+i*.08,.923,z+.18,.026,.24,.026,iron)
   for(let y of [.93,1.043])b(x+.615,y,z+.18,.37,.029,.035,iron)
   for(let s of sides)b(x+.615,1.043,z+s*.12,.356,.029,.035,iron)
  }
  function pot(x,z,k=1,y=.04,flowers=false){
   const m=potters[Math.floor(r()*5)]
   for(let i=0;i<4;i++)b(x,y+k*(.042+i*.08),z,k*(.28+.045*i),k*.083,k*(.28+.045*i),m)
   b(x,y+.332*k,z,.384*k,.027*k,.384*k,30)
   for(let i=0;i<9;i++){
    const h=.18+r()*.42,a=i*2.4
    const X=x+Math.cos(a)*.187*k,Z=z+Math.sin(a)*.187*k
    b(X,y+(.33+h/2)*k,Z,.109*k,h*k,.126*k,green[i%4])
    b(X,y+(.33+h)*k,Z,.178*k,.138*k,.168*k,flowers&&i%2?[pink,7,29][i%3]:green[(i+1)%4])
   }
  }
  function trellis(x,z){
   for(let i=-4;i<=4;i++)b(x+i*.31,1.28,z,.052,2.49,.066,reed)
   for(let j=0;j<8;j++)b(x,.25+j*.31,z+.04,2.64,.052,.046,22)
   for(let i=0;i<5;i++){
    const X=x+(i-2)*.493,y=.39+i%2*.77
    b(X,y,z+.179,.45,.089,.36,22)
    pot(X,z+.21,.82,y+.05,i%2===0)
   }
   for(let i=0;i<70;i++){
    const h=r()*2.34
    b(x+Math.sin(h*4)*.25+(i%2?1:-1),.19+h,z+.11,.15,.16,.112,green[i%4])
   }
  }
  function meter(x,z){
   b(x,1.68,z,.55,.78,.23,2)
   b(x,1.68,z+.128,.473,.692,.052,1)
   b(x,1.817,z+.161,.276,.143,.039,5)
   b(x,1.81,z+.188,.197,.073,.019,26)
   for(let j=0;j<4;j++)b(x,1.427+.044*j,z+.165,.26,.02,.03,2)
   for(let s of sides)b(x+s*.138,.69,z,.047,1.32,.047,iron)
   b(x,2.53,z,.061,1.02,.061,iron)
   b(x+.61,3.04,z,1.29,.061,.061,iron)
  }
  function bench(x,z,y=.05){
   for(let s of sides)b(x+s*.68,y+.233,z,.108,.469,.53,iron)
   for(let j=0;j<4;j++)b(x,y+.5,z+(j-1.5)*.135,1.97,.074,.11,22)
   for(let s of sides)b(x+s*.69,y+.73,z-.25,.077,.59,.076,iron)
   for(let j=0;j<3;j++)b(x,y+.7+j*.155,z-.197,1.97,.124,.078,22)
  }
  return {b,bike,pot,trellis,meter,bench,line}
 }
 function lane(model,i){
  const {b}=tools(model[0])
  // Give the five existing modules different street elevations.
  if(i===1||i===3){
   model[1]=model[1].filter(c=>c.componentId!=='lattice'||(i===1&&c.position[0]===-3))
   if(i===3){
    for(let x of [-2.8,2.8]){
     b(x,2.5,.07,1.37,.79,.194,5)
     for(let j=-5;j<=5;j++)b(x+j*.114,2.5,.189,.045,.81,.057,6)
     b(x,2.07,.14,1.56,.105,.365,1)
    }
   }
  }
  if(i===2||i===4){
   b(0,2.76,.29,2.52,.17,.76,2)
   for(let j=-7;j<=7;j++)b(j*.162,2.878,.32,.079,.112,.8,4)
   for(let t of sides){
    b(t*1.038,1.29,.106,.24,2.58,.41,0)
    b(t*.17,1.38,.224,.087,.13,.058,11)
   }
  }
  if(i===1)b(0,.541,.064,8.99,.116,.155,6)
  for(let s of sides)b(s*4.33,1.55,.091,.162,3.1,.18,2)
 }
 const kits=[]
 for(let i=0;i<13;i++){
  const boxes=[],{b,bike,pot,trellis,meter,bench}=tools(boxes)
  if(i===0||i===6||i===8)bike(i===0?-2.81:2.92,.57,i===6?19:blue)
  if(i===4||i===11)trellis(-2.65,.24)
  if(i===1||i===8||i===10)meter(1.66,.24)
  if(i===5||i===11)bench(2.69,.6)
  if(i%3===0)for(let j=0;j<3;j++)pot(1.75+j*.56,.59,.66+r()*.52,.04,true)
  if(i===7||i===10){
   b(-2.61,.56,.47,1.94,.093,.575,22)
   for(let s of sides)b(-2.61+s*.71,.29,.47,.136,.56,.444,19)
   for(let j=0;j<4;j++)pot(-3.34+j*.465,.47,.79,.61,j%2)
  }
  if(i===2||i===9){
   b(-1.41,1.6,.19,.108,3.2,.13,2)
   for(let y of [.29,2.66])b(-1.41,y,.19,.23,.08,.198,iron)
   for(let x of [2.36,3.69])b(x,.32,1.27,.31,.61,.31,6)
  }
  kits.push([boxes,[]])
 }
 return {tools,kits,lane,sage,iron,clay,reed,fern}
}

