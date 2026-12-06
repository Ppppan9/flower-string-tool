# 串花排序 Sort Streak · 3D 动画导出说明（glTF / FBX / Blender）

## 文件清单
- `scene.glb`：标准 glTF 2.0 二进制场景，内嵌全部高清花盆/花朵/赞美艺术字/手指 PNG 贴图与逐帧变换/显隐关键帧。
- `scene3d.json`：帧率、帧范围、相机参数、节点清单、不透明度曲线与音频时间表。
- `blender_import.py`：Blender 4.x 自动导入脚本，还原相机、色彩管理、自发光贴图与音频，支持 `-- --fbx` 一键导出 FBX 供 UE5 / C4D 使用。
- `timeline.json`：同步生成的英文命名逐帧烘焙时间轴。
- `audio/`：`mix.wav` 混合音轨及逐事件 `sfx_*.wav`。

## 使用方式
- **Blender / FBX**：`blender --background --python blender_import.py -- --fbx`
- **UE5**：直接拖入 `scene.glb`（Interchange）或转换后的 `scene.fbx`。
- **C4D**：导入 `scene.fbx` 或 `scene.glb`。
