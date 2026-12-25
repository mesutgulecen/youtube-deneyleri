# MakeHuman (CC0) temel ağından rigli erkek eli çıkarır: alt bölme, ağırlık, yeni UV, renk + normal + pürüz haritası.
# Blender -b --factory-startup -P el_pisir.py -- <mh klasörü> <hedef klasörü> <deri.png> <çıktı klasörü>
import bpy, sys, json, math, struct
import numpy as np
MH, T, DERI, OUT = sys.argv[sys.argv.index('--') + 1:]
RES = 2048
V, UV, F, grp = [], [], [], None
for l in open(MH + '/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'vt': UV.append([float(x) for x in p[1:3]])
    elif p[0] == 'g': grp = p[1]
    elif p[0] == 'f' and grp == 'body': F.append([tuple(int(k) - 1 for k in q.split('/')[:2]) for q in p[1:]])
V = np.array(V)
for n, w in [('caucasian-male-old', .5), ('caucasian-male-young', .5), ('universal-male-young-maxmuscle-averageweight', .5), ('l-hand-fingers-diameter-incr', .45)]:
    for l in open(f'{T}/{n}.target'):
        if l.startswith('#') or not l.strip(): continue
        i, *d = l.split(); V[int(i)] += w * np.array([float(x) for x in d])
sk = json.load(open(MH + '/skel.mhskel')); J = {k: V[v].mean(0) for k, v in sk['joints'].items()}
nz = lambda v: v / np.linalg.norm(v)
# el ekseni: köken bilek, -z orta boğum, +y el sırtı; sol el aynalanır → sağ el (başparmak -x)
w = J['wrist.L____head']; kn = [J[f'finger{i}-1.L____head'] for i in (2, 3, 4, 5)]
zz = -nz((kn[0] + kn[1] + kn[2]) / 3 - w); xx = kn[3] - kn[0]; xx = nz(xx - zz * xx.dot(zz)); yy = -np.cross(zz, xx) # eksi: sol el aynalanıp sağ el olur
A = np.array([xx, yy, zz]); 
can = lambda p: (A @ (np.asarray(p) - w).T).T * 0.1
P = can(V); JJ = {k: can(v) for k, v in J.items()}
if P[np.argmin(np.linalg.norm(P - JJ['finger1-3.L____tail'], axis=1))][0] > 0: print('UYARI başparmak +x')
el_yonu = np.cross(xx, yy).dot(zz); print('el yönü', el_yonu, 'dirsek', JJ['lowerarm01.L____head'], 'basparmak', JJ['finger1-3.L____tail'])
kemik = ['kol', 'el'] + [f'p{f}{b}' for f in range(1, 6) for b in (1, 2, 3)]; esle = {'lowerarm01.L': 0, 'lowerarm02.L': 0, 'wrist.L': 1, **{f'metacarpal{i}.L': 1 for i in range(1, 5)}, **{f'finger{f}-{b}.L': 2 + (f - 1) * 3 + b - 1 for f in range(1, 6) for b in (1, 2, 3)}}
W = np.zeros((len(V), len(kemik))); ws = json.load(open(MH + '/weights.mhw'))['weights']
for k, i in esle.items():
    for v, x in ws.get(k, []): W[v, i] += x
kd = nz(JJ['lowerarm01.L____head'])
keep = [f for f in F if all(P[i].dot(kd) < 0.075 and np.linalg.norm(P[i]) < 0.3 and W[i].sum() > .2 for i, _ in f)]
ids = sorted({i for f in keep for i, _ in f}); mp = {i: k for k, i in enumerate(ids)}
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
me = bpy.data.meshes.new('el'); S = 10.0 # Blender içinde desimetre: küçük ağda duyarlık
me.from_pydata([(P[i] * S).tolist() for i in ids], [], [[mp[i] for i, _ in f] for f in keep]); u0 = me.uv_layers.new(name='mh'); k = 0
for f in keep:
    for _, t in f: u0.data[k].uv = UV[t]; k += 1
o = bpy.data.objects.new('el', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
for i, n in enumerate(kemik):
    g = o.vertex_groups.new(name=n)
    for v in ids:
        if W[v, i] > 0: g.add([mp[v]], W[v, i] / W[v].sum(), 'REPLACE')
m = o.modifiers.new('s', 'SUBSURF'); m.levels = 2; m.uv_smooth = 'PRESERVE_BOUNDARIES'; bpy.ops.object.modifier_apply(modifier='s'); me = o.data
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
# ---- geometri ayrıntısı: kirişler, boğum çıkıntısı ----
n = len(me.vertices); co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3) / S; no = np.empty(n * 3); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3)
g = lambda x, s: np.exp(-(x / s) ** 2)
def seg(p, a, b): # nokta → doğru parçası: oran, uzaklık vektörü
    d = b - a; L = np.linalg.norm(d); t = (p - a) @ d / (L * L); q = a + np.clip(t, 0, 1)[:, None] * d; return t, p - q, L
dp = np.zeros(n)
for f in (2, 3, 4, 5):
    a, b = np.array([JJ[f'finger{f}-1.L____head'][0] * .25, 0, -.012]), JJ[f'finger{f}-1.L____head']; t, r, L = seg(co, a, b); sirt = np.clip(no[:, 1], 0, 1)
    dp += 0.0011 * g(r[:, 0], .0026) * sirt * np.clip(t * 3, 0, 1) * np.clip((1.05 - t) * 4, 0, 1)
    dp -= 0.0006 * g(np.abs(r[:, 0]) - .0075, .004) * sirt * np.clip(t * 2, 0, 1) * np.clip((.95 - t) * 4, 0, 1)
    dp += 0.0012 * g(np.linalg.norm(co - b - np.array([0, .008, 0]), axis=1), .0085) * sirt
    for b2 in (2, 3): dp += (0.0009 if b2 == 2 else .0004) * g(np.linalg.norm(co - JJ[f'finger{f}-{b2}.L____head'], axis=1), .011) * np.clip(no[:, 1] + .3, 0, 1)
co += no * dp[:, None]; me.vertices.foreach_set('co', (co * S).ravel()); me.update(); me.shade_smooth()
# ---- UV ve pişirme ----
u1 = me.uv_layers.new(name='yeni'); me.uv_layers.active = u1
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=.006, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
# ---- ağ verisi (pişirmeden önce okunur) ----
me.calc_loop_triangles(); L = np.array([l.loops[:] for l in me.loop_triangles]).ravel(); lv = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', lv); uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers['yeni'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
no = np.empty(n * 3); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3); WW = np.zeros((n, len(kemik)))
for v in me.vertices:
    for q in v.groups: WW[v.index, q.group] = q.weight
an = {}; ix = []; ver = []
for l in L:
    k = (lv[l], round(uv[l, 0], 5), round(uv[l, 1], 5))
    if k not in an: an[k] = len(ver); ver.append((lv[l], uv[l]))
    ix.append(an[k])
vi = np.array([a for a, _ in ver]); uu = np.array([b for _, b in ver]); ord_ = np.argsort(-WW[vi], 1)[:, :4]; we = np.take_along_axis(WW[vi], ord_, 1); we /= we.sum(1, keepdims=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.device = 'CPU'; sc.render.bake.margin = 12
mat = bpy.data.materials.new('m'); mat.use_nodes = True; nt = mat.node_tree; me.materials.clear(); me.materials.append(mat); nt.nodes.clear()
out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(em.outputs[0], out.inputs[0]); hedef = nt.nodes.new('ShaderNodeTexImage')
geo = nt.nodes.new('ShaderNodeNewGeometry'); src = nt.nodes.new('ShaderNodeTexImage'); src.image = bpy.data.images.load(DERI); 
_w, _h = src.image.size; _a = np.empty(_w * _h * 4, np.float32); src.image.pixels.foreach_get(_a); _a = _a.reshape(_h, _w, 4); _b = _a[..., :3].copy()
def kutu(x, r): # hareketli ortalama
    for e in (0, 1):
        c = np.cumsum(np.concatenate([np.repeat(x.take([0], e), r + 1, e), x, np.repeat(x.take([-1], e), r, e)], e), e, dtype=np.float64); n_ = x.shape[e]; x = (c.take(range(2 * r + 1, 2 * r + 1 + n_), e) - c.take(range(0, n_), e)) / (2 * r + 1)
    return x
for _ in range(2): _b = kutu(_b, 22)
hp = bpy.data.images.new('hp', _w, _h, float_buffer=True); hp.colorspace_settings.name = 'Non-Color'; _a[..., :3] = np.clip(_a[..., :3] / np.maximum(_b, .05), .7, 1.25) * .5; hp.pixels.foreach_set(_a.ravel()); src.image = hp # yalnız ayrıntı: adalar arası ton farkı atılır
src.interpolation = 'Cubic'; uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'mh'; nt.links.new(uvn.outputs[0], src.inputs[0])
def pisir(ad, cikis):
    im = bpy.data.images.new(ad, RES, RES, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; hedef.image = im; nt.nodes.active = hedef; nt.links.new(cikis, em.inputs[0]); bpy.ops.object.bake(type='EMIT'); a = np.empty(RES * RES * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(RES, RES, 4)
pos = pisir('pos', geo.outputs['Position']); nrm = pisir('nrm', geo.outputs['Normal']); renk = pisir('renk', src.outputs[0]); dolu = pos[..., 3] > 0; print('dolu', dolu.mean(), 'renk min/max', renk[dolu][:, :3].min(0), renk[dolu][:, :3].max(0))
Q = pos[dolu][:, :3].astype(np.float64) / S; NN = nrm[dolu][:, :3].astype(np.float64); C = renk[dolu][:, :3].astype(np.float64)
rng = np.random.default_rng(7)
def worley(p, h): # F2-F1
    q = p / h; c = np.floor(q).astype(np.int64); f1 = np.full(len(q), 9.); f2 = f1.copy()
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                k = c + [dx, dy, dz]; s = (k[:, 0] * 73856093) ^ (k[:, 1] * 19349663) ^ (k[:, 2] * 83492791); r = np.stack([((s * m) % 1000003) / 1000003 for m in (12347, 54629, 90917)], 1); d = np.linalg.norm(k + r - q, axis=1); f2 = np.where(d < f1, f1, np.minimum(f2, d)); f1 = np.minimum(f1, d)
    return f2 - f1
def gurultu(p, h): return sum(np.sin(p @ (rng.normal(size=3) / h) + rng.uniform(0, 6.3)) for _ in range(9)) / 4.2
H = np.zeros(len(Q)); col = np.ones((len(Q), 3)); puruz = np.full(len(Q), .56); eny = np.full(len(Q), 9.); tirnak = np.zeros(len(Q))
kiv = gurultu(Q, .0035) * .0005; lin = []
sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
sirtY = lambda f: nz(np.array({1: [-.62, .55, -.1], 2: [-.12, 1, 0], 3: [0, 1, 0], 4: [.08, 1, 0], 5: [.18, 1, 0]}[f]))
T3 = {}
for f in range(1, 6):
    jt = [JJ[f'finger{f}-{b}.L____head'] for b in (1, 2, 3)] + [JJ[f'finger{f}-3.L____tail']]
    dd = [nz(jt[i + 1] - jt[i]) for i in range(3)]
    # tırnak yüzünün yönü ağın kendisinden: uç kemik çevresinde normali en sık görülen sırt yönü
    for b in (1, 2, 3):
        a, c = jt[b - 1], jt[b]; t, r, L = seg(Q, a, c); yakin = np.linalg.norm(r, axis=1); d = dd[b - 1]
        up = sirtY(f); up = nz(up - d * up.dot(d)); yan = np.cross(d, up); srt = NN @ up; uz = (Q - a) @ d; bolge = (yakin < .0145) & (uz > -.012) & (uz < L + .006)
        # yakın kemiğin çevresi: komşu parmağı dışla
        if b > 1 or f == 1:
            yay = uz + kiv + .0012 * (NN @ yan) ** 2
            if not (f == 1 and b == 1):
                buyuk = b == 2 or (f == 1 and b == 3); D = .00030 if buyuk else .00017
                for k_, of in enumerate((-.0052, -.0034, -.0017, -.0002, .0014, .0030, .0047)): H -= bolge * D * (.6 + .4 * math.sin(k_ * 2.3 + f)) * g(yay - of, .00030) * np.clip(srt * 1.6 - .25, 0, 1) * (1 if buyuk else g(of, .0032))
                H += bolge * .00022 * g(uz, .0065) * np.clip(srt, 0, 1); col -= (bolge * g(uz, .0075) * np.clip(srt, 0, 1))[:, None] * np.array([.01, .065, .07]) * (1.2 if buyuk else .8)
            for of in ((-.0009, .0011) if b == 2 else (0,)): H -= bolge * .00034 * g(uz - of + kiv, .00036) * np.clip(-srt * 1.6 - .1, 0, 1); 
            col -= (bolge * g(uz, .0014) * np.clip(-srt * 1.5, 0, 1))[:, None] * np.array([.03, .08, .08])
        if b == 3:
            bas_ = (Q - c) @ d; ln = (Q - a) @ yan; yar = {1: .0076, 2: .0060, 3: .0063, 4: .0059, 5: .0050}[f]; dip = L * (.40 if f > 1 else .44); uzn = uz - dip; boy = L * 1.02 - dip
            m_ = (yakin < .016) & (srt > .12) & (uz > dip - .003)
            ku = np.sqrt(np.clip(1 - np.clip((.0040 - uzn) / .0040, 0, 1) ** 2, 0, 1)); kenar = np.minimum(np.minimum(uzn, 1), yar * np.maximum(ku, 0.02) - np.abs(ln)); T3[f] = (m_, kenar, uzn, boy, ln, yar)
        col -= (bolge * (b == 3) * sm(uz / L, .35, 1.0))[:, None] * np.array([.0, .055, .05])
# mikro doku ve damar
w1 = worley(Q + kiv[:, None] * .4, .00105); w2 = worley(Q * [1, 1, .75] + .01, .0024); sirtm = np.clip(NN[:, 1] * 1.4 + .5, 0.25, 1)
H += (np.minimum(w1, .35) / .35 - 1) * .000042 * sirtm + (np.minimum(w2, .25) / .25 - 1) * .000060 * sirtm + gurultu(Q, .0016) * .000012
damar = [[(.012, -.004), (.010, -.028), (.016, -.052), (.0145, -.078)], [(.010, -.028), (-.002, -.046), (-.0035, -.074)], [(-.014, -.010), (-.012, -.034), (-.002, -.046)], [(-.012, -.034), (-.022, -.056), (-.020, -.078)], [(.016, -.052), (.027, -.066)], [(.012, -.004), (.004, .02), (.006, .06)], [(-.014, -.010), (-.012, .02), (-.016, .06)]]
dm = np.zeros(len(Q))
for y in damar:
    y = np.array(y); ts = np.linspace(0, len(y) - 1, 40); yy_ = np.stack([np.interp(ts, range(len(y)), y[:, k]) for k in (0, 1)], 1); yy_[:, 0] += .0011 * np.sin(yy_[:, 1] * 420)
    for a, b in zip(yy_[:-1], yy_[1:]):
        d = b - a; q = Q[:, [0, 2]] - a; t = np.clip(q @ d / (d @ d), 0, 1); dm = np.maximum(dm, g(np.linalg.norm(q - t[:, None] * d, axis=1), .0014))
dm *= np.clip(NN[:, 1] * 2 - .7, 0, 1); H += dm * .00038; col += dm[:, None] * np.array([-.045, -.022, -.002])
# fotoğraf rengi: ortalamaya bölünmüş, ayrıntısı yükseklik olarak da kullanılır
fc = np.clip(C / .5, .75, 1.2); H += np.clip(fc.mean(1) - 1, -.12, .10) * .0008 * (1 - np.clip(dm, 0, 1))
col *= np.clip(1 + (fc - 1) * 1.25, .55, 1.25); ben = gurultu(Q, .0075); col *= (1 + ben[:, None] * np.array([.012, .024, .022]))
avuc = np.clip(-NN[:, 1] * 1.5 - .2, 0, 1) * (Q[:, 2] > -.2); col = col * (1 - avuc[:, None]) + avuc[:, None] * col * np.array([1.06, 1.0, .98])
for f, (m_, ken, uzn, boy, ln, yar) in T3.items():
    ic = m_ * sm(ken, -.00015, .00025); H = H * (1 - ic) + ic * .00012 - m_ * .00042 * g(ken + .0002, .00033); 
    serbest = sm(uzn, boy - .0022, boy - .0014); ay = g(np.hypot(ln / (yar * .62), (uzn - .0002) / .0030), 1.0) * (1 if f in (1, 2, 3) else .4)
    tr = np.array([1.16, 1.02, 1.02]) * (1 - .55 * serbest[:, None]) + .55 * serbest[:, None] * np.array([1.2, 1.25, 1.25]); tr = tr + .35 * ay[:, None] * (np.array([1.22, 1.17, 1.18]) - tr); H += ic * .000012 * np.sin(ln * 9000)
    col = col * (1 - ic[:, None]) + ic[:, None] * tr; col -= (m_ * .13 * g(ken + .0003, .0005))[:, None] * np.array([.6, 1, 1]); puruz = puruz * (1 - ic) + ic * .24; tirnak = np.maximum(tirnak, ic)
puruz += (1 - np.minimum(w1, .3) / .3) * .06 * (1 - tirnak); puruz -= .05 * avuc
def harita(v, ilk): a = np.full((RES, RES) + v.shape[1:], ilk, np.float64); a[dolu] = v; return a
Hm = harita(H, 0.0); PM = np.zeros((RES, RES, 3)); PM[dolu] = Q; gec = dolu & np.roll(dolu, 1, 0) & np.roll(dolu, -1, 0) & np.roll(dolu, 1, 1) & np.roll(dolu, -1, 1)
fark = lambda a, e: (np.roll(a, -1, e) - np.roll(a, 1, e)) / 2
du, dv = np.linalg.norm(fark(PM, 1), axis=2) + 1e-7, np.linalg.norm(fark(PM, 0), axis=2) + 1e-7; nx, ny = np.where(gec, -fark(Hm, 1) / du, 0), np.where(gec, -fark(Hm, 0) / dv, 0); nx, ny = np.clip(nx, -1.2, 1.2), np.clip(ny, -1.2, 1.2); nl = np.sqrt(nx * nx + ny * ny + 1)
print('eğim p99', np.percentile(np.abs(nx[gec]), 99), 'texel mm', np.median(du[gec]) * 1000)
def yaz(ad, a, q=92):
    im = bpy.data.images.new(ad, RES, RES, alpha=False); im.colorspace_settings.name = 'Non-Color'; b = np.ones((RES, RES, 4), np.float32); b[..., :3] = np.clip(a, 0, 1); im.pixels.foreach_set(b.ravel()); im.filepath_raw = f'{OUT}/{ad}.jpg'; im.file_format = 'JPEG'; sc.render.image_settings.quality = q; im.save(quality=q)
yaz('el_renk', harita(np.clip(col * .80, 0, 1), .8)); yaz('el_normal', np.stack([nx / nl, ny / nl, 1 / nl], 2) * .5 + .5, 95); yaz('el_puruz', np.repeat(harita(puruz, .56)[..., None], 3, 2))
with open(f'{OUT}/el.bin', 'wb') as f:
    f.write(co[vi].astype('<f4').tobytes()); f.write(no[vi].astype('<f4').tobytes()); f.write(uu.astype('<f4').tobytes()); f.write(we.astype('<f4').tobytes()); f.write(ord_.astype('<u2').tobytes()); f.write(np.array(ix, '<u4').tobytes())
json.dump({'n': len(vi), 'ucgen': len(ix) // 3, 'kemik': kemik, 'dirsek': kd.tolist(), 'eklem': {f'p{f}': [JJ[f'finger{f}-{b}.L____head'].tolist() for b in (1, 2, 3)] + [JJ[f'finger{f}-3.L____tail'].tolist()] for f in range(1, 6)}}, open(f'{OUT}/el.json', 'w'))
print('YAZILDI', len(vi), 'köşe', len(ix) // 3, 'üçgen'); print(json.dumps({f: [np.round(x, 4).tolist() for x in [JJ[f'finger{f}-{b}.L____head'] for b in (1, 2, 3)] + [JJ[f'finger{f}-3.L____tail']]] for f in range(1, 6)}))
