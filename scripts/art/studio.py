# Blender -b -P studio.py -- PHDIR OUTDIR RES SAMPLES name,name|all      (still-life studio: one subject, dark cave floor, warm key, teal rim)
import bpy,sys,os,math,random,time
from mathutils import Vector,Matrix,Euler
PH,OUT,RES,SMP,WHICH=sys.argv[sys.argv.index("--")+1:][:5];RES=int(RES);SMP=int(SMP);os.makedirs(OUT,exist_ok=True)
GOLD=(1.0,.62,.24);AMB=(1.0,.46,.12);RED=(1.0,.10,.06);ICE=(.35,.72,1.0);TEAL=(.12,.55,.75);GRN=(.25,.95,.55);WHT=(1,.9,.78);VIO=(.55,.35,1.0)
R=math.radians
def mat(n,col=(.02,.02,.025),metal=0,rough=.4,em=None,es=0,trans=0,ior=1.45,bump=0,bs=30):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=(*col,1);b.inputs["Metallic"].default_value=metal;b.inputs["Roughness"].default_value=rough;b.inputs["Transmission Weight"].default_value=trans;b.inputs["IOR"].default_value=ior
    if em:b.inputs["Emission Color"].default_value=(*em,1);b.inputs["Emission Strength"].default_value=es
    if bump:
        x=t.nodes.new("ShaderNodeTexNoise");x.inputs["Scale"].default_value=bs;x.inputs["Detail"].default_value=8;u=t.nodes.new("ShaderNodeBump");u.inputs["Strength"].default_value=bump;u.inputs["Distance"].default_value=.05
        t.links.new(x.outputs["Fac"],u.inputs["Height"]);t.links.new(u.outputs["Normal"],b.inputs["Normal"])
        r=t.nodes.new("ShaderNodeMapRange");r.inputs["To Min"].default_value=max(.05,rough-.18);r.inputs["To Max"].default_value=min(1,rough+.25);t.links.new(x.outputs["Fac"],r.inputs["Value"]);t.links.new(r.outputs["Result"],b.inputs["Roughness"])
    return m
def gold(r=.24):return mat("gold",(1.0,.56,.17),1,r,bump=.06,bs=40)
def dgold(r=.35):return mat("dgold",(.62,.33,.09),1,r,bump=.08,bs=30)
def steel(r=.35):return mat("steel",(.16,.17,.19),1,r,bump=.10,bs=60)
def black(r=.42):return mat("black",(.012,.013,.016),.6,r,bump=.12,bs=70)
def glass(c=(1,1,1),r=.0):return mat("glass",c,0,r,trans=1,ior=1.45)
def glow(c,s):return mat("glow",(0,0,0),0,.5,em=c,es=s)
def put(o,m,sm=1,bev=0):
    o.data.materials.clear();o.data.materials.append(m)
    if bev:
        b=o.modifiers.new("b","BEVEL");b.width=bev;b.segments=3;b.limit_method="ANGLE"
    if sm:
        for p in o.data.polygons:p.use_smooth=True
        if bev:o.modifiers.new("w","WEIGHTED_NORMAL")
        else:
            try:
                bpy.ops.object.select_all(action="DESELECT");o.select_set(1);bpy.context.view_layer.objects.active=o;bpy.ops.object.shade_smooth_by_angle(angle=R(35))
            except Exception:pass
    return o
P=bpy.ops.mesh
def cyl(r,h,loc,m,rot=(0,0,0),bev=0,v=96):P.primitive_cylinder_add(radius=r,depth=h,location=loc,rotation=rot,vertices=v);return put(bpy.context.object,m,1,bev)
def box(s,loc,m,rot=(0,0,0),bev=.01):
    P.primitive_cube_add(size=1,location=loc,rotation=rot);o=bpy.context.object;o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return put(o,m,1,bev)
def sph(r,loc,m,s=(1,1,1)):P.primitive_uv_sphere_add(radius=r,location=loc,segments=96,ring_count=48);o=bpy.context.object;o.scale=s;return put(o,m)
def tor(R1,r,loc,m,rot=(0,0,0),s=(1,1,1)):P.primitive_torus_add(major_radius=R1,minor_radius=r,location=loc,rotation=rot,major_segments=128,minor_segments=32);o=bpy.context.object;o.scale=s;return put(o,m)
def cone(r1,r2,h,loc,m,rot=(0,0,0),v=96):P.primitive_cone_add(radius1=r1,radius2=r2,depth=h,location=loc,rotation=rot,vertices=v);return put(bpy.context.object,m)
def model(n,size=1.0,loc=(0,0,0),rot=0,keep=None,drop=None,tilt=(0,0),over=None,ground=True,noglass=False):
    """import a Poly Haven model, scale its largest side to `size`, stand it on the floor at loc"""
    a=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=os.path.join(PH,n,n+".gltf"));new=[o for o in bpy.data.objects if o not in a];ms=[o for o in new if o.type=="MESH"]
    if keep:
        for o in list(ms):
            if not any(k in o.name for k in keep):bpy.data.objects.remove(o,do_unlink=True)
    if drop:
        for o in list(ms):
            if any(k in o.name for k in drop):bpy.data.objects.remove(o,do_unlink=True)
    ms=[o for o in bpy.data.objects if o not in a and o.type=="MESH"];bpy.context.view_layer.update()
    M=Matrix.Rotation(R(rot),4,"Z")@Matrix.Rotation(R(tilt[0]),4,"X")@Matrix.Rotation(R(tilt[1]),4,"Y")
    for o in ms:
        w=o.matrix_world.copy();o.parent=None;o.matrix_world=M@w
    bpy.context.view_layer.update()
    def bb():
        c=[o.matrix_world@Vector(v) for o in ms for v in o.bound_box];return Vector([min(p[i] for p in c) for i in range(3)]),Vector([max(p[i] for p in c) for i in range(3)])
    lo,hi=bb();s=size/max(hi-lo);C=(lo+hi)/2;T=Matrix.Translation(Vector(loc))@Matrix.Scale(s,4)@Matrix.Translation(-Vector((C.x,C.y,lo.z if ground else C.z)))
    for o in ms:o.matrix_world=T@o.matrix_world
    if over:
        for o in ms:put(o,over)
    if noglass:
        import bmesh
        for o in ms:
            ids=[i for i,q in enumerate(o.data.materials) if q and "lass" in q.name]
            if ids:
                b=bmesh.new();b.from_mesh(o.data);bmesh.ops.delete(b,geom=[f for f in b.faces if f.material_index in ids],context="FACES");b.to_mesh(o.data);b.free()
    bpy.context.view_layer.update();print("MODEL",n,[o.name for o in ms][:14],[round(x*s,2) for x in (hi-lo)]);return ms
def light(kind,loc,col,en,size=.5,tgt=(0,0,.4),spot=40,blend=.6):
    d=bpy.data.lights.new("l",kind);d.color=col;d.energy=en
    if kind=="SPOT":d.spot_size=R(spot);d.spot_blend=blend;d.shadow_soft_size=size
    elif kind=="AREA":d.size=size
    else:d.shadow_soft_size=size
    o=bpy.data.objects.new("l",d);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat("-Z","Y").to_euler();return o
def studio(key=(1,.74,.46),ke=620,rim=TEAL,re=130,fill=10,bokeh=((GOLD,7),(TEAL,5)),fog=.028,seed=1,floor="stone",cam=(0,-4.2,1.5),look=(0,0,.45),lens=82,fst=2.6,shaft=1,keyat=(1.9,-2.3,3.7),spot=26,back=(GOLD,420),bk=1.0):
    sc=bpy.context.scene;w=bpy.data.worlds.new("w");sc.world=w;w.use_nodes=True;w.node_tree.nodes["Background"].inputs[0].default_value=(.008,.018,.028,1);w.node_tree.nodes["Background"].inputs[1].default_value=.55
    P.primitive_plane_add(size=60,location=(0,0,0));f=bpy.context.object
    fm=mat("floor",(.010,.013,.017),0,.34,bump=.35,bs=5) if floor=="stone" else mat("floor",(.045,.02,.009),0,.38,bump=.10,bs=3) if floor=="wood" else mat("floor",(.005,.006,.008),0,.12,bump=.02,bs=2)
    f.data.materials.append(fm)
    box((60,.1,30),(0,9,10),mat("wall",(.012,.018,.024),0,.8,bump=.6,bs=1.2),bev=0)
    if fog:
        P.primitive_cube_add(size=1,location=(0,1.6,2.2));v=bpy.context.object;v.scale=(9,9,5.2);m=bpy.data.materials.new("fog");m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new("ShaderNodeOutputMaterial");s=t.nodes.new("ShaderNodeVolumeScatter");s.inputs["Density"].default_value=fog;s.inputs["Anisotropy"].default_value=.35;t.links.new(s.outputs[0],o.inputs["Volume"]);v.data.materials.append(m)
    light("SPOT",keyat,key,ke,.12,look,spot,.55)
    light("AREA",(-2.6,1.6,1.9),rim,re,1.4,look)
    light("AREA",(.6,-3.6,2.6),(.75,.85,1),fill,2.4,look)
    if back:light("SPOT",(1.5,2.6,3.4),back[0],back[1],.15,look,34,.6)
    if shaft:light("SPOT",(-.5,1.5,5.2),GOLD,900*shaft,.05,(.15,.9,0),17,.35)
    rnd=random.Random(seed)
    for c,n in bokeh:
        for i in range(n):
            sph(rnd.uniform(.012,.032)*bk,(rnd.uniform(-3.1,3.1),rnd.uniform(6.2,8.4),rnd.uniform(.7,3.2)),glow(c,rnd.uniform(8,26)))
    c=bpy.data.cameras.new("c");co=bpy.data.objects.new("c",c);bpy.context.collection.objects.link(co);co.location=cam;co.rotation_euler=(Vector(look)-Vector(cam)).to_track_quat("-Z","Y").to_euler()
    c.lens=lens;c.dof.use_dof=True;c.dof.focus_distance=(Vector(look)-Vector(cam)).length;c.dof.aperture_fstop=fst/10;sc.camera=co;return co
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine="CYCLES";pr=bpy.context.preferences.addons["cycles"].preferences;pr.compute_device_type="METAL";pr.get_devices()
    for d in pr.devices:d.use=d.type=="METAL"
    c=sc.cycles;c.device="GPU";c.samples=SMP;c.use_denoising=True;c.denoiser="OPENIMAGEDENOISE";c.max_bounces=10;c.volume_bounces=1;c.sample_clamp_indirect=4;c.caustics_reflective=False;c.caustics_refractive=False;c.use_adaptive_sampling=True;c.adaptive_threshold=.02
    sc.render.resolution_x=RES;sc.render.resolution_y=RES;sc.view_settings.view_transform="AgX";sc.view_settings.look="AgX - Medium High Contrast";sc.view_settings.exposure=.35;sc.render.image_settings.file_format="PNG"
S={}
def tile(f):S[f.__name__]=f;return f
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"tiles.py")).read())
names=list(S) if WHICH=="all" else WHICH.split(",")
for n in names:
    t=time.time()
    try:
        reset();S[n]();bpy.context.scene.render.filepath=os.path.join(OUT,n+".png");bpy.ops.render.render(write_still=True);print("DONE",n,round(time.time()-t,1),flush=True)
    except Exception as e:
        import traceback;traceback.print_exc();print("FAIL",n,e,flush=True)
