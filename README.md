# 潮汐水域 Tidewater

**一座小岛上的钓鱼游戏。** 开船出海，在珊瑚礁与深水里作业，天黑前把渔获卖给秦老妈。

基于 **WebGPU** 的 3D 浏览器游戏，纯前端、可离线运行，不依赖任何外部 CDN 或后端服务。

> 在线游玩：把本仓库用 GitHub Pages 发布后，地址形如
> `https://<你的用户名>.github.io/tidewater/`
> 直接用 Chrome / Edge 打开即可，无需安装。

![潮汐水域 主视觉](ui/keyart.jpg)

## 玩法

在沙滩、栈桥或自己的船上抛竿：

1. 按 `R` 拿出鱼竿 → **按住鼠标左键蓄力，松开抛竿**（按得越久抛得越远）
2. 盯住浮漂：几次试探之后它会被**拖入水下**，那一刻点击左键**扬竿**
3. 中鱼后按住收线，让**鱼线张力保持在绿色区间**；鱼发力时松手，否则断线

鱼种取决于钓点（浅滩 / 栈桥 / 珊瑚礁 / 海湾 / 深水）和一天中的时段。鱼越重越值钱，
超过该鱼种 70% 体重的个体还会额外加价 25%。

两处交易点（都在右下角小地图上标着）：

- **秦老妈 · 栈桥边的鱼摊**：收购渔获，现场称重，破纪录会弹提示
- **玛尔塔 · 船屋旁的杂货铺**：卖装备升级和柴油（$1.50/升）

### 操作

| 按键 | 作用 |
|---|---|
| `W A S D` | 移动，`Shift` 奔跑 |
| 鼠标 | 转动视角（点击画面捕获鼠标，`Esc` 释放） |
| `E` | 交互：上船 / 掌舵 / 上岸 / 交易 / 交谈 |
| `R` | 取出 / 收起鱼竿 |
| `V` | 驾船时切换第一 / 第三人称 |
| `I` | 冷藏箱与鱼类图鉴 |
| `F1` | 操作说明 |
| `P` | 拍照模式（隐藏全部界面） |
| `F` | 自由相机 |
| 空格 | 跳跃 / 上浮；`C` 蹲下 / 下潜 |

## 内容量

- **18 种鱼**：从硬头银汉鱼（0.02 kg）到大西洋大海鲢（45 kg），各有钓点、时段、稀有度、战斗力与单价
- **8 条升级线**：鱼线（8→60 磅）、卷线器、鱼竿（抛距 22→45 m）、鱼舱（30→160 kg）、油箱（40→150 L）、引擎、探鱼器、甲板灯
- **完整昼夜与天气**：黎明 / 上午 / 正午 / 下午 / 日落 / 黄昏 / 夜晚，平静 / 微风 / 大浪 / 风暴
- **其他**：船只驾驶与燃料消耗、游泳与潜水、手电、鱼类图鉴、冷藏箱容量、本地存档、拍照模式、画质与音频设置

进度存在浏览器 `localStorage`（键名 `tidewater.save.v1`），换浏览器或换域名等于新存档。

## 汉化

界面已经中文化，并且额外做了两层收尾：

- **场景贴图**：秦老妈鱼摊招牌、玛尔塔杂货铺招牌、粉笔价目表全部重绘为中文
  （`models/props/signs.png`，原来的英文版备份在桌面的 `_tidewater_原始备份`）
- **界面补丁**：打包代码里有少量设置面板文案、提示语、镜头标签没进内置对照表，
  由 `zh-cn.js` 在 DOM 层补齐，并统一 `kg / cm / ms / L / m` 这类单位
- **加载页主视觉**：右侧木棚招牌的英文已换成「秦老妈鲜鱼」

仍然保留英文的只有技术缩写与单位符号（`GPU`、`WebGPU`、`SMAA`、`FXAA`、`FPS`、
秤盘上的 `kg`），这些属于设备/单位标识，不当作界面文案处理。

## 低配优化

针对集显和低内存机器做了这些事（`config/tuning.json` 里有完整记录）：

| 项 | 原值 | 现在 |
|---|---|---|
| 低配渲染比例 | 0.6 | **0.5**（像素量再降约 30%） |
| 低配阴影贴图 | 1024 | **512** |
| 低配海浪 FFT 级联 | 2 | **1** |
| 鲸鱼贴图 | 4096×2048（16.4 MB） | **2048×1024（4.7 MB）** |
| 整包体积 | 54.2 MB | **约 44 MB** |

原有的自动分档也保留：启动时读显卡信息，命中软件渲染或 `Intel HD/UHD 5/6/7/8xx`、
`Mali`、`Adreno 3/4/5xx`、`PowerVR` 等弱 GPU 规则时直接进 low 档，
之后还会用 90 帧的实测帧时间二次判定。

仍然可以手动强制：

```
?quality=low        # low / medium / high
?noClouds           # 关闭体积云
?oldClouds          # 使用旧版云层实现
```

**硬门槛没变**：必须有可用的 WebGPU（Chrome / Edge 113+、驱动较新）。这条不是靠调参能绕过的，
不支持时页面会给出中文说明卡。

## 技术要求

- **必须支持 WebGPU**：Chrome / Edge 113+，显卡驱动较新。可用 `chrome://gpu` 自查
- **必须是桌面浏览器 + 键鼠**：游戏使用指针锁定，没有做触屏适配
- 首次启动要编译着色器，可能等一两分钟；之后再进入会快很多
- 不支持时页面会显示中文说明卡，而不是白屏

## 本地运行

不能双击 `index.html`——游戏用 `fetch` 读二进制资源，`file://` 会被 CORS 拦掉。起一个本地服务器：

```bash
npm run serve          # 等价于 python -m http.server 8080
# 或
npx serve .
```

然后浏览器打开 `http://localhost:8080`。

## 发布到 GitHub Pages

1. 新建一个公开仓库，仓库名建议就用 `tidewater`
2. 本目录**已经 `git init`（分支 `main`）并暂存了全部文件**，只需补上身份、提交、推送：

```bash
git config user.name  "你的名字"
git config user.email "你的邮箱"
git commit -m "Tidewater: WebGPU island fishing game"
git remote add origin https://github.com/<你的用户名>/tidewater.git
git push -u origin main
```

首次 `git push` 会弹出浏览器让你登录 GitHub，按提示授权即可。

3. 打开仓库 **Settings → Pages**，Source 选 **Deploy from a branch**，Branch 选 `main`、目录选 `/ (root)`，保存
4. 等一两分钟，访问 `https://<你的用户名>.github.io/tidewater/`

仓库已带 `.nojekyll`，GitHub 不会对资源做 Jekyll 处理。

## 目录结构

```
.
├── index.html            入口（含 WebGPU 不支持时的中文提示）
├── zh-cn.js              界面汉化补丁（由 src/overlay 同步而来）
├── assets/               打包后的引擎与游戏代码（已压缩）
├── audio/                43 段 Opus/Ogg 音效切片 + CREDITS.md
├── clouds/               体积云形状/噪声 LUT + LICENSING.md
├── config/tuning.json    低配性能参数的受控替换清单
├── models/
│   ├── characters/       两个 NPC 模型（joe.glb / marta.glb）
│   ├── debris/           漂流木、螺壳等扫描件（3 级 LOD）
│   ├── props/            摊位道具（props.bin + 图集 + 中文招牌）
│   └── whale/            座头鲸几何、骨架、贴图（已降采样）
├── src/overlay/          我们可维护的补丁层源码（不是原始工程，见 src/README.md）
├── textures/smaa/        抗锯齿查找表
├── tools/                审计、补丁、贴图优化、同步脚本
├── ui/                   主视觉（2048 / 1280 两档）
├── icons/                站点图标
├── 404.html              找不到页面时回首页
├── package.json          脚本入口（npm run audit / serve / patch ...）
├── README.md / LICENSE / NOTICE.md
```

## 工程维护

```bash
npm run audit        # 资源引用、大小写、GLB/PNG/OGG 结构、模型面数、体积
npm run patch        # 按 config/tuning.json 应用受限替换（有断言和备份）
npm run patch:check  # 只校验，不写入
npm run patch:restore# 还原打包代码
npm run sync         # 把 src/overlay 的补丁同步到站点根目录
npm run optimize     # 鲸鱼贴图降采样 + 生成 720p/分享图（需要 Pillow）
```

审计脚本会做三件关键事：核对 **133 条资源引用的大小写**（GitHub Pages 区分大小写，
这条最容易在上线后炸）、解析每个 GLB 的顶点/三角面/LOD、扫描 ≥1 MB 的贴图。

## 说明与限制

- 本目录是**发布构建**，不含原始 `src/`、构建 `tools/` 和美术工程；`src/overlay`
  只是我们新增的补丁层。代码已压缩，可换贴图/音频/文案、可调画质参数，
  但**不能加鱼种、改经济数值、改关卡**——那些值锁在压缩代码的闭包里
- 移动端没有触摸控制，手机上打开会提示不支持，属预期行为
- 仓库约 44 MB，最大单文件 `models/whale/humpback_height.png` 3.2 MB，不需要 Git LFS

## 版权与致谢

- 3D 素材：Poly Haven、ambientCG（**CC0**）；人物模型：微软 Rocketbox（**MIT**）
- 星空贴图：NASA/Goddard SVS（公共领域）
- 全部音效：Freesound 真实录音，**CC0**（逐条来源见 `audio/CREDITS.md`）
- 天空与体积云实现基于 Three.js 生态（涉及 Sky Pro 系授权），
  **公开分发或商用前请自行确认该部分授权范围**

第三方素材清单与逐条来源见 [NOTICE.md](NOTICE.md)。

## 低配实测与排障（2026-11-29 更新）

- 画质 URL 参数的真名是 \q\：\?q=low\ / \?q=medium\ / \?q=high\。\?quality=\ 也一并兼容（补丁层做了别名）。
- 画质自动判定：先看 WebGPU 适配器信息，拿不到时由 \zh-cn.js\ 通过 WebGL 读一次真实显卡型号兜底，Intel HD/UHD 核显直接落 \low\，不再靠“首帧很快”去猜。
- 低配档实际生效的参数：内部渲染 45%（\post.scale=0.45\）、阴影 512 且默认关闭、单层海浪 FFT、关云/雾/焦散/AO/泛光/雨滴/水面反射。
- 看门狗：捕获 \GPUDevice.lost\，显卡被驱动重置时弹中文卡片说明原因，并给“用最低画质重试”按钮，不再留一块黑屏。
- 本机实测（i3 + UHD 730 + 8GB，1920×1080 窗口）：稳定不崩，约 13–15 fps；窗口缩到 1280×720 约 15 fps。
- 若仍遇到黑屏：先看是否弹了看门狗卡片；没有的话按 F12 看 Console 里是否有 \DXGI_ERROR_DEVICE_HUNG\，那就是显卡带不动当前档位，用 \?q=low\ 重进。

### 稳定化补丁（第三轮）

- 画布像素上限 1280×720：全屏 1080p 也只用 1280×720 出图再 CSS 拉伸，核显压力接近 720p 窗口。
- 判档阈值收紧：<=9ms 才判 high、<=15ms 才 medium，其余一律 low（原先 60Hz 垂直同步的 16.7ms 会被误判成 high）。
- 设备丢失看门狗直接挂在渲染器内部，报错时必弹出中文说明卡片，可一键以最低画质重试。
- 已知边界：UHD 730 这类核显在 1080p 全屏长时间运行仍可能被驱动重置（DXGI_ERROR_DEVICE_HUNG），属硬件/驱动层面限制；改用 1280×720 窗口或独显机器更稳。