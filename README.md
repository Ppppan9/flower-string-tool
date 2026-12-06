# 串花排序核玩工具（flower-string-tool · Sort Streak）

单文件离线商业化休闲游戏核玩工具（[index.html](index.html)，约 `1.79 MB`，零 CDN 依赖，双击即用），完整复刻 **Sort Streak** 编织串花排序玩法、1× 原速 4 阶段消除盛开特效、风场绳索物理、**5 套独立商业化欧美主题（每套独立 UI + 花盆 + 花朵）**、**1,585 关飞书关卡总表**以及**可视化关卡搭建器**，严格遵循核玩工具通用规范（[ref/TOOLKIT_STANDARD.md](ref/TOOLKIT_STANDARD.md)）。

---

## 界面与主题实机展示

### 编辑器总览与经典主题
| 完整核玩控制台（奶油水彩花园 · 默认） | 交互式关卡搭建器（3~8 行自由拖放编排） |
| :---: | :---: |
| ![编辑器总览](docs/screenshots/00_editor_overview.png) | ![关卡搭建器](docs/screenshots/06_level_builder.png) |

### 4 套额外商业化欧美主题（独立 UI / 花盆 / 花朵 / 盛开花冠 / 盲盒 `?`）
| 方案 A：法式阳光花房 (`glasshouse`) | 方案 B：北欧活力木艺 (`nordic`) | 方案 C：地中海圣托里尼 (`mediterranean`) | 方案 D：皇家童话庄园 (`royal`) |
| :---: | :---: | :---: | :---: |
| ![法式阳光花房](docs/screenshots/01_theme_glasshouse.png) | ![北欧活力木艺](docs/screenshots/02_theme_nordic.png) | ![地中海圣托里尼](docs/screenshots/03_theme_mediterranean.png) | ![皇家童话庄园](docs/screenshots/04_theme_royal.png) |

### 5 套主题 × 10 色高反差视觉区隔总览
![5套主题10色总览](docs/screenshots/05_all_themes_10colors.png)

### 物理风场、特色机制与核心特效
| 实时风场与软绳阻尼物理 | 飞书关卡总表 · 阳光融冰机制 | 4 阶段消除汇聚 → 盛开特效 | 通关花园花车庆典 |
| :---: | :---: | :---: | :---: |
| ![风场物理](docs/screenshots/07_wind_field.png) | ![阳光融冰](docs/screenshots/08_sun_ice_mechanism.png) | ![盛开特效](docs/screenshots/09_bloom_vfx.png) | ![通关花车](docs/screenshots/10_victory_cart.png) |

---

## 核心特性
- **5 套完全独立商业化美术主题**：奶油水彩花园（默认）/ 法式阳光花房 / 北欧活力木艺 / 地中海圣托里尼 / 皇家童话庄园。每套均采用纯 `#00FF00` 绿幕精抠高饱和独立花盆、花朵、盛开花冠与盲盒 `?`，并通过色相 + 明度 + 异形花瓣三重区隔，确保全部 10 种花色一眼分辨不混淆。
- **1,585 关飞书总表全量接入**：完整导入《关卡总表 / 统计 / 颜色与机制》6 大关卡库（主线 587 / 阳光融冰 426 / 冰封 121 / 特殊挑战v1 200 / 特殊挑战v2 158 / 备用关 93），支持 3~8 行动态布局、阳光融冰（`iN`）、冰封（`fN`）、问号盲盒（`?N`）与无死锁传送带补入。
- **可视化关卡搭建器（`🛠 关卡搭建器`）**：支持自由设置列数、行数（3~8）、花色数量、白盆数与盲盒率，支持单个花朵自由拖放交换、实时配平校验与一键自动配平。
- **物理与风场实时调参面板（16 项参数）**：支持开关风场、风力强度、风速、阵风起伏、风向，以及消除合拢耗时、合拢摆幅、绳索刚度/阻尼、侧向冲量、纵向拉伸、落花回弹、邻居波纹与链式拖拽跟随。
- **真实 1× 原速手感与动效**：支持点选/拖拽任意位置同色子串（不再强制整串移动）、超容平滑分流与满格提示、4 阶段消除流程（`脉动 → 错位汇聚 → 盆口长出鲜花 → 飞入顶部货架`）与 10 阶连击赞美阶梯。
- **核玩工具全栈导出能力**：
  - 默认麻将手指 + `hideCursor` 互斥（零延迟指尖对齐）；
  - 视频录制（MP4 / WebM + WebAudio 混音，`autoRec` 默认关闭）；
  - **AE 工程导出**：`build_ae_project.jsx + timeline.json + assets/*.png + audio/mix.wav`，全独立关键帧图层；
  - **3D 动画导出**：标准 glTF 2.0 `.glb` + `scene3d.json` + `blender_import.py`；
  - **8 渠道 H5 试玩广告一键导出**：AppLovin / Facebook（`1.66 MB ≤ 2 MB`）/ Google / Mintegral / Moloco / TikTok / Unity / Generic，自动剥离编辑器与手指资源，全机型自适应。

---

## 本地构建与全套测试
```bash
npm install
npm run build        # 构建单文件离线 index.html
npm run test:logic   # 1,585 飞书关卡 + 核心规则 + 风场物理校验
npm test             # Playwright 端到端通关、关卡搭建器、5 主题实机截图校验
npm run test:cursor  # hideCursor + 默认手指校验
npm run test:norec   # 自动通关不误触发录屏校验
npm run test:ae      # AE 工程 ZIP 与独立关键帧图层校验
npm run test:3d      # glTF 2.0 .glb 导出校验
npm run test:h5      # 8 渠道 H5 试玩 ZIP（含 Facebook ≤2MB 与 5 视口实测）
```
