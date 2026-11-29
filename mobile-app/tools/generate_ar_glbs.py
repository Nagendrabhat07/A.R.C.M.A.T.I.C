"""Generate compact, texture-free GLB meshes for the AR scene.

The exported files are indexed glTF meshes with computed normals and shared
material definitions. This script uses only Python's standard library.
"""
from __future__ import annotations

import json
import math
import pathlib
import struct

ROOT = pathlib.Path(__file__).resolve().parents[1] / "assets" / "models"
ROOT.mkdir(parents=True, exist_ok=True)

MATERIALS = [
    {"name": "Obsidian", "pbrMetallicRoughness": {"baseColorFactor": [0.012, 0.035, 0.055, 1], "metallicFactor": 0.72, "roughnessFactor": 0.3}},
    {"name": "Titanium", "pbrMetallicRoughness": {"baseColorFactor": [0.08, 0.21, 0.28, 1], "metallicFactor": 0.68, "roughnessFactor": 0.26}},
    {"name": "Cyan Energy", "pbrMetallicRoughness": {"baseColorFactor": [0.12, 0.85, 0.95, 1], "metallicFactor": 0.15, "roughnessFactor": 0.22}, "emissiveFactor": [0.08, 0.72, 0.9]},
    {"name": "Amber Energy", "pbrMetallicRoughness": {"baseColorFactor": [1, 0.54, 0.08, 1], "metallicFactor": 0.12, "roughnessFactor": 0.25}, "emissiveFactor": [0.85, 0.32, 0.02]},
    {"name": "Crimson Energy", "pbrMetallicRoughness": {"baseColorFactor": [0.95, 0.08, 0.18, 1], "metallicFactor": 0.12, "roughnessFactor": 0.25}, "emissiveFactor": [0.8, 0.025, 0.08]},
    {"name": "Hologram Glass", "alphaMode": "BLEND", "doubleSided": True, "pbrMetallicRoughness": {"baseColorFactor": [0.18, 0.75, 0.87, 0.2], "metallicFactor": 0.05, "roughnessFactor": 0.18}},
    {"name": "Dark Glass", "alphaMode": "BLEND", "doubleSided": True, "pbrMetallicRoughness": {"baseColorFactor": [0.035, 0.11, 0.16, 0.55], "metallicFactor": 0.3, "roughnessFactor": 0.28}},
]


def vadd(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def vsub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def vmul(a, s): return (a[0] * s, a[1] * s, a[2] * s)
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def norm(a):
    length = math.sqrt(dot(a, a)) or 1
    return (a[0] / length, a[1] / length, a[2] / length)


class Mesh:
    def __init__(self):
        self.groups = {i: ([], [], []) for i in range(len(MATERIALS))}

    def tri(self, a, b, c, material, normals=None):
        positions, vertex_normals, indices = self.groups[material]
        face_normal = norm(cross(vsub(b, a), vsub(c, a)))
        start = len(positions) // 3
        for i, point in enumerate((a, b, c)):
            normal = normals[i] if normals else face_normal
            positions.extend(point)
            vertex_normals.extend(normal)
        indices.extend((start, start + 1, start + 2))

    def quad(self, a, b, c, d, material, normals=None):
        self.tri(a, b, c, material, normals[:3] if normals else None)
        self.tri(a, c, d, material, [normals[i] for i in (0, 2, 3)] if normals else None)

    def sphere(self, center, radii, material, segments=20, rings=12, face_material=None):
        grid = []
        for y in range(rings + 1):
            lat = -math.pi / 2 + math.pi * y / rings
            row = []
            for x in range(segments):
                lon = 2 * math.pi * x / segments
                unit = (math.cos(lat) * math.cos(lon), math.sin(lat), math.cos(lat) * math.sin(lon))
                p = (center[0] + unit[0] * radii[0], center[1] + unit[1] * radii[1], center[2] + unit[2] * radii[2])
                n = norm((unit[0] / radii[0], unit[1] / radii[1], unit[2] / radii[2]))
                row.append((p, n))
            grid.append(row)
        for y in range(rings):
            for x in range(segments):
                a, b = grid[y][x], grid[y][(x + 1) % segments]
                c, d = grid[y + 1][(x + 1) % segments], grid[y + 1][x]
                mat = face_material(y, x) if face_material else material
                self.quad(a[0], d[0], c[0], b[0], mat, [a[1], d[1], c[1], b[1]])

    def cylinder(self, a, b, radius, material, sides=8):
        axis = norm(vsub(b, a))
        basis = norm(cross(axis, (0, 1, 0) if abs(axis[1]) < 0.9 else (1, 0, 0)))
        other = norm(cross(axis, basis))
        rings = []
        for center in (a, b):
            row = []
            for i in range(sides):
                angle = 2 * math.pi * i / sides
                radial = norm(vadd(vmul(basis, math.cos(angle)), vmul(other, math.sin(angle))))
                row.append((vadd(center, vmul(radial, radius)), radial))
            rings.append(row)
        for i in range(sides):
            j = (i + 1) % sides
            self.quad(rings[0][i][0], rings[0][j][0], rings[1][j][0], rings[1][i][0], material,
                      [rings[0][i][1], rings[0][j][1], rings[1][j][1], rings[1][i][1]])
        for i in range(sides):
            j = (i + 1) % sides
            self.tri(a, rings[0][j][0], rings[0][i][0], material, [vmul(axis, -1)] * 3)
            self.tri(b, rings[1][i][0], rings[1][j][0], material, [axis] * 3)

    def tube(self, points, radius, material, sides=5, closed=False):
        count = len(points) if closed else len(points) - 1
        for i in range(count):
            self.cylinder(points[i], points[(i + 1) % len(points)], radius, material, sides)

    def torus(self, major, minor, material, around=40, sides=6, rotation=(0, 0, 0), center=(0, 0, 0)):
        rx, ry, rz = [math.radians(v) for v in rotation]
        def rotate(p, translate=True):
            x, y, z = p
            y, z = y * math.cos(rx) - z * math.sin(rx), y * math.sin(rx) + z * math.cos(rx)
            x, z = x * math.cos(ry) + z * math.sin(ry), -x * math.sin(ry) + z * math.cos(ry)
            x, y = x * math.cos(rz) - y * math.sin(rz), x * math.sin(rz) + y * math.cos(rz)
            result = (x, y, z)
            return vadd(center, result) if translate else result
        grid = []
        for i in range(around):
            u = 2 * math.pi * i / around
            row = []
            for j in range(sides):
                w = 2 * math.pi * j / sides
                local = ((major + minor * math.cos(w)) * math.cos(u), (major + minor * math.cos(w)) * math.sin(u), minor * math.sin(w))
                normal = (math.cos(w) * math.cos(u), math.cos(w) * math.sin(u), math.sin(w))
                row.append((rotate(local), norm(rotate(normal, translate=False))))
            grid.append(row)
        for i in range(around):
            for j in range(sides):
                a, b = grid[i][j], grid[(i + 1) % around][j]
                c, d = grid[(i + 1) % around][(j + 1) % sides], grid[i][(j + 1) % sides]
                self.quad(a[0], b[0], c[0], d[0], material, [a[1], b[1], c[1], d[1]])

    def box(self, center, size, material):
        x, y, z = (s / 2 for s in size)
        cx, cy, cz = center
        v = [(cx + sx * x, cy + sy * y, cz + sz * z) for sx, sy, sz in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
        for indices, n in [((0,3,2,1),(0,0,-1)),((4,5,6,7),(0,0,1)),((0,1,5,4),(0,-1,0)),((3,7,6,2),(0,1,0)),((0,4,7,3),(-1,0,0)),((1,2,6,5),(1,0,0))]:
            self.quad(*(v[i] for i in indices), material, [n] * 4)

    def ico(self, radius, material, subdivisions=2, panels=False):
        phi = (1 + math.sqrt(5)) / 2
        vertices = [norm(v) for v in [(-1,phi,0),(1,phi,0),(-1,-phi,0),(1,-phi,0),(0,-1,phi),(0,1,phi),(0,-1,-phi),(0,1,-phi),(phi,0,-1),(phi,0,1),(-phi,0,-1),(-phi,0,1)]]
        faces = [(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]
        for _ in range(subdivisions):
            cache = {}
            def mid(a, b):
                key = tuple(sorted((a, b)))
                if key not in cache:
                    cache[key] = len(vertices)
                    vertices.append(norm(vadd(vertices[a], vertices[b])))
                return cache[key]
            refined = []
            for a, b, c in faces:
                ab, bc, ca = mid(a,b), mid(b,c), mid(c,a)
                refined.extend(((a,ab,ca),(b,bc,ab),(c,ca,bc),(ab,bc,ca)))
            faces = refined
        edges = set()
        for a, b, c in faces:
            tri = [vmul(vertices[i], radius) for i in (a,b,c)]
            if panels:
                center = vmul(vadd(vadd(tri[0], tri[1]), tri[2]), 1 / 3)
                small = [vadd(center, vmul(vsub(p, center), 0.88)) for p in tri]
                self.tri(*small, material)
            else:
                self.tri(*tri, material, [vertices[a], vertices[b], vertices[c]])
            edges.update(tuple(sorted(pair)) for pair in ((a,b),(b,c),(c,a)))
        for a, b in edges:
            self.cylinder(vmul(vertices[a], radius), vmul(vertices[b], radius), radius * 0.006, 2 if material == 2 else material, sides=4)
        return vertices, faces


def write_glb(path, mesh):
    blob = bytearray()
    views, accessors, primitives = [], [], []
    for material, (positions, normals, indices) in mesh.groups.items():
        if not indices:
            continue
        while len(blob) % 4: blob.append(0)
        pos_offset = len(blob)
        blob.extend(struct.pack(f"<{len(positions)}f", *positions))
        views.append({"buffer": 0, "byteOffset": pos_offset, "byteLength": len(blob) - pos_offset, "target": 34962})
        pos_view = len(views) - 1
        xs, ys, zs = positions[0::3], positions[1::3], positions[2::3]
        accessors.append({"bufferView": pos_view, "componentType": 5126, "count": len(positions) // 3, "type": "VEC3", "min": [min(xs), min(ys), min(zs)], "max": [max(xs), max(ys), max(zs)]})
        pos_accessor = len(accessors) - 1
        while len(blob) % 4: blob.append(0)
        nor_offset = len(blob)
        blob.extend(struct.pack(f"<{len(normals)}f", *normals))
        views.append({"buffer": 0, "byteOffset": nor_offset, "byteLength": len(blob) - nor_offset, "target": 34962})
        nor_view = len(views) - 1
        accessors.append({"bufferView": nor_view, "componentType": 5126, "count": len(normals) // 3, "type": "VEC3"})
        nor_accessor = len(accessors) - 1
        while len(blob) % 4: blob.append(0)
        idx_offset = len(blob)
        blob.extend(struct.pack(f"<{len(indices)}H", *indices))
        views.append({"buffer": 0, "byteOffset": idx_offset, "byteLength": len(blob) - idx_offset, "target": 34963})
        idx_view = len(views) - 1
        accessors.append({"bufferView": idx_view, "componentType": 5123, "count": len(indices), "type": "SCALAR", "min": [min(indices)], "max": [max(indices)]})
        idx_accessor = len(accessors) - 1
        primitives.append({"attributes": {"POSITION": pos_accessor, "NORMAL": nor_accessor}, "indices": idx_accessor, "material": material, "mode": 4})
    gltf = {"asset": {"version": "2.0", "generator": "ARCMATIC mobile mesh pipeline"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}], "meshes": [{"name": path.stem, "primitives": primitives}], "materials": MATERIALS, "buffers": [{"byteLength": len(blob)}], "bufferViews": views, "accessors": accessors}
    js = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    js += b" " * ((4 - len(js) % 4) % 4)
    blob.extend(b"\0" * ((4 - len(blob) % 4) % 4))
    total = 12 + 8 + len(js) + 8 + len(blob)
    path.write_bytes(struct.pack("<III", 0x46546C67, 2, total) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(blob), b"BIN\0") + blob)
    tri_count = sum(len(group[2]) // 3 for group in mesh.groups.values())
    print(f"{path.name}: {tri_count} triangles, {path.stat().st_size // 1024} KiB")


def build_sphere(kind):
    mesh = Mesh()
    color = {"healthy": 2, "suspicious": 3, "threat": 4}[kind]
    if kind == "threat":
        mesh.sphere((0,0,0), (0.72,0.72,0.72), 6, segments=24, rings=14)
        mesh.ico(0.88, color, subdivisions=1, panels=True)
        # Broken radial fault lines cut across the faceted shell.
        for path in [[(-.25,.78,.22),(-.12,.9,.08),(.04,.79,-.14),(.16,.87,-.3)],[(.34,.7,.28),(.18,.86,.12),(.24,.77,-.08),(.38,.68,-.18)]]:
            mesh.tube(path, .012, color, sides=4)
    else:
        mesh.sphere((0,0,0), (0.76,0.76,0.76), 5, segments=24, rings=16)
        vertices, faces = mesh.ico(0.89, color, subdivisions=1)
        if kind == "healthy":
            # A fine inner geodesic strut network and a sparse internal meridian cage.
            mesh.ico(0.57, color, subdivisions=1)
            for i in range(8):
                a = 2 * math.pi * i / 8
                points = [(0.42*math.cos(a), y, 0.42*math.sin(a)) for y in [i/12 for i in range(13)]]
                mesh.tube(points, .004, color, sides=4)
        else:
            for y in (-.28, 0, .28):
                mesh.torus(.71, .018, color, around=36, sides=5, rotation=(y*80, 8, 0), center=(0,y*.08,0))
            mesh.ico(.52, color, subdivisions=1)
    return mesh


def build_ring():
    mesh = Mesh()
    mesh.torus(1.02, .014, 2, around=48, sides=6)
    return mesh


def build_server():
    mesh = Mesh()
    # One authored three-bay rack enclosure with recessed face plates and vents.
    mesh.box((0,0,0), (.76,1.05,.42), 0)
    for y in (-.34, 0, .34):
        mesh.box((0,y,.216), (.64,.29,.025), 1)
        mesh.box((-.015,y,.234), (.43,.19,.012), 6)
        for line in range(4): mesh.box((-.07,y-.065+line*.04,.245), (.26,.008,.006), 1)
        for led in range(3): mesh.sphere((.235,y-.06+led*.06,.25), (.018,.018,.008), 2 if led == 0 else 1, segments=8, rings=6)
    for x in (-.33,.33):
        for y in (-.48,.48): mesh.box((x,y,.22), (.035,.035,.03), 2)
    mesh.box((0,.565,0), (.82,.035,.47), 2)
    return mesh


def build_gateway():
    mesh = Mesh()
    # Deep octagonal portal frame, recessed aperture and a glass-like access plane.
    mesh.box((-.31,0,0), (.12,.82,.25), 0)
    mesh.box((.31,0,0), (.12,.82,.25), 0)
    mesh.box((0,.35,0), (.65,.12,.25), 0)
    mesh.box((0,-.35,0), (.65,.12,.25), 0)
    mesh.box((0,0,-.03), (.48,.56,.025), 6)
    for x in (-.23,.23): mesh.box((x,0,.14), (.016,.54,.018), 2)
    for y in (-.25,.25): mesh.box((0,y,.14), (.48,.016,.018), 2)
    mesh.ico(.1, 2, subdivisions=1)
    for y in (-.23,0,.23): mesh.sphere((0,y,.17), (.025,.025,.012), 3, segments=8, rings=6)
    return mesh


def build_database():
    mesh = Mesh()
    for y in (-.26,0,.26):
        # Stacked metal canisters, extruded along Y with a visible central data window.
        mesh.cylinder((0,y-.13,0),(0,y+.13,0),.32,0,sides=24)
        mesh.cylinder((0,y-.105,.01),(0,y+.105,.01),.29,6,sides=24)
        mesh.torus(.3,.018,2,around=32,sides=6,rotation=(90,0,0),center=(0,y+.13,0))
    mesh.sphere((0,.39,0),(.1,.04,.1),2,segments=12,rings=8)
    return mesh


def build_ml():
    mesh = Mesh()
    # Beveled compute module with a faceted accelerator core and circuit traces.
    mesh.box((0,0,0),(.62,.62,.3),0)
    mesh.box((0,0,.16),(.5,.5,.045),1)
    mesh.ico(.21,2,subdivisions=1)
    for i in range(8):
        a = 2*math.pi*i/8
        p0=(.2*math.cos(a),.2*math.sin(a),.19)
        p1=(.37*math.cos(a),.37*math.sin(a),.19)
        mesh.tube([p0,p1],.008,2,sides=4)
        mesh.sphere(p1,(.028,.028,.018),1,segments=8,rings=6)
    mesh.torus(.28,.012,2,around=32,sides=5,center=(0,0,.2))
    return mesh


for name, builder in [
    ("sphere_healthy", lambda: build_sphere("healthy")),
    ("sphere_suspicious", lambda: build_sphere("suspicious")),
    ("sphere_threat", lambda: build_sphere("threat")),
    ("orbit_ring", build_ring),
    ("application_server", build_server),
    ("api_gateway", build_gateway),
    ("database", build_database),
    ("ml_engine", build_ml),
]:
    write_glb(ROOT / f"{name}.glb", builder())
