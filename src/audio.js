// WebAudio 合成音效（无外部素材、支持录制直通与 AE/3D 离线 WAV 渲染）
// 清爽木琴/花瓣质感音效：选中、飞花、落绳、问号翻开、爆花盛开、金币、通关、无效提示

export const SFX_NAMES = {
  select: ['sfxSelect', '选中'],
  move:   ['sfxMove',   '飞花'],
  land:   ['sfxLand',   '落绳'],
  reveal: ['sfxReveal', '翻开盲盒'],
  bloom:  ['sfxBloom',  '爆花盛开'],
  coin:   ['sfxCoin',   '金币'],
  win:    ['sfxWin',    '通关'],
  error:  ['sfxError',  '无效'],
};

export const SFX_DUR = {
  select: 0.14,
  move:   0.26,
  land:   0.14,
  reveal: 0.34,
  bloom:  0.65,
  coin:   0.22,
  win:    1.15,
  error:  0.24,
};

export class Sfx {
  constructor() {
    this.ctx = null;
    this.hook = null;
    this._t = null;
  }

  ensure() {
    if (this.ctx) return this.ctx;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    this.ctx = new C();
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    this.recDest = this.ctx.createMediaStreamDestination();
    this.master.connect(this.recDest);
    this.makeNoise();
    return this.ctx;
  }

  makeNoise() {
    const len = Math.round(this.ctx.sampleRate * 0.6);
    const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    let s = 13;
    for (let i = 0; i < len; i++) {
      s = (s * 16807) % 2147483647;
      d[i] = s / 1073741823.5 - 1;
    }
    this.noise = b;
  }

  now() {
    return this._t != null ? this._t : this.ctx.currentTime;
  }

  resume() {
    const c = this.ensure();
    if (c && c.state === 'suspended') c.resume();
  }

  play(name, S, o = {}) {
    const [k] = SFX_NAMES[name] || [];
    if (!k || S.sfxMute || S[k] === false) return;
    if (this.hook && this._t == null) {
      try { this.hook(name, o); } catch (e) {}
    }
    if (!this.ensure()) return;
    const v = (S.sfxVolume ?? 0.8) * (S[k + 'Vol'] ?? 1);
    if (v <= 0) return;
    const fn = this['_' + name];
    if (fn) fn.call(this, this.now(), v, o);
  }

  env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }

  osc(t, type, f0, f1, dur, vol, a = 0.004) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    this.env(g, t, a, vol, dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + a + dur + 0.02);
  }

  nz(t, type, f0, f1, q, dur, vol, a = 0.005) {
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    f.Q.value = q;
    const g = c.createGain();
    this.env(g, t, a, vol, dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(t);
    s.stop(t + a + dur + 0.02);
  }

  _select(t, v) {
    this.osc(t, 'sine', 640, 820, 0.075, v * 0.28);
    this.osc(t, 'triangle', 1280, 1520, 0.045, v * 0.12);
  }

  _move(t, v) {
    this.nz(t, 'bandpass', 750, 2200, 1.4, 0.16, v * 0.18, 0.04);
    this.osc(t, 'sine', 420, 760, 0.14, v * 0.16, 0.01);
  }

  _land(t, v) {
    this.osc(t, 'sine', 540, 320, 0.08, v * 0.34);
    this.osc(t + 0.015, 'triangle', 980, 640, 0.055, v * 0.14);
  }

  _reveal(t, v) {
    [784, 1047, 1319].forEach((f, i) => {
      this.osc(t + i * 0.045, 'sine', f, f * 1.03, 0.18, v * 0.2);
    });
  }

  _bloom(t, v, o = {}) {
    const semi = Math.min(6, Math.max(0, (o.combo || 1) - 1)) * 2;
    const mul = Math.pow(2, semi / 12);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const ff = f * mul;
      this.osc(t + i * 0.055, 'sine', ff, ff, 0.38, v * 0.24, 0.006);
      this.osc(t + i * 0.055, 'triangle', ff * 2, ff * 2, 0.18, v * 0.08, 0.006);
    });
  }

  _coin(t, v) {
    this.osc(t, 'sine', 1318, 1760, 0.14, v * 0.2, 0.003);
    this.osc(t + 0.04, 'sine', 2093, 2093, 0.14, v * 0.14, 0.003);
  }

  _win(t, v) {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, i) => {
      this.osc(t + i * 0.085, 'sine', f, f, 0.52, v * 0.22, 0.006);
      this.osc(t + i * 0.085, 'triangle', f * 2, f * 2, 0.24, v * 0.08, 0.006);
    });
  }

  _error(t, v) {
    this.osc(t, 'triangle', 220, 170, 0.14, v * 0.22);
    this.osc(t + 0.09, 'triangle', 170, 140, 0.12, v * 0.18);
  }
}

export async function renderSfxOffline(events, dur, S) {
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!C) return null;
  const sr = 44100;
  const oc = new C(1, Math.max(1, Math.ceil(sr * dur)), sr);
  const x = new Sfx();
  x.ctx = oc;
  x.master = oc.createGain();
  x.master.connect(oc.destination);
  x.makeNoise();
  const S2 = { ...S, sfxMute: false };
  for (const k in SFX_NAMES) S2[SFX_NAMES[k][0]] = true;
  for (const e of events) {
    x._t = e.t;
    x.play(e.name, S2, { combo: e.combo, dur: e.dur });
  }
  return await oc.startRendering();
}

export function encodeWav(buf) {
  const ch = buf.getChannelData(0);
  const n = ch.length;
  const dv = new DataView(new ArrayBuffer(44 + n * 2));
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF');
  dv.setUint32(4, 36 + n * 2, true);
  ws(8, 'WAVE');
  ws(12, 'fmt ');
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true);
  dv.setUint16(22, 1, true);
  dv.setUint32(24, buf.sampleRate, true);
  dv.setUint32(28, buf.sampleRate * 2, true);
  dv.setUint16(32, 2, true);
  dv.setUint16(34, 16, true);
  ws(36, 'data');
  dv.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, ch[i]));
    dv.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
  }
  return new Uint8Array(dv.buffer);
}
