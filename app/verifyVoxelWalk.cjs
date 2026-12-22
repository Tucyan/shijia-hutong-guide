const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const url = require('node:url').pathToFileURL(
  __dirname + '/android/app/src/main/assets/web3d/index.html',
).href;

(async () => {
  const browser = await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      window.eventsSeen = [];
      window.ReactNativeWebView = {postMessage: raw => eventsSeen.push(JSON.parse(raw))};
      // Drive the original animation loop at 50 ms/frame. Draw the final frame of each batch.
      let frame, time = 0, draw = true;
      window.requestAnimationFrame = callback => { frame = callback; return 1; };
      for (const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']) {
        const proto = WebGL2RenderingContext.prototype;
        const original = proto[method];
        proto[method] = function(...args) {
          if (draw) return original.apply(this,args);
        };
      }
      window.stepFrames = count => {
        while (count--) {
          draw = count === 0;
          frame(time += 50);
        }
      };
    });
    const step = n => page.evaluate(count => stepFrames(count), n);
    const read = () => page.evaluate(() => eventsSeen);
    const last = async () => (await read()).filter(m=>m.type==='progress').at(-1).progress;
    async function open(p) {
      await page.goto('about:blank');
      await page.goto(url + '#embedded=1&progress=' + p);
      await page.waitForFunction(()=>eventsSeen.some(m=>m.type==='ready'),null,{polling:100,timeout:15000});
      await step(2);
    }
    async function hold(n) {
      await page.locator('#east-pad').hover({timeout:4000});
      await page.mouse.down();
      await step(n);
      await page.mouse.up();
    }
    await open(0);
    await hold(801);
    const saved = await last();
    console.log({saved});
    assert.ok(saved > .34 && saved < .36);
    await page.keyboard.down('s');
    await step(20);
    await page.keyboard.up('s');
    assert.equal(await last(),saved);
    const first = await read();
    const resume = Number(saved.toFixed(4));
    await open(resume);
    assert.equal(await last(),resume);
    await hold(1600);
    assert.equal(await last(),1);
    await step(20);
    assert.equal(await last(),1);
    const second = await read();
    for (const events of [first,second]) {
      const points = events.filter(m=>m.type==='progress').map(m=>m.progress);
      assert.ok(points.every((p,i)=>p>=0 && p<=1 && (!i || p>=points[i-1])));
    }
    const nearby = [...first,...second].filter(m=>m.type==='nearby').map(m=>m.poiId);
    console.log({resume,nearby,end:await last()});
    const ids = events => events.filter(m=>m.type==='nearby').map(m=>m.poiId?.slice(-3) ?? null);
    assert.deepEqual(ids(first),[null,'001',null,'002',null,'003',null,'004',null,'006',null,'007']);
    assert.deepEqual(ids(second),['007',null,'011','012',null,'013',null,'014',null]);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
})();
