// 校验录屏触发规则（遵循 ref/TOOLKIT_STANDARD.md：autoRec 默认关，点击自动通关不自动开启录屏）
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
await p.goto('file:///' + path.resolve('index.html').replace(/\\/g, '/'));
await p.waitForTimeout(600);

let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

ok(await p.evaluate(() => __game.S.autoRec === false), 'autoRec default false');
await p.click('#btnAuto');
await p.waitForTimeout(500);
ok(await p.evaluate(() => __game.isRecording === false), 'autoSolve does NOT start recording when autoRec=false');
await p.click('#btnAuto'); // stop

await b.close();
console.log(fails ? `NOREC FAIL (${fails})` : 'NOREC ALL PASS');
process.exit(fails ? 1 : 0);
