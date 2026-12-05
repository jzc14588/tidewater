#!/usr/bin/env python3
"""潮汐水域 · 资源与模型审计

用途：
  1. 核对打包代码里引用的每个资源在磁盘上存在，且大小写完全一致（GitHub Pages 区分大小写）
  2. 校验 GLB / PNG / OGG / JSON 的文件头与结构
  3. 统计模型顶点/三角面、LOD 层级、贴图尺寸，找出体积异常的大文件

用法：python tools/audit.py
退出码：0 = 全部通过；1 = 有问题
"""
import json, os, re, struct, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS = os.path.join(ROOT, "assets", "index-BbmP2tBA.js")
problems = []


def rel(*p):
    return os.path.join(ROOT, *p)


# ---------------- 1. 引用核对 ----------------
def expected_paths():
    src = open(JS, encoding="utf-8").read()
    exp = set()
    for m in re.finditer(r'["`\']([^"`\'\r\n]{2,90}\.(?:glb|bin|json|jpg|png|ogg|webp|ktx2|hdr|exr))["`\' ]', src):
        p = m.group(1).lstrip("./")
        if "/" in p:
            exp.add(p)
    for n in re.findall(r'([A-Za-z0-9_]+)\.ogg', src):
        exp.add("audio/" + n + ".ogg")

    for n in ("dead_quiver_trunk", "dead_quiver_branch_01", "dead_quiver_branch_02", "lambis_shell"):
        exp.add(f"models/debris/{n}.glb")
        for t in ("albedo", "normal", "arm"):
            exp.add(f"models/debris/{n}_{t}.jpg")

    exp |= {"models/props/props.json", "models/props/props.bin", "models/props/signs.png"}
    layers = json.load(open(rel("models", "props", "props.json"), encoding="utf-8"))["layers"]
    for L in layers:
        for c in "anr":
            exp.add(f"models/props/p_{L}_{c}.jpg")
    for s in ("weathered_brown_planks", "weathered_planks", "worn_corrugated_iron", "weathered_peeling_timber"):
        for c in "anr":
            exp.add(f"models/props/s_{s}_{c}.jpg")

    man = json.load(open(rel("models", "whale", "humpback.json"), encoding="utf-8"))
    for k in ("albedo", "height"):
        if k in man.get("textures", {}):
            exp.add("models/whale/" + man["textures"][k])

    html = open(rel("index.html"), encoding="utf-8").read()
    for m in re.finditer(r'(?:src|href)="\.?/?([^"]+\.(?:js|css|jpg|png|svg|ico))"', html):
        exp.add(m.group(1))
    for m in re.finditer(r'imagesrcset="([^"]+)"', html):
        for part in re.findall(r"([^\s,]+\.jpg)", m.group(1)):
            exp.add(part)
    return exp


def strict_exists(relative):
    cur = ROOT
    for seg in relative.split("/"):
        names = os.listdir(cur)
        hit = [n for n in names if n == seg]
        if not hit:
            ci = [n for n in names if n.lower() == seg.lower()]
            return "大小写不符 → " + ci[0] if ci else "缺失"
        cur = os.path.join(cur, hit[0])
    return "OK" if os.path.isfile(cur) else "不是文件"


exp = expected_paths()
bad = [(p, strict_exists(p)) for p in sorted(exp) if strict_exists(p) != "OK"]
print(f"[1] 资源引用：{len(exp)} 条，异常 {len(bad)} 条")
for p, why in bad:
    print("    ", why, p)
    problems.append(p)


# ---------------- 2. 文件结构与模型统计 ----------------
def glb_info(path):
    with open(path, "rb") as f:
        magic, version, length = struct.unpack("<III", f.read(12))
        if magic != 0x46546C67:
            return {"error": "magic 不是 glTF"}
        clen, ctype = struct.unpack("<II", f.read(8))
        if ctype != 0x4E4F534A:
            return {"error": "首个 chunk 不是 JSON"}
        doc = json.loads(f.read(clen).decode("utf-8"))
    verts = tris = 0
    names = []
    for mesh in doc.get("meshes", []):
        names.append(mesh.get("name", "?"))
        for prim in mesh.get("primitives", []):
            pos = prim.get("attributes", {}).get("POSITION")
            if pos is not None:
                verts += doc["accessors"][pos]["count"]
            if "indices" in prim:
                tris += doc["accessors"][prim["indices"]]["count"] // 3
    return {
        "version": version, "bytes": length, "meshes": len(doc.get("meshes", [])),
        "verts": verts, "tris": tris,
        "nodes": len(doc.get("nodes", [])), "skins": len(doc.get("skins", [])),
        "anims": len(doc.get("animations", [])), "names": names[:6],
    }


print("\n[2] 模型（GLB）")
glbs = []
for dp, dirs, fn in os.walk(ROOT):
    dirs[:] = [d for d in dirs if d != ".git"]
    for f in fn:
        if f.endswith(".glb"):
            glbs.append(os.path.join(dp, f))
for g in sorted(glbs):
    info = glb_info(g)
    name = os.path.relpath(g, ROOT).replace("\\", "/")
    if "error" in info:
        print(f"    ✗ {name}: {info['error']}")
        problems.append(name)
    else:
        mb = os.path.getsize(g) / 1048576
        print(f"    {name:<42} {mb:6.2f} MB  {info['verts']:>6} 顶点 {info['tris']:>6} 三角面 "
              f"骨骼 {info['skins']} 动画 {info['anims']} 节点 {info['nodes']}")

whale = json.load(open(rel("models", "whale", "humpback.json"), encoding="utf-8"))
print(f"    鲸鱼 LOD: " + ", ".join(f"{l['name']}={l['vertices']}顶点/{l['indices']//3}面" for l in whale["levels"]))

# ---------------- 3. 贴图 ----------------
print("\n[3] 贴图")
try:
    from PIL import Image
    has_pil = True
except ImportError:
    has_pil = False
big, total = [], 0.0
for dp, dirs, fn in os.walk(ROOT):
    dirs[:] = [d for d in dirs if d != ".git"]
    for f in fn:
        if f.lower().endswith((".png", ".jpg", ".jpeg")):
            p = os.path.join(dp, f)
            size = os.path.getsize(p) / 1048576
            total += size
            name = os.path.relpath(p, ROOT).replace("\\", "/")
            dims = ""
            if has_pil:
                try:
                    with Image.open(p) as im:
                        dims = f"{im.width}x{im.height} {im.mode}"
                except Exception as e:
                    problems.append(name)
                    dims = "无法解析: " + str(e)
            if size >= 1.0:
                big.append((name, size, dims))
for name, size, dims in sorted(big, key=lambda x: -x[1]):
    print(f"    {name:<46} {size:6.2f} MB  {dims}")
print(f"    贴图合计 {total:.1f} MB，其中 ≥1 MB 的 {len(big)} 张")

# ---------------- 4. 音频 ----------------
print("\n[4] 音频")
ok = badn = 0
abytes = 0.0
for f in sorted(os.listdir(rel("audio"))):
    if not f.endswith(".ogg"):
        continue
    p = rel("audio", f)
    abytes += os.path.getsize(p) / 1048576
    with open(p, "rb") as fh:
        head = fh.read(4)
    if head == b"OggS":
        ok += 1
    else:
        badn += 1
        problems.append("audio/" + f)
print(f"    {ok + badn} 个 OGG，正常 {ok}，异常 {badn}，合计 {abytes:.1f} MB")

# ---------------- 5. 体积 ----------------
site = 0
for dp, dirs, fn in os.walk(ROOT):
    dirs[:] = [d for d in dirs if d != ".git"]
    for f in fn:
        site += os.path.getsize(os.path.join(dp, f))
print(f"\n[5] 站点体积 {site / 1048576:.1f} MB")

print("\n" + ("全部通过。" if not problems else f"发现 {len(problems)} 个问题。"))
sys.exit(0 if not problems else 1)
