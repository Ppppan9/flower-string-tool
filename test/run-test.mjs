// 视觉渲染、动效截图与端到端 Playwright 验证
import { chromium } from 'playwright-core';
import fs from 'fs';
import path from 'path';

const CHROME = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
].find(p => fs.existsSync(p));

if (!CHROME) throw new Error('No Chromium executable found');

const outDir = path.resolve('screenshots');
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
const errs = [];
page.on('pageerror', e => errs.push(String(e)));
page.on('console', m => m.type() === 'error' && errs.push(m.text()));

const url = 'file:///' + path.resolve('index.html').replace(/\\/g, '/');
await page.goto(url);
await page.waitForTimeout(700);

const stage = page.locator('#stage');

// 0) 默认启动即飞书《关卡总表 · 主线 第1关》，并依次截图验收 阳光融冰 / 冰封 / 8行挑战！
await page.evaluate(() => __game.stepVirtual(0.02, 42));
await page.screenshot({ path: path.join(outDir, '00_full_editor.png') });
await stage.screenshot({ path: path.join(outDir, '10_master_main1.png') });

await page.evaluate(() => { __game.set('sheetSource', 'sun_ice'); __game.stepVirtual(0.02, 42); });
await stage.screenshot({ path: path.join(outDir, '11_master_sun_ice.png') });

await page.evaluate(() => { __game.set('sheetSource', 'frozen'); __game.stepVirtual(0.02, 42); });
await stage.screenshot({ path: path.join(outDir, '12_master_frozen.png') });

await page.evaluate(() => { __game.set('sheetSource', 'challenge1'); __game.stepVirtual(0.02, 42); });
await stage.screenshot({ path: path.join(outDir, '13_master_challenge8.png') });

// 1) 切至参考第6关验证全套 1× 动效、4阶段开花与胜利花车
await page.evaluate(() => { __game.set('level', 'ref6'); __game.stepVirtual(0.02, 5); });
await stage.screenshot({ path: path.join(outDir, '01a_intro_rope_swing.png') });
await page.evaluate(() => __game.stepVirtual(0.02, 42));
await stage.screenshot({ path: path.join(outDir, '01_ref6_open.png') });

// 1.5) 逐套切换并截图验收额外 4 套商业化 UI 主题（法式玻璃花房 / 北欧木艺 / 地中海 / 皇家庄园 — 全套花朵/花盆/绳索/UI同步换装！）
for (const [tid, fname] of [
  ['glasshouse', '14_theme_glasshouse.png'],
  ['nordic', '15_theme_nordic.png'],
  ['mediterranean', '16_theme_mediterranean.png'],
  ['royal', '17_theme_royal.png'],
]) {
  await page.evaluate(id => { __game.set('uiTheme', id); __game.stepVirtual(0.02, 3); }, tid);
  await stage.screenshot({ path: path.join(outDir, fname) });
}
// 1.6) 强风吹动绳索实时物理效果验证截屏
await page.evaluate(() => {
  __game.set('uiTheme', 'glasshouse');
  __game.set('windEnabled', true);
  __game.set('windStrength', 22);
  __game.set('windDir', 0.8);
  __game.stepVirtual(0.03, 30);
});
await stage.screenshot({ path: path.join(outDir, '18_wind_field.png') });
await page.evaluate(() => {
  __game.set('windStrength', 3.5);
  __game.set('windDir', 0);
  __game.set('uiTheme', 'garden');
  __game.stepVirtual(0.03, 25);
});

// 2) 选中第6列高亮胶囊 + 飞花弧线中途 + 翻开问号花瓣爆裂
await page.evaluate(() => {
  __game.game.clickColumn(5);
  __game.stepVirtual(0.02, 3);
});
await stage.screenshot({ path: path.join(outDir, '02_selected_capsule.png') });

await page.evaluate(() => {
  __game.game.clickColumn(0);
  __game.stepVirtual(0.016, 6);
});
await stage.screenshot({ path: path.join(outDir, '03_mid_flight_reveal.png') });

// 2.5) 落到同色花下方后的“弹性压扁 + 目标列上方花朵联动波纹 + 同色双花亲吻绽放”反馈
await page.evaluate(() => __game.stepVirtual(0.02, 16));
await stage.screenshot({ path: path.join(outDir, '03b_landing_kiss_pulse.png') });

// 3) 推进到红盆 5 朵集齐，逐阶段截下 1× 正常节奏 4 阶段盛开动效
await page.evaluate(() => {
  __game.stepVirtual(0.03, 25);
  __game.game.clickColumn(5, 3);
  __game.game.clickColumn(3);
  __game.stepVirtual(0.03, 25);
  // 5 朵红花从 col 3 -> col 4
  __game.game.clickColumn(3, 0);
  __game.game.clickColumn(4);
  __game.stepVirtual(0.02, 8);
});
await stage.screenshot({ path: path.join(outDir, '04a_diagonal_stream.png') });

await page.evaluate(() => __game.stepVirtual(0.02, 25)); // domino pulse wave + Nice! banner
await stage.screenshot({ path: path.join(outDir, '04b_pulse_nice.png') });

await page.evaluate(() => __game.stepVirtual(0.02, 16)); // staggered offset converge into pot with luminous ribbons
await stage.screenshot({ path: path.join(outDir, '04c_vortex_ribbons.png') });

await page.evaluate(() => __game.stepVirtual(0.02, 20)); // sprout: flowers visibly growing out of pot rim + butterfly
await stage.screenshot({ path: path.join(outDir, '04d_bloom_pop_fly.png') });

await page.evaluate(() => __game.stepVirtual(0.02, 24)); // fly: sprouted pot arcing upward to top shelf
await stage.screenshot({ path: path.join(outDir, '04e_fly_to_shelf.png') });

// 4) 自动通关至胜利花车画面（复刻 00:44-00:46）
const wonInfo = await page.evaluate(() => {
  let moves = 0;
  while (!__game.G.won && moves < 150) {
    for (let k = 0; k < 60 && __game.game.isBusy(); k++) {
      __game.stepVirtual(0.035, 1);
    }
    if (__game.G.won) break;
    const mv = __game.game.findBestMove();
    if (!mv) {
      if (__game.G.pots.length < 8) { __game.game.addExtraWhitePot(); continue; }
      break;
    }
    __game.game.moveCol(mv.from, mv.to, mv.startIdx);
    moves++;
    __game.stepVirtual(0.035, 15);
  }
  __game.stepVirtual(0.04, 58);
  return { won: __game.G.won, moves, completed: __game.G.completedColors.length, total: __game.G.totalTargetPots };
});
console.log('ref6 solve result:', wonInfo);
await stage.screenshot({ path: path.join(outDir, '05_victory_cart.png') });

// 5) 切换到第7关（6连胜开场盾牌 + 7列大量问号）
await page.evaluate(() => {
  __game.set('level', 'ref7');
  __game.stepVirtual(0.02, 18);
});
await stage.screenshot({ path: path.join(outDir, '06_ref7_streak_shield.png') });

await page.evaluate(() => {
  __game.stepVirtual(0.05, 45);
});
await stage.screenshot({ path: path.join(outDir, '07_ref7_board.png') });

// 6) 关卡搭建器弹窗验证：打开 -> 设为 5 列 × 4 行 -> 随机生成花朵 -> 截图 -> 点击应用到舞台并截图！
const hasOldShapeBtn = await page.locator('#btnShape').count();
if (hasOldShapeBtn > 0) throw new Error('Old #btnShape button should be removed!');
const hasBuilderBtn = await page.locator('#btnBuilder').count();
if (hasBuilderBtn !== 1) throw new Error('#btnBuilder button missing!');

await page.click('#btnBuilder');
await page.waitForTimeout(250);
await page.fill('#lbCols', '5');
await page.fill('#lbRows', '4');
await page.fill('#lbTotalPots', '6');
await page.fill('#lbColors', '4');
await page.fill('#lbWhites', '2');
await page.fill('#lbTitle', '第18关(自建)');
await page.click('#lbBtnRandom');
await page.waitForTimeout(200);
await page.screenshot({ path: path.join(outDir, '08_level_builder.png') });

await page.click('#lbBtnApply');
await page.waitForTimeout(250);
const customInfo = await page.evaluate(() => {
  __game.stepVirtual(0.02, 42);
  return {
    level: __game.S.level,
    title: __game.G.level.title,
    cols: __game.G.pots.length,
    maxRope: __game.G.maxRope,
  };
});
console.log('level builder apply result:', customInfo);
if (customInfo.level !== 'custom' || customInfo.cols !== 5 || customInfo.maxRope !== 4) {
  throw new Error('Level builder apply failed: ' + JSON.stringify(customInfo));
}
await stage.screenshot({ path: path.join(outDir, '09_custom_level_stage.png') });

await browser.close();
if (errs.length) {
  console.error('PAGE ERRORS:', errs);
  process.exit(1);
}
if (!wonInfo.won) {
  console.error('FAIL: did not win ref6');
  process.exit(1);
}
console.log('RUN-TEST ALL PASS');
