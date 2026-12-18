import type { SiteProfile } from '@/profiles/types';

export const geminiProfile: SiteProfile = {
  id: 'gemini',
  name: 'Google Gemini',
  nameFa: 'جمینی (Gemini)',
  hosts: ['gemini.google.com'],
  description:
    'Improves Persian readability in Gemini responses, prompts, markdown tables, and composer while protecting code blocks, math, and Google Material icons.',
  descriptionFa:
    'بهبود خوانایی فارسی در پاسخ‌های جمینی، پرامپت‌ها، جداول مارک‌داون و کادر نوشتن با محافظت از کد، فرمول‌ها و آیکون‌های گوگل.',
  fallbackFontStack: '"Google Sans", Roboto, Arial, sans-serif',
  targetSelectors: [
    'html',
    'body',
    'body *',
    'message-content',
    'message-content *',
    '.model-response-text',
    '.model-response-text *',
    '.query-text',
    '.query-text *',
    '.markdown',
    '.markdown *',
    'rich-textarea',
    'rich-textarea *',
    '.ql-editor',
    '.ql-editor *',
    '[contenteditable="true"]',
    '[role="textbox"]',
    '[role="dialog"]',
    '[role="dialog"] *',
    'textarea',
    'input',
  ],
  excludeSelectors: [
    '.gb_d',
    '.gb_e',
    '.gb_h',
    '.katex',
    '.katex *',
    '.math-block',
    '.math-block *',
    '.math-inline',
    '.math-inline *',
    '.code-block',
    '.code-block *',
    'code-block',
    'code-block *',
    'pre',
    'pre *',
    '[class*="language-"]',
    '[class*="language-"] *',
  ],
  rtlSelectors: [
    'message-content p',
    'message-content li',
    'message-content h1',
    'message-content h2',
    'message-content h3',
    'message-content h4',
    'message-content blockquote',
    'message-content td',
    'message-content th',
    '.model-response-text p',
    '.query-text',
    '.markdown p',
    '.markdown li',
    '.ql-editor',
    '.ql-editor p',
    '[contenteditable="true"]',
    '[role="textbox"]',
  ],
  extraCss: ({ fontFamily, fallbackFontStack, typography, excludedSuffix }) => {
    const stack = `"${fontFamily}", ${fallbackFontStack}`;
    const lines: string[] = [
      `/* Gemini responses & rich-textarea composer */`,
      `message-content${excludedSuffix},`,
      `.model-response-text${excludedSuffix},`,
      `.markdown${excludedSuffix},`,
      `.ql-editor${excludedSuffix},`,
      `.ql-editor p${excludedSuffix},`,
      `rich-textarea [contenteditable="true"]${excludedSuffix} {`,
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
        `message-content,`,
        `.model-response-text,`,
        `.query-text,`,
        `.ql-editor {`,
        `  font-size: ${pct}% !important;`,
        `}`
      );
    }

    if (typography.autoRtl) {
      lines.push(
        `message-content p,`,
        `message-content li,`,
        `message-content h1, message-content h2, message-content h3, message-content h4,`,
        `message-content blockquote,`,
        `.query-text,`,
        `.ql-editor,`,
        `.ql-editor p {`,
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
