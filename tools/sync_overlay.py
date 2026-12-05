#!/usr/bin/env python3
"""把 src/overlay 的补丁源码同步到站点根目录，并校验 index.html 的引用。

用法：python tools/sync_overlay.py
"""
import os, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src", "overlay")


def main():
    files = [f for f in os.listdir(SRC) if f.endswith(".js")]
    if not files:
        print("src/overlay 里没有 js 文件")
        return 1
    for f in files:
        shutil.copy2(os.path.join(SRC, f), os.path.join(ROOT, f))
        print("同步", f, "→ 站点根目录")

    html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    missing = [f for f in files if f'<script src="./{f}">' not in html]
    if missing:
        print("警告：index.html 缺少引用:", ", ".join(missing))
        return 1
    print("index.html 引用检查通过")
    return 0


if __name__ == "__main__":
    sys.exit(main())
