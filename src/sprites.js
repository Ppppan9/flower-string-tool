// 高清离线精灵图集（2× Retina，1:1 像素级复刻 Sort Streak 9 种不同植物品种鲜花、花盆、木架、蝴蝶与 UI）
// 对照 ref_full_0s.png / ref_full_18s.png：
// - 红花：扶桑/朱槿（5瓣宽大波浪深红绒面瓣 + 标志性细长弯曲金黄花蕊柱头！）
// - 粉花：樱花/鸡蛋花（5瓣修长星形尖瓣 + 玫红花心折痕 + 精致小金橘花蕊点）
// - 蓝花：蓝花丹（5瓣圆润桃形钴蓝瓣 + 深蓝中心沟槽 + 6~7颗金橘花蕊珠）
// - 淡紫：紫罗兰/丁香（5瓣柔和波浪浅紫瓣 + 发光白紫花心 + 亮黄花蕊簇）
// - 橙花：金莲/橙槿（5瓣扇贝波浪亮橙瓣 + 炽热朱红花喉 + 金黄花蕊珠簇）
// - 黄花：向日葵（10瓣饱满圆润金黄重瓣 + 光泽巧克力棕弧面花盘）
// - 天蓝：勿忘我（6瓣饱满天蓝圆瓣 + 浅白星芒内纹 + 金黄花蕊珠）
// - 深紫：紫桔梗（5瓣深褶皱亮紫瓣 + 浅紫白放射条纹 + 金黄花蕊珠）
// - 绿花：绿樱/四叶花（5瓣心尖翠绿瓣 + 嫩绿中心柔光 + 金黄花蕊）

import { COLORS, COLOR_ORDER } from './level.js';
import { DW, DH, PRAISE_LIST } from './game.js';
import { getThemeAssets, resolveThemePot, resolveThemeFlower, resolveThemeMysteryBase } from './commercial_ui.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function rrect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// 1. 温润米白植物暗纹背景 (720×1280)
function buildBackgroundSprite(S) {
  const c = makeCanvas(DW, DH);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, DH);
  g.addColorStop(0, S.bgTop || '#f3ede0');
  g.addColorStop(0.5, S.bgMid || '#ece5d6');
  g.addColorStop(1, S.bgBottom || '#e6decb');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, DW, DH);

  // 顶部柔和自然枝叶投影（复刻 ref_full_0s.png 顶部淡棕叶影）
  function drawCornerLeaves(ox, oy, sx, sy, rot) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    ctx.fillStyle = 'rgba(202, 190, 168, 0.36)';
    ctx.strokeStyle = 'rgba(196, 184, 162, 0.32)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(55, 35, 115, 95, 175, 185);
    ctx.stroke();
    const leaves = [
      [30, 26, -0.7, 56, 20],
      [62, 58, 0.55, 62, 22],
      [96, 94, -0.62, 60, 21],
      [128, 132, 0.45, 56, 20],
      [160, 172, -0.45, 48, 17],
    ];
    for (const [lx, ly, a, len, wid] of leaves) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
      ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  drawCornerLeaves(-20, -15, 1.05, 1.05, 0.12);
  drawCornerLeaves(DW + 20, -10, -1.05, 1.05, -0.14);
  drawCornerLeaves(-25, DH + 15, 1.0, -1.0, -0.15);
  drawCornerLeaves(DW + 25, DH + 15, -1.0, -1.0, 0.15);

  const rg = ctx.createRadialGradient(DW / 2, 620, 40, DW / 2, 620, 480);
  rg.addColorStop(0, 'rgba(255,253,248,0.30)');
  rg.addColorStop(1, 'rgba(255,253,248,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, DW, DH);
  return { c, w: DW, h: DH, ax: 0, ay: 0 };
}

// 2. 蜂蜜橡木横梁 (700×52)
function buildWoodRackSprite() {
  const w = 700, h = 56;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);

  ctx.save();
  ctx.shadowColor = 'rgba(110, 70, 28, 0.30)';
  ctx.shadowBlur = 11;
  ctx.shadowOffsetY = 6;
  rrect(ctx, 10, 12, w - 20, 28, 8);
  ctx.fillStyle = '#de9a45';
  ctx.fill();
  ctx.restore();

  rrect(ctx, 10, 12, w - 20, 28, 8);
  const g = ctx.createLinearGradient(0, 12, 0, 40);
  g.addColorStop(0, '#fae0a8');
  g.addColorStop(0.18, '#f0b968');
  g.addColorStop(0.74, '#dd9842');
  g.addColorStop(1, '#ba7324');
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  rrect(ctx, 10, 12, w - 20, 28, 8);
  ctx.clip();
  ctx.strokeStyle = 'rgba(160, 92, 24, 0.14)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    const yy = 16 + i * 5;
    ctx.beginPath();
    ctx.moveTo(10, yy);
    ctx.bezierCurveTo(220, yy + (i % 2 ? 2 : -2), 460, yy + (i % 2 ? -2 : 2), w - 10, yy);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 249, 232, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 13.5);
  ctx.lineTo(w - 16, 13.5);
  ctx.stroke();
  ctx.restore();

  // 暖木描边
  rrect(ctx, 10, 12, w - 20, 28, 8);
  ctx.strokeStyle = 'rgba(155, 92, 28, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  return { c, w, h, ax: w / 2, ay: h / 2 };
}

// 3. 高光浮雕陶瓷花盆（白盆简洁无浮雕花，彩色盆带浮雕花纹，精准复刻 ref_full_0s.png！）
function buildPotSprite(colorId) {
  const pal = COLORS[colorId] || COLORS.white;
  const w = 114, h = 92;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);

  const cx = w / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(65, 42, 20, 0.22)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;

  // 盆身
  ctx.beginPath();
  ctx.moveTo(cx - 39, 29);
  ctx.lineTo(cx + 39, 29);
  ctx.quadraticCurveTo(cx + 37, 74, cx + 28, 80);
  ctx.quadraticCurveTo(cx, 84, cx - 28, 80);
  ctx.quadraticCurveTo(cx - 37, 74, cx - 39, 29);
  ctx.closePath();

  const bg = ctx.createLinearGradient(cx - 40, 29, cx + 40, 80);
  bg.addColorStop(0, pal.potRim);
  bg.addColorStop(0.25, pal.pot);
  bg.addColorStop(0.8, pal.pot);
  bg.addColorStop(1, pal.potDark);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.restore();

  // 盆沿下方细暗影
  ctx.beginPath();
  ctx.moveTo(cx - 39, 29);
  ctx.lineTo(cx + 39, 29);
  ctx.lineTo(cx + 37, 36);
  ctx.quadraticCurveTo(cx, 39, cx - 37, 36);
  ctx.closePath();
  ctx.fillStyle = 'rgba(0,0,0,0.13)';
  ctx.fill();

  // 左侧垂直高光
  ctx.beginPath();
  ctx.ellipse(cx - 22, 56, 6.5, 18, -0.08, 0, Math.PI * 2);
  ctx.fillStyle = colorId === 'white' ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.22)';
  ctx.fill();

  // 彩色盆正面中央浮雕小花（白盆无花纹，严格复刻原图！）
  if (colorId !== 'white') {
    ctx.save();
    ctx.translate(cx, 58);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    const n = colorId === 'sky' ? 6 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 7.2, Math.sin(a) * 7.2, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 圆润外翻盆沿
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.14)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 45, 22);
  ctx.quadraticCurveTo(cx - 45, 13, cx - 34, 13);
  ctx.lineTo(cx + 34, 13);
  ctx.quadraticCurveTo(cx + 45, 13, cx + 45, 22);
  ctx.quadraticCurveTo(cx + 45, 31, cx + 36, 31);
  ctx.lineTo(cx - 36, 31);
  ctx.quadraticCurveTo(cx - 45, 31, cx - 45, 22);
  ctx.closePath();
  const rg = ctx.createLinearGradient(cx - 45, 13, cx + 45, 31);
  rg.addColorStop(0, pal.potRim);
  rg.addColorStop(0.35, pal.pot);
  rg.addColorStop(0.84, pal.pot);
  rg.addColorStop(1, pal.potDark);
  ctx.fillStyle = rg;
  ctx.fill();
  ctx.restore();

  // 盆沿顶部柔和椭圆光带
  ctx.beginPath();
  ctx.ellipse(cx - 16, 19, 14, 3, -0.06, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.fill();

  return { c, w, h, ax: w / 2, ay: h / 2 };
}

// 绘制小花朵（盛开花束盆 / 赞美字装饰用）
function drawMiniFlower(ctx, x, y, r, pal) {
  ctx.save();
  ctx.translate(x, y);
  const petals = pal.shape === 'sunflower' ? 8 : (pal.id === 'sky' ? 6 : 5);
  for (let i = 0; i < petals; i++) {
    const a = (i * Math.PI * 2) / petals - Math.PI / 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(r * 0.56, 0, r * 0.52, r * 0.40, 0, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(r * 0.4, -r * 0.1, 1, r * 0.5, 0, r * 0.62);
    g.addColorStop(0, pal.petalLight);
    g.addColorStop(0.6, pal.petal);
    g.addColorStop(1, pal.petalDark);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = pal.center;
  ctx.fill();
  ctx.restore();
}

// 4b. 仅花冠（绿叶 + 满簇盛开鲜花，锚点在盆口底边中央，供 sprout 阶段从盆口向上“长出鲜花”动效！）
function buildBloomCrownSprite(colorId) {
  const pal = COLORS[colorId] || COLORS.red;
  const w = 144, h = 92;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);

  const cx = w / 2;
  const leafSpots = [
    [-42, 54, -0.55, 26, 13, '#238c2d'],
    [42, 54, 0.55, 26, 13, '#238c2d'],
    [-48, 68, -0.25, 23, 11, '#32b03c'],
    [48, 68, 0.25, 23, 11, '#32b03c'],
    [-28, 34, -0.85, 25, 13, '#39be44'],
    [28, 34, 0.85, 25, 13, '#39be44'],
    [0, 24, 0, 28, 15, '#46cf50'],
    [-16, 52, -0.35, 24, 14, '#208229'],
    [16, 52, 0.35, 24, 14, '#208229'],
  ];
  ctx.save();
  ctx.shadowColor = 'rgba(30,55,25,0.24)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  for (const [lx, ly, a, rx, ry, col] of leafSpots) {
    ctx.save();
    ctx.translate(cx + lx, ly);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  const miniSpots = [
    [-29, 60, 16], [29, 60, 16], [0, 64, 18],
    [-37, 44, 15], [37, 44, 15], [-15, 42, 17], [15, 42, 17],
    [0, 30, 16], [-23, 29, 14], [23, 29, 14],
  ];
  for (const [mx, my, r] of miniSpots) {
    drawMiniFlower(ctx, cx + mx, my, r, pal);
  }
  return { c, w, h, ax: w / 2, ay: 74 };
}

// 4. 盛开花束陶瓷盆（茂密翠绿枝叶 + 满盆绽放立体花束）
function buildBloomPotSprite(colorId) {
  const pal = COLORS[colorId] || COLORS.red;
  const w = 144, h = 154;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);

  const cx = w / 2;
  const leafSpots = [
    [-42, 48, -0.55, 26, 13, '#238c2d'],
    [42, 48, 0.55, 26, 13, '#238c2d'],
    [-48, 64, -0.25, 23, 11, '#32b03c'],
    [48, 64, 0.25, 23, 11, '#32b03c'],
    [-28, 28, -0.85, 25, 13, '#39be44'],
    [28, 28, 0.85, 25, 13, '#39be44'],
    [0, 18, 0, 28, 15, '#46cf50'],
    [-16, 46, -0.35, 24, 14, '#208229'],
    [16, 46, 0.35, 24, 14, '#208229'],
  ];
  ctx.save();
  ctx.shadowColor = 'rgba(30,55,25,0.24)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  for (const [lx, ly, a, rx, ry, col] of leafSpots) {
    ctx.save();
    ctx.translate(cx + lx, ly);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  const potSpr = buildPotSprite(colorId);
  ctx.drawImage(potSpr.c, 0, 0, potSpr.c.width, potSpr.c.height, cx - potSpr.w / 2, 56, potSpr.w, potSpr.h);

  const miniSpots = [
    [-29, 54, 16], [29, 54, 16], [0, 58, 18],
    [-37, 38, 15], [37, 38, 15], [-15, 36, 17], [15, 36, 17],
    [0, 24, 16], [-23, 23, 14], [23, 23, 14],
  ];
  for (const [mx, my, r] of miniSpots) {
    drawMiniFlower(ctx, cx + mx, my, r, pal);
  }
  return { c, w, h, ax: w / 2, ay: h * 0.62 };
}

// 5. 顶部未完成灰色迷你花盆剪影
function buildEmptyShelfPotSprite() {
  const w = 54, h = 50;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  const cx = w / 2;
  ctx.beginPath();
  ctx.moveTo(cx - 17, 16);
  ctx.lineTo(cx + 17, 16);
  ctx.quadraticCurveTo(cx + 15, 40, cx + 11, 44);
  ctx.quadraticCurveTo(cx, 46, cx - 11, 44);
  ctx.quadraticCurveTo(cx - 15, 40, cx - 17, 16);
  ctx.closePath();
  const g = ctx.createLinearGradient(cx - 18, 16, cx + 18, 44);
  g.addColorStop(0, '#c8d1d9');
  g.addColorStop(0.5, '#b8c3cd');
  g.addColorStop(1, '#a3b0bc');
  ctx.fillStyle = g;
  ctx.fill();

  rrect(ctx, cx - 20, 10, 40, 8, 4);
  ctx.fillStyle = '#d1dae2';
  ctx.fill();
  return { c, w, h, ax: w / 2, ay: h / 2 };
}

// 辅助：画一簇立体金橘花蕊珠（蓝花 / 橙花 / 天蓝 / 紫花共用）
function drawStamenCluster(ctx, count, ringR, dotR, fillMain, fillHigh, darkRing) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, ringR + dotR * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = darkRing;
  ctx.fill();
  const pts = [[0, 0]];
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count - Math.PI / 2;
    pts.push([Math.cos(a) * ringR, Math.sin(a) * ringR]);
  }
  for (const [px, py] of pts) {
    ctx.beginPath();
    ctx.arc(px, py, dotR, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(px - dotR * 0.3, py - dotR * 0.3, 0.5, px, py, dotR);
    g.addColorStop(0, fillHigh);
    g.addColorStop(0.6, fillMain);
    g.addColorStop(1, darkRing);
    ctx.fillStyle = g;
    ctx.fill();
  }
  ctx.restore();
}

// 6. 9 种真实植物品种超精致高清花朵精灵（1:1 对照 ref_full_0s.png & ref_full_18s.png 重绘！）
function buildFlowerSprite(colorId) {
  const w = 122, h = 122;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  const cx = w / 2, cy = h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = 'rgba(68, 44, 24, 0.28)';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 5;

  if (colorId === 'red') {
    // ===== 红花：扶桑 / 朱槿 (Hibiscus) —— 5瓣波浪深红绒面瓣 + 弯曲长金蕊柱头！ =====
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-24, -8, -28, -32, -16, -44);
      ctx.quadraticCurveTo(-7, -49, 0, -45);
      ctx.quadraticCurveTo(7, -49, 16, -44);
      ctx.bezierCurveTo(28, -32, 24, -8, 0, 0);
      ctx.closePath();

      const pg = ctx.createRadialGradient(0, -10, 4, 0, -24, 42);
      pg.addColorStop(0, '#78080c');
      pg.addColorStop(0.24, '#c41216');
      pg.addColorStop(0.68, '#eb261e');
      pg.addColorStop(0.92, '#ff5947');
      pg.addColorStop(1, '#d91a16');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // 丝绒放射褶皱纹理
      ctx.strokeStyle = 'rgba(110, 6, 10, 0.34)';
      ctx.lineWidth = 1.4;
      for (const vx of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.moveTo(vx * 0.25, -8);
        ctx.quadraticCurveTo(vx * 0.85, -24, vx * 1.1, -38);
        ctx.stroke();
      }
      // 柔和花瓣边缘高光
      ctx.beginPath();
      ctx.ellipse(-6, -34, 7, 3.2, -0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 196, 180, 0.32)';
      ctx.fill();
      ctx.restore();
    }
    // 深红花心凹窝
    ctx.shadowColor = 'transparent';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#5e0508';
    ctx.fill();
    // 标志性细长弯曲金黄花蕊柱头（精准还原 ref_full_0s.png 红花！）
    ctx.save();
    ctx.strokeStyle = '#ffdf78';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1, 2);
    ctx.quadraticCurveTo(-2, -10, -6, -21);
    ctx.stroke();
    // 顶部一簇小金色花粉粒
    const tips = [[-6, -22], [-10, -19], [-2, -20], [-8, -25], [-4, -24]];
    for (const [tx, ty] of tips) {
      ctx.beginPath();
      ctx.arc(tx, ty, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe96b';
      ctx.fill();
      ctx.strokeStyle = '#c46a08';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
    ctx.restore();

  } else if (colorId === 'pink') {
    // ===== 粉花：樱花/星形粉瓣 —— 5瓣修长尖瓣 + 玫红中心沟 + 精致小金橘花蕊点！ =====
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-18, -10, -23, -34, -8, -46);
      ctx.quadraticCurveTo(0, -50, 8, -46);
      ctx.bezierCurveTo(23, -34, 18, -10, 0, 0);
      ctx.closePath();

      const pg = ctx.createRadialGradient(0, -6, 3, 0, -24, 42);
      pg.addColorStop(0, '#c4185c');
      pg.addColorStop(0.28, '#f53b88');
      pg.addColorStop(0.7, '#ff6aad');
      pg.addColorStop(1, '#ff9ec9');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(186, 22, 86, 0.26)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 中心精致细折痕
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(0, -28);
      ctx.strokeStyle = 'rgba(184, 16, 82, 0.36)';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.stroke();

      // 粉嫩丝滑高光
      ctx.beginPath();
      ctx.ellipse(-5, -31, 6, 3.5, -0.45, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.fill();
      ctx.restore();
    }
    // 精致小金橘点中心（复刻原图粉花小而脆的橙黄点！）
    ctx.shadowColor = 'transparent';
    ctx.beginPath();
    ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
    const cg = ctx.createRadialGradient(-1.5, -1.5, 1, 0, 0, 6.5);
    cg.addColorStop(0, '#fff5a0');
    cg.addColorStop(0.55, '#ffbb28');
    cg.addColorStop(1, '#d95810');
    ctx.fillStyle = cg;
    ctx.fill();

  } else if (colorId === 'blue') {
    // ===== 蓝花：蓝花丹 —— 5瓣圆润桃形深蓝瓣 + 亮钴蓝高光 + 6颗橘黄花蕊珠！ =====
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-21, -10, -25, -36, -9, -46);
      ctx.quadraticCurveTo(0, -49, 9, -46);
      ctx.bezierCurveTo(25, -36, 21, -10, 0, 0);
      ctx.closePath();

      const pg = ctx.createRadialGradient(-3, -28, 3, 0, -22, 38);
      pg.addColorStop(0, '#59b5ff');
      pg.addColorStop(0.5, '#1e73f0');
      pg.addColorStop(0.85, '#0e47ba');
      pg.addColorStop(1, '#08328c');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(8, 36, 110, 0.35)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // 深蓝主叶脉凹槽
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(0, -29);
      ctx.strokeStyle = 'rgba(6, 32, 102, 0.45)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-6, -32, 6, 3.2, -0.4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(200, 235, 255, 0.35)';
      ctx.fill();
      ctx.restore();
    }
    ctx.shadowColor = 'transparent';
    drawStamenCluster(ctx, 6, 7.2, 3.3, '#ffbc1c', '#fff49e', '#b85408');

  } else if (colorId === 'lavender') {
    // ===== 淡紫花：紫罗兰 —— 5瓣波浪淡紫 + 柔和白紫发光花心 + 鲜黄多点花蕊！ =====
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-22, -10, -26, -35, -12, -45);
      ctx.quadraticCurveTo(0, -49, 12, -45);
      ctx.bezierCurveTo(26, -35, 22, -10, 0, 0);
      ctx.closePath();

      // 内白外紫的梦幻柔光渐变（复刻 ref_full_0s.png 第1列！）
      const pg = ctx.createRadialGradient(0, -10, 4, 0, -22, 42);
      pg.addColorStop(0, '#f8f0ff');
      pg.addColorStop(0.32, '#e2c9ff');
      pg.addColorStop(0.72, '#b983f7');
      pg.addColorStop(1, '#8f52db');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(130, 74, 200, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(0, -26);
      ctx.strokeStyle = 'rgba(148, 92, 220, 0.28)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }
    ctx.shadowColor = 'transparent';
    drawStamenCluster(ctx, 7, 8.2, 3.6, '#ffd228', '#fff8b8', '#cf7b08');

  } else if (colorId === 'orange') {
    // ===== 橙花：金莲橙槿 —— 5瓣扇贝亮橙 + 炽热朱红花喉 + 金黄花蕊珠簇！ =====
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-23, -10, -27, -34, -12, -45);
      ctx.quadraticCurveTo(0, -48, 12, -45);
      ctx.bezierCurveTo(27, -34, 23, -10, 0, 0);
      ctx.closePath();

      const pg = ctx.createRadialGradient(0, -8, 3, 0, -22, 42);
      pg.addColorStop(0, '#c82008');
      pg.addColorStop(0.28, '#ee460a');
      pg.addColorStop(0.65, '#ff8014');
      pg.addColorStop(0.92, '#ffb642');
      pg.addColorStop(1, '#e66308');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(196, 62, 6, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(0, -28);
      ctx.strokeStyle = 'rgba(180, 32, 4, 0.34)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }
    ctx.shadowColor = 'transparent';
    drawStamenCluster(ctx, 6, 7.6, 3.3, '#ffda38', '#fff7ba', '#b83204');

  } else if (colorId === 'yellow') {
    // ===== 向日葵：10瓣饱满圆润金黄重瓣 + 光泽巧克力棕弧面花盘（精准复刻 ref_full_18s.png！） =====
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n - Math.PI / 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-13, -14, -15, -39, 0, -47);
      ctx.bezierCurveTo(15, -39, 13, -14, 0, 0);
      ctx.closePath();
      const pg = ctx.createRadialGradient(0, -14, 2, 0, -26, 34);
      pg.addColorStop(0, '#d97e04');
      pg.addColorStop(0.32, '#ffba0e');
      pg.addColorStop(0.82, '#ffe04a');
      pg.addColorStop(1, '#f5a808');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(190, 108, 0, 0.30)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    }
    // 光泽巧克力棕圆润花盘
    ctx.shadowColor = 'rgba(60, 26, 4, 0.35)';
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 19.5, 0, Math.PI * 2);
    const cg = ctx.createRadialGradient(-5, -6, 2, 0, 0, 20);
    cg.addColorStop(0, '#a6622b');
    cg.addColorStop(0.55, '#6b320e');
    cg.addColorStop(1, '#3d1904');
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#331403';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // 柔润高光弧
    ctx.beginPath();
    ctx.ellipse(-6, -7, 6, 3.5, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 220, 175, 0.25)';
    ctx.fill();

  } else if (colorId === 'sky') {
    // ===== 天蓝花：勿忘我 —— 6瓣饱满天蓝圆瓣 + 浅白内星纹 + 明黄花蕊珠（精准复刻 ref_full_18s.png！） =====
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n - Math.PI / 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-19, -12, -21, -38, 0, -46);
      ctx.bezierCurveTo(21, -38, 19, -12, 0, 0);
      ctx.closePath();

      const pg = ctx.createRadialGradient(0, -10, 4, 0, -24, 40);
      pg.addColorStop(0, '#eefaff');
      pg.addColorStop(0.3, '#8de0ff');
      pg.addColorStop(0.7, '#34b0fa');
      pg.addColorStop(1, '#127cd6');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(14, 108, 196, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
    ctx.shadowColor = 'transparent';
    drawStamenCluster(ctx, 6, 7.6, 3.4, '#ffd428', '#fff8ba', '#c97808');

  } else if (colorId === 'purple') {
    // ===== 深紫花：紫桔梗 —— 5瓣深褶皱亮紫瓣 + 浅紫白条纹 + 金黄花蕊珠（精准复刻 ref_full_18s.png！） =====
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-24, -10, -28, -32, -14, -45);
      ctx.quadraticCurveTo(-5, -49, 0, -44);
      ctx.quadraticCurveTo(5, -49, 14, -45);
      ctx.bezierCurveTo(28, -32, 24, -10, 0, 0);
      ctx.closePath();

      const pg = ctx.createRadialGradient(0, -12, 3, 0, -24, 42);
      pg.addColorStop(0, '#4f0da8');
      pg.addColorStop(0.28, '#8a28f0');
      pg.addColorStop(0.7, '#b55cff');
      pg.addColorStop(1, '#7c1ce0');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(72, 14, 140, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 浅白紫脉络条纹
      ctx.strokeStyle = 'rgba(240, 214, 255, 0.42)';
      ctx.lineWidth = 1.8;
      for (const vx of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.moveTo(vx * 0.3, -10);
        ctx.lineTo(vx * 1.0, -32);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.shadowColor = 'transparent';
    drawStamenCluster(ctx, 6, 7.5, 3.3, '#ffbe24', '#fff5a6', '#9e4a06');

  } else {
    // ===== 绿花：绿四叶/五叶樱 —— 5瓣心尖翠绿瓣 + 嫩黄绿中心 + 金黄花蕊 =====
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-20, -10, -25, -36, -9, -45);
      ctx.quadraticCurveTo(0, -43, 0, -40);
      ctx.quadraticCurveTo(0, -43, 9, -45);
      ctx.bezierCurveTo(25, -36, 20, -10, 0, 0);
      ctx.closePath();

      const pg = ctx.createRadialGradient(0, -12, 3, 0, -24, 40);
      pg.addColorStop(0, '#d8ff8a');
      pg.addColorStop(0.32, '#5ae056');
      pg.addColorStop(0.72, '#24b834');
      pg.addColorStop(1, '#128520');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(12, 98, 22, 0.3)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
    ctx.shadowColor = 'transparent';
    drawStamenCluster(ctx, 5, 6.8, 3.2, '#ffd832', '#fff8b8', '#a86204');
  }

  ctx.restore();
  return { c, w, h, ax: w / 2, ay: h / 2 };
}

// 7. 哑光灰问号盲盒花 (`?`)
function buildMysteryFlowerSprite() {
  const w = 122, h = 122;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  const cx = w / 2, cy = h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = 'rgba(50, 54, 62, 0.30)';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 5;

  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-22, -12, -25, -42, 0, -46);
    ctx.bezierCurveTo(25, -42, 22, -12, 0, 0);
    ctx.closePath();
    const g = ctx.createRadialGradient(-4, -28, 3, 0, -22, 34);
    g.addColorStop(0, '#969da6');
    g.addColorStop(0.55, '#767d86');
    g.addColorStop(1, '#585e66');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(38,42,48,0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  ctx.shadowColor = 'rgba(0,0,0,0.32)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 46px "Arial Rounded MT Bold", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 3);
  ctx.restore();
  return { c, w, h, ax: w / 2, ay: h / 2 };
}

// 8. 单个飘落花瓣精灵（随主题风格同步微调形状与光泽）
function buildPetalParticleSprite(colorId, themeId = 'garden') {
  const pal = COLORS[colorId] || COLORS.pink;
  const w = 34, h = 24;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  ctx.translate(w / 2, h / 2);
  ctx.beginPath();
  if (themeId === 'nordic') {
    // 北欧柔圆花瓣
    ctx.ellipse(0, 0, 11, 7.5, 0, 0, Math.PI * 2);
  } else if (themeId === 'glasshouse') {
    // 法式修长水彩花瓣
    ctx.moveTo(-14, 0);
    ctx.bezierCurveTo(-4, -9, 6, -7, 14, 0);
    ctx.bezierCurveTo(6, 7, -4, 9, -14, 0);
  } else {
    ctx.moveTo(-13, 0);
    ctx.quadraticCurveTo(-2, -10, 13, 0);
    ctx.quadraticCurveTo(-2, 10, -13, 0);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(-10, -6, 10, 6);
  g.addColorStop(0, pal.petalLight);
  g.addColorStop(0.6, pal.petal);
  g.addColorStop(1, pal.petalDark);
  ctx.fillStyle = g;
  ctx.fill();
  if (themeId === 'royal') {
    ctx.strokeStyle = 'rgba(255, 238, 168, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  return { c, w, h, ax: w / 2, ay: h / 2 };
}

// 9. 盛开时飞出的可爱小蝴蝶精灵（复刻视频 4.05s 粉蝶 / 4.13s 绿蝶 / 17.40s 粉蝶！）
function buildButterflySprite(wingColor, accentColor) {
  const w = 44, h = 36;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  ctx.translate(w / 2, h / 2);
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.beginPath();
    ctx.ellipse(9, -5, 10, 7, -0.35, 0, Math.PI * 2);
    ctx.fillStyle = wingColor;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(7, 5, 7, 5.5, 0.35, 0, Math.PI * 2);
    ctx.fillStyle = accentColor;
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath();
  ctx.ellipse(0, 0, 2.2, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  return { c, w, h, ax: w / 2, ay: h / 2 };
}

// 10. 四叶花纹金币精灵（精准复刻 ref_full_0s.png 右上角四叶草金币！）
function buildCoinSprite() {
  const w = 48, h = 48;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  const cx = w / 2, cy = h / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(160, 100, 10, 0.28)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 19, 0, Math.PI * 2);
  const g = ctx.createLinearGradient(cx - 16, cy - 16, cx + 16, cy + 16);
  g.addColorStop(0, '#fff08a');
  g.addColorStop(0.45, '#ffc828');
  g.addColorStop(1, '#df8f0c');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, 14.5, 0, Math.PI * 2);
  ctx.strokeStyle = '#df8f0c';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 中央四叶花纹浮雕
  ctx.fillStyle = '#ffe96b';
  ctx.strokeStyle = '#d48208';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 5.2, cy + Math.sin(a) * 5.2, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  return { c, w, h, ax: w / 2, ay: h / 2 };
}

// 11. 带两侧小花的赞美横幅艺术字（支持 10 档连击阶梯 Nice! → Legendary X4）
function buildPraiseSprite(def) {
  const w = 580, h = 114;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  const fontSize = def.text.length >= 11 ? 50 : 58;
  ctx.font = `900 ${fontSize}px "Arial Rounded MT Bold", "Fredoka One", "Microsoft YaHei", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const tw = ctx.measureText(def.text).width;
  const pal = COLORS[def.flower || 'sky'] || COLORS.sky;

  for (const dir of [-1, 1]) {
    const fx = w / 2 + dir * (tw / 2 + 34);
    const fy = h / 2 + 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.beginPath();
    ctx.arc(fx, fy, 19, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
    drawMiniFlower(ctx, fx, fy, 14, pal);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(fx + dir * 24, fy - 14, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.shadowColor = def.shadow;
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 14;
  ctx.strokeStyle = def.stroke;
  ctx.strokeText(def.text, w / 2, h / 2);
  ctx.restore();

  const g = ctx.createLinearGradient(0, 18, 0, h - 18);
  g.addColorStop(0, def.grad[0]);
  g.addColorStop(1, def.grad[1]);
  ctx.fillStyle = g;
  ctx.fillText(def.text, w / 2, h / 2);

  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(255,255,255,0.26)';
  ctx.fillRect(0, 0, w, h * 0.45);
  ctx.restore();

  return { c, w, h, ax: w / 2, ay: h / 2 };
}

// 12. 胜利画面双层薄荷绿花园花车
function buildVictoryCartSprite() {
  const w = 520, h = 360;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  const cx = w / 2;

  const grass = ctx.createRadialGradient(cx, 286, 30, cx, 286, 210);
  grass.addColorStop(0, '#8fe265');
  grass.addColorStop(0.7, '#58b942');
  grass.addColorStop(1, '#3d9932');
  ctx.beginPath();
  ctx.ellipse(cx, 292, 196, 36, 0, 0, Math.PI * 2);
  ctx.fillStyle = grass;
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = '#43b896';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + 132, 162);
  ctx.quadraticCurveTo(cx + 178, 128, cx + 204, 122);
  ctx.stroke();
  ctx.strokeStyle = '#75e3c2';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx + 138, 156);
  ctx.quadraticCurveTo(cx + 176, 124, cx + 202, 118);
  ctx.stroke();
  ctx.restore();

  rrect(ctx, cx - 128, 86, 256, 170, 14);
  const woodBack = ctx.createLinearGradient(0, 86, 0, 256);
  woodBack.addColorStop(0, '#f3ca8c');
  woodBack.addColorStop(0.5, '#dfab63');
  woodBack.addColorStop(1, '#b97e38');
  ctx.fillStyle = woodBack;
  ctx.fill();

  ctx.fillStyle = '#cf924a';
  ctx.fillRect(cx - 128, 152, 256, 14);
  ctx.fillStyle = '#f8d89e';
  ctx.fillRect(cx - 128, 148, 256, 6);
  ctx.fillStyle = '#c2833c';
  ctx.fillRect(cx - 134, 224, 268, 16);
  ctx.fillStyle = '#f8d89e';
  ctx.fillRect(cx - 134, 218, 268, 7);

  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + dir * 124, 78);
    ctx.quadraticCurveTo(cx + dir * 144, 78, cx + dir * 146, 108);
    ctx.lineTo(cx + dir * 150, 258);
    ctx.lineTo(cx + dir * 124, 258);
    ctx.closePath();
    const sg = ctx.createLinearGradient(cx + dir * 124, 78, cx + dir * 150, 258);
    sg.addColorStop(0, '#72e3c2');
    sg.addColorStop(0.5, '#46be9c');
    sg.addColorStop(1, '#2b9477');
    ctx.fillStyle = sg;
    ctx.fill();
  }

  rrect(ctx, cx - 148, 240, 296, 38, 14);
  const baseG = ctx.createLinearGradient(0, 240, 0, 278);
  baseG.addColorStop(0, '#fff7e0');
  baseG.addColorStop(1, '#ebd7ad');
  ctx.fillStyle = baseG;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#47be9b';
  ctx.stroke();

  ctx.strokeStyle = '#79cfa8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - 65, 259);
  ctx.quadraticCurveTo(cx - 32, 249, cx, 259);
  ctx.quadraticCurveTo(cx + 32, 269, cx + 65, 259);
  ctx.stroke();
  drawMiniFlower(ctx, cx, 259, 8, COLORS.orange);

  for (const wx of [cx - 92, cx + 92]) {
    ctx.beginPath();
    ctx.arc(wx, 286, 26, 0, Math.PI * 2);
    const wg = ctx.createRadialGradient(wx - 6, 280, 3, wx, 286, 26);
    wg.addColorStop(0, '#ffe073');
    wg.addColorStop(0.7, '#f0a629');
    wg.addColorStop(1, '#c47612');
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#a35d08';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(wx, 286, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#fff5cf';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(wx, 286, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#d98816';
    ctx.fill();
  }

  const decorLeaves = [
    [-162, 255, -0.5, 26, 14, '#36b540'], [-152, 232, -0.9, 24, 12, '#4ad154'],
    [-174, 272, -0.1, 24, 12, '#289432'],
    [162, 255, 0.5, 26, 14, '#36b540'], [152, 232, 0.9, 24, 12, '#4ad154'],
    [174, 272, 0.1, 24, 12, '#289432'],
  ];
  for (const [lx, ly, a, rx, ry, col] of decorLeaves) {
    ctx.save();
    ctx.translate(cx + lx, ly);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }
  drawMiniFlower(ctx, cx - 165, 246, 14, COLORS.pink);
  drawMiniFlower(ctx, cx - 144, 266, 11, COLORS.lavender);
  drawMiniFlower(ctx, cx + 165, 246, 14, COLORS.pink);
  drawMiniFlower(ctx, cx + 144, 266, 11, COLORS.yellow);

  return { c, w, h, ax: w / 2, ay: h / 2 };
}

function wrapCommercialImage(img, w, h, ax = w / 2, ay = h / 2) {
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return { c, w, h, ax, ay };
}

// ===== 精细像素级 RGB <-> HSL 换色器（保留叶片绿、花蕊金与高光白，供 4 套主题原生手绘补全 10 色！） =====
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return [h, s, l];
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

// 10 色高反差商业配色表：严格拉开 深紫 vs 雪丁香、深宝蓝 vs 冰天蓝、草绿 vs 青碧 的色相与明度区间！
const TARGET_COLOR_HSL = {
  red:      { h: 2,   sMul: 1.12, lAdd: -0.02 },
  orange:   { h: 27,  sMul: 1.10, lAdd:  0.01 },
  yellow:   { h: 50,  sMul: 1.14, lAdd:  0.08 },
  green:    { h: 106, sMul: 1.14, lFloor: 0.16, lSpan: 0.72 }, // 鲜亮阳光草绿（与青碧拉开 64°！）
  teal:     { h: 170, sMul: 1.10, lFloor: 0.14, lSpan: 0.70 }, // 热带翡翠青碧
  sky:      { h: 196, sMul: 0.94, lFloor: 0.36, lSpan: 0.56 }, // 极明亮冰川浅天蓝（与深宝蓝明度差 > 0.32！）
  blue:     { h: 226, sMul: 1.18, lFloor: 0.08, lSpan: 0.68 }, // 深邃皇家宝蓝
  purple:   { h: 262, sMul: 1.18, lFloor: 0.06, lSpan: 0.58 }, // 深邃暗调皇家靛紫（与雪丁香明度差 > 0.42！）
  lavender: { h: 280, sMul: 0.56, lFloor: 0.50, lSpan: 0.44 }, // 极浅雪白丁香浅紫（不偏粉、不发暗，一眼区别于深紫与玫粉！）
  pink:     { h: 336, sMul: 1.12, lAdd:  0.05 },               // 糖果亮玫粉
};

function recolorThemeSource(img, targetColorId, srcColorId, kind, themeId) {
  const tw = img.naturalWidth || img.width || 136;
  const th = img.naturalHeight || img.height || 136;
  const c = makeCanvas(tw, th);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, tw, th);
  const target = TARGET_COLOR_HSL[targetColorId];
  if (!target) return c;

  const id = ctx.getImageData(0, 0, tw, th);
  const d = id.data;
  const srcH = (TARGET_COLOR_HSL[srcColorId] && TARGET_COLOR_HSL[srcColorId].h) ?? 0;
  const themeSatMul = themeId === 'royal' ? 1.08 : 1.04;

  const cx = tw / 2, cy = th / 2;
  const centerR = Math.min(tw, th) * 0.21;
  // 玫瑰/绣球类整朵花瓣无独立黄色花心，换色时整朵平滑着色
  const noGoldCenter = (themeId === 'royal' && (srcColorId === 'yellow' || srcColorId === 'pink' || srcColorId === 'blue'))
    || (themeId === 'nordic' && (srcColorId === 'red' || srcColorId === 'pink' || srcColorId === 'purple'));

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 16) continue;
    const [h, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
    // 保留纯白高光与极深描边轮廓
    if (s < 0.12 || l > 0.95 || l < 0.07) continue;

    if (kind === 'pot') {
      // 保留法式金边、地中海白金点、皇家金冠与金足（非橙/黄底盆上的纯金暖黄色段原样保留！）
      if (srcColorId !== 'orange' && srcColorId !== 'yellow' && h >= 28 && h <= 62 && s > 0.24) continue;
    } else if (kind === 'flw' && !noGoldCenter) {
      const px = (i >> 2) % tw, py = ((i >> 2) - px) / tw;
      const inCenter = Math.hypot(px - cx, py - cy) < centerR;
      // 仅在花心圆域内保留金色花蕊/花心（彻底杜绝花瓣暗缝/外描边残留橙色线条！）
      if (srcColorId !== 'orange' && srcColorId !== 'yellow' && h >= 24 && h <= 66 && s > 0.26) continue;
      if ((srcColorId === 'yellow' || srcColorId === 'orange') && inCenter && h >= 22 && h <= 58 && s > 0.35) continue;
    }

    // 保留手绘自然色相微渐变
    let dh = ((h - srcH + 540) % 360) - 180;
    dh = Math.max(-20, Math.min(20, dh * 0.42));
    const nh = (target.h + dh + 360) % 360;
    const ns = Math.max(0.14, Math.min(0.98, s * target.sMul * themeSatMul));
    const nl = target.lFloor !== undefined
      ? Math.max(0.10, Math.min(0.94, target.lFloor + l * target.lSpan))
      : Math.max(0.10, Math.min(0.93, l + (target.lAdd || 0)));
    const [nr, ng, nb] = hslToRgb(nh, ns, nl);
    d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
  }
  ctx.putImageData(id, 0, 0);
  return c;
}

// 5 套主题完全独立的鲜花精灵（每套均使用各自 Nano Banana 原生手绘花朵，非换滤镜！）
function wrapThemeFlower(resolved, colorId, themeId = 'garden') {
  const w = 122, h = 122;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);

  const src = resolved.recolor
    ? recolorThemeSource(resolved.img, colorId, resolved.srcColor, 'flw', themeId)
    : resolved.img;

  ctx.save();
  ctx.shadowColor = 'rgba(54, 32, 14, 0.30)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 4;
  // 加深直出深紫/深宝蓝、提亮直出冰天蓝/雪丁香，彻底杜绝相近色混淆！
  if (colorId === 'purple') ctx.filter = 'brightness(0.84) saturate(1.22) contrast(1.10)';
  else if (colorId === 'blue') ctx.filter = 'brightness(0.88) saturate(1.18) contrast(1.06)';
  else if (colorId === 'lavender') ctx.filter = 'brightness(1.14) saturate(0.92) contrast(1.02)';
  else if (colorId === 'sky') ctx.filter = 'brightness(1.12) saturate(1.08) contrast(1.02)';
  else ctx.filter = 'saturate(1.08) contrast(1.03)';
  const pad = themeId === 'garden' ? 6 : 4;
  ctx.drawImage(src, pad, pad - 1, w - pad * 2, h - pad * 2);
  ctx.restore();
  return { c, w, h, ax: w / 2, ay: h / 2 };
}

// 每套主题专属盲盒 `?` 花朵（基于该主题自身花朵剪影去色雾化 + 立体浮雕问号）
function buildThemeMysteryFlower(baseImg, themeId = 'garden') {
  const w = 122, h = 122;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);

  if (themeId === 'garden') {
    ctx.save();
    ctx.shadowColor = 'rgba(58, 36, 18, 0.30)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 4;
    ctx.drawImage(baseImg, 6, 4, w - 12, h - 12);
    ctx.restore();
    return { c, w, h, ax: w / 2, ay: h / 2 };
  }

  // 将该主题自身手绘花朵柔和转为高级雾灰石瓷质感
  const tw = baseImg.naturalWidth || baseImg.width || 136;
  const th = baseImg.naturalHeight || baseImg.height || 136;
  const tmp = makeCanvas(tw, th);
  const tctx = tmp.getContext('2d', { willReadFrequently: true });
  tctx.drawImage(baseImg, 0, 0, tw, th);
  const id = tctx.getImageData(0, 0, tw, th);
  const d = id.data;
  const tint = themeId === 'nordic' ? [188, 180, 170]
    : themeId === 'mediterranean' ? [168, 188, 204]
    : themeId === 'royal' ? [168, 162, 188]
    : [182, 188, 182];
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 16) continue;
    const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    const k = 0.45 + lum * 0.65;
    d[i] = Math.min(255, Math.round(tint[0] * k));
    d[i + 1] = Math.min(255, Math.round(tint[1] * k));
    d[i + 2] = Math.min(255, Math.round(tint[2] * k));
  }
  tctx.putImageData(id, 0, 0);

  ctx.save();
  ctx.shadowColor = 'rgba(50, 46, 56, 0.28)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 4;
  ctx.drawImage(tmp, 6, 5, w - 12, h - 12);
  ctx.restore();

  // 居中立体问号
  ctx.save();
  ctx.font = '900 54px "Arial Rounded MT Bold", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 8;
  ctx.strokeStyle = themeId === 'royal' ? '#4a3560' : '#4a5568';
  ctx.strokeText('?', w / 2, h / 2 + 3);
  ctx.fillStyle = '#fffdf8';
  ctx.fillText('?', w / 2, h / 2 + 3);
  ctx.restore();
  return { c, w, h, ax: w / 2, ay: h / 2 };
}

// 5 套主题完全独立的花盆精灵（每套均为各自 Nano Banana 原生独立盆型！）
function wrapThemePot(resolved, colorId, themeId = 'garden') {
  const w = 114, h = 96;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);

  const src = resolved.recolor
    ? recolorThemeSource(resolved.img, colorId, resolved.srcColor, 'pot', themeId)
    : resolved.img;

  ctx.save();
  ctx.shadowColor = 'rgba(56, 34, 14, 0.28)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  if (colorId === 'purple') ctx.filter = 'brightness(0.82) saturate(1.22) contrast(1.10)';
  else if (colorId === 'blue') ctx.filter = 'brightness(0.88) saturate(1.16) contrast(1.06)';
  else if (colorId === 'lavender') ctx.filter = 'brightness(1.14) saturate(0.88) contrast(1.02)';
  else if (colorId === 'sky') ctx.filter = 'brightness(1.12) saturate(1.06) contrast(1.02)';
  else ctx.filter = 'saturate(1.06) contrast(1.03)';
  if (themeId === 'glasshouse') {
    ctx.drawImage(src, 8, 2, w - 16, h - 5);
  } else if (themeId === 'nordic') {
    ctx.drawImage(src, 6, 3, w - 12, h - 6);
  } else if (themeId === 'mediterranean') {
    ctx.drawImage(src, 4, 2, w - 8, h - 5);
  } else if (themeId === 'royal') {
    ctx.drawImage(src, 4, 0, w - 8, h - 2);
  } else {
    ctx.drawImage(src, 5, 4, w - 10, h - 10);
  }
  ctx.restore();
  return { c, w, h, ax: w / 2, ay: h / 2 };
}

function wrapCommercialCrown(img) {
  const w = 156, h = 104;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  ctx.save();
  ctx.shadowColor = 'rgba(34, 52, 22, 0.28)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.drawImage(img, 4, 2, w - 8, h - 8);
  ctx.restore();
  return { c, w, h, ax: w / 2, ay: 82 };
}

// 用每套主题自己的新鲜花朵直接簇拥合成“盛开花冠”，确保盆口开花与顶部货架花盆 100% 匹配新主题！
function buildThemeBloomCrown(flowerSpr, themeId) {
  const w = 156, h = 104;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  const cx = w / 2;

  const leafPal = themeId === 'glasshouse' ? ['#3cc448', '#22962e', '#62e068']
    : themeId === 'nordic' ? ['#48c958', '#299e3a', '#70e27a']
    : themeId === 'mediterranean' ? ['#36ba38', '#1e8c22', '#5ee058']
    : ['#26b540', '#127a28', '#46d95c'];

  const leaves = [
    [-48, 66, -0.45, 25, 11, leafPal[1]],
    [ 48, 66,  0.45, 25, 11, leafPal[1]],
    [-52, 78, -0.18, 22, 10, leafPal[0]],
    [ 52, 78,  0.18, 22, 10, leafPal[0]],
    [-34, 44, -0.82, 24, 11, leafPal[2]],
    [ 34, 44,  0.82, 24, 11, leafPal[2]],
    [  0, 32,  0.00, 26, 13, leafPal[2]],
    [-18, 60, -0.35, 24, 12, leafPal[1]],
    [ 18, 60,  0.35, 24, 12, leafPal[1]],
  ];
  ctx.save();
  ctx.shadowColor = 'rgba(26, 48, 22, 0.24)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  for (const [lx, ly, ang, rx, ry, col] of leaves) {
    ctx.save();
    ctx.translate(cx + lx, ly);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // 9 朵由当前主题自身鲜花组成的饱满拱形花束（后排偏小、前排居中突出）
  const bouquet = [
    [-26, 36, 36, -0.25], [ 26, 36, 36,  0.25], [  0, 31, 40,  0.02],
    [-40, 56, 38, -0.32], [ 40, 56, 38,  0.32],
    [-19, 53, 42, -0.12], [ 19, 53, 42,  0.12],
    [-30, 72, 38, -0.18], [ 30, 72, 38,  0.18], [  0, 68, 46,  0.00],
  ];
  ctx.save();
  ctx.shadowColor = 'rgba(42, 28, 16, 0.25)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  for (const [bx, by, sz, rot] of bouquet) {
    ctx.save();
    ctx.translate(cx + bx, by);
    ctx.rotate(rot);
    ctx.drawImage(flowerSpr.c, 0, 0, flowerSpr.c.width, flowerSpr.c.height, -sz / 2, -sz / 2, sz, sz);
    ctx.restore();
  }
  ctx.restore();

  return { c, w, h, ax: w / 2, ay: 82 };
}

function buildCommercialBloomPot(potSpr, crownSpr) {
  const w = 156, h = 160;
  const c = makeCanvas(w * 2, h * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  // 1) 复用当前主题的原生花盆
  ctx.drawImage(potSpr.c, 0, 0, potSpr.c.width, potSpr.c.height, 21, 64, 114, 96);
  // 2) 复用当前主题的盛开花冠
  ctx.drawImage(crownSpr.c, 0, 0, crownSpr.c.width, crownSpr.c.height, 0, 2, 156, 104);
  return { c, w, h, ax: w / 2, ay: 104 };
}

export function buildSprites(S, uiImgs = null) {
  const A = {};
  const useCom = S.useCommercialUI !== false && uiImgs;
  const themeId = S.uiTheme || 'garden';
  const th = useCom ? getThemeAssets(uiImgs, themeId) : null;
  A.background = (th && th.bg)
    ? (() => {
        const c = makeCanvas(DW, DH);
        const bctx = c.getContext('2d');
        if (th.style.bgFilter && th.style.bgFilter !== 'none') bctx.filter = th.style.bgFilter;
        bctx.drawImage(th.bg, 0, 0, DW, DH);
        return { c, w: DW, h: DH, ax: 0, ay: 0 };
      })()
    : buildBackgroundSprite(S);
  A.wood_rack = (th && th.rack)
    ? wrapCommercialImage(th.rack, th.style.rackW || 704, th.style.rackH || 62, (th.style.rackW || 704) / 2, (th.style.rackH || 62) / 2)
    : buildWoodRackSprite();
  A.empty_shelf_pot = buildEmptyShelfPotSprite();
  A.coin = (th && th.coin)
    ? wrapCommercialImage(th.coin, 50, 50, 25, 25)
    : buildCoinSprite();
  const mysteryBase = useCom ? resolveThemeMysteryBase(uiImgs, themeId) : null;
  A.mystery = mysteryBase
    ? buildThemeMysteryFlower(mysteryBase, themeId)
    : buildMysteryFlowerSprite();
  A.victory_cart = (th && th.victory_cart)
    ? wrapCommercialImage(th.victory_cart, 496, 446, 248, 223)
    : buildVictoryCartSprite();
  A.butterfly_pink = buildButterflySprite('#ff78be', '#ffb0db');
  A.butterfly_green = buildButterflySprite('#6be068', '#b8f590');

  for (const c of [...COLOR_ORDER, 'white']) {
    const potRes = useCom ? resolveThemePot(uiImgs, themeId, c) : null;
    A['pot_' + c] = potRes
      ? wrapThemePot(potRes, c, themeId)
      : buildPotSprite(c);
  }
  for (const c of COLOR_ORDER) {
    const flwRes = useCom ? resolveThemeFlower(uiImgs, themeId, c) : null;
    A['flower_' + c] = flwRes
      ? wrapThemeFlower(flwRes, c, themeId)
      : buildFlowerSprite(c);
    if (useCom && themeId === 'garden' && uiImgs['crown_' + c]) {
      A['bloom_crown_' + c] = wrapCommercialCrown(uiImgs['crown_' + c]);
    } else if (useCom && flwRes) {
      A['bloom_crown_' + c] = buildThemeBloomCrown(A['flower_' + c], themeId);
    } else {
      A['bloom_crown_' + c] = buildBloomCrownSprite(c);
    }
    A['bloom_' + c] = useCom
      ? buildCommercialBloomPot(A['pot_' + c], A['bloom_crown_' + c])
      : buildBloomPotSprite(c);
    A['petal_' + c] = buildPetalParticleSprite(c, themeId);
  }
  for (const p of PRAISE_LIST) {
    const spr = buildPraiseSprite(p);
    if (p.key) A[p.key] = spr;
    A['praise_' + p.text.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()] = spr;
  }
  return A;
}
