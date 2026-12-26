HOT=(1,.36,.045)
FIG=os.environ.get("FIG","")   # the app's own grey figure on black (a PNG), only for the scenes that show it
def lathe(prof,m,loc=(0,0,0),n=96,bev=0):
    vs=[];fs=[]
    for i in range(n):
        a=2*math.pi*i/n
        for r,z in prof:vs.append((r*math.cos(a),r*math.sin(a),z))
    k=len(prof)
    for i in range(n):
        j=(i+1)%n
        for q in range(k-1):fs.append((i*k+q,j*k+q,j*k+q+1,i*k+q+1))
    me=bpy.data.meshes.new("l");me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new("l",me);bpy.context.collection.objects.link(o);o.location=loc;put(o,m);bpy.context.view_layer.update()
    b=o.modifiers.new("r","WELD");return o
def grp(objs,loc=(0,0,0),rot=(0,0,0),s=1):
    e=bpy.data.objects.new("g",None);bpy.context.collection.objects.link(e);bpy.context.view_layer.update()
    for o in objs:o.parent=e
    e.location=loc;e.rotation_euler=[R(x) for x in rot];e.scale=(s,s,s);bpy.context.view_layer.update();return e
def plate(r=.5,t=.11,m=None,rim=None,axis="Y"):
    m=m or black(.38);prof=[(.055,-t*.42),(.16*r/.5,-t*.42),(.19*r/.5,-t*.18),(.36*r/.5,-t*.18),(.40*r/.5,-t*.5),(r*.985,-t*.5),(r,-t*.42),(r,t*.42),(r*.985,t*.5),(.40*r/.5,t*.5),(.36*r/.5,t*.18),(.19*r/.5,t*.18),(.16*r/.5,t*.42),(.055,t*.42),(.055,-t*.42)]
    L=[lathe(prof,m)]
    if rim:L+= [tor(r*.90,.009,(0,0,t*.5),rim),tor(r*.44,.006,(0,0,t*.5),rim),tor(r*.90,.009,(0,0,-t*.5),rim)]
    return L
def dumbbell(m,h,L=.46,r=.2):
    o=[cyl(.034,L*1.1,(0,0,0),h,(0,R(90),0))]
    for sx in(-1,1):
        for i,(rr,t) in enumerate([(r,.09),(r*.94,.07),(r*.8,.05)]):o.append(cyl(rr,t,(sx*(L/2+.05+[0,.085,.15][i]),0,0),m,(0,R(90),0),.012))
        o.append(cyl(r*.5,.012,(sx*(L/2+.05+.18),0,0),h,(0,R(90),0),.003))
    return o
def fmat(es):   # hot core, deep orange rim
    m=bpy.data.materials.new("fl");m.use_nodes=True;t=m.node_tree;t.nodes.clear();L=t.links;lw=t.nodes.new("ShaderNodeLayerWeight");lw.inputs[0].default_value=.38;r=t.nodes.new("ShaderNodeValToRGB");r.color_ramp.elements[0].position=.12;r.color_ramp.elements[0].color=(1,.52,.10,1);r.color_ramp.elements[1].position=.75;r.color_ramp.elements[1].color=(1,.10,.005,1)
    e=t.nodes.new("ShaderNodeEmission");e.inputs["Strength"].default_value=es;tr=t.nodes.new("ShaderNodeBsdfTransparent");mx=t.nodes.new("ShaderNodeMixShader");k=t.nodes.new("ShaderNodeMapRange");k.inputs["From Min"].default_value=.55;k.inputs["From Max"].default_value=1;o=t.nodes.new("ShaderNodeOutputMaterial")
    L.new(lw.outputs["Facing"],r.inputs[0]);L.new(r.outputs[0],e.inputs[0]);L.new(lw.outputs["Facing"],k.inputs["Value"]);L.new(k.outputs[0],mx.inputs[0]);L.new(e.outputs[0],mx.inputs[1]);L.new(tr.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],o.inputs["Surface"]);return m
def flame(loc,h=.3,es=26,lean=0):
    p=[(0,0)]+[(math.sin(math.pi*(i/18)**.62)*h*.26*(1-.25*i/18),h*i/18) for i in range(1,18)]+[(0.0005,h)];o=lathe(p,fmat(es),loc);[setattr(v.co,"x",v.co.x+lean*(v.co.z/h)**2*h+.05*h*math.sin(v.co.z/h*7)*(v.co.z/h)) for v in o.data.vertices];light("POINT",(loc[0],loc[1],loc[2]+h*.5),(1,.55,.2),26*h/.3,.05);return o
def gear(r,n,t,m,hole=.3):
    L=[lathe([(r*hole,-t/2),(r*.60,-t/2),(r*.64,-t*.28),(r*.76,-t*.28),(r*.80,-t/2),(r*.9,-t/2),(r*.9,t/2),(r*.80,t/2),(r*.76,t*.28),(r*.64,t*.28),(r*.60,t/2),(r*hole,t/2),(r*hole,-t/2)],m)]
    for i in range(n):
        a=2*math.pi*i/n;L.append(box((r*.22,2*math.pi*r*.9/n*.52,t*.96),(r*.97*math.cos(a),r*.97*math.sin(a),0),m,(0,0,a),.012))
    return L
def dart(tip,d,c):
    g=gold(.2);L=[cone(.012,.0,.10,(0,0,-.05),steel(.2),(R(180),0,0)),cyl(.022,.17,(0,0,.085),g,bev=.004),cyl(.009,.13,(0,0,.235),black())]
    f=mat("fl",c,0,.5,em=c,es=.35)
    for a in(0,90):L.append(box((.10,.004,.12),(0,0,.345),f,(0,0,R(a)),0))
    e=grp(L);e.rotation_euler=Vector(d).to_track_quat("Z","Y").to_euler();e.location=tip;return e
def figure(h,loc,col,es,al=1.0,rot=0):   # the app's own grey figure as a light: a flat card with the drawing's alpha
    im=bpy.data.images.load(FIG);w=h*im.size[0]/im.size[1];P.primitive_plane_add(size=1,location=loc,rotation=(R(90),0,R(rot)));o=bpy.context.object;o.scale=(w,h,1)
    m=bpy.data.materials.new("fig");m.use_nodes=True;t=m.node_tree;t.nodes.clear();x=t.nodes.new("ShaderNodeTexImage");x.image=im;e=t.nodes.new("ShaderNodeEmission");tr=t.nodes.new("ShaderNodeBsdfTransparent");mx=t.nodes.new("ShaderNodeMixShader");out=t.nodes.new("ShaderNodeOutputMaterial")
    c=t.nodes.new("ShaderNodeValToRGB");c.color_ramp.elements[0].position=.07;c.color_ramp.elements[0].color=(col[0]*.03,col[1]*.03,col[2]*.03,1);c.color_ramp.elements[1].position=.62;c.color_ramp.elements[1].color=(*col,1)
    a=t.nodes.new("ShaderNodeMath");a.operation="MULTIPLY";a.inputs[1].default_value=al
    L=t.links;L.new(x.outputs["Color"],c.inputs[0]);L.new(c.outputs[0],e.inputs["Color"]);e.inputs["Strength"].default_value=es;L.new(x.outputs["Alpha"],a.inputs[0]);L.new(a.outputs[0],mx.inputs[0]);L.new(tr.outputs[0],mx.inputs[1]);L.new(e.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],out.inputs["Surface"]);o.data.materials.append(m);return o
def flask(x,y,s,lv,col=HOT,es=.6,kind="erl"):   # laboratory glass with a glowing fill
    if kind=="erl":p=[(0,.01),(.27,.01),(.30,.04),(.29,.08),(.09,.50),(.085,.70),(.11,.72)]
    elif kind=="round":p=[(0,.02)]+[(.27*math.sin(t),.29-.27*math.cos(t)) for t in [i*R(160)/16 for i in range(1,17)]]+[(.085,.75),(.11,.77)]
    else:p=[(0,.01),(.17,.01),(.18,.03),(.18,.80),(.20,.82)]
    g=lathe(p,glass(),(x,y,0));g.scale=(s,s,s);so=g.modifiers.new("s","SOLIDIFY");so.thickness=.012
    q=[(max(0,r-.02),z+.012) for r,z in p if z<=lv];
    for k in range(len(p)-1):
        if p[k][1]<=lv<p[k+1][1]:f=(lv-p[k][1])/(p[k+1][1]-p[k][1]);q.append((p[k][0]+(p[k+1][0]-p[k][0])*f-.02,lv))
    q.append((0,q[-1][1]));l=lathe(q,mat("liq",(.9,.4,.06),0,.1,em=col,es=es),(x,y,0));l.scale=(s,s,s)
@tile
def goal():model("seadogs_compass",1.25,(0,0,0),rot=24);studio(cam=(0,-3.2,2.7),look=(0,.12,.2),lens=78,seed=3,floor="wood")
@tile
def block():
    k=["piece_king_white","piece_queen_white","piece_pawn_black_01","piece_knight_black_01","board"]
    model("chess_set",4.6,(-.35,1.3,0),rot=0);studio(cam=(.2,-3.4,1.0),look=(0,0,.38),lens=70,fst=1.5,seed=5)
@tile
def travel():model("vintage_suitcase",1.1,(0,0,0),rot=-28,keep=["suitcase_01"]);studio(cam=(0,-4.2,1.3),look=(0,0,.42),seed=8,bokeh=((GOLD,9),(ICE,4)))
@tile
def racing():model("horse_statue_01",1.45,(0,0,0),rot=62,over=dgold(.28));studio(cam=(0,-4.6,1.0),look=(0,0,.72),seed=9,bokeh=((RED,8),(GOLD,3)),rim=RED,re=190)
@tile
def odds():
    model("dartboard",1.5,(0,0,0),rot=-14);dart((.015,-.20,.755),(.35,-1,.18),(1,.5,.1));dart((-.16,-.24,.90),(.25,-1,.10),(.8,.05,.03));studio(cam=(0,-4.6,1.1),look=(0,0,.76),seed=2,bokeh=((RED,5),(TEAL,5)))
@tile
def rest():model("vintage_pocket_watch",1.25,(0,0,0),rot=8);studio(cam=(0,-3.8,1.9),look=(0,0,.52),lens=78,seed=4)
@tile
def auto():
    grp(gear(.46,16,.15,gold(.22)),(-.20,0,.56),(90,8,0));grp(gear(.27,10,.15,steel(.3)),(.46,-.02,.80),(90,20,0));grp(gear(.20,8,.15,dgold(.3)),(.36,-.02,.27),(90,4,0));studio(cam=(.3,-4.2,.95),look=(.08,0,.56),seed=11)
@tile
def pausec():
    pr=[(.02,.0)]+[(max(.022,.30*math.sin(math.pi*min(1,(z/.5)*1.0))**.55*(1 if z<.36 else 1)),z) for z in [i*.5/24 for i in range(1,24)]]+[(.022,.5)]
    up=[(r,z+.5) for r,z in pr[1:]];full=[(.0,.0)]+[(r,z) for r,z in pr[1:]]+up+[(0,1.0)]
    lathe(full,glass(),(0,0,.09));lathe([(0,.012),(.255,.012),(.26,.05),(.20,.13),(.10,.21),(.015,.27),(0,.275)],gold(.5),(0,0,.09));lathe([(.0,.56),(.03,.56),(.17,.66),(.245,.76),(.20,.77),(0,.74)],gold(.5),(0,0,.09));cyl(.007,.34,(0,0,.44),gold(.5))
    for z in(.045,1.135):cyl(.36,.08,(0,0,z),dgold(.25),bev=.02)
    for a in(35,155,275):cyl(.02,1.05,(.31*math.cos(R(a)),.31*math.sin(R(a)),.59),dgold(.25))
    studio(cam=(0,-4.6,1.1),look=(0,0,.60),seed=12)
@tile
def turns():
    grp(dumbbell(black(.35),gold(.2)),(-.26,-.12,.21),(0,0,38),1.05);grp(dumbbell(gold(.26),steel(.2)),(.34,.20,.21),(0,0,-46),1.05);studio(cam=(0,-4,2.1),look=(.02,0,.20),lens=80,seed=13)
@tile
def recovery():
    m=mat("moon",(.52,.50,.46),0,.95);t=m.node_tree;b=t.nodes["Principled BSDF"];v=t.nodes.new("ShaderNodeTexVoronoi");v.inputs["Scale"].default_value=5.5;v.feature="SMOOTH_F1";n=t.nodes.new("ShaderNodeTexNoise");n.inputs["Scale"].default_value=3;n.inputs["Detail"].default_value=12
    r=t.nodes.new("ShaderNodeValToRGB");r.color_ramp.elements[0].position=.36;r.color_ramp.elements[0].color=(.13,.13,.14,1);r.color_ramp.elements[1].position=.62;r.color_ramp.elements[1].color=(.78,.74,.66,1);t.links.new(n.outputs["Fac"],r.inputs[0]);t.links.new(r.outputs[0],b.inputs["Base Color"])
    u=t.nodes.new("ShaderNodeBump");u.inputs["Strength"].default_value=.7;u.inputs["Distance"].default_value=.06;a=t.nodes.new("ShaderNodeMath");a.operation="ADD";t.links.new(v.outputs["Distance"],a.inputs[0]);t.links.new(n.outputs["Fac"],a.inputs[1]);t.links.new(a.outputs[0],u.inputs["Height"]);t.links.new(u.outputs["Normal"],b.inputs["Normal"])
    sph(.62,(0,.3,.92),m);studio(cam=(0,-4.6,.8),look=(0,.3,.74),key=(1,.9,.75),keyat=(3.4,.1,1.9),ke=900,spot=34,rim=(.15,.3,.6),re=6,fill=.3,back=None,shaft=0,seed=14,floor="gloss",bokeh=(),bk=.6,fog=.05)
@tile
def volume():
    for i,h in enumerate([.26,.48,.74,.98,.70]):
        x=(i-2)*.27;top=i==3;box((.20,.20,h),(x,0,h/2),gold(.22) if top else black(.3),bev=.014);box((.202,.202,.014),(x,0,h+.004),glow(HOT,2.6 if top else 1.1),bev=0)
    studio(cam=(1.3,-4.3,1.35),look=(0,0,.46),seed=15)
@tile
def truth():model("magnifying_glass_01",1.35,(-.02,.02,.07),rot=-42,tilt=(84,0));tor(.30,.02,(-.36,.40,.03),gold(.2)) if 0 else None;grp(plate(.42,.09,gold(.3),gold(.2)),(-.30,.34,.03),(0,0,0));studio(cam=(0,-3.0,3.0),look=(0,.06,.05),lens=80,seed=16,floor="wood")
@tile
def links():
    n=9
    for i in range(n):
        x=-1.0+i*.25;y=.34*math.sin(i*.42)-.1;tl=[64,50,36,22,10,0,0,0,0][i];h=.52;o=box((.075,.24,h),(0,0,h/2),black(.3),bev=.012);e=box((.079,.006,h*.9),(0,-.121,h/2),glow(HOT,1.7 if i<5 else .5),bev=0);e2=box((.079,.244,.008),(0,0,h+.002),glow(HOT,1.7 if i<5 else .5),bev=0);g=grp([o,e,e2],(x+.02,y,0.005),(0,tl,math.degrees(math.atan(.34*.42*math.cos(i*.42)/.25))*.7))
    studio(cam=(-.7,-4.0,1.7),look=(.0,0,.22),lens=72,seed=17)
@tile
def ahead():model("vintage_binocular",1.35,(0,0,0),rot=28);studio(cam=(0,-3.9,1.4),look=(0,0,.30),lens=88,seed=18,bokeh=((GOLD,12),(ICE,6)))
@tile
def recipe():model("chemistry_set",1.7,(0,0,0),rot=10);studio(cam=(0,-4.2,1.3),look=(0,0,.46),lens=80,seed=19)
@tile
def weaklink():
    for i in range(5):
        x=(i-2)*.40;bad=i==2;m=mat("hot",(.35,.02,.01),.6,.3,em=(1,.035,.01),es=1.0) if bad else steel(.25)
        o=tor(.20,.052,(x,0,.52),m,(R(90 if i%2==0 else 0)+R(12),0,0),(1.28,.82,1))
    light("POINT",(0,-.35,.6),RED,16,.1);studio(cam=(.5,-4.2,1.2),look=(0,0,.5),seed=20,rim=TEAL,re=200,bokeh=((RED,6),(TEAL,4)))
@tile
def order():
    for i,r in enumerate([.46,.38,.30,.23,.17]):
        grp(plate(r,.12,gold(.25) if i==0 else black(.34),gold(.2) if i else None),(-.72+[0,.40,.74,1.02,1.25][i],-.25+i*.20,r),(90,0,-58))
    studio(cam=(0,-4.2,1.1),look=(-.02,0,.36),lens=78,seed=21)
@tile
def meals():model("food_pomegranate_01",.62,(-.28,.10,0),rot=20);model("food_apple_01",.54,(.32,.16,0));model("lemon",.44,(.02,-.38,0),rot=60);studio(cam=(0,-3.8,1.6),look=(0,0,.24),lens=88,seed=22,floor="wood",bokeh=((GRN,5),(AMB,8)))
@tile
def versus():
    g=dgold(.24);cyl(.30,.06,(0,0,.03),g,bev=.02);cyl(.03,1.0,(0,0,.55),g);sph(.055,(0,0,1.07),g);b=[cyl(.022,1.25,(0,0,0),g,(0,R(90),0))]
    grp(b,(0,0,1.0),(0,9,0))
    for sx in(-1,1):
        x=sx*.61;z=1.0-sx*.098;pz=z-.56
        for a in(90,210,330):
            p=Vector((x+.21*math.cos(R(a)),.21*math.sin(R(a)),pz));q=Vector((x,0,z));d=q-p;o=cyl(.005,d.length,(p+q)/2,g);o.rotation_euler=d.to_track_quat("Z","Y").to_euler()
        lathe([(0,-.06),(.12,-.05),(.22,0),(.23,.006),(.21,.004),(.11,-.04),(0,-.05)],g,(x,0,pz));grp(plate(.13 if sx>0 else .10,.07,black(.3),gold(.2)),(x,0,pz+.0),(0,0,0))
        if sx>0:grp(plate(.11,.06,black(.3),gold(.2)),(x,0,pz+.065),(0,0,0))
    studio(cam=(0,-4.6,1.15),look=(0,0,.60),lens=80,seed=23)
@tile
def tools():model("metal_toolbox",1.4,(0,0,0),rot=-24);light("POINT",(0,0,.52),GOLD,26,.1);studio(cam=(0,-4.2,1.5),look=(0,0,.40),lens=84,seed=24)
@tile
def analytics():
    rnd=random.Random(4)
    for k,(x,a,y) in enumerate([(-.80,34,-.16),(0,0,.10),(.80,-34,-.16)]):
        L=[box((.74,.03,.62),(0,0,0),black(.25),bev=.01)];c=[TEAL,GOLD,TEAL][k]
        if k==1:
            for i in range(9):h=.08+.36*(i/8)**1.2+rnd.uniform(-.03,.05);L.append(box((.05,.006,h),(-.29+i*.072,-.02,-.23+h/2),glow(HOT,1.5),bev=0))
        else:
            z=-.1
            for i in range(16):
                z2=max(-.2,min(.2,z+rnd.uniform(-.07,.09)));p=Vector((-.31+i*.04,-.02,z));q=Vector((-.31+(i+1)*.04,-.02,z2));d=q-p;o=cyl(.006,d.length,(p+q)/2,glow((.05,.6,1),3),v=12);o.rotation_euler=d.to_track_quat("Z","Y").to_euler();L.append(o);z=z2
            for i in range(4):L.append(box((.62,.004,.002),(0,-.018,-.2+i*.13),glow(c,1.2),bev=0))
        grp(L,(x,y,.62),(0,0,a))
    box((2.1,.5,.10),(0,-.42,.12),black(.3),bev=.03)
    studio(cam=(0,-4.3,1.15),look=(0,0,.52),lens=72,seed=25,ke=240,back=None,bokeh=((ICE,5),(GOLD,3)))
@tile
def plateau():
    rnd=random.Random(5)
    for ix in range(-4,5):
        for iz in range(0,6):
            dx=ix*.30+(.15 if iz%2 else 0);z=.13+iz*.25;d=math.hypot(dx,z-.62)
            if d<.24:continue
            k=max(0,1-d/.75);o=box((.285,.16,.235),(dx+rnd.uniform(-.02,.02)*k,-.16*k*rnd.uniform(.3,1),z),mat("br",(.02,.023,.028),0,.75,bump=.5,bs=9),(rnd.uniform(-.25,.25)*k,rnd.uniform(-.25,.25)*k,rnd.uniform(-.3,.3)*k),.014)
    for i in range(9):box((rnd.uniform(.06,.15),rnd.uniform(.06,.12),rnd.uniform(.05,.1)),(rnd.uniform(-.5,.5),-.35-rnd.uniform(0,.45),.04),mat("br2",(.02,.023,.028),0,.75,bump=.5,bs=9),(rnd.uniform(0,1),rnd.uniform(0,1),rnd.uniform(0,3)),.01)
    box((3,.02,2.2),(0,.75,.9),glow(HOT,1.5),bev=0);light("SPOT",(0,1.0,.75),GOLD,900,.1,(0,-1.5,.35),70,.6);studio(cam=(.5,-4.4,1.0),look=(0,0,.62),lens=80,seed=26,ke=200,back=None,shaft=0,bokeh=(),fog=.07)
@tile
def scan():
    rnd=random.Random(7);x=-.62
    while x<.62:
        w=rnd.choice([.018,.03,.05,.07]);box((w,.05,.92),(x+w/2,0,.50),glow((1,.55,.2),.95),bev=0);x+=w+rnd.choice([.022,.035,.055])
    box((1.75,.010,.012),(0,-.09,.52),glow((1,.015,.01),14),bev=0);light("AREA",(0,-.4,.52),RED,34,.6,(0,0,.5));studio(cam=(.9,-4.4,.95),look=(0,0,.50),lens=80,seed=27,ke=160,back=None,shaft=0,floor="gloss",bokeh=((RED,6),))
@tile
def burn():
    lathe([(0,0),(.30,0),(.31,.03),(.12,.09),(.08,.18),(.13,.24),(.36,.33),(.44,.44),(.42,.445),(.33,.36),(.0,.28)],dgold(.2));flame((0,.06,.34),.84,2.0,.05);flame((-.17,.0,.34),.52,2.2,-.18);flame((.18,-.02,.34),.60,2.2,.22);flame((.03,-.12,.35),.38,2.8,-.05);studio(cam=(0,-4.5,1.1),look=(0,0,.60),lens=80,seed=28,ke=260,back=(AMB,200),bokeh=((AMB,10),))
@tile
def measure():model("measuring_tape_01",1.45,(.14,0,0),rot=-62);studio(cam=(0,-3.8,1.7),look=(0,0,.32),lens=88,seed=29,bokeh=((AMB,8),(TEAL,4)),ke=900)
@tile
def bodyfat():
    sph(.44,(0,0,.62),glass(r=.0));a=.18;p=[(0,-.41)]+[(.415*math.sin(t),-.415*math.cos(t)) for t in [i*R(74)/20 for i in range(1,21)]]+[(0,-.415*math.cos(R(74)))]
    lathe(p,mat("liq",(1,.5,.1),0,.08,em=(1,.34,.04),es=.55),(0,0,.62));tor(.34,.035,(0,0,.27),dgold(.22));
    for q in(30,150,270):cyl(.02,.27,(.34*math.cos(R(q)),.34*math.sin(R(q)),.135),dgold(.22))
    tor(.40,.02,(0,0,.02),dgold(.22));studio(cam=(0,-4.4,1.0),look=(0,0,.54),lens=84,seed=30)
@tile
def future():
    model("ornate_mirror_01",1.7,(.16,0,0),rot=0);figure(1.36,(.16,-.10,.84),HOT,1.5);figure(1.16,(-.56,-.75,.58),(.42,.50,.60),.42);light("AREA",(.16,-.3,.9),GOLD,30,.7,(0,-2,.4));studio(cam=(.3,-5.0,1.0),look=(-.02,0,.80),lens=78,seed=31,shaft=.5)
@tile
def devices():
    k=black(.35);sc=box((.42,.13,.50),(0,0,0),mat("case",(.03,.03,.035),1,.22),bev=.05);gl=box((.37,.02,.45),(0,-.062,0),mat("scr",(.004,.005,.007),0,.06),bev=.02);L=[sc,gl,cyl(.028,.04,(.225,0,.09),gold(.2),(0,R(90),0))]
    for r,c in((.15,HOT),(.112,(.05,.55,1)),(.074,(.05,.9,.25))):L.append(tor(r,.0135,(0,-.074,.0),glow(c,1.5),(R(90),0,0)))
    n=30
    for i in range(n):
        a=R(34+i*292/(n-1));L.append(box((.27,.030,.075),(0,.30-.33*math.cos(a),.40*math.sin(a)*1.0),k,(math.atan2(.40*math.cos(a),.33*math.sin(a))-R(90),0,0),.008))
    grp(L,(-.20,0,.50),(-8,0,24),1.15);tor(.20,.042,(.50,-.42,.235),gold(.12),(R(82),0,R(28)));studio(cam=(0,-4.2,1.2),look=(.06,0,.46),lens=82,seed=32,bokeh=((ICE,9),(GOLD,4)))
@tile
def weight():
    def w(s,x,y,m):lathe([(0,0),(.30,0),(.32,.02),(.32,.50),(.30,.54),(.12,.58),(.07,.62),(.07,.68),(.13,.72),(.15,.79),(.11,.86),(0,.88)],m,(x,y,0)).scale=(s,s,s)
    w(1.05,-.10,.10,gold(.2));w(.66,.44,-.18,gold(.2));w(.42,-.42,-.42,gold(.2));studio(cam=(0,-4.2,1.5),look=(.03,0,.38),lens=80,seed=33)
@tile
def trackers():
    on=[1,1,0,1,1,1,1,0,1,1,1,1]
    for i in range(12):
        x=(i%4-1.5)*.30;z=.20+(i//4)*.30;box((.255,.09,.255),(x,0,z),mat("t",(.9,.5,.12),.3,.3,em=(1,.40,.06),es=.75) if on[i] else black(.3),bev=.03)
    studio(cam=(1.1,-4.3,1.2),look=(0,0,.50),lens=80,seed=34,ke=300)
@tile
def film():model("vintage_video_camera",1.35,(0,0,0),rot=-52);studio(cam=(0,-4.3,1.2),look=(0,0,.46),lens=80,seed=35,bokeh=((GOLD,10),(RED,4)))
@tile
def yearbook():model("book_encyclopedia_set_01",1.35,(0,0,0),rot=-14);studio(cam=(0,-4.3,1.3),look=(0,0,.40),lens=82,seed=36)
@tile
def month():
    m=glow(HOT,1.2);rnd=random.Random(3)
    for r in range(5):
        for c in range(7):
            k=r*7+c
            if k<2 or k>32:continue
            on=k in(3,5,8,10,12,15,17,19,22,24,26,29);box((.135,.06,.135),((c-3)*.16,0,.20+(4-r)*.16),mat("cal",(.9,.4,.06),.2,.3,em=HOT,es=.55) if on else black(.35),bev=.012)
    box((1.22,.05,.13),(0,.0,1.04),gold(.25),bev=.012);box((1.30,.03,1.12),(0,.06,.57),black(.3),bev=.02);studio(cam=(-1.1,-4.6,1.15),look=(0,0,.56),lens=80,seed=37,ke=420)
@tile
def yearring():
    for i in range(7):
        r=.14+i*.082
        for k in range(24):
            if (k*7+i*5)%11<3:continue
            a=k*15;P.primitive_torus_add(major_radius=r,minor_radius=.001,location=(0,0,0),major_segments=3,minor_segments=3);bpy.data.objects.remove(bpy.context.object,do_unlink=True)
            aa=R(a);L=2*math.pi*r/24*.82;box((.052,L,.05),(r*math.cos(aa),0,.74+r*math.sin(aa)),mat("y",(1,.55,.16),1,.25,em=(1,.40,.06),es=.32) if (k+i)%5 else steel(.3),(0,-aa,0) if 0 else (R(90),-aa,0),.008)
    studio(cam=(.9,-4.6,1.0),look=(0,0,.72),lens=78,seed=38)
@tile
def review():model("book_encyclopedia_set_01",.01,(9,9,0));model("round_spectacles",.72,(0,-.12,.135),rot=16);box((1.0,.72,.10),(0,.05,.055),mat("leather",(.05,.012,.008),0,.45,bump=.25,bs=40),(0,0,R(-12)),.02);box((.97,.69,.075),(.01,.035,.055),mat("pg",(.75,.62,.42),0,.8),(0,0,R(-12)),.0);studio(cam=(0,-3.8,2.0),look=(0,0,.14),lens=80,seed=39)
@tile
def forge():
    model("cross_pein_hammer",1.2,(.16,-.02,.0),rot=58,tilt=(90,0));box((.13,.95,.09),(-.34,.10,.055),mat("hot",(.3,.05,.01),0,.6,em=(1,.20,.012),es=2.2),(0,0,R(20)),.02);light("POINT",(-.34,-.1,.35),AMB,26,.1);studio(cam=(0,-3.7,2.2),look=(0,0,.08),lens=78,seed=40,bokeh=((AMB,14),),ke=420)
@tile
def plates():
    for i,(r,c) in enumerate([(.56,None),(.56,1),(.44,None),(.33,1)]):grp(plate(r,.13,gold(.25) if c and i==3 else black(.33),gold(.18)),(-.30+i*.15,0,.60),(0,90,0))
    cyl(.045,1.5,(.35,0,.60),steel(.2),(0,R(90),0));cyl(.075,.08,(.27,0,.60),gold(.2),(0,R(90),0),.01);studio(cam=(3.0,-3.4,1.15),look=(0,0,.56),lens=80,seed=41)
@tile
def testday():
    for sx in(-1,1):
        for i,r in enumerate([.42,.42,.32]):grp(plate(r,.11,black(.33),gold(.18)),(sx*(.62+i*.12),0,.42),(0,90,0))
        cyl(.034,.5,(sx*.95,0,.42),steel(.2),(0,R(90),0))
    cyl(.022,2.2,(0,0,.42),steel(.18),(0,R(90),0));studio(cam=(1.3,-5.2,.8),look=(0,0,.42),lens=74,seed=42,shaft=1.8)
@tile
def oracle():
    sph(.42,(0,0,.62),glass((1,.93,.82)));sph(.10,(0,.02,.60),glow(HOT,5));light("POINT",(0,0,.62),GOLD,30,.1);lathe([(0,0),(.36,0),(.37,.04),(.24,.09),(.17,.15),(.20,.21),(.27,.25),(.24,.26),(.15,.2),(0,.19)],dgold(.22));studio(cam=(0,-4.4,1.0),look=(0,0,.52),lens=84,seed=43,rim=VIO,re=170,bokeh=((VIO,7),(GOLD,5)))
@tile
def simulator():model("vintage_spacecraft_instrument",1.2,(0,0,0),rot=-20);studio(cam=(0,-4.3,1.2),look=(0,0,.45),lens=82,seed=44)
@tile
def contracts():
    model("clipboard",1.35,(0,0,0),rot=-20);e=[box((.78,1.02,.006),(0,-.06,.035),mat("paper",(.62,.52,.38),0,.8),bev=0)]
    for i in range(7):e.append(box((.52 if i<6 else .26,.012,.002),(-.04 if i<6 else -.17,.24-i*.085,.040),mat("ink",(.03,.03,.04),0,.8),bev=0))
    e+=[cyl(.095,.03,(.20,-.42,.05),mat("wax",(.32,.008,.006),0,.3),bev=.012),tor(.06,.008,(.20,-.42,.066),mat("wax2",(.22,.006,.004),0,.3)),cyl(.018,.55,(-.30,-.36,.075),gold(.2),(R(90),0,R(-34))),cone(.018,.002,.07,(-.142,-.60,.075),black(),(R(90),0,R(-34)))]
    grp(e,(0,.03,.0),(0,0,-20));studio(cam=(0,-3.0,3.0),look=(0,.0,.03),lens=80,seed=45,floor="wood")
@tile
def focus():
    lathe([(0,0),(.34,0),(.40,.05),(.41,.08),(.38,.07),(.30,.03),(0,.03)],dgold(.2));cyl(.19,.52,(0,0,.29),mat("wax",(.55,.42,.28),0,.45,em=(1,.30,.05),es=.10),bev=.02);cyl(.008,.06,(0,0,.57),black());flame((0,0,.58),.36,3);studio(cam=(0,-4.4,1.0),look=(0,0,.50),lens=88,seed=46,ke=170,back=(AMB,120),bokeh=((AMB,14),))
@tile
def garage():model("covered_car",2.0,(0,0,0),rot=-38);studio(cam=(0,-5.0,1.1),look=(0,0,.34),lens=80,seed=47,floor="gloss",re=260,shaft=1.6)
@tile
def tips():
    p=[(.13,.30),(.135,.38),(.20,.52),(.31,.70),(.355,.86),(.33,1.02),(.24,1.14),(.11,1.20),(0,1.21)];g=lathe(p,glass((1,.97,.9)));so=g.modifiers.new("s","SOLIDIFY");so.thickness=.008;sb=g.modifiers.new("u","SUBSURF");sb.levels=2;sb.render_levels=2
    for i in range(6):tor(.128-.004*(i==5),.022,(0,0,.29-i*.042),dgold(.2))
    cyl(.12,.26,(0,0,.18),dgold(.25));cyl(.05,.06,(0,0,.04),black());cyl(.012,.36,(0,0,.52),steel())
    n=40;pts=[Vector((.16*math.cos(R(200+i*140/n*1.0))*1.0 if 0 else -.15+.30*i/n,.03*math.sin(i*1.9),.88+.05*math.sin(i*.95))) for i in range(n+1)]
    for a,b in zip(pts,pts[1:]):d=b-a;o=cyl(.007,d.length*1.1,(a+b)/2,glow(HOT,34),v=8);o.rotation_euler=d.to_track_quat("Z","Y").to_euler()
    for sx in(-1,1):o=cyl(.004,.26,(sx*.08,0,.77),steel(),(0,R(sx*32),0),v=8)
    light("POINT",(0,0,.88),(1,.55,.2),46,.08);studio(cam=(0,-4.4,1.0),look=(0,0,.62),lens=86,seed=48,ke=170)
@tile
def tone():
    g=gold(.16);L=[cyl(.035,.70,(sx*.13,0,.80),g,bev=.008) for sx in(-1,1)];L.append(cyl(.03,.26,(0,0,.20),g,bev=.008));L.append(sph(.045,(0,0,.33),g))
    n=20
    for i in range(n):
        a=R(180+i*180/n);b=R(180+(i+1)*180/n);p=Vector((.13*math.cos(a),0,.45+.12*math.sin(a)));q=Vector((.13*math.cos(b),0,.45+.12*math.sin(b)));d=q-p;o=cyl(.035,d.length*1.25,(p+q)/2,g);o.rotation_euler=d.to_track_quat("Z","Y").to_euler();L.append(o)
    for i,r in enumerate([.30,.42,.55]):L.append(tor(r,.0035,(0,.02,.95),glow(ICE,[7,4,2][i]),(R(90),0,0)))
    box((.7,.4,.14),(0,0,.07),mat("wood",(.05,.018,.008),0,.35,bump=.1,bs=6),bev=.02);studio(cam=(.6,-4.6,1.1),look=(0,0,.68),lens=78,seed=49,bokeh=((ICE,8),(GOLD,4)))
@tile
def archive():
    m=black(.36)
    for r in range(2):
        for i in range(4):grp(dumbbell(gold(.26) if r==1 and i==1 else m,steel(.2),L=.20,r=.105),(-.57+i*.38,.10*r,.24+.42*r),(0,0,90),1.0)
        box((1.7,.42,.03),(0,.1*r,.105+.42*r),steel(.35),(R(14),0,0),.008)
    for sx in(-1,1):box((.05,.4,.95),(sx*.86,.08,.47),black(.3),bev=.01)
    studio(cam=(.7,-4.4,1.1),look=(0,0,.44),lens=74,seed=50)
@tile
def busy():model("alarm_clock_01",1.15,(0,0,0),rot=-16,noglass=True);studio(cam=(0,-4.2,1.1),look=(0,0,.54),lens=84,seed=51,bokeh=((RED,6),(GOLD,6)))
@tile
def meeting():
    for i in range(7):
        x=(i-3)*.27;h=[.42,.58,.36,.66,.5,.78,.30][i];hot=i==5;box((.15,.15,h),(x,.18*math.cos((i-3)*.5)-.1,h/2),black(.3),bev=.012);sph(.042,(x,.18*math.cos((i-3)*.5)-.1,h+.06),glow(HOT,7 if hot else 1.4))
    studio(cam=(0,-4.5,1.4),look=(0,0,.36),lens=74,seed=52)

@tile
def digital():
    cyl(.62,.08,(0,0,.04),black(.25),bev=.02)
    for i,r in enumerate([.56,.46]):tor(r,.007,(0,0,.082),glow((.05,.5,1),[2.6,1.4][i]))
    figure(1.42,(0,0,.82),(.10,.55,1.0),1.5)
    for i in range(3):tor(.40,.0022,(0,0,.42+i*.36),glow((.05,.5,1),1.8),s=(1,.5,1))
    light("POINT",(0,-.2,.5),ICE,22,.3);studio(cam=(0,-4.8,1.35),look=(0,0,.76),lens=78,seed=60,ke=200,back=(ICE,200),shaft=0,bokeh=((ICE,9),(GOLD,3)))
def wide():sc=bpy.context.scene;sc.render.resolution_x=RES;sc.render.resolution_y=round(RES*2/3)
@tile
def Hlab():
    wide();model("vintage_microscope",1.75,(.92,.35,0),rot=-128);flask(.24,-.25,1.0,.30);flask(1.52,-.35,1.0,.42,kind="round");flask(-.12,.62,.85,.50,kind="tube",es=.4);flask(.86,-.75,.62,.35,kind="erl",es=.5)
    light("AREA",(-.6,-2.4,2.2),(1,.85,.65),60,1.2,(.9,.2,.7));studio(cam=(.16,-5.2,1.35),look=(.20,0,.84),lens=60,seed=61,keyat=(3.0,-2.3,3.9),spot=34,ke=1100,back=(GOLD,900),shaft=1.8,bokeh=((GOLD,16),(ICE,10)),floor="gloss")
@tile
def Htools():
    wide();model("metal_tool_chest",1.5,(.95,.35,0),rot=-24);model("cross_pein_hammer",1.05,(.12,-.45,0),rot=30,tilt=(90,0));grp(plate(.40,.12,black(.33),gold(.18)),(1.62,-.35,.40),(90,0,-24));grp(plate(.28,.12,gold(.25),None),(1.28,-.72,.28),(90,0,-14));light("POINT",(.95,.2,1.45),GOLD,50,.2)
    light("AREA",(-.6,-2.4,2.2),(1,.85,.65),50,1.2,(.9,.2,.5));studio(cam=(.14,-5.2,1.5),look=(.18,0,.72),lens=60,seed=62,keyat=(3.0,-2.3,3.9),spot=34,ke=1000,back=(GOLD,900),shaft=1.8,bokeh=((GOLD,16),(RED,8)))
@tile
def weekvs():
    model("chess_set",1.02,(-.34,.05,0),keep=["king_white"]);model("chess_set",1.02,(.36,-.05,0),keep=["king_black"]);studio(cam=(0,-4.4,1.0),look=(0,0,.50),lens=80,seed=70,bokeh=((RED,8),(GOLD,5)))
@tile
def card():
    L=[box((.80,.035,1.12),(0,0,0),black(.22),bev=.03)]
    for (a,b,c,d) in((.76,.012,0,.535),(.76,.012,0,-.535)):L.append(box((a,.012,b),(c,-.02,d),gold(.18),bev=.002))
    for x in(-.375,.375):L.append(box((.012,.012,1.08),(x,-.02,0),gold(.18),bev=.002))
    for i in range(5):L.append(box((.56-.085*i,.014,.062),(-.28+(.56-.085*i)/2,-.022,.10-i*.115),mat("b",(.9,.5,.12),.4,.3,em=HOT,es=.9-.12*i),bev=.006))
    L.append(cyl(.115,.03,(0,-.02,.34),gold(.18),(R(90),0,0),.008));L.append(tor(.085,.008,(0,-.04,.34),dgold(.2),(R(90),0,0)))
    grp(L,(0,0,.585),(-9,0,20));studio(cam=(0,-4.4,1.05),look=(0,0,.56),lens=82,seed=71)
@tile
def terminal():model("classic_laptop",1.25,(0,0,0),rot=-24);studio(cam=(0,-4.0,1.5),look=(0,0,.36),lens=80,seed=72,bokeh=((GRN,8),(TEAL,5)),rim=(.1,.6,.35))
