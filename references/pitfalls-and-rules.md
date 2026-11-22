# JBY Liquid Glass · 工程踩坑复盘与生产红线（Pitfalls & Production Rules）

本文档沉淀本项目在 **OpenAI Codex / ChatGPT Desktop** 与 **Antigravity Desktop** 双端液态玻璃（iOS 26 / S26 Clear Liquid Glass & HarmonyOS 7）长期演进中的核心架构规律与真实故障复盘。任何开发者或 AI Agent 在改动皮肤样式、注入器或光学参数前，**必须先通读本文档**，避免重复踩进已经验证过的深坑。

---

## 一、历史生产稳定性红线（v3.0 ~ v3.2 沿袭规则）

1. **严禁在样式或观察器中使用 `:has(*)` 或 `document.querySelectorAll("*")`**：
   - 单条 `:has(*)` 在高频 DOM 变更下会引发数秒级 UI 卡死（`predicateMs > 12s`）。请改用 `:empty` / `:not(:empty)` 或显式 `data-dream-lg-*` 标记，并严格拦截 `branch.selector === "*"`。
2. **`partObserver` 必须保持严格结构化**：
   - 忽略 `#codex-dream-skin-plugin-host`、`#ds-lg-svg-defs`、`#ds-lg-fx-canvas`、`.ProseMirror`、`[contenteditable="true"]`、纯文本变更、`style` 属性动画变更以及 `data-dream-*` / `data-ds-*` 属性，节流间隔 `>= 120ms`。
3. **液态玻璃通用覆写必须位于 `@layer dreamskin-accessibility`**：
   - 安全 CSS 验证器会将社区皮肤的 `theme.css` 包装在 `@layer dreamskin-community` 内并带 `!important`。按 CSS Cascade Layers 规范，带 `!important` 的**先声明层**优先级更高（`@layer dreamskin-accessibility, dreamskin-community;`），因此所有液态玻璃核心规则必须放在 `dreamskin-accessibility` 层才能稳定压制社区皮肤。
4. **纯白与高亮背景上的光学中性化原则**：
   - 不要在半透明输入框或弹窗上强叠深色暗影或高饱和固定色罩，让实时 `<feDisplacementMap>` 镜片自然折射底层内容。
5. **Chromium SVG `<feDisplacementMap>` 必备参数**：
   - `<filter>` 必须设置 `color-interpolation-filters="sRGB"`（默认 `linearRGB` 会偏移中性灰 `128` 导致整体画面漂移）。
   - 严禁用 `display: none` 隐藏 `<svg>` 定义节点，应使用离屏定位（`position:fixed;left:-9999px;width:0;height:0;opacity:0`）。
   - 倒角最外侧 `14%` 必须做平滑归零淡出（`edgeFade = min(1, t / 0.14)`），防止四角像素捏合撕裂。
6. **严禁 `background-attachment: fixed`、裸 `div:has(...)` 与未分层 `blur()` 强覆盖**：
   - `background-attachment: fixed` 与宽泛的 `main div:has(...)` 会在设置页切栏时触发整树 `RecalcStyle` 与重绘卡顿；壁纸一律使用 `scroll !important`，切勿用裸 `backdrop-filter: blur(...) !important` 覆盖掉 `var(--ds-lg-lens-*)`。
7. **长输出卡（`>1100px`）与原生滑块指示器防冲突**：
   - 超过 `1100px` 的长卡片需分段生成位移贴图；`rescanSegTracks()` 必须跳过已自带 `:scope > [class*="indicator-"]` 的 `[role="group"]`（如原生「聊天 | 工作」切换胶囊），防止叠加双层白块。
8. **零 `pointermove` 样式重排、窄作用域谓词缓存与零 `innerHTML` 整树重建**：
   - 严禁在 `pointermove` 中写入 CSS 自定义属性；将 `:has(input[type="text"])` 等窄谓词隔离出 `<html>`/`<body>` 避免全局样式重算；Floating Studio 更新参数时不销毁 Shadow DOM 与 WebGL2 侧栏贴图，保留 `.body.scrollTop`。
9. **Windows Store ACL 与零业务类污染（`businessClassPollution === 0`）**：
   - 严禁修改 `C:\Program Files\WindowsApps\OpenAI.Codex*` 任何受保护应用文件；严禁给宿主 DOM 注入以 `dream-` 或 `codex-dream-skin` 开头的业务类名（验证器强制校验 `businessClassPollution === 0`）。
10. **严格保留三态输入框原生轮廓（Chat / GPT Work / Codex）**：
    - Chat 保留单层胶囊；GPT Work（`[data-dream-lg-surface="work-composer"]`）通过 `syncWorkOutline()` 将上部输入区与下部「选择项目 / 文件 / 插件」工具栏合成为一个无接缝双段轮廓，并清除内部 `[data-composer-body]` 残余边框，绝不改乱原有布局指标；Codex 保留顶部「此计算机 / 选择项目」工具栏与下方多行输入框的原生形态。
11. **禁止在多函数 `backdrop-filter` 中传入 `none` 作为回退值**：
    - `backdrop-filter: none blur(...)` 会被 Chromium 整条判为语法无效并关闭全部模糊与饱和度；CSS 回退值与禁用镜片 JS 路径一律写 `blur(0px)`。

---

## 二、ChatGPT Desktop Liquid Glass v3.5 深度踩坑复盘（为什么此前多轮修改“几乎看不出变化”？）

在 `v3.2.0` 之后至 `v3.2.1` 重构前，经历过多轮跨对话/多代理修补，但 ChatGPT 桌面端始终呈现“输入框发糊无液态折射、用户气泡平淡灰白、弹窗部分生效部分实白、设置窗错乱、工作流光不亮”的状态。以下 8 条为经实时 CDP (`127.0.0.1:9335`) DOM/计算样式取证与实窗截图逐项证实的根本原因与硬性规则：

### 12. 【头号真凶】`<main data-app-shell-main-surface>` 的 `clip-path: border-box` 建立了 Chromium `Backdrop Root` 水泥墙
- **故障现象**：无论把 `composer`、`bubble`、`writing` 或内联 `+` 菜单的 `backdrop-filter: url("#ds-lg-lens-...")`、折射倍数或透明度怎么调大，界面上始终是死板平光的灰白矩形，**完全看不到壁纸纹理和正文在玻璃边缘产生弯曲折射**。
- **根本原因**：
  - ChatGPT 桌面端把全屏壁纸（`--dream-skin-art`）绘制在 `<body>` 上。
  - 然而主界面容器 `<main data-app-shell-main-surface="default">` 的原生计算样式同时包含 **`clip-path: border-box`** 与 **`isolation: isolate`**，其直接子包装 `<div class="relative isolate flex min-h-0 flex-1 overflow-hidden">` 也设置了 `isolation: isolate`。
  - 根据 W3C Filter Effects Level 2 与 Chromium Blink `PaintLayer::CreatesBackdropRoot()` 机制，**`clip-path`（非 `none`）会强制截断 `backdrop-filter` 的向上采样链路**。结果 `<main>` 内所有液态玻璃元素只能采样到 `<main>` 内部的透明空缓冲（`rgba(0,0,0,0)`），完全“看不见” `<body>` 上的壁纸。
- **硬性规则**：
  - 必须在 `@layer dreamskin-accessibility` 中精准解除主视图壳的 Backdrop Root 截断：
    ```css
    html[data-dream-skin="active"][data-dream-shell][data-dream-lg="on"]
      main:is(.main-surface, [data-app-shell-main-surface], [class*="MainContentSurface"]),
    html[data-dream-skin="active"][data-dream-shell][data-dream-lg="on"]
      main:is(.main-surface, [data-app-shell-main-surface], [class*="MainContentSurface"]) > div[class*="isolate"] {
      clip-path: none !important;
      isolation: auto !important;
      contain: none !important;
    }
    ```
  - **严禁使用 `main * { clip-path: none !important; }`**，否则会破坏 Work 输入框 `::before` 的 `clip-path: var(--ds-lg-composer-clip)` 以及内嵌浏览器视图裁切。

### 13. 严禁因折射不可见而给 `ZONE_OPTICS` 垫人造雾白 `backing`、锁死高模糊或拉爆 `baseScale`
- **故障现象**：此前多轮修改没定位到第 12 条的 `clip-path` 截断，为了“让玻璃至少能被看见”，在 `renderer-inject.js` 的 `ZONE_OPTICS` 中给 `composer` / `bubble` / `writing` 强加了 `backing: 0.19 ~ 0.28` 的不透明白底保底值，在 `dream-skin.css` 中把所有弹窗模糊硬锁在 `max(..., 4.5px / 6px / 8px)`，又把 SVG 位移 `baseScale` 抬高到 `42 ~ 52`（用户调 `200%` 时 `scale` 飙到 `84 ~ 104`）。
- **直接恶果**：
  1. 用户把透明度拉到 `100%`、模糊拉到 `0%` 时，输入框与气泡仍被强行垫出 `31% ~ 35%` 的雾白浊底与 `5.58px` 强模糊；
  2. 一旦解除 `clip-path` 后，`scale = 84` 叠加过宽的 `bezel`（`0.32 * h`）会把 46px 高的聊天框与 140px 高的 Work 框中心拉出明显的菱形折叠畸变。
- **硬性规则**：
  - `composer` / `bubble` / `writing` 严禁存在不透明 `backing` 保底，保持纯水镜通透；
  - 折射参数控制在 `composer: baseScale 22, bezel 0.22*min(w,h)`、`bubble/popover/attach/slash: baseScale 20, bezel 0.20*min(w,h)`，确保玻璃中心平整清晰、四周倒角立体折射；
  - 仅对覆盖在正文/侧栏密集文字之上的弹出菜单（`popover`/`slash`/`attach` 设 `min 3.5px`）和设置窗（设 `min 6px`）保留轻量可读性衬底，杜绝前后两层黑字重影打架。

### 14. `adoptedStyleSheets` 下 `@property` 动画失效 + `@starting-style` 冻结流光透明度
- **故障现象**：Antigravity 使用 `<style>` 标签注入 CSS 时，任务运行态的绕框流光清晰流畅；而 ChatGPT 端使用 `document.adoptedStyleSheets`（`CSSStyleSheet.replaceSync`）注入后，工作流光完全不显示或计算样式 `opacity` 卡死在 `0`，同时未分层的 `box-shadow` 动画无法压过 `@layer dreamskin-accessibility` 中的 `!important` `box-shadow`。
- **根本原因**：
  1. Chromium 构造样式表内联的 `@property --ds-lg-aurora-angle` 不会被稳定注册，导致 `conic-gradient(from var(--ds-lg-aurora-angle), ...)` 整条属性失效被丢弃；
  2. 流光外层 `.ds-lg-aurora-rim` 使用了 `@starting-style { opacity: 0; }`，在元素刚插入或窗口遮挡/节流时过渡帧不会推进，造成 `rimOp` 长期为 `0`；
  3. 原 `findRunningComposer()` 硬排除了 `[data-composer-rail]`，漏掉了 Goal 模式运行中的目标栏状态，且仅硬编码了 6 套皮肤色板。
- **硬性规则**：
  - 在 `renderer-inject.js` 初始化时必须显式调用 `CSS.registerProperty({ name: "--ds-lg-aurora-angle", syntax: "<angle>", inherits: false, initialValue: "135deg" })`（包裹 `try/catch` 兼容重复注册），CSS 同步保留 `var(--ds-lg-aurora-angle, 135deg)` 兜底；
  - 流光规则全部放入 `@layer dreamskin-accessibility`，禁用 `@starting-style { opacity: 0; }`，改由 `data-dream-lg-running="active"` 直接赋予 `opacity: 1 !important` 与 `drop-shadow` 发光；
  - 使用通用 RGB→HSL 色相分类自动为任意内置或商店导入皮肤生成 `warm` / `cool` / `violet` / `emerald` 差异化流光光谱、方向与周期，并在 `findRunningComposer()` 中完整覆盖 Chat 流式、GPT Work / Goal 目标运行与 Codex 运行态。

### 15. 气泡与 `+` 菜单首帧镜片缺失 + SPA 隐藏页切换漏检 + 长气泡 SVG 坐标错单位 + 挂载帧延迟
- **故障现象**：切换会话或从 Codex 切回 ChatGPT 后，所有用户消息气泡计算样式退化为 `backdrop-filter: blur(0px) ...`；打开 `+` 菜单首帧 `ds-lg-lens-attach` 的 `feImage` `href` 长度为 `0`；切肤瞬间还会出现一帧未挂 `[data-dream-lg-composer]` 的空窗。
- **根本原因**：
  1. `SHARED_FILTERS` 漏掉了 `bubble`、`writing`、`slash`、`attach`，导致 `:root` 上对应 `--ds-lg-lens-*` 为空；
  2. ChatGPT Desktop 通过切 `[data-app-shell-active-page="false"]` / `inert` 缓存路由页面，而 `domObs` 的 `attributeFilter` 未监听这两个属性，已观察气泡在页面重新显示时 `IntersectionObserver` 不会重新补挂镜片；
  3. `setMessageLensMap()` 处理 `h > 1100` 长气泡时把像素值 `top`/`height` 直接写进了 `filterUnits="objectBoundingBox"` 的 `<feImage>`，导致坐标越界失效；
  4. `initLiquidGlassEdition()` 仅异步调用 `requestAnimationFrame(refreshAllOptics)`，窗口处于后台或遮挡时 rAF 被降频至 1Hz。
- **硬性规则**：
  - `SHARED_FILTERS` 必须为**全部分区**预建首帧兜底滤镜；
  - `domObs` 必须监听 `data-app-shell-active-page`、`inert`、`data-streaming`、`data-status`、`data-turn-status`，且 `syncBubbleLenses()` 需主动复核视口内可见气泡；
  - `objectBoundingBox` 下分段 `<feImage>` 的 `y` 与 `height` 必须使用百分比 `${(val / h * 100).toFixed(3)}%`；
  - `initLiquidGlassEdition()` 挂载时必须**同步执行一次** `syncSurfaceMarkers()`、`syncComposerMenuMarkers()`、`syncSvgLenses()`、`syncBubbleNodes()`、`syncBubbleLenses()`，实现零闪屏切肤。

### 16. Tailwind 子串选择器误杀设置侧栏 + 原生 `[popover]` 锚点定位与双层玻璃冲突
- **故障现象**：打开「设置」窗口后左侧 15 个导航项全部亮成选中态橘红色；侧边栏原生弹出菜单出现实白底或双层嵌套玻璃边框。
- **根本原因**：
  1. 设置侧栏选中规则写了 `[class*="bg-secondary"]` 子串匹配，而所有未选中按钮都带有 Tailwind 悬停类 `hover:bg-secondary-ghost-hover`（包含 `bg-secondary` 子串），导致全栏误高亮；
  2. ChatGPT 原生菜单外层为 `[data-native-menu-root][popover="auto"]`（自带 `rounded-2xl` 与 `position: fixed` 锚点定位），内层嵌套 `[role="menu"]`；此前 `section div[class*="rounded-2xl"][class*="border"]` 与 `[popover]:popover-open` 强改了 `position: relative` 并给内外两层各加了一层玻璃与 `::after`。
- **硬性规则**：
  - 设置侧栏激活态**只允许使用精确语义属性**：`[aria-current="page"], [aria-selected="true"], [data-active="true"], [data-state="active"], [data-selected="true"]`，严禁对 Tailwind 工具类做 `*=` 子串匹配；
  - 严禁覆盖 `[popover]` / `[data-native-menu-root]` 的 `position` 属性；统一由外层 `[data-native-menu-root]:popover-open` 承担单层液态玻璃，清空内层 `[role="menu"]` 的背景、边框、阴影、`backdrop-filter` 与 `::after`；卡片选择器必须 `:not([popover], [data-native-menu-root], [data-settings-panel] *)`。

### 17. 重启 ChatGPT 偶发「显示校验失败 / `renderer-verification-failed`」与后台拉起进程隔离
- **故障现象**：重启 ChatGPT 或托盘应用皮肤时弹窗提示 `! 显示校验失败` 或 `.start-result-*.json` 记录 `renderer-verification-failed`，但实际上皮肤已经生效。
- **根本原因**：当 ChatGPT 窗口被其他最大化窗口遮挡时，Chromium 将 `document.visibilityState` 置为 `"hidden"`，导致 `verifySession` 的 `documentPass` 为 `false`；而 `scripts/common-windows.ps1` 中的 `Invoke-DreamSkinCodexWindowActivation` 仅使用 `WScript.Shell.AppActivate`，在 Windows 11 前台锁机制下经常无法唤起主窗体。此外，从短期子 Shell 直接启动的 `node.exe` watcher 在父作业对象退出时会被系统一并回收。
- **硬性规则**：
  - `Invoke-DreamSkinCodexWindowActivation` 优先通过 Win32 `ShowWindowAsync(hWnd, 9)` + `SetForegroundWindow(hWnd)` 拉起可见窗体后再回退 `AppActivate`；
  - 常驻 `injector.mjs --watch` 必须通过 `conhost.exe --headless` 或独立进程创建（如 WMI `Win32_Process.Create`）运行，并同步刷新 `%LOCALAPPDATA%\JBYLiquidGlass\state.json` 中的 `injectorPid` 与 `browserId`。

### 18. 视觉交付强制门禁：禁止“只看代码/哈希盲交付”，必须实窗多视图截图逐帧核验
- **历史教训**：此前多轮交接反复只核对文件 SHA-256 哈希和代码行号，缺少对真实渲染窗口的逐项视觉检查，导致 `<main>` `clip-path` 截断、设置全栏亮橘、流光 `opacity: 0` 等肉眼立即可见的问题被反复遗漏。
- **硬性规则**：每次涉及样式或光学引擎改动后，交付前必须通过 CDP `Page.captureScreenshot` 抓取并肉眼核验以下全部视图：
  1. 会话内用户消息气泡（确认边缘清晰可见壁纸弯曲折射，非平光灰白块）；
  2. 全部弹窗（Chat `+`、Codex `+`、模型/思考强度、左上模式切换、左下账户菜单 — 零白底、无双层框、文字清晰可读）；
  3. 设置窗口至少 2 个标签页（仅当前页单选高亮、无内部实白条、背景柔和雾化）；
  4. Chat / GPT Work / Codex 三种输入框均保留原生轮廓且中心通透无折叠畸变；
  5. 至少两套不同色温皮肤（如暖色 `Asuka` 与冷色 `Alpha Lock`）实测展示不同色调/方向的绕框运行流光。

### 19. 双端物理隔离与双路径同步红线
- 修改 ChatGPT/Codex 皮肤任务中，**绝对禁止修改任何 `antigravity-*` 文件或重启 `Antigravity.exe`**；
- 修改完源码后，必须同步至 `%LOCALAPPDATA%\JBYLiquidGlass\engine\` 与 `%LOCALAPPDATA%\Programs\JBYLiquidGlass\payload\` 两处部署目录，并通过 `node --check`、PowerShell AST 检查、CSS 花括号配平、`injector.mjs --self-test` 及 `--check-payload`。
