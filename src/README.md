# src/ 说明（重要）

这里**不是**原始游戏工程。

《潮汐水域》的原 `src/` 目录、`tools/` 构建脚本和原始美术工程都没有随发布包提供，
只有压缩后的运行时产物（`assets/index-*.js`）。原始模块已经被打包器合并、重命名、
内联了着色器，无法还原成可编译的工程——任何声称“补出原 src”的做法都是假的。

所以本目录只放**我们自己新增、且真正可维护的部分**：

```
src/
└── overlay/
    ├── zh-cn.js    界面汉化补丁（DOM 层，不侵入游戏代码）
    └── README.md   补丁层的修改约定
```

站点根目录的 `zh-cn.js` 是从这里同步过去的副本（`python tools/sync_overlay.py`）。

## 想改东西时的正确路径

| 想做什么 | 怎么做 |
|---|---|
| 改文案、补汉化 | 编辑 `src/overlay/zh-cn.js`，然后 `python tools/sync_overlay.py` |
| 调低配性能参数 | 编辑 `config/tuning.json`，然后 `python tools/patch_bundle.py` |
| 换贴图 / 换音频 | 直接替换同名文件，保持路径与大小写不变 |
| 改鱼种、升级价格、关卡 | **做不到**：这些在压缩代码的闭包里，只能整段重写引擎，需要原始工程 |

## 为什么不建议直接手改 `assets/index-*.js`

1.8 MB 的代码全部被压缩成 `e/t/n/r` 这样的短名，手改极易破坏语法或语义，
而且没有源码级回滚。所有受控改动都应通过 `config/tuning.json` + `tools/patch_bundle.py`，
它有“出现次数必须精确匹配”的断言和自动备份。
