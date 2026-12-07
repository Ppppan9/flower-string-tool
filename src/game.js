// Sort Streak 核心玩法与物理动效引擎（1× 正常自然节奏）
// 关键体验：
// 1. 精准任意单朵/子串抓取：点击或按住任意已翻开花朵 slot k，即精准抓取 [k .. 末尾]（不会强行拉上同色上方花朵！）
// 2. 丝滑实感拖拽：拖拽中顶部花紧跟手指、下方花带柔顺链式跟随；松手到合法列直接从当前拖拽坐标平滑落位（绝不闪回原列）；落到非法位置则丝滑弹回原位！
// 3. 柔性编织棉绳物理：每根绳子带二阶弹性曲线（中腹弯曲 bendX + 绳尾滞后摆动 tipX + 纵向弹性拉伸 stretchY），挂花/离花/拖拽拉扯都会引发真实的柔性波纹与回弹，绝不僵硬！
// 4. 完整放置与联动反馈动画：
//    - 落地花：弹性压扁回弹（squash & stretch）+ 纵向冲量下沉回弹 + 同色亲吻绽放脉冲 + 花瓣/星芒
//    - 目标列上方原有花朵：受落花重力冲击依次向上传递轻颤、下沉与微倾回弹（波浪联动）
//    - 源列残留花朵：失重瞬间轻弹上跳并随柔性绳微微回摆
// 5. 正常 1× 节奏 4 阶段盛开：多米诺波浪爆瓣 -> 脱离交错螺旋入盆 -> 小蝴蝶飞出 + 大花束盆跃起 + 赞美横幅 -> 滑入顶架

import { MAX_ROPE, COLORS } from './level.js';

export const DW = 720;
export const DH = 1280;

export const PRAISE_LIST = [
  { key: 'praise_0', text: 'Nice!',        grad: ['#68e4ff', '#1c8ef5'], stroke: '#ffffff', shadow: '#0d4f94', flower: 'sky' },
  { key: 'praise_1', text: 'Great!',       grad: ['#56c7ff', '#287bf5'], stroke: '#ffffff', shadow: '#12469c', flower: 'blue' },
  { key: 'praise_2', text: 'Excellent!',   grad: ['#8ad0ff', '#6c52ff'], stroke: '#ffffff', shadow: '#3a1f94', flower: 'purple' },
  { key: 'praise_3', text: 'Amazing!',     grad: ['#ff88d8', '#a13eff'], stroke: '#ffffff', shadow: '#54148f', flower: 'pink' },
  { key: 'praise_4', text: 'Incredible!',  grad: ['#ffbe68', '#ff5470'], stroke: '#ffffff', shadow: '#9c1c36', flower: 'orange' },
  { key: 'praise_5', text: 'Unstoppable!', grad: ['#ffe066', '#ff6b2b'], stroke: '#ffffff', shadow: '#9e3208', flower: 'yellow' },
  { key: 'praise_6', text: 'Legendary!',   grad: ['#fff282', '#f29518'], stroke: '#ffffff', shadow: '#8c4404', flower: 'yellow' },
  { key: 'praise_7', text: 'Legendary X2', grad: ['#fff494', '#ff7b3b'], stroke: '#ffffff', shadow: '#8f2c08', flower: 'orange' },
  { key: 'praise_8', text: 'Legendary X3', grad: ['#ffe88a', '#f24ca0'], stroke: '#ffffff', shadow: '#82144e', flower: 'pink' },
  { key: 'praise_9', text: 'Legendary X4', grad: ['#fff8a8', '#9a4dff'], stroke: '#ffffff', shadow: '#4c1494', flower: 'purple' },
];

export function easeOutCubic(t) { t = Math.max(0, Math.min(1, t)); return 1 - Math.pow(1 - t, 3); }
export function easeInOutCubic(t) { t = Math.max(0, Math.min(1, t)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
export function easeOutBack(t, s = 1.65) { t = Math.max(0, Math.min(1, t)); const u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u; }

export function computeLayout(colCount, maxRope = MAX_ROPE) {
  const n = Math.max(1, colCount);
  const rows = Math.max(3, Math.min(8, maxRope || MAX_ROPE));
  const rackY = 416;
  const potY = 374;
  const ropeTopY = 428;
  const flowerStep = rows >= 8 ? 64 : (rows === 7 ? 74 : (rows === 6 ? 86 : (rows <= 4 ? 114 : 102)));
  const firstFlowerY = rows >= 8 ? 480 : (rows === 7 ? 486 : (rows === 6 ? 492 : (rows <= 4 ? 512 : 502)));
  const ropeBottomY = rows >= 7 ? 996 : (rows === 6 ? 988 : 980);
  const marginX = n >= 7 ? 52 : (n === 6 ? 64 : 84);
  const span = DW - marginX * 2;
  const colStep = n > 1 ? Math.min(116, span / (n - 1)) : 0;
  const startX = DW / 2 - ((n - 1) * colStep) / 2;
  const colX = [];
  for (let i = 0; i < n; i++) colX.push(startX + i * colStep);
  const potScale = n >= 7 ? 0.87 : 1.0;
  const flowerR = rows >= 8 ? (n >= 7 ? 32 : 35) : (rows === 7 ? (n >= 7 ? 36 : 39) : (rows === 6 ? (n >= 7 ? 40 : 44) : (n >= 7 ? 45 : 50)));
  return {
    n, rows, rackY, potY, ropeTopY, ropeBottomY, firstFlowerY, flowerStep,
    colX, colStep, potScale, flowerR,
    slotY: i => firstFlowerY + i * flowerStep,
  };
}

// 计算柔性编织绳在归一化参数 u ∈ [0, 1] 处的实时坐标与切线倾角（风场与弹性已由物理弹簧统一积分！）
export function sampleRopePoint(pot, lay, u, idleTime = 0) {
  const baseLen = lay.ropeBottomY - lay.ropeTopY;
  const len = baseLen + (pot.stretchY || 0);
  const x0 = pot.x, y0 = lay.ropeTopY;
  const cx = pot.x + (pot.bendX || 0);
  const cy = y0 + len * 0.52;
  const x2 = pot.x + (pot.tipX || 0);
  const y2 = y0 + len;

  const inv = 1 - u;
  const x = inv * inv * x0 + 2 * inv * u * cx + u * u * x2;
  const y = inv * inv * y0 + 2 * inv * u * cy + u * u * y2;
  // 切线导数用于花朵随绳微微倾摆
  const dx = 2 * inv * (cx - x0) + 2 * u * (x2 - cx);
  const dy = 2 * inv * (cy - y0) + 2 * u * (y2 - cy);
  const tilt = Math.atan2(dx, Math.max(1, dy)); // 垂直向下为 0
  return { x, y, tilt: -tilt * 0.65, cx, cy, x2, y2 };
}

export function shelfSlotPos(idx, total) {
  const shelfX = 36;
  const shelfW = DW - 72;
  const shelfY = 264;
  const count = Math.max(1, total);
  const pad = 28;
  const step = count > 1 ? (shelfW - pad * 2) / (count - 1) : 0;
  const x = count > 1 ? shelfX + pad + idx * step : DW / 2;
  return { x, y: shelfY, scale: count > 10 ? 0.84 : 1.0 };
}

export function bottomButtonsRects() {
  const y = 1084;
  const size = 106;
  const gap = 38;
  const totalW = size * 4 + gap * 3;
  const x0 = (DW - totalW) / 2;
  return [
    { id: 'undo',    x: x0 + (size + gap) * 0, y, w: size, h: size },
    { id: 'hint',    x: x0 + (size + gap) * 1, y, w: size, h: size },
    { id: 'addPot',  x: x0 + (size + gap) * 2, y, w: size, h: size },
    { id: 'restart', x: x0 + (size + gap) * 3, y, w: size, h: size },
  ];
}

export function isLockedFlower(f) {
  return !!(f && (f.hidden || f.ice || f.frozen));
}

export function getBottomRun(pot) {
  const arr = pot.flowers;
  if (!arr.length) return { color: null, count: 0, startIdx: 0 };
  const last = arr[arr.length - 1];
  if (isLockedFlower(last)) return { color: null, count: 0, startIdx: arr.length };
  let count = 1;
  for (let i = arr.length - 2; i >= 0; i--) {
    if (!isLockedFlower(arr[i]) && arr[i].color === last.color) count++;
    else break;
  }
  return { color: last.color, count, startIdx: arr.length - count };
}

export function getFirstRevealedIdx(pot) {
  const arr = pot.flowers;
  let k = arr.length;
  for (let i = arr.length - 1; i >= 0; i--) {
    if (!isLockedFlower(arr[i])) k = i;
    else break;
  }
  return k;
}

// 精准判定从 fromIdx[explicitStart..end] 是否能落到 toIdx
export function resolveMoveStart(pots, fromIdx, toIdx, explicitStart = null, maxRope = MAX_ROPE) {
  if (fromIdx === toIdx) return -1;
  const src = pots[fromIdx], dst = pots[toIdx];
  if (!src || !dst || src.clearing || dst.clearing) return -1;
  if (!src.flowers.length) return -1;
  const free = maxRope - dst.flowers.length;
  if (free <= 0) return -1;

  const firstRev = getFirstRevealedIdx(src);
  if (firstRev >= src.flowers.length) return -1;

  const isValidStart = k => {
    if (k < firstRev || k >= src.flowers.length) return false;
    const count = src.flowers.length - k;
    if (count <= 0 || count > free) return false;
    if (dst.flowers.length === 0) return true;
    const dstBot = dst.flowers[dst.flowers.length - 1];
    return !dstBot.hidden && dstBot.color === src.flowers[k].color;
  };

  if (explicitStart != null) {
    if (isValidStart(explicitStart)) return explicitStart;
    // 若选中/拖拽的是纯同色花串且超出目标剩余空位（如 2 朵红花放进已有 4 朵红花的盆）：
    // 自动拆分移入能放下的底部 free 朵，绝不卡死或拒绝落位！
    if (explicitStart >= firstRev && explicitStart < src.flowers.length) {
      const c0 = src.flowers[explicitStart].color;
      let allSame = true;
      for (let i = explicitStart + 1; i < src.flowers.length; i++) {
        if (src.flowers[i].hidden || src.flowers[i].color !== c0) { allSame = false; break; }
      }
      if (allSame && (src.flowers.length - explicitStart) > free) {
        const kSplit = src.flowers.length - free;
        if (isValidStart(kSplit)) return kSplit;
      }
    }
    return -1;
  }

  // 自动寻段（供点击目标列或求解器使用）
  const run = getBottomRun(src);
  if (dst.flowers.length > 0) {
    const dstBot = dst.flowers[dst.flowers.length - 1];
    if (!dstBot.hidden && run.color === dstBot.color) {
      const take = Math.min(run.count, free);
      const k = src.flowers.length - take;
      if (isValidStart(k)) return k;
    }
    for (let k = firstRev; k < src.flowers.length; k++) {
      if (isValidStart(k)) return k;
    }
    return -1;
  }
  const take = Math.min(run.count, free);
  const k = src.flowers.length - take;
  return isValidStart(k) ? k : -1;
}

export function canMove(pots, fromIdx, toIdx, explicitStart = null, maxRope = MAX_ROPE) {
  const k = resolveMoveStart(pots, fromIdx, toIdx, explicitStart, maxRope);
  return k >= 0 ? (pots[fromIdx].flowers.length - k) : 0;
}

export function isPotSolved(pot, maxRope = MAX_ROPE) {
  if (!pot || pot.potColor === 'white' || pot.clearing) return false;
  const need = pot.targetCount || maxRope;
  if (pot.flowers.length !== need) return false;
  return pot.flowers.every(f => !f.hidden && !f.ice && !f.frozen && f.color === pot.potColor);
}

// ---------------- 逻辑求解器 ----------------
function cloneLogical(pots, queue) {
  return {
    pots: pots.map(p => ({
      potColor: p.potColor,
      targetCount: p.targetCount || 0,
      flowers: p.flowers.map(f => ({ color: f.color, hidden: !!f.hidden, ice: !!f.ice, frozen: !!f.frozen })),
    })),
    queue: queue.map(p => ({
      potColor: p.potColor,
      targetCount: p.targetCount || 0,
      flowers: p.flowers.map(f => ({ color: f.color, hidden: !!f.hidden, ice: !!f.ice, frozen: !!f.frozen })),
    })),
  };
}

function revealLogical(pot) {
  if (pot.flowers.length > 0) {
    const bot = pot.flowers[pot.flowers.length - 1];
    if (bot.hidden || bot.ice || bot.frozen) {
      bot.hidden = false;
      bot.ice = false;
      bot.frozen = false;
      return true;
    }
  }
  return false;
}

function meltOnClearLogical(pots) {
  let melted = 0;
  for (const p of pots) {
    for (let i = p.flowers.length - 1; i >= 0 && melted < 2; i--) {
      if (p.flowers[i].ice || p.flowers[i].frozen) {
        p.flowers[i].ice = false;
        p.flowers[i].frozen = false;
        melted++;
      }
    }
  }
}

function applyLogicalMove(st, from, to, startIdx, maxRope = MAX_ROPE) {
  const k = resolveMoveStart(st.pots, from, to, startIdx, maxRope);
  if (k < 0) return null;
  const next = cloneLogical(st.pots, st.queue);
  const dst = next.pots[to];
  if (dst.flowers.length > 0) {
    const prevBot = dst.flowers[dst.flowers.length - 1];
    if (prevBot.frozen || prevBot.ice) {
      prevBot.frozen = false;
      prevBot.ice = false;
    }
  }
  const moved = next.pots[from].flowers.splice(k);
  dst.flowers.push(...moved);
  const revealed = revealLogical(next.pots[from]);
  let cleared = 0;
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < next.pots.length; i++) {
      if (isPotSolved(next.pots[i], maxRope)) {
        next.pots.splice(i, 1);
        meltOnClearLogical(next.pots);
        if (next.queue.length > 0) {
          const np = next.queue.shift();
          revealLogical(np);
          next.pots.push(np);
        }
        cleared++;
        changed = true;
        break;
      }
    }
  }
  return { state: next, movedCount: moved.length, revealed, cleared };
}

function isLogicalWon(st) {
  if (st.queue.length > 0) return false;
  return st.pots.every(p => p.potColor === 'white' && p.flowers.length === 0);
}

function stateKey(st) {
  return st.pots.map(p => p.potColor[0] + ':' + p.flowers.map(f => (f.hidden ? '?' : f.color[0])).join('')).join('|') + '#' + st.queue.length;
}

function scoreState(st) {
  let score = -st.queue.length * 650;
  let coloredPots = 0;
  let emptyRopes = 0;
  const activePotColors = new Set(st.pots.filter(p => p.potColor !== 'white').map(p => p.potColor));

  for (const p of st.pots) {
    if (p.potColor !== 'white') coloredPots++;
    if (p.flowers.length === 0) {
      emptyRopes++;
      score += (p.potColor === 'white' ? 58 : 75);
      continue;
    }
    let topMatch = 0;
    for (let i = 0; i < p.flowers.length; i++) {
      if (!p.flowers[i].hidden && p.flowers[i].color === p.potColor) topMatch++;
      else break;
    }
    score += topMatch * topMatch * 38;

    let transitions = 0;
    let hiddenCount = 0;
    let maxRun = 1, curRun = 1;
    for (let i = 0; i < p.flowers.length; i++) {
      if (p.flowers[i].hidden) hiddenCount++;
      if (i > 0) {
        if (!p.flowers[i].hidden && !p.flowers[i - 1].hidden && p.flowers[i].color === p.flowers[i - 1].color) {
          curRun++;
          if (curRun > maxRun) maxRun = curRun;
        } else {
          transitions++;
          curRun = 1;
        }
      }
    }
    score -= transitions * 44;
    score -= hiddenCount * 32;
    score += maxRun * maxRun * 14;

    if (transitions === 0 && hiddenCount === 0) {
      const col = p.flowers[0].color;
      const mult = p.potColor === col ? 42 : (activePotColors.has(col) ? 24 : 12);
      score += p.flowers.length * p.flowers.length * mult;
    }
  }
  score -= coloredPots * 540;
  if (emptyRopes === 0) score -= 80;
  return score;
}

function enumerateMoves(P, maxRope = MAX_ROPE) {
  const moves = [];
  for (let i = 0; i < P.length; i++) {
    const src = P[i];
    if (!src.flowers.length) continue;
    const firstRev = getFirstRevealedIdx(src);
    if (firstRev >= src.flowers.length) continue;

    const startPoints = [];
    for (let k = firstRev; k < src.flowers.length; k++) {
      if (k === firstRev || src.flowers[k].color !== src.flowers[k - 1].color) {
        startPoints.push(k);
      }
    }
    const run = getBottomRun(src);

    for (let j = 0; j < P.length; j++) {
      if (i === j) continue;
      const dst = P[j];
      const free = maxRope - dst.flowers.length;
      if (free <= 0) continue;

      if (dst.flowers.length === 0) {
        for (const k of startPoints) {
          const cnt = src.flowers.length - k;
          if (cnt > free) continue;
          if (k === 0 && run.count === src.flowers.length) {
            if (src.potColor === run.color) continue;
            if (src.potColor === 'white' && dst.potColor !== run.color) continue;
            if (src.potColor !== 'white' && dst.potColor !== 'white' && dst.potColor !== run.color) continue;
          }
          if (k === 0 && src.potColor === 'white' && dst.potColor === 'white') continue;
          moves.push({ from: i, to: j, startIdx: k });
        }
      } else {
        const dstBot = dst.flowers[dst.flowers.length - 1];
        if (dstBot.hidden) continue;
        if (run.color === dstBot.color) {
          const take = Math.min(run.count, free);
          const k = src.flowers.length - take;
          moves.push({ from: i, to: j, startIdx: k });
        }
        for (const k of startPoints) {
          if (k >= run.startIdx) continue;
          if (src.flowers[k].color === dstBot.color && src.flowers.length - k <= free) {
            moves.push({ from: i, to: j, startIdx: k });
          }
        }
      }
    }
  }
  return moves;
}

export function findBestMove(pots, queue, recentMoves = [], opts = {}) {
  const maxNodes = opts.maxNodes || 1200;
  const maxDepth = opts.maxDepth || 7;
  const maxRope = opts.maxRope || MAX_ROPE;
  const visitedHistory = opts.visitedHistory || null;
  const root = cloneLogical(pots, queue);
  root.pots.forEach(revealLogical);

  for (const m of enumerateMoves(root.pots, maxRope)) {
    const res = applyLogicalMove(root, m.from, m.to, m.startIdx, maxRope);
    if (res && res.cleared > 0) return { ...m, reason: 'clear' };
  }

  const visited = new Set([stateKey(root)]);
  const recentSet = new Set(recentMoves.slice(-6).map(m => `${m.to}->${m.from}`));
  let frontier = [{ st: root, firstMove: null, score: scoreState(root), depth: 0, clearedAny: false }];
  let bestTerminal = null;
  let bestClear = null;
  let bestCandidate = null;
  let expanded = 0;

  for (let d = 0; d < maxDepth && frontier.length > 0 && expanded < maxNodes; d++) {
    const nextFrontier = [];
    for (const node of frontier) {
      if (expanded >= maxNodes) break;
      for (const m of enumerateMoves(node.st.pots, maxRope)) {
        const res = applyLogicalMove(node.st, m.from, m.to, m.startIdx, maxRope);
        if (!res) continue;
        expanded++;
        const key = stateKey(res.state);
        if (visited.has(key)) continue;
        visited.add(key);

        const first = node.firstMove || m;
        const hitOld = d === 0 && visitedHistory && visitedHistory.has(key);
        let sc = scoreState(res.state) + res.cleared * 950 + (res.revealed ? 120 : 0) - d * 16;
        if (hitOld) sc -= 850;
        if (d === 0 && recentSet.has(`${m.from}->${m.to}`)) sc -= 350;

        const clearedAny = node.clearedAny || res.cleared > 0;
        const cand = { st: res.state, firstMove: first, score: sc, depth: d + 1, clearedAny };
        if (isLogicalWon(res.state)) {
          if (!bestTerminal || cand.depth < bestTerminal.depth) bestTerminal = cand;
        }
        if (clearedAny && !hitOld) {
          if (!bestClear || cand.depth < bestClear.depth || (cand.depth === bestClear.depth && cand.score > bestClear.score)) {
            bestClear = cand;
          }
        }
        if (!bestCandidate || cand.score > bestCandidate.score) bestCandidate = cand;
        nextFrontier.push(cand);
      }
    }
    if (bestTerminal) return { ...bestTerminal.firstMove, reason: 'win-path' };
    if (bestClear && d >= 1) return { ...bestClear.firstMove, reason: 'clear-path' };
    nextFrontier.sort((a, b) => b.score - a.score);
    frontier = nextFrontier.slice(0, 34);
  }

  if (bestClear) return { ...bestClear.firstMove, reason: 'clear-path' };
  if (bestCandidate && bestCandidate.firstMove) {
    const m = bestCandidate.firstMove;
    const testRes = applyLogicalMove(root, m.from, m.to, m.startIdx, maxRope);
    if (testRes && visitedHistory && visitedHistory.has(stateKey(testRes.state))) {
      for (const alt of enumerateMoves(root.pots, maxRope)) {
        const r2 = applyLogicalMove(root, alt.from, alt.to, alt.startIdx, maxRope);
        if (r2 && !visitedHistory.has(stateKey(r2.state))) return { ...alt, reason: 'explore' };
      }
      return null;
    }
    return { ...m, reason: 'search' };
  }
  return null;
}

// ---------------- 完整游戏运行状态 ----------------
export function createGame(levelDef, S, sfx) {
  let uidCounter = 1;
  const nextUid = prefix => `${prefix}_${uidCounter++}`;
  const maxRope = Math.max(3, Math.min(8, levelDef.maxRope || MAX_ROPE));

  const makeLiveFlower = f => ({
    uid: nextUid('flw'),
    color: f.color,
    hidden: !!f.hidden,
    ice: !!f.ice,
    frozen: !!f.frozen,
    inFlight: false,
    // 放置与联动物理反馈
    landT: 0,         // 落花压扁回弹（squash & stretch + 冲量下沉）
    jostleT: 0,       // 相邻花朵受牵引/失重联动的弹跳波纹
    jostleDelay: 0,   // 逐朵错峰传播延迟
    jostleDir: 1,     // +1 = 向下受拉（目标列上方花），-1 = 向上失重轻弹（源列残留花）
    jostleAmp: 1,
    matchPulseT: 0,   // 同色亲吻绽放
    revealT: 0,       // 盲盒翻开 / 破冰融化弹出
  });

  const makeLivePot = (p, x, fromRight = false, phaseIdx = 0) => {
    const closeSway = S.rackCloseSway ?? 1;
    return {
      uid: nextUid('pot'),
      potColor: p.potColor,
      targetCount: p.targetCount || maxRope,
      flowers: p.flowers.map(makeLiveFlower),
      x,
      targetX: x,
      slideFromX: fromRight ? DW + 110 : x,
      slideT: fromRight ? 0 : 1,
      clearing: false,
      squashT: 0,
      capsuleFlashT: 0,
      // 柔性编织绳物理状态（中腹柔弯 + 尾端滞后摆动 + 纵向弹性拉伸）
      phaseSeed: phaseIdx * 1.15,
      bendX: fromRight ? 22 * closeSway : 0,
      bendVx: fromRight ? 60 * closeSway : 0,
      tipX: fromRight ? 36 * closeSway : 0,
      tipVx: fromRight ? 95 * closeSway : 0,
      stretchY: 0,
      stretchVy: 0,
    };
  };

  const layout0 = computeLayout(levelDef.initialPots.length, maxRope);
  const pots = levelDef.initialPots.map((p, i) => makeLivePot(p, layout0.colX[i], false, i));
  for (const p of pots) {
    if (p.flowers.length > 0 && p.flowers[p.flowers.length - 1].hidden) {
      p.flowers[p.flowers.length - 1].hidden = false;
    }
  }
  // 1× 原版开局同步斜向扫入摆绳（可由 S.introSwing 实时配置扫入幅度！）
  const introAmp = S.introSwing ?? 26;
  if (introAmp > 0) {
    const introRatio = introAmp / 26;
    pots.forEach((p, idx) => {
      const waveOffset = idx * 1.6 * introRatio;
      p.bendX = -introAmp - waveOffset * 0.4;
      p.tipX = -(introAmp * 1.68) - waveOffset * 0.8;
      p.bendVx = 85 * introRatio;
      p.tipVx = 135 * introRatio;
    });
  }

  const queue = levelDef.queuePots.map(p => ({
    potColor: p.potColor,
    targetCount: p.targetCount || maxRope,
    flowers: p.flowers.map(f => ({ color: f.color, hidden: !!f.hidden, ice: !!f.ice, frozen: !!f.frozen })),
  }));

  const completedColors = (levelDef.preCompleted || []).slice();
  const G = {
    level: levelDef,
    maxRope,
    pots,
    queue,
    completedColors,
    totalTargetPots: levelDef.totalTargetPots,
    selectedCol: -1,
    selectedStartIdx: -1,
    drag: null, // { fromCol, startIdx, x, y, startX, startY, offsetX, offsetY, moved, hoverCol, validHover, chainPts: [{x,y}] }
    hintMove: null,
    undoLeft: 3,
    extraPotUsed: false,
    history: [],
    recentMoves: [],
    visitedStates: new Set(),
    movesCount: 0,
    coins: levelDef.initialCoins ?? 410,
    displayCoins: levelDef.initialCoins ?? 410,
    comboCount: 0,
    lastClearAt: -10,
    iqProgress: completedColors.length / Math.max(1, levelDef.totalTargetPots),
    iqTarget: completedColors.length / Math.max(1, levelDef.totalTargetPots),

    time: 0,
    playElapsed: 0,
    won: false,
    winAt: -1,
    lost: false,
    loseAt: -1,

    flyingFlowers: [],
    returningFlowers: [], // 非法拖拽松手后，花朵丝滑弹回原位！
    bloomingPots: [],
    butterflies: [],
    praises: [],
    petals: [],
    sunbeams: [],
    flyingCoins: [],
    btnPress: {},
    capacityToast: null, // { text: '这根绳放不下这么多花。', t: 0, dur: 1.55 }

    streakIntro: levelDef.showStreakIntro
      ? { active: true, t: 0, dur: 2.1, count: levelDef.streakCount || 6 }
      : { active: false, t: 0, dur: 0, count: levelDef.streakCount || 6 },

    victoryAnim: { active: false, t: 0, potDrops: [] },
  };

  function getLayout() {
    return computeLayout(G.pots.length, G.maxRope);
  }

  function showCapacityToast(msg = '这根绳放不下这么多花。') {
    G.capacityToast = { text: msg, t: 0, dur: 1.55 };
  }

  function checkCapacityFailure(fromIdx, toIdx, explicitStart) {
    if (fromIdx === toIdx) return false;
    const src = G.pots[fromIdx], dst = G.pots[toIdx];
    if (!src || !dst || src.clearing || dst.clearing || !src.flowers.length) return false;
    const free = G.maxRope - dst.flowers.length;
    const firstRev = getFirstRevealedIdx(src);
    const k = explicitStart != null ? explicitStart : getBottomRun(src).startIdx;
    if (k < firstRev || k >= src.flowers.length) return false;
    const count = src.flowers.length - k;
    const colorMatches = dst.flowers.length === 0 || (!dst.flowers[dst.flowers.length - 1].hidden && dst.flowers[dst.flowers.length - 1].color === src.flowers[k].color);
    return colorMatches && count > free;
  }

  // 给某根柔性绳施加柔和外力冲量（拉扯、落花重力、滑入惯性 — 实时受 S.ropeImpulse / S.ropeStretch 调节）
  function impulseRope(pot, lateralV = 0, verticalV = 0, ignoreImpulseScale = false) {
    if (!pot) return;
    const lat = ignoreImpulseScale ? lateralV : lateralV * (S.ropeImpulse ?? 1);
    const ver = verticalV * (S.ropeStretch ?? 1);
    pot.bendVx = Math.max(-280, Math.min(280, pot.bendVx + lat));
    pot.tipVx = Math.max(-360, Math.min(360, pot.tipVx + lat * 1.25));
    pot.stretchVy = Math.max(-260, Math.min(260, pot.stretchVy + ver));
  }

  // 给某列其他花朵施加联动波纹（落花冲击向下传 / 离花失重向上弹）
  function triggerNeighborJostle(pot, maxSlotExclusive, dir = 1, amp = 1) {
    if (!pot) return;
    for (let i = maxSlotExclusive - 1; i >= 0; i--) {
      const f = pot.flowers[i];
      if (!f || f.inFlight) continue;
      const dist = (maxSlotExclusive - 1) - i;
      f.jostleDelay = dist * 0.042;
      f.jostleT = 0.001;
      f.jostleDir = dir;
      f.jostleAmp = amp * Math.pow(0.82, dist);
    }
  }

  function recalcTargets(smooth = true) {
    const lay = getLayout();
    const closeSway = S.rackCloseSway ?? 1;
    G.pots.forEach((p, idx) => {
      const tx = lay.colX[idx];
      if (!smooth) {
        p.x = tx;
        p.targetX = tx;
        p.slideT = 1;
      } else if (Math.abs(p.targetX - tx) > 0.5) {
        p.slideFromX = p.x;
        p.targetX = tx;
        p.slideT = 0;
        const dir = tx < p.x ? 1 : -1;
        impulseRope(p, dir * 75 * closeSway, 0, true);
      }
    });
  }

  function spawnPetalBurst(x, y, color, count = 10, speed = 1, kind = 'petal') {
    const n = Math.max(1, Math.round(count * (S.petalDensity ?? 1)));
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.45;
      const spd = (85 + Math.random() * 145) * speed;
      G.petals.push({
        uid: nextUid('ptl'),
        kind,
        color,
        x: x + Math.cos(ang) * 8,
        y: y + Math.sin(ang) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 16,
        rot: ang,
        vrot: (Math.random() - 0.5) * 6,
        size: kind === 'starburst' ? (16 + Math.random() * 8) : (10 + Math.random() * 9),
        t: 0,
        life: kind === 'starburst' ? 0.46 : (0.56 + Math.random() * 0.34),
      });
    }
  }

  function spawnSparkles(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 55 + Math.random() * 115;
      G.petals.push({
        uid: nextUid('spk'),
        kind: 'sparkle',
        color: i % 2 === 0 ? '#fff6b0' : (COLORS[color]?.petalLight || '#ffffff'),
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 18,
        rot: Math.random() * Math.PI,
        vrot: 4,
        size: 8 + Math.random() * 8,
        t: 0,
        life: 0.52 + Math.random() * 0.3,
      });
    }
  }

  function spawnVictoryConfetti() {
    const confettiColors = ['#ff59a1', '#ffc81c', '#42beff', '#3cc947', '#a144ff', '#ff7d16', '#ee2d24', '#ffffff'];
    for (let i = 0; i < 65; i++) {
      G.petals.push({
        uid: nextUid('cnf'),
        kind: 'confetti',
        color: confettiColors[i % confettiColors.length],
        x: Math.random() * DW,
        y: -40 - Math.random() * 480,
        vx: (Math.random() - 0.5) * 80,
        vy: 120 + Math.random() * 165,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6.5,
        size: 8 + Math.random() * 7,
        t: 0,
        life: 3.6 + Math.random() * 2.5,
      });
    }
  }

  function spawnIceShards(x, y, isSunMelt = false) {
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.35;
      const spd = 95 + Math.random() * 145;
      G.petals.push({
        uid: nextUid('ice'),
        kind: 'iceShard',
        color: i % 2 === 0 ? '#d8f6ff' : '#7ae2ff',
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        rot: ang,
        vrot: (Math.random() - 0.5) * 10,
        size: 9 + Math.random() * 7,
        t: 0,
        life: 0.52 + Math.random() * 0.25,
      });
    }
    if (isSunMelt) {
      G.sunbeams.push({ uid: nextUid('sun'), x, y, t: 0, dur: 0.58 });
    }
  }

  function thawFlower(pot, slotIdx, isSunMelt = false) {
    const f = pot && pot.flowers[slotIdx];
    if (!f || (!f.ice && !f.frozen)) return false;
    const wasIce = !!f.ice;
    f.ice = false;
    f.frozen = false;
    f.revealT = 0.001;
    const lay = getLayout();
    const y = lay.slotY(slotIdx);
    spawnIceShards(pot.x, y, isSunMelt || wasIce);
    spawnSparkles(pot.x, y, f.color, 6);
    impulseRope(pot, (Math.random() > 0.5 ? 1 : -1) * 35, 22);
    if (sfx) sfx.play('reveal', S);
    return true;
  }

  function meltBoardIceOnClear() {
    let melted = 0;
    for (const p of G.pots) {
      if (p.clearing) continue;
      for (let i = p.flowers.length - 1; i >= 0 && melted < 2; i--) {
        if (p.flowers[i].ice || p.flowers[i].frozen) {
          thawFlower(p, i, p.flowers[i].ice);
          melted++;
        }
      }
    }
    return melted;
  }

  function saveUndoSnapshot() {
    // 关键守恒：若某花盆正处于 sprout/fly 阶段（已从架上移除并弹出队首，但尚未落入顶部架计数），
    // 必须将其计入快照的 completedColors，否则玩家在盛开飞升的 ~1 秒窗口内走下一步后再点撤回，
    // 该盆会同时从架上、队列、盛开列表与完成架中彻底消失，导致少计 1 盆（如 11/12）而无法通关结算！
    const snapCompleted = G.completedColors.slice();
    for (const bp of G.bloomingPots) {
      if (bp.removedFromRack) snapCompleted.push(bp.potColor);
    }
    G.history.push({
      pots: G.pots.map(p => ({
        potColor: p.potColor,
        targetCount: p.targetCount,
        flowers: p.flowers.map(f => ({ color: f.color, hidden: f.hidden, ice: f.ice, frozen: f.frozen })),
      })),
      queue: G.queue.map(p => ({
        potColor: p.potColor,
        targetCount: p.targetCount,
        flowers: p.flowers.map(f => ({ color: f.color, hidden: f.hidden, ice: f.ice, frozen: f.frozen })),
      })),
      completedColors: snapCompleted,
      movesCount: G.movesCount,
      coins: G.coins,
    });
    if (G.history.length > 30) G.history.shift();
  }

  // 正常 1× 舒缓爽快的 4 阶段盛开动效：
  // 1) pulse：赞美横幅立即弹出 + 花朵多米诺轻胀爆瓣
  // 2) converge：花朵左右错位交错汇聚入花盆（带柔光丝带），绳索顺滑缩回花盆
  // 3) sprout：花盆留在架上，绿叶与满盆鲜花从盆口可视地“生长绽放”出来 + 蝴蝶飞出 + 连击小彩虹，同时其余盆左移新盆滑入
  // 4) fly：已长出鲜花的满盆优雅弧线飞入顶部收集架
  function checkAndTriggerClears() {
    const lay = getLayout();
    for (let idx = 0; idx < G.pots.length; idx++) {
      const pot = G.pots[idx];
      if (!isPotSolved(pot, G.maxRope)) continue;
      const incoming = G.flyingFlowers.some(ff => ff.destPotUid === pot.uid && !ff.arrived);
      if (incoming) continue;

      pot.clearing = true;
      if (G.selectedCol === idx) { G.selectedCol = -1; G.selectedStartIdx = -1; }

      const shelfIdx = G.completedColors.length + G.bloomingPots.length;
      const shelfTarget = shelfSlotPos(Math.min(G.totalTargetPots - 1, shelfIdx), G.totalTargetPots);
      const potFlowers = pot.flowers.map((f, si) => ({
        uid: f.uid,
        color: f.color,
        y0: lay.slotY(si),
        slot: si,
      }));

      if (G.time - G.lastClearAt < 7.0) G.comboCount++;
      else G.comboCount = 1;
      G.lastClearAt = G.time;

      const praiseDef = PRAISE_LIST[Math.min(PRAISE_LIST.length - 1, Math.max(0, G.comboCount - 1))];
      const pulseDur = 0.46;                           // 1× 多米诺波浪微胀
      const convergeDur = (S.bloomZipMs ?? 480) / 1000; // 错位汇聚入盆
      const sproutDur = (S.bloomPopMs ?? 420) / 1000;   // 花盆口长出绿叶鲜花 + 蝴蝶 + 彩虹
      const flyDur = (S.bloomFlyMs ?? 580) / 1000;      // 柔和弧线向上收集进顶架

      // 1× 原版在满盆瞬间立即在木架上方弹出赞美横幅
      G.praises.push({
        uid: nextUid('prs'),
        ...praiseDef,
        x: DW / 2,
        y: 344,
        t: 0,
        dur: 1.35,
      });

      G.bloomingPots.push({
        uid: nextUid('blm'),
        potUid: pot.uid,
        potColor: pot.potColor,
        phase: 'pulse',
        x0: pot.x,
        y0: lay.potY,
        x1: shelfTarget.x,
        y1: shelfTarget.y,
        targetScale: shelfTarget.scale,
        shelfIdx,
        t: 0,
        pulseDur,
        convergeDur,
        sproutDur,
        flyDur,
        showRainbow: G.comboCount >= 3,
        flowers: potFlowers.map(f => ({ ...f, popped: false })),
        praiseDef,
        removedFromRack: false,
      });

      if (sfx) sfx.play('bloom', S, { combo: G.comboCount });
      if (meltBoardIceOnClear() > 0) idx = -1;
    }
  }

  function finishPotRemoval(potUid) {
    const idx = G.pots.findIndex(p => p.uid === potUid);
    if (idx < 0) return;
    G.pots.splice(idx, 1);
    if (G.selectedCol === idx) { G.selectedCol = -1; G.selectedStartIdx = -1; }
    else if (G.selectedCol > idx) G.selectedCol--;
    if (G.drag) {
      if (G.drag.fromCol === idx) G.drag = null;
      else if (G.drag.fromCol > idx) G.drag.fromCol--;
    }

    if (G.queue.length > 0) {
      const nextDef = G.queue.shift();
      const np = makeLivePot(nextDef, DW + 100, true, G.pots.length);
      if (np.flowers.length > 0 && np.flowers[np.flowers.length - 1].hidden) {
        np.flowers[np.flowers.length - 1].hidden = false;
      }
      G.pots.push(np);
    }
    recalcTargets(true);
    checkAndTriggerClears();
  }

  function revealBottomIfNeeded(pot) {
    if (!pot || !pot.flowers.length) return false;
    const idx = pot.flowers.length - 1;
    const bot = pot.flowers[idx];
    if (bot.hidden) {
      bot.hidden = false;
      bot.revealT = 0.001;
      const lay = getLayout();
      const y = lay.slotY(idx);
      spawnPetalBurst(pot.x, y, bot.color, 11, 1.0, 'starburst');
      spawnPetalBurst(pot.x, y, bot.color, 6, 0.8, 'petal');
      spawnSparkles(pot.x, y, bot.color, 6);
      impulseRope(pot, (Math.random() > 0.5 ? 1 : -1) * 40, 28);
      if (sfx) sfx.play('reveal', S);
      return true;
    }
    if (bot.ice || bot.frozen) {
      return thawFlower(pot, idx, bot.ice);
    }
    return false;
  }

  // 执行子串移动（支持可选 fromCoords：拖拽松手时直接从当前悬浮坐标落位，零闪回！）
  function moveCol(fromIdx, toIdx, explicitStart = null, fromCoords = null) {
    if (G.won || G.lost) return false;
    const startIdx = resolveMoveStart(G.pots, fromIdx, toIdx, explicitStart, G.maxRope);
    if (startIdx < 0) return false;

    saveUndoSnapshot();
    const lay = getLayout();
    const src = G.pots[fromIdx];
    const dst = G.pots[toIdx];
    const startDstLen = dst.flowers.length;
    const moving = src.flowers.splice(startIdx);

    const isFromDrag = !!(fromCoords && fromCoords.length === moving.length);
    const flyDur = isFromDrag
      ? Math.max(0.14, ((S.flyDurMs ?? 320) * 0.58) / 1000) // 拖拽松手落位利落自然
      : Math.max(0.18, (S.flyDurMs ?? 320) / 1000);         // 点击飞花舒缓清晰 1×
    const stagger = isFromDrag ? 0.022 : Math.max(0, (S.flyStaggerMs ?? 52) / 1000);
    const arcH = isFromDrag ? 18 : (S.flyArc ?? 55);

    moving.forEach((flw, k) => {
      const srcSlot = startIdx + k;
      const dstSlot = startDstLen + k;
      flw.inFlight = true;
      dst.flowers.push(flw);

      const x0 = isFromDrag ? fromCoords[k].x : src.x;
      const y0 = isFromDrag ? fromCoords[k].y : lay.slotY(srcSlot);
      const x1 = dst.x;
      const y1 = lay.slotY(dstSlot);
      const midX = (x0 + x1) / 2;
      const midY = Math.min(y0, y1) - arcH;

      G.flyingFlowers.push({
        uid: flw.uid,
        flowerRef: flw,
        color: flw.color,
        x0, y0, x1, y1, cx: midX, cy: midY,
        t: -k * stagger,
        dur: flyDur,
        destPotUid: dst.uid,
        destSlot: dstSlot,
        fromDir: x1 >= x0 ? 1 : -1,
        started: false,
        arrived: false,
      });
    });

    // 源列柔性绳失重回弹 + 源列残留花朵轻弹上跳联动！
    const dir = dst.x >= src.x ? 1 : -1;
    impulseRope(src, -dir * (52 + moving.length * 14), -(55 + moving.length * 16));
    triggerNeighborJostle(src, src.flowers.length, -1, 0.85);

    dst.capsuleFlashT = 0.001;
    G.movesCount++;
    G.selectedCol = -1;
    G.selectedStartIdx = -1;
    G.hintMove = null;
    G.recentMoves.push({ from: fromIdx, to: toIdx, startIdx });
    if (G.recentMoves.length > 16) G.recentMoves.shift();
    G.visitedStates.add(stateKey({ pots: G.pots, queue: G.queue }));

    if (sfx) sfx.play('move', S, { count: moving.length });
    revealBottomIfNeeded(src);
    return true;
  }

  // 点击某列（精准选中点击的 slotIdx 及以下所有花朵，绝不强行向上拉同色！）
  function clickColumn(colIdx, clickedSlotIdx = null) {
    if (G.won || G.lost) return { action: 'none' };
    if (colIdx < 0 || colIdx >= G.pots.length) return { action: 'none' };
    const pot = G.pots[colIdx];
    if (pot.clearing) return { action: 'none' };
    if (G.streakIntro.active) G.streakIntro.active = false;

    const pickExactSlot = p => {
      const firstRev = getFirstRevealedIdx(p);
      if (clickedSlotIdx != null && clickedSlotIdx >= firstRev && clickedSlotIdx < p.flowers.length) {
        return clickedSlotIdx; // 严格尊重玩家点中的具体那一朵及以下！
      }
      return getBottomRun(p).startIdx;
    };

    if (G.selectedCol === -1) {
      if (pot.flowers.length === 0) {
        if (sfx) sfx.play('error', S);
        return { action: 'empty' };
      }
      // 若最底部是暴露的冰块/冻结花，点击直接阳光融冰解冻！
      const botIdx = pot.flowers.length - 1;
      if (pot.flowers[botIdx].ice || pot.flowers[botIdx].frozen) {
        thawFlower(pot, botIdx, pot.flowers[botIdx].ice);
        checkAndTriggerClears();
        return { action: 'thaw', col: colIdx };
      }
      const startIdx = pickExactSlot(pot);
      G.selectedCol = colIdx;
      G.selectedStartIdx = startIdx;
      impulseRope(pot, (Math.random() > 0.5 ? 1 : -1) * 32, 18);
      if (sfx) sfx.play('select', S);
      return { action: 'select', col: colIdx, startIdx };
    }

    if (G.selectedCol === colIdx) {
      const exact = pickExactSlot(pot);
      if (clickedSlotIdx != null && exact !== G.selectedStartIdx) {
        G.selectedStartIdx = exact;
        impulseRope(pot, 26, 14);
        if (sfx) sfx.play('select', S);
        return { action: 'select', col: colIdx, startIdx: exact };
      }
      G.selectedCol = -1;
      G.selectedStartIdx = -1;
      if (sfx) sfx.play('select', S);
      return { action: 'deselect', col: colIdx };
    }

    // 尝试将精准选中的子串移动到目标列
    const from = G.selectedCol;
    const explicit = G.selectedStartIdx >= 0 ? G.selectedStartIdx : null;
    if (resolveMoveStart(G.pots, from, colIdx, explicit, G.maxRope) >= 0) {
      moveCol(from, colIdx, explicit);
      return { action: 'move', from, to: colIdx };
    }
    if (checkCapacityFailure(from, colIdx, explicit)) {
      showCapacityToast();
      impulseRope(pot, 28, 22);
      if (sfx) sfx.play('error', S);
      G.selectedCol = -1;
      G.selectedStartIdx = -1;
      return { action: 'capacity' };
    }

    // 若所选子串放不下，切选点击的新列
    if (pot.flowers.length > 0) {
      const startIdx = pickExactSlot(pot);
      G.selectedCol = colIdx;
      G.selectedStartIdx = startIdx;
      impulseRope(pot, 28, 16);
      if (sfx) sfx.play('select', S);
      return { action: 'select', col: colIdx, startIdx };
    }

    G.selectedCol = -1;
    G.selectedStartIdx = -1;
    if (sfx) sfx.play('error', S);
    return { action: 'invalid' };
  }

  // 精准拖拽任意已翻开花 slotIdx 及以下花朵（不强制合拢上方同色！）
  function startDrag(colIdx, slotIdx, x, y) {
    if (G.won || G.lost) return false;
    const pot = G.pots[colIdx];
    if (!pot || pot.clearing || !pot.flowers.length) return false;
    const firstRev = getFirstRevealedIdx(pot);
    if (firstRev >= pot.flowers.length) return false;

    // 关键修复：严格按抓取的 slotIdx（及其下方所有花）拖动！
    const k = (slotIdx != null && slotIdx >= firstRev && slotIdx < pot.flowers.length)
      ? slotIdx
      : (pot.flowers.length - 1);

    const lay = getLayout();
    const baseLen = lay.ropeBottomY - lay.ropeTopY;
    const chainPts = [];
    for (let i = k; i < pot.flowers.length; i++) {
      const u = (lay.slotY(i) - lay.ropeTopY) / baseLen;
      const pt = sampleRopePoint(pot, lay, u, G.time);
      chainPts.push({ x: pt.x, y: pt.y });
    }
    const anchorX = chainPts[0].x;
    const anchorY = chainPts[0].y;

    G.drag = {
      fromCol: colIdx,
      startIdx: k,
      x, y,
      startX: x, startY: y,
      grabDx: anchorX - x,
      grabDy: anchorY - y,
      moved: false,
      hoverCol: colIdx,
      validHover: false,
      chainPts,
    };
    return true;
  }

  function updateDrag(x, y) {
    if (!G.drag) return;
    const d = G.drag;
    d.x = x;
    d.y = y;
    if (!d.moved && Math.hypot(x - d.startX, y - d.startY) > 10) {
      d.moved = true;
      G.selectedCol = d.fromCol;
      G.selectedStartIdx = d.startIdx;
      const srcPot = G.pots[d.fromCol];
      if (srcPot) {
        // 扯离绳子时给源绳和残留花轻微回弹反馈！
        impulseRope(srcPot, (x < srcPot.x ? -1 : 1) * 45, -38);
        triggerNeighborJostle(srcPot, d.startIdx, -1, 0.65);
      }
      if (sfx) sfx.play('select', S);
    }
    if (d.moved) {
      const lay = getLayout();
      const headX = x + d.grabDx;
      let best = -1, bestD = (lay.colStep || 120) * 0.58;
      for (let i = 0; i < G.pots.length; i++) {
        const dist = Math.abs(headX - G.pots[i].x);
        if (dist < bestD) { bestD = dist; best = i; }
      }
      d.hoverCol = best;
      d.validHover = best >= 0 && best !== d.fromCol && resolveMoveStart(G.pots, d.fromCol, best, d.startIdx, G.maxRope) >= 0;
    }
  }

  function endDrag() {
    if (!G.drag) return false;
    const d = G.drag;
    G.drag = null;
    if (!d.moved) {
      clickColumn(d.fromCol, d.startIdx);
      return true;
    }
    if (d.validHover && d.hoverCol >= 0) {
      const resolvedK = resolveMoveStart(G.pots, d.fromCol, d.hoverCol, d.startIdx, G.maxRope);
      if (resolvedK >= 0) {
        const splitOffset = Math.max(0, resolvedK - d.startIdx);
        // 若发生纯同色自动拆分（例如拖了 2 朵红花放到只剩 1 个空位的 4 红花盆）：
        // 多出来的上方花丝滑弹回原列，下方能放进空位的花直接从当前拖拽坐标落入目标列！
        if (splitOffset > 0) {
          const srcPot = G.pots[d.fromCol];
          const lay = getLayout();
          for (let k = 0; k < splitOffset; k++) {
            const flw = srcPot.flowers[d.startIdx + k];
            if (!flw) continue;
            flw.inFlight = true;
            const pt = d.chainPts[k] || { x: d.x, y: d.y + k * 90 };
            G.returningFlowers.push({
              uid: flw.uid,
              flowerRef: flw,
              potUid: srcPot.uid,
              color: flw.color,
              x0: pt.x,
              y0: pt.y,
              x1: srcPot.x,
              y1: lay.slotY(d.startIdx + k),
              t: -k * 0.02,
              dur: 0.22,
            });
          }
        }
        const moveCoords = d.chainPts.slice(splitOffset).map(pt => ({ x: pt.x, y: pt.y }));
        moveCol(d.fromCol, d.hoverCol, resolvedK, moveCoords);
        return true;
      }
    }

    if (d.hoverCol >= 0 && d.hoverCol !== d.fromCol && checkCapacityFailure(d.fromCol, d.hoverCol, d.startIdx)) {
      showCapacityToast();
    }

    // 落到非法区域：所有被拖拽的花丝滑弹回原槽位 + 源绳接住轻颤！
    const srcPot = G.pots[d.fromCol];
    if (srcPot) {
      const lay = getLayout();
      const dragged = srcPot.flowers.slice(d.startIdx);
      dragged.forEach((flw, k) => {
        flw.inFlight = true;
        const pt = d.chainPts[k] || { x: d.x, y: d.y + k * 90 };
        G.returningFlowers.push({
          uid: flw.uid,
          flowerRef: flw,
          potUid: srcPot.uid,
          color: flw.color,
          x0: pt.x,
          y0: pt.y,
          x1: srcPot.x,
          y1: lay.slotY(d.startIdx + k),
          t: -k * 0.02,
          dur: 0.24,
        });
      });
      if (sfx) sfx.play('error', S);
    }
    G.selectedCol = -1;
    G.selectedStartIdx = -1;
    return false;
  }

  function undo() {
    if (G.won || !G.history.length || G.undoLeft <= 0) {
      if (sfx) sfx.play('error', S);
      return false;
    }
    const snap = G.history.pop();
    G.undoLeft--;
    G.flyingFlowers = [];
    G.returningFlowers = [];
    G.bloomingPots = [];
    G.praises = [];
    G.butterflies = [];
    G.sunbeams = [];
    G.selectedCol = -1;
    G.selectedStartIdx = -1;
    G.drag = null;
    G.hintMove = null;
    const lay = computeLayout(snap.pots.length, G.maxRope);
    G.pots = snap.pots.map((p, i) => makeLivePot(p, lay.colX[i], false, i));
    G.queue = snap.queue.map(p => ({ potColor: p.potColor, targetCount: p.targetCount, flowers: p.flowers.map(f => ({ ...f })) }));
    G.completedColors = snap.completedColors.slice();
    G.movesCount = snap.movesCount;
    G.coins = snap.coins;
    G.displayCoins = snap.coins;
    G.iqTarget = G.completedColors.length / Math.max(1, G.totalTargetPots);
    G.iqProgress = G.iqTarget;
    G.btnPress.undo = 0.001;
    if (sfx) sfx.play('select', S);
    // 若快照拍在某个花盆 pulse/converge 阶段（满盆仍在架上），恢复后立刻重新触发盛开，避免满盆卡死
    checkAndTriggerClears();
    return true;
  }

  function showHint() {
    if (G.won || G.lost) return null;
    G.btnPress.hint = 0.001;
    const m = findBestMove(G.pots, G.queue, G.recentMoves, { visitedHistory: G.visitedStates, maxRope: G.maxRope });
    if (m) {
      G.hintMove = { from: m.from, to: m.to, startIdx: m.startIdx, t: 0 };
      if (sfx) sfx.play('reveal', S);
    } else if (sfx) {
      sfx.play('error', S);
    }
    return m;
  }

  function addExtraWhitePot() {
    if (G.won || G.lost || G.pots.length >= 8) {
      if (sfx) sfx.play('error', S);
      return false;
    }
    saveUndoSnapshot();
    const np = makeLivePot({ potColor: 'white', flowers: [] }, DW + 100, true, G.pots.length);
    G.pots.push(np);
    G.extraPotUsed = true;
    G.btnPress.addPot = 0.001;
    recalcTargets(true);
    if (sfx) sfx.play('reveal', S);
    return true;
  }

  function triggerWin() {
    if (G.won) return;
    G.won = true;
    G.winAt = G.time;
    G.selectedCol = -1;
    G.selectedStartIdx = -1;
    G.drag = null;
    G.hintMove = null;

    const award = 100;
    for (let c = 0; c < 5; c++) {
      G.flyingCoins.push({
        uid: nextUid('coin'),
        x0: DW / 2 + (c - 2) * 28,
        y0: 390,
        x1: 586,
        y1: 84,
        t: -c * 0.075,
        dur: 0.58,
        value: award / 5,
      });
    }

    G.victoryAnim = {
      active: true,
      t: -0.55,
      potDrops: G.completedColors.slice(-7).map((color, idx) => ({
        color,
        delay: 0.42 + idx * 0.11,
      })),
    };
    spawnVictoryConfetti();
    if (sfx) sfx.play('win', S);
  }

  function step(dt) {
    dt = Math.min(0.05, Math.max(0, dt));
    G.time += dt;
    if (!G.won && !G.lost) G.playElapsed += dt;

    if (G.streakIntro.active) {
      G.streakIntro.t += dt;
      if (G.streakIntro.t >= G.streakIntro.dur) G.streakIntro.active = false;
    }

    for (const k of Object.keys(G.btnPress)) {
      if (G.btnPress[k] > 0) {
        G.btnPress[k] += dt * 4.2;
        if (G.btnPress[k] >= 1) delete G.btnPress[k];
      }
    }

    if (G.hintMove) {
      G.hintMove.t += dt;
      if (G.hintMove.t > 5.0) G.hintMove = null;
    }
    if (G.capacityToast) {
      G.capacityToast.t += dt;
      if (G.capacityToast.t >= G.capacityToast.dur) G.capacityToast = null;
    }

    // 拖拽链式弹簧跟随（顶部花跟手，下方花柔顺拖尾跟随 — 受 S.dragChainFollow 实时控制）
    if (G.drag && G.drag.moved) {
      const d = G.drag;
      const lay = getLayout();
      const headTx = d.x + d.grabDx;
      const headTy = d.y + d.grabDy;
      const followFast = Math.min(1, dt * 32);
      const followChain = Math.min(1, dt * Math.max(4, +(S.dragChainFollow ?? 18)));
      if (d.chainPts.length > 0) {
        d.chainPts[0].x += (headTx - d.chainPts[0].x) * followFast;
        d.chainPts[0].y += (headTy - d.chainPts[0].y) * followFast;
        for (let i = 1; i < d.chainPts.length; i++) {
          const prev = d.chainPts[i - 1];
          const cur = d.chainPts[i];
          cur.x += (prev.x - cur.x) * followChain;
          cur.y += (prev.y + lay.flowerStep * 0.90 - cur.y) * followFast;
        }
      }
    }

    G.iqProgress += (G.iqTarget - G.iqProgress) * Math.min(1, dt * 6);
    if (Math.abs(G.displayCoins - G.coins) > 0.1) {
      G.displayCoins += (G.coins - G.displayCoins) * Math.min(1, dt * 10);
    } else {
      G.displayCoins = G.coins;
    }

    // 柔性编织绳二阶弹性积分 + 实时空间传播风场（全部由「物理与风场」面板参数实时驱动！）
    const kBend = Math.max(20, +(S.ropeStiffness ?? 88));
    const cBend = Math.max(1.2, +(S.ropeDamping ?? 6.2));
    const kTip = kBend * 0.77;
    const cTip = cBend * 0.79;
    const kStr = 160, cStr = 10.5;
    const slideDur = Math.max(0.08, (+(S.rackCloseMs ?? 360)) / 1000);
    const landDur = Math.max(0.10, (+(S.landBounceMs ?? 380)) / 1000);
    const windOn = S.windEnabled !== false && (+(S.windStrength ?? 3.5)) > 0;
    const wStr = windOn ? (+(S.windStrength ?? 3.5)) : 0;
    const wSpd = +(S.windSpeed ?? 1.8);
    const wGust = +(S.windGust ?? 0.65);
    const wDir = +(S.windDir ?? 0);

    for (const p of G.pots) {
      if (p.slideT < 1) {
        p.slideT = Math.min(1, p.slideT + dt / slideDur);
        p.x = p.slideFromX + (p.targetX - p.slideFromX) * easeOutCubic(p.slideT);
      } else {
        p.x = p.targetX;
      }

      // 空间行波风场：随 X 坐标从左向右形成真实连绵微风与阵风起伏！
      let eqBend = 0, eqTip = 0;
      if (windOn) {
        const phase = G.time * wSpd - p.x * 0.0085 + (p.phaseSeed || 0) * 0.25;
        const gustEnv = 1 + wGust * (0.5 + 0.5 * Math.sin(G.time * wSpd * 0.41 - p.x * 0.003 + 0.7));
        eqBend = (wDir * 0.85 + Math.sin(phase) * 0.72 * gustEnv) * wStr;
        eqTip = (wDir * 1.35 + Math.sin(phase - 0.42) * 1.15 * gustEnv) * wStr;
      }

      // 中腹弯曲弹簧（平衡点随风场平滑移动）
      const ab = -kBend * (p.bendX - eqBend) - cBend * p.bendVx;
      p.bendVx += ab * dt;
      p.bendX = Math.max(-68, Math.min(68, p.bendX + p.bendVx * dt));
      // 绳尾随中腹耦合滞后弹簧（形成真实柔顺绳波与风尾飘逸！）
      const targetTip = eqTip + (p.bendX - eqBend) * 1.15;
      const at = -kTip * (p.tipX - targetTip) - cTip * p.tipVx;
      p.tipVx += at * dt;
      p.tipX = Math.max(-96, Math.min(96, p.tipX + p.tipVx * dt));
      // 纵向弹性伸缩弹簧
      const as = -kStr * p.stretchY - cStr * p.stretchVy;
      p.stretchVy += as * dt;
      p.stretchY = Math.max(-24, Math.min(34, p.stretchY + p.stretchVy * dt));

      if (p.squashT > 0) {
        p.squashT = Math.min(1, p.squashT + dt * 3.4);
        if (p.squashT >= 1) p.squashT = 0;
      }
      if (p.capsuleFlashT > 0) {
        p.capsuleFlashT = Math.min(1, p.capsuleFlashT + dt * 1.9);
        if (p.capsuleFlashT >= 1) p.capsuleFlashT = 0;
      }
      for (const f of p.flowers) {
        if (f.landT > 0) {
          f.landT = Math.min(1, f.landT + dt / landDur);
          if (f.landT >= 1) f.landT = 0;
        }
        if (f.jostleT > 0) {
          if (f.jostleDelay > 0) {
            f.jostleDelay = Math.max(0, f.jostleDelay - dt);
          } else {
            f.jostleT = Math.min(1, f.jostleT + dt * 2.85); // 350ms 邻居联动波纹
            if (f.jostleT >= 1) f.jostleT = 0;
          }
        }
        if (f.matchPulseT > 0) {
          f.matchPulseT = Math.min(1, f.matchPulseT + dt * 2.25); // 440ms 同色亲吻绽放
          if (f.matchPulseT >= 1) f.matchPulseT = 0;
        }
        if (f.revealT > 0) {
          f.revealT = Math.min(1, f.revealT + dt * 2.2);
          if (f.revealT >= 1) f.revealT = 0;
        }
      }
    }

    // 非法拖拽弹回原位动画
    for (let i = G.returningFlowers.length - 1; i >= 0; i--) {
      const rf = G.returningFlowers[i];
      rf.t += dt;
      if (rf.t < 0) continue;
      const u = Math.min(1, rf.t / rf.dur);
      const ue = easeOutBack(u, 1.1);
      rf.curX = rf.x0 + (rf.x1 - rf.x0) * ue;
      rf.curY = rf.y0 + (rf.y1 - rf.y0) * ue;
      if (u >= 1) {
        rf.flowerRef.inFlight = false;
        rf.flowerRef.landT = 0.001;
        const p = G.pots.find(q => q.uid === rf.potUid);
        if (p) impulseRope(p, 25, 36);
        G.returningFlowers.splice(i, 1);
      }
    }

    // 正常 1× 飞花与落位物理联动反馈！
    let anyArrived = false;
    for (let i = G.flyingFlowers.length - 1; i >= 0; i--) {
      const ff = G.flyingFlowers[i];
      ff.t += dt;
      if (ff.t < 0) continue;
      if (!ff.started) ff.started = true;
      const u = Math.min(1, ff.t / ff.dur);
      const ue = easeInOutCubic(u);
      const inv = 1 - ue;
      ff.curX = inv * inv * ff.x0 + 2 * inv * ue * ff.cx + ue * ue * ff.x1;
      ff.curY = inv * inv * ff.y0 + 2 * inv * ue * ff.cy + ue * ue * ff.y1;
      ff.curScale = 1 + Math.sin(u * Math.PI) * 0.16;

      if (u >= 1) {
        ff.arrived = true;
        ff.flowerRef.inFlight = false;
        ff.flowerRef.landT = 0.001; // 压扁→回弹→稳落
        const destPot = G.pots.find(p => p.uid === ff.destPotUid);
        if (destPot) {
          destPot.squashT = 0.001;
          // 目标柔性绳受重力向下微拉 + 微幅侧摆
          impulseRope(destPot, (ff.fromDir || 1) * 48, 72);
          const myIdx = destPot.flowers.indexOf(ff.flowerRef);
          // 触发目标列上方所有原有花朵的逐朵联动受冲击波纹！
          if (myIdx > 0) {
            triggerNeighborJostle(destPot, myIdx, 1, 1.0);
            const above = destPot.flowers[myIdx - 1];
            if (above && (above.ice || above.frozen)) {
              thawFlower(destPot, myIdx - 1, above.ice);
            }
            if (above && !above.hidden && above.color === ff.color) {
              // 同色落位：接缝处亲吻绽放脉冲 + 彩色花瓣 + 星芒！
              ff.flowerRef.matchPulseT = 0.001;
              above.matchPulseT = 0.001;
              const lay2 = getLayout();
              const midY = (lay2.slotY(myIdx - 1) + lay2.slotY(myIdx)) / 2;
              spawnPetalBurst(ff.x1, midY, ff.color, 7, 0.82, 'petal');
              spawnSparkles(ff.x1, midY, ff.color, 5);
            } else {
              spawnPetalBurst(ff.x1, ff.y1, ff.color, 4, 0.62, 'petal');
            }
          } else {
            spawnPetalBurst(ff.x1, ff.y1, ff.color, 4, 0.62, 'petal');
          }
        }
        if (sfx) sfx.play('land', S);
        G.flyingFlowers.splice(i, 1);
        anyArrived = true;
      }
    }
    if (anyArrived) checkAndTriggerClears();

    // 4 阶段盛开动效更新（1× 正常速度：pulse → converge 错位汇聚入盆 → sprout 盆口长出鲜花+蝴蝶+彩虹 → fly 弧线收集）
    for (let i = G.bloomingPots.length - 1; i >= 0; i--) {
      const bp = G.bloomingPots[i];
      bp.t += dt;
      if (bp.phase === 'pulse') {
        const u = Math.min(1, bp.t / bp.pulseDur);
        bp.flowers.forEach((f, idx) => {
          if (!f.popped && u >= idx * (0.68 / Math.max(1, bp.flowers.length))) {
            f.popped = true;
            spawnPetalBurst(bp.x0, f.y0, bp.potColor, 5, 0.80, 'petal');
            spawnSparkles(bp.x0, f.y0, bp.potColor, 3);
          }
        });
        if (bp.t >= bp.pulseDur) {
          bp.phase = 'converge';
          bp.t = 0;
        }
      } else if (bp.phase === 'converge' && bp.t >= bp.convergeDur) {
        bp.phase = 'sprout';
        bp.t = 0;
        // 花朵全部汇入盆口 → 盆口瞬间爆开星芒、飞出小蝴蝶、鲜花开始向上生长！
        spawnPetalBurst(bp.x0, bp.y0 - 24, bp.potColor, 8, 0.92, 'petal');
        spawnSparkles(bp.x0, bp.y0 - 30, bp.potColor, 11);
        G.butterflies.push({
          uid: nextUid('bfy'),
          kind: Math.random() > 0.45 ? 'butterfly_pink' : 'butterfly_green',
          x: bp.x0 - 14,
          y: bp.y0 - 36,
          vx: -38 - Math.random() * 44,
          vy: -102 - Math.random() * 42,
          t: 0,
          life: 0.98,
        });
        if (!bp.removedFromRack) {
          bp.removedFromRack = true;
          finishPotRemoval(bp.potUid);
        }
      } else if (bp.phase === 'sprout' && bp.t >= bp.sproutDur) {
        bp.phase = 'fly';
        bp.t = 0;
      } else if (bp.phase === 'fly' && bp.t >= bp.flyDur) {
        G.completedColors.push(bp.potColor);
        G.iqTarget = G.completedColors.length / Math.max(1, G.totalTargetPots);
        spawnSparkles(bp.x1, bp.y1 - 8, bp.potColor, 8);
        G.bloomingPots.splice(i, 1);
        if (G.completedColors.length >= G.totalTargetPots && G.bloomingPots.length === 0) {
          triggerWin();
        }
      }
    }

    for (let i = G.butterflies.length - 1; i >= 0; i--) {
      const bf = G.butterflies[i];
      bf.t += dt;
      bf.x += (bf.vx + Math.sin(bf.t * 12) * 32) * dt;
      bf.y += bf.vy * dt;
      if (bf.t >= bf.life) G.butterflies.splice(i, 1);
    }

    for (let i = G.praises.length - 1; i >= 0; i--) {
      G.praises[i].t += dt;
      if (G.praises[i].t >= G.praises[i].dur) G.praises.splice(i, 1);
    }

    for (let i = G.sunbeams.length - 1; i >= 0; i--) {
      G.sunbeams[i].t += dt;
      if (G.sunbeams[i].t >= G.sunbeams[i].dur) G.sunbeams.splice(i, 1);
    }

    for (let i = G.flyingCoins.length - 1; i >= 0; i--) {
      const fc = G.flyingCoins[i];
      fc.t += dt;
      if (fc.t >= fc.dur) {
        G.coins += fc.value;
        if (sfx) sfx.play('coin', S);
        G.flyingCoins.splice(i, 1);
      }
    }

    for (let i = G.petals.length - 1; i >= 0; i--) {
      const pt = G.petals[i];
      pt.t += dt;
      if (pt.t >= pt.life) {
        G.petals.splice(i, 1);
        continue;
      }
      if (pt.kind === 'petal' || pt.kind === 'starburst' || pt.kind === 'iceShard') {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += (pt.kind === 'starburst' ? 35 : (pt.kind === 'iceShard' ? 280 : 175)) * dt;
        pt.vx *= Math.pow(pt.kind === 'starburst' ? 0.14 : 0.34, dt);
        pt.rot += pt.vrot * dt;
      } else if (pt.kind === 'sparkle') {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= Math.pow(0.18, dt);
        pt.vy *= Math.pow(0.18, dt);
        pt.rot += pt.vrot * dt;
      } else if (pt.kind === 'confetti') {
        pt.x += (pt.vx + Math.sin(pt.t * 3.5 + pt.rot) * 32) * dt;
        pt.y += pt.vy * dt;
        pt.rot += pt.vrot * dt;
        if (G.won && pt.y > DH + 20 && G.victoryAnim.t < 4.5) {
          pt.y = -20;
          pt.x = Math.random() * DW;
        }
      }
    }

    if (G.victoryAnim.active) {
      G.victoryAnim.t += dt;
    }

    // 兜底通关检测：所有飞行与盛开动效结束后，若已达标或场上与队列再无任何彩色盆/花朵，必定触发通关结算
    if (!G.won && !G.lost && G.flyingFlowers.length === 0 && G.returningFlowers.length === 0 && G.bloomingPots.length === 0) {
      if (G.pots.some(p => isPotSolved(p, G.maxRope))) {
        checkAndTriggerClears();
      } else if (G.completedColors.length >= G.totalTargetPots && G.totalTargetPots > 0) {
        triggerWin();
      } else if (
        G.totalTargetPots > 0 &&
        G.queue.every(p => p.potColor === 'white' && p.flowers.length === 0) &&
        G.pots.every(p => p.potColor === 'white' && p.flowers.length === 0)
      ) {
        G.iqTarget = 1;
        G.iqProgress = 1;
        triggerWin();
      }
    }
  }

  function hitTest(x, y) {
    if (G.won && G.victoryAnim.t > 0.6) {
      if (x >= 130 && x <= 590 && y >= 1010 && y <= 1120) return { kind: 'nextLevel' };
    }
    for (const b of bottomButtonsRects()) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        return { kind: 'button', id: b.id };
      }
    }
    if (y >= 310 && y <= 1020) {
      const lay = getLayout();
      let best = -1, bestD = (lay.colStep || 120) * 0.52;
      for (let i = 0; i < G.pots.length; i++) {
        const d = Math.abs(x - G.pots[i].x);
        if (d < bestD) { bestD = d; best = i; }
      }
      if (best >= 0) {
        const pot = G.pots[best];
        let slotIdx = null;
        if (pot.flowers.length > 0) {
          let bestS = -1, bestSY = lay.flowerStep * 0.54;
          for (let s = 0; s < pot.flowers.length; s++) {
            const dy = Math.abs(y - lay.slotY(s));
            if (dy < bestSY) { bestSY = dy; bestS = s; }
          }
          if (bestS >= 0) slotIdx = bestS;
        }
        return { kind: 'column', col: best, slotIdx };
      }
    }
    return { kind: 'none' };
  }

  function columnTapPoint(colIdx, slotIdx = null) {
    const lay = getLayout();
    const p = G.pots[colIdx];
    if (!p) return [DW / 2, 650];
    const s = slotIdx != null
      ? Math.max(0, Math.min(G.maxRope - 1, slotIdx))
      : Math.max(0, Math.min(G.maxRope - 1, p.flowers.length > 0 ? p.flowers.length - 1 : 1));
    return [p.x, lay.slotY(s)];
  }

  function stateSignature() {
    return `${G.movesCount}|${G.selectedCol}|${G.completedColors.length}|${G.pots.map(p => p.flowers.length).join(',')}|${G.won ? 1 : 0}`;
  }

  function isBusy() {
    return G.flyingFlowers.length > 0 || G.returningFlowers.length > 0 || G.bloomingPots.length > 0;
  }

  return {
    G,
    getLayout,
    clickColumn,
    moveCol,
    startDrag,
    updateDrag,
    endDrag,
    undo,
    showHint,
    addExtraWhitePot,
    step,
    hitTest,
    columnTapPoint,
    stateSignature,
    isBusy,
    findBestMove: () => findBestMove(G.pots, G.queue, G.recentMoves, { visitedHistory: G.visitedStates, maxRope: G.maxRope }),
  };
}
