#!/usr/bin/env python3
"""对打包后的游戏代码做受控字符串替换。

背景：原始 src/ 工程不随发布包提供，玩法数值只能通过对 assets/index-*.js
做精确替换来调整。本脚本要求每条替换在文件中出现次数与配置完全一致，
否则整体放弃，避免误改。

用法：
  python tools/patch_bundle.py            # 应用 config/tuning.json
  python tools/patch_bundle.py --check    # 只统计，不写入
  python tools/patch_bundle.py --restore  # 从 _backup 还原
"""
import json, os, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONF = os.path.join(ROOT, "config", "tuning.json")
BACKUP = os.path.join(ROOT, "_backup")


def bundle_path():
    conf = json.load(open(CONF, encoding="utf-8"))
    return os.path.join(ROOT, conf["bundle"])


def apply_group(rel, items, mode):
    bp = os.path.join(ROOT, rel)
    bak = os.path.join(BACKUP, os.path.basename(bp) + ".orig")
    if mode == "--restore":
        if os.path.isfile(bak):
            shutil.copy2(bak, bp)
            print("已从备份还原:", bp)
        return 0
    text = open(bp, encoding="utf-8").read()
    ok = True
    for item in items:
        find, repl, expect = item["find"], item["replace"], item.get("expect", 1)
        n = text.count(find)
        status = "OK" if n == expect else "不匹配"
        print(f"[{status}] {os.path.basename(bp)} 期望 {expect} 次，实际 {n} 次 :: {item.get('note', find[:40])}")
        if n != expect:
            ok = False
    if not ok:
        print("有替换项次数不符，未写入任何改动。")
        return 1
    if mode == "--check":
        return 0
    os.makedirs(BACKUP, exist_ok=True)
    if not os.path.isfile(bak):
        shutil.copy2(bp, bak)
        print("已备份原始文件 →", bak)
    for item in items:
        text = text.replace(item["find"], item["replace"])
    open(bp, "w", encoding="utf-8", newline="").write(text)
    print("已写入", bp)
    return 0


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    conf = json.load(open(CONF, encoding="utf-8"))

    groups = [(conf["bundle"], conf.get("replacements", []))]
    for extra in conf.get("extra_bundles", []):
        groups.append((extra["bundle"], extra.get("replacements", [])))

    rc = 0
    for rel, items in groups:
        rc |= apply_group(rel, items, mode)
        if rc:
            print("已中止，未继续写入。")
            return rc
    if mode == "--check":
        print("检查通过（未写入）")
    return rc


if __name__ == "__main__":
    sys.exit(main())
