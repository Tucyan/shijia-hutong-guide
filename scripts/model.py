"""H01 autumn streetscape. Run from repository root, dimensions in metres."""
import json, math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from shapely.geometry import Polygon, LineString, box
from shapely.affinity import rotate
from shapely.ops import unary_union

root=Path('assets/voxel')
data=Path('scripts/data')
def read(path):
    return json.loads(path.read_text('utf-8-sig'))
def save(path,obj):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'),allow_nan=False),'utf8')

pal='shijia-real-sampled-v1'
materials=list(read(root/f'palettes/{pal}.json')['materials'])
(grey,light,dark,slate,tile,ink,stone,sand,cream,road,pave,earth,base,red,wood,
 wine,black,yellow,orange,brick,stucco,store,timber,teal,gold,coal,glass,leaf,pine,
 fall,bark,white,brown,ivory)=materials
pois=read(data/'pois-voxel-contract.json')['pois']
osm=read(data/'osm.json')
rng=random.Random(121)
def vec(*v): return [round(float(a),4) for a in v]
def start(key):
    global model
    model=dict(schemaVersion=1,assetId=key,revision=1,boxes=[],components=[])
def b(x,y,z,w,h,d,m,s=1):
    model['boxes'].append(dict(center=vec(x,y,z),size=vec(w,h,d),material=m,shade=round(s,3)))
def use(key,x,y,z,a=0,k=1):
    model['components'].append(dict(componentId=key,position=vec(x,y,z),yawDeg=a,scale=k))
def finish(ref='',basis='',note='尺度、院内布局与背面均为推断',component=False):
    key=model['assetId']
    if not model['components']: model.pop('components')
    if component:
        save(root/f'components/{key}.json',model)
        return
    path=root/'models'/key
    save(path/'model.json',model)
    save(path/'meta.json',dict(assetId=key,revision=1,reference_files=ref.split(),
        basis=basis or '通用街景模数',inferred_parts=note,inferred=not basis,
        license_note='自制几何，仅供课程离线预览。照片仅作形态参考，未获发布许可。OSM 数据 © OpenStreetMap contributors, ODbL',
        caveats='示意沙盘 · 非测绘复原',scope='course-preview'))
def row(n,w):
    return [(i-(n-1)/2)*w for i in range(n)]
def sign(txt,x,y,z,w,h,m=coal,c=gold):
    b(x,y,z,w,h,.12,m)
    im=Image.new('L',(len(txt)*20,24))
    ImageDraw.Draw(im).text((0,0),txt,font=ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc',20),fill=255)
    k=min(w*.91/im.width,h*.88/24)
    for j in range(24):
        left=None
        for i in range(im.width+1):
            if i<im.width and im.getpixel((i,j))>95:
                if left is None:left=i
            elif left is not None:
                b(x+((left+i)-im.width)*k/2,y+(11.5-j)*k,z+.075,(i-left)*k,k,.034,c)
                left=None

def roof(x,y,z,w,d,n=6,m=tile):
    for i in range(n):
        b(x,y+.12+i*.145,z,w+.54-i*.035,.24,d+.75-i*(d+.54)/n,m,.88+i*.045)
    b(x,y+.24+n*.145,z,w+.5,.23,.36,ink)
    for t in [-1,1]:
        b(x+t*(w/2+.16),y+.39+n*.145,z,.28,.24,.36,dark)
def house(x,z,w,d,h=3.2,m=grey,n=6):
    b(x,h/2,z,w,h,d,m)
    b(x,.24,z,w+.08,.48,d+.08,dark)
    roof(x,h,z,w,d,n)
def window(x,y,z,k=1):
    use('lattice',x,y,z,0,k)
def components():
    start('lattice')
    b(0,0,0,1.64,1.62,.13,wood)
    b(0,0,.08,1.46,1.42,.05,glass,.76)
    for i in row(5,.29):b(i,0,.13,.045,1.44,.06,timber)
    for j in [-.39,.34,.53]:b(0,j,.13,1.5,.045,.06,timber)
    b(0,-.83,.04,1.82,.1,.29,light)
    finish(component=True)
    start('lantern')
    for y,w,h,m in [(0,.19,.35,gold),(-.28,.51,.24,red),(-.51,.65,.35,red),(-.75,.5,.15,red),(-.88,.31,.11,gold),(-1.08,.07,.31,red)]:
        b(0,y,0,w,h,w,m)
    for x in [-.21,0,.21]:b(x,-.51,.33,.018,.35,.022,orange)
    finish(component=True)
    start('drum')
    for y,w,h,d in [(.16,.61,.32,.91),(.39,.48,.14,.69),(.53,.57,.14,.8),(.76,.4,.38,.61),(1,.38,.12,.38)]:
        b(0,y,0,w,h,d,ivory)
    b(0,.78,.315,.22,.22,.04,pave)
    finish(component=True)
    start('garden')
    b(0,.18,0,2.4,.36,.56,timber)
    for i in row(10,.239):
        b(i,.18,.29,.206,.33,.04,bark)
        h=rng.uniform(.24,.62)
        b(i,.35+h/2,0,.25,h,.43,rng.choice([pine,leaf]))
        b(i,h+.36,.06,.13,.11,.16,rng.choice([ivory,red,fall]))
    finish(component=True)
    for key,m in [('locust',leaf),('ginkgo',fall),('persimmon',leaf),('crabapple',pine)]:
        start(key)
        if key!="ginkgo":model["revision"]=2
        b(0,.65,0,.42,1.3,.42,white)
        b(0,2.7,0,.38,2.8,.38,bark)
        for i in range(6):
            a=i*2.4
            x,z=math.cos(a),math.sin(a)
            b(x*.48,3+i*.19,z*.48,abs(x)+.2,.24,abs(z)+.2,bark)
            b(x,3.74+i*.19,z,.24,1.6,.24,bark)
        for i in range(54):
            a=i*2.4
            r=math.sqrt(rng.random())*(2.45 if m==fall else 2.86)
            x,z=r*math.cos(a),r*math.sin(a)
            y=6.7-r*.88+rng.uniform(-.68,.65)
            w=rng.uniform(.85,1.7)
            # Keep one green cluster in six outside the fully golden ginkgo crowns.
            tone=m if i%6==1 else fall
            b(x,y,z,w,1.3,w,tone,.68+(y-3)*.126)
            if i%2==0:b(x*1.18,y+.31,z*1.18,.76,.8,.82,tone,.9+(y-3)*.1)
            if key in ['persimmon','crabapple']:
                b(x,y-.7,z,.21,.23,.22,orange if key=='persimmon' else red,1.22)
        finish(component=True)
    start('lamp')
    b(0,2.5,0,.105,5,.105,ink)
    b(0,4.98,.58,.105,.11,1.25,ink)
    b(0,4.87,1.13,.46,.19,.73,coal)
    b(0,4.76,1.13,.39,.09,.61,sand)
    finish(component=True)
    start('cooler')
    b(0,0,0,1.1,.73,.49,light)
    for i in row(8,.073):b(0,i,.25,.92,.038,.05,dark)
    finish(component=True)
    start('boundary')
    b(0,1.24,0,1,2.48,.28,grey)
    b(0,2.55,0,1,.17,.46,tile)
    b(0,.23,0,1,.46,.34,dark)
    finish()
    for i in range(5):
        start('lane-'+str(i))
        w=9
        house(0,-3,w,6,3+i*.14,[grey,light,grey,dark,grey][i],5+i%3)
        for x in [-3,0,3]:
            if x==0 and i%2==0:
                b(x,1.31,.07,1.83,2.62,.16,[wine,wood,brick][i//2])
                b(x,2.69,.17,2.2,.16,.45,ink)
                b(x,1.32,.17,.05,2.6,.04,coal)
            else:window(x,1.84,0)
        if i in [1,2]:use('cooler',-1.53,1.14,.27)
        if i==0:use('garden',2.8,0,.52)
        finish()


def block(z,w,levels,m):
    h=levels*3.18
    b(0,h/2,z,w,h,8,m)
    for i in range(levels):
        y=3.18*i
        b(0,y+3.05,z,w+.3,.24,8.36,stucco)
        for x in row(int(w/3),3):
            b(x,y+1.69,z+4.05,1.94,2.29,.23,brick if levels==2 else cream)
            window(x,y+1.68,z+4.18,1.08)
            if levels==2:
                b(x,y+2.85,z+4.22,2.32,.19,.34,sand)
                for dx in row(6,.33): b(x+dx,y+2.69,z+4.26,.16,.22,.28,stucco)
    b(0,h+.15,z,w+.69,.31,8.65,dark)
    if levels==5:
        for i in range(82):
            x=rng.choice([-8,2,7])+rng.uniform(-1.5,1.5)
            b(x,rng.random()*11+.54,z+4.43,.6,1,.25,leaf,rng.uniform(.7,1.1))

def school():
    block(-29,33,4,orange)
    for t in [-1,1]:
        b(t*8,1.55,-1,7,3.1,2,light)
        for i in range(7):
            x=t*(3.5+.55*i)
            z=-.07*i*i
            b(x,2.34,z-1,.56,4.68,2,cream if i<5 else grey)
            b(x,2.03,z+.02,.56,.93,.09,ink)
    for x in row(31,.2):b(x,1.12,-.84,.088,2.24,.16,dark)
    for y in [.31,1.97]:b(0,y,-.74,6.4,.18,.11,light)
    b(0,4.59,-1.1,12,1.45,3.9,wood)
    for i in range(9):b(0,3.9+.19*i,.93,12.56,.117,.18,yellow,1.16)
    for i in row(25,.49):b(i,3.82,-1.1,.18,.17,4.15,yellow)
    sign('史家小学',0,4.68,1.09,5.55,1.54,yellow,ivory)
    for t in [-1,1]:use('garden',t*5,0,.68)

def shop():
    house(0,-2,10,4,3.95,light)
    for x in [-2.15,2.15]:
        sign('朝阳门文创中心' if x<0 else '史家胡同文创社',x,3.23,.14,4,.73,red,ivory)
        b(x,1.69,.08,3.92,1.94,.18,red)
        for dx in [-.89,.89]:window(x+dx,1.71,.22)
    b(3.22,1.34,.39,1.55,2.68,.17,store)
    b(3.22,1.63,.5,1.27,1.74,.09,glass,.57)
    for x in [-2.55,.39]:
        for dx in [-.81,.81]:b(x+dx,.26,1,.09,.52,.53,coal)
        for y in [.56,.76,.94]:b(x,y,.84,2.17,.13,.12 if y>.6 else .61,store)
    b(-3.19,1,.65,.12,2,.12,pine)
    for i in range(24):
        a=i*2.4
        r=.11+.024*i
        b(-3.19+r*math.cos(a),2.12+r*math.sin(a),1-r,.34,.31,.26,store,.72+i*.025)
    use('garden',-.8,0,1.68,.0,.72)


def court(n):
    deep=n in [53,55,24,51]
    end=42 if n==53 else 32 if deep else 21
    b(0,.035,-end/2,18,.07,end,pave)
    for t in [-1,1]:
        b(t*8.88,1.37,-end/2,.32,2.74,end,grey)
        b(t*8.88,2.81,-end/2,.54,.19,end,tile)
        house(t*5.88,-2.28,6.19,4.56,3.34,brick if n==41 else grey)
        for x in [4.49,7.2]:window(x*t,1.87,0)
        if n==47:b(t*5.93,.73,.07,6.26,.22,.17,ivory)
        if n==55:
            for x in row(9,.64):b(t*5.88+x,1.61,.21,.09,3.2,.15,wine)
        if n==41:
            b(t*6,1.64,-11,5.5,3.28,12,timber)
            roof(t*6,3.3,-11,5.6,12)
            for z in row(25,.45):b(t*3.18,1.75,z-11,.21,3.5,.12,bark)
            b(t*3.25,.23,-11,3,.46,12,timber)
        if deep:
            for z in range(9,end-4,13):
                house(t*6.75,-z,4.12,7)
                for i in [-2,0,2]:use('lattice',t*4.68,1.72,i-z,-90*t)
    if n in [20,11]:block(-17,18,5 if n==20 else 2,brown if n==20 else stucco)
    else:
        for z in ([14,27,39] if n==53 else [15,29] if deep else [18]):
            house(0,-z,16,5.6,3.57)
            for x in row(5,3):
                window(x,1.88,-z+2.8,1.29)
                b(x,1.8,-z+3.82,.17,3.6,.17,wine)
            b(0,3.46,-z+3.5,16,.28,1.44,tile)
            b(0,.19,-z+3.5,16,.38,1.44,stone)
    if n==55:
        b(0,1.37,-6.7,5,2.74,.49,grey)
        roof(0,2.74,-6.7,5,.48,2)
        for z in [-19,-21]:roof(0,3,z,5,2,4)
        for x in [-2,2]:b(x,1.5,-20,.36,3,2.6,wine)
    if n==24:
        for x in [-3,3]:
            for z in [-6,-10]:b(x,1.6,z,.21,3.2,.21,timber)
            b(x,3.23,-8,.26,.23,5,timber)
        for z in row(13,.37):b(0,3.4,z-8,6.67,.15,.14,bark)
        for i in range(34):b(rng.uniform(-3,3),3.6,-8+rng.uniform(-2,2),.68,.37,.59,leaf)
        for y in [2.21,2.83]:b(2.2,y,-6,.56,.085,.56,timber)
        for x in row(7,.08):b(2.2+x,2.52,-5.75,.023,.63,.025,gold)
        b(2.2,3.11,-6,.04,.55,.04,coal)
    use({24:'persimmon',51:'crabapple',55:'ginkgo'}.get(n,'locust'),-2.76,0,-8,0,.92)
    if deep:use('ginkgo',3,0,-21)
    gate(n)

def gate(n):
    main=n in [53,55,51,45,24,47]
    h=4.21 if main else 3.35
    m={53:red,51:red,32:red,8:red,45:wine,24:wood,47:coal,55:brick}.get(n,wood)
    frame=black if n==45 else wine if main else dark
    for t in [-1,1]:
        b(2.19*t,h/2,-1.53,1.49,h,3.14,grey if n!=41 else brick)
        b(1.68*t,h/2,.21,.32,h,.38,frame)
        b(1.68*t,.36,.24,.45,.72,.51,light)
        if n!=41:
            b(.733*t,1.74,-.41,1.45,3.27,.23,m)
            for x in row(6,.23):b(.733*t+x,1.77,-.284,.21,3.07,.036,m,1.08)
            b(.26*t,1.72,-.23,.19,.26,.095,gold if main else base)
            for dx in [-.064,.064]:b(.26*t+dx,1.59,-.163,.035,.162,.037,base)
            b(.26*t,1.51,-.163,.16,.038,.037,base)
            if n==53:
                b(t*1.394,1.78,-.238,.044,3.04,.049,yellow)
                b(t*.72,3.25,-.238,1.36,.05,.053,yellow)
                b(t*1.22,3.14,-.238,.089,.21,.053,yellow)
            if n in [53,55]:
                for y in [.61,2.79]:b(t*1.21,y,-.23,.5,.104,.044,gold)
        if main:
            use('drum',t*1.97,0,.76)
            if n==53:
                for y,w,d in [(1.17,.56,.61),(1.54,.67,.64),(1.74,.5,.47)]:
                    b(t*1.97,y,.76,w,.38,d,ivory)
                for dx in [-.19,.19]:
                    b(t*1.97+dx,1.59,1.1,.067,.076,.053,dark)
                    b(t*1.97+dx,1.96,.76,.15,.17,.17,cream)
                    b(t*1.97+dx,1.08,1.05,.17,.22,.28,ivory)
                for j in range(9):
                    b(t*1.97+.34*math.cos(j*.7),1.61+.33*math.sin(j*.7),.52,.19,.19,.23,cream)
                b(t*1.97,1.48,1.25,.15,.105,.09,light)
                b(t*1.97,1.41,1.12,.32,.14,.24,pave)
        if n in [32,53,24,51]:use('lantern',t*2.45,h-.24,.74)
        if n==45:
            for y,w in [(3.61,.21),(3.25,.35),(3.02,.2),(2.88,.09)]:b(t*1.34,y,.76,w,.32,w,wine)
        if n==24:
            b(t*1.7,2,.424,.3,2.51,.07,store)
            for y in row(8,.29):b(t*1.7,y+2,.465,.12,.13,.025,gold)
    if n==53:
        b(0,3.76,.314,5.61,.74,.084,ivory)
    if n in [45,55,24,51]:
        for side in [-1,1]:
            for i in range(4):
                b(side*1.7,h-.53+i*.114,.53,.43+i*.27,.115,.51,wine if i%2 else wood)
    if n==41:
        for x in row(19,.154):b(x,1.51,-.34,.052,3,.12,coal)
        for y in [.29,2.51]:b(0,y,-.34,3,.12,.15,coal)
    if n==20:b(2.25,1.76,.16,.73,1.12,.17,cream)
    b(0,h-.4,-.44,5.67,.82,1.27,frame)
    for y in [h-.12,h-.71]:b(0,y,.29,5.76,.12,.28,m)
    for x in row(4,.55):b(x,h-.66,.48,.16,.16,.22,black if n==45 else timber)
    roof(0,h,-1.43,5.96,4.23,8 if main else 5)
    for x in row(28,.212):b(x,h-.054,.62,.12,.16,.76,cream if n!=45 else wine)
    if n in [53,24]:sign('好园' if n==53 else '史家胡同博物馆',0,h-.39,.66,1.72 if n==53 else 3.13,.64)
    if n==53:b(-2.8,.61,1.18,.68,1.22,.31,stone)
    for j in range(3):b(0,.055+j*.109,.73-j*.34,3.34,.11+j*.218,.47,stone)
    if n==45:
        for j in range(14):b(0,.014*j+.04,1.74-.137*j,1.76,.08+j*.022,.14,timber)
    use('garden',5.41,0,.63)



references={
 59:('59_gate_commons_CCBYSA4_01.jpg','格栅雨棚与砖校舍'),
 55:('55_archive_bjdclib_REFONLY_01.jpg','广亮门与影壁'),
 53:('53_facade_visitbj_REFONLY_01.png','朱门、石狮和匾'),
 51:('51_gate_sohu_REFONLY_02.jpg','大红门和前廊'),
 47:('47_gate_visitbj_REFONLY_01.png','凹门和腰线'),
 45:('45_gate_bjdch_REFONLY_02.jpg','黑红净、垂珠及坡道'),
 41:('41_courtyard_visitbj_REFONLY_03.jpg','木露台和围合庭院'),
 32:('32_gate_focus_REFONLY_01.jpg','红门灯笼'),
 24:('24_courtyard_we123go_REFONLY_15.webp','木门和庭院藤架'),
 22:('22_facade_bjd_REFONLY_01.jpg','红匾、玫瑰与长椅'),
 20:('20_gate_focus_REFONLY_01.jpg bilibili-shot-log.md','灰门和后方砖楼'),
 11:('11_facade_sohu_REFONLY_01.jpg','两层楼与窗套'),
 8:('8_gate_focus_REFONLY_01.jpg','凹门、台阶')
}
scene=dict(schemaVersion=1,paletteId=pal,instances=[],frontages={},footprints=[])
def place(key,x,z,a=0,k=1,y=0):
    if key in ['lamp','garden','locust','ginkgo']:
        if not (root/'models'/('prop-'+key)).exists():
            start('prop-'+key)
            use(key,0,0,0)
            finish()
        key='prop-'+key
    scene['instances'].append(dict(instanceId='item-'+str(len(scene['instances'])),assetId=key,position=vec(x,y,z),yawDeg=round(a,5),scale=k))

line=sorted(set(tuple(v) for h in osm['highways'] if h['name']=='史家胡同' for v in h['polyline_xz_m']))
def street(x):
    for (a,b0),(c,d) in zip(line,line[1:]):
        if x<=c:
            return b0+(d-b0)*(x-a)/(c-a),-math.degrees(math.atan2(d-b0,c-a))
    return -7.18,0
def street_scene():
    start('base')
    b(373,-1.78,0,864,1.34,252,base)
    b(373,-.62,0,862,.98,250,earth)
    b(373,-.081,0,861,.098,249,pave)
    finish()
    place('base',0,0)
    for i,(a,c) in enumerate(zip(line,line[1:])):
        x,z=a
        u,v=c
        w=math.dist(a,c)+.07
        start('road-'+str(i))
        b(0,-.085,0,w,.15,7.4,road)
        for t in [-1,1]:
            b(0,.003,t*4.86,w,.066,2.34,pave)
            b(0,.035,t*3.77,w,.074,.155,light)
            b(0,-.01,t*3.42,w,.018,.047,sand)
        finish()
        place('road-'+str(i),(x+u)/2,(z+v)/2,street((x+u)/2)[1])
    start('crossroads')
    for x in [0,750]:
        b(x,-.069,0,19,.09,249,road)
        for z in [-20,15]:
            for dx in row(16,1.1):b(x+dx,-.018,z,.64,.01,4,cream)
    for x in [186,317,561,662]:b(x,-.068,street(x)[0]+52,4.9,.098,104,road)
    finish()
    place('crossroads',0,0)
    for east in [False,True]:
        key='landmark-'+('east' if east else 'west')+'-entrance'
        start(key)
        b(0,1.36,0,6,2.72,.67,light if east else grey)
        for i in range(12):
            b(i*.5-2.75,2.8+(.32 if east else i*.07),0,.51,.22 if not east else .86,1,stone if east else ink)
        sign('史家胡同',0,1.63,.39,4.5,1.08,light if east else dark)
        if east:
            house(-5,-2,3,3)
            window(-5,1.87,-.44)
        else:
            b(4,1.57,0,.15,3.14,.15,bark)
            sign('史家胡同',4,2.7,.11,2.17,.58,wood,sand)
        b(35 if east else -36,12 if east else 8,-13,21,24 if east else 16,23,ivory)
        finish('east-context_junction_bjd_REFONLY_01.jpg' if east else 'west-junction_junction_commons_CCBYSA4_01.jpg','' if east else '坡顶标识墙')
        place(key,737 if east else 13,-14 if east else -6)
    scene['centerline']=line
    start('hedges')
    for i in range(128):
        x=19+i*5.55
        for t in [-1,1]:
            z=street(x)[0]+t*4.85
            for j in range(7):
                b(x+rng.uniform(-1.6,1.6),.046,z+rng.uniform(-1.76,.65),.105,.018,.078,fall if j%3 else earth)
    finish()
    place('hedges',0,0)
    zones={-1:[],1:[]}
    pending={50:156,47:214,45:251,41:285,32:354,11:557,8:626}
    for p in pois:
        n=int(p['house_number'][:-1])
        key=p['recommended_voxel_asset_id']
        start(key)
        if n==59:school()
        elif n==22:shop()
        else:court(n)
        finish(*references.get(n,('','')),note='临街面偏移、尺度、内部布局和构件细节为推断' if n in references else '缺少外观实拍，全体推断')
        x=p['voxel_xz_m'][0] if p['voxel_xz_m'] else pending[n]
        t=-1 if n%2 else 1
        z,a=street(x)
        if n==24:x-=2.4
        width={59:18,22:5.3}.get(n,9.25)
        zones[t].append((x,width))
        uid='yard-'+str(n)
        scene['frontages'][uid]=vec(x,0,z+t*6.08)
        scene['instances'].append(dict(instanceId=uid,poiId=p['poi_id'],scale=1,yawDeg=round(a+(180 if t>0 else 0),5),
            placementNote='区间示意定位 · 非实测坐标' if n in pending else '按锚点投影至临街面，非实测入口'))
    for t in [-1,1]:
        for i in range(80):
            x=17+9*i
            z,a=street(x)
            yaw=a+(180 if t>0 else 0)
            gap=min(abs(x-u)-w for u,w in zones[t])
            if t>0:gap=min(gap,min(abs(x-u)-2.5 for u in [186,317,561,662]))
            if gap>4.36:
                place('lane-'+str(rng.randrange(5)),x,z+t*6.09,yaw)
            else:
                for j in range(-4,5):
                    u=x+j
                    if min(abs(u-v)-w for v,w in zones[t])<.38:continue
                    if t>0 and min(abs(u-v) for v in [186,317,561,662])<2.8:continue
                    zz,aa=street(u)
                    place('boundary',u,zz+t*6.27,aa)
            if gap>1 and (i+(t==1))%2==0:
                place(rng.choice(['ginkgo','locust','locust']),x,z+t*4.24,yaw,rng.choice([1.04,1.15,1.32]))
            if i%4==1 and gap>1:place('lamp',x+1.3,z+t*4.57,yaw)
            if gap>5 and i%3==1:place('garden',x+2,z+t*5.44,yaw)
    return zones

def outskirts(zones):
    # Reserve modelled yards and street, rasterize remaining OSM polygons in their dominant direction.
    reserved=[LineString(line).buffer(12.5),box(-10,-125,10,125),box(740,-125,760,125)]
    reserved.append(box(526,-23,546,-10))  # traffic office block, schematic footprint
    for t in zones:
        for x,w in zones[t]:
            z=street(x)[0]
            reserved.append(box(x-w-1,min(z,z+t*51),x+w+1,max(z,z+t*51)))
    for x in [186,317,561,662]:reserved.append(box(x-3,street(x)[0],x+3,104+street(x)[0]))
    mask=unary_union(reserved)
    start('neighbourhood')
    for j,item in enumerate(osm['buildings']):
        poly=Polygon(item['polygon_xz_m']).buffer(0)
        pts=list(poly.minimum_rotated_rectangle.exterior.coords)
        a,c=max(zip(pts,pts[1:]),key=lambda ac:math.dist(*ac))
        angle=math.degrees(math.atan2(c[1]-a[1],c[0]-a[0]))
        part=poly.intersection(box(-56,-123,802,123)).difference(mask)
        scene['footprints'].append([item['osm_id'],round(part.area,1)])
        if part.is_empty:continue
        origin=part.centroid.coords[0]
        local=rotate(part,-angle,origin=origin)
        x,z,u,v=local.bounds
        strips=max(1,math.ceil((v-z)/2))
        dz=(v-z)/strips
        if dz<.25:continue
        key='osm-'+str(j)
        start(key)
        h=3.1+j%5*.32
        for i in range(strips):
            q=z+(i+.5)*dz
            cut=local.intersection(LineString([(x-1,q),(u+1,q)]))
            for seg in getattr(cut,'geoms',[cut]):
                if seg.length<.4:continue
                w=seg.length
                cx=seg.centroid.x-origin[0]
                cy=q-origin[1]
                b(cx,h/2,cy,w,h,dz,grey)
                for k in range(3):
                    r=abs((i+(k+.5)/3)/strips-.5)
                    f=.24+1.33*(1-r*2)
                    b(cx,h+f/2,cy+(k-1)*dz/3,w,f,dz/3,tile,.91+j%4*.07)
        if model['boxes']:
            finish('osm.json',item['osm_id'],'轮廓按条带近似，街面和地标优先，屋面和高度推断')
            place(key,*origin,-angle)
    occupied=unary_union([mask]+[Polygon(o['polygon_xz_m']).buffer(0) for o in osm['buildings']])
    for t in [-1,1]:
        for distance in [31,44,57]:
            for x in range(24,730,10):
                z=street(x)[0]+t*distance
                if occupied.intersects(box(x-5,z-4,x+5,z+4)):continue
                if rng.random()<.21:place('locust',x,z,0,1.36)
                else:place('lane-'+str(rng.randrange(5)),x,z-t*3,180 if t>0 else 0)
        for i in range(77):
            x=24+i*9
            z=street(x)[0]+t*18
            lot=box(x-4.5,z-4,x+4.5,z+4)
            if mask.intersects(lot) or any(lot.intersects(Polygon(o['polygon_xz_m'])) for o in osm['buildings']):continue
            place('lane-'+str(i%5),x,z-t*3,180 if t>0 else 0)
            if i%3==1:place('locust',x,z+t*5,0,1.25)
if __name__=='__main__':
    components()
    outskirts(street_scene())
    save(root/'scenes/shijia-hutong.json',scene)

