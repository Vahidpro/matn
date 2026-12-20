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
import { chatgptProfile } from '@/profiles/sites/chatgpt';
import { claudeProfile } from '@/profiles/sites/claude';
import { geminiProfile } from '@/profiles/sites/gemini';
import { githubProfile } from '@/profiles/sites/github';
import { gmailProfile } from '@/profiles/sites/gmail';
import { googleKeepProfile } from '@/profiles/sites/google-keep';
import { notionProfile } from '@/profiles/sites/notion';
import { xProfile } from '@/profiles/sites/x';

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

  it('generates clean protected CSS for AI chats (Gemini, ChatGPT, Claude) and popular web apps', () => {
    const geminiCss = generateSiteCss({
      config: createSiteRule('gemini.google.com', DEFAULT_FONT),
      profile: geminiProfile,
      getAssetUrl: mockAssetUrl,
    });
    expect(geminiCss).toContain('message-content');
    expect(geminiCss).toContain('.ql-editor');
    expect(geminiCss).toContain(':not(.katex)');
    expect(geminiCss).toContain(':not(.code-block)');

    const claudeCss = generateSiteCss({
      config: createSiteRule('claude.ai', DEFAULT_FONT),
      profile: claudeProfile,
      getAssetUrl: mockAssetUrl,
    });
    expect(claudeCss).toContain('.font-claude-message');
    expect(claudeCss).toContain('.ProseMirror');
    expect(claudeCss).toContain(':not(.katex)');

    const notionCss = generateSiteCss({
      config: createSiteRule('notion.so', DEFAULT_FONT),
      profile: notionProfile,
      getAssetUrl: mockAssetUrl,
    });
    expect(notionCss).toContain('.notion-page-content');
    expect(notionCss).toContain(':not(.notion-code-block)');
    expect(notionCss).toContain(':not(.katex)');

    const chatgptCss = generateSiteCss({
      config: createSiteRule('chatgpt.com', DEFAULT_FONT),
      profile: chatgptProfile,
      getAssetUrl: mockAssetUrl,
    });
    expect(chatgptCss).toContain('#prompt-textarea');
    expect(chatgptCss).toContain(':not(.katex)');
    expect(chatgptCss).toContain(':not(pre)');

    const gmailCss = generateSiteCss({
      config: createSiteRule('mail.google.com', DEFAULT_FONT),
      profile: gmailProfile,
      getAssetUrl: mockAssetUrl,
    });
    expect(gmailCss).toContain('.a3s');
    expect(gmailCss).toContain('.Am.Al.editable');

    const xCss = generateSiteCss({
      config: createSiteRule('x.com', DEFAULT_FONT),
      profile: xProfile,
      getAssetUrl: mockAssetUrl,
    });
    expect(xCss).toContain('[data-testid="tweetText"]');
    expect(xCss).toContain('[data-testid="dmComposerTextInput"]');

    const githubCss = generateSiteCss({
      config: createSiteRule('github.com', DEFAULT_FONT),
      profile: githubProfile,
      getAssetUrl: mockAssetUrl,
    });
    expect(githubCss).toContain('.markdown-body');
    expect(githubCss).toContain(':not(.blob-code)');
    expect(githubCss).toContain(':not(.octicon)');
    expect(githubCss).toContain(':not(.highlight)');
  });

  it('protects Gemini Angular Material and Google Symbols icons even without blanket body * or protectCodeAndIcons', () => {
    const geminiWithProtection = generateSiteCss({
      config: createSiteRule('gemini.google.com', DEFAULT_FONT, {
        typography: {
          ...DEFAULT_TYPOGRAPHY,
          protectCodeAndIcons: true,
        },
      }),
      profile: geminiProfile,
      getAssetUrl: mockAssetUrl,
    });
    const geminiWithoutProtection = generateSiteCss({
      config: createSiteRule('gemini.google.com', DEFAULT_FONT, {
        typography: {
          ...DEFAULT_TYPOGRAPHY,
          protectCodeAndIcons: false,
        },
      }),
      profile: geminiProfile,
      getAssetUrl: mockAssetUrl,
    });

    const expectedExclusions = [
      ':not(mat-icon)',
      ':not(.mat-icon)',
      ':not(.mat-ligature-font)',
      ':not([fonticon])',
      ':not([class*="google-symbols"])',
      ':not([class*="gds-icon"])',
      ':not(font-icon)',
      ':not(.symbol)',
    ];

    for (const css of [geminiWithProtection, geminiWithoutProtection]) {
      expect(css).not.toMatch(/^body \*:/m);
      for (const exclusion of expectedExclusions) {
        expect(css).toContain(exclusion);
      }
    }
  });

  it('excludes Angular Material and Google Symbols icons globally when protectCodeAndIcons is true', () => {
    const genericCss = generateSiteCss({
      config: createSiteRule('example.com', DEFAULT_FONT, {
        typography: {
          ...DEFAULT_TYPOGRAPHY,
          protectCodeAndIcons: true,
        },
      }),
      profile: genericProfile,
      getAssetUrl: mockAssetUrl,
    });

    expect(genericCss).toContain(':not(mat-icon)');
    expect(genericCss).toContain(':not(.mat-ligature-font)');
    expect(genericCss).toContain(':not([fonticon])');
    expect(genericCss).toContain(':not([class*="google-symbols"])');
    expect(genericCss).toContain(':not([class*="gds-icon"])');
  });
});
