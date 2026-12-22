import {dorm} from './dormitory.js'

// Two unnumbered entrances and the successive wall finishes on the walk west.
// The existing 45 landmark remains a separate interval model.
export function westOfDorm({create,b,paint,part,run,masonry,roof,planter,bike}){
 const [red,white,slate,lime,iron,green,ash,ink]=
  '642820 cbd0cd 505962 abb2b5 333a40 26473d 8b9193 262930'.split(' ').map(paint)
 const sides=[-1,1]
 function windows(x,w){
  b(x,2.13,.09,w,1.07,.12,red)
  b(x,2.13,.164,w-.145,.917,.04,ink)
  for(let t of sides){
   b(x+t*(w/2-.16),2.13,.2,.032,.86,.03,green)
   b(x,2.13+t*.334,.209,w-.19,.032,.038,green)
  }
  run(x-w/2+.17,x+w/2-.17,.215,u=>b(u,2.13,.211,.027,.865,.029,green))
  b(x,2.13,.212,.061,.927,.05,red)
  b(x,2.72,.187,w+.23,.113,.39,red)
 }
 function screen(x,y,cols,rows){
  const unit=.214,w=cols*unit,h=rows*unit
  b(x,y,.25,w,h,.44,slate)
  for(const t of sides){
   b(x+t*w/2,y,.28,.037,h,.52,white)
   b(x,y+t*h/2,.28,w+.035,.037,.52,white)
   b(x+t*(w/2-.15),y,.544,.033,h,.035,white)
   b(x,y+t*(h/2-.16),.544,w,.031,.035,white)
  }
  // Crossed petal motifs repeated across the projecting enclosure.
  for(let j=0;j<cols;j++)for(let k=0;k<rows;k++){
   const u=x+(j+.5)*unit-w/2,v=y+(k+.5)*unit-h/2
   for(let t of sides)for(let s of sides){
    b(u+t*.042,v+s*.042,.492,.068,.035,.028,ash)
    b(u+t*.077,v+s*.077,.492,.039,.065,.028,ash)
   }
  }
 }
 function shell(a,c){
  b((a+c)/2,1.48,-1.82,c-a,2.96,3.64,lime)
  b((a+c)/2,.26,.019,c-a,.52,.089,2)
  roof(a,c,3.04)
 }
 function entry(x){
  b(x,1.37,-2.39,2.7,2.74,2.62,2)
  b(x,2.83,-.44,2.71,.63,1.45,14)
  for(const t of sides){
   b(x+t*1.07,1.47,-.45,.56,2.94,1.48,0)
   b(x+t*.763,1.26,.033,.106,2.52,.176,red)
   b(x+t*.366,1.26,-1.021,.724,2.52,.13,red)
   b(x+t*.074,1.08,-.931,.062,.087,.062,iron)
   for(let j=0;j<4;j++)b(x+t*1.07,2.63+j*.107,.259,.55+.021*j,.11,.26+.112*j,2)
  }
  b(x,.041,-.37,1.59,.083,1.47,10)
  b(x+.98,1.71,.305,.16,.265,.045,iron)
  b(x+1.08,1.98,.31,.181,.108,.04,slate)
  for(let j=0;j<3;j++)b(x-1.49-j*.081,1.21,.126,.071,2.42,.083,2)
  roof(x-1.49,x+1.49,3.14)
 }
 function garland(x){
  b(x,1.9,1.64,.074,3.8,.086,iron)
  b(x,3.75,1.64,.55,.062,.073,iron)
  for(let t of sides)for(let j=0;j<5;j++)part('lantern',x+t*.195,3.72-j*.358,1.64,.5)
 }
 let model=create('north-row',232.5)
 shell(-9.5,.05)
 windows(-5.61,1.24)
 b(-7.61,1.73,.089,1.26,1.06,.073,green)
 b(-7.61,1.73,.138,1.17,.94,.034,white)
 for(let j=0;j<6;j++)b(-7.61,1.39+j*.13,.169,.73+.19*(j%2),.056,.036,j===5?red:green)
 screen(-3.71,2.11,5,5);screen(-2.22,1.47,6,12)
 entry(1.4)
 shell(2.75,9.48)
 windows(4.38,1.56);windows(7.8,1.05)
 planter(-8.79,.68);planter(8.75,.74)
 garland(-9.16)
 model=create('grey-window-row',269)
 masonry(-8.94,3.18,3.23,0,0,3.63)
 roof(-8.94,3.18,3.29)
 for(const u of [-8.06,-5.61,-3.04,-.51])windows(u,1.34)
 for(let u of [-6.86,-4.32]){
  b(u,2.45,.31,.92,.82,.58,slate)
  for(let j=-4;j<=4;j++)b(u+j*.099,2.45,.614,.032,.8,.033,ash)
  for(let j=-3;j<=3;j++)b(u,2.45+j*.11,.637,.9,.032,.034,ash)
 }
 b(-1.78,1.86,.112,.79,.56,.071,iron)
 b(-2.025,1.86,.165,.223,.466,.042,white)
 for(let j=0;j<5;j++)b(-1.638,1.73+j*.068,.164,.337,.016,.023,ash)
 screen(1.15,2.08,5,7);screen(2.27,2.08,5,7)
 shell(3.18,5.49);windows(3.73,.84)
 screen(4.84,2.05,5,5)
 entry(6.84)
 shell(8.19,dorm.west-269)
 screen(8.59,2.06,4,4)
 bike(model,5.27,1.02)
 planter(8.29,1.14,.89)
 garland(8.91)
}
