// AE 工程导出 ZIP 结构与时间轴完整性校验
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
  __game.stepVirtual(0.033, 5);
  __game.game.clickColumn(5);
  __game.game.clickColumn(0);
  __game.stepVirtual(0.033, 25);
  const rec = __game.aeRec.stop();
  const exp = await __game.aeRec.exportZip(rec);
  return {
    name: exp.name,
    zipBytes: exp.blob.size,
    files: exp.fileList.map(f => f.name),
    meta: exp.timeline.meta,
    mainLayers: exp.timeline.comps.find(c => c.id === 'main').layers.length,
    assetsCount: exp.timeline.assets.length,
  };
});

let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

ok(/^sort-streak-tool_ae_export_\d{8}_\d{6}\.zip$/.test(res.name), 'AE zip naming: ' + res.name);
ok(res.zipBytes > 20000, `AE zip size=${(res.zipBytes / 1024).toFixed(1)} KB`);
ok(res.files.includes('build_ae_project.jsx'), 'has build_ae_project.jsx');
ok(res.files.includes('timeline.json'), 'has timeline.json');
ok(res.files.includes('README_AE.md'), 'has README_AE.md');
ok(res.files.some(f => f.startsWith('assets/flower_')), 'has flower PNG assets');
ok(res.files.some(f => f.startsWith('assets/pot_')), 'has pot PNG assets');
ok(res.files.includes('audio/mix.wav'), 'has audio/mix.wav');
ok(res.mainLayers >= 15, `independent keyframed layers=${res.mainLayers}`);
ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));

await b.close();
console.log(fails ? `AE-EXPORT FAIL (${fails})` : 'AE-EXPORT ALL PASS');
process.exit(fails ? 1 : 0);
