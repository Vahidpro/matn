import type { SiteProfile } from '@/profiles/types';

export const genericProfile: SiteProfile = {
  id: 'generic',
  name: 'Generic Web',
  nameFa: 'عمومی وب',
  hosts: ['*'],
  description:
    'Clean universal font profile for almost any website with smart Persian/Arabic unicode-range, Auto-RTL, and icon/code/math protection.',
  descriptionFa:
    'پروفایل عمومی و هوشمند برای تقریباً هر وبسایتی همراه با unicode-range فارسی/عربی، Auto-RTL و محافظت از آیکون‌ها، کد و فرمول‌ها.',
  fallbackFontStack: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  targetSelectors: [
    'html',
    'body',
    'body *',
    'p',
    'li',
    'a',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'span',
    'div',
    'input',
    'textarea',
    'button',
    'select',
    'label',
    'td',
    'th',
    'blockquote',
    '[contenteditable="true"]',
    '[role="textbox"]',
    '[role="dialog"]',
    '[role="dialog"] *',
  ],
  excludeSelectors: [
    '.katex',
    '.katex *',
    '.MathJax',
    '.MathJax *',
  ],
  rtlSelectors: [
    'p',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'li',
    'blockquote',
    'td',
    'th',
    '[contenteditable="true"]',
    '[role="textbox"]',
    '[role="dialog"] [contenteditable="true"]',
  ],
  extraCss: ({ typography }) => {
    const lines: string[] = [];
    if (Math.abs(typography.fontSizeScale - 1) > 0.001) {
      const pct = Math.round(typography.fontSizeScale * 100);
      lines.push(`html { font-size: ${pct}% !important; }`);
    }
    if (typography.autoRtl) {
      lines.push(
        `[contenteditable="true"], [role="textbox"], p, li, blockquote {`,
        `  unicode-bidi: plaintext;`,
        `  text-align: start;`,
        `}`
      );
    }
    return lines.join('\n');
  },
};
