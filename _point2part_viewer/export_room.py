"""Export the Point2Part website-cover scene for the web.
COVER=/path/to/point2part_cover_final/render_cover.py OUT=room.glb blender -b --python export_room.py
Runs the cover's own scene setup (never its rendering, and with its file writes disabled), so poses,
colours and prompt points are the ones in the film. The motion itself is ported in viewer.js."""
import os,re,bpy,bmesh,numpy as np
from pathlib import Path
from mathutils import Vector,Matrix
cover=Path(os.environ['COVER']); out=os.environ['OUT']
src=cover.read_text().split("(R/'frames').mkdir")[0]
src,n=re.subn(r"\(R/'[\w.]+'\)\.write_text\(","(lambda *_:None)(",src); assert n==3 and 'write_text' not in src
import sys; sys.argv=['blender']; sys.dont_write_bytecode=True
g={'__file__':str(cover),'__name__':'cover'}; exec(compile(src,str(cover),'exec'),g)
s=g['s']; animate=g['animate']; animate(0); dg=bpy.context.evaluated_depsgraph_get()
print('VIEW',s.view_settings.view_transform,s.view_settings.look,s.view_settings.exposure,'WORLD',[(x.type,[tuple(i.default_value) if hasattr(i.default_value,'__len__') else i.default_value for i in x.inputs if hasattr(i,'default_value')]) for x in s.world.node_tree.nodes])
for o in s.objects:
    if o.type=='LIGHT': print('LIGHT',o.name,o.data.type,o.data.energy,tuple(round(c,2) for c in o.data.color),getattr(o.data,'size',None),[round(v,2) for v in o.matrix_world.translation])
def mat(name,col=(.8,.8,.8),img=None,rough=.65):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough; b.inputs['Base Color'].default_value=(*col[:3],1)
    if img: t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=img; m.node_tree.links.new(t.outputs['Color'],b.inputs['Base Color'])
    return m
def base(o):
    for x in o.material_slots:
        for q in x.material.node_tree.nodes:
            if q.type=='BSDF_PRINCIPLED': return tuple(q.inputs['Base Color'].default_value)
def image(o):
    for x in o.material_slots:
        for q in x.material.node_tree.nodes:
            if q.type=='TEX_IMAGE' and q.image: return q.image
def flatten(img,bg=(.60,.565,.515)):   # transparent photos sit on the beige mat seen in the film
    a=np.empty(img.size[0]*img.size[1]*4,np.float32); img.pixels.foreach_get(a); a=a.reshape(-1,4)
    if a[:,3].min()>.99: return img
    al=a[:,3:4]; a[:,:3]=a[:,:3]*al+np.array(bg,np.float32)*(1-al); a[:,3]=1
    r=bpy.data.images.new(img.name+'_flat',*img.size); r.pixels.foreach_set(a.ravel()); r.pack(); return r
MAT4=(.50,.50,.495)
lin=lambda c:[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c[:3]]
jobs=[]   # name, mesh datablock, matrix, faces, colour, image, extras
def add(name,me,M,lim,col,img=None,**x): jobs.append((name,me,M.copy(),lim,col,img,x))
for num in (2,4,6):
    dots=g['prompts'][num]
    for i,o in enumerate(g['arms'][num]):
        add(f'arm{num}__{i}',o.data,g['base'][o.name],3000,lin(g['mats'][o.name][1]))
    for i,(d,p) in enumerate(dots): jobs.append((f'dot_arm{num}__{i}',None,None,0,None,None,{'p':list(p)}))
for cat,objs in (('robot',g['robot_objs']),('rocket',g['rocket_objs']),('figure',g['humans'])):
    loc={r[1].name:(r[2],r[3]) for r in g['extra_dots']['human' if cat=='figure' else cat]}
    for i,o in enumerate(objs):
        if cat=='robot': M=g['robot_full'][o.name]; me=o.data; c=g['robot_colors'][o.name]; x={'flat':[v for r in (g['robot_flat'][o.name]@M.inverted()) for v in r],'away':list((g['robot_centers'][o.name]-g['robot_center'])*.23)}; lim=2000
        elif cat=='rocket': M=g['rocket_base'][o.name]; me=g['rocket_repaired'][o.name]; c=g['rocket_colors'][o.name]; x={}; lim=6000
        else: M=o.matrix_world; me=o.data; c=g['human_colors'][o.name]; x={}; lim=5000
        p,ok=loc[o.name]
        if ok: x['dot']=list(M@p)
        add(f'{cat}__{i}',me,M,lim,c,**x)
k=0
for o in s.objects:
    n=o.name; m=re.match(r'(Table|Chair|Cabinet and lamp) / part_(\d+)',n)
    if m: add({'Table':'table','Chair':'chair','Cabinet and lamp':'lamp'}[m[1]]+'__'+str(int(m[2])),o.data,o.matrix_world,2500,base(o))
    elif n.startswith('User photo 04'): k+=1; add(f'room__{k}',o.data,o.matrix_world,0,lin(MAT4))   # mat behind the cover's own input photo
    elif n.startswith('User photo') or n=='Cover original image input': k+=1; add(f'photo__{k}',o.data,o.matrix_world,0,(1,1,1),flatten(image(o),MAT4 if n.startswith('Cover') else (.60,.565,.515)))
    elif re.match(r'(Floor foundation|Oak floor|Back |Left |Display shelf|Shelf upright|Frame 0|Photo \d hanging)',n):
        k+=1; add(f'room__{k}',bpy.data.meshes.new_from_object(o.evaluated_get(dg)),o.matrix_world,0,base(o))
t=bpy.data.scenes.new('web'); bpy.context.window.scene=t; tot=0
for name,me,M,lim,col,img,x in jobs:
    if me is None: q=bpy.data.objects.new(name,None); t.collection.objects.link(q)
    else:
        me=me.copy(); me.transform(M)
        if M.determinant()<0: me.flip_normals()
        me.materials.clear(); me.materials.append(mat(name,col,img))
        if not img:
            for u in list(me.uv_layers): me.uv_layers.remove(u)
        for a in list(me.color_attributes): me.color_attributes.remove(a)
        q=bpy.data.objects.new(name,me); t.collection.objects.link(q)
        if lim:
            b=bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5); b.to_mesh(me); b.free()
        for e in t.objects: e.select_set(False)
        bpy.context.view_layer.objects.active=q; q.select_set(True); f=sum(len(p.vertices)-2 for p in me.polygons)
        if lim and f>lim: d=q.modifiers.new('d','DECIMATE'); d.ratio=lim/f; bpy.ops.object.modifier_apply(modifier='d')
        if lim:
            bpy.ops.object.shade_smooth_by_angle(angle=.35 if name.split('__')[0] in('table','chair','lamp') else .7)
            w=q.modifiers.new('w','WEIGHTED_NORMAL'); w.keep_sharp=True; w.weight=100; bpy.ops.object.modifier_apply(modifier='w')
        c=sum((Vector(v) for v in q.bound_box),Vector())/8; q.data.transform(Matrix.Translation(-c)); q.location=c
        tot+=sum(len(p.vertices)-2 for p in q.data.polygons)
    for a,v in x.items(): q[a]=v
print('TOTAL',tot,len(jobs))
r=next(j for j in jobs if j[0]=='robot__0'); print('FLAT',np.round(np.array(r[6]['flat']).reshape(4,4),3).tolist())
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_active_scene=True,export_extras=True,export_animations=False,export_cameras=False,export_lights=False,export_image_format='JPEG',export_image_quality=85,export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=7,export_draco_position_quantization=14,export_draco_normal_quantization=10)
print('EXPORTED',flush=True); os._exit(0)
