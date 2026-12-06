// 轻量级零依赖 glTF 2.0 (.glb) 3D 动画导出器（遵循 ref/TOOLKIT_STANDARD.md §4）
// 复用 AE 录制的同一份时间轴（bake + en + both），将每个元素导出为独立带材质贴图的 3D 层级节点与 TRS/显隐关键帧轨道，
// 附带 scene3d.json + blender_import.py + README_3D.md + timeline.json + audio/*.wav，不引入笨重的 three.js，保持 H5 试玩包超小体积！

import { makeZip } from '../ae/zip.js';
import { DW, DH } from '../game.js';
import PY_TEXT from './blender_import.py';
import README_TEXT from './README_3D.md';

const PX = 0.01; // 1 设计像素 = 0.01 米（720×1280 → 7.2m × 12.8m）
const r5 = x => Math.round(x * 1e5) / 1e5;
const safe = s => String(s).replace(/[^A-Za-z0-9_]/g, '_');

// 构建标准 glTF 2.0 Binary (.glb)
function buildGlbBinary(gltfJson, binChunks) {
  let totalBin = 0;
  for (const ch of binChunks) totalBin += ch.byteLength;
  const binPad = (4 - (totalBin % 4)) % 4;
  const binLength = totalBin + binPad;

  const binBuf = new Uint8Array(binLength);
  let off = 0;
  for (const ch of binChunks) {
    binBuf.set(ch, off);
    off += ch.byteLength;
  }

  gltfJson.buffers = [{ byteLength: binLength }];
  const enc = new TextEncoder();
  const jsonBytes0 = enc.encode(JSON.stringify(gltfJson));
  const jsonPad = (4 - (jsonBytes0.byteLength % 4)) % 4;
  const jsonLength = jsonBytes0.byteLength + jsonPad;
  const jsonBytes = new Uint8Array(jsonLength);
  jsonBytes.set(jsonBytes0, 0);
  for (let i = 0; i < jsonPad; i++) jsonBytes[jsonBytes0.byteLength + i] = 0x20;

  const totalLength = 12 + 8 + jsonLength + 8 + binLength;
  const out = new ArrayBuffer(totalLength);
  const dv = new DataView(out);
  const u8 = new Uint8Array(out);

  // Header: magic "glTF", version 2, length
  dv.setUint32(0, 0x46546c67, true);
  dv.setUint32(4, 2, true);
  dv.setUint32(8, totalLength, true);

  // Chunk 0: JSON
  dv.setUint32(12, jsonLength, true);
  dv.setUint32(16, 0x4e4f534a, true);
  u8.set(jsonBytes, 20);

  // Chunk 1: BIN
  const binHeader = 20 + jsonLength;
  dv.setUint32(binHeader, binLength, true);
  dv.setUint32(binHeader + 4, 0x004e4942, true);
  u8.set(binBuf, binHeader + 8);

  return u8;
}

export async function export3D({ S, ae }) {
  const fps = +S.export3dFps || 30;
  const D = ae.timeline.meta.duration;
  const NF = Math.max(1, Math.round(D * fps));
  const times = [];
  for (let f = 0; f <= NF; f++) times.push(r5(f / fps));

  const fileMap = new Map(ae.fileList.map(f => [f.name, f.data]));
  const segs = ae.segs.filter(g => !(g.id === 'hand' && S.export3dHand === false));

  // Binary buffer builder
  const binChunks = [];
  let binOffset = 0;
  const bufferViews = [];
  const accessors = [];

  function pushBin(uint8, target = undefined) {
    const pad = (4 - (binOffset % 4)) % 4;
    if (pad) {
      binChunks.push(new Uint8Array(pad));
      binOffset += pad;
    }
    const byteOffset = binOffset;
    binChunks.push(uint8);
    binOffset += uint8.byteLength;
    const bv = { buffer: 0, byteOffset, byteLength: uint8.byteLength };
    if (target) bv.target = target;
    bufferViews.push(bv);
    return bufferViews.length - 1;
  }

  function pushFloatAccessor(arr, type, withMinMax = false) {
    const f32 = new Float32Array(arr);
    const bvIdx = pushBin(new Uint8Array(f32.buffer));
    const compCount = type === 'SCALAR' ? 1 : type === 'VEC2' ? 2 : type === 'VEC3' ? 3 : 4;
    const acc = { bufferView: bvIdx, componentType: 5126, count: arr.length / compCount, type };
    if (withMinMax && arr.length >= compCount) {
      const mn = new Array(compCount).fill(Infinity);
      const mx = new Array(compCount).fill(-Infinity);
      for (let i = 0; i < arr.length; i += compCount) {
        for (let k = 0; k < compCount; k++) {
          if (arr[i + k] < mn[k]) mn[k] = arr[i + k];
          if (arr[i + k] > mx[k]) mx[k] = arr[i + k];
        }
      }
      acc.min = mn;
      acc.max = mx;
    }
    accessors.push(acc);
    return accessors.length - 1;
  }

  function pushU16Accessor(arr) {
    const u16 = new Uint16Array(arr);
    const bvIdx = pushBin(new Uint8Array(u16.buffer), 34963);
    accessors.push({ bufferView: bvIdx, componentType: 5123, count: arr.length, type: 'SCALAR' });
    return accessors.length - 1;
  }

  // Shared quad indices & UVs
  const quadIdxAcc = pushU16Accessor([0, 1, 2, 0, 2, 3]);
  const quadUvAcc = pushFloatAccessor([0, 1, 1, 1, 1, 0, 0, 0], 'VEC2');
  const timesAcc = pushFloatAccessor(times, 'SCALAR', true);

  // Embed PNG images & materials
  const images = [];
  const textures = [];
  const materials = [];
  const matByAsset = new Map();

  function materialFor(assetKey) {
    if (matByAsset.has(assetKey)) return matByAsset.get(assetKey);
    const pngBytes = fileMap.get('assets/' + assetKey + '.png');
    if (!pngBytes) return -1;
    const bvIdx = pushBin(pngBytes);
    const imgIdx = images.length;
    images.push({ bufferView: bvIdx, mimeType: 'image/png', name: assetKey });
    const texIdx = textures.length;
    textures.push({ source: imgIdx, sampler: 0 });
    const matIdx = materials.length;
    materials.push({
      name: 'mat_' + assetKey,
      pbrMetallicRoughness: {
        baseColorTexture: { index: texIdx },
        metallicFactor: 0,
        roughnessFactor: 0.9,
      },
      alphaMode: 'BLEND',
      doubleSided: true,
    });
    matByAsset.set(assetKey, matIdx);
    return matIdx;
  }

  const meshes = [];
  const nodes = [];
  const channels = [];
  const samplers = [];
  const sceneNodesMeta = [];
  const opacityCurves = {};

  // Node 0: root, Node 1: perspective camera
  const rootChildren = [1];
  nodes.push({ name: 'sort_streak_root', children: rootChildren });
  const yfov = 0.6; // ~34.4 deg
  const camDist = (DH * PX * 0.5) / Math.tan(yfov / 2);
  nodes.push({
    name: 'camera_persp',
    camera: 0,
    translation: [0, 0, r5(camDist)],
  });

  const usedName = new Map();
  segs.forEach((g, si) => {
    const a = ae.assetMap.get(g.asset);
    if (!a) return;
    const matIdx = materialFor(g.asset);
    if (matIdx < 0) return;

    let nm = safe(g.id);
    const cnt = (usedName.get(nm) || 0) + 1;
    usedName.set(nm, cnt);
    if (cnt > 1) nm += '_s' + cnt;

    const wM = a.logicalW * PX;
    const hM = a.logicalH * PX;
    const axM = a.ax * PX;
    const ayM = a.ay * PX;
    // Quad positioned relative to sprite anchor
    const x0 = -axM, x1 = wM - axM;
    const y0 = -(hM - ayM), y1 = ayM;
    const posAcc = pushFloatAccessor([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0], 'VEC3', true);
    const meshIdx = meshes.length;
    meshes.push({
      name: nm + '_mesh',
      primitives: [{ attributes: { POSITION: posAcc, TEXCOORD_0: quadUvAcc }, indices: quadIdxAcc, material: matIdx }],
    });

    const s = g.s;
    const tin = s[0][0];
    const tout = s[s.length - 1][0] + 1 / fps;
    const zM = r5((g.z * 0.002) + si * 1e-4);

    let j = 0;
    const sampleAt = t => {
      while (j < s.length - 2 && s[j + 1][0] <= t) j++;
      if (t < s[j][0]) j = 0;
      const p = s[j], q = s[j + 1] || p;
      const u = q[0] > p[0] ? Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))) : 0;
      return p.map((x, i) => x + (q[i] - x) * u);
    };

    const tv = [], rv = [], sv = [], vv = [], ops = [];
    let opVar = false;
    for (const t of times) {
      const e = sampleAt(Math.min(Math.max(t, tin), s[s.length - 1][0]));
      const on = (t >= tin - 1e-6 && t < tout - 1e-6) ? 1 : 0;
      tv.push(r5((e[1] - DW / 2) * PX), r5((DH / 2 - e[2]) * PX), zM);
      const half = -e[5] * 0.5;
      rv.push(0, 0, r5(Math.sin(half)), r5(Math.cos(half)));
      sv.push(r5(e[3]), r5(e[4]), 1);
      vv.push(on, on, on);
      const op = Math.round(e[6] * 1000) / 1000;
      if (Math.abs(op - s[0][6]) > 1e-3) opVar = true;
      ops.push([t, op]);
    }

    const visNodeIdx = nodes.length;
    const elemNodeIdx = visNodeIdx + 1;
    rootChildren.push(visNodeIdx);
    nodes.push({ name: nm + '_vis', children: [elemNodeIdx], scale: [vv[0], vv[1], vv[2]] });
    nodes.push({
      name: nm,
      mesh: meshIdx,
      translation: [tv[0], tv[1], tv[2]],
      rotation: [rv[0], rv[1], rv[2], rv[3]],
      scale: [sv[0], sv[1], sv[2]],
    });

    const addAnim = (nodeIdx, path, vals, type, interp = 'LINEAR') => {
      const outAcc = pushFloatAccessor(vals, type);
      const sampIdx = samplers.length;
      samplers.push({ input: timesAcc, interpolation: interp, output: outAcc });
      channels.push({ sampler: sampIdx, target: { node: nodeIdx, path } });
    };

    addAnim(visNodeIdx, 'scale', vv, 'VEC3', 'STEP');
    addAnim(elemNodeIdx, 'translation', tv, 'VEC3', 'LINEAR');
    addAnim(elemNodeIdx, 'rotation', rv, 'VEC4', 'LINEAR');
    addAnim(elemNodeIdx, 'scale', sv, 'VEC3', 'LINEAR');

    if (opVar) opacityCurves[nm] = ops;
    sceneNodesMeta.push({ name: nm, vis: nm + '_vis', asset: g.asset, in: r5(tin), out: r5(Math.min(D, tout)), z: zM });
  });

  const gltf = {
    asset: { version: '2.0', generator: 'sort-streak-tool export3d' },
    scene: 0,
    scenes: [{ name: 'sort_streak_scene', nodes: [0] }],
    cameras: [{ name: 'camera_persp', type: 'perspective', perspective: { aspectRatio: DW / DH, yfov, znear: 0.1, zfar: 100 } }],
    samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }],
    nodes,
    meshes,
    materials,
    textures,
    images,
    accessors,
    bufferViews,
    animations: [{ name: 'sort_streak_anim', channels, samplers }],
  };

  const glbBytes = buildGlbBinary(gltf, binChunks);
  const tl = ae.timeline;
  const assetById = new Map(tl.assets.map(a => [a.id, a]));
  const sfxC = tl.comps.find(c => c.id === 'sfx');
  const mixA = tl.assets.find(a => a.id === 'mix');
  const audio = [];
  if (sfxC) {
    for (const l of sfxC.layers) {
      const a = assetById.get(l.src.asset);
      if (a) audio.push({ file: a.file, t: l.start || 0, name: l.name });
    }
  }

  const scene3d = {
    tool: 'sort-streak-tool',
    format: 'export3d/1',
    fps,
    frames: NF + 1,
    frameStart: 0,
    frameEnd: NF,
    duration: D,
    width: DW,
    height: DH,
    units: { px: PX, note: '1px = 0.01m，Y轴向上，2.5D 分层贴图网格节点（适配 Blender / UE5 / C4D）' },
    camera: { name: 'camera_persp', type: 'perspective', yfov: r5((yfov * 180) / Math.PI), aspect: DW / DH, position: [0, 0, r5(camDist)], target: [0, 0, 0] },
    nodes: sceneNodesMeta,
    visibility: '*_vis 节点 scale=1 显示 / 0 隐藏（STEP）',
    opacity: opacityCurves,
    audio,
    mix: mixA ? { file: mixA.file, t: 0 } : null,
    stats: { nodes: sceneNodesMeta.length, tracks: channels.length, materials: materials.length },
  };

  const enc = new TextEncoder();
  const out = [
    { name: 'scene.glb', data: glbBytes },
    { name: 'scene3d.json', data: enc.encode(JSON.stringify(scene3d, null, 2)) },
    { name: 'timeline.json', data: fileMap.get('timeline.json') },
    { name: 'blender_import.py', data: enc.encode(PY_TEXT) },
    { name: 'README_3D.md', data: enc.encode(README_TEXT) },
    ...ae.fileList.filter(f => f.name.startsWith('audio/')),
  ];

  const d = new Date();
  const p2 = x => String(x).padStart(2, '0');
  const stamp = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
  return {
    blob: makeZip(out),
    name: `sort-streak-tool_3d_export_${stamp}.zip`,
    stats: scene3d.stats,
    duration: D,
    fps,
    glbSize: glbBytes.byteLength,
  };
}
