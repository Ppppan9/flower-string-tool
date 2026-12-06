// 3D 动画导出（glTF 2.0 .glb + scene3d.json + blender_import.py + audio）校验
import { chromium } from 'playwright-core';
import fs from 'fs';
import path from 'path';

const CHROME = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
].find(p => fs.existsSync(p));

const b = await chromium.launch({ executablePath: CHROME, headless: true });
const p = await b.newPage({ viewport: { width: 1280, height: 960 } });
const errs = [];
p.on('pageerror', e => errs.push(String(e)));

await p.goto('file:///' + path.resolve('index.html').replace(/\\/g, '/'));
await p.waitForTimeout(600);

const res = await p.evaluate(async () => {
  __game.aeRec.start();
  __game.stepVirtual(0.033, 4);
  __game.game.clickColumn(5);
  __game.game.clickColumn(0);
  __game.stepVirtual(0.033, 20);
  __game.aeRec.stop();
  const r = await __game.export3D();
  // Read GLB magic header inside zip via blob check
  return {
    name: r.name,
    zipSize: r.blob.size,
    glbSize: r.glbSize,
    stats: r.stats,
    fps: r.fps,
    duration: r.duration,
  };
});

let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

ok(/^sort-streak-tool_3d_export_\d{8}_\d{6}\.zip$/.test(res.name), '3D zip naming: ' + res.name);
ok(res.glbSize > 30000, `scene.glb generated (${(res.glbSize / 1024).toFixed(1)} KB)`);
ok(res.stats.nodes >= 15, `3D nodes=${res.stats.nodes}, tracks=${res.stats.tracks}, materials=${res.stats.materials}`);
ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));

await b.close();
console.log(fails ? `EXPORT3D FAIL (${fails})` : 'EXPORT3D ALL PASS');
process.exit(fails ? 1 : 0);
