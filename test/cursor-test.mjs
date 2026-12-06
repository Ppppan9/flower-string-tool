// 鼠标/手指测试（遵循 ref/TOOLKIT_STANDARD.md：hideCursor 默认 true，手指出现时隐藏鼠标，面板保持正常鼠标，手动0偏移对齐）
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
const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push(String(e)));
p.on('console', m => m.type() === 'error' && errs.push(m.text()));

await p.goto('file:///' + path.resolve('index.html').replace(/\\/g, '/'));
await p.waitForTimeout(700);

let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const set = (k, v) => p.evaluate(([k, v]) => __game.set(k, v), [k, v]);
const get = k => p.evaluate(k => __game.S[k], k);
const cur = () => p.evaluate(() => getComputedStyle(document.getElementById('stage')).cursor);
const curAt = (x, y) => p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? e.id + ':' + getComputedStyle(e).cursor : '?'; }, [x, y]);
const frames = (n = 3) => p.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);

const toTool = (x, y) => p.evaluate(([x, y]) => {
  const cv = document.getElementById('stage'), r = cv.getBoundingClientRect();
  const px = ((x - r.left) / r.width) * cv.width, py = ((y - r.top) / r.height) * cv.height;
  const v = __game.view();
  return [(px - v.ox) / v.k, (py - v.oy) / v.k];
}, [x, y]);

const handXY = () => p.evaluate(() => [__game.hand.x, __game.hand.y, __game.hand.visible, __game.hand.alpha]);
const stageBox = await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
const inStage = (fx, fy) => [stageBox[0] + stageBox[2] * fx, stageBox[1] + stageBox[3] * fy];
const btn = await p.evaluate(() => { const r = document.getElementById('btnAuto').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
const panelBody = await p.evaluate(() => { const r = document.getElementById('panelBody').getBoundingClientRect(); return [r.left + 12, r.top + 40]; });

ok(await get('hideCursor') === true, 'hideCursor default true');
ok(String(await get('handImage') || '').startsWith('data:image/'), 'default mahjong hand loaded');

// 1) 手动悬停画布 -> 隐藏鼠标 + 指尖 0 偏移对齐 + 立即不透明
const m = inStage(0.42, 0.56);
await p.mouse.move(m[0] - 20, m[1] - 20);
await p.mouse.move(...m);
await frames();
ok(await cur() === 'none', 'manual: canvas cursor none while hand visible (' + await cur() + ')');
let h = await handXY(), t = await toTool(...m);
ok(h[2] && h[3] > 0.99 && Math.hypot(h[0] - t[0], h[1] - t[1]) < 0.05, `manual: fingertip at pointer (d=${Math.hypot(h[0] - t[0], h[1] - t[1]).toFixed(3)})`);

for (const pt of [[0.15, 0.25], [0.82, 0.78], [0.5, 0.45]]) {
  const q = inStage(...pt);
  await p.mouse.move(...q);
  h = await handXY();
  t = await toTool(...q);
  ok(Math.hypot(h[0] - t[0], h[1] - t[1]) < 0.05, `manual: zero-lag tracking at ${pt}`);
}

// 2) 面板 / 按钮保持正常鼠标
await p.mouse.move(...btn);
await frames();
ok(/pointer/.test(await curAt(...btn)), 'panel button keeps pointer cursor: ' + await curAt(...btn));
await p.mouse.move(...panelBody);
await frames();
ok(!/none/.test(await curAt(...panelBody)), 'panel body keeps normal cursor: ' + await curAt(...panelBody));

// 3) hideCursor=false -> pointer
await p.mouse.move(...m);
await set('hideCursor', false);
await frames();
ok(await cur() === 'pointer', 'hideCursor=false: canvas cursor pointer');
await set('hideCursor', true);
await frames();
ok(await cur() === 'none', 'hideCursor=true again: none');

// 4) handShow=false -> pointer
await set('handShow', false);
await frames();
ok(await cur() === 'pointer', 'handShow=false: canvas cursor pointer');
await set('handShow', true);
await frames();
ok(await cur() === 'none', 'handShow=true again: none');

// 5) 自动通关期间隐藏鼠标，面板仍保持正常
await p.evaluate(() => { window.__autoP = __game.autoSolve(); });
await p.waitForTimeout(300);
await frames();
ok(await cur() === 'none', 'autoSolve: canvas cursor none');
await p.mouse.move(...btn);
ok(/pointer/.test(await curAt(...btn)), 'autoSolve: panel button keeps cursor');
await p.evaluate(() => __game.autoSolve()); // 停止
await p.waitForTimeout(200);

// 6) migrate 保留用户设置并补默认值
const mig = await p.evaluate(() => {
  const r1 = __game.migrate({ version: 1, settings: { hideCursor: false } });
  const r2 = __game.migrate({ version: 1, settings: {} });
  return [r1.hideCursor, r2.hideCursor];
});
ok(mig[0] === false && mig[1] === true, 'migrate keeps user value & fills default');
ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));

await b.close();
console.log(fails ? `CURSOR FAIL (${fails})` : 'CURSOR ALL PASS');
process.exit(fails ? 1 : 0);
