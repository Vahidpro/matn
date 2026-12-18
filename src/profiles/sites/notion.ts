import type { SiteProfile } from '@/profiles/types';

export const notionProfile: SiteProfile = {
  id: 'notion',
  name: 'Notion',
  nameFa: 'نوشن',
  hosts: ['notion.so', 'notion.site'],
  description:
    'Improves Persian readability in pages, block editors, callouts, and inline databases while preserving code blocks, math, and icons.',
  descriptionFa:
    'بهبود خوانایی فارسی در صفحات، ویرایشگرهای بلوکی، کال‌اوت‌ها و دیتابیس‌های داخلی با حفظ بلاک‌های کد، فرمول‌ها و آیکون‌ها.',
  fallbackFontStack: 'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
  targetSelectors: [
    '.notion-app-inner',
    '.notion-frame',
    '.notion-page-content',
    '.notion-page-content *',
    '.notion-selectable',
    '.notion-scroller',
    '.notion-sidebar',
    '.notion-topbar',
    '.notion-table-view',
    '.notion-board-view',
    '.notion-gallery-view',
    '.notion-list-view',
    '[contenteditable="true"]',
    '[role="textbox"]',
    '[role="dialog"]',
    '[role="dialog"] *',
    'input',
    'textarea',
  ],
  excludeSelectors: [
    '.notion-code-block',
    '.notion-code-block *',
    '.notion-emoji',
    '.katex',
    '.katex *',
    '.line-numbers',
    '[data-content-editable-void="true"] svg',
    '[data-content-editable-void="true"] svg *',
  ],
  rtlSelectors: [
    '.notion-page-content [contenteditable="true"]',
    '.notion-page-content [data-block-id] [contenteditable="true"]',
    '.notion-page-block [contenteditable="true"]',
    '.notion-callout-block [contenteditable="true"]',
    '[role="dialog"] [contenteditable="true"]',
    '[contenteditable="true"]',
    '[role="textbox"]',
  ],
  extraCss: ({ fontFamily, fallbackFontStack, typography, excludedSuffix }) => {
    const stack = `"${fontFamily}", ${fallbackFontStack}`;
    const lines: string[] = [
      `/* Notion editor & placeholder protection */`,
      `.notion-page-content [contenteditable="true"]${excludedSuffix},`,
      `.notion-page-content [placeholder]${excludedSuffix},`,
      `[role="dialog"] [contenteditable="true"]${excludedSuffix} {`,
      `  font-family: ${stack} !important;`,
    ];

    if (typography.lineHeight !== null) {
      lines.push(`  line-height: ${typography.lineHeight} !important;`);
    }
    if (typography.fontWeight !== null) {
      lines.push(`  font-weight: ${typography.fontWeight} !important;`);
    }
    lines.push(`}`);

    lines.push(
      `.notion-page-content [contenteditable="true"]:empty::after,`,
      `[contenteditable="true"][placeholder]::before {`,
      `  font-family: ${stack} !important;`,
      `}`
    );

    if (Math.abs(typography.fontSizeScale - 1) > 0.001) {
      const pct = Math.round(typography.fontSizeScale * 100);
      lines.push(
        `.notion-page-content,`,
        `.notion-page-content [data-block-id] {`,
        `  font-size: ${pct}% !important;`,
        `}`
      );
    }

    if (typography.autoRtl) {
      lines.push(
        `.notion-page-content [contenteditable="true"],`,
        `.notion-callout-block [contenteditable="true"],`,
        `[role="dialog"] [contenteditable="true"] {`,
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
    lineHeight: 1.7,
  },
};
