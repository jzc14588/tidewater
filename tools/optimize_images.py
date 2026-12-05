#!/usr/bin/env python3
"""贴图降采样：鲸鱼贴图 4096→2048，并生成加载页两档图与分享图。

为什么要做：humpback_height.png 原本 12.3 MB，是整包最大的单文件；
鲸鱼在中远景出现，2048 宽度肉眼几乎无差，但下载量减少约 11 MB。

依赖：pip install pillow
用法：python tools/optimize_images.py
"""
import os, sys

try:
    from PIL import Image
except ImportError:
    print("需要先安装 Pillow：pip install pillow")
    sys.exit(1)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WHALE = os.path.join(ROOT, "models", "whale")
UI = os.path.join(ROOT, "ui")


def shrink(path, size):
    before = os.path.getsize(path)
    im = Image.open(path).convert("RGBA")
    if im.size == size:
        print(os.path.basename(path), "已经是目标尺寸，跳过")
        return
    im.resize(size, Image.LANCZOS).save(path, optimize=True)
    after = os.path.getsize(path)
    print(f"{os.path.basename(path)}: {before/1048576:.2f} → {after/1048576:.2f} MB")


def main():
    for name in ("humpback_albedo.png", "humpback_height.png"):
        shrink(os.path.join(WHALE, name), (2048, 1024))

    keyart = os.path.join(UI, "keyart.jpg")
    im = Image.open(keyart).convert("RGB")
    im.resize((1280, 720), Image.LANCZOS).save(os.path.join(UI, "keyart-720.jpg"), quality=88, optimize=True)

    tw, th = 1200, 630
    scale = max(tw / im.width, th / im.height)
    rz = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
    left, top = (rz.width - tw) // 2, (rz.height - th) // 2
    rz.crop((left, top, left + tw, top + th)).save(os.path.join(ROOT, "og-image.jpg"), quality=88, optimize=True)
    print("已生成 keyart-720.jpg 与 og-image.jpg")
    return 0


if __name__ == "__main__":
    sys.exit(main())
