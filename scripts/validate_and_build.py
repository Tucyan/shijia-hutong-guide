"""Build self-contained preview from allowlisted local JSON."""
import hashlib, re, subprocess
from model import root, read, data, save, pal, pois, materials, Path, json
from jsonschema import Draft202012Validator

def check(ok,*what):
    if not ok:raise ValueError(what)
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def safe(x):
    if isinstance(x,str) and not re.fullmatch(r"way/[0-9]+",x):check(not re.search(r'[:/\\]|\.\.',x),x)
    elif isinstance(x,list):
        for v in x:safe(v)
    elif isinstance(x,dict):
        for k,v in x.items():safe(k);safe(v)
def load(path,kind=None):
    file=root/path
    check(file.resolve().is_relative_to(root.resolve()),path)
    d=read(file)
    safe(d)
    if kind:validators[kind].validate(d)
    files[path]=digest(file)
    return d
validators={k:Draft202012Validator(read(data/f'{k}.schema.json')) for k in ['scene','model']}
files={}
scene=load('scenes/shijia-hutong.json','scene')
check(scene['paletteId']==pal)
palette=load(f'palettes/{pal}.json')
check(palette['schemaVersion']==1 and palette['paletteId']==pal)
colors=list(palette['materials'].values())
check(all(re.fullmatch('#[a-fA-F0-9]{6}',c) for c in colors))
models={}
components={}
deps={}
def asset(key,part=False):
    check(re.fullmatch('[a-z0-9-]+',key),key)
    dest=components if part else models
    if key in dest:return
    folder=f'models/{key}'
    obj=load(f'components/{key}.json' if part else folder+'/model.json','model')
    check(key==obj['assetId'] and (not part or not obj.get('components')))
    if not part:
        meta=read(root/folder/'meta.json')
        check(meta['scope']=='course-preview' and meta['assetId']==key)
    boxes=[[*b['center'],*b['size'],materials.index(b['material']),b.get('shade',1)] for b in obj['boxes']]
    parts=obj.get('components',[])
    for c in parts:asset(c['componentId'],True)
    dest[key]=[boxes,parts]
    deps[key]=dict(revision=obj['revision'],components=sorted(set(c['componentId'] for c in parts)))
lookup={p['poi_id']:p for p in pois}
places={}
ids=set()
for i in scene['instances']:
    uid=i['instanceId']
    check(uid and uid not in ids,uid)
    ids.add(uid)
    if 'poiId' in i:
        check('assetId' not in i and 'position' not in i)
        p=lookup[i['poiId']]
        key=p['recommended_voxel_asset_id']
        pos=scene['frontages'][uid]
        check(len(pos)==3 and all(type(n) in (int,float) for n in pos))
        if not p['voxel_xz_m']:check(p['wgs84'] is None and '区间示意' in i['placementNote'])
        places[uid]=[key,p['house_number'],p['name'] if uid!='yard-32' else '待考院落',p['voxel_xz_m'],i['poiId']]
    else:key=i['assetId']
    asset(key)
check(len(set(v[-1] for v in places.values()))==len(lookup))
save(root/'manifest.json',dict(schemaVersion=1,scene='scenes/shijia-hutong.json',format='instanced-boxes',assets=deps,sha256=files))
check(all(digest(root/p)==v for p,v in files.items()))
out=Path('dist-web3d')
out.mkdir(exist_ok=True)
src=Path('src/web3d')
subprocess.run(['node','-e',"""require('./tmp/node_modules/esbuild').buildSync({entryPoints:['src/web3d/main.js'],bundle:true,minify:true,nodePaths:['tmp/node_modules'],outfile:'tmp/app.js'})"""],check=True)
payload=json.dumps(dict(models=models,components=components,places=places,scene=scene,colors=colors),allow_nan=False,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
html=(src/'index.html').read_text('utf8').replace('/*DATA*/',payload).replace('/*JS*/',Path('tmp/app.js').read_text('utf8')).replace('/*LICENSE*/',Path('tmp/node_modules/three/LICENSE').read_text('utf8'))
(out/'index.html').write_text(html,'utf8')
print(len(models),len(components),len(ids),len(html.encode()))

