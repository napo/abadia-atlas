#!/usr/bin/env python3
"""Turn a shape-only GLB (e.g. from an image-to-3D tool) into a textured, game-sized GLB by projecting the character sheets onto it.

  python3 tools/glb_paint.py william /home/napo/Desktop/guglielmo-hunyuan.glb out.glb [triangles] [texture size] [voxel size]

1. Blender (headless, tools/blender_prepare.py) decimates the mesh and unwraps it (smart UV project).
2. Orthographic projection: the front, back and side views of tools/make_sprites.py (full resolution) are fitted to the mesh bounding box
   (the side view is mirrored for the other side) and packed side by side into one texture. Every triangle takes the view that sees it
   best (facing the view and not hidden by other parts: a depth buffer per view) and gets the projected UVs of that view, so the
   drawings are used as they are: no baking, no UV islands, faces stay sharp. Seams show where the chosen view changes.
3. Writes a glTF 2.0 binary: POSITION, NORMAL, TEXCOORD_0, indices and a JPEG base colour texture, Y up, facing +Z, as the visit expects.
Needs Blender, numpy, scipy, Pillow. Output quality is that of the projection: occluded or oblique areas are approximate.
"""
import io, json, struct, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parent))
import make_sprites as ms

root = Path(__file__).resolve().parent.parent

def views(who):
    """Full-resolution RGBA crops (front, side facing left, back)."""
    if who == 'william':
        f, s, b = ms.split(ms.cut(ms.ref / 'guglielmo-sheet.png'))
    else:
        f, s, b = (ms.cut(ms.ref / f'adso-{n}.png') for n in ('front', 'side', 'back'))
    out = []
    for v in (f, s, b):
        box = ms.bbox(v)
        out.append(np.asarray(v.crop(box)))
    return out

def read_obj(path):
    V, VT, VN, tris = [], [], [], []
    for line in open(path):
        if line.startswith('v '): V.append([float(x) for x in line.split()[1:4]])
        elif line.startswith('vt '): VT.append([float(x) for x in line.split()[1:3]])
        elif line.startswith('vn '): VN.append([float(x) for x in line.split()[1:4]])
        elif line.startswith('f '):
            c = [tuple(int(i) - 1 if i else -1 for i in (p.split('/') + ['', ''])[:3]) for p in line.split()[1:]]
            for i in range(1, len(c) - 1): tris.append((c[0], c[i], c[i + 1]))
    return np.array(V), np.array(VT), np.array(VN), tris

def raster_tris(P2, W, H):
    """Yield (triangle index, xs, ys, barycentric weights) for the pixels covered by each 2D triangle."""
    for t in range(len(P2)):
        a, b, c = P2[t]
        x0, x1 = int(max(0, np.floor(min(a[0], b[0], c[0])))), int(min(W - 1, np.ceil(max(a[0], b[0], c[0]))))
        y0, y1 = int(max(0, np.floor(min(a[1], b[1], c[1])))), int(min(H - 1, np.ceil(max(a[1], b[1], c[1]))))
        if x1 < x0 or y1 < y0: continue
        det = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(det) < 1e-12: continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        w1 = ((xs - a[0]) * (c[1] - a[1]) - (ys - a[1]) * (c[0] - a[0])) / det
        w2 = ((ys - a[1]) * (b[0] - a[0]) - (xs - a[0]) * (b[1] - a[1])) / det
        w0 = 1 - w1 - w2
        m = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
        if m.any(): yield t, xs[m].astype(int) , ys[m].astype(int), w0[m], w1[m], w2[m]

def main(who, src, dst, target=30000, size=2048, voxel=0.0):
    size = max(1024, size)
    tmp = Path(tempfile.mkdtemp()) / 'm.obj'
    r = subprocess.run(['blender', '--background', '--python', str(root / 'tools/blender_prepare.py'), '--', src, str(tmp), str(target), str(voxel)],
                       capture_output=True, text=True)
    if not tmp.exists(): sys.exit(r.stdout[-2000:] + r.stderr[-2000:])
    V, VT, VN, tris = read_obj(tmp)
    T = len(tris)
    vi = np.array([[c[0] for c in t] for t in tris]); ti = np.array([[c[1] for c in t] for t in tris]); ni = np.array([[c[2] for c in t] for t in tris])
    PV = V[vi]                                  # (T,3,3) positions, Z up
    UVc = VT[ti]                                # (T,3,2)
    NV = VN[ni] if len(VN) else None
    # --- orientation: Z is up; the figure is wider along one horizontal axis than deep along the other
    lo, hi = V.min(0), V.max(0)
    ext = hi - lo
    depth_axis = 0 if ext[0] < ext[1] else 1
    width_axis = 1 - depth_axis
    # --- which end of the depth axis is the front? compare the side silhouette with the side sprite both ways
    fv, sv, bv = views(who)
    side_mask = sv[..., 3] > 128
    sh, sw = side_mask.shape
    best = None
    for sign in (1, -1):
        d = sign * (V[:, depth_axis] - lo[depth_axis]) / ext[depth_axis] if sign == 1 else (hi[depth_axis] - V[:, depth_axis]) / ext[depth_axis]
        # d: 0 at the back .. 1 at the front. sprite faces left: u = 1 - d
        u = np.clip(((1 - d) * (sw - 1)).astype(int), 0, sw - 1)
        v = np.clip(((hi[2] - V[:, 2]) / ext[2] * (sh - 1)).astype(int), 0, sh - 1)
        occ = np.zeros((sh, sw), bool); occ[v, u] = True
        occ = ndimage.binary_closing(occ, iterations=6)
        iou = (occ & side_mask).sum() / max(1, (occ | side_mask).sum())
        if best is None or iou > best[0]: best = (iou, sign)
    sign = best[1]
    F = np.zeros(3); F[depth_axis] = sign
    Lv = np.cross([0, 0, 1], F)                  # the figure's left
    print('front axis', 'xyz'[depth_axis], sign, 'IoU', round(best[0], 3))
    fcoord = lambda P: (P @ F - (lo @ F if sign == 1 else hi @ F) * 1.0)  # unused helper kept simple below
    # normalised coordinates of a point: l (0..1 towards the figure's left), f (0 back .. 1 front), h (0 feet .. 1 head)
    lmin, lmax = (V @ Lv).min(), (V @ Lv).max(); fmin, fmax = (V @ F).min(), (V @ F).max()
    def coords(P):
        return (P @ Lv - lmin) / (lmax - lmin), (P @ F - fmin) / (fmax - fmin), (P[..., 2] - lo[2]) / ext[2]
    # --- the four views: image, direction towards the viewer, (u, v) of a point
    views4 = [
        ('front', fv, F,  lambda l, f, h: (l, 1 - h)),
        ('back',  bv, -F, lambda l, f, h: (1 - l, 1 - h)),
        ('left',  sv, Lv, lambda l, f, h: (1 - f, 1 - h)),
        ('right', sv[:, ::-1], -Lv, lambda l, f, h: (f, 1 - h)),
    ]
    # depth buffers (orthographic, viewer side = larger P . d)
    RES = 700
    buffers = []
    for name, img, d, uv in views4:
        l, f, h = coords(PV.reshape(-1, 3))
        u, v = uv(l, f, h)
        P2 = np.stack([u * RES, v * RES * 1.0], axis=1).reshape(T, 3, 2)
        z = (PV.reshape(-1, 3) @ d).reshape(T, 3)
        zb = np.full((RES, RES), -1e9)
        for t, xs, ys, w0, w1, w2 in raster_tris(P2, RES, RES):
            zz = w0 * z[t, 0] + w1 * z[t, 1] + w2 * z[t, 2]
            cur = zb[ys, xs]; zb[ys, xs] = np.maximum(cur, zz)
        buffers.append(zb)
    # --- every triangle takes the view that sees it best (facing the view and not hidden by other parts of the mesh)
    cen = PV.mean(axis=1)
    fn = np.cross(PV[:, 1] - PV[:, 0], PV[:, 2] - PV[:, 0]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
    l, f, h = coords(cen)
    score = np.zeros((T, 4)); facing = np.zeros((T, 4))
    for k, ((name, img, d, uv), zb) in enumerate(zip(views4, buffers)):
        u, v = uv(l, f, h)
        px = np.clip((u * RES).astype(int), 0, RES - 1); py = np.clip((v * RES).astype(int), 0, RES - 1)
        visible = (cen @ d) >= zb[py, px] - 0.015 * ext[2]
        facing[:, k] = np.clip(fn @ d, 0, None)
        score[:, k] = facing[:, k] ** 2 * visible
    choice = np.where(score.max(axis=1) > 1e-6, score.argmax(axis=1), facing.argmax(axis=1))
    print('views used', np.bincount(choice, minlength=4).tolist(), '(front, back, left, right)')
    # --- atlas: the four views side by side, transparent pixels filled from the nearest opaque ones (so a slightly misaligned
    # silhouette borrows edge colours instead of white), plus a margin
    CW, CH = size // 4, size // 2
    atlas = Image.new('RGB', (CW * 4, CH))
    for k, (name, img, d, uv) in enumerate(views4):
        rgb = img[..., :3].astype(np.float32); opaque = img[..., 3] > 128
        near = ndimage.distance_transform_edt(~opaque, return_distances=False, return_indices=True)
        rgb = rgb[near[0], near[1]]
        atlas.paste(Image.fromarray(rgb.astype(np.uint8), 'RGB').resize((CW, CH), Image.LANCZOS), (k * CW, 0))
    atlas.save(root / f'work/glb/{who}-texture.png')
    buf = io.BytesIO(); atlas.save(buf, 'JPEG', quality=90)
    # --- glTF: Y up, facing +Z, left side +X.  Smooth normals per position; a vertex is shared by the triangles of one view
    face_n = np.cross(PV[:, 1] - PV[:, 0], PV[:, 2] - PV[:, 0])            # area weighted
    vn = np.zeros_like(V)
    for j in range(3): np.add.at(vn, vi[:, j], face_n)
    vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-12)
    corner = {}
    pos, nor, uvs, idxs = [], [], [], []
    for k in range(T):
        c = int(choice[k])
        for j in range(3):
            key = (vi[k, j], c)
            if key not in corner:
                corner[key] = len(pos)
                p = V[vi[k, j]]; n = vn[vi[k, j]]
                lp, fp, hp = coords(p)
                u, v = views4[c][3](lp, fp, hp)
                pos.append([p @ Lv, p[2], p @ F]); nor.append([n @ Lv, n[2], n @ F]); uvs.append([(c + min(max(u, 0), 1)) / 4, min(max(v, 0), 1)])
            idxs.append(corner[key])
    pos = np.array(pos, np.float32); nor = np.array(nor, np.float32); uvs = np.array(uvs, np.float32); idxs = np.array(idxs, np.uint32)
    pos[:, 1] -= pos[:, 1].min(); pos[:, 0] -= (pos[:, 0].min() + pos[:, 0].max()) / 2; pos[:, 2] -= (pos[:, 2].min() + pos[:, 2].max()) / 2
    parts = [pos.tobytes(), nor.tobytes(), uvs.tobytes(), idxs.tobytes(), buf.getvalue()]
    views_, off = [], 0
    pad = lambda n: (4 - n % 4) % 4
    chunks = []
    for i, b in enumerate(parts):
        views_.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(b), **({'target': 34963 if i == 3 else 34962} if i < 4 else {})})
        chunks.append(b + b'\0' * pad(len(b))); off += len(b) + pad(len(b))
    j = {'asset': {'version': '2.0', 'generator': 'tools/glb_paint.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': who}],
         'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}],
         'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.9}, 'doubleSided': True}],
         'textures': [{'source': 0}], 'images': [{'bufferView': 4, 'mimeType': 'image/jpeg'}],
         'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(pos), 'type': 'VEC3', 'min': pos.min(0).tolist(), 'max': pos.max(0).tolist()},
                       {'bufferView': 1, 'componentType': 5126, 'count': len(pos), 'type': 'VEC3'},
                       {'bufferView': 2, 'componentType': 5126, 'count': len(pos), 'type': 'VEC2'},
                       {'bufferView': 3, 'componentType': 5125, 'count': len(idxs), 'type': 'SCALAR'}],
         'bufferViews': views_, 'buffers': [{'byteLength': off}]}
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * pad(len(js))
    binary = b''.join(chunks)
    out = struct.pack('<III', 0x46546c67, 2, 12 + 8 + len(js) + 8 + len(binary)) + struct.pack('<II', len(js), 0x4e4f534a) + js + struct.pack('<II', len(binary), 0x004e4942) + binary
    Path(dst).write_bytes(out)
    print('wrote', dst, len(out) // 1024, 'KiB', len(idxs) // 3, 'triangles', len(pos), 'vertices')

if __name__ == '__main__':
    a = sys.argv[1:]
    main(a[0], a[1], a[2], int(a[3]) if len(a) > 3 else 30000, int(a[4]) if len(a) > 4 else 2048, float(a[5]) if len(a) > 5 else 0.0)
