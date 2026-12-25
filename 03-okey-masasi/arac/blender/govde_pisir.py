# MakeHuman (CC0) vücudu + giysi ağı → oturan, kumaş benzetimiyle giydirilmiş gövde. Çıktı: web/model/<ad>.bin + .json
# Blender -b --factory-startup -P govde_pisir.py -- <mh> <hedefler> <giysi klasörü (male_casualsuit02)> <çıktı klasörü> <Opus|Sonnet|Astra|Sol> [kare]
import bpy, bmesh, sys, json, math
import numpy as np
from mathutils import Quaternion, Vector, Matrix
MH, T, GI, OUT, AD = sys.argv[sys.argv.index('--') + 1:][:5]
A_ = {'Opus': dict(kilo=.95, kas=.2, pay=.004, egil=2.5, sur=.2), 'Sonnet': dict(kilo=.25, kas=.35, pay=.008, egil=14., sur=.4), 'Astra': dict(kilo=.12, kas=.6, pay=.010, egil=22., sur=.45), 'Sol': dict(kilo=1.45, kas=.3, pay=.008, egil=5., sur=.28)  , 'Cayci': dict(kilo=.3, kas=.3, pay=.004, egil=2.5, sur=.2)}[AD]
V, F, grp = [], [], None
for l in open(MH + '/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'g': grp = p[1]
    elif p[0] == 'f' and grp == 'body': F.append([int(q.split('/')[0]) - 1 for q in p[1:]])
V = np.array(V)
for n, w in [('caucasian-male-old', .5), ('caucasian-male-young', .5), ('universal-male-young-maxmuscle-averageweight', A_['kas']), ('universal-male-young-averagemuscle-maxweight', A_['kilo'])]:
    for l in open(f'{T}/{n}.target'):
        if l.startswith('#') or not l.strip(): continue
        i, *d = l.split(); V[int(i)] += w * np.array([float(x) for x in d])
sk = json.load(open(MH + '/skel.mhskel')); J = {k: V[v].mean(0) for k, v in sk['joints'].items()}; ws = json.load(open(MH + '/weights.mhw'))['weights']
# giysi: mhclo (3 köşe + ağırlık + ötelenme), ölçek vücuttan
gv, ol, on = [], {}, False
for l in open(f'{GI}/male_casualsuit02.mhclo'):
    p = l.split()
    if not p or p[0][0] == '#': continue
    if p[0] in ('x_scale', 'y_scale', 'z_scale'): ol[p[0][0]] = abs(V[int(p[1])] - V[int(p[2])])['xyz'.index(p[0][0])] / float(p[3])
    elif p[0] == 'verts': on = True
    elif p[0] == 'delete_verts': on = False
    elif on: gv.append(p)
gi = np.array([[int(x) for x in p[:3]] for p in gv]); gw = np.array([[float(x) for x in p[3:6]] for p in gv]); go = np.array([[float(x) for x in p[6:9]] for p in gv]) * [ol['x'], ol['y'], ol['z']]
GV = (V[gi] * gw[..., None]).sum(1) + go; gt, gf = [], []
for l in open(f'{GI}/male_casualsuit02.obj'):
    p = l.split()
    if p and p[0] == 'vt': gt.append([float(x) for x in p[1:3]])
    elif p and p[0] == 'f': gf.append([tuple(int(k) - 1 for k in q.split('/')[:2]) for q in p[1:]])
# eksen: dm → m, oyuncu -z'ye bakar, sağı +x (MH .L = -x)
don = np.array([-.1, .1, -.1]); kalca = (J['upperleg01.L____head'] + J['upperleg01.R____head']) / 2; OTUR = np.array([0, .535, .775])
C = lambda p: (np.asarray(p) - kalca) * don + OTUR; P0 = C(V); G0 = C(GV); JJ = {k: C(v) for k, v in J.items()}
KEM = ['govde', 'ukR', 'akR', 'ukL', 'akL', 'ubR', 'abR', 'ubL', 'abL', 'boyun']
def sinif(b):
    s = b[-1]
    for on_, k in (('upperarm', 'uk'), ('lowerarm', 'ak'), ('wrist', 'ak'), ('finger', 'ak'), ('metacarpal', 'ak'), ('upperleg', 'ub'), ('lowerleg', 'ab'), ('foot', 'ab'), ('toe', 'ab')):
        if b.startswith(on_): return KEM.index(k + s)
    return 9 if b.startswith(('neck', 'head', 'jaw')) else 0
W = np.zeros((len(V), len(KEM)))
for b, l in ws.items():
    for v, x in l: W[v, sinif(b)] += x
W[W.sum(1) == 0, 0] = 1; W /= W.sum(1, keepdims=True); GW = (W[gi] * np.abs(gw)[..., None]).sum(1); GW /= GW.sum(1, keepdims=True)
nz = lambda v: v / np.linalg.norm(v)
for s_, x_ in (('R', 1), ('L', -1)): # kolu bileğe kadar uzat (vücuda değil, yalnız giysiye)
    e_, w_ = JJ[f'lowerarm01.{s_}____head'], JJ[f'wrist.{s_}____head']; d_ = w_ - e_; t_ = np.clip(((G0 - e_) @ d_) / (d_ @ d_), 0, 1.2); G0 = G0 + d_ / np.linalg.norm(d_) * (.040 * t_ ** 1.5 * (GW[:, KEM.index('ak' + s_)] > .05))[:, None]
def ikili(S, E, Wr, hed, kut): # iki kemik: hedefe uzan, kutup yönü; dönüşler (dünya)
    a, b = np.linalg.norm(E - S), np.linalg.norm(Wr - E); d = hed - S; D = min(np.linalg.norm(d), (a + b) * .998); y = nz(d); x = (a * a - b * b + D * D) / (2 * D); h = math.sqrt(max(0, a * a - x * x)); k = nz(kut - y * kut.dot(y)); E2 = S + y * x + k * h; W2 = S + y * D
    def cev(u0, v0, u1, v1): # (yön, bükülme düzlemi) eşle
        def e(u, v): u = nz(u); n = nz(np.cross(u, v)); return np.array([u, n, np.cross(u, n)]).T
        return Matrix((e(u1, v1) @ e(u0, v0).T).tolist()).to_quaternion()
    return E2, W2, cev(E - S, Wr - E, E2 - S, W2 - E2), cev(Wr - E, E - S, W2 - E2, E2 - S)
don_, uc = {}, {}
for s, x in (('R', 1), ('L', -1)):
    Sj, Ej, Wj = JJ[f'upperarm01.{s}____head'], JJ[f'lowerarm01.{s}____head'], JJ[f'wrist.{s}____head']; E2, W2, qa, qb = ikili(Sj, Ej, Wj, *((np.array([x * .215, .782, .590]), np.array([x * .62, -.78, .35])) if AD != 'Cayci' else (np.array([.235, .845, .470]), np.array([.5, -.85, .3])) if s == 'R' else (np.array([-.275, .560, .720]), np.array([-.2, -.3, 1.])))); don_['uk' + s] = (Sj, qa, None); don_['ak' + s] = (Ej, qb, 'uk' + s); uc[s] = [Sj, E2, W2]
    Hj, Dj, Bj = JJ[f'upperleg01.{s}____head'], JJ[f'lowerleg01.{s}____head'], JJ[f'foot.{s}____head']; E2, W2, qa, qb = ikili(Hj, Dj, Bj, np.array([x * .165, .085, .47]), np.array([x * .10, .55, -1.])); qa, qb = (qa, qb) if AD != 'Cayci' else (Quaternion(), Quaternion()); don_['ub' + s] = (Hj, qa, None); don_['ab' + s] = (Dj, qb, 'ub' + s)
print('omuz', uc, 'boyun', JJ['neck01____head'], JJ['head____head'], 'kol', [np.linalg.norm(uc['R'][i + 1] - uc['R'][i]) for i in (0, 1)])
def poz(P, w, s): # s: 0 bağlanma → 1 oturuş
    s = s * s * (3 - 2 * s); D = {}; out = np.zeros_like(P)
    for i, k in enumerate(KEM):
        if k in ('govde', 'boyun'): R, t = np.eye(3), np.zeros(3)
        else:
            m, q, ana = don_[k]; R = np.array(Quaternion().slerp(q, s).to_matrix()); m2 = m if ana is None else D[ana][0] @ m + D[ana][1]; t = m2 - R @ m
        D[k] = (R, t); out += w[:, i:i + 1] * (P @ R.T + t)
    return out
# ---- Blender: çarpışan vücut + kumaş ----
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
S = 1.0; sc = bpy.context.scene; YERLES, DUR = 45, 40
bz = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1); zb = lambda P: np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1) # y-yukarı ↔ z-yukarı
def nesne(ad, v, f, uvs=None):
    me = bpy.data.meshes.new(ad); me.from_pydata(v.tolist(), [], f); o = bpy.data.objects.new(ad, me); sc.collection.objects.link(o)
    if uvs is not None: me.uv_layers.new(name='uv').data.foreach_set('uv', np.asarray(uvs, np.float32).ravel())
    return o
vk = sorted({i for f in F for i in f}); mp = {i: k for k, i in enumerate(vk)}; bf = [[mp[i] for i in f] for f in F]; bw = W[vk]; bp = P0[vk]
el_ = np.array([max(sum(x for q, x in ()), 0) for _ in vk]); vuc = nesne('vucut', bz(bp), bf); vuc.shape_key_add(name='0')
for k in range(1, 10):
    kb = vuc.shape_key_add(name=str(k)); kb.data.foreach_set('co', bz(poz(bp, bw, k / 9)).astype(np.float32).ravel())
K9 = vuc.data.shape_keys.key_blocks
for k in range(1, 10):
    for kk, v in ((k - 1, 0), (k, 1), (k + 1, 0)): 
        if kk <= 9: K9[k].value = v; K9[k].keyframe_insert('value', frame=1 + kk * YERLES / 9)
try:
    for fc in vuc.data.shape_keys.animation_data.action.fcurves:
        for p in fc.keyframe_points: p.interpolation = 'LINEAR'
except Exception as e: print('fcurve', e)
m = vuc.modifiers.new('c', 'COLLISION'); vuc.collision.thickness_outer = .003; vuc.collision.cloth_friction = 12
# üst giysi yüzleri: UV'nin üst yarısı (gövde ve kollar), pantolon ayrı
par = {}
def bul(i):
    while par.setdefault(i, i) != i: i = par[i]
    return i
for f in gf:
    a = bul(f[0][0]); [par.__setitem__(bul(i), a) for i, _ in f]
kum = {}
for f in gf: kum.setdefault(bul(f[0][0]), []).append(f)
ozet = [(k, len(v), G0[[i for f in v for i, _ in f]][:, 1].mean()) for k, v in kum.items()]; print('parçalar', ozet)
ustk = max((o for o in ozet if o[1] > 100), key=lambda o: o[2])[0]; alt = [k for k, n, y in ozet if k != ustk and n > 100]
def alt_ag(fl):
    ids = sorted({i for f in fl for i, _ in f}); q = {i: k for k, i in enumerate(ids)}; return ids, [[q[i] for i, _ in f] for f in fl], [gt[t] for f in fl for _, t in f]
def agirlik_yaz(o, w):
    for i, n in enumerate(KEM):
        g = o.vertex_groups.new(name=n)
        for v in np.nonzero(w[:, i] > .001)[0]: g.add([int(v)], float(w[v, i]), 'REPLACE')
def uygula(o, tip, **k):
    bpy.context.view_layer.objects.active = o; m = o.modifiers.new('x', tip); [setattr(m, a, b) for a, b in k.items()]; bpy.ops.object.modifier_apply(modifier='x')
def kum_kur(ad, fl, pay, duzey):
    ids, f, uv = alt_ag(fl); o = nesne(ad, bz(G0[ids]), f, uv); agirlik_yaz(o, GW[ids]); o.data.update(); no = np.empty(len(ids) * 3); o.data.vertices.foreach_get('normal', no); no = no.reshape(-1, 3); c = bz(G0[ids]) + no * pay; o.data.vertices.foreach_set('co', c.astype(np.float32).ravel()); uygula(o, 'SUBSURF', levels=duzey, uv_smooth='PRESERVE_BOUNDARIES'); return o
ust = kum_kur('ust', kum[ustk], A_['pay'], 1); pan = kum_kur('pan', [f for k in alt for f in kum[k]], .001, 1)
c = ust.modifiers.new('Cloth', 'CLOTH'); st = c.settings; st.quality = 7; st.mass = A_['sur']; st.tension_stiffness = st.compression_stiffness = 18; st.shear_stiffness = 6; st.bending_stiffness = A_['egil']; st.bending_damping = 2; st.air_damping = 2; st.tension_damping = st.compression_damping = 8; cs = c.collision_settings; cs.collision_quality = 4; cs.distance_min = .004; cs.use_self_collision = True; cs.self_distance_min = .003
# yaka ve bel hattı hafif sabit
pg = ust.vertex_groups.new(name='pin'); co = np.empty(len(ust.data.vertices) * 3); ust.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); yk = JJ['neck01____head'][1]
for i, p in enumerate(co):
    if p[2] > yk - .02 and abs(p[0]) < .10: pg.add([i], 1.0, 'REPLACE')
st.vertex_group_mass = 'pin'
sc.frame_end = 1 + YERLES + DUR; c.point_cache.frame_end = sc.frame_end
for fr in range(1, sc.frame_end + 1): sc.frame_set(fr)
dg = bpy.context.evaluated_depsgraph_get(); ev = ust.evaluated_get(dg); n = len(ev.data.vertices); co = np.empty(n * 3); ev.data.vertices.foreach_get('co', co); ust.modifiers.remove(c); ust.data.vertices.foreach_set('co', co.astype(np.float32)); ust.data.update(); uygula(ust, 'SMOOTH', iterations=2 if AD in ('Opus', 'Sol') else 4, factor=.5); uygula(ust, 'SUBSURF', levels=1, uv_smooth='PRESERVE_BOUNDARIES'); print('benzetim bitti', co.reshape(-1, 3).min(0), co.reshape(-1, 3).max(0))
def oku(o):
    n = len(o.data.vertices); c = np.empty(n * 3); o.data.vertices.foreach_get('co', c); w = np.zeros((n, len(KEM)))
    for v in o.data.vertices:
        for g in v.groups:
            if g.group < len(KEM): w[v.index, g.group] = g.weight
    return c.reshape(-1, 3), w
pc, pw = oku(pan); pw = pw / np.maximum(pw.sum(1, keepdims=True), 1e-6); pan.data.vertices.foreach_set('co', bz(poz(zb(pc), pw, 1) ).astype(np.float32).ravel()); pan.data.update(); no = np.empty(len(pc) * 3); pan.data.vertices.foreach_get('normal', no); no = no.reshape(-1, 3); co = np.empty(len(pc) * 3); pan.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); co -= no * (.012 * np.clip(pw[:, 0] * 2.5, 0, 1))[:, None]; pan.data.vertices.foreach_set('co', co.astype(np.float32).ravel()); pan.data.update() # belde giysinin altında kalsın
# ---- katmanlar: kesim ve kalınlık ----
def kopya(o, ad): q = o.copy(); q.data = o.data.copy(); q.name = ad; sc.collection.objects.link(q); return q
def sisir(o, d, yum=0):
    if yum: uygula(o, 'CORRECTIVE_SMOOTH', iterations=yum, use_only_smooth=True) if False else uygula(o, 'SMOOTH', iterations=yum, factor=.5)
    n = len(o.data.vertices); no = np.empty(n * 3); co = np.empty(n * 3); o.data.vertices.foreach_get('normal', no); o.data.vertices.foreach_get('co', co); o.data.vertices.foreach_set('co', (co + no * d).astype(np.float32)); o.data.update()
def kes(o, sil, duzlem=(), yumu=0): # duzlem: (nokta, normal, koşul) ile temiz kenar; sil(merkez, ağırlık) → yüz silinir
    bm = bmesh.new(); bm.from_mesh(o.data); 
    for p, nn, kos in duzlem:
        fs = [f for f in bm.faces if kos(f.calc_center_median())]; ge = list({e for f in fs for e in f.edges}) + list({v for f in fs for v in f.verts}) + fs; bmesh.ops.bisect_plane(bm, geom=ge, plane_co=Vector(p), plane_no=Vector(nn), dist=1e-5)
    dl = bm.verts.layers.deform.active; kol = [KEM.index(k) for k in ('ukR', 'akR', 'ukL', 'akL')]
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if sil(f.calc_center_median(), sum(v[dl].get(k, 0) for v in f.verts for k in kol) / len(f.verts))], context='FACES'); 
    ken = [v for v in bm.verts if v.is_boundary and v.co.z > .62] # kol evi ve yaka kenarı: testere dişini gider
    for _ in range(yumu):
        yeni = {}
        for v in ken:
            k_ = [e.other_vert(v) for e in v.link_edges if e.is_boundary]
            if len(k_) == 2 and (k_[0].co - v.co).angle(v.co - k_[1].co, 0) < 1.9: yeni[v] = (k_[0].co + k_[1].co) / 2
        for v, c_ in yeni.items(): v.co = v.co.lerp(c_, .6)
    bm.to_mesh(o.data); bm.free(); o.data.update()
ybel = OTUR[1]; yom = uc['R'][0][1]; kat = []
if AD in ('Opus', 'Cayci'):
    yel = kopya(ust, 'yelek'); sisir(yel, .006, 6); y0 = .30 + LG if (LG := .53) else 0; vk_ = (0, 0, y0); e = .40 # V yaka eğimi
    onde = lambda c: c.y > .0 - .775 + .775 and c.y > -.775
    on = lambda c: c.y > -OTUR[2] and c.z > y0 - .02
    kes(yel, lambda c, k: k > .5 or (c.y > -OTUR[2] + .01 and c.z > y0 and abs(c.x) < (c.z - y0) * e)  or (c.z > yom + .078 and abs(c.x) < .085), [(vk_, (1, 0, -e), lambda c: on(c) and c.x > -.002), (vk_, (-1, 0, -e), lambda c: on(c) and c.x < .002)], yumu=14); uygula(yel, 'SOLIDIFY', thickness=.0045, offset=1); kat = [('gomlek', ust), ('yelek', yel)]
elif AD == 'Astra':
    ic = kopya(ust, 'tisort'); sisir(ic, -.007, 3); kes(ic, lambda c, k: k > .3); ac = lambda z: .030 + max(0, z - .62) * .10; e = .10
    kes(ust, lambda c, k: c.y > -OTUR[2] and abs(c.x) < ac(c.z), [((.030, 0, .62), (1, 0, -e), lambda c: c.y > -OTUR[2] and c.x > 0), ((-.030, 0, .62), (-1, 0, -e), lambda c: c.y > -OTUR[2] and c.x < 0), ((.030, 0, 0), (1, 0, 0), lambda c: c.y > -OTUR[2] and c.x > 0 and c.z < .62), ((-.030, 0, 0), (1, 0, 0), lambda c: c.y > -OTUR[2] and c.x < 0 and c.z < .62)]); uygula(ust, 'SOLIDIFY', thickness=.0035, offset=1); kat = [('tisort', ic), ('ceket', ust)]
else: uygula(ust, 'SOLIDIFY', thickness=.0045 if AD == 'Sonnet' else .0025, offset=0); kat = [('ust', ust)]
# boyun: vücuttan
bs = poz(bp, bw, 1); CY = JJ['neck03____head'][1] + .034; by = [f for f in bf if all(yom + .02 < bs[i][1] < JJ['head____head'][1] + .05 and abs(bs[i][0]) < .13 and bs[i][1] < CY + (bs[i][2] - JJ['neck03____head'][2]) * .30 for i in f)]; ids = sorted({i for f in by for i in f}); q = {i: k for k, i in enumerate(ids)}; bb = bs[ids].copy(); ust_y = np.clip((bb[:, 1] - (JJ['neck01____head'][1] + .012)) / .02, 0, 1); bb[:, 2] = np.where(bb[:, 2] < .682, bb[:, 2] + (.682 - bb[:, 2]) * ust_y, bb[:, 2]); bo = nesne('boyun', bz(bb), [[q[i] for i in f] for f in by], np.zeros((sum(len(f) for f in by), 2))); agirlik_yaz(bo, np.eye(len(KEM))[np.zeros(len(ids), int)]); uygula(bo, 'SUBSURF', levels=1); kat.append(('boyun', bo)); kat.append(('pantolon', pan))
# ---- yaz ----
js, kov = {'kemik': KEM, 'kol': {k: [x.tolist() for x in v] for k, v in uc.items()}, 'boyun': [JJ['neck01____head'].tolist(), JJ['neck03____head'].tolist(), JJ['head____head'].tolist()], 'parca': []}, b''
for ad, o in kat:
    me = o.data; me.calc_loop_triangles(); c, w = oku(o); c = zb(c); w /= np.maximum(w.sum(1, keepdims=True), 1e-6); no = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('normal', no); no = zb(no.reshape(-1, 3)); lv = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', lv); uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); an, ver, ix = {}, [], []
    for l in np.array([t.loops[:] for t in me.loop_triangles]).ravel():
        k = (lv[l], round(float(uv[l, 0]), 5), round(float(uv[l, 1]), 5))
        if k not in an: an[k] = len(ver); ver.append(l)
        ix.append(an[k])
    vi = lv[ver]; od = np.argsort(-w[vi], 1)[:, :4]; we = np.take_along_axis(w[vi], od, 1); we /= np.maximum(we.sum(1, keepdims=True), 1e-6)
    js['parca'].append({'ad': ad, 'n': len(vi), 'ucgen': len(ix) // 3, 'bas': len(kov)}); kov += c[vi].astype('<f4').tobytes() + no[vi].astype('<f4').tobytes() + uv[ver].astype('<f4').tobytes() + we.astype('<f4').tobytes() + od.astype('<u2').tobytes() + np.array(ix, '<u4').tobytes()
open(f'{OUT}/{AD.lower()}.bin', 'wb').write(kov); json.dump(js, open(f'{OUT}/{AD.lower()}.json', 'w')); 
if AD == 'Cayci': # insan kafası (çaycı ve arka masalar): yalnız arka planda görünür
    ks = [k for k, f in enumerate(F) if all(bs[mp[i]][1] > JJ['neck03____head'][1] - .03 and abs(bs[mp[i]][0]) < .14 for i in f)]; UVB, FT, g_ = [], [], None
    for l in open(MH + '/base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'vt': UVB.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g_ = p[1]
        elif p[0] == 'f' and g_ == 'body': FT.append([int(q.split('/')[1]) - 1 for q in p[1:]])
    ids = sorted({mp[i] for k in ks for i in F[k]}); q = {i: k for k, i in enumerate(ids)}; bk = nesne('bas', bz(bs[ids]), [[q[mp[i]] for i in F[k]] for k in ks], [UVB[t] for k in ks for t in FT[k]]); uygula(bk, 'SUBSURF', levels=1, uv_smooth='PRESERVE_BOUNDARIES'); me = bk.data; me.calc_loop_triangles(); po, no, uu = [], [], []
    for t in me.loop_triangles:
        for l in t.loops: v = me.vertices[me.loops[l].vertex_index]; po.append(v.co[:]); no.append(v.normal[:]); uu.append(me.uv_layers[0].data[l].uv[:])
    json.dump({'n': len(po), 'goz': [JJ['l-eye'].tolist() if 'l-eye' in JJ else [], JJ['eye.L____head'].tolist(), JJ['eye.R____head'].tolist()]}, open(f'{OUT}/bas.json', 'w')); open(f'{OUT}/bas.bin', 'wb').write(zb(np.array(po)).astype('<f4').tobytes() + zb(np.array(no)).astype('<f4').tobytes() + np.array(uu, '<f4').tobytes())
print('YAZILDI', AD, [(p['ad'], p['ucgen']) for p in js['parca']], len(kov) // 1024, 'KB')
