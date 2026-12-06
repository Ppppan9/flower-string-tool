// Sort Streak 主渲染器：
// - 完美复刻参考视频的所有 UI、绳子编织与钟摆物理、选中高亮胶囊、飞花弧线、吸入花盆光带、爆花盛开、
//   Nice!/Great!/Excellent!/Amazing! 弹性横幅、金币飞入、顶部 IQ 进度条与收集架、4枚底部道具按钮、
//   第7关连胜盾牌开场、双层薄荷绿花车胜利庆典 + 统计卡片 + 结束页(End Card) + 手指图层
// - 同时每帧输出规范化的 scene items 列表，直接供 AE 工程导出与 3D 导出使用！

import { COLORS, MAX_ROPE } from './level.js';
import { getThemeAssets, UI_THEMES } from './commercial_ui.js';
import {
  DW, DH, shelfSlotPos, bottomButtonsRects, sampleRopePoint,
  easeOutCubic, easeInOutCubic, easeOutBack, getBottomRun,
} from './game.js';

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

// 绘制柔性贝塞尔编织棉绳（带中腹柔弯、尾端滞后摆动、纵向弹性拉伸 + 5 套主题专属绳索与垂珠材质！）
function drawFlexibleRope(ctx, pot, lay, idleTime, capsuleAlpha, hintGlow, lenScale = 1, themeId = 'garden') {
  const pal = COLORS[pot.potColor] || COLORS.white;
  let ropeMain = pal.rope;
  let ropeAlt = pot.potColor === 'white' ? '#e7dcc8' : pal.potRim;
  let knotHi = pal.potRim, knotMid = pal.rope, knotDark = pal.potDark;
  if (themeId === 'nordic') {
    ropeMain = '#dfd3be'; ropeAlt = '#f2eadc';
    knotHi = '#f7ebd5'; knotMid = '#d9bc92'; knotDark = '#a88456'; // 北欧白桦原木珠
  } else if (themeId === 'mediterranean') {
    ropeMain = '#c89860'; ropeAlt = '#e4c292';
    knotHi = '#ecd0a4'; knotMid = '#c69358'; knotDark = '#8e6232'; // 地中海阳光原麻绳
  } else if (themeId === 'royal') {
    ropeMain = '#e2ae32'; ropeAlt = '#fff0a4';
    knotHi = '#fff7bd'; knotMid = '#ebb328'; knotDark = '#9c680c'; // 皇家鎏金丝绳 + 金球
  } else if (themeId === 'glasshouse') {
    knotHi = '#fff4c8'; knotMid = '#d4b468'; knotDark = '#8e7234'; // 法式香槟铜珠尾扣
  }
  const baseLen = (lay.ropeBottomY - lay.ropeTopY) * lenScale;
  const topX = pot.x, topY = lay.ropeTopY;
  const pEnd = sampleRopePoint(pot, lay, lenScale, idleTime);
  const cx = topX + (pEnd.cx - topX) * lenScale;
  const cy = topY + baseLen * 0.52;
  const x2 = topX + (pEnd.x2 - topX) * lenScale;
  const y2 = topY + baseLen + (pot.stretchY || 0) * lenScale;

  // 选中 / 拖拽悬停 / 落点淡绿圆角胶囊
  if (capsuleAlpha > 0.01 || hintGlow > 0) {
    const capW = 94;
    const capH = baseLen + 32;
    const a = Math.max(capsuleAlpha, hintGlow * 0.8);
    ctx.save();
    rrect(ctx, topX - capW / 2, topY - 6, capW, capH, 46);
    ctx.fillStyle = hintGlow > capsuleAlpha
      ? `rgba(255, 212, 60, ${0.18 * a})`
      : `rgba(128, 196, 134, ${0.22 * a})`;
    ctx.fill();
    ctx.strokeStyle = hintGlow > capsuleAlpha
      ? `rgba(255, 180, 30, ${0.65 * a})`
      : `rgba(116, 184, 122, ${0.52 * a})`;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();
  }

  // 柔性曲线投影
  ctx.save();
  ctx.strokeStyle = 'rgba(80, 56, 30, 0.14)';
  ctx.lineWidth = 9.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(topX + 2.5, topY + 4);
  ctx.quadraticCurveTo(cx + 2.5, cy + 4, x2 + 2.5, y2 + 4);
  ctx.stroke();

  // 主绳柔和曲芯
  ctx.strokeStyle = ropeMain;
  ctx.lineWidth = 8.6;
  ctx.beginPath();
  ctx.moveTo(topX, topY);
  ctx.quadraticCurveTo(cx, cy, x2, y2);
  ctx.stroke();
  ctx.restore();

  // 沿曲线切线排布的连续麻花编织纹节
  const segH = 6.8;
  const count = Math.max(2, Math.floor(baseLen / segH));
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count;
    const inv = 1 - u;
    const px = inv * inv * topX + 2 * inv * u * cx + u * u * x2;
    const py = inv * inv * topY + 2 * inv * u * cy + u * u * y2;
    const dx = 2 * inv * (cx - topX) + 2 * u * (x2 - cx);
    const dy = 2 * inv * (cy - topY) + 2 * u * (y2 - cy);
    const ang = Math.atan2(dx, Math.max(1, dy));

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-ang + (i % 2 === 0 ? 0.42 : -0.42));
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.1, 3.1, 0, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? ropeMain : ropeAlt;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-1.2, -0.7, 1.9, 1.0, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.26)';
    ctx.fill();
    ctx.restore();
  }

  // 底部编织流苏结 / 主题垂珠（随绳尾自然摆动！）
  const endAng = Math.atan2(x2 - cx, Math.max(1, y2 - cy));
  ctx.save();
  ctx.translate(x2, y2 + 4);
  ctx.rotate(-endAng * 0.8);
  ctx.shadowColor = 'rgba(70,45,20,0.22)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 3;
  ctx.beginPath();
  ctx.ellipse(0, -3, 8.2, 6.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = ropeMain;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 5, 9.4, 7.6, 0, 0, Math.PI * 2);
  const kg = ctx.createRadialGradient(-3, 2, 1, 0, 5, 10);
  kg.addColorStop(0, knotHi);
  kg.addColorStop(0.65, knotMid);
  kg.addColorStop(1, knotDark);
  ctx.fillStyle = kg;
  ctx.fill();
  ctx.restore();
}

// 绘制顶部 HUD（返回按钮、关卡标题、金币胶囊、IQ 进度条、顶部迷你盆收集架 — 完整响应 5 套商业化 UI 主题！）
function drawTopHUD(ctx, G, A, S, uiImgs) {
  if (S.showHud === false) return;
  const useCom = S.useCommercialUI !== false && uiImgs;
  const th = useCom ? getThemeAssets(uiImgs, S.uiTheme || 'garden') : null;
  const st = (th && th.style) || UI_THEMES.garden;

  // 1) 左上角圆形返回按钮（随主题切换）
  if (th && th.btn_back) {
    ctx.save();
    ctx.shadowColor = 'rgba(110, 74, 34, 0.24)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.drawImage(th.btn_back, 68 - 37, 84 - 37, 74, 74);
    ctx.restore();
  } else {
    ctx.save();
    ctx.shadowColor = 'rgba(110, 92, 68, 0.18)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.beginPath();
    ctx.arc(68, 84, 34, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf8';
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(218, 206, 186, 0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.strokeStyle = '#3f93e8';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(81, 84);
    ctx.lineTo(56, 84);
    ctx.moveTo(66, 73);
    ctx.lineTo(55, 84);
    ctx.lineTo(66, 95);
    ctx.stroke();
    ctx.restore();
  }

  // 2) 顶部居中关卡名（按主题定制描边与主字色）
  ctx.save();
  ctx.font = '900 36px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const titleText = (S.levelTitle && S.levelTitle.trim()) ? S.levelTitle : G.level.title;
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = st.titleStroke;
  ctx.strokeText(titleText, DW / 2, 84);
  ctx.fillStyle = st.titleFill;
  ctx.fillText(titleText, DW / 2, 84);
  ctx.restore();

  // 3) 右上角金币胶囊（按主题定制材质配色）
  ctx.save();
  ctx.shadowColor = 'rgba(110, 74, 34, 0.22)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  rrect(ctx, 536, 55, 152, 58, 29);
  const cg = ctx.createLinearGradient(0, 55, 0, 113);
  cg.addColorStop(0, st.pillTop);
  cg.addColorStop(1, st.pillBot);
  ctx.fillStyle = cg;
  ctx.fill();
  ctx.restore();
  ctx.save();
  rrect(ctx, 536, 55, 152, 58, 29);
  ctx.strokeStyle = st.pillBorder;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  rrect(ctx, 554, 59, 116, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.fill();
  ctx.restore();

  if (A.coin) {
    ctx.drawImage(A.coin.c, 0, 0, A.coin.c.width, A.coin.c.height, 543, 58, 52, 52);
  }
  ctx.save();
  ctx.fillStyle = st.titleFill;
  ctx.font = '900 30px "Arial Rounded MT Bold", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.round(G.displayCoins)), 636, 85);
  ctx.restore();

  // 4) IQ 进度条 + 顶部收集架整体展示台（完整匹配当前主题）
  const shelfX = 28, shelfY = 228, shelfW = DW - 56, shelfH = 72;
  if (S.showIqBar !== false) {
    const barX = 224, barY = 186, barW = 272, barH = 22;
    ctx.save();
    ctx.fillStyle = st.titleFill;
    ctx.font = '900 22px "Arial Rounded MT Bold", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('40', barX + 18, 157);
    ctx.fillText('90', barX + 114, 157);
    ctx.fillText('180', barX + 252, 157);

    // 主题化五瓣花 IQ 徽章
    if (th && th.iq_flower) {
      ctx.save();
      ctx.translate(barX + 180, 155);
      ctx.shadowColor = 'rgba(65, 84, 112, 0.28)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
      ctx.drawImage(th.iq_flower, -25, -25, 50, 50);
      ctx.shadowColor = 'transparent';
      ctx.font = '900 18px "Arial Rounded MT Bold", sans-serif';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4;
      ctx.strokeStyle = st.iqStroke;
      ctx.strokeText('IQ', 0, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('IQ', 0, 1);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(barX + 180, 156);
      ctx.shadowColor = 'rgba(70, 88, 110, 0.25)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = '#9db3cc';
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 11, Math.sin(a) * 11, 10.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowColor = 'transparent';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#8fa7c4';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 18px "Arial Rounded MT Bold", sans-serif';
      ctx.fillText('IQ', 0, 1);
      ctx.restore();
    }

    // 进度条外框
    rrect(ctx, barX - 16, barY - 8, barW + 32, 44, 16);
    const frameG = ctx.createLinearGradient(0, barY - 8, 0, barY + 36);
    frameG.addColorStop(0, st.iqFrameTop);
    frameG.addColorStop(1, st.iqFrameBot);
    ctx.fillStyle = frameG;
    ctx.fill();
    ctx.strokeStyle = st.iqFrameBorder;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 凹槽轨道
    rrect(ctx, barX, barY, barW, barH, 11);
    ctx.fillStyle = st.iqTrack;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 光泽进度填充
    const fillFrac = Math.min(1, 0.14 + G.iqProgress * 0.86);
    const fw = Math.max(24, barW * fillFrac);
    ctx.save();
    rrect(ctx, barX + 2, barY + 2, fw - 4, barH - 4, 9);
    const fg = ctx.createLinearGradient(barX, barY, barX + fw, barY);
    fg.addColorStop(0, st.iqFill[0]);
    fg.addColorStop(0.55, st.iqFill[1]);
    fg.addColorStop(1, st.iqFill[2]);
    ctx.fillStyle = fg;
    ctx.fill();
    rrect(ctx, barX + 5, barY + 4, fw - 10, 5, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.lineWidth = 2;
    for (const tx of [barX + 112, barX + 180]) {
      ctx.beginPath();
      ctx.moveTo(tx, barY + 2);
      ctx.lineTo(tx, barY + barH - 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5) 顶部 3D 收集架 + 底部居中 N/Total 主题铭牌
  ctx.save();
  ctx.save();
  ctx.shadowColor = 'rgba(90, 58, 24, 0.24)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  rrect(ctx, DW / 2 - 58, shelfY + shelfH - 8, 116, 32, 11);
  const tagG = ctx.createLinearGradient(0, shelfY + shelfH - 8, 0, shelfY + shelfH + 24);
  tagG.addColorStop(0, st.tagTop);
  tagG.addColorStop(1, st.tagBot);
  ctx.fillStyle = tagG;
  ctx.fill();
  ctx.strokeStyle = st.tagBorder;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();

  if (th && th.shelf) {
    ctx.save();
    ctx.shadowColor = 'rgba(80, 54, 24, 0.24)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.drawImage(th.shelf, shelfX - 10, shelfY - 12, shelfW + 20, shelfH + 18);
    ctx.restore();
  } else {
    rrect(ctx, shelfX, shelfY, shelfW, shelfH, 16);
    ctx.fillStyle = '#f3ebd8';
    ctx.fill();
    ctx.strokeStyle = '#d9c096';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = 'rgba(110, 74, 32, 0.22)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    rrect(ctx, shelfX - 4, shelfY + shelfH - 14, shelfW + 8, 14, 6);
    const wg = ctx.createLinearGradient(0, shelfY + shelfH - 14, 0, shelfY + shelfH);
    wg.addColorStop(0, '#f5d49a');
    wg.addColorStop(0.6, '#e2b168');
    wg.addColorStop(1, '#c4893e');
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.restore();
  }

  const total = G.totalTargetPots;
  for (let i = 0; i < total; i++) {
    const pos = shelfSlotPos(i, total);
    if (i < G.completedColors.length) {
      const col = G.completedColors[i];
      const spr = A['bloom_' + col];
      if (spr) {
        const sc = 0.45 * pos.scale;
        ctx.drawImage(spr.c, 0, 0, spr.c.width, spr.c.height, pos.x - spr.w * sc / 2, pos.y - spr.h * sc * 0.64, spr.w * sc, spr.h * sc);
      }
    } else if (A.empty_shelf_pot) {
      const spr = A.empty_shelf_pot;
      const sc = 0.88 * pos.scale;
      ctx.drawImage(spr.c, 0, 0, spr.c.width, spr.c.height, pos.x - spr.w * sc / 2, pos.y - spr.h * sc * 0.5 + 3, spr.w * sc, spr.h * sc);
    }
  }

  ctx.fillStyle = st.tagText;
  ctx.font = '900 21px "Arial Rounded MT Bold", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${G.completedColors.length}/${total}`, DW / 2, shelfY + shelfH + 10);
  ctx.restore();
}

// 绘制底部 4 枚触感 3D 商业化道具按钮（完整支持 5 套主题切换！）
function drawBottomButtons(ctx, G, S, uiImgs) {
  if (S.showBottomBtns === false) return;
  const btns = bottomButtonsRects();
  const useCom = S.useCommercialUI !== false && uiImgs;
  const th = useCom ? getThemeAssets(uiImgs, S.uiTheme || 'garden') : null;
  const comMap = th ? {
    undo: th.btn_undo,
    hint: th.btn_hint,
    addPot: th.btn_addpot,
    restart: th.btn_restart,
  } : {};

  for (const b of btns) {
    const press = G.btnPress[b.id] || 0;
    const sc = press > 0 ? 1 - Math.sin(press * Math.PI) * 0.1 : 1;
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);

    const comImg = comMap[b.id] || null;
    if (comImg) {
      ctx.save();
      ctx.shadowColor = b.id === 'restart' ? 'rgba(20, 108, 178, 0.34)' : 'rgba(116, 82, 42, 0.28)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 6;
      const drawS = b.w + 10;
      ctx.drawImage(comImg, -drawS / 2, -drawS / 2, drawS, drawS);
      ctx.restore();

      // 角标
      if (b.id === 'undo') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(b.w / 2 - 2, b.h / 2 - 4, 20, 0, Math.PI * 2);
        const bg = ctx.createLinearGradient(0, b.h / 2 - 24, 0, b.h / 2 + 16);
        bg.addColorStop(0, '#5ac4ff');
        bg.addColorStop(1, '#1f7ee0');
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 22px "Arial Rounded MT Bold", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(G.undoLeft), b.w / 2 - 2, b.h / 2 - 3);
        ctx.restore();
      } else if (b.id === 'hint' || b.id === 'addPot') {
        drawPillBadge(ctx, 24, b.h / 2 - 2, 'FREE', '#44e05a', '#1ca835');
      } else if (b.id === 'restart') {
        drawPillBadge(ctx, 24, b.h / 2 - 2, '重开', '#ff6d42', '#d43314');
      }
      ctx.restore();
      continue;
    }

    const isRestart = b.id === 'restart';
    // 程序化备用按钮
    ctx.save();
    ctx.shadowColor = isRestart ? 'rgba(20, 108, 178, 0.34)' : 'rgba(130, 112, 82, 0.24)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 6;
    rrect(ctx, -b.w / 2, -b.h / 2 + 4, b.w, b.h, 24);
    ctx.fillStyle = isRestart ? '#1888d4' : '#ddd3bf';
    ctx.fill();
    ctx.restore();

    rrect(ctx, -b.w / 2, -b.h / 2, b.w, b.h - 4, 24);
    if (isRestart) {
      const bg = ctx.createLinearGradient(0, -b.h / 2, 0, b.h / 2);
      bg.addColorStop(0, '#44b8f8');
      bg.addColorStop(1, '#239ae8');
      ctx.fillStyle = bg;
    } else {
      const bg = ctx.createLinearGradient(0, -b.h / 2, 0, b.h / 2);
      bg.addColorStop(0, '#fffdf7');
      bg.addColorStop(1, '#f4ecdc');
      ctx.fillStyle = bg;
    }
    ctx.fill();
    ctx.strokeStyle = isRestart ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (b.id === 'undo') {
      ctx.save();
      ctx.strokeStyle = '#3f96e8';
      ctx.fillStyle = '#3f96e8';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, -8);
      ctx.lineTo(10, -8);
      ctx.arc(10, 6, 14, -Math.PI / 2, Math.PI / 2, false);
      ctx.lineTo(-10, 20);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-26, -8);
      ctx.lineTo(-8, -22);
      ctx.lineTo(-8, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(b.w / 2 - 4, b.h / 2 - 6, 19, 0, Math.PI * 2);
      ctx.fillStyle = '#3298f5';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 22px "Arial Rounded MT Bold", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(G.undoLeft), b.w / 2 - 4, b.h / 2 - 5);
      ctx.restore();
    } else if (b.id === 'hint') {
      ctx.save();
      const lg = ctx.createRadialGradient(-4, -12, 3, 0, -6, 28);
      lg.addColorStop(0, '#fff7b2');
      lg.addColorStop(0.55, '#ffd038');
      lg.addColorStop(1, '#ed9d16');
      ctx.beginPath();
      ctx.arc(0, -10, 22, Math.PI * 0.78, Math.PI * 0.22, false);
      ctx.lineTo(11, 14);
      ctx.lineTo(-11, 14);
      ctx.closePath();
      ctx.fillStyle = lg;
      ctx.fill();
      rrect(ctx, -11, 15, 22, 11, 4);
      ctx.fillStyle = '#a6b1be';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 28, 6, 0, Math.PI);
      ctx.fillStyle = '#7f8c9b';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-7, -17, 5, 8, 0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fill();
      ctx.restore();

      drawPillBadge(ctx, 24, b.h / 2 - 4, 'FREE', '#2ec846', '#1c9e32');
    } else if (b.id === 'addPot') {
      ctx.save();
      ctx.strokeStyle = '#df9c34';
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.bezierCurveTo(-28, -2, -26, -28, -10, -28);
      ctx.bezierCurveTo(-2, -28, 0, -18, 0, -14);
      ctx.bezierCurveTo(0, -18, 2, -28, 10, -28);
      ctx.bezierCurveTo(26, -28, 28, -2, 0, 14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, 28);
      ctx.stroke();
      ctx.strokeStyle = '#ffe082';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      drawPillBadge(ctx, 24, b.h / 2 - 4, 'FREE', '#2ec846', '#1c9e32');
    } else if (b.id === 'restart') {
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, -12);
      ctx.lineTo(14, -12);
      ctx.quadraticCurveTo(22, -12, 22, -4);
      ctx.lineTo(22, 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(18, 14);
      ctx.lineTo(-14, 14);
      ctx.quadraticCurveTo(-22, 14, -22, 6);
      ctx.lineTo(-22, -2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-26, -12); ctx.lineTo(-14, -22); ctx.lineTo(-14, -2); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(26, 14); ctx.lineTo(14, 4); ctx.lineTo(14, 24); ctx.closePath(); ctx.fill();
      ctx.restore();

      drawPillBadge(ctx, 24, b.h / 2 - 4, '重开', '#ff5b32', '#d43615');
    }

    ctx.restore();
  }
}

function drawPillBadge(ctx, x, y, text, bgTop, bgBot) {
  ctx.save();
  const w = 74, h = 28;
  rrect(ctx, x - w / 2, y - h / 2, w, h, 14);
  const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
  g.addColorStop(0, bgTop);
  g.addColorStop(1, bgBot);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 18px "Arial Rounded MT Bold", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

// 绘制第7关开场「6 连胜！」蓝银花环盾牌（复刻 00:58-01:00）
function drawStreakIntro(ctx, G) {
  const st = G.streakIntro;
  if (!st.active) return;
  const u = st.t / st.dur;
  const fade = u < 0.12 ? u / 0.12 : (u > 0.82 ? (1 - u) / 0.18 : 1);
  const sc = u < 0.25 ? easeOutBack(u / 0.25, 1.8) : 1;

  ctx.save();
  ctx.fillStyle = `rgba(14, 16, 22, ${0.62 * fade})`;
  ctx.fillRect(0, 0, DW, DH);

  ctx.translate(DW / 2, 540);
  ctx.scale(sc, sc);
  ctx.globalAlpha = fade;

  // 背后金色放射光晕
  const glow = ctx.createRadialGradient(0, -10, 18, 0, -10, 175);
  glow.addColorStop(0, 'rgba(255, 232, 130, 0.72)');
  glow.addColorStop(1, 'rgba(255, 232, 130, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -10, 175, 0, Math.PI * 2);
  ctx.fill();

  // 左右粉紫小花装饰
  const sideFlowers = [[-92, 8, '#ff77b7'], [-108, -22, '#a77bff'], [92, 8, '#ff77b7'], [108, -22, '#a77bff'], [0, -96, '#a77bff']];
  for (const [fx, fy, col] of sideFlowers) {
    ctx.save();
    ctx.translate(fx, fy);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 14, Math.sin(a) * 14, 12, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe159';
    ctx.fill();
    ctx.restore();
  }

  // 蓝银金属盾牌
  ctx.beginPath();
  ctx.moveTo(0, -94);
  ctx.quadraticCurveTo(64, -90, 86, -66);
  ctx.quadraticCurveTo(86, 22, 0, 90);
  ctx.quadraticCurveTo(-86, 22, -86, -66);
  ctx.quadraticCurveTo(-64, -90, 0, -94);
  ctx.closePath();
  const shg = ctx.createLinearGradient(-70, -80, 70, 80);
  shg.addColorStop(0, '#72e3ff');
  shg.addColorStop(0.5, '#2b8ef5');
  shg.addColorStop(1, '#1a56c8');
  ctx.fillStyle = shg;
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#e8f4ff';
  ctx.stroke();

  // 滚轮数字动画
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 84px "Arial Rounded MT Bold", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,40,120,0.45)';
  ctx.shadowBlur = 8;
  ctx.fillText(String(st.count), 0, -2);
  ctx.shadowColor = 'transparent';

  // 金色大字「6 连胜！」
  ctx.font = '900 54px "Microsoft YaHei", sans-serif';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#5e2e06';
  ctx.strokeText(`${st.count} 连胜！`, 0, 152);
  const tg = ctx.createLinearGradient(0, 124, 0, 180);
  tg.addColorStop(0, '#fff49e');
  tg.addColorStop(0.5, '#ffc838');
  tg.addColorStop(1, '#f28c16');
  ctx.fillStyle = tg;
  ctx.fillText(`${st.count} 连胜！`, 0, 152);

  ctx.font = '700 28px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffe59c';
  ctx.fillText('保持胜利的节奏！', 0, 206);
  ctx.restore();
}

// 绘制胜利画面（复刻 00:42-00:46：势不可挡 + 双层薄荷绿花车逐盆弹出 + 时间/步数/连胜三卡片 + 速度之王 + 下一个）
function drawVictoryOverlay(ctx, G, A, S) {
  if (!G.victoryAnim.active || G.victoryAnim.t < 0) return;
  const t = G.victoryAnim.t;
  const bgAlpha = Math.min(0.76, t * 2.2);

  ctx.save();
  ctx.fillStyle = `rgba(18, 20, 24, ${bgAlpha})`;
  ctx.fillRect(0, 0, DW, DH);

  // 1) 顶部「势不可挡」3D 艺术标题
  const titleSc = easeOutBack(Math.min(1, t / 0.38), 1.6);
  ctx.save();
  ctx.translate(DW / 2, 208);
  ctx.scale(titleSc, titleSc);
  const winTitle = (S.winText && S.winText.trim()) ? S.winText : '势不可挡';
  ctx.font = '900 84px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(255, 84, 52, 0.72)';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#ff6b4a';
  ctx.strokeText(winTitle, 0, 0);
  const tg = ctx.createLinearGradient(0, -40, 0, 42);
  tg.addColorStop(0, '#ffffff');
  tg.addColorStop(0.6, '#fff2df');
  tg.addColorStop(1, '#ffd0be');
  ctx.fillStyle = tg;
  ctx.fillText(winTitle, 0, 0);
  ctx.restore();

  // 2) 中央双层薄荷绿花园花车（支持商业化 3D 渲染花车与精准层板站位）
  const useComCart = S.useCommercialUI !== false && A.victory_cart && A.victory_cart.h > 400;
  const cartSc = easeOutBack(Math.min(1, Math.max(0, (t - 0.1) / 0.42)), 1.45);
  const cartY = useComCart ? 518 : 524;
  ctx.save();
  ctx.translate(DW / 2, cartY);
  ctx.scale(cartSc, cartSc);

  // 花车背后暖金光斑
  const glow = ctx.createRadialGradient(0, -10, 20, 0, -10, 255);
  glow.addColorStop(0, 'rgba(255, 240, 175, 0.42)');
  glow.addColorStop(1, 'rgba(255, 240, 175, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -10, 255, 0, Math.PI * 2);
  ctx.fill();

  if (A.victory_cart) {
    const sp = A.victory_cart;
    ctx.drawImage(sp.c, 0, 0, sp.c.width, sp.c.height, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
  }

  // 逐盆弹出摆上花车上下两层木板
  const potSlots = useComCart
    ? [
        [-84, -106, 0.56], [-16, -112, 0.58], [54, -116, 0.56],
        [-88, -12, 0.58], [-32, -16, 0.60], [26, -21, 0.60], [82, -26, 0.58],
      ]
    : [
        [-64, -92, 0.68], [64, -92, 0.68],
        [-108, -22, 0.72], [0, -20, 0.78], [108, -22, 0.72],
        [-60, 46, 0.76], [60, 46, 0.76],
      ];
  G.victoryAnim.potDrops.forEach((pd, idx) => {
    if (idx >= potSlots.length) return;
    const u = (t - pd.delay) / 0.34;
    if (u <= 0) return;
    const [px, py, sc0] = potSlots[idx];
    const pop = easeOutBack(Math.min(1, u), 1.9);
    const dropY = (1 - Math.min(1, easeOutCubic(u))) * -45;
    const spr = A['bloom_' + pd.color];
    if (spr) {
      ctx.save();
      ctx.translate(px, py + dropY);
      ctx.scale(sc0 * pop, sc0 * pop);
      ctx.drawImage(spr.c, 0, 0, spr.c.width, spr.c.height, -spr.w / 2, -spr.h * 0.62, spr.w, spr.h);
      ctx.restore();
    }
  });
  ctx.restore();

  // 3) 下方 3 张白色圆角统计卡片（时间 / 步数 / 连胜）
  const mins = Math.floor(G.playElapsed / 60);
  const secs = Math.floor(G.playElapsed % 60);
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const cards = [
    { label: '时间', value: timeStr, badge: '★', badgeBg: '#f6b82e', delay: 0.72 },
    { label: '步数', value: String(G.movesCount), badge: 'S', badgeBg: '#f45b84', delay: 0.86 },
    { label: '连胜', value: String((G.level.streakCount || 5) + 1), badge: '♛', badgeBg: '#f6b82e', delay: 1.0 },
  ];
  const cw = 186, ch = 122, cgap = 28;
  const cx0 = (DW - (cw * 3 + cgap * 2)) / 2;
  const cy0 = 768;

  cards.forEach((cd, idx) => {
    const u = (t - cd.delay) / 0.32;
    if (u <= 0) return;
    const sc = easeOutBack(Math.min(1, u), 1.5);
    const x = cx0 + idx * (cw + cgap) + cw / 2;
    const y = cy0 + ch / 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);

    // 卡片边框与白底
    rrect(ctx, -cw / 2, -ch / 2, cw, ch, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#73c7ff';
    ctx.lineWidth = 4;
    ctx.stroke();

    // 顶部浅灰蓝标签条
    ctx.save();
    rrect(ctx, -cw / 2 + 2, -ch / 2 + 2, cw - 4, 42, 18);
    ctx.fillStyle = '#7498b8';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cd.label, 0, -ch / 2 + 24);
    ctx.restore();

    // 主数值
    ctx.fillStyle = '#1b3554';
    ctx.font = '900 40px "Arial Rounded MT Bold", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cd.value, 0, 22);

    // 右下角勋章
    ctx.beginPath();
    ctx.arc(cw / 2 - 8, ch / 2 - 8, 22, 0, Math.PI * 2);
    ctx.fillStyle = cd.badgeBg;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px "Arial Rounded MT Bold", sans-serif';
    ctx.fillText(cd.badge, cw / 2 - 8, ch / 2 - 7);
    ctx.restore();
  });

  // 4) 速度之王提示语
  if (t > 1.1) {
    const a = Math.min(1, (t - 1.1) / 0.35);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '800 26px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('速度之王！你的用时表现打败了', DW / 2, 932);
    ctx.fillStyle = '#ffcf38';
    ctx.fillText('99% 的对手！', DW / 2, 970);
    ctx.restore();
  }

  // 5) 底部大蓝 3D 按钮「下一个」
  if (t > 1.0) {
    const sc = easeOutBack(Math.min(1, (t - 1.0) / 0.35), 1.4);
    ctx.save();
    ctx.translate(DW / 2, 1068);
    ctx.scale(sc, sc);
    const bw = 440, bh = 96;
    // 3D 底部厚度
    rrect(ctx, -bw / 2, -bh / 2 + 6, bw, bh, 48);
    ctx.fillStyle = '#1575c9';
    ctx.fill();
    // 主渐变
    rrect(ctx, -bw / 2, -bh / 2, bw, bh, 48);
    const bg = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2);
    bg.addColorStop(0, '#5bc8ff');
    bg.addColorStop(0.5, '#2b9bf0');
    bg.addColorStop(1, '#1d82da');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.stroke();
    // 上沿高光
    rrect(ctx, -bw / 2 + 24, -bh / 2 + 8, bw - 48, 22, 11);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fill();
    // 按钮文案
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 38px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 52, 115, 0.4)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.fillText('下一个', 0, 2);
    ctx.restore();
  }

  ctx.restore();
}

// 绘制结束页（End Card，当 S.endCard 开启且通关后延迟出现）
function drawEndCard(ctx, G, A, S) {
  if (!S.endCard || !G.won) return;
  const delay = (S.endDelay ?? 900) / 1000;
  const t = G.time - G.winAt - delay;
  if (t < 0) return;
  const a = Math.min(1, t / 0.4);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(14, 18, 28, 0.84)';
  ctx.fillRect(0, 0, DW, DH);

  const sc = easeOutBack(Math.min(1, t / 0.42), 1.5);
  ctx.translate(DW / 2, DH / 2);
  ctx.scale(sc, sc);

  // 居中花车预览
  if (A.victory_cart) {
    const sp = A.victory_cart;
    ctx.drawImage(sp.c, 0, 0, sp.c.width, sp.c.height, -sp.w * 0.42, -sp.h * 0.65, sp.w * 0.84, sp.h * 0.84);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(S.endTitle || '立即下载 挑战更多关卡', 0, 140);

  // CTA 脉冲按钮
  const pulse = 1 + Math.sin(t * 5) * 0.04;
  ctx.save();
  ctx.translate(0, 240);
  ctx.scale(pulse, pulse);
  rrect(ctx, -200, -46, 400, 92, 46);
  const bg = ctx.createLinearGradient(0, -46, 0, 46);
  bg.addColorStop(0, '#5be066');
  bg.addColorStop(1, '#2ba83a');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 36px "Microsoft YaHei", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(S.h5CtaText || '立即下载', 0, 2);
  ctx.restore();
  ctx.restore();
}

// 绘制底部免责声明
function drawDisclaimer(ctx, S) {
  if (!S.discShow || !S.discText) return;
  const sz = S.discSize || 20;
  const y = DH - (S.discY || 14) - sz / 2;
  ctx.save();
  ctx.globalAlpha = S.textOpacity ?? 1;
  if (S.discBar > 0) {
    ctx.fillStyle = `rgba(0,0,0,${S.discBar})`;
    ctx.fillRect(0, y - sz * 0.85, DW, sz * 1.7);
  }
  ctx.fillStyle = S.discBar > 0.25 ? '#ffffff' : 'rgba(92, 78, 60, 0.72)';
  ctx.font = `600 ${sz}px "Microsoft YaHei", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(S.discText, DW / 2, y);
  ctx.restore();
}

// 绘制手指精灵（遵守 TOOLKIT_STANDARD：默认麻将手图，指尖锚点精确对齐 hand.x/y，支持按压缩放与波纹）
function drawHand(ctx, hand, handImg, S, items) {
  if (!hand || !hand.visible || !handImg) return;
  const w = DW * (S.handSize ?? 0.42);
  const h = w * (handImg.naturalHeight / Math.max(1, handImg.naturalWidth));
  const ax = (S.handAnchorX ?? 0.2204) * w;
  const ay = (S.handAnchorY ?? 0.0367) * h;
  const press = (S.pressEnabled !== false && hand.pressing) ? (1 - (S.pressDepth ?? 0.10)) : 1;
  const rot = ((S.handRotation ?? 6) * Math.PI) / 180;
  const flipX = S.handFlip ? -1 : 1;

  // 点击波纹圈（默认关，对齐规范）
  if (S.tapRipple && hand.rippleT > 0 && hand.rippleT < 1) {
    const r = 14 + hand.rippleT * 52;
    ctx.save();
    ctx.beginPath();
    ctx.arc(hand.rippleX, hand.rippleY, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - hand.rippleT) * 0.85})`;
    ctx.lineWidth = 5 * (1 - hand.rippleT);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = hand.alpha ?? 1;
  ctx.translate(hand.x, hand.y);
  ctx.rotate(rot);
  ctx.scale(flipX * press, press);
  ctx.shadowColor = 'rgba(0,0,0,0.24)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 8;
  ctx.drawImage(handImg, -ax, -ay, w, h);
  ctx.restore();

  if (items) {
    items.push({
      id: 'hand',
      asset: 'hand',
      x: hand.x,
      y: hand.y,
      sx: flipX * press * (w / handImg.naturalWidth),
      sy: press * (h / handImg.naturalHeight),
      rot,
      op: hand.alpha ?? 1,
      z: 950,
    });
  }
}

// 绘制满容量提示胶囊（1× 原版白底圆角条：「这根绳放不下这么多花。」）
function drawCapacityToast(ctx, G) {
  const ct = G.capacityToast;
  if (!ct) return;
  const u = ct.t / ct.dur;
  const alpha = u < 0.14 ? u / 0.14 : (u > 0.78 ? Math.max(0, (1 - u) / 0.22) : 1);
  const sc = u < 0.18 ? easeOutBack(u / 0.18, 1.5) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(DW / 2, 488);
  ctx.scale(sc, sc);
  ctx.shadowColor = 'rgba(70, 50, 28, 0.22)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  rrect(ctx, -220, -28, 440, 56, 28);
  ctx.fillStyle = '#fffef9';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#e5cfa6';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#4e3520';
  ctx.font = '800 24px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ct.text, 0, 1);
  ctx.restore();
}

// 绘制盛开连击柔美小彩虹（combo ≥ 3 时在花盆上方淡淡绽放）
function drawMiniRainbow(ctx, x, y, u) {
  const alpha = u < 0.25 ? (u / 0.25) * 0.75 : (1 - (u - 0.25) / 0.75) * 0.75;
  if (alpha <= 0.01) return;
  const bands = ['#ff6b8b', '#ffb84d', '#ffe866', '#6be07a', '#64c8ff', '#a87dff'];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  const startA = Math.PI * 1.08;
  const endA = Math.PI * 1.08 + Math.PI * 0.84 * Math.min(1, easeOutCubic(u * 1.4));
  bands.forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(x, y, 78 - i * 5.2, startA, endA);
    ctx.strokeStyle = col;
    ctx.lineWidth = 5;
    ctx.stroke();
  });
  ctx.restore();
}

// 主渲染入口：绘制整帧并返回 AE/3D 导出用的 items 清单
export function renderFrame(ctx, game, A, S, hand, handImg, isPlayableNoHand, uiImgs = null) {
  const G = game.G;
  const lay = game.getLayout();
  const items = [];

  ctx.save();
  ctx.clearRect(0, 0, DW, DH);

  // 1) 背景
  if (A.background) {
    ctx.drawImage(A.background.c, 0, 0, DW, DH);
    items.push({ id: 'background', asset: 'background', x: 0, y: 0, sx: 1, sy: 1, rot: 0, op: 1, z: 0 });
  }

  // 2) 顶部 HUD（返回 / 关卡名 / 金币 / IQ 进度条 / 迷你盆收集架）
  drawTopHUD(ctx, G, A, S, uiImgs);

  // 3) 柔性编织棉绳（位于木横梁下方、花朵之后，随当前 UI 主题切换绳索材质）
  const ropeLen = lay.ropeBottomY - lay.ropeTopY;
  const activeThemeId = S.useCommercialUI !== false ? (S.uiTheme || 'garden') : 'garden';
  G.pots.forEach((pot, colIdx) => {
    if (pot.clearing) return;
    const isSel = G.selectedCol === colIdx;
    const isDragHover = G.drag && G.drag.moved && G.drag.hoverCol === colIdx && G.drag.validHover;
    const flash = pot.capsuleFlashT > 0 ? Math.sin(pot.capsuleFlashT * Math.PI) : 0;
    const capsuleAlpha = Math.max(isSel ? 1 : 0, isDragHover ? 1 : 0, flash);
    const isHint = G.hintMove && (G.hintMove.from === colIdx || G.hintMove.to === colIdx);
    const hintGlow = isHint ? (0.55 + 0.45 * Math.sin(G.time * 7)) : 0;
    drawFlexibleRope(ctx, pot, lay, G.time, capsuleAlpha, hintGlow, 1, activeThemeId);
  });

  // 4) 暖木横梁 + 挂绳圆木穿孔（随当前 UI 主题自适应高度与金属/木环材质）
  if (A.wood_rack) {
    const sp = A.wood_rack;
    ctx.drawImage(sp.c, 0, 0, sp.c.width, sp.c.height, DW / 2 - sp.w / 2, lay.rackY - sp.h / 2, sp.w, sp.h);
    items.push({ id: 'wood_rack', asset: 'wood_rack', x: DW / 2, y: lay.rackY, sx: 1, sy: 1, rot: 0, op: 1, z: 20 });
    const thSt = (S.useCommercialUI !== false && uiImgs) ? (UI_THEMES[S.uiTheme || 'garden'] || UI_THEMES.garden) : null;
    const ringY = thSt ? (lay.rackY + (thSt.ringDy ?? 11)) : (lay.rackY + 2);
    for (const pot of G.pots) {
      if (pot.clearing) continue;
      const pal = COLORS[pot.potColor] || COLORS.white;
      ctx.save();
      ctx.beginPath();
      ctx.arc(pot.x, ringY, 10.5, 0, Math.PI * 2);
      ctx.fillStyle = thSt ? thSt.ringFill : '#fff6e2';
      ctx.fill();
      ctx.strokeStyle = thSt ? thSt.ringBorder : '#9e5d1c';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pot.x, ringY, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = thSt ? thSt.ringHole : '#a86420';
      ctx.fill();
      ctx.strokeStyle = pal.rope;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pot.x, ringY + 3);
      ctx.lineTo(pot.x, ringY + 13);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 5) 横梁上的花盆
  G.pots.forEach((pot, colIdx) => {
    if (pot.clearing) return;
    const spr = A['pot_' + pot.potColor];
    if (!spr) return;
    let sx = lay.potScale, sy = lay.potScale;
    if (pot.squashT > 0) {
      const s = Math.sin(pot.squashT * Math.PI);
      sx *= 1 + s * 0.08;
      sy *= 1 - s * 0.07;
    }
    ctx.save();
    ctx.translate(pot.x, lay.potY);
    ctx.scale(sx, sy);
    ctx.drawImage(spr.c, 0, 0, spr.c.width, spr.c.height, -spr.ax, -spr.ay, spr.w, spr.h);
    ctx.restore();
    items.push({ id: pot.uid, asset: 'pot_' + pot.potColor, x: pot.x, y: lay.potY, sx, sy, rot: 0, op: 1, z: 30 + colIdx * 0.1 });
  });

  // 6) 挂在柔性绳上的花朵（沿实时贝塞尔绳位偏移倾摆 + 落地压扁回弹 + 邻居受冲击联动波纹 + 同色亲吻绽放！）
  G.pots.forEach((pot, colIdx) => {
    if (pot.clearing) return;
    const isSel = G.selectedCol === colIdx;
    const selStart = G.selectedStartIdx >= 0 ? G.selectedStartIdx : getBottomRun(pot).startIdx;
    const isHintSrc = G.hintMove && G.hintMove.from === colIdx;
    const hintStart = isHintSrc && G.hintMove.startIdx != null ? G.hintMove.startIdx : getBottomRun(pot).startIdx;
    const isDraggingThis = G.drag && G.drag.moved && G.drag.fromCol === colIdx;

    pot.flowers.forEach((flw, slotIdx) => {
      if (flw.inFlight) return;
      if (isDraggingThis && slotIdx >= G.drag.startIdx) return;

      const uRope = (lay.slotY(slotIdx) - lay.ropeTopY) / ropeLen;
      const rpt = sampleRopePoint(pot, lay, uRope, G.time);
      let fx = rpt.x;
      let fy = rpt.y;
      let rot = rpt.tilt;

      const assetKey = flw.hidden ? 'mystery' : ('flower_' + flw.color);
      const spr = A[assetKey];
      if (!spr) return;

      const baseSc = (lay.flowerR * 2) / 100;
      let sx = baseSc, sy = baseSc;

      const inSelectedRun = isSel && !flw.hidden && slotIdx >= selStart;
      if (inSelectedRun) {
        const pulse = 1.09 + Math.sin(G.time * 8.5) * 0.035;
        sx *= pulse;
        sy *= pulse;
      } else if (isHintSrc && !flw.hidden && slotIdx >= hintStart) {
        const pulse = 1.07 + Math.sin(G.time * 7.5) * 0.04;
        sx *= pulse;
        sy *= pulse;
      }

      // 落地弹性压扁回弹（squash & stretch + 向下冲量回弹 — 受 S.landSquash 实时调节！）
      if (flw.landT > 0) {
        const t = flw.landT;
        const sqMul = S.landSquash ?? 1;
        const damp = Math.exp(-t * 4.2) * sqMul;
        const squash = Math.sin(t * Math.PI * 2.5) * damp;
        sx *= 1 + squash * 0.19;
        sy *= 1 - squash * 0.16;
        fy += Math.sin(t * Math.PI * 2.0) * damp * 13;
      }

      // 其他花朵受牵引/失重冲击的联动波纹（受 S.neighborRipple 实时调节！）
      if (flw.jostleT > 0 && flw.jostleDelay <= 0) {
        const t = flw.jostleT;
        const ripMul = S.neighborRipple ?? 1;
        const damp = Math.exp(-t * 4.0) * (flw.jostleAmp || 1) * ripMul;
        const w = Math.sin(t * Math.PI * 2.2) * damp;
        fy += w * 9.5 * (flw.jostleDir || 1);
        sx *= 1 + w * 0.08;
        sy *= 1 - w * 0.07;
        rot += w * 0.09 * (slotIdx % 2 === 0 ? 1 : -1);
      }

      // 同色落位“双花亲吻绽放”脉冲 + 柔和暖光晕
      if (flw.matchPulseT > 0) {
        const mp = Math.sin(flw.matchPulseT * Math.PI);
        sx *= 1 + mp * 0.22;
        sy *= 1 + mp * 0.22;
        const pal = COLORS[flw.color] || COLORS.pink;
        ctx.save();
        ctx.globalAlpha = mp * 0.35;
        const mg = ctx.createRadialGradient(fx, fy, 6, fx, fy, 58);
        mg.addColorStop(0, pal.petalLight);
        mg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(fx, fy, 58, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 盲盒翻开：同色柔光晕 + 盛开弹出
      if (flw.revealT > 0) {
        const rgA = Math.max(0, 1 - flw.revealT) * 0.65;
        const pal = COLORS[flw.color] || COLORS.red;
        ctx.save();
        const gg = ctx.createRadialGradient(fx, fy, 8, fx, fy, 68);
        gg.addColorStop(0, pal.petalLight);
        gg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = rgA;
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(fx, fy, 68, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        const rsc = 0.45 + easeOutBack(flw.revealT, 2.2) * 0.55;
        sx *= rsc;
        sy *= rsc;
      }

      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(rot);
      ctx.scale(sx, sy);
      ctx.drawImage(spr.c, 0, 0, spr.c.width, spr.c.height, -spr.ax, -spr.ay, spr.w, spr.h);

      // 阳光融冰：半透明立体冰块外壳（清晰透出内部花色 + 冰晶斜高光与折射棱角）
      if (flw.ice) {
        const s = 48;
        ctx.save();
        rrect(ctx, -s, -s, s * 2, s * 2, 20);
        const ig = ctx.createLinearGradient(-s, -s, s, s);
        ig.addColorStop(0, 'rgba(225, 250, 255, 0.72)');
        ig.addColorStop(0.45, 'rgba(130, 222, 255, 0.44)');
        ig.addColorStop(1, 'rgba(72, 178, 240, 0.64)');
        ctx.fillStyle = ig;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.lineWidth = 3.2;
        ctx.stroke();
        // 斜向冰面反光条
        ctx.beginPath();
        ctx.moveTo(-s + 14, -s + 6);
        ctx.lineTo(-s + 38, -s + 6);
        ctx.lineTo(-s + 6, -s + 38);
        ctx.lineTo(-s + 6, -s + 14);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
        ctx.fill();
        // 内部细冰纹
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(s - 18, -s + 12);
        ctx.lineTo(s - 8, -s + 26);
        ctx.moveTo(-s + 16, s - 12);
        ctx.lineTo(s - 16, s - 12);
        ctx.stroke();
        ctx.restore();
      } else if (flw.frozen) {
        // 冰封机制：寒霜冰晶光环 + 六角雪花锁纹
        ctx.save();
        const fg = ctx.createRadialGradient(0, 0, 14, 0, 0, 52);
        fg.addColorStop(0, 'rgba(235, 248, 255, 0.30)');
        fg.addColorStop(0.7, 'rgba(148, 214, 255, 0.56)');
        fg.addColorStop(1, 'rgba(92, 174, 245, 0.78)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(0, 0, 49, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(240, 252, 255, 0.95)';
        ctx.lineWidth = 3;
        ctx.stroke();
        // 六角冰晶雪花纹
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
          ctx.lineTo(Math.cos(a) * 42, Math.sin(a) * 42);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();

      items.push({ id: flw.uid, asset: assetKey, x: fx, y: fy, sx, sy, rot, op: 1, z: 50 + colIdx * 0.1 + slotIdx * 0.01 });
    });
  });

  // 6.5) 实时拖拽中的柔顺链式花串（顶部跟手、下方弹性拖尾，支持任意单朵/子串！）
  if (G.drag && G.drag.moved) {
    const srcPot = G.pots[G.drag.fromCol];
    if (srcPot) {
      const dragged = srcPot.flowers.slice(G.drag.startIdx);
      const sc = ((lay.flowerR * 2) / 100) * 1.13;
      dragged.forEach((flw, k) => {
        const spr = A['flower_' + flw.color];
        if (!spr) return;
        const pt = G.drag.chainPts[k] || { x: G.drag.x, y: G.drag.y + k * 90 };
        const prev = k > 0 ? G.drag.chainPts[k - 1] : null;
        const tilt = prev ? Math.max(-0.22, Math.min(0.22, (prev.x - pt.x) * 0.008)) : 0;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(tilt);
        ctx.scale(sc, sc);
        ctx.shadowColor = 'rgba(60, 40, 20, 0.30)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 9;
        ctx.drawImage(spr.c, 0, 0, spr.c.width, spr.c.height, -spr.ax, -spr.ay, spr.w, spr.h);
        ctx.restore();
      });
    }
  }

  // 6.6) 非法松手弹回原槽位的花朵
  for (const rf of G.returningFlowers) {
    if (rf.t < 0) continue;
    const spr = A['flower_' + rf.color];
    if (!spr) continue;
    const sc = ((lay.flowerR * 2) / 100) * 1.06;
    ctx.save();
    ctx.translate(rf.curX ?? rf.x0, rf.curY ?? rf.y0);
    ctx.scale(sc, sc);
    ctx.drawImage(spr.c, 0, 0, spr.c.width, spr.c.height, -spr.ax, -spr.ay, spr.w, spr.h);
    ctx.restore();
  }

  // 7) 空中斜向滑飞的花朵（复刻 3.20s / 3.80s / 71.30s 保持原序顺滑队列飞入）
  for (const ff of G.flyingFlowers) {
    if (ff.t < 0 || !ff.started) continue;
    const assetKey = 'flower_' + ff.color;
    const spr = A[assetKey];
    if (!spr) continue;
    const sc = ((lay.flowerR * 2) / 100) * (ff.curScale || 1);
    ctx.save();
    ctx.translate(ff.curX, ff.curY);
    ctx.scale(sc, sc);
    ctx.drawImage(spr.c, 0, 0, spr.c.width, spr.c.height, -spr.ax, -spr.ay, spr.w, spr.h);
    ctx.restore();
    items.push({ id: ff.uid, asset: assetKey, x: ff.curX, y: ff.curY, sx: sc, sy: sc, rot: 0, op: 1, z: 120 });
  }

  // 8) 满串 1× 正常速度 4 阶段盛开动效：
  //    pulse 多米诺微胀 → converge 错位交错汇聚入花盆 → sprout 花盆口可视长出绿叶鲜花(+蝴蝶+小彩虹) → fly 弧线收集进顶架
  for (const bp of G.bloomingPots) {
    const pal = COLORS[bp.potColor] || COLORS.red;

    if (bp.phase === 'pulse') {
      const u = Math.min(1, bp.t / bp.pulseDur);
      const fakePot = { x: bp.x0, potColor: bp.potColor, bendX: 0, tipX: 0, stretchY: 0, phaseSeed: 0 };
      drawFlexibleRope(ctx, fakePot, lay, G.time, 0, 0, 1, activeThemeId);
      const potSpr = A['pot_' + bp.potColor];
      if (potSpr) {
        ctx.save();
        ctx.translate(bp.x0, bp.y0);
        ctx.scale(lay.potScale, lay.potScale);
        ctx.drawImage(potSpr.c, 0, 0, potSpr.c.width, potSpr.c.height, -potSpr.ax, -potSpr.ay, potSpr.w, potSpr.h);
        ctx.restore();
      }
      bp.flowers.forEach((f, idx) => {
        const local = Math.max(0, Math.min(1, (u - idx * (0.58 / Math.max(1, bp.flowers.length))) / 0.42));
        const wave = Math.sin(local * Math.PI);
        const sc = ((lay.flowerR * 2) / 100) * (1 + wave * 0.34);
        const spr = A['flower_' + f.color];
        if (spr) {
          ctx.save();
          ctx.translate(bp.x0, f.y0);
          ctx.scale(sc, sc);
          ctx.drawImage(spr.c, 0, 0, spr.c.width, spr.c.height, -spr.ax, -spr.ay, spr.w, spr.h);
          ctx.restore();
        }
      });
    } else if (bp.phase === 'converge') {
      const u = Math.min(1, bp.t / bp.convergeDur);
      // 绳索平滑缩回盆底
      if (u < 0.62) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - u / 0.62);
        const fakePot = { x: bp.x0, potColor: bp.potColor, bendX: Math.sin(u * Math.PI * 3) * 6, tipX: Math.sin(u * Math.PI * 3) * 10, stretchY: 0, phaseSeed: 0 };
        drawFlexibleRope(ctx, fakePot, lay, G.time, 0, 0, Math.max(0.05, 1 - easeInOutCubic(u / 0.62) * 0.92), activeThemeId);
        ctx.restore();
      }
      // 每朵花脱离绳索，左右错位交错汇聚入花盆口，背后带明亮渐变彩色丝带！
      const nF = Math.max(1, bp.flowers.length);
      bp.flowers.forEach((f, idx) => {
        const delay = idx * (0.26 / nF);
        const fu = Math.min(1, Math.max(0, (u - delay) / (1 - delay)));
        if (fu >= 0.99) return;
        const ue = easeInOutCubic(fu);
        const side = idx % 2 === 0 ? -1 : 1;
        const targetY = bp.y0 - 4;
        const fy = f.y0 + (targetY - f.y0) * ue;
        // 明显错位 S 形弧线：中段向左右甩出 ±42px，再精准收拢进花盆口！
        const offsetAmp = (34 + (idx % 3) * 6) * Math.sin(fu * Math.PI);
        const spiralX = bp.x0 + side * offsetAmp * (1 - ue * 0.35);
        const sc = ((lay.flowerR * 2) / 100) * (1.0 - ue * 0.64);

        // 背后柔光弯曲丝带
        ctx.save();
        const prevU = Math.max(0, fu - 0.28);
        const prevUe = easeInOutCubic(prevU);
        const py = f.y0 + (targetY - f.y0) * prevUe;
        const prevAmp = (34 + (idx % 3) * 6) * Math.sin(prevU * Math.PI);
        const px = bp.x0 + side * prevAmp * (1 - prevUe * 0.35);
        const rg = ctx.createLinearGradient(spiralX, fy, px, py);
        rg.addColorStop(0, pal.petalLight);
        rg.addColorStop(0.55, pal.petal);
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = rg;
        ctx.globalAlpha = (1 - ue * 0.35) * 0.85;
        ctx.lineWidth = 9 * (1 - ue * 0.45);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(spiralX, fy);
        ctx.quadraticCurveTo((spiralX + px) / 2 + side * 14, (fy + py) / 2, px, py);
        ctx.stroke();
        ctx.restore();

        const spr = A['flower_' + f.color];
        if (spr) {
          ctx.save();
          ctx.translate(spiralX, fy);
          ctx.rotate(fu * 3.8 * side);
          ctx.scale(sc, sc);
          ctx.drawImage(spr.c, 0, 0, spr.c.width, spr.c.height, -spr.ax, -spr.ay, spr.w, spr.h);
          ctx.restore();
        }
      });

      // 花盆口柔和收光 + 蓄力弹性微胀
      const potSpr = A['pot_' + bp.potColor];
      if (potSpr) {
        const pulse = 1 + Math.sin(u * Math.PI * 2.5) * 0.06 + u * 0.10;
        const sx = lay.potScale * pulse;
        const sy = lay.potScale * (1 - u * 0.06);
        ctx.save();
        // 盆口聚能暖光
        const mouthG = ctx.createRadialGradient(bp.x0, bp.y0 - 16, 4, bp.x0, bp.y0 - 16, 48 * u + 12);
        mouthG.addColorStop(0, 'rgba(255, 252, 224, 0.72)');
        mouthG.addColorStop(0.5, pal.petalLight + '66');
        mouthG.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = mouthG;
        ctx.beginPath();
        ctx.arc(bp.x0, bp.y0 - 16, 48 * u + 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(bp.x0, bp.y0);
        ctx.scale(sx, sy);
        ctx.drawImage(potSpr.c, 0, 0, potSpr.c.width, potSpr.c.height, -potSpr.ax, -potSpr.ay, potSpr.w, potSpr.h);
        ctx.restore();
      }
    } else if (bp.phase === 'sprout') {
      // 关键原版还原：花盆稳坐盆位微微上抬，绿叶与满盆鲜花从盆口向上“生长绽放”出来！
      const u = Math.min(1, bp.t / bp.sproutDur);
      const liftY = -28 * easeOutCubic(u);
      const potBounce = 1 + Math.sin(Math.min(1, u * 1.4) * Math.PI) * 0.10;
      const py = bp.y0 + liftY;

      // 连击 ≥ 3 时在花盆上方绽放柔美小彩虹
      if (bp.showRainbow) {
        drawMiniRainbow(ctx, bp.x0, py - 24, u);
      }

      // 背后柔光
      ctx.save();
      const bgGlow = ctx.createRadialGradient(bp.x0, py - 28, 8, bp.x0, py - 28, 92);
      bgGlow.addColorStop(0, 'rgba(255, 250, 212, 0.65)');
      bgGlow.addColorStop(1, 'rgba(255, 250, 212, 0)');
      ctx.fillStyle = bgGlow;
      ctx.beginPath();
      ctx.arc(bp.x0, py - 28, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 1) 陶瓷花盆主体
      const potSpr = A['pot_' + bp.potColor];
      if (potSpr) {
        const ps = lay.potScale * (1.05 + easeOutCubic(u) * 0.14) * potBounce;
        ctx.save();
        ctx.translate(bp.x0, py);
        ctx.scale(ps, ps);
        ctx.drawImage(potSpr.c, 0, 0, potSpr.c.width, potSpr.c.height, -potSpr.ax, -potSpr.ay, potSpr.w, potSpr.h);
        ctx.restore();
      }

      // 2) 从盆口向上生长绽放的绿叶花冠（scaleY: 0.08 → 1.24 → 1.0，视觉上真正在“长花”！）
      const crownSpr = A['bloom_crown_' + bp.potColor];
      if (crownSpr) {
        const grow = easeOutBack(Math.min(1, u * 1.15), 2.1);
        const sx = (0.32 + grow * 0.86) * lay.potScale;
        const sy = (0.08 + grow * 1.10) * lay.potScale;
        ctx.save();
        ctx.translate(bp.x0, py - 14);
        ctx.scale(sx, sy);
        ctx.drawImage(crownSpr.c, 0, 0, crownSpr.c.width, crownSpr.c.height, -crownSpr.ax, -crownSpr.ay, crownSpr.w, crownSpr.h);
        ctx.restore();
      }

      const fullSpr = A['bloom_' + bp.potColor];
      if (fullSpr) {
        items.push({ id: bp.uid, asset: 'bloom_' + bp.potColor, x: bp.x0, y: py - 18, sx: 1.15, sy: 1.15, rot: 0, op: 1, z: 170 });
      }
    } else if (bp.phase === 'fly') {
      const u = Math.min(1, bp.t / bp.flyDur);
      const ue = easeInOutCubic(u);
      const yStart = bp.y0 - 38;
      const midX = (bp.x0 + bp.x1) / 2;
      const midY = Math.min(yStart, bp.y1) - 54;
      const inv = 1 - ue;
      const bx = inv * inv * bp.x0 + 2 * inv * ue * midX + ue * ue * bp.x1;
      const by = inv * inv * yStart + 2 * inv * ue * midY + ue * ue * bp.y1;
      const sc = 1.18 + (0.45 * bp.targetScale - 1.18) * ue;
      const spr = A['bloom_' + bp.potColor];
      if (spr) {
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(sc, sc);
        ctx.drawImage(spr.c, 0, 0, spr.c.width, spr.c.height, -spr.ax, -spr.ay, spr.w, spr.h);
        ctx.restore();
        items.push({ id: bp.uid, asset: 'bloom_' + bp.potColor, x: bx, y: by, sx: sc, sy: sc, rot: 0, op: 1, z: 180 });
      }
    }
  }

  // 8.5) 盛开花盆飞出的可爱小蝴蝶（复刻 4.05s / 4.13s / 17.40s！）
  for (const bf of G.butterflies) {
    const spr = A[bf.kind];
    if (!spr) continue;
    const u = bf.t / bf.life;
    const flap = 0.55 + Math.abs(Math.sin(bf.t * 28)) * 0.55;
    const alpha = u > 0.65 ? Math.max(0, (1 - u) / 0.35) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(bf.x, bf.y);
    ctx.rotate(-0.25 + Math.sin(bf.t * 10) * 0.15);
    ctx.scale(flap, 1);
    ctx.drawImage(spr.c, 0, 0, spr.c.width, spr.c.height, -spr.ax, -spr.ay, spr.w, spr.h);
    ctx.restore();
  }

  // 9) 飞向右上角的金币
  for (const fc of G.flyingCoins) {
    if (fc.t < 0 || !A.coin) continue;
    const u = Math.min(1, fc.t / fc.dur);
    const ue = easeInOutCubic(u);
    const mx = (fc.x0 + fc.x1) / 2 + 40;
    const my = Math.min(fc.y0, fc.y1) - 40;
    const inv = 1 - ue;
    const cx = inv * inv * fc.x0 + 2 * inv * ue * mx + ue * ue * fc.x1;
    const cy = inv * inv * fc.y0 + 2 * inv * ue * my + ue * ue * fc.y1;
    const sc = 0.95 - ue * 0.25;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.drawImage(A.coin.c, 0, 0, A.coin.c.width, A.coin.c.height, -A.coin.ax, -A.coin.ay, A.coin.w, A.coin.h);
    ctx.restore();
    items.push({ id: fc.uid, asset: 'coin', x: cx, y: cy, sx: sc, sy: sc, rot: 0, op: 1, z: 210 });
  }

  // 10) 底部 4 个道具按钮
  drawBottomButtons(ctx, G, S, uiImgs);

  // 10.5) 绳索满容量提示条（「这根绳放不下这么多花。」）
  drawCapacityToast(ctx, G);

  // 11) 粒子特效（飞舞花瓣 / 问号放射星爆花瓣 / 闪耀星芒）
  for (const pt of G.petals) {
    if (pt.kind === 'confetti') continue;
    const u = pt.t / pt.life;
    const alpha = u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.88;
    if (pt.kind === 'petal' || pt.kind === 'starburst') {
      const spr = A['petal_' + pt.color];
      if (spr) {
        const sc = (pt.size / 17) * (pt.kind === 'starburst' ? (1.25 - u * 0.5) : (1 - u * 0.35));
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.scale(sc * (pt.kind === 'starburst' ? 1.35 : 1), sc);
        ctx.drawImage(spr.c, 0, 0, spr.c.width, spr.c.height, -spr.ax, -spr.ay, spr.w, spr.h);
        ctx.restore();
      }
    } else if (pt.kind === 'iceShard') {
      const r = pt.size * (1 - u * 0.35);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.2);
      ctx.lineTo(r * 0.85, 0);
      ctx.lineTo(0, r * 1.1);
      ctx.lineTo(-r * 0.7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    } else if (pt.kind === 'sparkle') {
      const r = pt.size * (1 - u * 0.4);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const rad = k % 2 === 0 ? r : r * 0.3;
        const a = (k * Math.PI) / 4;
        if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 11.5) 阳光融冰金色光束特效
  if (G.sunbeams && G.sunbeams.length) {
    for (const sb of G.sunbeams) {
      const u = sb.t / sb.dur;
      const alpha = u < 0.2 ? (u / 0.2) : Math.max(0, 1 - (u - 0.2) / 0.8);
      ctx.save();
      ctx.globalAlpha = alpha * 0.78;
      const g = ctx.createLinearGradient(sb.x + 110, 0, sb.x, sb.y + 40);
      g.addColorStop(0, 'rgba(255, 245, 175, 0)');
      g.addColorStop(0.5, 'rgba(255, 232, 120, 0.72)');
      g.addColorStop(1, 'rgba(255, 250, 210, 0.92)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(sb.x + 85, 0);
      ctx.lineTo(sb.x + 145, 0);
      ctx.lineTo(sb.x + 38, sb.y + 24);
      ctx.lineTo(sb.x - 38, sb.y + 24);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 12) 赞美艺术字横幅（10 档连击阶梯：Nice! → Great! → ... → Legendary X4）
  for (const pr of G.praises) {
    if (pr.t < 0) continue;
    const u = pr.t / pr.dur;
    const sc = u < 0.24 ? easeOutBack(u / 0.24, 2.0) : 1 + Math.sin((u - 0.24) * Math.PI) * 0.04;
    const op = u > 0.72 ? Math.max(0, (1 - u) / 0.28) : 1;
    const py = pr.y - easeOutCubic(Math.max(0, (u - 0.48) / 0.52)) * 34;
    const key = pr.key || ('praise_' + pr.text.replace(/[^a-zA-Z0-9]/g, '').toLowerCase());
    const spr = A[key];
    if (spr) {
      ctx.save();
      ctx.globalAlpha = op;
      ctx.translate(pr.x, py);
      ctx.scale(sc, sc);
      ctx.drawImage(spr.c, 0, 0, spr.c.width, spr.c.height, -spr.ax, -spr.ay, spr.w, spr.h);
      ctx.restore();
      items.push({ id: pr.uid, asset: key, x: pr.x, y: py, sx: sc, sy: sc, rot: 0, op, z: 240 });
    }
  }

  // 13) 第 7 关连胜盾牌开场
  drawStreakIntro(ctx, G);

  // 14) 胜利花车庆典层 + 漂浮彩纸
  if (G.victoryAnim.active) {
    drawVictoryOverlay(ctx, G, A, S);
    for (const pt of G.petals) {
      if (pt.kind !== 'confetti') continue;
      const u = pt.t / pt.life;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, u - 0.75) / 0.25);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size * 0.6, -pt.size * 0.3, pt.size * 1.2, pt.size * 0.6);
      ctx.restore();
    }
  }

  // 15) 结束页（End Card）
  drawEndCard(ctx, G, A, S);

  // 16) 免责声明
  drawDisclaimer(ctx, S);

  // 17) 手指层（H5 试玩模式下严格不画手指！）
  if (!isPlayableNoHand) {
    const endCardShowing = S.endCard && G.won && (G.time - G.winAt >= (S.endDelay ?? 900) / 1000);
    if (!endCardShowing || S.endCardHand) {
      drawHand(ctx, hand, handImg, S, items);
    }
  }

  ctx.restore();
  return items;
}
