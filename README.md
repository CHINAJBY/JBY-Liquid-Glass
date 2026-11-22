# JBY Liquid Glass (Desktop Control Center · `v3.2.2`)

Dual-app **iOS 26 / S26 Clear Liquid Glass & HarmonyOS 7 Fluid Physics** desktop application for **OpenAI Codex Desktop** (`127.0.0.1:9335`) and **Antigravity Desktop** (`127.0.0.1:9235`), powered by one unified system tray daemon, one shared theme & optical preset library, and zero-console direct-click native app launchers.

> 双端一体化液态玻璃桌面皮肤应用（`v3.2.2`）：同时支持 **OpenAI Codex** 与 **Antigravity**，共享主题库与光学预设，支持商店主题包导入一键自动液态玻璃化、单端/双端独立切换与推送、真正零终端弹窗（`CreateNoWindow = true`）静默后台守护、ChatGPT 最大化启动与无闪烁 Studio 调校。

---

## Key Capabilities · 核心能力

1. **Dual-App Optical Parity & Isolation（双端等比光学与独立切肤 · `v3.2.2` ChatGPT/Codex 液态玻璃与守护稳定性精修）**
   - Shared library in `%LOCALAPPDATA%\JBYLiquidGlass\{themes,thumb-cache,images}\` while Codex (`active-theme\`, `dream-skin-plugin.json`) and Antigravity (`antigravity\`) retain completely independent active themes and per-zone tuning.
   - **ChatGPT / Codex Desktop v3.6 Optical Polish**：清除主区原生 `[data-app-shell-surface-backing]` 幽灵圆角边框；重构单环 `::after` 丝滑晶透彗星流光（彻底移除诡异小白条与三环叠加）；薄壁单调折射公式 + 亮色 4 段立体光晕与深冰接触线 + SVG 并集无内缝 GPT Work 悬浮阴影 + Codex 顶部嵌入玻璃底座；设置窗口对齐 Antigravity 发光纯白外框与柔和泛光并修复行内文字贴边与搜索双框。
   - **Zero-Popup Headless Guard & Maximized Launch（零终端弹窗守护与默认最大化启动）**：全面改用 `.NET ProcessStartInfo`（`UseShellExecute = $false; CreateNoWindow = $true`）取代裸 `Start-Process -WindowStyle Hidden`，彻底杜绝 Windows 11 Windows Terminal 凭空弹窗；修复后台常驻无窗体 `ChatGPT.exe` 触发的自重启死循环（可见窗口前置门禁 + 实时 watcher 检测 + 20 秒会话保护 + 失败指数退避 + 静默回滚）；修复 Win32 `SW_RESTORE(9)` 误缩窗口缺陷并补齐最大化启动链路；统一残余旧称为 **`JBY Liquid Glass`**。
   - Antigravity overlay composer architecture (`[data-testid="autoscroll-viewport"]` flowing underneath `.surface-composer-card` with live SVG Snell refraction), 24px Crystal Island sidebar (`data-dream-lg-gpu="1"`), WebGL2 backdrop tiles, and HarmonyOS 7 spring motion.

2. **Store Theme ZIP Auto-Conversion & Dual Push（商店包自动转液态玻璃与双端推送）**
   - `scripts\import-theme-zip.ps1` accepts any third-party/store `.zip` theme, automatically injects `"liquidGlass": true` and full-bleed art hints, samples primary & secondary accent highlights from the wallpaper, strips conflicting heavy opaque/blur overrides in `theme.css` (backing up `theme.original.css`), generates dual-end thumbnails, and pushes to **Both / Antigravity / Codex / Library Only**.

3. **Shared Optical Presets & Default Preset Inheritance（共享光学预设与全局默认继承）**
   - `assets\optical-presets.mjs` manages `%LOCALAPPDATA%\JBYLiquidGlass\optical-presets.json` across both floating Crystal Studios (`Ctrl+Shift+D`) and the desktop WPF manager.
   - Save custom or auto-numbered presets (`预设 1`, `预设 2`, ...), switch in one click, delete, or mark any preset as **Default** (`defaultPresetId`) so new/unconfigured themes on either Codex or Antigravity automatically inherit your tuned optical parameters (global + per-zone).

4. **Zero-Console Direct-Click App Launchers & Flicker-Free Studio (`v3.1.1`)（无终端静默拉起 & 零闪烁 Studio 调校）**
   - Optimized `Antigravity`, `ChatGPT (Codex)`, and `JBY Liquid Glass` shortcuts invoke inbox `C:\Windows\System32\conhost.exe --headless` so Windows 11 Windows Terminal never opens a taskbar console window, while background tray/watcher daemons stay strictly inside the bottom-right system tray.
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
- `references\pitfalls-and-rules.md` — Historical production guardrails (Rules 1–11), `v3.2.1` ChatGPT/Codex Liquid Glass postmortem (Rules 12–19), and `v3.2.2` optical/daemon/window rules (Rules 20–27)

---

## Engineering Lessons & Pitfalls · 工程踩坑与开发红线

Before modifying CSS layers, SVG Snell refraction, or CDP injection logic, read [**`references/pitfalls-and-rules.md`**](references/pitfalls-and-rules.md). It records both the v3.0–v3.2 production stability rules and the full technical postmortem of why earlier multi-agent iterations on ChatGPT/Codex failed to produce visible Liquid Glass refraction — including:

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
