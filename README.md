# JBY Liquid Glass (Desktop Control Center · `v3.2.2`)

Dual-app **iOS 26 / S26 Clear Liquid Glass & HarmonyOS 7 Fluid Physics** desktop application for **OpenAI Codex Desktop** (`127.0.0.1:9335`) and **Antigravity Desktop** (`127.0.0.1:9235`), powered by one unified system tray daemon, one shared theme & optical preset library, and zero-console direct-click native app launchers.

> 双端一体化液态玻璃桌面皮肤应用（`v3.2.2`）：同时支持 **OpenAI Codex** 与 **Antigravity**，共享主题库与光学预设，支持商店主题包导入一键自动液态玻璃化、单端/双端独立切换与推送、真正零终端弹窗（`CreateNoWindow = true`）静默后台守护、ChatGPT 最大化启动与无闪烁 Studio 调校。

---

## Key Capabilities · 核心能力

1. **GPU-First 144Hz Architecture & Apple iOS 26 Gaussian Motion（贯穿设计的 GPU 满帧 144Hz 架构 · iOS 26 硬件高斯模糊 · Antigravity 发光脉冲停止键）**
   - **GPU-First 144Hz Compositor Engine（核心设计思想）**：一切高频交互与流光动画必须卸载至 GPU 合成线程（`transform` / `opacity` / 硬件 `backdrop-filter: blur()`），严禁在 rAF/`pointermove` 中触发同步 Layout、继承 CSS 变量整树样式重算或 CPU `drop-shadow` 重绘。
     - **1-Pass Snell 折射**：全量玻璃槽位统一单通道 `<feDisplacementMap>`（零 `feColorMatrix`/`feBlend`，GPU 像素填充率提升 **8×**），晶透棱镜彩边由零开销 CSS Fresnel 倒角渐变呈现；
     - **100% GPU 合成动效**：`contain: strict` 叶子层 `.ds-lg-bevel-pl` 棱边点光（0.00px 漂移 + 零全树重算）、`~52ms` 瞬时跟手纯 `translate3d` 悬浮胶囊（零帧内 `width/height` 重排）、纯 GPU `transform: rotate` 主题自适应彗星流光（零 `@property` CPU 重绘、零硬编码紫色）；
     - **Antigravity 对齐发光脉冲停止键**：任务运行中停止/暂停按钮点亮主题珠光核并驱动双波交错 GPU 声纳脉冲光环（`ds-lg-stop-breathe` + `ds-lg-stop-sonar`）；
     - **实测 CDP 性能提升（Intel Arc D3D11 @ `dpr=2`）**：42 步快速划过侧栏 **P95 延迟从 `10.0ms` 降至 `1.6ms`（6.25× 提速）**、最高峰值压至 **`6.8ms`（全程稳锁 144Hz `6.94ms` 帧预算）**、`ScriptMs` 下降 **70.4%**、`RecalcStyleMs` 下降 **66.8%**、总 `TaskMs` 下降 **67.7%**。
   - **Apple iOS 26 Hardware GPU Gaussian Blur（iOS 26 高斯模糊体系）**：
     - 所有弹出子菜单、上下文菜单与浮层采用硬件 GPU 高斯磨砂（`backdrop-filter: blur(16px~18px) saturate(1.88)`）与 `175ms` iOS 26 高斯去模糊聚焦入场（`ds-ios26-menu-in`）；
     - 跨模式/跨内容切换（`聊天 ↔ 工作`、`ChatGPT ↔ Codex`、侧栏切页/切会话、设置切页签）自动触发 `205ms` GPU 高斯聚焦显影（`ds-ios26-view-in`），结束即刻释放滤镜零常驻开销。

2. **Dual-App Optical Parity & Isolation（双端等比光学与独立切肤 · `v3.2.2` ChatGPT/Codex 液态玻璃与守护稳定性精修）**
   - Shared library in `%LOCALAPPDATA%\JBYLiquidGlass\{themes,thumb-cache,images}\` while Codex (`active-theme\`, `dream-skin-plugin.json`) and Antigravity (`antigravity\`) retain completely independent active themes and per-zone tuning.
   - **ChatGPT / Codex Desktop Optical Polish**：清除主区原生 `[data-app-shell-surface-backing]` 幽灵圆角边框；Work 下方 `workRail` 与 Codex 上方 `codexRail` 采用精确圆弧互补 `clip-path: path(...)` 消除左右角缝；消除弹出菜单悬停水平滚动条与闪烁；设置窗口对齐 Antigravity 发光纯白外框与柔和泛光并修复行内文字贴边与搜索双框。
   - **Zero-Popup Headless Guard & Maximized Launch（零终端弹窗守护与默认最大化启动）**：全面改用 `.NET ProcessStartInfo`（`UseShellExecute = $false; CreateNoWindow = $true`）取代裸 `Start-Process -WindowStyle Hidden`，彻底杜绝 Windows 11 Windows Terminal 凭空弹窗；修复后台常驻无窗体 `ChatGPT.exe` 触发的自重启死循环（可见窗口前置门禁 + 实时 watcher 检测 + 20 秒会话保护 + 失败指数退避 + 静默回滚）；修复 Win32 `SW_RESTORE(9)` 误缩窗口缺陷并补齐最大化启动链路；统一残余旧称为 **`JBY Liquid Glass`**。
   - Antigravity overlay composer architecture (`[data-testid="autoscroll-viewport"]` flowing underneath `.surface-composer-card` with live SVG Snell refraction), 24px Crystal Island sidebar (`data-dream-lg-gpu="1"`), WebGL2 backdrop tiles, and HarmonyOS 7 spring motion.

3. **Store Theme ZIP Auto-Conversion & Dual Push（商店包自动转液态玻璃与双端推送）**
   - `scripts\import-theme-zip.ps1` accepts any third-party/store `.zip` theme, automatically injects `"liquidGlass": true` and full-bleed art hints, samples primary & secondary accent highlights from the wallpaper, strips conflicting heavy opaque/blur overrides in `theme.css` (backing up `theme.original.css`), generates dual-end thumbnails, and pushes to **Both / Antigravity / Codex / Library Only**.

4. **Shared Optical Presets & Default Preset Inheritance（共享光学预设与全局默认继承）**
   - `assets\optical-presets.mjs` manages `%LOCALAPPDATA%\JBYLiquidGlass\optical-presets.json` across both floating Crystal Studios (`Ctrl+Shift+D`) and the desktop WPF manager.
   - Save custom or auto-numbered presets (`预设 1`, `预设 2`, ...), switch in one click, delete, or mark any preset as **Default** (`defaultPresetId`) so new/unconfigured themes on either Codex or Antigravity automatically inherit your tuned optical parameters (global + per-zone).

5. **Manual-Launch-Only Control & Flicker-Free Studio (`v3.2.2+`)（独立按需启动 & 零闪烁 Studio 调校）**
   - `JBY Liquid Glass` only launches when explicitly opened via its own shortcut (`JBY Liquid Glass.lnk`, invoking `C:\Windows\System32\conhost.exe --headless`). Launching **Antigravity** or **ChatGPT (Codex)** natively no longer co-launches JBY Liquid Glass, its system tray, or background CDP watchers (opt-in co-launch remains available via `-CoLaunchJby` on `launch-*-with-jby.ps1`).
   - Antigravity floating Crystal Studio (`Ctrl+Shift+D`) syncs file timestamps on RPC writes and pushes external parameter/preset updates in-place without tearing down the Shadow DOM or WebGL2 sidebar tiles, preserving `.body.scrollTop` and eliminating sidebar flicker.
   - Windows 11 Smart App Control compatible launcher (`app\launch-jby-liquid-glass.ps1`) hosts the WPF UI (`app\JBYLiquidGlass.cs`) under Windows-signed `powershell.exe -STA`.

---

## Project Layout · 目录结构

- `app\JBYLiquidGlass.cs` & `app\launch-jby-liquid-glass.ps1` — Native dual-app WPF control center & Smart App Control safe host (`app\build-app.ps1` builds optional standalone `.exe`)
- `scripts\tray-jby-liquid-glass.ps1` — Unified single-instance tray & Auto-Guard daemon
- `scripts\injector.mjs` & `assets\{renderer-inject.js,dream-skin.css,selectors.json,theme-preferences.mjs}` — Codex CDP & Liquid Glass engine
- `scripts\antigravity-injector.mjs` & `assets\{antigravity-inject.js,antigravity-skin.css,antigravity-selectors.json,antigravity-preferences.mjs}` — Antigravity CDP & Liquid Glass engine
- `assets\optical-presets.mjs` — Shared cross-app optical presets & default preset resolver
- `scripts\import-theme-zip.ps1` — Theme ZIP extractor, auto-Liquid-Glass converter, thumbnailer & pusher
- `scripts\{launch-antigravity-with-jby.ps1,launch-codex-with-jby.ps1}` — Direct-click app launchers
- `installer\{setup-bootstrap.ps1,jby-liquid-glass.iss,install.cmd}` — Windows bootstrap & Inno Setup packaging
- `references\pitfalls-and-rules.md` — Complete production guardrails & postmortems (Rules 1–41), including the **Rule 41 GPU-First 144Hz Architecture & Lag Root-Cause Analysis**, Rule 39 element-bound lighting law, Rule 40 theme-adaptive prism & circular-arc rail docking, and v3.0–v3.2 stability rules

---

## Engineering Lessons & Pitfalls · 工程踩坑与开发红线

Before modifying CSS layers, SVG Snell refraction, or CDP injection logic, read [**`references/pitfalls-and-rules.md`**](references/pitfalls-and-rules.md). It records both the v3.0–v3.2 production stability rules and the full technical postmortems of every major rendering & performance failure — including:

- **GPU-First 144Hz Lag Postmortem & Permanent Hard Gates (Rule 41)**: full CDP root-cause breakdown of the 5 severe ChatGPT frame-killers (8-pass RGB SVG filter bomb, 144Hz inherited CSS var subtree invalidation, rAF `width/height` & `:hover` `border-width` layout thrash, main-thread `@property` + 3× `drop-shadow` aurora, and Chromium/Skia `<nav>` `contain: layout` paint drop) + mandatory GPU-compositor laws (`P95 <= 4ms`, `0` `feColorMatrix`/`feBlend`, hardware iOS 26 Gaussian blur on submenus & transitions).
- **Zero External Canvas Borders & Exact Circular-Arc Docked Rails (Rules 39–40)**: why `#ds-lg-fx-canvas` caused inset squares and Top Layer refraction drift, why hardcoded purple aurora & menu horizontal scrollbars broke immersion, and how element-bound `contain: strict` lighting + `clip-path: path(...)` eliminate every seam.

- **`<main>` `clip-path: border-box` Backdrop Root Wall (Rule 12)**: why `backdrop-filter: url("#ds-lg-lens-...")` inside ChatGPT's main surface sampled an empty buffer instead of `<body>` wallpaper.
- **Artificial Opaque `backing` & Over-Scaled Displacement (Rule 13)**: why `backing: 0.19~0.28`, hardcoded blur clamps, and `scale = 84` created milky frost and center folding.
- **`adoptedStyleSheets` `@property` & `@starting-style` Freeze (Rule 14)**: why the running-task aurora stayed invisible (`opacity: 0`) until explicit `CSS.registerProperty()` and `@layer dreamskin-accessibility` promotion.
- **Missing `SHARED_FILTERS`, Hidden SPA Page Transitions & `objectBoundingBox` Units (Rule 15)**: why message bubbles & `+` menus dropped lenses across route switches and long cards.
- **Tailwind `[class*="bg-secondary"]` Substring Collision & Native `[popover]` Double-Glass (Rule 16)**: why all 15 Settings nav tabs lit up orange and native menus broke anchor positioning.
- **Occluded-Window Verification & Mandatory CDP Visual Gate (Rules 17–19)**: Win32 foreground activation fix for `renderer-verification-failed`, dual-app `antigravity-*` isolation, and mandatory multi-view live screenshot checks.

---

## Installation & Build · 安装与构建

```powershell
# Smoke-test / launch the WPF Control Center (Smart App Control safe)
powershell -NoProfile -STA -ExecutionPolicy RemoteSigned -File .\app\launch-jby-liquid-glass.ps1

# Optional: compile standalone JBYLiquidGlass.exe
powershell -NoProfile -ExecutionPolicy Bypass -File .\app\build-app.ps1

# Verify runtime engines (requires Node.js >= 20)
node .\scripts\injector.mjs --self-test
node .\scripts\antigravity-injector.mjs --self-test
node .\scripts\antigravity-injector.mjs --check-payload
```
