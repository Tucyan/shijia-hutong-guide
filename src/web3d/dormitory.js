// FUNC-VOXEL-01. Local +Z faces the hutong. The user map puts the west
// end opposite the north gate. The OSM rectangle is unnamed and offset.
export const dorm={west:278,east:332.5,depth:12.6,floor:3.15}
export const hotelX=336.05,courtOffset=7.25

export function dormitory({create,b,paint,brickTone,part,run,planter,bike}){
 const {west,east,depth,floor}=dorm
 const half=(east-west)/2,front=-1.48,h=4*floor
 const brick=brickTone('863f38'),clay=brickTone('a65744')
 const [lintel,ivory,slate,glass,smoke,cream]=
  '63322f e2dfd2 383b43 60778a 354651 c8c7bd'.split(' ').map(paint)
 const model=create('union-dorm',(west+east)/2)
 const sides=[-1,1]
 b(0,h/2,front-depth/2,2*half,h,depth,brick)
 b(0,h+.1,front-depth/2,2*half+.58,.2,depth+.83,cream)
 b(0,h+.22,front-depth/2,2*half+.63,.065,depth+.89,slate)
 // Recessed glazing, horizontal transoms and brick spandrels.
 function pane(draw,x,y,z,w,m){
  draw(x,y,z,w,1.79,.12,slate)
  draw(x,y,z+.066,w-.13,1.63,.04,m)
  draw(x,y-.18,z+.106,.058,1.37,.05,slate)
  draw(x,y+.485,z+.11,w,.056,.056,slate)
  draw(x,y-.92,z+.077,w+.16,.108,.235,lintel)
 }
 run(-half,half,3.4,(x,j,d)=>{
  b(x-d/2+.12,h/2,front+.062,.24,h,.16,brick,.92)
  for(let i=0;i<4;i++){
   const y=i*floor+1.67
   b(x,y,front+.019,d-.29,3.01,.046,j%4===2?clay:brick,.88+((j*5+i)%4)*.045)
   b(x,y+1.024,front+.127,d-.23,.18,.25,lintel)
   pane(b,x,y,front+.1,1.63,(i+j)%4?glass:smoke)
   if(!i)for(let k=-4;k<=4;k++)b(x+k*.17,y,front+.23,.027,1.72,.041,slate)
  }
 })
 for(const t of sides){
  // End faces look east and west. Project the white balconies out
  // from the gables, perpendicular to the long brick elevation.
  const end=(u,y,v,w,a,d,m,s=1)=>b(t*(half+v),y,front-u,d,a,w,m,s)
  end(9.62,h/2,.047,5.78,h,.11,ivory)
  end(12.44,h/2,.11,.29,h,.25,brick)
  for(let i=0;i<4;i++){
   const y=i*floor+1.66
   pane(end,2.25,y,.08,1.51,glass)
   pane(end,9.68,y,.13,1.35,smoke)
   end(1.97,y+1.03,.11,3.9,.18,.26,lintel)
   end(9.63,y+1.06,.17,5.38,.13,.28,cream)
   if(!i)continue
   const z=5.46
   end(z,i*floor,.64,3.46,.18,1.46,cream)
   end(z,i*floor+.57,.67,3.34,1.02,1.34,ivory)
   end(z,y+.37,.18,3.21,1.83,.31,smoke)
   end(z,y+.11,.36,1.36,1.31,.07,cream)
   end(z,y+.11,.411,1.22,1.19,.041,smoke)
   end(z,y+.11,.445,.055,1.19,.031,cream)
   for(const k of sides){
    end(z+1.63*k,y+.37,.72,.086,1.86,1.28,glass)
    end(z+1.63*k,y+.37,1.36,.072,1.86,.096,slate)
    end(z+1.63*k,y+1.29,.72,.112,.087,1.36,slate)
   }
   for(let j=-2;j<=2;j++){
    const u=z+j*.644,open=t>0&&Math.abs(j)<2
    end(u,y+(open?1.067:.37),1.31,.628,open?.38:1.8,.08,glass)
    end(u-.317,y+(open?1.067:.37),1.36,.041,open?.41:1.83,.064,slate)
   }
   for(const dy of [-.555,.846,1.29])end(z,y+dy,1.34,3.34,.062,.133,slate)
  }
  end(5.46,h+.043,.73,3.65,.165,1.49,cream)
 }
 // Two openwork courses below the cap of the white boundary wall.
 const a=-half,c=hotelX-5.85-(west+east)/2
 b((a+c)/2,.824,-.19,c-a,1.648,.39,ivory)
 b((a+c)/2,.16,.025,c-a,.32,.072,1)
 b((a+c)/2,2.215,-.19,c-a,.28,.39,ivory)
 b((a+c)/2,2.397,-.19,c-a+.05,.093,.49,2)
 for(let j=0;j<2;j++){
  b((a+c)/2,1.66+j*.214,-.19,c-a,.05,.39,cream)
  run(a,c,.31,(u,k,d)=>{
   b(u,1.768+j*.214,-.19,.085,.175,.36,cream)
   b(u,1.768+j*.214,-.19,d*.56,.073,.37,ivory)
  })
 }
 for(const x of [-25.7,-16,-6.5,5.8,16.3,23.21])part('locust',x,0,1.62,x>16?.91:.98)
 for(const x of [-22.65,-9,8.7,21.75]){
  b(x,1.95,1.66,.084,3.9,.084,slate)
  b(x,3.85,1.66,.68,.063,.088,slate)
  for(const t of sides)for(let j=0;j<5;j++)part('lantern',x+t*.197,3.8-j*.354,1.66,.49)
 }
 for(const x of [-24.5,-12.5,4.45,18.5,23.88])planter(x,.54)
 bike(model,-19,.68)
}
