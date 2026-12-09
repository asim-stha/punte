# checks the print parts: closed meshes, bed size, overhangs, and that nothing collides
# when the head turns and tilts through its whole range
import itertools, sys
import os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
import trimesh
import manifold3d as mf

PIV = 143 + 22.8 - 5.9                 # tilt axis height (same as punte_print.scad)
BED = (220, 220, 250)                  # Ender 3 class printer
LIMIT = 0.05                           # mm^3 of overlap that counts as a collision

PRINT = ["body_tub", "back_panel", "lid", "shelf", "turntable", "head_bracket",
         "head_shell", "head_cover", "oled_clamp", "ear", "antenna"]
STATIC_PRINT = ["body_tub", "back_panel", "lid", "shelf"]
STATIC_COMP = ["speaker", "battery", "converter", "switch", "perfboard", "esp32", "amp",
               "capacitor", "uln2003", "esp32_cam", "pir", "dht11", "stepper"]
PAN = ["turntable", "servo", "shaft"]
TILT = ["head_bracket", "head_shell", "head_cover", "oled_clamp", "ear", "antenna",
        "oled", "mic", "ir_sensor", "hub", "horn"]

def load(path):
    m = trimesh.load(path, force="mesh")
    m.merge_vertices()
    return m

def to_mf(m):
    return mf.Manifold(mf.Mesh(vert_properties=np.asarray(m.vertices, np.float32),
                               tri_verts=np.asarray(m.faces, np.uint32)))

def overlap(a, b):
    if not a["box"].intersects_box(b["box"]):
        return 0.0
    return (a["mf"] ^ b["mf"]).volume()

class Box:
    def __init__(self, lo, hi): self.lo, self.hi = lo, hi
    def intersects_box(self, o): return bool(np.all(self.lo <= o.hi + 0.01) and np.all(o.lo <= self.hi + 0.01))

def item(name, mesh):
    return {"name": name, "mf": to_mf(mesh), "box": Box(*mesh.bounds)}

def posed(mesh, pan, tilt, tilts):
    m = mesh.copy()
    if tilts:
        m.apply_transform(trimesh.transformations.rotation_matrix(np.radians(-tilt), [1, 0, 0], [0, 0, PIV]))
    m.apply_transform(trimesh.transformations.rotation_matrix(np.radians(pan), [0, 0, 1], [0, 0, 0]))
    return m

ok = True
print("PRINT PARTS")
for p in PRINT:
    m = load(f"stl/{p}.stl")
    size = m.bounds[1] - m.bounds[0]
    fits = all(sorted(size)[i] <= sorted(BED)[i] for i in range(3))
    n = m.face_normals
    z0 = m.bounds[0][2]
    cz = m.triangles_center[:, 2]
    over = (n[:, 2] < -0.75) & (cz > z0 + 0.3)          # faces pointing down steeper than about 45 deg
    over_area = float(m.area_faces[over].sum())
    bodies = len(m.split(only_watertight=False))
    flag = "" if (m.is_watertight and fits and bodies == 1) else "  <-- PROBLEM"
    ok &= flag == ""
    print(f"  {p:13s} {size[0]:6.1f} x {size[1]:6.1f} x {size[2]:6.1f} mm  closed={m.is_watertight}  bodies={bodies}  "
          f"volume={m.volume/1000:6.1f} cm3  down-facing>45deg={over_area:6.1f} mm2{flag}")

meshes = {n: load(f"place/{n}.stl") for n in STATIC_PRINT + STATIC_COMP + PAN + TILT}
for n, m in meshes.items():
    if not m.is_watertight:
        print("  not closed (in place):", n); ok = False

static = [item(n, meshes[n]) for n in STATIC_PRINT + STATIC_COMP]

def report(title, pairs):
    global ok
    bad = [(a, b, v) for a, b, v in pairs if v > LIMIT]
    print(f"{title}: {len(pairs)} pairs checked, {len(bad)} collisions")
    for a, b, v in bad:
        print(f"    {a} x {b}: {v:.2f} mm3")
    ok &= not bad

pairs = []
for a, b in itertools.combinations(static, 2):
    pairs.append((a["name"], b["name"], overlap(a, b)))
report("STATIC (body, boards, motor)", pairs)

worst = {}
for pan_a in [-120, -90, -60, -30, 0, 30, 60, 90, 120]:
    for tilt_a in [-25, -12, 0, 12, 25]:
        pan_items = [item(n, posed(meshes[n], pan_a, tilt_a, False)) for n in PAN]
        tilt_items = [item(n, posed(meshes[n], pan_a, tilt_a, True)) for n in TILT]
        for a in pan_items + tilt_items:
            for b in static:
                v = overlap(a, b)
                k = (a["name"], b["name"])
                if v > worst.get(k, (0,))[0]: worst[k] = (v, pan_a, tilt_a)
        for a in tilt_items:
            for b in pan_items:
                v = overlap(a, b)
                k = (a["name"], b["name"])
                if v > worst.get(k, (0,))[0]: worst[k] = (v, pan_a, tilt_a)
        if pan_a == 0:
            for a, b in itertools.combinations(tilt_items + pan_items, 2):
                v = overlap(a, b)
                k = (a["name"], b["name"])
                if v > worst.get(k, (0,))[0]: worst[k] = (v, pan_a, tilt_a)
bad = {k: v for k, v in worst.items() if v[0] > LIMIT}
print(f"MOVING (pan -120..120, tilt -25..25): {len(bad)} collisions")
for (a, b), (v, pa, ta) in sorted(bad.items()):
    print(f"    {a} x {b}: {v:.2f} mm3 (pan {pa}, tilt {ta})")
ok &= not bad

print("ALL GOOD" if ok else "SOMETHING TO FIX")
sys.exit(0 if ok else 1)
