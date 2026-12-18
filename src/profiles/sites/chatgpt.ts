import type { SiteProfile } from '@/profiles/types';

export const chatgptProfile: SiteProfile = {
  id: 'chatgpt',
  name: 'ChatGPT',
  nameFa: 'چت‌جی‌پی‌تی',
  hosts: ['chatgpt.com', 'chat.openai.com'],
  description:
    'Enhances Persian readability in chat messages, markdown content, and the composer while protecting code blocks, KaTeX math, and icons.',
  descriptionFa:
    'بهبود خوانایی فارسی در پیام‌ها، متون مارک‌داون و کادر نوشتن پیام با حفظ کامل بلاک‌های کد، فرمول‌های ریاضی KaTeX و آیکون‌ها.',
  fallbackFontStack: 'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  targetSelectors: [
    'html',
    'body',
    'main',
    'main *',
    '[data-message-author-role]',
    '[data-message-author-role] *',
    '.markdown',
    '.markdown *',
    '.prose',
    '.prose *',
    '#prompt-textarea',
    '#prompt-textarea *',
    '[contenteditable="true"]',
    '[role="textbox"]',
    '[role="dialog"]',
    '[role="dialog"] *',
    'textarea',
    'input',
    'nav a',
    'nav span',
    'nav div',
  ],
  excludeSelectors: [
    '.katex',
    '.katex *',
    '.katex-display',
    '.katex-display *',
    '.MathJax',
    '.MathJax *',
    '[class*="language-"]',
    '[class*="language-"] *',
    '.cm-content',
    '.cm-content *',
    'pre',
    'pre *',
  ],
  rtlSelectors: [
    '.markdown p',
    '.markdown li',
    '.markdown h1',
    '.markdown h2',
    '.markdown h3',
    '.markdown h4',
    '.markdown h5',
    '.markdown h6',
    '.markdown blockquote',
    '.markdown td',
    '.markdown th',
    '.prose p',
    '.prose li',
    '.prose blockquote',
    '#prompt-textarea',
    '[contenteditable="true"]',
    'textarea',
  ],
  extraCss: ({ fontFamily, fallbackFontStack, typography, excludedSuffix }) => {
    const stack = `"${fontFamily}", ${fallbackFontStack}`;
    const lines: string[] = [
      `/* ChatGPT composer & markdown message readability */`,
      `.markdown${excludedSuffix},`,
      `.markdown p${excludedSuffix},`,
      `.markdown li${excludedSuffix},`,
      `#prompt-textarea${excludedSuffix},`,
      `#prompt-textarea p${excludedSuffix} {`,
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
        `[data-message-author-role] .markdown,`,
        `[data-message-author-role] .prose,`,
        `#prompt-textarea {`,
        `  font-size: ${pct}% !important;`,
        `}`
      );
    }

    if (typography.autoRtl) {
      lines.push(
        `.markdown p,`,
        `.markdown li,`,
        `.markdown h1, .markdown h2, .markdown h3, .markdown h4,`,
        `.markdown blockquote,`,
        `#prompt-textarea,`,
        `#prompt-textarea p {`,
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
