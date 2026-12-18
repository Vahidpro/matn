import type { SiteProfile } from '@/profiles/types';

export const xProfile: SiteProfile = {
  id: 'x',
  name: 'X (Twitter)',
  nameFa: 'ایکس (توییتر)',
  hosts: ['x.com', 'twitter.com'],
  description:
    'Applies custom Persian typography across posts, replies, quotes, DMs, and the composer while preserving SVG icons.',
  descriptionFa:
    'اعمال فونت فارسی خوانا روی پست‌ها، پاسخ‌ها، نقل‌قول‌ها، دایرکت‌ها و کادر نوشتن پست بدون تغییر آیکون‌های SVG.',
  fallbackFontStack: 'TwitterChirp, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  targetSelectors: [
    'html',
    'body',
    'body *',
    '[data-testid="tweetText"]',
    '[data-testid="tweetText"] *',
    '[data-testid="tweetTextarea_0"]',
    '[data-testid="tweetTextarea_0"] *',
    '[data-testid="dmComposerTextInput"]',
    '[data-testid="dmComposerTextInput"] *',
    '[data-testid="messageEntry"]',
    '[data-testid="messageEntry"] *',
    '[contenteditable="true"]',
    '[role="textbox"]',
    '[role="dialog"]',
    '[role="dialog"] *',
    'input',
    'textarea',
  ],
  excludeSelectors: [
    '[data-testid="icon"]',
    '[data-testid="verificationBadge"]',
  ],
  rtlSelectors: [
    '[data-testid="tweetText"]',
    '[data-testid="tweetTextarea_0"]',
    '[data-testid="dmComposerTextInput"]',
    '[data-testid="messageEntry"]',
    '[contenteditable="true"]',
    '[role="textbox"]',
  ],
  extraCss: ({ fontFamily, fallbackFontStack, typography, excludedSuffix }) => {
    const stack = `"${fontFamily}", ${fallbackFontStack}`;
    const lines: string[] = [
      `/* X posts, DMs, and composer */`,
      `[data-testid="tweetText"]${excludedSuffix},`,
      `[data-testid="tweetTextarea_0"]${excludedSuffix},`,
      `[data-testid="dmComposerTextInput"]${excludedSuffix},`,
      `[data-testid="messageEntry"]${excludedSuffix} {`,
      `  font-family: ${stack} !important;`,
    ];

    if (typography.lineHeight !== null) {
      lines.push(`  line-height: ${typography.lineHeight} !important;`);
    }
    if (typography.fontWeight !== null) {
      lines.push(`  font-weight: ${typography.fontWeight} !important;`);
    }
    lines.push(`}`);

    if (Math.abs(typography.fontSizeScale - 1) > 0.001) {
      const pct = Math.round(typography.fontSizeScale * 100);
      lines.push(
        `[data-testid="tweetText"],`,
        `[data-testid="tweetTextarea_0"],`,
        `[data-testid="messageEntry"] {`,
        `  font-size: ${pct}% !important;`,
        `}`
      );
    }

    if (typography.autoRtl) {
      lines.push(
        `[data-testid="tweetText"],`,
        `[data-testid="tweetTextarea_0"],`,
        `[data-testid="dmComposerTextInput"],`,
        `[data-testid="messageEntry"] {`,
        `  unicode-bidi: plaintext !important;`,
        `  text-align: start !important;`,
        `}`
      );
    }

    return lines.join('\n');
  },
  defaultOverrides: {
    autoRtl: true,
    protectCodeAndIcons: true,
    lineHeight: 1.65,
  },
};
