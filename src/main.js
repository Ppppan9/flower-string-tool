// 串花排序 Sort Streak 核玩工具主入口
// 严格遵守 ref/TOOLKIT_STANDARD.md：
// - 单文件离线运行、统一顶部按钮与面板分组、设置版本迁移
// - 默认麻将手指 + hideCursor（手指显示时画布 cursor:none，面板保持正常鼠标，手动0延迟指尖对齐）
// - 智能自动通关、视频录制（默认不随自动通关开启）、AE 工程导出、3D 动画导出、8 渠道 H5 试玩导出

import { DEFAULT_HAND } from './default_hand.js';
import { GROUPS, DEFS, SETTINGS_VERSION, APP_ID, loadSettings, saveSettings, migrate, exportJSON } from './settings.js';
import { buildLevel } from './level.js';
import { getMasterList } from './master_levels.js';
import { DW, DH, createGame, easeInOutCubic } from './game.js';
import { buildSprites } from './sprites.js';
import { loadCommercialUI } from './commercial_ui.js';
import { renderFrame } from './render.js';
import { createLevelBuilder } from './builder.js';
import { Sfx } from './audio.js';
import { installPanelUI } from './panel-ui.js';
import { createAERecorder } from './ae/recorder.js';
import { export3D } from './export3d/export3d.js';
import {
  applyPlayableMode,
  applyH5DevicePresetToSettings,
  markH5DeviceCustomIfSizeEdited,
  bindEditorDevicePreview,
  exportH5PlayableFromPage,
  isPlayableNoHand,
} from './h5/index.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const recInfoEl = document.getElementById('recInfo');
const recListEl = document.getElementById('recList');
const toastEl = document.getElementById('toast');

let S = loadSettings();
const sfx = new Sfx();
let uiImgs = {};
let A = buildSprites(S, uiImgs);
uiImgs = loadCommercialUI(loadedImgs => {
  uiImgs = loadedImgs;
  A = buildSprites(S, uiImgs);
});
let levelDef = buildLevel(S);
let game = createGame(levelDef, S, sfx);
let lastItems = [];

// 手指状态（严格按 TOOLKIT_STANDARD 规范）
const hand = {
  x: DW * 0.72,
  y: DH * 0.72,
  visible: false,
  pressing: false,
  alpha: 1,
  overStage: false,
  rippleT: 1,
  rippleX: 0,
  rippleY: 0,
};

let handImg = null;
let handImgSrc = '';
function loadHandImage(src) {
  const realSrc = src || DEFAULT_HAND;
  if (realSrc === handImgSrc && handImg) return;
  handImgSrc = realSrc;
  if (!realSrc) { handImg = null; return; }
  const img = new Image();
  img.onload = () => { handImg = img; };
  img.src = realSrc;
}
loadHandImage(S.handImage);

// Toast & 状态提示
let toastTimer = 0;
function toast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}
function setStatus(msg) {
  if (statusEl) statusEl.textContent = msg;
}

// 画布分辨率适配（支持 canvasW×canvasH 任意缩放，内部逻辑恒为 720×1280）
function syncCanvasSize() {
  const w = Math.max(360, Math.round(+S.canvasW || DW));
  const h = Math.max(640, Math.round(+S.canvasH || DH));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  canvas.style.aspectRatio = `${w} / ${h}`;
}
syncCanvasSize();

function viewTransform() {
  const k = Math.min(canvas.width / DW, canvas.height / DH);
  const ox = (canvas.width - DW * k) / 2;
  const oy = (canvas.height - DH * k) / 2;
  return { k, ox, oy };
}

function evtPos(e) {
  const r = canvas.getBoundingClientRect();
  const px = ((e.clientX - r.left) / Math.max(1, r.width)) * canvas.width;
  const py = ((e.clientY - r.top) / Math.max(1, r.height)) * canvas.height;
  const v = viewTransform();
  return [(px - v.ox) / v.k, (py - v.oy) / v.k];
}

// 刷新画布 cursor（遵守 TOOLKIT_STANDARD：手指出现时隐藏鼠标，面板保持正常鼠标）
function updateCursor() {
  const noHand = isPlayableNoHand();
  const endCardShowing = S.endCard && game.G.won && (game.G.time - game.G.winAt >= (S.endDelay ?? 900) / 1000);
  const handAllowed = !noHand && S.handShow !== false && !!handImg && (!endCardShowing || !!S.endCardHand);
  const showNow = handAllowed && (auto.running ? hand.visible : hand.overStage);
  if (!auto.running) {
    hand.visible = showNow;
    hand.alpha = 1;
  }
  const hide = showNow && S.hideCursor !== false;
  const want = hide ? 'none' : 'pointer';
  if (canvas.style.cursor !== want) canvas.style.cursor = want;
}

// 虚拟时钟支持（供自动化测试加速）
let virtualTime = null;
function nowMs() {
  return virtualTime != null ? virtualTime : performance.now();
}

// AE 记录器
const aeRec = createAERecorder({
  now: () => nowMs(),
  sfx,
  env: () => ({ S, A, canvas, handImg, G: game.G }),
});

// ---------------- 自动通关引擎 ----------------
const auto = {
  running: false,
  token: 0,
};

function sleepMs(ms) {
  const speed = Math.max(0.25, +S.autoSpeed || 1);
  const realMs = Math.max(8, ms / speed);
  if (virtualTime != null) {
    return new Promise(resolve => {
      const target = virtualTime + realMs;
      const tick = () => {
        if (virtualTime >= target) resolve();
        else setTimeout(tick, 0);
      };
      tick();
    });
  }
  return new Promise(r => setTimeout(r, realMs));
}

async function moveHandTo(tx, ty, token) {
  const jitter = +S.jitter || 0;
  const gx = tx + (Math.random() - 0.5) * jitter;
  const gy = ty + (Math.random() - 0.5) * jitter;
  const minD = +S.moveMin || 260;
  const maxD = Math.max(minD, +S.moveMax || 460);
  const dur = (minD + Math.random() * (maxD - minD)) / Math.max(0.25, +S.autoSpeed || 1);
  const x0 = hand.x, y0 = hand.y;
  const cx = (x0 + gx) / 2 + (Math.random() - 0.5) * 40;
  const cy = Math.min(y0, gy) - 35;
  const t0 = nowMs();
  hand.visible = !isPlayableNoHand() && S.handShow !== false;
  hand.alpha = 1;

  while (auto.running && auto.token === token) {
    const u = Math.min(1, (nowMs() - t0) / Math.max(16, dur));
    const ue = easeInOutCubic(u);
    const inv = 1 - ue;
    hand.x = inv * inv * x0 + 2 * inv * ue * cx + ue * ue * gx;
    hand.y = inv * inv * y0 + 2 * inv * ue * cy + ue * ue * gy;
    if (u >= 1) break;
    await new Promise(r => requestAnimationFrame(r));
  }
  hand.x = gx;
  hand.y = gy;
}

async function tapHandAt(tx, ty, token, onTap) {
  await moveHandTo(tx, ty, token);
  if (!auto.running || auto.token !== token) return;
  hand.pressing = true;
  hand.rippleX = hand.x;
  hand.rippleY = hand.y;
  hand.rippleT = 0.001;
  onTap();
  await sleepMs(95);
  hand.pressing = false;
}

async function waitIdle(token, maxMs = 2600) {
  const t0 = nowMs();
  while (auto.running && auto.token === token && game.isBusy() && nowMs() - t0 < maxMs) {
    await new Promise(r => requestAnimationFrame(r));
  }
}

async function autoSolve() {
  if (auto.running) {
    auto.running = false;
    auto.token++;
    hand.pressing = false;
    hand.visible = hand.overStage && !isPlayableNoHand() && S.handShow !== false;
    updateAutoButton();
    setStatus('已停止自动通关');
    return;
  }

  sfx.resume();
  if (game.G.won) restartGame();
  auto.running = true;
  const token = ++auto.token;
  updateAutoButton();
  setStatus('自动通关进行中…');

  // 仅当 autoRec 明确打开时才自动录制（默认关，严格符合 test:norec）
  if (S.autoRec && !recorder) startRecording();
  if (!aeRec.isRecording()) {
    aeRec.start();
    updateAeButtons();
  }

  hand.x = DW * 0.82;
  hand.y = DH * 0.78;
  hand.visible = !isPlayableNoHand() && S.handShow !== false;
  hand.alpha = 1;

  if (game.G.streakIntro.active) {
    await sleepMs(1200);
    game.G.streakIntro.active = false;
  }
  if (+S.autoStartDelay > 0) await sleepMs(+S.autoStartDelay);

  let guard = 0;
  while (auto.running && auto.token === token && !game.G.won && guard < 240) {
    guard++;
    await waitIdle(token);
    if (!auto.running || auto.token !== token || game.G.won) break;

    const mv = game.findBestMove();
    if (!mv) {
      // 如果无路可走且还能加白盆，自动点底部“加白盆”道具脱困！
      if (game.G.pots.length < 8) {
        const [bx, by] = [449, 1137];
        await tapHandAt(bx, by, token, () => game.addExtraWhitePot());
        await sleepMs(350);
        continue;
      }
      setStatus('当前局面无可行移动');
      break;
    }

    // 思考停顿（拟人化）
    if (Math.random() < (+S.thinkChance || 0)) {
      if (S.handRest) await moveHandTo(DW * 0.84, DH * 0.76, token);
      await sleepMs(180 + Math.random() * (+S.thinkMax || 650));
    }
    if (!auto.running || auto.token !== token) break;

    // 若源列底部是冰块/冻结花，先点击解冻再移动
    const srcPot = game.G.pots[mv.from];
    const botFlw = srcPot && srcPot.flowers[srcPot.flowers.length - 1];
    if (botFlw && (botFlw.ice || botFlw.frozen)) {
      const [bx, by] = game.columnTapPoint(mv.from, srcPot.flowers.length - 1);
      await tapHandAt(bx, by, token, () => game.clickColumn(mv.from, srcPot.flowers.length - 1));
      await sleepMs(180);
      continue;
    }

    // 1) 点击源列的具体起始花朵（支持任意子串！）
    const [sx, sy] = game.columnTapPoint(mv.from, mv.startIdx);
    await tapHandAt(sx, sy, token, () => game.clickColumn(mv.from, mv.startIdx));
    if (!auto.running || auto.token !== token) break;

    const dMin = +S.delayMin || 100;
    const dMax = Math.max(dMin, +S.delayMax || 260);
    await sleepMs(dMin + Math.random() * (dMax - dMin));
    if (!auto.running || auto.token !== token) break;

    // 2) 点击目标列落花
    const [tx, ty] = game.columnTapPoint(mv.to);
    await tapHandAt(tx, ty, token, () => game.clickColumn(mv.to));
    await waitIdle(token);
    await sleepMs(90);
  }

  if (auto.running && auto.token === token && game.G.won) {
    setStatus(`通关！共 ${game.G.movesCount} 步`);
    if (S.handRest) await moveHandTo(DW * 0.85, DH * 0.82, token);
    const tail = Math.max(0.4, +S.tailSec || 2.5) * 1000;
    await sleepMs(tail);
    if (recorder && S.autoStop !== false) {
      stopRecording();
    } else if (aeRec.isRecording()) {
      aeRec.stop();
      updateAeButtons();
    }
  }

  if (auto.token === token) {
    auto.running = false;
    hand.pressing = false;
    updateAutoButton();
  }
}

function updateAutoButton() {
  const b = document.getElementById('btnAuto');
  if (!b) return;
  b.textContent = auto.running ? '■ 停止' : '▶ 自动通关';
  b.classList.toggle('on', auto.running);
  b.classList.toggle('primary', !auto.running);
}

// ---------------- 视频录制 ----------------
let recorder = null;
let recChunks = [];
let recStartMs = 0;

function pickMimeType() {
  const pref = S.recFormat || 'auto';
  const mp4s = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4'];
  const webms = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const list = pref === 'mp4' ? [...mp4s, ...webms] : pref === 'webm' ? [...webms, ...mp4s] : [...mp4s, ...webms];
  if (typeof MediaRecorder === 'undefined') return '';
  for (const m of list) if (MediaRecorder.isTypeSupported(m)) return m;
  return '';
}

function startRecording() {
  if (recorder) return;
  if (typeof MediaRecorder === 'undefined') {
    toast('当前浏览器不支持 MediaRecorder');
    return;
  }
  sfx.resume();
  const fps = +S.recFps || 30;
  const vStream = canvas.captureStream(fps);
  const tracks = [...vStream.getVideoTracks()];
  if (sfx.recDest) tracks.push(...sfx.recDest.stream.getAudioTracks());
  const stream = new MediaStream(tracks);
  const mime = pickMimeType();
  const opts = { videoBitsPerSecond: (+S.recBitrate || 8) * 1e6 };
  if (mime) opts.mimeType = mime;

  recChunks = [];
  recorder = new MediaRecorder(stream, opts);
  recStartMs = performance.now();
  recorder.ondataavailable = e => { if (e.data && e.data.size) recChunks.push(e.data); };
  recorder.onstop = () => {
    const type = (recorder && recorder.mimeType) || mime || 'video/webm';
    const ext = /mp4/i.test(type) ? 'mp4' : 'webm';
    const blob = new Blob(recChunks, { type });
    const url = URL.createObjectURL(blob);
    const d = new Date(), p2 = x => String(x).padStart(2, '0');
    const name = `sort_streak_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}.${ext}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.textContent = `⬇ ${name} (${(blob.size / 1048576).toFixed(2)} MB)`;
    if (recListEl) recListEl.prepend(a);
    a.click();
    recorder = null;
    updateRecButton();
    if (recInfoEl) recInfoEl.textContent = '';
    toast(`录制完成：${name}`);
    if (S.aeWithRec && aeRec.isRecording()) {
      const r = aeRec.stop();
      updateAeButtons();
      if (r && r.frames >= 2) doExportAE(r);
    }
  };
  recorder.start(250);
  if (S.aeWithRec && !aeRec.isRecording()) {
    aeRec.start();
    updateAeButtons();
  }
  updateRecButton();
  toast('开始录制');
}

function stopRecording() {
  if (recorder && recorder.state !== 'inactive') {
    recorder.stop();
  }
}

function toggleRecording() {
  if (recorder) stopRecording();
  else startRecording();
}

function updateRecButton() {
  const b = document.getElementById('btnRec');
  if (!b) return;
  b.textContent = recorder ? '■ 停止录制' : '⏺ 开始录制';
  b.classList.toggle('on', !!recorder);
}

// ---------------- 导出 AE / 3D / H5 ----------------
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function updateAeButtons() {
  const btn = document.querySelector('button[data-action="aeToggle"]');
  if (!btn) return;
  if (aeRec.isRecording()) {
    btn.textContent = `■ 停止并导出（${aeRec.elapsed().toFixed(1)}s）`;
    btn.classList.add('on');
  } else {
    btn.textContent = '● 开始记录';
    btn.classList.remove('on');
  }
}

async function doExportAE(recObj = null) {
  try {
    setStatus('正在打包 AE 工程 ZIP…');
    const r = await aeRec.exportZip(recObj);
    downloadBlob(r.blob, r.name);
    window.__lastAeExport = r;
    const msg = `AE 工程已导出：${r.name}（${r.stats.layers} 图层 / ${r.stats.keys} 关键帧）`;
    setStatus(msg);
    toast(msg);
    return r;
  } catch (e) {
    toast(e.message || String(e));
    setStatus('AE 导出失败：' + (e.message || e));
    throw e;
  }
}

async function doExport3D() {
  try {
    const recObj = aeRec.getLast();
    if (!recObj || recObj.frames < 2) {
      throw new Error('请先点击「● 开始记录」或运行自动通关以采集动画');
    }
    setStatus('正在生成 3D 动画（glTF 2.0 + Blender 脚本）…');
    const ae = await aeRec.exportZip(recObj, {
      aeFps: String(S.export3dFps || 30),
      aeSize: 'canvas',
      aeSampling: 'bake',
      aeNames: 'en',
      aeAudio: 'both',
    });
    const r = await export3D({ S, ae });
    downloadBlob(r.blob, r.name);
    window.__last3dExport = r;
    const msg = `3D 动画已导出：${r.name}（${r.stats.nodes} 节点，GLB ${(r.glbSize / 1024).toFixed(0)} KB）`;
    setStatus(msg);
    toast(msg);
    return r;
  } catch (e) {
    toast(e.message || String(e));
    setStatus('3D 导出失败：' + (e.message || e));
    throw e;
  }
}

async function doExportH5() {
  try {
    return await exportH5PlayableFromPage({
      toolId: APP_ID,
      S,
      status: setStatus,
      toast,
      stripDataUrls: [DEFAULT_HAND],
    });
  } catch (e) {
    toast(e.message || String(e));
    setStatus('H5 导出失败：' + (e.message || e));
    throw e;
  }
}

// ---------------- 关卡切换与重开 ----------------
function formatLevelStatus(L) {
  const mech = L.mech ? ` · ${L.mech}` : '';
  return `已加载：${L.title}（${L.totalTargetPots} 盆 · 每绳 ${L.maxRope || 5} 朵${mech}）`;
}

function syncSheetIndexBounds() {
  const ctrl = inputsByKey.get('sheetIndex');
  if (!ctrl) return;
  const maxN = Math.max(1, getMasterList(S.sheetSource || 'main').length);
  ctrl.range.max = maxN;
  ctrl.num.max = maxN;
  if (+S.sheetIndex > maxN) S.sheetIndex = maxN;
  if (+S.sheetIndex < 1) S.sheetIndex = 1;
}

function restartGame() {
  auto.running = false;
  auto.token++;
  updateAutoButton();
  syncSheetIndexBounds();
  levelDef = buildLevel(S);
  game = createGame(levelDef, S, sfx);
  setStatus(formatLevelStatus(levelDef));
}

function nextSeedGame() {
  if (S.level === 'sheet') {
    const list = getMasterList(S.sheetSource || 'main');
    S.sheetIndex = ((+S.sheetIndex || 1) % Math.max(1, list.length)) + 1;
  } else if (S.level === 'ref6') {
    S.level = 'ref7';
  } else if (S.level === 'ref7') {
    S.level = 'random';
    S.seed = ((+S.seed || 1) % 9999) + 1;
  } else {
    S.level = 'random';
    S.seed = ((+S.seed || 1) % 9999) + 1;
  }
  saveSettings(S);
  syncPanelValues();
  restartGame();
  toast(`已切换：${levelDef.title}`);
}

// ---------------- 指针与触屏交互 ----------------
canvas.addEventListener('pointerenter', e => {
  hand.overStage = true;
  if (!auto.running) {
    const [x, y] = evtPos(e);
    hand.x = x;
    hand.y = y;
  }
  updateCursor();
});

canvas.addEventListener('pointerleave', () => {
  hand.overStage = false;
  hand.pressing = false;
  updateCursor();
});

canvas.addEventListener('pointermove', e => {
  hand.overStage = true;
  if (!auto.running) {
    const [x, y] = evtPos(e);
    hand.x = x;
    hand.y = y;
    if (game.G.drag) game.updateDrag(x, y);
  }
  updateCursor();
});

canvas.addEventListener('pointerdown', e => {
  sfx.resume();
  const [x, y] = evtPos(e);
  if (!auto.running) {
    hand.x = x;
    hand.y = y;
    hand.pressing = true;
    hand.rippleX = x;
    hand.rippleY = y;
    hand.rippleT = 0.001;
  }
  updateCursor();
  if (auto.running) return;

  const hit = game.hitTest(x, y);
  if (hit.kind === 'column') {
    // 若尚未选中列，支持按住拖拽任意已翻开花子串（松手未拖动则自动按点选处理！）
    if (game.G.selectedCol === -1 && game.G.pots[hit.col]?.flowers.length > 0) {
      game.startDrag(hit.col, hit.slotIdx, x, y);
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    } else {
      game.clickColumn(hit.col, hit.slotIdx);
    }
  } else if (hit.kind === 'button') {
    if (hit.id === 'undo') game.undo();
    else if (hit.id === 'hint') game.showHint();
    else if (hit.id === 'addPot') game.addExtraWhitePot();
    else if (hit.id === 'restart') {
      game.G.btnPress.restart = 0.001;
      restartGame();
    }
  } else if (hit.kind === 'nextLevel') {
    nextSeedGame();
  }
});

window.addEventListener('pointerup', () => {
  if (!auto.running) {
    hand.pressing = false;
    if (game.G.drag) game.endDrag();
  }
});

// ---------------- 控制面板动态生成 ----------------
const inputsByKey = new Map();

function setSetting(k, v, fromPanel = false) {
  S[k] = v;
  if (k === 'h5Device') applyH5DevicePresetToSettings(S);
  if (k === 'h5DeviceW' || k === 'h5DeviceH') markH5DeviceCustomIfSizeEdited(S);
  saveSettings(S);

  if (k === 'sheetSource') {
    S.level = 'sheet';
    S.sheetIndex = 1;
    syncSheetIndexBounds();
  }
  if (k === 'sheetIndex') {
    S.level = 'sheet';
  }
  if (k === 'canvasW' || k === 'canvasH') syncCanvasSize();
  if (k === 'bgTop' || k === 'bgMid' || k === 'bgBottom' || k === 'useCommercialUI' || k === 'uiTheme') A = buildSprites(S, uiImgs);
  if (k === 'handImage') loadHandImage(v);
  if (['level', 'sheetSource', 'sheetIndex', 'seed', 'randPots', 'randCols', 'randRows', 'randColors', 'mysteryRate'].includes(k)) {
    restartGame();
  }
  if (!fromPanel || k === 'sheetSource' || k === 'sheetIndex') syncPanelValues();
  else if (k === 'h5Device' || k === 'h5DeviceW' || k === 'h5DeviceH') syncPanelValues();
  updateCursor();
}

function syncPanelValues() {
  for (const [k, ctrl] of inputsByKey) {
    const val = S[k];
    if (ctrl.type === 'range') {
      ctrl.range.value = val;
      ctrl.num.value = val;
    } else if (ctrl.type === 'bool') {
      ctrl.el.checked = !!val;
    } else if (ctrl.type === 'select' || ctrl.type === 'text' || ctrl.type === 'color') {
      ctrl.el.value = val ?? '';
    }
  }
  const topSel = document.getElementById('levelSel');
  if (topSel && topSel.value !== S.level) topSel.value = S.level;
}

function buildPanel() {
  const body = document.getElementById('panelBody');
  if (!body) return;
  body.innerHTML = '';
  inputsByKey.clear();

  for (const [gTitle, items] of GROUPS) {
    const det = document.createElement('details');
    det.dataset.group = gTitle;
    if (gTitle === '画布与关卡') det.open = true;
    const sum = document.createElement('summary');
    sum.textContent = gTitle;
    det.appendChild(sum);

    for (const item of items) {
      const [key, label, type, defVal, p4, p5, p6] = item;
      const row = document.createElement('div');
      row.className = 'row' + (type === 'bool' ? ' t-switch' : '');

      const lab = document.createElement('label');
      lab.textContent = label;
      row.appendChild(lab);

      if (type === 'range') {
        const range = document.createElement('input');
        range.type = 'range';
        range.min = p4;
        range.max = p5;
        range.step = p6;
        range.value = S[key];
        const num = document.createElement('input');
        num.type = 'number';
        num.className = 'val';
        num.min = p4;
        num.max = p5;
        num.step = p6;
        num.value = S[key];
        const onCh = v => {
          const n = +v;
          if (!Number.isFinite(n)) return;
          range.value = n;
          num.value = n;
          setSetting(key, n, true);
        };
        range.addEventListener('input', () => onCh(range.value));
        num.addEventListener('change', () => onCh(num.value));
        row.append(range, num);
        inputsByKey.set(key, { type: 'range', range, num });
      } else if (type === 'bool') {
        const sw = document.createElement('label');
        sw.className = 'switch';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = 'switch-input';
        cb.checked = !!S[key];
        cb.addEventListener('change', () => setSetting(key, cb.checked, true));
        const sl = document.createElement('span');
        sl.className = 'slider';
        sw.append(cb, sl);
        row.appendChild(sw);
        inputsByKey.set(key, { type: 'bool', el: cb });
      } else if (type === 'select') {
        const sel = document.createElement('select');
        sel.dataset.key = key;
        for (const [val, txt] of p4) {
          const o = document.createElement('option');
          o.value = val;
          o.textContent = txt;
          sel.appendChild(o);
        }
        sel.value = S[key];
        sel.addEventListener('change', () => setSetting(key, sel.value, true));
        row.appendChild(sel);
        inputsByKey.set(key, { type: 'select', el: sel });
      } else if (type === 'text' || type === 'color') {
        const inp = document.createElement('input');
        inp.type = type;
        inp.value = S[key] ?? '';
        inp.addEventListener('input', () => setSetting(key, inp.value, true));
        row.appendChild(inp);
        inputsByKey.set(key, { type, el: inp });
      } else if (type === 'file') {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = 'image/png,image/webp,image/*';
        inp.addEventListener('change', () => {
          const f = inp.files && inp.files[0];
          if (!f) return;
          const rd = new FileReader();
          rd.onload = () => setSetting(key, rd.result, true);
          rd.readAsDataURL(f);
        });
        row.appendChild(inp);
        if (key === 'handImage' || key === 'h5Icon') {
          const clr = document.createElement('button');
          clr.className = 'ghost';
          clr.textContent = '清空';
          clr.addEventListener('click', () => {
            setSetting(key, key === 'handImage' ? '' : '', true);
            inp.value = '';
          });
          row.appendChild(clr);
        }
      } else if (type === 'button') {
        const btn = document.createElement('button');
        btn.dataset.action = defVal;
        btn.textContent = p4;
        btn.addEventListener('click', () => {
          if (defVal === 'aeToggle') {
            if (aeRec.isRecording()) {
              const r = aeRec.stop();
              updateAeButtons();
              doExportAE(r);
            } else {
              aeRec.start();
              updateAeButtons();
              toast('AE 时间轴开始记录');
            }
          } else if (defVal === 'aeExport') {
            doExportAE();
          } else if (defVal === 'export3d') {
            doExport3D();
          } else if (defVal === 'exportH5') {
            doExportH5();
          }
        });
        row.appendChild(btn);
      }

      det.appendChild(row);
    }
    body.appendChild(det);
  }

  installPanelUI({ openKey: 'sortStreakTool.open' });
}

buildPanel();

// 可视化关卡搭建器
const levelBuilder = createLevelBuilder({
  getSprites: () => A,
  getSettings: () => S,
  toast,
  onApply: customLevel => {
    S.customLevelJson = JSON.stringify(customLevel);
    S.level = 'custom';
    saveSettings(S);
    syncPanelValues();
    restartGame();
    toast(`已应用自定义关卡：${customLevel.title}（${customLevel.initialPots.length} 列 × ${customLevel.maxRope} 行）`);
  },
});

// 绑定顶部按钮
const bindClick = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
bindClick('btnAuto', autoSolve);
bindClick('btnRec', toggleRecording);
bindClick('btnNew', restartGame);
bindClick('btnSeed', nextSeedGame);
bindClick('btnBuilder', () => levelBuilder.open(levelDef));
bindClick('btnShot', () => {
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `sort_streak_${Date.now()}.png`;
  a.click();
  toast('已保存高清 PNG 截图');
});
bindClick('btnExport', () => {
  const blob = new Blob([exportJSON(S)], { type: 'application/json' });
  downloadBlob(blob, `${APP_ID}_settings.json`);
  toast('已导出设置 JSON');
});
bindClick('btnImport', () => document.getElementById('importFile')?.click());
document.getElementById('importFile')?.addEventListener('change', e => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const obj = JSON.parse(rd.result);
      S = migrate(obj);
      saveSettings(S);
      A = buildSprites(S, uiImgs);
      loadHandImage(S.handImage);
      syncCanvasSize();
      syncPanelValues();
      restartGame();
      toast('已导入设置');
    } catch (err) {
      toast('导入失败：JSON 格式错误');
    }
  };
  rd.readAsText(f);
});
bindClick('btnReset', () => {
  S = { ...DEFS };
  saveSettings(S);
  A = buildSprites(S, uiImgs);
  loadHandImage(S.handImage);
  syncCanvasSize();
  syncPanelValues();
  restartGame();
  toast('已恢复默认设置');
});

// H5 编辑器预览机型绑定 + 试玩模式注入检测
bindEditorDevicePreview(() => S);

const playable = applyPlayableMode({
  applySettings: ps => {
    S = migrate({ version: SETTINGS_VERSION, settings: { ...S, ...ps } });
    A = buildSprites(S, uiImgs);
    syncCanvasSize();
    restartGame();
  },
  autoPlay: () => {
    if (!auto.running) autoSolve();
  },
  state: () => game.stateSignature(),
  isEnded: () => !!(game.G.won || game.G.lost),
  onResize: () => {
    syncCanvasSize();
  },
});

if (playable && playable.active) {
  hand.visible = false;
  handImg = null;
}

// ---------------- 主循环 ----------------
let lastFrameMs = performance.now();

function drawOnce(now) {
  const v = viewTransform();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = S.bgMid || '#efe7d7';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(v.ox, v.oy);
  ctx.scale(v.k, v.k);
  updateCursor();
  lastItems = renderFrame(ctx, game, A, S, hand, handImg, isPlayableNoHand(), uiImgs);
  ctx.restore();

  if (aeRec.isRecording()) {
    aeRec.sample(now, lastItems);
    updateAeButtons();
  }
  if (recorder && recInfoEl) {
    recInfoEl.textContent = `● 录制中 ${((performance.now() - recStartMs) / 1000).toFixed(1)}s`;
  }
}

function loop(now) {
  if (virtualTime == null) {
    const dt = Math.min(0.05, Math.max(0, (now - lastFrameMs) / 1000));
    lastFrameMs = now;
    if (hand.rippleT < 1) hand.rippleT = Math.min(1, hand.rippleT + dt * 2.8);
    game.step(dt);
    drawOnce(now);
  }
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
syncSheetIndexBounds();
setStatus(formatLevelStatus(levelDef));

// 暴露测试与外部调试接口（兼容核玩工具测试规范）
window.__game = {
  get S() { return S; },
  set: (k, v) => setSetting(k, v, false),
  get game() { return game; },
  get G() { return game.G; },
  get hand() { return hand; },
  get items() { return lastItems; },
  get isRecording() { return !!recorder; },
  view: viewTransform,
  autoSolve,
  restart: restartGame,
  migrate,
  aeRec,
  exportAE: doExportAE,
  export3D: doExport3D,
  exportH5: doExportH5,
  openBuilder: () => levelBuilder.open(levelDef),
  closeBuilder: () => levelBuilder.close(),
  builder: levelBuilder,
  get uiImgs() { return uiImgs; },
  get A() { return A; },
  stepVirtual: (dtSec, steps = 1) => {
    if (virtualTime == null) virtualTime = performance.now();
    for (let i = 0; i < steps; i++) {
      virtualTime += dtSec * 1000;
      if (hand.rippleT < 1) hand.rippleT = Math.min(1, hand.rippleT + dtSec * 2.8);
      game.step(dtSec);
      drawOnce(virtualTime);
    }
  },
  releaseVirtual: () => {
    virtualTime = null;
    lastFrameMs = performance.now();
  },
};
