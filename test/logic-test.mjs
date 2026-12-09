// 核心玩法逻辑与求解器全量校验（飞书关卡总表 1585 关全量校验 + 参考关 + 随机关 + 机制关）
import { buildRef6Level, buildRef7Level, buildQuickLevel, buildRandomLevel, validateLevel } from '../src/level.js';
import { MASTER_SOURCES, getMasterList, getMasterEntry, compileMasterLevel } from '../src/master_levels.js';
import { createGame } from '../src/game.js';

let fails = 0;
const ok = (cond, msg) => {
  console.log((cond ? 'PASS ' : 'FAIL ') + msg);
  if (!cond) fails++;
};

function testSolve(name, levelDef) {
  const v = validateLevel(levelDef);
  ok(v.ok, `${name}: validateLevel (${v.errors.join('; ') || 'ok'})`);
  const g = createGame(levelDef, { flyDurMs: 120, bloomZipMs: 80, bloomPopMs: 80, bloomFlyMs: 100 }, null);

  let steps = 0;
  let extraUsed = 0;
  while (!g.G.won && steps < 220) {
    // Advance animations to idle
    for (let k = 0; k < 60 && (g.isBusy() || g.G.pots.some(p => p._removeAt)); k++) {
      g.step(0.04);
    }
    if (g.G.won) break;
    const mv = g.findBestMove();
    if (!mv) {
      if (g.G.pots.length < 8) {
        g.addExtraWhitePot();
        extraUsed++;
        continue;
      }
      break;
    }
    const moved = g.moveCol(mv.from, mv.to, mv.startIdx);
    if (!moved) break;
    steps++;
    for (let k = 0; k < 50; k++) {
      g.step(0.04);
      if (!g.isBusy()) break;
    }
  }
  for (let k = 0; k < 60 && !g.G.won; k++) g.step(0.05);
  ok(g.G.won, `${name}: solved in ${steps} moves (completed ${g.G.completedColors.length}/${g.G.totalTargetPots}, extraPot=${extraUsed})`);
}

testSolve('ref6 (Video Level 6)', buildRef6Level());
testSolve('ref7 (Video Level 7)', buildRef7Level());
testSolve('quick (Level 3)', buildQuickLevel());
for (let s = 1; s <= 12; s++) {
  testSolve(`random seed=${s}`, buildRandomLevel({ seed: s, totalPots: 8, visibleCols: 6, numColors: 6, mysteryRate: 0.18 }));
}

// Spider-Solitaire style sub-stack rule test (exact video 71.30s & 14.00s rules!)
{
  const custom = {
    id: 'substack_test', levelNum: 7, title: 'Test', totalTargetPots: 2, preCompleted: [], initialCoins: 510, streakCount: 6, showStreakIntro: false, maxVisibleCols: 3,
    initialPots: [
      { potColor: 'white', flowers: [{ color: 'pink', hidden: false }] },
      { potColor: 'blue', flowers: [{ color: 'pink', hidden: false }, { color: 'orange', hidden: false }, { color: 'blue', hidden: false }] },
      { potColor: 'pink', flowers: [] },
    ],
    queuePots: [],
  };
  const g = createGame(custom, {}, null);
  // Move [pink, orange, blue] from col 1 slot 0 onto col 0 [pink] -> [pink, pink, orange, blue]
  const ok1 = g.moveCol(1, 0, 0);
  ok(ok1 && g.G.pots[0].flowers.map(f => f.color).join(',') === 'pink,pink,orange,blue' && g.G.pots[1].flowers.length === 0,
    'sub-stack rule (video 71.30s): [pink,orange,blue] moves onto [pink] preserving order');
  // Move [orange, blue] (mixed tail!) from col 0 slot 2 onto empty col 2
  const ok2 = g.moveCol(0, 2, 2);
  ok(ok2 && g.G.pots[2].flowers.map(f => f.color).join(',') === 'orange,blue' && g.G.pots[0].flowers.map(f => f.color).join(',') === 'pink,pink',
    'sub-stack rule (video 14.00s): mixed tail [orange,blue] moves onto empty pot');

  // Exact partial-same-color drag test: grabbing slot 2 of 4 lavenders moves ONLY slots 2..3 (2 flowers), NOT all 4!
  const gPartial = createGame(buildRef6Level(), {}, null);
  gPartial.startDrag(0, 2, 64, 706); // col 0 has 4 lavenders (slots 0,1,2,3); grab slot 2!
  ok(gPartial.G.drag && gPartial.G.drag.startIdx === 2, 'exact-slot drag: grabbing slot 2 of 4 same-color flowers keeps startIdx=2 (NOT 0!)');
  gPartial.updateDrag(540, 650); // drag over empty col 4 (red pot)
  gPartial.endDrag();
  ok(gPartial.G.pots[0].flowers.length === 2 && gPartial.G.pots[4].flowers.length === 2,
    'exact-slot drag drop: moved ONLY 2 flowers (slots 2..3), leaving 2 on col 0');

  // Exact user-screenshot regression test: [4 Red, 4 Red, 2 Red] -> dragging ALL 2 Reds (slot 0) onto 4-Red pot auto-splits 1 Red to complete!
  const deadTest = {
    id: 'split_442', levelNum: 6, title: 'Split 4-4-2', totalTargetPots: 2, preCompleted: [], initialCoins: 410, streakCount: 5, showStreakIntro: false, maxVisibleCols: 3,
    initialPots: [
      { potColor: 'red', flowers: [{ color: 'red', hidden: false }, { color: 'red', hidden: false }, { color: 'red', hidden: false }, { color: 'red', hidden: false }] },
      { potColor: 'red', flowers: [{ color: 'red', hidden: false }, { color: 'red', hidden: false }, { color: 'red', hidden: false }, { color: 'red', hidden: false }] },
      { potColor: 'white', flowers: [{ color: 'red', hidden: false }, { color: 'red', hidden: false }] },
    ],
    queuePots: [],
  };
  const gSplit = createGame(deadTest, {}, null);
  const layS = gSplit.getLayout();
  // Even if user grabs slot 0 (BOTH reds!) and drops onto col 0 (only 1 free slot), 1 red auto-fills col 0 and 1 red stays on col 2!
  gSplit.startDrag(2, 0, layS.colX[2], layS.slotY(0));
  gSplit.updateDrag(layS.colX[0], layS.slotY(4));
  ok(gSplit.G.drag.validHover === true, '4-4-2 screenshot case: dragging 2 Reds onto 4-Red pot is VALID (auto-splits 1)');
  gSplit.endDrag();
  ok(gSplit.G.pots[0].flowers.length === 5 && gSplit.G.pots[2].flowers.length === 1,
    '4-4-2 screenshot case: 1 Red fills col 0 (5/5!) and 1 Red smoothly returns to col 2');
}

// Undo & Hint test
{
  const g = createGame(buildRef6Level(), {}, null);
  const sig0 = g.stateSignature();
  const h = g.showHint();
  ok(!!h, `ref6 hint found: ${h ? `${h.from}[${h.startIdx}]->${h.to}` : 'none'}`);
  g.clickColumn(h.from, h.startIdx);
  g.clickColumn(h.to);
  ok(g.stateSignature() !== sig0, 'ref6 move changes stateSignature');
  ok(g.undo(), 'ref6 undo succeeds');
  ok(g.G.undoLeft === 2, 'ref6 undo decrements undoLeft to 2');
}

// Variable row count (maxRope = 4 and maxRope = 6) custom level solver tests
testSolve('custom 4-row level', buildRandomLevel({ seed: 42, totalPots: 6, visibleCols: 5, numColors: 4, maxRope: 4, whiteCount: 2, mysteryRate: 0.1 }));
testSolve('custom 6-row level', buildRandomLevel({ seed: 77, totalPots: 6, visibleCols: 6, numColors: 4, maxRope: 6, whiteCount: 2, mysteryRate: 0.1 }));

// Capacity toast test (when dropping mixed stack exceeding target free slots)
{
  const capLevel = {
    id: 'cap_test', levelNum: 1, title: 'Cap', maxRope: 5, totalTargetPots: 1, preCompleted: [], initialCoins: 100, streakCount: 1, showStreakIntro: false, maxVisibleCols: 3,
    initialPots: [
      { potColor: 'red', flowers: [{ color: 'red', hidden: false }, { color: 'red', hidden: false }, { color: 'red', hidden: false }, { color: 'blue', hidden: false }] },
      { potColor: 'white', flowers: [{ color: 'blue', hidden: false }, { color: 'red', hidden: false }] },
    ],
    queuePots: [],
  };
  const gc = createGame(capLevel, {}, null);
  gc.clickColumn(1, 0); // select [blue, red] (2 flowers)
  const r = gc.clickColumn(0); // col 0 only has 1 free slot, top is blue -> capacity exceeded!
  ok(r.action === 'capacity' && gc.G.capacityToast && gc.G.capacityToast.text === '这根绳放不下这么多花。',
    'capacity warning toast triggers cleanly when mixed stack exceeds free slots');
}

// 1) Validate ALL 1,389 deduplicated levels from Feishu 关卡总表 (zero duplicate layouts)!
{
  let totalChecked = 0, invalidCount = 0, dupLayoutCount = 0;
  const badSamples = [];
  for (const src of MASTER_SOURCES) {
    const list = getMasterList(src.id);
    ok(list.length === src.count, `Feishu source ${src.zh}: count=${list.length} (expected ${src.count})`);
    const seen = new Set();
    for (const entry of list) {
      if (seen.has(entry.layout)) dupLayoutCount++;
      seen.add(entry.layout);
      const L = compileMasterLevel(entry);
      const v = validateLevel(L);
      totalChecked++;
      if (!v.ok) {
        invalidCount++;
        if (badSamples.length < 5) badSamples.push(`seq=${entry.seq}(${src.zh}#${entry.localIndex}): ${v.errors.join(', ')}`);
      }
    }
  }
  ok(dupLayoutCount === 0, `Feishu 关卡总表 all ${totalChecked} levels have unique layouts (dups=${dupLayoutCount})`);
  ok(totalChecked === 1389 && invalidCount === 0,
    `Feishu 关卡总表 all ${totalChecked} levels validated (invalid=${invalidCount}${badSamples.length ? ' | ' + badSamples.join(' ; ') : ''})`);

  // 1b) Verify ZERO circular refill-queue deadlocks across ALL 1,389 Feishu levels!
  let waveDeadlocks = 0;
  for (const src of MASTER_SOURCES) {
    for (const entry of getMasterList(src.id)) {
      const L = compileMasterLevel(entry);
      const allPots = [...L.initialPots, ...L.queuePots];
      const potCnt = {}, flwCnt = {};
      for (const p of L.initialPots) {
        if (p.potColor !== 'white') potCnt[p.potColor] = (potCnt[p.potColor] || 0) + 1;
        for (const f of p.flowers) flwCnt[f.color] = (flwCnt[f.color] || 0) + 1;
      }
      let cleared = 0, qi = 0, stuck = false;
      while (cleared < L.totalTargetPots) {
        const c = Object.keys(potCnt).find(col => {
          const t = allPots.find(p => p.potColor === col)?.targetCount || L.maxRope;
          return potCnt[col] > 0 && (flwCnt[col] || 0) >= t;
        });
        if (!c) { stuck = true; break; }
        const t = allPots.find(p => p.potColor === c)?.targetCount || L.maxRope;
        potCnt[c]--;
        flwCnt[c] -= t;
        cleared++;
        if (qi < L.queuePots.length) {
          const nq = L.queuePots[qi++];
          if (nq.potColor !== 'white') potCnt[nq.potColor] = (potCnt[nq.potColor] || 0) + 1;
          for (const f of nq.flowers) flwCnt[f.color] = (flwCnt[f.color] || 0) + 1;
        }
      }
      if (stuck) waveDeadlocks++;
    }
  }
  ok(waveDeadlocks === 0, `Feishu 关卡总表 all ${totalChecked} levels wave-deadlock-free (deadlocks=${waveDeadlocks})`);
}

// 2) End-to-end solver verification across ALL 6 Feishu sources (incl. regression for 主线 #19 / #37 / 特殊挑战v2 #19 / #38)!
testSolve('Feishu 主线 #1 (3行基础)', compileMasterLevel(getMasterEntry('main', 1)));
testSolve('Feishu 主线 #2 (4行5色)', compileMasterLevel(getMasterEntry('main', 2)));
testSolve('Feishu 主线 #3 (4行补入)', compileMasterLevel(getMasterEntry('main', 3)));
testSolve('Feishu 主线 #6 (5行问号+补入)', compileMasterLevel(getMasterEntry('main', 6)));
testSolve('Feishu 主线 #19 (回归: 原第5盆后循环锁死)', compileMasterLevel(getMasterEntry('main', 19)));
testSolve('Feishu 主线 #23 (回归: 12盆通关结算)', compileMasterLevel(getMasterEntry('main', 23)));
testSolve('Feishu 主线 #37 (回归: 补入尾盆防锁死)', compileMasterLevel(getMasterEntry('main', 37)));
testSolve('Feishu 阳光融冰 #1 (冰块+补入)', compileMasterLevel(getMasterEntry('sun_ice', 1)));
testSolve('Feishu 冰封 #1 (冻结+补入)', compileMasterLevel(getMasterEntry('frozen', 1)));
testSolve('Feishu 特殊挑战v1 #1 (8行深绳)', compileMasterLevel(getMasterEntry('challenge1', 1)));
testSolve('Feishu 特殊挑战v2 #1 (6行多盆)', compileMasterLevel(getMasterEntry('challenge2', 1)));
testSolve('Feishu 特殊挑战v2 #19 (回归: 6行补入5花消)', compileMasterLevel(getMasterEntry('challenge2', 19)));
testSolve('Feishu 特殊挑战v2 #20 (8行混编)', compileMasterLevel(getMasterEntry('challenge2', 20)));
testSolve('Feishu 特殊挑战v2 #38 (回归: 7色补入)', compileMasterLevel(getMasterEntry('challenge2', 38)));
testSolve('Feishu 备用关 #1 (问号+补入)', compileMasterLevel(getMasterEntry('backup', 1)));

// Regression: mid-bloom sprout/fly move + Undo MUST preserve total pot conservation & trigger win (fixes 11/12 stuck bug!)
{
  const mkMiniLevel = () => ({
    title: 'UndoBloomRegression',
    maxRope: 4,
    totalTargetPots: 3,
    preCompleted: [],
    initialPots: [
      { potColor: 'white', targetCount: 4, flowers: [] },
      { potColor: 'red', targetCount: 4, flowers: [{ color: 'red' }, { color: 'red' }, { color: 'red' }] },
      { potColor: 'blue', targetCount: 4, flowers: [{ color: 'blue' }, { color: 'blue' }, { color: 'blue' }, { color: 'red' }] },
    ],
    queuePots: [
      { potColor: 'yellow', targetCount: 4, flowers: [{ color: 'yellow' }, { color: 'yellow' }, { color: 'yellow' }, { color: 'yellow' }, ] },
    ],
  });
  // Ensure 4 blue flowers total: put 4th blue on white pot
  const lvSprout = mkMiniLevel();
  lvSprout.initialPots[0].flowers.push({ color: 'blue' });
  const g1 = createGame(lvSprout, { flyDurMs: 120, bloomZipMs: 200, bloomPopMs: 420, bloomFlyMs: 580 }, null);
  const countTotal = g =>
    g.G.pots.filter(p => p.potColor !== 'white').length +
    g.G.queue.filter(p => p.potColor !== 'white').length +
    g.G.completedColors.length +
    g.G.bloomingPots.filter(bp => bp.removedFromRack).length;

  // Move 1: complete red pot (move bottom red from col 2 -> col 1)
  ok(g1.moveCol(2, 1, 3), 'sprout-undo test: move 1 completes red pot');
  // Step until red pot enters 'sprout' (removedFromRack === true, NOT yet in completedColors!)
  let enteredSprout = false;
  for (let i = 0; i < 80; i++) {
    g1.step(0.03);
    if (g1.G.bloomingPots.some(bp => bp.potColor === 'red' && bp.removedFromRack && bp.phase === 'sprout')) {
      enteredSprout = true;
      break;
    }
  }
  ok(enteredSprout, 'sprout-undo test: red pot entered sprout with removedFromRack=true');
  // Move 2 DURING sprout window (snapshots state while red pot is mid-flight!)
  ok(g1.moveCol(0, 1, 0), 'sprout-undo test: move 2 during sprout (blue -> blue pot)');
  ok(g1.undo(), 'sprout-undo test: undo after mid-sprout move succeeds');
  ok(countTotal(g1) === 3, `sprout-undo test: pot conservation exact after undo (total=${countTotal(g1)}, completed=${g1.G.completedColors.length})`);
  // Finish remaining blue pot & verify win settles!
  ok(g1.moveCol(0, 1, 0), 'sprout-undo test: redo blue move');
  for (let i = 0; i < 160; i++) g1.step(0.05);
  ok(g1.G.won && g1.G.completedColors.length === 3, `sprout-undo test: win triggers cleanly (won=${g1.G.won}, completed=${g1.G.completedColors.length}/3)`);

  // Case B: move DURING pulse (removedFromRack === false) + Undo must re-bloom restored solved pot
  const lvPulse = mkMiniLevel();
  lvPulse.initialPots[0].flowers.push({ color: 'blue' });
  const g2 = createGame(lvPulse, { flyDurMs: 120, bloomZipMs: 250, bloomPopMs: 300, bloomFlyMs: 300 }, null);
  ok(g2.moveCol(2, 1, 3), 'pulse-undo test: complete red pot');
  let enteredPulse = false;
  for (let i = 0; i < 40; i++) {
    g2.step(0.02);
    if (g2.G.bloomingPots.some(bp => bp.potColor === 'red' && !bp.removedFromRack && bp.phase === 'pulse')) {
      enteredPulse = true;
      break;
    }
  }
  ok(enteredPulse, 'pulse-undo test: red pot entered pulse with removedFromRack=false');
  ok(g2.moveCol(0, 2, 0), 'pulse-undo test: move during pulse (blue -> blue pot)');
  ok(g2.undo(), 'pulse-undo test: undo restores solved red pot and re-triggers bloom');
  ok(g2.G.bloomingPots.length >= 1, `pulse-undo test: restored solved pot immediately re-blooms (blooming=${g2.G.bloomingPots.length})`);
  for (let i = 0; i < 80; i++) g2.step(0.05);
  ok(g2.moveCol(0, 1, 0), 'pulse-undo test: finish blue pot');
  for (let i = 0; i < 160; i++) g2.step(0.05);
  ok(g2.G.won && g2.G.completedColors.length === 3, `pulse-undo test: win triggers cleanly (won=${g2.G.won}, completed=${g2.G.completedColors.length}/3)`);
}

// Physics & wind field parameter verification
{
  const S = { windEnabled: true, windStrength: 24, windSpeed: 2.2, windGust: 1.0, windDir: 1, introSwing: 0, rackCloseMs: 600 };
  const gw = createGame(buildRef6Level(), S, null);
  for (let i = 0; i < 40; i++) gw.step(0.03);
  ok(gw.G.pots[0].bendX > 8 && gw.G.pots[0].tipX > 16, `wind field (+1 right, 24px) bends rope cleanly (bendX=${gw.G.pots[0].bendX.toFixed(1)}, tipX=${gw.G.pots[0].tipX.toFixed(1)})`);
  S.windEnabled = false;
  for (let i = 0; i < 90; i++) gw.step(0.03);
  ok(Math.abs(gw.G.pots[0].bendX) < 0.25 && Math.abs(gw.G.pots[0].tipX) < 0.35, `windEnabled=false settles rope dead still (bendX=${gw.G.pots[0].bendX.toFixed(2)})`);
}

console.log(fails ? `LOGIC FAIL (${fails})` : 'LOGIC ALL PASS');
process.exit(fails ? 1 : 0);
