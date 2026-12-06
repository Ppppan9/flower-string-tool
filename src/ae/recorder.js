// 导出 After Effects 工程（严格遵循 ref/TOOLKIT_STANDARD.md §3）
// 每帧采样 scene items（背景、木横梁、每个花盆、每朵花、盛开花束、赞美艺术字、金币、手指），
// 每个独立元素连续出现段 = 一个独立带关键帧图层；音频导出混合音轨 + 逐事件预合成 + 主合成标记。

import { makeZip } from './zip.js';
import JSX_TEXT from './build_ae_project.jsx';
import README_TEXT from './README_AE.md';
import { renderSfxOffline, encodeWav, SFX_NAMES, SFX_DUR } from '../audio.js';
import { DW, DH } from '../game.js';

const r3 = v => Math.round(v * 1000) / 1000;
const r4 = v => Math.round(v * 10000) / 10000;
const rnd = v => Array.isArray(v) ? v.map(x => Math.round(x * 100) / 100) : Math.round(v * 100) / 100;

const LABEL = {
  background: 15,
  wood: 14,
  pot: 2,
  flw: 9,
  blm: 11,
  prs: 3,
  coin: 10,
  hand: 12,
  audio: 16,
  ui: 15,
};

function labelOf(id) {
  const k = id.split('_')[0];
  return LABEL[k] ?? LABEL.ui;
}

function folderOf(asset) {
  if (asset.startsWith('flower_') || asset === 'mystery' || asset.startsWith('petal_')) return 'flowers';
  if (asset.startsWith('pot_') || asset.startsWith('bloom_')) return 'pots';
  return 'ui';
}

function layerName(id, asset, zh) {
  if (id === 'background') return zh ? '背景' : 'Background';
  if (id === 'wood_rack') return zh ? '木横梁' : 'WoodRack';
  if (id === 'hand') return zh ? '手指' : 'Hand';
  if (id === 'disclaimer') return zh ? '免责声明' : 'Disclaimer';
  if (id === 'end_card') return zh ? '结束页' : 'End card';
  const [prefix, num] = id.split('_');
  const map = {
    pot: [zh ? '花盆' : 'Pot'],
    flw: [zh ? '花朵' : 'Flower'],
    blm: [zh ? '盛开花束' : 'BloomPot'],
    prs: [zh ? '赞美文字' : 'Praise'],
    coin: [zh ? '金币' : 'Coin'],
  };
  const base = map[prefix] ? map[prefix][0] : prefix;
  return `${base}_${num || asset}`;
}

export function createAERecorder(api) {
  let R = null;
  let lastRec = null;

  function start() {
    const E = api.env();
    R = {
      t0: api.now(),
      lastT: 0,
      frames: 0,
      tracks: new Map(),
      sfx: [],
      S: { ...E.S },
      A: E.A,
      handImg: E.handImg,
    };
    api.sfx.hook = (name, o) => {
      if (R) R.sfx.push({ t: Math.max(0, (api.now() - R.t0) / 1000), name, combo: o && o.combo, dur: o && o.dur });
    };
  }

  function stop() {
    const r = R;
    R = null;
    if (r && r.frames >= 2) lastRec = r;
    return r;
  }

  function isRecording() {
    return !!R;
  }

  function elapsed() {
    return R ? Math.max(0, (api.now() - R.t0) / 1000) : 0;
  }

  function getLast() {
    return R || lastRec;
  }

  function sample(now, items) {
    if (!R) return;
    const E = api.env();
    R.A = E.A;
    R.handImg = E.handImg;
    const t = Math.max(R.lastT + (R.frames > 0 ? 1e-4 : 0), (now - R.t0) / 1000);
    const f = R.frames;
    for (const it of items) {
      const key = it.id + '|' + it.asset;
      let tr = R.tracks.get(key);
      if (!tr) {
        tr = { id: it.id, asset: it.asset, z: it.z, s: [], order: R.tracks.size };
        R.tracks.set(key, tr);
      }
      tr.s.push([t, r3(it.x), r3(it.y), r3(it.sx), r3(it.sy), r3(it.rot), r3(it.op), f, r3(it.z)]);
    }
    R.lastT = t;
    R.frames++;
  }

  async function exportZip(rec = null, So = null) {
    rec = rec || R || lastRec;
    if (!rec || rec.frames < 2) throw new Error('没有可导出的 AE 记录：请先点击「● 开始记录」或运行自动通关');

    const E = api.env();
    const S = So ? { ...rec.S, ...So } : rec.S;
    const fps = +S.aeFps || 30;
    const bake = S.aeSampling === 'bake';
    const zh = S.aeNames !== 'en';
    const D = Math.max(1 / fps, Math.ceil((rec.lastT + 1 / fps) * fps - 1e-6) / fps);

    const assets = [];
    const assetFiles = [];
    const pending = [];
    const used = new Map();

    const folders = [
      { id: 'root', name: zh ? '串花排序_AE工程' : 'SortStreak_AE' },
      { id: 'img', name: zh ? '素材' : 'Assets', parent: 'root' },
      { id: 'pots', name: zh ? '花盆' : 'Pots', parent: 'img' },
      { id: 'flowers', name: zh ? '花朵' : 'Flowers', parent: 'img' },
      { id: 'ui', name: zh ? '界面' : 'UI', parent: 'img' },
      { id: 'aud', name: zh ? '音频' : 'Audio', parent: 'root' },
      { id: 'pre', name: zh ? '预合成' : 'Precomps', parent: 'root' },
    ];

    const toPng = canvas => new Promise(res => {
      canvas.toBlob(b => b.arrayBuffer().then(a => res(new Uint8Array(a))), 'image/png');
    });

    function assetFor(key) {
      if (used.has(key)) return used.get(key);
      let c, w, h, ax, ay;
      if (key === 'hand' && rec.handImg) {
        const img = rec.handImg;
        c = document.createElement('canvas');
        c.width = img.naturalWidth || 200;
        c.height = img.naturalHeight || 200;
        c.getContext('2d').drawImage(img, 0, 0);
        w = c.width;
        h = c.height;
        ax = (S.handAnchorX ?? 0.2204) * w;
        ay = (S.handAnchorY ?? 0.0367) * h;
      } else {
        const a = rec.A[key];
        if (!a) return null;
        c = a.c;
        w = a.w;
        h = a.h;
        ax = a.ax;
        ay = a.ay;
      }
      const file = 'assets/' + key + '.png';
      const o = { id: key, file, folder: folderOf(key), w: c.width, h: c.height, name: key + '.png', kx: c.width / w, ky: c.height / h, ax, ay, logicalW: w, logicalH: h };
      assets.push(o);
      pending.push(toPng(c).then(data => assetFiles.push({ name: file, data })));
      used.set(key, o);
      return o;
    }

    function resample(s) {
      const f0 = Math.round(s[0][0] * fps);
      const f1 = Math.max(f0, Math.round(s[s.length - 1][0] * fps));
      const out = [];
      let j = 0;
      for (let f = f0; f <= f1; f++) {
        const tau = f / fps;
        while (j < s.length - 2 && s[j + 1][0] <= tau + 1e-9) j++;
        const a = s[j], b = s[j + 1] || a;
        const u = b[0] > a[0] ? Math.min(1, Math.max(0, (tau - a[0]) / (b[0] - a[0]))) : 0;
        out.push({ t: tau, v: a.map((x, i) => (i === 0 ? tau : x + (b[i] - x) * u)) });
      }
      return { f0, f1, list: out };
    }

    function prop(fr, get, tol) {
      const t = fr.list.map(o => o.t);
      const vv = fr.list.map(o => get(o.v));
      const same = (a, b, e) => (Array.isArray(a) ? a.every((x, i) => Math.abs(x - b[i]) <= e) : Math.abs(a - b) <= e);
      if (vv.every(x => same(x, vv[0], 1e-6))) return rnd(vv[0]);
      let keep;
      if (bake) {
        keep = vv.map((_, i) => i);
      } else {
        keep = [0];
        let a = 0;
        for (let b = 2; b < vv.length; b++) {
          let ok = true;
          for (let m = a + 1; m < b && ok; m++) {
            const u = (t[m] - t[a]) / (t[b] - t[a]);
            const lin = Array.isArray(vv[a]) ? vv[a].map((x, i) => x + (vv[b][i] - x) * u) : vv[a] + (vv[b] - vv[a]) * u;
            ok = same(lin, vv[m], tol);
          }
          if (!ok) {
            keep.push(b - 1);
            a = b - 1;
          }
        }
        if (vv.length > 1) keep.push(vv.length - 1);
      }
      return { t: keep.map(i => r4(t[i])), v: keep.map(i => rnd(vv[i])) };
    }

    const segs = [];
    for (const tr of rec.tracks.values()) {
      let a = 0;
      for (let i = 1; i <= tr.s.length; i++) {
        if (i === tr.s.length || tr.s[i][7] !== tr.s[i - 1][7] + 1) {
          const s = tr.s.slice(a, i);
          segs.push({ tr, id: tr.id, asset: tr.asset, z: s[0][8] ?? tr.z, s });
          a = i;
        }
      }
    }
    segs.sort((p, q) => p.z - q.z || p.tr.order - q.tr.order || p.s[0][0] - q.s[0][0]);

    const layers = [];
    const comps = [];
    const markers = [];
    const segCount = new Map();
    segs.forEach(g => segCount.set(g.id + '|' + g.asset, (segCount.get(g.id + '|' + g.asset) || 0) + 1));
    const segIdx = new Map();

    for (const g of segs) {
      const a = assetFor(g.asset);
      if (!a) continue;
      const fr = resample(g.s);
      const tin = fr.f0 / fps;
      const last = g.s[g.s.length - 1];
      const nextT = rec.frames - 1 > last[7] ? last[0] + 1 / fps : D;
      const tout = Math.min(D, Math.max(tin + 1 / fps, Math.round(nextT * fps) / fps));
      const k = g.id + '|' + g.asset;
      const n = (segIdx.get(k) || 0) + 1;
      segIdx.set(k, n);
      const nm = layerName(g.id, g.asset, zh) + (segCount.get(k) > 1 ? ` #${n}` : '');

      layers.push({
        name: nm,
        src: { asset: a.id },
        in: r4(tin),
        out: r4(tout),
        label: labelOf(g.id),
        tr: {
          anchor: [rnd(a.ax * a.kx), rnd(a.ay * a.ky)],
          position: prop(fr, e => [e[1], e[2]], 0.25),
          scale: prop(fr, e => [(e[3] * 100) / a.kx, (e[4] * 100) / a.ky], 0.25),
          rotation: prop(fr, e => (e[5] * 180) / Math.PI, 0.2),
          opacity: prop(fr, e => Math.max(0, Math.min(100, e[6] * 100)), 0.5),
        },
      });
    }

    // 音频
    const audioFiles = [];
    const ZH = n => (SFX_NAMES[n] || [0, n])[1];
    if (S.aeAudio !== 'none' && rec.sfx.length) {
      try {
        if (S.aeAudio === 'both' || S.aeAudio === 'mixed') {
          const buf = await renderSfxOffline(rec.sfx, D, S);
          if (buf) {
            audioFiles.push({ name: 'audio/mix.wav', data: encodeWav(buf) });
            assets.push({ id: 'mix', file: 'audio/mix.wav', folder: 'aud', name: 'mix.wav' });
            layers.push({ name: zh ? '混合音轨' : 'Mixed audio', src: { asset: 'mix' }, label: LABEL.audio });
          }
        }
        if (S.aeAudio === 'both' || S.aeAudio === 'events') {
          const kinds = new Map();
          rec.sfx.forEach(e => {
            const k = e.name;
            if (!kinds.has(k)) kinds.set(k, e);
            e.k = k;
          });
          for (const [k, e] of kinds) {
            const buf = await renderSfxOffline([{ t: 0, name: e.name, combo: e.combo, dur: e.dur }], (SFX_DUR[e.name] || 0.4) + 0.2, S);
            if (!buf) continue;
            audioFiles.push({ name: `audio/sfx_${k}.wav`, data: encodeWav(buf) });
            assets.push({ id: 'sfx_' + k, file: `audio/sfx_${k}.wav`, folder: 'aud', name: `sfx_${k}.wav` });
          }
          const al = rec.sfx.map((e, i) => {
            const st = r4(e.t);
            return { name: `${zh ? '音效' : 'SFX'} ${i + 1} ${zh ? ZH(e.name) : e.name}`, src: { asset: 'sfx_' + e.k }, start: st, in: st, label: LABEL.audio };
          });
          comps.push({ id: 'sfx', name: zh ? '音效_逐事件' : 'SFX events', w: DW, h: DH, duration: D, fps, folder: 'pre', layers: al });
          layers.push({ name: zh ? '音效_逐事件' : 'SFX events', src: { comp: 'sfx' }, label: LABEL.audio });
        }
      } catch (e) {
        console.warn('ae audio export', e);
      }
    }
    for (const e of rec.sfx) markers.push([r4(e.t), zh ? ZH(e.name) : e.name]);

    const d = new Date();
    const p2 = x => String(x).padStart(2, '0');
    const stamp = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;

    comps.push({
      id: 'main',
      name: zh ? '主合成_串花排序' : 'Main_SortStreak',
      w: DW,
      h: DH,
      duration: D,
      fps,
      folder: 'root',
      bg: [0.95, 0.92, 0.86],
      layers,
      markers,
    });

    const [CW2, CH2] = S.aeSize && S.aeSize !== 'canvas' ? S.aeSize.split('x').map(Number) : [E.canvas.width, E.canvas.height];
    const K = Math.round((CW2 / DW) * 1e6) / 1e6;
    if (K !== 1) {
      const mul = (P, f) => (P == null ? P : Array.isArray(P) ? P.map(x => x * f) : P.t ? { ...P, v: P.v.map(x => (Array.isArray(x) ? x.map(y => y * f) : x * f)) } : P);
      for (const c of comps) {
        c.w = CW2;
        c.h = CH2;
        for (const l of c.layers) {
          if (l.tr) {
            l.tr.position = mul(l.tr.position, K);
            l.tr.scale = mul(l.tr.scale, K);
          }
        }
      }
    }

    const keyCount = p => (p && typeof p === 'object' && !Array.isArray(p) && p.t ? p.t.length : 0);
    const stats = { comps: comps.length, layers: 0, keys: 0, perComp: {}, sfx: rec.sfx.length };
    for (const c of comps) {
      stats.perComp[c.id] = c.layers.length;
      stats.layers += c.layers.length;
      for (const l of c.layers) {
        if (l.tr) {
          for (const k of ['position', 'scale', 'rotation', 'opacity']) {
            const kc = keyCount(l.tr[k]);
            if (kc > 1) stats.keys += kc;
          }
        }
      }
    }

    const timeline = {
      meta: {
        tool: 'sort-streak-tool',
        format: 1,
        created: d.toISOString(),
        fps,
        width: CW2,
        height: CH2,
        duration: D,
        canvas: [E.canvas.width, E.canvas.height],
        sampling: bake ? 'bake' : 'reduce',
        scale: K,
        names: zh ? 'zh' : 'en',
        saveAep: S.aeSaveAep !== false,
        aepName: `sort-streak-tool_${stamp}.aep`,
        newProject: true,
        stats,
        note: '图层从下到上排列；时间单位秒；位置/锚点单位像素（合成坐标）；缩放为百分比',
      },
      folders,
      assets: assets.map(({ id, file, folder, w, h, name }) => ({ id, file, folder, w, h, name })),
      comps,
      mainComp: 'main',
    };

    await Promise.all(pending);
    const enc = new TextEncoder();
    const fileList = [
      { name: 'build_ae_project.jsx', data: enc.encode(JSX_TEXT) },
      { name: 'timeline.json', data: enc.encode(JSON.stringify(timeline)) },
      { name: 'README_AE.md', data: enc.encode(README_TEXT) },
      ...assetFiles,
      ...audioFiles,
    ];
    return {
      blob: makeZip(fileList),
      name: `sort-streak-tool_ae_export_${stamp}.zip`,
      timeline,
      fileList,
      segs,
      assetMap: used,
      stats,
    };
  }

  return { start, stop, isRecording, elapsed, getLast, sample, exportZip };
}
