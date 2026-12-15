"""Studio hardware for the 3D film, modeled in Blender.

    blender -b -P blender/studio.py -- [--preview out.png]

Exports blender/out/studio.glb (node blender/embed.mjs then writes public/models/studio.json) with three parts the film loads by name:
  Base      instrument base under the glass plates (11.85 wide)
  Standoff  machined steel standoff that pins the plates (axis along +z)
  Frame     brushed aluminium mount for the reference photo (10.72 square)
Sizes are in the film's scene units. glTF is Y-up: Blender (x, y, z) becomes
(x, z, -y), so the side facing the camera is Blender -Y.
The face itself is never modeled: it is drawn from the equations.
"""
import math, os, sys
import bpy, bmesh

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
preview = args[args.index('--preview') + 1] if '--preview' in args else None

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def image(name):
    img = bpy.data.images.load(os.path.join(HERE, 'tex', name))
    img.colorspace_settings.name = 'Non-Color'   # data maps, not colors
    return img

ROUGH, NORMAL = image('brushed_rough.png'), image('brushed_normal.png')

def material(name, color, metal, rough, brushed=False, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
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

ANODIZED = material('Anodized graphite', (.022, .023, .026), 1, .38, brushed=True)
STEEL = material('Polished steel', (.78, .79, .81), 1, .14)
SILVER = material('Brushed aluminium', (.52, .53, .55), 1, .3, brushed=True)
RUBBER = material('Rubber', (.012, .012, .012), 0, .85)
GUIDE = material('Light guide', (0, 0, 0), 0, .3, emit=(0, .133, .693), strength=6)   # sRGB #0066d9 in linear
RING = material('Azure ring', (0, 0, 0), 0, .3, emit=(0, .133, .693), strength=4)

def box(name, size, loc, mat, bevel=0.0, segments=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    ob = bpy.context.object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        mod = ob.modifiers.new('bevel', 'BEVEL')
        mod.width, mod.segments, mod.limit_method = bevel, segments, 'ANGLE'
        mod.harden_normals = True
        ob.data.use_auto_smooth = True          # Blender 4.0: needed for hardened normals
        ob.data.auto_smooth_angle = math.radians(35)
        for poly in ob.data.polygons:
            poly.use_smooth = True
    ob.data.materials.append(mat)
    return ob

def cut(target, cutter):
    mod = target.modifiers.new('cut', 'BOOLEAN')
    mod.operation, mod.object, mod.solver = 'DIFFERENCE', cutter, 'EXACT'
    # Keep the bevel after the cut so the groove edges are rounded too.
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_move_to_index(modifier='cut', index=0)
    cutter.hide_render = True
    cutter.hide_set(True)

def parent(root, parts):
    for p in parts:
        p.parent = root

def smooth(ob):
    for poly in ob.data.polygons:
        poly.use_smooth = True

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

# ---- Base: stepped, bevelled anodized body; seat groove; front light guide.
W = 11.85
base = empty('Base')
body = box('Base body', (W, 2.15, .46), (0, 0, 0), ANODIZED, .06, 4)
cap = box('Base cap', (W - .3, 1.62, .12), (0, 0, .27), ANODIZED, .045, 3)
seat = box('Seat cutter', (W - 1.2, .92, .1), (0, 0, .33), ANODIZED)
cut(cap, seat)
front = box('Guide cutter', (W - .85, .2, .07), (0, -1.075, .02), ANODIZED)
cut(body, front)
guide = box('Light guide', (W - .95, .06, .045), (0, -1.03, .02), GUIDE, .012, 2)
feet = []
for x in (-W / 2 + .75, W / 2 - .75):
    for y in (-.72, .72):
        bpy.ops.mesh.primitive_cylinder_add(radius=.19, depth=.07, location=(x, y, -.265), vertices=40)
        foot = bpy.context.object; foot.name = 'Foot'; foot.data.materials.append(RUBBER)
        mod = foot.modifiers.new('bevel', 'BEVEL'); mod.width, mod.segments = .02, 2
        smooth(foot)
        feet.append(foot)
for ob in (body, cap):
    uv(ob, 3.0)
parent(base, [body, cap, guide, *feet, seat, front])

# ---- Standoff: steel shaft, hex nuts at both plates, domed front cap, azure ring.
stand = empty('Standoff')
bpy.ops.mesh.primitive_cylinder_add(radius=.07, depth=.96, vertices=48, rotation=(math.pi / 2, 0, 0))
shaft = bpy.context.object; shaft.name = 'Shaft'; shaft.data.materials.append(STEEL)
nuts = []
for y in (-.43, .43):
    bpy.ops.mesh.primitive_cylinder_add(radius=.15, depth=.08, vertices=6, location=(0, y, 0), rotation=(math.pi / 2, 0, 0))
    nut = bpy.context.object; nut.name = 'Nut'; nut.data.materials.append(STEEL)
    mod = nut.modifiers.new('bevel', 'BEVEL'); mod.width, mod.segments = .012, 2
    nuts.append(nut)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.11, segments=48, ring_count=24, location=(0, -.48, 0))
dome = bpy.context.object; dome.name = 'Dome'; dome.scale = (1, .45, 1); dome.data.materials.append(STEEL)
bpy.ops.mesh.primitive_torus_add(major_radius=.088, minor_radius=.011, location=(0, -.5, 0), rotation=(math.pi / 2, 0, 0))
ring = bpy.context.object; ring.name = 'Ring'; ring.data.materials.append(RING)
for ob in (shaft, dome, *nuts):
    smooth(ob)
parent(stand, [shaft, *nuts, dome, ring])

# ---- Frame: dark backing slab with a brushed aluminium bezel and chamfered lip.
F, inner = 10.72, 10.16
frame = empty('Frame')
back = box('Backing', (F, .32, F), (0, 0, 0), ANODIZED, .05, 3)
bezel = box('Bezel', (F, .16, F), (0, -.23, 0), SILVER, .035, 4)
window = box('Window cutter', (inner, .4, inner), (0, -.23, 0), SILVER)
cut(bezel, window)
uv(back, 4.0); uv(bezel, 4.0)
parent(frame, [back, bezel, window])
for root, x in ((base, 0), (stand, 0), (frame, 0)):
    root.location.x = x

# ---- Optional preview render: the three parts on a dark sweep, studio lit.
if preview:
    base.location = (0, -1.5, -3.2); stand.location = (4.6, -4.2, -2.35); stand.scale = (3.2, 3.2, 3.2)
    frame.location = (-1.2, 3.5, 1.6); frame.scale = (.5, .5, .5)
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -3.56))
    floor = bpy.context.object; floor.data.materials.append(material('Floor', (.006, .006, .007), 0, .45))
    world = bpy.data.worlds.new('World'); scene.world = world
    world.use_nodes = True; world.node_tree.nodes['Background'].inputs['Color'].default_value = (0, 0, 0, 1)
    def light(name, loc, energy, size, color=(1, 1, 1)):
        data = bpy.data.lights.new(name, 'AREA'); data.energy, data.size, data.color = energy, size, color
        ob = bpy.data.objects.new(name, data); scene.collection.objects.link(ob); ob.location = loc
        con = ob.constraints.new('TRACK_TO'); con.target = frame; con.track_axis = 'TRACK_NEGATIVE_Z'
    light('Key', (-9, -10, 9), 2600, 7)
    light('Rim', (10, 8, 5), 2200, 4, (.55, .7, 1))
    light('Fill', (6, -12, 1), 400, 10)
    cam = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera')); scene.collection.objects.link(cam)
    cam.location = (11, -21, 4.5); cam.data.lens = 38
    aim = empty('Aim'); aim.location = (0, -.5, -1.2)
    con = cam.constraints.new('TRACK_TO'); con.target = aim; con.track_axis = 'TRACK_NEGATIVE_Z'; con.up_axis = 'UP_Y'
    scene.camera = cam
    scene.render.engine = 'CYCLES'; scene.cycles.samples = 160; scene.cycles.use_denoising = False
    scene.cycles.device = 'CPU'
    scene.render.resolution_x, scene.render.resolution_y = 1280, 720
    scene.view_settings.view_transform = 'AgX' if 'AgX' in [v.identifier for v in bpy.types.ColorManagedViewSettings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
    scene.render.filepath = preview
    bpy.ops.render.render(write_still=True)
    raise SystemExit

out = os.path.join(ROOT, 'blender', 'out', 'studio.glb')
bpy.ops.object.select_all(action='DESELECT')
for ob in scene.objects:
    if 'cutter' not in ob.name:
        ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_apply=True,
                          export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
print('exported', out, os.path.getsize(out), 'bytes')
