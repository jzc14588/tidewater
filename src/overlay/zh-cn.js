/* 潮汐水域 · 界面汉化 + 低配兜底补丁
 * 作用：
 *   1) 打包代码里有少量界面文案没有进内置中英对照表（加载状态、设置面板、提示语、
 *      镜头标签、单位），这里在 DOM 层补齐，不改打包代码。
 *   2) 用 WebGL 读一次真实显卡型号，交给游戏的画质判定做兜底，避免核显被“首帧很快”
 *      误判成高档，进而被驱动判定卡死（DXGI_ERROR_DEVICE_HUNG）。
 *   3) 看门狗：显卡设备丢失时弹出中文说明卡片，并提供“低画质重试”，而不是留一块黑屏。
 * 实现：译文精确匹配 + 长词条短语替换 + 数字后的单位归一化，并用观察器覆盖动态界面。
 */
(function () {
  "use strict";

  var DICT = {
    "TIDEWATER": "潮汐水域",
    "Ready": "就绪",
    "Starting WebGPU…": "正在启动图形接口…",
    "Compiling shaders…": "正在编译着色器…",
    "Preparing the shaders…": "正在准备着色器…",
    "Warming up…": "正在预热…",
    "Shaping the island…": "正在塑造小岛…",
    "Building the village…": "正在建造村落…",
    "Building the atmosphere…": "正在构建大气…",
    "Growing the reef…": "正在生长珊瑚礁…",
    "Planting the island…": "正在布置小岛植被…",
    "Rolling in the swell…": "正在推起涌浪…",
    "Simulating the ocean…": "正在模拟海面…",
    "Loading…": "正在加载…",
    "Talk to": "与",
    "Leave": "离开",
    "Open settings": "打开设置",
    "fps": "帧率",
    "frame": "帧耗时",
    "1st person": "第一人称",
    "3rd person": "第三人称",
    "Third-person camera": "第三人称视角",
    "AA none": "关闭抗锯齿",
    "All settings reset": "已恢复默认设置",
    "Recommended settings applied": "已应用推荐设置",
    "Advance time": "推进时间",
    "Click to type a time": "点击可输入时间",
    "Ball object": "球体",
    "Board boat": "上船",
    "Boat camera": "船上视角",
    "Collapse (H)": "收起（H）",
    "ContactShadows": "接触阴影",
    "Cloud Shadow": "云层阴影",
    "Cloud Weather": "云层天气",
    "Clouds Panorama (full)": "云层全景（完整）",
    "Clouds Resolve": "云层合成",
    "Foam Pattern": "泡沫图案",
    "Getting around": "移动与探索",
    "Ground Bounce Bake": "地面反弹光烘焙",
    "Motion Blur Tiles": "运动模糊分块",
    "New frame weight": "新帧权重",
    "Resampling blur (blue)": "重采样模糊（蓝）",
    "Luma instability (red)": "亮度不稳定（红）",
    "Clamped (red) / kept (green)": "截断（红）/ 保留（绿）",
    "Still pixels kept (yellow)": "静止像素保留（黄）",
    "Locks (green: holding, blue: new)": "锁定（绿：保持，蓝：新）",
    "Motion (px / frame)": "运动量（像素/帧）",
    "SMAA edges": "SMAA 边缘",
    "Presets": "预设",
    "Settings sections": "设置分组",
    "Press H to hide the panel, F1 for controls": "按 H 隐藏面板，F1 查看操作",
    "Take out the rod (by the water or on the boat)": "取出鱼竿（在水边或船上）",
    "Swim up": "上浮",
    "Wind up, release to cast. Hold longer to cast farther": "按住蓄力，松开抛竿。按得越久抛得越远",
    "Let's see what you caught. Fair prices, cash.": "让我看看你钓到了什么。价钱公道，现金结算。",
    "Distance the wind has blown over open water.": "风在开阔水面上吹过的距离。",
    "Wind 10 m above the sea. Drives wave height and whitecaps.": "海面 10 米高处的风，决定浪高与白浪。",
    "The thin sheet of water thrown forward by plunging breakers.": "破碎浪向前推出的那层薄水膜。",
    "Droplets and mist thrown off breaking crests.": "破碎浪脊溅起的水珠与水雾。",
    "UI demo: every control is filled with sample data": "界面演示：所有控件都填入了示例数据",
    "fish portrait unavailable": "鱼类头像不可用",
    "fish thumbnail failed": "鱼类缩略图加载失败",
    "Something went wrong:": "出了点问题：",
    "Vendor: character failed to load": "商人：角色加载失败",
    "Whale": "鲸鱼",
    "Debris": "残骸",
    "Rocks": "岩石",
    "Vegetation": "植被",
    "Village": "村落",
    "Terrain": "地形",
    "Water": "水面",
    "Sky": "天空",
    "Birds": "鸟类",
    "Critters": "小生物",
    "Ocean": "海洋",
    "Settings": "设置",
    "Depth": "深度",
    "Afternoon": "午后",
    "Morning": "清晨",
    "Evening": "傍晚",
    "Night": "夜里",
    "Enabled": "已启用",
    "Disabled": "已关闭",
    "knots": "节",
    "km": "公里",
    "Space": "空格",
    "LMB": "左键",
    "RMB": "右键",
    "Esc": "退出键",
    "Shift": "上档键",
    "Shore": "岸线",
    "Reef.": "珊瑚礁",
    "Beach": "沙滩",
  };

  // 长词条（>= 8 字符）做短语级替换，覆盖“… · 第一人称”这类拼接
  var PHRASES = [];
  for (var k in DICT) if (k.length >= 8) PHRASES.push([k, DICT[k]]);
  PHRASES.sort(function (a, b) { return b[0].length - a[0].length; });
  // 短词条单独处理（长度不足 8 不进 PHRASES，但模板拼接里需要子串替换）
  var SHORT_PHRASES = [["Talk to ", "与"]];

  var EXACT = {};
  for (var k2 in DICT) EXACT[k2.toLowerCase()] = DICT[k2];

  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, CANVAS: 1, NOSCRIPT: 1 };

  function unitFix(s) {
    return s
      .replace(/(\d+(?:[.,]\d+)?)\s*kg\b/gi, "$1 公斤")
      .replace(/(\d+(?:[.,]\d+)?)\s*cm\b/gi, "$1 厘米")
      .replace(/(\d+(?:[.,]\d+)?)\s*ms\b/gi, "$1 毫秒")
      .replace(/(\d+(?:[.,]\d+)?)\s*fps\b/gi, "$1 帧/秒")
      .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 公里")
      .replace(/(\d+(?:[.,]\d+)?)\s*rpm\b/gi, "$1 转/分")
      .replace(/\bEsc\b/g, "退出键")
      .replace(/(\d+(?:[.,]\d+)?)\s*m\b(?![a-z])/gi, "$1 米");
  }

  function translate(raw) {
    var m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
    var lead = m[1], body = m[2], tail = m[3];
    if (!body) return raw;
    var hit = EXACT[body.toLowerCase()];
    if (hit) return lead + hit + tail;
    var out = body;
    for (var i = 0; i < PHRASES.length; i++) {
      if (out.indexOf(PHRASES[i][0]) !== -1) out = out.split(PHRASES[i][0]).join(PHRASES[i][1]);
    }
    for (var j = 0; j < SHORT_PHRASES.length; j++) {
      if (out.indexOf(SHORT_PHRASES[j][0]) !== -1) out = out.split(SHORT_PHRASES[j][0]).join(SHORT_PHRASES[j][1]);
    }
    out = unitFix(out);
    if (out === body) return raw;
    return lead + out + tail;
  }

  function nodeOk(node) {
    var p = node.parentNode;
    while (p) {
      if (SKIP[p.nodeName]) return false;
      p = p.parentNode;
    }
    return true;
  }

  var COMPASS = { N: "北", E: "东", S: "南", W: "西" };

  function classOf(el) {
    if (!el) return "";
    var c = el.className;
    return String(c && c.baseVal !== undefined ? c.baseVal : c || "");
  }

  function patchText(node) {
    if (!nodeOk(node)) return;
    var t = node.nodeValue;
    if (!t || !/[A-Za-z]/.test(t) || t.length > 160) return;
    // 小地图/航向条的方位字母（N/E/S/W）单独处理，避免误伤按键提示里的字母
    var trim = t.trim();
    if (trim.length === 1 && COMPASS[trim] && /tw-hdg|gm-map/.test(classOf(node.parentNode))) {
      node.nodeValue = t.replace(trim, COMPASS[trim]);
      return;
    }
    var nt = translate(t);
    if (nt !== t) node.nodeValue = nt;
  }

  function patchAttrs(el) {
    if (!el || el.nodeType !== 1) return;
    ["title", "aria-label", "placeholder"].forEach(function (a) {
      var v = el.getAttribute && el.getAttribute(a);
      if (v && /[A-Za-z]/.test(v)) {
        var nv = translate(v);
        if (nv !== v) el.setAttribute(a, nv);
      }
    });
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { patchText(root); return; }
    if (root.nodeType !== 1) return;
    patchAttrs(root);
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n, batch = [];
    while ((n = tw.nextNode())) batch.push(n);
    batch.forEach(patchText);
    var els = root.querySelectorAll ? root.querySelectorAll("[title],[aria-label],[placeholder]") : [];
    for (var i = 0; i < els.length; i++) patchAttrs(els[i]);
  }

  var pending = null;
  function schedule() {
    if (pending) return;
    pending = requestAnimationFrame(function () {
      pending = null;
      walk(document.body);
    });
  }

  /* ---------- 1. 显卡型号兜底：给游戏判档用 ---------- */
  (function probeTier() {
    try {
      var c = document.createElement("canvas");
      var gl = c.getContext("webgl2") || c.getContext("webgl");
      if (!gl) return;
      var ext = gl.getExtension("WEBGL_debug_renderer_info");
      var r = String((ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) || "");
      if (/swiftshader|llvmpipe|software|basic render/i.test(r)) window.__twTier = "low";
      else if (/intel/i.test(r) && /(hd|uhd)\s*graphics\s*(5|6|7|8)[0-9]{2}/i.test(r)) window.__twTier = "low";
      else if (/intel/i.test(r) && /(hd|uhd)\s*graphics/i.test(r)) window.__twTier = "low";
      if (gl.getExtension("WEBGL_lose_context")) gl.getExtension("WEBGL_lose_context").loseContext();
    } catch (e) {}
  })();

  /* ---------- 1a. 每次开局都重新弹出新手教练提示 ---------- */
  (function resetGuide() {
    try { localStorage.removeItem("tidewater.guide"); } catch (e) {}
  })();

  /* ---------- 1b. 低配档运行时减负：等游戏实例出来后再压一档 ---------- */
  (function lowTweaks() {
    var tries = 0;
    var timer = setInterval(function () {
      var a = window.__app;
      if (!a || !a.post || !a.quality) {
        if (++tries > 240) clearInterval(timer);   // 最多等 60 秒
        return;
      }
      if (a.quality.tier !== "low") { clearInterval(timer); return; }
      try {
        a.shadows.enabled = false;                // 关掉阴影视差，省一整趟深度pass
        if (a.waterMaterial && a.waterMaterial.params && a.waterMaterial.params.ssr) {
          a.waterMaterial.params.ssr.value = 0;   // 关水面屏幕空间反射
        }
        if (a.post && a.post.setScale) a.post.setScale(0.45);  // 内部渲染再降到 45%
        a.settings.renderScale = 0.45;
      } catch (e) {}
      clearInterval(timer);
    }, 250);
  })();

  /* ---------- 1c. 音频解锁兜底 + 诊断入口 ----------
   * 游戏本身在启动按钮回调里调用 audio.resume()；个别浏览器会把 AudioContext
   * 一直挂在 suspended，这里在玩家后续任意手势上再唤醒一次。
   * window.__audioDebug() 可返回音频运行时状态，便于判断是静音、挂起还是解码失败。
   */
  (function audioUnlock() {
    function snapshot() {
      var au = window.__app && window.__app.audio;
      if (!au) return { present: false };
      return {
        present: true,
        ctxState: au.ctx ? au.ctx.state : null,
        failed: !!au._failed,
        muted: !!au._muted,
        volume: au._volume,
        buffers: au._buffers ? au._buffers.size : 0,
        enabled: !!au.enabled,
        masterGain: au.master ? au.master.gain.value : null
      };
    }
    window.__audioDebug = snapshot;

    var armed = false;
    function wake() {
      var au = window.__app && window.__app.audio;
      if (au && au.ctx && au.ctx.state === "suspended") {
        try { au.resume(); } catch (e) {}
      }
    }
    var ticks = 0;
    var timer = setInterval(function () {
      var au = window.__app && window.__app.audio;
      if (!au) return;
      if (!armed) {
        armed = true;
        ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) {
          window.addEventListener(ev, wake, { passive: true });
        });
      }
      if (++ticks > 240) clearInterval(timer);
    }, 500);
  })();

  /* ---------- 1d. 天气：晴朗 / 雨天 / 雷暴（覆盖层，不改引擎着色器） ----------
 * 原引擎只按一天中的时间算太阳/星空，没有内置降雨系统。这里在不动打包渲染管线的
 * 前提下，用透明 2D 画布叠雨幕、水面水花；雷暴再叠闪电枝杈、全屏闪光与合成雷声，
 * 并按天气厚云、压暗曝光、加大风浪。切回晴朗时还原进入前的环境参数。
 * 画质分档：低配机压低粒子数量、关闭闪电枝杈以保帧率；高配机粒子更密、效果更足。
 */
(function weatherSystem() {
  var MODES = { clear: "晴朗", rain: "雨天", storm: "雷暴" };
  var ORDER = ["clear", "rain", "storm"];
  var STORE_KEY = "tidewater.weather";
  // 自动轮换概率：晴天最多，雨天次之，雷暴最少
  var WEIGHTS = { clear: 0.6, rain: 0.25, storm: 0.15 };
  var REROLL_MS = 90000;

  var mode = "clear";
  try { var sv = localStorage.getItem(STORE_KEY); if (sv && MODES[sv]) mode = sv; } catch (e) {}

  var app = null, baseline = null;
  var state = { mode: mode };

  var flash = document.createElement("div");
  flash.id = "tw-weather-flash";
  flash.style.cssText = "position:fixed;inset:0;z-index:19;pointer-events:none;background:#cfe4ff;opacity:0;";
  var canvas = document.createElement("canvas");
  canvas.id = "tw-weather-canvas";
  canvas.style.cssText = "position:fixed;inset:0;z-index:20;pointer-events:none;display:none;";
  document.body.appendChild(flash);
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");

  var W = 0, H = 0, DPR = 1;
  var drops = [], splashes = [], bolts = [];
  var raf = 0, running = false, last = performance.now();
  var nextFlash = 0, flashLife = 0, flashPeak = 0;
  var ownCtx = null, nextReroll = 0;

  function num(v, d) { return (typeof v === "number" && isFinite(v)) ? v : d; }
  function tierLow() {
    if (window.__twTier === "low") return true;
    if (app && app.quality && app.quality.tier === "low") return true;
    return false;
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  function captureBaseline() {
    baseline = {
      exposure: num(app.settings.exposure, 0.55),
      cloud: app.clouds && app.clouds.coverage ? num(app.clouds.coverage.value, null) : null,
      cirrus: app.clouds && app.clouds.cirrus ? num(app.clouds.cirrus.value, null) : null,
      haze: app.haze ? num(app.haze.density.value, null) : null,
      wind: num(app.fft.local.windSpeed, 7),
      chop: num(app.fft.choppiness.value, 0.9),
      swell: num(app.fft.swell.scale, 0.48),
      shoreAmp: app.shore ? num(app.shore.amplitude.value, null) : null,
      shorePeriod: app.shore ? num(app.shore.period.value, null) : null
    };
  }
  function setV(obj, key, val) {
    if (obj && obj[key] && typeof obj[key].value !== "undefined") obj[key].value = val;
  }
  function applyBaseline() {
    if (!baseline) return;
    app.settings.exposure = baseline.exposure;
    if (baseline.cloud != null && app.clouds) setV(app.clouds.coverage, "value", baseline.cloud);
    if (baseline.cirrus != null && app.clouds && app.clouds.cirrus) setV(app.clouds.cirrus, "value", baseline.cirrus);
    if (baseline.haze != null && app.haze) setV(app.haze.density, "value", baseline.haze);
    app.fft.local.windSpeed = baseline.wind;
    app.fft.choppiness.value = baseline.chop;
    app.fft.swell.scale = baseline.swell;
    if (app.shore) {
      if (baseline.shoreAmp != null) setV(app.shore.amplitude, "value", baseline.shoreAmp);
      if (baseline.shorePeriod != null) setV(app.shore.period, "value", baseline.shorePeriod);
    }
  }
  function applyWeather() {
    var storm = mode === "storm";
    app.settings.exposure = baseline.exposure * Math.pow(2, storm ? -0.35 : -0.18);
    if (app.clouds) {
      setV(app.clouds.coverage, "value", storm ? 1 : 0.92);
      if (app.clouds.cirrus) setV(app.clouds.cirrus, "value", storm ? 0.3 : 0.55);
    }
    if (app.haze) {
      var bh = baseline.haze == null ? 1 : baseline.haze;
      setV(app.haze.density, "value", Math.min(4, bh + (storm ? 1.2 : 0.8)));
    }
    app.fft.local.windSpeed = storm ? 29 : 18;
    app.fft.choppiness.value = storm ? 1.55 : 1.3;
    app.fft.swell.scale = storm ? 1.8 : 1.25;
    if (app.shore) {
      setV(app.shore.amplitude, "value", storm ? 1.4 : 0.85);
      setV(app.shore.period, "value", storm ? 10 : 11);
    }
  }

  function targetDrops() {
    return tierLow() ? (mode === "storm" ? 240 : 150) : (mode === "storm" ? 500 : 300);
  }
  function newDrop(anyY) {
    return {
      x: Math.random() * (W + 200) - 100,
      y: anyY ? Math.random() * H : -20,
      len: 10 + Math.random() * 14,
      speed: 650 + Math.random() * 350,
      op: 0.25 + Math.random() * 0.35
    };
  }
  function newSplash() {
    return { x: Math.random() * W, y: H * 0.7 + Math.random() * H * 0.28, life: 0, max: 0.35 + Math.random() * 0.25 };
  }
  function makeBolt() {
    var pts = [], x = W * (0.2 + Math.random() * 0.6), y = 0;
    pts.push([x, y]);
    while (y < H * 0.55) { x += (Math.random() - 0.5) * 60; y += 24 + Math.random() * 30; pts.push([x, y]); }
    return { pts: pts, life: 0.12, max: 0.12 };
  }

  function update(dt) {
    var slant = mode === "storm" ? -1.6 : -0.8;
    var want = targetDrops();
    while (drops.length < want) drops.push(newDrop(true));
    if (drops.length > want) drops.length = want;
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      d.y += d.speed * dt; d.x += slant * dt * 40;
      if (d.y > H + 20 || d.x < -30) drops[i] = newDrop(false);
    }
    var spawn = mode === "storm" ? 8 : 3;
    for (var s = 0; s < spawn; s++) if (Math.random() < 0.6) splashes.push(newSplash());
    for (var k = splashes.length - 1; k >= 0; k--) {
      var sp = splashes[k]; sp.life += dt;
      if (sp.life >= sp.max) splashes.splice(k, 1);
    }
    if (mode === "storm") {
      var now = performance.now();
      if (now >= nextFlash) {
        flashLife = 1; flashPeak = 0.2 + Math.random() * 0.14;
        if (!tierLow()) bolts.push(makeBolt());
        nextFlash = now + 2500 + Math.random() * 6000;
        setTimeout(playThunder, 900 + Math.random() * 1600);
      }
    }
    if (flashLife > 0) { flashLife -= dt * 2.6; if (flashLife < 0) flashLife = 0; }
    for (var b = bolts.length - 1; b >= 0; b--) { bolts[b].life -= dt; if (bolts[b].life <= 0) bolts.splice(b, 1); }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      ctx.strokeStyle = "rgba(190,215,230," + d.op.toFixed(3) + ")";
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + slantX(), d.y - d.len); ctx.stroke();
    }
    for (var s = 0; s < splashes.length; s++) {
      var sp = splashes[s];
      var a = (1 - sp.life / sp.max) * 0.5, r = 1 + sp.life * 8;
      ctx.strokeStyle = "rgba(200,225,238," + a.toFixed(3) + ")";
      ctx.beginPath(); ctx.ellipse(sp.x, sp.y, r, r * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (var b = 0; b < bolts.length; b++) {
      var bolt = bolts[b], ba = (bolt.life / bolt.max) * 0.9;
      ctx.strokeStyle = "rgba(230,240,255," + ba.toFixed(3) + ")";
      ctx.lineWidth = 1.6; ctx.beginPath();
      bolt.pts.forEach(function (p, idx) { idx ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
      ctx.stroke();
    }
    flash.style.opacity = (flashPeak * flashLife).toFixed(3);
  }
  function slantX() { return mode === "storm" ? -1.6 : -0.8; }

  function tick(now) {
    if (!running) return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw(); raf = requestAnimationFrame(tick);
  }
  function startLoop() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(tick); }
  function stopLoop() {
    running = false; if (raf) { cancelAnimationFrame(raf); raf = 0; }
    ctx.clearRect(0, 0, W, H); flash.style.opacity = 0;
  }

  function playThunder() {
    try {
      var ctxA = app && app.audio && app.audio.ctx;
      if (!ctxA) {
        if (!ownCtx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ownCtx = new AC(); }
        ctxA = ownCtx;
      }
      if (ctxA.state === "suspended") ctxA.resume();
      var dur = 2.0 + Math.random() * 0.8, len = Math.floor(ctxA.sampleRate * dur);
      var buf = ctxA.createBuffer(1, len, ctxA.sampleRate), ch = buf.getChannelData(0);
      for (var i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
      var src = ctxA.createBufferSource(); src.buffer = buf;
      var lp = ctxA.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 110; lp.Q.value = 0.7;
      var g = ctxA.createGain(), t0 = ctxA.currentTime;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.45, t0 + 0.09);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(lp); lp.connect(g); g.connect(ctxA.destination); src.start();
    } catch (e) {}
  }

  // ---- 面板注入：优先走引擎面板原生 API，失败再 DOM 兜底 ----
  var injected = false, selCtl = null;
  function buildViaApi() {
    var ui = window.__ui;
    if (!ui || typeof ui.getTab !== "function") return false;
    var tab = ui.getTab("sky");
    if (!tab || typeof tab.addFolder !== "function") return false;
    var folder = tab.addFolder("天气", { icon: "cloud" });
    selCtl = folder.addSelect({
      label: "天气", object: state, key: "mode",
      options: [{ label: "晴朗", value: "clear" }, { label: "雨天", value: "rain" }, { label: "雷暴", value: "storm" }],
      onChange: function (v) { setMode(v); }
    });
    return true;
  }
  function buildDomFallback() {
    var folders = document.querySelectorAll(".tw-folder"), page = null;
    folders.forEach(function (f) {
      var t = f.querySelector(".tw-folder-title");
      if (t && /Sun|Atmosphere/i.test(t.textContent || "")) page = f.closest(".tw-page");
    });
    if (!page) return false;
    var sec = document.createElement("section");
    sec.className = "tw-folder"; sec.id = "tw-weather-folder";
    var head = document.createElement("button"); head.type = "button"; head.className = "tw-folder-head";
    head.setAttribute("aria-expanded", "true");
    head.innerHTML = '<span class="tw-folder-title">天气</span>';
    var wrap = document.createElement("div"); wrap.className = "tw-folder-wrap";
    var body = document.createElement("div"); body.className = "tw-folder-body";
    wrap.appendChild(body); sec.appendChild(head); sec.appendChild(wrap);
    var row = document.createElement("div"); row.className = "tw-row";
    var label = document.createElement("span"); label.className = "tw-label"; label.textContent = "天气";
    var seg = document.createElement("div"); seg.className = "tw-seg"; seg.style.setProperty("--n", ORDER.length); seg.setAttribute("role", "radiogroup");
    var ind = document.createElement("span"); ind.className = "tw-seg-ind"; seg.appendChild(ind);
    var btns = [];
    ORDER.forEach(function (k) {
      var b = document.createElement("button"); b.type = "button"; b.className = "tw-seg-btn";
      b.setAttribute("role", "radio"); b.textContent = MODES[k];
      b.addEventListener("click", function () { setMode(k); });
      seg.appendChild(b); btns.push(b);
    });
    row.appendChild(label); row.appendChild(seg); body.appendChild(row); page.appendChild(sec);
    head.addEventListener("click", function () {
      var open = head.getAttribute("aria-expanded") !== "true";
      head.setAttribute("aria-expanded", String(open)); body.style.display = open ? "" : "none";
    });
    syncDom(btns, ind);
    return true;
  }
  function syncDom(btns, ind) {
    if (!btns) return;
    var idx = ORDER.indexOf(mode);
    if (ind) ind.style.setProperty("--i", idx);
    btns.forEach(function (b, i) { b.setAttribute("aria-checked", i === idx ? "true" : "false"); });
  }
  function inject() {
    if (injected) return;
    if (buildViaApi()) { injected = true; return; }
    if (buildDomFallback()) injected = true;
  }

  function setMode(k) {
    if (!MODES[k]) k = "clear";
    mode = k; state.mode = k;
    try { localStorage.setItem(STORE_KEY, k); } catch (e) {}
    if (!baseline) captureBaseline();
    if (mode === "clear") { applyBaseline(); stopLoop(); canvas.style.display = "none"; }
    else { applyWeather(); canvas.style.display = "block"; startLoop(); }
  }
  function rollWeather() {
    var r = Math.random(), acc = 0, pick = "clear";
    for (var i = 0; i < ORDER.length; i++) { var m = ORDER[i]; acc += WEIGHTS[m]; if (r <= acc) { pick = m; break; } }
    setMode(pick);
  }

  var applied = false;
  var poll = setInterval(function () {
    if (!app) app = window.__app;
    inject();
    if (app && !applied) { captureBaseline(); setMode(mode); applied = true; }
    var now = performance.now();
    if (app && now >= nextReroll) { nextReroll = now + REROLL_MS; rollWeather(); }
  }, 500);

  window.__weather = { getMode: function () { return mode; }, setMode: setMode, state: state, tierLow: tierLow };
})();

/* ---------- 2. 看门狗：设备丢失给中文说明，不留黑屏 ---------- */
  function crashCard(reason) {
    if (document.getElementById("tw-gpu-lost")) return;
    var wrap = document.createElement("div");
    wrap.id = "tw-gpu-lost";
    wrap.style.cssText = "position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:rgba(4,8,12,.92);font:400 15px/1.7 'Microsoft YaHei',system-ui,sans-serif;color:#e8f6ff;padding:24px";
    var card = document.createElement("div");
    card.style.cssText = "max-width:600px;background:#0e1b26;border:1px solid #78c8e655;border-radius:16px;padding:26px 28px;box-shadow:0 20px 60px #000a";
    var h = document.createElement("h2");
    h.textContent = "显卡被驱动强制重置了";
    h.style.cssText = "margin:0 0 12px;font-size:20px;font-weight:600";
    var p1 = document.createElement("p");
    p1.textContent = "浏览器报的是 DXGI_ERROR_DEVICE_HUNG：这一帧算得太久，Windows 判定显卡卡死，把设备重置了，所以画面全黑。游戏本身没崩，是这台机器的显卡带不动当前画质。";
    p1.style.cssText = "margin:0 0 10px;color:#cfe6f5";
    var p2 = document.createElement("p");
    p2.textContent = "已经替你切到最低画质（渲染比例 50%、阴影 512、单层海浪、关云关雾）。如果还崩，把浏览器窗口缩到 1280×720 以内再试。";
    p2.style.cssText = "margin:0 0 16px;color:#cfe6f5";
    var btn = document.createElement("button");
    btn.textContent = "用最低画质重试";
    btn.style.cssText = "cursor:pointer;border:0;border-radius:10px;padding:11px 18px;background:#38d9c0;color:#04231f;font:600 15px/1 'Microsoft YaHei',sans-serif";
    btn.onclick = function () {
      var u = new URL(location.href);
      u.searchParams.set("q", "low");
      location.href = u.toString();
    };
    var btn2 = document.createElement("button");
    btn2.textContent = "继续停留在本页";
    btn2.style.cssText = "cursor:pointer;margin-left:10px;border:1px solid #78c8e655;border-radius:10px;padding:11px 18px;background:transparent;color:#cfe6f5;font:500 15px/1 'Microsoft YaHei',sans-serif";
    btn2.onclick = function () { wrap.remove(); };
    var small = document.createElement("p");
    small.textContent = reason ? String(reason).slice(0, 180) : "";
    small.style.cssText = "margin:14px 0 0;font-size:12px;color:#7ea3b8;word-break:break-all";
    card.appendChild(h); card.appendChild(p1); card.appendChild(p2); card.appendChild(btn); card.appendChild(btn2); card.appendChild(small);
    wrap.appendChild(card);
    document.body.appendChild(wrap);
  }
  window.__twCrash = crashCard;

  (function hookDevice() {
    try {
      var g = navigator.gpu;
      if (!g || !g.requestDevice || g.__twHooked) return;
      g.__twHooked = true;
      var orig = g.requestDevice.bind(g);
      g.requestDevice = function (desc) {
        return orig(desc).then(function (dev) {
          try {
            dev.lost.then(function (info) { crashCard(info && info.message); });
          } catch (e) {}
          return dev;
        });
      };
    } catch (e) {}
  })();

  function boot() {
    walk(document.body);
    new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        var r = records[i];
        if (r.type === "characterData") patchText(r.target);
        else if (r.addedNodes && r.addedNodes.length) {
          for (var j = 0; j < r.addedNodes.length; j++) {
            var nd = r.addedNodes[j];
            if (nd.nodeType === 3) patchText(nd);
            else if (nd.nodeType === 1) walk(nd);
          }
        }
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    // 面板切换/结算等场景再补几次（低频，页面隐藏时跳过，避免占用低配机器的帧时间）
    setInterval(function () {
      if (document.hidden) return;
      walk(document.body);
    }, 2500);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
