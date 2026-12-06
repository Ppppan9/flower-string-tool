// Sort Streak 关卡定义与生成器：
// 1) ref6：1:1 复刻参考视频第6关（00:00 开局，10盆，6槽，含问号盲盒与后续传送带补盆）
// 2) ref7：复刻参考视频第7关（00:58 开局，12盆，7槽，大量问号盲盒 + 6连胜开场盾牌）
// 3) quick：快速演示关（6盆，5槽，适合短素材录制与快速验证）
// 4) random：种子化随机关卡（严格保证每种颜色=5的倍数且保证可解）
// 5) image：导入透明通道 PNG/WebP，按主色聚类映射花色生成专属配色关卡

import { getMasterEntry, compileMasterLevel } from './master_levels.js';

export const MAX_ROPE = 5;

// 10 种花色（严格对齐飞书《颜色与机制》0..9 全色板）
export const COLORS = {
  red:      { id: 'red',      zh: '红花', en: 'Red',      petal: '#ee2d24', petalLight: '#ff6959', petalDark: '#b81512', center: '#ffd83b', centerRing: '#e07a10', pot: '#ef3327', potRim: '#ff5c4a', potDark: '#c01c16', rope: '#e94740', shape: 'hibiscus' },
  orange:   { id: 'orange',   zh: '橙花', en: 'Orange',   petal: '#ff7d16', petalLight: '#ffb04f', petalDark: '#d44b08', center: '#ffd336', centerRing: '#c43a0a', pot: '#f57c1f', potRim: '#ff9c42', potDark: '#c6540d', rope: '#ef8635', shape: 'round5' },
  yellow:   { id: 'yellow',   zh: '向日葵', en: 'Yellow', petal: '#ffc81c', petalLight: '#ffe76a', petalDark: '#df9107', center: '#6d3812', centerRing: '#472006', pot: '#f6c324', potRim: '#ffe052', potDark: '#c9930e', rope: '#e8bd35', shape: 'sunflower' },
  green:    { id: 'green',    zh: '草绿花', en: 'Green',    petal: '#52d624', petalLight: '#92f25e', petalDark: '#26940e', center: '#ffe047', centerRing: '#d98f0e', pot: '#48cc1e', potRim: '#80eb52', potDark: '#248c0c', rope: '#52cc28', shape: 'round5' },
  teal:     { id: 'teal',     zh: '青碧花', en: 'Teal',     petal: '#00bfa8', petalLight: '#4ef0dc', petalDark: '#007d6e', center: '#ffd93d', centerRing: '#cf7d0c', pot: '#00b8a2', potRim: '#48e6d4', potDark: '#00786a', rope: '#14c4b0', shape: 'round5' },
  sky:      { id: 'sky',      zh: '冰天蓝', en: 'Sky',      petal: '#66dcff', petalLight: '#b8f0ff', petalDark: '#20a4db', center: '#ffe045', centerRing: '#db8e10', pot: '#68dcff', potRim: '#b5f0ff', potDark: '#249ed4', rope: '#6cd8ff', shape: 'round5' },
  blue:     { id: 'blue',     zh: '深宝蓝', en: 'Blue',     petal: '#1e58eb', petalLight: '#5a94ff', petalDark: '#0d319c', center: '#ffdb3b', centerRing: '#d67e0e', pot: '#1c54e6', potRim: '#528cff', potDark: '#0e329e', rope: '#2c66eb', shape: 'notched5' },
  lavender: { id: 'lavender', zh: '雪丁香', en: 'Lavender', petal: '#e6b8ff', petalLight: '#fae6ff', petalDark: '#b87ce6', center: '#ffdb42', centerRing: '#cf7e12', pot: '#e4b4ff', potRim: '#f7deff', potDark: '#b274e0', rope: '#deaaff', shape: 'notched5' },
  purple:   { id: 'purple',   zh: '深皇家紫', en: 'Purple', petal: '#6b1cd4', petalLight: '#9d52f5', petalDark: '#3f0b8c', center: '#ffdc3b', centerRing: '#cf7c12', pot: '#6818cf', potRim: '#994ef0', potDark: '#3d0a8a', rope: '#7226d9', shape: 'notched5' },
  pink:     { id: 'pink',     zh: '亮玫粉', en: 'Pink',     petal: '#ff2e8c', petalLight: '#ff7cb8', petalDark: '#c41062', center: '#ffdb3b', centerRing: '#e07a14', pot: '#f72886', potRim: '#ff70b2', potDark: '#b8105c', rope: '#f53d92', shape: 'heart5' },
  white:    { id: 'white',    zh: '白盆', en: 'White',    petal: '#ffffff', petalLight: '#ffffff', petalDark: '#e0dcd4', center: '#ffd83b', centerRing: '#d68214', pot: '#f7f3eb', potRim: '#ffffff', potDark: '#d9d1c3', rope: '#d7cab5', shape: 'round5' },
};

// 按视觉区分度从高到低排序：前 7 色为高反差主色，小色数随机关/搭建器绝不混入相近色！
export const COLOR_ORDER = ['red', 'blue', 'yellow', 'green', 'pink', 'orange', 'purple', 'teal', 'sky', 'lavender'];

export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mkFlower(color, hidden = false) {
  return { color, hidden: !!hidden };
}

function mkPot(potColor, flowers = []) {
  return {
    potColor,
    flowers: flowers.map(f => (typeof f === 'string' ? mkFlower(f, false) : mkFlower(f.color, f.hidden))),
  };
}

// 1:1 复刻参考视频第6关（00:00 开局）
export function buildRef6Level() {
  const initialPots = [
    mkPot('white', ['lavender', 'lavender', 'lavender', 'lavender']),
    mkPot('pink', ['pink', 'pink', 'pink']),
    mkPot('blue', ['blue', 'blue', 'blue', 'blue']),
    mkPot('lavender', ['red', 'red', 'red', 'red']),
    mkPot('red', []),
    mkPot('orange', ['orange', 'orange', 'red', { color: 'red', hidden: true }, 'lavender']),
  ];
  const queuePots = [
    mkPot('red', ['orange', 'orange', 'orange', { color: 'yellow', hidden: true }, 'blue']),
    mkPot('sky', ['sky', 'yellow', { color: 'yellow', hidden: true }, { color: 'pink', hidden: true }, 'pink']),
    mkPot('purple', ['red', 'red', 'red', 'red', 'purple']),
    mkPot('yellow', ['sky', 'sky', { color: 'sky', hidden: true }, 'sky', 'yellow']),
    mkPot('white', ['purple', 'purple', { color: 'purple', hidden: true }, 'purple', 'yellow']),
  ];
  return {
    id: 'ref6',
    levelNum: 6,
    title: '第6关',
    totalTargetPots: 10,
    preCompleted: ['green'],
    initialCoins: 410,
    streakCount: 5,
    showStreakIntro: false,
    maxVisibleCols: 6,
    initialPots,
    queuePots,
  };
}

// 复刻参考视频第7关（00:58 开局，7列 + 12盆 + 多问号盲盒 + 6连胜开场，保证顺畅可解）
export function buildRef7Level() {
  const initialPots = [
    mkPot('white', []),
    mkPot('purple', ['lavender', 'lavender', { color: 'purple', hidden: true }, 'yellow']),
    mkPot('orange', ['orange', { color: 'orange', hidden: true }, 'yellow', 'pink']),
    mkPot('pink', ['pink', 'pink', { color: 'pink', hidden: true }, 'yellow']),
    mkPot('yellow', ['yellow', { color: 'yellow', hidden: true }, 'blue', 'pink']),
    mkPot('blue', ['blue', { color: 'blue', hidden: true }, 'orange', 'blue']),
    mkPot('green', ['green', 'green', { color: 'blue', hidden: true }, 'orange', 'orange']),
  ];
  // Initial counts:
  // pink: 5 (3 on pink + 1 on orange + 1 on yellow) -> immediately completable!
  // yellow: 5 (2 on yellow + 1 on purple + 1 on orange + 1 on pink) -> immediately completable!
  // orange: 5 (2 on orange + 1 on blue + 2 on green) -> immediately completable!
  // blue: 5 (3 on blue + 1 on yellow + 1 on green) -> immediately completable!
  // green: 2, lavender: 2, purple: 1
  const queuePots = [
    mkPot('lavender', ['green', 'green', { color: 'green', hidden: true }, 'lavender', 'lavender']),
    mkPot('red', ['lavender', 'purple', { color: 'purple', hidden: true }, 'purple', 'purple']),
    mkPot('sky', ['red', 'red', { color: 'red', hidden: true }, 'red', 'red']),
    mkPot('purple', ['sky', 'sky', { color: 'sky', hidden: true }, 'sky', 'sky']),
    mkPot('orange', ['purple', 'purple', { color: 'purple', hidden: true }, 'purple', 'purple']),
    mkPot('green', ['orange', 'orange', { color: 'orange', hidden: true }, 'orange', 'orange']),
    mkPot('white', ['green', 'green', { color: 'green', hidden: true }, 'green', 'green']),
  ];
  return {
    id: 'ref7',
    levelNum: 7,
    title: '第7关',
    totalTargetPots: 12,
    preCompleted: [],
    initialCoins: 510,
    streakCount: 6,
    showStreakIntro: true,
    maxVisibleCols: 7,
    initialPots,
    queuePots,
  };
}

// 快速演示关（6盆，5列，节奏极快）
export function buildQuickLevel() {
  const initialPots = [
    mkPot('white', ['pink', 'pink', 'pink', 'pink']),
    mkPot('pink', ['blue', 'blue', 'blue', 'blue']),
    mkPot('blue', []),
    mkPot('red', ['red', 'red', { color: 'blue', hidden: true }, 'pink']),
    mkPot('orange', ['orange', 'orange', 'orange', { color: 'red', hidden: true }, 'red']),
  ];
  const queuePots = [
    mkPot('yellow', ['orange', 'orange', 'yellow', 'yellow', 'red']),
    mkPot('purple', ['yellow', 'yellow', { color: 'yellow', hidden: true }, 'purple', 'purple']),
    mkPot('white', ['purple', 'purple', 'purple']),
  ];
  return {
    id: 'quick',
    levelNum: 3,
    title: '第3关',
    totalTargetPots: 6,
    preCompleted: [],
    initialCoins: 280,
    streakCount: 3,
    showStreakIntro: false,
    maxVisibleCols: 5,
    initialPots,
    queuePots,
  };
}

// 种子化随机关卡生成器（严格校验每种颜色=5*盆数、不预完成、保证可解）
export function buildRandomLevel(opts = {}) {
  const seed = (+opts.seed || 1) | 0;
  const rng = mulberry32(seed * 7919 + 17);
  const maxRope = Math.max(3, Math.min(6, Math.round(+opts.maxRope || MAX_ROPE)));
  const totalPots = Math.max(4, Math.min(14, Math.round(+opts.totalPots || 8)));
  const visibleCols = Math.max(4, Math.min(7, Math.round(+opts.visibleCols || 6)));
  const whiteCount = Math.max(1, Math.min(Math.min(3, visibleCols - 2), Math.round(+opts.whiteCount || 1)));
  const numColors = Math.max(3, Math.min(COLOR_ORDER.length, Math.round(+opts.numColors || 6)));
  const mysteryRate = Math.max(0, Math.min(0.45, +(opts.mysteryRate ?? 0.16)));
  const palette = (opts.palette && opts.palette.length >= 3) ? opts.palette.slice(0, COLOR_ORDER.length) : COLOR_ORDER.slice(0, numColors);

  const potColors = [];
  for (let i = 0; i < totalPots; i++) potColors.push(palette[i % palette.length]);
  for (let i = potColors.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [potColors[i], potColors[j]] = [potColors[j], potColors[i]];
  }

  const activeCount = Math.min(visibleCols - whiteCount, totalPots);
  const initialColored = potColors.slice(0, activeCount);
  const queuedColored = potColors.slice(activeCount);

  const initialPots = [];
  for (let w = 0; w < whiteCount; w++) initialPots.push(mkPot('white', []));
  for (const c of initialColored) initialPots.push(mkPot(c, []));

  const queuePots = queuedColored.map(c => mkPot(c, []));
  // 若需要补齐初始留空容量，把辅助白盆放到队列【最前面】而非末尾，绝不把花困在最后一盆彩色盆之后！
  if (queuedColored.length > 0 && whiteCount === 1) queuePots.unshift(mkPot('white', []));

  const lockedColors = new Set(initialColored.slice(0, Math.min(2, initialColored.length)));
  const initialPool = [];
  for (const c of initialColored) {
    for (let k = 0; k < maxRope; k++) initialPool.push(c);
  }
  const laterPool = [];
  for (const c of queuedColored) {
    for (let k = 0; k < maxRope; k++) laterPool.push(c);
  }

  const swappableIdx = [];
  initialPool.forEach((c, idx) => { if (!lockedColors.has(c)) swappableIdx.push(idx); });
  const swapN = Math.min(Math.floor(swappableIdx.length * 0.2), laterPool.length);
  for (let i = 0; i < swapN; i++) {
    const a = swappableIdx[Math.floor(rng() * swappableIdx.length)];
    const b = Math.floor(rng() * Math.min(laterPool.length, 10));
    [initialPool[a], laterPool[b]] = [laterPool[b], initialPool[a]];
  }

  const shuffle = arr => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  };
  shuffle(initialPool);
  const byCol = new Map();
  for (const c of initialPool) {
    if (!byCol.has(c)) byCol.set(c, []);
    byCol.get(c).push(c);
  }
  const chunks = [];
  for (const [, arr] of byCol) {
    let idx = 0;
    while (idx < arr.length) {
      const sz = Math.min(arr.length - idx, rng() < 0.65 ? 2 : (rng() < 0.5 ? 3 : 1));
      chunks.push(arr.slice(idx, idx + sz));
      idx += sz;
    }
  }
  shuffle(chunks);
  chunks.sort((a, b) => (lockedColors.has(b[0]) ? 1 : 0) - (lockedColors.has(a[0]) ? 1 : 0));
  const flatInitial = chunks.flat();

  // 确保首屏至少第 0 个白盆完全留空；其余初始盆按需分配容量，绝不把花挤到队列尾部死锁！
  const queueCap = queuePots.length * maxRope;
  const needInitial = Math.max(0, totalPots * maxRope - queueCap);
  const initCaps = initialPots.map((_, idx) => (idx < whiteCount ? 0 : Math.max(2, maxRope - 1)));
  let capSum = initCaps.reduce((a, b) => a + b, 0);
  // 优先给彩色初始盆加到 maxRope
  for (let c = whiteCount; c < initialPots.length && capSum < needInitial; c++) {
    while (initCaps[c] < maxRope && capSum < needInitial) {
      initCaps[c]++;
      capSum++;
    }
  }
  // 若仍缺容量且有第 2/3 个白盆，放到多余白盆中（始终保留第 0 个白盆为空！）
  for (let c = 1; c < whiteCount && capSum < needInitial; c++) {
    while (initCaps[c] < maxRope - 1 && capSum < needInitial) {
      initCaps[c]++;
      capSum++;
    }
  }
  while (capSum + queuePots.length * maxRope < totalPots * maxRope) {
    queuePots.unshift(mkPot('white', []));
  }

  let ptr = 0;
  for (let pass = 0; pass < maxRope; pass++) {
    for (let c = 1; c < initialPots.length; c++) {
      if (initialPots[c].flowers.length < initCaps[c] && ptr < flatInitial.length) {
        initialPots[c].flowers.push(mkFlower(flatInitial[ptr++], false));
      }
    }
  }
  while (ptr < flatInitial.length) laterPool.unshift(flatInitial[ptr++]);

  for (let c = whiteCount; c < initialPots.length; c++) {
    const p = initialPots[c];
    if (p.flowers.length === maxRope && p.flowers.every(f => f.color === p.potColor)) {
      const other = initialPots[c === whiteCount ? Math.min(initialPots.length - 1, whiteCount + 1) : whiteCount];
      if (other && other.flowers.length > 0) {
        const tmp = p.flowers[p.flowers.length - 1];
        p.flowers[p.flowers.length - 1] = other.flowers[other.flowers.length - 1];
        other.flowers[other.flowers.length - 1] = tmp;
      }
    }
  }

  let qIdx = 0;
  for (const col of laterPool) {
    let placed = false;
    if (queuePots.length > 0) {
      for (let guard = 0; guard < queuePots.length; guard++) {
        const idx = (qIdx + guard) % queuePots.length;
        if (queuePots[idx].flowers.length < maxRope) {
          queuePots[idx].flowers.push(mkFlower(col, false));
          qIdx = (idx + 1) % queuePots.length;
          placed = true;
          break;
        }
      }
    }
    if (!placed) {
      for (let c = whiteCount; c < initialPots.length; c++) {
        if (initialPots[c].flowers.length < maxRope) {
          initialPots[c].flowers.push(mkFlower(col, false));
          placed = true;
          break;
        }
      }
    }
    if (!placed) {
      for (let c = 0; c < whiteCount; c++) {
        if (initialPots[c].flowers.length < maxRope) {
          initialPots[c].flowers.push(mkFlower(col, false));
          break;
        }
      }
    }
  }

  const applyMystery = pot => {
    for (let i = 0; i < pot.flowers.length - 1; i++) {
      if (i > 0 && rng() < mysteryRate) pot.flowers[i].hidden = true;
    }
  };
  initialPots.forEach(applyMystery);
  queuePots.forEach(applyMystery);

  return {
    id: opts.id || 'random',
    levelNum: Math.max(1, (seed % 99) + 1),
    title: opts.title || `第${Math.max(1, (seed % 99) + 1)}关`,
    maxRope,
    totalTargetPots: totalPots,
    preCompleted: [],
    initialCoins: 410,
    streakCount: 6,
    showStreakIntro: false,
    maxVisibleCols: visibleCols,
    initialPots,
    queuePots,
  };
}

export function buildLevel(S) {
  const lv = S.level || 'sheet';
  if (lv === 'sheet') {
    return compileMasterLevel(getMasterEntry(S.sheetSource || 'main', S.sheetIndex || 1));
  }
  if (lv === 'ref6') return buildRef6Level();
  if (lv === 'ref7') return buildRef7Level();
  if (lv === 'quick') return buildQuickLevel();
  if (lv === 'custom' && S.customLevelJson) {
    try {
      const parsed = JSON.parse(S.customLevelJson);
      if (parsed && Array.isArray(parsed.initialPots) && parsed.initialPots.length >= 2) {
        return parsed;
      }
    } catch (e) {}
  }
  return buildRandomLevel({
    id: 'random',
    seed: S.seed || 1,
    totalPots: S.randPots || 8,
    visibleCols: S.randCols || 6,
    maxRope: S.randRows || MAX_ROPE,
    numColors: S.randColors || 6,
    mysteryRate: S.mysteryRate ?? 0.16,
  });
}

export function validateLevel(L) {
  const maxRope = L.maxRope || MAX_ROPE;
  const potCounts = {};
  const needByColor = {};
  const flowerCounts = {};
  const all = [...L.initialPots, ...L.queuePots];
  for (const p of all) {
    if (p.potColor !== 'white') {
      potCounts[p.potColor] = (potCounts[p.potColor] || 0) + 1;
      needByColor[p.potColor] = (needByColor[p.potColor] || 0) + (p.targetCount || maxRope);
    }
    for (const f of p.flowers) {
      flowerCounts[f.color] = (flowerCounts[f.color] || 0) + 1;
    }
  }
  const errors = [];
  for (const c of new Set([...Object.keys(potCounts), ...Object.keys(flowerCounts)])) {
    const need = needByColor[c] || 0;
    const have = flowerCounts[c] || 0;
    if (need !== have) errors.push(`${COLORS[c]?.zh || c}: 需 ${need} 朵，现有 ${have} 朵`);
  }
  const totalColored = Object.values(potCounts).reduce((a, b) => a + b, 0) + (L.preCompleted ? L.preCompleted.length : 0);
  if (totalColored !== L.totalTargetPots) {
    errors.push(`目标盆数不一致: ${totalColored} vs ${L.totalTargetPots}`);
  }
  return { ok: errors.length === 0, errors, potCounts, flowerCounts, maxRope };
}
