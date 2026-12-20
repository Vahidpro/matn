import type { FontReference, TypographySettings } from '@/core/types';

export const MATN_ACTIVE_FONT_FAMILY = 'MatnActiveFont';

export const MATN_STYLE_ELEMENT_ID = 'matn-extension-style';

export const PERSIAN_ARABIC_UNICODE_RANGE =
  'U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF, U+200C-200F';

export const ICON_EXCLUSION_SELECTORS: readonly string[] = [
  '.material-icons',
  '.material-icons-outlined',
  '.material-icons-round',
  '.material-icons-sharp',
  '.material-icons-two-tone',
  '.material-icons-extended',
  '.material-symbols',
  '.material-symbols *',
  '.material-symbols-outlined',
  '.material-symbols-rounded',
  '.material-symbols-sharp',
  '.google-material-icons',
  '.google-symbols',
  '.google-symbols *',
  '[class*="material-icons"]',
  '[class*="material-icons"] *',
  '[class*="material-symbols"]',
  '[class*="material-symbols"] *',
  '[class*="google-material-icons"]',
  '[class*="google-material-icons"] *',
  '[class*="google-symbols"]',
  '[class*="google-symbols"] *',
  'mat-icon',
  'mat-icon *',
  '.mat-icon',
  '.mat-icon *',
  '.mat-ligature-font',
  '.mat-ligature-font *',
  '[fonticon]',
  '[fonticon] *',
  '[data-mat-icon-type]',
  '[data-mat-icon-type] *',
  '[data-mat-icon-name]',
  '[data-mat-icon-name] *',
  '[class*="gds-icon"]',
  '[class*="gds-icon"] *',
  'font-icon',
  'font-icon *',
  'md-icon',
  'md-icon *',
  'mwc-icon',
  'mwc-icon *',
  '.fa',
  '.fas',
  '.far',
  '.fab',
  '.fal',
  '.fad',
  '[class^="fa-"]',
  '[class*=" fa-"]',
  '.bi',
  '[class^="bi-"]',
  '[class*=" bi-"]',
  '.codicon',
  '.octicon',
  '[class*="icon-font"]',
  'svg',
  'svg *',
  'i[aria-hidden="true"]',
  'span[role="img"]',
  'i[role="img"]',
];

export const CODE_EXCLUSION_SELECTORS: readonly string[] = [
  'code',
  'pre',
  'kbd',
  'samp',
  'tt',
  '.hljs',
  '.prism-code',
  '.CodeMirror',
  '.CodeMirror *',
  '.cm-editor',
  '.cm-editor *',
  '.monaco-editor',
  '.monaco-editor *',
  '.blob-code',
  '.blob-code *',
];

export interface BundledFontDefinition {
  id: string;
  label: string;
  labelFa: string;
  family: string;
  license: string;
  arabicFile: string;
  latinFile?: string;
}

export const BUNDLED_FONTS: readonly BundledFontDefinition[] = [
  {
    id: 'vazirmatn',
    label: 'Vazirmatn',
    labelFa: 'وزیرمتن',
    family: 'Vazirmatn',
    license: 'SIL OFL 1.1',
    arabicFile: 'fonts/vazirmatn-arabic-variable.woff2',
    latinFile: 'fonts/vazirmatn-latin-variable.woff2',
  },
  {
    id: 'estedad',
    label: 'Estedad',
    labelFa: 'استعداد',
    family: 'Estedad',
    license: 'SIL OFL 1.1',
    arabicFile: 'fonts/estedad-arabic-variable.woff2',
    latinFile: 'fonts/estedad-latin-variable.woff2',
  },
];

export const DEFAULT_FONT: FontReference = {
  id: 'vazirmatn',
  source: 'bundled',
  family: 'Vazirmatn',
  label: 'Vazirmatn (وزیرمتن)',
};

export const DEFAULT_TYPOGRAPHY: TypographySettings = {
  fontSizeScale: 1,
  lineHeight: null,
  fontWeight: null,
  autoRtl: true,
  protectCodeAndIcons: true,
};

export const TYPOGRAPHY_LIMITS = {
  fontSizeScaleMin: 0.85,
  fontSizeScaleMax: 1.4,
  fontSizeScaleStep: 0.05,
  lineHeightMin: 1.2,
  lineHeightMax: 2.2,
  lineHeightStep: 0.05,
  customFontMaxBytes: 10 * 1024 * 1024, // 10 MB
} as const;

export const ALLOWED_FONT_EXTENSIONS = ['.woff2', '.ttf', '.otf'] as const;

export function getBundledFontById(id: string): BundledFontDefinition | undefined {
  return BUNDLED_FONTS.find((font) => font.id === id);
}
