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
  - `Invoke-DreamSkinCodexWindowActivation` 优先通过 Win32 `IsIconic`/`IsZoomed` + `ShowWindowAsync`（最小化才恢复，常规可见仅 `SW_SHOW(5)`，显式 `-Maximize` 用 `SW_SHOWMAXIMIZED(3)`，**严禁无条件 `SW_RESTORE(9)` 缩小最大化窗口**，详见规则 27）+ `SetForegroundWindow(hWnd)` 拉起可见窗体后再回退 `AppActivate`；
  - 常驻 `injector.mjs --watch` 必须通过 `Start-DreamSkinHeadlessProcess`（`.NET ProcessStartInfo` `UseShellExecute = $false; CreateNoWindow = $true`）或 `conhost.exe --headless` 运行，禁止裸 `Start-Process -WindowStyle Hidden`（详见规则 25），并同步刷新 `%LOCALAPPDATA%\JBYLiquidGlass\state.json` 中的 `injectorPid` 与 `browserId`。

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

---

## 三、v3.2.2 光学质感、动效布局与后台守护零弹窗精修新增红线（Rules 20–27）

### 20. 清除主区原生 `[data-app-shell-surface-backing]` 与其 `::after` 内阴影幽灵外框
- **故障现象**：聊天、工作、Codex 三个主界面在紧贴左侧栏右侧与顶部菜单栏下方都会出现一个带圆角（`12px`）的细灰边框/微白底框，破坏悬浮侧栏与无界壁纸的协调感。
- **根本原因**：ChatGPT Desktop 在 `<main>` 下层渲染了 `div[data-app-shell-surface-backing="true"]`（`bg-surface` + `rounded-s-xl-base` + `::after { box-shadow: rgba(3,3,3,0.08) 0 0 0 0.5px inset }`）。
- **硬性规则**：在 `@layer dreamskin-accessibility` 中将 `[data-app-shell-surface-backing]` 及 `::before`/`::after` 彻底归零（`opacity: 0; background: transparent; box-shadow: none; content: none`）。

### 21. 禁止在运行态叠加多余 `.ds-lg-aurora-rim` DOM 节点与硬边框，必须单环 `::after` 彗星流光
- **故障现象**：执行任务时输入框边缘出现一条诡异的水平「小白条」并在深色硬框内僵硬滑动。
- **根本原因**：在已有 `border`、`::after` 高光环与硬改的 `border-color` 外又追加了 `inset: -1px; padding: 2.5px;` 的 `<span class="ds-lg-aurora-rim">`，三环同心叠加且 `conic-gradient` 含 30° 宽纯白段，在 `7.6:1` 宽长输入框上被投影成一条长白条。
- **硬性规则**：与 Antigravity 对齐，**不插入额外 DOM 节点、不硬覆盖深色静态边框**，直接复用 `[data-dream-lg-composer][data-dream-lg-running="active"]::after`（Chat/Codex `1.5px` bevel、Work 复用 `var(--ds-lg-composer-edge-mask)`）绘制单尾丝滑 `conic-gradient` 光彗星（核心高光收窄至 ~10° 并柔羽化，辅以轻量 `drop-shadow` 与大气层外光晕）。

### 22. 输入框厚重通透感与单调折射公式（消除白底隐身、中心折痕与 `clip-path` 截断阴影）
- **故障现象**：浅色/白底壁纸上输入框发轻飘甚至边缘隐身；`refractScale = 200%` 时内部出现水平折痕或中心菱形镜像折叠；GPT Work 输入框左侧几乎无外阴影与外框线；Codex 顶部「此计算机 | 选择项目」失去玻璃底座。
- **根本原因**：
  1. `composer` 基底在 `transparency = 100` 下降至 `0.008` 纯空气，缺少顶高光与底层微环境反光及深冰色接触阴影；
  2. `dome = (1-t)^1.45` 且 `scale > bezel` 破坏了映射单调性，在倒角内边界产生折痕；
  3. `work-composer::before` 的 `clip-path: path(...)` 会把外侧 CSS `box-shadow` 全部裁掉，而若直接对两条独立子路径做 `stroke` 会在 `+ 帮我批准` 处画出内部横线。
- **硬性规则**：
  - 折射曲线采用薄壁高曲率 `Math.pow(1 - t, 2.25)`，并施加数学单调上限 `scale <= Math.min(22, bezel * 1.08, qh * 0.26)`；`work-composer` 测量高度取 `Math.max(r.height, paintHeight)`；
  - 亮色玻璃体保持 4 段立体光晕 + 深冰色接触线与多层悬浮阴影，恢复 Codex 顶部 `[data-composer-rail][data-composer-rail-placement="above"]` 嵌入玻璃胶囊；
  - `work-composer` 外阴影与 `1px` 轮廓线通过独立 `.ds-lg-work-shadow` SVG 滤镜完成：先利用 `SourceAlpha` 并集融合两段轮廓，再 `feMorphology dilate + operator="out"` 与 `feDropShadow + operator="out"`，既不触发父级 Backdrop Root，又零内部横缝。

### 23. 设置窗口文字贴边比例与搜索框双框修复 + Antigravity 同款发光晶透质感
- **故障现象**：「设置 -> 账户」中 `姓名`、`套餐`/`Plus`、`年龄`/`18 岁及以上` 紧贴卡片左右边框；左上角「搜索」框在圆角胶囊内套出直角矩形框；卡片底部阴影发灰脏暗，缺少 Antigravity 设置窗的发光通透感。
- **根本原因**：原生设置行使用 `px-[var(--settings-row-padding-inline)]` 且该变量被设为 `0px`；样式此前误直接修饰了圆角搜索容器内部的裸 `<input>`；外窗与内卡用了深灰外框与重灰阴影而非发光纯白高光边。
- **硬性规则**：
  - 在 `[data-settings-panel]` 设置 `--settings-row-padding-inline: 18px !important;` 并给卡片直系行加 `padding-inline: 18px !important;`；
  - 只修饰外层 `div[class*="rounded-full"]:has(> input)`，保持内部 `<input>` 无边框透明；
  - 设置外窗与内卡采用亮白发光轮廓（`border: 1px solid rgb(255 255 255 / .76~.84)`）、柔和白色发光外晕（`0 0 34px -4px rgb(255 255 255 / .38)`）与内部柔和泛光（`inset 0 0 22px rgb(255 255 255 / .22)`），背景遮罩微暗虚化以衬托发光边缘。

### 24. `aria-pressed` 模式切换瞬时同步
- 在 `domObs` 中监听分段切换器 `[role="group"]` 内的 `aria-pressed` 变化，确保「聊天 ↔ 工作」切换时首帧零延迟刷新 `data-dream-lg-composer` 表面标记与 SVG 镜片。

### 25. Windows 11 禁用裸 `Start-Process -WindowStyle Hidden` 拉起 `powershell.exe`/`node.exe`（消除后台终端弹窗）
- **故障现象**：即使未打开 ChatGPT，系统托盘后台守护或挂肤脚本执行时仍会凭空弹出一个黑色终端（Windows Terminal / `conhost.exe`）窗口。
- **根本原因**：Windows 11 默认将 Windows Terminal 设为终端宿主；PowerShell 裸调用 `Start-Process -FilePath powershell.exe / node.exe -WindowStyle Hidden` 默认走 `ShellExecute` 路径且**不设置 Win32 `CREATE_NO_WINDOW (0x08000000)`**，导致 Windows Terminal 拦截进程并弹出可见终端页签。
- **硬性规则**：
  - 所有后台脚本（`tray-jby-liquid-glass.ps1`、`start-dream-skin.ps1`、`launch-codex-with-jby.ps1`、`apply-community-theme.ps1`）启动 `powershell.exe` 或 `node.exe` 一律使用 `common-windows.ps1` 中的 **`Start-DreamSkinHeadlessProcess`**（`[System.Diagnostics.ProcessStartInfo]` 设置 `UseShellExecute = $false; CreateNoWindow = $true; WindowStyle = Hidden`）；
  - 对长期驻留的后台 daemon（如 `node.exe --watch`）**严禁开启 `RedirectStandardOutput`/`RedirectStandardError` 匿名管道**，防止父进程退出后子进程写满 4KB 管道缓冲而阻塞或 `EPIPE` 崩溃。

### 26. Auto-Guard 后台常驻 `ChatGPT.exe` 自重启死循环与静默附加红线
- **故障现象**：用户根本未打开 ChatGPT（仅关闭窗体后后台常驻）时，ChatGPT 却反复自行重启、弹提示框（甚至出现旧称 `Dream Skin`）并不断拉起终端。
- **根本原因**：
  1. 关闭最后一个 ChatGPT/Codex 窗口后，`ChatGPT.exe` 仍常驻后台（`MainWindowHandle == 0`、`document.visibilityState === 'hidden'`、CDP `9335` 仍存活）；
  2. `Invoke-DreamSkinAutoGuardTick` 此前先检查 `$cdpHealthy` 再检查可见窗口，且 `Test-DreamSkinRecordedInjectorRunning` 仅看 `state.json` 忽略了实际存活的 `injector.mjs --watch` 进程，每 18 秒误判为掉线并触发 `Start-DreamSkinVerifiedTrayApply -Quiet`；
  3. `Start-DreamSkinVerifiedTrayApply` 在 `-Quiet` 模式下仍传入 `-PromptRestart`，`start-dream-skin.ps1` 见隐藏页签即把 `$debugReady` 置假并弹出重启确认或强杀重开；若校验失败回滚又杀掉重开裸进程，18 秒后再次触发形成无限自重启死循环。
- **硬性规则**：
  - `Invoke-DreamSkinAutoGuardTick` 必须在 `$cdpHealthy` 与 WMI 检查**之前**优先检查 `$visibleProcs = @($fastProcs | Where-Object { $_.MainWindowHandle -ne [IntPtr]::Zero })`，若为 0 立即 `return`，绝不干预未打开或已关闭的后台进程；
  - `Test-DreamSkinRecordedInjectorRunning` 必须在 `state.json` 缺失或陈旧时回退检查实时运行的 `node.exe`（`injector.mjs --watch --port $Port`）；
  - `Start-DreamSkinVerifiedTrayApply -Quiet` 严禁附带 `-PromptRestart`，且必须传递 `-Quiet`；`start-dream-skin.ps1` 在 `-Quiet` 下禁止弹窗且禁止对隐藏页签触发强杀重启；回滚若发现无可见窗口则严禁自动重新拉起 ChatGPT；
  - 对无 CDP 的裸 `ChatGPT.exe` 强制执行 **20 秒会话存活期保护**（运行超 20 秒的既有会话绝不自动重启）以及失败指数退避冷却（`60s → 180s → 600s`）；同时彻底清除用户可见提示文案与 `theme.json` 中残余的 `Dream Skin` / `Codex Dream Skin` 旧称，统一为 **`JBY Liquid Glass`**。

### 27. 禁止无条件调用 Win32 `ShowWindowAsync(hWnd, 9)`（`SW_RESTORE`），确保 ChatGPT 始终最大化打开
- **故障现象**：每次打开 ChatGPT/Codex 都是一个小浮窗，而非正常的最大化全屏窗口。
- **根本原因**：
  1. `common-windows.ps1` 的 `Invoke-DreamSkinCodexWindowActivation` 与 `launch-codex-with-jby.ps1` 的 `Show-ExistingCodexWindowIfAny` 均无条件调用 `ShowWindowAsync(hWnd, 9)`（`SW_RESTORE = 9`），在 Win32 中对已最大化窗口调用 `SW_RESTORE` 会主动将其**还原缩小成普通小窗**；
  2. `start-dream-skin.ps1` 启动参数缺少 `--start-maximized`，`Start-DreamSkinCodexDirect` 缺少 `-WindowStyle Maximized`，且 Electron `BrowserWindow` 创建主窗体后会忽略启动标志，必须在主窗体句柄出现后主动最大化。
- **硬性规则**：
  - 窗体激活必须先用 Win32 `IsIconic(hWnd)` 和 `IsZoomed(hWnd)` 判断状态：最小化时恢复（`-Maximize` 用 `3`），未最大化且要求最大化时用 `SW_SHOWMAXIMIZED (3)`，否则仅用 `SW_SHOW (5)`，**严禁对非最小化窗口调用 `SW_RESTORE (9)`**；
  - `start-dream-skin.ps1` 在 `$launchedWithCdp` 启动路径追加 `--start-maximized`、`Start-DreamSkinCodexDirect` 追加 `-WindowStyle Maximized`，并在 CDP 就绪及校验通过后调用 `Wait-DreamSkinCodexWindowMaximized` / `Invoke-DreamSkinCodexWindowActivation -Maximize`；同时 `tray-jby-liquid-glass.ps1` 在窗体从隐藏/关闭跃迁至新打开（`$guardHadVisibleWindow: $false -> $true`）时触发一次边缘最大化，兼顾任务栏从后台唤醒与手动缩放自由。

---

## 四、v4.0 ChatGPT 全景液态玻璃、鸿蒙 7 光感与物理动效重构踩坑复盘（Rules 28–36）

本节沉淀 ChatGPT Desktop 全界面（聊天 / 工作 / Codex / Agent DIL 卡片 / 资料空间 / 设置 / Studio v4）光学与物理动效体系重构中实际复现并根治的关键坑点，覆盖材质、几何、光感、CSS 陷阱与工程部署全链路。

### 28. 严禁用卡片面内「死板圆形单色光斑（`fillRect`）」冒充鸿蒙 7 光感，严禁静止态玻璃边涂成死白实线
- **故障现象**：在 `#ds-lg-fx-canvas` 对指针所在卡片叠加径向渐变圆斑（`fillRect`/`fillG`）后，卡片表面出现一块僵硬的固定单色光斑；同时设置页卡片与弹窗默认模糊偏厚且边缘发白，整体显得“雾蒙蒙、死板不透亮”，与鸿蒙 7 沿边框流动的光学层次和纯水镜通透感背道而驰。
- **根本原因**：
  1. 将鸿蒙 7 的「边界点光源（PointLight）+ 多色谱边缘流光 + 环境局部取色」错误实现成了卡片面内贴图；
  2. `resolveZoneEffective()` 曾将旧版全局 `zones.composer.blurScale` 透传继承给新拆分的独立输入区（`composerChat` / `composerWork` / `composerCodex`），导致新区域被动带上历史模糊底值。
- **硬性规则**：
  - 彻底删除卡片面内 `fillRect`/`fillG` 圆形光斑，仅在玻璃 `1.45px` 倒角边环绘制**主题多色谱动态边缘流光（`fxEdgeFlow`）+ 局部壁纸像素采样联动（`fxLocalColorSampling`，按实际 `cover` + `focusX/focusY` 映射采样每张卡片背后真实壁纸色块）+ 多表面邻近边缘点光源（`fxPointLight`）**，并提供鸿蒙 7 三档光感强度（`fxLightLevel: "strong" | "balanced" | "weak"`）；
  - 静止态玻璃边缘保持纯净发光的中性自然折射亮边（无死板单色涂料、无不透明死白边框），全区默认 `0px` 水镜通透；`resolveZoneEffective()` 严禁将旧版 `zones.composer.blurScale` 向下污染新拆分区域。

### 29. ChatGPT Work 与 Codex 附属栏必须「0px 贴合分明而非拆散分离」，彻底消除边框自折射
- **故障现象**：
  1. 早期工作模式外层 `[data-composer-rail]` 保留底色/边框并向主框下方缩进，导致主输入框的 `<feDisplacementMap>` 把附属栏上边框折射进主框底部背景，同时上下区域边界糊成一体；
  2. 若改用 `translateY(+4px)` 强行拉开间隙，工作模式与 Codex 的原版阶梯贴合形态会被破坏（视觉断成两块），且 Codex 顶部「此计算机 / 选择项目」栏因未单独标记 `codexRail` 而丢失玻璃质感。
- **根本原因**：原版工作模式（下方「选择项目 / 文件 / 插件」）与 Codex（上方「此计算机 / 选择项目」）均为「主框 + 0px 紧贴阶梯附属条」几何结构；只要外层包装有底色或贴合缝存在实边框，主框折射滤镜就会采样到隐藏边框产生自折射伪影。
- **硬性规则**：
  - 外层 `[data-composer-rail]` 一律清空背景、边框、阴影与 `backdrop-filter`，保持 `overflow: visible`；
  - 工作模式直接将内层底部 `[data-composer-utility-rail]` 标记为 `data-dream-lg-zone="workRail"`（`border-radius: 0 0 18px 18px; border-top: 0` + 仅三边 `::after` 亮边 + 顶部接缝内阴影），Codex 直接将 `[data-composer-utility-rail][data-composer-rail-placement="above"]` 标记为 `data-dream-lg-zone="codexRail"`（`border-radius: 18px 18px 0 0; border-bottom: 0` + 仅三边 `::after` 亮边），实现「0px 紧贴不分离 + 零边框自折射 + 上下光学分明」；同时会话态底部输入框与首页共享同一厚实通透的玻璃基线，避免进入对话后变轻飘。

### 30. 严禁覆盖 `span[class*="mode-toggle-track"]` 的 `position`（防止「聊天 | 工作」切换胶囊上下劈裂）
- **故障现象**：顶部「聊天 | 工作」切换胶囊视觉上裂成上下两层——液态玻璃底座停在上方，按钮文字与高亮滑块掉到下方脱离底座。
- **根本原因**：原生 DOM 通过 `span[class*="mode-toggle-track"]` 的 `position: absolute; inset: 0;` 作为背景层承载在按钮下方；皮肤样式误加 `position: relative !important` 将其拉回文档流并把按钮挤到下一行。
- **硬性规则**：严禁修改 `span[class*="mode-toggle-track"]` 的 `position` 属性（保留原生 `absolute; inset: 0;`），`::after` 边环可直接相对该绝对定位容器铺满绘制，确保切换器始终为单一高通透水晶胶囊。

### 31. 菜单悬停聚焦胶囊必须挂载在菜单容器内 `z-index: 0`，严禁浮在文字之上盖糊字体
- **故障现象**：在模型选择菜单中悬停 `GPT-6.2 Astra` 等条目时，磨砂聚焦胶囊直接盖在文字顶层把黑字压成发白的糊影；且旧版跟随弹簧阻尼过高，移动光标时胶囊拖尾滞后，像“卡了没跟上”。
- **根本原因**：此前未能把 Radix / 原生 `[popover]:popover-open` / `[role="menu"]` / `[role="listbox"]` 识别为 `menuHost`，导致 `data-dream-motion-overlay` 胶囊回退挂载到 `document.body` 并设 `z-index: 2147482990`，直接覆盖了菜单项文本。
- **硬性规则**：
  - 菜单聚焦胶囊必须以 `position: absolute; z-index: 0; pointer-events: none;` 作为 `firstChild` 挂载进当前菜单容器自身内部，且容器内所有菜单条目（`[role="menuitem"], [role="option"], [data-list-navigation-item="true"], button`）统一设置 `position: relative; z-index: 1`，确保文字始终清晰锐利位于磨砂玻璃胶囊之上；
  - 胶囊跟随采用高响应连续弹簧（~95–110ms 到位）并叠加轻度速度形变，呈现从上一项顺滑“脱离→落位”到下一项的物理手感。

### 32. 严格隔离垂直选择题 `[role="radiogroup"]` 与水平分段控件（杜绝 Agent 答题卡巨型椭圆畸变）
- **故障现象**：Agent 交互回复（DIL 卡片）中的 A/B/C/D 垂直四选一单选组被渲染成巨大的横向椭圆气泡，边框切穿并严重干扰选项阅读。
- **根本原因**：宽泛命中了全部 `[role="radiogroup"]` 并统一施加 `border-radius: 999px` 与水平滑块样式，未校验排布方向与多行高度。
- **硬性规则**：
  - 仅允许水平且高度 `<= 64px`、子项处于同一水平行（`|r1.top - r0.top| <= 12`）的分组启用 `999px` 分段胶囊与流体滑块；
  - 垂直多选项 `[role="radiogroup"]` 标记 `data-dream-lg-radiogroup="vertical"` 并显式移除 `data-dream-lg-seg`，以 `border-radius: 16px` 圆角通透玻璃子卡样式呈现；DIL 卡片按 `outer` / `inner` 分层液态玻璃化，不再出现纯白割裂块。

### 33. 严禁在 CSS `:is()` 内写前导组合符（如 `:is(> span, ...)`），资料空间半透纸页须保护真实 `<img>` 缩略图
- **故障现象**：为资料空间（Library）文档预览页编写 `[data-space-preview-stage] :is(> span, [class~="bg-white"], ...)` 后，实窗中所有 Markdown 文档内页仍保持 100% 实心纯白，丝毫未变成 65% 半透水晶纸页；同时分类栏 `推荐 / 页面 / 幻灯片...` 未触发流体液滴滑块。
- **根本原因**：
  1. 按 CSS Selectors Level 4 规范，`:is()` 内部不允许带前导组合符的相对选择器（`> span`），Chromium 宽容解析会**静默丢弃**该分支且控制台无任何报错，导致文档纸页 `> span` 全部漏匹配；
  2. 资料空间 `role="tablist"][aria-label="工件类型"]` 的每个 `[role="tab"]` 外包了一层 `<div>`，此前 `findActiveSegItem()` 与 `rescanSegTracks()` 仅检查 `track.children` 直接子元素，导致流体滑块未挂载；
  3. 网页/图片卡片的 `> span` 内部承载着真实 `<img>` 缩略图，若不加过滤会对图片容器叠加半透明底。
- **硬性规则**：
  - 直接子代选择器必须独立拆写为标准语法：`[data-library-card] [data-space-preview-stage] > span:not(:has(img)), [data-library-card] [data-space-preview-stage] :is([class~="bg-white"], ...):not(:has(img))`（注意使用具体标签 `:has(img)`，严禁 `:has(*)`）；
  - 分段控件查找工具 `getSegItems(track)` 需同时兼容直接子项与 `:scope > div > [role="tab"]`，且计算滑块位移时纳入 `track.scrollLeft`，保证资料空间分类栏与「聊天 | 工作」拥有一致的流体液滴滑块。

### 34. 设置页三层结构开关 `[role="switch"]` 去矩形外框红线
- **故障现象**：「设置 -> 通知」等子页的滑动开关外圈套着一层突兀的矩形边框或底色框，而非纯净圆形开关。
- **根本原因**：ChatGPT 设置页开关为三层结构 `<button role="switch"><span><span></span></span></button>`，通用设置按钮选择器 `button[class*="border"]` 与 `[data-state="checked"][class*="rounded-"]` 误匹配了开关外层 `<button>`。
- **硬性规则**：
  - 设置面板所有通用按钮、选中态卡片样式必须显式排除 `:not([role="switch"]):not([role="switch"] *)`；
  - 对 `[role="switch"]:has(> span > span)` 将外层 `<button>` 的背景、边框、阴影、内边距彻底清零并设为 `border-radius: 9999px`，仅由内嵌轨道与圆形水晶液滴滑钮承担视觉表现。

### 35. 严防 Windows 子 Shell Job Object 回收 `injector.mjs --watch` 与双守护实例冲突
- **故障现象**：资产同步后在自动化命令行中通过 `spawn(..., { detached: true })` 启动的 ChatGPT watcher 在该命令退出后被系统连带杀掉，导致实窗仍停留旧版注入代码；或人工启动的 watcher 与托盘自动守护并存产生双实例抢占。
- **根本原因**：自动化命令执行环境在子 Shell 退出时会回收其 Job Object 内派生的后台子进程；同时系统托盘 `tray-jby-liquid-glass.ps1` 检测到无 `injector.mjs --watch` 后会自动拉起官方守护进程。
- **硬性规则**：
  - 双路径同步（`%LOCALAPPDATA%\JBYLiquidGlass\engine\assets` 与 `%LOCALAPPDATA%\Programs\JBYLiquidGlass\payload\assets`）后，必须通过 CDP 检查目标页面实际计算样式与 `injector.mjs --verify` 输出确认新代码真正热载入，切勿仅凭 `spawn` 返回 PID 判定生效；
  - 始终保持端口 `9335` 下仅运行**唯一一个** `injector.mjs --watch` 进程（优先由托盘或独立 OS 进程承载），且严禁触碰 Antigravity 的 `antigravity-injector.mjs`（端口 `9235`）。

### 36. 自动化 CDP 验收与 Windows PowerShell 脚本稳健性规范
- **故障现象**：在 Electron 窗口被遮挡时调用 CDP `Input.dispatchMouseEvent` 容易长时间挂起超时；在 PowerShell 中直接串联 `&&` 或用 `node -e "..."` 传内联正则会导致引号/反斜杠被 Shell 吞没而报错。
- **硬性规则**：
  - CDP 交互验收优先在目标页面上下文内派发 `PointerEvent({ bubbles: true, cancelable: true, composed: true })` + `.click()`，并将验证脚本写入临时 `.mjs` 文件执行，避免内联转义失真；
  - Windows PowerShell 命令统一按行分步执行并检查 `$LASTEXITCODE`，不使用 Bash 风格的 `&&`。

### 37. Chromium Skia `feDisplacementMap` 负倍率向内折射、高分屏 DPR 单调防折痕与附着栏 `clip-path` 防透底（v4.5 彻底消除 Work/Codex 横杠）
- **故障现象**：
  1. ChatGPT Work 主输入框（`composerWork`）底边出现一条 10–14px 的异常拉伸亮色横杠（将下方 `workRail` 的顶边/阴影抽入主框底边）；Codex 主输入框（`composerCodex`）顶边出现对称的 4–5px 缝隙横杠；
  2. 在 `devicePixelRatio = 2` 高分屏上，将折射方向改为向内后若 `scale` 仍高达 `20`，顶边与侧边出现明显倒影 V 型折痕；
  3. 原地修改已有 `<feImage>` 的 `href` 属性时 Chromium 可能沿用旧缓存位图。
- **根本原因**：
  1. 原生 `workRail` / `codexRail` 会分别向主输入框下方/上方叠入 `4px`（原生不透明白底会遮挡，但在通透液态玻璃下直接暴露在主框 `backdrop-filter` 采样区内）；
  2. 正数 `scale` 在 Chromium/Skia `SkDisplacementMapImageFilter` 中会触发向外采样的 backdrop 扩展并把附着栏像素拉入主框；改用**向内法线贴图（`127.5 - nx/ny`）+ 负 `scale`（`-Math.abs(scaleNum)`）**后，射线严格落在主框内部且不外扩采样；
  3. 实际位移斜率受 `devicePixelRatio` 放大，高分屏下需满足 `0.5 * scale * (gain * exp / bezelPx) * dpr <= 0.75`（即 `monotonicLensCap()`），否则必定产生 V 型回折；
  4. `workRail` / `codexRail` 严禁通过增加 `padding` / `margin` 拉长原生高度（会破坏原版 `41px` 视觉比例）。
- **硬性规则**：
  - `buildSnellMapDataUrl` 使用严格向内编码 `127.5 - nx/ny`，`setFilterOptics` 统一输出负 `scale`，所有槽位（`SHARED_FILTERS` / `LENS_SLOTS` / `bubbleLenses` / `STUDIO_LENSES`）均通过 `monotonicLensCap(bezelPx, heightPx, strengthPct)` 按 `window.devicePixelRatio` 封顶；
  - 更新 `<feImage>` 时使用 `setFilterImageHref()` 替换新 `<feImage>` 节点以强制 Chromium 刷新滤镜贴图；
  - `workRail` 与 `codexRail` 保持 100% 原生高度与边距，仅对叠入主框的 `4px` 隐藏边使用三侧负外扩裁剪：`workRail` 用 `clip-path: inset(4px -36px -36px -36px)`、`codexRail` 用 `clip-path: inset(-36px -36px 4px -36px)`，既 100% 消除双层透底又不裁切三侧外阴影；
  - 鼠标边缘感应点光（`#ds-lg-fx-canvas`）必须按四角独立圆角 `[tl, tr, br, bl]` 描绘三侧开放圆角轮廓，并用 `opacity >= 0.08` 过滤隐形占位按钮（如未悬停的推荐关闭按钮），彻底杜绝 90° 矩形外溢光与幽灵方框。

### 38. 社区 ZIP 主题纯液态玻璃自动/一键合成规范（归档旧 `theme.css`、严禁静态覆盖与隐式污染）
- **故障现象**：直接导入社区主题 ZIP（如 `skirk-rain-rest-20261029`）后，界面仍显示社区自带的不透明深色面板与 `backdrop-filter: none`，无法变成通透液态玻璃；暗色模式下侧栏 `"ChatGPT"` 品牌字样偶发渲染为黑色看不清。
- **根本原因**：社区 ZIP 的 `theme.css` 包含高优先级硬编码实底色与禁用 `backdrop-filter` 规则，且颜色配置含 `rgba(...)` 半透字符串导致液态玻璃引擎取色异常。
- **硬性规则**：
  - `scripts/import-theme-zip.ps1` 支持 `-SourceThemeId` + `-PreserveOriginal` 模式（同时保留原主题并生成 `*-liquid-glass` 变体），合成时**仅保留壁纸与视觉焦点**，通过 `Get-WallpaperOpticsFromImage` 自动采样明暗与主辅色生成干净 6 位十六进制 `colors` + `liquidGlass: true`，并将社区原 `theme.css` 归档为 `theme.original.css` 防止冲突；
  - 桌面端管理器（`app/JBYLiquidGlass.cs`）与 ChatGPT 悬浮 Studio 主题库双端均提供 `✨ 合成液态玻璃` 一键按钮（由 `injector.mjs` 的 `synthesizeLiquidGlass` RPC 统一驱动）；
  - 暗色模式下显式强制 `aside.app-shell-left-panel button[aria-label^="切换模式"] { color: var(--ds-text) !important; }`，确保 `"ChatGPT"` / `"Codex"` 品牌文字始终清晰可读。

### 39. 【重大历史反复踩坑警示】严禁在外部全屏 `<canvas>` 或独立 DOM 叠加层上绘制任何卡片/菜单/输入框的边框光效（杜绝光效不贴边、内嵌方框、左偏内右偏外）
- **历史反复失败记录**：本项目在两代不同功能上（早期输入框执行任务的绕框流光，以及 v4.0 引入的 `#ds-lg-fx-canvas` 鸿蒙 7 棱边点光与动态边缘流光）**反复复发同一类致命视觉缺陷**——光环并非紧贴玻璃卡片/菜单的真实圆角外边，而是变成卡片内部一个僵硬的直角小矩形、整框向上漂移，或者呈现「左侧光线陷进卡片里面、右侧光线戳到卡片外面」的诡异错位。
- **四个叠加的架构级根因（为什么外部画布永远不可能贴合）**：
  1. **Top Layer 堆叠层级倒置 + `backdrop-filter` 二次折射错位**：`#ds-lg-fx-canvas` 挂在 `<body>`（`z-index: 9998`），而 ChatGPT 所有原生菜单（右键、账号、额度、模式切换）使用 HTML `[popover]:popover-open`，渲染在浏览器的 **CSS Top Layer**（严格高于一切 `z-index`）。结果 `#ds-lg-fx-canvas` 的光圈实际画在弹窗**背后**，随后被弹窗自身的 `backdrop-filter: url("#ds-lg-lens-popover")` 折射位移扭曲——导致左侧光线被折进菜单内部、右侧光线偏出边框外侧；
  2. **命中错误内层节点（`border-radius: 0px` 直角框）**：`GLASS_CARD_SEL` 命中了弹窗内部缩进 `5px` 且圆角为 `0px` 的 `[role="menu"]` 子容器，而不是外层 `22px` 圆角的 `[popover]:popover-open`，导致在圆角玻璃菜单里面硬生生画出一个直角矩形光框；
  3. **静态缓存陈旧 `getBoundingClientRect()`**：`onPointerOver` / `scanNearbyGlass` / `scanAmbientSurfaces` 在弹窗入场动画、滚动或重排中途抓取一次矩形并冻结缓存，导致光框漂浮在旧坐标上与实体脱节；
  4. **脱离宿主元素几何与裁剪**：外部 `<canvas>` 无法原生继承 `border-radius`、`corner-shape`、3 边开放裁剪或父级 `transform`。
- **永久铁律（禁止任何未来改动违背）**：
  - **彻底禁止在 `#ds-lg-fx-canvas` 或任何独立浮层 DOM 上绘制边框、光环、点光源或流光**（`#ds-lg-fx-canvas` 仅允许绘制点击释放瞬间的无边框涟漪/粒子）；
  - 一切棱边点光源（`[data-dream-lg-pl="1"]`）、主题棱镜彩边（`buildFresnelRimGrad`）与执行任务绕框流光（`[data-dream-lg-running="active"]`）**必须 100% 绑定在宿主玻璃元素自身的 CSS `::after` 倒角蒙版层上**（`position: absolute; inset: 0; border-radius: inherit; corner-shape: inherit; -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude;`），JS 仅在 rAF 中按实时 `getBoundingClientRect()` 写入局部 CSS 变量 `--ds-pl-x / --ds-pl-y / --ds-pl-a / --ds-pl-c0 / --ds-pl-c1`，从数学上保证 **0.00px 漂移、原生跟随 Top Layer、零内嵌方框**；
  - `GLASS_CARD_SEL` 严禁匹配内层 `[role="menu"]`，只允许匹配真实的外层圆角玻璃壳（`[popover]:popover-open:not([role="tooltip"]):not([popover="hint"])`、`[data-radix-menu-content]`、`[role="dialog"]` 等）。

### 40. 禁止硬编码紫色任务流光、禁止菜单悬停撑出水平滚动条闪退循环、Work/Codex 附着栏必须用圆弧互补 `clip-path: path(...)` 消除左右角缝
- **故障现象**：
  1. 任务执行中（Chat / Work / Codex）绕框光效无视橙色（Asuka）/蓝色（Alpha Lock）壁纸，永远锁死紫色且生硬缺外光晕；静止态玻璃边也因纯白梯度失去了主题棱镜彩边质感；
  2. 打开右键/三点菜单悬停条目时菜单底部反复冒出黑灰水平滚动条并伴随抽搐闪退，且悬停胶囊整体右偏 `~5px`；
  3. ChatGPT Work 下方 `workRail` 与 Codex 上方 `codexRail` 在与大圆角主框（`26px`）左右两侧衔接处出现明显三角缝隙。
- **根本原因**：
  1. `dream-skin.css` 的运行态流光被硬编码写死成 `rgb(147 85 230)` 等紫色；`buildFresnelRimGrad()` 仅输出纯白未混入 `--ds-lg-prism-a/b/c`；
  2. 菜单项 `:hover { transform: translate3d(3px, 0, 0) }` 与 `capsule` 横向拉伸把条目推宽超出 `overflow: auto` 容器（`scrollWidth === clientWidth`），触发水平滚动条 → 高度变化触发 `scroll` 事件调用 `clearCapsule()` → 滚动条消失 → 悬停复触发的死循环；同时 `moveCapsule` 误把 `position: static` 的内层 `[role="menu"]` 当定位宿主且 `[role="menu"]` 未排除 `:not([popover] *)`；
  3. 主框底/顶圆角为 `26px` 而附着栏左右缩进仅 `13px < 26px`，此前平直水平裁剪 `clip-path: inset(4px ...)` 在弧形转角段留下 `3.48px × 13px` 左右缺口。
- **硬性规则**：
  - 任务流光必须 100% 读取 `--ds-lg-prism-b / --ds-lg-prism-c / --ds-lg-prism-a / --ds-lg-accent-rgb` + 珍珠白高光核与双层 `drop-shadow` 大气外光晕（对齐 Antigravity 丝滑手感），严禁写死任何单一色相；`buildFresnelRimGrad()` 按 `dispersion` 融入主题棱镜色带；
  - 菜单容器与内层 `[popover] [role="menu"]` 强制 `overflow-x: hidden !important`、排除双层壳并严禁在菜单项 `:hover` 使用横向 `translate3d` 撑宽容器；`moveCapsule` 必须挂载于真实的非 `static` 外层定位容器；
  - `workRail` / `codexRail` 通过 `margin/padding` 保持原版可视高度不变但向主框圆角区延伸 `5px`，并由 `syncDockedRailClipPaths()` 动态按实时主框半径 `R`、左右缩进 `insetL/insetR` 与重叠量生成**精确圆弧互补 `clip-path: path(...)`**，实现左右零间隙、零双层透底、零裁剪阴影。

### 41. 【贯穿全部后续设计的核心红线】GPU-First 144Hz 极速渲染架构、ChatGPT 严重掉帧卡顿根因复盘与 Apple iOS 26 硬件高斯模糊规范
- **故障现象**：在 `d175029` 版本修完边界光与附着栏角缝后，整个 ChatGPT Desktop 出现**全界面严重掉帧与明显卡顿**（即使在 `Intel Arc Graphics D3D11` 核显 + 144Hz 高刷屏上也掉至肉眼卡顿）；鼠标划过侧边栏/菜单时的悬浮胶囊拖尾慢、响应迟钝；执行任务时停止按钮缺少 Antigravity 的发光声纳脉冲动效。
- **通过 CDP `Performance.getMetrics` + 实时 GPU 剖析定位出的五大掉帧元凶**：
  1. **8-Pass RGB SVG 滤镜核弹（`setFilterOptics()`）**：因默认 `dispersion = 34 > 0.5`，页面上全部 29 个液态玻璃滤镜（含 `652×1728 = 113 万物理像素 @ dpr=2` 的侧边栏、输入框、气泡、卡片）每次重绘都执行 **8 个串行 SVG 图元（`3× feDisplacementMap + 3× feColorMatrix + 2× feBlend`）**，把 Intel Arc D3D11 像素填充率直接打满；
  2. **144Hz 向大子树根节点写入继承 CSS 变量触发全子树 Style Recalc + CPU `::after` 重绘**：原 Rule 39 在 rAF 中直接向 `aside.app-shell-left-panel`（含 600+ 子节点）写入未注册继承属性 `--ds-pl-x / --ds-pl-y / --ds-pl-a`，导致每帧触发整棵侧边栏 Blink 样式重算、CPU 重绘 `::after` 径向渐变并迫使 113 万像素 `backdrop-filter` 每帧失效重跑；叠加 `onPointerMove` 中 `scanNearbyGlass()` 对 1800+ 节点执行 `querySelectorAll(GLASS_CARD_SEL)` + `getComputedStyle` + `getBoundingClientRect()`；
  3. **rAF 帧循环内修改布局属性 + `:hover` 修改 `border-width` 引发 144Hz Layout Thrash**：`stepCapsule` 在每一帧 rAF 中反复写 `capsule.style.width / height / borderRadius`，且侧边栏条目 `:hover` 动态加上 `border: 1px solid ...`（`0px -> 1px` 边框变化）与 180ms `box-shadow` 过渡，每次划过都强行触发同步 Layout 重排与多帧主线程重绘；同时弹簧周期偏长（`~130ms`，初始 `alpha = 0.28`），造成鼠标跟手发粘；
  4. **主线程 `@property --ds-lg-aurora-angle` + 三重 `drop-shadow` 运行态流光**：在 `conic-gradient` 内动画化 `@property` 角度无法卸载到 GPU 合成线程，叠加 `drop-shadow(5px) drop-shadow(14px) drop-shadow(24px)` 三道全框高斯阴影，在 AI 流式输出期间每帧锁死主线程与 Skia 软渲染；
  5. **Skia D3D11 合成陷阱（实机截图捕获）**：在带有 `backdrop-filter: url("#ds-lg-lens-sidebar")` 的 `aside` 内部，严禁对 `<nav>` 子容器施加 `contain: layout style; will-change: scroll-position;`，否则 Chromium/Skia D3D11 会裁丢 `<nav>` 的图标与 `ChatGPT` 标题前景绘制！
- **GPU-First 144Hz 永久设计准则（所有未来功能与动效必须无条件遵守）**：
  1. **1-Pass 硬件友好 Snell 折射（GPU 填充率提升 8×）**：`setFilterOptics()` 永远只运行**单通道 1-Pass `<feDisplacementMap>`**（`feColorMatrix = 0, feBlend = 0`），晶透棱镜色散以 **0.00ms 额外 GPU 开销**由静态 CSS 倒角渐变 `buildFresnelRimGrad()` 呈现；
  2. **100% GPU 合成层驱动全部高频动效（严禁在 rAF / `pointermove` 写布局属性或继承变量）**：
     - **棱边点光源（升级 Rule 39）**：仍严格绑定宿主圆角壳与 Top Layer（0.00px 漂移），但改为单复用 `contain: strict` 叶子层 `.ds-lg-bevel-pl` + `.ds-lg-bevel-pl-orb`（`will-change: transform, opacity`），仅在 `pointerover` 挂载并采样一次位置与色带，rAF 内只写 `plOrb.style.transform = translate3d(...)` 与 `opacity`；彻底删除 `pointermove` 内的 `querySelectorAll`（`scanNearbyGlass`）；
     - **144Hz 瞬时跟手悬浮胶囊**：`capsule` 赋予 `contain: layout style paint; will-change: transform, opacity;`，**严禁在 `stepCapsule` 内写 `width/height/borderRadius`**（仅在 `moveCapsule` 几何真实变化时写一次）；弹簧参数收紧为 `~52ms` 临界阻尼（`omega = 2π / 0.052, zeta = 0.90`，初始 `alpha = 0.88`，`pointermove` O(1) 目标快路径），侧边栏条目 `:hover` 严禁变更 `border-width` 或动画化 `box-shadow`，仅保留 GPU `transform` 微动；
     - **执行任务彗星流光（100% GPU 合成线程旋转）**：废弃 `@property --ds-lg-aurora-angle` 与三重 `drop-shadow`，改在运行态挂载 `contain: strict` 蒙版双层 `.ds-lg-aurora-layer` + `.ds-lg-aurora-bloom`，内部 `.ds-lg-aurora-rotor`（正方形直径 `Math.hypot(w, h) + 20` 一次光栅化）仅执行纯 GPU `@keyframes ds-lg-spin { transform: rotate(0 -> 360deg) }`，空闲态立即卸载；
     - **Antigravity 对齐发光脉冲停止/暂停按钮**：运行态停止按钮采用主题自适应高亮珠光核心 + 纯 GPU `transform: scale` 呼吸（`ds-lg-stop-breathe`）+ `::before`/`::after` 交错双波声纳光环（`ds-lg-stop-sonar`，仅动画化 `transform` 与 `opacity`，零重绘）。
  3. **Apple iOS 26 硬件 GPU 高斯模糊体系（子菜单 + 内容/视图切换）**：
     - 所有弹出子菜单/上下文菜单/浮层（`[popover]:popover-open`、`[data-radix-menu-content]`、`[data-dream-lg-menu]`）改用纯硬件 GPU 高斯磨砂 `backdrop-filter: blur(var(--ds-lg-popover-ios-blur, 18px)) saturate(1.88) contrast(1.03) brightness(1.04)` + `175ms` iOS 26 高斯去模糊入场（`ds-ios26-menu-in`: `blur(11px) -> 0px` + `scale(0.965 -> 1)`，结束自动释放无残留 `filter`）；
     - 跨视图与内容切换（聊天 ↔ 工作、ChatGPT ↔ Codex、侧栏切页/切会话、设置切页签）通过 `triggerIos26ViewBlur()` 施加 `205ms` GPU 高斯聚焦显影（`[data-dream-lg-view-enter="1"]` -> `ds-ios26-view-in`: `blur(9px) -> 0px`），动画结束立即卸载属性避免常驻 Backdrop Root；
  4. **实测 CDP 性能基准门禁（同一台 Intel Arc D3D11 @ `dpr=2` / 42 步连续快速划过侧栏）**：
     - SVG 滤镜图元：`29×8` 降至 **`29×1`**（`feColorMatrix: 0`, `feBlend: 0`，**8× 降载**）；
     - 42 步总耗时：`67.0ms` → **`27.2ms`**（**-59.4%**），均帧耗时 `1.58ms` → **`0.64ms`**（**2.47× 提速**）；
     - P95 帧耗时：`10.0ms` → **`1.6ms`**（**6.25× 提速**，远低于 144Hz `6.94ms` 帧预算），最大峰值 `15.4ms` → **`6.8ms`**（峰值也压进 144Hz 预算内）；
     - 主线程 `RecalcStyleMs`：`15.20ms` → **`5.04ms`**（**-66.8%**），`ScriptMs`：`55.52ms` → **`16.46ms`**（**-70.4%**），总 `TaskMs`：`149.03ms` → **`48.10ms`**（**-67.7% / 3.1× 提速**）。
     - **未来任何改动若导致 P95 > 4ms、出现非零 `feColorMatrix/feBlend` 或在 rAF 内写布局属性，一律视为阻断级性能回归，禁止合并。**

### 42. 【v5.0】严禁对模式下拉与「聊天 ↔ 工作」触发全页动画或劫持 Framer Motion FLIP（根治 Codex 闪烁与 Work 附着栏随机分离）
- **故障现象**：
  1. 在 Codex 模式下点击 `Codex v` 打开模式切换菜单时，底部 `随心输入` 输入框每次都会整体发虚闪烁；
  2. 在 GPT 模式下反复切换 `聊天 ↔ 工作` 时，`workRail`（`选择项目 / 文件 / 插件`）会以随机距离（`5–18px`）向下分离并卡住，且即便未分离也会因 FLIP 中途抓取的旧 `clip-path` 留下 `~6px` 视觉缝隙。
- **根本原因**：
  1. `onViewSwitchClick` 误命中 `button[aria-label*="切换模式"]` 与分段切换器，且 `ACTIVE_PAGE_OFF` 包含 `[inert]`、`dream-skin.css` 对 `[data-app-shell-active-page="true"]:not([inert])` 自动施加带 `transform + blur` 的入场动画——弹窗打开/关闭切换 `[inert]` 或点击分段器时，整页被施加 `transform`，直接干扰 Framer Motion 的 FLIP 布局投影；
  2. `composerChat` 曾挂在外层 `ComposerLayoutRoot` 而 `composerWork` 挂在内层 `[data-composer-body]`，叠加热区 `transition: ... !important` 与 `85ms` 延迟切换，导致 FLIP 中途边框/区域跳变；同时 `syncDockedRailClipPaths()` 在 FLIP 未落定时缓存了过大的 `overlap`。
- **硬性规则**：
  - `ACTIVE_PAGE_OFF` 严格仅匹配 `[data-app-shell-active-page="false"]`，严禁包含 `[inert]`；删除 `[data-app-shell-active-page="true"]:not([inert])` 自动动画规则，并将 `button[aria-label*="切换模式"]` 与 `Chat | Work` 分段器彻底移出视图切换动画；
  - `composerChat` 与 `composerWork` 统一挂载于同一内层 `[data-composer-body]`，删除主输入框上覆盖原生过渡的 `transition: ... !important`；
  - `switcherModeToggleOnly` 时立即同步（`0ms`）执行 `syncSurfaceMarkers()`，`syncDockedRailClipPaths()` 对 `overlap` 设合理上限并在 FLIP 落定后（`340ms` / `560ms`）二次贴合，确保 5/5 轮反复切换保持 `0.00px` 严丝合缝。

### 43. 【v5.0】鸿蒙 7 动效规范：打开零模糊利落弹出、退出专属高斯模糊景深消散 + 方案 A 流体玻璃拉伸胶囊 + 独立视口点光源零重绘
- **故障现象**：旧版弹窗/菜单打开时带有 `blur(11px)` 模糊显影，关闭却瞬间硬切；侧栏点光源挂载在 `aside.app-shell-left-panel` 内引发 `864×326px` `feDisplacementMap` 每帧重栅格化，叠加 `frameDt <= 0.032s` 截断导致侧栏悬停胶囊滞后 1–2 行。
- **硬性规则**：
  - **打开 = 0px 模糊利落弹簧（`ds-h7-pop-open` / `ds-h7-view-enter`）**，**关闭/退出 = 高斯模糊景深消散（`ds-h7-pop-exit`：`blur(0px -> 12px)`、`opacity 1 -> 0`、`scale(1 -> 0.95)`、`215ms`）**；
  - `ExitBlurController` 在弹窗打开瞬间立即注册 `trackedPopups`（`capturePopupSnapshot(host, ignoreOpacity=true)` 避开入场首帧 `opacity: 0` 漏捕），并在 `beforetoggle(closed)` / `data-state="closed"` / `domObs` 移除节点时生成 `pointer-events: none` 的 `.ds-h7-exit-ghost` 播完自动销毁（零 DOM 残留）；Studio 抽屉关闭同样执行 `blur(0px -> 12px)` 退场；
  - 菜单/侧栏悬停胶囊采用 **方案 A「流体玻璃拉伸胶囊」**：半透水晶底（`0px` 廉价发白模糊）+ 细亮白高光边 + 沿移动方向体积守恒拉伸（`scaleY` 拉长、`scaleX` 轻收）+ 欠阻尼回弹（`omega = 2π / 0.072, zeta = 0.68`），`frameDt` 允许至 `64ms` 防止掉帧慢动作；
  - `.ds-lg-bevel-pl` 隔离挂载于 `document.body`（`position: fixed`）同步精确四角圆角与三侧边内边距，彻底消除侧栏 `feDisplacementMap` 随鼠标重绘；侧栏通过 `aside.app-shell-left-panel::before` 绘制可见 14–18px 润圆下坡内倒角（浅色/白色壁纸下同样具备清晰厚重台子立体感）。

### 44. 【v5.0】任意导入 ZIP 通用全自动液态玻璃适配规范（PowerShell 5.1 采样避坑 + 暗色黑曜石氛围底色）
- **故障现象**：社区暗色/高反差壁纸 ZIP（如丝柯克）在导入后因 `import-theme-zip.ps1` 硬编码冷蓝 `#0d111a`、且 PowerShell 5.1 算术式内联 `(if ...)` 静默抛错落入回退色板，叠加运行时暗色区 `tint=0` 仅 `0.016` 不透明度与顶栏菜单 `文件 编辑 视图 帮助` 深色字，导致文字浮在亮云与暖灯上难以阅读、Studio 暗色面板发灰浑浊。
- **硬性规则**：
  - `import-theme-zip.ps1` 严禁在 PowerShell 5.1 算术表达式内直接写 `(if ...)`（必须拆为独立变量），对任意 ZIP（含嵌套目录或无 `theme.json` 的纯壁纸 ZIP）统一通过 44×44 网格采样真实暗部/中调氛围 RGB、动态范围 `p10/p90` 与高饱和高亮主色（`lum >= 0.22, sat >= 0.22`），自动派生与壁纸同频的黑曜石/珍珠色板；
  - `renderer-inject.js` 暗色模式与 Studio 抽屉统一读取 `THEME.colors.panel / background / panelAlt` 并赋予 `crystal` 级智能黑曜石通透保底透明度（`pure` 保留极透），CSS 显式保障暗色顶栏应用菜单（`文件 编辑 视图 帮助`）与输入框占位符高对比度白色可读，确保**未来任意导入的新 ZIP 均零定制开箱即用**。

### 45. 【v5.4】严禁主输入框绑定 `:focus-within`、严禁用 SVG 虚线块做任务流光（必须 1:1 采用 Antigravity 纯 CSS `::after` 液态极光与纯白晶透静止边）+ 全皮肤 `0px` 基线左下角弹窗
- **故障现象**：
  1. 聊天模式下点击侧栏会话「`⋯`」打开/关闭右键菜单时，居中主输入框边框/亮度反复闪烁变化；
  2. 用周长 SVG `<rect>` + 多层 `stroke-dasharray` 绘制任务流光时，不仅因 `viewBox` 宽高比缩放导致左侧椭圆向内错位切过 `+` 按钮，叠加多层固定透明度虚线更呈现出廉价分段虚线与刺眼荧光红/黄，且厚重橙色发光停止按钮与深灰 `■` 图标严重冲突；
  3. `buildFresnelRimGrad()` 在默认 `dispersion=34` 时向暗色侧栏/附着栏/分段器注入高饱和粉色边框，失去 Antigravity 截图里干净高级的纯白晶透亮边质感；
  4. 暗色 `sidebarPop` 曾加 `blur(max(5.5px,...))` 且旧皮肤全局 `blur > 0` 向下继承，导致只有单一皮肤左下角弹窗呈现基线无雾水镜。
- **硬性规则**：
  - **主输入框严禁绑定 `:focus-within` 改写 `box-shadow` 或剥离陡坡倒角**，悬停仅微调 `::after` 透明度；
  - **执行任务流光严禁挂载任何 `<svg>` 虚线层或厚重外光雾**，必须 1:1 采用 Antigravity 架构：在 `dream-skin.css` 声明 `@property --ds-lg-aurora-angle`，直接作用于 Chat / Work / Codex 主输入框自身的 `::after`（`1.5px` 蒙版环，`0.00px` 永不错位）以 `conic-gradient(from var(--ds-lg-aurora-angle), transparent -> --ds-aurora-b -> #fff -> --ds-aurora-a -> transparent)` 丝滑流动，JS 仅用 `rgbToHsl({ r, g, b })` 实时采样局部壁纸写入柔和珠光整数 RGB（`--ds-aurora-b/a`）；停止按钮排除发送钮重填充，保持半透轻圆底 + Antigravity 同款单圈 `ds-lg-sonar` 轻声纳（`0 -> 12px`），结束触发 `720ms` `ds-lg-settled-flash`；
  - **静止态晶透亮边以纯白高光为主**（`buildFresnelRimGrad` 在默认色散 `<= 42%` 时输出纯白光学高光，暗色侧栏、`workRail`、`codexRail` 与主输入框统一采用干净单层纯白高光唇 + 主框背光泛光，杜绝杂乱暗边与单色粉/橙线框）；
  - **`sidebarPop` 跨全部浅色/暗色/烟灰皮肤一律默认 `0px` 模糊纯基线水镜**（`resolveZoneEffective` 不继承全局 `blur`，暗色不加模糊保底），Studio 20 个区域预览均具备 `📍` 实景定位与专属 `sidebarPop` 缩略图。

### 46. 【v6.0】移植 Antigravity 暗室氛围幕 + Tier-2 WebGL2 左侧栏光学贴图（「亮窗口」核心架构）与 HiDPI 严格无折痕规范
- **架构剖析（为什么 Antigravity 玻璃质感与「左亮右暗」层次远优于旧版 ChatGPT）**：
  1. **全屏暗幕 vs 未压暗原始采样**：Antigravity 在主画布壁纸上覆盖全屏暗色氛围幕 `.agy-ds-wp-veil`（`rgb(8 11 20 / 0.28 -> 0.22 -> 0.34)`），而左侧栏 Tier-2 WebGL2 着色器（`GPU_FRAG`）直接采样**未压暗的原始壁纸纹理 `uArt`**，天然形成左侧栏比周围暗室亮 ~25–35% 的「亮窗口」空间分离；旧版 ChatGPT 在 Liquid Glass 模式下清空了全屏暗幕且侧栏用 `backdrop-filter` 叠加暗底，导致全屏同亮、左栏反而偏灰；
  2. **真 WebGL2 离屏光学贴图 vs 单通道 SVG**：Antigravity 左侧栏通过 WebGL2 单次烘焙 PNG blob（`0.00ms/帧` 运行成本），具备**真 3 通道 RGB 色散（`crR/g/crB`）、中心微丝/边缘锐利 Mipmap LOD、`whiteNeutral` 纯白高光防发灰、`22px` 宽厚凸镜弧面折射（`pow(1-t, 1.65)`）**与内嵌菲涅耳亮边；旧版 ChatGPT 侧栏仅跑单通道 `9–14px` SVG `feDisplacementMap`，既薄又每帧重绘；
  3. **向内折射 HiDPI 防折痕红线**：在 Windows `dpr = 2` 屏上，向内 `<feDisplacementMap>`（负 `scale`）若去掉 `1 / dpr` 分母直接拉到 `-32`，会导致 `dy'/dy < 0` 并在 `composerWork` 顶边产生倒影 V 型折痕；必须保持 `monotonicLensCap` 含 `dpr` 分母（`(1.62 * bezel) / (gain * exp * dpr)`，封顶 `26 / dpr`），配合扩大至 `14–25px` 的宽倒角与暗色 `1.0px` 光学微丝柔化实现厚润无折痕折射；
  4. **新增 DIL 卡片与跨明暗品牌字**：ChatGPT 新版 Agent 交互清单卡片使用 `[data-d-component="card"]`（原仅匹配 `[data-d-component="box"]` 导致整块实心灰底）；`aside.app-shell-left-panel button[aria-label^="切换模式"]` 必须跨 `light` / `dark` 统一 `color: var(--ds-text) !important`，防止原生暗色下切到浅色皮肤（Asuka / Alpha Lock）时 `"ChatGPT v"` 变成近白色看不清。
- **硬性规则**：
  - 暗色液态玻璃模式在 `@layer dreamskin-accessibility` 中直接通过 `body` 多层背景叠加全屏氛围暗幕（`linear-gradient(180deg, rgb(8 11 20 / .30) 0%, rgb(8 11 20 / .22) 55%, rgb(8 11 20 / .36) 100%), var(--dream-skin-art)`），零新增 DOM、零破坏 `backdrop-filter` 采样且绝不污染浅色皮肤；
  - 左侧栏 `aside.app-shell-left-panel[data-dream-lg-gpu="1"]` 通过 Tier-2 WebGL2 离屏烘焙 `--ds-lg-gpu-bg` 直接铺设于宿主 `background-image`（`background-origin/clip: border-box; backdrop-filter: none`），保留 `::before` 陡坡倒角唇与 `::after` 菲涅耳边环；解析 `getComputedStyle(document.body).backgroundPosition` 时必须取**最后一个逗号分段**以对齐多层背景下的 `var(--ds-art-position)`，且在 `applyRootState` 与 `img.onload`（含 `180ms` 兜底复刷）主动触发 `refreshGpuTiles()`，并在 `cleanupFn` 中完整回收所有 blob URL 与 `WEBGL_lose_context`；
  - 严禁修改 `assets/antigravity-*`、触碰 `Antigravity.exe` 或干扰 Antigravity 守护进程（端口 `9235`）。

### 47. 【v6.1】全应用弹出/展开窗口统一「左下角弹窗（`sidebarPop`）」基线晶透陡坡倒角玻璃规范（跨全部皮肤与未来 ZIP）
- **设计要求**：所有弹出/展开式浮层——包括模型与思考强度选择器、模式切换菜单、`+` 附件菜单、`/` 命令菜单、项目/插件下拉、右键/`⋯` 菜单、非设置模态窗及侧栏预览卡——统一采用与左下角「用量/头像（`sidebarPop`）」完全一致的晶透水镜玻璃质感（实时 Snell 凸镜折射 + `1.20px` 轻光学微丝 + 窄陡蓝宝石倒角 + 纯白菲涅耳亮边），且跨全部浅色/暗色/烟灰皮肤及未来导入 ZIP 自动生效。
- **硬性规则**：
  - `resolveZoneEffective()` 与 `applyLiveTuneRuntime()` 将 `sidebarPop` / `popover` / `slash` / `attach` 四个浮层区纳入统一的 `isFloatingPopZone` 通道（默认模糊 `30% => 1.20px`，绝不继承旧皮肤全局重模糊，也不叠加 `18px/10.5px` iOS 厚磨砂或 `smoked` 实灰底，同时各区仍保留 Studio 独立滑块自由调校能力）；
  - `LENS_SLOTS` 新增实时尺寸拟合的 `popover` 透镜槽（`ds-lg-lens-popover-live`，参数与 `sidebarPop` 1:1 对齐：`baseScale: 24, bezel: 12–18px`），并在 `beforetoggle(open)` 与 `OPTICS_STRUCTURAL_SEL` 中实时触发 `refreshAllOptics(0)`；
  - `ZONE_OPTICS.popover` 与 `sidebarPop` 对齐为 `{ hi: 0.24, mid: 0.085, lo: 0.165, blurSpan: 4.0 }`，并删除 `dream-skin.css` 末尾针对弹出层的 `smoked` / `:not([data-dream-lg-style="pure"])` 旧阴影覆盖块。

### 48. 【v6.2 → v7.0】ChatGPT 原生 DIL 交互卡片输入/删除/全选清空/语音听写全链路防竞态根治（`DilImeGuard` v2）
- **故障现象**（用户录屏 `11月29日.mp4`、`屏幕录制 2026-12-09 170802.mp4`、`170851.mp4` 逐帧实拍，**有无皮肤均复现**）：
  1. **拼音输入残留字母（`170802.mp4` `00:00–00:24`）**：在 `[data-dil-response] textarea` 连续打中文拼音并按空格确认时，前缀拼音被固化留在汉字前（`ren'men人们可能`、`geng'duo更多选择`、`kai'che出行`），甚至在按空格前就被拆分成 `geng'duo'geng'duo'xuan'ze`；
  2. **连续退格回弹 & `Ctrl+A` 清空回滚（`170851.mp4` `00:00–00:24`）**：长按退格删除到 `...may choo` 时已删字符突然复活回 `...may choose to`（且光标跳回末尾误删后续汉字）；`00:19` `Ctrl+A + Backspace` 将文本框彻底清空后，`00:21` 整句旧文本 `When driving becomes easier, more people may choose to` 凭空复活填回；
  3. **流式语音输入撕裂重复（`170851.mp4` `00:25–00:32`）**：语音听写边说边上屏（`有了更好的` → `有了更好的道路，能使得` → `...`）时，迟到的旧值回写打断语音识别流，导致整句撕裂并反复拼接重复片段（`有了更好的，能使得了更好的道路，能使得人们有了更多条件与有了更多选择...`）。
- **实测根因（100% 为 ChatGPT 上游 DIL 引擎缺陷 + v6.2 防护的 4 个遗漏）**：
  1. ChatGPT 原生 DIL `Textarea`（`function d`）用 `value: (x == null || hasPendingEvent) ? local : x` 驱动异步沙盒 Worker（单次往返 `300ms–2000ms`），既不处理 IME 组合，也不对高频输入防抖；
  2. v6.2 仅拦截了 `isComposing === true` 的拼音事件，**未合并非组合态的高频退格与语音分段事件**——长按退格 17 秒会堆积 50+ 个慢速 Worker RPC（积压长达 5–10 秒），把早期旧值挤出 `MAX_RECENT = 36` 并超过 `2200ms` 保护窗，导致 `Ctrl+A` 清空后整句旧文复活、语音流式识别被撕裂；
  3. v6.2 在 `cleanup()` 中同步卸载了 `dilImeGuardCleanup`，导致用户切到「原版预览 / 暂停皮肤」时失去防护。
- **v7.0 彻底根治方案（`assets/renderer-inject.js` `installDilImeGuard()` -> `window.__dsDilImeGuard` v2）**：
  1. **全量输入合并防风暴**：在 `window` 捕获阶段拦截 DIL 文本控件的**全部原始 `input` 事件**（拼音、长按退格、`Ctrl+A` 清空、流式语音听写均直接由浏览器原生 0ms 响应，绝不向 DIL Worker 刷屏），统一在停顿 `380ms` 后（且 `!st.composing`）借助 React `_valueTracker` **仅派发 1 次**干净的合成 `input`；
  2. **零丢字即时提交冲洗**：在 `window` 捕获阶段监听 `pointerdown`（点击外部「提交/检查/下一题」按钮前）、`keydown`（`Ctrl+Enter` / `<input>` `Enter`）与 `focusout`，在点击/提交生效前同步冲洗最新值到 React；
  3. **聚焦期无条件防旧值覆盖 + 失焦后 `2500ms` `prevSyncedVal` 尾浪防护**：只要控件处于聚焦且本次聚焦有过编辑（`st.dirtyInFocus`）或处于组合态，**无条件拦截一切非显式提交清空的过期 `el.value = next` 写入**（彻底废除 `2200ms` 超时与 `36` 条容量上限）；未聚焦程序重置或提交后清空 `""` 正常放行；
  4. **无皮肤常驻**：`window[STATE_KEY].cleanup()` 不再卸载 `window.__dsDilImeGuard`，无论开启液态玻璃皮肤、暂停皮肤还是切换「原版预览」，均全程生效（仅在热更新新版脚本时无损替换）；同步在 `onMenuInput` 首行保留 `if (event.isComposing) return;`。

### 49. 【v6.3】ChatGPT Dots / Orbit 模式全皮肤液态玻璃适配规范（清黑幕、去 `article.message-row` 误套框、双端玻璃气泡与浮标）
- **故障现象**（用户录屏 `屏幕录制_2026-12-06_134624.mp4`）：切换到 Dots 模式（「小小姜」）后，主区域 `y >= 118px` 被 4 层不透明纯黑背景（`.messaging-root` / `.messaging-embedded` / `.thread-pane` / `main.thread-pane`）整块盖死，导致壁纸消失、底部输入框折射纯黑；每条消息外层 `article.message-row` 被通用 `article` 规则误套上 `736px` 满宽模糊矩形框；用户气泡保持实心亮蓝 `rgb(0, 177, 255)`，表情回应徽章带实心黑底与 `2px` 实黑描边，顶部「小小姜」浮标在消息上滚时与正文文字重叠。
- **硬性规则**：
  - 通用 `article` 玻璃卡片规则（`assets/dream-skin.css`）必须严格排除 `.message-row`（`article:not(.message-row)`），且 `.messaging-root article.message-row` 与多段容器 `.message-surface > .message-bubble:has([data-orbit-message-parts])` 保持完全无框透明，防止整行套框与代码块双重套框；
  - 清除 `.messaging-root` / `.messaging-embedded` / `.thread-pane` / `main.thread-pane` 全部 4 层不透明背景及 `.composer-wrap:not([data-has-composer-surface])` 实色底边；**严禁在 `.messages-scroll` 上使用 `mask-image`**（Chromium 会创建 Backdrop Root 阻断子气泡 `backdrop-filter` 采样壁纸），改为给顶部 `.group\/orbit-profile span[class*="group-hover/orbit-profile"]` 常驻独立毛玻璃徽章衬底隔离上滚文字；
  - 暗色/浅色/烟灰/经典全皮肤自动适配：左侧 Dot 气泡与 `.working-indicator` 采用黑曜石/珍珠水晶玻璃（保留原生分组圆角），右侧用户气泡纳入 `BUBBLE_SEL`（获动态 Snell 折射 + 强调色左缘 + 纯白菲涅耳边 + `var(--ds-text)` 跨明暗可读字色），代码块纳入 `OUTPUT_SURFACE_SEL`，同步适配 `[data-dot-request-card]` / `.guided-connection-card` / `[data-dot-answer-card]` / `.group\/resource-card` / `.message-reaction` / `.file-drop-overlay` / `.reply-chain-panel`，并在 `syncSurfaceMarkers` 中跳过 `.messaging-root` / `main.thread-pane`，在 `BUSY_TURN_SEL` 中接入 `.messaging-root .working-indicator[data-visible="true"]` 与侧栏 `[data-sidebar-destination^="builtin:orbit:"]` 动效。

### 50. 【v6.4】全模式滚动折射与双层液态玻璃重叠透亮规范（根治双负号反向透镜与 `/ dpr` 压扁，1:1 对齐 Antigravity `135009` 凸面弯月物理）
- **故障现象**（用户参考 Antigravity 录屏 `屏幕录制 2026-12-06 135009.mp4` 指出）：ChatGPT 全部模式（Chat / Work / Codex / Dots）在滚动对话时，文字经过底部液态玻璃输入框或两张液态玻璃卡片（用户气泡/写作卡/Dot 气泡与输入框）叠到一起时，几乎看不出 Antigravity 那种明显的边缘弯折折射，且两层玻璃叠加后发闷发浊不够透亮。
- **数学与光学根因**：
  1. **双负号反向折射 Bug**：`buildSnellMapDataUrl()` 已经采用与 Antigravity 一致的 `-nx / -ny` 编码（`127.5 - nx * mag * 127.5`），但 `createDisplacementFilter()` 与 `setFilterOptics()` 又对 `<feDisplacementMap scale>` 取了负号（`(-mag).toFixed(2)`）；负负得正导致在 Chromium Skia `P(x + scale*(R/255-0.5), y + scale*(G/255-0.5))` 中射线被**向外推出玻璃边界**而非向内聚光，不仅失去凸面水滴折射，还在 `dpr=2` 屏上诱发边缘 V 型折痕；
  2. **`/ dpr` 过度压扁折射强度**：为压制上述反向折射折痕，旧版 `monotonicLensCap()` 强行除以 `dpr` 并封顶 `26/dpr`，导致实机 `dpr=2` 下 `composerChat` 实际 `scale` 仅 `-8.40`、`workRail` 仅 `-5.44`、`bubble/writing` 仅 `-9.83`（比 Antigravity 的 `+36 / +20 / +32` 弱了 **3.5×–4.3×**）；
  3. **双层叠加发暗发糊**：旧版暗色模式下 `composer` 体色 `0.16/0.22` + `brightness(1.02)`、`bubble`/`writing` 默认 `blur(3.2px)`、Dots 助手气泡 `blur(8px)` + `0.38/0.48` 且无 Snell 透镜，两层叠加后总雾度与暗度迅速堆积。
- **硬性规则**：
  - **严禁对 `-nx / -ny` 编码的 Snell 贴图使用负 `scale`**：`createDisplacementFilter()` 与 `setFilterOptics()` 必须输出**正数 `+mag`**，与 `-nx / -ny` 配合实现严格向内聚光的 1:1 Antigravity 凸面弯月折射（`lipSoft = 0.38 + 0.62 * Math.min(1, u / 0.14)`），单行 `46px` `composerChat` 稳定落在 `+26px`（零镜像倒字）、多行 `composerWork / composerCodex` 与 `writing / bubble` 落在 `+32..+36px`；
  - **透亮双层叠光规范**：暗色 `crystal` 模式下主输入框/附着栏采用 `0.65px` 极轻微丝 + 通透体色（`0.08/0.13`）+ `saturate(1.62) brightness(1.08) contrast(1.03)`；用户气泡降至 `1.1px`（体色 `0.10/0.15`，`saturate(1.58) brightness(1.07)`）；写作/代码卡降至 `1.8px`（`saturate(1.56) brightness(1.06)`）；Dots 助手气泡与卡片统一接入实时 Snell 凸面透镜 + `2.0px–2.4px` 轻透晶面，且 `.thread-scroll-container` 与 `.messaging-root .messages-scroll` 强制 `mask-image: none !important`，确保滚动文字与双层玻璃卡片重叠时如清水晶般透亮并沿倒角丝滑弯折。


---

## 五、v5.0 → v6.1 用户审美复盘与完整演进手册（为什么不满意 → 踩过哪些坑 → 改到什么地步才满意 → 具体如何改的）

> 本节专门记录 ChatGPT Desktop 液态玻璃引擎从 `v4` 演进至 **`v6.1` 新基线（`chatgpt-v6-baseline`）** 期间的每一次审美拉锯、真实踩坑、被彻底否决的错误方向、用户最终拍板的验收标准以及精确的代码改动路径。后续无论迭代新皮肤、升级 ChatGPT 客户端或做跨端适配，都必须先对照本节，**严禁退回已被否决的方案**。

---

### A. 任意导入 ZIP 的通用全自动适配（解决只调单一皮肤与暗色文字不可读）

1. **为什么不满意**
   - 早期若只针对单个皮肤（如丝柯克）手工硬调参数，未来一旦导入新的社区主题 ZIP，新皮肤要么回退成死板的冷蓝/发灰底色，要么暗色顶部应用菜单（`文件 编辑 视图 帮助`）和输入框占位符浮在亮云/暖灯壁纸上几乎看不清。
   - 用户明确要求：**不能靠写死单皮肤参数凑合，后续导入的任意浅色/暗色 ZIP 都必须开箱即用、自动契合壁纸色系与液态玻璃质感。**
2. **踩过的坑与被否决方案**
   - **坑 1（硬编码底色）**：旧版 `scripts/import-theme-zip.ps1` 对暗色主题硬编码冷蓝 `#0d111a`，导致暖调/酒红/紫调壁纸导入后氛围割裂。
   - **坑 2（PowerShell 5.1 语法静默异常）**：在 PowerShell 5.1 的算术表达式中直接内联 `(if (...) { ... } else { ... })` 会抛出解析/运行异常并被 `catch` 吞掉，结果整套图像采样静默回退到固定色板，长期未被发现。
   - **坑 3（社区 `theme.css` 污染玻璃）**：社区主题 ZIP 自带的 `theme.css` 大量使用不透明实心填充背景，若直接生效会彻底盖死透明壁纸与玻璃折射；而运行期暗色区 `tint=0` 仅 `0.016` 透明度，又会让文字在高对比亮壁纸前发飘。
3. **改到什么地步才满意（验收标准）**
   - 任意社区 ZIP（包括带嵌套子目录、甚至不含 `theme.json` 的纯壁纸压缩包）导入后，自动保留原皮并派生 Liquid Glass 变体；
   - 自动提取壁纸真实暗部/中调氛围色与高亮强调色，杜绝千篇一律的冷灰/死蓝；
   - 暗色模式下顶栏应用菜单（`文件 编辑 视图 帮助`）、侧栏文字与输入框占位符清晰易读，Studio 暗色抽屉保持黑曜石通透感而非脏灰。
4. **具体如何改的**
   - 重写 `scripts/import-theme-zip.ps1` 的图像采样逻辑：采用 `44×44` 网格采样计算真实暗部/中调氛围 RGB、动态范围 `p10/p90` 与高亮高饱和主色（`lum >= 0.22, sat >= 0.22`），**将所有条件判断拆为独立变量**彻底避开 PowerShell 5.1 算术内联 `if` 陷阱；自动将社区 `theme.css` 归档为 `theme.original.css` 防止覆盖玻璃层。
   - 在 `assets/renderer-inject.js` 与 `assets/dream-skin.css` 中，暗色模式与 Studio 抽屉统一动态读取 `THEME.colors.panel / background / panelAlt` 赋予黑曜石通透保底透明度，并显式提高暗色顶栏菜单与占位符的文字对比度。

---

### B. 玻璃边缘陡坡倒角 + 侧栏/菜单悬停胶囊 + 鸿蒙 7 景深退出动效

1. **为什么不满意**
   - **玻璃边缘不够精致**：早期宽平的 `14–18px` 内倒角把面板边缘压得偏厚偏浊，缺少蓝宝石水晶那种「中心如水清透、最外圈紧致陡峭折光」的锐利立体感。
   - **悬停高光廉价且会卡死**：侧栏与菜单项悬停曾用大面积发白毛玻璃块，既遮挡壁纸又呆板；而且把鼠标移入左下角用量弹窗里的「管理用量」再移出后，悬停亮框会残留卡死在原地不消失。
   - **弹窗开关动效反了**：旧版菜单打开时带着 `blur(11px)` 糊着出现、关闭时却一帧硬切消失，观感发闷且不跟手；同时侧栏点光源跟随鼠标移动时触发整块 `feDisplacementMap` 重绘，导致悬停胶囊掉帧滞后 1–2 行。
2. **踩过的坑与被否决方案**
   - **坑 1（发白厚磨砂悬停块）**：廉价、挡壁纸、破坏水晶通透感，已永久废弃。
   - **坑 2（点光源挂在侧栏内部）**：把 `.ds-lg-bevel-pl` 放进 `aside.app-shell-left-panel` 内，鼠标每动 1px 都会迫使 Chromium 重栅格化整张 `864×326px` 侧栏折射层。
   - **坑 3（漏捕入场首帧与缺少离场清理）**：弹窗入场首帧 `opacity: 0` 导致退出幽灵快照漏捕；悬停控制器缺少 `pointerleave` / `blur` / `scroll` 强制归零，造成「管理用量」亮框卡住。
3. **改到什么地步才满意（验收标准）**
   - 玻璃主体中心保持如水清透，最外圈（约 `5–6px`）呈现陡峭、圆润、高对比的 3D 蓝宝石倒角高光；
   - 菜单/侧栏悬停是一枚极薄、透明发亮的**方案 A 流体玻璃拉伸胶囊**，随鼠标移动顺滑拉伸回弹，鼠标离开任何菜单或弹窗瞬间干脆消失（零残留卡框）；
   - 弹窗与 Studio 抽屉**打开 0px 模糊利落弹起**，**关闭时带高斯模糊（`0px -> 12px`）景深消散**，且全过程无掉帧滞后。
4. **具体如何改的**
   - 收紧 `::before` 与浮层容器的多层窄陡蓝宝石内倒角 `box-shadow`；
   - 在 `assets/renderer-inject.js` 落地 **方案 A 流体玻璃拉伸胶囊**（透明水晶底 + 细亮白高光边 + 沿移动方向体积守恒拉伸 + `omega = 2π / 0.072, zeta = 0.68` 欠阻尼弹簧，放宽 `frameDt` 上限至 `64ms`），并补齐 `pointerout` / `pointerleave` / `blur` / `scroll` 强制清框逻辑；
   - 新增 `ExitBlurController`：打开瞬间用 `capturePopupSnapshot(host, ignoreOpacity=true)` 立即建档，在 `beforetoggle(closed)` / `data-state="closed"` / 节点移除时派生 `pointer-events: none` 的 `.ds-h7-exit-ghost` 执行 `215ms` `blur(0px -> 12px)` 退场后自动销毁；
   - 将 `.ds-lg-bevel-pl` 隔离挂载至 `document.body`（`position: fixed`），彻底切断鼠标移动对侧栏折射层的重绘干扰。

---

### C. 模式切换防闪烁与「聊天 ↔ 工作」附着栏防随机分离（Codex / Work 稳定性）

1. **为什么不满意**
   - 在 Codex 模式下点开 `Codex v` 模式切换菜单时，下方主输入框每次都会跟着发虚闪烁；
   - 在 GPT 模式下反复点击顶部 `聊天 ↔ 工作` 切换时，`workRail`（`选择项目 / 文件 / 插件` 附着栏）经常随机向下脱节 `5–18px` 并卡死，即便贴住也会露出一条约 `6px` 的视觉黑缝。
2. **踩过的坑与被否决方案**
   - **坑 1（对 `[inert]` 与模式切换器强加全页转场动画）**：弹窗打开时 React/Radix 会给页面加 `[inert]`，结果 CSS/JS 误把 `[inert]` 当成“页面切换”，对整页套上 `transform + blur`，直接把 Framer Motion 的 FLIP 坐标投影算崩。
   - **坑 2（聊天与工作输入框挂载层级不一致 + `!important` 劫持过渡）**：`composerChat` 曾挂在外层 `ComposerLayoutRoot` 而 `composerWork` 挂在内层 `[data-composer-body]`，叠加 `transition: ... !important` 与 `85ms` 延迟打标，导致 FLIP 途中尺寸跳变、`syncDockedRailClipPaths()` 缓存到错误 `overlap`。
3. **改到什么地步才满意（验收标准）**
   - 反复点开/关闭 `Codex v` / `ChatGPT v` 下拉菜单，主输入框零抖动、零发虚；
   - 连续 5 轮以上快速往返切换 `聊天 ↔ 工作`，`workRail` 与主输入框每次都保持 `0.00px` 严丝合缝贴合，绝不随机下掉或留黑缝。
4. **具体如何改的**
   - `ACTIVE_PAGE_OFF` 严格仅匹配 `[data-app-shell-active-page="false"]`（移除 `[inert]`），删除 `[data-app-shell-active-page="true"]:not([inert])` 自动动画规则，将 `button[aria-label*="切换模式"]` 与 `Chat | Work` 分段器排除出全页转场；
   - `composerChat` 与 `composerWork` 统一挂载至同一内层 `[data-composer-body]`，删掉主输入框上覆盖 Framer Motion 的 `transition: ... !important`；
   - `switcherModeToggleOnly` 改为 `0ms` 同步打标，并在 `syncDockedRailClipPaths()` 对 `overlap` 设上限、在 FLIP 落定后（`340ms` / `560ms`）二次贴合校验。

---

### D. 执行任务流光与停止按钮（从“太阴间/太廉价”到 1:1 Antigravity 液态极光）

1. **为什么不满意**
   - **第一版**：旋转光盘在单行超宽胶囊形 Chat 输入框里被压成变形椭圆，外发光过于突兀；
   - **第二版（最严重翻车，用户原话：“这动画改的也太阴间了，这他妈啥玩意啊？和那个 Anti Gravity 完全就是不是一个样子，太廉价了”）**：
     - 左侧圆弧向内严重偏移，直接切穿 `+` 附件按钮；
     - 边框出现粗糙的红/黄/橙 3 段拼接荧光虚线，像劣质跑马灯；
     - 右下角停止按钮变成一块刺眼发亮的橙色实心块，和里面深灰色 `■` 图标严重打架；
     - Work 与 Codex 模式未同步排查，流光色彩也无法随壁纸动态呼吸变化。
2. **踩过的坑与被永久废弃的方案**
   - **永久废弃方案（周长 SVG `<rect>` + 多层 `stroke-dasharray`）**：SVG `viewBox` 与非等比圆角矩形缩放天然导致圆弧错位切按钮，且多层定长虚线叠出廉价霓虹分段感——**后续严禁再用 SVG 虚线绘制任务流光**。
   - **低级代码坑 1（`rgbToHsl` 参数传错）**：6 处调用误写为 `rgbToHsl(r, g, b)` 而函数签名为 `rgbToHsl({ r, g, b })`，全部静默返回 `NaN`，导致动态壁纸配色失效并退化成写死的刺眼荧光色。
   - **低级代码坑 2（按钮选择器误伤停止键）**：`button[class~="bg-primary-solid"]` 把发送按钮的实心高饱和样式错误套到了停止按钮上。
   - **低级代码坑 3（TDZ 声明顺序错误）**：`sizeFxCanvas()` 过早调用尚未声明的 `syncAuroraSize()`。
3. **改到什么地步才满意（验收标准）**
   - 效果 1:1 复刻 Antigravity：一条极细（`1.5px`）、无缝紧贴输入框真实圆角外沿（`0.00px` 永不错位）的丝滑单道流光，首尾柔淡过渡，**颜色实时取自输入框所在局部壁纸并柔和珠光化**；
   - Chat、Work、Codex 三种模式完全统一，无任何分段虚线或刺眼荧光；
   - 停止按钮保持干净的半透轻圆底 + 深/浅清晰 `■` 图标，仅带克制的 Antigravity 同款单圈轻声纳（`ds-lg-sonar`），任务结束触发一次干脆的完成微闪（`ds-lg-settled-flash`）。
4. **具体如何改的**
   - 彻底删除全部 SVG 虚线流光叠加层；
   - 在 `assets/dream-skin.css` 声明 `@property --ds-lg-aurora-angle`，直接作用于 Chat / Work / Codex 主输入框自身 `::after`（`1.5px` 蒙版环 + `conic-gradient(from var(--ds-lg-aurora-angle), transparent -> --ds-aurora-b -> #fff -> --ds-aurora-a -> transparent)`）；
   - 修复 `assets/renderer-inject.js` 全部 6 处 `rgbToHsl({ r, g, b })` 调用并输出合法整数 RGB（`hslToRgbStr`）动态写入 `--ds-aurora-a/b`，同时用 `window.__dsLgRefreshAurora?.()` 规避 TDZ；
   - 在发送按钮选择器中显式排除所有停止/暂停按钮，新增 `ds-lg-sonar` 与 `720ms` `ds-lg-settled-flash`。

---

### E. 侧栏 `⋯` 菜单导致主输入框闪烁 + Studio 20 区实景定位预览

1. **为什么不满意**
   - 在聊天模式下点击左侧栏任意会话的「`⋯`」更多菜单时，页面正中央的主输入框边框和亮度会肉眼可见地来回闪烁一次（用户录屏 `134732.mp4` 实拍）；
   - 打开 Studio 逐区调参时，选中 `sidebarPop`（左下角弹窗）缩略图直接回落成通用的输入框示意，且 20 个区的缩略图长得太像，用户根本分不清当前调的到底是界面上哪一块。
2. **踩过的坑与被否决方案**
   - **坑 1（主输入框绑定 `:focus-within` 改写边框与倒角）**：点击侧栏 `⋯` 菜单会瞬间夺走或返还焦点，触发主输入框 `:focus-within` 规则重算 `box-shadow`、剥离/恢复陡坡倒角，造成整个输入框像闪屏一样亮暗跳变。
   - **坑 2（单元素抽象缩略图）**：脱离周围 UI 语境的纯矩形示意缺乏空间锚点，且遗漏 `sidebarPop` 专属预览模板。
3. **改到什么地步才满意（验收标准）**
   - 点开或关闭侧栏任意菜单时，主输入框的边框、亮度和 `computedStyle` 逐字节完全静止（零闪烁）；
   - Studio 每个区域都具备清晰的 `📍` 真实界面定位标注与带上下文参照（`.pv-ctx` 淡化背景 + `.pv-focus` 高亮目标块）的微型实景图，选中 `sidebarPop` 时直接展示贴近真实的左下角头像/用量弹出卡预览。
4. **具体如何改的**
   - 从 `assets/dream-skin.css` 中彻底移除主输入框（Chat / Work / Codex）上所有改写 `box-shadow` 与倒角的 `:focus-within` 规则，悬停仅微调 `::after` 透明度；
   - 在 `assets/renderer-inject.js` 的 Studio 预览生成器中补齐 `sidebarPop` 专属模板，为全部 20 个分区构建带空间参照的 `.pv-ctx / .pv-focus` 实景层级与 `📍` 位置徽标。

---

### F. 暗色质感与 Antigravity 的深度差距（「左亮窗 / 右暗室」+ 发光主输入框 + WebGL2 光学贴图）

1. **为什么不满意**
   - 用户直接把**同一套丝柯克皮肤**在 Antigravity 和 ChatGPT 上的实拍截图并排对比，一针见血地指出了核心审美落差：
     - **空间层次差距**：“Antigravity 除了左边那个侧边栏之外，剩下地方都暗一些，只有左边侧边栏是亮的，和周围暗色主题形成了非常好的呼应与分离；ChatGPT 里边还是没有这种效果”；
     - **玻璃与发光质感差距**：“Antigravity 整体通透度和玻璃感比 ChatGPT 好，输入框和整体是一个呼应、有克制的发光质感；ChatGPT 中间那版粉边线框和模糊融合都不好看”。
   - 用户明确提出：**先深入对比分析 Antigravity 代码到底好在哪里，把它的底层光学优势吸收移植到 ChatGPT，但绝不能改动 Antigravity 本身，且浅色皮肤不能被误伤。**
2. **踩过的坑与被否决方案**
   - **坑 1（粉色静止线框边）**：`buildFresnelRimGrad()` 在默认 `dispersion=34` 时把高饱和粉色混进了暗色静止边框，显得像廉价霓虹框，远不如 Antigravity 干净高级的纯白晶透亮边。
   - **坑 2（仅靠单通道 SVG `feDisplacementMap` 模拟侧栏玻璃）**：旧版 ChatGPT 侧栏既没有全屏暗幕衬托，又用暗底 `backdrop-filter` 叠加单通道薄折射，导致全屏一样亮、左栏反而发灰发闷，且缺失真实 3 通道 RGB 色散与中心柔化/边缘锐利光学层次。
   - **坑 3（HiDPI `dpr=2` 折痕事故）**：第一次加大折射幅度时误删了 `monotonicLensCap` 中的 `/ dpr` 分母，导致 Windows `200%` 缩放屏上 `composerWork` 顶部出现明显的水平倒影 V 型折叠折痕。
   - **坑 4（多层 `body` 背景定位错位 & 竞态初始化）**：给暗色 `body` 叠加全屏暗幕后，`backgroundPosition` 变成 `"50% 50%, 65% 43%"`，若仍取第一段会导致 WebGL2 侧栏采样壁纸错位；此外 `img.onload` 偶尔早于 `data-dream-has-2` 就绪导致首帧未烘焙。
   - **坑 5（界面细节穿帮）**：ChatGPT 新版 Agent 交互卡片使用 `[data-d-component="card"]`（原规则只写了 `box`），变成一块格格不入的实心深灰卡片；原生暗色壳切浅色皮肤（Asuka / Alpha Lock）时左上角 `"ChatGPT v"` 按钮字色变成近白色几乎看不见；点击消息区时 `.thread-scroll-container:focus-visible` 出现突兀橙色焦点外框。
3. **改到什么地步才满意（验收标准）**
   - **暗色皮肤（丝柯克及未来所有暗色 ZIP）**：主画布自然压暗 `22%–36%` 营造深邃暗室氛围，**唯独左侧栏**以未压暗的原始壁纸通过 WebGL2 光学着色器化作通透立体的「亮窗口」，带真实 3 通道 RGB 色散、宽厚圆润折射边缘、中心柔丝与纯白菲涅耳高光，且运行时 `0.00ms/帧`；
   - **主输入框**：干净的纯白晶透高光边 + 克制贴合整体的背光泛光 + `1.0px` 轻光学微丝，在 `dpr=2` 高分屏上 `0` 折痕、绝不发灰也不做廉价彩色细线框；
   - **浅色皮肤（明日香）与烟灰皮肤（Alpha Lock）**：完全不受暗室幕布污染，左上角 `"ChatGPT v"` 高对比度清晰可见，新版 DIL 交互卡片通透玻璃化，消息区无橙色焦点框。
4. **具体如何改的**
   - **暗室氛围幕（零新增 DOM）**：在 `assets/dream-skin.css` 的 `@layer dreamskin-accessibility` 中，仅对暗色液态玻璃的 `body` 多层背景叠加 `linear-gradient(180deg, rgb(8 11 20 / .30) 0%, rgb(8 11 20 / .22) 55%, rgb(8 11 20 / .36) 100%), var(--dream-skin-art)`，浅色主题完全免疫；
   - **移植 Tier-2 WebGL2 左侧栏光学贴图引擎**：在 `assets/renderer-inject.js` 完整移植 Antigravity 的 `GPU_VERT` / `GPU_FRAG`（直接采样未压暗原始壁纸 `uArt`，真 3 通道 `crR/g/crB` 色散 + Mipmap 中心微丝/边缘锐利 LOD + `whiteNeutral` 纯白防发灰保护 + `22px` 凸镜弧面折射），单次烘焙为 PNG blob 铺在 `aside.app-shell-left-panel[data-dream-lg-gpu="1"]` 的 `border-box` 背景上并保留 `::before` 倒角与 `::after` 菲涅耳环；解析 `backgroundPosition` 时固定取**最后一个逗号分段**，在 `applyRootState` 与 `img.onload`（含 `180ms` 兜底复刷）同步触发烘焙，卸载时完整回收 blob 与 `WEBGL_lose_context`；
   - **纯白晶透边 & HiDPI 防折痕**：`buildFresnelRimGrad` 在默认色散 `<= 42%` 下输出纯白光学高光；`monotonicLensCap` 严格保留 `dpr` 分母（`(1.62 * bezel) / (gain * exp * dpr)`，封顶 `26 / dpr`）并配合更宽润的 `14–25px` 倒角消除 `composerWork` V 型折痕；
   - **细节补齐**：补全 `[data-d-component="card"]` 玻璃化、`aside.app-shell-left-panel button[aria-label^="切换模式"]` 跨明暗强制 `color: var(--ds-text) !important`、暗色侧栏 SVG `drop-shadow` 与 `.thread-scroll-container:focus-visible { outline: none !important }`。

---

### G. 全应用弹出/展开窗口统一「左下角弹窗（`sidebarPop`）」晶透陡坡倒角玻璃（跨全部皮肤）

1. **为什么不满意**
   - **早期阶段**：左下角头像/用量弹窗曾被套上厚重模糊，且后面一度只有单一皮肤恢复了通透基线，切换到其他皮肤（浅色/烟灰/新导入皮肤）依然糊成一片；用户明确否定：“只有那一个皮肤是基线版本的状态下，剩下的全部都是模糊的那种，融合也不好看”。
   - **定标阶段**：当左下角头像与用量管理弹窗最终打磨到位后，用户直接把它定为**全应用弹窗审美标杆**：“左下角的头像和用量管理那个位置，它打开的那个玻璃的效果就是我想要的效果。其他的，比如选择模型啊什么乱七八糟那些，只要是能弹出来的、像它这种展开方式的窗口，全部做成和它那种一样的形式——不仅仅是这一个皮肤，其他的皮肤也要做这种适配。”
2. **踩过的坑与被否决方案**
   - **坑 1（弹窗体系分裂）**：左下角 `sidebarPop` 走了通透水镜 + 实时 Snell 凸镜折射，而模型选择器、`+` 附件菜单、`/` 命令菜单、`⋯` 右键菜单仍走 `10.5px–18px` 的 iOS 重磨砂 `popover/slash/attach` 管线，且没有任何实时折射透镜槽。
   - **坑 2（旧皮肤配置与 CSS 末尾覆写暗中作祟）**：
     - `ZONE_OPTICS.popover` 浅色背景透明度高达 `0.38`（几乎是 `sidebarPop` `0.24` 的两倍）；
     - `assets/dream-skin.css` 底部残留的 `smoked` 与 `:not([data-dream-lg-style="pure"])` 旧规则把非纯透皮肤的弹窗阴影和底色重新改浑；
     - 用户目录 `%LOCALAPPDATA%\JBYLiquidGlass\dream-skin-plugin.json` 里残留的旧版本逐皮肤 `popover/slash/attach` 高模糊覆盖值持续生效，导致切到别的皮肤立刻变糊。
3. **改到什么地步才满意（验收标准）**
   - 全应用所有弹出/展开式浮层——左下角头像/用量弹窗、模型与思考强度选择器、`+` 附件菜单、`/` 命令菜单、模式切换菜单、项目/插件下拉、右键/`⋯` 菜单、非设置模态窗及侧栏预览卡——**视觉表现与左下角 `sidebarPop` 1:1 统一**：
     - 实时几何拟合的 Snell 凸镜边沿折射 + `30% => 1.20px` 极轻光学微丝 + `saturate(1.52) contrast(1.02) brightness(1.02)` + 窄陡蓝宝石倒角 + 纯白菲涅耳高光边；
   - **跨全部皮肤一致生效**：暗色（丝柯克）、浅色通透（明日香）、浅色烟灰（Alpha Lock）及未来任意导入 ZIP 全部默认命中同一晶透标杆，同时每个区域在 Studio 里仍可独立微调。
4. **具体如何改的**
   - 在 `assets/renderer-inject.js` 中合并 `sidebarPop / popover / slash / attach` 为统一 `isFloatingPopZone` 通道（默认模糊 `30% => 1.20px`，屏蔽全局重模糊继承，取消暗色 `5.5px` 模糊保底），将 `ZONE_OPTICS.popover` 与 `sidebarPop` 1:1 对齐（`hi: 0.24, mid: 0.085, lo: 0.165, blurSpan: 4.0`）；
   - 在 `LENS_SLOTS` 中新增实时拟合的 `popover` 透镜槽（`ds-lg-lens-popover-live`，`baseScale: 24, bezel: 12–18px`），并在 `beforetoggle(open)` 与 `OPTICS_STRUCTURAL_SEL` 中实时调用 `refreshAllOptics(0)` 确保弹窗一展开即带精确折射；
   - 在 `assets/dream-skin.css` 中统一全部浮层与非设置弹窗的晶透陡坡倒角 `box-shadow` 与 `backdrop-filter`，**删除文件末尾残留的 `smoked` / `:not([data-dream-lg-style="pure"])` 旧覆写块**；
   - 清理 `%LOCALAPPDATA%\JBYLiquidGlass\dream-skin-plugin.json` 中历史残留的各皮肤弹窗重模糊覆盖项，并在丝柯克、明日香、Alpha Lock 三套代表皮肤上完成实机截图验收。

---

### 附：`chatgpt-v6-baseline` 视觉与工程红线速查表

| 维度 | 新基线（`v6.1`）最终标准 | 已被永久否决的旧方案（禁止回退） |
|---|---|---|
| 暗色空间层次 | 主画布 `22–36%` 暗室幕布 + **唯独左侧栏** WebGL2 采样原始壁纸做「亮窗口」 | 全屏同亮无层次 / 侧栏叠加暗底发灰 / 误伤浅色皮肤 |
| 左侧栏玻璃渲染 | Tier-2 WebGL2 离屏烘焙（3 通道 RGB 色散 + Mipmap LOD + `0.00ms/帧`） | 仅靠单通道 `9–14px` SVG `feDisplacementMap` 每帧重绘 |
| 主输入框质感 | 纯白晶透亮边 + 克制背光泛光 + `1.0px` 轻微丝 + HiDPI `dpr` 防折痕 | 粉色/橙色静止细线框、厚重混合糊底、`:focus-within` 闪屏 |
| 任务执行流光 | 1:1 Antigravity 纯 CSS `@property` + `::after` `1.5px` 液态极光 + 壁纸动态取色 | SVG `<rect>` 虚线分段跑马灯（切 `+` 按钮、荧光廉价）、橙色实心停止键 |
| 全应用弹出窗口 | 全浮层统一左下角 `sidebarPop` 标杆（实时 Snell + `1.20px` 微丝 + 窄陡倒角，跨全皮肤） | `10.5–18px` 重磨砂、仅单一皮肤清透其余发糊、`smoked` 实灰盖死 |
| 开关与悬停交互 | 鸿蒙 7「打开 0px 利落、退出 `0->12px` 高斯消散」+ 方案 A 流体拉伸胶囊（离场即清） | 打开模糊/关闭硬切、发白毛玻璃块、悬停亮框残留卡死、点光源触发侧栏重绘 |
| 模式与附着栏 | `ACTIVE_PAGE_OFF` 排除 `[inert]`、Chat/Work 共挂内层、`workRail` `0.00px` 贴合 | 模式菜单令主框发虚、切换聊天/工作时附着栏随机分离 `5–18px` |
| 新 ZIP 通用适配 | 44×44 动态氛围色采样（拆变量避 PS 5.1 坑）+ 自动黑曜石保底与顶栏白字 | 硬编码 `#0d111a`、PS 5.1 算术内联 `if` 静默回退、只调单一皮肤 |
