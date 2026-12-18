import {
  DEFAULT_FONT,
  DEFAULT_TYPOGRAPHY,
  TYPOGRAPHY_LIMITS,
} from '@/core/constants/typography';
import type {
  CustomFontFormat,
  CustomFontMeta,
  ExtensionSettings,
  FontMode,
  FontReference,
  Language,
  SiteRuleConfig,
  TypographySettings,
} from '@/core/types';
import { getProfileById, resolveSiteProfile } from '@/profiles/registry';

export const STORAGE_KEY = 'matn_settings_v1';
export const CURRENT_SCHEMA_VERSION = 1;

const BLOCKED_PROTOCOLS = ['chrome:', 'chrome-extension:', 'edge:', 'about:', 'file:', 'view-source:', 'devtools:'];

export function normalizeHostname(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  for (const proto of BLOCKED_PROTOCOLS) {
    if (trimmed.toLowerCase().startsWith(proto)) {
      return null;
    }
  }

  try {
    const candidate = trimmed.includes('://') ? trimmed : `https://${trimmed}`;
    const url = new URL(candidate);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
    if (!host || !host.includes('.') || /\s/.test(host)) {
      return null;
    }
    if (!/^[a-z0-9.-]+$/.test(host)) {
      return null;
    }
    return host;
  } catch {
    return null;
  }
}

export function isSupportedWebUrl(urlString: string | undefined): string | null {
  if (!urlString) return null;
  try {
    const url = new URL(urlString);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    return normalizeHostname(url.hostname);
  } catch {
    return null;
  }
}

export function createSiteRule(
  hostname: string,
  baseFont: FontReference = DEFAULT_FONT,
  overrides: Partial<SiteRuleConfig> = {}
): SiteRuleConfig {
  const profile = resolveSiteProfile(hostname);
  const typography: TypographySettings = {
    ...DEFAULT_TYPOGRAPHY,
    ...(profile.defaultOverrides ?? {}),
    ...(overrides.typography ?? {}),
  };

  return {
    hostname,
    enabled: overrides.enabled ?? true,
    mode: overrides.mode ?? 'smart',
    font: overrides.font ?? { ...baseFont },
    typography,
    profileId: profile.id !== 'generic' ? profile.id : overrides.profileId,
    updatedAt: overrides.updatedAt ?? Date.now(),
  };
}

export function createDefaultSettings(): ExtensionSettings {
  const keepRule = createSiteRule('keep.google.com', DEFAULT_FONT, {
    enabled: true,
    mode: 'smart',
    profileId: 'google-keep',
  });

  return {
    version: CURRENT_SCHEMA_VERSION,
    globalEnabled: true,
    language: 'fa',
    defaultFont: { ...DEFAULT_FONT },
    sites: {
      'keep.google.com': keepRule,
    },
    customFonts: [],
  };
}

function clamp(num: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, num));
}

function normalizeFontReference(raw: unknown, fallback: FontReference): FontReference {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const obj = raw as Record<string, unknown>;
  const source = obj.source;
  if (source !== 'bundled' && source !== 'system' && source !== 'custom') {
    return { ...fallback };
  }
  const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : fallback.id;
  const family =
    typeof obj.family === 'string' && obj.family.trim() ? obj.family.trim() : fallback.family;
  const label =
    typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim() : family;
  return { id, source, family, label };
}

function normalizeTypography(
  raw: unknown,
  profileId: string | undefined
): TypographySettings {
  const profileDefaults = getProfileById(profileId)?.defaultOverrides ?? {};
  const base: TypographySettings = { ...DEFAULT_TYPOGRAPHY, ...profileDefaults };
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;

  const fontSizeScale =
    typeof obj.fontSizeScale === 'number' && Number.isFinite(obj.fontSizeScale)
      ? clamp(
          Math.round(obj.fontSizeScale * 100) / 100,
          TYPOGRAPHY_LIMITS.fontSizeScaleMin,
          TYPOGRAPHY_LIMITS.fontSizeScaleMax
        )
      : base.fontSizeScale;

  const lineHeight =
    obj.lineHeight === null
      ? null
      : typeof obj.lineHeight === 'number' && Number.isFinite(obj.lineHeight)
        ? clamp(
            Math.round(obj.lineHeight * 100) / 100,
            TYPOGRAPHY_LIMITS.lineHeightMin,
            TYPOGRAPHY_LIMITS.lineHeightMax
          )
        : base.lineHeight;

  const fontWeight =
    obj.fontWeight === null
      ? null
      : typeof obj.fontWeight === 'number' && Number.isFinite(obj.fontWeight)
        ? clamp(Math.round(obj.fontWeight / 100) * 100, 300, 800)
        : base.fontWeight;

  return {
    fontSizeScale,
    lineHeight,
    fontWeight,
    autoRtl: typeof obj.autoRtl === 'boolean' ? obj.autoRtl : base.autoRtl,
    protectCodeAndIcons:
      typeof obj.protectCodeAndIcons === 'boolean'
        ? obj.protectCodeAndIcons
        : base.protectCodeAndIcons,
  };
}

function normalizeCustomFontMeta(raw: unknown): CustomFontMeta | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : null;
  const family = typeof obj.family === 'string' && obj.family.trim() ? obj.family.trim() : null;
  const label = typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim() : family;
  const format = obj.format as CustomFontFormat;
  if (
    !id ||
    !family ||
    !label ||
    (format !== 'woff2' && format !== 'truetype' && format !== 'opentype')
  ) {
    return null;
  }
  return {
    id,
    family,
    label,
    format,
    fileName: typeof obj.fileName === 'string' ? obj.fileName : `${id}.${format}`,
    sizeBytes:
      typeof obj.sizeBytes === 'number' && Number.isFinite(obj.sizeBytes) ? obj.sizeBytes : 0,
    createdAt:
      typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
        ? obj.createdAt
        : Date.now(),
  };
}

export function normalizeSettings(raw: unknown): ExtensionSettings {
  const defaults = createDefaultSettings();
  if (!raw || typeof raw !== 'object') return defaults;

  const obj = raw as Record<string, unknown>;
  const language: Language = obj.language === 'en' ? 'en' : 'fa';
  const globalEnabled = typeof obj.globalEnabled === 'boolean' ? obj.globalEnabled : true;
  const defaultFont = normalizeFontReference(obj.defaultFont, DEFAULT_FONT);

  const customFonts: CustomFontMeta[] = Array.isArray(obj.customFonts)
    ? obj.customFonts
        .map(normalizeCustomFontMeta)
        .filter((item): item is CustomFontMeta => item !== null)
    : [];

  const sites: Record<string, SiteRuleConfig> = {};
  if (obj.sites && typeof obj.sites === 'object') {
    for (const [key, value] of Object.entries(obj.sites as Record<string, unknown>)) {
      const hostname = normalizeHostname(key);
      if (!hostname || !value || typeof value !== 'object') continue;
      const siteObj = value as Record<string, unknown>;
      const profile = resolveSiteProfile(hostname);
      const profileId = profile.id !== 'generic' ? profile.id : undefined;
      const mode: FontMode = siteObj.mode === 'full' ? 'full' : 'smart';
      sites[hostname] = {
        hostname,
        enabled: typeof siteObj.enabled === 'boolean' ? siteObj.enabled : true,
        mode,
        font: normalizeFontReference(siteObj.font, defaultFont),
        typography: normalizeTypography(siteObj.typography, profileId),
        profileId,
        updatedAt:
          typeof siteObj.updatedAt === 'number' && Number.isFinite(siteObj.updatedAt)
            ? siteObj.updatedAt
            : Date.now(),
      };
    }
  }

  return {
    version: CURRENT_SCHEMA_VERSION,
    globalEnabled,
    language,
    defaultFont,
    sites,
    customFonts,
  };
}

export function exportSettingsJson(settings: ExtensionSettings): string {
  const payload = {
    ...settings,
    // Binary custom font buffers live in IndexedDB and are not embedded in JSON backup
    customFonts: [],
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedSettings(
  jsonString: string,
  existingCustomFonts: CustomFontMeta[] = []
): ExtensionSettings {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    throw new Error('Invalid JSON syntax');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Settings JSON must be an object');
  }

  const obj = parsed as Record<string, unknown>;
  if (!('sites' in obj) && !('defaultFont' in obj) && !('language' in obj)) {
    throw new Error('JSON does not look like a Matn settings backup');
  }

  const normalized = normalizeSettings(obj);
  const existingIds = new Set(existingCustomFonts.map((f) => f.id));

  // If a site references a custom font that doesn't exist on this device, gracefully fall back to defaultFont
  const sanitizedSites: Record<string, SiteRuleConfig> = {};
  for (const [host, rule] of Object.entries(normalized.sites)) {
    if (rule.font.source === 'custom' && !existingIds.has(rule.font.id)) {
      sanitizedSites[host] = { ...rule, font: { ...normalized.defaultFont } };
    } else {
      sanitizedSites[host] = rule;
    }
  }

  return {
    ...normalized,
    defaultFont:
      normalized.defaultFont.source === 'custom' && !existingIds.has(normalized.defaultFont.id)
        ? { ...DEFAULT_FONT }
        : normalized.defaultFont,
    sites: sanitizedSites,
    customFonts: existingCustomFonts,
  };
}

export function findSiteRuleForHostname(
  sites: Record<string, SiteRuleConfig>,
  hostname: string
): SiteRuleConfig | undefined {
  const normalized = normalizeHostname(hostname);
  if (!normalized) return undefined;
  return sites[normalized];
}

export async function getSettings(): Promise<ExtensionSettings> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const raw = result[STORAGE_KEY];
  if (!raw) {
    const defaults = createDefaultSettings();
    await chrome.storage.local.set({ [STORAGE_KEY]: defaults });
    return defaults;
  }
  return normalizeSettings(raw);
}

export async function saveSettings(settings: ExtensionSettings): Promise<ExtensionSettings> {
  const normalized = normalizeSettings(settings);
  await chrome.storage.local.set({ [STORAGE_KEY]: normalized });
  return normalized;
}

export async function upsertSiteRule(rule: SiteRuleConfig): Promise<ExtensionSettings> {
  const current = await getSettings();
  const normalizedHost = normalizeHostname(rule.hostname);
  if (!normalizedHost) {
    throw new Error(`Invalid hostname: ${rule.hostname}`);
  }
  const next: ExtensionSettings = {
    ...current,
    sites: {
      ...current.sites,
      [normalizedHost]: {
        ...rule,
        hostname: normalizedHost,
        updatedAt: Date.now(),
      },
    },
  };
  return saveSettings(next);
}

export async function removeSiteRule(hostname: string): Promise<ExtensionSettings> {
  const current = await getSettings();
  const normalizedHost = normalizeHostname(hostname);
  if (!normalizedHost || !(normalizedHost in current.sites)) {
    return current;
  }
  const nextSites = { ...current.sites };
  delete nextSites[normalizedHost];
  return saveSettings({ ...current, sites: nextSites });
}

export async function toggleSiteEnabled(hostname: string): Promise<ExtensionSettings> {
  const current = await getSettings();
  const normalizedHost = normalizeHostname(hostname);
  if (!normalizedHost) return current;

  const existing = current.sites[normalizedHost];
  const nextRule = existing
    ? { ...existing, enabled: !existing.enabled, updatedAt: Date.now() }
    : createSiteRule(normalizedHost, current.defaultFont, { enabled: true });

  return upsertSiteRule(nextRule);
}
