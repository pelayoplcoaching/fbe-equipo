# (24/12/2026) Las piezas de material, en 3D: modeladas aquí y dibujadas con Blender (bpy), sin fotos de nadie.
# Uso: <python con bpy> scripts/material/piezas.py <carpeta de salida> [muestras] [ancho] [pieza…]
# Salen PNG con el fondo transparente y su sombra; scripts/material/fondo.py les pone el fondo y las pasa a WebP.
import math, random, sys
import bpy, bmesh
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector, Matrix

SALIDA = sys.argv[1]
MUESTRAS = int(sys.argv[2]) if len(sys.argv) > 2 else 64
ANCHO = int(sys.argv[3]) if len(sys.argv) > 3 else 640
SOLO = sys.argv[4:]
V = Vector
G = math.radians

# ---------- Materiales ----------
def material(nombre, color, rug=.5, metal=0, barniz=0, relieve=0, escala=60):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; n = m.node_tree.nodes; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = barniz
    if relieve:
        r = n.new('ShaderNodeTexNoise'); r.inputs['Scale'].default_value = escala; r.inputs['Detail'].default_value = 3
        p = n.new('ShaderNodeBump'); p.inputs['Strength'].default_value = relieve; p.inputs['Distance'].default_value = .002
        m.node_tree.links.new(r.outputs['Fac'], p.inputs['Height']); m.node_tree.links.new(p.outputs['Normal'], b.inputs['Normal'])
    return m

def vetas(m):  # el contrachapado del cajón
    n = m.node_tree.nodes; l = m.node_tree.links; c = n.new('ShaderNodeTexCoord'); k = n.new('ShaderNodeMapping'); k.inputs['Scale'].default_value = (1.2, 1.2, 14); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 3; t.inputs['Detail'].default_value = 8; t.inputs['Distortion'].default_value = 1.4
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[0].color = (.40, .235, .11, 1); r.color_ramp.elements[1].position = .7; r.color_ramp.elements[1].color = (.62, .42, .23, 1)
    l.new(c.outputs['Object'], k.inputs[0]); l.new(k.outputs[0], t.inputs['Vector']); l.new(t.outputs['Fac'], r.inputs[0]); l.new(r.outputs[0], n['Principled BSDF'].inputs['Base Color']); return m

def materiales():
    return dict(
        acero=material('acero', (.72, .73, .76), .2, 1), acero2=material('acero2', (.42, .43, .46), .34, 1),
        marco=material('marco', (.028, .028, .034), .36, .25, .2), goma=material('goma', (.022, .022, .026), .62, 0, 0, .25, 220),
        disco=material('disco', (.03, .03, .036), .5, 0, .05), tapizado=material('tapizado', (.036, .034, .044), .48, 0, 0, .35, 320),
        morado=material('morado', (.089, .040, .686), .38, 0, .25), lila=material('lila', (.30, .20, .86), .5), claro=material('claro', (.62, .62, .66), .5),
        madera=vetas(material('madera', (.52, .33, .17), .55)), negro=material('negro', (.012, .012, .014), .7), cuerda=material('cuerda', (.035, .033, .04), .85, 0, 0, .9, 260),
        pared=material('hueco', (.004, .004, .005), .9), espuma=material('espuma', (.05, .048, .058), .78, 0, 0, .5, 400), blanco=material('blanco', (.8, .8, .83), .45),
    )

# ---------- Formas ----------
def objeto(nombre, bm, mat, bisel=0, seg=3, liso=True):
    me = bpy.data.meshes.new(nombre); bm.normal_update(); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o); me.materials.append(M[mat])
    if bisel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bisel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = G(35)
    if liso:
        for p in me.polygons: p.use_smooth = True
        if bisel:
            w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = False
        else: me.set_sharp_from_angle(angle=G(35))
    return o

def giro_a(d):  # matriz que lleva el eje Z a la dirección d
    return V((0, 0, 1)).rotation_difference(V(d).normalized()).to_matrix().to_4x4()

def cil(a, b, r, mat, n=40, bisel=0, r2=None):
    a, b = V(a), V(b); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=(b - a).length)
    bm.transform(Matrix.Translation((a + b) / 2) @ giro_a(b - a)); return objeto('cil', bm, mat, bisel, 3)

def caja(centro, tam, mat, rot=(0, 0, 0), bisel=.006, seg=3):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bm.transform(Matrix.Diagonal((*tam, 1)))
    bm.transform(Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X')); bm.transform(Matrix.Translation(centro))
    return objeto('caja', bm, mat, bisel, seg)

def viga(a, b, w=.06, h=.06, mat='marco', arriba=(0, 0, 1), bisel=.006):  # un tubo cuadrado de a a b
    a, b = V(a), V(b); d = (b - a); z = d.normalized(); up = V(arriba)
    if abs(z.dot(up)) > .98: up = V((1, 0, 0))
    x = up.cross(z).normalized(); y = z.cross(x).normalized()
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bm.transform(Matrix.Diagonal((w, h, d.length, 1)))
    m = Matrix((x, y, z)).transposed().to_4x4(); m.translation = (a + b) / 2; bm.transform(m); return objeto('viga', bm, mat, bisel)

def torno(perfil, centro, eje, mat, n=72, bisel=0):  # perfil: [(radio, altura)…] girado sobre «eje»
    bm = bmesh.new(); vs = [bm.verts.new((r, 0, h)) for r, h in perfil]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), dvec=(0, 0, 0), angle=2 * math.pi, steps=n, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.transform(Matrix.Translation(centro) @ giro_a(eje)); return objeto('torno', bm, mat, bisel)

def tubo(puntos, r, mat, cerrado=False, suave=True, res=10):  # un tubo que pasa por esos puntos
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True; c.resolution_u = 16
    if suave:
        s = c.splines.new('BEZIER'); s.bezier_points.add(len(puntos) - 1)
        for p, q in zip(s.bezier_points, puntos): p.co = q; p.handle_left_type = p.handle_right_type = 'AUTO'
    else:
        s = c.splines.new('POLY'); s.points.add(len(puntos) - 1)
        for p, q in zip(s.points, puntos): p.co = (*q, 1)
    s.use_cyclic_u = cerrado; o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); c.materials.append(M[mat]); return o

def redondo(puntos, radio, n=8):  # una poligonal con las esquinas redondeadas
    ps = [V(p) for p in puntos]; out = [ps[0]]
    for i in range(1, len(ps) - 1):
        a, b, c = ps[i - 1], ps[i], ps[i + 1]; u, v = (a - b).normalized(), (c - b).normalized(); t = min(radio, (a - b).length * .49, (c - b).length * .49)
        p, q = b + u * t, b + v * t
        for k in range(n + 1): s = k / n; out.append((1 - s) ** 2 * p + 2 * s * (1 - s) * b + s ** 2 * q)
    return out + [ps[-1]]

def codo(puntos, r, mat, radio=.05): return tubo(redondo(puntos, radio), r, mat, suave=False)

def cinta(puntos, ancho, grueso, mat, normal=(0, 0, 1), cerrada=True):  # una banda plana que sigue esos puntos
    ps = [V(p) for p in puntos]; N = len(ps); bm = bmesh.new(); filas = []
    for i, p in enumerate(ps):
        a, b = ps[(i - 1) % N] if cerrada or i else p, ps[(i + 1) % N] if cerrada or i < N - 1 else p
        t = (b - a).normalized(); up = V(normal[i] if isinstance(normal, list) else normal); lado = t.cross(up).normalized(); up = lado.cross(t).normalized()
        filas.append([bm.verts.new(p + up * (ancho / 2 * s1) + lado * (grueso / 2 * s2)) for s1, s2 in ((1, 1), (1, -1), (-1, -1), (-1, 1))])
    for i in range(N if cerrada else N - 1):
        f, g = filas[i], filas[(i + 1) % N]
        for k in range(4): bm.faces.new((f[k], f[(k + 1) % 4], g[(k + 1) % 4], g[k]))
    if not cerrada: bm.faces.new(filas[0]); bm.faces.new(filas[-1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return objeto('cinta', bm, mat, min(grueso * .35, .002), 2)

def bola(c, r, mat, esc=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=40, radius=r); bm.transform(Matrix.Diagonal((*esc, 1))); bm.transform(Matrix.Translation(c)); return objeto('bola', bm, mat)

def aro(c, eje, R, r, mat):
    n = 48; m = giro_a(eje); return tubo([V(c) + (m @ V((R * math.cos(2 * math.pi * k / n), R * math.sin(2 * math.pi * k / n), 0))) for k in range(n)], r, mat, True, False)

# ---------- Trozos que se repiten ----------
def disco(c, eje, R=.225, g=.05, raya='morado'):
    e = V(eje).normalized(); h = g / 2
    torno([(.028, -h * .9), (.055, -h * .9), (.06, -h * .55), (R * .62, -h * .55), (R * .68, -h * .95), (R * .97, -h * .95), (R, -h * .7), (R, h * .7), (R * .97, h * .95), (R * .68, h * .95), (R * .62, h * .55), (.06, h * .55), (.055, h * .9), (.028, h * .9), (.028, -h * .9)], c, e, 'disco')
    for s in (1, -1):
        torno([(.027, 0), (.044, 0), (.046, .003), (.044, .005), (.027, .005)], V(c) + e * (s * h * .9) - e * (.0 if s > 0 else .005), e, 'acero')
        if raya: torno([(R * .80, 0), (R * .835, 0), (R * .835, .0012), (R * .80, .0012)], V(c) + e * (s * h * .95) - e * (.0 if s > 0 else .0012), e, raya)

def barra(a, b, manga=.30, r=.0165):  # barra olímpica entre a y b
    a, b = V(a), V(b); d = (b - a).normalized()
    cil(a + d * manga, b - d * manga, r, 'acero')
    for p, s in ((a, 1), (b, -1)):
        cil(p, p + d * (s * manga), r * 1.7, 'acero', bisel=.003); cil(p + d * (s * manga * .98), p + d * (s * (manga + .028)), r * 2.5, 'acero2', bisel=.004)
        cil(p - d * (s * .001), p + d * (s * .006), r * 1.25, 'morado')
    # el moleteado: aros finos
    L = (b - a).length
    for k in (.36, .43, .57, .64): cil(a + (b - a) * k - d * .004, a + (b - a) * k + d * .004, r * 1.03, 'acero2')

def almohadilla(c, tam, rot=(0, 0, 0), mat='tapizado', b=.022):
    o = caja(c, tam, mat, rot, b, 6); return o

def rodillo(a, b, r=.055, mat='espuma'):
    a, b = V(a), V(b); d = (b - a).normalized(); cil(a, b, r, mat, bisel=.014); cil(a - d * .012, a + d * .002, r * .45, 'morado', bisel=.004); cil(b - d * .002, b + d * .012, r * .45, 'morado', bisel=.004)

def pie(c, largo, eje='x', w=.06, h=.05):
    c = V(c); d = V((largo / 2, 0, 0)) if eje == 'x' else V((0, largo / 2, 0)); viga(c - d + V((0, 0, h / 2)), c + d + V((0, 0, h / 2)), w, h)
    for s in (-1, 1): caja(c + d * s + V((0, 0, h / 2)), (.014, w * 1.12, h * 1.12) if eje == 'x' else (w * 1.12, .014, h * 1.12), 'negro', bisel=.004)

def agujeros(a, b, cada=.1, lado=(1, 0, 0), sep=.031, r=.011):
    a, b = V(a), V(b); n = int((b - a).length / cada); d = (b - a).normalized(); e = V(lado)
    for k in range(1, n):
        for s in (1, -1): cil(a + d * (k * cada) + e * (s * sep), a + d * (k * cada) + e * (s * (sep + .0012)), r, 'pared', 20)

def mosqueton(c, esc=1):
    c = V(c); aro(c, (0, 1, 0), .017 * esc, .0045 * esc, 'acero')

def torre(x, y, alto=2.05, placas=14, ancho=.34, fondo=.2, mira=1):  # la columna de placas de una polea
    for s in (-1, 1): viga((x + s * ancho / 2, y, 0), (x + s * ancho / 2, y, alto), .06, .07)
    viga((x - ancho / 2 - .03, y, alto), (x + ancho / 2 + .03, y, alto), .07, .07); pie((x - ancho / 2, y, 0), .7, 'y'); pie((x + ancho / 2, y, 0), .7, 'y')
    viga((x - ancho / 2, y, .08), (x + ancho / 2, y, .08), .06, .06)
    for s in (-1, 1): cil((x + s * .075, y, .1), (x + s * .075, y, alto - .03), .011, 'acero')
    for k in range(placas): caja((x, y, .13 + k * .046), (ancho - .1, .11, .042), 'acero2' if k % 2 else 'marco', bisel=.004)
    caja((x, y + mira * -.062, .13 + (placas // 2) * .046), (.05, .02, .018), 'morado', bisel=.004)
    cil((x, y, .13 + placas * .046), (x, y, alto - .02), .0045, 'negro', 12)

def carro(x, y, z, hacia, columna=.1):  # el carro de la polea en una columna redonda, con su rueda
    h = V(hacia).normalized(); caja((x, y, z), (.085, .085, .15), 'marco', bisel=.008); cil(V((x, y, z)) + h * .04, V((x, y, z)) + h * .09, .02, 'morado')
    c = V((x, y, z)) + h * .13; lado = h.cross(V((0, 0, 1))).normalized(); torno([(.008, -.014), (.052, -.014), (.045, 0), (.052, .014), (.008, .014)], c, lado, 'negro')
    for s in (-1, 1): caja(c + lado * (s * .02), (.012 if abs(h.x) < .5 else .11, .11 if abs(h.x) < .5 else .012, .07), 'marco', bisel=.004)
    return c + h * .045

def patas_banco(x0, x1, z, ancho=.42):
    viga((x0, 0, z - .035), (x1, 0, z - .035), .07, .06)
    for x, s in ((x0 + .1, -1), (x1 - .1, 1)): viga((x, 0, z - .06), (x + s * .07, 0, .04), .06, .06); pie((x + s * .07, 0, 0), ancho, 'y')

def j(x, y, z, hacia=-1):  # un gancho en J
    viga((x, y + hacia * .03, z), (x, y + hacia * .12, z), .05, .035); viga((x, y + hacia * .115, z - .01), (x, y + hacia * .115, z + .075), .05, .025); caja((x, y + hacia * .075, z + .021), (.048, .07, .008), 'morado', bisel=.002)

def manga_disco(p, d, n=1, R=.225):
    d = V(d).normalized(); p = V(p)
    for k in range(n): disco(p + d * (.035 + k * .056), d, R)

# ---------- Las piezas ----------
P = {}
def pieza(nombre, az=35, el=16, lente=70, aire=1.12):
    def f(fn): P[nombre] = (fn, az, el, lente, aire); return fn
    return f

@pieza('barra', az=52, el=20, lente=50, aire=1.06)
def _():
    barra((-.95, 0, .03), (.95, 0, .03), .34)

@pieza('discos', az=28, el=12)
def _():
    disco((0, .0, .225), (0, 1, 0), .225, .062); disco((.24, -.085, .165), (.12, 1, .05), .165, .045); disco((.41, -.15, .112), (.2, 1, .06), .112, .034)

@pieza('barraz', az=30, el=28, lente=60, aire=1.06)
def _():
    y, z = 0, .03; L = [(-.36, 0), (-.21, 0), (-.13, .055), (-.05, 0), (.05, 0), (.13, .055), (.21, 0), (.36, 0)]
    tubo(redondo([(a, b, z) for a, b in L], .03), .0145, 'acero', suave=False)
    for s in (-1, 1): cil((s * .36, 0, z), (s * .56, 0, z), .025, 'acero', bisel=.003); cil((s * .352, 0, z), (s * .376, 0, z), .038, 'acero2', bisel=.004); cil((s * .555, 0, z), (s * .563, 0, z), .019, 'morado')

@pieza('trapbar', az=33, el=30, lente=60, aire=1.05)
def _():
    z = .1; H = [(-.42, 0), (-.24, .30), (.24, .30), (.42, 0), (.24, -.30), (-.24, -.30)]
    for i in range(6): viga((*H[i], z), (*H[(i + 1) % 6], z), .042, .042, 'marco', bisel=.008)
    for s in (-1, 1):
        cil((s * .42, 0, z), (s * .74, 0, z), .026, 'acero', bisel=.003); cil((s * .425, 0, z), (s * .447, 0, z), .043, 'acero2', bisel=.004); cil((s * .735, 0, z), (s * .744, 0, z), .02, 'morado')
        for q in (-1, 1): viga((s * .285, q * .20, z), (s * .285, q * .10, z + .085), .02, .036, 'marco')
        cil((s * .285, -.105, z + .085), (s * .285, .105, z + .085), .0165, 'acero'); cil((s * .285, -.075, z + .085), (s * .285, .075, z + .085), .0185, 'morado')

@pieza('safety', az=30, el=20, lente=60, aire=1.04)
def _():
    z = .30; barra((-.8, 0, z), (.8, 0, z), .28, .0165)
    almohadilla((0, -.005, z + .012), (.27, .105, .10), b=.045)
    for s in (-1, 1):
        almohadilla((s * .125, -.13, z - .055), (.085, .27, .095), (G(24), 0, 0), b=.036)
        codo([(s * .125, -.235, z - .115), (s * .125, -.34, z - .16), (s * .125, -.40, z - .12)], .0165, 'acero', .04); cil((s * .125, -.345, z - .158), (s * .125, -.41, z - .112), .021, 'morado', bisel=.004)

def una_mancuerna(c, giro=0, esc=1):
    m = Matrix.Translation(c) @ Matrix.Rotation(giro, 4, 'Z'); d = (m.to_3x3() @ V((1, 0, 0))); R, w, L = .078 * esc, .10 * esc, .135 * esc
    for s in (-1, 1):
        for a, b, r, mat, bi in ((L / 2, L / 2 + w, R, 'goma', .012), (L / 2 + w, L / 2 + w + .0015, R * .52, 'acero2', 0), (L / 2 + w + .0015, L / 2 + w + .0025, R * .40, 'morado', 0)):
            bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6 if mat == 'goma' else 48, radius1=r, radius2=r, depth=b - a)
            bm.transform(Matrix.Rotation(G(30), 4, 'Z')); bm.transform(Matrix.Rotation(G(90), 4, 'Y')); bm.transform(Matrix.Translation((s * (a + b) / 2, 0, 0))); bm.transform(m); objeto('m', bm, mat, bi, 4)
    k = 24; per = [(.0135 * esc + .004 * esc * math.cos(math.pi * (i / k * 2 - 1)) * .5, (i / k - .5) * L) for i in range(k + 1)]
    torno(per, c, d, 'acero'); return R * math.cos(G(30))

@pieza('mancuerna', az=38, el=20)
def _(): una_mancuerna((0, 0, .0676), 0)

@pieza('mancuernas', az=34, el=24)
def _(): una_mancuerna((0, .11, .0676), G(4)); una_mancuerna((.05, -.12, .0676), G(-9))

def una_kettlebell(c, giro=0, e=1):
    x, y = c; g = lambda px, py: (x + px * math.cos(giro) - py * math.sin(giro), y + px * math.sin(giro) + py * math.cos(giro))
    t0 = -math.asin(.88); torno([(0, 0), (.046 * e, 0)] + [(.1 * e * math.cos(t0 + (math.pi / 2 - t0) * k / 36), (.091 + .098 * math.sin(t0 + (math.pi / 2 - t0) * k / 36)) * e) for k in range(1, 36)] + [(0, .189 * e)], (x, y, 0), (0, 0, 1), 'disco', 96)
    A = [(-.066, .15), (-.074, .19), (-.069, .232), (-.045, .259), (0, .266), (.045, .259), (.069, .232), (.074, .19), (.066, .15)]
    def en(t):  # una curva que pasa por todos (Catmull-Rom)
        u = t * (len(A) - 1); i = min(int(u), len(A) - 2); u -= i; p = [A[max(i - 1, 0)], A[i], A[i + 1], A[min(i + 2, len(A) - 1)]]
        return [.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * u + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * u * u + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * u ** 3) for k in (0, 1)]
    cam = lambda t0, t1, n: [(*g(a * e, 0), b * e) for a, b in (en(t0 + (t1 - t0) * k / n) for k in range(n + 1))]
    tubo(cam(0, 1, 80), .0172 * e, 'disco', suave=False)
    for t0, t1 in ((.13, .22), (.78, .87)): tubo(cam(t0, t1, 14), .0184 * e, 'morado', suave=False)

@pieza('kettlebell', az=24, el=14)
def _(): una_kettlebell((0, 0), G(8))

@pieza('kettlebells', az=22, el=16)
def _(): una_kettlebell((-.12, .04), G(14)); una_kettlebell((.13, -.05), G(-6))

@pieza('landmine', az=-38, el=20, lente=60)
def _():
    caja((0, 0, .008), (.30, .30, .016), 'marco', bisel=.004)
    for a in (-1, 1):
        for b in (-1, 1): cil((a * .12, b * .12, .014), (a * .12, b * .12, .024), .011, 'acero2', 6)
    cil((0, 0, .016), (0, 0, .055), .036, 'marco', bisel=.004); cil((0, 0, .05), (0, 0, .062), .03, 'morado', bisel=.003)
    for s in (-1, 1): caja((0, s * .036, .1), (.06, .01, .09), 'marco', bisel=.004)
    cil((0, -.05, .115), (0, .05, .115), .011, 'acero'); d = V((1, 0, .62)).normalized(); o = V((0, 0, .115)); torno([(.0265, 0), (.034, 0), (.034, .25), (.0265, .25), (.0265, 0)], o - d * .02, d, 'marco')
    cil(o + d * .0, o + d * .30, .0255, 'acero'); cil(o + d * .30, o + d * .33, .04, 'acero2', bisel=.004); cil(o + d * .33, o + d * .74, .0165, 'acero')

@pieza('agarrev', az=24, el=18, lente=70)
def _():
    z = .0; mosqueton((0, 0, .232)); caja((0, 0, .195), (.03, .012, .045), 'acero2', bisel=.004)
    for s in (-1, 1):
        codo([(0, 0, .19), (s * .075, 0, .06), (s * .075, 0, .0)], .008, 'acero', .03)
        cil((s * .075, -.068, 0), (s * .075, .068, 0), .0125, 'acero'); cil((s * .075, -.058, 0), (s * .075, .058, 0), .0165, 'goma', bisel=.004)
        for q in (-1, 1): cil((s * .075, q * .064, 0), (s * .075, q * .071, 0), .0175, 'morado', bisel=.002)

@pieza('goma', az=20, el=30, lente=70, aire=1.1)
def _():
    n = 220; ps = []
    for k in range(n):
        t = 2 * math.pi * k / n; r = .20 + .055 * math.cos(2 * t + .5) + .028 * math.sin(3 * t); ps.append((r * 1.45 * math.cos(t), r * .8 * math.sin(t), .024))
    cinta(ps, .046, .0065, 'morado')
    ps = []
    for k in range(n):
        t = 2 * math.pi * k / n; r = .115 + .03 * math.cos(2 * t - .8) + .012 * math.sin(3 * t + 1); ps.append((-.02 + r * 1.5 * math.cos(t), .0 + r * .8 * math.sin(t), .013))
    cinta(ps, .024, .006, 'negro')

@pieza('minigoma', az=24, el=32, lente=70, aire=1.2)
def _():
    n = 160
    for k0, (cx, cy, R, ex, mat, h) in enumerate(((-.06, .03, .072, 1.28, 'morado', .052), (.10, -.045, .06, 1.2, 'lila', .052))):
        ps = [(cx + R * ex * math.cos(t) + .008 * math.cos(3 * t), cy + R * .82 * math.sin(t) + .006 * math.sin(2 * t), h / 2) for t in (2 * math.pi * k / n for k in range(n))]; cinta(ps, h, .0022, mat)

@pieza('banco', az=34, el=18)
def _(): almohadilla((0, 0, .425), (1.2, .28, .075)); patas_banco(-.5, .5, .39)

def inclinable(ang=45, rodillos=False):
    viga((-.62, 0, .07), (.62, 0, .07), .07, .07); pie((-.60, 0, 0), .52, 'y'); pie((.62, 0, 0), .40, 'y')
    viga((.30, 0, .08), (.30, 0, .37), .07, .07); almohadilla((.40, 0, .425), (.36, .30, .07), (0, G(-9), 0))
    a = G(ang); b = V((.17, 0, .42)); d = V((-math.cos(a), 0, math.sin(a))); n = V((math.sin(a), 0, math.cos(a)))
    almohadilla(b + d * .43 + n * .015, (.84, .28, .07), (0, a, 0)); viga(b - n * .035 + d * .02, b - n * .035 + d * .62, .05, .05)
    e = b - n * .05 + d * .42; viga(e, (-.42, 0, .1), .045, .045)
    for k in range(5): caja((-.50 + k * .07, 0, .118), (.022, .06, .03), 'acero2', bisel=.003)
    cil((.17, -.06, .39), (.17, .06, .39), .02, 'morado', bisel=.004)

@pieza('inclinable', az=-34, el=16)
def _(): inclinable(47)

@pieza('declinado', az=34, el=16)
def _():
    a = G(16); c = V((0, 0, .47)); d = V((math.cos(a), 0, math.sin(a))); n = V((-math.sin(a), 0, math.cos(a)))
    almohadilla(c, (1.15, .28, .07), (0, -a, 0)); viga(c - n * .06 - d * .5, c - n * .06 + d * .62, .06, .06)
    viga(c - n * .08 - d * .42, c * 1 - d * .47 + V((0, 0, -.27)), .06, .06); pie(((c - d * .47).x, 0, 0), .46, 'y'); viga(c - n * .08 + d * .42, ((c + d * .46).x + .02, 0, .04), .06, .06); pie(((c + d * .46).x + .02, 0, 0), .46, 'y')
    viga(((c - d * .47).x, 0, .06), ((c + d * .46).x, 0, .06), .05, .05)
    p = c + d * .66 - n * .05; viga(c - n * .06 + d * .60, p + V((.06, 0, .20)), .05, .05); q = p + V((.05, 0, .17)); rodillo(q + V((0, -.24, 0)), q + V((0, -.03, 0))); rodillo(q + V((0, .03, 0)), q + V((0, .24, 0)))
    q = p + V((.0, 0, -.04)); rodillo(q + V((0, -.24, 0)), q + V((0, -.03, 0))); rodillo(q + V((0, .03, 0)), q + V((0, .24, 0)))

@pieza('bancopress', az=36, el=16)
def _():
    almohadilla((.1, 0, .425), (1.15, .28, .075)); viga((-.55, 0, .355), (.6, 0, .355), .07, .06); viga((.5, 0, .33), (.56, 0, .04), .06, .06); pie((.56, 0, 0), .46, 'y')
    for s in (-1, 1): viga((-.5, s * .30, 0), (-.5, s * .30, 1.12), .06, .06); pie((-.42, s * .30, 0), .5, 'x'); agujeros((-.5, s * .30, .45), (-.5, s * .30, 1.1), .08, (0, 1, 0), .0305, .009)
    viga((-.5, -.30, .355), (-.5, .30, .355), .06, .06); viga((-.5, -.30, .1), (-.5, .30, .1), .05, .05)
    for s in (-1, 1): viga((-.47, s * .30, .96), (-.37, s * .30, .96), .045, .035); viga((-.375, s * .30, .945), (-.375, s * .30, 1.03), .045, .025); caja((-.42, s * .30, .981), (.075, .044, .008), 'morado', bisel=.002)

@pieza('banco45', az=-36, el=14)
def _():
    viga((-.55, 0, .05), (.45, 0, .05), .07, .06); pie((-.55, 0, 0), .5, 'y'); pie((.45, 0, 0), .6, 'y')
    a = G(45); viga((-.50, 0, .09), (.16, 0, .75), .07, .07)
    d = V((math.cos(a), 0, math.sin(a))); n = V((-math.sin(a), 0, math.cos(a)))
    viga((.42, 0, .08), (.08, 0, .66), .05, .05)
    for s in (-1, 1): almohadilla(V((.17, 0, .80)) + V((0, s * .10, 0)) + n * .02, (.27, .15, .08), (0, -a, 0))
    c = V((-.40, 0, .19)); q = c + n * .17
    viga(c, q, .04, .04); rodillo(q + V((0, -.24, 0)), q + V((0, -.03, 0))); rodillo(q + V((0, .03, 0)), q + V((0, .24, 0)))
    caja(V((-.50, 0, .13)) + n * .06, (.03, .46, .26), 'marco', (0, G(-45), 0), .006); caja(V((-.489, 0, .141)) + n * .06, (.012, .42, .22), 'goma', (0, G(-45), 0), .003)
    for s in (-1, 1): codo([(.10, s * .05, .66), (.10, s * .26, .66), (.26, s * .26, .72)], .014, 'acero', .05); cil((.18, s * .26, .69), (.27, s * .26, .7237), .019, 'morado', bisel=.004)

@pieza('hiper', az=-34, el=16)
def _():
    viga((-.65, 0, .05), (.5, 0, .05), .07, .06); pie((-.65, 0, 0), .5, 'y'); pie((.5, 0, 0), .6, 'y'); viga((.25, 0, .05), (.25, 0, .66), .07, .07); viga((-.6, 0, .06), (-.6, 0, .52), .07, .07); viga((-.6, 0, .52), (.25, 0, .60), .06, .06)
    for s in (-1, 1): almohadilla((.27, s * .105, .74), (.34, .17, .09))
    for z in (.62, .80): rodillo((-.6, -.25, z), (-.6, -.03, z)); rodillo((-.6, .03, z), (-.6, .25, z))
    viga((-.6, 0, .5), (-.6, 0, .82), .045, .045); caja((-.75, 0, .52), (.02, .44, .22), 'marco'); viga((-.6, 0, .52), (-.75, 0, .52), .05, .05)
    for s in (-1, 1): codo([(.25, s * .03, .62), (.25, s * .27, .62), (.42, s * .27, .62)], .014, 'acero', .05); cil((.32, s * .27, .62), (.43, s * .27, .62), .019, 'morado', bisel=.004)

@pieza('scott', az=-36, el=16)
def _():
    viga((-.5, 0, .05), (.5, 0, .05), .07, .06); pie((-.5, 0, 0), .52, 'y'); pie((.5, 0, 0), .56, 'y'); viga((-.38, 0, .06), (-.38, 0, .42), .07, .07); almohadilla((-.38, 0, .47), (.32, .34, .08))
    viga((.14, 0, .06), (.14, 0, .74), .07, .07); a = G(48); almohadilla((.20, 0, .83), (.52, .62, .085), (0, a, 0), b=.03); viga((.14, 0, .70), (.30, 0, .66), .06, .06)
    for s in (-1, 1): viga((.34, s * .2, .62), (.50, s * .2, .60), .04, .04); viga((.49, s * .2, .59), (.49, s * .2, .68), .04, .025)
    viga((.34, -.2, .62), (.34, .2, .62), .04, .04); cil((.14, -.055, .40), (.14, -.03, .40), .02, 'morado', bisel=.004)

def poste(x, y, alto, ag=True): viga((x, y, 0), (x, y, alto), .075, .075); (agujeros((x, y, .1), (x, y, alto), .1, (0, 1, 0), .038, .0125) if ag else None)

@pieza('rack', az=30, el=11, lente=60)
def _():
    X, Y, H = .56, .52, 2.15
    for x in (-X, X):
        for y in (-Y, Y): poste(x, y, H)
        viga((x, -Y, H - .04), (x, Y, H - .04), .075, .075); viga((x, -Y - .15, .04), (x, Y + .15, .04), .075, .075); viga((x, -Y, .72), (x, Y, .72), .05, .07)
        caja((x, -Y - .15, .04), (.082, .012, .082), 'negro', bisel=.003); caja((x, 0, .757), (.052, 2 * Y - .08, .008), 'morado', bisel=.002); j(x, -Y - .01, 1.42)
    for y in (-Y, Y): viga((-X, y, H - .04), (X, y, H - .04), .075, .075)
    viga((-X, Y, .04), (X, Y, .04), .075, .075); cil((-X, -.1, H - .1), (X, -.1, H - .1), .017, 'acero')
    d = -Y - .085; barra((-1.0, d, 1.468), (1.0, d, 1.468), .34)

@pieza('cajon', az=34, el=18)
def _():
    caja((0, 0, .255), (.60, .50, .51), 'madera', bisel=.006); caja((0, -.2508, .40), (.13, .004, .036), 'pared', bisel=.0015); caja((.3008, 0, .40), (.004, .13, .036), 'pared', bisel=.0015)
    for x in (-.27, .27):
        for z in (.04, .47): cil((x, -.2495, z), (x, -.2515, z), .007, 'acero2', 16)

@pieza('step', az=30, el=24)
def _():
    for s in (-1, 1): caja((s * .33, 0, .045), (.20, .32, .05), 'negro', bisel=.012); caja((s * .33, 0, .092), (.18, .30, .045), 'morado', bisel=.012)
    caja((0, 0, .145), (.95, .37, .065), 'marco', bisel=.022, seg=5); caja((0, 0, .180), (.87, .30, .006), 'goma', bisel=.002)
    for k in range(-9, 10): caja((k * .045, 0, .184), (.006, .29, .003), 'negro', bisel=.0008)

@pieza('esterilla', az=30, el=26)
def _():
    g = .011; L = .62; ps = []; R0 = .028; vueltas = 5.2; n = 260
    for k in range(n + 1): t = 2 * math.pi * vueltas * k / n; r = R0 + (g + .0012) * t / (2 * math.pi); ps.append((r, t))
    rf = ps[-1][0]; tf = ps[-1][1]; pts = []
    for r, t in ps: a = t - tf - math.pi / 2; pts.append(V((r * math.cos(a), 0, rf + r * math.sin(a))))
    fin = [V((x, 0, 0)) for x in [k * .02 for k in range(1, 38)]]
    pts = [p + V((0, 0, g / 2)) for p in pts + fin]; cinta(pts, L, g, 'morado', (0, 1, 0), False)

@pieza('dominadas', az=28, el=12, lente=55, aire=1.04)
def _():
    for x in (-.6, .6): viga((x, .25, 0), (x, .25, 1.85), .075, .075); pie((x, 0, 0), 1.15, 'y', .075, .065); viga((x, -.38, .06), (x, .22, .70), .055, .055); viga((x, .25, 1.81), (x, -.22, 1.81), .07, .07)
    viga((-.6, .25, 1.81), (.6, .25, 1.81), .07, .07); viga((-.6, .25, .25), (.6, .25, .25), .06, .06)
    codo([(-.80, -.22, 1.73), (-.56, -.22, 1.83), (.56, -.22, 1.83), (.80, -.22, 1.73)], .017, 'acero', .08)
    for s in (-1, 1): cil((s * .70, -.22, 1.772), (s * .80, -.22, 1.73), .0215, 'morado', bisel=.004); cil((s * .22, -.22, 1.83), (s * .22, -.48, 1.83), .0165, 'acero'); cil((s * .22, -.34, 1.83), (s * .22, -.49, 1.83), .0215, 'morado', bisel=.004)
    for s in (-1, 1): viga((s * .22, .25, 1.81), (s * .22, -.22, 1.81), .04, .04)

@pieza('paralelas', az=32, el=14)
def _():
    for s in (-1, 1):
        y = s * .29; pie((0, y, 0), .95, 'x'); viga((-.32, y, .05), (-.32, y, 1.22), .06, .06); viga((.32, y, .05), (.32, y, 1.22), .06, .06); cil((-.46, y, 1.25), (.46, y, 1.25), .021, 'acero'); cil((-.20, y, 1.25), (.20, y, 1.25), .0245, 'goma', bisel=.004)
        for q in (-1, 1): cil((q * .455, y, 1.25), (q * .468, y, 1.25), .024, 'morado', bisel=.003)
    viga((-.32, -.29, .28), (-.32, .29, .28), .05, .05); viga((.32, -.29, .025), (.32, .29, .025), .05, .05)

@pieza('rueda', az=36, el=18)
def _():
    R = .092
    for s in (-1, 1): torno([(.02, -.016), (R * .80, -.016), (R * .86, -.02), (R * .97, -.02), (R, -.012), (R, .012), (R * .97, .02), (R * .86, .02), (R * .80, .016), (.02, .016)], (s * .024, 0, R), (1, 0, 0), 'goma'); torno([(.03, 0), (R * .78, 0), (R * .78, .002), (.03, .002)], (s * .0405 - (.001), 0, R), (1, 0, 0), 'morado')
    cil((-.16, 0, R), (.16, 0, R), .009, 'acero')
    for s in (-1, 1):
        cil((s * .05, 0, R), (s * .062, 0, R), .024, 'marco', bisel=.003); k = 20; torno([(.0165 + .0028 * math.cos(2 * math.pi * i / k * 1.0), i / k * .108) for i in range(k + 1)], (s * .066, 0, R), (s, 0, 0), 'espuma'); cil((s * .172, 0, R), (s * .18, 0, R), .0205, 'morado', bisel=.003)

@pieza('deslizadores', az=30, el=34)
def _():
    for c, t in (((-.10, .06), 0), ((.11, -.05), 1)):
        torno([(0, 0), (.108, 0), (.115, .004), (.115, .009), (.105, .015), (0, .0155)], (*c, 0), (0, 0, 1), 'marco'); torno([(0, 0), (.088, 0), (.088, .0015), (0, .0015)], (*c, .0152), (0, 0, 1), 'espuma'); torno([(.092, 0), (.098, 0), (.098, .0012), (.092, .0012)], (*c, .0148), (0, 0, 1), 'morado')

@pieza('cuna', az=36, el=22)
def _():
    for s in (-1, 1):
        bm = bmesh.new(); y = s * .10; w = .075; f = [(-.12, .004), (.10, .062), (.10, 0), (-.12, 0)]; a = [bm.verts.new((x, y - w, z)) for x, z in f]; b = [bm.verts.new((x, y + w, z)) for x, z in f]
        bm.faces.new(a); bm.faces.new(b[::-1])
        for i in range(4): bm.faces.new((a[i], b[i], b[(i + 1) % 4], a[(i + 1) % 4]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); objeto('cuna', bm, 'goma', .004); an = math.atan2(.058, .22)
        for k in range(6): t = .12 + k * .15; caja((-.12 + .22 * t, y, .004 + .058 * t + .0012), (.006, w * 1.8, .003), 'morado', (0, -an, 0), .001)

@pieza('polea', az=40, el=12, lente=55, aire=1.04)
def _():
    torre(0, .25, 1.55, 11, .40); viga((0, -.18, .04), (0, -.18, 1.58), .08, .08, 'acero2'); agujeros((0, -.18, .2), (0, -.18, 1.5), .1, (1, 0, 0), .0405, .010)
    viga((0, -.18, 1.55), (0, .25, 1.55), .07, .06); viga((0, -.45, .035), (0, .25, .035), .08, .07); caja((0, -.45, .035), (.09, .014, .08), 'negro', bisel=.003)
    p = carro(0, -.19, 1.22, (0, -1, 0)); cil(p, p + V((0, -.02, -.20)), .006, 'negro', 12); asa(p + V((0, -.02, -.47)), G(35), 1.5)

@pieza('poleas2', az=20, el=9, lente=60, aire=1.06)
def _():
    for s in (-1, 1):
        x = s * .92; torre(x, .12, 1.72, 11, .34); viga((x - s * .24, -.06, .04), (x - s * .24, -.06, 1.74), .08, .08, 'acero2'); agujeros((x - s * .24, -.06, .2), (x - s * .24, -.06, 1.65), .1, (0, 1, 0), .0405, .010); viga((x - s * .24, -.06, .035), (x, .12, .035), .06, .06)
        p = carro(x - s * .25, -.06, 1.34, (-s, 0, 0)); cil(p, p + V((-s * .02, 0, -.12)), .006, 'negro', 12); asa(p + V((-s * .02, 0, -.40)), G(90), 1.6)
    viga((-.92, .12, 1.74), (.92, .12, 1.74), .08, .08); cil((-.42, .04, 1.68), (.42, .04, 1.68), .016, 'acero')

def barra_jalon(c, L=.60, caida=.09):
    x, y, z = c; tubo(redondo([(x - L, y, z - caida), (x - L * .66, y, z), (x + L * .66, y, z), (x + L, y, z - caida)], .06), .0125, 'acero', suave=False)
    for s in (-1, 1): a, b = V((x + s * L * .72, y, z - caida * .18)), V((x + s * L, y, z - caida)); cil(a, b, .0165, 'goma', bisel=.004); cil(b - (b - a).normalized() * .002, b + (b - a).normalized() * .008, .0185, 'morado', bisel=.002)
    caja((x, y, z + .02), (.045, .014, .035), 'acero2', bisel=.004); aro((x, y, z + .05), (0, 1, 0), .014, .004, 'acero')

@pieza('barrajalon', az=20, el=16, lente=70, aire=1.06)
def _(): barra_jalon((0, 0, 0)); mosqueton((0, 0, .078), .9)

@pieza('barrapolea', az=24, el=16, lente=70, aire=1.1)
def _():
    cil((-.24, 0, 0), (.24, 0, 0), .0125, 'acero')
    for s in (-1, 1): cil((s * .075, 0, 0), (s * .225, 0, 0), .0165, 'goma', bisel=.004); cil((s * .225, 0, 0), (s * .238, 0, 0), .020, 'morado', bisel=.003); cil((s * .035, 0, 0), (s * .05, 0, 0), .0175, 'acero2', bisel=.002)
    cil((-.026, 0, 0), (.026, 0, 0), .0175, 'acero2', bisel=.003); caja((0, 0, .032), (.03, .013, .045), 'acero2', bisel=.004); aro((0, 0, .064), (0, 1, 0), .0145, .0042, 'acero'); mosqueton((0, 0, .094), 1)

@pieza('cuerda', az=18, el=10, lente=70, aire=1.12)
def _():
    mosqueton((0, 0, .06)); aro((0, 0, .026), (0, 1, 0), .0165, .005, 'acero'); random.seed(3)
    for s in (-1, 1):
        eje = [V((s * .004, 0, .012)), V((s * .028, 0, -.045)), V((s * .062, 0, -.15)), V((s * .092, 0, -.27))]
        def en(t):
            k = min(int(t * 3), 2); u = t * 3 - k; a, b = eje[k], eje[k + 1]; p0 = eje[max(k - 1, 0)]; p3 = eje[min(k + 2, 3)]
            return .5 * ((2 * a) + (b - p0) * u + (2 * p0 - 5 * a + 4 * b - p3) * u * u + (3 * a - p0 - 3 * b + p3) * u ** 3)
        for f in range(3):  # tres cabos trenzados
            ps = []
            for i in range(91): t = i / 90; w = 2 * math.pi * (t * 7 + f / 3); ps.append(en(t) + V((math.cos(w) * .0085, math.sin(w) * .0085, 0)))
            tubo(ps, .0088, 'cuerda', suave=False, res=5)
        fin = eje[3]; d = (eje[3] - eje[2]).normalized(); torno([(0, 0), (.021, 0), (.0265, .008), (.0275, .022), (.024, .036), (.0, .042)], fin - d * .006, d, 'goma'); cil(fin - d * .012, fin - d * .002, .0215, 'morado', bisel=.002)

@pieza('estribo', az=26, el=12, lente=70, aire=1.2)
def _(): asa((0, 0, 0))

def asa(c, giro=0, esc=1):
    antes = set(bpy.data.objects); asa_(c, giro)
    if esc != 1:
        for o in set(bpy.data.objects) - antes: o.matrix_world = Matrix.Translation(c) @ Matrix.Scale(esc, 4) @ Matrix.Translation(-V(c)) @ o.matrix_world

def asa_(c, giro=0):
    c = V(c); mosqueton(c + V((0, 0, .175))); aro(c + V((0, 0, .143)), (0, 1, 0), .0155, .0045, 'acero'); g = Matrix.Rotation(giro, 4, 'Z')
    for s in (-1, 1): ps = [c + g @ V(p) for p in ((s * .004, 0, .13), (s * .03, 0, .095), (s * .064, 0, .02), (s * .066, 0, 0))]; cinta([ps[0] + (ps[1] - ps[0]) * (k / 6) for k in range(6)] + [ps[1] + (ps[2] - ps[1]) * (k / 6) for k in range(6)] + [ps[2], ps[3]], .026, .004, 'negro', tuple(g @ V((0, 1, 0))), False)
    e = g @ V((1, 0, 0)); cil(c - e * .074, c + e * .074, .009, 'acero'); torno([(.0165 + .002 * math.cos(2 * math.pi * i / 20), (i / 20 - .5) * .112) for i in range(21)], c, e, 'goma')
    for s in (-1, 1): cil(c + e * (s * .057), c + e * (s * .063), .0205, 'morado', bisel=.002)

@pieza('estribos', az=24, el=14, lente=70, aire=1.1)
def _(): asa((-.095, .03, 0), G(12)); asa((.10, -.03, 0), G(-10))

@pieza('tobillera', az=26, el=28, lente=70, aire=1.2)
def _():
    n = 120; R = .055; ps = [(R * 1.12 * math.cos(t), R * math.sin(t), .038) for t in (2 * math.pi * k / n for k in range(n))]; cinta(ps, .074, .011, 'espuma'); ps = [(p[0] * 1.105, p[1] * 1.105, .038) for p in ps]; cinta(ps, .040, .0028, 'morado')
    for x in (-.022, .022): caja((x, -R * 1.20, .038), (.012, .006, .046), 'acero2', bisel=.002)
    codo([(-.022, -R * 1.22, .038), (-.02, -R * 1.62, .030), (.02, -R * 1.62, .030), (.022, -R * 1.22, .038)], .0036, 'acero', .02); caja((.052, -.034, .038), (.004, .05, .052), 'negro', (0, 0, G(-38)), .0015)

@pieza('jalon', az=38, el=10, lente=55, aire=1.04)
def _():
    torre(0, .55, 1.86, 12, .40); viga((0, .55, 1.86), (0, -.30, 1.86), .08, .08); viga((0, .5, .04), (0, -.62, .04), .08, .07); pie((0, -.62, 0), .52, 'x')
    torno([(.008, -.014), (.055, -.014), (.047, 0), (.055, .014), (.008, .014)], (0, -.25, 1.77), (1, 0, 0), 'negro'); cil((0, -.305, 1.76), (0, -.305, 1.56), .006, 'negro', 12); barra_jalon((0, -.305, 1.45), .58); mosqueton((0, -.305, 1.527), 1.3)
    viga((0, -.36, .05), (0, -.36, .46), .07, .07); almohadilla((0, -.36, .51), (.36, .38, .08)); viga((0, -.06, .05), (0, -.06, .74), .07, .07); viga((0, -.06, .72), (0, -.22, .72), .05, .05); rodillo((-.27, -.22, .73), (-.03, -.22, .73), .06); rodillo((.03, -.22, .73), (.27, -.22, .73), .06)

@pieza('remopolea', az=-52, el=14, lente=60)
def _():
    torre(0, .85, 1.5, 11, .40); viga((0, .85, .10), (0, -1.0, .10), .08, .08); pie((0, -1.0, 0), .5, 'x'); almohadilla((0, -.62, .42), (.34, .74, .08)); viga((0, -.35, .1), (0, -.35, .38), .06, .06); viga((0, -.88, .1), (0, -.88, .38), .06, .06)
    p = carro(0, .60, .52, (0, -1, 0)); viga((0, .60, .1), (0, .60, .60), .07, .07); cil(p, p + V((0, -.30, .0)), .0045, 'negro', 12); c = p + V((0, -.32, 0)); mosqueton(c)
    for s in (-1, 1):
        cil(c + V((0, -.012, 0)), c + V((s * .06, -.10, 0)), .007, 'acero'); cil(c + V((s * .06, -.10, -.06)), c + V((s * .06, -.10, .06)), .0165, 'morado', bisel=.004)
        caja((s * .17, .30, .33), (.17, .02, .30), 'marco', (G(-22), 0, 0)); caja((s * .17, .287, .335), (.15, .008, .27), 'goma', (G(-22), 0, 0), .003)
    viga((-.24, .36, .20), (.24, .36, .20), .05, .05)

@pieza('multipower', az=28, el=10, lente=60)
def _():
    X, H = .62, 2.15
    for s in (-1, 1):
        x = s * X; viga((x, .35, 0), (x, .35, H), .075, .075); viga((x, -.35, 0), (x, -.35, H), .075, .075) if False else None
        pie((x, 0, 0), 1.25, 'y', .08, .07); viga((x, .35, H - .04), (x, -.22, H - .04), .075, .075); viga((x, -.32, .05), (x, -.10, H - .06), .06, .06) if False else None
        cil((x, -.12, .07), (x, -.12, H - .06), .016, 'acero'); viga((x + s * .0, .02, .07), (x + s * .0, .02, H - .06), .05, .045)
        for k in range(12): viga((x, .0, .34 + k * .14), (x, -.055, .37 + k * .14), .035, .018, 'acero2', bisel=.003)
        cil((x, -.12, 1.17), (x, -.12, 1.33), .034, 'marco', bisel=.004); viga((x, -.12, .52), (x, -.12, .56), .09, .09, 'morado')
    viga((-X, .35, H - .04), (X, .35, H - .04), .075, .075); viga((-X, .35, .10), (X, .35, .10), .07, .07); viga((-X, -.20, H - .04), (X, -.20, H - .04), .06, .06)
    y, z = -.12, 1.25; cil((-X, y, z), (X, y, z), .0155, 'acero')
    for s in (-1, 1): cil((s * X, y, z), (s * (X + .36), y, z), .025, 'acero', bisel=.003); cil((s * (X + .05), y, z), (s * (X + .075), y, z), .042, 'acero2', bisel=.004); manga_disco((s * (X + .08), y, z), (s, 0, 0), 2)

# ---------- La escena ----------
def limpiar():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for g in (bpy.data.meshes, bpy.data.curves, bpy.data.lights, bpy.data.cameras):
        for x in list(g): g.remove(x)

def luz(nombre, pos, fuerza, tam, color=(1, 1, 1), mira=(0, 0, 0)):
    l = bpy.data.lights.new(nombre, 'AREA'); l.energy = fuerza; l.size = tam; l.color = color; o = bpy.data.objects.new(nombre, l); bpy.context.collection.objects.link(o); o.location = pos
    o.rotation_euler = (V(mira) - V(pos)).to_track_quat('-Z', 'Y').to_euler()

def dibujar(nombre):
    fn, az, el, lente, aire = P[nombre]; limpiar(); fn(); esc = bpy.context.scene; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in bpy.context.scene.objects:
        e = o.evaluated_get(dg); me = e.to_mesh(); pts += [o.matrix_world @ v.co for v in me.vertices]; e.to_mesh_clear()
    lo = V([min(p[i] for p in pts) for i in range(3)]); hi = V([max(p[i] for p in pts) for i in range(3)]); c = (lo + hi) / 2; R = max((p - c).length for p in pts)
    cam = bpy.data.cameras.new('c'); cam.lens = lente; cam.clip_start = .01; cam.clip_end = 100; oc = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(oc); esc.camera = oc
    a, e = G(az), G(el); d = V((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); dist = R * lente / 14
    esc.render.resolution_x = ANCHO; esc.render.resolution_y = round(ANCHO * 11 / 14); esc.render.resolution_percentage = 100
    for _ in range(14):
        oc.location = c + d * dist; oc.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update()
        q = [world_to_camera_view(esc, oc, p) for p in pts[::max(1, len(pts) // 6000)]]; x0, x1, y0, y1 = min(p.x for p in q), max(p.x for p in q), min(p.y for p in q), max(p.y for p in q)
        cam.shift_x += ((x0 + x1) / 2 - .5); cam.shift_y += ((y0 + y1) / 2 - .5) * 11 / 14; dist *= max(x1 - x0, y1 - y0) * aire
    z = lo.z - (R * .12 if nombre in COLGADAS else 0); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=R * 14); bm.transform(Matrix.Translation((c.x, c.y, z))); s = objeto('suelo', bm, 'claro', liso=False); s.is_shadow_catcher = True
    k = R * R; b = Matrix.Rotation(a, 3, 'Z')
    luz('principal', c + b @ V((-2.2, -2.0, 3.2)) * R, 150 * k, 2.2 * R, (1, .99, .97), c); luz('relleno', c + b @ V((3.0, -2.2, 1.2)) * R, 42 * k, 3 * R, (.93, .94, 1), c); luz('contra', c + b @ V((1.2, 3.0, 2.6)) * R, 170 * k, 1.8 * R, (.90, .88, 1), c)
    esc.render.filepath = f'{SALIDA}/{nombre}.png'; bpy.ops.render.render(write_still=True)

COLGADAS = {'agarrev', 'barrajalon', 'barrapolea', 'cuerda', 'estribo', 'estribos'}
if __name__ == '__main__':
    limpiar(); esc = bpy.context.scene; esc.render.engine = 'CYCLES'; esc.cycles.samples = MUESTRAS; esc.cycles.use_denoising = True; esc.cycles.use_adaptive_sampling = True; esc.cycles.max_bounces = 6
    esc.render.film_transparent = True; esc.render.image_settings.file_format = 'PNG'; esc.render.image_settings.color_mode = 'RGBA'; esc.view_settings.view_transform = 'Khronos PBR Neutral'; esc.view_settings.look = 'None'; esc.view_settings.exposure = 0
    w = esc.world or bpy.data.worlds.new('w'); esc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.93, .93, .97, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .62
    M = materiales(); import time
    for n in (SOLO or P):
        t = time.time(); dibujar(n); print('PIEZA', n, round(time.time() - t, 1), flush=True)
