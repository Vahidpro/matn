import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FONT,
  DEFAULT_TYPOGRAPHY,
  MATN_ACTIVE_FONT_FAMILY,
  PERSIAN_ARABIC_UNICODE_RANGE,
} from '@/core/constants/typography';
import { escapeCssString, generateSiteCss } from '@/core/css/generator';
import { createSiteRule } from '@/core/storage/schema';
import { genericProfile } from '@/profiles/generic';
import { googleKeepProfile } from '@/profiles/sites/google-keep';

const mockAssetUrl = (path: string) => `chrome-extension://test-id/${path}`;

describe('generateSiteCss', () => {
  it('emits unicode-range for bundled font in smart mode', () => {
    const config = createSiteRule('keep.google.com', DEFAULT_FONT, { mode: 'smart' });
    const css = generateSiteCss({
      config,
      profile: googleKeepProfile,
      getAssetUrl: mockAssetUrl,
    });

    expect(css).toContain(`font-family: "${MATN_ACTIVE_FONT_FAMILY}"`);
    expect(css).toContain(`unicode-range: ${PERSIAN_ARABIC_UNICODE_RANGE};`);
    expect(css).toContain('chrome-extension://test-id/fonts/vazirmatn-arabic-variable.woff2');
    expect(css).not.toContain('vazirmatn-latin-variable.woff2');
  });

  it('includes both arabic and latin subsets without Persian-only range in full mode', () => {
    const config = createSiteRule('keep.google.com', DEFAULT_FONT, { mode: 'full' });
    const css = generateSiteCss({
      config,
      profile: googleKeepProfile,
      getAssetUrl: mockAssetUrl,
    });

    expect(css).toContain('vazirmatn-arabic-variable.woff2');
    expect(css).toContain('vazirmatn-latin-variable.woff2');
    expect(css).not.toContain(`unicode-range: ${PERSIAN_ARABIC_UNICODE_RANGE};`);
  });

  it('escapes system font names properly with local()', () => {
    const config = createSiteRule('example.com', {
      id: 'sys-test',
      source: 'system',
      family: 'IRANSansX "Bold"\\Web',
      label: 'IRANSansX',
    });
    const css = generateSiteCss({
      config,
      profile: genericProfile,
      getAssetUrl: mockAssetUrl,
    });

    expect(escapeCssString('IRANSansX "Bold"\\Web')).toBe('IRANSansX \\"Bold\\"\\\\Web');
    expect(css).toContain('src: local("IRANSansX \\"Bold\\"\\\\Web");');
  });

  it('skips @font-face when custom font is loaded via FontFace API', () => {
    const config = createSiteRule('keep.google.com', {
      id: 'custom-1',
      source: 'custom',
      family: 'MatnCustom_1',
      label: 'My Custom Font',
    });
    const css = generateSiteCss({
      config,
      profile: googleKeepProfile,
      getAssetUrl: mockAssetUrl,
      customFontLoadedViaApi: true,
    });

    expect(css).not.toContain('@font-face');
    expect(css).toContain(`"${MATN_ACTIVE_FONT_FAMILY}"`);
  });

  it('protects icons and code blocks when protectCodeAndIcons is true', () => {
    const config = createSiteRule('keep.google.com', DEFAULT_FONT, {
      typography: {
        ...DEFAULT_TYPOGRAPHY,
        protectCodeAndIcons: true,
      },
    });
    const css = generateSiteCss({
      config,
      profile: googleKeepProfile,
      getAssetUrl: mockAssetUrl,
    });

    expect(css).toContain(':not(.material-icons)');
    expect(css).toContain(':not(.material-symbols-outlined)');
    expect(css).toContain(':not(code)');
    expect(css).toContain(':not(pre)');
    expect(css).toContain(':not(svg)');
  });

  it('omits common code/icon exclusions when protectCodeAndIcons is false', () => {
    const config = createSiteRule('example.com', DEFAULT_FONT, {
      typography: {
        ...DEFAULT_TYPOGRAPHY,
        protectCodeAndIcons: false,
      },
    });
    const css = generateSiteCss({
      config,
      profile: genericProfile,
      getAssetUrl: mockAssetUrl,
    });

    expect(css).not.toContain(':not(code)');
    expect(css).not.toContain(':not(.fa)');
  });

  it('targets Google Keep opened note modals, editors, and scales font size cleanly', () => {
    const config = createSiteRule('keep.google.com', DEFAULT_FONT, {
      typography: {
        ...DEFAULT_TYPOGRAPHY,
        fontSizeScale: 1.15,
        lineHeight: 1.75,
        fontWeight: 500,
        autoRtl: true,
      },
    });
    const css = generateSiteCss({
      config,
      profile: googleKeepProfile,
      getAssetUrl: mockAssetUrl,
    });

    expect(css).toContain('[role="dialog"] [contenteditable="true"]');
    expect(css).toContain('[role="dialog"] [role="textbox"]');
    expect(css).toContain('font-size: 115% !important;');
    expect(css).toContain('line-height: 1.75 !important;');
    expect(css).toContain('font-weight: 500 !important;');
    expect(css).toContain('unicode-bidi: plaintext !important;');
  });
});
