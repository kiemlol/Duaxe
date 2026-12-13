"""Đà Nẵng V4 · Mỹ Khê & bờ sông Hàn · four original street trees.
Blender 4.3: blender -b -P trees.py -- --out /tmp/trees --render

The editable Blender file groups each tree by branch or frond. Each glTF mesh
is a single opaque, two-sided vertex-colour primitive, in metres, rooted at
(0, 0, 0) for spatial instancing. No external textures or add-ons.
"""
import argparse
import bpy
import gzip
import math
import random
import sys
from math import cos, sin, pi, tau, exp
from mathutils import Vector
from pathlib import Path

args = argparse.ArgumentParser()
args.add_argument('--out', type=Path, default=Path(__file__).resolve().parent)
args.add_argument('--render', action='store_true')
options = args.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
out = options.out.resolve()
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0

V = Vector
X, Y, Z = (V(v) for v in ((1,0,0), (0,1,0), (0,0,1)))
rng = random.Random(100)
rand, choose = rng.uniform, rng.choice
assets = []
material = bpy.data.materials.new('Mỹ Khê • sea breeze')
material.use_nodes = True
nodes = material.node_tree.nodes
leaf = nodes.new('ShaderNodeVertexColor')
leaf.layer_name = 'Pigment'
shader = nodes.get('Principled BSDF')
material.node_tree.links.new(leaf.outputs['Color'], shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value = .8
shader.inputs['Specular IOR Level'].default_value = .18
material.use_backface_culling = False

def rgb(c):
    return tuple(int(c[i:i+2], 16) / 255 for i in (0,2,4)) if isinstance(c, str) else c

def dye(c, amount):
    return tuple(min(1, amount*x) for x in rgb(c))

def mix(a, b, t):
    return tuple(x*(1-t) + y*t for x,y in zip(rgb(a),rgb(b)))

def direction(a):
    return V((cos(a),sin(a),0))

def steps(n):
    return [i/n for i in range(n+1)]

class Tree:
    def __init__(self, name, seed):
        rng.seed(seed)
        self.name = name
        self.vertices, self.faces, self.colours = [], [], []
        self.groups, self.smooth = [], []
        self.group('Roots • flared base')

    def group(self, label):
        self.groups.append((label, len(self.vertices)))

    def mesh(self, vs, fs, cs, sm=True):
        start = len(self.vertices)
        if sm:
            self.smooth.extend(range(len(self.faces), len(self.faces)+len(fs)))
        self.vertices.extend(vs)
        self.faces.extend(tuple(i+start for i in f) for f in fs)
        self.colours.extend(rgb(c) for c in cs)

    def branch(self, ps, radii, inks, n=5, flute=.05):
        # Parallel-transported sections avoid the twisted joints of cylinders.
        vs, fs, cs = [], [], []
        if not isinstance(inks, list):
            inks = [inks]*len(ps)
        w = X
        for i,(p,r,c) in enumerate(zip(ps, radii, inks)):
            t = (ps[min(i+1,len(ps)-1)]-ps[max(0,i-1)]).normalized()
            if abs(t.dot(w)) > .94:
                w = Y if abs(t.y) < .9 else Z
            v = t.cross(w).normalized()
            w = v.cross(t)
            for j in range(n):
                a = tau*j/n
                b = .38*cos(3*a+.29*i)+.62*sin(5*a+.19*i)
                q = p+(w*cos(a)+v*sin(a))*(r*(1+b*flute))
                vs.append(V((q.x,q.y,max(0,q.z))))
                cs.append(dye(c,.98+.08*b+.06*cos(a)))
                if i:
                    k = (i-1)*n+j
                    l = (i-1)*n+(j+1)%n
                    fs.append((k,l,l+n,k+n))
        self.mesh(vs,fs,cs)

    def lobe(self, p, a, b, h, c, n=7, noise=.18):
        # Two scalloped, staggered bands. Larger bright lip, cool shaded belly.
        vs, fs, cs = [p-Z*h], [], [dye(c,.5)]
        spin = rand(0,tau)
        for row in range(2):
            for j in range(n):
                angle = tau*(j+.39*row)/n+spin
                v = a*cos(angle)+b*sin(angle)
                delta = rand(-noise,noise)
                vs.append(p + v*(.82+.1*row+delta)+Z*h*(row-.46+rand(-noise,noise)))
                cs.append(dye(c,.73+.36*row+delta*.41))
                k, l = 1+j, 1+(j+1)%n
                if not row:
                    fs.append((0,l,k))
                else:
                    fs.extend([(k,l,k+n),(l,l+n,k+n),(k+n,l+n,2*n+1)])
        self.mesh(vs+[p+Z*h], fs, cs+[dye(c,1.25)])

    def finish(self):
        me = bpy.data.meshes.new(self.name+' • botanical mesh')
        me.from_pydata(self.vertices, [], self.faces)
        me.update()
        if me.validate(verbose=False):
            raise ValueError('Invalid topology for '+self.name)
        for i in self.smooth:
            me.polygons[i].use_smooth = True
        attr = me.color_attributes.new(name='Pigment', type='BYTE_COLOR', domain='POINT')
        attr.data.foreach_set('color_srgb', [v for c in self.colours for v in (*c,1)])
        me.color_attributes.active_color_index = 0
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(ob)
        me.materials.append(material)
        for (label,a),(_,b) in zip(self.groups,self.groups[1:]+[('',len(me.vertices))]):
            if a < b:
                ob.vertex_groups.new(name=label).add(list(range(a,b)),1,'REPLACE')
        assets.append(ob)
        print(self.name, len(self.vertices), 'vertices',
              sum(len(f)-2 for f in self.faces), 'triangles', flush=True)


def palm(name, seed, height, lean, spin):
    tree = Tree(name, seed)
    along = direction(spin)
    across = Z.cross(along)
    def trunk(t):
        return Z*(height*t)+along*lean*(.97*t+.22*sin(1.19*pi*t)+.12*t*t)+across*(.28*sin(4.6*t))
    def girth(t):
        return (.162+.059*(1-t)+.17*exp(-t*16)+.077*exp((t-1)*15))*(1+.054*sin(8.3*t))
    points, radii, colors = [], [], []
    # Split ring scars on the outer edge of each annual sheath. The trunk is
    # continuous, rather than a stack of intersecting cylinders.
    for i in range(27):
        f = i/27
        base = mix('8F5A39','C5A070', min(1,f*2))
        base = mix(base,'7D8846',max(0, (f-.78)/.22))
        for dt, r, shade in [(0,1.018,.71),(.15,1.09,1.12),(.32,1,1.01)]:
            t = (i+dt)/27
            points.append(trunk(t))
            radii.append(girth(t)*r)
            colors.append(dye(base,shade*rand(.93,1.06)))
    tree.branch(points,radii,colors,8,.035)
    center = trunk(1)
    for j in range(11):
        d = direction(j*2.4)
        tree.branch([trunk(.052),d*.28+Z*.12,d*rand(.43,.62)+Z*.007],[.094,.092,.017],
                    ['AD804D','8D6246','6D493C'],4)
    tree.group('Crownshaft • leaf boots')
    tree.lobe(center-Z*.07,X*.32,Y*.3,.41,'718237',9,.05)
    for i in range(13):
        d = direction(i*2.4)
        l = Z.cross(d)
        p = trunk(.899+i*.004)
        q = p+d*.28+Z*.26
        r = q+d*.11-Z*rand(.16,.5)
        c = choose(['996133','B0723E','805232','CF9149'])
        tree.mesh([p-l*.1,p+l*.1,q+l*.09,q-l*.09,r],
                  [(0,1,2,3),(3,2,4)], [dye(c,.76),c,dye(c,1.1),c,dye(c,.57)])
    for j in range(3):
        tree.group('Fruiting truss %02d'%(j+1))
        d = direction(spin+j*tau/3+.56)
        l = Z.cross(d)
        q = center+d*rand(.41,.54)-Z*.36
        tree.branch([center,q+Z*.19,q-Z*.25],[.061,.038,.012],'C1933A',4)
        for i in range(6):
            s = q+direction(2.4*i)*(.17+.042*(i%3))-Z*(.092*i)
            c = choose(['93B53A','BFCB3A','DCAF2C','EEAE39','C3B53C'])
            tree.lobe(s,d*.153,l*.151,.215,c,7,.044)
            tree.branch([s+Z*.188,q+Z*.15],[.012,.016],'BE953E',3)
    count = 23 if height>6 else 21
    for j in range(count):
        tree.group('Frond %02d • folded leaflets'%(j+1))
        age = j/(count-1)
        a = spin+j*2.39996+rand(-.16,.16)
        d, l = direction(a), direction(a+pi/2)
        shade = mix('23694C','83BA36',age**1.6)
        if j < 4:
            shade = mix('B48435','488038',j/3)
        shade = dye(shade, rand(.87,1.10))
        length = (.48+2.91*(sin(pi*(.078+.911*age))**.57))*rand(.91,1.14)
        lift = rand(.65,1.16)+age*3.02
        drop = rand(2.62,3.09)*(1-age**2.75)+.21
        skew = rand(-.62,.62)
        breeze = .52 if height<6 else .32
        def rachis(t):
            return center+d*(length*t)+l*(skew*t*t)+Z*(lift*t-drop*t**2.19)+along*(breeze*t**1.8)
        ts = steps(9)
        tree.branch([rachis(t) for t in ts],[.071*(1-t)**1.3+.007 for t in ts],
                    [mix('E2BA55',shade,.29+.6*t) for t in ts],3,.004)
        amount = rng.randint(18,22)
        for side in (-1,1):
            offset = rand(.081,.128)
            for i in range(amount):
                t = offset + (.991-offset)*(i+rand(-.11,.11))/amount
                if rng.random() < (.078 if j<4 else .018):
                    continue
                stick = min(.065,(1-t)*.77)
                fw = rand(.095,.17)
                # The arch changes from open pinnae to a bundled tip; every
                # leaflet has a folded knee, asymmetric edge and baked vein.
                u = min(1, t+stick)
                p, q = rachis(t), rachis(u)
                width = sin(pi*t)**.68*rand(.53,.78)*(.91 if age>.76 else 1)
                roll = l*(side*width)
                fall = Z*width*(rand(.66,1.21)-age*.56)
                advance = (rachis(min(t+fw,1.063))-p)*(.61+.53*t)
                knee = p+roll*.55+advance*.36-fall*.17
                edge = knee+(q-p)*.67-Z*rand(.024,.066)
                tip = p+roll+advance-fall
                c = dye(shade,rand(.84,1.13))
                fs = [(0,1,2),(1,3,2),(2,3,4)]
                tree.mesh([p,q,knee,edge,tip],fs if side>0 else [f[::-1] for f in fs],
                          [dye(c,.71),c,dye(c,1.32),dye(c,.95),dye(c,.87)])
    tree.finish()


def roots(tree, center, girth):
    for i in range(9):
        d = direction(i*2.4)
        l = Z.cross(d)
        foot = d*rand(.67,1.17)
        tree.branch([center(.64),d*.34+Z*.22,foot*.66+l*rand(-.12,.12)+Z*.076,foot+Z*.009],
                    [girth*.55,girth*.48,girth*.29,.013],
                    ['79482E','93613F','6F4534','58392E'],5,.15)

def sprig(tree, p, d, c, size):
    # Broad obovate leaf with a bright central fold, seen on bàng branch tips.
    l = Z.cross(d).normalized()
    a = p+d*size
    v = p+d*(size*.67)
    w = l*size*.29
    bend = Z*size*.13
    tree.mesh([p,v-w,v+bend,a-w*.49,a+w*.49,v+w],
              [(0,1,2),(1,3,2),(2,3,4),(2,4,5),(0,2,5)],
              [dye(c,.58),dye(c,.87),dye(c,1.22),c,dye(c,1.1),dye(c,.79)])

def almond():
    tree = Tree('TropicalAlmond',172)
    def center(z):
        return V((.19*sin(1.53*z)+.038*z,.066*(1-cos(1.93*z)),z))
    zs = [0,.14,.36,.74,1.25,1.97,2.25,2.66,3.11,3.66,4,4.55,5.11,5.71,6.07]
    rs = [.47,.39,.34,.29,.248,.235,.26,.21,.196,.179,.14,.11,.096,.065,.019]
    tree.branch([center(z) for z in zs],rs,['674130','734931']+['936441']*10+['735138']*3,9,.11)
    roots(tree,center,.38)
    # Irregular horizontal whorls. Secondary twigs fork and lift at the edge
    # of each tier; broad leaf rosettes cut into the silhouette.
    whorls = [(2.03,3.12,6),(3.4,2.57,5),(4.54,2.01,5),(5.53,1.27,4)]
    for tier,(z,w,n) in enumerate(whorls):
        for i in range(n):
            tree.group('Whorl %d · bough & rosettes %02d'%(tier+1,i+1))
            a = tau*i/n+tier*.83+rand(-.23,.23)
            d,l = direction(a), direction(a+pi/2)
            p = center(z+rand(-.08,.11))
            breadth = w*rand(.85,1.12)
            height = rand(.78,1.18)-.14*tier
            q = p+d*breadth*.32+Z*height*.61+l*rand(-.17,.17)
            r = p+d*breadth*.64+Z*height*.68
            end = p+d*breadth+Z*height+l*rand(-.24,.24)
            root = .119-.022*tier
            tree.branch([p,q,r,end],[root,root*.72,root*.48,.016],
                        ['71442C','8A5738','764634','60402A'],5,.095)
            base = mix('22634B','72AD39',rand(.04,.49)+.12*tier)
            tree.lobe(r+Z*.16,d*(breadth*.44),l*(.79-.062*tier),.47,base,7,.27)
            for k in range(3):
                tip = end if k==1 else r+d*rand(.09,.38)+l*(k-1)*breadth*rand(.19,.36)+Z*rand(.12,.53)
                q2 = (q+tip)*.5+l*rand(-.19,.19)
                if k != 1:
                    tree.branch([q,q2,tip],[root*.49,.033,.01],'83563D',4)
                c = mix(base,'A7BD39',rand(0,.32))
                span = rand(.53,.76)
                tree.lobe(tip,d*span,l*span,.367,c,7,.24)
                for j in range(3):
                    angle = a+rand(-.57,.57)+(j-1)*1.82
                    s = direction(angle)
                    hub = tip+s*span*.7+Z*rand(-.15,.27)
                    leaf = mix(c,'B5CE47',rand(.04,.46))
                    if rng.random()<.065:
                        leaf = choose(['D95B2B','EF982E','C94920'])
                    for m in range(4):
                        aim = direction(angle+(m-1.5)*rand(.76,1.35))
                        sprig(tree,hub,aim+Z*rand(-.29,.85),dye(leaf,rand(.76,1.17)),rand(.33,.59))
    tree.finish()


def blossom(tree,p,d,size,c):
    # Scalloped sprays of overlapping blossoms: pointed star edges, differently
    # lit vermilion bracts and yellow pin centres rather than solid red masses.
    n = (d+Z*rand(.26,1.66)).normalized()
    u = n.cross(Z).normalized()
    v = n.cross(u)
    vs,fs,colors = [p], [], [mix('FFAA32',c,.84)]
    for k in range(4):
        a = tau*k/4+rand(-.34,.34)
        r = (u*cos(a)+v*sin(a))*size
        l = (-u*sin(a)+v*cos(a))*size
        m = p+r*rand(.83,1.34)+n*size*rand(-.23,.57)
        vs.extend([m-l*.58,m+l*.65])
        fs.append((0,1+k*2,2+k*2))
        b = c if k else mix(c,'FFB33D',.17)
        colors.extend([dye(b,.85),b])
    tree.mesh(vs,fs,colors,False)

def flame():
    tree = Tree('RoyalPoinciana',903)
    def center(z):
        return V((-.14*z+.088*sin(3.3*z),-.092*sin(1.78*z),z))
    tree.branch([center(z) for z in [0,.23,.57,1.19,1.68,2.07,2.33]],
                [.57,.46,.37,.32,.294,.34,.23],
                ['654032','80523E','98644B','845442','755141','694432','835542'],10,.16)
    roots(tree,center,.42)
    palette = ['FF2D21','D6151A','FF4522','FA4F19','FC2B10','CA1823','ED2422']
    for i in range(7):
        angle = i*2.39996
        d,l = direction(angle),direction(angle+pi/2)
        p = center(1.73+rand(-.24,.37))
        width = [3.25,3.45,3.1,3.23,2.77,1.38,1.23][i]
        rise = [2.26,2.66,2.99,3.21,3.68,4.13,4.32][i]
        a = p+d*width*.31+Z*rise*.35+l*rand(-.41,.41)
        b = p+d*width*.55+Z*rise*.54+l*rand(-.29,.29)
        tree.group('Fork %02d • fluted bark'%(i+1))
        tree.branch([p,a,b],[.201,.158,.113],['6F4934','95654D','825440'],7,.118)
        for k in range(3):
            tree.group('Fork %02d • blossom sprays %d'%(i+1,k+1))
            q = p+d*width*rand(.88,1.15)+Z*(rise+rand(-.37,.29))+l*(k-1)*rand(.78,1.2)
            c = (b+q)*.5-Z*.28+l*rand(-.37,.37)
            tree.branch([b,c,q],[.103,.074,.016],['74432D','8A5539','6A3F28'],5,.09)
            if k==1:
                # Long, dark, pendant seed pods.
                for t in range(rng.randint(1,3)):
                    s = c+d*rand(-.16,.16)
                    u = s+d*rand(-.13,.12)-Z*rand(.46,.78)
                    tree.branch([s,(s+u)*.5+l*.083,u],[.018,.048,.014],'6C4026',3)
            s = rand(.88,1.28)
            green = choose(['237245','358553','376D39','467D3C','267450'])
            tree.lobe(q,d*(s*.94),l*s*.91,.42,green,7,.25)
            for j in range(4):
                a1 = angle+j*pi/2+rand(-.31,.3)
                u,v = direction(a1),direction(a1+pi/2)
                tip = q+u*rand(.55,.88)*s+Z*rand(.04,.53)
                tree.branch([c,(c+tip)*.5+v*.18,tip],[.046,.03,.008],'75482E',3)
                tree.lobe(tip,u*rand(.4,.59),v*.46,rand(.23,.31),green,5,.28)
                # The small sprays follow the ends of the branchlets. Their
                # heights overlap but the lower fringe remains dark and airy.
                count = 13 if rng.random() < .85 else 6
                for m in range(count):
                    spin = a1+m*2.4
                    f = direction(spin)
                    radius = .6*math.sqrt((m+.4)/count)
                    bud = tip+f*radius+Z*(.31-1.22*radius**2+rand(-.095,.11))
                    blossom(tree,bud,f,rand(.126,.24),choose(palette))
                    if m<6:
                        # Fine silhouettes of drooping compound leaf sprays.
                        g = tip+f*.26-Z*.078
                        h = g+f*rand(.27,.5)-Z*rand(.11,.41)
                        perpendicular = Z.cross(f)*.141
                        tree.mesh([g,g.lerp(h,.54)+perpendicular,h,g.lerp(h,.67)-perpendicular],
                                  [(0,1,2),(2,3,0)],
                                  [dye(green,.66),green,dye(green,1.29),green])
    tree.finish()


palm('CoconutTall', 194, 6.49, 1.39, .21)
palm('CoconutLean', 72, 4.82, 2.21, pi+.34)
almond()
flame()
bpy.context.view_layer.update()
for ob in assets:
    print(ob.name,'XYZ:',[(round(min(v[i] for v in ob.bound_box),3),
                           round(max(v[i] for v in ob.bound_box),3)) for i in range(3)])
glb = out/'danang-trees.glb'
bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB',
                          export_animations=False, export_texcoords=False,
                          export_vertex_color='ACTIVE', export_yup=True,
                          export_normals=True, export_cameras=False)
(out/'danang-trees.glb.gz').write_bytes(gzip.compress(glb.read_bytes(),mtime=0))

# Editable botanical collection. Layout is applied *after* exporting the four
# root-aligned GLB templates, so the game never inherits studio transforms.
for ob, x in zip(assets, [-15.7,-4.25,3.32,13.09]):
    ob.location.x = x
scene = bpy.context.scene
scene.world = bpy.data.worlds.new('Horizon • salt haze')
scene.world.use_nodes = True
background = scene.world.node_tree.nodes['Background']
background.inputs[0].default_value = (.74,.87,1,1)
background.inputs[1].default_value = 1.085
bpy.ops.object.light_add(type='SUN', location=(15,-28,38))
sun = bpy.context.object
sun.data.energy = 2.53
sun.rotation_euler = (.49,-.42,-.21)
sun.data.angle = .143
sun.data.color = (1,.92,.8)
scene.view_settings.view_transform = 'Standard'
for space in [a.spaces.active for a in bpy.context.screen.areas if a.type=='VIEW_3D']:
    space.shading.color_type = 'VERTEX'
    space.region_3d.view_distance = 27
    space.region_3d.view_location = (0,0,4)
    space.overlay.show_floor = False
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'danang-trees.blend'),compress=True)

if options.render:
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 20
    scene.cycles.max_bounces = 2
    scene.cycles.use_denoising = False
    scene.render.resolution_percentage = 100
    bpy.ops.object.camera_add(location=(12,-89,16))
    cam = bpy.context.object
    scene.camera = cam
    cam.data.type = 'ORTHO'
    bpy.ops.mesh.primitive_plane_add(size=1200,location=(0,0,-.009))
    base = bpy.context.object
    sand = bpy.data.materials.new('Shell sand')
    sand.diffuse_color = (.49,.56,.49,1)
    base.data.materials.append(sand)

    def shoot(name,subset,offset,width,height,pad):
        for tree in assets:
            tree.hide_render = tree not in subset
        points = [ob.location+v.co for ob in subset for v in ob.data.vertices]
        cam.rotation_euler = (-offset).to_track_quat('-Z','Y').to_euler()
        basis = cam.rotation_euler.to_matrix()
        projected = [basis.inverted()@p for p in points]
        lo = V(min(p[i] for p in projected) for i in range(3))
        hi = V(max(p[i] for p in projected) for i in range(3))
        cam.location = basis@((lo+hi)*.5+Z*64)
        cam.data.ortho_scale = max((hi.x-lo.x), (hi.y-lo.y)*width/height)*pad
        scene.render.resolution_x = width
        scene.render.resolution_y = height
        scene.render.filepath = str(out/(name+'.png'))
        bpy.ops.render.render(write_still=True)

    shoot('Four-trees',assets,V((.044,-1,.183)),2048,824,1.11)
    shoot('Coconut-grove',assets[:2],V((.26,-1,.183)),1320,940,1.13)
    shoot('Avenue',assets[2:],V((.052,-1,.15)),1500,864,1.12)
