const fs = require('node:fs');
const {chromium} = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const html = fs.readFileSync(__dirname + '/android/app/src/main/assets/web3d/index.html','utf8');

// Inject only into the intercepted document. Leave the shipped asset intact.
function installProbe() {
  const messages = [];
  window.ReactNativeWebView = {postMessage: raw => messages.push(JSON.parse(raw))};
  window.readyToProbe = () => Qt === 'walk' && ln && Qn.children.length > 10;
  window.probe = (number, test) => {
    const name = 'yard-' + number;
    const [x,,z] = Un[name];
    const side = Math.sign(z - de(x));
    zt.set(x,1.68,de(x));
    Ln = side > 0 ? Math.PI : 0;
    rs = .04;
    if (test === 'back') Ln += Math.PI;
    if (test === 'far') {
      zt.set(x-45,1.68,de(x-45));
      Ln = Math.atan2(-45,zt.z-z);
    }
    if (test === 'edge') Ln += Math.PI * .39;
    let wall;
    if (test === 'wall') {
      wall = new (Qn.children.find(o => o.isMesh && !o.isInstancedMesh).constructor)(
        new Zn(6,6,.1),new sn({color:0x666666}));
      wall.position.set(x,1.68,zt.z+side);
      wall.name = 'probe-wall';
      Qn.add(wall);
    }
    messages.length = 0;
    _emitNearby(true);
    _handleCapturePhoto(1);
    if (wall) Qn.remove(wall);
    const photo = messages.find(m => m.type === 'captureResult');
    if (!photo?.ok || !photo.dataUrl.startsWith('data:image/')) throw Error(photo?.reason || 'capture');
    return {number,test,model:Qn.children.find(o=>o.name===name)?.count,
      near:messages.find(m=>m.type==='nearby')?.poiId,
      hit:photo.poiId || photo.reason, data:photo.dataUrl.split(',')[1]};
  };
}

(async () => {
  const browser = await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    page.on('pageerror',e=>console.error(e.message));
    await page.route('**/*',r=>r.request().isNavigationRequest()
      ? r.fulfill({contentType:'text/html; charset=utf-8',body:html.replace('function _emitNearby(force)',()=> '('+installProbe+')();function _emitNearby(force)')})
      : r.abort());
    await page.goto('http://localhost/index.html#embedded=1&progress=0');
    await page.waitForFunction(()=>!!window.readyToProbe?.(),null,{timeout:15000});
    const expected = {59:1,55:2,53:3,51:4,47:6,45:7,24:11,22:12,20:13,11:14};
    for (const n of [59,55,53,51,47,45,24,22,20,11]) {
      const id = 'H01-P' + String(expected[n]).padStart(3,'0');
      for (const test of ['front','back','far','edge','wall']) {
        const {data,...row} = await page.evaluate(([n,t])=>window.probe(n,t),[n,test]);
        if (process.env.PHOTO_DIR) fs.writeFileSync(process.env.PHOTO_DIR+'/'+n+'-'+test+'.jpg',Buffer.from(data,'base64'));
        console.log(Object.values(row).join(' '));
        const accepted = test === 'front' ? row.hit === id :
          ['edge_only','occluded','too_far','facing_away'].includes(row.hit);
        if (!row.model || (test !== 'far' && row.near !== id) || !accepted) {
          console.error('Unexpected model, proximity or photo result', id, row);
          process.exitCode = 1;
        }
      }
    }
  } finally { await browser.close(); }
})();

