"""The closing monument for the 3D film, modeled in Blender.

    blender -b -P blender/finale.py -- [--preview out.png]

Exports blender/out/finale.glb (node blender/embed.mjs then writes
public/models/finale.json) with two parts the film loads by name:
  Seal    the end-of-proof mark, a 4.4 x 4.4 x 1.5 obsidian block with a
          glowing inset border (centered on its origin)
  Plinth  brushed graphite pedestal, 9 x 1.1 x 3.6, engraved FACE BY FUNCTION
          (origin at the center of its top face, where the Seal lands)
Sizes are in the film's scene units. glTF is Y-up: Blender (x, y, z) becomes
(x, z, -y), so the side facing the camera is Blender -Y.
"""
import math, os, sys
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
preview = args[args.index('--preview') + 1] if '--preview' in args else None
FONT = os.path.join(ROOT, 'node_modules', 'katex', 'dist', 'fonts', 'KaTeX_SansSerif-Bold.ttf')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def image(name):
    img = bpy.data.images.load(os.path.join(HERE, 'tex', name))
    img.colorspace_settings.name = 'Non-Color'
    return img

ROUGH, NORMAL = image('brushed_rough.png'), image('brushed_normal.png')

def material(name, color, metal, rough, brushed=False, emit=None, strength=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    if coat:
        bsdf.inputs['Coat Weight'].default_value = coat
        bsdf.inputs['Coat Roughness'].default_value = .02
    if emit:
        bsdf.inputs['Emission Color'].default_value = (*emit, 1)
        bsdf.inputs['Emission Strength'].default_value = strength
    if brushed:
        tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = ROUGH
        sep = nt.nodes.new('ShaderNodeSeparateColor')
        nt.links.new(tex.outputs['Color'], sep.inputs['Color'])
        nt.links.new(sep.outputs['Green'], bsdf.inputs['Roughness'])
        nt.links.new(sep.outputs['Blue'], bsdf.inputs['Metallic'])
        ntex = nt.nodes.new('ShaderNodeTexImage'); ntex.image = NORMAL
        nmap = nt.nodes.new('ShaderNodeNormalMap'); nmap.inputs['Strength'].default_value = .6
        nt.links.new(ntex.outputs['Color'], nmap.inputs['Color'])
        nt.links.new(nmap.outputs['Normal'], bsdf.inputs['Normal'])
    return m

AZURE = (0, .133, .693)   # sRGB #0066d9 in linear
OBSIDIAN = material('Obsidian', (.004, .0045, .0055), 0, .07, coat=1)
SATIN = material('Satin obsidian', (.006, .0065, .008), 0, .32)
ANODIZED = material('Anodized graphite', (.022, .023, .026), 1, .38, brushed=True)
STEEL = material('Polished steel', (.78, .79, .81), 1, .12)
GUIDE = material('Light guide', (0, 0, 0), 0, .3, emit=AZURE, strength=6)
GLOW = material('Under glow', (0, 0, 0), 0, .5, emit=AZURE, strength=3)

def finish(ob, bevel=0.0, segments=3, angle=35):
    if bevel:
        mod = ob.modifiers.new('bevel', 'BEVEL')
        mod.width, mod.segments, mod.limit_method = bevel, segments, 'ANGLE'
        mod.harden_normals = True
    ob.data.use_auto_smooth = True          # Blender 4.0: needed for hardened normals
    ob.data.auto_smooth_angle = math.radians(angle)
    for poly in ob.data.polygons:
        poly.use_smooth = True

def box(name, size, loc, mat, bevel=0.0, segments=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    ob = bpy.context.object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    finish(ob, bevel, segments)
    ob.data.materials.append(mat)
    return ob

def cut(target, cutter):
    mod = target.modifiers.new('cut', 'BOOLEAN')
    mod.operation, mod.object, mod.solver = 'DIFFERENCE', cutter, 'EXACT'
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_move_to_index(modifier='cut', index=0)
    cutter.hide_render = True
    cutter.hide_set(True)
    # Booleans leave long thin triangles; weighted normals keep big faces flat.
    for m in target.modifiers:
        if m.type == 'BEVEL':
            m.harden_normals = False
    wn = target.modifiers.new('normals', 'WEIGHTED_NORMAL')
    wn.keep_sharp, wn.mode, wn.weight = True, 'FACE_AREA', 100

def uv(ob, scale=1.0):
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.cube_project(cube_size=scale)
    bpy.ops.object.mode_set(mode='OBJECT')

def empty(name):
    ob = bpy.data.objects.new(name, None)
    scene.collection.objects.link(ob)
    return ob

def frame_strips(name, outer, inner, y, depth, mat, z=0.0):
    """Four boxes forming a square ring in the x-z plane, centred at height z."""
    w = (outer - inner) / 2
    mid = (outer + inner) / 4
    parts = []
    for sx, sz, x, zz in ((outer, w, 0, mid), (outer, w, 0, -mid), (w, inner, mid, 0), (w, inner, -mid, 0)):
        parts.append(box(name, (sx, depth, sz), (x, y, z + zz), mat))
    return parts

# ---- Seal: the end-of-proof mark. A polished obsidian block whose front face
# carries a recessed satin panel framed by a glowing light guide.
S, D = 4.4, 1.5
seal = empty('Seal')
core = box('Seal body', (S, D, S), (0, 0, 0), OBSIDIAN, .09, 5)
groove = box('Groove cutter', (S - .5, .12, S - .5), (0, -D / 2, 0), OBSIDIAN)
inner_keep = box('Panel cutter', (S - .66, .3, S - .66), (0, -D / 2, 0), OBSIDIAN)
# Cut only the ring between the two squares: groove minus panel.
mod = groove.modifiers.new('ring', 'BOOLEAN'); mod.operation, mod.object, mod.solver = 'DIFFERENCE', inner_keep, 'EXACT'
inner_keep.hide_render = True; inner_keep.hide_set(True)
cut(core, groove)
ring = frame_strips('Seal guide', S - .52, S - .64, -D / 2 + .035, .05, GUIDE)
panel = box('Seal panel', (S - .7, .04, S - .7), (0, -D / 2 + .005, 0), SATIN, .015, 2)
# Steel pins on the back corners, a machined detail seen as it turns.
pins = []
for x in (-S / 2 + .5, S / 2 - .5):
    for z in (-S / 2 + .5, S / 2 - .5):
        bpy.ops.mesh.primitive_cylinder_add(radius=.09, depth=.06, vertices=24, location=(x, D / 2 + .02, z), rotation=(math.pi / 2, 0, 0))
        pin = bpy.context.object; pin.name = 'Seal pin'; pin.data.materials.append(STEEL)
        finish(pin, .01, 2)
        pins.append(pin)
for ob in (core, groove, inner_keep, *ring, panel, *pins):
    ob.parent = seal

# ---- Plinth: brushed graphite pedestal with a polished steel seat, the
# project name engraved and lit along its front, and a glow beneath it.
PW, PH, PD = 9.0, 1.1, 3.6
plinth = empty('Plinth')
body = box('Plinth body', (PW, PD, PH), (0, 0, -PH / 2), ANODIZED, .06, 4)
seat_cut = box('Seat cutter', (S + .5, D + .5, .1), (0, 0, 0), ANODIZED)
cut(body, seat_cut)
seat = box('Seat', (S + .44, D + .44, .05), (0, 0, -.045), STEEL, .01, 2)
foot = box('Plinth foot', (PW - .5, PD - .5, .16), (0, 0, -PH - .08), SATIN, .02, 2)
glow = box('Under glow', (PW - .62, PD - .62, .02), (0, 0, -PH - .17), GLOW)

bpy.ops.object.text_add(location=(0, 0, 0))
text = bpy.context.object
text.data.body = 'FACE  BY  FUNCTION'
if os.path.exists(FONT):
    text.data.font = bpy.data.fonts.load(FONT)
text.data.size = .36
text.data.resolution_u = 3
text.data.space_character = 1.35
text.data.align_x, text.data.align_y = 'CENTER', 'CENTER'
text.data.extrude = .05
text.rotation_euler = (math.pi / 2, 0, 0)
text.location = (0, -PD / 2, -PH / 2)
bpy.ops.object.select_all(action='DESELECT')
text.select_set(True); bpy.context.view_layer.objects.active = text
bpy.ops.object.convert(target='MESH')
engraving = bpy.context.object; engraving.name = 'Engraving cutter'
cut(body, engraving)
bpy.ops.object.text_add(location=(0, 0, 0))
inlay = bpy.context.object
inlay.data.body = 'FACE  BY  FUNCTION'
if os.path.exists(FONT):
    inlay.data.font = bpy.data.fonts.load(FONT)
inlay.data.size = .36
inlay.data.resolution_u = 3
inlay.data.space_character = 1.35
inlay.data.align_x, inlay.data.align_y = 'CENTER', 'CENTER'
inlay.data.extrude = .01
inlay.rotation_euler = (math.pi / 2, 0, 0)
inlay.location = (0, -PD / 2 + .03, -PH / 2)
bpy.ops.object.select_all(action='DESELECT')
inlay.select_set(True); bpy.context.view_layer.objects.active = inlay
bpy.ops.object.convert(target='MESH')
inlay = bpy.context.object; inlay.name = 'Engraving'
inlay.data.materials.clear(); inlay.data.materials.append(GUIDE)
uv(body, 3.0)
for ob in (body, seat_cut, seat, foot, glow, engraving, inlay):
    ob.parent = plinth

# ---- Optional preview render: the seal resting on the plinth, studio lit.
if preview:
    seal.location = (0, 0, S / 2)
    bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, -PH - .17))
    floor = bpy.context.object; floor.data.materials.append(material('Floor', (.004, .004, .005), 0, .35))
    world = bpy.data.worlds.new('World'); scene.world = world
    world.use_nodes = True; world.node_tree.nodes['Background'].inputs['Color'].default_value = (0, 0, 0, 1)
    aim = empty('Aim'); aim.location = (0, 0, 1.4)
    def light(name, loc, energy, size, color=(1, 1, 1)):
        data = bpy.data.lights.new(name, 'AREA'); data.energy, data.size, data.color = energy, size, color
        ob = bpy.data.objects.new(name, data); scene.collection.objects.link(ob); ob.location = loc
        con = ob.constraints.new('TRACK_TO'); con.target = aim; con.track_axis = 'TRACK_NEGATIVE_Z'
    light('Key', (-8, -9, 10), 2400, 6)
    light('Rim', (9, 7, 6), 2600, 3, (.55, .7, 1))
    light('Strip', (-10, 4, 3), 1400, 2, (.6, .75, 1))
    light('Fill', (5, -12, 0), 300, 10)
    cam = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera')); scene.collection.objects.link(cam)
    cam.location = (7.5, -17, 3.2); cam.data.lens = 50
    con = cam.constraints.new('TRACK_TO'); con.target = aim; con.track_axis = 'TRACK_NEGATIVE_Z'; con.up_axis = 'UP_Y'
    scene.camera = cam
    scene.render.engine = 'CYCLES'; scene.cycles.samples = 160; scene.cycles.use_denoising = False
    scene.cycles.device = 'CPU'
    scene.render.resolution_x, scene.render.resolution_y = 1280, 720
    scene.view_settings.view_transform = 'AgX' if 'AgX' in [v.identifier for v in bpy.types.ColorManagedViewSettings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
    scene.render.filepath = preview
    bpy.ops.render.render(write_still=True)
    raise SystemExit

out = os.path.join(ROOT, 'blender', 'out', 'finale.glb')
bpy.ops.object.select_all(action='DESELECT')
for ob in scene.objects:
    if 'cutter' not in ob.name:
        ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_apply=True,
                          export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
print('exported', out, os.path.getsize(out), 'bytes')
