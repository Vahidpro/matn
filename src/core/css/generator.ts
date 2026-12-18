import {
  CODE_EXCLUSION_SELECTORS,
  getBundledFontById,
  ICON_EXCLUSION_SELECTORS,
  MATN_ACTIVE_FONT_FAMILY,
  PERSIAN_ARABIC_UNICODE_RANGE,
} from '@/core/constants/typography';
import type { SiteRuleConfig } from '@/core/types';
import type { SiteProfile } from '@/profiles/types';

export interface GenerateCssOptions {
  config: SiteRuleConfig;
  profile: SiteProfile;
  getAssetUrl: (relativePath: string) => string;
  customFontLoadedViaApi?: boolean;
}

export function escapeCssString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]/g, ' ');
}

function buildExclusionSuffix(
  profile: SiteProfile,
  protectCodeAndIcons: boolean
): string {
  const exclusions = new Set<string>();
  if (protectCodeAndIcons) {
    for (const sel of ICON_EXCLUSION_SELECTORS) exclusions.add(sel);
    for (const sel of CODE_EXCLUSION_SELECTORS) exclusions.add(sel);
  }
  if (profile.excludeSelectors) {
    for (const sel of profile.excludeSelectors) exclusions.add(sel);
  }
  if (exclusions.size === 0) return '';
  return Array.from(exclusions)
    .map((sel) => `:not(${sel})`)
    .join('');
}

function buildFontFaceRules(options: GenerateCssOptions): string[] {
  const { config, getAssetUrl, customFontLoadedViaApi } = options;
  const { font, mode } = config;
  const rules: string[] = [];

  if (font.source === 'custom') {
    if (customFontLoadedViaApi) {
      return rules;
    }
    return rules;
  }

  const unicodeRangeLine =
    mode === 'smart' ? `  unicode-range: ${PERSIAN_ARABIC_UNICODE_RANGE};` : null;

  if (font.source === 'bundled') {
    const def = getBundledFontById(font.id);
    if (!def) return rules;

    const arabicUrl = getAssetUrl(def.arabicFile);
    rules.push(
      [
        '@font-face {',
        `  font-family: "${MATN_ACTIVE_FONT_FAMILY}";`,
        `  src: url("${arabicUrl}") format("woff2");`,
        '  font-weight: 100 900;',
        '  font-style: normal;',
        '  font-display: swap;',
        unicodeRangeLine,
        '}',
      ]
        .filter((line): line is string => line !== null)
        .join('\n')
    );

    if (mode === 'full' && def.latinFile && def.latinFile !== def.arabicFile) {
      const latinUrl = getAssetUrl(def.latinFile);
      rules.push(
        [
          '@font-face {',
          `  font-family: "${MATN_ACTIVE_FONT_FAMILY}";`,
          `  src: url("${latinUrl}") format("woff2");`,
          '  font-weight: 100 900;',
          '  font-style: normal;',
          '  font-display: swap;',
          '  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;',
          '}',
        ].join('\n')
      );
    }

    return rules;
  }

  // System font source
  const escapedFamily = escapeCssString(font.family);
  rules.push(
    [
      '@font-face {',
      `  font-family: "${MATN_ACTIVE_FONT_FAMILY}";`,
      `  src: local("${escapedFamily}");`,
      '  font-weight: 100 900;',
      '  font-style: normal;',
      '  font-display: swap;',
      unicodeRangeLine,
      '}',
    ]
      .filter((line): line is string => line !== null)
      .join('\n')
  );

  return rules;
}

export function generateSiteCss(options: GenerateCssOptions): string {
  const { config, profile } = options;
  const { typography, mode } = config;
  const sections: string[] = [
    `/* Matn (متن) — profile: ${profile.id}, mode: ${mode}, font: ${escapeCssString(config.font.label)} */`,
  ];

  const fontFaces = buildFontFaceRules(options);
  if (fontFaces.length > 0) {
    sections.push(fontFaces.join('\n\n'));
  }

  const excludedSuffix = buildExclusionSuffix(profile, typography.protectCodeAndIcons);
  const selectorList = profile.targetSelectors
    .map((sel) => `${sel}${excludedSuffix}`)
    .join(',\n');

  const declarations: string[] = [
    `  font-family: "${MATN_ACTIVE_FONT_FAMILY}", ${profile.fallbackFontStack} !important;`,
  ];

  if (typography.lineHeight !== null) {
    declarations.push(`  line-height: ${typography.lineHeight} !important;`);
  }

  if (typography.fontWeight !== null) {
    declarations.push(`  font-weight: ${typography.fontWeight} !important;`);
  }

  sections.push(`${selectorList} {\n${declarations.join('\n')}\n}`);

  if (profile.extraCss) {
    const extra = profile.extraCss({
      mode,
      fontFamily: MATN_ACTIVE_FONT_FAMILY,
      fallbackFontStack: profile.fallbackFontStack,
      typography,
      excludedSuffix,
    });
    if (extra.trim().length > 0) {
      sections.push(extra.trim());
    }
  }

  return sections.join('\n\n');
}
