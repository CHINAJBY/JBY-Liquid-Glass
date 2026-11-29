import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export const LIQUID_ZONES = Object.freeze([
  "composerChat", "composerWork", "workRail", "composerCodex", "codexRail",
  "header", "switcher", "sidebar",
  "bubble", "writing", "agentCard", "library", "cards",
  "slash", "attach", "sidebarPop", "popover", "settings", "studio",
  "composer", "rail",
]);

export const DEFAULT_LIVE_PARAMS = Object.freeze({
  // Legacy-compatible core fields (kept synced with v4 10-dim fields)
  transparency: 96,
  refractScale: 145,
  blurScale: 0,
  rimIntensity: 130,
  // v4 10-Dimension Liquid Glass Optical Parameters
  // Group 1: 光学材质 (模糊 / 折射 / 强度 / 色散 / 染色)
  glassStyle: "crystal",
  blur: 0,
  refract: 145,
  strength: 132,
  dispersion: 34,
  tint: 4,
  // Group 2: 光感亮边 (高光 / 亮边 / 对角 / 锐度 / 宽度)
  specular: 122,
  rimLight: 132,
  lightAngle: 135,
  sharpness: 74,
  bevelWidth: 115,
  // HarmonyOS 7 Light & Gravity Motion Controls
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
});

const MAX_BYTES = 512 * 1024;

const clampNum = (value, min, max, fallback) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.round(Math.min(max, Math.max(min, num)));
};

const normalizeZoneParams = (raw) => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out = {};
  const hasTint = raw.tint !== undefined && raw.tint !== null;
  const hasTrans = raw.transparency !== undefined && raw.transparency !== null;
  if (hasTint) {
    out.tint = clampNum(raw.tint, 0, 100, DEFAULT_LIVE_PARAMS.tint);
    out.transparency = 100 - out.tint;
  } else if (hasTrans) {
    out.transparency = clampNum(raw.transparency, 0, 100, DEFAULT_LIVE_PARAMS.transparency);
    out.tint = 100 - out.transparency;
  }
  const rawBlur = raw.blur ?? raw.blurScale;
  if (rawBlur !== undefined && rawBlur !== null) {
    out.blur = clampNum(rawBlur, 0, 200, DEFAULT_LIVE_PARAMS.blur);
    out.blurScale = out.blur;
  }
  const rawRefract = raw.refract ?? raw.refractScale;
  if (rawRefract !== undefined && rawRefract !== null) {
    out.refract = clampNum(rawRefract, 0, 200, DEFAULT_LIVE_PARAMS.refract);
    out.refractScale = out.refract;
  }
  const rawRim = raw.rimLight ?? raw.rimIntensity;
  if (rawRim !== undefined && rawRim !== null) {
    out.rimLight = clampNum(rawRim, 0, 200, DEFAULT_LIVE_PARAMS.rimLight);
    out.rimIntensity = out.rimLight;
  }
  if (raw.strength !== undefined && raw.strength !== null) out.strength = clampNum(raw.strength, 0, 200, DEFAULT_LIVE_PARAMS.strength);
  if (raw.dispersion !== undefined && raw.dispersion !== null) out.dispersion = clampNum(raw.dispersion, 0, 100, DEFAULT_LIVE_PARAMS.dispersion);
  if (raw.specular !== undefined && raw.specular !== null) out.specular = clampNum(raw.specular, 0, 200, DEFAULT_LIVE_PARAMS.specular);
  if (raw.lightAngle !== undefined && raw.lightAngle !== null) out.lightAngle = clampNum(raw.lightAngle, 0, 360, DEFAULT_LIVE_PARAMS.lightAngle);
  if (raw.sharpness !== undefined && raw.sharpness !== null) out.sharpness = clampNum(raw.sharpness, 0, 100, DEFAULT_LIVE_PARAMS.sharpness);
  if (raw.bevelWidth !== undefined && raw.bevelWidth !== null) out.bevelWidth = clampNum(raw.bevelWidth, 20, 200, DEFAULT_LIVE_PARAMS.bevelWidth);
  return Object.keys(out).length ? out : null;
};

export function normalizeLiveParams(raw = {}, baseTransparency = 88) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const fallbackAlpha = clampNum(baseTransparency, 0, 100, DEFAULT_LIVE_PARAMS.transparency);
  const motionMode = ["spring", "lite", "off"].includes(src.motionMode)
    ? src.motionMode
    : DEFAULT_LIVE_PARAMS.motionMode;
  const glassStyle = ["crystal", "smoked", "pure"].includes(src.glassStyle)
    ? src.glassStyle
    : DEFAULT_LIVE_PARAMS.glassStyle;
  const fxLightLevel = ["strong", "balanced", "weak"].includes(src.fxLightLevel)
    ? src.fxLightLevel
    : DEFAULT_LIVE_PARAMS.fxLightLevel;
  const zones = {};
  if (src.zones && typeof src.zones === "object" && !Array.isArray(src.zones)) {
    for (const zid of LIQUID_ZONES) {
      const z = normalizeZoneParams(src.zones[zid]);
      if (z) zones[zid] = z;
    }
  }
  const tint = src.tint !== undefined && src.tint !== null
    ? clampNum(src.tint, 0, 100, 100 - fallbackAlpha)
    : 100 - clampNum(src.transparency ?? fallbackAlpha, 0, 100, fallbackAlpha);
  const transparency = 100 - tint;
  const blur = clampNum(src.blur ?? src.blurScale, 0, 200, DEFAULT_LIVE_PARAMS.blur);
  const refract = clampNum(src.refract ?? src.refractScale, 0, 200, DEFAULT_LIVE_PARAMS.refract);
  const rimLight = clampNum(src.rimLight ?? src.rimIntensity, 0, 200, DEFAULT_LIVE_PARAMS.rimLight);
  const boolOr = (val, def) => (typeof val === "boolean" ? val : def);
  return {
    transparency,
    refractScale: refract,
    blurScale: blur,
    rimIntensity: rimLight,
    glassStyle,
    blur,
    refract,
    strength: clampNum(src.strength, 0, 200, DEFAULT_LIVE_PARAMS.strength),
    dispersion: clampNum(src.dispersion, 0, 100, DEFAULT_LIVE_PARAMS.dispersion),
    tint,
    specular: clampNum(src.specular, 0, 200, DEFAULT_LIVE_PARAMS.specular),
    rimLight,
    lightAngle: clampNum(src.lightAngle, 0, 360, DEFAULT_LIVE_PARAMS.lightAngle),
    sharpness: clampNum(src.sharpness, 0, 100, DEFAULT_LIVE_PARAMS.sharpness),
    bevelWidth: clampNum(src.bevelWidth, 20, 200, DEFAULT_LIVE_PARAMS.bevelWidth),
    motionMode,
    fxLightLevel,
    fxEdgeFlow: boolOr(src.fxEdgeFlow, DEFAULT_LIVE_PARAMS.fxEdgeFlow),
    fxLocalColorSampling: boolOr(src.fxLocalColorSampling, DEFAULT_LIVE_PARAMS.fxLocalColorSampling),
    springResponse: clampNum(src.springResponse, 8, 36, DEFAULT_LIVE_PARAMS.springResponse),
    springDamping: clampNum(src.springDamping, 55, 100, DEFAULT_LIVE_PARAMS.springDamping),
    fxMagneticHover: boolOr(src.fxMagneticHover, DEFAULT_LIVE_PARAMS.fxMagneticHover),
    fxFluidSwitcher: boolOr(src.fxFluidSwitcher, DEFAULT_LIVE_PARAMS.fxFluidSwitcher),
    fxPointLight: boolOr(src.fxPointLight, DEFAULT_LIVE_PARAMS.fxPointLight),
    fxPointLightIntensity: clampNum(src.fxPointLightIntensity, 0, 200, DEFAULT_LIVE_PARAMS.fxPointLightIntensity),
    fxPressSpring: boolOr(src.fxPressSpring, DEFAULT_LIVE_PARAMS.fxPressSpring),
    fxCometFlow: boolOr(src.fxCometFlow, DEFAULT_LIVE_PARAMS.fxCometFlow),
    fxPopTransition: boolOr(src.fxPopTransition, DEFAULT_LIVE_PARAMS.fxPopTransition),
    particlesEnabled: boolOr(src.particlesEnabled, DEFAULT_LIVE_PARAMS.particlesEnabled),
    fontWeightBoost: clampNum(src.fontWeightBoost, -80, 150, DEFAULT_LIVE_PARAMS.fontWeightBoost),
    zones,
  };
}

export function sharedStateRoot(platform = process.platform, env = process.env, home = os.homedir()) {
  return platform === "win32"
    ? path.join(env.LOCALAPPDATA || path.join(home, "AppData", "Local"), "JBYLiquidGlass")
    : path.join(home, "Library", "Application Support", "JBYLiquidGlassStudio");
}

export function opticalPresetsPath({
  presetsPath = null,
  platform = process.platform,
  env = process.env,
  home = os.homedir(),
} = {}) {
  if (presetsPath) return presetsPath;
  return path.join(sharedStateRoot(platform, env, home), "optical-presets.json");
}

async function readBoundedJson(filePath) {
  let handle;
  try {
    handle = await fs.open(filePath, "r");
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > MAX_BYTES) throw new Error("invalid json file");
    const bytes = Buffer.alloc(stat.size);
    let offset = 0;
    while (offset < stat.size) {
      const res = await handle.read(bytes, offset, stat.size - offset, offset);
      if (!res.bytesRead) break;
      offset += res.bytesRead;
    }
    return JSON.parse(bytes.subarray(0, offset).toString("utf8"));
  } finally {
    await handle?.close();
  }
}

async function writeAtomicJson(filePath, payload) {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tempPath = `${filePath}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const text = `${JSON.stringify(payload, null, 2)}\r\n`;
  await fs.writeFile(tempPath, text, "utf8");
  await fs.rename(tempPath, filePath);
}

function normalizePresetsPayload(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const seen = new Set();
  const presets = [];
  if (Array.isArray(src.presets)) {
    for (const item of src.presets) {
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const id = String(item.id || "").trim().slice(0, 80);
      const name = String(item.name || "").trim().slice(0, 60);
      if (!id || !name || seen.has(id)) continue;
      seen.add(id);
      presets.push({
        id,
        name,
        updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : new Date().toISOString(),
        params: normalizeLiveParams(item.params || {}),
      });
    }
  }
  const defaultPresetId = typeof src.defaultPresetId === "string" && seen.has(src.defaultPresetId)
    ? src.defaultPresetId
    : null;
  return {
    schemaVersion: 1,
    defaultPresetId,
    presets,
  };
}

export async function readOpticalPresets(options = {}) {
  const targetPath = opticalPresetsPath(options);
  try {
    const parsed = await readBoundedJson(targetPath);
    return normalizePresetsPayload(parsed);
  } catch {
    return { schemaVersion: 1, defaultPresetId: null, presets: [] };
  }
}

export async function writeOpticalPresets(state, options = {}) {
  const targetPath = opticalPresetsPath(options);
  const normalized = normalizePresetsPayload(state);
  await writeAtomicJson(targetPath, normalized);
  return normalized;
}

export async function resolveDefaultLiveParams(options = {}) {
  const state = await readOpticalPresets(options);
  if (state.defaultPresetId) {
    const match = state.presets.find((p) => p.id === state.defaultPresetId);
    if (match) return normalizeLiveParams(match.params);
  }
  return normalizeLiveParams(DEFAULT_LIVE_PARAMS);
}

export function nextAutoPresetName(presets = []) {
  const used = new Set();
  for (const p of presets) {
    const m = /^预设\s*(\d+)(?:\s*·.*)?$/.exec(String(p?.name || "").trim());
    if (m) used.add(Number(m[1]));
  }
  let n = 1;
  while (used.has(n)) n += 1;
  return `预设 ${n}`;
}

export async function saveOpticalPreset({ id = null, name = "", params = {}, setAsDefault = false } = {}, options = {}) {
  const state = await readOpticalPresets(options);
  const cleanNameInput = String(name || "").trim().slice(0, 60);
  const cleanParams = normalizeLiveParams(params);
  const now = new Date().toISOString();

  let target = id ? state.presets.find((p) => p.id === String(id).trim()) : null;
  if (!target && cleanNameInput) {
    target = state.presets.find((p) => p.name === cleanNameInput) || null;
  }

  if (target) {
    target.name = cleanNameInput || target.name;
    target.updatedAt = now;
    target.params = cleanParams;
  } else {
    const assignedName = cleanNameInput || nextAutoPresetName(state.presets);
    let newId = `preset-${Date.now().toString(36)}`;
    while (state.presets.some((p) => p.id === newId)) {
      newId = `preset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    }
    target = {
      id: newId,
      name: assignedName,
      updatedAt: now,
      params: cleanParams,
    };
    state.presets.push(target);
  }

  if (setAsDefault) {
    state.defaultPresetId = target.id;
  }
  const saved = await writeOpticalPresets(state, options);
  const savedPreset = saved.presets.find((p) => p.id === target.id) || target;
  return { preset: savedPreset, state: saved };
}

export async function setDefaultOpticalPreset(presetId, options = {}) {
  const state = await readOpticalPresets(options);
  if (presetId === null || presetId === undefined || presetId === "") {
    state.defaultPresetId = null;
  } else {
    const cleanId = String(presetId).trim();
    if (!state.presets.some((p) => p.id === cleanId)) {
      throw new Error(`Preset not found: ${cleanId}`);
    }
    state.defaultPresetId = cleanId;
  }
  return writeOpticalPresets(state, options);
}

export async function deleteOpticalPreset(presetId, options = {}) {
  const state = await readOpticalPresets(options);
  const cleanId = String(presetId || "").trim();
  state.presets = state.presets.filter((p) => p.id !== cleanId);
  if (state.defaultPresetId === cleanId) {
    state.defaultPresetId = null;
  }
  return writeOpticalPresets(state, options);
}
