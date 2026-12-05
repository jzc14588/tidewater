# 第三方素材来源与许可（NOTICE）

本作运行时资源全部为可自由使用的第三方素材，或由项目自身生成。逐条明细见各目录下的
`CREDITS.md` / `LICENSING.md`，此处为汇总。

## 3D 模型与贴图

| 来源 | 用途 | 许可 |
|---|---|---|
| [Poly Haven](https://polyhaven.com) — 木箱、木桶、鱼刀、砧板、救生圈、油桶、工具箱、木桌、货架、渔夫帽等；漂流木、千足螺壳 | 摊位道具与场景残骸 | CC0 1.0 |
| [Poly Haven](https://polyhaven.com) — weathered brown planks / weathered planks / worn corrugated iron / weathered peeling timber | 摊位表面材质 | CC0 1.0 |
| [ambientCG](https://ambientcg.com) — Ground003 / Ground033 / Ground086、rocks_ground_09 | 地形材质 | CC0 1.0 |
| Microsoft **Rocketbox** — `joe.glb`、`marta.glb` | 两名 NPC 角色 | MIT |
| NASA/Goddard SVS — Tycho Catalog Skymap v2.0 | 星空 | 公共领域（NASA 影像不受版权保护，建议署名 NASA/Goddard SVS） |
| 项目内 AI 生成 | 卷云贴图 | 无需署名 |

模型处理（减面、LOD、图集打包）见 `models/*/CREDITS.md`；招牌、价目表、秤盘由
ImageMagick 绘制，字体 Permanent Marker（Apache 2.0）、Cabin Sketch / Oswald（SIL OFL 1.1）。

## 音频

`audio/` 下 43 个 `.ogg` 全部来自 [Freesound](https://freesound.org) 的真实录音，
均为 **CC0 1.0**（公共领域奉献，法律上不要求署名）。处理方式：截取、必要的高通、裁剪、
淡入淡出、循环点等功率交叉淡化、响度归一化（循环 ≈ −23 LUFS，一次性音效峰值 −1 dBFS），
Opus 封装（64 kb/s）。逐条文件名、用途、作者与原始链接见 `audio/CREDITS.md`。

## 引擎与渲染

- 渲染管线基于 **Three.js** 的 WebGPU 路线扩展（大气散射、FFT 海浪、GTAO、SMAA、体积云等）
- 天空与体积云实现涉及 **Three.js Sky Pro** 生态。`clouds/LICENSING.md` 已声明其中贴图
  不受 Sky Pro 授权覆盖。**公开分发、商用或以其他方式再发布前，请自行确认该部分许可条款。**

## 关于 `clouds/LICENSING.md` 中的三个条目

该文件提到 `sky/starmap_4k.jpg`、`clouds/cirrus.jpg`、`Ground003_1K-JPG/` 等路径，
这些文件**未随本发布包提供**，运行时代码也不引用它们（星空与卷云为程序化生成）。
该文档沿用自上游模板工程，仅作为素材溯源记录保留，不影响运行。
