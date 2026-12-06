# Blender 4.x 自动导入脚本（串花排序 Sort Streak 3D 动画导出）
# 用法：blender --background --python blender_import.py -- [--fbx]
import os, sys, json, bpy

HERE = os.path.dirname(os.path.abspath(__file__))
META_PATH = os.path.join(HERE, 'scene3d.json')
GLB_PATH = os.path.join(HERE, 'scene.glb')
FBX_PATH = os.path.join(HERE, 'scene.fbx')

with open(META_PATH, 'r', encoding='utf-8') as f:
    meta = json.load(f)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = int(meta.get('fps', 30))
scene.frame_start = int(meta.get('frameStart', 0))
scene.frame_end = int(meta.get('frameEnd', 100))
scene.render.resolution_x = int(meta.get('width', 720))
scene.render.resolution_y = int(meta.get('height', 1280))
scene.view_settings.view_transform = 'Standard'

bpy.ops.import_scene.gltf(filepath=GLB_PATH)

cam = bpy.data.objects.get('camera_persp')
if cam:
    scene.camera = cam

# 贴图材质设为自发光以 1:1 还原色彩
for mat in bpy.data.materials:
    if not mat.use_nodes:
        continue
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    tex = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None)
    out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None)
    if bsdf and tex and out:
        bsdf.inputs['Emission Strength'].default_value = 1.0
        nt.links.new(tex.outputs['Color'], bsdf.inputs['Emission Color'])

# 导入混合音频
mix = meta.get('mix')
if mix and os.path.exists(os.path.join(HERE, mix['file'])):
    if not scene.sequence_editor:
        scene.sequence_editor_create()
    scene.sequence_editor.sequences.new_sound('mix', os.path.join(HERE, mix['file']), 1, 0)

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if '--fbx' in args:
    bpy.ops.export_scene.fbx(filepath=FBX_PATH, use_selection=False, bake_anim=True)
    print('Exported FBX:', FBX_PATH)

print('Sort Streak 3D scene imported successfully:', len(bpy.data.objects), 'objects')
