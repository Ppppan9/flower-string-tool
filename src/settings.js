// 核玩工具通用设置规范（严格遵循 ref/TOOLKIT_STANDARD.md）
// 已移除不适配玩法的“导入透明图形配色”，新增「关卡搭建器」自定义关卡持久化支持
import { DEFAULT_HAND } from './default_hand.js';
import { h5DeviceSelectOptions } from './h5/index.js';

export const SETTINGS_VERSION = 4;
export const STORE_KEY = 'sortStreakTool.settings';
export const APP_ID = 'sort-streak-tool';

export const GROUPS = [
  ['画布与关卡', [
    ['canvasW', '画布宽度(px)', 'range', 720, 360, 1440, 2],
    ['canvasH', '画布高度(px)', 'range', 1280, 640, 2560, 2],
    ['level', '关卡模式', 'select', 'sheet', [
      ['sheet', '关卡总表（飞书 1389 关 · 已去重）'],
      ['ref6', '参考第6关（10盆 · 6槽 · 复刻视频开局）'],
      ['ref7', '参考第7关（12盆 · 7槽 · 问号盲盒 + 6连胜）'],
      ['quick', '快速演示关（6盆 · 5槽 · 短素材）'],
      ['random', '随机生成（保证可解）'],
      ['custom', '自定义搭建关卡（关卡搭建器）'],
    ]],
    ['sheetSource', '总表分类', 'select', 'main', [
      ['main', '主线（391关 · 基础/补入/问号）'],
      ['sun_ice', '阳光融冰（426关 · 冰块+补入）'],
      ['frozen', '冰封（121关 · 冻结+补入）'],
      ['challenge1', '特殊挑战v1（200关 · 8行深绳）'],
      ['challenge2', '特殊挑战v2（158关 · 6/8行高难）'],
      ['backup', '备用关（93关 · 问号+补入）'],
    ]],
    ['sheetIndex', '总表关号', 'range', 1, 1, 391, 1],
    ['seed', '随机种子', 'range', 1, 1, 9999, 1],
    ['randPots', '随机关：目标花盆数', 'range', 8, 4, 14, 1],
    ['randCols', '随机关：可见花盆列数', 'range', 6, 4, 7, 1],
    ['randRows', '随机关：每绳花数(行)', 'range', 5, 3, 8, 1],
    ['randColors', '随机关：花色数量', 'range', 6, 3, 10, 1],
    ['mysteryRate', '问号盲盒比例', 'range', 0.16, 0, 0.45, 0.02],
  ]],
  ['外观与画面', [
    ['uiTheme', 'UI 商业美术主题（5套切换）', 'select', 'garden', [
      ['garden', '奶油水彩花园（经典默认）'],
      ['glasshouse', '方案 A：法式玻璃花房 · 阳光温室'],
      ['nordic', '方案 B：北欧清新木艺 · 极简治愈'],
      ['mediterranean', '方案 C：地中海圣托里尼 · 蓝白露台'],
      ['royal', '方案 D：皇家童话庄园 · Royal Match'],
    ]],
    ['useCommercialUI', '启用商业化欧美精绘 UI 美术', 'bool', true],
    ['bgTop', '纯色模式背景顶色', 'color', '#f5efe2'],
    ['bgMid', '纯色模式背景中色', 'color', '#efe7d7'],
    ['bgBottom', '纯色模式背景底色', 'color', '#ebe2cf'],
    ['showHud', '显示顶部 UI（返回/关数/金币/收集架）', 'bool', true],
    ['showIqBar', '显示 IQ 进度条', 'bool', true],
    ['showBottomBtns', '显示底部 4 个道具按钮', 'bool', true],
    ['levelTitle', '自定义关卡标题（留空按关卡）', 'text', ''],
  ]],
  ['玩法与动画', [
    ['flyDurMs', '飞花耗时(ms，正常1×节奏)', 'range', 320, 120, 900, 10],
    ['flyStaggerMs', '多花连飞错峰间隔(ms)', 'range', 52, 0, 160, 2],
    ['flyArc', '飞花柔和弧高(px)', 'range', 55, 0, 200, 5],
    ['bloomZipMs', '错位汇聚入盆耗时(ms)', 'range', 480, 160, 1000, 10],
    ['bloomPopMs', '花盆长花绽放耗时(ms)', 'range', 420, 120, 900, 10],
    ['bloomFlyMs', '花盆上飞收集耗时(ms)', 'range', 580, 200, 1200, 10],
    ['petalDensity', '花瓣粒子密度倍率', 'range', 1, 0, 2.5, 0.1],
  ]],
  ['物理与风场', [
    ['windEnabled', '开启风场吹动绳子', 'bool', true],
    ['windStrength', '风场强度(px，摆动幅度)', 'range', 3.5, 0, 36, 0.5],
    ['windSpeed', '风场频率 / 风速', 'range', 1.8, 0.2, 6, 0.1],
    ['windGust', '阵风起伏波动(0~2)', 'range', 0.65, 0, 2, 0.05],
    ['windDir', '风向(-1左 / 0双向 / +1右)', 'range', 0, -1, 1, 0.1],
    ['rackCloseMs', '消除后旁绳合拢/补盆耗时(ms)', 'range', 360, 100, 1200, 20],
    ['rackCloseSway', '合拢/补盆时绳尾惯性摆幅倍率', 'range', 1, 0, 2.5, 0.05],
    ['ropeStiffness', '绳索回弹刚度(劲度系数)', 'range', 88, 25, 240, 5],
    ['ropeDamping', '绳索阻尼(越小晃越久)', 'range', 6.2, 1.5, 16, 0.2],
    ['ropeImpulse', '点选/落花侧向摆绳冲量倍率', 'range', 1, 0, 2.5, 0.05],
    ['ropeStretch', '挂花/离花纵向弹性拉伸倍率', 'range', 1, 0, 2.5, 0.05],
    ['introSwing', '开局全绳斜扫幅度(px)', 'range', 26, 0, 60, 2],
    ['landBounceMs', '落花压扁回弹耗时(ms)', 'range', 380, 120, 900, 20],
    ['landSquash', '落花压扁形变幅度倍率', 'range', 1, 0, 2.5, 0.05],
    ['neighborRipple', '同列邻居花朵联动波纹倍率', 'range', 1, 0, 2.5, 0.05],
    ['dragChainFollow', '拖拽花串链式跟随速度', 'range', 18, 5, 45, 1],
  ]],
  ['文字', [
    ['winText', '通关标题', 'text', '势不可挡'],
    ['discShow', '显示底部免责声明', 'bool', false],
    ['discText', '底部文字', 'text', '广告素材宣传场景须达到一定条件触发相关支线玩法'],
    ['discSize', '底部字号', 'range', 20, 10, 40, 1],
    ['discY', '底部文字Y(距底)', 'range', 12, 0, 200, 1],
    ['discBar', '底部半透明黑条不透明度', 'range', 0, 0, 1, 0.01],
    ['textOpacity', '文字透明度', 'range', 1, 0, 1, 0.01],
  ]],
  ['音效', [
    ['sfxMute', '静音', 'bool', false],
    ['sfxVolume', '总音量', 'range', 0.8, 0, 1.5, 0.01],
    ['sfxSelect', '选中', 'bool', true],
    ['sfxMove', '飞花', 'bool', true],
    ['sfxLand', '落绳', 'bool', true],
    ['sfxReveal', '翻开问号', 'bool', true],
    ['sfxBloom', '爆花盛开', 'bool', true],
    ['sfxCoin', '金币', 'bool', true],
    ['sfxWin', '通关', 'bool', true],
    ['sfxError', '无效提示', 'bool', true],
  ]],
  ['手指 / 自动通关', [
    ['autoSpeed', '整体速度倍率', 'range', 1, 0.25, 6, 0.05],
    ['moveMin', '移动耗时最小(ms)', 'range', 260, 50, 2000, 10],
    ['moveMax', '移动耗时最大(ms)', 'range', 460, 50, 3000, 10],
    ['delayMin', '点击间隔最小(ms)', 'range', 100, 0, 2000, 10],
    ['delayMax', '点击间隔最大(ms)', 'range', 260, 0, 4000, 10],
    ['thinkChance', '“思考停顿”概率', 'range', 0.1, 0, 0.6, 0.01],
    ['thinkMax', '思考停顿最长(ms)', 'range', 650, 0, 4000, 50],
    ['jitter', '落点随机抖动(px)', 'range', 6, 0, 40, 1],
    ['handSize', '手指大小(画面宽比例)', 'range', 0.42, 0.1, 0.9, 0.01],
    ['handAnchorX', '指尖锚点 X(0~1)', 'range', 0.22039473684210525, 0, 1, 0.005],
    ['handAnchorY', '指尖锚点 Y(0~1)', 'range', 0.03667763157894737, 0, 1, 0.005],
    ['handRotation', '手指旋转(度)', 'range', 6, -60, 60, 1],
    ['handFlip', '手指水平翻转', 'bool', false],
    ['handImage', '上传手指图片(透明PNG，默认=麻将工具同款手指)', 'file', DEFAULT_HAND],
    ['pressEnabled', '点击按下效果', 'bool', true],
    ['pressDepth', '按压幅度（按下时手指缩小比例）', 'range', 0.1, 0, 0.3, 0.01],
    ['tapRipple', '点击处显示波纹圈（参考视频没有）', 'bool', false],
    ['handShow', '显示手指', 'bool', true],
    ['hideCursor', '手指出现时隐藏鼠标', 'bool', true],
    ['handRest', '等待时手指移到一旁', 'bool', true],
    ['autoStartDelay', '开始前等待(ms)', 'range', 350, 0, 5000, 50],
  ]],
  ['录制', [
    ['recFps', '帧率', 'range', 30, 15, 60, 1],
    ['recFormat', '格式', 'select', 'auto', [['auto', '自动(优先 MP4)'], ['mp4', 'MP4'], ['webm', 'WebM']]],
    ['recBitrate', '码率(Mbps)', 'range', 8, 1, 30, 0.5],
    ['autoRec', '自动通关开始时自动录制（默认关）', 'bool', false],
    ['autoStop', '自动通关通关后停止录制并下载（仅在正在录制时）', 'bool', true],
    ['tailSec', '通关后继续录制(秒)', 'range', 2.5, 0, 10, 0.1],
  ]],
  ['导出 AE 工程', [
    ['_aeToggle', '记录 AE 时间轴（自动通关/手动游玩都可）', 'button', 'aeToggle', '● 开始记录'],
    ['_aeExport', '重新导出上一次记录', 'button', 'aeExport', '⬇ 导出 ZIP'],
    ['aeWithRec', '录制视频时同步记录，停止录制后自动导出', 'bool', true],
    ['aeFps', 'AE 合成帧率', 'select', '30', [['24', '24'], ['25', '25'], ['30', '30'], ['60', '60']]],
    ['aeSize', 'AE 合成尺寸', 'select', 'canvas', [['canvas', '同画布分辨率'], ['720x1280', '720×1280'], ['1080x1920', '1080×1920']]],
    ['aeSampling', '关键帧方式', 'select', 'reduce', [['reduce', '精简关键帧（线性插值，误差 <0.3px）'], ['bake', '逐帧烘焙（每帧一个关键帧）']]],
    ['aeNames', '图层命名', 'select', 'zh', [['zh', '中文'], ['en', 'English']]],
    ['aeAudio', '音频', 'select', 'both', [['both', '混合音轨 + 逐事件音效层'], ['mixed', '仅混合音轨'], ['events', '仅逐事件音效层'], ['none', '不导出音频']]],
    ['aeSaveAep', '脚本跑完后提示另存为 .aep', 'bool', true],
  ]],
  ['导出 3D 动画（UE5 / C4D / Blender）', [
    ['_export3d', '用上一次 AE 记录生成 glTF 场景 + Blender 脚本 + 音频', 'button', 'export3d', '导出 3D 动画 (glTF/FBX/Blender)'],
    ['export3dFps', '3D 动画帧率', 'select', '30', [['24', '24'], ['25', '25'], ['30', '30'], ['60', '60']]],
    ['export3dHand', '包含手指（贴图平面；结束页是否显示仍按“结束页显示手指”）', 'bool', true],
  ]],
  ['导出 H5 试玩广告', [
    ['_exportH5', '导出当前设置为自包含 H5 试玩（无编辑器面板，仅游戏+CTA）', 'button', 'exportH5', '⬇ 导出 H5 试玩 ZIP'],
    ['h5Format', '渠道格式', 'select', 'applovin,facebook,google,mintegral,moloco,tiktok,unity,generic', [
      ['applovin,facebook,google,mintegral,moloco,tiktok,unity,generic', '全部（AppLovin+Facebook+Google+Mintegral+Moloco+TikTok+Unity+Generic）'],
      ['tiktok,generic', 'TikTok + Generic'],
      ['applovin', '仅 AppLovin（MRAID）'],
      ['facebook', '仅 Facebook/Meta（≤2MB）'],
      ['google', '仅 Google Ads'],
      ['mintegral', '仅 Mintegral'],
      ['moloco', '仅 Moloco'],
      ['tiktok', '仅 TikTok/Pangle'],
      ['unity', '仅 Unity Ads（MRAID）'],
      ['generic', '仅 Generic 离线'],
    ]],
    ['h5Orientation', '试玩方向', 'select', '1', [['0', '双端 (0)'], ['1', '竖屏 (1)'], ['2', '横屏 (2)']]],
    ['h5Device', '预览机型', 'select', 'adaptive', h5DeviceSelectOptions()],
    ['h5DeviceW', '预览宽度(px)', 'range', 390, 240, 1440, 1],
    ['h5DeviceH', '预览高度(px)', 'range', 844, 400, 2560, 1],
    ['h5CtaText', 'CTA 按钮文案', 'text', '立即下载'],
    ['h5StoreUrl', '应用商店 / 落地页 URL', 'text', 'https://play.google.com/store/apps/details?id=com.example.sortstreak'],
    ['h5GameName', '游戏名（可选）', 'text', '串花排序 Sort Streak'],
    ['h5Icon', '应用图标（可选，透明PNG）', 'file', ''],
    ['h5MaxMb', '体积告警阈值(MB)', 'range', 5, 1, 20, 0.5],
    ['h5AutoPlay', '打开试玩后自动通关演示', 'bool', false],
  ]],
  ['结束页(End Card)', [
    ['endCard', '显示结束页', 'bool', false],
    ['endCardHand', '结束页显示手指（自动通关点按钮）', 'bool', false],
    ['endDelay', '通关后出现延迟(ms)', 'range', 900, 0, 5000, 50],
    ['endTitle', '标题', 'text', '立即下载 挑战更多关卡'],
  ]],
];

export const DEFS = { customLevelJson: '' };
for (const [, items] of GROUPS) {
  for (const it of items) {
    if (it[2] !== 'button') DEFS[it[0]] = it[3];
  }
}

export function migrate(obj) {
  if (!obj || typeof obj !== 'object') return { ...DEFS };
  let v = obj.version || 0;
  const s = { ...(obj.settings || obj) };
  if (v < 1) {
    const mv = (o, n, f = x => x) => {
      if (o in s) {
        if (!(n in s)) s[n] = f(s[o]);
        delete s[o];
      }
    };
    mv('handImg', 'handImage');
    mv('sfxVol', 'sfxVolume');
    mv('sfx', 'sfxMute', x => !x);
    mv('recTail', 'tailSec', x => Math.round(x / 100) / 10);
    mv('endText', 'endTitle');
    v = 1;
  }
  if (v < 2) {
    const oldVals = { flyDurMs: [200, 240, 290], flyStaggerMs: [24, 38, 45], flyArc: [28, 45, 115], bloomZipMs: [340, 380, 240], bloomPopMs: [240, 260], bloomFlyMs: [480, 460] };
    for (const [k, arr] of Object.entries(oldVals)) {
      if (arr.includes(s[k])) delete s[k];
    }
    v = 2;
  }
  if (v < 3) {
    if (s.level === 'image') s.level = 'sheet';
    if (s.bloomPopMs === 360) delete s.bloomPopMs;
    v = 3;
  }
  if (v < 4) {
    // 升级到关卡总表默认模式（仅把旧默认 ref6 切至总表，保留用户自选的其他关卡）
    if (s.level === 'ref6') s.level = 'sheet';
    v = 4;
  }
  if (s.h5Format === 'tiktok,google,mintegral,generic') {
    s.h5Format = 'applovin,facebook,google,mintegral,moloco,tiktok,unity,generic';
  }
  const out = { ...DEFS };
  for (const k in DEFS) {
    if (k in s && typeof s[k] === typeof DEFS[k]) out[k] = s[k];
  }
  return out;
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch (e) {}
  return { ...DEFS };
}

export function saveSettings(S) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ version: SETTINGS_VERSION, settings: S }));
  } catch (e) {
    console.warn('saveSettings fail', e);
  }
}

export function exportJSON(S) {
  return JSON.stringify({ app: APP_ID, version: SETTINGS_VERSION, settings: S }, null, 2);
}
