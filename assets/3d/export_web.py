# Bakes Computer.blend into a small web model with one object per moving group.
import bpy, sys, math
src, dst = sys.argv[1], sys.argv[2]
bpy.ops.wm.open_mainfile(filepath=src, load_ui=False, use_scripts=False)
O = bpy.data.objects
O['Button'].modifiers['Subdivision'].levels = 1 if 'Subdivision' in O['Button'].modifiers else 1
for m in O['Button'].modifiers:
    if m.type == 'SUBSURF': m.levels = 1
for m in O['KeyboardCoil'].modifiers:
    if m.type == 'SCREW': m.steps = 7
for n in ['Logo3000', 'LogoARC', 'LogoARCKeyboard']:
    O[n].data.resolution_u = 2; O[n].data.bevel_resolution = 0
GROUPS = {
  'monitor': ['MonitorCasing', 'LowerMonitorCasing', 'Button', 'Logo3000'],
  'stand': ['Stand'],
  'system': ['Desktop', 'ComputerPort', 'PowerButton', 'PowerIcon', 'LogoARC'],
  'keyboard': ['Keyboard', 'LogoARCKeyboard'],
  'keys': ['Keys'],
  'mouse': ['Mouse', 'Clicker', 'MouseConnecter'],
  'coil': ['KeyboardCoil'], 'cord': ['Cylinder'],
}
DECIMATE = {'Cylinder': .16, 'KeyboardCoil': .55, 'Button': .5, 'Logo3000': .6, 'Keys': .75}
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
out = []
for g, names in GROUPS.items():
    parts = []
    for n in names:
        o = O[n]; me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=False, depsgraph=dg)
        me.transform(o.matrix_world)
        if o.matrix_world.determinant() < 0: me.flip_normals()
        while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
        while me.color_attributes: me.color_attributes.remove(me.color_attributes[0])
        k = bpy.data.objects.new(g + '_' + n, me); bpy.context.scene.collection.objects.link(k)
        if n in DECIMATE:
            d = k.modifiers.new('d', 'DECIMATE'); d.ratio = DECIMATE[n]
        if not me.materials: me.materials.append(bpy.data.materials['Beige'])
        parts.append(k)
    out.append((g, parts))
bpy.ops.object.select_all(action='DESELECT')
finals = []
for g, parts in out:
    bpy.ops.object.select_all(action='DESELECT')
    for k in parts:
        k.select_set(True); bpy.context.view_layer.objects.active = k
        for m in list(k.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    if len(parts) > 1: bpy.ops.object.join()
    k = bpy.context.view_layer.objects.active; k.name = g
    bpy.ops.object.shade_auto_smooth(angle=math.radians(35)) if g not in ('coil', 'cord') else bpy.ops.object.shade_smooth()
    for m in list(k.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    k.data.calc_loop_triangles(); print(g, 'tris', len(k.data.loop_triangles), [s.name for s in k.data.materials])
    finals.append(k)
bpy.ops.object.select_all(action='DESELECT')
for k in finals: k.select_set(True)
bpy.ops.export_scene.gltf(filepath=dst, use_selection=True, export_format='GLB', export_yup=True, export_apply=False,
  export_texcoords=False, export_animations=False, export_cameras=False, export_lights=False)
