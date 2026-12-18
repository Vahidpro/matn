import type { SiteProfile } from '@/profiles/types';

export const claudeProfile: SiteProfile = {
  id: 'claude',
  name: 'Claude',
  nameFa: 'کلود (Claude)',
  hosts: ['claude.ai'],
  description:
    'Enhances Persian readability in Claude conversations, artifacts prose, and the ProseMirror composer while protecting code blocks, math, and SVG icons.',
  descriptionFa:
    'بهبود خوانایی فارسی در گفتگوهای کلود، متون آرتیفکت‌ها و کادر نوشتن ProseMirror با محافظت از بلاک‌های کد، فرمول‌ها و آیکون‌ها.',
  fallbackFontStack: 'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  targetSelectors: [
    'html',
    'body',
    'main',
    'main *',
    '.font-claude-message',
    '.font-claude-message *',
    '.font-claude-response',
    '.font-claude-response *',
    '.font-user-message',
    '.font-user-message *',
    '[data-testid="user-message"]',
    '[data-testid="user-message"] *',
    '.prose',
    '.prose *',
    '.ProseMirror',
    '.ProseMirror *',
    '[contenteditable="true"]',
    '[role="textbox"]',
    '[role="dialog"]',
    '[role="dialog"] *',
    'textarea',
    'input',
  ],
  excludeSelectors: [
    '.katex',
    '.katex *',
    '.katex-display',
    '.katex-display *',
    '.prismjs',
    '.prismjs *',
    '[class*="language-"]',
    '[class*="language-"] *',
    'pre',
    'pre *',
  ],
  rtlSelectors: [
    '.font-claude-message p',
    '.font-claude-message li',
    '.font-claude-message h1',
    '.font-claude-message h2',
    '.font-claude-message h3',
    '.font-claude-message h4',
    '.font-claude-message blockquote',
    '.font-claude-response p',
    '.font-claude-response li',
    '[data-testid="user-message"]',
    '[data-testid="user-message"] p',
    '.prose p',
    '.prose li',
    '.prose blockquote',
    '.ProseMirror',
    '.ProseMirror p',
    '[contenteditable="true"]',
  ],
  extraCss: ({ fontFamily, fallbackFontStack, typography, excludedSuffix }) => {
    const stack = `"${fontFamily}", ${fallbackFontStack}`;
    const lines: string[] = [
      `/* Claude messages & ProseMirror composer */`,
      `.font-claude-message${excludedSuffix},`,
      `.font-claude-response${excludedSuffix},`,
      `[data-testid="user-message"]${excludedSuffix},`,
      `.prose${excludedSuffix},`,
      `.ProseMirror${excludedSuffix},`,
      `.ProseMirror p${excludedSuffix} {`,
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
        `.font-claude-message,`,
        `.font-claude-response,`,
        `[data-testid="user-message"],`,
        `.ProseMirror {`,
        `  font-size: ${pct}% !important;`,
        `}`
      );
    }

    if (typography.autoRtl) {
      lines.push(
        `.font-claude-message p,`,
        `.font-claude-message li,`,
        `.font-claude-message h1, .font-claude-message h2, .font-claude-message h3,`,
        `.font-claude-response p,`,
        `.font-claude-response li,`,
        `[data-testid="user-message"] p,`,
        `.prose p,`,
        `.prose li,`,
        `.ProseMirror,`,
        `.ProseMirror p {`,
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
    lineHeight: 1.75,
  },
};
