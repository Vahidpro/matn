import type { FontMode, TypographySettings } from '@/core/types';

export interface ProfileCssContext {
  mode: FontMode;
  fontFamily: string;
  fallbackFontStack: string;
  typography: TypographySettings;
  excludedSuffix: string;
}

export interface SiteProfile {
  id: string;
  name: string;
  nameFa: string;
  hosts: string[];
  description: string;
  descriptionFa: string;
  fallbackFontStack: string;
  targetSelectors: string[];
  excludeSelectors?: string[];
  rtlSelectors?: string[];
  extraCss?: (ctx: ProfileCssContext) => string;
  defaultOverrides?: Partial<TypographySettings>;
}
