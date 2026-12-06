// 可视化关卡搭建器（支持行列/盆数/花色/白盆/盲盒参数设置、随机生成花朵、单个花朵拖放交换与画笔编辑、实时配色校验与自动配平）
import { COLORS, COLOR_ORDER, MAX_ROPE, buildRandomLevel, validateLevel } from './level.js';

export function createLevelBuilder({ getSprites, getSettings, onApply, toast }) {
  const modal = document.getElementById('levelBuilderModal');
  if (!modal) return { open: () => {}, close: () => {}, isOpen: () => false };

  const els = {
    cols: document.getElementById('lbCols'),
    rows: document.getElementById('lbRows'),
    totalPots: document.getElementById('lbTotalPots'),
    colors: document.getElementById('lbColors'),
    whites: document.getElementById('lbWhites'),
    mystery: document.getElementById('lbMystery'),
    title: document.getElementById('lbTitle'),
    swatches: document.getElementById('lbSwatches'),
    initialGrid: document.getElementById('lbInitialGrid'),
    queueGrid: document.getElementById('lbQueueGrid'),
    balanceBar: document.getElementById('lbBalanceBar'),
    btnRandom: document.getElementById('lbBtnRandom'),
    btnAutoBalance: document.getElementById('lbBtnAutoBalance'),
    btnClearFlowers: document.getElementById('lbBtnClearFlowers'),
    btnAddInitPot: document.getElementById('lbBtnAddInitPot'),
    btnAddQueuePot: document.getElementById('lbBtnAddQueuePot'),
    btnApply: document.getElementById('lbBtnApply'),
    btnClose: document.getElementById('lbBtnClose'),
    btnCancel: document.getElementById('lbBtnCancel'),
  };

  let draft = null; // { title, maxRope, initialPots: [...], queuePots: [...], totalTargetPots }
  let activeTool = 'move'; // 'move' | 'mystery' | 'erase' | colorId
  let selectedSlot = null; // { list: 'initial'|'queue', potIdx, slotIdx } (用于点击交换)
  let dragPayload = null;  // { kind: 'slot'|'palette', ... }
  let thumbCache = null;
  let thumbSpriteRef = null;

  function getFlowerThumbs() {
    const A = getSprites();
    if (thumbCache && thumbSpriteRef === A) return thumbCache;
    thumbSpriteRef = A;
    thumbCache = {};
    for (const c of COLOR_ORDER) {
      if (A['flower_' + c]) thumbCache[c] = A['flower_' + c].c.toDataURL('image/png');
    }
    if (A.mystery) thumbCache.mystery = A.mystery.c.toDataURL('image/png');
    return thumbCache;
  }

  function cloneLevelToDraft(L) {
    const maxRope = Math.max(3, Math.min(8, L.maxRope || MAX_ROPE));
    const mapPot = p => ({
      potColor: p.potColor || 'white',
      flowers: (p.flowers || []).slice(0, maxRope).map(f => ({
        color: f.color,
        hidden: !!f.hidden,
        ice: !!f.ice,
        frozen: !!f.frozen,
      })),
    });
    const initialPots = (L.initialPots || []).map(mapPot);
    const queuePots = (L.queuePots || []).map(mapPot);
    const totalTargetPots = [...initialPots, ...queuePots].filter(p => p.potColor !== 'white').length;
    return {
      title: L.title || '自定义关卡',
      maxRope,
      initialPots,
      queuePots,
      totalTargetPots,
      initialCoins: L.initialCoins ?? 410,
      preCompleted: [],
    };
  }

  function readParams() {
    return {
      cols: Math.max(4, Math.min(7, +els.cols.value || 6)),
      maxRope: Math.max(3, Math.min(8, +els.rows.value || 5)),
      totalPots: Math.max(4, Math.min(14, +els.totalPots.value || 8)),
      colorCount: Math.max(3, Math.min(10, +els.colors.value || 6)),
      whiteCount: Math.max(1, Math.min(3, +els.whites.value || 2)),
      mysteryRate: Math.max(0, Math.min(0.45, (+els.mystery.value || 0) / 100)),
      title: (els.title.value || '').trim() || '自定义关卡',
    };
  }

  function syncParamsFromDraft() {
    if (!draft) return;
    const colored = [...draft.initialPots, ...draft.queuePots].filter(p => p.potColor !== 'white');
    const whites = draft.initialPots.filter(p => p.potColor === 'white');
    const colorSet = new Set(colored.map(p => p.potColor));
    els.cols.value = Math.max(4, Math.min(7, draft.initialPots.length || 6));
    els.rows.value = draft.maxRope || 5;
    els.totalPots.value = Math.max(4, Math.min(14, colored.length || 8));
    els.colors.value = Math.max(3, Math.min(10, colorSet.size || 6));
    els.whites.value = Math.max(1, Math.min(3, whites.length || 2));
    els.title.value = draft.title || '自定义关卡';
  }

  function generateRandom() {
    const p = readParams();
    const seed = Math.floor(Math.random() * 90000) + 1000;
    const L = buildRandomLevel({
      seed,
      totalPots: p.totalPots,
      visibleCols: p.cols,
      numColors: p.colorCount,
      mysteryRate: p.mysteryRate,
      maxRope: p.maxRope,
      whiteCount: p.whiteCount,
      title: p.title,
    });
    draft = cloneLevelToDraft(L);
    selectedSlot = null;
    renderAll();
  }

  function getList(listName) {
    return listName === 'queue' ? draft.queuePots : draft.initialPots;
  }

  function computeBalance() {
    const allPots = [...draft.initialPots, ...draft.queuePots];
    const need = {};
    const have = {};
    for (const p of allPots) {
      if (p.potColor !== 'white') need[p.potColor] = (need[p.potColor] || 0) + draft.maxRope;
      for (const f of p.flowers) {
        have[f.color] = (have[f.color] || 0) + 1;
      }
    }
    const keys = Array.from(new Set([...Object.keys(need), ...Object.keys(have)]));
    let balanced = keys.length > 0;
    let totalNeed = 0, totalHave = 0;
    for (const k of keys) {
      const n = need[k] || 0;
      const h = have[k] || 0;
      totalNeed += n;
      totalHave += h;
      if (n !== h) balanced = false;
    }
    const hasEmptyBuffer = draft.initialPots.some(p => p.flowers.length < draft.maxRope);
    return { keys, need, have, totalNeed, totalHave, balanced, hasEmptyBuffer };
  }

  // 一键自动配平花朵数量（补齐缺少的花色、裁掉多出的花色，让关卡 100% 合法可解！）
  function autoBalanceFlowers() {
    const allPots = [...draft.initialPots, ...draft.queuePots];
    const need = {};
    const have = {};
    for (const p of allPots) {
      if (p.potColor !== 'white') need[p.potColor] = (need[p.potColor] || 0) + draft.maxRope;
      for (const f of p.flowers) have[f.color] = (have[f.color] || 0) + 1;
    }
    // 1) 移除多余花朵（从后往前优先删）
    const surplus = {};
    for (const c of COLOR_ORDER) {
      const diff = (have[c] || 0) - (need[c] || 0);
      if (diff > 0) surplus[c] = diff;
    }
    for (let pi = allPots.length - 1; pi >= 0; pi--) {
      const flws = allPots[pi].flowers;
      for (let si = flws.length - 1; si >= 0; si--) {
        const c = flws[si].color;
        if (surplus[c] > 0) {
          flws.splice(si, 1);
          surplus[c]--;
        }
      }
    }
    // 2) 收集缺少的花朵并随机分发到有空位的花盆（优先保留 1 个白盆留空）
    const deficit = [];
    for (const c of COLOR_ORDER) {
      const diff = (need[c] || 0) - Math.min(have[c] || 0, need[c] || 0);
      for (let k = 0; k < diff; k++) deficit.push(c);
    }
    // 简单洗牌
    for (let i = deficit.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deficit[i], deficit[j]] = [deficit[j], deficit[i]];
    }
    const firstWhite = draft.initialPots.find(p => p.potColor === 'white');
    for (const c of deficit) {
      const candidates = allPots.filter(p => p.flowers.length < draft.maxRope && p !== firstWhite);
      const pool = candidates.length ? candidates : allPots.filter(p => p.flowers.length < draft.maxRope);
      if (!pool.length) break;
      // 优先放在花少的盆
      pool.sort((a, b) => a.flowers.length - b.flowers.length);
      pool[0].flowers.push({ color: c, hidden: false });
    }
    // 确保每根绳底部的花是明牌
    for (const p of allPots) {
      if (p.flowers.length > 0) p.flowers[p.flowers.length - 1].hidden = false;
    }
    renderAll();
    if (toast) toast('已自动配平所有花色数量');
  }

  function handleSlotDrop(targetListName, targetPotIdx, targetSlotIdx) {
    if (!dragPayload) return;
    const dstPot = getList(targetListName)[targetPotIdx];
    if (!dstPot) return;

    if (dragPayload.kind === 'palette') {
      const color = dragPayload.color;
      if (targetSlotIdx < dstPot.flowers.length) {
        dstPot.flowers[targetSlotIdx].color = color;
      } else if (dstPot.flowers.length < draft.maxRope) {
        dstPot.flowers.push({ color, hidden: false });
      }
      renderAll();
      return;
    }

    if (dragPayload.kind === 'slot') {
      const srcPot = getList(dragPayload.list)[dragPayload.potIdx];
      if (!srcPot || dragPayload.slotIdx >= srcPot.flowers.length) return;
      if (srcPot === dstPot && dragPayload.slotIdx === targetSlotIdx) return;

      if (targetSlotIdx < dstPot.flowers.length) {
        // 两个有花槽位直接互换！
        const tmp = srcPot.flowers[dragPayload.slotIdx];
        srcPot.flowers[dragPayload.slotIdx] = dstPot.flowers[targetSlotIdx];
        dstPot.flowers[targetSlotIdx] = tmp;
      } else {
        // 拖到空槽位：从源列取出并挂到目标列末尾
        if (srcPot === dstPot) {
          const [moved] = srcPot.flowers.splice(dragPayload.slotIdx, 1);
          dstPot.flowers.push(moved);
        } else if (dstPot.flowers.length < draft.maxRope) {
          const [moved] = srcPot.flowers.splice(dragPayload.slotIdx, 1);
          dstPot.flowers.push(moved);
        }
      }
      // 保持末尾花可见
      if (srcPot.flowers.length > 0) srcPot.flowers[srcPot.flowers.length - 1].hidden = false;
      if (dstPot.flowers.length > 0) dstPot.flowers[dstPot.flowers.length - 1].hidden = false;
      selectedSlot = null;
      renderAll();
    }
  }

  function handleSlotClick(listName, potIdx, slotIdx) {
    const pot = getList(listName)[potIdx];
    if (!pot) return;

    if (activeTool === 'erase') {
      if (slotIdx < pot.flowers.length) {
        pot.flowers.splice(slotIdx, 1);
        if (pot.flowers.length > 0) pot.flowers[pot.flowers.length - 1].hidden = false;
        renderAll();
      }
      return;
    }

    if (activeTool === 'mystery') {
      if (slotIdx < pot.flowers.length && slotIdx < pot.flowers.length - 1) {
        pot.flowers[slotIdx].hidden = !pot.flowers[slotIdx].hidden;
        renderAll();
      } else if (slotIdx === pot.flowers.length - 1 && toast) {
        toast('每根绳最底部的花必须明牌显示');
      }
      return;
    }

    if (activeTool === 'move') {
      if (!selectedSlot) {
        if (slotIdx < pot.flowers.length) {
          selectedSlot = { list: listName, potIdx, slotIdx };
          renderAll();
        }
      } else {
        dragPayload = { kind: 'slot', ...selectedSlot };
        handleSlotDrop(listName, potIdx, slotIdx);
        dragPayload = null;
      }
      return;
    }

    // 画笔刷花色
    if (COLORS[activeTool]) {
      if (slotIdx < pot.flowers.length) {
        pot.flowers[slotIdx].color = activeTool;
      } else if (pot.flowers.length < draft.maxRope) {
        pot.flowers.push({ color: activeTool, hidden: false });
      }
      renderAll();
    }
  }

  function renderSwatches() {
    const thumbs = getFlowerThumbs();
    els.swatches.innerHTML = '';

    const makeToolBtn = (id, label, iconHtml, draggableColor = null) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lb-swatch' + (activeTool === id ? ' active' : '');
      b.innerHTML = iconHtml + `<span>${label}</span>`;
      b.addEventListener('click', () => {
        activeTool = id;
        selectedSlot = null;
        renderSwatches();
      });
      if (draggableColor) {
        b.draggable = true;
        b.addEventListener('dragstart', e => {
          dragPayload = { kind: 'palette', color: draggableColor };
          e.dataTransfer.effectAllowed = 'copy';
          try { e.dataTransfer.setData('text/plain', draggableColor); } catch (err) {}
        });
        b.addEventListener('dragend', () => { dragPayload = null; });
      }
      els.swatches.appendChild(b);
    };

    makeToolBtn('move', '拖放/交换', '<span class="lb-ico">✋</span>');
    for (const c of COLOR_ORDER) {
      const label = COLORS[c]?.zh || c;
      const img = thumbs[c] ? `<img src="${thumbs[c]}" alt="${label}">` : `<i style="background:${COLORS[c].petal}"></i>`;
      makeToolBtn(c, label, img, c);
    }
    makeToolBtn('mystery', '盲盒 ?', '<span class="lb-ico">❓</span>');
    makeToolBtn('erase', '擦除', '<span class="lb-ico">🧹</span>');
  }

  function renderPotGrid(container, listName) {
    const pots = getList(listName);
    const thumbs = getFlowerThumbs();
    container.innerHTML = '';

    pots.forEach((pot, potIdx) => {
      const card = document.createElement('div');
      card.className = 'lb-pot-col';

      // 盆头：颜色选择 + 删除按钮
      const head = document.createElement('div');
      head.className = 'lb-pot-head';
      const pal = COLORS[pot.potColor] || COLORS.white;
      head.style.background = pot.potColor === 'white'
        ? 'linear-gradient(#ffffff, #e6e0d4)'
        : `linear-gradient(${pal.potRim}, ${pal.potDark})`;
      head.style.color = pot.potColor === 'white' ? '#5c4429' : '#ffffff';

      const sel = document.createElement('select');
      sel.className = 'lb-pot-sel';
      sel.title = '切换花盆目标颜色';
      for (const cid of ['white', ...COLOR_ORDER]) {
        const opt = document.createElement('option');
        opt.value = cid;
        const shortName = cid === 'white' ? '白盆(空)' : (COLORS[cid].zh.replace(/花$/, '') + '盆');
        opt.textContent = shortName;
        sel.appendChild(opt);
      }
      sel.value = pot.potColor;
      sel.addEventListener('change', () => {
        pot.potColor = sel.value;
        renderAll();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'lb-pot-del';
      delBtn.textContent = '×';
      delBtn.title = '删除该花盆';
      delBtn.addEventListener('click', () => {
        if (listName === 'initial' && pots.length <= 3) {
          if (toast) toast('首屏至少保留 3 个花盆');
          return;
        }
        pots.splice(potIdx, 1);
        selectedSlot = null;
        renderAll();
      });

      head.append(sel, delBtn);
      card.appendChild(head);

      // 垂直挂绳槽位
      const rope = document.createElement('div');
      rope.className = 'lb-rope';
      rope.style.setProperty('--rope-col', pal.rope);

      for (let slotIdx = 0; slotIdx < draft.maxRope; slotIdx++) {
        const flw = pot.flowers[slotIdx] || null;
        const slot = document.createElement('div');
        slot.className = 'lb-slot' + (flw ? ' filled' : ' empty');
        if (selectedSlot && selectedSlot.list === listName && selectedSlot.potIdx === potIdx && selectedSlot.slotIdx === slotIdx) {
          slot.classList.add('selected');
        }

        if (flw) {
          slot.draggable = true;
          const img = document.createElement('img');
          img.src = thumbs[flw.color] || '';
          img.alt = flw.color;
          img.draggable = false;
          slot.appendChild(img);
          if (flw.hidden) {
            const badge = document.createElement('span');
            badge.className = 'lb-hid-badge';
            badge.textContent = '?';
            slot.appendChild(badge);
          }
          slot.title = `${COLORS[flw.color]?.zh || flw.color}（拖动可换位 / 右键切换盲盒）`;
          slot.addEventListener('dragstart', e => {
            dragPayload = { kind: 'slot', list: listName, potIdx, slotIdx };
            slot.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
            try { e.dataTransfer.setData('text/plain', `${listName}:${potIdx}:${slotIdx}`); } catch (err) {}
          });
          slot.addEventListener('dragend', () => {
            slot.classList.remove('dragging');
            dragPayload = null;
          });
          slot.addEventListener('contextmenu', e => {
            e.preventDefault();
            if (slotIdx < pot.flowers.length - 1) {
              flw.hidden = !flw.hidden;
              renderAll();
            }
          });
        } else {
          slot.title = '空位（可拖入花朵或选花色点击放置）';
        }

        slot.addEventListener('dragover', e => {
          e.preventDefault();
          slot.classList.add('dragover');
        });
        slot.addEventListener('dragleave', () => slot.classList.remove('dragover'));
        slot.addEventListener('drop', e => {
          e.preventDefault();
          slot.classList.remove('dragover');
          handleSlotDrop(listName, potIdx, slotIdx);
        });
        slot.addEventListener('click', () => handleSlotClick(listName, potIdx, slotIdx));

        rope.appendChild(slot);
      }

      card.appendChild(rope);
      container.appendChild(card);
    });
  }

  function renderBalance() {
    const bal = computeBalance();
    const pills = bal.keys.map(c => {
      const n = bal.need[c] || 0;
      const h = bal.have[c] || 0;
      const ok = n === h;
      const pal = COLORS[c] || COLORS.red;
      return `<span class="lb-bal-pill ${ok ? 'ok' : 'err'}"><i style="background:${pal.petal}"></i>${pal.zh} ${h}/${n} ${ok ? '✓' : '⚠'}</span>`;
    }).join('');
    const summary = bal.balanced && bal.hasEmptyBuffer
      ? `<strong class="lb-ok-txt">✅ 关卡配色平衡（共 ${bal.totalHave} 朵 / 每绳 ${draft.maxRope} 朵），可直接游玩！</strong>`
      : (!bal.balanced
          ? `<strong class="lb-err-txt">⚠ 尚有花色数量不匹配，可点击「⚖ 自动配平花数」一键修复</strong>`
          : `<strong class="lb-err-txt">⚠ 首屏需要至少保留 1 个空位以便移动</strong>`);
    els.balanceBar.innerHTML = `<div class="lb-bal-summary">${summary}</div><div class="lb-bal-pills">${pills}</div>`;
  }

  function renderAll() {
    if (!draft) return;
    renderSwatches();
    renderPotGrid(els.initialGrid, 'initial');
    renderPotGrid(els.queueGrid, 'queue');
    renderBalance();
  }

  function open(currentLevel) {
    const S = getSettings();
    let base = currentLevel;
    if (S.customLevelJson) {
      try {
        const parsed = JSON.parse(S.customLevelJson);
        if (parsed && Array.isArray(parsed.initialPots)) base = parsed;
      } catch (e) {}
    }
    draft = cloneLevelToDraft(base);
    selectedSlot = null;
    syncParamsFromDraft();
    renderAll();
    modal.classList.add('open');
  }

  function close() {
    modal.classList.remove('open');
  }

  // 行数改变时立即更新槽位数量
  els.rows.addEventListener('change', () => {
    const r = Math.max(3, Math.min(8, +els.rows.value || 5));
    els.rows.value = r;
    if (draft) {
      draft.maxRope = r;
      for (const p of [...draft.initialPots, ...draft.queuePots]) {
        if (p.flowers.length > r) p.flowers.length = r;
        if (p.flowers.length > 0) p.flowers[p.flowers.length - 1].hidden = false;
      }
      renderAll();
    }
  });

  els.title.addEventListener('input', () => {
    if (draft) draft.title = els.title.value.trim() || '自定义关卡';
  });

  els.btnRandom.addEventListener('click', generateRandom);
  els.btnAutoBalance.addEventListener('click', autoBalanceFlowers);
  els.btnClearFlowers.addEventListener('click', () => {
    if (!draft) return;
    for (const p of [...draft.initialPots, ...draft.queuePots]) p.flowers = [];
    renderAll();
  });
  els.btnAddInitPot.addEventListener('click', () => {
    if (!draft) return;
    if (draft.initialPots.length >= 7) {
      if (toast) toast('首屏最多支持 7 列花盆');
      return;
    }
    draft.initialPots.push({ potColor: 'white', flowers: [] });
    els.cols.value = draft.initialPots.length;
    renderAll();
  });
  els.btnAddQueuePot.addEventListener('click', () => {
    if (!draft) return;
    const nextColor = COLOR_ORDER[draft.queuePots.length % COLOR_ORDER.length];
    draft.queuePots.push({ potColor: nextColor, flowers: [] });
    renderAll();
  });

  els.btnApply.addEventListener('click', () => {
    if (!draft) return;
    const bal = computeBalance();
    if (!bal.balanced) {
      if (toast) toast('花色数量尚未配平，请先点击「⚖ 自动配平花数」或补齐花朵');
      return;
    }
    const allColored = [...draft.initialPots, ...draft.queuePots].filter(p => p.potColor !== 'white');
    const finalLevel = {
      id: 'custom',
      title: (els.title.value || '').trim() || '自定义关卡',
      maxRope: draft.maxRope,
      totalTargetPots: allColored.length,
      initialCoins: 410,
      preCompleted: [],
      initialPots: draft.initialPots.map(p => ({
        potColor: p.potColor,
        flowers: p.flowers.map(f => ({ color: f.color, hidden: !!f.hidden })),
      })),
      queuePots: draft.queuePots.map(p => ({
        potColor: p.potColor,
        flowers: p.flowers.map(f => ({ color: f.color, hidden: !!f.hidden })),
      })),
    };
    const check = validateLevel(finalLevel);
    if (!check.ok) {
      if (toast) toast('关卡校验失败：' + (check.errors ? check.errors.join('；') : '数据不合法'));
      return;
    }
    onApply(finalLevel);
    close();
  });

  els.btnClose.addEventListener('click', close);
  els.btnCancel.addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });

  return {
    open,
    close,
    isOpen: () => modal.classList.contains('open'),
    generateRandom,
    autoBalanceFlowers,
  };
}
