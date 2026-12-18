export type FontMode = 'smart' | 'full';

export type FontSource = 'bundled' | 'system' | 'custom';

export type Language = 'fa' | 'en';

export type CustomFontFormat = 'woff2' | 'truetype' | 'opentype';

export interface FontReference {
  id: string;
  source: FontSource;
  family: string;
  label: string;
}

export interface CustomFontMeta {
  id: string;
  family: string;
  label: string;
  format: CustomFontFormat;
  fileName: string;
  sizeBytes: number;
  createdAt: number;
}

export interface TypographySettings {
  fontSizeScale: number;
  lineHeight: number | null;
  fontWeight: number | null;
  autoRtl: boolean;
  protectCodeAndIcons: boolean;
}

export interface SiteRuleConfig {
  hostname: string;
  enabled: boolean;
  mode: FontMode;
  font: FontReference;
  typography: TypographySettings;
  profileId?: string;
  updatedAt: number;
}

export interface ExtensionSettings {
  version: number;
  globalEnabled: boolean;
  language: Language;
  defaultFont: FontReference;
  sites: Record<string, SiteRuleConfig>;
  customFonts: CustomFontMeta[];
}

export interface SystemFontItem {
  fontId: string;
  displayName: string;
}

export type RuntimeMessage =
  | { type: 'GET_CUSTOM_FONT_BINARY'; fontId: string }
  | {
      type: 'SAVE_CUSTOM_FONT';
      meta: CustomFontMeta;
      dataBase64: string;
    }
  | { type: 'DELETE_CUSTOM_FONT'; fontId: string }
  | { type: 'LIST_SYSTEM_FONTS' }
  | { type: 'SYNC_DYNAMIC_SCRIPTS' }
  | { type: 'INJECT_CONTENT_SCRIPT'; tabId: number; hostname: string }
  | { type: 'UPDATE_BADGE'; tabId?: number };

export type RuntimeResponse<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };
