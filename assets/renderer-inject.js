// Canonical cross-platform renderer. Run tools/sync-runtime-assets.mjs after editing.
((cssText, artDataUrl, themeConfig) => {
  const SELECTOR_CONTRACT = {"schema":"codex-dream-skin-selectors/1","selectors":[{"key":"shell-main","selector":"main:is(.main-surface, [data-app-shell-main-surface], [class*=\"_MainContentSurface_\"])","tier":"L1","scope":"all","required":true},{"key":"left-panel","selector":"aside.app-shell-left-panel","tier":"L1","scope":"all","required":true},{"key":"header-tint","selector":"header:is(.app-header-tint, [data-app-shell-header-edge-scroll], [class*=\"_Header_\"]), header[data-app-shell-titlebar=\"true\"] [data-app-shell-main-titlebar=\"true\"][data-testid=\"app-shell-header-context-menu-surface\"]","tier":"L1","scope":"all","required":true},{"key":"main-content-top-fade","selector":":is(.app-shell-main-content-top-fade, [data-app-shell-main-content-top-fade]:not(:has(*)), [class*=\"_MainContentTopFade_\"])","tier":"L2","scope":"all","required":false},{"key":"home-icon","selector":"[data-testid=\"home-icon\"]","tier":"L1","scope":"home","required":true},{"key":"home-route","selector":"[role=\"main\"]:has([data-testid=\"home-icon\"])","tier":"L1","scope":"home","required":true},{"key":"home-route-css","selector":"[role=\"main\"]","tier":"L1","scope":"home","required":true},{"key":"home-banners","selector":".home-banners","tier":"L2","scope":"home","required":false},{"key":"composer-chrome","selector":":is(.composer-surface-chrome, [class*=\"_ComposerLayoutRoot_\"], [data-composer-surface-variant][data-composer-radius-variant])","tier":"L2","scope":"home+thread","required":false},{"key":"composer-toolbar","selector":":is(.composer-surface-chrome [class*=\"_footer_\"], [class*=\"_ComposerLayoutRoot_\"] [class*=\"_ComposerLayoutFooter_\"], [data-composer-surface-variant][data-composer-radius-variant] :is([data-composer-footer-responsive], [class*=\"_ComposerLayoutFooter_\"], [class*=\"_footer_\"]))","tier":"L2","scope":"home+thread","required":false},{"key":"home-utility","selector":":is([class*=\"_homeUtilityBar_\"], [class*=\"_ComposerHomeUtilityBar_\"])","tier":"L2","scope":"home","required":false},{"key":"game-source","selector":"[data-feature=\"game-source\"]","tier":"L2","scope":"home","required":false},{"key":"home-suggestions","selector":".group\\/home-suggestions","tier":"L2","scope":"home","required":false},{"key":"project-selector","selector":".group\\/project-selector","tier":"L2","scope":"home config","required":false},{"key":"markdown","selector":"[class*=\"_markdown\"]","tier":"L2","scope":"thread","required":false},{"key":"thread-surface","selector":".thread-scroll-container","tier":"L2","scope":"thread","required":false},{"key":"message","selector":":is([data-message-author-role], [data-local-conversation-user-anchor], [data-local-conversation-final-assistant])","tier":"L2","scope":"thread","required":false},{"key":"settings-panel","selector":"[data-settings-panel-slug=\"general-settings\"]","tier":"L2","scope":"settings","required":false},{"key":"appearance-radio","selector":"input[name=\"appearance-theme\"]","tier":"L2","scope":"settings","required":false},{"key":"overlay-menu","selector":"[role=\"menu\"]","tier":"L2","scope":"overlay","required":false},{"key":"overlay-dialog","selector":"[role=\"dialog\"]","tier":"L2","scope":"overlay","required":false},{"key":"overlay-popper","selector":"[data-radix-popper-content-wrapper]","tier":"L2","scope":"overlay","required":false}],"stableTestids":["app-shell-header-context-menu-surface","home-icon","theme-preview"]};
  const STATE_KEY = "__CODEX_DREAM_SKIN_STATE__";
  const DISABLED_KEY = "__CODEX_DREAM_SKIN_DISABLED__";
  const STYLE_REGISTRY_KEY = "__CODEX_DREAM_SKIN_STYLE_SHEETS__";
  const STYLE_ID = "codex-dream-skin-style";
  const SHELL_ATTR = "data-dream-shell";
  const THEME_ATTR = "data-dream-theme";
  const PART_ATTR = "data-ds-part";

  const COMPOSER_BORDER_BRIDGES = [
    "border-color", "border-top-color", "border-right-color", "border-bottom-color",
    "border-left-color", "border-width", "border-top-width", "border-right-width",
    "border-bottom-width", "border-left-width", "border-style", "border-top-style",
    "border-right-style", "border-bottom-style", "border-left-style",
  ].map((property) => ({
    property,
    variable: `--ds-community-composer-${property}`,
  })).filter(({ variable }) => cssText.includes(`${variable}:`));
  const ROOT_ATTRS = [
    "data-dream-skin", SHELL_ATTR, THEME_ATTR, "data-dream-upload-alpha",
    "data-dream-art-wide", "data-dream-art-safe", "data-dream-task-mode",
    "data-dream-art-safe-area", "data-dream-art-task-mode", "data-dream-art-aspect",
    "data-dream-art-ready",
  ];

  const initialRoute = new URLSearchParams(String(location.search || ""))
    .get("initialRoute") || "";
  const pathname = String(location.pathname || "");
  const excludedPetSurface = location.protocol === "app:" && (
    pathname.endsWith("/avatar-overlay-composition-surface.html") ||
    initialRoute === "/avatar-overlay" || initialRoute.startsWith("/avatar-overlay/")
  );
  if (excludedPetSurface) {
    const previous = window[STATE_KEY];
    if (typeof previous?.cleanup === "function") previous.cleanup();
    window[DISABLED_KEY] = true;
    return;
  }
  const VERSION = __DREAM_SKIN_VERSION_JSON__;
  const STYLE_REVISION = __DREAM_SKIN_STYLE_REVISION_JSON__;
  const PAYLOAD_REVISION = __DREAM_SKIN_PAYLOAD_REVISION_JSON__;
  const THEME = themeConfig && typeof themeConfig === "object" ? themeConfig : {};
  const isLiquidGlassEdition = () => {
    const id = String(THEME.id || "custom");
    return id === "harmony-liquid-glass-lunar" || id.endsWith("-liquid-glass") || THEME.liquidGlass === true;
  };
  // Only adapt declarations in the already validated community layer. Keep
  // foregrounds, borders and element opacity intact. Relative colors preserve
  // authored RGB/alpha (including percentages); local preferences replace alpha
  // rather than multiplying it. Opaque legacy literals use the same 30% default
  // as public background tokens. Explicit `transparent` remains an empty layer.
  const communityStart = cssText.indexOf("@layer dreamskin-community {");
  if (communityStart >= 0) {
    const communityCss = cssText.slice(communityStart).replace(
      /(^[ \t]*background-color:\s*)([^;]+?)(\s*!important;)/gm,
      (declaration, prefix, color, suffix) => {
        const value = color.trim();
        if (value.toLowerCase() === "transparent") return declaration;
        const hasAlpha = /^#(?:[0-9a-f]{4}|[0-9a-f]{8})$/i.test(value)
          || /^rgba\(/i.test(value) || /^var\(/i.test(value);
        return `${prefix}rgb(from ${value} r g b / var(--ds-user-surface-alpha, ${hasAlpha ? "alpha" : "0.20"}))${suffix}`;
      },
    );
    cssText = cssText.slice(0, communityStart) + communityCss;
  }
  // Cache structural :has() predicates as element markers. Chromium otherwise
  // re-evaluates these stylesheet conditions during every native hover update.
  const CSS_PREDICATES = [{"selector":":has([role=\"main\"])","attribute":"data-dream-has-0","branches":[{"selector":"[role=\"main\"]","relation":"descendant"}],"replacement":":is(:where([data-dream-has-0]), :is(* [role=\"main\"]):not(*))"},{"selector":":has(main:is(.main-surface, [data-app-shell-main-surface], [class*=\"_MainContentSurface_\"]))","attribute":"data-dream-has-1","branches":[{"selector":"main:is(.main-surface, [data-app-shell-main-surface], [class*=\"_MainContentSurface_\"])","relation":"descendant"}],"replacement":":is(:where([data-dream-has-1]), :is(* main:is(.main-surface, [data-app-shell-main-surface], [class*=\"_MainContentSurface_\"])):not(*))"},{"selector":":has(main:is(.main-surface, [data-app-shell-main-surface], [class*=\"_MainContentSurface_\"]):not([data-app-shell-active-page=\"false\"], [data-app-shell-active-page=\"false\"] *) [role=\"main\"])","attribute":"data-dream-has-2","branches":[{"selector":"main:is(.main-surface, [data-app-shell-main-surface], [class*=\"_MainContentSurface_\"]):not([data-app-shell-active-page=\"false\"], [data-app-shell-active-page=\"false\"] *) [role=\"main\"]","relation":"descendant"}],"replacement":":is(:where([data-dream-has-2]), :is(* main:is(.main-surface, [data-app-shell-main-surface], [class*=\"_MainContentSurface_\"]):not([data-app-shell-active-page=\"false\"], [data-app-shell-active-page=\"false\"] *) [role=\"main\"]):not(*))"},{"selector":":has([data-testid=\"home-icon\"])","attribute":"data-dream-has-3","branches":[{"selector":"[data-testid=\"home-icon\"]","relation":"descendant"}],"replacement":":is(:where([data-dream-has-3]), :is(* [data-testid=\"home-icon\"]):not(*))"},{"selector":":has(> .home-banners)","attribute":"data-dream-has-4","branches":[{"selector":".home-banners","relation":"child"}],"replacement":":is(:where([data-dream-has-4]), :is(* > .home-banners):not(*))"},{"selector":":has([data-ds-part=\"main\"])","attribute":"data-dream-has-5","branches":[{"selector":"[data-ds-part=\"main\"]","relation":"descendant"}],"replacement":":is(:where([data-dream-has-5]), :is(* [data-ds-part=\"main\"]):not(*))"},{"selector":":has([data-ds-part=\"main\"], [data-ds-part=\"home\"])","attribute":"data-dream-has-6","branches":[{"selector":"[data-ds-part=\"main\"]","relation":"descendant"},{"selector":"[data-ds-part=\"home\"]","relation":"descendant"}],"replacement":":is(:where([data-dream-has-6]), :is(* [data-ds-part=\"main\"], * [data-ds-part=\"home\"]):not(*))"},{"selector":":has(:is([class*=\"_homeUtilityBar_\"], [class*=\"_ComposerHomeUtilityBar_\"]))","attribute":"data-dream-has-7","branches":[{"selector":":is([class*=\"_homeUtilityBar_\"], [class*=\"_ComposerHomeUtilityBar_\"])","relation":"descendant"}],"replacement":":is(:where([data-dream-has-7]), :is(* :is([class*=\"_homeUtilityBar_\"], [class*=\"_ComposerHomeUtilityBar_\"])):not(*))"},{"selector":":has(input[type=\"text\"])","attribute":"data-dream-has-8","branches":[{"selector":"input[type=\"text\"]","relation":"descendant"}],"replacement":":is(:where([data-dream-has-8]), :is(* input[type=\"text\"]):not(*))"},{"selector":":has(> input[type=\"text\"])","attribute":"data-dream-has-9","branches":[{"selector":"input[type=\"text\"]","relation":"child"}],"replacement":":is(:where([data-dream-has-9]), :is(* > input[type=\"text\"]):not(*))"},{"selector":":has([data-codex-composer-root])","attribute":"data-dream-has-10","branches":[{"selector":"[data-codex-composer-root]","relation":"descendant"}],"replacement":":is(:where([data-dream-has-10]), :is(* [data-codex-composer-root]):not(*))"},{"selector":":has(*)","attribute":"data-dream-has-11","branches":[{"selector":"*","relation":"descendant"}],"replacement":":is(:where([data-dream-has-11]), :is(* *):not(*))"},{"selector":":has(> .horizontal-scroll-fade-mask .group\\/project-selector)","attribute":"data-dream-has-12","branches":[{"selector":".horizontal-scroll-fade-mask .group\\/project-selector","relation":"child"}],"replacement":":is(:where([data-dream-has-12]), :is(* > .horizontal-scroll-fade-mask .group\\/project-selector):not(*))"},{"selector":":has(> [data-mention-list-scroll-area])","attribute":"data-dream-has-13","branches":[{"selector":"[data-mention-list-scroll-area]","relation":"child"}],"replacement":":is(:where([data-dream-has-13]), :is(* > [data-mention-list-scroll-area]):not(*))"},{"selector":":has(~ [role=\"dialog\"] [data-testid=\"image-preview-dismiss-area\"] table)","attribute":"data-dream-has-14","branches":[{"selector":"[role=\"dialog\"] [data-testid=\"image-preview-dismiss-area\"] table","relation":"sibling"}],"replacement":":is(:where([data-dream-has-14]), :is(* ~ [role=\"dialog\"] [data-testid=\"image-preview-dismiss-area\"] table):not(*))"},{"selector":":has([data-testid=\"image-preview-dismiss-area\"] table)","attribute":"data-dream-has-15","branches":[{"selector":"[data-testid=\"image-preview-dismiss-area\"] table","relation":"descendant"}],"replacement":":is(:where([data-dream-has-15]), :is(* [data-testid=\"image-preview-dismiss-area\"] table):not(*))"},{"selector":":has(table)","attribute":"data-dream-has-16","branches":[{"selector":"table","relation":"descendant"}],"replacement":":is(:where([data-dream-has-16]), :is(* table):not(*))"}]
    .filter((item) => item.selector !== ":has(*)" && cssText.includes(item.selector));
  // Cache the remaining structural checks on their actual control groups.
  // Keep input state such as :focus-visible in native CSS.
  const controlPredicates = [
    [':has(> [class*="indicator-"])', '[role="group"]'],
    [':has(> button[aria-pressed])', '[role="group"]'],
    [':has([data-composer-rail-item="present"])', '[data-composer-rail]'],
    [':has([data-mention-list-scroll-area], [role="listbox"], [role="menu"], [data-mention-section-id])', '[data-composer-overlay-floating-ui] > div'],
    [':has(> :is([role="menu"], [role="listbox"], [role="dialog"], [data-radix-menu-content], div[data-state="open"]))', '[data-radix-popper-content-wrapper]'],
    [':has([data-settings-panel])', '[role="dialog"], [data-ds-part="dialog"]'],
    [':has(button)', '[data-oai-writing-block-surface] [class~="in-data-[conversation-print]:hidden"]'],
    [':has(> input)', '[role="dialog"] div[class*="rounded-full"]'],
  ];
  controlPredicates.forEach(([selector, ownerSelector], index) => {
    if (!cssText.includes(selector)) return;
    const attribute = `data-dream-has-control-${index}`;
    // A non-matching alternative gives the marker the same weight as a
    // type selector for the button and input predicates.
    const replacement = selector === ":has(button)" || selector === ":has(> input)"
      ? `:is(:where([${attribute}]), jby-unused-selector)`
      : `[${attribute}]`;
    CSS_PREDICATES.push({ selector, ownerSelector, attribute, replacement });
  });
  for (const { selector, replacement } of CSS_PREDICATES) {
    cssText = cssText.replaceAll(selector, replacement);
  }
  const ART = THEME.art && typeof THEME.art === "object" ? THEME.art : {};
  const ART_METADATA = THEME.artMetadata && typeof THEME.artMetadata === "object"
    ? THEME.artMetadata : null;
  const ANALYSIS_CACHE_KEY = "__CODEX_DREAM_SKIN_ANALYSIS_CACHE__";
  const THEME_VARIABLES = [
    "--ds-upload-panel-alpha", "--ds-upload-bg-alpha", "--ds-upload-panel-alt-alpha",
    "--ds-user-surface-alpha",
    "--ds-bg", "--ds-panel", "--ds-panel-2", "--ds-green", "--ds-lime", "--ds-on-accent",
    "--ds-cyan", "--ds-purple", "--ds-text", "--ds-muted", "--ds-line",
    "--ds-bg-rgb", "--ds-panel-rgb", "--ds-panel-2-rgb", "--ds-accent-rgb",
    "--ds-accent-alt-rgb", "--ds-secondary-rgb", "--ds-highlight-rgb",
    "--ds-text-rgb", "--ds-muted-rgb", "--ds-line-rgb",
    "--dream-art-focus-x", "--dream-art-focus-y", "--dream-art-position",
    "--dream-skin-focus-x", "--dream-skin-focus-y", "--dream-skin-art-position",
    "--dream-skin-name", "--dream-skin-tagline", "--dream-skin-project-prefix",
    "--dream-skin-project-label", "--dream-skin-brand-subtitle", "--dream-skin-status",
    "--dream-skin-quote", "--dream-skin-art",
    "--ds-theme-color-background", "--ds-theme-color-panel",
    "--ds-theme-color-panel-alt", "--ds-theme-color-accent",
    "--ds-theme-color-accent-alt", "--ds-theme-color-secondary",
    "--ds-theme-color-highlight", "--ds-theme-color-text",
    "--ds-theme-color-muted", "--ds-theme-color-line",
    "--ds-theme-font-family", "--ds-theme-font-scale",
    "--ds-theme-surface-radius", "--ds-theme-surface-opacity",
    "--ds-theme-surface-blur", "--ds-theme-surface-border-alpha",
    "--ds-theme-surface-shadow", "--ds-theme-image-focus-x",
    "--ds-theme-image-focus-y", "--ds-theme-image-zoom",
    "--ds-theme-image-dim", "--ds-theme-image-task-intensity",
    "--ds-theme-density-scale", "--ds-theme-motion-level",
    "--ds-live-refract-mult", "--ds-live-blur-mult", "--ds-live-rim-mult",
    "--ds-live-weight-body", "--ds-live-weight-ctrl", "--ds-live-weight-head",
  ];
  const selectorByKey = new Map(SELECTOR_CONTRACT.selectors.map((entry) => [entry.key, entry]));
  const stableTestidSelector = (testid) => SELECTOR_CONTRACT.stableTestids?.includes(testid)
    ? `[data-testid="${testid}"]` : null;
  const installToken = {};
  const existingAnalysisCache = window[ANALYSIS_CACHE_KEY];
  const analysisCache = existingAnalysisCache && typeof existingAnalysisCache.get === "function" &&
    typeof existingAnalysisCache.set === "function" ? existingAnalysisCache : new Map();
  window[ANALYSIS_CACHE_KEY] = analysisCache;
  let artAnalysis = typeof THEME.artKey === "string" ? analysisCache.get(THEME.artKey) ?? null : null;
  let analysisTimer = null;
  let rootObserver = null;
  let partObserver = null;
  let bodyReadyHandler = null;
  let styleMode = null;
  let styleNode = null;
  let styleSheet = null;
  let harmonyCleanup = null;
  let dilImeGuardCleanup = null;

  const now = () => typeof performance === "object" && typeof performance.now === "function"
    ? performance.now() : Date.now();
  const metrics = {
    ensureCalls: 0,
    rootPasses: 0,
    routePasses: 0,
    layoutReads: 0,
    attributeWrites: 0,
    styleWrites: 0,
    styleRepairs: 0,
    partPasses: 0,
    partWrites: 0,
    predicatePasses: 0,
    predicateWrites: 0,
    predicateMs: 0,
    navigationEvents: 0,
    safetyPasses: 0,
    analysisRuns: 0,
    analysisCacheHits: artAnalysis ? 1 : 0,
    firstEnsureMs: null,
    analysisMs: null,
  };

  const previous = window[STATE_KEY];
  if (typeof previous?.cleanup === "function") previous.cleanup();
  window[DISABLED_KEY] = false;

  const existingStyleRegistry = window[STYLE_REGISTRY_KEY];
  const styleRegistry = existingStyleRegistry instanceof Set ? existingStyleRegistry : new Set();
  window[STYLE_REGISTRY_KEY] = styleRegistry;
  const artUrl = (() => {
    const comma = artDataUrl.indexOf(",");
    const mime = /^data:([^;,]+)/.exec(artDataUrl)?.[1] || "image/png";
    const binary = atob(artDataUrl.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return URL.createObjectURL(new Blob([bytes], { type: mime }));
  })();

  const cssString = (value) => JSON.stringify(String(value ?? ""));

  const setStyleProperty = (root, name, value) => {
    if (root.style.getPropertyValue(name) !== value) {
      root.style.setProperty(name, value);
      metrics.styleWrites += 1;
    }
  };

  const setAttribute = (root, name, value) => {
    const normalized = String(value);
    if (root.getAttribute(name) !== normalized) {
      root.setAttribute(name, normalized);
      metrics.attributeWrites += 1;
    }
  };

  const parseRgb = (value) => {
    if (!value || value === "transparent") return null;
    const hex = String(value).trim().match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
    if (hex) {
      const digits = hex[1];
      const rgbHex = digits.length <= 4
        ? digits.slice(0, 3).split("").map((digit) => `${digit}${digit}`).join("")
        : digits.slice(0, 6);
      const alphaHex = digits.length === 4
        ? `${digits[3]}${digits[3]}`
        : digits.length === 8 ? digits.slice(6, 8) : "ff";
      const number = Number.parseInt(rgbHex, 16);
      return {
        r: number >> 16,
        g: (number >> 8) & 255,
        b: number & 255,
        alpha: Number.parseInt(alphaHex, 16) / 255,
      };
    }
    const m = String(value).trim().match(
      /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i,
    );
    if (!m) return null;
    return {
      r: Number(m[1]),
      g: Number(m[2]),
      b: Number(m[3]),
      alpha: m[4] === undefined ? 1 : Math.min(1, Math.max(0, Number(m[4]))),
    };
  };

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const rgbString = (value) => {
    const rgb = parseRgb(value);
    return rgb ? [rgb.r, rgb.g, rgb.b]
      .map((channel) => Math.round(clamp(channel, 0, 255)))
      .join(" ") : null;
  };

  const rgbToHex = ({ r, g, b }) => `#${[r, g, b]
    .map((value) => clamp(Math.round(value), 0, 255).toString(16).padStart(2, "0"))
    .join("")}`;

  const relativeLuminance = ({ r, g, b }) => {
    const channels = [r, g, b].map((value) => {
      const normalized = clamp(value, 0, 255) / 255;
      return normalized <= 0.04045
        ? normalized / 12.92
        : ((normalized + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };

  const compositeColor = (value, background, alphaOverride = null) => {
    const foreground = parseRgb(value);
    if (!foreground) return background;
    const alpha = clamp(alphaOverride ?? foreground.alpha ?? 1, 0, 1);
    return {
      r: clamp(foreground.r, 0, 255) * alpha + background.r * (1 - alpha),
      g: clamp(foreground.g, 0, 255) * alpha + background.g * (1 - alpha),
      b: clamp(foreground.b, 0, 255) * alpha + background.b * (1 - alpha),
    };
  };

  const readableAccentInk = (accent, panel, panelAlpha = 0.94) => {
    // Match the composer background alpha and compare both possible backdrop
    // extremes so artwork cannot flip the decision.
    const luminances = [0, 255].map((backdrop) => {
      const surface = compositeColor(
        panel,
        { r: backdrop, g: backdrop, b: backdrop },
        panelAlpha,
      );
      return relativeLuminance(compositeColor(accent, surface));
    });
    const whiteContrast = Math.min(...luminances.map((value) => 1.05 / (value + 0.05)));
    const blackContrast = Math.min(...luminances.map((value) => (value + 0.05) / 0.05));
    return whiteContrast >= blackContrast ? "rgb(255 255 255)" : "rgb(0 0 0)";
  };

  const rgbToHsl = ({ r, g, b }) => {
    const values = [r, g, b].map((value) => value / 255);
    const max = Math.max(...values);
    const min = Math.min(...values);
    const lightness = (max + min) / 2;
    if (max === min) return { h: 0, s: 0, l: lightness };
    const delta = max - min;
    const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    let hue;
    if (max === values[0]) hue = (values[1] - values[2]) / delta + (values[1] < values[2] ? 6 : 0);
    else if (max === values[1]) hue = (values[2] - values[0]) / delta + 2;
    else hue = (values[0] - values[1]) / delta + 4;
    return { h: hue * 60, s: saturation, l: lightness };
  };

  const hslToRgb = ({ h, s, l }) => {
    const hue = ((h % 360) + 360) % 360 / 360;
    if (s === 0) {
      const neutral = Math.round(l * 255);
      return { r: neutral, g: neutral, b: neutral };
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const channel = (offset) => {
      let t = hue + offset;
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return { r: channel(1 / 3) * 255, g: channel(0) * 255, b: channel(-1 / 3) * 255 };
  };

  const detectShellAppearance = () => {
    const root = document.documentElement;
    const nativeTheme = root?.getAttribute("data-theme");
    if (nativeTheme === "dark" || nativeTheme === "light") return nativeTheme;
    if (root?.classList?.contains("electron-dark")) return "dark";
    if (root?.classList?.contains("electron-light")) return "light";
    try { return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; } catch {}
    return "light";
  };

  const makeAdaptivePalette = (sample, shell) => {
    const source = sample || { r: 108, g: 126, b: 136 };
    const hsl = rgbToHsl(source);
    const hue = hsl.s < 0.12 ? 214 : hsl.h;
    const saturation = clamp(hsl.s, 0.38, 0.72);
    const accent = hslToRgb({ h: hue, s: saturation, l: shell === "light" ? 0.42 : 0.66 });
    const accentAlt = hslToRgb({ h: hue + 12, s: saturation * 0.82, l: shell === "light" ? 0.52 : 0.73 });
    const secondary = hslToRgb({ h: hue - 24, s: saturation * 0.64, l: shell === "light" ? 0.56 : 0.62 });
    const highlight = hslToRgb({ h: hue + 24, s: saturation * 0.76, l: shell === "light" ? 0.36 : 0.58 });
    const neutral = (lightness, chroma = 0.08) => rgbToHex(hslToRgb({ h: hue, s: chroma, l: lightness }));
    return shell === "light" ? {
      background: neutral(0.965, 0.07),
      panel: neutral(0.987, 0.035),
      panelAlt: neutral(0.945, 0.09),
      accent: rgbToHex(accent),
      accentAlt: rgbToHex(accentAlt),
      secondary: rgbToHex(secondary),
      highlight: rgbToHex(highlight),
      text: neutral(0.13, 0.10),
      muted: neutral(0.42, 0.08),
      line: `rgba(${Math.round(accent.r)}, ${Math.round(accent.g)}, ${Math.round(accent.b)}, .24)`,
    } : {
      background: neutral(0.055, 0.045),
      panel: neutral(0.085, 0.04),
      panelAlt: neutral(0.125, 0.05),
      accent: rgbToHex(accent),
      accentAlt: rgbToHex(accentAlt),
      secondary: rgbToHex(secondary),
      highlight: rgbToHex(highlight),
      text: neutral(0.93, 0.025),
      muted: neutral(0.69, 0.03),
      line: `rgba(${Math.round(accent.r)}, ${Math.round(accent.g)}, ${Math.round(accent.b)}, .28)`,
    };
  };

  const resolvedShell = () => {
    if (THEME.appearance === "light" || THEME.appearance === "dark") return THEME.appearance;
    // Image luminance may tune accents and scrims, but auto appearance follows
    // Codex/ChatGPT (or the OS fallback) so a bright wallpaper cannot flip a
    // native dark session back to a light shell after analysis.
    return detectShellAppearance();
  };

  const applyTheme = (root, shell) => {
    const declaredColors = THEME.colors && typeof THEME.colors === "object" ? THEME.colors : {};
    const legacyPalette = THEME.palette && typeof THEME.palette === "object" ? THEME.palette : {};
    // macOS themes use the full `colors` contract; older Windows themes used
    // `palette.accent`. Accept both while keeping one renderer source.
    const colors = Object.keys(declaredColors).length ? declaredColors : legacyPalette;
    const hasExplicitKeyList = Array.isArray(THEME.explicitColorKeys);
    const explicit = new Set(hasExplicitKeyList ? THEME.explicitColorKeys : []);
    if (!hasExplicitKeyList && (THEME.colorMode === "explicit" || !Object.hasOwn(THEME, "colorMode"))) {
      for (const key of Object.keys(declaredColors)) explicit.add(key);
    }
    if (typeof legacyPalette.accent === "string") explicit.add("accent");
    const explicitAlpha = (name) => {
      const value = declaredColors[name];
      if (!explicit.has(name) || typeof value !== "string") return null;
      const source = value.trim();
      const supplied = /^#(?:[0-9a-f]{4}|[0-9a-f]{8})$/i.test(source)
        || /^rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*\)$/i.test(source);
      return supplied ? parseRgb(source)?.alpha ?? null : null;
    };
    // Preferences are supplied by the local injector, never by the theme ZIP.
    // Transparency is the visible wallpaper percentage (30 => alpha .70).
    const userAlpha = typeof THEME.userTransparency === "number"
      && Number.isFinite(THEME.userTransparency)
      && THEME.userTransparency >= 0 && THEME.userTransparency <= 100
      ? (100 - THEME.userTransparency) / 100 : null;
    const panelAlpha = userAlpha ?? explicitAlpha("panel") ?? 0.20;
    const backgroundAlpha = userAlpha ?? explicitAlpha("background") ?? panelAlpha;
    const panelAltAlpha = userAlpha ?? explicitAlpha("panelAlt") ?? panelAlpha;
    if (userAlpha !== null) setStyleProperty(root, "--ds-user-surface-alpha", String(userAlpha));
    else root.style.removeProperty("--ds-user-surface-alpha");
    const uploadAlphas = {
      "--ds-upload-panel-alpha": panelAlpha,
      "--ds-upload-bg-alpha": backgroundAlpha,
      "--ds-upload-panel-alt-alpha": panelAltAlpha,
    };
    for (const [name, alpha] of Object.entries(uploadAlphas)) {
      if (alpha !== null) setStyleProperty(root, name, String(alpha));
      else root.style.removeProperty(name);
    }
    if (Object.values(uploadAlphas).some((alpha) => alpha !== null)) {
      setAttribute(root, "data-dream-upload-alpha", "true");
    } else root.removeAttribute("data-dream-upload-alpha");

    const adaptive = makeAdaptivePalette(artAnalysis?.accentRgb, shell);
    const legacyLight = (THEME.appearance === undefined || THEME.appearance === "auto")
      && THEME.colorMode !== "explicit" && shell === "light";
    const structural = new Set(["background", "panel", "panelAlt", "text", "muted"]);
    const pick = (name) => {
      const allowExplicit = explicit.has(name) && !(legacyLight && structural.has(name));
      return allowExplicit && typeof colors[name] === "string" ? colors[name] : adaptive[name];
    };
    const accent = pick("accent");
    const accentAlt = explicit.has("accentAlt") ? pick("accentAlt") : (explicit.has("accent") ? accent : adaptive.accentAlt);
    const variables = {
      "--ds-bg": pick("background"),
      "--ds-panel": pick("panel"),
      "--ds-panel-2": pick("panelAlt"),
      "--ds-green": accent,
      "--ds-lime": accentAlt,
      "--ds-cyan": pick("secondary"),
      "--ds-purple": pick("highlight"),
      "--ds-text": pick("text"),
      "--ds-muted": pick("muted"),
      "--ds-line": explicit.has("line") && typeof colors.line === "string" ? colors.line : adaptive.line,
    };

    for (const [name, value] of Object.entries(variables)) {
      if (typeof value === "string" && value) setStyleProperty(root, name, value);
    }
    if (explicit.has("accent")) {
      const accentInk = readableAccentInk(
        accent,
        variables["--ds-panel"],
        panelAlpha ?? 0.94,
      );
      if (accentInk) setStyleProperty(root, "--ds-on-accent", accentInk);
    }
    const publicColors = {
      "--ds-theme-color-background": `rgb(${rgbString(variables["--ds-bg"])} / ${backgroundAlpha})`,
      "--ds-theme-color-panel": `rgb(${rgbString(variables["--ds-panel"])} / ${panelAlpha})`,
      "--ds-theme-color-panel-alt": `rgb(${rgbString(variables["--ds-panel-2"])} / ${panelAltAlpha})`,
      "--ds-theme-color-accent": variables["--ds-green"],
      "--ds-theme-color-accent-alt": variables["--ds-lime"],
      "--ds-theme-color-secondary": variables["--ds-cyan"],
      "--ds-theme-color-highlight": variables["--ds-purple"],
      "--ds-theme-color-text": variables["--ds-text"],
      "--ds-theme-color-muted": variables["--ds-muted"],
      "--ds-theme-color-line": variables["--ds-line"],
    };
    for (const [name, value] of Object.entries(publicColors)) {
      if (typeof value === "string" && value) setStyleProperty(root, name, value);
    }
    setStyleProperty(root, "--ds-theme-surface-radius", "12px");
    setStyleProperty(root, "--ds-theme-surface-opacity", "1");
    setStyleProperty(root, "--ds-theme-surface-blur", "0px");
    setStyleProperty(root, "--ds-theme-font-family", "system");
    setStyleProperty(root, "--ds-theme-font-scale", "1");
    setStyleProperty(root, "--ds-theme-surface-border-alpha", "0.14");
    setStyleProperty(root, "--ds-theme-surface-shadow", "soft");
    setStyleProperty(root, "--ds-theme-image-zoom", "1");
    setStyleProperty(root, "--ds-theme-image-dim", "0");
    setStyleProperty(root, "--ds-theme-image-task-intensity", "0.35");
    setStyleProperty(root, "--ds-theme-density-scale", "standard");
    setStyleProperty(root, "--ds-theme-motion-level", "standard");
    const rgbVariables = {
      "--ds-bg-rgb": variables["--ds-bg"],
      "--ds-panel-rgb": variables["--ds-panel"],
      "--ds-panel-2-rgb": variables["--ds-panel-2"],
      "--ds-accent-rgb": variables["--ds-green"],
      "--ds-accent-alt-rgb": variables["--ds-lime"],
      "--ds-secondary-rgb": variables["--ds-cyan"],
      "--ds-highlight-rgb": variables["--ds-purple"],
      "--ds-text-rgb": variables["--ds-text"],
      "--ds-muted-rgb": variables["--ds-muted"],
      "--ds-line-rgb": variables["--ds-line"],
    };
    for (const [name, value] of Object.entries(rgbVariables)) {
      const rgb = rgbString(value);
      if (rgb) setStyleProperty(root, name, rgb);
    }
    setStyleProperty(root, "--dream-skin-name", cssString(THEME.name || "JBY Liquid Glass"));
    setStyleProperty(root, "--dream-skin-tagline", cssString(THEME.tagline || "Make something wonderful."));
    setStyleProperty(root, "--dream-skin-quote", cssString(THEME.quote || "MAKE SOMETHING WONDERFUL"));
    setStyleProperty(root, "--dream-skin-brand-subtitle", cssString(
      THEME.brandSubtitle || "JBY LIQUID GLASS",
    ));
    setStyleProperty(root, "--dream-skin-status", cssString(THEME.statusText || "DREAM SKIN ONLINE"));
    setStyleProperty(root, "--dream-skin-project-prefix", cssString(THEME.projectPrefix || "选择项目 · "));
    setStyleProperty(root, "--dream-skin-project-label", cssString(THEME.projectLabel || "◉  选择项目"));
  };

  const applyArtMetadata = (root) => {
    const profile = artAnalysis || ART_METADATA;
    const inferredSafe = profile?.safeArea || "center";
    const safeArea = ART.safeArea && ART.safeArea !== "auto" ? ART.safeArea : inferredSafe;
    const canonicalSafe = ["left", "right", "center", "none"].includes(safeArea)
      ? safeArea : "center";
    const focusX = typeof ART.focusX === "number" ? ART.focusX
      : profile?.focusX ?? (safeArea === "left" ? 0.72 : safeArea === "right" ? 0.28 : 0.5);
    const focusY = typeof ART.focusY === "number" ? ART.focusY : profile?.focusY ?? 0.5;
    const taskMode = ART.taskMode && ART.taskMode !== "auto"
      ? ART.taskMode : profile?.taskMode || "ambient";
    const wide = profile?.wide || profile?.aspect === "wide" || profile?.aspect === "ultrawide";
    const aspect = profile?.aspect || "unknown";
    const focusXValue = `${(clamp(focusX, 0, 1) * 100).toFixed(2)}%`;
    const focusYValue = `${(clamp(focusY, 0, 1) * 100).toFixed(2)}%`;

    setAttribute(root, "data-dream-art-wide", wide ? "true" : "false");
    setAttribute(root, "data-dream-art-safe", canonicalSafe);
    setAttribute(root, "data-dream-task-mode", taskMode);
    setAttribute(root, "data-dream-art-safe-area", safeArea);
    setAttribute(root, "data-dream-art-task-mode", taskMode);
    setAttribute(root, "data-dream-art-aspect", aspect);
    setAttribute(root, "data-dream-art-ready", artAnalysis ? "true" : "false");
    setStyleProperty(root, "--dream-art-focus-x", focusXValue);
    setStyleProperty(root, "--dream-art-focus-y", focusYValue);
    setStyleProperty(root, "--dream-art-position", `${focusXValue} ${focusYValue}`);
    setStyleProperty(root, "--dream-skin-focus-x", focusXValue);
    setStyleProperty(root, "--dream-skin-focus-y", focusYValue);
    setStyleProperty(root, "--dream-skin-art-position", `${focusXValue} ${focusYValue}`);
    setStyleProperty(root, "--ds-theme-image-focus-x", String(Number(focusX.toFixed(4))));
    setStyleProperty(root, "--ds-theme-image-focus-y", String(Number(focusY.toFixed(4))));
  };

  const analyzeArt = () => new Promise((resolve) => {
    const startedAt = now();
    metrics.analysisRuns += 1;
    if (typeof window.Image !== "function" || !document?.createElement) {
      metrics.analysisMs = Number((now() - startedAt).toFixed(3));
      resolve(null);
      return;
    }
    const image = new window.Image();
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      if (analysisTimer) clearTimeout(analysisTimer);
      analysisTimer = null;
      metrics.analysisMs = Number((now() - startedAt).toFixed(3));
      resolve(value);
    };
    analysisTimer = setTimeout(() => finish(null), 6000);
    image.onerror = () => finish(null);
    image.onload = () => {
      try {
        const ratio = image.naturalWidth / image.naturalHeight;
        if (!Number.isFinite(ratio) || ratio <= 0) throw new Error("Invalid image dimensions");
        const maxDimension = 96;
        const width = Math.max(16, Math.round(ratio >= 1 ? maxDimension : maxDimension * ratio));
        const height = Math.max(16, Math.round(ratio >= 1 ? maxDimension / ratio : maxDimension));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext?.("2d", { willReadFrequently: true });
        if (!context) throw new Error("Canvas is unavailable");
        context.drawImage(image, 0, 0, width, height);
        const data = context.getImageData(0, 0, width, height).data;
        const samples = new Array(width * height);
        const bins = Array.from({ length: 24 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
        let lightTotal = 0;
        let count = 0;

        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const offset = (y * width + x) * 4;
            if (data[offset + 3] < 32) continue;
            const rgb = { r: data[offset], g: data[offset + 1], b: data[offset + 2] };
            const light = (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255;
            const hsl = rgbToHsl(rgb);
            samples[y * width + x] = { light, saturation: hsl.s };
            lightTotal += light;
            count += 1;
            if (hsl.s >= 0.16 && hsl.l >= 0.16 && hsl.l <= 0.86) {
              const bin = bins[Math.min(23, Math.floor(hsl.h / 15))];
              const weight = hsl.s * (1 - Math.abs(hsl.l - 0.52) * 0.85);
              bin.weight += weight;
              bin.r += rgb.r * weight;
              bin.g += rgb.g * weight;
              bin.b += rgb.b * weight;
            }
          }
        }
        if (!count) throw new Error("Image has no visible pixels");
        const brightness = lightTotal / count;
        const information = (start, end) => {
          let total = 0;
          let totalSquared = 0;
          let edges = 0;
          let edgeCount = 0;
          let pixels = 0;
          for (let y = 0; y < height; y += 1) {
            for (let x = start; x < end; x += 1) {
              const sample = samples[y * width + x];
              if (!sample) continue;
              total += sample.light;
              totalSquared += sample.light * sample.light;
              pixels += 1;
              const previous = x > start ? samples[y * width + x - 1] : null;
              const above = y > 0 ? samples[(y - 1) * width + x] : null;
              if (previous) { edges += Math.abs(sample.light - previous.light); edgeCount += 1; }
              if (above) { edges += Math.abs(sample.light - above.light); edgeCount += 1; }
            }
          }
          const mean = pixels ? total / pixels : 0;
          const variance = pixels ? Math.max(0, totalSquared / pixels - mean * mean) : 1;
          return Math.sqrt(variance) * 0.58 + (edgeCount ? edges / edgeCount : 1) * 0.42;
        };
        const zoneWidth = Math.max(1, Math.floor(width * 0.38));
        const leftInformation = information(0, zoneWidth);
        const rightInformation = information(width - zoneWidth, width);
        let safeArea = "center";
        if (leftInformation < rightInformation * 0.86) safeArea = "left";
        else if (rightInformation < leftInformation * 0.86) safeArea = "right";

        let saliencyTotal = 0;
        let saliencyX = 0;
        let saliencyY = 0;
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const sample = samples[y * width + x];
            if (!sample) continue;
            const previous = x > 0 ? samples[y * width + x - 1] : null;
            const above = y > 0 ? samples[(y - 1) * width + x] : null;
            const edge = (previous ? Math.abs(sample.light - previous.light) : 0) +
              (above ? Math.abs(sample.light - above.light) : 0);
            const weight = 0.01 + Math.abs(sample.light - brightness) * 0.48 +
              sample.saturation * 0.34 + edge * 0.28;
            saliencyTotal += weight;
            saliencyX += (x + 0.5) / width * weight;
            saliencyY += (y + 0.5) / height * weight;
          }
        }
        let focusX = saliencyTotal ? saliencyX / saliencyTotal : 0.5;
        let focusY = saliencyTotal ? saliencyY / saliencyTotal : 0.5;
        if (safeArea === "left") focusX = Math.max(0.64, focusX);
        if (safeArea === "right") focusX = Math.min(0.36, focusX);
        focusX = clamp(focusX, 0.12, 0.88);
        focusY = clamp(focusY, 0.18, 0.82);

        const sortedBins = [...bins].filter((b) => b.weight > 0).sort((a, b) => b.weight - a.weight);
        const accentBin = sortedBins[0] || bins[0];
        const accentRgb = accentBin && accentBin.weight > 0 ? {
          r: accentBin.r / accentBin.weight,
          g: accentBin.g / accentBin.weight,
          b: accentBin.b / accentBin.weight,
        } : null;
        const spectrumBins = [];
        for (const b of sortedBins) {
          const c = { r: Math.round(b.r / b.weight), g: Math.round(b.g / b.weight), b: Math.round(b.b / b.weight) };
          const h = rgbToHsl(c).h;
          if (!spectrumBins.some((prev) => {
            const dh = Math.abs(rgbToHsl(prev).h - h);
            return Math.min(dh, 360 - dh) < 26;
          })) {
            spectrumBins.push(c);
          }
          if (spectrumBins.length >= 3) break;
        }
        const aspect = ratio >= 2.25 ? "ultrawide" : ratio >= 1.45 ? "wide"
          : ratio >= 1.08 ? "landscape" : ratio >= 0.9 ? "square" : "portrait";
        finish({
          width: image.naturalWidth,
          height: image.naturalHeight,
          ratio,
          wide: ratio >= 1.75,
          aspect,
          brightness,
          shell: brightness >= 0.58 ? "light" : "dark",
          safeArea,
          focusX,
          focusY,
          taskMode: ratio >= 2.25 ? "banner" : "ambient",
          accentRgb,
          spectrumBins,
          pixelGrid: { w: width, h: height, rgba: new Uint8ClampedArray(data) },
        });
      } catch {
        finish(null);
      }
    };
    image.src = artUrl;
  });

  const installStyle = () => {
    try {
      if (!("adoptedStyleSheets" in document) || typeof CSSStyleSheet !== "function") {
        throw new Error("Constructable stylesheets are unavailable");
      }
      const sheet = new CSSStyleSheet();
      if (typeof sheet.replaceSync !== "function") throw new Error("replaceSync is unavailable");
      sheet.replaceSync(cssText);
      const retained = [...document.adoptedStyleSheets]
        .filter((candidate) => !styleRegistry.has(candidate));
      document.adoptedStyleSheets = [...retained, sheet];
      styleRegistry.clear();
      styleRegistry.add(sheet);
      document.getElementById(STYLE_ID)?.remove();
      styleSheet = sheet;
      styleMode = "adopted";
      return;
    } catch {
      styleSheet = null;
    }

    styleNode = document.getElementById(STYLE_ID) || document.createElement("style");
    styleNode.id = STYLE_ID;
    styleNode.textContent = cssText;
    if (!styleNode.parentElement) (document.head || document.documentElement).appendChild(styleNode);
    styleMode = "style";
  };

  const ensureStyle = () => {
    if (styleMode === "adopted" && styleSheet) {
      const current = [...document.adoptedStyleSheets];
      if (!current.includes(styleSheet)) {
        document.adoptedStyleSheets = [...current, styleSheet];
        metrics.styleRepairs += 1;
      }
      return;
    }
    if (styleNode && document.getElementById(STYLE_ID) !== styleNode) {
      document.getElementById(STYLE_ID)?.remove();
      (document.head || document.documentElement).appendChild(styleNode);
      metrics.styleRepairs += 1;
    }
  };

  installStyle();

  let lastRootSignature = "";
  const applyRootState = (root) => {
    metrics.rootPasses += 1;
    ensureStyle();
    const shell = resolvedShell();
    const sig = `${shell}\0${THEME.id || "custom"}\0${THEME.userTransparency ?? 80}\0${artUrl}`;
    if (
      lastRootSignature === sig &&
      root.getAttribute("data-dream-skin") === "active" &&
      root.getAttribute(SHELL_ATTR) === shell
    ) {
      return shell;
    }
    lastRootSignature = sig;
    setAttribute(root, "data-dream-skin", "active");
    setAttribute(root, SHELL_ATTR, shell);
    setAttribute(root, THEME_ATTR, THEME.id || "custom");
    setStyleProperty(root, "--dream-skin-art", `url("${artUrl}")`);
    if (root.style.colorScheme !== shell) {
      root.style.colorScheme = shell;
    }

    applyTheme(root, shell);
    applyArtMetadata(root);
    try { window.__dsLgQueueOptics?.(); } catch {}
    return shell;
  };

  // Codex 26.930 retains previous routes in the DOM. Their anchors must not
  // select the active scope or receive public theme-part markers.
  const queryAll = (selector) => {
    if (!selector) return [];
    try {
      return [...document.querySelectorAll(selector)]
        .filter((node) => !node.closest?.('[data-app-shell-active-page="false"]'));
    } catch { return []; }
  };
  const selectorHit = (key) => queryAll(selectorByKey.get(key)?.selector).length > 0;
  const stableTestidHit = (testid) => queryAll(stableTestidSelector(testid)).length > 0;

  const partNodes = new Set();
  const composerBorderRestores = new Map();
  const selectorNodes = (key) => queryAll(selectorByKey.get(key)?.selector);
  const genericNodes = (selector) => queryAll(selector)
    .filter((node) => node && typeof node.setAttribute === "function");
  const genericInputNodes = () => genericNodes(
    'textarea, [contenteditable="true"], [role="textbox"]',
  ).filter((node) => !node.closest?.('[role="dialog"], [aria-modal="true"]'));
  const resolvedMainNode = () => {
    const exact = selectorNodes("shell-main")[0];
    if (exact) return exact;
    for (const input of genericInputNodes()) {
      const main = input.closest?.('main, [role="main"]');
      if (main && typeof main.setAttribute === "function") return main;
    }
    return genericNodes('main, [role="main"]')
      .find((node) => !node.closest?.('[role="dialog"], [aria-modal="true"]')) ?? null;
  };
  const fallbackMainNodes = () => selectorNodes("shell-main").length
    ? [] : [resolvedMainNode()].filter(Boolean);
  const fallbackSidebarNodes = () => {
    if (selectorNodes("left-panel").length) return [];
    const main = resolvedMainNode();
    const mainParent = main?.parentElement;
    if (!main || !mainParent) return [];
    const candidate = genericNodes('aside, nav[aria-label]')
      .filter((node) => !main.contains?.(node))
      .filter((node) => !node.closest?.('[role="dialog"], [aria-modal="true"]'))
      .find((node) => node.parentElement === mainParent
        || node.parentElement?.parentElement === mainParent
        || node.parentElement === mainParent.parentElement);
    return candidate ? [candidate] : [];
  };
  const fallbackComposerNodes = () => selectorNodes("composer-chrome").length
    ? [] : (() => {
      const main = resolvedMainNode();
      for (const input of genericInputNodes()) {
        if (main && !main.contains?.(input)) continue;
        const layoutRoot = input.closest?.('[class*="_ComposerLayoutRoot_"]');
        if (layoutRoot && (!main || main.contains?.(layoutRoot))) return [layoutRoot];
        const semanticOwner = input.closest?.(
          '.composer-surface-chrome, [data-composer-surface-variant][data-composer-radius-variant], ' +
          '[class*="_ComposerLayoutRoot_"]',
        );
        if (semanticOwner && (!main || main.contains?.(semanticOwner))) return [semanticOwner];
        const ownerSelector =
          '[data-testid*="composer" i], [data-testid*="prompt" i], ' +
          '[class*="composer" i], [class*="prompt" i]';
        const nearest = input.closest?.(ownerSelector);
        if (!nearest || (main && !main.contains?.(nearest))) continue;
        let owner = nearest;
        for (let parent = nearest.parentElement; parent && parent !== main;
          parent = parent.parentElement) {
          if (parent.matches?.(ownerSelector)) owner = parent;
        }
        return [owner];
      }
      return [];
    })();
  const fallbackComposerToolbarNodes = (composerNodes) => {
    if (selectorNodes("composer-toolbar").length || !composerNodes.length) return [];
    return genericNodes(
      '[data-composer-footer-responsive], [class*="_ComposerLayoutFooter_"], [class*="_footer_"]',
    ).filter((node) => composerNodes.some((composer) =>
      composer !== node && composer.contains?.(node)));
  };
  const addPart = (desired, part, nodes) => {
    for (const node of nodes) {
      if (node && typeof node.setAttribute === "function" && !desired.has(node)) {
        desired.set(node, part);
      }
    }
  };
  const restoreComposerBorders = (node) => {
    const saved = composerBorderRestores.get(node);
    if (!saved) return;
    for (const [property, { value, priority }] of saved) {
      if (value) node.style.setProperty(property, value, priority);
      else node.style.removeProperty(property);
      metrics.styleWrites += 1;
    }
    composerBorderRestores.delete(node);
  };
  const isWorkComposerNode = (node) => Boolean(
    node?.matches?.('[data-composer-utility-bar-variant="home"]')
    && node.querySelector?.('[data-composer-rail][data-composer-rail-placement="responsive"], [class*="ResponsiveHomeUtilityBar"] [data-composer-rail]')
  );
  const refreshComposerBorders = (composerNodes) => {
    const desired = new Set(
      COMPOSER_BORDER_BRIDGES.length && !isLiquidGlassEdition()
        ? composerNodes.filter((node) => !isWorkComposerNode(node))
        : []
    );
    for (const node of composerBorderRestores.keys()) {
      if (!desired.has(node)) restoreComposerBorders(node);
    }
    for (const node of desired) {
      if (!node?.style || composerBorderRestores.has(node)) continue;
      const saved = new Map();
      for (const { property, variable } of COMPOSER_BORDER_BRIDGES) {
        saved.set(property, {
          value: node.style.getPropertyValue(property),
          priority: node.style.getPropertyPriority(property),
        });
        node.style.setProperty(property, `var(${variable})`, "important");
        metrics.styleWrites += 1;
      }
      composerBorderRestores.set(node, saved);
    }
  };
  const resolvedMessageNodes = () => selectorNodes("message").map((node) => {
    if (!node?.hasAttribute?.("data-local-conversation-user-anchor")) return node;
    // Current Codex user anchors span the conversation column. Prefer the
    // adaptive native bubble, while retaining the older anchor as a fallback.
    return node.querySelector?.(
      '[class*="max-w-"][class*="rounded-2xl"][class*="text-start"]',
    ) ?? node;
  });
  const refreshParts = () => {
    metrics.partPasses += 1;
    const desired = new Map();
    addPart(desired, "root", [document.documentElement]);
    addPart(desired, "sidebar", [...selectorNodes("left-panel"), ...fallbackSidebarNodes()]);
    addPart(desired, "header", selectorNodes("header-tint"));
    // Route-specific parts win when a generic shell collapses home and main
    // onto the same element.
    const homeRoutes = selectorNodes("home-route");
    const settingsRoutes = selectorNodes("settings-panel");
    const threadSurfaces = selectorNodes("thread-surface");
    const isSettingsOnly = settingsRoutes.length > 0 && !threadSurfaces.length && !homeRoutes.length;
    addPart(desired, "home", homeRoutes);
    addPart(desired, "main", [...selectorNodes("shell-main"), ...fallbackMainNodes()]);
    addPart(desired, "project-list", isSettingsOnly ? [] : selectorNodes("project-selector"));
    addPart(desired, "thread", threadSurfaces);
    addPart(desired, "message", isSettingsOnly ? [] : resolvedMessageNodes());
    const composerNodes = isSettingsOnly ? [] : [...selectorNodes("composer-chrome"), ...fallbackComposerNodes()];
    addPart(desired, "composer", composerNodes);
    addPart(desired, "composer-toolbar", isSettingsOnly ? [] : [
      ...selectorNodes("composer-toolbar"), ...fallbackComposerToolbarNodes(composerNodes),
    ]);
    addPart(desired, "dialog", selectorNodes("overlay-dialog"));
    const homeHero = isSettingsOnly ? null : (selectorNodes("game-source")[0] ??
      selectorNodes("home-icon")[0]?.parentElement);
    addPart(desired, "home-hero", homeHero ? [homeHero] : []);

    for (const node of partNodes) {
      if (!desired.has(node)) {
        node.removeAttribute?.(PART_ATTR);
        metrics.partWrites += 1;
      }
    }
    partNodes.clear();
    for (const [node, part] of desired) {
      if (node.getAttribute?.(PART_ATTR) !== part) {
        node.setAttribute(PART_ATTR, part);
        metrics.partWrites += 1;
      }
      partNodes.add(node);
    }
    refreshComposerBorders(composerNodes);
  };

  const ROOT_PREDICATE_ATTRS = new Set([
    "data-dream-has-0", "data-dream-has-1", "data-dream-has-2",
    "data-dream-has-3", "data-dream-has-5", "data-dream-has-6",
  ]);
  const predicateNodes = CSS_PREDICATES.map(() => new Set());
  const refreshPredicates = () => {
    if (!CSS_PREDICATES.length) return;
    const startedAt = now();
    metrics.predicatePasses += 1;
    CSS_PREDICATES.forEach(({ selector, attribute, branches, ownerSelector }, index) => {
      // Find the rare landmarks first and scope narrow predicates so leaf mounts
      // never dirty <html>/<body> with irrelevant data-dream-has-* attributes.
      const allowRoot = ROOT_PREDICATE_ATTRS.has(attribute);
      const candidates = new Set();
      if (ownerSelector) {
        for (const node of document.querySelectorAll(ownerSelector)) candidates.add(node);
      } else if (attribute === "data-dream-has-8") {
        for (const leaf of document.querySelectorAll('input[type="text"]')) {
          const sticky = leaf.closest?.("div.sticky");
          if (sticky) candidates.add(sticky);
        }
      } else if (attribute === "data-dream-has-9") {
        for (const leaf of document.querySelectorAll('input[type="text"]')) {
          const p = leaf.parentElement;
          if (p && p.matches?.("div.no-drag")) candidates.add(p);
        }
      } else if (attribute === "data-dream-has-16") {
        for (const leaf of document.querySelectorAll('[data-testid="image-preview-dismiss-area"] table')) {
          const direct = leaf.closest?.('[data-testid="image-preview-dismiss-area"] > *');
          if (direct) candidates.add(direct);
        }
      } else {
        for (const branch of branches) {
          if (!branch?.selector || branch.selector === "*") continue;
          for (const leaf of document.querySelectorAll(branch.selector)) {
            if (branch.relation === "sibling" || branch.relation === "adjacent") {
              for (let ancestor = leaf; ancestor; ancestor = ancestor.parentElement) {
                for (let sibling = ancestor.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
                  candidates.add(sibling);
                }
              }
            } else {
              for (let ancestor = leaf.parentElement; ancestor; ancestor = ancestor.parentElement) {
                if (!allowRoot && (ancestor === document.documentElement || ancestor === document.body)) break;
                candidates.add(ancestor);
              }
            }
          }
        }
      }
      // Native editor contents never own these structural skin surfaces.
      // Their mutation observer normalizes unexpected attribute writes.
      const desired = new Set([...candidates].filter((node) =>
        !node.closest?.('[contenteditable="true"], .ProseMirror') && node.matches(selector)));
      const previous = predicateNodes[index];
      for (const node of previous) {
        if (!desired.has(node)) {
          node.removeAttribute(attribute);
          metrics.predicateWrites += 1;
        }
      }
      for (const node of desired) {
        if (node.getAttribute(attribute) !== "true") {
          node.setAttribute(attribute, "true");
          metrics.predicateWrites += 1;
        }
      }
      predicateNodes[index] = desired;
    });
    metrics.predicateMs += now() - startedAt;
  };
  const removePredicates = () => {
    CSS_PREDICATES.forEach(({ attribute }, index) => {
      // Sets retain detached owners so cleanup also restores removed routes.
      const nodes = new Set([...predicateNodes[index], ...document.querySelectorAll(`[${attribute}]`)]);
      for (const node of nodes) node.removeAttribute(attribute);
      predicateNodes[index].clear();
    });
  };

  const removeParts = () => {
    for (const row of threadMaterialRows) {
      row.removeAttribute("data-dream-thread-user");
      row.removeAttribute("data-dream-thread-content");
    }
    threadMaterialRows.clear();
    for (const node of [...composerBorderRestores.keys()]) restoreComposerBorders(node);
    for (const node of partNodes) node.removeAttribute?.(PART_ATTR);
    partNodes.clear();
    for (const node of document.querySelectorAll(`[${PART_ATTR}]`)) node.removeAttribute?.(PART_ATTR);
  };

  const scopeMatches = (scope, baseState, overlay) => {
    const active = new Set([baseState]);
    if (baseState !== "settings") active.add("all");
    if (overlay) active.add("overlay");
    const tokens = String(scope || "all").toLowerCase().match(/[a-z]+/g) || ["all"];
    return tokens.some((token) => token !== "config" && active.has(token));
  };

  const detectScope = () => {
    const overlay = selectorHit("overlay-menu") || selectorHit("overlay-dialog") ||
      selectorHit("overlay-popper");
    let baseState = "thread";
    if (selectorHit("settings-panel") || selectorHit("appearance-radio") ||
      stableTestidHit("theme-preview")) baseState = "settings";
    else if (selectorHit("home-icon") || selectorHit("home-route")) baseState = "home";
    else if (!selectorHit("shell-main") && !queryAll('main, [role="main"]').length) baseState = "settings";
    const missingL1 = SELECTOR_CONTRACT.selectors
      .filter((entry) => entry.tier === "L1" && entry.required &&
        scopeMatches(entry.scope, baseState, overlay) && !selectorHit(entry.key))
      .map((entry) => entry.key);
    return {
      state: overlay ? "overlay" : baseState,
      baseState,
      overlay,
      // Settings replaces (or partially replaces) the app shell on macOS and
      // can retain a shell on Windows.  It is therefore always an L0 scope;
      // never treat the absence of the home/thread L1 anchors as a failure.
      level: baseState === "settings" || missingL1.length ? "L0" : "L1",
      missingL1,
    };
  };

  const refreshScope = () => {
    metrics.routePasses += 1;
    const scope = detectScope();
    const state = window[STATE_KEY];
    if (state?.installToken === installToken) state.scope = scope;
    return scope;
  };

  const ensure = ({ root: rootPass = true, scope: scopePass = false, parts: partPass = false } = {}) => {
    if (window[DISABLED_KEY]) return;
    const root = document.documentElement;
    if (!root) return;
    metrics.ensureCalls += 1;
    if (rootPass) applyRootState(root);
    if (partPass) {
      refreshParts();
      refreshPredicates();
    }
    if (scopePass) refreshScope();
  };

  const cleanup = () => {
    const state = window[STATE_KEY];
    if (state?.installToken !== installToken) return false;
    window[DISABLED_KEY] = true;
    lastRootSignature = "";
    const root = document.documentElement;
    for (const name of ROOT_ATTRS) root?.removeAttribute(name);
    for (const attribute of [...(root?.attributes || [])]) {
      if (attribute.name.startsWith("data-dream-")) root.removeAttribute(attribute.name);
    }
    for (const name of THEME_VARIABLES) root?.style.removeProperty(name);
    for (const property of [...(root?.style || [])]) {
      if (property.startsWith("--dream-") || property.startsWith("--ds-")) {
        root.style.removeProperty(property);
      }
    }
    root?.style?.removeProperty("color-scheme");
    document.getElementById("ds-live-tune-css")?.remove();
    delete window.__dsHarmonyApplyLiveParams;
    delete window.__dsLgApplyLiveParams;
    removeParts();
    removePredicates();
    state?.rootObserver?.disconnect();
    state?.partObserver?.disconnect();
    if (bodyReadyHandler && typeof document.removeEventListener === "function") {
      document.removeEventListener("DOMContentLoaded", bodyReadyHandler);
    }
    if (state?.timer) clearInterval(state.timer);
    if (state?.scheduler?.timeout) clearTimeout(state.scheduler.timeout);
    if (analysisTimer) clearTimeout(analysisTimer);
    if (state?.mediaHandler && state?.mediaQuery) {
      try { state.mediaQuery.removeEventListener("change", state.mediaHandler); } catch {}
    }
    if (state?.navigationHandler && state?.navigation) {
      try { state.navigation.removeEventListener("navigate", state.navigationHandler); } catch {}
    }
    if (styleSheet) {
      try {
        document.adoptedStyleSheets = [...document.adoptedStyleSheets]
          .filter((candidate) => candidate !== styleSheet);
      } catch {}
      styleRegistry.delete(styleSheet);
    }
    styleNode?.remove();
    if (document.getElementById(STYLE_ID) === styleNode) document.getElementById(STYLE_ID)?.remove();
    if (styleRegistry.size === 0) delete window[STYLE_REGISTRY_KEY];
    if (state?.artUrl) URL.revokeObjectURL(state.artUrl);
    if (typeof harmonyCleanup === "function") {
      try { harmonyCleanup(); } catch {}
      harmonyCleanup = null;
    }
    // Intentionally keep `window.__dsDilImeGuard` active even when toggling Bare Mode (原版预览),
    // so ChatGPT DIL textarea/input IME, backspace, Ctrl+A clear & voice dictation remain protected without skin.
    delete window.__harmonyLiquidEngineInstalled;
    delete window[STATE_KEY];
    return true;

  };

  const scheduler = { timeout: null, root: false, scope: false, parts: false };
  const flushScheduledEnsure = () => {
    if (scheduler.timeout) clearTimeout(scheduler.timeout);
    scheduler.timeout = null;
    const pending = { root: scheduler.root, scope: scheduler.scope, parts: scheduler.parts };
    scheduler.root = false;
    scheduler.scope = false;
    scheduler.parts = false;
    ensure(pending);
  };
  const scheduleEnsure = ({ root = false, scope = false, parts = false } = {}, delay = 64) => {
    scheduler.root ||= root;
    scheduler.scope ||= scope;
    scheduler.parts ||= parts;
    if (scheduler.timeout) return;
    scheduler.timeout = setTimeout(flushScheduledEnsure, delay);
  };
  const threadRowSelector = '[data-local-conversation-item-target-ids], [data-response-annotation-conversation][data-response-annotation-target]';
  const THREAD_MATERIAL_ATTRIBUTES = [
    "data-local-conversation-item-target-ids", "data-response-annotation-conversation",
    "data-response-annotation-target", "data-user-message-bubble", "data-local-conversation-user-anchor",
    "data-markdown-text-style", "data-local-conversation-turn-diff",
  ];
  const userContentSelector = '[data-user-message-bubble], [class~="bg-user-message"], [data-local-conversation-user-anchor]';
  const threadContentSelector = `${userContentSelector}, [data-markdown-text-style], [class*="group/activity-header"], summary, [class*="turn-diff-header"], [data-local-conversation-turn-diff]`;
  const threadMaterialRows = new Set();
  const refreshThreadMaterial = (row) => {
    const inThread = row.isConnected && row.matches(threadRowSelector) && row.closest(".thread-scroll-container");
    const isTurn = row.hasAttribute("data-local-conversation-item-target-ids");
    const user = Boolean(inThread && isTurn && row.querySelector(userContentSelector));
    const content = Boolean(inThread && row.querySelector(isTurn ? threadContentSelector : "[data-markdown-text-style]"));
    row.toggleAttribute("data-dream-thread-user", user);
    row.toggleAttribute("data-dream-thread-content", content);
    if (user || content) threadMaterialRows.add(row);
    else threadMaterialRows.delete(row);
  };
  if (typeof MutationObserver === "function") {
    rootObserver = new MutationObserver(() => scheduleEnsure({ root: true }));
    // SPA route changes are observable as DOM mutations even when Chromium's
    // Navigation API emits no event. Keep verification scope and public parts
    // derived from the same post-mutation tree.
    const predicateClass = /main-surface|_MainContentSurface_|home-banners|_homeUtilityBar_|_ComposerHomeUtilityBar_|horizontal-scroll-fade-mask|group\/project-selector|indicator-|rounded-full|conversation-print/;
    const PART_STRUCTURAL_ATTRS = new Set([
      "data-testid",
      "data-codex-surface",
      "data-composer-placement",
      "data-composer-rail-placement",
      "data-thread-find-target",
      "aria-current",
      "aria-pressed",
      "aria-selected",
      "aria-expanded",
      "data-state",
      "data-composer-rail-item",
      "data-composer-overlay-floating-ui",
      "data-mention-section-id",
      "data-radix-menu-content",
      "data-radix-popper-content-wrapper",
      "data-settings-panel",
      "role",
    ]);
    partObserver = new MutationObserver((records) => {
      const materialRows = new Set();
      for (const record of records) {
        const { target } = record;
        if (record.type === "childList") {
          const owner = target.closest?.(threadRowSelector);
          for (const node of [...record.addedNodes, ...record.removedNodes]) {
            if (node.nodeType !== 1) continue;
            if (node.matches(threadRowSelector)) materialRows.add(node);
            for (const row of node.querySelectorAll(threadRowSelector)) materialRows.add(row);
            if (owner && (node.matches(threadContentSelector) || node.querySelector(threadContentSelector))) {
              for (let row = owner; row; row = row.parentElement?.closest(threadRowSelector)) materialRows.add(row);
            }
          }
        } else if (record.attributeName === "class"
          ? /bg-user-message|group\/activity-header|turn-diff-header/.test(`${record.oldValue} ${target.className}`)
          : THREAD_MATERIAL_ATTRIBUTES.includes(record.attributeName)) {
          if (threadMaterialRows.has(target)) materialRows.add(target);
          for (let row = target.closest?.(threadRowSelector); row; row = row.parentElement?.closest(threadRowSelector)) materialRows.add(row);
        }
      }
      for (const row of materialRows) refreshThreadMaterial(row);
      const changed = records.some((record) => {
        const target = record.target;
        const el = target?.nodeType === 1 ? target : target?.parentElement;
        if (!el) return false;
        if (
          el.id === "codex-dream-skin-plugin-host" ||
          el.id === "ds-lg-svg-defs" ||
          el.id === "ds-lg-fx-canvas" ||
          el.closest?.("#codex-dream-skin-plugin-host, #ds-lg-svg-defs, #ds-lg-fx-canvas, .ProseMirror, [contenteditable='true']")
        ) {
          return false;
        }
        if (record.type === "childList") {
          if ([...record.addedNodes, ...record.removedNodes].every(n => n.dataset?.dreamMotionOverlay !== undefined)) return false;
          if (el.closest(".thread-scroll-container")) {
            const relevant = '[data-local-conversation-user-anchor], [data-user-message-bubble], [data-local-conversation-final-assistant], [data-codex-composer-root], [role="dialog"], [role="menu"]';
            return [...record.addedNodes, ...record.removedNodes].some((node) =>
              node.nodeType === 1 && (node.matches(relevant) || node.querySelector(relevant)));
          }
          for (const n of record.addedNodes) {
            if (n.nodeType === 1 && n.id !== "codex-dream-skin-plugin-host" && n.id !== "ds-lg-svg-defs" && n.id !== "ds-lg-fx-canvas") {
              return true;
            }
          }
          for (const n of record.removedNodes) {
            if (n.nodeType === 1 && n.id !== "codex-dream-skin-plugin-host" && n.id !== "ds-lg-svg-defs" && n.id !== "ds-lg-fx-canvas") {
              return true;
            }
          }
          return false;
        }
        if (record.type !== "attributes") return false;
        const attrName = record.attributeName;
        if (!attrName || attrName === "style" || attrName.startsWith("data-dream-") || attrName.startsWith("data-ds-")) {
          return false;
        }
        const current = el.getAttribute(attrName);
        if (record.oldValue === current) return false;
        if (attrName === "class") {
          const structuralClasses = (value) => String(value || "").split(/\s+/)
            .filter((token) => predicateClass.test(token)).sort().join(" ");
          return structuralClasses(record.oldValue) !== structuralClasses(current);
        }
        return PART_STRUCTURAL_ATTRS.has(attrName) ||
          attrName.startsWith("data-local-") ||
          attrName.startsWith("data-composer-") ||
          attrName.startsWith("data-oai-") ||
          attrName.startsWith("data-app-shell-");
      });
      if (changed) scheduleEnsure({ scope: true, parts: true }, 160);
    });
  }

  let mediaQuery = null;
  let mediaHandler = null;
  try {
    mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    mediaHandler = () => scheduleEnsure({ root: true });
  } catch {}

  const navigationApi = window.navigation && typeof window.navigation.addEventListener === "function"
    ? window.navigation : null;
  const navigationHandler = navigationApi ? () => {
    metrics.navigationEvents += 1;
    scheduleEnsure({ scope: true, parts: true }, 180);
  } : null;

  window[STATE_KEY] = {
    ensure,
    cleanup,
    rootObserver,
    partObserver,
    timer: null,
    scheduler,
    mediaQuery,
    mediaHandler,
    navigation: navigationApi,
    navigationHandler,
    artUrl,
    installToken,
    styleMode,
    styleNode,
    styleSheet,
    styleRevision: STYLE_REVISION,
    analysis: artAnalysis,
    artMetadata: ART_METADATA,
    scope: null,
    selectorsSchema: SELECTOR_CONTRACT.schema,
    metrics,
    version: VERSION,
    themeId: THEME.id || "custom",
    revision: PAYLOAD_REVISION,
    detectShellAppearance,
  };
  const firstEnsureStartedAt = now();
  ensure({ root: true, parts: true });
  const initialScope = refreshScope();
  metrics.firstEnsureMs = Number((now() - firstEnsureStartedAt).toFixed(3));

  const observeAttributes = (node) => {
    if (!rootObserver || !node) return;
    rootObserver.observe(node, {
      attributes: true,
      attributeFilter: ["class", "data-theme", "data-appearance", "data-color-mode"],
    });
  };
  const observePartTree = (node) => {
    if (!partObserver || !node) return;
    partObserver.observe(node, {
      childList: true, subtree: true,
      attributes: true, attributeOldValue: true,
      attributeFilter: [
        "class", "role", "data-testid", "data-app-shell-main-surface",
        "data-app-shell-active-page", "data-codex-composer-root", "type",
        "data-mention-list-scroll-area",
        "data-composer-rail-item", "data-composer-overlay-floating-ui",
        "data-mention-section-id", "data-radix-menu-content", "data-radix-popper-content-wrapper",
        "data-settings-panel", "data-state", "aria-pressed",
        ...THREAD_MATERIAL_ATTRIBUTES,
      ],
    });
  };
  observeAttributes(document.documentElement);
  const observeBody = () => {
    observeAttributes(document.body);
    for (const row of document.body.querySelectorAll(threadRowSelector)) refreshThreadMaterial(row);
    observePartTree(document.body);
  };
  if (document.body) observeBody();
  else if (typeof document.addEventListener === "function") {
    bodyReadyHandler = () => {
      if (!window[DISABLED_KEY]) {
        observeBody();
        scheduleEnsure({ scope: true, parts: true }, 0);
      }
    };
    document.addEventListener("DOMContentLoaded", bodyReadyHandler, { once: true });
  }
  const timer = setInterval(() => {
    metrics.safetyPasses += 1;
    ensure({ root: true });
  }, 30000);
  window[STATE_KEY].timer = timer;
  if (mediaHandler && mediaQuery && typeof mediaQuery.addEventListener === "function") {
    mediaQuery.addEventListener("change", mediaHandler);
  }
  if (navigationHandler && navigationApi) {
    navigationApi.addEventListener("navigate", navigationHandler);
  }
  const analysisPromise = artAnalysis ? Promise.resolve(null) : analyzeArt();
  window[STATE_KEY].analysisTimer = analysisTimer;
  analysisPromise.then((analysis) => {
    const state = window[STATE_KEY];
    if (!analysis || state?.installToken !== installToken || window[DISABLED_KEY]) return;
    artAnalysis = analysis;
    state.analysis = analysis;
    if (typeof THEME.artKey === "string") {
      analysisCache.set(THEME.artKey, analysis);
      while (analysisCache.size > 8) analysisCache.delete(analysisCache.keys().next().value);
    }
    ensure({ root: true });
  }).catch(() => {});
  
  // === ChatGPT DIL Textarea/Input v7.0 Coalesced IME / Backspace / Clear / Voice-Dictation Guard ===
  // Upstream ChatGPT DIL controls (`[data-dil-response] textarea/input`) run controlled
  // `value: (x == null || hasPendingEvent) ? local : x` over an async sandbox worker (300ms-2000ms RTT)
  // without IME handling or input coalescing. Rapid Pinyin, Backspace holds, Ctrl+A clear, and streaming
  // Voice Input queue dozens of slow worker RPCs whose late stale `x` echoes overwrite `el.value`,
  // freezing Latin letters before Chinese chars, resurrecting deleted/cleared text, jumping the caret to
  // the end, and tearing voice dictation into duplicated fragments.
  // Fix:
  //   1. Coalesce ALL raw `input` events on DIL controls (IME, Backspace, Ctrl+A, Voice) in capture phase
  //      and dispatch ONE clean synthetic `input` after 380ms idle — or IMMEDIATELY on pointerdown outside,
  //      Ctrl+Enter/Enter submit, or blur — eliminating 99% of async DIL worker RPC backlog;
  //   2. Unconditionally block any stale programmatic `el.value = next` overwrite while focused after user
  //      edits (no 2.2s timeout or 36-item ring eviction!), allowing only unfocused resets or explicit
  //      submit-triggered clears to `""`;
  //   3. Persist on `window.__dsDilImeGuard` across Bare Mode (原版预览) toggles so protection stays active
  //      with OR without skin!
  const installDilImeGuard = () => {
    const GUARD_KEY = "__dsDilImeGuard";
    const GUARD_VERSION = 2;
    try {
      const prev = window[GUARD_KEY];
      if (prev && typeof prev.cleanup === "function") prev.cleanup();
    } catch {}

    const COALESCE_SYNC_MS = 380;
    const TRAILING_RESYNC_MS = 450;
    const MAX_RESYNC_ATTEMPTS = 2;
    const states = new WeakMap();
    const patchedEls = new Set();

    const isDilTextControl = (el) => {
      if (!(el instanceof HTMLElement)) return false;
      if (el.tagName !== "TEXTAREA") {
        if (el.tagName !== "INPUT") return false;
        const t = String(el.type || "text").toLowerCase();
        if (!/^(text|search|email|url|tel|password|number|)$/.test(t)) return false;
      }
      return Boolean(el.closest?.("[data-dil-response]")) ||
        el.matches?.('[data-d-component="textarea"], [data-d-component="input"]');
    };

    const getProtoValueDesc = (el) =>
      Object.getOwnPropertyDescriptor(
        el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
        "value"
      );

    const readNativeVal = (el) => {
      const d = getProtoValueDesc(el);
      return d?.get ? String(d.get.call(el) ?? "") : String(el.value ?? "");
    };

    const getState = (el) => {
      let st = states.get(el);
      if (st) return st;
      const initialVal = readNativeVal(el);
      st = {
        composing: false,
        dirtyInFocus: false,
        lastUserVal: initialVal,
        lastUserEditAt: 0,
        lastSyncedVal: initialVal,
        prevSyncedVal: null,
        lastBlurFlushAt: 0,
        coalesceTimer: 0,
        resyncTimer: 0,
        lastBlockedNext: null,
        resyncAttempts: 0,
        lastSubmitKeyAt: 0,
        lastExternalActionAt: 0,
        dispatchingSynthetic: false,
        prevOwnDesc: null,
        patched: false,
      };
      states.set(el, st);
      return st;
    };

    const clearTimers = (st) => {
      if (st.coalesceTimer) { clearTimeout(st.coalesceTimer); st.coalesceTimer = 0; }
      if (st.resyncTimer) { clearTimeout(st.resyncTimer); st.resyncTimer = 0; }
    };

    const dispatchSyncToReact = (el, st, sentinelVal) => {
      if (!el.isConnected || st.composing || st.dispatchingSynthetic) return;
      const cur = readNativeVal(el);
      const tracker = el._valueTracker;
      const prevSentinel = sentinelVal !== undefined && sentinelVal !== cur
        ? sentinelVal
        : (st.lastSyncedVal !== cur ? st.lastSyncedVal : (cur ? "" : "\u200b"));
      if (tracker && typeof tracker.setValue === "function") {
        try { tracker.setValue(String(prevSentinel ?? "")); } catch {}
      }
      if (st.lastSyncedVal !== cur) st.prevSyncedVal = st.lastSyncedVal;
      st.lastSyncedVal = cur;
      st.lastBlockedNext = null;
      st.dispatchingSynthetic = true;
      try {
        el.dispatchEvent(new Event("input", { bubbles: true }));
      } finally {
        st.dispatchingSynthetic = false;
      }
    };

    const flushSyncToReact = (el, st) => {
      if (!el || !st || !el.isConnected || st.composing) return;
      clearTimers(st);
      const cur = readNativeVal(el);
      if (cur !== st.lastSyncedVal || (st.lastBlockedNext !== null && st.lastBlockedNext !== cur)) {
        dispatchSyncToReact(el, st, st.lastBlockedNext ?? st.lastSyncedVal);
      }
    };

    const scheduleCoalescedSync = (el, st) => {
      if (st.coalesceTimer) clearTimeout(st.coalesceTimer);
      st.coalesceTimer = setTimeout(() => {
        st.coalesceTimer = 0;
        if (!el.isConnected || st.composing) return;
        const cur = readNativeVal(el);
        if (cur !== st.lastSyncedVal || (st.lastBlockedNext !== null && st.lastBlockedNext !== cur)) {
          dispatchSyncToReact(el, st, st.lastBlockedNext ?? st.lastSyncedVal);
        }
      }, COALESCE_SYNC_MS);
    };

    const scheduleTrailingResync = (el, st, staleNext) => {
      st.lastBlockedNext = staleNext;
      if (st.coalesceTimer) return; // coalesced sync will handle it cleanly once user pauses
      if (st.resyncTimer) clearTimeout(st.resyncTimer);
      if (st.resyncAttempts >= MAX_RESYNC_ATTEMPTS) return;
      st.resyncTimer = setTimeout(() => {
        st.resyncTimer = 0;
        if (!el.isConnected || st.composing) return;
        const cur = readNativeVal(el);
        if (st.lastBlockedNext !== null && cur !== st.lastBlockedNext && st.resyncAttempts < MAX_RESYNC_ATTEMPTS) {
          st.resyncAttempts += 1;
          dispatchSyncToReact(el, st, st.lastBlockedNext);
        }
      }, TRAILING_RESYNC_MS);
    };

    const ensurePatched = (el) => {
      const st = getState(el);
      if (st.patched) return st;
      const ownDesc = Object.getOwnPropertyDescriptor(el, "value");
      if (ownDesc && !ownDesc.configurable) return st;
      const protoDesc = getProtoValueDesc(el);
      const baseGet = ownDesc?.get || protoDesc?.get;
      const baseSet = ownDesc?.set || protoDesc?.set;
      if (!baseGet || !baseSet) return st;
      st.prevOwnDesc = ownDesc || null;
      try {
        Object.defineProperty(el, "value", {
          configurable: true,
          enumerable: ownDesc ? ownDesc.enumerable : false,
          get() {
            return baseGet.call(this);
          },
          set(nextRaw) {
            const cur = String(baseGet.call(this) ?? "");
            const next = String(nextRaw ?? "");
            if (next === cur) return;
            const focused = document.activeElement === this;
            const t = now();
            if (focused) {
              const allowSubmitClear = next === "" && cur !== "" && !st.composing &&
                ((t - st.lastSubmitKeyAt < 1500) || (t - st.lastExternalActionAt < 1500));
              if (!allowSubmitClear && (st.composing || st.dirtyInFocus)) {
                scheduleTrailingResync(this, st, next);
                return;
              }
            } else if (st.prevSyncedVal !== null && next === st.prevSyncedVal && next !== cur && (t - st.lastBlurFlushAt < 2500)) {
              scheduleTrailingResync(this, st, next);
              return;
            }
            clearTimers(st);
            st.dirtyInFocus = false;
            st.lastUserVal = next;
            st.lastSyncedVal = next;
            st.lastBlockedNext = null;
            st.resyncAttempts = 0;
            return baseSet.call(this, nextRaw);
          },
        });
        st.patched = true;
        patchedEls.add(el);
      } catch {}
      return st;
    };

    const onFocusIn = (e) => {
      const el = e.target;
      if (!isDilTextControl(el)) return;
      const st = ensurePatched(el);
      const cur = readNativeVal(el);
      st.dirtyInFocus = false;
      st.lastUserVal = cur;
      st.lastSyncedVal = cur;
      st.lastBlockedNext = null;
      st.resyncAttempts = 0;
    };

    const onCompositionStart = (e) => {
      const el = e.target;
      if (!isDilTextControl(el)) return;
      const st = ensurePatched(el);
      st.composing = true;
      st.dirtyInFocus = true;
      st.lastUserEditAt = now();
      st.resyncAttempts = 0;
      clearTimers(st);
    };

    const onCompositionUpdate = (e) => {
      const el = e.target;
      if (!isDilTextControl(el)) return;
      const st = ensurePatched(el);
      st.composing = true;
      st.dirtyInFocus = true;
      st.lastUserEditAt = now();
      clearTimers(st);
    };

    const onCompositionEnd = (e) => {
      const el = e.target;
      if (!isDilTextControl(el)) return;
      const st = ensurePatched(el);
      st.composing = false;
      st.dirtyInFocus = true;
      st.lastUserVal = readNativeVal(el);
      st.lastUserEditAt = now();
      st.resyncAttempts = 0;
      scheduleCoalescedSync(el, st);
    };

    const onInputCapture = (e) => {
      const el = e.target;
      if (!isDilTextControl(el)) return;
      const st = ensurePatched(el);
      if (st.dispatchingSynthetic) return;
      st.dirtyInFocus = true;
      st.lastUserVal = readNativeVal(el);
      st.lastUserEditAt = now();
      st.resyncAttempts = 0;
      // Suppress ALL raw rapid inputs (IME Pinyin, Backspace holds, Ctrl+A clear, Voice dictation)
      // from spamming React / async DIL Worker; coalesce into ONE clean sync after idle or submit/blur!
      e.stopImmediatePropagation();
      if (e.isComposing || st.composing) {
        clearTimers(st);
        return;
      }
      scheduleCoalescedSync(el, st);
    };

    const onKeyDownCapture = (e) => {
      const el = e.target;
      if (!isDilTextControl(el)) return;
      const st = ensurePatched(el);
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey || el.tagName === "INPUT")) {
        st.lastSubmitKeyAt = now();
        if (!st.composing) flushSyncToReact(el, st);
      }
    };

    const onPointerDownCapture = (e) => {
      const active = document.activeElement;
      if (!isDilTextControl(active)) return;
      if (e.target === active || active.contains?.(e.target)) return;
      const st = states.get(active);
      if (!st) return;
      st.lastExternalActionAt = now();
      if (!st.composing) flushSyncToReact(active, st);
    };

    const onFocusOut = (e) => {
      const el = e.target;
      if (!isDilTextControl(el)) return;
      const st = states.get(el);
      if (!st) return;
      st.composing = false;
      st.lastBlurFlushAt = now();
      flushSyncToReact(el, st);
      st.dirtyInFocus = false;
    };

    if (isDilTextControl(document.activeElement)) {
      ensurePatched(document.activeElement);
    }

    window.addEventListener("focusin", onFocusIn, true);
    window.addEventListener("compositionstart", onCompositionStart, true);
    window.addEventListener("compositionupdate", onCompositionUpdate, true);
    window.addEventListener("compositionend", onCompositionEnd, true);
    window.addEventListener("input", onInputCapture, true);
    window.addEventListener("keydown", onKeyDownCapture, true);
    window.addEventListener("pointerdown", onPointerDownCapture, true);
    window.addEventListener("focusout", onFocusOut, true);

    const cleanupGuard = () => {
      window.removeEventListener("focusin", onFocusIn, true);
      window.removeEventListener("compositionstart", onCompositionStart, true);
      window.removeEventListener("compositionupdate", onCompositionUpdate, true);
      window.removeEventListener("compositionend", onCompositionEnd, true);
      window.removeEventListener("input", onInputCapture, true);
      window.removeEventListener("keydown", onKeyDownCapture, true);
      window.removeEventListener("pointerdown", onPointerDownCapture, true);
      window.removeEventListener("focusout", onFocusOut, true);
      for (const el of patchedEls) {
        const st = states.get(el);
        if (st) clearTimers(st);
        try {
          if (st?.prevOwnDesc) Object.defineProperty(el, "value", st.prevOwnDesc);
          else delete el.value;
        } catch {}
      }
      patchedEls.clear();
      if (window[GUARD_KEY]?.cleanup === cleanupGuard) delete window[GUARD_KEY];
    };

    window[GUARD_KEY] = { version: GUARD_VERSION, cleanup: cleanupGuard };
    return cleanupGuard;
  };
  try { dilImeGuardCleanup = installDilImeGuard(); } catch {}

  // === Unified JBY-Liquid-Glass v5 Engine (Monotonic Inward Snell + RGB Dispersion + HarmonyOS 7 Fluid Motion & Exit Blur) ===
  const LG_SVG_ID = "ds-lg-svg-defs";
  const LG_CANVAS_ID = "ds-lg-fx-canvas";
  const parseRgbTriplet = (raw, fallback = "100,114,178") => {
    const m = String(raw || "").match(/^\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)/);
    if (m) return `${Math.round(Number(m[1]))},${Math.round(Number(m[2]))},${Math.round(Number(m[3]))}`;
    const hex = String(raw || "").trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{6}$/.test(hex)) {
      return `${parseInt(hex.slice(0, 2), 16)},${parseInt(hex.slice(2, 4), 16)},${parseInt(hex.slice(4, 6), 16)}`;
    }
    return fallback;
  };

  const PRIMARY_ZONES = [
    "composerChat", "composerWork", "workRail", "composerCodex", "codexRail",
    "header", "switcher", "sidebar",
    "bubble", "writing", "agentCard", "library", "cards",
    "slash", "attach", "sidebarPop", "popover", "settings", "studio",
  ];
  const LIQUID_ZONES = [...PRIMARY_ZONES, "composer", "rail"];

  const DEFAULT_LIVE_PARAMS = {
    transparency: 96,
    refractScale: 145,
    blurScale: 0,
    rimIntensity: 132,
    glassStyle: "crystal",
    blur: 0,
    refract: 145,
    strength: 132,
    dispersion: 34,
    tint: 4,
    specular: 122,
    rimLight: 132,
    lightAngle: 135,
    sharpness: 74,
    bevelWidth: 115,
    motionMode: "spring",
    fxLightLevel: "balanced",
    fxEdgeFlow: true,
    fxLocalColorSampling: true,
    springResponse: 13,
    springDamping: 82,
    fxMagneticHover: true,
    fxFluidSwitcher: true,
    fxPointLight: true,
    fxPointLightIntensity: 125,
    fxPressSpring: true,
    fxCometFlow: true,
    fxPopTransition: true,
    particlesEnabled: true,
    fontWeightBoost: 0,
    zones: {},
  };

  const LEGACY_ZONE_PARENT = {
    composerChat: "composer",
    composerWork: "composer",
    composerCodex: "composer",
    workRail: "rail",
    codexRail: "rail",
  };

  const resolveZoneEffective = (p, zone) => {
    const src = p || DEFAULT_LIVE_PARAMS;
    const ov = zone && zone !== "global" ? src.zones?.[zone] : null;
    const parentKey = LEGACY_ZONE_PARENT[zone];
    const parentOv = parentKey ? src.zones?.[parentKey] : null;
    const pick = (key, legacyKey = null, inheritLegacyParent = true) => {
      if (ov && ov[key] !== undefined && ov[key] !== null) return ov[key];
      if (legacyKey && ov && ov[legacyKey] !== undefined && ov[legacyKey] !== null) return ov[legacyKey];
      if (inheritLegacyParent) {
        if (parentOv && parentOv[key] !== undefined && parentOv[key] !== null) return parentOv[key];
        if (legacyKey && parentOv && parentOv[legacyKey] !== undefined && parentOv[legacyKey] !== null) return parentOv[legacyKey];
      }
      if (src[key] !== undefined && src[key] !== null) return src[key];
      if (legacyKey && src[legacyKey] !== undefined && src[legacyKey] !== null) return src[legacyKey];
      return DEFAULT_LIVE_PARAMS[key];
    };
    const tint = ov?.tint !== undefined && ov?.tint !== null
      ? ov.tint
      : ov?.transparency !== undefined && ov?.transparency !== null
        ? 100 - ov.transparency
        : parentOv?.tint !== undefined && parentOv?.tint !== null
          ? parentOv.tint
          : parentOv?.transparency !== undefined && parentOv?.transparency !== null
            ? 100 - parentOv.transparency
            : src.tint !== undefined && src.tint !== null
              ? src.tint
              : 100 - (src.transparency ?? DEFAULT_LIVE_PARAMS.transparency);
    const transparency = 100 - tint;
    // Do NOT silently inherit legacy v3 `zones.composer.blurScale` onto new v4 crystal-clear composers,
    // and unify ALL pop-out / expanding popup windows (`sidebarPop`, `popover`, `slash`, `attach`) to the
    // user-approved crystal bevel water-mirror baseline (30% => 1.20px optical micro-silk + live Snell refraction)
    // across ALL themes unless user explicitly tunes that specific popup zone's blur!
    const isFloatingPopZone = zone === "sidebarPop" || zone === "popover" || zone === "slash" || zone === "attach";
    const blur = isFloatingPopZone
      ? (ov?.blur ?? ov?.blurScale ?? 30)
      : pick("blur", "blurScale", false);
    const refract = pick("refract", "refractScale");
    const rimLight = pick("rimLight", "rimIntensity");
    return {
      transparency,
      refractScale: refract,
      blurScale: blur,
      rimIntensity: rimLight,
      glassStyle: ["crystal", "smoked", "pure"].includes(src.glassStyle) ? src.glassStyle : DEFAULT_LIVE_PARAMS.glassStyle,
      blur,
      refract,
      strength: pick("strength"),
      dispersion: pick("dispersion"),
      tint,
      specular: pick("specular"),
      rimLight,
      lightAngle: pick("lightAngle"),
      sharpness: pick("sharpness"),
      bevelWidth: pick("bevelWidth"),
    };
  };

  const liveLensScale = (base, limit, multiplier) => {
    const normal = Math.min(base, limit * 0.86);
    return (multiplier <= 1 ? normal * multiplier : normal + (limit - normal) * (multiplier - 1)).toFixed(2);
  };

  // Positive-scale convex meniscus refraction bound (1:1 Antigravity physics):
  // Positive +scale paired with inward (-nx/-ny) Snell map pulls rays strictly INWARD from every
  // curved bevel edge — dramatic liquid-crystal scroll refraction with ZERO outward V-mirror fold on 1x/2x HiDPI.
  const monotonicLensCap = (bezelPx, heightPx, strengthPct = 128, maxHeightRatio = 0.58) => {
    const strNorm = Math.max(0.2, Math.min(2.0, (Math.round(strengthPct / 10) * 10) / 100));
    const scaleBoost = 0.72 + 0.28 * Math.min(1.4, strNorm);
    const bezLimit = Math.max(14, bezelPx * 1.85 * scaleBoost);
    const hLimit = Math.max(14, heightPx * Math.max(0.42, maxHeightRatio));
    return Math.max(10, Math.min(38, bezLimit, hLimit));
  };

  // Solve HarmonyOS 7 ArkUI damped harmonic oscillator -> CSS linear() timing function
  const solveSpringLinear = (responseS, dampingRatio, steps = 34) => {
    const wn = (2 * Math.PI) / Math.max(0.06, responseS);
    const z = Math.max(0.25, Math.min(1.6, dampingRatio));
    const sample = (t) => {
      if (z < 1) {
        const wd = wn * Math.sqrt(1 - z * z);
        const env = Math.exp(-z * wn * t);
        return 1 - env * (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t));
      }
      return 1 - Math.exp(-wn * t) * (1 + wn * t);
    };
    let duration = responseS * 2.3;
    for (let t = 0.05; t <= 1.5; t += 0.01) {
      if (Math.abs(1 - sample(t)) < 0.0018 && Math.abs(1 - sample(t + 0.02)) < 0.0018) {
        duration = t;
        break;
      }
    }
    const pts = [];
    for (let i = 0; i <= steps; i++) pts.push(sample((i / steps) * duration).toFixed(4));
    pts[0] = "0";
    pts[steps] = "1";
    return `${Math.round(duration * 1000)}ms linear(${pts.join(", ")})`;
  };

  const teardownLiquidGlassEdition = () => {
    try { window.__dsLgEditionCleanup?.(); } catch {}
    delete window.__dsLgEditionCleanup;
    document.getElementById("ds-lg-dynamic-style")?.remove();
    document.getElementById(LG_SVG_ID)?.remove();
    document.getElementById(LG_CANVAS_ID)?.remove();
    for (const s of document.querySelectorAll(".ds-lg-aurora-rim, .ds-lg-bevel-pl, .ds-lg-aurora-layer, .ds-lg-aurora-bloom, .ds-lg-aurora-svg, .ds-h7-exit-ghost, [data-dream-motion-overlay]")) s.remove();
    for (const el of document.querySelectorAll("[data-dream-lg-view-enter], [data-dream-lg-settled]")) {
      el.removeAttribute("data-dream-lg-view-enter");
      el.removeAttribute("data-dream-lg-settled");
    }
    const root = document.documentElement;
    if (root) {
      for (const attr of [
        "data-dream-lg", "data-dream-lg-busy", "data-dream-lg-settled", "data-dream-lg-motion",
        "data-dream-lg-comet", "data-dream-lg-pop", "data-dream-lg-palette", "data-dream-aesthetic",
      ]) root.removeAttribute(attr);
      for (const prop of [...root.style]) {
        if (prop.startsWith("--ds-lg-")) root.style.removeProperty(prop);
      }
    }
    const cleanAttrSel = [
      "[data-dream-lg-filter]", "[data-dream-lg-gpu]", "[data-dream-lg-seg]", "[data-dream-lg-seen]",
      "[data-dream-lg-hover]", "[data-dream-lg-pair-active]", "[data-dream-lg-surface]",
      "[data-dream-lg-zone]", "[data-dream-lg-dil-card]", "[data-dream-lg-lib-card]",
      "[data-dream-lg-lib-create]", "[data-dream-lg-page-card]", "[data-dream-lg-switcher]",
      "[data-dream-lg-radiogroup]", "[data-dream-lg-composer]", "[data-dream-lg-composer-static]",
    ].join(", ");
    for (const el of document.querySelectorAll(cleanAttrSel)) {
      for (const a of [
        "data-dream-lg-filter", "data-dream-lg-gpu", "data-dream-lg-seg", "data-dream-lg-seen",
        "data-dream-lg-hover", "data-dream-lg-pair-active", "data-dream-lg-surface",
        "data-dream-lg-zone", "data-dream-lg-dil-card", "data-dream-lg-lib-card",
        "data-dream-lg-lib-create", "data-dream-lg-page-card", "data-dream-lg-switcher",
        "data-dream-lg-radiogroup", "data-dream-lg-composer", "data-dream-lg-composer-static",
      ]) el.removeAttribute(a);
      for (const prop of [...el.style]) {
        if (prop.startsWith("--ds-lg-")) el.style.removeProperty(prop);
      }
      if (el.dataset.dsLgTouchTransform === "1") {
        el.style.removeProperty("transform");
        el.style.removeProperty("transition");
        delete el.dataset.dsLgTouchTransform;
      }
    }
    delete window.__dsLgEditionInstalled;
  };

  const initLiquidGlassEdition = () => {
    if (!isLiquidGlassEdition() || window[DISABLED_KEY]) {
      teardownLiquidGlassEdition();
      return;
    }
    const editionInstanceKey = `${THEME.id || ""}:${PAYLOAD_REVISION}`;
    if (window.__dsLgEditionInstalled === editionInstanceKey) return;
    teardownLiquidGlassEdition();
    window.__dsLgEditionInstalled = editionInstanceKey;

    const root = document.documentElement;
    const reducedMotionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const resolveMotionFlags = () => {
      const p = window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS;
      const mode = p.motionMode || "spring";
      const sysReduced = Boolean(reducedMotionQuery?.matches);
      return {
        mode,
        reduced: sysReduced || mode === "off",
        lite: !sysReduced && mode === "lite",
      };
    };
    let { reduced: reducedMotion, lite: liteMotion } = resolveMotionFlags();

    root.setAttribute("data-dream-lg", "on");
    root.setAttribute("data-dream-lg-motion", reducedMotion ? "reduced" : (liteMotion ? "lite" : "full"));

    const THEME_TAGLINES = {
      "alpha-lock-liquid-glass": "GLACIER OPTICS · 极地冰晶折射 · 全曲率超椭圆流体视窗",
      "asuka-liquid-glass": "AMBER REFRACTION · 炽光琉璃 · 高响应物理弹簧与边界色散",
      "chatgpt-dragon-liquid-glass": "PRISM LILAC · 银翼幻彩 · 光学色散边界与沉浸无框对话流",
      "lock-liquid-glass": "SAPPHIRE DEWDROP · 曜蓝露凝 · 多阶通透毛玻璃与流光感知",
      "white-dragon-v-liquid-glass": "AMETHYST SILK · 柔光玉髓 · 五阶光学材质与物理微粒响应",
      "harmony-liquid-glass-lunar": "LUNAR CRYSTAL · 银绡冷月 · 高折射流体镜片与物理弹簧动效",
    };
    const fallbackTagline = THEME.brandSubtitle || THEME_TAGLINES[THEME.id] || "LIQUID GLASS EDITION";
    if (!root.style.getPropertyValue("--dream-skin-tagline")) {
      root.style.setProperty("--dream-skin-tagline", JSON.stringify(fallbackTagline));
    }

    const initSpringParams = window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS;
    const initResp = (initSpringParams.springResponse ?? 13) / 100;
    const initDamp = (initSpringParams.springDamping ?? 82) / 100;
    root.style.setProperty("--ds-lg-spring-responsive", solveSpringLinear(initResp, initDamp, 30));
    root.style.setProperty("--ds-lg-spring-settle", solveSpringLinear(Math.min(0.48, initResp * 2.1), Math.max(0.6, initDamp * 0.94), 34));
    root.style.setProperty("--ds-lg-spring-press", solveSpringLinear(Math.max(0.09, initResp * 1.15), Math.max(0.62, initDamp * 0.90), 28));
    root.style.setProperty("--ds-lg-spring-switcher", solveSpringLinear(Math.max(0.10, initResp * 1.35), Math.max(0.65, initDamp * 0.96), 32));

    const csRoot = getComputedStyle(root);
    try {
      if (typeof CSS !== "undefined" && typeof CSS.registerProperty === "function") {
        CSS.registerProperty({
          name: "--ds-lg-aurora-angle",
          syntax: "<angle>",
          inherits: false,
          initialValue: "135deg",
        });
      }
    } catch {}
    try {
      CSS.registerProperty({ name: "--ds-lg-aurora-strength", syntax: "<number>", inherits: false, initialValue: "0" });
    } catch {}
    const accentRgb = parseRgbTriplet(THEME.colors?.accent || csRoot.getPropertyValue("--ds-accent-rgb"), "100,114,178");
    const accentAltRgb = parseRgbTriplet(THEME.colors?.accentAlt || THEME.colors?.highlight || csRoot.getPropertyValue("--ds-secondary-rgb"), accentRgb);
    const hslToRgbStr = (h, s, l) => {
      const rgb = hslToRgb({ h: ((h % 360) + 360) % 360, s: Math.max(0, Math.min(1, s)), l: Math.max(0, Math.min(1, l)) });
      return `${Math.round(rgb.r)} ${Math.round(rgb.g)} ${Math.round(rgb.b)}`;
    };
    const [aR, aG, aB] = accentRgb.split(",").map(Number);
    const baseHsl = rgbToHsl({ r: aR, g: aG, b: aB });
    const THEME_OPTICS = {
      "alpha-lock-liquid-glass":     { prismA: "210 236 255", prismB: "124 176 248", prismC: "168 206 255", mood: "cool" },
      "asuka-liquid-glass":          { prismA: "255 216 184", prismB: "242 112 68",  prismC: "255 168 118", mood: "warm" },
      "chatgpt-dragon-liquid-glass": { prismA: "242 214 255", prismB: "184 114 236", prismC: "138 168 255", mood: "violet" },
      "lock-liquid-glass":           { prismA: "200 222 255", prismB: "96 130 226",  prismC: "150 186 250", mood: "cool" },
      "white-dragon-v-liquid-glass": { prismA: "238 224 255", prismB: "162 128 226", prismC: "194 218 255", mood: "violet" },
      "harmony-liquid-glass-lunar":  { prismA: "216 232 255", prismB: "128 170 242", prismC: "186 212 255", mood: "cool" },
    };
    const autoMood = baseHsl.s < 0.12 ? "cool"
      : (baseHsl.h < 52 || baseHsl.h >= 335) ? "warm"
      : baseHsl.h < 175 ? "emerald"
      : baseHsl.h < 252 ? "cool"
      : "violet";
    const opticsSig = THEME_OPTICS[THEME.id] || {
      prismA: hslToRgbStr(baseHsl.h - 14, Math.min(0.92, Math.max(0.42, baseHsl.s * 0.9)), 0.84),
      prismB: hslToRgbStr(baseHsl.h, Math.min(0.95, Math.max(0.58, baseHsl.s * 1.12)), 0.62),
      prismC: hslToRgbStr(baseHsl.h + 26, Math.min(0.90, Math.max(0.50, baseHsl.s)), 0.72),
      mood: autoMood,
    };
    const paletteMood = opticsSig.mood || autoMood;
    root.style.setProperty("--ds-lg-accent-rgb", accentRgb.replace(/,/g, " "));
    root.style.setProperty("--ds-lg-accent-alt-rgb", accentAltRgb.replace(/,/g, " "));
    root.style.setProperty("--ds-lg-prism-a", opticsSig.prismA);
    root.style.setProperty("--ds-lg-prism-b", opticsSig.prismB);
    root.style.setProperty("--ds-lg-prism-c", opticsSig.prismC || opticsSig.prismA);
    root.setAttribute("data-dream-lg-palette", paletteMood);
    const flowPeriod = paletteMood === "warm" ? 2.25 : paletteMood === "violet" ? 2.40 : paletteMood === "emerald" ? 2.50 : 2.60;
    root.style.setProperty("--ds-lg-flow-period", `${flowPeriod.toFixed(2)}s`);
    root.style.setProperty("--ds-lg-flow-direction", paletteMood === "warm" ? "reverse" : "normal");

    let disposed = false;
    let radiusCache = new WeakMap();
    const getCornerRadii = (el, fallback = 20) => {
      if (!el) return [fallback, fallback, fallback, fallback];
      const cached = radiusCache.get(el);
      if (Array.isArray(cached)) return cached;
      let res = [fallback, fallback, fallback, fallback];
      try {
        const cs = getComputedStyle(el);
        const tl = parseFloat(cs.borderTopLeftRadius);
        const tr = parseFloat(cs.borderTopRightRadius);
        const br = parseFloat(cs.borderBottomRightRadius);
        const bl = parseFloat(cs.borderBottomLeftRadius);
        res = [
          Number.isFinite(tl) ? tl : fallback,
          Number.isFinite(tr) ? tr : fallback,
          Number.isFinite(br) ? br : fallback,
          Number.isFinite(bl) ? bl : fallback,
        ];
      } catch {}
      radiusCache.set(el, res);
      return res;
    };
    const getRadiusPx = (el, fallback = 20) => {
      const rr = getCornerRadii(el, fallback);
      const maxR = Math.max(rr[0], rr[1], rr[2], rr[3]);
      return maxR > 0 ? maxR : fallback;
    };

    // === Tier 1: Live SVG Convex Squircle Snell + Real 3-Channel RGB Chromatic Dispersion ===
    const SVG_NS = "http://www.w3.org/2000/svg";
    const XLINK_NS = "http://www.w3.org/1999/xlink";
    const svgRoot = document.createElementNS(SVG_NS, "svg");
    svgRoot.id = LG_SVG_ID;
    svgRoot.setAttribute("aria-hidden", "true");
    svgRoot.style.cssText = "position:fixed;left:-9999px;top:-9999px;width:0;height:0;opacity:0;pointer-events:none;overflow:hidden;";
    const svgDefs = document.createElementNS(SVG_NS, "defs");
    svgRoot.appendChild(svgDefs);
    (document.body || root).appendChild(svgRoot);

    const COMPOSER_SEL = '.composer-surface-chrome, [class*="ComposerLayoutRoot"], [data-composer-surface-variant][data-composer-radius-variant], [data-ds-part="composer"]';
    const RAIL_SEL = '[data-composer-rail][class*="attached-"], [class*="rail-"][class*="attached-"], [class*="homeUtilityBar"], [class*="ComposerHomeUtilityBar"]';
    const ABOVE_RAIL_SEL = '[data-dream-lg-zone="codexRail"]';
    const WORK_RAIL_SEL = '[data-dream-lg-zone="workRail"]';
    const GOAL_ITEM_SEL = '[data-dream-lg-goal-item]:not([data-composer-rail-placement="above"]:not([data-dream-lg-composer] *) *)';
    const HEADER_LENS_SEL = 'main > header:is(.app-header-tint, [data-app-shell-header-edge-scroll], [class*="_Header_"]), header[class*="ApplicationMenuPageHeader"]';
    const TITLEBAR_LENS_SEL = 'header[data-app-shell-titlebar="true"] [data-app-shell-main-titlebar="true"][data-testid="app-shell-header-context-menu-surface"]';
    const SWITCHER_LENS_SEL = '[data-dream-lg-switcher="track"]';
    const SIDEBAR_LENS_SEL = 'aside.app-shell-left-panel, [data-ds-part="sidebar"]';
    const MENU_OVERLAY_SEL = '[data-composer-overlay-floating-ui="true"]';
    const MENU_PANEL_SEL = `:is(${MENU_OVERLAY_SEL}, ${MENU_OVERLAY_SEL} *):has(> [data-mention-list-scroll-area]), ${MENU_OVERLAY_SEL} > div:has([role="listbox"], [role="menu"], [role="option"], [data-mention-section-id])`;
    const SLASH_SEL = '[data-dream-lg-menu="slash"]';
    const ATTACH_SEL = '[data-dream-lg-menu="attach"]';
    const ADD_CONTEXT_SEL = '[data-composer-navigation-target="add-context"]:is([aria-expanded="true"], [data-state="open"])';
    const MENU_EDITOR_SEL = '[contenteditable="true"]:is([data-codex-composer], [data-composer-markdown])';
    const WRITING_SEL = '[data-oai-writing-block-surface], [data-testid="chatgpt-writing-block"]:not(:has([data-oai-writing-block-surface]))';
    const BUBBLE_SEL = ':is([data-user-message-bubble="true"], [class~="bg-user-message"], [data-local-conversation-user-anchor] [class*="max-w-"][class*="rounded-2xl"], [data-message-author-role="user"] .user-message-bubble-color, [data-message-author-role="user"] > div > div[class*="rounded-"], .messaging-root .message-row.self:not(.assistant) .message-bubble:not(:has([data-orbit-message-parts])))';
    const GOAL_BUTTON_SEL = 'button:is([aria-label="Clear goal" i], [aria-label="清除目标"])';
    // NEVER include `[inert]` here: opening a Radix modal dropdown (`Codex v` etc.) temporarily puts `inert`
    // on the visible active page and would otherwise strip Liquid Glass off the visible composer!
    const ACTIVE_PAGE_OFF = '[data-app-shell-active-page="false"]';
    const OUTPUT_SURFACE_SEL = `${WRITING_SEL}, [data-dream-lg-surface="turn-diff"], :is(.thread-scroll-container, .messaging-root) [data-markdown-copy="code-block"]:not([data-oai-writing-block-surface] *, [data-testid="chatgpt-writing-block"] *, [data-dream-lg-surface="turn-diff"] *)`;
    const MESSAGE_LENS_SEL = `${BUBBLE_SEL}, ${OUTPUT_SURFACE_SEL}`;
    const POPOVER_LENS_SEL = ':is([data-radix-menu-content], [data-radix-popper-content-wrapper] > [role="menu"], [data-radix-popper-content-wrapper] > [role="listbox"], [data-radix-popper-content-wrapper] > [role="dialog"], [data-radix-popper-content-wrapper] > div[data-state="open"]:not([role="tooltip"]), [data-native-menu-root]:popover-open, [role="listbox"][popover]:popover-open, [popover]:popover-open:not([role="tooltip"]):not([popover="hint"]), [role="menu"]:not([data-native-menu-root] *):not([data-radix-menu-content] *):not([popover] *), [data-ds-part="dialog"][aria-modal="true"]:not(:has([data-settings-panel])), [data-dream-lg-sidebar-preview="card"]):not([data-dream-lg-zone="sidebarPop"], [data-dream-lg-menu], [data-dream-lg-menu] *, [data-dream-lg-sidebar-preview="tooltip"], :has(> [data-dream-lg-sidebar-preview]))';
    const OPTICS_STRUCTURAL_SEL = `[data-codex-composer-root], [data-composer-rail-item], [data-composer-utility-rail], [data-dil-response], [data-d-component], .messaging-root, [data-dot-message], [data-dot-request-card], [data-library-card], [data-space-preview-stage], [data-settings-panel], [data-radix-menu-content], [data-radix-popper-content-wrapper], [popover], [role="listbox"], ${COMPOSER_SEL}, ${RAIL_SEL}, ${MENU_OVERLAY_SEL}, [data-mention-list-scroll-area], [data-mention-section-id], ${MESSAGE_LENS_SEL}, [data-local-conversation-user-anchor], [role="dialog"], [role="menu"], [role="tablist"], [role="radiogroup"], ${SIDEBAR_LENS_SEL}, ${HEADER_LENS_SEL}, ${TITLEBAR_LENS_SEL}, .group\\/turn-diff-header`;
    const BANNER_SEL = 'aside[class*="banner-"], [class*="ComposerBannerPortal"] aside';
    const LENS_SLOTS = [
      { name: "composerChat", zone: "composerChat", filterId: "ds-lg-lens-composer-chat", cssVar: "--ds-lg-lens-composer-chat", selector: '[data-dream-lg-zone="composerChat"]', multi: true, baseScale: 36, maxHeightRatio: 0.56, defaultR: 26, bezelFn: (w, h) => Math.max(15, Math.min(26, Math.min(w, h) * 0.34)) },
      { name: "composerWork", zone: "composerWork", filterId: "ds-lg-lens-composer-work", cssVar: "--ds-lg-lens-composer-work", selector: '[data-dream-lg-zone="composerWork"]', multi: true, baseScale: 36, maxHeightRatio: 0.58, defaultR: 26, bezelFn: (w, h) => Math.max(15, Math.min(26, Math.min(w, h) * 0.32)) },
      { name: "workRail", zone: "workRail", filterId: "ds-lg-lens-work-rail", cssVar: "--ds-lg-lens-work-rail", selector: WORK_RAIL_SEL, multi: true, baseScale: 24, maxHeightRatio: 0.52, defaultR: 16, bezelFn: (w, h) => Math.max(10, Math.min(18, Math.min(w, h) * 0.32)) },
      { name: "composerCodex", zone: "composerCodex", filterId: "ds-lg-lens-composer-codex", cssVar: "--ds-lg-lens-composer-codex", selector: '[data-dream-lg-zone="composerCodex"]', multi: true, baseScale: 36, maxHeightRatio: 0.58, defaultR: 26, bezelFn: (w, h) => Math.max(15, Math.min(26, Math.min(w, h) * 0.32)) },
      { name: "codexRail", zone: "codexRail", filterId: "ds-lg-lens-codex-rail", cssVar: "--ds-lg-lens-codex-rail", selector: ABOVE_RAIL_SEL, multi: true, baseScale: 24, maxHeightRatio: 0.52, defaultR: 16, bezelFn: (w, h) => Math.max(10, Math.min(18, Math.min(w, h) * 0.32)) },
      { name: "goal", zone: "codexRail", filterId: "ds-lg-lens-goal", cssVar: "--ds-lg-lens-codex-rail", selector: GOAL_ITEM_SEL, multi: true, baseScale: 16, maxHeightRatio: 0.56, defaultR: 14, bezelFn: (w, h) => Math.max(8, Math.min(16, Math.min(w, h) * 0.30)) },
      { name: "switcher", zone: "switcher", filterId: "ds-lg-lens-switcher", cssVar: "--ds-lg-lens-switcher", selector: SWITCHER_LENS_SEL, multi: true, baseScale: 20, maxHeightRatio: 0.62, defaultR: 18, bezelFn: (w, h) => Math.max(10, Math.min(16, Math.min(w, h) * 0.36)) },
      { name: "header", zone: "header", filterId: "ds-lg-lens-header", cssVar: "--ds-lg-lens-header", selector: HEADER_LENS_SEL, multi: true, baseScale: 14, maxHeightRatio: 0.52, defaultR: 2, bezelFn: (w, h) => Math.max(7, Math.min(18, Math.min(w, h) * 0.30)) },
      { name: "titlebar", zone: "header", filterId: "ds-lg-lens-titlebar", cssVar: "--ds-lg-lens-header", selector: TITLEBAR_LENS_SEL, baseScale: 12, maxHeightRatio: 0.52, defaultR: 2, bezelFn: (w, h) => Math.max(7, Math.min(16, Math.min(w, h) * 0.30)) },
      { name: "sidebar", zone: "sidebar", filterId: "ds-lg-lens-sidebar", cssVar: "--ds-lg-lens-sidebar", selector: SIDEBAR_LENS_SEL, baseScale: 30, maxHeightRatio: 0.50, defaultR: 24, bezelFn: (w, h) => Math.max(14, Math.min(22, Math.min(w, h) * 0.10)) },
      { name: "slash", zone: "slash", filterId: "ds-lg-lens-slash", cssVar: "--ds-lg-lens-slash", selector: SLASH_SEL, multi: true, baseScale: 28, maxHeightRatio: 0.54, defaultR: 22, bezelFn: (w, h) => Math.max(12, Math.min(20, Math.min(w, h) * 0.22)) },
      { name: "attach", zone: "attach", filterId: "ds-lg-lens-attach", cssVar: "--ds-lg-lens-attach", selector: ATTACH_SEL, multi: true, baseScale: 28, maxHeightRatio: 0.54, defaultR: 22, bezelFn: (w, h) => Math.max(12, Math.min(20, Math.min(w, h) * 0.22)) },
      { name: "sidebarPop", zone: "sidebarPop", filterId: "ds-lg-lens-sidebar-pop", cssVar: "--ds-lg-lens-sidebar-pop", selector: '[data-dream-lg-zone="sidebarPop"]', multi: true, baseScale: 28, maxHeightRatio: 0.54, defaultR: 22, bezelFn: (w, h) => Math.max(12, Math.min(20, Math.min(w, h) * 0.22)) },
      { name: "popover", zone: "popover", filterId: "ds-lg-lens-popover-live", cssVar: "--ds-lg-lens-popover", selector: POPOVER_LENS_SEL, multi: true, baseScale: 28, maxHeightRatio: 0.54, defaultR: 22, bezelFn: (w, h) => Math.max(12, Math.min(20, Math.min(w, h) * 0.22)) },
    ];
    const SHARED_FILTERS = [
      { name: "composerChatShared", zone: "composerChat", filterId: "ds-lg-lens-composer-chat-shared", cssVar: "--ds-lg-lens-composer-chat", w: 640, h: 96, r: 26, bez: 22, baseScale: 36 },
      { name: "composerWorkShared", zone: "composerWork", filterId: "ds-lg-lens-composer-work-shared", cssVar: "--ds-lg-lens-composer-work", w: 640, h: 96, r: 26, bez: 22, baseScale: 36 },
      { name: "workRailShared", zone: "workRail", filterId: "ds-lg-lens-work-rail-shared", cssVar: "--ds-lg-lens-work-rail", w: 608, h: 44, r: 16, bez: 14, baseScale: 24 },
      { name: "composerCodexShared", zone: "composerCodex", filterId: "ds-lg-lens-composer-codex-shared", cssVar: "--ds-lg-lens-composer-codex", w: 640, h: 96, r: 26, bez: 22, baseScale: 36 },
      { name: "codexRailShared", zone: "codexRail", filterId: "ds-lg-lens-codex-rail-shared", cssVar: "--ds-lg-lens-codex-rail", w: 608, h: 44, r: 16, bez: 14, baseScale: 24 },
      { name: "switcherShared", zone: "switcher", filterId: "ds-lg-lens-switcher-shared", cssVar: "--ds-lg-lens-switcher", w: 184, h: 36, r: 18, bez: 14, baseScale: 20 },
      { name: "headerShared", zone: "header", filterId: "ds-lg-lens-header-shared", cssVar: "--ds-lg-lens-header", w: 640, h: 44, r: 2, bez: 12, baseScale: 14 },
      { name: "sidebarShared", zone: "sidebar", filterId: "ds-lg-lens-sidebar-shared", cssVar: "--ds-lg-lens-sidebar", w: 256, h: 720, r: 24, bez: 20, baseScale: 30 },
      { name: "bubbleShared", zone: "bubble", filterId: "ds-lg-lens-bubble-shared", cssVar: "--ds-lg-lens-bubble", w: 280, h: 112, r: 20, bez: 20, baseScale: 32 },
      { name: "writingShared", zone: "writing", filterId: "ds-lg-lens-writing-shared", cssVar: "--ds-lg-lens-writing", w: 320, h: 180, r: 22, bez: 22, baseScale: 32 },
      { name: "agentCardShared", zone: "agentCard", filterId: "ds-lg-lens-agent-card", cssVar: "--ds-lg-lens-agent-card", w: 360, h: 200, r: 20, bez: 18, baseScale: 22 },
      { name: "libraryShared", zone: "library", filterId: "ds-lg-lens-library", cssVar: "--ds-lg-lens-library", w: 320, h: 230, r: 20, bez: 20, baseScale: 26 },
      { name: "card", zone: "cards", filterId: "ds-lg-lens-card", cssVar: "--ds-lg-lens-card", w: 220, h: 140, r: 20, bez: 18, baseScale: 26 },
      { name: "slashShared", zone: "slash", filterId: "ds-lg-lens-slash-shared", cssVar: "--ds-lg-lens-slash", w: 240, h: 240, r: 22, bez: 18, baseScale: 28 },
      { name: "attachShared", zone: "attach", filterId: "ds-lg-lens-attach-shared", cssVar: "--ds-lg-lens-attach", w: 240, h: 280, r: 22, bez: 18, baseScale: 28 },
      { name: "sidebarPopShared", zone: "sidebarPop", filterId: "ds-lg-lens-sidebar-pop-shared", cssVar: "--ds-lg-lens-sidebar-pop", w: 250, h: 220, r: 22, bez: 18, baseScale: 28 },
      { name: "popover", zone: "popover", filterId: "ds-lg-lens-popover", cssVar: "--ds-lg-lens-popover", w: 220, h: 200, r: 22, bez: 18, baseScale: 28 },
      { name: "settings", zone: "settings", filterId: "ds-lg-lens-settings", cssVar: "--ds-lg-lens-settings", w: 480, h: 260, r: 20, bez: 18, baseScale: 24 },
    ];

    const slotNodes = new Map();
    const sharedFilterNodes = new Map();

    const makeEl = (tag, attrs) => {
      const el = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
      return el;
    };

    const createDisplacementFilter = (filterId, baseScale, targetDefs = svgDefs) => {
      const f = makeEl("filter", {
        id: filterId, x: "0%", y: "0%", width: "100%", height: "100%",
        filterUnits: "objectBoundingBox", "color-interpolation-filters": "sRGB",
      });
      const feImg = makeEl("feImage", {
        result: "snellMap", x: "0", y: "0", width: "100%", height: "100%", preserveAspectRatio: "none",
      });
      const feDisp = makeEl("feDisplacementMap", {
        in: "SourceGraphic", in2: "snellMap", scale: String(Math.abs(baseScale)),
        xChannelSelector: "R", yChannelSelector: "G",
      });
      f.append(feImg, feDisp);
      targetDefs.appendChild(f);
      return { filter: f, feImg, feDisp, mode: "mono", rgbDisps: null, dispNodes: [feDisp], lastScaleKey: "" };
    };

    // GPU-First 144Hz 1-Pass Convex Snell Refraction (1:1 Antigravity physics):
    // Positive +scale pairs with our inward (-nx/-ny) Snell map in Chromium/Skia (`P(x + scale*(R-0.5), y + scale*(G-0.5))`)
    // so rays bend strictly INWARD from every curved edge into the pure interior — creating lush Apple/Antigravity
    // liquid-crystal scroll refraction without outward bleed into docked rails or V-mirror folding.
    const setFilterOptics = (entry, scaleNum, _dispPct) => {
      const mag = Math.max(0, Math.abs(scaleNum));
      const scaleKey = `p:${mag.toFixed(2)}`;
      if (entry.lastScaleKey === scaleKey) return;
      entry.lastScaleKey = scaleKey;
      const sMono = mag > 0.01 ? mag.toFixed(2) : "0";
      if (entry.mode !== "mono" || !entry.feDisp) {
        for (const n of entry.dispNodes) n.remove();
        const feDisp = makeEl("feDisplacementMap", {
          in: "SourceGraphic", in2: "snellMap", scale: sMono,
          xChannelSelector: "R", yChannelSelector: "G",
        });
        entry.filter.appendChild(feDisp);
        entry.feDisp = feDisp;
        entry.rgbDisps = null;
        entry.dispNodes = [feDisp];
        entry.mode = "mono";
      } else {
        entry.feDisp.setAttribute("scale", sMono);
      }
    };

    for (const slot of LENS_SLOTS) {
      const fObj = createDisplacementFilter(slot.filterId, slot.baseScale);
      slotNodes.set(slot.name, { slot, ...fObj, lastKey: "", activeEls: new Set(), targets: [] });
    }

    const snellMapCache = new Map();
    const snellCanvas = document.createElement("canvas");
    const snellCtx = snellCanvas.getContext("2d", { willReadFrequently: false });

    // True G2 Superellipse + Strictly Monotonic Convex Squircle Snell Physics (zero edge-fold crease!)
    const buildSnellMapDataUrl = (qw, qh, qr, qb, strengthPct = 125, slice = "") => {
      const qStr = Math.max(10, Math.min(200, Math.round(strengthPct / 10) * 10));
      const key = `${qw}x${qh}:r${qr}:b${qb}:s${qStr}:${slice}`;
      const hit = snellMapCache.get(key);
      if (hit) return hit;
      if (!snellCtx) return "";
      const maxDim = 224;
      const cap = Math.max(qr, qb) + qb + 4;
      const aspect = qw / Math.max(1, qh);
      let cw;
      let ch;
      if (aspect >= 1) {
        cw = Math.min(maxDim, Math.max(40, qw));
        ch = Math.max(24, Math.round(cw / aspect));
      } else {
        ch = Math.min(maxDim, Math.max(40, qh));
        cw = Math.max(24, Math.round(ch * aspect));
      }
      if (slice) {
        cw = Math.min(maxDim, Math.max(32, qw));
        ch = slice === "middle" ? 1 : Math.max(1, Math.ceil(cap * cw / qw));
      }
      snellCanvas.width = cw;
      snellCanvas.height = ch;
      const imgData = snellCtx.createImageData(cw, ch);
      const data = imgData.data;
      const hw = cw * 0.5;
      const sc = cw / Math.max(1, qw);
      const hh = slice ? qh * sc * 0.5 : ch * 0.5;
      const cr = Math.max(2, Math.min(qr * sc, hw - 1, hh - 1));
      const bez = Math.max(3, Math.min(qb * sc, hw, hh));

      // 1:1 Antigravity Thick-Chamfer Convex Meniscus Snell LUT (256 bins).
      // Smooth 0.38 -> 1.00 outer lip taper + lush convex dome falloff curves scrolling text & cards cleanly.
      const strNorm = Math.max(0.1, Math.min(2.0, qStr / 100));
      const exp = 1.42 + 0.16 * Math.min(1.4, strNorm);
      const gain = Math.min(0.96, 0.76 + 0.18 * Math.min(1.2, strNorm));
      const lut = new Float32Array(257);
      for (let i = 0; i <= 256; i++) {
        const u = i / 256;
        const lipSoft = 0.38 + 0.62 * Math.min(1, u / 0.14);
        lut[i] = Math.min(1, Math.pow(1 - u, exp) * lipSoft * gain);
      }

      // G2 Superellipse corner exponent p = 3.2 (smooth Apple continuous squircle curvature)
      const sqP = 3.2;
      const invSqP = 1 / sqP;
      const sqPm1 = sqP - 1;

      for (let y = 0; y < ch; y++) {
        const capY = (y + 0.5) * cap * sc / ch;
        const py = slice === "top" ? capY - hh :
          slice === "bottom" ? hh - cap * sc + capY :
          slice === "middle" ? 0 : y + 0.5 - hh;
        const ay = Math.abs(py);
        const qy = ay - (hh - cr);
        const oy = qy > 0 ? qy : 0;
        const oyP = oy > 0 ? Math.pow(oy, sqP) : 0;
        for (let x = 0; x < cw; x++) {
          const px = x + 0.5 - hw;
          const ax = Math.abs(px);
          const qx = ax - (hw - cr);
          const ox = qx > 0 ? qx : 0;
          const outD = (ox > 0 || oy > 0) ? Math.pow((ox > 0 ? Math.pow(ox, sqP) : 0) + oyP, invSqP) : 0;
          const inD = Math.min(Math.max(qx, qy), 0);
          const sdf = outD + inD - cr;
          const idx = (y * cw + x) * 4;
          if (sdf > 0 || -sdf >= bez) {
            data[idx] = 128;
            data[idx + 1] = 128;
            data[idx + 2] = 128;
            data[idx + 3] = 255;
            continue;
          }
          const d = -sdf;
          let nx = 0;
          let ny = 0;
          if (ox > 0 || oy > 0) {
            const gx = ox > 0 ? Math.pow(ox, sqPm1) : 0;
            const gy = oy > 0 ? Math.pow(oy, sqPm1) : 0;
            const inv = 1 / Math.max(1e-5, Math.hypot(gx, gy));
            nx = (px >= 0 ? 1 : -1) * gx * inv;
            ny = (py >= 0 ? 1 : -1) * gy * inv;
          } else if (qx > qy) {
            nx = px >= 0 ? 1 : -1;
          } else {
            ny = py >= 0 ? 1 : -1;
          }
          const t = d / bez;
          const mag = lut[Math.min(256, Math.max(0, Math.round(t * 256)))];
          // Chromium Skia feDisplacementMap evaluates P(x + scale*(R/255-0.5), y + scale*(G/255-0.5)).
          // Using -nx/-ny pulls rays strictly INWARD from every chamfer edge into the pure interior behind
          // the glass so bottom/top edges NEVER sample adjacent docked rails (workRail / codexRail)!
          data[idx] = Math.max(0, Math.min(255, Math.round(127.5 - nx * mag * 127.5)));
          data[idx + 1] = Math.max(0, Math.min(255, Math.round(127.5 - ny * mag * 127.5)));
          data[idx + 2] = 128;
          data[idx + 3] = 255;
        }
      }
      snellCtx.putImageData(imgData, 0, 0);
      const url = snellCanvas.toDataURL("image/png");
      snellMapCache.set(key, url);
      while (snellMapCache.size > 64) snellMapCache.delete(snellMapCache.keys().next().value);
      return url;
    };
    const setFilterImageHref = (entry, url) => {
      if (!entry?.feImg || !url) return;
      if (entry.feImg.hasAttribute("href") && entry.feImg.parentNode) {
        const fresh = entry.feImg.cloneNode(false);
        fresh.setAttribute("href", url);
        fresh.setAttributeNS(XLINK_NS, "href", url);
        entry.feImg.parentNode.replaceChild(fresh, entry.feImg);
        entry.feImg = fresh;
      } else {
        entry.feImg.setAttribute("href", url);
        entry.feImg.setAttributeNS(XLINK_NS, "href", url);
      }
    };
    window.__dsLgBuildSnell = buildSnellMapDataUrl;
    window.__dsLgSetFilterOptics = setFilterOptics;
    window.__dsLgSetFilterImage = setFilterImageHref;

    const setMessageLensMap = (lens, w, h, radius, bezel, strengthPct = 125) => {
      const setImage = (node, url) => {
        node.setAttribute("href", url);
        node.setAttributeNS(XLINK_NS, "href", url);
      };
      if (h <= 1100) {
        const url = buildSnellMapDataUrl(w, h, radius, bezel, strengthPct);
        if (!url) return false;
        setImage(lens.feImg, url);
        return true;
      }
      const cap = Math.max(radius, bezel) + bezel + 4;
      const bands = [
        { slice: "top", top: 0, height: cap },
        { slice: "middle", top: cap, height: h - 2 * cap },
        { slice: "bottom", top: h - cap, height: cap },
      ];
      const urls = bands.map(({ slice }) => buildSnellMapDataUrl(w, h, radius, bezel, strengthPct, slice));
      if (urls.some(url => !url)) return false;
      const merged = document.createElementNS(SVG_NS, "feMerge");
      merged.setAttribute("result", "snellMap");
      const anchorNode = lens.dispNodes[0] || lens.feDisp;
      bands.forEach(({ slice, top, height }, index) => {
        const image = index === 0 ? lens.feImg : lens.feImg.cloneNode(false);
        const result = `snell-${slice}`;
        image.setAttribute("y", `${((top / h) * 100).toFixed(3)}%`);
        image.setAttribute("height", `${((height / h) * 100).toFixed(3)}%`);
        image.setAttribute("result", result);
        setImage(image, urls[index]);
        lens.filter.insertBefore(image, anchorNode);
        const entry = document.createElementNS(SVG_NS, "feMergeNode");
        entry.setAttribute("in", result);
        merged.appendChild(entry);
      });
      lens.filter.insertBefore(merged, anchorNode);
      return true;
    };

    for (const sf of SHARED_FILTERS) {
      const fObj = createDisplacementFilter(sf.filterId, sf.baseScale);
      const url = buildSnellMapDataUrl(sf.w, sf.h, sf.r, sf.bez, DEFAULT_LIVE_PARAMS.strength);
      if (url) {
        fObj.feImg.setAttribute("href", url);
        fObj.feImg.setAttributeNS(XLINK_NS, "href", url);
      }
      sharedFilterNodes.set(sf.name, { sf, ...fObj, lastMapKey: "", lastVar: "" });
    }

    const pickOutermostVisibleList = (slot) => {
      const out = [];
      let preview = null;
      for (const rawEl of document.querySelectorAll(slot.selector)) {
        if (rawEl.closest("#codex-dream-skin-plugin-host")) {
          if (rawEl.hasAttribute("data-dream-lg-optic-preview")) preview = rawEl;
          continue;
        }
        if (rawEl.closest(ACTIVE_PAGE_OFF)) continue;
        if (slot.excludeClosest && rawEl.closest(slot.excludeClosest)) continue;
        if (rawEl.parentElement?.closest(slot.selector)) continue;
        const el = rawEl;
        const r = el.getBoundingClientRect();
        if (r.width >= 24 && r.height >= 18) {
          out.push({ el, r });
          if (!slot.multi) break;
        }
      }
      if (!out.length && preview) {
        const r = preview.getBoundingClientRect();
        if (r.width >= 24 && r.height >= 18) out.push({ el: preview, r });
      }
      return out;
    };

    const resolveLgZone = (zone) => {
      return resolveZoneEffective(window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS, zone);
    };

    let slashOwner = null;
    let menuTargetsDirty = true;
    const isVisibleMenuNode = (node) => node?.isConnected &&
      !node.closest(ACTIVE_PAGE_OFF) && node.getClientRects().length > 0;
    const isSlashQuery = (editor) => /(?:^|\s)\/[^\s]*$/.test(editor?.textContent || "");
    const syncComposerMenuMarkers = () => {
      const hasAttach = Array.from(document.querySelectorAll(ADD_CONTEXT_SEL)).some(isVisibleMenuNode);
      const activeEditor = document.activeElement?.closest?.(MENU_EDITOR_SEL);
      if (isSlashQuery(activeEditor)) slashOwner = activeEditor;
      if (!isVisibleMenuNode(slashOwner) || !isSlashQuery(slashOwner)) slashOwner = null;
      const panels = [...document.querySelectorAll(MENU_PANEL_SEL)].filter(isVisibleMenuNode);
      for (const panel of panels) {
        const attachSection = panel.querySelector('[data-mention-section-id="context-actions"], [data-mention-section-id="chatgpt-primary"], [data-mention-section-id*="attach"], [data-mention-section-id*="upload"]');
        const commandSection = panel.querySelector('[data-mention-list-scroll-area][role="listbox"] [data-mention-section-id="commands"], [data-mention-section-id="commands"], [data-mention-section-id="skills"]');
        const zone = commandSection || (!attachSection && !hasAttach && slashOwner)
          ? "slash"
          : (hasAttach || attachSection || panels.length >= 1) ? "attach" : null;
        const current = panel.getAttribute("data-dream-lg-menu");
        if (zone === current) continue;
        if (zone) panel.setAttribute("data-dream-lg-menu", zone);
        else panel.removeAttribute("data-dream-lg-menu");
        menuTargetsDirty = true;
      }
      for (const panel of document.querySelectorAll('[data-dream-lg-menu]:not([data-dream-lg-menu-preview])')) {
        if (panels.includes(panel)) continue;
        panel.removeAttribute("data-dream-lg-menu");
        menuTargetsDirty = true;
      }
    };
    const isPaintedBg = (bg) => {
      if (!bg || bg === "transparent" || bg === "rgba(0, 0, 0, 0)") return false;
      const mAlpha = bg.match(/\/\s*([\d.]+)\s*\)$|,\s*([\d.]+)\s*\)$/);
      if (mAlpha) {
        const a = Number(mAlpha[1] ?? mAlpha[2]);
        if (Number.isFinite(a) && a <= 0.03) return false;
      }
      return true;
    };
    const isCodexAppMode = () => {
      const btn = document.querySelector('aside.app-shell-left-panel button[aria-label*="切换模式"], aside.app-shell-left-panel button[aria-label*="Switch mode" i]');
      if (btn) return /codex/i.test(btn.getAttribute("aria-label") || btn.textContent || "");
      return Boolean(document.querySelector('[data-composer-rail][data-composer-rail-placement="above"]'));
    };
    const syncSurfaceMarkers = () => {
      const inCodexMode = isCodexAppMode();
      const desiredZones = new Map();

      for (const rootEl of document.querySelectorAll('[class*="ComposerLayoutRoot"][data-composer-utility-bar-variant="home"], [data-dream-lg-surface="work-composer"]')) {
        const isWork = isWorkComposerNode(rootEl);
        const hasWork = rootEl.getAttribute("data-dream-lg-surface") === "work-composer";
        if (isWork && !hasWork) {
          rootEl.setAttribute("data-dream-lg-surface", "work-composer");
          restoreComposerBorders(rootEl);
        } else if (!isWork && hasWork) {
          rootEl.removeAttribute("data-dream-lg-surface");
        }
      }

      for (const composer of document.querySelectorAll(COMPOSER_SEL)) {
        const outer = !composer.parentElement?.closest(COMPOSER_SEL) && !composer.closest(ACTIVE_PAGE_OFF);
        composer.toggleAttribute("data-dream-lg-composer", outer);
        if (!outer) {
          composer.removeAttribute("data-dream-lg-composer-static");
          composer.removeAttribute("data-dream-lg-composer-card");
          continue;
        }
        const style = getComputedStyle(composer);
        if (style.position === "static") composer.setAttribute("data-dream-lg-composer-static", "");
        const body = composer.querySelector('[data-composer-body]') || composer;
        const isWork = isWorkComposerNode(composer);
        if (isWork) {
          composer.setAttribute("data-dream-lg-surface", "work-composer");
          composer.removeAttribute("data-dream-lg-composer-card");
          desiredZones.set(body, "composerWork");
          const respRail = composer.querySelector('[data-composer-rail][data-composer-rail-placement="responsive"] [data-composer-utility-rail], [class*="ResponsiveHomeUtilityBar"] [data-composer-utility-rail]');
          if (respRail) desiredZones.set(respRail, "workRail");
        } else {
          const aboveRailWrap = composer.parentElement?.querySelector('[data-composer-rail][data-composer-rail-placement="above"]')
            || composer.parentElement?.parentElement?.querySelector('[data-composer-rail][data-composer-rail-placement="above"]');
          const isCodex = Boolean(aboveRailWrap) || inCodexMode;
          const zone = isCodex ? "composerCodex" : "composerChat";
          composer.setAttribute("data-dream-lg-composer-card", isCodex ? "codex" : "chat");
          // Unify Chat & Work on the SAME inner [data-composer-body] so ComposerLayoutRoot NEVER mutates borders/backdrop
          // mid-FLIP during Chat<->Work switching (completely eliminates random workRail separation!).
          desiredZones.set(isCodex ? composer : body, zone);
        }
      }

      // Directly tag Codex top utility rail ("此计算机 / 选择项目") regardless of wrapper nesting depth
      for (const aboveItem of document.querySelectorAll('[data-composer-utility-rail][data-composer-rail-placement="above"], [data-composer-rail][data-composer-rail-placement="above"] [data-composer-utility-rail]')) {
        if (aboveItem.closest(ACTIVE_PAGE_OFF)) continue;
        const ar = aboveItem.getBoundingClientRect();
        if (ar.height >= 20 && ar.width >= 120) {
          desiredZones.set(aboveItem, "codexRail");
        }
      }

      // Precisely tag bottom-left sidebar dock popovers ("用量 / 额度" & "头像 / 个人资料菜单") as dedicated baseline-crystal `sidebarPop` zone
      for (const pop of document.querySelectorAll('[data-radix-menu-content], [popover]:popover-open:not([role="tooltip"]):not([popover="hint"]):not([data-dream-lg-sidebar-preview])')) {
        if (pop.closest("#codex-dream-skin-plugin-host")) continue;
        const lblId = pop.getAttribute("aria-labelledby");
        const trigger = lblId ? document.getElementById(lblId) : null;
        let isBottomLeftPop = false;
        if (trigger && trigger.closest("aside.app-shell-left-panel")) {
          const tr = trigger.getBoundingClientRect();
          if (tr.height > 0 && tr.top > window.innerHeight * 0.55 && tr.left < 360) isBottomLeftPop = true;
        }
        if (!isBottomLeftPop) {
          const pr = pop.getBoundingClientRect();
          const side = pop.getAttribute("data-side");
          const align = pop.getAttribute("data-align");
          if (pr.width > 120 && pr.left < 360 && pr.bottom > window.innerHeight * 0.60 && ((side === "right" && align === "end") || (side === "top" && pr.left < 180))) {
            isBottomLeftPop = true;
          }
        }
        if (isBottomLeftPop) desiredZones.set(pop, "sidebarPop");
      }

      // Apply zone markers cleanly without thrashing
      for (const el of document.querySelectorAll("[data-dream-lg-zone]")) {
        const want = desiredZones.get(el);
        if (!want) el.removeAttribute("data-dream-lg-zone");
        else if (el.getAttribute("data-dream-lg-zone") !== want) el.setAttribute("data-dream-lg-zone", want);
        desiredZones.delete(el);
      }
      for (const [el, want] of desiredZones) {
        el.setAttribute("data-dream-lg-zone", want);
      }

      for (const rail of document.querySelectorAll('[data-composer-rail], [class*="rail-"][class*="attached-"]')) {
        if (rail.closest(COMPOSER_SEL)) continue;
        const host = rail.parentElement;
        if (host && host.querySelector('[class*="ComposerLayoutRoot"]')) {
          if (host.getAttribute("data-dream-lg-surface") !== "rail-host") {
            host.setAttribute("data-dream-lg-surface", "rail-host");
          }
        }
      }
      for (const cRoot of document.querySelectorAll('[data-codex-composer-root]')) {
        const tray = cRoot.parentElement;
        if (!tray) continue;
        if (tray.parentElement?.querySelector(".thread-scroll-container") || tray.closest("main")?.querySelector(".thread-scroll-container")) {
          if (tray.getAttribute("data-dream-lg-surface") !== "thread-tray") {
            tray.setAttribute("data-dream-lg-surface", "thread-tray");
          }
        }
      }
      for (const rail of document.querySelectorAll('[data-composer-rail]')) {
        const goalItem = rail.querySelector(`[data-composer-rail-item="present"]:has(${GOAL_BUTTON_SEL})`);
        rail.toggleAttribute("data-dream-lg-goal-rail", Boolean(goalItem));
        for (const item of rail.querySelectorAll("[data-dream-lg-goal-item]")) {
          if (item !== goalItem) item.removeAttribute("data-dream-lg-goal-item");
        }
        goalItem?.setAttribute("data-dream-lg-goal-item", "");
      }
      for (const h of document.querySelectorAll('.group\\/turn-diff-header')) {
        const card = h.parentElement;
        if (card && card.getAttribute("data-dream-lg-surface") !== "turn-diff") {
          card.setAttribute("data-dream-lg-surface", "turn-diff");
          syncBubbleNodes(card);
        }
      }

      // Unified Switcher tracks (Chat|Work, DIL SegmentedControl, Library Category Tabs)
      const desiredSwitchers = new Set();
      for (const tr of document.querySelectorAll('[role="group"] > span[class*="mode-toggle-track"]')) {
        if (!tr.closest(ACTIVE_PAGE_OFF)) desiredSwitchers.add(tr);
      }
      for (const sc of document.querySelectorAll('[data-d-component="segmented-control"] [role="radiogroup"]')) {
        if (!sc.closest(ACTIVE_PAGE_OFF)) desiredSwitchers.add(sc);
      }
      for (const tl of document.querySelectorAll('[role="tablist"]:not([aria-orientation="vertical"])')) {
        if (tl.closest("#codex-dream-skin-plugin-host") || tl.closest(ACTIVE_PAGE_OFF) || tl.closest("[data-settings-panel]")) continue;
        const r = tl.getBoundingClientRect();
        if (r.width >= 60 && r.height >= 20 && r.height <= 64) desiredSwitchers.add(tl);
      }
      for (const prev of document.querySelectorAll('[data-dream-lg-switcher]')) {
        if (!desiredSwitchers.has(prev)) prev.removeAttribute("data-dream-lg-switcher");
      }
      for (const el of desiredSwitchers) {
        if (el.getAttribute("data-dream-lg-switcher") !== "track") el.setAttribute("data-dream-lg-switcher", "track");
      }

      // Protect vertical radio groups (e.g. Agent Quiz 4-choice lists) from pill oval styling
      for (const rg of document.querySelectorAll('[role="radiogroup"]')) {
        if (rg.closest("#codex-dream-skin-plugin-host") || rg.closest(ACTIVE_PAGE_OFF)) continue;
        const isSegPill = Boolean(
          rg.closest('[data-d-component="segmented-control"]') ||
          rg.hasAttribute("data-pill") ||
          rg.getAttribute("aria-orientation") === "horizontal"
        );
        if (isSegPill) {
          rg.removeAttribute("data-dream-lg-radiogroup");
          continue;
        }
        const r = rg.getBoundingClientRect();
        const opts = [...rg.querySelectorAll('[role="radio"], label')];
        const stackedVert = opts.length >= 2 && Math.abs(opts[1].getBoundingClientRect().top - opts[0].getBoundingClientRect().top) > 12;
        if (r.height > 64 || stackedVert) {
          if (rg.getAttribute("data-dream-lg-radiogroup") !== "vertical") rg.setAttribute("data-dream-lg-radiogroup", "vertical");
          rg.removeAttribute("data-dream-lg-seg");
        } else {
          rg.removeAttribute("data-dream-lg-radiogroup");
        }
      }

      // Agent Interactive DIL Cards (Quiz, Checklist & Flowchart outer + nested cards)
      for (const dil of document.querySelectorAll("[data-dil-response]")) {
        if (dil.closest(ACTIVE_PAGE_OFF)) continue;
        for (const box of dil.querySelectorAll('[data-d-component="box"], [data-d-component="card"]')) {
          if (box.hasAttribute("data-d-clip") && box.hasAttribute("data-d-has-height")) continue;
          const r = box.getBoundingClientRect();
          if (r.height < 28 || r.width < 60) continue;
          if (box.hasAttribute("data-d-has-border") || box.getAttribute("data-d-component") === "card") {
            const isNested = Boolean(box.parentElement?.closest('[data-d-component="box"][data-d-has-border], [data-d-component="card"]'));
            const kind = isNested ? "inner" : "outer";
            if (box.getAttribute("data-dream-lg-dil-card") !== kind) box.setAttribute("data-dream-lg-dil-card", kind);
            continue;
          }
          if (box.hasAttribute("data-dream-lg-dil-card")) continue;
          const bg = getComputedStyle(box).backgroundColor;
          if (isPaintedBg(bg)) {
            box.setAttribute("data-dream-lg-dil-card", "inner");
          }
        }
      }

      // Library (资料空间) glass preview stages & solid Create button
      for (const card of document.querySelectorAll("[data-library-card]")) {
        if (card.closest(ACTIVE_PAGE_OFF)) continue;
        if (card.getAttribute("data-dream-lg-lib-card") !== "card") card.setAttribute("data-dream-lg-lib-card", "card");
        const stage = card.querySelector("[data-space-preview-stage]");
        if (stage && stage.getAttribute("data-dream-lg-lib-card") !== "stage") {
          stage.setAttribute("data-dream-lg-lib-card", "stage");
        }
      }
      const libCard0 = document.querySelector("[data-library-card]");
      const libRoot = libCard0?.closest('[data-app-shell-active-page="true"]') ||
        libCard0?.closest("main") ||
        document.querySelector('[role="tablist"][aria-label="工件类型"]')?.closest('[data-app-shell-active-page="true"], main');
      if (libRoot && !libRoot.closest(ACTIVE_PAGE_OFF)) {
        for (const btn of libRoot.querySelectorAll("button")) {
          if (btn.closest("[data-library-card]") || btn.hasAttribute("data-dream-lg-lib-create")) continue;
          const txt = (btn.textContent || "").trim();
          if (/^(创建|Create)(\s|$)/i.test(txt)) {
            btn.setAttribute("data-dream-lg-lib-create", "1");
          }
        }
      }

      // Sibling pages (定时任务 / 插件 / 探索 / 代码审查 / 站点): adapt opaque white cards
      for (const mainEl of document.querySelectorAll('main:not([data-app-shell-active-page="false"])')) {
        if (mainEl.closest(ACTIVE_PAGE_OFF) || mainEl.querySelector(".thread-scroll-container, .messaging-root") || mainEl.matches(".thread-pane") || mainEl.querySelector("[data-settings-panel]")) continue;
        for (const el of mainEl.querySelectorAll('div[class*="rounded-2xl"], div[class*="rounded-xl"], article[class*="rounded-"]')) {
          if (el.hasAttribute("data-dream-lg-page-card") || el.closest("[data-dream-lg-composer], [data-library-card], [data-dil-response], [data-dream-lg-page-card], [role='menu'], [role='dialog']")) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 150 || r.height < 64 || r.width > window.innerWidth * 0.92) continue;
          const bg = getComputedStyle(el).backgroundColor;
          if (isPaintedBg(bg) && !/^rgba?\(\s*0\s*,\s*0\s*,\s*0/.test(bg)) {
            el.setAttribute("data-dream-lg-page-card", "1");
          }
        }
      }
    };

    const syncSvgLenses = (measure = true) => {
      if (disposed) return;

      for (const sf of SHARED_FILTERS) {
        const entry = sharedFilterNodes.get(sf.name);
        const zp = resolveLgZone(sf.zone);
        const mult = Math.max(0, zp.refract / 100);
        const enabled = mult > 0;
        const bezEff = Math.max(4, Math.round((sf.bez * zp.bevelWidth) / 100));
        const qStr = Math.max(10, Math.min(200, Math.round(zp.strength / 10) * 10));
        const mapKey = `${sf.w}x${sf.h}:r${sf.r}:b${bezEff}:s${qStr}`;
        if (enabled && entry.lastMapKey !== mapKey) {
          const url = buildSnellMapDataUrl(sf.w, sf.h, sf.r, bezEff, qStr);
          if (url) {
            setFilterImageHref(entry, url);
            entry.lastMapKey = mapKey;
          }
        }
        if (enabled) {
          const cap = monotonicLensCap(bezEff, sf.h, qStr, 0.68);
          const scaleNum = Number(liveLensScale(sf.baseScale, cap, mult));
          setFilterOptics(entry, scaleNum, zp.dispersion);
        }
        const varVal = enabled ? `url("#${sf.filterId}")` : "blur(0px)";
        if (entry.lastVar !== varVal) {
          root.style.setProperty(sf.cssVar, varVal);
          entry.lastVar = varVal;
        }
      }

      for (const slot of LENS_SLOTS) {
        const entry = slotNodes.get(slot.name);
        const updateMenu = menuTargetsDirty && (slot.zone === "slash" || slot.zone === "attach");
        if (measure || updateMenu) entry.targets = pickOutermostVisibleList(slot);
        const targets = entry.targets;
        const zp = resolveLgZone(slot.zone);
        const mult = Math.max(0, zp.refract / 100);
        const enabled = mult > 0;
        const nextSet = new Set(targets.map((t) => t.el));
        for (const prevEl of entry.activeEls) {
          if (!nextSet.has(prevEl)) {
            prevEl.removeAttribute("data-dream-lg-filter");
            prevEl.style.removeProperty(slot.cssVar);
          }
        }
        entry.activeEls = nextSet;
        if (targets.length === 0) continue;

        if (!enabled) {
          for (const { el } of targets) {
            el.setAttribute("data-dream-lg-filter", "off");
            el.style.setProperty(slot.cssVar, "blur(0px)");
          }
          continue;
        }

        const primary = targets[0];
        const qw = Math.max(32, Math.round(primary.r.width / 16) * 16);
        const qh = Math.max(24, Math.round(primary.r.height / 16) * 16);
        const qr = Math.max(4, Math.round(getRadiusPx(primary.el, slot.defaultR) / 4) * 4);
        const qbBase = slot.bezelFn(qw, qh);
        const qb = Math.max(4, Math.round((qbBase * zp.bevelWidth) / 100 / 2) * 2);
        const qStr = Math.max(10, Math.min(200, Math.round(zp.strength / 10) * 10));
        const gKey = `${qw}x${qh}:r${qr}:b${qb}:s${qStr}`;
        if (entry.lastKey !== gKey) {
          const url = buildSnellMapDataUrl(qw, qh, qr, qb, qStr);
          if (url) {
            setFilterImageHref(entry, url);
            entry.lastKey = gKey;
          }
        }
        const monoCap = monotonicLensCap(qb, qh, qStr, slot.maxHeightRatio || 0.34);
        const scaleNum = Number(liveLensScale(slot.baseScale, monoCap, mult));
        setFilterOptics(entry, scaleNum, zp.dispersion);
        const filterVal = `url(#${slot.filterId})`;
        for (const { el } of targets) {
          if (el.getAttribute("data-dream-lg-filter") !== "lens") el.setAttribute("data-dream-lg-filter", "lens");
          if (el.style.getPropertyValue(slot.cssVar) !== filterVal) el.style.setProperty(slot.cssVar, filterVal);
        }
      }
      syncDockedRailClipPaths();
      menuTargetsDirty = false;
    };

    // Exact circular-arc complement clip-path for flush-docked workRail & codexRail:
    // Hugs composerWork/composerCodex rounded corners to 0.00px — ZERO left/right triangular gap & ZERO double-overlap bleed!
    const syncDockedRailClipPaths = () => {
      const pad = 36;
      for (const rail of document.querySelectorAll('[data-dream-lg-zone="workRail"]')) {
        if (rail.closest(ACTIVE_PAGE_OFF)) continue;
        const main = rail.closest("[data-dream-lg-composer]")?.querySelector('[data-dream-lg-zone="composerWork"]')
          || rail.closest('[data-dream-lg-surface="rail-host"]')?.querySelector('[data-dream-lg-zone="composerWork"]');
        if (!main) continue;
        const mr = main.getBoundingClientRect();
        const rr = rail.getBoundingClientRect();
        if (mr.width < 40 || rr.width < 40 || rr.height < 12) continue;
        const csM = getComputedStyle(main);
        const rBL = parseFloat(csM.borderBottomLeftRadius) || 26;
        const rBR = parseFloat(csM.borderBottomRightRadius) || rBL;
        const insetL = Math.max(0, rr.left - mr.left);
        const insetR = Math.max(0, mr.right - rr.right);
        // Clamp overlap so mid-FLIP transient frames can NEVER over-clip below the real docked seam (~9px)
        const overlap = Math.min(12, Math.max(0, mr.bottom - rr.top));
        const axL = Math.max(0, rBL - insetL);
        const axR = Math.max(0, rBR - insetR);
        const sagL = axL > 0 ? rBL - Math.sqrt(Math.max(0, rBL * rBL - axL * axL)) : 0;
        const sagR = axR > 0 ? rBR - Math.sqrt(Math.max(0, rBR * rBR - axR * axR)) : 0;
        const yMid = Math.max(0, overlap);
        const yL = Math.max(0, overlap - sagL);
        const yR = Math.max(0, overlap - sagR);
        const W = rr.width;
        const H = rr.height;
        const d = `M ${-pad} ${yL.toFixed(2)} L 0 ${yL.toFixed(2)} ` +
          (axL > 0.5 ? `A ${rBL.toFixed(2)} ${rBL.toFixed(2)} 0 0 0 ${axL.toFixed(2)} ${yMid.toFixed(2)} ` : `L 0 ${yMid.toFixed(2)} `) +
          `L ${(W - axR).toFixed(2)} ${yMid.toFixed(2)} ` +
          (axR > 0.5 ? `A ${rBR.toFixed(2)} ${rBR.toFixed(2)} 0 0 0 ${W.toFixed(2)} ${yR.toFixed(2)} ` : `L ${W.toFixed(2)} ${yR.toFixed(2)} `) +
          `L ${(W + pad).toFixed(2)} ${yR.toFixed(2)} L ${(W + pad).toFixed(2)} ${(H + pad).toFixed(2)} L ${-pad} ${(H + pad).toFixed(2)} Z`;
        const val = `path("${d}")`;
        if (rail.dataset.dsDockClip !== val) {
          rail.dataset.dsDockClip = val;
          rail.style.setProperty("--ds-rail-dock-clip", val);
        }
      }
      for (const rail of document.querySelectorAll('[data-dream-lg-zone="codexRail"]')) {
        if (rail.closest(ACTIVE_PAGE_OFF)) continue;
        const host = rail.closest('[data-dream-lg-surface="rail-host"], [data-codex-composer-root]') || rail.parentElement?.parentElement;
        const main = host?.querySelector('[data-dream-lg-zone="composerCodex"]') || document.querySelector('[data-dream-lg-zone="composerCodex"]');
        if (!main) continue;
        const mr = main.getBoundingClientRect();
        const rr = rail.getBoundingClientRect();
        if (mr.width < 40 || rr.width < 40 || rr.height < 12) continue;
        const csM = getComputedStyle(main);
        const rTL = parseFloat(csM.borderTopLeftRadius) || 26;
        const rTR = parseFloat(csM.borderTopRightRadius) || rTL;
        const insetL = Math.max(0, rr.left - mr.left);
        const insetR = Math.max(0, mr.right - rr.right);
        const overlap = Math.max(0, rr.bottom - mr.top);
        const axL = Math.max(0, rTL - insetL);
        const axR = Math.max(0, rTR - insetR);
        const sagL = axL > 0 ? rTL - Math.sqrt(Math.max(0, rTL * rTL - axL * axL)) : 0;
        const sagR = axR > 0 ? rTR - Math.sqrt(Math.max(0, rTR * rTR - axR * axR)) : 0;
        const W = rr.width;
        const H = rr.height;
        const yMid = Math.min(H, H - overlap);
        const yL = Math.min(H, H - overlap + sagL);
        const yR = Math.min(H, H - overlap + sagR);
        const d = `M ${-pad} ${-pad} L ${(W + pad).toFixed(2)} ${-pad} L ${(W + pad).toFixed(2)} ${yR.toFixed(2)} L ${W.toFixed(2)} ${yR.toFixed(2)} ` +
          (axR > 0.5 ? `A ${rTR.toFixed(2)} ${rTR.toFixed(2)} 0 0 0 ${(W - axR).toFixed(2)} ${yMid.toFixed(2)} ` : `L ${W.toFixed(2)} ${yMid.toFixed(2)} `) +
          `L ${axL.toFixed(2)} ${yMid.toFixed(2)} ` +
          (axL > 0.5 ? `A ${rTL.toFixed(2)} ${rTL.toFixed(2)} 0 0 0 0 ${yL.toFixed(2)} ` : `L 0 ${yL.toFixed(2)} `) +
          `L ${-pad} ${yL.toFixed(2)} Z`;
        const val = `path("${d}")`;
        if (rail.dataset.dsDockClip !== val) {
          rail.dataset.dsDockClip = val;
          rail.style.setProperty("--ds-rail-dock-clip", val);
        }
      }
    };

    const visibleBubbles = new Set();
    const watchedBubbles = new Set();
    const bubbleLenses = new Map();
    const messageGeometry = new WeakMap();
    let bubbleLensSequence = 0;
    let bubbleRaf = 0;
    let messageRefractionState = "";
    const getMessageOptics = () => {
      const b = resolveLgZone("bubble");
      const w = resolveLgZone("writing");
      return {
        bubble: { mult: Math.max(0, b.refract / 100), disp: b.dispersion, str: Math.round(b.strength / 10) * 10, bw: Math.round(b.bevelWidth / 10) * 10 },
        writing: { mult: Math.max(0, w.refract / 100), disp: w.dispersion, str: Math.round(w.strength / 10) * 10, bw: Math.round(w.bevelWidth / 10) * 10 },
      };
    };
    const releaseBubbleLens = (el) => {
      el.style.removeProperty("--ds-lg-lens-bubble");
      el.style.removeProperty("--ds-lg-lens-writing");
      el.removeAttribute("data-dream-lg-bubble-lens");
    };
    const syncBubbleLenses = () => {
      bubbleRaf = 0;
      const optics = getMessageOptics();
      const activeKeys = new Set();
      const pending = [];
      if (!bubbleIntersection) {
        const vh = window.innerHeight || 900;
        visibleBubbles.clear();
        for (const el of watchedBubbles) {
          if (!el.isConnected || el.closest(ACTIVE_PAGE_OFF)) continue;
          const rect = el.getBoundingClientRect();
          if (rect.width >= 24 && rect.height >= 18 && rect.bottom > -256 && rect.top < vh + 256) {
            visibleBubbles.add(el);
            resizeObs?.observe(el);
          } else {
            resizeObs?.unobserve(el);
            messageGeometry.delete(el);
            releaseBubbleLens(el);
          }
        }
      }
      for (const el of visibleBubbles) {
        const zone = el.hasAttribute("data-dream-lg-output-card") ? "writing" : "bubble";
        const zOpt = optics[zone];
        if (!el.isConnected || el.parentElement?.closest(MESSAGE_LENS_SEL) || el.closest(ACTIVE_PAGE_OFF) || zOpt.mult <= 0) {
          releaseBubbleLens(el);
          continue;
        }
        let geometry = messageGeometry.get(el);
        if (!geometry) {
          const rect = el.getBoundingClientRect();
          if (rect.width < 24 || rect.height < 18) continue;
          const w = Math.max(32, Math.round(rect.width / 16) * 16);
          const h = Math.max(24, Math.round(rect.height / 16) * 16);
          const radius = Math.max(4, Math.round(getRadiusPx(el, 20) / 4) * 4);
          const bezelBase = Math.max(12, Math.min(22, Math.round(Math.min(w, h) * 0.24)));
          geometry = { w, h, radius, bezelBase };
          messageGeometry.set(el, geometry);
        }
        const bezel = Math.max(4, Math.round((geometry.bezelBase * zOpt.bw) / 100));
        const key = `${zone}/${geometry.w}/${geometry.h}/${geometry.radius}/${bezel}/${zOpt.str}`;
        activeKeys.add(key);
        pending.push({ el, ...geometry, bezel, key, zOpt, zone });
      }
      for (const { el, w, h, radius, bezel, key, zOpt, zone } of pending) {
        let lens = bubbleLenses.get(key);
        if (!lens) {
          const id = `ds-lg-bubble-${++bubbleLensSequence}`;
          lens = { id, ...createDisplacementFilter(id, 32 * zOpt.mult) };
          if (!setMessageLensMap(lens, w, h, radius, bezel, zOpt.str)) {
            lens.filter.remove();
            continue;
          }
          bubbleLenses.set(key, lens);
        }
        const scaleNum = Number(liveLensScale(32, monotonicLensCap(bezel, h, zOpt.str, 0.68), zOpt.mult));
        setFilterOptics(lens, scaleNum, zOpt.disp);
        const value = `url("#${lens.id}")`;
        const cssVar = `--ds-lg-lens-${zone}`;
        if (el.style.getPropertyValue(cssVar) !== value) {
          el.style.setProperty(cssVar, value);
          el.setAttribute("data-dream-lg-bubble-lens", "");
        }
      }
      for (const [key, lens] of bubbleLenses) {
        if (activeKeys.has(key)) continue;
        lens.filter.remove();
        bubbleLenses.delete(key);
      }
      messageRefractionState = JSON.stringify(optics);
    };
    const queueBubbleLenses = () => {
      if (!disposed && !bubbleRaf) bubbleRaf = requestAnimationFrame(syncBubbleLenses);
    };
    const bubbleIntersection = typeof IntersectionObserver === "function" ? new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
          visibleBubbles.add(target);
          resizeObs?.observe(target);
        } else {
          visibleBubbles.delete(target);
          messageGeometry.delete(target);
          resizeObs?.unobserve(target);
          releaseBubbleLens(target);
        }
      }
      queueBubbleLenses();
    }, { rootMargin: "256px" }) : null;
    const syncBubbleNodes = (scope = document) => {
      const nodes = scope.matches?.(MESSAGE_LENS_SEL) ? [scope] : scope.querySelectorAll?.(MESSAGE_LENS_SEL) || [];
      for (const node of nodes) {
        if (watchedBubbles.has(node) || node.parentElement?.closest(MESSAGE_LENS_SEL)) continue;
        watchedBubbles.add(node);
        if (node.matches(OUTPUT_SURFACE_SEL)) node.setAttribute("data-dream-lg-output-card", "");
        else node.setAttribute("data-dream-lg-user-bubble", "1");
        if (bubbleIntersection) bubbleIntersection.observe(node);
      }
      if (!bubbleIntersection) queueBubbleLenses();
    };
    const pruneBubbleNodes = () => {
      for (const node of watchedBubbles) {
        if (node.isConnected) continue;
        bubbleIntersection?.unobserve(node);
        resizeObs?.unobserve(node);
        watchedBubbles.delete(node);
        visibleBubbles.delete(node);
      }
    };

    // === Tier 2: WebGL2 Static Optical Glass Tile Engine (Ported from Antigravity — Sidebar Bright Crystal Window) ===
    // Bakes the sidebar once per resize/param change into a PNG blob (0.00ms/frame runtime, true 3-channel RGB dispersion,
    // edge-sharp/center-silky mipmap LOD, white-neutral protection, and raw un-veiled brightness vs dark ambient veil!).
    const gpuAllBlobUrls = new Set();
    const gpuActiveTiles = new Map();
    const gpuTileQueue = [];
    let gpuTileRaf = 0;
    const toUnitRgb = (csv, fb) => {
      const parts = String(csv || "").split(",").map(Number);
      return (parts.length >= 3 && parts.every(Number.isFinite))
        ? [parts[0] / 255, parts[1] / 255, parts[2] / 255]
        : fb;
    };
    const gpuAccentUnit = toUnitRgb(accentRgb, [0.39, 0.45, 0.70]);
    const gpuAccentAltUnit = toUnitRgb(accentAltRgb, [0.55, 0.62, 0.85]);
    const gpuCanvas = document.createElement("canvas");
    const gl = gpuCanvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
    let gpuProgram = null;
    let gpuLocs = null;
    let gpuArtTex = null;
    let gpuArtBuf = null;
    let gpuArtW = 1920;
    let gpuArtH = 1080;
    let gpuArtReady = false;

    const GPU_VERT = `#version 300 es
in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

    const GPU_FRAG = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uArt;
uniform vec2 uArtRes;
uniform vec2 uArtFocus;
uniform vec2 uViewport;
uniform vec4 uRect;
uniform float uRadius;
uniform float uBezel;
uniform float uScale;
uniform float uBlurLod;
uniform vec3 uAccent;
uniform vec3 uAccentAlt;
uniform float uIsDark;
uniform float uTintAlpha;
uniform float uRimMul;
uniform float uDispMix;
uniform vec2 uLightDir;
uniform float uSmoked;

vec2 vpToArtUV(vec2 vpUV) {
  vec2 vpPx = vpUV * uViewport;
  float artAR = uArtRes.x / max(1.0, uArtRes.y);
  float vpAR = uViewport.x / max(1.0, uViewport.y);
  vec2 coverSize = vpAR > artAR ? vec2(uViewport.x, uViewport.x / artAR) : vec2(uViewport.y * artAR, uViewport.y);
  vec2 overflow = coverSize - uViewport;
  vec2 artTopLeft = -overflow * uArtFocus;
  vec2 uv = (vpPx - artTopLeft) / coverSize;
  return clamp(vec2(uv.x, 1.0 - uv.y), vec2(0.002), vec2(0.998));
}
float rrSdf(vec2 p, vec2 halfExt, float r) {
  vec2 q = abs(p) - (halfExt - vec2(r));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec2 rrNormal(vec2 p, vec2 halfExt, float r) {
  vec2 q = abs(p) - (halfExt - vec2(r));
  vec2 sp = vec2(p.x >= 0.0 ? 1.0 : -1.0, p.y >= 0.0 ? 1.0 : -1.0);
  if (q.x > 0.0 && q.y > 0.0) return normalize(q) * sp;
  if (q.x > q.y) return vec2(sp.x, 0.0);
  return vec2(0.0, sp.y);
}
vec3 sampleBlurred(vec2 vpUV, float lod) {
  vec2 auv = vpToArtUV(vpUV);
  if (lod <= 0.05) return textureLod(uArt, auv, 0.0).rgb;
  vec2 o = (1.15 / uViewport) * max(1.0, lod * 1.35);
  vec3 c = textureLod(uArt, auv, lod).rgb * 0.40;
  c += textureLod(uArt, auv + vec2(o.x, 0.0), lod).rgb * 0.15;
  c += textureLod(uArt, auv - vec2(o.x, 0.0), lod).rgb * 0.15;
  c += textureLod(uArt, auv + vec2(0.0, o.y), lod).rgb * 0.15;
  c += textureLod(uArt, auv - vec2(0.0, o.y), lod).rgb * 0.15;
  return c;
}
void main() {
  vec2 size = uRect.zw;
  vec2 localPx = vec2(vUV.x, 1.0 - vUV.y) * size;
  vec2 halfExt = size * 0.5;
  float r = min(uRadius, min(halfExt.x, halfExt.y));
  vec2 p = localPx - halfExt;
  float sdf = rrSdf(p, halfExt, r);
  if (sdf > 0.75) { outColor = vec4(0.0); return; }
  float d = max(0.0, -sdf);
  float bez = min(uBezel, min(halfExt.x, halfExt.y));
  vec2 n = rrNormal(p, halfExt, r);
  float t = clamp(d / max(1.0, bez), 0.0, 1.0);
  float dome = pow(1.0 - t, 1.65);
  float dispPx = -dome * (0.36 + 0.64 * smoothstep(0.0, 0.14, t)) * uScale;
  vec2 dispUV = n * dispPx / max(vec2(1.0), uViewport);
  vec2 vpUV = (uRect.xy + localPx) / uViewport;
  float edge = 1.0 - smoothstep(0.0, bez * 0.78, d);
  vec3 refr = sampleBlurred(clamp(vpUV + dispUV * 0.55, vec2(0.001), vec2(0.999)), mix(uBlurLod, uBlurLod * 0.42, edge));
  float cShift = max(0.0004, min(0.0036, abs(dispPx) * 0.13 / max(uViewport.x, 1.0))) * edge;
  vec3 crR = sampleBlurred(clamp(vpUV + dispUV * 0.55 + n * cShift, vec2(0.001), vec2(0.999)), uBlurLod * 0.45);
  vec3 crB = sampleBlurred(clamp(vpUV + dispUV * 0.55 - n * cShift, vec2(0.001), vec2(0.999)), uBlurLod * 0.45);
  vec3 refrChroma = vec3(crR.r, refr.g, crB.b);
  float luma = dot(refr, vec3(0.2126, 0.7152, 0.0722));
  float maxC = max(refr.r, max(refr.g, refr.b));
  float minC = min(refr.r, min(refr.g, refr.b));
  float whiteNeutral = smoothstep(0.76, 0.94, luma) * (1.0 - smoothstep(0.04, 0.16, maxC - minC));
  vec3 glass = mix(refr, refrChroma, uDispMix * (1.0 - 0.65 * whiteNeutral));
  float topGlow = clamp(1.0 - localPx.y / max(1.0, size.y), 0.0, 1.0);

  if (uSmoked > 0.5) {
    vec3 smokedLight = mix(vec3(0.55, 0.59, 0.67), vec3(0.76, 0.79, 0.85), topGlow);
    vec3 smokedDark = vec3(0.07, 0.09, 0.14);
    float sAlpha = clamp((uIsDark > 0.5 ? 0.38 : 0.30) + uTintAlpha * 0.55, 0.26, 0.76);
    glass = mix(glass, mix(smokedLight, smokedDark, uIsDark), sAlpha);
  } else if (uIsDark > 0.5) {
    // Luminous Bright Crystal Window ("亮窗口") sampling raw un-veiled wallpaper vs veiled main scene
    float liftFactor = clamp(1.0 - uTintAlpha * 2.2, 0.0, 1.0);
    vec3 lifted = clamp(glass * (1.02 + 0.025 * topGlow) + vec3(0.018) * (0.45 + 0.55 * topGlow) * (1.0 - 0.72 * whiteNeutral), 0.0, 1.0);
    glass = mix(glass, lifted, liftFactor);
    vec3 darkTint = mix(vec3(0.06, 0.08, 0.13), uAccent * 0.28, 0.26);
    float tAlpha = clamp((uTintAlpha + 0.035) * (1.0 - 0.35 * whiteNeutral), 0.03, 0.58);
    glass = mix(glass, darkTint, tAlpha);
  } else {
    vec3 lightTint = mix(uAccent * 0.16 + vec3(0.84), vec3(0.99, 0.995, 1.0), 0.76 + 0.24 * whiteNeutral);
    float tAlpha = clamp(uTintAlpha * (1.0 - 0.45 * whiteNeutral), 0.012, 0.52);
    glass = mix(glass, lightTint, tAlpha);
  }

  float rimBand = 1.0 - smoothstep(0.0, 2.2, abs(d - 1.2));
  float diagHighlight = clamp(dot(-n, uLightDir) * 0.5 + 0.5, 0.0, 1.0);
  vec3 rimTone = mix(vec3(1.0), uAccentAlt * 0.28 + vec3(0.72), 0.16 * (1.0 - whiteNeutral));
  glass += rimTone * (0.34 * rimBand * (0.45 + 0.55 * diagHighlight) * uRimMul);
  outColor = vec4(clamp(glass, 0.0, 1.0), 1.0) * smoothstep(0.75, -0.75, sdf);
}`;

    const parseCssPosRatio = (tok, fallback) => {
      if (!tok) return fallback;
      const t = tok.trim().toLowerCase();
      if (t === "left" || t === "top") return 0;
      if (t === "center") return 0.5;
      if (t === "right" || t === "bottom") return 1;
      if (t.endsWith("%")) {
        const n = parseFloat(t);
        return Number.isFinite(n) ? clamp(n / 100, 0, 1) : fallback;
      }
      return fallback;
    };

    const getBodyArtFocus = () => {
      const fbX = clamp(Number(THEME.art?.focusX ?? artAnalysis?.focusX ?? 0.5), 0, 1);
      const fbY = clamp(Number(THEME.art?.focusY ?? artAnalysis?.focusY ?? 0.45), 0, 1);
      try {
        const bp = getComputedStyle(document.body).backgroundPosition || "";
        const layers = bp.split(",").map((s) => s.trim()).filter(Boolean);
        const last = layers[layers.length - 1] || "";
        const toks = last.split(/\s+/);
        if (toks.length >= 2) {
          return [parseCssPosRatio(toks[0], fbX), parseCssPosRatio(toks[1], fbY)];
        }
      } catch {}
      return [fbX, fbY];
    };

    const hasBodyWallpaper = () => {
      try {
        if (!document.body || document.body.hasAttribute("data-dream-skin-video")) return false;
        const bgImg = getComputedStyle(document.body).backgroundImage || "";
        return bgImg.includes("url(");
      } catch {
        return false;
      }
    };

    const releaseGpuTile = (el) => {
      const prev = gpuActiveTiles.get(el);
      if (prev) {
        gpuActiveTiles.delete(el);
        if (prev.url) {
          const oldUrl = prev.url;
          setTimeout(() => {
            gpuAllBlobUrls.delete(oldUrl);
            try { URL.revokeObjectURL(oldUrl); } catch {}
          }, 300);
        }
      }
      el.removeAttribute("data-dream-lg-gpu");
      el.style.removeProperty("--ds-lg-gpu-bg");
    };

    const initGpuTileEngine = () => {
      const src = artUrl || artDataUrl;
      if (!gl || !src) return false;
      const comp = (type, code) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, code);
        gl.compileShader(sh);
        return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
      };
      const vs = comp(gl.VERTEX_SHADER, GPU_VERT);
      const fs = comp(gl.FRAGMENT_SHADER, GPU_FRAG);
      if (!vs || !fs) return false;
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gpuProgram = prog;
      gpuArtBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, gpuArtBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const posLoc = gl.getAttribLocation(prog, "aPos");
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
      gpuLocs = {};
      for (const n of [
        "uArt", "uArtRes", "uArtFocus", "uViewport", "uRect", "uRadius", "uBezel", "uScale",
        "uBlurLod", "uAccent", "uAccentAlt", "uIsDark", "uTintAlpha", "uRimMul", "uDispMix",
        "uLightDir", "uSmoked",
      ]) {
        gpuLocs[n] = gl.getUniformLocation(prog, n);
      }
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (disposed || !gl) return;
        gpuArtW = img.naturalWidth || 1920;
        gpuArtH = img.naturalHeight || 1080;
        gpuArtTex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, gpuArtTex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gpuArtReady = true;
        refreshGpuTiles();
        setTimeout(() => { if (!disposed) refreshGpuTiles(); }, 180);
      };
      img.src = src;
      return true;
    };

    const drawGpuTileToBlob = (el, rect, key, zp, isDark, focusX, focusY) => {
      if (!gpuProgram || !gpuArtReady || !gl || disposed) return;
      const dpr = Math.min(1.5, Math.max(1, window.devicePixelRatio || 1));
      const ratio = Math.min(dpr, 768 / Math.max(1, rect.width, rect.height));
      const tw = Math.max(16, Math.round(rect.width * ratio));
      const th = Math.max(16, Math.round(rect.height * ratio));
      gpuCanvas.width = tw;
      gpuCanvas.height = th;
      gl.viewport(0, 0, tw, th);
      gl.useProgram(gpuProgram);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, gpuArtTex);
      gl.uniform1i(gpuLocs.uArt, 0);

      const gStyle = zp.glassStyle || "crystal";
      const isSmoked = gStyle === "smoked";
      const isPure = gStyle === "pure";
      const r = getRadiusPx(el, 24);
      const bezel = clamp(22 * ((zp.bevelWidth ?? 115) / 100), 10, 34);
      const strFactor = clamp((zp.strength ?? 132) / 128, 0.35, 1.5);
      const scale = reducedMotion ? 0 : clamp(32 * ((zp.refract ?? 145) / 100) * strFactor, 0, 56);
      const blurNorm = clamp((zp.blur ?? 0) / 100, 0, 2);
      const blurLod = blurNorm > 0.01
        ? (0.20 + blurNorm * 2.15)
        : (isDark && !isPure ? 0.20 : 0.0);
      const tNorm = clamp((zp.tint ?? 0) / 100, 0, 1);
      const tintAlpha = isDark ? (0.045 + tNorm * 0.44) : (0.025 + tNorm * 0.40);
      const rimMul = clamp(((zp.rimLight ?? 132) / 100) * ((zp.specular ?? 122) / 115), 0.15, 2.2);
      const dispMix = clamp(0.18 + ((zp.dispersion ?? 34) / 100) * 0.72, 0.0, 0.90);
      const angRad = (((zp.lightAngle ?? 135) - 90) * Math.PI) / 180;

      gl.uniform2f(gpuLocs.uArtRes, gpuArtW, gpuArtH);
      gl.uniform2f(gpuLocs.uArtFocus, focusX, focusY);
      gl.uniform2f(gpuLocs.uViewport, Math.max(1, window.innerWidth), Math.max(1, window.innerHeight));
      gl.uniform4f(gpuLocs.uRect, rect.left, rect.top, rect.width, rect.height);
      gl.uniform1f(gpuLocs.uRadius, r);
      gl.uniform1f(gpuLocs.uBezel, bezel);
      gl.uniform1f(gpuLocs.uScale, scale);
      gl.uniform1f(gpuLocs.uBlurLod, blurLod);
      gl.uniform3f(gpuLocs.uAccent, gpuAccentUnit[0], gpuAccentUnit[1], gpuAccentUnit[2]);
      gl.uniform3f(gpuLocs.uAccentAlt, gpuAccentAltUnit[0], gpuAccentAltUnit[1], gpuAccentAltUnit[2]);
      gl.uniform1f(gpuLocs.uIsDark, isDark ? 1.0 : 0.0);
      gl.uniform1f(gpuLocs.uTintAlpha, tintAlpha);
      gl.uniform1f(gpuLocs.uRimMul, rimMul);
      gl.uniform1f(gpuLocs.uDispMix, dispMix);
      gl.uniform2f(gpuLocs.uLightDir, Math.cos(angRad), Math.sin(angRad));
      gl.uniform1f(gpuLocs.uSmoked, isSmoked ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gpuCanvas.toBlob((blob) => {
        if (!blob || disposed || !el.isConnected) return;
        const url = URL.createObjectURL(blob);
        gpuAllBlobUrls.add(url);
        const prev = gpuActiveTiles.get(el);
        gpuActiveTiles.set(el, { key, url });
        el.style.setProperty("--ds-lg-gpu-bg", `url("${url}")`);
        el.setAttribute("data-dream-lg-gpu", "1");
        if (prev?.url) {
          const oldUrl = prev.url;
          setTimeout(() => {
            gpuAllBlobUrls.delete(oldUrl);
            try { URL.revokeObjectURL(oldUrl); } catch {}
          }, 450);
        }
      }, "image/png");
    };

    const flushGpuTiles = () => {
      gpuTileRaf = 0;
      if (disposed || !gpuArtReady) return;
      let count = 0;
      while (gpuTileQueue.length > 0 && count < 2) {
        const job = gpuTileQueue.shift();
        if (job?.el?.isConnected) {
          drawGpuTileToBlob(job.el, job.rect, job.key, job.zp, job.isDark, job.focusX, job.focusY);
        }
        count += 1;
      }
      if (gpuTileQueue.length > 0) gpuTileRaf = requestAnimationFrame(flushGpuTiles);
    };

    const refreshGpuTiles = () => {
      if (disposed || !gpuArtReady) return;
      if (!hasBodyWallpaper()) {
        for (const el of [...gpuActiveTiles.keys()]) releaseGpuTile(el);
        return;
      }
      const isDark = resolvedShell() === "dark";
      const zp = resolveLgZone("sidebar");
      const [focusX, focusY] = getBodyArtFocus();
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const sig = `${isDark ? 1 : 0}:${zp.glassStyle}:${zp.tint}:${zp.blur}:${zp.refract}:${zp.strength}:${zp.dispersion}:${zp.bevelWidth}:${zp.rimLight}:${zp.specular}:${zp.lightAngle}:${focusX.toFixed(3)}:${focusY.toFixed(3)}:${vw}x${vh}:${reducedMotion ? 1 : 0}`;
      const qSet = new Set(gpuTileQueue.map((j) => j.el));
      const seen = new Set();
      for (const el of document.querySelectorAll(SIDEBAR_LENS_SEL)) {
        if (el.closest("#codex-dream-skin-plugin-host") || el.closest(ACTIVE_PAGE_OFF)) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 24 || rect.height < 40) continue;
        seen.add(el);
        const key = `${Math.round(rect.left)}:${Math.round(rect.top)}:${Math.round(rect.width)}x${Math.round(rect.height)}:${sig}`;
        if (gpuActiveTiles.get(el)?.key === key) continue;
        if (!qSet.has(el)) {
          gpuTileQueue.push({ el, rect, key, zp, isDark, focusX, focusY });
          qSet.add(el);
        }
      }
      for (const oldEl of [...gpuActiveTiles.keys()]) {
        if (!seen.has(oldEl) || !oldEl.isConnected) releaseGpuTile(oldEl);
      }
      if (gpuTileQueue.length > 0 && !gpuTileRaf) gpuTileRaf = requestAnimationFrame(flushGpuTiles);
    };
    initGpuTileEngine();

    let opticsRaf = 0;
    let opticsDeferTimer = 0;
    const refreshAllOptics = (deferMs = 0) => {
      if (disposed) return;
      if (deferMs > 0) {
        if (opticsDeferTimer) clearTimeout(opticsDeferTimer);
        opticsDeferTimer = setTimeout(() => {
          opticsDeferTimer = 0;
          refreshAllOptics(0);
        }, deferMs);
        return;
      }
      if (opticsRaf) return;
      opticsRaf = requestAnimationFrame(() => {
        opticsRaf = 0;
        if (disposed) return;
        syncSurfaceMarkers();
        syncComposerMenuMarkers();
        syncSvgLenses();
        refreshGpuTiles();
        syncBubbleNodes();
        queueBubbleLenses();
        observeLensNodes();
      });
    };
    window.__dsLgQueueOptics = () => refreshAllOptics(0);
    const onMenuInput = (event) => {
      if (event.isComposing) return;
      const editor = event.target?.closest?.(MENU_EDITOR_SEL);
      if (!editor) return;
      const nextOwner = isSlashQuery(editor) ? editor : null;
      if (nextOwner === slashOwner || (!nextOwner && editor !== slashOwner)) return;
      slashOwner = nextOwner;
      refreshAllOptics();
    };
    document.addEventListener("input", onMenuInput, { passive: true });


    // === Tier 3: HarmonyOS 7 Fluid Switcher, Continuous Magnetic Hover, PointLight & Gravity Springs ===
    const segStates = new WeakMap();
    const activeSegTracks = new Set();
    const segSprings = new Map();
    let segRaf = 0;
    let lastSegTime = 0;

    const getSpringCoeffs = (respMult = 1, dampMult = 1) => {
      const p = window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS;
      const resp = Math.max(0.07, Math.min(0.42, ((p.springResponse ?? 13) / 100) * respMult));
      const zeta = Math.max(0.48, Math.min(1.15, ((p.springDamping ?? 82) / 100) * dampMult));
      const wn = (2 * Math.PI) / resp;
      return { k: wn * wn, c: 2 * zeta * wn };
    };

    const getSegItems = (track) => {
      const direct = [...track.children].filter((c) => c.matches?.('[role="tab"], [role="radio"], button, a'));
      if (direct.length >= 2) return direct;
      return [...track.querySelectorAll(':scope > div > [role="tab"], :scope > div > [role="radio"], :scope > div > button')];
    };

    const findActiveSegItem = (track) => {
      const items = getSegItems(track);
      if (items.length < 2) return null;
      return items.find((c) =>
        c.getAttribute("aria-selected") === "true" ||
        c.getAttribute("aria-checked") === "true" ||
        c.getAttribute("aria-pressed") === "true" ||
        c.getAttribute("data-state") === "active" ||
        c.getAttribute("data-state") === "on" ||
        c.hasAttribute("aria-current") ||
        /\bbg-surface|\bbg-token-main|\bbg-primary|\bshadow-/.test(c.className?.toString?.() || "")
      ) || items[0];
    };

    const stepSegSprings = (now) => {
      segRaf = 0;
      const frameDt = Math.min(0.032, Math.max(0.004, ((now - lastSegTime) || 16.6) / 1000));
      lastSegTime = now;
      const { k, c } = getSpringCoeffs(1.15, 0.96);
      const subSteps = Math.max(1, Math.ceil(frameDt / 0.008));
      const dt = frameDt / subSteps;
      for (const [track, st] of segSprings) {
        if (!track.isConnected) { segSprings.delete(track); continue; }
        for (let i = 0; i < subSteps; i++) {
          st.vx += (-k * (st.x - st.tx) - c * st.vx) * dt;
          st.x += st.vx * dt;
          st.vw += (-k * (st.w - st.tw) - c * st.vw) * dt;
          st.w += st.vw * dt;
        }
        const sx = 1 + Math.min(0.18, Math.abs(st.vx) / 1600);
        const done = Math.abs(st.x - st.tx) < 0.25 && Math.abs(st.vx) < 1.2 && Math.abs(st.w - st.tw) < 0.25 && Math.abs(st.vw) < 1.2;
        if (done) {
          segSprings.delete(track);
          track.style.setProperty("--ds-lg-seg-x", `${st.tx.toFixed(2)}px`);
          track.style.setProperty("--ds-lg-seg-w", `${st.tw.toFixed(2)}px`);
          track.style.setProperty("--ds-lg-seg-sx", "1");
        } else {
          track.style.setProperty("--ds-lg-seg-x", `${st.x.toFixed(2)}px`);
          track.style.setProperty("--ds-lg-seg-w", `${st.w.toFixed(2)}px`);
          track.style.setProperty("--ds-lg-seg-sx", sx.toFixed(4));
        }
      }
      if (segSprings.size > 0) segRaf = requestAnimationFrame(stepSegSprings);
    };

    const syncSegmentedTrack = (track, animate = true, measure = false) => {
      if (!track?.isConnected) return;
      if (track.querySelector(':scope > [class*="indicator-"], :scope > [class*="SegmentedControlThumb-"]')) return;
      const active = findActiveSegItem(track);
      if (!active) return;
      const prev = segStates.get(track);
      if (prev && prev.activeEl === active && !animate && !measure) return;
      if (track.getAttribute("data-dream-lg-seg") !== "1") track.setAttribute("data-dream-lg-seg", "1");
      const tr = track.getBoundingClientRect();
      const ar = active.getBoundingClientRect();
      if (tr.width <= 0 || ar.width <= 0) return;
      const targetX = ar.left - tr.left + (track.scrollLeft || 0);
      const targetW = ar.width;
      if (prev && Math.abs(prev.tx - targetX) < 0.5 && Math.abs(prev.tw - targetW) < 0.5) {
        prev.activeEl = active;
        return;
      }
      const allowFluid = (window.__dsCurrentLiveParams?.fxFluidSwitcher !== false);
      if (!animate || !allowFluid || reducedMotion || liteMotion || !prev) {
        segSprings.delete(track);
        segStates.set(track, { tx: targetX, tw: targetW, activeEl: active });
        track.style.setProperty("--ds-lg-seg-x", `${targetX.toFixed(2)}px`);
        track.style.setProperty("--ds-lg-seg-w", `${targetW.toFixed(2)}px`);
        track.style.setProperty("--ds-lg-seg-sx", "1");
        return;
      }
      const existing = segSprings.get(track) || { x: prev.tx, vx: 0, tx: targetX, w: prev.tw, vw: 0, tw: targetW };
      existing.tx = targetX;
      existing.tw = targetW;
      segStates.set(track, { tx: targetX, tw: targetW, activeEl: active });
      segSprings.set(track, existing);
      if (!segRaf) {
        lastSegTime = performance.now();
        segRaf = requestAnimationFrame(stepSegSprings);
      }
    };

    const rescanSegTracks = () => {
      for (const track of activeSegTracks) {
        if (!track.isConnected) activeSegTracks.delete(track);
      }
      for (const track of document.querySelectorAll('[role="group"], [role="tablist"], [role="radiogroup"]')) {
        if (track.closest("#codex-dream-skin-plugin-host") || track.closest("[data-settings-panel]")) continue;
        // Skip native animated switchers & vertical quiz radiogroups!
        const hasNativeThumb = Boolean(track.querySelector(':scope > [class*="indicator-"], :scope > [class*="SegmentedControlThumb-"]'));
        const isVertical = track.getAttribute("aria-orientation") === "vertical" || track.getAttribute("data-dream-lg-radiogroup") === "vertical";
        if (hasNativeThumb || isVertical) {
          if (track.hasAttribute("data-dream-lg-seg")) {
            track.removeAttribute("data-dream-lg-seg");
            track.style.removeProperty("--ds-lg-seg-x");
            track.style.removeProperty("--ds-lg-seg-w");
            track.style.removeProperty("--ds-lg-seg-sx");
          }
          continue;
        }
        const items = getSegItems(track);
        if (items.length < 2 || !items.some((c) => c.hasAttribute("aria-pressed") || c.hasAttribute("aria-checked") || c.hasAttribute("aria-selected"))) continue;
        const tr = track.getBoundingClientRect();
        const r0 = items[0].getBoundingClientRect();
        const r1 = items[1].getBoundingClientRect();
        // Only activate horizontal pill track if items sit side-by-side and height <= 64px
        if (tr.height > 64 || Math.abs(r1.top - r0.top) > 12) {
          track.removeAttribute("data-dream-lg-seg");
          continue;
        }
        activeSegTracks.add(track);
        syncSegmentedTrack(track, false);
      }
    };

    // Interruptible HarmonyOS 7 Press Spring Engine
    const springNodes = new Map();
    const pressStates = new WeakMap();
    let springRaf = 0;
    let lastSpringTime = 0;

    const stepSprings = (now) => {
      springRaf = 0;
      const frameDt = Math.min(0.032, Math.max(0.004, ((now - lastSpringTime) || 16.6) / 1000));
      lastSpringTime = now;
      const subSteps = Math.max(1, Math.ceil(frameDt / 0.008));
      const dt = frameDt / subSteps;
      for (const [el, st] of springNodes) {
        if (!el.isConnected) { springNodes.delete(el); continue; }
        for (let i = 0; i < subSteps; i++) {
          st.vs += (-st.stiffness * (st.s - st.ts) - st.damping * st.vs) * dt;
          st.s += st.vs * dt;
        }
        const done = Math.abs(st.s - st.ts) < 0.0008 && Math.abs(st.vs) < 0.004;
        if (done) {
          st.s = st.ts;
          st.vs = 0;
          springNodes.delete(el);
        }
        if (done && st.ts === 1) {
          el.style.removeProperty("--ds-lg-press-scale");
          pressStates.delete(el);
        } else {
          el.style.setProperty("--ds-lg-press-scale", st.s.toFixed(4));
        }
      }
      if (springNodes.size > 0) springRaf = requestAnimationFrame(stepSprings);
    };

    const setSpringTarget = (el, target) => {
      if (!el?.isConnected || reducedMotion || liteMotion || window.__dsCurrentLiveParams?.fxPressSpring === false) return;
      const dyn = getSpringCoeffs(1.0, 0.92);
      const stiffness = typeof target.stiffness === "number" ? target.stiffness : Math.min(1800, dyn.k * 0.45);
      const damping = typeof target.damping === "number" ? target.damping : Math.min(68, dyn.c * 0.72);
      let st = pressStates.get(el);
      if (!st) {
        const contactScale = target.ts < 1 ? 0.99 : 1;
        st = { s: contactScale, vs: 0, ts: 1, stiffness, damping };
        el.style.setProperty("--ds-lg-press-scale", String(contactScale));
        pressStates.set(el, st);
      }
      springNodes.set(el, st);
      if (typeof target.ts === "number") st.ts = target.ts;
      st.stiffness = stiffness;
      st.damping = damping;
      if (!springRaf) {
        lastSpringTime = performance.now();
        springRaf = requestAnimationFrame(stepSprings);
      }
    };

    // === HarmonyOS 7 Dynamic Multi-Spectrum Edge Flow + Local Wallpaper Color Sampler + Proximity Bevel PointLight ===
    const fxCanvas = document.createElement("canvas");
    fxCanvas.id = LG_CANVAS_ID;
    fxCanvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9998;";
    (document.body || root).appendChild(fxCanvas);
    const fxCtx = fxCanvas.getContext("2d");
    const particles = [];
    let fxRaf = 0;
    let lightCardEl = null;
    let lightCardRect = null;
    let lightCardRadius = 18;
    let hoveredTarget = null;
    let hoveredRect = null;
    let hoveredRadius = 14;
    let hoverCursorX = -9999;
    let hoverCursorY = -9999;
    let hoverSheenAlpha = 0;
    let localColorCache = new Map();
    let ambientSurfaces = [];
    let lastAmbientScan = 0;
    let nearbyTargets = [];
    let lastNearbyScan = 0;

    // Ensure wallpaper pixel grid is available even if artAnalysis came from cache
    const ensureWallpaperPixelGrid = () => {
      if (artAnalysis?.pixelGrid?.rgba || window.__dsWallpaperGridLoading || !artUrl) return;
      window.__dsWallpaperGridLoading = true;
      try {
        const img = new window.Image();
        img.onload = () => {
          try {
            const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
            const w = Math.max(16, Math.round(ratio >= 1 ? 96 : 96 * ratio));
            const h = Math.max(16, Math.round(ratio >= 1 ? 96 / ratio : 96));
            const c = document.createElement("canvas");
            c.width = w; c.height = h;
            const ctx = c.getContext?.("2d", { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(img, 0, 0, w, h);
              const rgba = new Uint8ClampedArray(ctx.getImageData(0, 0, w, h).data);
              artAnalysis = { ...(artAnalysis || {}), width: img.naturalWidth, height: img.naturalHeight, ratio, pixelGrid: { w, h, rgba } };
              localColorCache.clear();
              try { window.__dsLgRefreshAurora?.(); } catch {}
            }
          } catch {}
          window.__dsWallpaperGridLoading = false;
        };
        img.onerror = () => { window.__dsWallpaperGridLoading = false; };
        img.src = artUrl;
      } catch {
        window.__dsWallpaperGridLoading = false;
      }
    };
    ensureWallpaperPixelGrid();

    const toCommaRgb = (spStr, fallback) => {
      const parts = String(spStr || "").trim().split(/[\s,]+/).map(Number).filter(Number.isFinite);
      return parts.length >= 3 ? `${Math.round(parts[0])},${Math.round(parts[1])},${Math.round(parts[2])}` : fallback;
    };
    const boostPrismRgb = (r, g, b, isDark, hueShift = 0) => {
      const hsl = rgbToHsl({ r, g, b });
      const h = (hsl.h + hueShift + 360) % 360;
      const s = Math.max(0.54, Math.min(0.92, hsl.s < 0.14 ? 0.58 : hsl.s * 1.25));
      const l = isDark ? Math.max(0.60, Math.min(0.80, hsl.l + 0.14)) : Math.max(0.50, Math.min(0.68, hsl.l));
      return toCommaRgb(hslToRgbStr(h, s, l), accentRgb);
    };
    const getThemeSpectrum = (isDark) => {
      const pA = toCommaRgb(root.style.getPropertyValue("--ds-lg-prism-a"), accentRgb);
      const pB = toCommaRgb(root.style.getPropertyValue("--ds-lg-prism-b"), accentAltRgb);
      const pC = toCommaRgb(root.style.getPropertyValue("--ds-lg-prism-c"), accentRgb);
      if (artAnalysis?.spectrumBins?.length >= 2) {
        const b0 = artAnalysis.spectrumBins[0];
        const b1 = artAnalysis.spectrumBins[1];
        const b2 = artAnalysis.spectrumBins[2] || b0;
        return [
          boostPrismRgb(b0.r, b0.g, b0.b, isDark, 0),
          boostPrismRgb(b1.r, b1.g, b1.b, isDark, 14),
          boostPrismRgb(b2.r, b2.g, b2.b, isDark, -18),
        ];
      }
      return [pB, pC, pA];
    };

    // Sample real local wallpaper colors directly behind a glass rect (exact CSS background-size: cover mapping!)
    const sampleLocalSpectrum = (rect, isDark, useLocalSampling) => {
      const fallback = getThemeSpectrum(isDark);
      const grid = artAnalysis?.pixelGrid;
      if (!useLocalSampling || !grid?.rgba || !rect || rect.width < 8 || rect.height < 8) return fallback;
      const qKey = `${isDark ? 1 : 0}:${Math.round(rect.left / 36)},${Math.round(rect.top / 36)},${Math.round(rect.width / 36)},${Math.round(rect.height / 36)}`;
      const cached = localColorCache.get(qKey);
      if (cached) return cached;

      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const imgAR = grid.w / Math.max(1, grid.h);
      const viewAR = vw / vh;
      const fx = typeof ART.focusX === "number" ? ART.focusX : (artAnalysis?.focusX ?? 0.5);
      const fy = typeof ART.focusY === "number" ? ART.focusY : (artAnalysis?.focusY ?? 0.5);
      let visW = 1, visH = 1, offX = 0, offY = 0;
      if (imgAR > viewAR) {
        visW = viewAR / imgAR;
        offX = (1 - visW) * clamp(fx, 0, 1);
      } else {
        visH = imgAR / viewAR;
        offY = (1 - visH) * clamp(fy, 0, 1);
      }

      let wSum = 0, rSum = 0, gSum = 0, bSum = 0;
      let bestSat = -1, bestR = 0, bestG = 0, bestB = 0;
      let secSat = -1, secR = 0, secG = 0, secB = 0;
      for (let gy = 0; gy < 3; gy++) {
        for (let gx = 0; gx < 4; gx++) {
          const sx = (rect.left + rect.width * ((gx + 0.5) / 4)) / vw;
          const sy = (rect.top + rect.height * ((gy + 0.5) / 3)) / vh;
          const ix = Math.max(0, Math.min(grid.w - 1, Math.floor((offX + clamp(sx, 0, 1) * visW) * grid.w)));
          const iy = Math.max(0, Math.min(grid.h - 1, Math.floor((offY + clamp(sy, 0, 1) * visH) * grid.h)));
          const idx = (iy * grid.w + ix) * 4;
          const r = grid.rgba[idx], g = grid.rgba[idx + 1], b = grid.rgba[idx + 2];
          const hsl = rgbToHsl({ r, g, b });
          const wt = 0.25 + hsl.s * 2.2;
          wSum += wt; rSum += r * wt; gSum += g * wt; bSum += b * wt;
          if (hsl.s > bestSat) {
            secSat = bestSat; secR = bestR; secG = bestG; secB = bestB;
            bestSat = hsl.s; bestR = r; bestG = g; bestB = b;
          } else if (hsl.s > secSat && Math.abs(hsl.h - rgbToHsl({ r: bestR, g: bestG, b: bestB }).h) > 18) {
            secSat = hsl.s; secR = r; secG = g; secB = b;
          }
        }
      }
      if (wSum <= 0 || bestSat < 0.08) {
        if (localColorCache.size > 64) localColorCache.clear();
        localColorCache.set(qKey, fallback);
        return fallback;
      }
      const avgR = rSum / wSum, avgG = gSum / wSum, avgB = bSum / wSum;
      const c0 = boostPrismRgb(bestR, bestG, bestB, isDark, 0);
      const c1 = secSat > 0.10 ? boostPrismRgb(secR, secG, secB, isDark, 10) : boostPrismRgb(avgR, avgG, avgB, isDark, 32);
      const c2 = boostPrismRgb(avgR, avgG, avgB, isDark, -28);
      const result = [c0, c1, c2];
      if (localColorCache.size > 64) localColorCache.clear();
      localColorCache.set(qKey, result);
      return result;
    };

    const getLightLevelConfig = (lp) => {
      const lv = lp.fxLightLevel || "balanced";
      if (lv === "strong") return { edgeAlpha: 0.62, edgeSpeed: 1.15, pointMult: 1.35, proxRange: 230 };
      if (lv === "weak") return { edgeAlpha: 0, edgeSpeed: 0, pointMult: 0.58, proxRange: 120 };
      return { edgeAlpha: 0.36, edgeSpeed: 0.82, pointMult: 1.0, proxRange: 185 };
    };

    let lightRectDirty = false;
    const sizeFxCanvas = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      fxCanvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      fxCanvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
      fxCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      radiusCache = new WeakMap();
      localColorCache.clear();
      lastAmbientScan = 0;
      lightRectDirty = true;
      refreshAllOptics();
      try { window.__dsLgRefreshAurora?.(); } catch {}
      for (const t of activeSegTracks) syncSegmentedTrack(t, false, true);
    };
    sizeFxCanvas();

    const painted = [];
    const clearFx = () => {
      for (const rect of painted) fxCtx?.clearRect(...rect);
      painted.length = 0;
    };

    // === 100% GPU-Composited Isolated Viewport Bevel Point-Light ===
    // Mounts on document.body as `position: fixed` matching the card's exact rect & 4-corner radii so hovering
    // the 864px sidebar or any glass slab NEVER triggers SVG backdrop-filter re-rasterization (silky 144Hz!).
    const plHost = document.createElement("span");
    plHost.className = "ds-lg-bevel-pl";
    plHost.setAttribute("aria-hidden", "true");
    plHost.setAttribute("data-dream-motion-overlay", "bevel-pl");
    const plOrb = document.createElement("span");
    plOrb.className = "ds-lg-bevel-pl-orb";
    plOrb.setAttribute("aria-hidden", "true");
    plHost.appendChild(plOrb);
    let plMountedCard = null;

    const isRunningProtected = (el) => {
      if (!el) return true;
      if (el.getAttribute("data-dream-lg-running") === "active" || el.getAttribute("data-dream-lg-running") === "fade") return true;
      const z = el.getAttribute("data-dream-lg-zone");
      if ((z === "composerWork" || z === "composerChat") && el.closest('[data-dream-lg-composer][data-dream-lg-running]')) return true;
      return false;
    };
    const clearPointLights = (detach = false) => {
      plOrb.style.opacity = "0";
      if (detach) {
        if (plHost.parentNode) plHost.remove();
        plMountedCard = null;
      }
    };
    const syncPointLightBox = (card, rect) => {
      const rr = getCornerRadii(card, 20);
      const zone = card.getAttribute("data-dream-lg-zone");
      plHost.style.left = `${rect.left.toFixed(1)}px`;
      plHost.style.top = `${rect.top.toFixed(1)}px`;
      plHost.style.width = `${rect.width.toFixed(1)}px`;
      plHost.style.height = `${rect.height.toFixed(1)}px`;
      plHost.style.borderRadius = `${rr[0]}px ${rr[1]}px ${rr[2]}px ${rr[3]}px`;
      plHost.style.padding = zone === "workRail" ? "0 1.75px 1.75px 1.75px"
        : zone === "codexRail" ? "1.75px 1.75px 0 1.75px"
        : "1.75px";
    };
    const mountPointLight = (card) => {
      if (!card || !card.isConnected || isRunningProtected(card)) {
        clearPointLights(true);
        return false;
      }
      if (/^(INPUT|TEXTAREA|IMG|SVG|VIDEO|CANVAS)$/.test(card.tagName)) {
        clearPointLights(true);
        return false;
      }
      const cs = getComputedStyle(card);
      if (cs.visibility === "hidden" || cs.display === "none" || parseFloat(cs.opacity || "1") < 0.08) {
        clearPointLights(true);
        return false;
      }
      const rect = card.getBoundingClientRect();
      if (rect.width < 28 || rect.height < 20) {
        clearPointLights(true);
        return false;
      }
      lightCardRect = rect;
      lightRectDirty = false;
      if (plMountedCard !== card || !plHost.isConnected) {
        const lp = window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS;
        const spec = sampleLocalSpectrum(rect, resolvedShell() === "dark", lp.fxLocalColorSampling !== false);
        plHost.style.setProperty("--ds-pl-c0", spec[0].replace(/,/g, " "));
        plHost.style.setProperty("--ds-pl-c1", spec[1].replace(/,/g, " "));
        syncPointLightBox(card, rect);
        if (!plHost.isConnected) (document.body || root).appendChild(plHost);
        plMountedCard = card;
      }
      return true;
    };

    let lastFxTime = 0;
    const stepFx = (now) => {
      fxRaf = 0;
      if (!fxCtx || !fxCanvas.isConnected || disposed) return;
      clearFx();
      if (document.hidden) {
        clearPointLights(true);
        return;
      }

      const lp = window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS;
      const lvCfg = getLightLevelConfig(lp);
      const pointLightOn = lp.fxPointLight !== false && !reducedMotion && !liteMotion;
      const plIntensity = Math.max(0, Math.min(2, (lp.fxPointLightIntensity ?? 125) / 100)) * lvCfg.pointMult;

      // Pure GPU compositor path: ONLY 2 writes (transform + opacity) on a `contain: strict` leaf node — 0 layouts, 0 style recalcs!
      if (pointLightOn && plIntensity > 0.02 && hoverSheenAlpha > 0.015 && plMountedCard && plMountedCard.isConnected && lightCardRect && !isRunningProtected(plMountedCard)) {
        const a = Math.min(1, hoverSheenAlpha * Math.min(1.25, plIntensity));
        const lx = hoverCursorX - lightCardRect.left - 170;
        const ly = hoverCursorY - lightCardRect.top - 170;
        plOrb.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0)`;
        plOrb.style.opacity = a.toFixed(3);
        hoverSheenAlpha *= Math.exp(-Math.min(50, Math.max(2, now - lastFxTime)) / 210);
      } else {
        hoverSheenAlpha = 0;
        if (plOrb.style.opacity !== "0") clearPointLights(false);
      }

      lastFxTime = now;
      // #ds-lg-fx-canvas is strictly reserved for transient click-release ripples/sparks (ZERO border strokes!)
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const age = (now - p.t0) / p.life;
        if (age >= 1) { particles.splice(i, 1); continue; }
        const ease = 1 - Math.pow(1 - age, 3);
        const alpha = p.alpha * Math.pow(1 - age, 1.6);
        if (p.kind === "ring") {
          fxCtx.beginPath();
          const radius = 4 + ease * p.r;
          painted.push([p.x - radius - 2, p.y - radius - 2, 2 * radius + 4, 2 * radius + 4]);
          fxCtx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          fxCtx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          fxCtx.lineWidth = 1.3 * (1 - age * 0.5);
          fxCtx.stroke();
        } else {
          const px = p.x + p.vx * ease;
          const py = p.y + p.vy * ease + 12 * age * age;
          fxCtx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          fxCtx.beginPath();
          painted.push([px - 4, py - 4, 8, 8]);
          fxCtx.arc(px, py, p.r * (1 - age * 0.45), 0, Math.PI * 2);
          fxCtx.fill();
        }
      }
      if (particles.length > 0 || (pointLightOn && plMountedCard && hoverSheenAlpha > 0.015)) {
        fxRaf = requestAnimationFrame(stepFx);
      } else {
        clearFx();
        clearPointLights(false);
      }
    };

    const ensureFxRaf = () => {
      if (!fxRaf && !disposed && !document.hidden) {
        lastFxTime = performance.now();
        fxRaf = requestAnimationFrame(stepFx);
      }
    };
    const onVisChangeFx = () => {
      if (document.hidden) {
        clearPointLights(true);
      }
    };
    const onLightScroll = () => { lightRectDirty = true; clearPointLights(false); };
    document.addEventListener("visibilitychange", onVisChangeFx);
    document.addEventListener("scroll", onLightScroll, { capture: true, passive: true });

    const emitReleaseSparks = (x, y) => {
      const enabled = window.__dsCurrentLiveParams?.particlesEnabled !== false;
      if (!enabled || reducedMotion || liteMotion) return;
      const now = performance.now();
      particles.push({ kind: "ring", x, y, r: 22, t0: now, life: 320, alpha: 0.48 });
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.4;
        const sp = 16 + Math.random() * 24;
        particles.push({ kind: "spark", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 4, r: 1.4 + Math.random() * 1.1, t0: now, life: 290 + Math.random() * 80, alpha: 0.72 });
      }
      if (particles.length > 36) particles.splice(0, particles.length - 36);
      ensureFxRaf();
    };

    // Focused Interaction Selectors — ONLY true outer rounded glass shells (NEVER inner 0px-radius [role="menu"]!)
    const INTERACTIVE_SEL = 'aside.app-shell-left-panel button, aside.app-shell-left-panel a, header button, [role="main"] .group\\/home-suggestions button, .group\\/project-selector > button, [data-ds-part="home-hero"] button, [data-dream-lg-zone] button, [data-oai-writing-block-surface] header button, [data-dil-response] button, [data-settings-panel] button[role="combobox"], [data-settings-panel] [role="switch"], [role="menuitem"], [role="option"], [role="switch"]';
    const GLASS_CARD_SEL = '[data-dream-lg-zone], [data-dream-lg-switcher="track"], [data-dream-lg-dil-card], [data-dream-lg-lib-card="stage"], [data-dream-lg-page-card], [data-oai-writing-block-surface], [data-testid="chatgpt-writing-block"], aside[class*="banner-"], [class*="ComposerBannerPortal"] aside, aside.app-shell-left-panel, [role="main"] .group\\/home-suggestions button, .group\\/project-selector > button, [data-settings-panel] div[class*="rounded-2xl"][class*="border"], section div[class*="rounded-2xl"][class*="border"], [popover]:popover-open:not([role="tooltip"]):not([popover="hint"]):not([data-dream-lg-sidebar-preview]), [data-radix-menu-content], [data-dream-lg-menu], [role="dialog"]';

    // === 144Hz GPU-Only Spring-Physics Tactile Glass Hover Capsule (Zero Per-Frame Layout Thrash, ~50ms Instant Lock-On!) ===
    const rowSelector = '[data-app-action-sidebar-thread-row], [data-interactive-row-button], [role^="menuitem"], [role="option"], [data-list-navigation-item="true"], [data-mention-item], [data-settings-panel-slug], a[href], button';
    const rowScope = '[role="menu"], [role="listbox"], [data-dream-lg-menu], [data-radix-menu-content], [data-native-menu-root], [data-settings-nav-scroll-container], aside.app-shell-left-panel, nav';
    const capsule = document.createElement("span");
    capsule.setAttribute("aria-hidden", "true");
    capsule.dataset.dreamMotionOverlay = "capsule";
    capsule.style.cssText = "position:fixed;left:0;top:0;pointer-events:none;z-index:0;box-sizing:border-box;border-radius:12px;contain:layout style paint;will-change:transform,opacity;transform-origin:center center;opacity:0;";
    let lastRow = null;
    let lastCapEvtTarget = null;
    let activeScope = null;
    let capRaf = 0;
    let lastCapTime = 0;
    let capSetW = 0;
    let capSetH = 0;
    let capSetR = 0;
    const capState = { active: false, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, tw: 0, th: 0, alpha: 0, targetAlpha: 0, r: 12 };

    // Ultra-Clear Feather-Light Crystal Glass Wafer Hover Tile (Option A stretch & rebound physics, wafer-thin & hyper-transparent — ZERO chalky white fill!)
    const applyCapsuleStyle = (isInMenu = false) => {
      const isDark = resolvedShell() === "dark";
      const gStyle = (window.__dsCurrentLiveParams?.glassStyle) || "crystal";
      capsule.style.position = isInMenu ? "absolute" : "fixed";
      capsule.style.zIndex = isInMenu ? "0" : "2147482990";
      capsule.style.backdropFilter = "none";
      capsule.style.webkitBackdropFilter = "none";
      if (isDark) {
        capsule.style.background = isInMenu
          ? "linear-gradient(172deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.025) 42%, rgba(255,255,255,0.06) 100%)"
          : "linear-gradient(172deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.015) 45%, rgba(255,255,255,0.045) 100%)";
        capsule.style.border = "0.75px solid rgba(255,255,255,0.34)";
        capsule.style.boxShadow =
          "inset 0 1px 0.5px rgba(255,255,255,0.54), inset 0 -1px 1.2px rgba(0,0,0,0.26), 0 0 0 0.5px rgba(0,0,0,0.28), 0 2px 7px -2px rgba(0,0,0,0.28)";
      } else if (gStyle === "smoked") {
        capsule.style.background = isInMenu
          ? "linear-gradient(172deg, rgba(255,255,255,0.28) 0%, rgba(236,242,252,0.06) 44%, rgba(210,218,232,0.12) 100%)"
          : "linear-gradient(172deg, rgba(255,255,255,0.20) 0%, rgba(232,238,248,0.04) 46%, rgba(206,214,228,0.09) 100%)";
        capsule.style.border = "0.75px solid rgba(255,255,255,0.74)";
        capsule.style.boxShadow =
          "inset 0 1px 0.5px rgba(255,255,255,0.92), inset 0 -1px 1.2px rgba(18,28,50,0.12), 0 0 0 0.5px rgba(18,28,48,0.12), 0 2px 6px -2px rgba(16,24,44,0.12)";
      } else {
        // Hyper-transparent featherlight crystal glass wafer: water-clear interior + hairline optical rim + sharp top catchlight + tight hugging contact shadow
        capsule.style.background = isInMenu
          ? "linear-gradient(172deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.025) 36%, rgba(255,255,255,0.01) 68%, rgba(255,255,255,0.09) 100%)"
          : "linear-gradient(172deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.015) 38%, rgba(255,255,255,0.008) 70%, rgba(255,255,255,0.06) 100%)";
        capsule.style.border = "0.75px solid rgba(255,255,255,0.68)";
        capsule.style.boxShadow =
          "inset 0 1px 0.5px rgba(255,255,255,0.94), inset 0 -1px 1.2px rgba(20,30,54,0.10), inset 1px 0 0.5px rgba(255,255,255,0.46), inset -1px 0 0.5px rgba(22,32,56,0.07), 0 0 0 0.5px rgba(18,28,48,0.11), 0 2px 6px -2px rgba(16,24,44,0.10)";
      }
    };

    const clearCapsule = () => {
      if (capRaf) { cancelAnimationFrame(capRaf); capRaf = 0; }
      capState.active = false;
      capState.alpha = 0;
      capState.targetAlpha = 0;
      capsule.style.opacity = "0";
      capsule.remove();
      lastRow = null;
      lastCapEvtTarget = null;
      activeScope = null;
      capSetW = capSetH = capSetR = 0;
    };

    const fadeOutCapsule = () => {
      if (!capState.active) return;
      if (document.hidden) {
        clearCapsule();
        return;
      }
      capState.targetAlpha = 0;
      lastRow = null;
      lastCapEvtTarget = null;
      if (!capRaf && !disposed) {
        lastCapTime = performance.now();
        capRaf = requestAnimationFrame(stepCapsule);
      }
    };

    // HarmonyOS 7 Under-Damped Liquid Droplet Spring: instant lock-on, directional stretch while sliding, elastic rebound on settle!
    const CAP_OMEGA = (2 * Math.PI) / 0.072; // ~72ms zero-lag liquid follow (~30ms to 95%)
    const CAP_K = CAP_OMEGA * CAP_OMEGA;
    const CAP_C = 2 * 0.68 * CAP_OMEGA;      // ζ=0.68 crisp elastic overshoot & rebound (~5.4%)

    const stepCapsule = (now) => {
      capRaf = 0;
      if (disposed || !capState.active) return;
      // Use true wall-clock dt up to 64ms so the capsule NEVER slows into slow-motion drag under load!
      const frameDt = Math.min(0.064, Math.max(0.002, ((now - lastCapTime) || 6.94) / 1000));
      lastCapTime = now;
      const subSteps = Math.max(1, Math.ceil(frameDt / 0.004));
      const dt = frameDt / subSteps;
      for (let i = 0; i < subSteps; i++) {
        capState.vx += (-CAP_K * (capState.x - capState.tx) - CAP_C * capState.vx) * dt;
        capState.x += capState.vx * dt;
        capState.vy += (-CAP_K * (capState.y - capState.ty) - CAP_C * capState.vy) * dt;
        capState.y += capState.vy * dt;
      }
      const alphaRate = capState.targetAlpha > capState.alpha ? 62 : 34;
      capState.alpha += (capState.targetAlpha - capState.alpha) * Math.min(1, alphaRate * frameDt);

      // Volume-preserving liquid droplet stretch along travel direction (vertical menus/sidebar stretch Y & gently tuck X!)
      const syRaw = 1 + Math.min(0.28, Math.abs(capState.vy) / 1700);
      const sxRaw = 1 + Math.min(0.16, Math.abs(capState.vx) / 2000);
      const scaleY = syRaw / Math.sqrt(sxRaw);
      const scaleX = sxRaw / Math.sqrt(syRaw);
      capsule.style.transform = `translate3d(${capState.x.toFixed(1)}px, ${capState.y.toFixed(1)}px, 0) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`;
      capsule.style.opacity = capState.alpha.toFixed(3);

      const posDone = Math.abs(capState.x - capState.tx) < 0.25 && Math.abs(capState.y - capState.ty) < 0.25 &&
        Math.abs(capState.vx) < 2.5 && Math.abs(capState.vy) < 2.5;
      const alphaDone = Math.abs(capState.alpha - capState.targetAlpha) < 0.015;

      if (capState.targetAlpha === 0 && capState.alpha < 0.02) {
        clearCapsule();
        return;
      }
      if (!posDone || !alphaDone) {
        capRaf = requestAnimationFrame(stepCapsule);
      } else {
        capsule.style.transform = `translate3d(${capState.tx.toFixed(1)}px, ${capState.ty.toFixed(1)}px, 0) scale(1, 1)`;
        capsule.style.opacity = capState.targetAlpha.toFixed(3);
      }
    };

    const moveCapsule = (event) => {
      if (reducedMotion || liteMotion || window.__dsCurrentLiveParams?.fxMagneticHover === false) return;
      const target = event.target;
      if (target?.closest?.("#codex-dream-skin-plugin-host")) return;
      const scope = target?.closest?.(rowScope);
      if (!scope) {
        if (capState.active) fadeOutCapsule();
        return;
      }
      const row = target.closest("[data-app-action-sidebar-thread-row]") || target.closest(rowSelector);
      if (!row || !scope.contains(row) || row.matches(':disabled,[aria-disabled="true"],[role="switch"]')) {
        // Moving onto non-interactive text/dividers inside the same menu (e.g. Usage popover body above "管理用量") MUST dismiss the hover tile!
        if (capState.active && capState.targetAlpha > 0) fadeOutCapsule();
        return;
      }
      if (lastRow === row && capState.active && capState.targetAlpha > 0) return;

      const dest = row.getBoundingClientRect();
      if (dest.width < 16 || dest.height < 14 || dest.height > 96) return;
      // ALWAYS mount inside the true positioned outer menu container (never a position:static inner [role="menu"]!)
      const rawMenuHost = scope.closest('[popover]:popover-open, [data-radix-menu-content], [data-dream-lg-menu]')
        || scope.closest('[role="menu"], [role="listbox"]');
      const menuHost = (rawMenuHost && getComputedStyle(rawMenuHost).position !== "static") ? rawMenuHost : null;
      const host = menuHost || (document.body || root);
      const isViewportHost = host === document.body || host === root;
      const sameScope = activeScope === scope && capState.active && capsule.parentElement === host;
      lastRow = row;
      activeScope = scope;

      if (capsule.parentElement !== host) {
        applyCapsuleStyle(!isViewportHost);
        if (!isViewportHost && host.firstChild) host.insertBefore(capsule, host.firstChild);
        else host.appendChild(capsule);
      }
      const hostRect = isViewportHost ? { left: 0, top: 0 } : host.getBoundingClientRect();
      const scrollL = isViewportHost ? 0 : (host.scrollLeft || 0);
      const scrollT = isViewportHost ? 0 : (host.scrollTop || 0);
      const tx = dest.left - hostRect.left - (isViewportHost ? 0 : (host.clientLeft || 0)) + scrollL;
      const ty = dest.top - hostRect.top - (isViewportHost ? 0 : (host.clientTop || 0)) + scrollT;

      const rad = Math.min(Math.round(getRadiusPx(row, 11)), Math.round(dest.height * 0.5));
      const nextR = Math.max(8, Math.min(18, rad || 11));
      const nextW = Math.max(8, dest.width);
      const nextH = Math.max(8, dest.height);

      // Write box dimensions ONLY when target geometry actually changes (uniform sidebar/menu rows -> ZERO layouts!)
      if (Math.abs(nextW - capSetW) > 0.8) { capSetW = nextW; capsule.style.width = `${nextW.toFixed(1)}px`; }
      if (Math.abs(nextH - capSetH) > 0.8) { capSetH = nextH; capsule.style.height = `${nextH.toFixed(1)}px`; }
      if (nextR !== capSetR) { capSetR = nextR; capsule.style.borderRadius = `${nextR}px`; }

      capState.r = nextR;
      capState.tx = tx;
      capState.ty = ty;
      capState.tw = nextW;
      capState.th = nextH;
      capState.targetAlpha = 1;

      if (!sameScope) {
        capState.x = tx;
        capState.y = ty;
        capState.vx = 0;
        capState.vy = 0;
        capState.alpha = 0.88;
        applyCapsuleStyle(!isViewportHost);
        capsule.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(1, 1)`;
        capsule.style.opacity = "0.880";
      }
      capState.active = true;
      if (!capRaf) {
        lastCapTime = performance.now();
        capRaf = requestAnimationFrame(stepCapsule);
      }
    };
    const onCapsuleLeave = (e) => {
      const next = e.relatedTarget;
      if (activeScope && (!next || !activeScope.contains(next))) fadeOutCapsule();
    };
    const onCapsuleScroll = (e) => {
      if (!lastRow) return;
      if (e.target === document || (e.target instanceof Node && e.target.contains(lastRow))) clearCapsule();
    };
    document.addEventListener("pointerover", moveCapsule, { passive: true });
    document.addEventListener("pointerout", onCapsuleLeave, { passive: true });
    document.documentElement.addEventListener("pointerleave", fadeOutCapsule, { passive: true });
    window.addEventListener("blur", fadeOutCapsule);
    document.addEventListener("focusin", moveCapsule);
    document.addEventListener("scroll", onCapsuleScroll, true);
    document.addEventListener("pointerdown", clearCapsule, { passive: true });

    let activePress = null;
    let hoveredCard = null;

    const clearHoverCard = () => {
      if (hoveredCard?.isConnected) hoveredCard.removeAttribute("data-dream-lg-hover");
      hoveredCard = null;
      lightCardEl = null;
      lightCardRect = null;
      hoveredTarget = null;
      hoveredRect = null;
      nearbyTargets = [];
      clearPointLights(true);
    };

    const onPointerOver = (e) => {
      if (e.target?.closest?.("#codex-dream-skin-plugin-host")) return;
      const card = e.target?.closest?.(GLASS_CARD_SEL) || null;
      if (card !== hoveredCard) {
        if (hoveredCard?.isConnected) hoveredCard.removeAttribute("data-dream-lg-hover");
        hoveredCard = card;
        const lp = window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS;
        if (card) {
          card.setAttribute("data-dream-lg-hover", "1");
          lightCardEl = card;
          hoverCursorX = e.clientX;
          hoverCursorY = e.clientY;
          if (!reducedMotion && !liteMotion && lp.fxPointLight !== false && mountPointLight(card)) {
            hoverSheenAlpha = 1;
            ensureFxRaf();
          }
        } else {
          lightCardEl = null;
          lightCardRect = null;
          clearPointLights(true);
        }
      }
    };

    const onPointerMove = (e) => {
      if (activePress && e.pointerId === activePress.id && !activePress.cancelled) {
        if (Math.hypot(e.clientX - activePress.x0, e.clientY - activePress.y0) > 18) {
          activePress.cancelled = true;
          setSpringTarget(activePress.el, { ts: 1 });
        }
      }
      // Instant-response 144Hz hover capsule fast-path + bulletproof dismissal when leaving row/popover (including Radix pointer-events:none backdrops!)
      if (e.target !== lastCapEvtTarget) {
        lastCapEvtTarget = e.target;
        if (e.target instanceof Element && (activeScope?.contains(e.target) || e.target.closest?.(rowScope))) {
          moveCapsule(e);
        } else if (capState.active && capState.targetAlpha > 0) {
          fadeOutCapsule();
        }
      } else if (capState.active && capState.targetAlpha > 0 && lastRow?.isConnected) {
        // Radix modal dropdowns set pointer-events:none on body, so moving off "管理用量" onto wallpaper can keep e.target on <html>; dismiss cleanly by live row bounds!
        const lr = lastRow.getBoundingClientRect();
        if (e.clientX < lr.left - 3 || e.clientX > lr.right + 3 || e.clientY < lr.top - 3 || e.clientY > lr.bottom + 3) {
          fadeOutCapsule();
        }
      }
      // Zero-DOM-query GPU point-light update: NO querySelectorAll, NO getComputedStyle!
      if (plMountedCard && !reducedMotion && !liteMotion) {
        if (lightRectDirty && plMountedCard.isConnected) {
          lightCardRect = plMountedCard.getBoundingClientRect();
          syncPointLightBox(plMountedCard, lightCardRect);
          lightRectDirty = false;
        }
        if (lightCardRect) {
          hoverCursorX = e.clientX;
          hoverCursorY = e.clientY;
          hoverSheenAlpha = 1;
          ensureFxRaf();
        }
      }
    };

    const onPointerOut = (e) => {
      const next = e.relatedTarget;
      if (hoveredTarget && !hoveredTarget.contains(next)) {
        hoveredTarget = null;
        hoveredRect = null;
      }
      if (!next || (hoveredCard && !hoveredCard.contains(next))) clearHoverCard();
      if (activePress && e.pointerId === activePress.id && !activePress.cancelled && next && !activePress.el.contains(next)) {
        activePress.cancelled = true;
        setSpringTarget(activePress.el, { ts: 1 });
      }
    };

    const onPointerDown = (e) => {
      if (!e.isPrimary || e.button !== 0 || e.target?.closest?.("#codex-dream-skin-plugin-host")) return;
      const btn = e.target?.closest?.(INTERACTIVE_SEL);
      if (!btn || btn.matches(':disabled, [aria-disabled="true"]')) return;
      activePress = { el: btn, id: e.pointerId, x0: e.clientX, y0: e.clientY, cancelled: false };
      setSpringTarget(btn, { ts: 0.964 });
    };

    const onPointerUpOrCancel = (event) => {
      if (event.type !== "blur" && event.pointerId !== activePress?.id) return;
      if (activePress && !activePress.cancelled) {
        setSpringTarget(activePress.el, { ts: 1 });
        if (event.type === "pointerup" && event.target instanceof Node && activePress.el.contains(event.target) &&
            activePress.el.matches('[role="menuitem"], [role="option"], [role="switch"], [aria-haspopup], [type="submit"], [data-testid*="send"]')) {
          emitReleaseSparks(event.clientX, event.clientY);
        }
      }
      activePress = null;
    };

    document.addEventListener("pointerover", onPointerOver, { passive: true });
    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerout", onPointerOut, { passive: true });
    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUpOrCancel, { passive: true });
    window.addEventListener("blur", onPointerUpOrCancel);
    window.addEventListener("pointercancel", onPointerUpOrCancel, { passive: true });
    window.addEventListener("resize", sizeFxCanvas, { passive: true });

    // Keep the stable surfaces observed; bubble resize observation is viewport-scoped.
    const observedResizeNodes = new Set();
    const observeLensNodes = () => {
      if (!resizeObs) return;
      const next = new Set(document.querySelectorAll(`[data-dream-lg-zone], [data-dream-lg-switcher="track"], ${COMPOSER_SEL}, ${GOAL_ITEM_SEL}, ${SLASH_SEL}, ${ATTACH_SEL}, ${WRITING_SEL}, ${BANNER_SEL}, ${SIDEBAR_LENS_SEL}, ${HEADER_LENS_SEL}, ${TITLEBAR_LENS_SEL}`));
      for (const node of observedResizeNodes) {
        if (next.has(node)) continue;
        resizeObs.unobserve(node);
        observedResizeNodes.delete(node);
      }
      for (const node of next) {
        if (observedResizeNodes.has(node)) continue;
        resizeObs.observe(node);
        observedResizeNodes.add(node);
      }
    };
    const resizeObs = typeof ResizeObserver === "function" ? new ResizeObserver((entries) => {
      for (const { target } of entries) messageGeometry.delete(target);
      if (entries.some(({ target }) => target === auroraTarget)) syncAuroraSize();
      if (entries.some(({ target }) => target === plMountedCard)) lightRectDirty = true;
      if (entries.some(({ target }) => visibleBubbles.has(target))) queueBubbleLenses();
      if (entries.some(({ target }) => observedResizeNodes.has(target))) refreshAllOptics();
    }) : null;

    const BUSY_COMPOSER_SCOPE = `:is([data-codex-composer-root], ${COMPOSER_SEL}, [data-composer-rail], [data-dream-lg-surface="thread-tray"])`;
    const BUSY_PAGE_SCOPE = '[data-app-shell-active-page], main, [role="main"]';
    const BUSY_TURN_SCOPE = ':is([data-local-conversation-final-assistant], [data-testid^="conversation-turn-"], .thread-scroll-container, .messaging-root)';
    const BUSY_CONTROL_SEL = `:is(button, [role="button"]):is(
      [data-testid="stop"], [data-testid="stop-button"], [data-testid$="-stop-button"], [data-testid="stop-generating-button"],
      [data-testid="steer-button"], [data-testid="composer-steer-button"], [data-testid="cancel-task-button"], [data-composer-navigation-target="stop"],
      [aria-label="Stop" i], [aria-label^="Stop " i], [aria-label="Steer" i], [aria-label^="Steer " i],
      [aria-label="Interrupt" i], [aria-label^="Interrupt " i], [aria-label^="Cancel generation" i], [aria-label="Pause" i],
      [aria-label^="Cancel task" i], [aria-label^="Cancel run" i],
      [aria-label^="停止"], [aria-label^="暂停"], [aria-label^="中断"], [aria-label^="取消生成"], [aria-label^="取消任务"], [aria-label="引导"]
    ):not([data-testid*="voice" i], [aria-label*="voice" i], [aria-label*="record" i], [aria-label*="语音"], [aria-label*="录音"])`;
    const BUSY_GOAL_SEL = '[data-dream-lg-goal-rail]';
    const BUSY_GOAL_SIGNAL_SEL = ':is(button, [role="button"]):is([aria-label="Pause" i], [aria-label^="Pause " i], [aria-label^="暂停"]), [role="progressbar"], .animate-spin, [aria-busy="true"]';
    const BUSY_TURN_ATTRS = ["data-streaming", "data-is-streaming", "data-status", "data-turn-status", "data-agent-running", "data-codex-turn-running", "data-visible"];
    const BUSY_TURN_SEL = `:is([data-message-author-role="assistant"], [data-local-conversation-final-assistant], [data-testid^="conversation-turn-"])[aria-busy="true"],
      [data-streaming="true"], [data-is-streaming="true"], [data-turn-status="in_progress"], [data-turn-status="running"],
      [data-agent-running="true"], [data-codex-turn-running="true"],
      .messaging-root .working-indicator[data-visible="true"],
      :is([data-message-author-role="assistant"], [data-local-conversation-final-assistant], [data-testid^="conversation-turn-"], .thread-scroll-container *)[data-status="in_progress"],
      :is([data-testid="streaming-indicator"], [data-testid="assistant-streaming-indicator"]):not([data-streaming="false"], [data-is-streaming="false"])`;
    const BUSY_SIGNAL_SEL = `${BUSY_CONTROL_SEL}, ${BUSY_TURN_SEL}`;
    const isVisibleBusyNode = (node) => isVisibleMenuNode(node) &&
      !node.closest('[hidden], [aria-hidden="true"]') && getComputedStyle(node).visibility === "visible";
    const isEnabledBusyControl = (node) => isVisibleBusyNode(node) && !node.matches(':disabled, [aria-disabled="true"]');
    let busyStopTimer = 0;
    let busyFadeTimer = 0;
    let busyFrame = 0;
    let runningSurface = null;
    const composerForBusySignal = (signal) => {
      const direct = signal.closest("[data-dream-lg-composer]");
      if (isVisibleBusyNode(direct)) return direct;
      const host = signal.closest('[data-codex-composer-root], [data-dream-lg-surface="rail-host"], [data-dream-lg-surface="thread-tray"]');
      const thread = signal.closest(".thread-scroll-container, .messaging-root")?.parentElement;
      const main = signal.closest('main, [role="main"]');
      const page = signal.closest('[data-app-shell-active-page]');
      for (const scope of new Set([host, thread, main, page])) {
        if (!scope || (page && !page.contains(scope))) continue;
        const composers = [...scope.querySelectorAll("[data-dream-lg-composer]")].filter(isVisibleBusyNode);
        if (composers.length === 1) return composers[0];
        if (composers.includes(runningSurface)) return runningSurface;
      }
      return null;
    };
    const findRunningComposer = () => {
      for (const control of document.querySelectorAll(`:is(${BUSY_COMPOSER_SCOPE}, ${BUSY_TURN_SCOPE}) ${BUSY_CONTROL_SEL}`)) {
        if (!isEnabledBusyControl(control) || control.closest(MENU_OVERLAY_SEL) ||
            control.closest('[data-composer-rail]:not([data-dream-lg-goal-rail])')) continue;
        const composer = composerForBusySignal(control);
        if (composer) return composer;
      }
      for (const signal of document.querySelectorAll(`${BUSY_GOAL_SEL}[aria-busy="true"], ${BUSY_GOAL_SEL} :is(${BUSY_GOAL_SIGNAL_SEL})`)) {
        if (!isEnabledBusyControl(signal)) continue;
        const composer = composerForBusySignal(signal);
        if (composer) return composer;
      }
      for (const turn of document.querySelectorAll(BUSY_TURN_SEL)) {
        if (!turn.closest(BUSY_PAGE_SCOPE) || !isVisibleBusyNode(turn)) continue;
        const composer = composerForBusySignal(turn);
        if (composer) return composer;
      }
      return null;
    };
    // === 1:1 Antigravity Pure-CSS ::after Running-Task Aurora (0.00px perfect alignment on Chat single-line/multi-line, Work & Codex + live wallpaper/theme pearlescent color adaptation!) ===
    let auroraTarget = null;
    let lastAuroraPalKey = "";
    let settledTimer = 0;

    const parseRgbTuple = (commaStr, isDark) => {
      const p = String(commaStr || "").split(",").map(Number);
      if (p.length < 3 || p.some((n) => !Number.isFinite(n))) return isDark ? [180, 162, 238] : [224, 118, 86];
      return [p[0], p[1], p[2]];
    };
    const toAntigravityAuroraRgb = (commaStr, isDark, isPearl = false) => {
      const [r, g, b] = parseRgbTuple(commaStr, isDark);
      const hsl = rgbToHsl({ r, g, b });
      const h = isPearl ? (hsl.h - 14 + 360) % 360 : hsl.h;
      const s = isPearl
        ? Math.max(0.42, Math.min(0.76, hsl.s < 0.14 ? 0.46 : hsl.s * 0.92))
        : Math.max(0.54, Math.min(0.84, hsl.s < 0.14 ? 0.58 : hsl.s * 1.08));
      const l = isPearl
        ? (isDark ? Math.max(0.80, Math.min(0.90, hsl.l + 0.18)) : Math.max(0.78, Math.min(0.88, hsl.l + 0.14)))
        : (isDark ? Math.max(0.64, Math.min(0.74, hsl.l + 0.10)) : Math.max(0.58, Math.min(0.66, hsl.l)));
      return hslToRgbStr(h, s, l);
    };

    const syncAuroraSize = (forcePalette = false) => {
      if (!auroraTarget || !auroraTarget.isConnected) return;
      const r = auroraTarget.getBoundingClientRect();
      if (r.width < 20 || r.height < 16) return;
      const isDark = resolvedShell() === "dark";
      const lp = window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS;
      const useLocal = lp.fxLocalColorSampling !== false;
      const zone = auroraTarget.getAttribute("data-dream-lg-zone") || "";
      const palKey = `${THEME.id || ""}:${isDark ? 1 : 0}:${useLocal ? 1 : 0}:${zone}:${Math.round(r.left / 48)},${Math.round(r.top / 48)},${Math.round(r.width / 48)}:${artAnalysis?.pixelGrid ? 1 : 0}`;
      if (!forcePalette && palKey === lastAuroraPalKey) return;
      lastAuroraPalKey = palKey;

      const spec = sampleLocalSpectrum(r, isDark, useLocal);
      const cB = toAntigravityAuroraRgb(spec[0], isDark, false);
      const cA = toAntigravityAuroraRgb(spec[1] || spec[0], isDark, true);
      auroraTarget.style.setProperty("--ds-aurora-b", cB);
      auroraTarget.style.setProperty("--ds-aurora-a", cA);
    };
    window.__dsLgRefreshAurora = () => syncAuroraSize(true);

    const mountAuroraRotor = (shell) => {
      if (!shell || !shell.isConnected) return;
      const target = shell.matches('[data-dream-lg-zone]')
        ? shell
        : (shell.querySelector('[data-dream-lg-zone="composerWork"], [data-dream-lg-zone="composerChat"], [data-dream-lg-zone="composerCodex"]') || shell);
      if (!target || !target.isConnected) return;
      if (plMountedCard === target || target.contains(plHost)) clearPointLights(true);
      target.removeAttribute("data-dream-lg-settled");
      if (auroraTarget !== target) {
        if (auroraTarget) {
          auroraTarget.style.removeProperty("--ds-aurora-a");
          auroraTarget.style.removeProperty("--ds-aurora-b");
        }
        auroraTarget = target;
        lastAuroraPalKey = "";
      }
      syncAuroraSize(true);
    };
    const unmountAuroraRotor = (emitSettle = false) => {
      const prev = auroraTarget;
      auroraTarget = null;
      lastAuroraPalKey = "";
      if (prev) {
        if (emitSettle && prev.isConnected && !document.hidden) {
          prev.setAttribute("data-dream-lg-settled", "1");
          clearTimeout(settledTimer);
          settledTimer = setTimeout(() => {
            settledTimer = 0;
            prev.removeAttribute("data-dream-lg-settled");
            prev.style.removeProperty("--ds-aurora-a");
            prev.style.removeProperty("--ds-aurora-b");
          }, 720);
        } else {
          prev.removeAttribute("data-dream-lg-settled");
          prev.style.removeProperty("--ds-aurora-a");
          prev.style.removeProperty("--ds-aurora-b");
        }
      }
    };

    const clearRunningComposer = (emitSettle = false) => {
      clearTimeout(busyStopTimer);
      clearTimeout(busyFadeTimer);
      busyStopTimer = busyFadeTimer = 0;
      runningSurface?.removeAttribute("data-dream-lg-running");
      runningSurface = null;
      unmountAuroraRotor(emitSettle);
      root.removeAttribute("data-dream-lg-busy");
    };
    const syncBusyState = (ignoreHidden = false) => {
      if (disposed || (!ignoreHidden && document.hidden)) return;
      if (runningSurface && !isVisibleBusyNode(runningSurface)) clearRunningComposer(false);
      const shell = findRunningComposer();
      if (shell) {
        if (runningSurface && runningSurface !== shell) clearRunningComposer(false);
        clearTimeout(busyStopTimer);
        clearTimeout(busyFadeTimer);
        busyStopTimer = busyFadeTimer = 0;
        runningSurface = shell;
        if (shell.getAttribute("data-dream-lg-running") !== "active") shell.setAttribute("data-dream-lg-running", "active");
        mountAuroraRotor(shell);
        if (root.getAttribute("data-dream-lg-busy") !== "true") root.setAttribute("data-dream-lg-busy", "true");
      } else if (runningSurface?.getAttribute("data-dream-lg-running") === "active" && !busyStopTimer) {
        busyStopTimer = setTimeout(() => {
          busyStopTimer = 0;
          if (!ignoreHidden && document.hidden) return;
          if (findRunningComposer()) {
            syncBusyState(ignoreHidden);
            return;
          }
          if (!isVisibleBusyNode(runningSurface)) {
            clearRunningComposer(false);
            return;
          }
          runningSurface?.setAttribute("data-dream-lg-running", "fade");
          root.removeAttribute("data-dream-lg-busy");
          busyFadeTimer = setTimeout(() => clearRunningComposer(true), 260);
        }, 170);
      }
    };
    window.__dsLgSyncBusy = (ignoreHidden = false) => syncBusyState(Boolean(ignoreHidden));
    const queueBusyState = () => {
      if (busyFrame || document.hidden) return;
      busyFrame = requestAnimationFrame(() => {
        busyFrame = 0;
        syncBusyState();
      });
    };
    const stopFallback = setInterval(() => {
      if (!document.hidden) syncBusyState();
    }, 4000);
    const onBusyVisibilityChange = () => {
      if (opticsRaf) queueBusyState();
      else syncBusyState();
    };
    document.addEventListener("visibilitychange", onBusyVisibilityChange);

    const SIDEBAR_POPUP = '.card-wbKLhh, [role="tooltip"], [class*="Tooltip-"]';
    const SIDEBAR_TRIGGER = '[interestfor], [popovertarget], [aria-controls], [aria-describedby], [style*="anchor-name"]';
    const sidebarPopupTargets = ["interestfor", "popovertarget", "aria-controls", "aria-describedby"];
    const sidebarPreviews = new Map();
    const pendingSidebarPreviews = new Map();
    const clearPreviewPosition = (host) => {
      const frame = pendingSidebarPreviews.get(host);
      if (frame) cancelAnimationFrame(frame);
      pendingSidebarPreviews.delete(host);
      const preview = sidebarPreviews.get(host);
      if (!preview) return;
      const { card } = preview;
      previewSizeObserver?.unobserve(card);
      card.removeAttribute("data-dream-lg-sidebar-preview");
      card.removeAttribute("data-dream-lg-sidebar-preview-positioned");
      card.style.removeProperty("--ds-sidebar-preview-x");
      card.style.removeProperty("--ds-sidebar-preview-y");
      card.style.removeProperty("--ds-sidebar-preview-max-width");
      card.style.removeProperty("--ds-sidebar-preview-max-height");
      sidebarPreviews.delete(host);
    };
    const positionSidebarPreview = ({ card, anchor, sidebar, kind }) => {
      const row = anchor.getBoundingClientRect();
      const side = sidebar.getBoundingClientRect();
      let box = card.getBoundingClientRect();
      if (!box.width || !side.width || !row.width) return;
      const followsTrigger = kind === "tooltip"
        ? box.left >= 4 && box.bottom >= row.top - 12 && box.top <= row.bottom + 12
        : box.left >= side.right - 4;
      if (!card.hasAttribute("data-dream-lg-sidebar-preview-positioned") &&
          followsTrigger && box.top >= side.top - 4 &&
          box.right <= innerWidth && box.bottom <= innerHeight) return;
      const gap = 8;
      setStyleProperty(card, "--ds-sidebar-preview-max-width", `${Math.max(224, innerWidth - side.right - gap * 2)}px`);
      setStyleProperty(card, "--ds-sidebar-preview-max-height", `${Math.max(0, innerHeight - side.top - gap * 2)}px`);
      if (!card.hasAttribute("data-dream-lg-sidebar-preview-positioned")) {
        card.setAttribute("data-dream-lg-sidebar-preview-positioned", "");
      }
      box = card.getBoundingClientRect();
      const x = Math.max(gap, Math.min(side.right + gap, innerWidth - box.width - gap));
      const bottom = Math.max(gap, innerHeight - box.height - gap);
      const y = Math.max(Math.min(side.top + gap, bottom), Math.min(row.top, bottom));
      setStyleProperty(card, "--ds-sidebar-preview-x", `${x}px`);
      setStyleProperty(card, "--ds-sidebar-preview-y", `${y}px`);
    };
    const bindSidebarPreview = (host, source) => {
      if (!host.matches(":popover-open")) return false;
      if (sidebarPreviews.has(host)) return true;
      const card = host.matches(SIDEBAR_POPUP) ? host : host.querySelector(SIDEBAR_POPUP);
      const sidebar = document.querySelector("aside.app-shell-left-panel");
      if (!card || !sidebar) return false;
      const name = getComputedStyle(card).positionAnchor;
      const anchorName = name?.startsWith("--") ? name : getComputedStyle(host).positionAnchor;
      const ids = [host.id, card.id].filter(Boolean);
      const anchor = sidebar.contains(source) ? source : Array.from(sidebar.querySelectorAll(SIDEBAR_TRIGGER)).find(el =>
        el.interestTargetElement === host || el.popoverTargetElement === host ||
        ids.some(id => sidebarPopupTargets.some(attr =>
          el.getAttribute(attr)?.split(/\s+/).includes(id)
        )) || (anchorName?.startsWith("--") && getComputedStyle(el).anchorName?.split(",").some(value => value.trim() === anchorName))
      );
      if (!anchor) return false;
      const kind = card.classList.contains("card-wbKLhh") ? "card" : "tooltip";
      const preview = { card, anchor, sidebar, kind };
      sidebarPreviews.set(host, preview);
      card.setAttribute("data-dream-lg-sidebar-preview", kind);
      positionSidebarPreview(preview);
      previewSizeObserver?.observe(card);
      return true;
    };
    const onSidebarPreviewToggle = (event) => {
      const host = event.target;
      if (!host?.matches?.("[popover]")) return;
      if (event.newState === "closed") {
        clearPreviewPosition(host);
        return;
      }
      if (bindSidebarPreview(host, event.source) || pendingSidebarPreviews.has(host)) return;
      const frame = requestAnimationFrame(() => {
        pendingSidebarPreviews.delete(host);
        bindSidebarPreview(host, event.source);
      });
      pendingSidebarPreviews.set(host, frame);
    };
    const followSidebarPreview = () => {
      for (const [host, preview] of sidebarPreviews) {
        if (!preview.anchor.isConnected || !preview.card.isConnected || !host.matches(":popover-open")) {
          clearPreviewPosition(host);
        } else {
          positionSidebarPreview(preview);
        }
      }
    };
    const previewSizeObserver = typeof ResizeObserver === "function"
      ? new ResizeObserver(followSidebarPreview) : null;
    document.addEventListener("beforetoggle", onSidebarPreviewToggle, true);
    document.addEventListener("toggle", onSidebarPreviewToggle, true);
    document.addEventListener("scroll", followSidebarPreview, { capture: true, passive: true });
    window.addEventListener("resize", followSidebarPreview);
    for (const host of document.querySelectorAll("[popover]:popover-open")) bindSidebarPreview(host);

    // === HarmonyOS 7 Motion Engine: 0px-Blur Crisp Enter + Exit-Only Gaussian Blur Dissolve ===
    const viewEnterAt = new WeakMap();
    const viewEnterTimers = new WeakMap();
    const triggerH7ViewEnter = (el) => {
      if (disposed || reducedMotion || liteMotion || document.hidden) return;
      if (window.__dsCurrentLiveParams?.fxPopTransition === false) return;
      if (!el || !el.isConnected) return;
      const nowMs = performance.now();
      if (nowMs - (viewEnterAt.get(el) || 0) < 160) return;
      viewEnterAt.set(el, nowMs);
      const prevTimer = viewEnterTimers.get(el);
      if (prevTimer) clearTimeout(prevTimer);
      el.removeAttribute("data-dream-lg-view-enter");
      requestAnimationFrame(() => {
        if (disposed || !el.isConnected) return;
        el.setAttribute("data-dream-lg-view-enter", "1");
        const finish = () => {
          el.removeAttribute("data-dream-lg-view-enter");
          el.removeEventListener("animationend", onEnd);
          const tid = viewEnterTimers.get(el);
          if (tid) { clearTimeout(tid); viewEnterTimers.delete(el); }
        };
        const onEnd = (ev) => {
          if (ev.target === el && ev.animationName === "ds-h7-view-enter") finish();
        };
        el.addEventListener("animationend", onEnd);
        viewEnterTimers.set(el, setTimeout(finish, 210));
      });
    };
    const triggerActiveContentViewEnter = (inSettings = false) => {
      if (inSettings) {
        const panel = document.querySelector("[data-settings-panel]");
        if (panel) triggerH7ViewEnter(panel);
        return;
      }
      const activePage = document.querySelector('[data-app-shell-active-page="true"]');
      const target = activePage?.querySelector('.thread-scroll-container, .messaging-root, [role="main"]')
        || activePage
        || document.querySelector('.thread-scroll-container, .messaging-root, main [role="main"]');
      if (target) triggerH7ViewEnter(target);
    };
    // STRICTLY exclude `Codex v` mode dropdown trigger & `Chat | Work` segmented switcher (prevents Codex flash & Work FLIP detach!)
    const onViewSwitchClick = (e) => {
      const target = e.target;
      if (!target || target.closest?.("#codex-dream-skin-plugin-host")) return;
      if (target.closest?.("[data-settings-panel-slug]")) {
        requestAnimationFrame(() => triggerActiveContentViewEnter(true));
        return;
      }
      if (target.closest?.('aside.app-shell-left-panel :is([data-app-action-sidebar-thread-row], [data-sidebar-destination^="builtin:orbit:"], nav a)')) {
        requestAnimationFrame(() => triggerActiveContentViewEnter(false));
      }
    };
    document.addEventListener("click", onViewSwitchClick, { capture: true, passive: true });

    // === HarmonyOS 7 Exit-Only Gaussian Blur Dissolve Controller (Popovers / Menus / Dialogs) ===
    const EXIT_POPUP_SEL = '[popover]:not([role="tooltip"]):not([popover="hint"]):not([data-dream-lg-sidebar-preview]), [data-radix-menu-content], [data-dream-lg-menu], [role="dialog"]';
    const trackedPopups = new Map();
    const exitGhostFired = new WeakSet();
    const activeExitGhosts = new Set();

    const findExitPopupHost = (el) => {
      if (!(el instanceof Element)) return null;
      if (el.closest?.('#codex-dream-skin-plugin-host, [data-dream-motion-overlay]')) return null;
      const host = el.closest?.('[popover]:not([role="tooltip"]):not([popover="hint"]):not([data-dream-lg-sidebar-preview])')
        || el.closest?.('[data-radix-menu-content], [data-dream-lg-menu], [role="dialog"]')
        || (el.matches?.(EXIT_POPUP_SEL) ? el : null);
      if (!host || host.closest?.('#codex-dream-skin-plugin-host, [data-dream-motion-overlay]')) return null;
      return host;
    };

    const countSubtreeElements = (node, limit = 140) => {
      let count = 0;
      const stack = [node];
      while (stack.length > 0) {
        const cur = stack.pop();
        for (let ch = cur.firstElementChild; ch; ch = ch.nextElementSibling) {
          count += 1;
          if (count > limit) return count;
          if (ch.firstElementChild) stack.push(ch);
        }
      }
      return count;
    };

    const sanitizeExitClone = (host) => {
      try {
        if (!host || countSubtreeElements(host, 140) > 140) return null;
        const frag = document.createDocumentFragment();
        for (const child of host.childNodes) {
          if (child.nodeType === 1 && child.hasAttribute("data-dream-motion-overlay")) continue;
          const clone = child.cloneNode(true);
          if (clone.nodeType === 1) {
            for (const bad of clone.querySelectorAll("script, style, iframe, video, canvas, [data-dream-motion-overlay]")) bad.remove();
            const stripAttrs = (node) => {
              for (const a of ["id", "name", "popover", "role", "tabindex", "autofocus", "data-testid", "data-radix-menu-content", "data-dream-lg-zone", "data-dream-lg-menu", "data-state"]) {
                node.removeAttribute(a);
              }
            };
            stripAttrs(clone);
            for (const d of clone.querySelectorAll("[id], [role], [popover], [data-testid], [data-dream-lg-zone], [data-dream-lg-menu], [data-radix-menu-content]")) stripAttrs(d);
          }
          frag.appendChild(clone);
        }
        return frag;
      } catch {
        return null;
      }
    };

    const capturePopupSnapshot = (host, ignoreOpacity = false) => {
      if (!host?.isConnected) return null;
      const rect = host.getBoundingClientRect();
      if (rect.width < 56 || rect.height < 36 || rect.width > window.innerWidth * 0.96 || rect.height > window.innerHeight * 0.96) return null;
      const cs = getComputedStyle(host);
      if (cs.display === "none" || cs.visibility === "hidden" || (!ignoreOpacity && parseFloat(cs.opacity || "1") < 0.08)) return null;
      return {
        left: rect.left,
        top: rect.top,
        w: rect.width,
        h: rect.height,
        br: cs.borderRadius || "16px",
        bg: cs.background && cs.background !== "none" ? cs.background : (resolvedShell() === "dark" ? "rgba(22, 26, 40, 0.74)" : "rgba(255, 255, 255, 0.72)"),
        border: cs.border || "1px solid rgba(255,255,255,0.28)",
        shadow: cs.boxShadow && cs.boxShadow !== "none" ? cs.boxShadow : "0 16px 38px rgba(10, 14, 26, 0.24)",
        backdrop: cs.backdropFilter && cs.backdropFilter !== "none" ? cs.backdropFilter : "blur(14px) saturate(1.35)",
        color: cs.color || "inherit",
        font: cs.font || "inherit",
        padding: cs.padding || "0",
        display: cs.display === "flex" || cs.display === "grid" ? cs.display : "block",
        flexDirection: cs.flexDirection || "column",
        gap: cs.gap || "0",
        cloneFragment: sanitizeExitClone(host),
      };
    };

    const trackOpenPopup = (host) => {
      if (!host || disposed || reducedMotion || liteMotion) return;
      exitGhostFired.delete(host);
      // Register immediately so even <180ms fast-dismissal or Escape during ds-h7-pop-open (opacity:0 frame 1) is always tracked!
      if (!trackedPopups.has(host)) trackedPopups.set(host, null);
      const captureNow = (ignoreOp) => {
        if (disposed || !host.isConnected || exitGhostFired.has(host)) return;
        const snap = capturePopupSnapshot(host, ignoreOp);
        if (snap) trackedPopups.set(host, snap);
      };
      requestAnimationFrame(() => captureNow(true));
      setTimeout(() => captureNow(false), 195);
    };

    const spawnExitBlurGhost = (host, cachedSnap = null) => {
      if (disposed || reducedMotion || liteMotion || document.hidden) return;
      if (window.__dsCurrentLiveParams?.fxPopTransition === false) return;
      if (!host || exitGhostFired.has(host)) return;
      exitGhostFired.add(host);
      trackedPopups.delete(host);
      const snap = cachedSnap || capturePopupSnapshot(host);
      if (!snap || snap.w < 56 || snap.h < 36) return;
      while (activeExitGhosts.size >= 2) {
        const oldest = activeExitGhosts.values().next().value;
        oldest?.remove();
        activeExitGhosts.delete(oldest);
      }
      const ghost = document.createElement("div");
      ghost.className = "ds-h7-exit-ghost";
      ghost.setAttribute("aria-hidden", "true");
      ghost.setAttribute("data-dream-motion-overlay", "exit-ghost");
      ghost.style.cssText = `position:fixed;left:${snap.left.toFixed(1)}px;top:${snap.top.toFixed(1)}px;width:${snap.w.toFixed(1)}px;height:${snap.h.toFixed(1)}px;border-radius:${snap.br};background:${snap.bg};border:${snap.border};box-shadow:${snap.shadow};backdrop-filter:${snap.backdrop};-webkit-backdrop-filter:${snap.backdrop};color:${snap.color};font:${snap.font};padding:${snap.padding};display:${snap.display};flex-direction:${snap.flexDirection};gap:${snap.gap};overflow:hidden;pointer-events:none;user-select:none;box-sizing:border-box;z-index:2147482995;margin:0;`;
      if (snap.cloneFragment) ghost.appendChild(snap.cloneFragment);
      (document.body || root).appendChild(ghost);
      activeExitGhosts.add(ghost);
      const done = () => {
        if (ghost.parentNode) ghost.remove();
        activeExitGhosts.delete(ghost);
      };
      ghost.addEventListener("animationend", done, { once: true });
      setTimeout(done, 290);
    };

    const onExitPopupToggle = (e) => {
      const host = findExitPopupHost(e.target);
      if (!host) return;
      if (e.newState === "open") {
        trackOpenPopup(host);
        syncSurfaceMarkers();
        requestAnimationFrame(() => { if (!disposed) refreshAllOptics(0); });
      } else if (e.newState === "closed") {
        const liveSnap = capturePopupSnapshot(host) || trackedPopups.get(host) || null;
        spawnExitBlurGhost(host, liveSnap);
      }
    };
    const refreshTrackedPopupsBeforeDismiss = () => {
      if (disposed || reducedMotion || liteMotion) return;
      for (const node of document.querySelectorAll(EXIT_POPUP_SEL)) {
        const h = findExitPopupHost(node);
        if (h && !trackedPopups.has(h) && !exitGhostFired.has(h)) trackedPopups.set(h, null);
      }
      if (!trackedPopups.size) return;
      for (const host of Array.from(trackedPopups.keys())) {
        if (!host.isConnected) {
          trackedPopups.delete(host);
          continue;
        }
        const snap = capturePopupSnapshot(host, true);
        if (snap) trackedPopups.set(host, snap);
      }
    };
    const onExitKeyDown = (e) => { if (e.key === "Escape") refreshTrackedPopupsBeforeDismiss(); };
    document.addEventListener("beforetoggle", onExitPopupToggle, true);
    document.addEventListener("pointerdown", refreshTrackedPopupsBeforeDismiss, { capture: true, passive: true });
    document.addEventListener("keydown", onExitKeyDown, { capture: true, passive: true });

    const domObs = new MutationObserver((records) => {
      let layoutChanged = false;
      let switcherModeToggleOnly = false;
      let controlsChanged = false;
      let menuChanged = false;
      let messagesRemoved = false;
      let viewSwitchedEl = null;
      const changedTracks = new Set();
      let newMenuRow = null;
      for (const rec of records) {
        const target = rec.target;
        if (rec.type === "childList" && [...rec.addedNodes, ...rec.removedNodes].every(n =>
          n === capsule || n === plHost || (n.nodeType === 1 && n.hasAttribute("data-dream-motion-overlay")))) continue;
        if (rec.attributeName === "aria-current" || rec.attributeName === "aria-selected" || rec.attributeName === "data-highlighted") {
          if (target.matches(rowSelector) && target.closest(rowScope)) {
            const value = target.getAttribute(rec.attributeName);
            if (value !== null && value !== "false") newMenuRow = target;
          }
          if (rec.attributeName !== "aria-selected") continue;
        }
        if (target.closest?.("#codex-dream-skin-plugin-host, #ds-lg-svg-defs, #ds-lg-fx-canvas, [data-dream-motion-overlay], .ProseMirror, [contenteditable='true']")) continue;
        if (target.closest?.(MENU_OVERLAY_SEL) || target.matches?.('[data-composer-navigation-target="add-context"]')) menuChanged = true;
        if (rec.type === "attributes") {
          const track = target.closest?.('[role="group"], [role="tablist"], [role="radiogroup"]');
          if (track && activeSegTracks.has(track)) changedTracks.add(track);
          const name = rec.attributeName;
          if (name === "data-state") {
            const popHost = findExitPopupHost(target);
            if (popHost) {
              const st = target.getAttribute("data-state");
              if (st === "open") {
                trackOpenPopup(popHost);
                syncSurfaceMarkers();
              } else if (st === "closed") spawnExitBlurGhost(popHost, capturePopupSnapshot(popHost) || trackedPopups.get(popHost) || null);
            }
          }
          if (name === "data-app-shell-active-page" && target.getAttribute("data-app-shell-active-page") === "true") {
            viewSwitchedEl = target;
          }
          if (name === "data-app-shell-active-page" || name === "inert" ||
              (target.closest?.(BUSY_PAGE_SCOPE) && (name === "aria-busy" || BUSY_TURN_ATTRS.includes(name))) ||
              ((target.closest?.(BUSY_COMPOSER_SCOPE) || target.closest?.(BUSY_TURN_SCOPE)) && target.matches('button, [role="button"]')) ||
              ((name === "hidden" || name === "aria-hidden" || name === "data-testid") &&
                (target.matches(BUSY_SIGNAL_SEL) || target.closest?.(BUSY_GOAL_SEL) ||
                  (runningSurface && target.contains(runningSurface))))) controlsChanged = true;
          if (name === "aria-label" && (target.closest?.("[data-composer-rail]") || target.matches?.('aside button[aria-label*="切换模式"]'))) layoutChanged = true;
          if (name === "aria-pressed" && track) {
            switcherModeToggleOnly = true;
            layoutChanged = true;
          } else if (name === "aria-expanded" || name === "data-composer-utility-bar-variant" || name === "data-app-shell-active-page" || name === "inert") {
            layoutChanged = true;
          }
          continue;
        }
        if (target.closest?.(BUSY_COMPOSER_SCOPE)) {
          controlsChanged = true;
          layoutChanged = true;
        }
        for (const n of rec.addedNodes) {
          if (n.nodeType !== 1 || n.matches("#ds-lg-svg-defs, #ds-lg-fx-canvas, #codex-dream-skin-plugin-host, [data-dream-motion-overlay]")) continue;
          const addedPop = n.matches(EXIT_POPUP_SEL) ? n : n.querySelector(EXIT_POPUP_SEL);
          if (addedPop) {
            const popHost = findExitPopupHost(addedPop);
            if (popHost) trackOpenPopup(popHost);
            // Tag bottom-left Quota/Avatar popovers synchronously (0ms) before first paint so ZERO blurred flash occurs!
            if (addedPop.matches?.("[data-radix-menu-content], [popover]") || n.querySelector?.("[data-radix-menu-content]")) {
              syncSurfaceMarkers();
            }
          }
          if (!controlsChanged && (n.matches(BUSY_SIGNAL_SEL) || n.querySelector(BUSY_SIGNAL_SEL))) controlsChanged = true;
          if (!n.matches(OPTICS_STRUCTURAL_SEL) && !n.querySelector(OPTICS_STRUCTURAL_SEL)) continue;
          layoutChanged = true;
          syncBubbleNodes(n);
          if (n.matches(MENU_OVERLAY_SEL) || n.querySelector(MENU_OVERLAY_SEL)) menuChanged = true;
          if (n.matches(COMPOSER_SEL) || n.querySelector(COMPOSER_SEL)) controlsChanged = true;
        }
        for (const n of rec.removedNodes) {
          if (n.nodeType !== 1 || n.matches("#ds-lg-svg-defs, #ds-lg-fx-canvas, #codex-dream-skin-plugin-host, [data-dream-motion-overlay]")) continue;
          if (trackedPopups.size) {
            for (const [host, snap] of Array.from(trackedPopups.entries())) {
              if (host === n || n.contains(host)) spawnExitBlurGhost(host, snap);
            }
          }
          if (!controlsChanged && (n.matches(BUSY_SIGNAL_SEL) || n.querySelector(BUSY_SIGNAL_SEL))) controlsChanged = true;
          if (!n.matches(OPTICS_STRUCTURAL_SEL) && !n.querySelector(OPTICS_STRUCTURAL_SEL)) continue;
          layoutChanged = true;
          if (n.matches(MESSAGE_LENS_SEL) || n.querySelector(MESSAGE_LENS_SEL)) messagesRemoved = true;
          if (n.matches(MENU_OVERLAY_SEL) || n.querySelector(MENU_OVERLAY_SEL)) menuChanged = true;
          if (n.matches(COMPOSER_SEL) || n.querySelector(COMPOSER_SEL)) controlsChanged = true;
        }
      }
      if (newMenuRow?.isConnected) {
        moveCapsule({ target: newMenuRow });
      }
      if (viewSwitchedEl?.isConnected) {
        triggerH7ViewEnter(viewSwitchedEl);
      }
      for (const track of changedTracks) syncSegmentedTrack(track, true);
      if (messagesRemoved) {
        pruneBubbleNodes();
        queueBubbleLenses();
      }
      if (layoutChanged || menuChanged) {
        if (switcherModeToggleOnly && !menuChanged) {
          // Run zone marker sync synchronously (0ms) so composerChat <-> composerWork swaps on exact React commit frame before Framer Motion FLIP,
          // then re-sync docked rail clip-paths after Framer Motion FLIP settles (~340ms & ~560ms) so workRail hugs composerWork to 0.00px!
          syncSurfaceMarkers();
          refreshAllOptics(55);
          setTimeout(() => { if (!disposed) syncDockedRailClipPaths(); }, 340);
          setTimeout(() => { if (!disposed) syncDockedRailClipPaths(); }, 560);
        } else {
          refreshAllOptics(0);
        }
        rescanSegTracks();
      }
      if (controlsChanged) queueBusyState();
    });
    domObs.observe(document.body || root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-current", "data-highlighted", "aria-selected", "aria-checked", "aria-pressed", "aria-label", "aria-expanded", "aria-busy", "aria-disabled", "aria-hidden", "disabled", "hidden", "data-testid", "data-composer-utility-bar-variant", "data-state", "data-app-shell-active-page", "inert", ...BUSY_TURN_ATTRS],
    });

    syncSurfaceMarkers();
    syncComposerMenuMarkers();
    syncSvgLenses();
    syncBubbleNodes();
    syncBubbleLenses();
    rescanSegTracks();
    syncBusyState();
    refreshAllOptics();

    const resetPressAndFx = () => {
      for (const el of new Set([...springNodes.keys(), activePress?.el])) {
        if (!el) continue;
        el.style.removeProperty("--ds-lg-press-scale");
        pressStates.delete(el);
      }
      springNodes.clear();
      activePress = null;
      particles.length = 0;
      hoverSheenAlpha = 0;
      clearFx();
    };
    const updateMotionMode = () => {
      const p = window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS;
      const flags = resolveMotionFlags();
      reducedMotion = flags.reduced;
      liteMotion = flags.lite;
      root.setAttribute("data-dream-lg-motion", reducedMotion ? "reduced" : (liteMotion ? "lite" : "full"));
      root.setAttribute("data-dream-lg-comet", p.fxCometFlow !== false && !reducedMotion ? "on" : "off");
      root.setAttribute("data-dream-lg-pop", p.fxPopTransition !== false && !reducedMotion ? "on" : "off");
      const resp = (p.springResponse ?? 13) / 100;
      const damp = (p.springDamping ?? 82) / 100;
      root.style.setProperty("--ds-lg-spring-responsive", solveSpringLinear(resp, damp, 30));
      root.style.setProperty("--ds-lg-spring-settle", solveSpringLinear(Math.min(0.48, resp * 2.1), Math.max(0.6, damp * 0.94), 34));
      root.style.setProperty("--ds-lg-spring-press", solveSpringLinear(Math.max(0.09, resp * 1.15), Math.max(0.62, damp * 0.90), 28));
      root.style.setProperty("--ds-lg-spring-switcher", solveSpringLinear(Math.max(0.10, resp * 1.35), Math.max(0.65, damp * 0.96), 32));
      if (reducedMotion || liteMotion || p.fxMagneticHover === false) clearCapsule();
      if (reducedMotion || liteMotion) {
        resetPressAndFx();
        for (const [track, st] of segSprings) {
          track.style.setProperty("--ds-lg-seg-x", st.tx + "px");
          track.style.setProperty("--ds-lg-seg-w", st.tw + "px");
          track.style.setProperty("--ds-lg-seg-sx", "1");
        }
        segSprings.clear();
      } else {
        lastAmbientScan = 0;
        localColorCache.clear();
      }
    };
    reducedMotionQuery?.addEventListener("change", updateMotionMode);
    window.__dsLgApplyLiveParams = () => {
      updateMotionMode();
      syncSvgLenses(false);
      refreshGpuTiles();
      syncAuroraSize(true);
      if (messageRefractionState !== JSON.stringify(getMessageOptics())) queueBubbleLenses();
    };

    const cleanupFn = () => {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(gpuTileRaf);
      gpuTileQueue.length = 0;
      for (const el of [...gpuActiveTiles.keys()]) {
        el.removeAttribute("data-dream-lg-gpu");
        el.style.removeProperty("--ds-lg-gpu-bg");
      }
      gpuActiveTiles.clear();
      for (const url of gpuAllBlobUrls) {
        try { URL.revokeObjectURL(url); } catch {}
      }
      gpuAllBlobUrls.clear();
      try {
        if (gl) {
          if (gpuArtTex) gl.deleteTexture(gpuArtTex);
          if (gpuArtBuf) gl.deleteBuffer(gpuArtBuf);
          if (gpuProgram) gl.deleteProgram(gpuProgram);
          gl.getExtension("WEBGL_lose_context")?.loseContext();
        }
      } catch {}
      reducedMotionQuery?.removeEventListener("change", updateMotionMode);
      document.removeEventListener("visibilitychange", onVisChangeFx);
      document.removeEventListener("scroll", onLightScroll, true);
      document.removeEventListener("click", onViewSwitchClick, true);
      document.removeEventListener("beforetoggle", onExitPopupToggle, true);
      document.removeEventListener("pointerdown", refreshTrackedPopupsBeforeDismiss, true);
      document.removeEventListener("keydown", onExitKeyDown, true);
      for (const ghost of activeExitGhosts) ghost.remove();
      activeExitGhosts.clear();
      trackedPopups.clear();
      clearCapsule();
      document.removeEventListener("pointerover", moveCapsule);
      document.removeEventListener("pointerout", onCapsuleLeave);
      document.documentElement.removeEventListener("pointerleave", fadeOutCapsule);
      window.removeEventListener("blur", fadeOutCapsule);
      document.removeEventListener("focusin", moveCapsule);
      document.removeEventListener("scroll", onCapsuleScroll, true);
      document.removeEventListener("pointerdown", clearCapsule);
      resetPressAndFx();
      clearPointLights(true);
      unmountAuroraRotor();
      for (const el of document.querySelectorAll("[data-dream-lg-view-enter]")) el.removeAttribute("data-dream-lg-view-enter");
      clearTimeout(opticsDeferTimer);
      cancelAnimationFrame(fxRaf);
      cancelAnimationFrame(springRaf);
      cancelAnimationFrame(segRaf);
      cancelAnimationFrame(opticsRaf);
      cancelAnimationFrame(bubbleRaf);
      cancelAnimationFrame(busyFrame);
      clearRunningComposer();
      root.removeAttribute("data-dream-lg-palette");
      root.removeAttribute("data-dream-lg-comet");
      root.removeAttribute("data-dream-lg-pop");
      document.removeEventListener("visibilitychange", onBusyVisibilityChange);
      document.removeEventListener("beforetoggle", onSidebarPreviewToggle, true);
      document.removeEventListener("toggle", onSidebarPreviewToggle, true);
      document.removeEventListener("scroll", followSidebarPreview, true);
      window.removeEventListener("resize", followSidebarPreview);
      for (const host of pendingSidebarPreviews.keys()) clearPreviewPosition(host);
      for (const host of sidebarPreviews.keys()) clearPreviewPosition(host);
      previewSizeObserver?.disconnect();
      document.removeEventListener("input", onMenuInput);
      bubbleIntersection?.disconnect();
      for (const node of watchedBubbles) {
        releaseBubbleLens(node);
        node.removeAttribute("data-dream-lg-output-card");
        node.removeAttribute("data-dream-lg-user-bubble");
      }
      for (const { slot, activeEls } of slotNodes.values()) {
        for (const el of activeEls) {
          el.removeAttribute("data-dream-lg-filter");
          el.style.removeProperty(slot.cssVar);
        }
      }
      for (const node of document.querySelectorAll("[data-dream-lg-menu], [data-dream-lg-goal-rail], [data-dream-lg-goal-item], [data-dream-lg-composer], [data-dream-lg-zone], [data-dream-lg-dil-card], [data-dream-lg-lib-card], [data-dream-lg-lib-create], [data-dream-lg-page-card], [data-dream-lg-switcher], [data-dream-lg-radiogroup]")) {
        for (const a of [
          "data-dream-lg-menu", "data-dream-lg-goal-rail", "data-dream-lg-goal-item",
          "data-dream-lg-composer", "data-dream-lg-composer-static", "data-dream-lg-composer-card",
          "data-dream-lg-zone", "data-dream-lg-dil-card", "data-dream-lg-lib-card",
          "data-dream-lg-lib-create", "data-dream-lg-page-card", "data-dream-lg-switcher", "data-dream-lg-radiogroup",
        ]) node.removeAttribute(a);
        node.style.removeProperty("--ds-lg-lens-attach");
        node.style.removeProperty("--ds-rail-dock-clip");
        delete node.dataset.dsDockClip;
      }
      clearInterval(stopFallback);
      resizeObs?.disconnect();
      domObs.disconnect();
      document.removeEventListener("scroll", onCapsuleScroll, true);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerout", onPointerOut);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUpOrCancel);
      window.removeEventListener("blur", onPointerUpOrCancel);
      window.removeEventListener("pointercancel", onPointerUpOrCancel);
      window.removeEventListener("resize", sizeFxCanvas);
      clearTimeout(settledTimer);
      clearHoverCard();
      delete window.__dsLgApplyLiveParams;
      delete window.__dsLgRefreshAurora;
      delete window.__dsLgSyncBusy;
      delete window.__dsLgQueueOptics;
      delete window.__dsLgBuildSnell;
      delete window.__dsLgSetFilterOptics;
    };
    window.__dsLgEditionCleanup = cleanupFn;
    harmonyCleanup = () => teardownLiquidGlassEdition();
  };

  try {
    if (isLiquidGlassEdition()) {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initLiquidGlassEdition, { once: true });
      } else {
        initLiquidGlassEdition();
      }
    } else {
      teardownLiquidGlassEdition();
    }
  } catch (e) {}

  // === Live Optical Parameters Engine v4 (0ms rAF · 10-Dim Optics · 18 Granular Zones · ZERO minBlur) ===
  const ZONE_OPTICS = {
    composerChat:  { hi: 0.17, mid: 0.042, lo: 0.105, blurSpan: 2.2, rim: 0.22, darkHi: 0.12, darkMid: 0.17, darkLo: 0.23, darkRim: 0.27 },
    composerWork:  { hi: 0.17, mid: 0.042, lo: 0.105, blurSpan: 2.2, rim: 0.22, darkHi: 0.12, darkMid: 0.17, darkLo: 0.23, darkRim: 0.27 },
    workRail:      { hi: 0.16, mid: 0.040, lo: 0.100, blurSpan: 2.0, rim: 0.22, darkHi: 0.12, darkMid: 0.17, darkLo: 0.23, darkRim: 0.26 },
    composerCodex: { hi: 0.17, mid: 0.042, lo: 0.105, blurSpan: 2.2, rim: 0.22, darkHi: 0.12, darkMid: 0.17, darkLo: 0.23, darkRim: 0.27 },
    codexRail:     { hi: 0.16, mid: 0.040, lo: 0.100, blurSpan: 2.0, rim: 0.22, darkHi: 0.12, darkMid: 0.17, darkLo: 0.23, darkRim: 0.26 },
    header:        { hi: 0.16, mid: 0.030, lo: 0.085, blurSpan: 2.0, rim: 0.14, darkHi: 0.07, darkMid: 0.09, darkLo: 0.14, darkRim: 0.18 },
    switcher:      { hi: 0.18, mid: 0.042, lo: 0.105, blurSpan: 2.2, rim: 0.20, darkHi: 0.13, darkMid: 0.18, darkLo: 0.24, darkRim: 0.26 },
    sidebar:       { hi: 0.17, mid: 0.048, lo: 0.105, blurSpan: 3.6, rim: 0.18, darkHi: 0.11, darkMid: 0.18, darkLo: 0.23, darkRim: 0.24 },
    bubble:        { hi: 0.19, mid: 0.052, lo: 0.120, blurSpan: 2.2, rim: 0.19, darkHi: 0.12, darkMid: 0.19, darkLo: 0.26, darkRim: 0.25 },
    writing:       { hi: 0.20, mid: 0.056, lo: 0.125, blurSpan: 2.8, rim: 0.19, darkHi: 0.12, darkMid: 0.20, darkLo: 0.28, darkRim: 0.25 },
    agentCard:     { hi: 0.20, mid: 0.056, lo: 0.125, blurSpan: 2.8, rim: 0.19, darkHi: 0.12, darkMid: 0.20, darkLo: 0.27, darkRim: 0.25 },
    library:       { hi: 0.19, mid: 0.052, lo: 0.120, blurSpan: 2.6, rim: 0.19, darkHi: 0.12, darkMid: 0.19, darkLo: 0.26, darkRim: 0.25 },
    cards:         { hi: 0.19, mid: 0.055, lo: 0.120, blurSpan: 3.2, rim: 0.18, darkHi: 0.11, darkMid: 0.18, darkLo: 0.25, darkRim: 0.24 },
    slash:         { hi: 0.24, mid: 0.085, lo: 0.165, blurSpan: 4.0, rim: 0.20, darkHi: 0.22, darkMid: 0.28, darkLo: 0.34, darkRim: 0.26, darkTint: ["26 32 48", "18 24 38", "14 18 28"] },
    attach:        { hi: 0.24, mid: 0.085, lo: 0.165, blurSpan: 4.0, rim: 0.20, darkHi: 0.22, darkMid: 0.28, darkLo: 0.34, darkRim: 0.26, darkTint: ["26 32 48", "18 24 38", "14 18 28"] },
    sidebarPop:    { hi: 0.24, mid: 0.085, lo: 0.165, blurSpan: 4.0, rim: 0.20, darkHi: 0.22, darkMid: 0.28, darkLo: 0.34, darkRim: 0.26, darkTint: ["26 32 48", "18 24 38", "14 18 28"] },
    popover:       { hi: 0.24, mid: 0.085, lo: 0.165, blurSpan: 4.0, rim: 0.20, darkHi: 0.22, darkMid: 0.28, darkLo: 0.34, darkRim: 0.26, darkTint: ["26 32 48", "18 24 38", "14 18 28"] },
    settings:      { hi: 0.20, mid: 0.062, lo: 0.130, blurSpan: 4.6, rim: 0.20, darkHi: 0.14, darkMid: 0.21, darkLo: 0.28, darkRim: 0.26 },
    studio:        { hi: 0.42, mid: 0.220, lo: 0.320, blurSpan: 8.0, rim: 0.18, darkHi: 0.56, darkMid: 0.44, darkLo: 0.52, darkRim: 0.26, darkTint: ["22 27 42", "14 18 29", "16 22 36"] },
    composer:      { hi: 0.17, mid: 0.042, lo: 0.105, blurSpan: 2.2, rim: 0.22, darkHi: 0.12, darkMid: 0.17, darkLo: 0.23, darkRim: 0.27 },
    rail:          { hi: 0.16, mid: 0.040, lo: 0.100, blurSpan: 2.0, rim: 0.22, darkHi: 0.12, darkMid: 0.17, darkLo: 0.23, darkRim: 0.26 },
  };

  const buildFresnelRimGrad = (zp, isDark) => {
    const angle = Math.round(zp.lightAngle ?? 135);
    const sharp = Math.max(0, Math.min(100, zp.sharpness ?? 68)) / 100;
    const specGain = Math.max(0.2, Math.min(1.6, (zp.specular ?? 115) / 100));
    const dispNorm = Math.max(0, Math.min(1, ((zp.dispersion ?? 32) - 42) / 58));
    const peakA = Math.min(1, (isDark ? 0.96 : 0.98) * specGain);
    const secA = Math.min(0.95, (isDark ? 0.68 : 0.82) * specGain);
    const midA = Math.max(0.08, (isDark ? 0.16 : 0.20) * (1.25 - sharp * 0.75));
    const s1 = Math.round(28 - sharp * 16);
    const s2 = Math.round(48 - sharp * 10);
    const s3 = Math.round(58 + sharp * 12);
    const s4 = Math.round(78 + sharp * 12);
    // Clean pure-white optical specular bevel by default (matching Antigravity's crisp white crystal rim without pink/orange wireframes!);
    // subtle chromatic prism tint engages only when user explicitly raises dispersion > 42%.
    if (dispNorm < 0.06) {
      return `linear-gradient(${angle}deg, rgb(255 255 255 / ${peakA.toFixed(2)}) 0%, rgb(255 255 255 / ${(peakA * 0.42).toFixed(2)}) ${s1}%, rgb(255 255 255 / ${midA.toFixed(2)}) ${s2}%, rgb(255 255 255 / ${(midA * 0.72).toFixed(2)}) ${s3}%, rgb(255 255 255 / ${(secA * 0.56).toFixed(2)}) ${s4}%, rgb(255 255 255 / ${secA.toFixed(2)}) 100%)`;
    }
    const p1A = Math.min(0.82, peakA * (0.34 + 0.30 * dispNorm));
    const p2A = Math.min(0.76, secA * (0.38 + 0.30 * dispNorm));
    const p3A = Math.min(0.86, secA * (0.64 + 0.20 * dispNorm));
    return `linear-gradient(${angle}deg, rgb(255 255 255 / ${peakA.toFixed(2)}) 0%, rgb(var(--ds-lg-prism-a, 255 255 255) / ${p1A.toFixed(2)}) ${s1}%, rgb(255 255 255 / ${midA.toFixed(2)}) ${s2}%, rgb(var(--ds-lg-prism-c, 255 255 255) / ${(midA * (0.85 + 0.50 * dispNorm)).toFixed(2)}) ${s3}%, rgb(var(--ds-lg-prism-b, 255 255 255) / ${p2A.toFixed(2)}) ${s4}%, rgb(255 255 255 / ${p3A.toFixed(2)}) 100%)`;
  };

  const computeZoneBlurPx = (blurVal, span) => {
    const b = Math.max(0, Math.min(200, Number(blurVal) || 0));
    if (b <= 0) return 0;
    return b <= 100 ? (b / 100) * span : span + ((b - 100) / 100) * 12;
  };

  const normalizeClientLiveParams = (raw = {}) => {
    const num = (v, min, max, d) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.round(Math.min(max, Math.max(min, n))) : d;
    };
    const boolOr = (v, d) => (typeof v === "boolean" ? v : d);
    const alphaFallback = typeof THEME.userTransparency === "number" ? THEME.userTransparency : DEFAULT_LIVE_PARAMS.transparency;
    const zones = {};
    if (raw.zones && typeof raw.zones === "object" && !Array.isArray(raw.zones)) {
      for (const z of LIQUID_ZONES) {
        const zRaw = raw.zones[z];
        if (!zRaw || typeof zRaw !== "object" || Array.isArray(zRaw)) continue;
        const entry = {};
        if (zRaw.tint !== undefined && zRaw.tint !== null) {
          entry.tint = num(zRaw.tint, 0, 100, 100 - alphaFallback);
          entry.transparency = 100 - entry.tint;
        } else if (zRaw.transparency !== undefined && zRaw.transparency !== null) {
          entry.transparency = num(zRaw.transparency, 0, 100, alphaFallback);
          entry.tint = 100 - entry.transparency;
        }
        const zb = zRaw.blur ?? zRaw.blurScale;
        if (zb !== undefined && zb !== null) { entry.blur = num(zb, 0, 200, DEFAULT_LIVE_PARAMS.blur); entry.blurScale = entry.blur; }
        const zr = zRaw.refract ?? zRaw.refractScale;
        if (zr !== undefined && zr !== null) { entry.refract = num(zr, 0, 200, DEFAULT_LIVE_PARAMS.refract); entry.refractScale = entry.refract; }
        const zrim = zRaw.rimLight ?? zRaw.rimIntensity;
        if (zrim !== undefined && zrim !== null) { entry.rimLight = num(zrim, 0, 200, DEFAULT_LIVE_PARAMS.rimLight); entry.rimIntensity = entry.rimLight; }
        if (zRaw.strength !== undefined && zRaw.strength !== null) entry.strength = num(zRaw.strength, 0, 200, DEFAULT_LIVE_PARAMS.strength);
        if (zRaw.dispersion !== undefined && zRaw.dispersion !== null) entry.dispersion = num(zRaw.dispersion, 0, 100, DEFAULT_LIVE_PARAMS.dispersion);
        if (zRaw.specular !== undefined && zRaw.specular !== null) entry.specular = num(zRaw.specular, 0, 200, DEFAULT_LIVE_PARAMS.specular);
        if (zRaw.lightAngle !== undefined && zRaw.lightAngle !== null) entry.lightAngle = num(zRaw.lightAngle, 0, 360, DEFAULT_LIVE_PARAMS.lightAngle);
        if (zRaw.sharpness !== undefined && zRaw.sharpness !== null) entry.sharpness = num(zRaw.sharpness, 0, 100, DEFAULT_LIVE_PARAMS.sharpness);
        if (zRaw.bevelWidth !== undefined && zRaw.bevelWidth !== null) entry.bevelWidth = num(zRaw.bevelWidth, 20, 200, DEFAULT_LIVE_PARAMS.bevelWidth);
        if (Object.keys(entry).length > 0) zones[z] = entry;
      }
    }
    const tint = raw.tint !== undefined && raw.tint !== null
      ? num(raw.tint, 0, 100, 100 - alphaFallback)
      : 100 - num(raw.transparency ?? alphaFallback, 0, 100, alphaFallback);
    const transparency = 100 - tint;
    const blur = num(raw.blur ?? raw.blurScale, 0, 200, DEFAULT_LIVE_PARAMS.blur);
    const refract = num(raw.refract ?? raw.refractScale, 0, 200, DEFAULT_LIVE_PARAMS.refract);
    const rimLight = num(raw.rimLight ?? raw.rimIntensity, 0, 200, DEFAULT_LIVE_PARAMS.rimLight);
    return {
      transparency,
      refractScale: refract,
      blurScale: blur,
      rimIntensity: rimLight,
      glassStyle: ["crystal", "smoked", "pure"].includes(raw.glassStyle) ? raw.glassStyle : DEFAULT_LIVE_PARAMS.glassStyle,
      blur,
      refract,
      strength: num(raw.strength, 0, 200, DEFAULT_LIVE_PARAMS.strength),
      dispersion: num(raw.dispersion, 0, 100, DEFAULT_LIVE_PARAMS.dispersion),
      tint,
      specular: num(raw.specular, 0, 200, DEFAULT_LIVE_PARAMS.specular),
      rimLight,
      lightAngle: num(raw.lightAngle, 0, 360, DEFAULT_LIVE_PARAMS.lightAngle),
      sharpness: num(raw.sharpness, 0, 100, DEFAULT_LIVE_PARAMS.sharpness),
      bevelWidth: num(raw.bevelWidth, 20, 200, DEFAULT_LIVE_PARAMS.bevelWidth),
      motionMode: ["spring", "lite", "off"].includes(raw.motionMode) ? raw.motionMode : "spring",
      fxLightLevel: ["strong", "balanced", "weak"].includes(raw.fxLightLevel) ? raw.fxLightLevel : DEFAULT_LIVE_PARAMS.fxLightLevel,
      fxEdgeFlow: boolOr(raw.fxEdgeFlow, true),
      fxLocalColorSampling: boolOr(raw.fxLocalColorSampling, true),
      springResponse: num(raw.springResponse, 8, 36, DEFAULT_LIVE_PARAMS.springResponse),
      springDamping: num(raw.springDamping, 55, 100, DEFAULT_LIVE_PARAMS.springDamping),
      fxMagneticHover: boolOr(raw.fxMagneticHover, true),
      fxFluidSwitcher: boolOr(raw.fxFluidSwitcher, true),
      fxPointLight: boolOr(raw.fxPointLight, true),
      fxPointLightIntensity: num(raw.fxPointLightIntensity, 0, 200, DEFAULT_LIVE_PARAMS.fxPointLightIntensity),
      fxPressSpring: boolOr(raw.fxPressSpring, true),
      fxCometFlow: boolOr(raw.fxCometFlow, true),
      fxPopTransition: boolOr(raw.fxPopTransition, true),
      particlesEnabled: boolOr(raw.particlesEnabled, true),
      fontWeightBoost: num(raw.fontWeightBoost, -80, 150, 0),
      zones,
    };
  };

  const applyLiveTuneRuntime = (nextParams) => {
    const p = normalizeClientLiveParams(nextParams);
    window.__dsCurrentLiveParams = p;
    if (window[DISABLED_KEY]) return p;
    const root = document.documentElement;
    if (!root) return p;

    if (THEME.userTransparency !== p.transparency) {
      THEME.userTransparency = p.transparency;
      applyTheme(root, resolvedShell());
    }
    const refractMult = (p.refract / 100).toFixed(3);
    const blurMult = (p.blur / 100).toFixed(3);
    const rimMult = (p.rimLight / 100).toFixed(3);
    const wBody = Math.max(300, Math.min(800, 500 + p.fontWeightBoost));
    const wCtrl = Math.max(320, Math.min(800, 530 + p.fontWeightBoost));
    const wHead = Math.max(360, Math.min(850, 560 + p.fontWeightBoost));

    setStyleProperty(root, "--ds-live-refract-mult", refractMult);
    setStyleProperty(root, "--ds-live-blur-mult", blurMult);
    setStyleProperty(root, "--ds-live-rim-mult", rimMult);
    setStyleProperty(root, "--ds-live-weight-body", String(wBody));
    setStyleProperty(root, "--ds-live-weight-ctrl", String(wCtrl));
    setStyleProperty(root, "--ds-live-weight-head", String(wHead));

    const curShell = resolvedShell();
    const isDark = curShell === "dark";
    const gStyle = ["crystal", "smoked", "pure"].includes(p.glassStyle) ? p.glassStyle : "crystal";
    root.setAttribute("data-dream-lg-style", gStyle);
    root.removeAttribute("data-dream-aesthetic");
    const clampA = (v, min = 0.008, max = 0.94) => Math.max(min, Math.min(max, v)).toFixed(3);
    const opacityScale = Math.max(0.18, Math.min(2.8, (12 + p.tint) / 28));
    setStyleProperty(root, "--ds-lg-glaze-hi", clampA(0.11 * opacityScale));
    setStyleProperty(root, "--ds-lg-glaze-mid", clampA(0.025 * opacityScale, 0.006));
    setStyleProperty(root, "--ds-lg-glaze-lo", clampA(0.068 * opacityScale));
    setStyleProperty(root, "--ds-lg-live-blur", `${computeZoneBlurPx(p.blur, 2.2).toFixed(2)}px`);
    setStyleProperty(root, "--ds-lg-rim-alpha", clampA((isDark ? 0.24 : 0.16) * Math.max(0.20, p.rimLight / 100), 0.03, 0.88));

    const darkPanelRgb = rgbString(THEME.colors?.panel) || "18 22 34";
    const darkBgRgb = rgbString(THEME.colors?.background) || "12 15 24";
    const darkPanelAltRgb = rgbString(THEME.colors?.panelAlt) || darkPanelRgb;
    if (isDark) {
      setStyleProperty(root, "--ds-lg-glass-hi", `rgb(255 255 255 / ${clampA(0.14 * Math.max(0.55, opacityScale))})`);
      setStyleProperty(root, "--ds-lg-glass-mid", `rgb(${darkPanelRgb} / ${clampA(Math.max(0.32, 0.24 * opacityScale))})`);
      setStyleProperty(root, "--ds-lg-glass-lo", `rgb(${darkBgRgb} / ${clampA(Math.max(0.42, 0.32 * opacityScale))})`);
    } else {
      root.style.removeProperty("--ds-lg-glass-hi");
      root.style.removeProperty("--ds-lg-glass-mid");
      root.style.removeProperty("--ds-lg-glass-lo");
    }

    for (const z of LIQUID_ZONES) {
      const cfg = ZONE_OPTICS[z];
      const zp = resolveZoneEffective(p, z);
      // Tint 0% => Apple 134156 crystal-clear water-mirror (razor-pure interior, optical separation from bevel + Snell refraction)
      const tNorm = Math.max(0, Math.min(1, zp.tint / 100));
      const specFactor = Math.max(0.25, Math.min(1.65, zp.specular / 100));
      const surfaceAlpha = (base, isTopSpecular = false) => {
        if (tNorm <= 0.12) {
          const minFactor = isTopSpecular ? 0.22 * specFactor : 0.12;
          return base * (minFactor + (1 - minFactor) * (tNorm / 0.12));
        }
        const hiCap = Math.min(0.92, base * 3.8 + 0.22);
        return base + (hiCap - base) * ((tNorm - 0.12) / 0.88);
      };

      const lHi = clampA(surfaceAlpha(cfg.hi, true), 0.018);
      const lMid = clampA(surfaceAlpha(cfg.mid, false), 0.004);
      const lLo = clampA(surfaceAlpha(cfg.lo, false), 0.010);
      setStyleProperty(root, `--ds-lg-z-${z}-hi`, lHi);
      setStyleProperty(root, `--ds-lg-z-${z}-mid`, lMid);
      setStyleProperty(root, `--ds-lg-z-${z}-lo`, lLo);

      // ALL pop-out / expanding popup windows (`sidebarPop`, `popover`, `slash`, `attach`) unify on the exact
      // user-approved crystal bevel water-mirror baseline (default blur 30 => 1.20px optical micro-silk + live Snell lens)
      // across ALL themes & styles, while remaining 100% independently tunable per zone in Studio!
      const isFloatingPopZone = z === "sidebarPop" || z === "popover" || z === "slash" || z === "attach";
      const hasZoneBlurOv = p.zones?.[z]?.blur !== undefined || p.zones?.[z]?.blurScale !== undefined;
      const isComposerOrRail = z === "composerChat" || z === "composerWork" || z === "composerCodex" || z === "workRail" || z === "codexRail";
      const isDarkCrystalSilk = isDark && gStyle === "crystal" && !hasZoneBlurOv && zp.blur <= 0;
      let blurPx = computeZoneBlurPx(zp.blur, cfg.blurSpan);
      if (isDarkCrystalSilk) {
        if (isComposerOrRail) blurPx = 0.65;
        else if (z === "bubble") blurPx = 1.1;
        else if (z === "writing") blurPx = 1.8;
      }
      setStyleProperty(root, `--ds-lg-z-${z}-blur`, `${blurPx.toFixed(2)}px`);
      if (z === "popover") {
        setStyleProperty(root, "--ds-lg-popover-ios-blur", `${blurPx.toFixed(2)}px`);
      } else if (z === "attach") {
        setStyleProperty(root, "--ds-lg-menu-ios-blur", `${blurPx.toFixed(2)}px`);
      }

      const baseRim = isDark ? cfg.darkRim : cfg.rim;
      const rimA = clampA(baseRim * (zp.rimLight / 100), 0.02, 0.88);
      setStyleProperty(root, `--ds-lg-z-${z}-rim-a`, rimA);
      setStyleProperty(root, `--ds-lg-z-${z}-rim-mult`, (zp.rimLight / 100).toFixed(2));
      setStyleProperty(root, `--ds-lg-z-${z}-rim-grad`, buildFresnelRimGrad(zp, isDark));
      setStyleProperty(root, `--ds-lg-z-${z}-rim-w`, `${Math.max(0.85, Math.min(2.4, 1.35 * (zp.bevelWidth / 100))).toFixed(2)}px`);
      setStyleProperty(root, `--ds-lg-z-${z}-rim-op`, Math.min(1, Math.max(0, 0.86 * (zp.rimLight / 100))).toFixed(3));
      setStyleProperty(root, `--ds-lg-z-${z}-spec-a`, Math.min(1, Math.max(0, (isDark ? 0.50 : 0.94) * (zp.specular / 100))).toFixed(3));

      const angle = Math.round(zp.lightAngle ?? 135);
      // ALL pop-out windows (`sidebarPop`, `popover`, `slash`, `attach`) use the unified crystal water-mirror
      // glaze formula across ALL styles (`crystal`, `smoked`, `pure`) & ALL themes (light, dark, and future ZIPs)!
      if (isFloatingPopZone) {
        if (isDark) {
          const dh = `rgb(255 255 255 / ${clampA(0.11 + tNorm * 0.14, 0.08, 0.36)})`;
          const dm = `rgb(${darkPanelRgb} / ${clampA(0.14 + tNorm * 0.24, 0.10, 0.62)})`;
          const dl = `rgb(${darkBgRgb} / ${clampA(0.20 + tNorm * 0.26, 0.14, 0.72)})`;
          setStyleProperty(root, `--ds-lg-z-${z}-dark-hi`, dh);
          setStyleProperty(root, `--ds-lg-z-${z}-dark-mid`, dm);
          setStyleProperty(root, `--ds-lg-z-${z}-dark-lo`, dl);
          setStyleProperty(root, `--ds-lg-z-${z}-bg`, `linear-gradient(${angle}deg, ${dh} 0%, ${dm} 48%, ${dl} 100%)`);
        } else {
          root.style.removeProperty(`--ds-lg-z-${z}-dark-hi`);
          root.style.removeProperty(`--ds-lg-z-${z}-dark-mid`);
          root.style.removeProperty(`--ds-lg-z-${z}-dark-lo`);
          const tintAcc = tNorm < 0.06 ? "0.000" : clampA(Number(lLo) * (0.20 + 0.55 * tNorm), 0.004, 0.24);
          setStyleProperty(root, `--ds-lg-z-${z}-bg`, `linear-gradient(${angle}deg, rgb(255 255 255 / ${lHi}) 0%, rgb(248 251 255 / ${lMid}) 50%, rgb(242 246 254 / ${lLo}) 86%, rgb(var(--ds-lg-accent-rgb, var(--ds-accent-rgb)) / ${tintAcc}) 100%)`);
        }
      } else if (gStyle === "smoked") {
        // Architectural Smoked Sculptural Glass (205312 strong spatial separation + thick rounded-slope chamfer)
        if (isDark) {
          const sHi = clampA(0.16 + tNorm * 0.22, 0.14, 0.46);
          const sMid = clampA(0.46 + tNorm * 0.30, 0.40, 0.84);
          const sLo = clampA(0.56 + tNorm * 0.28, 0.48, 0.88);
          const dh = `rgb(206 214 232 / ${sHi})`;
          const dm = `rgb(${darkPanelRgb} / ${sMid})`;
          const dl = `rgb(${darkBgRgb} / ${sLo})`;
          setStyleProperty(root, `--ds-lg-z-${z}-dark-hi`, dh);
          setStyleProperty(root, `--ds-lg-z-${z}-dark-mid`, dm);
          setStyleProperty(root, `--ds-lg-z-${z}-dark-lo`, dl);
          setStyleProperty(root, `--ds-lg-z-${z}-bg`, `linear-gradient(${angle}deg, ${dh} 0%, ${dm} 48%, ${dl} 100%)`);
        } else {
          root.style.removeProperty(`--ds-lg-z-${z}-dark-hi`);
          root.style.removeProperty(`--ds-lg-z-${z}-dark-mid`);
          root.style.removeProperty(`--ds-lg-z-${z}-dark-lo`);
          const isSidebarOrSettings = z === "sidebar" || z === "settings";
          const baseBoost = isSidebarOrSettings ? 0.10 : 0.0;
          const sHi = clampA(0.30 + baseBoost + tNorm * 0.26, 0.26, 0.72);
          const sMid = clampA(0.22 + baseBoost + tNorm * 0.28, 0.18, 0.68);
          const sLo = clampA(0.34 + baseBoost + tNorm * 0.26, 0.28, 0.74);
          setStyleProperty(root, `--ds-lg-z-${z}-bg`, `linear-gradient(${angle}deg, rgb(188 194 206 / ${sHi}) 0%, rgb(146 154 168 / ${sMid}) 52%, rgb(132 140 156 / ${sLo}) 100%)`);
        }
      } else if (isDark) {
        // Antigravity-Grade Crystal Dark Glass (clean luminous top glaze + airy transparent body; ambient veil handles room depth!)
        const isDialogLayer = z === "settings" || z === "studio";
        const isComposerLayer = z === "composerChat" || z === "composerWork" || z === "composerCodex" || z === "workRail" || z === "codexRail";
        const isPure = gStyle === "pure";
        const fHi = isPure ? 0.08 : (z === "sidebar" ? 0.11 : (isDialogLayer ? 0.14 : (isComposerLayer ? 0.13 : 0.12)));
        const fMid = isPure ? (isDialogLayer ? 0.30 : 0.08) : (isDialogLayer ? 0.44 : (z === "sidebar" ? 0.16 : (isComposerLayer ? 0.08 : (z === "bubble" ? 0.10 : 0.15))));
        const fLo = isPure ? (isDialogLayer ? 0.40 : 0.12) : (isDialogLayer ? 0.54 : (z === "sidebar" ? 0.22 : (isComposerLayer ? 0.13 : (z === "bubble" ? 0.15 : 0.21))));
        const bodyMult = isPure ? 0.86 : 1.00;
        const dhA = clampA(Math.max(fHi, surfaceAlpha(cfg.darkHi, true) * bodyMult), 0.05, 0.44);
        const dmA = clampA(Math.max(fMid, surfaceAlpha(cfg.darkMid, false) * bodyMult + tNorm * 0.26), 0.06, 0.84);
        const dlA = clampA(Math.max(fLo, surfaceAlpha(cfg.darkLo, false) * bodyMult + tNorm * 0.28), 0.10, 0.88);
        const dh = `rgb(255 255 255 / ${dhA})`;
        const dm = `rgb(${darkPanelRgb} / ${dmA})`;
        const dl = `rgb(${darkBgRgb} / ${dlA})`;
        setStyleProperty(root, `--ds-lg-z-${z}-dark-hi`, dh);
        setStyleProperty(root, `--ds-lg-z-${z}-dark-mid`, dm);
        setStyleProperty(root, `--ds-lg-z-${z}-dark-lo`, dl);
        setStyleProperty(root, `--ds-lg-z-${z}-bg`, `linear-gradient(${angle}deg, ${dh} 0%, ${dm} 48%, ${dl} 100%)`);
      } else {
        root.style.removeProperty(`--ds-lg-z-${z}-dark-hi`);
        root.style.removeProperty(`--ds-lg-z-${z}-dark-mid`);
        root.style.removeProperty(`--ds-lg-z-${z}-dark-lo`);
        const tintAcc = tNorm < 0.06 ? "0.000" : clampA(Number(lLo) * (0.20 + 0.55 * tNorm), 0.004, 0.24);
        // Baseline water-mirror crystal transparency across ALL light glass surfaces (sidebar, composers, rails, sidebarPop, cards)
        setStyleProperty(root, `--ds-lg-z-${z}-bg`, `linear-gradient(${angle}deg, rgb(255 255 255 / ${lHi}) 0%, rgb(248 251 255 / ${lMid}) 50%, rgb(242 246 254 / ${lLo}) 86%, rgb(var(--ds-lg-accent-rgb, var(--ds-accent-rgb)) / ${tintAcc}) 100%)`);
      }
    }

    const rules = [];
    const nativeDataTheme = root.getAttribute("data-theme") || "";
    if (curShell === "dark" && nativeDataTheme !== "dark") {
      rules.push(`
        html[data-dream-skin="active"][data-dream-shell="dark"]:not([data-theme="dark"]) {
          --color-background-user-message: rgb(var(--ds-panel-2-rgb) / var(--ds-upload-panel-alt-alpha, 0.82)) !important;
          --color-background-user-message-hover: rgb(var(--ds-panel-2-rgb) / 0.90) !important;
          --color-text: var(--ds-text) !important;
          --color-text-primary: var(--ds-text) !important;
          --color-text-emphasis: var(--ds-text) !important;
          --color-text-secondary: var(--ds-muted) !important;
          --color-text-tertiary: var(--ds-muted) !important;
          --color-token-foreground: var(--ds-text) !important;
          --color-token-text-primary: var(--ds-text) !important;
          --color-token-text-secondary: var(--ds-muted) !important;
          --color-token-text-tertiary: var(--ds-muted) !important;
          --tw-prose-body: var(--ds-text) !important;
          --tw-prose-headings: var(--ds-text) !important;
          --tw-prose-bold: var(--ds-text) !important;
          --tw-prose-links: var(--ds-accent) !important;
          --tw-prose-code: var(--ds-text) !important;
          --tw-prose-quotes: var(--ds-muted) !important;
        }
        html[data-dream-skin="active"][data-dream-shell="dark"]:not([data-theme="dark"]) :is(.thread-scroll-container, main) :is(h1, h2, h3, h4, p, li, strong, blockquote, td, th, code:not(pre code)) {
          color: var(--ds-text) !important;
        }
        html[data-dream-skin="active"][data-dream-shell="dark"]:not([data-theme="dark"], [data-dream-lg="on"]) .thread-scroll-container :is([data-user-message-bubble="true"], [class~="bg-user-message"]) {
          background-color: rgb(var(--ds-panel-2-rgb) / var(--ds-upload-panel-alt-alpha, 0.82)) !important;
          color: var(--ds-text) !important;
          border: 1px solid rgb(var(--ds-text-rgb) / 0.16) !important;
        }
      `);
    } else if (curShell === "light" && nativeDataTheme === "dark") {
      rules.push(`
        html[data-dream-skin="active"][data-dream-shell="light"][data-theme="dark"] {
          --color-background-user-message: rgb(var(--ds-panel-2-rgb) / var(--ds-upload-panel-alt-alpha, 0.82)) !important;
          --color-background-user-message-hover: rgb(var(--ds-panel-2-rgb) / 0.90) !important;
          --color-text: var(--ds-text) !important;
          --color-text-primary: var(--ds-text) !important;
          --color-text-emphasis: var(--ds-text) !important;
          --color-text-secondary: var(--ds-muted) !important;
          --color-text-tertiary: var(--ds-muted) !important;
          --color-token-foreground: var(--ds-text) !important;
          --color-token-text-primary: var(--ds-text) !important;
          --color-token-text-secondary: var(--ds-muted) !important;
          --color-token-text-tertiary: var(--ds-muted) !important;
          --tw-prose-body: var(--ds-text) !important;
          --tw-prose-headings: var(--ds-text) !important;
          --tw-prose-bold: var(--ds-text) !important;
          --tw-prose-links: var(--ds-accent) !important;
          --tw-prose-code: var(--ds-text) !important;
          --tw-prose-quotes: var(--ds-muted) !important;
        }
        html[data-dream-skin="active"][data-dream-shell="light"][data-theme="dark"] :is(.thread-scroll-container, main) :is(h1, h2, h3, h4, p, li, strong, blockquote, td, th, code:not(pre code)) {
          color: var(--ds-text) !important;
        }
        html[data-dream-skin="active"][data-dream-shell="light"][data-theme="dark"]:not([data-dream-lg="on"]) .thread-scroll-container :is([data-user-message-bubble="true"], [class~="bg-user-message"]) {
          background-color: rgb(var(--ds-panel-2-rgb) / var(--ds-upload-panel-alt-alpha, 0.82)) !important;
          color: var(--ds-text) !important;
          border: 1px solid rgb(var(--ds-text-rgb) / 0.16) !important;
        }
      `);
    }
    if (p.blur > 0) {
      const stdBlur = computeZoneBlurPx(p.blur, 5).toFixed(1);
      rules.push(`
        html[data-dream-skin="active"]:not([data-dream-lg="on"]) :is(aside.app-shell-left-panel, [data-ds-part="composer"], [role="dialog"], [role="menu"]) {
          backdrop-filter: blur(${stdBlur}px) saturate(135%) !important;
          -webkit-backdrop-filter: blur(${stdBlur}px) saturate(135%) !important;
        }
      `);
    }
    if (p.fontWeightBoost !== 0) {
      rules.push(`
        html[data-dream-skin="active"] :is(body, aside, main, [role="menu"], [role="dialog"]) { font-weight: ${wBody} !important; }
        html[data-dream-skin="active"] :is(button, a, label, [role="menuitem"], [role="tab"], [role="option"]) { font-weight: ${wCtrl} !important; }
        html[data-dream-skin="active"] :is(h1, h2, h3, [data-ds-part="home-hero"]) { font-weight: ${wHead} !important; }
      `);
    }
    if (p.motionMode === "off") {
      rules.push(`
        html[data-dream-skin="active"] *, html[data-dream-skin="active"] *::before, html[data-dream-skin="active"] *::after {
          transition-duration: 0ms !important;
          animation-duration: 0ms !important;
        }
      `);
    }
    let liveStyle = document.getElementById("ds-live-tune-css");
    if (rules.length > 0) {
      if (!liveStyle) {
        liveStyle = document.createElement("style");
        liveStyle.id = "ds-live-tune-css";
        (document.head || root).appendChild(liveStyle);
      }
      const nextCss = rules.join("\n");
      if (liveStyle.textContent !== nextCss) liveStyle.textContent = nextCss;
    } else if (liveStyle) {
      liveStyle.remove();
    }

    try { window.__dsLgApplyLiveParams?.(p); } catch {}
    window.__dsStudioApplyOptics?.(p);
    try { window.__dsHarmonyApplyLiveParams?.(p); } catch {}
    return p;
  };

  applyLiveTuneRuntime(THEME.liveParams || DEFAULT_LIVE_PARAMS);
  window[STATE_KEY].applyOptics = (styleRevision, artKey, themeId, revision, params) => {
    const state = window[STATE_KEY];
    if (window[DISABLED_KEY] || state?.installToken !== installToken ||
      styleRevision !== STYLE_REVISION || artKey !== THEME.artKey || themeId !== THEME.id) return false;
    state.revision = revision;
    if (JSON.stringify(params) !== JSON.stringify(window.__dsCurrentLiveParams)) {
      applyLiveTuneRuntime(params);
    }
    return true;
  };
  if (Array.isArray(window.__dsEarlyOptics)) {
    const pending = window.__dsEarlyOptics;
    delete window.__dsEarlyOptics;
    window[STATE_KEY].applyOptics(...pending);
  }


  // === Persistent Shadow DOM Floating Crystal Studio Plugin v4 (#codex-dream-skin-plugin-host) ===
  const mountDreamSkinPluginStudio = () => {
    const HOST_ID = "codex-dream-skin-plugin-host";
    const studioKey = `${PAYLOAD_REVISION}:v4`;
    if (window.__dsPluginRuntime && window.__dsPluginRuntime.studioKey !== studioKey) {
      try { window.__dsPluginTeardown?.(); } catch {}
    }
    const ZONE_DETAILS = {
      global:        ["全局默认", "全应用基准光学参数；任何区域在单独调节前都会自动继承此处设定。"],
      composerChat:  ["聊天主框", "ChatGPT 聊天首页与会话底部的独立液态玻璃输入框。"],
      composerWork:  ["工作主框", "ChatGPT 工作模式上方的独立主输入框，与下部工具栏原版紧贴、边界分明且零边框自折射。"],
      workRail:      ["工作工具栏", "ChatGPT 工作输入框下方的「选择项目 / 文件 / 插件」独立玻璃栏。"],
      composerCodex: ["Codex 主框", "Codex 模式主输入框，顶部与环境栏分离且零自折射边框。"],
      codexRail:     ["Codex 顶栏", "Codex 输入框上方的「此计算机 / 选择项目」及目标胶囊栏。"],
      header:        ["顶部栏", "窗口顶部标题栏、应用菜单与会话顶部工具条。"],
      switcher:      ["模式与分段", "顶部「聊天 | 工作」、Agent「基础/提高/综合」与资料空间分类切换胶囊。"],
      sidebar:       ["左侧栏", "窗口左侧悬浮导航、项目列表与会话历史整块液态玻璃。"],
      bubble:        ["发送气泡", "对话流中你发出的消息气泡。"],
      writing:       ["输出与代码卡", "回复里的代码块、文档生成卡与代码审查卡片。"],
      agentCard:     ["Agent 互动卡", "Agent 输出的测验题卡、架构流程图与嵌套子卡片。"],
      library:       ["资料空间卡", "资料空间里的文件预览舞台、半透明内容页与新建按钮。"],
      cards:         ["界面卡片", "首页建议、项目按钮、配额提示及定时任务/插件/探索页卡片。"],
      slash:         ["斜杠 / 菜单", "在输入框输入 / 时弹出的命令与技能浮层。"],
      attach:        ["加号 + 菜单", "点击输入框 + 号打开的附件与上下文菜单。"],
      sidebarPop:    ["左下角弹窗", "侧栏左下角点击「额度 / 用量」与「头像 / 个人资料」弹出的基线晶透液态玻璃浮层。"],
      popover:       ["弹出与模型菜单", "模型选择器、思考强度、右键菜单及侧栏会话预览。"],
      settings:      ["原生设置", "设置窗口及所有子菜单分组卡片（零白雾、鸿蒙7智慧点光与纯圆开关）。"],
      studio:        ["悬浮面板", "当前液态玻璃调校面板以及收起后的悬浮圆钮与胶囊。"],
    };
    const ZONE_GROUPS = [
      { title: "输入交互", zones: ["composerChat", "composerWork", "workRail", "composerCodex", "codexRail"] },
      { title: "导航切换", zones: ["header", "switcher", "sidebar"] },
      { title: "对话与内容", zones: ["bubble", "writing", "agentCard", "library", "cards"] },
      { title: "浮层与系统", zones: ["slash", "attach", "sidebarPop", "popover", "settings", "studio"] },
    ];
    const VALID_ZONES = ["global", ...PRIMARY_ZONES];
    const mapSelectedZone = (z) => {
      if (z === "composer") return "composerChat";
      if (z === "rail") return "codexRail";
      return VALID_ZONES.includes(z) ? z : "global";
    };
    const initialUi = THEME.pluginUi || {};
    const runtime = window.__dsPluginRuntime || {
      studioKey,
      open: Boolean(initialUi.panelOpen),
      pillMode: initialUi.pillMode === "pill" ? "pill" : "orb",
      minimized: initialUi.pillMinimized !== undefined ? Boolean(initialUi.pillMinimized) : (initialUi.pillMode !== "pill"),
      activeTab: ["themes", "tune", "auto"].includes(initialUi.activeTab) ? initialUi.activeTab : "themes",
      tuneTab: ["material", "light", "motion"].includes(initialUi.tuneTab) ? initialUi.tuneTab : "material",
      selectedZone: mapSelectedZone(initialUi.selectedZone),
      posX: typeof initialUi.posX === "number" && Number.isFinite(initialUi.posX) ? Math.max(0, Math.min(1, initialUi.posX)) : 1,
      posY: typeof initialUi.posY === "number" && Number.isFinite(initialUi.posY) ? Math.max(0, Math.min(1, initialUi.posY)) : 1,
      barePreview: false,
      filterKind: "all",
      search: "",
      selectedPresetId: null,
      previewGrid: false,
      previewSwitchIdx: 1,
      previewToggleA: true,
      previewToggleB: false,
      busyTheme: null,
      state: null,
      rpcSeq: 0,
      pendingRpc: new Map(),
      debounceCommit: 0,
      keyHandler: null,
      resizeHandler: null,
      thumbQueueRunning: false,
      thumbHydrated: new Set(),
      activeFlipAnim: null,
      inited: false,
    };
    if (!Number.isFinite(runtime.posX)) runtime.posX = 1;
    if (!Number.isFinite(runtime.posY)) runtime.posY = 1;
    if (runtime.pillMode !== "pill" && runtime.pillMode !== "orb") runtime.pillMode = "orb";
    if (!["material", "light", "motion"].includes(runtime.tuneTab)) runtime.tuneTab = "material";
    runtime.selectedZone = mapSelectedZone(runtime.selectedZone);
    runtime.studioKey = studioKey;
    window.__dsPluginRuntime = runtime;

    window.__dsPluginResolveRpc = (reqId, result) => {
      const entry = runtime.pendingRpc.get(reqId);
      if (!entry) return;
      runtime.pendingRpc.delete(reqId);
      clearTimeout(entry.timer);
      entry.resolve(result);
    };

    const callRpc = (action, args = {}) => new Promise((resolve) => {
      if (typeof window.__dsPluginRpc !== "function") {
        resolve({ ok: false, offline: true });
        return;
      }
      const reqId = `dsrpc_${Date.now()}_${++runtime.rpcSeq}`;
      const timer = setTimeout(() => {
        runtime.pendingRpc.delete(reqId);
        resolve({ ok: false, timeout: true });
      }, 15000);
      runtime.pendingRpc.set(reqId, { resolve, timer });
      try {
        window.__dsPluginRpc(JSON.stringify({ reqId, action, args }));
      } catch {
        runtime.pendingRpc.delete(reqId);
        clearTimeout(timer);
        resolve({ ok: false });
      }
    });
    const commitLiveTune = (params) => {
      clearTimeout(runtime.debounceCommit);
      runtime.liveCommit = (runtime.liveCommit || Promise.resolve()).then(() =>
        callRpc("setLiveParams", { themeId: THEME.id, params, commit: true })
      );
      return runtime.liveCommit;
    };

    let host = document.getElementById(HOST_ID);
    let shadow = host?.shadowRoot || null;
    if (!host) {
      host = document.createElement("div");
      host.id = HOST_ID;
      host.setAttribute("data-dream-skin-plugin", "1");
      shadow = host.attachShadow({ mode: "open" });
      document.documentElement.appendChild(host);
    }

    const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => (
      ch === "&" ? "&amp;" : ch === "<" ? "&lt;" : ch === ">" ? "&gt;" : ch === "\"" ? "&quot;" : "&#39;"
    ));

    const SAFE_X = 14;
    const SAFE_TOP = 44;
    const SAFE_BOTTOM = 14;
    const getBounds = (w, h) => ({
      minX: SAFE_X,
      maxX: Math.max(SAFE_X, window.innerWidth - w - SAFE_X),
      minY: SAFE_TOP,
      maxY: Math.max(SAFE_TOP, window.innerHeight - h - SAFE_BOTTOM),
    });
    const fracToPx = (fx, fy, w, h) => {
      const b = getBounds(w, h);
      const sx = Number.isFinite(fx) ? fx : 1;
      const sy = Number.isFinite(fy) ? fy : 1;
      return {
        x: Math.round(b.minX + Math.max(0, Math.min(1, sx)) * (b.maxX - b.minX)),
        y: Math.round(b.minY + Math.max(0, Math.min(1, sy)) * (b.maxY - b.minY)),
      };
    };
    const pxToFrac = (x, y, w, h) => {
      const b = getBounds(w, h);
      return {
        posX: b.maxX > b.minX ? Math.max(0, Math.min(1, (x - b.minX) / (b.maxX - b.minX))) : 1,
        posY: b.maxY > b.minY ? Math.max(0, Math.min(1, (y - b.minY) / (b.maxY - b.minY))) : 1,
      };
    };

    const persistUi = () => {
      callRpc("setUiState", {
        ui: {
          panelOpen: runtime.open,
          pillMode: runtime.pillMode,
          pillMinimized: runtime.pillMode === "orb",
          activeTab: runtime.activeTab,
          tuneTab: runtime.tuneTab,
          selectedZone: runtime.selectedZone,
          posX: Number(runtime.posX.toFixed(4)),
          posY: Number(runtime.posY.toFixed(4)),
        },
      });
    };

    // Shadow-local filters serve the floating button, drawer & live component preview stage
    const SVG_NS = "http://www.w3.org/2000/svg";
    const XLINK_NS = "http://www.w3.org/1999/xlink";
    const STUDIO_LENSES = [
      { id: "ds-studio-lens-orb", baseScale: 9, w: 38, h: 38, radius: 19, bezel: 12 },
      { id: "ds-studio-lens-pill", baseScale: 9, w: 156, h: 34, radius: 17, bezel: 11 },
      { id: "ds-studio-lens-drawer", baseScale: 16, w: 492, h: 684, radius: 24, bezel: 20 },
      { id: "ds-studio-lens-preview", baseScale: 18, w: 380, h: 96, radius: 20, bezel: 16 },
    ];
    const buildStudioLensUrl = (qw, qh, qr, qb, strengthPct = 125) => {
      if (typeof window.__dsLgBuildSnell === "function") {
        return window.__dsLgBuildSnell(qw, qh, qr, qb, strengthPct);
      }
      return "";
    };
    const studioFilterMap = new Map();

    const MATERIAL_SLIDERS = [
      ["blur", "模糊", "0% 为完全无雾水镜通透，往右渐增磨砂浓度。", 0, 200, 2, "%"],
      ["refract", "折射", "玻璃倒角对背后画面的光学弯曲位移，0% 关闭折射。", 0, 200, 5, "%"],
      ["strength", "强度", "凸面超椭圆折射率（IOR）与边缘弯月面聚焦强度。", 0, 200, 5, "%"],
      ["dispersion", "色散", "三通道 RGB 棱镜色散，0% 为零开销单通折射。", 0, 100, 2, "%"],
      ["tint", "染色", "玻璃本体釉面浓度；0% 极净水镜，往右色感更实。", 0, 100, 1, "%"],
    ];
    const LIGHT_SLIDERS = [
      ["specular", "高光", "顶部与弯月面内部镜面高光反射强度。", 0, 200, 5, "%"],
      ["rimLight", "亮边", "菲涅尔光学轮廓边与暗冰接触边亮度。", 0, 200, 5, "%"],
      ["lightAngle", "对角", "环境主光源对角入射方向，实时旋转高光方位。", 0, 360, 5, "°"],
      ["sharpness", "锐度", "亮边高光收束锐利度，越高越接近 Apple 晶锐刀锋边。", 0, 100, 2, "%"],
      ["bevelWidth", "宽度", "玻璃倒角折射带与边缘菲涅尔描边宽度。", 20, 200, 5, "%"],
    ];
    const MOTION_SLIDERS = [
      ["springResponse", "弹簧响应周期", "鸿蒙7 Gravity 弹簧响应时间，越左越敏捷跟手。", 8, 36, 1, "s"],
      ["springDamping", "弹簧阻尼系数", "越左越 Q 弹，越右越利落无余震。", 55, 100, 1, "%"],
      ["fxPointLightIntensity", "点光随动强度", "鸿蒙7 邻近玻璃棱边感应点光亮度（仅点亮倒角棱边）。", 0, 200, 5, "%"],
      ["fontWeightBoost", "全局文字粗细", "增强透明玻璃上的文字对比度与字重（全局生效）。", -80, 150, 10, ""],
    ];
    const MOTION_TOGGLES = [
      ["fxEdgeFlow", "主题多色谱边缘流光", "玻璃倒角棱边随主题动态流转的细腻多色谱光感"],
      ["fxLocalColorSampling", "壁纸局部取色联动", "按每张卡片背后壁纸局部色温自适应边缘光色"],
      ["fxPointLight", "鸿蒙7 邻近棱边感应光", "光标靠近时点亮自身与相邻玻璃棱边（无死圆斑）"],
      ["fxMagneticHover", "磁吸悬停柔光胶囊", "模型菜单/列表项零迟滞弹脱跟随柔和玻璃框"],
      ["fxFluidSwitcher", "切换胶囊流体形变", "聊天/工作及分段栏弹性水滴拉伸"],
      ["fxPressSpring", "按压物理回弹", "按钮与开关可中断弹簧按压反馈"],
      ["fxCometFlow", "生成流光彗尾", "AI 思考生成时的多色谱环绕流光轨迹"],
      ["fxPopTransition", "浮层物理入场", "菜单、弹窗与设置窗轻盈入场动效"],
      ["particlesEnabled", "触控水滴微粒", "点击发送与开关时的晶透涟漪微粒"],
    ];

    const renderSliderRow = ([key, label, desc, min, max, step]) => `
      <div class="slider-row">
        <div class="slider-head"><label for="ds-range-${key}">${label}</label><output class="val" id="ds-val-${key}" for="ds-range-${key}"></output></div>
        <input type="range" min="${min}" max="${max}" step="${step}" data-tune="${key}" id="ds-range-${key}" aria-describedby="ds-help-${key}" />
        <div class="slider-help" id="ds-help-${key}">${desc}</div>
      </div>`;

    const ensureScaffold = () => {
      if (shadow.getElementById("ds-studio-root") && shadow.querySelector("style[data-ds-studio-style]")) return;
      shadow.innerHTML = "";
      studioFilterMap.clear();

      const styleEl = document.createElement("style");
      styleEl.setAttribute("data-ds-studio-style", "1");
      shadow.appendChild(styleEl);

      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("aria-hidden", "true");
      svg.style.cssText = "position:fixed;left:-9999px;top:-9999px;width:0;height:0;opacity:0;pointer-events:none;overflow:hidden;";
      const defs = document.createElementNS(SVG_NS, "defs");
      for (const { id, baseScale, w, h, radius, bezel } of STUDIO_LENSES) {
        const f = document.createElementNS(SVG_NS, "filter");
        f.id = id;
        f.setAttribute("x", "0%");
        f.setAttribute("y", "0%");
        f.setAttribute("width", "100%");
        f.setAttribute("height", "100%");
        f.setAttribute("filterUnits", "objectBoundingBox");
        f.setAttribute("color-interpolation-filters", "sRGB");
        const feImg = document.createElementNS(SVG_NS, "feImage");
        feImg.setAttribute("result", "snellMap");
        feImg.setAttribute("x", "0");
        feImg.setAttribute("y", "0");
        feImg.setAttribute("width", "100%");
        feImg.setAttribute("height", "100%");
        feImg.setAttribute("preserveAspectRatio", "none");
        const url = buildStudioLensUrl(w, h, radius, bezel, DEFAULT_LIVE_PARAMS.strength);
        if (url) {
          feImg.setAttribute("href", url);
          feImg.setAttributeNS(XLINK_NS, "href", url);
        }
        const feDisp = document.createElementNS(SVG_NS, "feDisplacementMap");
        feDisp.setAttribute("in", "SourceGraphic");
        feDisp.setAttribute("in2", "snellMap");
        feDisp.setAttribute("scale", String(baseScale));
        feDisp.setAttribute("xChannelSelector", "R");
        feDisp.setAttribute("yChannelSelector", "G");
        f.append(feImg, feDisp);
        defs.appendChild(f);
        studioFilterMap.set(id, { filter: f, feImg, feDisp, mode: "mono", rgbDisps: null, dispNodes: [feDisp], lastScaleKey: "", lastMapKey: "" });
      }
      svg.appendChild(defs);
      shadow.appendChild(svg);

      const rootEl = document.createElement("div");
      rootEl.id = "ds-studio-root";
      rootEl.className = "wrap";
      rootEl.innerHTML = `
        <button type="button" class="fab" id="ds-fab" title="JBY Liquid Glass · ChatGPT（拖拽移动 · 点击展开）">
          <span class="fab-orb-ico" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
              <path d="M12 2.5L19.5 9.2L12 21.5L4.5 9.2L12 2.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
              <path d="M4.5 9.2H19.5M12 2.5L9.2 9.2L12 21.5L14.8 9.2L12 2.5Z" stroke="currentColor" stroke-width="1.2" opacity="0.72" stroke-linejoin="round"/>
            </svg>
          </span>
          <span class="fab-pill-body">
            <span class="fab-dot"></span>
            <span class="fab-label">皮肤</span>
            <span class="fab-badge" id="ds-fab-badge"></span>
          </span>
        </button>

        <section class="drawer" id="ds-drawer" aria-label="JBY Liquid Glass · ChatGPT 调校台" hidden>
          <header class="drawer-head" id="ds-drag-handle">
            <div class="head-left">
              <div class="orb-mark" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2.5L19.5 9.2L12 21.5L4.5 9.2L12 2.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
                </svg>
              </div>
              <div class="title-col">
                <div class="title">JBY Liquid Glass · ChatGPT</div>
                <div class="sub" id="ds-active-sub"></div>
              </div>
            </div>
            <div class="head-actions">
              <button type="button" class="mini-btn" id="ds-bare-toggle">对比原版</button>
              <button type="button" class="icon-btn" id="ds-close-drawer" title="缩小为悬浮圆钮">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M5 12H19M19 12L14 7M19 12L14 17" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
            </div>
          </header>

          <nav class="tabs" id="ds-tabs">
            <div class="tab-slider" id="ds-tab-slider"></div>
            <button type="button" class="tab" data-tab="themes">主题库</button>
            <button type="button" class="tab" data-tab="tune">实时调校</button>
            <button type="button" class="tab" data-tab="auto">形态与守护</button>
          </nav>

          <div class="body">
            <div class="view" data-view="themes">
              <div class="search-row">
                <input type="text" class="search" id="ds-search" placeholder="搜索皮肤、主题或编号..." autocomplete="off" spellcheck="false" />
                <div class="filter-chips" id="ds-filter-chips">
                  <button type="button" class="chip" data-kind="all">全部</button>
                  <button type="button" class="chip" data-kind="light">浅色</button>
                  <button type="button" class="chip" data-kind="dark">深色</button>
                </div>
              </div>
              <div class="theme-grid" id="ds-theme-grid"></div>
            </div>

            <div class="view" data-view="tune" hidden>
              <div class="zone-card">
                <div class="zone-head">
                  <div class="zone-head-left">
                    <button type="button" class="chip global-chip" data-zone="global" aria-pressed="false">全局默认</button>
                    <strong id="ds-zone-status">全局默认</strong>
                  </div>
                  <button type="button" class="mini-reset" id="ds-reset-zone" hidden>本区恢复全局</button>
                </div>
                <div class="zone-groups" id="ds-zone-bar" role="group" aria-label="选择调校区域">
                  ${ZONE_GROUPS.map((g) => `
                    <div class="zone-group-row">
                      <span class="zone-group-lbl">${g.title}</span>
                      <div class="zone-chips">
                        ${g.zones.map((z) => `<button type="button" class="chip" data-zone="${z}" aria-pressed="false">${ZONE_DETAILS[z][0]}</button>`).join("")}
                      </div>
                    </div>`).join("")}
                </div>
              </div>

              <div class="preview-card">
                <div class="preview-head">
                  <span class="preview-title" id="ds-preview-label">组件实时模拟</span>
                  <button type="button" class="mini-reset" id="ds-preview-grid-btn" title="叠加光学参考格线以观察折射与色散">光学格线</button>
                </div>
                <div class="preview-stage" id="ds-preview-stage"></div>
                <p class="zone-description" id="ds-zone-description"></p>
              </div>

              <div class="subtabs" id="ds-tune-subtabs">
                <button type="button" class="subtab" data-tunetab="material">光学材质 (5)</button>
                <button type="button" class="subtab" data-tunetab="light">光感亮边 (5)</button>
                <button type="button" class="subtab" data-tunetab="motion">鸿蒙7动效</button>
              </div>

              <div class="tune-pane" data-tunepane="material">
                <div class="row-card" style="margin-bottom:8px;">
                  <span>玻璃质感体系</span>
                  <div class="seg-group" id="ds-glassstyle-seg">
                    <button type="button" class="chip" data-glassstyle="crystal">晶透厚琉璃</button>
                    <button type="button" class="chip" data-glassstyle="smoked">烟灰雕塑</button>
                    <button type="button" class="chip" data-glassstyle="pure">极透水镜</button>
                  </div>
                </div>
                <div class="slider-stack">
                  ${MATERIAL_SLIDERS.map(renderSliderRow).join("")}
                </div>
              </div>

              <div class="tune-pane" data-tunepane="light" hidden>
                <div class="row-card">
                  <span>鸿蒙7 光感档位</span>
                  <div class="seg-group" id="ds-lightlevel-seg">
                    <button type="button" class="chip" data-lightlevel="strong">强</button>
                    <button type="button" class="chip" data-lightlevel="balanced">均衡</button>
                    <button type="button" class="chip" data-lightlevel="weak">弱</button>
                  </div>
                </div>
                <div class="slider-stack">
                  ${LIGHT_SLIDERS.map(renderSliderRow).join("")}
                </div>
              </div>

              <div class="tune-pane" data-tunepane="motion" hidden>
                <div class="row-card">
                  <span>动效等级</span>
                  <div class="seg-group" id="ds-motion-seg">
                    <button type="button" class="chip" data-motion="spring">物理弹簧</button>
                    <button type="button" class="chip" data-motion="lite">轻量</button>
                    <button type="button" class="chip" data-motion="off">关闭</button>
                  </div>
                </div>
                <div class="slider-stack" style="margin-bottom:9px;">
                  ${MOTION_SLIDERS.map(renderSliderRow).join("")}
                </div>
                <div class="toggle-grid">
                  ${MOTION_TOGGLES.map(([key, title, sub]) => `
                    <label class="row-card toggle-row compact-toggle">
                      <span class="tg-text"><b>${title}</b><small>${sub}</small></span>
                      <input type="checkbox" data-fx-toggle="${key}" id="ds-fx-${key}" />
                    </label>`).join("")}
                </div>
              </div>

              <div class="zone-card preset-card" style="margin-top:10px;">
                <div class="zone-head">
                  <span>光学预设库 · <strong id="ds-preset-status">共 0 项</strong></span>
                  <button type="button" class="mini-reset" id="ds-preset-del" hidden>删除选中</button>
                </div>
                <div class="zone-chips" id="ds-preset-list"></div>
                <div class="preset-bar">
                  <input type="text" class="preset-input" id="ds-preset-name" placeholder="输入预设名（留空自动编号）" maxlength="40" />
                  <button type="button" class="chip" id="ds-preset-save">保存</button>
                  <button type="button" class="chip" id="ds-preset-default">设为默认</button>
                </div>
              </div>

              <button type="button" class="btn-wide" id="ds-reset-tune">恢复当前皮肤默认参数</button>
            </div>

            <div class="view" data-view="auto" hidden>
              <div class="row-card">
                <span>悬浮球形态</span>
                <div class="seg-group" id="ds-pillmode-seg">
                  <button type="button" class="chip" data-pillmode="orb">晶透圆钮</button>
                  <button type="button" class="chip" data-pillmode="pill">极简胶囊</button>
                </div>
              </div>

              <label class="row-card toggle-row">
                <span>开机自动唤醒并注入皮肤</span>
                <input type="checkbox" id="ds-guard-enabled" />
              </label>
              <label class="row-card toggle-row">
                <span>登录桌面时自动启动 ChatGPT</span>
                <input type="checkbox" id="ds-guard-launch" />
              </label>

              <div class="btn-pair">
                <button type="button" class="btn-wide" id="ds-reapply-btn">立即重绘光学层</button>
                <button type="button" class="btn-wide" data-folder="themes">打开主题目录</button>
              </div>
              <button type="button" class="btn-wide" data-folder="images">打开背景壁纸目录</button>
            </div>
          </div>
        </section>
      `;
      shadow.appendChild(rootEl);
    };

    let studioStyleSignature = "";
    const syncStyles = () => {
      const styleEl = shadow.querySelector("style[data-ds-studio-style]");
      if (!styleEl) return;
      const isDark = resolvedShell() === "dark";
      const accent = THEME.colors?.accent || (isDark ? "#8aa8ff" : "#4f6df5");
      const signature = `${isDark}:${accent}`;
      if (signature === studioStyleSignature) return;
      studioStyleSignature = signature;
      styleEl.textContent = `
        :host {
          all: initial;
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 2147483000;
          font-family: "Microsoft YaHei UI", "PingFang SC", "Segoe UI", system-ui, sans-serif;
          color-scheme: ${isDark ? "dark" : "light"};
        }
        * { box-sizing: border-box; }
        button { font-family: inherit; cursor: pointer; border: 0; background: none; color: inherit; }
        input { font-family: inherit; }
        .wrap {
          --ds-studio-lens-orb: url(#ds-studio-lens-orb);
          --ds-studio-lens-pill: url(#ds-studio-lens-pill);
          --ds-studio-lens-drawer: url(#ds-studio-lens-drawer);
          --acc: ${accent};
          --fg: ${isDark ? "#f4f7fd" : "#151d2e"};
          --muted: ${isDark ? "#b8c4da" : "#56637b"};
          --rim: ${isDark ? "rgba(255, 255, 255, 0.28)" : "rgba(18, 28, 48, 0.16)"};
          --spec: ${isDark ? "rgba(255, 255, 255, 0.46)" : "rgba(255, 255, 255, 0.96)"};
          --studio-ink-rgb: ${isDark ? "255 255 255" : "18 28 48"};
          --glass-drawer: ${isDark
            ? `linear-gradient(156deg, rgb(${rgbString(THEME.colors?.panelAlt) || "30 28 48"} / .86), rgb(${rgbString(THEME.colors?.panel) || "18 20 34"} / .78) 54%, rgb(${rgbString(THEME.colors?.background) || "12 14 26"} / .84))`
            : "linear-gradient(156deg, rgb(255 255 255 / var(--ds-lg-z-studio-hi, .64)), rgb(250 252 255 / var(--ds-lg-z-studio-mid, .42)) 56%, rgb(246 249 255 / var(--ds-lg-z-studio-lo, .52)))"};
          --glass-fab: ${isDark
            ? `linear-gradient(150deg, rgb(255 255 255 / .22), rgb(${rgbString(THEME.colors?.panel) || "20 22 36"} / .76) 58%, rgb(${rgbString(THEME.colors?.background) || "12 14 26"} / .82))`
            : "linear-gradient(150deg, rgb(255 255 255 / calc(var(--ds-lg-z-studio-hi, .64) * .44)), rgb(255 255 255 / calc(var(--ds-lg-z-studio-mid, .42) * .14)) 56%, rgb(255 255 255 / calc(var(--ds-lg-z-studio-lo, .52) * .35)))"};
          --card: ${isDark ? "rgba(255, 255, 255, 0.11)" : "rgba(255, 255, 255, 0.52)"};
          --card-hi: ${isDark ? "rgba(255, 255, 255, 0.18)" : "rgba(255, 255, 255, 0.80)"};
          position: fixed;
          inset: 0;
          pointer-events: none;
          color: var(--fg);
        }
        .wrap[data-studio-refraction="off"] {
          --ds-studio-lens-orb: blur(0px);
          --ds-studio-lens-pill: blur(0px);
          --ds-studio-lens-drawer: blur(0px);
        }
        .fab {
          pointer-events: auto;
          position: fixed;
          left: 0;
          top: 0;
          height: 38px;
          width: 38px;
          padding: 0;
          border-radius: 999px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--fg);
          background: var(--glass-fab);
          border: 1px solid rgb(var(--studio-ink-rgb) / var(--ds-lg-z-studio-rim-a, .18));
          backdrop-filter: var(--ds-studio-lens-orb, blur(0px)) blur(calc(var(--ds-lg-z-studio-blur, 18px) * .078)) saturate(1.55) brightness(1.03);
          -webkit-backdrop-filter: var(--ds-studio-lens-orb, blur(0px)) blur(calc(var(--ds-lg-z-studio-blur, 18px) * .078)) saturate(1.55) brightness(1.03);
          box-shadow: 0 12px 28px -6px rgba(12, 18, 34, ${isDark ? "0.48" : "0.20"});
          touch-action: none;
          will-change: transform;
          transition: width 220ms cubic-bezier(0.22, 1.18, 0.36, 1), padding 220ms ease, box-shadow 180ms ease;
        }
        .fab::after, .drawer::after {
          content: "";
          position: absolute;
          inset: 0;
          padding: 1.25px;
          border-radius: inherit;
          pointer-events: none;
          background: linear-gradient(138deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.28) 40%, rgba(255,255,255,0.10) 68%, rgba(255,255,255,0.62) 100%);
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: min(1, calc(.75 * var(--ds-lg-z-studio-rim-mult, 1)));
        }
        .fab:hover {
          box-shadow: 0 16px 34px -6px rgba(12, 18, 34, ${isDark ? "0.58" : "0.26"});
        }
        .fab[data-mode="orb"] .fab-pill-body { display: none; }
        .fab[data-mode="orb"] .fab-orb-ico { display: inline-flex; align-items: center; justify-content: center; }
        .fab[data-mode="pill"] {
          width: auto;
          max-width: 196px;
          height: 34px;
          padding: 0 12px 0 10px;
          backdrop-filter: var(--ds-studio-lens-pill, blur(0px)) blur(calc(var(--ds-lg-z-studio-blur, 18px) * .078)) saturate(1.55) brightness(1.03);
          -webkit-backdrop-filter: var(--ds-studio-lens-pill, blur(0px)) blur(calc(var(--ds-lg-z-studio-blur, 18px) * .078)) saturate(1.55) brightness(1.03);
        }
        .fab[data-mode="pill"] .fab-orb-ico { display: none; }
        .fab[data-mode="pill"] .fab-pill-body {
          display: inline-flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 560; white-space: nowrap;
        }
        .fab-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--acc); box-shadow: 0 0 8px var(--acc); flex: 0 0 auto; }
        .fab-badge {
          max-width: 96px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
          font-size: 11px; font-weight: 500; color: var(--muted); padding: 2px 7px; border-radius: 999px;
          background: ${isDark ? "rgba(255,255,255,0.10)" : "rgba(18,28,48,0.07)"};
        }
        .fab[hidden], .drawer[hidden], .view[hidden], .tune-pane[hidden] { display: none !important; }

        .drawer {
          -webkit-app-region: no-drag;
          pointer-events: auto;
          position: fixed;
          left: 0;
          top: 0;
          width: min(492px, calc(100vw - 24px));
          height: min(684px, calc(100vh - 56px));
          border-radius: 24px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          color: var(--fg);
          background: var(--glass-drawer);
          border: 1px solid rgb(var(--studio-ink-rgb) / var(--ds-lg-z-studio-rim-a, .18));
          backdrop-filter: var(--ds-studio-lens-drawer, blur(0px)) blur(var(--ds-lg-z-studio-blur, 0px)) saturate(1.52) brightness(1.02);
          -webkit-backdrop-filter: var(--ds-studio-lens-drawer, blur(0px)) blur(var(--ds-lg-z-studio-blur, 0px)) saturate(1.52) brightness(1.02);
          box-shadow: 0 28px 64px -12px rgba(10, 16, 30, ${isDark ? "0.68" : "0.28"});
          will-change: transform;
        }
        .drawer-head {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: 13px 14px 10px; cursor: grab; touch-action: none;
          border-bottom: 1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(18,28,48,0.07)"};
        }
        .drawer-head:active { cursor: grabbing; }
        .head-left { display: flex; align-items: center; gap: 9px; min-width: 0; }
        .orb-mark {
          width: 28px; height: 28px; border-radius: 50%; flex: 0 0 auto;
          display: grid; place-items: center;
          background: var(--card-hi); border: 1px solid var(--rim); box-shadow: inset 0 1px 0 var(--spec);
        }
        .title-col { min-width: 0; }
        .title { font-size: 13px; font-weight: 600; letter-spacing: -0.01em; }
        .sub { font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 170px; }
        .head-actions { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }
        .mini-btn, .icon-btn {
          height: 27px; border-radius: 999px; font-size: 11px; font-weight: 550;
          background: var(--card); border: 1px solid var(--rim); box-shadow: inset 0 1px 0 var(--spec);
          transition: transform 140ms cubic-bezier(0.22, 1.25, 0.36, 1), background-color 140ms ease;
        }
        .mini-btn { padding: 0 10px; }
        .mini-btn.active { background: var(--acc); color: #fff; border-color: transparent; }
        .icon-btn { width: 27px; display: grid; place-items: center; }
        .mini-btn:hover, .icon-btn:hover { background: var(--card-hi); transform: translateY(-1px); }
        .mini-btn:active, .icon-btn:active { transform: scale(0.94); }

        .tabs {
          position: relative;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          margin: 10px 14px 4px;
          padding: 3px;
          border-radius: 14px;
          background: ${isDark ? "rgba(0,0,0,0.22)" : "rgba(18,28,48,0.06)"};
          border: 1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(18,28,48,0.06)"};
        }
        .tab-slider {
          position: absolute; top: 3px; bottom: 3px; left: 3px;
          width: calc((100% - 6px) / 3);
          border-radius: 11px;
          background: var(--card-hi);
          border: 1px solid var(--rim);
          box-shadow: 0 4px 12px -3px rgba(12,18,34,0.16), inset 0 1px 0 var(--spec);
          transition: transform 240ms cubic-bezier(0.22, 1.22, 0.36, 1);
          pointer-events: none;
        }
        .tab {
          position: relative; z-index: 1; height: 28px; font-size: 12px; font-weight: 560;
          color: var(--muted); transition: color 140ms ease;
        }
        .tab[aria-selected="true"] { color: var(--fg); font-weight: 620; }

        .body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 14px 22px 22px; scrollbar-width: thin; scrollbar-gutter: stable; overflow-x: hidden; }
        .search-row { display: flex; flex-direction: column; gap: 7px; margin-bottom: 10px; }
        .search {
          width: 100%; height: 32px; padding: 0 11px; border-radius: 11px; font-size: 12px;
          color: var(--fg); background: var(--card); border: 1px solid var(--rim); outline: none;
          transition: border-color 140ms ease, background-color 140ms ease;
        }
        .search:focus { border-color: var(--acc); background: var(--card-hi); }
        .filter-chips, .seg-group { display: flex; align-items: center; gap: 5px; }
        .chip {
          height: 24px; padding: 0 10px; border-radius: 999px; font-size: 11px; font-weight: 540;
          color: var(--muted); background: var(--card); border: 1px solid var(--rim);
          transition: all 140ms ease;
        }
        .chip.active { background: var(--acc); color: #fff; border-color: transparent; box-shadow: 0 4px 10px -2px rgba(79,109,245,0.38); }

        .theme-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
        .theme-card {
          position: relative; display: flex; flex-direction: column; overflow: hidden; text-align: left;
          border-radius: 15px; background: var(--card); border: 1px solid var(--rim);
          box-shadow: inset 0 1px 0 var(--spec);
          transition: transform 180ms cubic-bezier(0.22, 1.24, 0.36, 1), border-color 160ms ease, box-shadow 160ms ease;
        }
        .theme-card:hover { transform: translateY(-2px) scale(1.012); border-color: rgba(255,255,255,0.75); box-shadow: 0 10px 22px -8px rgba(14,20,38,0.28); }
        .theme-card:active { transform: scale(0.975); }
        .theme-card.active { border: 1.5px solid var(--acc); box-shadow: 0 0 0 2px rgba(79,109,245,0.18), inset 0 1px 0 var(--spec); }
        .theme-card[hidden] { display: none !important; }
        .card-thumb {
          position: relative; width: 100%; aspect-ratio: 16 / 10; overflow: hidden;
          background: var(--card-fallback);
        }
        .thumb-img {
          position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
          opacity: 0; transition: opacity 260ms ease, transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .thumb-img.loaded { opacity: 1; }
        .theme-card:hover .thumb-img.loaded { transform: scale(1.045); }
        .thumb-scrim {
          position: absolute; inset: 0;
          background: linear-gradient(180deg, rgba(10,14,26,0.06) 0%, rgba(10,14,26,0) 45%, rgba(10,14,26,0.52) 100%);
          pointer-events: none;
        }
        .thumb-tag {
          position: absolute; top: 6px; left: 6px; padding: 2px 6px; border-radius: 999px;
          font-size: 9.5px; font-weight: 600; color: #fff; letter-spacing: 0.01em;
          background: rgba(14, 18, 30, 0.44); border: 1px solid rgba(255,255,255,0.28);
          backdrop-filter: blur(6px);
        }
        .thumb-tag.lg { background: rgba(45, 92, 220, 0.52); border-color: rgba(200,224,255,0.55); }
        .thumb-active {
          position: absolute; top: 6px; right: 6px; padding: 2px 6px; border-radius: 999px;
          font-size: 9.5px; font-weight: 650; color: #fff; background: var(--acc);
          box-shadow: 0 3px 10px rgba(0,0,0,0.28);
        }
        .thumb-synth {
          position: absolute; right: 6px; bottom: 6px; padding: 3px 7px; border-radius: 999px;
          font-size: 9.5px; font-weight: 650; color: #fff; cursor: pointer; z-index: 3;
          background: linear-gradient(135deg, rgba(64,126,255,0.88), rgba(140,94,255,0.86));
          border: 1px solid rgba(255,255,255,0.68);
          box-shadow: 0 4px 12px rgba(10,16,32,0.36), inset 0 1px 0 rgba(255,255,255,0.72);
          transition: transform 140ms ease, filter 140ms ease, opacity 140ms ease;
        }
        .thumb-synth:hover { transform: translateY(-1px) scale(1.04); filter: brightness(1.1); }
        .thumb-synth:active { transform: scale(0.96); }
        .thumb-synth[disabled] { opacity: 0.6; pointer-events: none; }
        .card-meta { padding: 7px 8px 8px; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
        .card-title { font-size: 11.5px; font-weight: 620; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .card-sub { font-size: 10px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

        .zone-card {
          padding: 9px 10px; border-radius: 15px; background: var(--card); border: 1px solid var(--rim);
          box-shadow: inset 0 1px 0 var(--spec); margin-bottom: 9px;
        }
        .zone-head { display: flex; align-items: center; justify-content: space-between; min-height: 24px; gap: 8px; margin-bottom: 7px; font-size: 11.5px; color: var(--muted); }
        .zone-head-left { display: flex; align-items: center; gap: 7px; min-width: 0; }
        .zone-head strong { color: var(--fg); font-weight: 650; }
        .zone-groups { display: flex; flex-direction: column; gap: 6px; }
        .zone-group-row { display: grid; grid-template-columns: 58px 1fr; align-items: start; gap: 6px; }
        .zone-group-lbl { font-size: 10.5px; font-weight: 600; color: var(--muted); padding-top: 4px; white-space: nowrap; }
        .zone-chips { display: flex; flex-wrap: wrap; gap: 4.5px; }
        .zone-chips .chip, .global-chip { position: relative; min-height: 23px; height: auto; padding: 2.5px 8.5px; font-size: 11px; }
        .zone-card .chip.active { background: var(--acc); color: #fff; border-color: transparent; box-shadow: 0 3px 9px -2px rgba(79,109,245,0.34); }
        .zone-card .chip.customized::after {
          content: ""; position: absolute; top: -2px; right: -2px; width: 6px; height: 6px;
          border-radius: 50%; background: var(--acc); border: 1px solid #fff;
        }
        .preview-card {
          padding: 9px 10px 8px; border-radius: 15px; background: var(--card); border: 1px solid var(--rim);
          box-shadow: inset 0 1px 0 var(--spec); margin-bottom: 9px;
        }
        .preview-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 7px; }
        .preview-title { font-size: 11.5px; font-weight: 640; color: var(--fg); }
        .preview-stage {
          position: relative; min-height: 132px; padding: 28px 12px 11px; border-radius: 13px; overflow: hidden;
          display: flex; align-items: center; justify-content: center;
          background: var(--dream-skin-art) center / cover no-repeat, linear-gradient(135deg, #d7e4f8, #f2dfd7);
          border: 1px solid var(--rim);
        }
        .pv-loc {
          position: absolute; top: 6px; left: 7px; z-index: 5;
          display: inline-flex; align-items: center; gap: 4px;
          max-width: calc(100% - 14px); padding: 2px 7.5px; border-radius: 999px;
          font-size: 9.5px; font-weight: 640; letter-spacing: 0.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          color: ${isDark ? "rgba(244,248,255,0.95)" : "rgba(18,28,48,0.88)"};
          background: ${isDark ? "rgba(12,16,28,0.68)" : "rgba(255,255,255,0.80)"};
          border: 1px solid ${isDark ? "rgba(255,255,255,0.18)" : "rgba(18,28,48,0.12)"};
          box-shadow: 0 2px 8px rgba(12,18,34,0.12);
          pointer-events: none;
        }
        .preview-stage.show-grid::before {
          content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 0;
          background-image:
            linear-gradient(45deg, rgba(20, 32, 64, 0.24) 25%, transparent 25%, transparent 75%, rgba(20, 32, 64, 0.24) 75%),
            linear-gradient(45deg, rgba(255, 255, 255, 0.34) 25%, transparent 25%, transparent 75%, rgba(255, 255, 255, 0.34) 75%);
          background-size: 24px 24px;
          background-position: 0 0, 12px 12px;
        }
        .pv-glass {
          position: relative; isolation: isolate; z-index: 1;
          background: var(--pv-bg);
          border: 1px solid rgb(var(--studio-ink-rgb) / var(--pv-rim-a, .20));
          backdrop-filter: var(--pv-lens, url(#ds-studio-lens-preview)) blur(var(--pv-blur, 0px)) saturate(1.52) brightness(1.02);
          -webkit-backdrop-filter: var(--pv-lens, url(#ds-studio-lens-preview)) blur(var(--pv-blur, 0px)) saturate(1.52) brightness(1.02);
          box-shadow:
            0 12px 26px -8px rgba(14, 20, 38, ${isDark ? "0.52" : "0.22"}),
            inset 0 1.5px 1px rgb(255 255 255 / var(--pv-spec-a, .90));
          color: var(--fg);
        }
        .pv-glass::after {
          content: ""; position: absolute; inset: 0; padding: var(--pv-rim-w, 1.35px); border-radius: inherit; pointer-events: none; z-index: 3;
          background: var(--pv-rim-grad, linear-gradient(135deg, rgba(255,255,255,0.96), rgba(255,255,255,0.22) 48%, rgba(255,255,255,0.72)));
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor; mask-composite: exclude;
          opacity: var(--pv-rim-op, .88);
        }
        .pv-focus {
          outline: 1.5px solid color-mix(in srgb, var(--acc) 70%, transparent);
          outline-offset: 2px;
        }
        .pv-ctx {
          position: relative; z-index: 1;
          background: ${isDark ? "rgba(14,18,30,0.34)" : "rgba(255,255,255,0.28)"};
          border: 1px dashed ${isDark ? "rgba(255,255,255,0.24)" : "rgba(18,28,48,0.24)"};
          color: var(--muted);
          opacity: 0.72;
        }
        .pv-dim { opacity: 0.45; filter: saturate(0.75); }
        .pv-stack { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 5px; position: relative; z-index: 1; }
        .pv-stack-docked { gap: 0; }
        .pv-composer { width: 92%; border-radius: 18px; padding: 8px 12px; display: flex; flex-direction: column; gap: 6px; z-index: 2; }
        .pv-composer-pill { width: 94%; border-radius: 999px; padding: 7px 10px; display: flex; align-items: center; justify-content: space-between; font-size: 11px; z-index: 2; }
        .pv-comp-top { font-size: 11px; color: var(--muted); }
        .pv-comp-bot { display: flex; align-items: center; justify-content: space-between; font-size: 10.5px; }
        .pv-pill-mini { padding: 2px 7px; border-radius: 999px; background: rgba(255,255,255,${isDark ? "0.14" : "0.52"}); font-size: 9.5px; font-weight: 600; }
        .pv-pill-acc { padding: 1.5px 6px; border-radius: 999px; background: var(--acc); color: #fff; font-size: 9px; font-weight: 650; }
        .pv-send { width: 20px; height: 20px; border-radius: 50%; background: var(--acc); color: #fff; display: grid; place-items: center; font-size: 10px; font-weight: 700; }
        .pv-rail { width: 84%; border-radius: 13px; padding: 5px 10px; display: flex; align-items: center; gap: 10px; font-size: 10px; font-weight: 560; z-index: 1; }
        .pv-rail-work { border-radius: 0 0 14px 14px; border-top: 0; }
        .pv-rail-codex { border-radius: 14px 14px 0 0; border-bottom: 0; }
        .pv-switcher { position: relative; display: inline-flex; align-items: center; padding: 3px; border-radius: 999px; gap: 2px; }
        .pv-sw-thumb { position: absolute; top: 3px; bottom: 3px; left: 3px; width: calc(50% - 3px); border-radius: 999px; background: rgba(255,255,255,${isDark ? "0.24" : "0.72"}); border: 1px solid rgba(255,255,255,0.88); box-shadow: 0 3px 10px rgba(16,24,44,0.14); transition: transform 240ms var(--ds-lg-spring-switcher, cubic-bezier(.22,1.22,.36,1)); pointer-events: none; }
        .pv-sw-btn { position: relative; z-index: 1; padding: 4px 16px; border-radius: 999px; font-size: 11.5px; font-weight: 600; color: var(--fg); }
        .pv-menu { width: 80%; border-radius: 14px; padding: 5px; display: flex; flex-direction: column; gap: 2px; }
        .pv-menu-item { padding: 4px 8px; border-radius: 8px; font-size: 10.5px; display: flex; justify-content: space-between; align-items: center; transition: background 120ms ease, transform 140ms ease; }
        .pv-menu-item:hover, .pv-menu-item.hi { background: rgba(255,255,255,${isDark ? "0.14" : "0.52"}); transform: translateX(2px); }
        .pv-anchor-bar { width: 80%; border-radius: 10px; padding: 4px 9px; font-size: 10px; display: flex; align-items: center; justify-content: space-between; }
        .pv-settings { width: 92%; border-radius: 15px; padding: 8px 11px; display: flex; flex-direction: column; gap: 6px; }
        .pv-set-row { display: flex; align-items: center; justify-content: space-between; font-size: 10.5px; }
        .pv-toggle { width: 32px; height: 18px; border-radius: 999px; padding: 2px; display: inline-flex; align-items: center; border: 1px solid rgba(255,255,255,0.65); background: rgba(128,140,164,0.28); transition: background 180ms ease; }
        .pv-toggle[data-on="true"] { background: var(--acc); }
        .pv-toggle-knob { width: 13px; height: 13px; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,0.26); transition: transform 220ms var(--ds-lg-spring-responsive, cubic-bezier(.22,1.24,.36,1)); }
        .pv-toggle[data-on="true"] .pv-toggle-knob { transform: translateX(13px); }
        .pv-agent { width: 92%; border-radius: 15px; padding: 7px 10px; display: flex; flex-direction: column; gap: 5px; }
        .pv-agent-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
        .pv-subcard { border-radius: 10px; padding: 5px 8px; font-size: 10px; background: rgba(255,255,255,${isDark ? "0.08" : "0.30"}); border: 1px solid rgba(255,255,255,${isDark ? "0.18" : "0.55"}); }
        .pv-lib-card { width: 58%; border-radius: 15px; padding: 7px 9px 6px; display: flex; flex-direction: column; align-items: center; gap: 5px; overflow: hidden; }
        .pv-lib-sheet { width: 86%; height: 46px; border-radius: 8px; padding: 5px 7px; font-size: 9.5px; line-height: 1.35; background: rgba(255,255,255,${isDark ? "0.14" : "0.68"}); border: 1px solid rgba(255,255,255,0.76); }
        .pv-shell-split { width: 96%; display: grid; grid-template-columns: 46% 1fr; gap: 8px; align-items: stretch; }
        .pv-sidebar { border-radius: 14px; padding: 6px; display: flex; flex-direction: column; gap: 2.5px; font-size: 10px; }
        .pv-sbpop-wrap { width: 96%; display: grid; grid-template-columns: 76px 1fr; gap: 8px; align-items: end; }
        .pv-dock-mini { border-radius: 12px; padding: 6px; display: flex; flex-direction: column; justify-content: space-between; min-height: 86px; font-size: 9.5px; }
        .pv-dock-ico { display: flex; align-items: center; gap: 4px; padding: 3px 5px; border-radius: 7px; font-weight: 600; }
        .pv-dock-ico.on { background: color-mix(in srgb, var(--acc) 22%, transparent); color: var(--fg); border: 1px solid color-mix(in srgb, var(--acc) 50%, transparent); }
        .pv-sbpop { border-radius: 15px; padding: 7px 9px; display: flex; flex-direction: column; gap: 4.5px; font-size: 10px; }
        .pv-sbpop-bar { width: 100%; height: 4px; border-radius: 999px; background: rgba(128,140,164,0.28); overflow: hidden; }
        .pv-sbpop-fill { width: 86%; height: 100%; border-radius: 999px; background: var(--acc); }
        .pv-chat-stream { width: 94%; display: flex; flex-direction: column; gap: 5px; }
        .pv-bubble { max-width: 78%; border-radius: 14px; padding: 7px 11px; font-size: 10.5px; border-left: 2.5px solid var(--acc) !important; align-self: flex-end; }
        .pv-ai-stub { max-width: 72%; border-radius: 11px; padding: 5px 9px; font-size: 9.5px; align-self: flex-start; }
        .pv-header { width: 96%; border-radius: 12px; padding: 6px 10px; display: flex; justify-content: space-between; align-items: center; font-size: 10.5px; font-weight: 600; }
        .pv-corner-stage { width: 96%; min-height: 82px; border-radius: 12px; padding: 8px; display: flex; align-items: flex-end; justify-content: flex-end; gap: 8px; }
        .pv-orb-mini { width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; font-size: 13px; font-weight: 700; }

        .subtabs {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin-bottom: 9px;
          padding: 3px; border-radius: 13px; background: ${isDark ? "rgba(0,0,0,0.22)" : "rgba(18,28,48,0.06)"};
          border: 1px solid var(--rim);
        }
        .subtab { height: 27px; border-radius: 10px; font-size: 11.5px; font-weight: 560; color: var(--muted); transition: all 140ms ease; }
        .subtab.active { background: var(--card-hi); color: var(--fg); font-weight: 640; box-shadow: 0 3px 10px -3px rgba(12,18,34,0.16), inset 0 1px 0 var(--spec); }
        .toggle-grid { display: grid; grid-template-columns: 1fr; gap: 6px; margin-bottom: 6px; }
        .compact-toggle { margin-bottom: 0 !important; padding: 8px 11px !important; }
        .tg-text { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
        .tg-text b { font-size: 11.5px; font-weight: 610; color: var(--fg); }
        .tg-text small { font-size: 10.5px; color: var(--muted); font-weight: 450; }
        .zone-description, .slider-help { color: var(--muted); font-size: 11px; line-height: 1.48; overflow-wrap: anywhere; }
        .zone-description { margin: 6px 2px 0; }
        .slider-help { margin-top: 2px; }
        .slider-row input:focus-visible, .chip:focus-visible, .mini-reset:focus-visible, .subtab:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }
        .mini-reset {
          font-size: 10.5px; font-weight: 580; padding: 2px 8px; border-radius: 999px;
          background: var(--card-hi); border: 1px solid var(--rim); color: var(--fg);
        }
        .mini-reset.active { background: var(--acc); color: #fff; border-color: transparent; }
        .mini-reset[hidden] { display: none !important; }
        .preset-bar { display: flex; align-items: center; gap: 5px; margin-top: 7px; }
        .preset-input {
          flex: 1 1 auto; min-width: 0; height: 25px; padding: 0 9px; border-radius: 999px; font-size: 11px;
          color: var(--fg); background: var(--card-hi); border: 1px solid var(--rim); outline: none;
        }
        .preset-input:focus { border-color: var(--acc); }
        .preset-bar .chip { flex: 0 0 auto; font-size: 10.5px; height: 25px; padding: 0 9px; }
        .slider-stack {
          border-radius: 15px; background: var(--card); border: 1px solid var(--rim);
          box-shadow: inset 0 1px 0 var(--spec);
        }
        .slider-row { padding: 8px 11px; }
        .slider-row + .slider-row { border-top: 1px solid var(--rim); }
        .slider-head { display: flex; justify-content: space-between; gap: 10px; font-size: 11.5px; font-weight: 620; }
        .slider-head .val { font-variant-numeric: tabular-nums; color: var(--acc); font-weight: 650; }
        input[type="range"] { width: 100%; accent-color: var(--acc); min-height: 18px; margin: 0; cursor: pointer; }
        .row-card {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: 9px 11px; border-radius: 14px; background: var(--card); border: 1px solid var(--rim);
          box-shadow: inset 0 1px 0 var(--spec); font-size: 12px; font-weight: 560; margin-bottom: 9px;
        }
        .toggle-row { cursor: pointer; }
        .toggle-row input { width: 16px; height: 16px; accent-color: var(--acc); cursor: pointer; flex: 0 0 auto; }
        .btn-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px; }
        .btn-wide {
          width: 100%; height: 34px; padding: 0 12px; border-radius: 12px; font-size: 12px; font-weight: 580;
          background: var(--card); border: 1px solid var(--rim); box-shadow: inset 0 1px 0 var(--spec);
          transition: transform 140ms cubic-bezier(0.22, 1.24, 0.36, 1), background-color 140ms ease;
        }
        .btn-wide:hover { background: var(--card-hi); transform: translateY(-1px); }
        .btn-wide:active { transform: scale(0.97); }
      `;
    };

    ensureScaffold();
    syncStyles();

    // Remove any legacy light-DOM preview stub if upgrading from v3
    host.querySelector('[data-dream-lg-menu-preview]')?.remove();

    const fab = shadow.getElementById("ds-fab");
    const drawer = shadow.getElementById("ds-drawer");
    const dragHandle = shadow.getElementById("ds-drag-handle");
    const themeGrid = shadow.getElementById("ds-theme-grid");

    let curFabPos = { x: 0, y: 0 };
    let curDrawerPos = { x: 0, y: 0 };
    const getFabDims = () => {
      if (runtime.pillMode === "orb") return { w: 38, h: 38 };
      const r = fab.getBoundingClientRect();
      return { w: r.width > 40 ? r.width : 156, h: 34 };
    };
    const getDrawerDims = () => ({
      w: Math.min(492, window.innerWidth - 24),
      h: Math.min(684, window.innerHeight - 56),
    });
    const studioRoot = shadow.getElementById("ds-studio-root");
    const studioGeometry = new Map();

    const applyStudioFilterEntry = (entry, w, h, radius, baseBezel, baseScale, zp) => {
      if (!entry) return;
      const mult = Math.max(0, zp.refract / 100);
      const bezEff = Math.max(4, Math.round((baseBezel * zp.bevelWidth) / 100));
      const qStr = Math.max(10, Math.min(200, Math.round(zp.strength / 10) * 10));
      const mapKey = `${w}x${h}:r${radius}:b${bezEff}:s${qStr}`;
      if (mult > 0 && entry.lastMapKey !== mapKey) {
        const url = buildStudioLensUrl(w, h, radius, bezEff, qStr);
        if (url) {
          if (typeof window.__dsLgSetFilterImage === "function") {
            window.__dsLgSetFilterImage(entry, url);
          } else {
            entry.feImg.setAttribute("href", url);
            entry.feImg.setAttributeNS(XLINK_NS, "href", url);
          }
          entry.lastMapKey = mapKey;
        }
      }
      if (mult > 0) {
        const cap = monotonicLensCap(bezEff, h, qStr, 0.30);
        const scaleNum = Number(liveLensScale(baseScale, cap, mult));
        if (typeof window.__dsLgSetFilterOptics === "function") {
          window.__dsLgSetFilterOptics(entry, scaleNum, zp.dispersion);
        } else {
          entry.feDisp.setAttribute("scale", scaleNum.toFixed(2));
        }
      }
    };

    const syncPreviewOptics = (params) => {
      const stage = shadow.getElementById("ds-preview-stage");
      if (!stage) return;
      const zName = runtime.selectedZone || "global";
      const effZone = zName === "global" ? "composerChat" : zName;
      const zp = resolveZoneEffective(params, zName);
      const pvEntry = studioFilterMap.get("ds-studio-lens-preview");
      const pvDims = zName === "switcher" ? { w: 180, h: 36, r: 18, b: 13, s: 13 }
        : zName === "composerChat" ? { w: 360, h: 48, r: 24, b: 14, s: 16 }
        : zName === "workRail" || zName === "codexRail" ? { w: 340, h: 42, r: 14, b: 13, s: 12 }
        : zName === "header" ? { w: 370, h: 38, r: 12, b: 12, s: 12 }
        : zName === "sidebar" ? { w: 190, h: 112, r: 16, b: 16, s: 16 }
        : zName === "sidebarPop" ? { w: 230, h: 98, r: 16, b: 14, s: 16 }
        : zName === "popover" || zName === "slash" || zName === "attach" ? { w: 260, h: 92, r: 15, b: 13, s: 14 }
        : zName === "library" ? { w: 200, h: 108, r: 16, b: 16, s: 17 }
        : zName === "studio" ? { w: 220, h: 38, r: 19, b: 12, s: 13 }
        : { w: 360, h: 92, r: 18, b: 16, s: 18 };
      applyStudioFilterEntry(pvEntry, pvDims.w, pvDims.h, pvDims.r, pvDims.b, pvDims.s, zp);
      stage.style.setProperty("--pv-lens", zp.refract > 0 ? "url(#ds-studio-lens-preview)" : "blur(0px)");
      stage.style.setProperty("--pv-bg", `var(--ds-lg-z-${effZone}-bg)`);
      const pvBlurVar = zName === "popover"
        ? `var(--ds-lg-popover-ios-blur, var(--ds-lg-z-popover-blur))`
        : (zName === "slash" || zName === "attach")
          ? `var(--ds-lg-menu-ios-blur, var(--ds-lg-z-${effZone}-blur))`
          : `var(--ds-lg-z-${effZone}-blur)`;
      stage.style.setProperty("--pv-blur", pvBlurVar);
      stage.style.setProperty("--pv-rim-a", `var(--ds-lg-z-${effZone}-rim-a)`);
      stage.style.setProperty("--pv-rim-grad", `var(--ds-lg-z-${effZone}-rim-grad)`);
      stage.style.setProperty("--pv-rim-w", `var(--ds-lg-z-${effZone}-rim-w)`);
      stage.style.setProperty("--pv-rim-op", `var(--ds-lg-z-${effZone}-rim-op)`);
      stage.style.setProperty("--pv-spec-a", `var(--ds-lg-z-${effZone}-spec-a)`);
    };

    const syncStudioOptics = (params) => {
      const zpStudio = resolveZoneEffective(params, "studio");
      studioRoot.setAttribute("data-studio-refraction", zpStudio.refract > 0 ? "on" : "off");
      for (const { id, baseScale, w, h, radius, bezel } of STUDIO_LENSES) {
        if (id === "ds-studio-lens-preview") continue;
        const geometry = studioGeometry.get(id);
        applyStudioFilterEntry(
          studioFilterMap.get(id),
          geometry?.w ?? w,
          geometry?.h ?? h,
          radius,
          bezel,
          baseScale,
          zpStudio,
        );
      }
      syncPreviewOptics(params);
    };
    window.__dsStudioApplyOptics = syncStudioOptics;
    syncStudioOptics(window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS);
    const syncStudioLensGeometry = (fabDims, drawerDims) => {
      const dimsByFilter = { "ds-studio-lens-drawer": drawerDims };
      if (runtime.pillMode === "pill" && !fab.hidden) dimsByFilter["ds-studio-lens-pill"] = fabDims;
      let changed = false;
      for (const { id, w: initialW, h: initialH } of STUDIO_LENSES) {
        const dims = dimsByFilter[id];
        if (!dims) continue;
        const w = Math.max(24, Math.round(dims.w / 16) * 16);
        const h = Math.max(24, Math.round(dims.h / 16) * 16);
        const previous = studioGeometry.get(id) || { w: initialW, h: initialH };
        if (previous.w === w && previous.h === h) continue;
        studioGeometry.set(id, { w, h });
        changed = true;
      }
      if (changed) syncStudioOptics(window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS);
    };

    const applyFabTransform = (x, y, scale = 1) => {
      curFabPos = { x, y };
      fab.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale})`;
    };
    const applyDrawerTransform = (x, y, scale = 1) => {
      curDrawerPos = { x, y };
      drawer.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale})`;
    };

    const syncPositions = () => {
      const fd = getFabDims();
      const fp = fracToPx(runtime.posX, runtime.posY, fd.w, fd.h);
      applyFabTransform(fp.x, fp.y);

      const dd = getDrawerDims();
      syncStudioLensGeometry(fd, dd);
      // Anchor Drawer near Orb so morph feels physically attached, clamped inside safe viewport!
      const fabCenterX = fp.x + fd.w * 0.5;
      const fabCenterY = fp.y + fd.h * 0.5;
      const rawDx = fabCenterX > window.innerWidth * 0.5 ? fp.x + fd.w - dd.w : fp.x;
      const rawDy = fabCenterY > window.innerHeight * 0.5 ? fp.y + fd.h - dd.h : fp.y;
      const db = getBounds(dd.w, dd.h);
      const dx = Math.max(db.minX, Math.min(db.maxX, rawDx));
      const dy = Math.max(db.minY, Math.min(db.maxY, rawDy));
      applyDrawerTransform(dx, dy);
    };

    // VelocitySettleMotion (HarmonyOS damped release glide + viewport boundary clamp)
    let glideRaf = 0;
    const stopGlide = () => { if (glideRaf) { cancelAnimationFrame(glideRaf); glideRaf = 0; } };
    const startGlide = (x0, y0, vx0, vy0, dims, applyFn, onSettle) => {
      stopGlide();
      let x = x0;
      let y = y0;
      let vx = Math.max(-1600, Math.min(1600, vx0));
      let vy = Math.max(-1600, Math.min(1600, vy0));
      let lastT = performance.now();
      const b = getBounds(dims.w, dims.h);
      const step = (now) => {
        glideRaf = 0;
        const dt = Math.min(0.032, Math.max(0.004, (now - lastT) / 1000));
        lastT = now;
        const damp = Math.exp(-8.5 * dt);
        vx *= damp;
        vy *= damp;
        x += vx * dt;
        y += vy * dt;
        if (x < b.minX) { x = b.minX; vx = Math.abs(vx) * 0.25; }
        else if (x > b.maxX) { x = b.maxX; vx = -Math.abs(vx) * 0.25; }
        if (y < b.minY) { y = b.minY; vy = Math.abs(vy) * 0.25; }
        else if (y > b.maxY) { y = b.maxY; vy = -Math.abs(vy) * 0.25; }
        applyFn(x, y, 1);
        if (Math.hypot(vx, vy) > 18) {
          glideRaf = requestAnimationFrame(step);
        } else {
          const cx = Math.max(b.minX, Math.min(b.maxX, x));
          const cy = Math.max(b.minY, Math.min(b.maxY, y));
          applyFn(cx, cy, 1);
          onSettle(cx, cy);
        }
      };
      if (Math.hypot(vx, vy) > 40) {
        glideRaf = requestAnimationFrame(step);
      } else {
        const cx = Math.max(b.minX, Math.min(b.maxX, x));
        const cy = Math.max(b.minY, Math.min(b.maxY, y));
        applyFn(cx, cy, 1);
        onSettle(cx, cy);
      }
    };

    const bindDraggable = (handleEl, isFab) => {
      handleEl.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        if (!isFab && e.target.closest("button, input, a")) return;
        e.preventDefault();
        stopGlide();
        const dims = isFab ? getFabDims() : getDrawerDims();
        const startPos = isFab ? { ...curFabPos } : { ...curDrawerPos };
        const x0 = e.clientX;
        const y0 = e.clientY;
        const samples = [{ t: performance.now(), x: x0, y: y0 }];
        let moved = false;
        const b = getBounds(dims.w, dims.h);
        try { handleEl.setPointerCapture?.(e.pointerId); } catch {}

        const rubber = (val, min, max) => {
          if (val < min) return min - Math.pow(min - val, 0.72);
          if (val > max) return max + Math.pow(val - max, 0.72);
          return val;
        };

        const onMove = (ev) => {
          const dx = ev.clientX - x0;
          const dy = ev.clientY - y0;
          if (!moved && Math.hypot(dx, dy) > 5) moved = true;
          if (!moved) return;
          const nx = rubber(startPos.x + dx, b.minX, b.maxX);
          const ny = rubber(startPos.y + dy, b.minY, b.maxY);
          const now = performance.now();
          samples.push({ t: now, x: ev.clientX, y: ev.clientY });
          while (samples.length > 5) samples.shift();
          if (isFab) applyFabTransform(nx, ny, 1.05);
          else applyDrawerTransform(nx, ny, 1);
        };

        const onEnd = (ev) => {
          window.removeEventListener("pointermove", onMove, true);
          window.removeEventListener("pointerup", onEnd, true);
          window.removeEventListener("pointercancel", onEnd, true);
          try { handleEl.releasePointerCapture?.(e.pointerId); } catch {}
          if (!moved) {
            if (isFab) setPanelOpen(true, true);
            return;
          }
          const newest = samples[samples.length - 1];
          const oldest = samples[0];
          const dt = Math.max(0.016, (newest.t - oldest.t) / 1000);
          const vx = (ev.clientX - oldest.x) / dt;
          const vy = (ev.clientY - oldest.y) / dt;
          const latestPos = isFab ? curFabPos : curDrawerPos;
          startGlide(latestPos.x, latestPos.y, vx, vy, dims, isFab ? applyFabTransform : applyDrawerTransform, (fx, fy) => {
            const f = pxToFrac(fx, fy, dims.w, dims.h);
            runtime.posX = f.posX;
            runtime.posY = f.posY;
            syncPositions();
            persistUi();
          });
        };

        window.addEventListener("pointermove", onMove, true);
        window.addEventListener("pointerup", onEnd, true);
        window.addEventListener("pointercancel", onEnd, true);
      });
    };

    let lastPreviewKey = "";
    const renderPreviewMarkup = (zone) => {
      const loc = (text) => `<span class="pv-loc">📍 ${text}</span>`;
      if (zone === "composerChat") {
        return `${loc("聊天模式 · 底部独立主输入框")}<div class="pv-stack"><div class="pv-glass pv-focus pv-composer-pill"><span style="display:flex;align-items:center;gap:7px;"><span class="pv-pill-mini">+</span><span style="opacity:.78;">询问 ChatGPT…</span></span><span style="display:flex;align-items:center;gap:5px;"><span class="pv-pill-mini">GPT-6.2 Sol</span><span class="pv-send">↑</span></span></div></div>`;
      }
      if (zone === "composerWork" || zone === "workRail") {
        const hiWork = zone === "composerWork";
        return `${loc(hiWork ? "工作模式 · 上方主输入框（不含底栏）" : "工作模式 · 输入框下方紧贴工具栏")}<div class="pv-stack pv-stack-docked">
          <div class="${hiWork ? "pv-glass pv-focus" : "pv-ctx"} pv-composer"><div class="pv-comp-top">使用 ChatGPT Work…</div><div class="pv-comp-bot"><span class="pv-pill-mini">+</span><span style="display:flex;align-items:center;gap:6px;"><span class="pv-pill-mini">轻度</span><span class="pv-send">↑</span></span></div></div>
          <div class="${hiWork ? "pv-ctx" : "pv-glass pv-focus"} pv-rail pv-rail-work"><span>📁 选择项目</span><span>📄 文件</span><span>🧩 插件</span>${hiWork ? "" : '<span class="pv-pill-acc" style="margin-left:auto;">当前区</span>'}</div>
        </div>`;
      }
      if (zone === "composerCodex" || zone === "codexRail") {
        const hiRail = zone === "codexRail";
        return `${loc(hiRail ? "Codex 模式 · 输入框上方紧贴环境栏" : "Codex 模式 · 下方主输入框（不含顶栏）")}<div class="pv-stack pv-stack-docked">
          <div class="${hiRail ? "pv-glass pv-focus" : "pv-ctx"} pv-rail pv-rail-codex"><span>💻 此计算机</span><span>📁 选择项目</span>${hiRail ? '<span class="pv-pill-acc" style="margin-left:auto;">当前区</span>' : ""}</div>
          <div class="${hiRail ? "pv-ctx" : "pv-glass pv-focus"} pv-composer"><div class="pv-comp-top">随心输入…</div><div class="pv-comp-bot"><span class="pv-pill-mini">+ 帮我批准</span><span style="display:flex;align-items:center;gap:6px;"><span class="pv-pill-mini">GPT-6.2</span><span class="pv-send">↑</span></span></div></div>
        </div>`;
      }
      if (zone === "switcher") {
        return `${loc("窗口顶部中央 · 聊天 / 工作与分段胶囊")}<div class="pv-stack"><div class="pv-glass pv-focus pv-switcher" id="ds-pv-switcher"><span class="pv-sw-thumb" style="transform:translateX(${runtime.previewSwitchIdx * 100}%)"></span><button type="button" class="pv-sw-btn" data-pv-sw="0">聊天</button><button type="button" class="pv-sw-btn" data-pv-sw="1">工作</button></div><span style="font-size:10px;opacity:.78;">点击「聊天 / 工作」实时体验流体弹簧</span></div>`;
      }
      if (zone === "header") {
        return `${loc("窗口最顶部 · 标题与会话工具条")}<div class="pv-stack" style="gap:6px;"><div class="pv-glass pv-focus pv-header"><span>☰ ChatGPT ▾</span><span style="display:flex;gap:5px;"><span class="pv-pill-mini">共享</span><span class="pv-pill-mini">⋯</span></span></div><div class="pv-ctx" style="width:96%;height:34px;border-radius:10px;display:grid;place-items:center;font-size:10px;">下方主对话内容区</div></div>`;
      }
      if (zone === "sidebar") {
        return `${loc("窗口最左侧 · 整块悬浮导航与会话侧栏")}<div class="pv-shell-split"><div class="pv-glass pv-focus pv-sidebar"><div style="font-weight:700;padding:1px 6px;">ChatGPT ▾</div><div class="pv-menu-item hi"><span>规划 Liquid Glass</span></div><div class="pv-menu-item"><span>资料空间</span></div><div style="margin-top:auto;padding:2px 6px 0;font-size:9.5px;opacity:.78;display:flex;justify-content:space-between;"><span>◎ 额度</span><span>👤 头像</span></div></div><div class="pv-ctx" style="border-radius:12px;padding:8px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:5px;font-size:10px;"><span>右侧主对话区</span><span style="font-size:9px;opacity:.72;">仅左侧栏受此区控制</span></div></div>`;
      }
      if (zone === "bubble") {
        return `${loc("对话流右侧 · 你发出的用户消息气泡")}<div class="pv-chat-stream"><div class="pv-glass pv-focus pv-bubble">帮我把这套液态玻璃光感再提升一档</div><div class="pv-ctx pv-ai-stub">AI 回复正文区（不受此气泡参数影响）</div></div>`;
      }
      if (zone === "writing") {
        return `${loc("AI 回复区内 · 代码块与文档输出卡")}<div class="pv-stack"><div class="pv-glass pv-focus pv-agent"><div style="display:flex;justify-content:space-between;align-items:center;font-size:10.5px;font-weight:650;"><span>&lt;/&gt; snell-lens.glsl</span><span class="pv-pill-mini">复制</span></div><div class="pv-subcard" style="font-family:monospace;">vec2 r = refract(v, n, 1.48);</div></div></div>`;
      }
      if (zone === "agentCard") {
        return `${loc("AI 回复区内 · Agent 测验与双层嵌套卡")}<div class="pv-stack"><div class="pv-glass pv-focus pv-agent"><div style="font-size:10.5px;font-weight:650;">方案互动卡片 · 嵌套双层玻璃</div><div class="pv-agent-grid"><div class="pv-subcard"><b>A. 晶透厚琉璃</b><br/>高光清晰折光</div><div class="pv-subcard"><b>B. 烟灰雕塑</b><br/>强分层立体感</div></div></div></div>`;
      }
      if (zone === "library") {
        return `${loc("资料空间页 · 文件网格预览卡片")}<div class="pv-stack"><div class="pv-glass pv-focus pv-lib-card"><div class="pv-lib-sheet"><b>📄 个人动态档案.md</b><br/>液态玻璃设计规范预览…</div><div style="width:100%;display:flex;justify-content:space-between;font-size:9.5px;opacity:.82;padding:0 4px;"><span>资料空间</span><span>刚刚更新</span></div></div></div>`;
      }
      if (zone === "cards") {
        return `${loc("首页 / 项目 / 插件页 · 通用功能卡片")}<div class="pv-stack"><div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;width:94%;"><div class="pv-glass pv-focus" style="border-radius:14px;padding:7px 9px;font-size:10px;"><b>✦ 建议任务</b><br/><span style="opacity:.78;">规划视觉系统</span></div><div class="pv-glass pv-focus" style="border-radius:14px;padding:7px 9px;font-size:10px;"><b>📂 项目入口</b><br/><span style="opacity:.78;">JBY Liquid Glass</span></div></div></div>`;
      }
      if (zone === "slash") {
        return `${loc("输入框内键入「/」· 上方弹出命令菜单")}<div class="pv-stack"><div class="pv-glass pv-focus pv-menu"><div class="pv-menu-item hi"><span>/plan</span><span style="opacity:.72;">架构规划</span></div><div class="pv-menu-item"><span>/review</span><span style="opacity:.72;">代码审查</span></div></div><div class="pv-ctx pv-anchor-bar"><span>/ | <span style="opacity:.7;">输入斜杠触发</span></span><span class="pv-pill-acc">/</span></div></div>`;
      }
      if (zone === "attach") {
        return `${loc("点击输入框「+」· 附件与上下文菜单")}<div class="pv-stack"><div class="pv-glass pv-focus pv-menu"><div class="pv-menu-item hi"><span>📎 添加照片和文件</span></div><div class="pv-menu-item"><span>🔍 深度研究 · 🎨 图像</span></div></div><div class="pv-ctx pv-anchor-bar"><span class="pv-pill-acc">+</span><span style="opacity:.78;">点击输入框左下角加号弹出</span></div></div>`;
      }
      if (zone === "sidebarPop") {
        return `${loc("侧栏左下角 · 点击「额度 / 头像」弹出浮层")}<div class="pv-sbpop-wrap">
          <div class="pv-ctx pv-dock-mini">
            <span style="font-size:9px;opacity:.7;">侧栏底部</span>
            <div style="display:flex;flex-direction:column;gap:3px;">
              <div class="pv-dock-ico on"><span>◎</span><span>额度</span></div>
              <div class="pv-dock-ico on"><span>👤</span><span>头像</span></div>
            </div>
          </div>
          <div class="pv-glass pv-focus pv-sbpop">
            <div style="display:flex;justify-content:space-between;align-items:center;font-weight:660;"><span>用量与账户</span><span class="pv-pill-acc">基线晶透</span></div>
            <div style="display:flex;justify-content:space-between;font-size:9.5px;opacity:.84;"><span>5 小时额度</span><span>剩余 92%</span></div>
            <div class="pv-sbpop-bar"><div class="pv-sbpop-fill"></div></div>
            <div class="pv-menu-item hi" style="padding:3px 6px;font-size:10px;"><span>管理用量 ↗</span><span>账户设置</span></div>
          </div>
        </div>`;
      }
      if (zone === "popover") {
        return `${loc("模型 / 思考强度 / 会话「⋯」右键菜单")}<div class="pv-stack"><div class="pv-glass pv-focus pv-menu"><div class="pv-menu-item hi"><span>✓ GPT-6.2 Sol</span><span class="pv-pill-mini">轻度</span></div><div class="pv-menu-item"><span>深度思考</span><span style="opacity:.72;">高推理</span></div></div><div class="pv-ctx pv-anchor-bar"><span>触发源：模型选择 / 思考强度 / ⋯</span><span class="pv-pill-mini">▾</span></div></div>`;
      }
      if (zone === "settings") {
        return `${loc("原生设置窗口 · 分组卡片与纯圆开关")}<div class="pv-stack"><div class="pv-glass pv-focus pv-settings">
          <div class="pv-set-row"><span>启用权限通知</span><button type="button" class="pv-toggle" data-pv-tg="A" data-on="${runtime.previewToggleA}"><span class="pv-toggle-knob"></span></button></div>
          <div class="pv-set-row"><span>启用问题通知</span><button type="button" class="pv-toggle" data-pv-tg="B" data-on="${runtime.previewToggleB}"><span class="pv-toggle-knob"></span></button></div>
        </div></div>`;
      }
      if (zone === "studio") {
        return `${loc("窗口角落 · 当前液态玻璃调校面板与圆钮")}<div class="pv-ctx pv-corner-stage"><div class="pv-glass pv-focus pv-header" style="width:auto;padding:5px 11px;border-radius:999px;gap:8px;"><span>◆ 皮肤 · 液态玻璃</span><span class="pv-pill-mini">面板</span></div><div class="pv-glass pv-focus pv-orb-mini">◆</div></div>`;
      }
      return `${loc("全应用全局默认基准 · 所有未单独调节区域继承")}<div class="pv-stack">
        <div class="pv-glass pv-switcher" style="transform:scale(.88);"><span class="pv-sw-thumb" style="transform:translateX(${runtime.previewSwitchIdx * 100}%)"></span><button type="button" class="pv-sw-btn" data-pv-sw="0">聊天</button><button type="button" class="pv-sw-btn" data-pv-sw="1">工作</button></div>
        <div class="pv-glass pv-composer-pill" style="padding:6px 11px;"><span>询问 ChatGPT…</span><span class="pv-send">↑</span></div>
      </div>`;
    };

    const syncMenuPreview = () => {
      const stage = shadow.getElementById("ds-preview-stage");
      const lbl = shadow.getElementById("ds-preview-label");
      const gridBtn = shadow.getElementById("ds-preview-grid-btn");
      if (!stage) return;
      const zone = runtime.selectedZone || "global";
      if (lbl) lbl.textContent = `${ZONE_DETAILS[zone][0]} · 实时光学模拟`;
      stage.classList.toggle("show-grid", Boolean(runtime.previewGrid));
      if (gridBtn) gridBtn.classList.toggle("active", Boolean(runtime.previewGrid));
      const key = `${zone}:${runtime.previewSwitchIdx}:${runtime.previewToggleA}:${runtime.previewToggleB}`;
      if (lastPreviewKey !== key) {
        lastPreviewKey = key;
        stage.innerHTML = renderPreviewMarkup(zone);
      }
      syncPreviewOptics(window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS);
    };

    const setPanelOpen = (nextOpen, animate = true) => {
      const reduced = window.__dsCurrentLiveParams?.motionMode === "off" || window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      runtime.activeFlipAnim?.cancel();
      runtime.activeFlipAnim = null;
      runtime.open = nextOpen;
      syncMenuPreview();

      if (!animate || reduced || document.hidden) {
        fab.hidden = nextOpen;
        drawer.hidden = !nextOpen;
        syncPositions();
        persistUi();
        return;
      }

      if (nextOpen) {
        syncPositions();
        const fd = getFabDims();
        const dd = getDrawerDims();
        const startT = `translate3d(${curFabPos.x.toFixed(1)}px, ${curFabPos.y.toFixed(1)}px, 0) scale(${(fd.w / dd.w).toFixed(4)}, ${(fd.h / dd.h).toFixed(4)})`;
        const endT = `translate3d(${curDrawerPos.x.toFixed(1)}px, ${curDrawerPos.y.toFixed(1)}px, 0) scale(1, 1)`;
        fab.hidden = true;
        drawer.hidden = false;
        drawer.style.transformOrigin = "top left";
        const animation = drawer.animate([
          { transform: startT, borderRadius: "999px", opacity: 0.72 },
          { transform: endT, borderRadius: "24px", opacity: 1 },
        ], { duration: 280, easing: "cubic-bezier(0.22, 1.18, 0.36, 1)" });
        runtime.activeFlipAnim = animation;
        animation.onfinish = () => {
          if (runtime.activeFlipAnim !== animation) return;
          runtime.activeFlipAnim = null;
          syncPositions();
        };
      } else {
        syncPositions();
        const fd = getFabDims();
        const dd = getDrawerDims();
        const startT = `translate3d(${curDrawerPos.x.toFixed(1)}px, ${curDrawerPos.y.toFixed(1)}px, 0) scale(1, 1)`;
        const endT = `translate3d(${curFabPos.x.toFixed(1)}px, ${curFabPos.y.toFixed(1)}px, 0) scale(${(fd.w / dd.w).toFixed(4)}, ${(fd.h / dd.h).toFixed(4)})`;
        drawer.style.transformOrigin = "top left";
        const finishClose = () => {
          if (runtime.activeFlipAnim !== animation) return;
          runtime.activeFlipAnim = null;
          drawer.hidden = true;
          fab.hidden = false;
          syncPositions();
          fab.animate([
            { transform: `translate3d(${curFabPos.x.toFixed(1)}px, ${curFabPos.y.toFixed(1)}px, 0) scale(0.86)` },
            { transform: `translate3d(${curFabPos.x.toFixed(1)}px, ${curFabPos.y.toFixed(1)}px, 0) scale(1)` },
          ], { duration: 200, easing: "cubic-bezier(0.22, 1.24, 0.36, 1)" });
        };
        // HarmonyOS 7 Exit-Only Gaussian Blur Dissolve on Studio drawer close (0px blur on open!)
        const animation = drawer.animate([
          { transform: startT, borderRadius: "24px", opacity: 1, filter: "blur(0px)" },
          { transform: endT, borderRadius: "999px", opacity: 0.12, filter: "blur(12px)" },
        ], { duration: 205, easing: "cubic-bezier(0.32, 0, 0.28, 1)" });
        runtime.activeFlipAnim = animation;
        animation.onfinish = finishClose;
      }
      persistUi();
    };

    // Incremental Card Renderer & OffscreenCanvas Hardware Thumbnail Cache Pipeline
    const cardEls = new Map();
    const hydrateQueue = [];

    const hydrateNextThumb = async () => {
      if (runtime.thumbQueueRunning) return;
      runtime.thumbQueueRunning = true;
      try {
        while (hydrateQueue.length > 0) {
          const item = hydrateQueue.shift();
          if (!item || !item.thumbKey || runtime.thumbHydrated.has(item.folder)) continue;
          runtime.thumbHydrated.add(item.folder);
          const card = cardEls.get(item.folder);
          if (!card) continue;
          const imgEl = card.querySelector(".thumb-img");
          if (!imgEl || imgEl.classList.contains("loaded")) continue;

          const res = await callRpc("getThemeThumbSource", { folder: item.folder });
          if (!res?.ok || !res.dataUrl) continue;

          try {
            const srcImg = new Image();
            srcImg.decoding = "async";
            await new Promise((resolve, reject) => {
              srcImg.onload = resolve;
              srcImg.onerror = reject;
              srcImg.src = res.dataUrl;
            });
            if (typeof srcImg.decode === "function") {
              try { await srcImg.decode(); } catch {}
            }
            const imgW = srcImg.naturalWidth || 1;
            const imgH = srcImg.naturalHeight || 1;
            const tw = 280;
            const th = 175;
            const srcAR = imgW / Math.max(1, imgH);
            const dstAR = tw / th;
            let sw = imgW;
            let sh = imgH;
            let sx = 0;
            let sy = 0;
            const fx = Math.max(0, Math.min(1, Number(item.focusX ?? 0.5)));
            const fy = Math.max(0, Math.min(1, Number(item.focusY ?? 0.45)));
            if (srcAR > dstAR) {
              sw = Math.round(imgH * dstAR);
              sx = Math.round((imgW - sw) * fx);
            } else {
              sh = Math.round(imgW / dstAR);
              sy = Math.round((imgH - sh) * fy);
            }
            let thumbDataUrl = "";
            if (typeof OffscreenCanvas === "function") {
              const oc = new OffscreenCanvas(tw, th);
              const octx = oc.getContext("2d");
              octx.drawImage(srcImg, sx, sy, sw, sh, 0, 0, tw, th);
              const jpgBlob = await oc.convertToBlob({ type: "image/jpeg", quality: 0.78 });
              thumbDataUrl = await new Promise((resolve) => {
                const fr = new FileReader();
                fr.onloadend = () => resolve(String(fr.result || ""));
                fr.readAsDataURL(jpgBlob);
              });
            } else {
              const c = document.createElement("canvas");
              c.width = tw; c.height = th;
              c.getContext("2d").drawImage(srcImg, sx, sy, sw, sh, 0, 0, tw, th);
              thumbDataUrl = c.toDataURL("image/jpeg", 0.78);
            }
            if (thumbDataUrl) {
              imgEl.src = thumbDataUrl;
              imgEl.classList.add("loaded");
              item.thumb = thumbDataUrl;
              callRpc("saveThemeThumb", { thumbKey: item.thumbKey, dataUrl: thumbDataUrl });
            }
          } catch {}
          await new Promise((r) => setTimeout(r, 20));
        }
      } finally {
        runtime.thumbQueueRunning = false;
      }
    };

    const syncThemeCards = () => {
      const themes = runtime.state?.themes || [];
      const activeFolder = runtime.state?.activeThemeId || THEME.folder || THEME.id;
      const q = runtime.search.trim().toLowerCase();

      for (const t of themes) {
        let card = cardEls.get(t.folder);
        if (!card) {
          card = document.createElement("button");
          card.type = "button";
          card.className = "theme-card";
          card.dataset.folder = t.folder;
          const bg1 = t.colors?.bg || "#dce6f8";
          const bg2 = t.colors?.surface || t.colors?.accent || "#99b4ef";
          const acc = t.colors?.accent || "#4f6df5";
          card.style.setProperty("--card-fallback", `radial-gradient(110% 90% at 25% 20%, ${acc}55 0%, transparent 65%), linear-gradient(145deg, ${bg1}, ${bg2})`);
          card.innerHTML = `
            <div class="card-thumb">
              <img class="thumb-img" alt="" loading="lazy" />
              <div class="thumb-scrim"></div>
              <span class="thumb-tag ${t.isLiquidGlass ? "lg" : ""}">${t.isLiquidGlass ? "液态玻璃" : (t.appearance === "dark" ? "深色" : "浅色")}</span>
              <span class="thumb-active" hidden>使用中</span>
              ${t.isLiquidGlass ? "" : `<span class="thumb-synth" role="button" tabindex="0" title="仅保留壁纸并自动采样配色，生成全新液态玻璃主题（保留原版）">${t.hasLiquidGlassVariant ? "✨ 重新合成" : "✨ 合成液态玻璃"}</span>`}
            </div>
            <div class="card-meta">
              <div class="card-title">${esc(t.name)}</div>
              <div class="card-sub">${esc(t.brandSubtitle || (t.appearance === "dark" ? "Dark Theme" : "Light Theme"))}</div>
            </div>
          `;
          const synthEl = card.querySelector(".thumb-synth");
          if (synthEl) {
            synthEl.addEventListener("click", async (ev) => {
              ev.stopPropagation();
              ev.preventDefault();
              if (runtime.busyTheme) return;
              runtime.busyTheme = t.folder;
              const prevText = synthEl.textContent;
              synthEl.textContent = "合成中…";
              synthEl.setAttribute("disabled", "true");
              const res = await callRpc("synthesizeLiquidGlass", { folder: t.folder, apply: true });
              runtime.busyTheme = null;
              synthEl.removeAttribute("disabled");
              synthEl.textContent = res?.ok ? "✨ 重新合成" : prevText;
              if (res?.ok) {
                runtime.state = res;
                runtime.barePreview = false;
                renderState();
              }
            });
          }
          card.addEventListener("click", async () => {
            if (runtime.busyTheme) return;
            runtime.busyTheme = t.folder;
            card.style.opacity = "0.72";
            const res = await callRpc("switchTheme", { folder: t.folder });
            runtime.busyTheme = null;
            card.style.opacity = "";
            if (res?.ok) {
              runtime.state = res;
              runtime.barePreview = false;
              renderState();
            }
          });
          cardEls.set(t.folder, card);
          themeGrid.appendChild(card);
        }

        const imgEl = card.querySelector(".thumb-img");
        if (t.thumb && imgEl && !imgEl.classList.contains("loaded")) {
          imgEl.src = t.thumb;
          imgEl.style.objectPosition = `${Math.round((t.focusX ?? 0.5) * 100)}% ${Math.round((t.focusY ?? 0.45) * 100)}%`;
          imgEl.classList.add("loaded");
        } else if (!t.thumb && t.thumbKey && !runtime.thumbHydrated.has(t.folder)) {
          hydrateQueue.push(t);
        }

        const isActive = t.id === activeFolder || t.folder === activeFolder;
        card.classList.toggle("active", isActive);
        const badge = card.querySelector(".thumb-active");
        if (badge) badge.hidden = !isActive;

        const matchKind = runtime.filterKind === "all" || t.appearance === runtime.filterKind;
        const matchText = !q || `${t.name} ${t.id} ${t.folder} ${t.brandSubtitle || ""}`.toLowerCase().includes(q);
        card.hidden = !(matchKind && matchText);
      }

      if (hydrateQueue.length > 0) hydrateNextThumb();
    };

    const renderState = () => {
      const bodyEl = shadow.querySelector(".body");
      const prevScrollTop = bodyEl ? bodyEl.scrollTop : 0;
      syncStyles();
      const s = runtime.state;
      const activeName = s?.activeThemeName || THEME.name || "JBY Liquid Glass";
      fab.dataset.mode = runtime.pillMode === "pill" ? "pill" : "orb";
      shadow.getElementById("ds-fab-badge").textContent = runtime.barePreview ? "原版对比" : activeName;
      shadow.getElementById("ds-active-sub").textContent = runtime.barePreview ? "原版裸眼对比中" : activeName;

      const bareBtn = shadow.getElementById("ds-bare-toggle");
      bareBtn.classList.toggle("active", runtime.barePreview);
      bareBtn.textContent = runtime.barePreview ? "恢复皮肤" : "对比原版";

      const tabIdx = runtime.activeTab === "tune" ? 1 : (runtime.activeTab === "auto" ? 2 : 0);
      shadow.getElementById("ds-tab-slider").style.transform = `translateX(${tabIdx * 100}%)`;
      shadow.querySelectorAll("[data-tab]").forEach((btn) => {
        btn.setAttribute("aria-selected", String(btn.dataset.tab === runtime.activeTab));
      });
      shadow.querySelectorAll("[data-view]").forEach((v) => {
        v.hidden = v.dataset.view !== runtime.activeTab;
      });
      shadow.querySelectorAll("[data-kind]").forEach((c) => {
        c.classList.toggle("active", c.dataset.kind === runtime.filterKind);
      });
      shadow.querySelectorAll("[data-pillmode]").forEach((c) => {
        c.classList.toggle("active", c.dataset.pillmode === runtime.pillMode);
      });

      const cur = window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS;
      const zName = mapSelectedZone(runtime.selectedZone);
      runtime.selectedZone = zName;
      syncMenuPreview();
      const zEff = resolveZoneEffective(cur, zName);
      const hasCustomZone = zName !== "global" && Boolean(cur.zones?.[zName] && Object.keys(cur.zones[zName]).length > 0);
      const zStatus = shadow.getElementById("ds-zone-status");
      const zResetBtn = shadow.getElementById("ds-reset-zone");
      if (zStatus) zStatus.textContent = ZONE_DETAILS[zName][0];
      const zDesc = shadow.getElementById("ds-zone-description");
      if (zDesc) zDesc.textContent = ZONE_DETAILS[zName][1];
      if (zResetBtn) zResetBtn.hidden = !hasCustomZone;
      shadow.querySelectorAll("[data-zone]").forEach((btn) => {
        const bZone = btn.dataset.zone;
        btn.classList.toggle("active", bZone === zName);
        btn.setAttribute("aria-pressed", String(bZone === zName));
        const isCust = bZone !== "global" && Boolean(cur.zones?.[bZone] && Object.keys(cur.zones[bZone]).length > 0);
        btn.classList.toggle("customized", isCust);
      });

      shadow.querySelectorAll("[data-tunetab]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tunetab === runtime.tuneTab);
      });
      shadow.querySelectorAll("[data-tunepane]").forEach((pane) => {
        pane.hidden = pane.dataset.tunepane !== runtime.tuneTab;
      });

      const formatVal = (k, v) => {
        if (k === "lightAngle") return `${v}°`;
        if (k === "springResponse") return `${(v / 100).toFixed(2)}s`;
        if (k === "fontWeightBoost") return v > 0 ? `+${v}` : String(v);
        return `${v}%`;
      };
      const GLOBAL_ONLY_KEYS = new Set(["springResponse", "springDamping", "fxPointLightIntensity", "fontWeightBoost"]);
      for (const [k] of [...MATERIAL_SLIDERS, ...LIGHT_SLIDERS, ...MOTION_SLIDERS]) {
        const inp = shadow.querySelector(`[data-tune="${k}"]`);
        const valEl = shadow.getElementById(`ds-val-${k}`);
        const val = GLOBAL_ONLY_KEYS.has(k) ? (cur[k] ?? DEFAULT_LIVE_PARAMS[k]) : (zEff[k] ?? DEFAULT_LIVE_PARAMS[k]);
        if (inp && inp.value !== String(val)) inp.value = String(val);
        if (valEl) valEl.textContent = formatVal(k, val);
      }
      for (const [k] of MOTION_TOGGLES) {
        const chk = shadow.querySelector(`[data-fx-toggle="${k}"]`);
        if (chk) chk.checked = cur[k] !== false;
      }

      const opState = s?.opticalPresets || { defaultPresetId: null, presets: [] };
      const opList = Array.isArray(opState.presets) ? opState.presets : [];
      const pListEl = shadow.getElementById("ds-preset-list");
      const pStatusEl = shadow.getElementById("ds-preset-status");
      const pDelBtn = shadow.getElementById("ds-preset-del");
      if (runtime.selectedPresetId && !opList.some((p) => p.id === runtime.selectedPresetId)) {
        runtime.selectedPresetId = null;
      }
      const activePresetObj = opList.find((p) => p.id === runtime.selectedPresetId) || opList.find((p) => p.id === opState.defaultPresetId) || null;
      if (pStatusEl) {
        pStatusEl.textContent = activePresetObj
          ? (activePresetObj.id === opState.defaultPresetId ? `${activePresetObj.name} · ★默认` : activePresetObj.name)
          : `共 ${opList.length} 项`;
      }
      if (pDelBtn) pDelBtn.hidden = !(runtime.selectedPresetId && opList.some((p) => p.id === runtime.selectedPresetId));
      const presetSig = JSON.stringify({
        def: opState.defaultPresetId || "",
        sel: runtime.selectedPresetId || "",
        items: opList.map((p) => `${p.id}:${p.name}`),
      });
      if (pListEl && (!pListEl.childElementCount || runtime.lastPresetSig !== presetSig)) {
        runtime.lastPresetSig = presetSig;
        pListEl.textContent = "";
        for (const p of opList) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "chip";
          if (p.id === runtime.selectedPresetId) btn.classList.add("active");
          btn.textContent = p.id === opState.defaultPresetId ? `★ ${p.name}` : p.name;
          btn.title = p.id === opState.defaultPresetId ? "全局默认预设（新皮肤与双端共用）" : "点击立即应用此预设到当前皮肤";
          btn.addEventListener("click", async () => {
            runtime.selectedPresetId = p.id;
            const applied = applyLiveTuneRuntime(p.params);
            renderState();
            const res = await commitLiveTune(applied);
            if (res?.ok) {
              runtime.state = res;
              renderState();
            }
          });
          pListEl.appendChild(btn);
        }
      }
      shadow.querySelectorAll("[data-motion]").forEach((c) => {
        c.classList.toggle("active", c.dataset.motion === cur.motionMode);
      });
      shadow.querySelectorAll("[data-lightlevel]").forEach((c) => {
        c.classList.toggle("active", c.dataset.lightlevel === (cur.fxLightLevel || "balanced"));
      });
      shadow.querySelectorAll("[data-glassstyle]").forEach((c) => {
        c.classList.toggle("active", c.dataset.glassstyle === (cur.glassStyle || "crystal"));
      });

      const ge = shadow.getElementById("ds-guard-enabled");
      const glCheckbox = shadow.getElementById("ds-guard-launch");
      if (ge) ge.checked = Boolean(s?.guardConfig?.autoGuardEnabled);
      if (glCheckbox) glCheckbox.checked = Boolean(s?.guardConfig?.autoLaunchCodexOnBoot);

      if (fab.hidden !== runtime.open) fab.hidden = runtime.open;
      if (drawer.hidden !== !runtime.open) drawer.hidden = !runtime.open;
      syncThemeCards();
      syncPositions();
      if (bodyEl && Math.abs(bodyEl.scrollTop - prevScrollTop) > 1) {
        bodyEl.scrollTop = prevScrollTop;
      }
    };

    if (!runtime.inited) {
      runtime.inited = true;
      bindDraggable(fab, true);
      bindDraggable(dragHandle, false);

      shadow.getElementById("ds-close-drawer").addEventListener("click", () => setPanelOpen(false, true));
      shadow.getElementById("ds-bare-toggle").addEventListener("click", async () => {
        runtime.barePreview = !runtime.barePreview;
        if (runtime.barePreview) {
          try { window[STATE_KEY]?.cleanup?.(); } catch {}
          renderState();
        } else {
          renderState();
          const res = await callRpc("reapplySkin", {});
          if (!res?.ok) window[DISABLED_KEY] = false;
        }
      });

      shadow.querySelectorAll("[data-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          runtime.activeTab = btn.dataset.tab || "themes";
          renderState();
          persistUi();
        });
      });

      shadow.querySelectorAll("[data-tunetab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          runtime.tuneTab = ["material", "light", "motion"].includes(btn.dataset.tunetab) ? btn.dataset.tunetab : "material";
          renderState();
          persistUi();
        });
      });

      shadow.getElementById("ds-preview-grid-btn")?.addEventListener("click", () => {
        runtime.previewGrid = !runtime.previewGrid;
        syncMenuPreview();
      });
      shadow.getElementById("ds-preview-stage")?.addEventListener("click", (e) => {
        const sw = e.target?.closest?.("[data-pv-sw]");
        if (sw) {
          runtime.previewSwitchIdx = Number(sw.dataset.pvSw) === 0 ? 0 : 1;
          syncMenuPreview();
          return;
        }
        const tg = e.target?.closest?.("[data-pv-tg]");
        if (tg) {
          if (tg.dataset.pvTg === "A") runtime.previewToggleA = !runtime.previewToggleA;
          else runtime.previewToggleB = !runtime.previewToggleB;
          syncMenuPreview();
        }
      });

      shadow.getElementById("ds-search").addEventListener("input", (e) => {
        runtime.search = e.target.value || "";
        syncThemeCards();
      });
      shadow.querySelectorAll("[data-kind]").forEach((btn) => {
        btn.addEventListener("click", () => {
          runtime.filterKind = btn.dataset.kind || "all";
          renderState();
        });
      });

      shadow.querySelectorAll("[data-zone]").forEach((btn) => {
        btn.addEventListener("click", () => {
          runtime.selectedZone = mapSelectedZone(btn.dataset.zone || "global");
          renderState();
          persistUi();
        });
      });

      shadow.getElementById("ds-reset-zone")?.addEventListener("click", async () => {
        if (runtime.selectedZone === "global") return;
        clearTimeout(runtime.debounceCommit);
        const base = window.__dsCurrentLiveParams || { ...DEFAULT_LIVE_PARAMS };
        const nextZones = { ...(base.zones || {}) };
        delete nextZones[runtime.selectedZone];
        const cur = applyLiveTuneRuntime({ ...base, zones: nextZones });
        renderState();
        await commitLiveTune(cur);
      });

      const GLOBAL_ONLY_KEYS = new Set(["springResponse", "springDamping", "fxPointLightIntensity", "fontWeightBoost"]);
      const syncKeyPair = (obj, key, numVal) => {
        const next = { ...obj, [key]: numVal };
        if (key === "tint") next.transparency = 100 - numVal;
        else if (key === "blur") next.blurScale = numVal;
        else if (key === "refract") next.refractScale = numVal;
        else if (key === "rimLight") next.rimIntensity = numVal;
        return next;
      };
      shadow.querySelectorAll("[data-tune]").forEach((inp) => {
        const key = inp.dataset.tune;
        inp.addEventListener("input", () => {
          const base = window.__dsCurrentLiveParams || { ...DEFAULT_LIVE_PARAMS };
          const numVal = Number(inp.value);
          let nextPayload;
          if (GLOBAL_ONLY_KEYS.has(key) || runtime.selectedZone === "global") {
            nextPayload = syncKeyPair(base, key, numVal);
          } else {
            const nextZones = { ...(base.zones || {}) };
            nextZones[runtime.selectedZone] = syncKeyPair(nextZones[runtime.selectedZone] || {}, key, numVal);
            nextPayload = { ...base, zones: nextZones };
          }
          const cur = applyLiveTuneRuntime(nextPayload);
          const effVal = GLOBAL_ONLY_KEYS.has(key) ? cur[key] : resolveZoneEffective(cur, runtime.selectedZone)[key];
          const valEl = shadow.getElementById(`ds-val-${key}`);
          if (valEl) {
            valEl.textContent = key === "lightAngle" ? `${effVal}°`
              : key === "springResponse" ? `${(effVal / 100).toFixed(2)}s`
              : key === "fontWeightBoost" ? (effVal > 0 ? `+${effVal}` : String(effVal))
              : `${effVal}%`;
          }
          if (!GLOBAL_ONLY_KEYS.has(key) && runtime.selectedZone !== "global") {
            const zBtn = shadow.querySelector(`[data-zone="${runtime.selectedZone}"]`);
            zBtn?.classList.add("customized");
            const zResetBtn = shadow.getElementById("ds-reset-zone");
            if (zResetBtn) zResetBtn.hidden = false;
          }
        });
        inp.addEventListener("change", () => {
          clearTimeout(runtime.debounceCommit);
          runtime.debounceCommit = setTimeout(() => {
            commitLiveTune(window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS);
          }, 40);
        });
      });

      shadow.querySelectorAll("[data-motion]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const base = window.__dsCurrentLiveParams || { ...DEFAULT_LIVE_PARAMS };
          const cur = applyLiveTuneRuntime({ ...base, motionMode: btn.dataset.motion || "spring" });
          renderState();
          commitLiveTune(cur);
        });
      });

      shadow.querySelectorAll("[data-lightlevel]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const base = window.__dsCurrentLiveParams || { ...DEFAULT_LIVE_PARAMS };
          const cur = applyLiveTuneRuntime({ ...base, fxLightLevel: btn.dataset.lightlevel || "balanced" });
          renderState();
          commitLiveTune(cur);
        });
      });

      shadow.querySelectorAll("[data-glassstyle]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const base = window.__dsCurrentLiveParams || { ...DEFAULT_LIVE_PARAMS };
          const nextStyle = btn.dataset.glassstyle || "crystal";
          const cur = applyLiveTuneRuntime({ ...base, glassStyle: nextStyle });
          renderState();
          commitLiveTune(cur);
        });
      });

      shadow.querySelectorAll("[data-fx-toggle]").forEach((chk) => {
        const key = chk.dataset.fxToggle;
        chk.addEventListener("change", (e) => {
          const base = window.__dsCurrentLiveParams || { ...DEFAULT_LIVE_PARAMS };
          const cur = applyLiveTuneRuntime({ ...base, [key]: Boolean(e.target.checked) });
          renderState();
          commitLiveTune(cur);
        });
      });

      shadow.getElementById("ds-reset-tune").addEventListener("click", async () => {
        const res = await callRpc("resetThemeParams", { themeId: THEME.id });
        if (res?.ok) {
          runtime.state = res;
          if (res.liveParams) applyLiveTuneRuntime(res.liveParams);
          renderState();
        } else {
          applyLiveTuneRuntime(DEFAULT_LIVE_PARAMS);
          renderState();
        }
      });

      shadow.getElementById("ds-preset-save")?.addEventListener("click", async () => {
        const nameInp = shadow.getElementById("ds-preset-name");
        const cur = window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS;
        const customName = String(nameInp?.value || "").trim();
        const res = await callRpc("savePreset", { name: customName, params: cur });
        if (res?.ok) {
          runtime.state = res;
          if (res.savedPreset?.id) runtime.selectedPresetId = res.savedPreset.id;
          if (nameInp && customName) nameInp.value = "";
          renderState();
        }
      });

      shadow.getElementById("ds-preset-default")?.addEventListener("click", async () => {
        const nameInp = shadow.getElementById("ds-preset-name");
        const cur = window.__dsCurrentLiveParams || DEFAULT_LIVE_PARAMS;
        const customName = String(nameInp?.value || "").trim();
        const opList = runtime.state?.opticalPresets?.presets || [];
        const hasSel = Boolean(runtime.selectedPresetId && opList.some((p) => p.id === runtime.selectedPresetId));
        const res = await callRpc("setDefaultPreset", {
          presetId: (!customName && hasSel) ? runtime.selectedPresetId : null,
          name: customName,
          params: cur,
        });
        if (res?.ok) {
          runtime.state = res;
          if (res.opticalPresets?.defaultPresetId) runtime.selectedPresetId = res.opticalPresets.defaultPresetId;
          if (nameInp && customName) nameInp.value = "";
          renderState();
        }
      });

      shadow.getElementById("ds-preset-del")?.addEventListener("click", async () => {
        if (!runtime.selectedPresetId) return;
        const res = await callRpc("deletePreset", { presetId: runtime.selectedPresetId });
        if (res?.ok) {
          runtime.state = res;
          runtime.selectedPresetId = null;
          renderState();
        }
      });

      shadow.querySelectorAll("[data-pillmode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          runtime.pillMode = btn.dataset.pillmode === "pill" ? "pill" : "orb";
          runtime.minimized = runtime.pillMode === "orb";
          renderState();
          persistUi();
        });
      });

      const pushGuard = () => {
        const nextGuard = {
          autoGuardEnabled: Boolean(shadow.getElementById("ds-guard-enabled")?.checked),
          autoLaunchCodexOnBoot: Boolean(shadow.getElementById("ds-guard-launch")?.checked),
        };
        callRpc("setGuardConfig", { guardConfig: nextGuard });
      };
      shadow.getElementById("ds-guard-enabled").addEventListener("change", pushGuard);
      shadow.getElementById("ds-guard-launch").addEventListener("change", pushGuard);

      shadow.getElementById("ds-reapply-btn").addEventListener("click", () => callRpc("reapplySkin", {}));
      shadow.querySelectorAll("[data-folder]").forEach((btn) => {
        btn.addEventListener("click", () => callRpc("openFolder", { target: btn.dataset.folder }));
      });
    }

    if (runtime.keyHandler) window.removeEventListener("keydown", runtime.keyHandler);
    runtime.keyHandler = (e) => {
      if (e.key === "Escape" && runtime.open) {
        setPanelOpen(false, true);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault();
        setPanelOpen(!runtime.open, true);
      }
    };
    window.addEventListener("keydown", runtime.keyHandler);

    if (runtime.resizeHandler) window.removeEventListener("resize", runtime.resizeHandler);
    runtime.resizeHandler = () => syncPositions();
    window.addEventListener("resize", runtime.resizeHandler, { passive: true });

    callRpc("getState", {}).then((res) => {
      if (res?.ok) {
        runtime.state = res;
        if (res.ui) {
          if (res.ui.pillMode) runtime.pillMode = res.ui.pillMode === "pill" ? "pill" : "orb";
          if (typeof res.ui.panelOpen === "boolean") runtime.open = res.ui.panelOpen;
          if (["themes", "tune", "auto"].includes(res.ui.activeTab)) runtime.activeTab = res.ui.activeTab;
          if (["material", "light", "motion"].includes(res.ui.tuneTab)) runtime.tuneTab = res.ui.tuneTab;
          if (res.ui.selectedZone) runtime.selectedZone = mapSelectedZone(res.ui.selectedZone);
          if (typeof res.ui.posX === "number" && Number.isFinite(res.ui.posX)) runtime.posX = Math.max(0, Math.min(1, res.ui.posX));
          if (typeof res.ui.posY === "number" && Number.isFinite(res.ui.posY)) runtime.posY = Math.max(0, Math.min(1, res.ui.posY));
        }
        if (res.liveParams) applyLiveTuneRuntime(res.liveParams);
        renderState();
      }
    });

    window.__dsPluginOnSync = (nextState) => {
      if (nextState?.ok) {
        runtime.state = nextState;
        if (nextState.liveParams) applyLiveTuneRuntime(nextState.liveParams);
        renderState();
      }
    };

    window.__dsPluginTeardown = () => {
      stopGlide();
      runtime.activeFlipAnim?.cancel();
      clearTimeout(runtime.debounceCommit);
      if (runtime.keyHandler) window.removeEventListener("keydown", runtime.keyHandler);
      if (runtime.resizeHandler) window.removeEventListener("resize", runtime.resizeHandler);
      document.getElementById(HOST_ID)?.remove();
      delete window.__dsPluginRuntime;
      delete window.__dsStudioApplyOptics;
      delete window.__dsPluginResolveRpc;
      delete window.__dsPluginOnSync;
      delete window.__dsPluginTeardown;
    };

    renderState();
  };

  try {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mountDreamSkinPluginStudio, { once: true });
    } else {
      mountDreamSkinPluginStudio();
    }
  } catch {}

  return {
    installed: true,
    version: VERSION,
    themeId: THEME.id || "custom",
    revision: PAYLOAD_REVISION,
    shell: resolvedShell(),
    scope: initialScope,
    styleMode,
    analysis: artAnalysis,
  };
})(__DREAM_SKIN_CSS_JSON__, __DREAM_SKIN_ART_JSON__, __DREAM_SKIN_THEME_JSON__)
