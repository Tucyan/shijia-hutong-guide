import {west} from './west.js'
import {streetKit} from './street.js'
import {facades} from './facades.js'
// Autumn display geometry, local +Z faces the visitor. Original model boxes stay editable.
export function autumn(data,plate){
 const {models,components,colors}=data
 const color=hex=>colors.push('#'+hex)-1
 const ruby=color('b73924'),wood=color('67281d'),teal=23,gold=24,ink=5,tile=4,stone=7
 colors[0]='#9da5a6';colors[1]='#b4bbb9';colors[2]='#707d84';colors[4]='#405064'
 colors[13]='#cc3821';colors[14]='#533126';colors[29]='#ffc528';colors[10]='#bebaae'
 const foliage=['546d37','79913e','395838','9eaf49'].map(color)
 const autumn=['ffbd17','ffd236','f7a616','ffcf28','dd7217','f69217'].map(color)
 const kit=streetKit(colors)
 let seed=31415
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 let boxes=[]
 const b=(x,y,z,w,h,d,m,s=1)=>boxes.push([x,y,z,w,h,d,m,s])
 const sides=[-1,1]
 function canopy(x,y,z,w,d,gate,address=0){
  const liftScale=({55:.27,51:.32,45:.86,24:.16,53:.29,47:.41})[address]??1
  const rise=({55:1.16,51:1.04,45:.81,24:.73,53:.77,47:.91})[address]??.83
  const nx=Math.round(w/.212),dx=w/nx
  const nz=Math.ceil(d/.46),dz=d/(2*nz)
  for(let i=0;i<nx;i++){
   const X=x-w/2+(i+.5)*dx
   const edge=Math.min(i,nx-i-1),lift=gate?liftScale*([.45,.29,.17,.08,.04][edge]||0):0
   for(let side of sides){
    for(let j=0;j<nz;j++){
     const v=j/nz
     const Y=y+lift+rise*(.32*v+.68*v*v)
     const Z=z+side*(d/2-(j+.5)*dz)
     if(i===0){
      const h=Y-y+.34-lift
      b(x,y-.34+h/2,Z,w-.64,h,dz+.006,gate?ink:0)
      if(gate){
       for(let e of sides){
        for(let l=0;l<3;l++)b(x+e*(w/2-.38-l*dx),Y-.2+[.33,.19,.11][l]/2,Z,dx,.32,dz+.006,ink)
       }
      }
     }
     const s=.88+rand()*.23
     b(X,Y,Z,dx+.001,.32,dz+.003,tile,s)
     b(X,Y+.17,Z,dx*.47,.086,dz+.012,tile,s*1.14)
     if(j===0){
      b(X,Y-.075,Z+side*dz*.5,dx*.82,.17,.13,ink)
      b(X,Y-.053,Z+side*(dz*.5+.07),dx*.46,.085,.026,2)
      b(X,Y-.235,Z,dx*.58,.14,.46,gate?ruby:ink)
      b(X,Y-.235,Z+side*.236,dx*.41,.079,.023,gate?gold:stone)
     }
     if(gate&&edge===0)b(X,Y-.31,Z,dx,.52,dz+.008,ink)
    }
   }
   const ridge=y+lift+rise
   b(X,ridge,z,dx+.002,.39,.38,ink)
   b(X,ridge+.21,z,dx+.003,.11,.43,tile,1.2)
   if(edge<2&&gate&&address===45){
    b(X,ridge+.36,z,dx,.23,.31,tile)
    b(X,ridge+.51,z,dx+.05,.11,.38,ink)
   }
  }
 }
 function tree(x,z,k){
  function branch(a,c,d,e,f,g,w){
   let n=Math.ceil(Math.hypot(a-e,c-f,d-g)/w*1.5)
   for(let i=0;i<=n;i++){
    let v=i/n
    b(x+k*(a+(e-a)*v),k*(c+(f-c)*v),z+k*(d+(g-d)*v),k*w,k*w,k*w,30)
   }
  }
  branch(0,.18,0,.16,3.8,0,.36)
  branch(.12,2.2,0,-1.06,4.2,.15,.21)
  branch(.14,2.9,0,1.21,4.29,-.35,.25)
  branch(.14,3,0,.6,5,.62,.22)
  for(let [cx,cy,cz,r] of [[-.92,4.72,.11,1.18],[.93,4.94,-.22,1.24],[.11,5.84,.02,1.41],[.15,4.99,.73,1.08]]){
   for(let i=0;i<195;i++){
    const u=rand()*2-1,v=rand()*2-1,t=rand()*2-1
    if(u*u+v*v+t*t>1)continue
    const w=k*(.21+rand()*.37)
    b(x+k*(cx+u*r),k*(cy+.93*v*r),z+k*(cz+t*r),w,w,w,autumn[(v<-.28?4:0)+Math.floor(rand()*(v<-.28?2:4))])
   }
  }
 }
 function lamp(x,z){
  for(const [y,w,h,c] of [[.27,.31,.54,ink],[1.87,.12,3.08,ink],[3.32,.5,.13,ink],[3.69,.4,.65,gold],[4,.57,.12,ink],[4.13,.36,.14,ink],[4.29,.11,.2,ink]])b(x,y,z,w,h,w,c)
  for(let s of sides)for(let t of sides)b(x+s*.2,3.69,z+t*.2,.05,.68,.05,ink)
 }
 boxes=components.garden[0]
 b(0,.39,0,2.51,.08,.67,wood)
 for(let i=0;i<90;i++)b(rand()*2.3-1.15,.5+rand()*.26,rand()*.47-.23,.18,.23,.2,foliage[Math.floor(rand()*4)])
 boxes=components.lattice[0]
 for(const x of [-.68,.68])for(const y of [-.57,.55])b(x,y,.15,.084,.1,.048,gold)
 for(let side of sides)b(side*.7,0,.14,.068,1.45,.067,wood)
 boxes=components.drum[0]
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(Math.abs(i)+Math.abs(j)===2)b(i*.067,.77+j*.067,.357,.069,.069,.045,stone,1.15)
 for(let [id,[key,num]] of Object.entries(data.places)){
  const n=parseInt(num),model=models[key]
  if(plate&&plate!==n)continue
  const gate=[55,53,51,45,24,47].includes(n)
  if(gate){
   boxes=model[0]=model[0].filter(([x,y,z,w,h,d,m])=>!(
    (Math.abs(z+1.43)<.02&&y>4.21&&y<6)||
    (Math.abs(z+2.28)<.01&&y>3.34)||
    (Math.abs(z-.62)<.001&&y>4)
   ))
   canopy(0,4.55,-1.43,6.62,5.22,true,n)
   for(let side of sides){
    const start=boxes.length
    canopy(side*5.88,3.54,-2.28,6.6,5.24,false)
    for(let j=start;j<boxes.length;j++)boxes[j].wing=true
    b(side*5.88,3.3,.045,6.2,.16,.22,ink)
    b(side*5.88,.7,.05,6.2,.09,.19,1)
    b(side*2.6,3.82,.15,.65,.88,.62,0)
    for(let j=0;j<4;j++)b(side*2.56,3.45+.19*j,.48,.54,.14,.08,2,1.06)
    for(let j=0;j<5;j++){
     b(side*1.72,3.26+j*.106,.5,.46+j*.155,.103,.45,n===45?15:j%2?wood:teal)
     b(side*1.72,3.26+j*.106,.739,.38+j*.155,.03,.04,n===45?16:gold)
    }
    if(n!==45)for(let j=0;j<6;j++)b(side*(.156+j*.216),.57,-.236,.053,.056,.046,gold)
   }
   const trim=n===45?15:n===24?14:teal
   b(0,4.19,.65,5.89,.22,.28,trim)
   b(0,4.33,.65,6.05,.089,.34,n===45?16:wood)
   for(let j=-13;j<=13;j++){
    b(j*.212,4.19,.806,.094,.093,.045,n===45?16:gold)
    b(j*.212,4.345,.83,.082,.055,.04,stone)
   }
   if(n===55||n===51){
    for(let s of sides){
     b(s*1.86,1.96,.53,.235,3.26,.26,n===51?ruby:wood)
     b(s*1.86,.31,.54,.38,.62,.39,stone)
    }
   }
   if(n===24){
    for(const side of sides){
     for(let j=0;j<11;j++)b(side*(3.14+.52*j),3.11,.22,.085,.32,.17,wood)
     b(side*5.78,2.93,.22,5.71,.094,.19,wood)
    }
   }
  }
 }
 // Features visible in the handover photos. Leave the rear halls schematic.
 for(const [id,[key,num]] of Object.entries(data.places)){
  const n=parseInt(num),model=models[key]
  if(plate&&plate!==n)continue
  const remove=fn=>{boxes=model[0]=model[0].filter(v=>!fn(...v))}
  boxes=model[0]
  const panel=(x,y,z,w,h,m)=>{
   b(x,y,z,w,h,.12,m)
   for(let t of sides){
    b(x+t*w*.46,y,z+.075,.054,h,.055,wood)
    b(x,y+t*h*.46,z+.075,w,.054,.055,wood)
   }
  }
  if([45,55,51,24,53,11,20,41].includes(n)){
   model[1]=model[1].filter(c=>!(c.componentId==='lattice'&&c.position[2]===0))
   for(let s of sides){
    if(n===20||n===41||n===55||n===45)continue
    if(n===51&&s>0){
     panel(5,.99,.1,1.18,2,16)
     continue
    }
    for(let X of n===24?[5.4]:[4.47,7.2]){
     const x=X*s
     if(n===24){
      panel(x,2.27,.11,1.58,1.08,5)
      for(let i=-6;i<=6;i++){
       b(x+i*.11,2.27,.214,.036,.95,.053,2)
       if(Math.abs(i)<4)b(x,2.27+i*.12,.218,1.43,.027,.037,2)
      }
     }else model[1].push({componentId:'lattice',position:[x,2.31,.04],scale:n===53?.72:.81})
    }
   }
  }
  if([45,55,24,11,8].includes(n)){
   remove((x,y,z,w,h,d,m)=>Math.abs(x)<1.5&&z>-.65&&z<-.1&&y<3.34)
   const paint=n===24?14:n===45?15:ruby
   for(let t of sides){
    const slide=[24,11,8,55].includes(n)&&t>0
    if(slide){
     for(let j=0;j<6;j++)b(.24+.213*j,1.77,-.69,.208,3.16,.19,paint,.94+rand()*.15)
     for(let y of [.52,2.86])b(.78,y,-.57,1.28,.09,.055,wood)
     b(.31,1.71,-.532,.11,.17,.067,12)
    }else{
     b(t*1.36,1.77,-1.17,.16,3.23,1.67,paint,1.17)
     for(let y of [.6,1.33,2.96])b(t*1.26,y,-1.17,.058,.095,1.65,16)
    }
   }
   if(plate&&!location.hash.includes('court')){
    b(0,1.56,-5.14,6.4,3.12,.22,0)
    b(0,3.15,-5.14,6.63,.18,.42,tile)
    if(n===24)model[1].push({componentId:'lattice',position:[0,1.84,-5],scale:1.23})
    else model[1].push({componentId:'garden',position:[-.55,0,-4.37]})
   }
  }
  if(n===45||n===55){
   remove((x,y,z,w,h,d,m)=>Math.abs(x)>3&&z>=.17&&z<=.23&&h>2.9)
   const lac=n===45?ruby:wood
   for(let t of sides){
    const x=t*1.68
    panel(x,1.94,.52,.57,3.19,lac)
    for(let y of [1,1.64,2.94])b(x,y,.62,.59,.11,.07,n===45?16:28)
    for(let j=0;j<3;j++){
     b(t*(1.27+j*.07),3.11,.68,.092,.79,.18,lac)
     b(t*(1.27+j*.07),2.7,.68,.11,.18,.23,ruby)
    }
    if(n===55){
     b(t*3.98,1.89,.098,.97,.66,.14,2)
     b(t*3.98,1.89,.18,.78,.51,.06,7)
    }
   }
   for(let y of [3.16,3.84])b(0,y,.76,3.87,.164,.24,lac)
   for(let x of [-1.17,0,1.17])b(x,3.49,.76,.126,.58,.2,lac)
   if(n===45)for(let x of [-.95,.95])b(x,1.74,-2.4,.29,3.48,.29,teal,.63)
  }
  if(n===51){
   for(let t of sides)b(t*1.8,1.73,.52,.48,3.48,.21,0)
   for(let box of boxes)if(Math.abs(box[0])<=1.49&&box[2]<-.1&&box[2]>-.62&&box[1]<3.31)box[2]-=.86
  }
  if(n===53){
   remove((x,y,z,w,h,d,m)=>x===-2.8&&z===1.18)
   b(0,3.35,.47,4.16,.31,.54,8)
   for(let t of sides){
    b(t*1.75,1.73,.55,.53,2.91,.147,13)
    for(let dx of [-.19,.19])b(t*1.75+dx,1.73,.64,.022,2.66,.029,gold)
    for(let y of [.4,1.14,1.26,3.06])b(t*1.75,y,.64,.39,.024,.028,gold)
   }
   b(3.05,.73,1.36,.96,1.43,.29,6)
   b(3.05,.74,1.519,.78,1.13,.05,8)
   b(3.05,.07,1.36,1.13,.14,.45,2)
  }
  if(n===24){
   remove((x,y,z,w,h,d,m)=>Math.abs(x)>1.44&&Math.abs(x)<1.93&&z>.4&&z<.48)
   for(let t of sides){
    b(t*1.69,1.95,.5,.34,3.16,.22,14)
    for(let j=0;j<4;j++)b(t*(1.52-j*.069),3.19+j*.08,.64,.27+j*.135,.098,.16,14)
   }
   for(let x of [-.75,-.25,.25,.75])b(x,3.29,.83,.175,.148,.2,14)
  }
  if(n===20||n===41){
   remove((x,y,z,w,h,d,m)=>z> -5.19&&y>.09&&!(Math.abs(x)>8.6&&z< -4))
   model[1]=model[1].filter(c=>c.position[2]<-4)
   const M=n===41?19:0
   for(let t of sides){
    b(t*6,1.65,-.35,6,3.3,.78,M)
    b(t*6,3.39,-.35,6.07,.18,1.02,2)
    b(t*2.8,1.92,-.3,.84,3.84,1.25,M)
    for(let j=0;j<3;j++)b(t*2.8,3.84+j*.14,-.3,1.24-j*.17,.16,1.55-j*.15,2)
    if(n===41){
     b(t*2.8,2.64,.47,.35,.63,.29,gold)
     b(t*2.8,2.99,.47,.48,.1,.4,ink)
     for(let j=0;j<17;j++){
      const h=3.43-.036*j
      b(t*(.072+j*.143),h/2,-.29,.105,h,.17,16)
      b(t*(.072+j*.143),h,-.29,.143,.093,.24,5)
     }
     for(let y of [.39,1.75,2.76])b(t*1.23,y,-.17,2.42,.086,.13,16)
    }else{
     b(t*2.3,1.56,-1.58,.18,3.12,2.81,19)
     for(let y of [.18,2.93])b(t*2.3,y,-1.58,.23,.11,2.92,5)
    }
   }
   if(n===20){
    // The vine runs up the rear wall, with stepped branches between window bays.
    for(let lane of [-7.53,1.49,7.53]){
     let u=lane
     for(let j=0;j<61;j++){
      u+=(rand()-.5)*.23
      b(u,.24+j*.216,-12.49,.09,.26,.095,30)
      for(let t of sides)b(u+t*rand()*.34,.25+j*.216,-12.42,.21,.18,.15,foliage[j%4])
     }
    }
    panel(4.72,1.81,.17,2.41,1.29,8)
    for(let i=0;i<3;i++)b(4+i*.72,1.81,.244,.61,.91,.035,33)
    remove((x,y,z,w,h,d,m)=>m===27&&z< -10&&Math.abs(x)>9)
   }else{
    for(let t of sides){
     // Return the timber gallery around both wings.
     for(let j=0;j<4;j++){
      const x=t*(4.19+j*1.22)
      panel(x,1.84,-4.93,1.12,2.48,26)
      for(let y of [1.19,2.56])b(x,y,-4.82,1.14,.072,.11,22)
     }
     for(let j=0;j<6;j++)b(t*(3.29+j*1.07),.31,-4.51,1.06,.61,1.04,22)
     for(let j=0;j<28;j++)b(t*(3.38+j*.18),3.19,-4.62,.12,.16,1.31,22)
     b(t*3.02,1.71,-11,.2,3.42,12,14)
     for(let j=0;j<6;j++)model[1].push({componentId:'lattice',position:[t*2.9,1.9,-6.2-j*1.91],yawDeg:-90*t})
     for(let j=0;j<5;j++)model[1].push({componentId:'garden',position:[t*2.21,.47,-6.14-j*2.2],yawDeg:-90*t,scale:.85})
    }
   }
  }
  if(n===59){
   remove((x,y,z,w,h,d,m)=>y>4.59&&w===5.55)
   for(const box of boxes){
    if(box[2]===1.165)box[2]=1.14
    if(box[2]===.93)box[5]=.26
    if(box[2]===1.09&&box[3]===5.55)box[6]=17
   }
   for(let t of sides){
    for(let i=0;i<9;i++)b(t*6.76,3.9+.19*i,.29-i*.004,1.14,.117,.24,8)
    for(let j=0;j<2;j++)b(t*(4.03+j*.52),2.04,.097,.44,.86,.085,26,.52)
   }
  }

 }
 // Smaller tiles for the rear halls and a real parapet for the two masonry blocks.
 for(const [id,[key,num]] of Object.entries(data.places)){
  const n=parseInt(num),model=models[key]
  if(plate&&plate!==n)continue
  const roofs=model[0].filter(([x,y,z,w,h,d,m])=>m===tile&&h===.24&&d>3.5&&w>4&&y<4.5)
  const first=new Map()
  for(let box of roofs){
   const [x,y,z]=box,k=x+'/'+z
   if(!first.has(k))first.set(k,box)
  }
  for(let [x,y,z,w,h,d] of first.values()){
   if(z< -5&&!plate)continue
   if(!location.hash.includes('court')&&plate&&z< -5)continue
   
   boxes=model[0]=model[0].filter(([a,c,e,f,g,h,m])=>{
    if(Math.abs(e-z)>.002||c<y-.01||c>y+1.7)return true
    if(a===x&&((m===tile&&g===.24)||(m===ink&&g===.23)))return false
    return !(m===2&&g===.24&&Math.abs(Math.abs(a-x)-w/2+.11)<.02)
   })
   canopy(x,y+.09,z,w,d,false)
  }
  boxes=model[0]
  if(n===11||n===20){
   const h=n===11?6.36:15.9
   for(let t of sides){
    b(0,h+.43,-17+t*3.99,18.4,.34,.23,19)
    b(0,h+.62,-17+t*3.99,18.6,.09,.37,stone)
    b(t*8.99,h+.43,-17,.25,.34,8,19)
    b(t*8.99,h+.62,-17,.34,.09,8,stone)
    for(let floor=0;floor<(n===11?2:5);floor++){
     for(let j=0;j<2;j++){
      b(t*9.04,1.64+floor*3.18,-18.8+j*3.6,.2,2,1.58,19)
      b(t*9.15,1.64+floor*3.18,-18.8+j*3.6,.08,1.74,1.33,26,.7)
      for(let dz of [-.4,0,.4])b(t*9.21,1.64+floor*3.18,-18.8+j*3.6+dz,.05,1.75,.05,wood)
     }
    }
   }
   if(n===11){
    for(let j=-2;j<=2;j++){
     b(j*3,3.26,-12.86,.32,6.52,.35,19)
     for(let y of [.28,3.17,6.17])b(j*3,y,-12.79,.6,.26,.43,stone)
    }
    for(let j=-30;j<=30;j++)b(j*.29,3.56,-12.35,.115,.66,.113,stone)
    for(let y of [3.22,3.93])b(0,y,-12.35,17.9,.11,.34,19)
   }
  }
  if(n===59){
   for(let i=0;i<9;i++){
    for(let t of sides)for(let j=0;j<4;j++)b(t*(6.16+j*.117),3.9+.19*i,.91-j*.141,.16,.117,.21,17,1.1)
   }
   for(let s of sides){
    b(s*8,3.15,-1,7.14,.17,2.19,2)
    for(let i=0;i<7;i++){
     b(s*(5.5+i*.88),1.6,.13,.078,2.86,.16,1)
    }
   }
   for(let i=-14;i<=14;i++)b(i*.387,5.4,-1,.21,.14,3.86,17,1.1)
  }
  if(n===22){
   model[1]=model[1].filter(c=>!(c.componentId==='lattice'&&c.position[0]>2))
   for(const block of boxes){
    if(block[0]===3.22&&block[2]===.39){block[2]=.209;block[5]=.25}
    if(block[0]===3.22&&block[2]===.5)block[2]=.35
    if(block[0]===2.15&&block[1]===1.69){block[0]=1.27;block[3]=2.24}
   }
   b(3.22,1.33,.29,1.73,2.66,.09,21)
   b(3.22,1.77,.411,.044,1.8,.051,21)
   b(3.22,2.19,.411,1.32,.051,.055,21)
   b(2.71,1.29,.449,.064,.4,.068,gold)
   b(3.22,.48,.34,1.38,.48,.121,19)
   b(3.22,.074,.49,1.87,.148,.65,6)
   for(let t of sides)for(let y of [2.88,3.58])b(t*2.15,y,.218,3.98,.038,.034,stone)
   for(let x of [-2.55,.39]){
    for(let i=-4;i<=4;i++)b(x+i*.216,.81,.84,.045,.52,.061,21)
    for(let t of sides)b(x+t*.98,.68,.97,.056,.31,.51,21)
   }
   b(0,1.34,.24,.34,.41,.28,21)
   b(0,1.44,.41,.24,.05,.06,ink)

   for(let i=0;i<33;i++){
    const a=i*2.39,r=.69-i*.019
    b(-3.19+r*Math.cos(a),2.12+r*Math.sin(a),.88+i*.012,.24,.24,.16,ruby,1.18-i*.014)
   }
   for(let t of sides)b(-3.19+t*.21,1.19,.69,.36,.16,.16,28)
  }
 }
 facades(data,plate,kit)
 // Recess the mortar core, then bond actual brick courses across front and returns.
 const grey=['92999b','9fa5a3','a9acab','949ea2','abb0ac','93999a','999e9b'].map(color)
 const skirt=['737d81','858b8c','748086'].map(color)
 const mortar=color('626b71')
 for(const [id,[key,num]] of Object.entries(data.places)){
  if(plate&&parseInt(num)!==plate)continue
  const model=models[key]
  boxes=model[0]
  for(const box of boxes.slice()){
   const [x,y,z,w,h,d,m]=box
   if(![0,1,19,31,20,17,8].includes(m)||h<1.6||d<.23||w<.25)continue
   if(!plate&&z< -5&&h<6)continue
   const rows=Math.round(h/.205),step=h/rows
   box[6]=m===0||m===1?mortar:m
   box[7]=.83
   box[3]-=.061;box[5]-=.061
   const brick=color(colors[m].slice(1))
   function course(side,isEnd,j){
    const length=isEnd?d:w
    const start=-length/2,end=length/2
    const palette=m===0||m===1?(j<4?skirt:grey):[brick]
    const plinth=j<4&&h<6
    const unit=.56
    for(let u=start-((j+Number(isEnd))%2)*unit/2;u<end-.02;u+=unit){
     const a=Math.max(start,u),c=Math.min(end,u+unit)
     const len=c-a-.019
     if(len<.035)continue
     const shift=(a+c)/2
     const thickness=.053+rand()*.039+(plinth?.045:0)
     const offset=side*((isEnd?w:d)/2-.045+thickness/2)
     const tone=palette[Math.floor(rand()*palette.length)]
     b(x+(isEnd?offset:shift),y-h/2+(j+.5)*step,z+(isEnd?shift:offset),
       isEnd?thickness:len,step-.018,isEnd?len:thickness,tone,.969+.068*rand())
    }
   }
   for(let j=0;j<rows;j++){
    course(1,false,j)
    if(plate||d>2){
     course(1,true,j);course(-1,true,j)
    }
    if(plate&&location.hash.includes('court'))course(-1,false,j)
   }
  }
 }
 // Preserve the street tree silhouettes while adding small clusters at the crown.
 for(const name of ['persimmon','crabapple','locust','ginkgo']){
  boxes=components[name][0]
  for(const [x,y,z,w,h,d,m] of boxes.slice()){
   if(![27,28,29].includes(m)||w<.81)continue
   for(let j=0;j<4;j++){
    const tone=m===29?autumn[j]:foliage[j]
    b(x+rand()*w-w/2,y+.53+rand()*.25,z+rand()*d-d/2,.42,.43,.41,tone)
   }
  }
 }
 west(data,plate,kit,rand)
 if(!plate){
  for(let i=0;i<5;i++){
   const model=models['lane-'+i]
   kit.lane(model,i)
   const high=models['close-'+i]=[model[0].slice(),[]]
   boxes=high[0]
   const h=3+i*.14
   for(let j=0;j<Math.round(h/.2);j++){
    for(let l=-4.5-(j%2)*.28;l<4.49;l+=.56){
     const x=Math.max(-4.5,l),r=Math.min(4.5,l+.56)
     if(r-x<.05)continue
     b((x+r)/2,j*.2+.1,j<3?.061:.017,r-x-.018,.186,.048+rand()*.029,j<3?skirt[j]:grey[Math.floor(rand()*7)])
    }
   }
   for(let j=0;j<42;j++){
    const x=-4.4+j*.215
    b(x,h-.043,.33,.14,.15,.36,ink)
    b(x,h-.042,.52,.081,.073,.035,stone)
   }
   high[0]=boxes.slice(model[0].length)
  }
  data.kits=kit.kits
  return
 }
 const [key]=data.places['yard-'+plate]
 const model=models[key],full=location.hash.includes('court')
 // Cut the museum plate at the rear face of the new street wall.
 const back=full?(plate===41?21:33):plate===24?4.56:[11,20].includes(plate)?21:plate===59?6.1:5.36
 const front=4.3,w=plate===51?16.2:plate===59?26:plate===22?14:plate===20?46:20.2
 boxes=model[0]=model[0].flatMap(([x,y,z,a,h,d,m,s])=>{
  if(z+d/2<=-back+1e-6)return []
  // Avoid clipping the very front row of the next hall into a facade-only cutaway.
  if(back===5.36&&Math.abs(x)>3.4&&z< -5.06&&y>3)return []
  if(z-d/2< -back){d=z+d/2+back;z=-back+d/2}
  return [[x,y,z,a,h,d,m,s]]
 })
 model[1]=model[1].filter(c=>c.position[2]>=-back)
 if(plate===20)for(const v of boxes)v[0]-=8.8
 if((full||plate===11)&&plate!==20){
  for(let t of sides){
   for(let j=0;j<3;j++){
    const z=-3.8-j*2.47
    if(plate===41)continue
    model[1].push({componentId:'garden',position:[t*(plate===24?3.64:7.89),.08,z],yawDeg:-90*t,scale:.93})
   }
  }
 }
 if(full){
  for(let [x,z] of [[2,-9],[-2,-8],[2,-23]]){
   if(-z>back-3)continue
   for(let i=0;i<85;i++)b(x+rand()*2-1,.13,z+rand()*2-1,.056,.029,.096,autumn[Math.floor(rand()*6)])
  }
  for(let z=-1;z> -back;z-=.64){
   for(let x=-1;x<=1;x++)b(x*.65,.081,z,.621,.036,.612,stone,.9+rand()*.09)
  }
 }
 const depth=front+back,mid=(front-back)/2
 for(let [y,h,m] of [[-.49,.38,12],[-.266,.074,11],[-.137,.19,2]])b(0,y,mid,w,h,depth,m)
 b(0,-.02,mid,w-.05,.068,depth-.04,10)
 b(0,.038,2.32,w-.06,.09,.225,stone)
 for(let j=0;j<6;j++){
  for(let i=-w/2+(j%2)*-.6;i<w/2;i+=1.2){
   const l=Math.max(-w/2+.03,i),r=Math.min(w/2-.03,i+1.2)
   if(r-l>.05)b((l+r)/2,.012,.36+j*.71,r-l-.023,.019,.688,10,.958+.087*rand())
  }
 }
 const side=[51,24,11,41].includes(plate)?1:-1
 const at=side*(w/2-.89)
 tree(at,1.38,({59:1.16,45:.83,51:1.13,24:1.08,22:.76,55:.91})[plate]??.96)
 if([22,24,53,59,41].includes(plate))lamp(at-side*1.24,1.92)
 for(let i=0;i<310;i++){
  const x=(rand()-.5)*(w-.28),z=.25+rand()*3.85
  if(Math.abs(x)<2.5&&z<1.8)continue
  b(x,z>2.17&&z<2.47?.099:.032,z,.04+.109*rand(),.023,.084,autumn[Math.floor(rand()*6)])
 }
 return model
}
