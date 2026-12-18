import type { SiteProfile } from '@/profiles/types';

export const genericProfile: SiteProfile = {
  id: 'generic',
  name: 'Generic Web',
  nameFa: 'عمومی وب',
  hosts: ['*'],
  description:
    'Clean universal font profile with smart Persian/Arabic unicode-range and icon/code protection.',
  descriptionFa:
    'پروفایل عمومی و هوشمند برای اعمال فونت روی هر وبسایت همراه با محافظت از آیکون‌ها و بلاک‌های کد.',
  fallbackFontStack: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  targetSelectors: [
    'html',
    'body',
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
  ],
  rtlSelectors: ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'blockquote', '[contenteditable="true"]', '[role="textbox"]'],
  extraCss: ({ typography }) => {
    const lines: string[] = [];
    if (Math.abs(typography.fontSizeScale - 1) > 0.001) {
      const pct = Math.round(typography.fontSizeScale * 100);
      lines.push(`html { font-size: ${pct}% !important; }`);
    }
    if (typography.autoRtl) {
      lines.push(
        `[contenteditable="true"], [role="textbox"] {`,
        `  unicode-bidi: plaintext;`,
        `  text-align: start;`,
        `}`
      );
    }
    return lines.join('\n');
  },
};
