"""Lay out the thirty-eight rendered views for the course handoff."""
from pathlib import Path
from zipfile import ZipFile
from PIL import Image, ImageDraw, ImageFont

folder = Path('作业交付/胡同秋色·重点建筑')
order = [59,55,53,51,47,45,41,24,22,20,11]
files = sorted(folder.glob('[0-9][0-9]号·*.png'), key=lambda p: (
    4 if '院内' in p.name else 3 if '街景' in p.name else 2 if '特写' in p.name else 1 if '院景' in p.name and '41号' not in p.name else 0,
    order.index(int(p.name[:2]))))
files.extend(sorted(folder.glob('街景·*.png')))
assert len(files)==38
sheet=Image.new('RGB',(3200,5636),'#f9f6ec')
pen=ImageDraw.Draw(sheet)
def label(x,y,s,size,col='#254642'):
    pen.text((x,y),s,font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',size),fill=col)
label(76,42,'胡同秋色   /   史家胡同',61)
label(2300,68,'重点建筑      11 处     ·     38 个视角',38)
pen.line((80,158,3120,158),fill='#b6ac98',width=3)
for i,file in enumerate(files):
    x,y=80+770*(i%4),200+536*(i//4)
    if i>=32:
        x,y=465+770*((i-32)%3),200+536*(8+(i-32)//3)
    with Image.open(file) as img:
        assert img.size==(2560,1600)
        img.thumbnail((728,455),Image.Resampling.LANCZOS)
        sheet.paste(img,(x,y))
    label(x+8,y+465,file.stem,31)
label(80,5557,'示意沙盘 · 非测绘复原    /    47、45、41、11 号为区间示意定位',29,'#756f63')
index=folder/'00·重点建筑总览.png'
sheet.save(index)
sheet.thumbnail((1440,2537),Image.Resampling.LANCZOS)
sheet.save('qa-renders/plates.jpg',quality=94)
with ZipFile(folder.with_suffix('.zip'),'w') as pack:
    for file in [index]+files:pack.write(file,file.name)
with ZipFile(folder.with_suffix('.zip')) as pack:
    assert len(pack.namelist())==39 and pack.testzip() is None
