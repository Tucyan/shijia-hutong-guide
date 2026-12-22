// Local elevations based on the reference set. Adjust openings before laying brick.
export function facades(data,plate,kit){
 const {models,places}=data
 const sides=[-1,1]
 const {sage,iron,clay,reed,fern}=kit
 for(const [uid,[key,num]] of Object.entries(places)){
  const n=parseInt(num)
  if(plate&&n!==plate)continue
  const model=models[key]
  const {b,bike,pot,trellis,meter,bench,line}=kit.tools(model[0])
  const part=(componentId,x,y,z,scale=1)=>model[1].push({componentId,position:[x,y,z],scale})
  model[1]=model[1].filter(c=>c.componentId!=='garden'||c.position[2]<0||n===22)
  const profile={
   // gate width, entrance offset, height, west and east wing heights
   55:[.91,1.47,1.015,.82,.86],51:[.92,-.86,.945,.94,.85],
   45:[.82,.46,1.018,.7,.74],53:[1.08,-.42,1,.93,.94],
   24:[.96,.79,1.035,1.06,1.03],47:[.83,-.39,1,.99,1.02]
  }[n]
  if(profile){
   const [scale,shift,height,left,right]=profile
   function remap(x){
    if(Math.abs(x)<=2.98)return shift+x*scale
    const edge=Math.sign(x)*9
    return edge+(x-edge)*(9-2.98*scale-Math.sign(x)*shift)/6.02
   }
   for(const v of model[0]){
    const [x,y,z,w,h,d,m]=v
    if(z< -5.05||d>10||y<.08&&w>12)continue
    const wing=v.wing||Math.abs(x)>3.32
    const sy=wing?(x<0?left:right):height
    const a=remap(x-w/2),c=remap(x+w/2)
    v[0]=(a+c)/2;v[3]=c-a;v[1]*=sy;v[4]*=sy
    if(n===51&&!wing&&[15,16,23,13].includes(m)&&y>3.18)v[6]=sage
    if(n===24&&!wing&&[23,24].includes(m)&&y<4.19&&z!==.735)v[6]=14
    if(n===45&&wing&&y>2.7&&m===5)v[6]=2
   }
   for(const c of model[1]){
    if(c.position[2]<-4)continue
    const x=c.position[0]
    c.position[0]=remap(x)
    c.position[1]*=Math.abs(x)>3?(x<0?left:right):height
    if(c.componentId==='lantern'&&n===24)c.position[0]=shift+Math.sign(x)*1.25
   }
   if(n===55){
    // Blank grey wall, framed recessed panels and a dark timber lintel.
    for(let x of [-7.3,-4.86,-2.42,5.23,7.51]){
     for(let t of sides){
      b(x+t*.976,1.51,.09,.088,1.85,.13,2)
      b(x,1.51+t*.89,.093,1.97,.089,.129,2)
     }
    }
    // Return the recessed door to the plane of the actual jamb after shifting the bay.
    for(let t of sides){
     b(shift+t*1.52,1.78,.776,.237,3.42,.268,19)
     b(shift+t*1.52,.26,.776,.334,.52,.412,7)
    }
    b(shift,3.89,.966,4.92,.34,.355,19)
    for(let t of sides)b(shift+t*2.23,3.65,.97,.219,.49,.28,14)
    b(shift,3.04,.564,3.18,.21,.31,19)
    bike(-4.38,.72,iron);pot(-6.3,.53,1.17);pot(-5.66,.64,.81,.04,true)
    for(let t of sides){
     for(let j=0;j<4;j++)b(t*2.27,3.05+j*.113,-19,.49+j*.1,.146,.58,19)
     b(t*2.27,2.76,-18.74,.23,.57,.25,15)
    }
    // Screen wall with an inset field, framed brick courses and corner relief.
    b(0,1.38,-6.42,4.82,2.31,.16,2)
    b(0,1.38,-6.314,4.37,1.95,.103,1,.9)
    for(let t of sides){
     b(t*2.19,1.38,-6.237,.12,2.11,.121,6)
     b(0,1.38+t*.997,-6.237,4.42,.125,.121,6)
     for(let u of sides)for(let j=0;j<6;j++){
      b(t*(2.04-j*.085),1.38+u*(.45+j*.084),-6.18,.093,.093,.104,6)
     }
    }
    for(let a=0;a<4;a++)for(let j=0;j<10;j++){
     const angle=a*Math.PI/2,dx=.61-j*.061,dy=j*.061
     b(dx*Math.cos(angle)-dy*Math.sin(angle),1.38+dx*Math.sin(angle)+dy*Math.cos(angle),-6.202,.092,.092,.12,6)
    }
    pot(1.9,-5.65,1.28,.11,true);pot(-2.13,-5.67,1.11,.11);pot(-1.55,-5.59,.84,.11,true)
   }
   if(n===45){
    for(let t of sides){
     const x=shift+t*1.62
     b(x,1.84,.908,.218,3.52,.26,15)
     b(x,2.03,1.044,.147,2.61,.035,13)
     for(let y of [.66,1.22,3.13])b(x,y,1.074,.251,.093,.081,16)
     for(let [y,s] of [[3.72,.16],[3.51,.21],[3.34,.34],[3.16,.24],[3.03,.105]]){
      b(x,y,1.149,s,.192,s,13)
     }
     b(x,3.55,1.154,.3,.064,.31,11)
    }
    for(let i=-1;i<=1;i++){
     b(shift+i*.976,3.57,.922,.869,.274,.14,fern)
     for(let j=-3;j<=3;j++)b(shift+i*.976+j*.104,3.57+.049*Math.cos(j*1.57),1.01,.08,.076,.05,sage)
    }
    bike(4.47,.61);pot(-3.61,.62,.99);trellis(-5.49,.15)
   }
   if(n===51){
    model[1]=model[1].filter(c=>c.componentId!=='lantern')
    b(shift,3.23,.79,.19,.21,.18,7)
    b(shift,3.38,.79,.261,.068,.22,iron)
    for(let t of sides){
     b(shift+t*1.737,1.66,.676,.39,3.32,.366,sage)
     for(let j=0;j<4;j++)b(shift+t*1.74,3.02+j*.121,.814,.42+j*.109,.135,.344,sage,.9+j*.055)
    }
    b(shift,3.649,.81,4.06,.34,.245,sage,.81)
    b(shift,3.32,.638,.21,.29,.218,7)
    meter(3.68,.262);pot(6.28,.61,1.22);pot(6.94,.5,.85,.04,true)
    bench(-6.1,.64)
   }
   if(n===53){
    for(let t of sides){
     for(let j=0;j<5;j++)b(shift+t*(1.42-.099*j),2.94+j*.048,-.159,.148,.159,.086,14)
     if(t<0)for(let j=0;j<3;j++)pot(t*(4.16+j*.66)+shift,.61,.75+j*.09,.04,true)
    }
   }
   if(n===24){
    for(let t of sides){
     const x=shift+1.787*t
     b(x,1.95,.71,.388,3.17,.244,14)
     b(x,1.77,.855,.304,2.6,.05,19)
     for(let j=0;j<5;j++)b(x-t*j*.091,2.9+j*.093,.94,.178+j*.115,.103,.211,22)
     b(x,.41,.795,.442,.779,.381,7)
    }
    meter(-3.68,.19)
    // Slatted bird cage hangs directly from the pergola.
    for(let j=0;j<16;j++){
     const a=j*Math.PI/8
     b(2.2+.264*Math.sin(a),2.51,-6+.264*Math.cos(a),.022,.57,.022,reed)
    }
    for(let t of sides){
     for(let j=0;j<4;j++)pot(t*(3.93-.23*(j%2)),-7-j*.77,.84+.27*(j%3),.09,true)
    }
    for(let i=-2;i<=2;i++){
     b(i*.425,1.65,-11.29,.404,2.71,.18,22)
     b(i*.425,2.04,-11.176,.328,1.6,.061,26,.58)
     for(let j=-1;j<=1;j++)b(i*.425+j*.113,2.04,-11.132,.023,1.64,.036,14)
     for(let j=0;j<8;j++)b(i*.425,1.35+j*.195,-11.112,.388,.023,.028,14)
    }
    for(const x of [-6.94,-6.29,5.56,6.14])pot(x,.56,.93,.04,true)
    // Courtyard pergola, timber screens, benches and fruit below the canopy.
    for(let i=0;i<7;i++){
     const x=-2.72+.91*i
     for(let j=0;j<6;j++)b(x,3.6+.135*Math.cos(i),-6.11-j*.657,.62,.25,.535,[27,28,fern][(j+i)%3])
     for(let j=0;j<3;j++)b(x,3.34-j*.118,-5.96,.088,.127,.101,27)
    }
    for(let i=0;i<19;i++)b(-2.76+1.47*Math.sin(i*2.4),3.78+.46*Math.cos(i),-8+1.54*Math.cos(i*2.4),.179,.187,.176,18,1.22)
    for(let t of sides){
     bench(t*2.54,-10.43,.09)
     for(let j=0;j<6;j++)b(t*(1.01+j*.44),1.68,-11.54,.082,2.83,.153,22)
    }
   }
  }
  if(n===41){
   // Sign text visible on 41_courtyard_visitbj_REFONLY_04.
   const alphabet={R:[6,5,6,5,5],E:[7,4,6,4,7],D:[6,5,5,5,6],W:[5,5,5,7,5],A:[2,5,7,5,5],L:[4,4,4,4,7],G:[7,4,5,5,7],N:[5,7,7,5,5]}
   function word(text,y,k){
    for(let i=0;i<text.length;i++)for(let j=0;j<5;j++)for(let l=0;l<3;l++)
     if(alphabet[text[i]]?.[j]&(4>>l))b(-5.95+k*((i-text.length/2)*4+l),y-j*k,.153,k,k,.069,16)
   }
   word('RED WALL',2.47,.079);word('GARDEN',1.95,.155)
   for(let t of sides){
    for(let j=0;j<6;j++)b(t*3.9,.72,-5.06-j*.53,1.86,.11,.496,22)
    for(let j=0;j<11;j++)b(t*3.11,1.08,-5.26-j*.375,.085,.84,.081,14)
    b(t*3.11,1.51,-7.13,.147,.12,4.08,22)
   }
   // Timber sunroom with a shallow gable overlooking the hotel courtyard.
   for(let j=0;j<18;j++){
    b(0,3.39+j*.08,-13.41,6.56-j*.34,.09,2.77,22)
    for(let t of sides)b(t*(3.28-j*.17),3.45+j*.081,-13.36,.226,.115,3.24,19)
   }
   for(let j=-3;j<=3;j++){
    b(j*.88,1.86,-12.54,.79,2.76,.176,26,.64)
    b(j*.88+.421,1.86,-12.43,.093,3.24,.185,22)
   }
   for(let y of [.44,1.04,2.72,3.24])b(0,y,-12.36,6.13,.104,.204,22)
   b(0,.29,-12.78,6.52,.52,4.74,22)
   bench(.27,-8.08,.1)
   for(let t of sides){
    for(let j=0;j<5;j++)pot(t*(1.37+.16*Math.sin(j)), -6.55-j*.88, .8+(j%3)*.29,.14,j%2)
    for(let j=0;j<7;j++)b(t*1.49,.188,-6.5-j*.62,1.02,.164,.605,2)
   }
   pot(4.29,.57,1.6);pot(5.25,.53,.95,.05,true)
  }
  if(n===22){
   pot(.09,1.89,1.21,.05,true)
   for(let t of sides)pot(t*4.49,.63,.87,.04,true)
  }
  if(n===20){
   bike(-5.5,-3.17,19);bike(-3.31,-3.51,iron)
   bench(4.11,-9.01,.1);meter(-4.3,.24)
  }
  if(n===11){
   for(let x of [-6,-3,0,3,6]){
    for(let j=0;j<16;j++)b(x+.219*Math.cos(j*.393),3.16+.219*Math.sin(j*.393),-12.49,.089,.087,.16,7)
    for(let t of sides)b(x+t*.871,4.94,-12.61,.218,1.84,.166,19)
   }
   bike(5.7,.58,iron);pot(-4.3,.51,1.4)
  }
  if(n===59){
   for(let j=0;j<5;j++)b(-2.19+j*1.1,.482,1,.119,.92,.124,iron)
   for(let t of sides)part('garden',t*7.73,.03,.64)
  }
 }
}

