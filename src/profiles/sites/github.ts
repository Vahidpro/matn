import type { SiteProfile } from '@/profiles/types';

export const githubProfile: SiteProfile = {
  id: 'github',
  name: 'GitHub',
  nameFa: 'گیت‌هاب',
  hosts: ['github.com'],
  description:
    'Improves Persian readability inside README markdown, issues, PRs, and comments while strictly protecting code viewers, diffs, and Octicons.',
  descriptionFa:
    'بهبود خوانایی فارسی در فایل‌های README، ایشوها، پول‌ریکوئست‌ها و کامنت‌ها با محافظت کامل از نمایشگر کد، diffها و Octicons.',
  fallbackFontStack: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif',
  targetSelectors: [
    '.markdown-body',
    '.markdown-body p',
    '.markdown-body li',
    '.markdown-body h1',
    '.markdown-body h2',
    '.markdown-body h3',
    '.markdown-body h4',
    '.markdown-body h5',
    '.markdown-body h6',
    '.markdown-body blockquote',
    '.markdown-body td',
    '.markdown-body th',
    '.markdown-body a',
    '.markdown-body strong',
    '.markdown-body em',
    '.markdown-body span',
    '.comment-body',
    '.comment-body p',
    '.comment-body li',
    '.js-issue-title',
    '.Box-title',
    '.Link--primary',
    'textarea[name="comment[body]"]',
    'textarea[name="issue[body]"]',
    'textarea[name="pull_request[body]"]',
    '[role="dialog"] p',
    '[role="dialog"] span',
  ],
  excludeSelectors: [
    '.blob-code',
    '.blob-code *',
    '.blob-num',
    '.highlight',
    '.highlight *',
    '.react-code-text',
    '.react-code-lines',
    '.react-code-lines *',
    '.cm-content',
    '.cm-content *',
    '.octicon',
    '.octicon *',
    'pre',
    'pre *',
    'code',
    'code *',
    '[class^="pl-"]',
    '[class*=" pl-"]',
  ],
  rtlSelectors: [
    '.markdown-body p',
    '.markdown-body li',
    '.markdown-body h1',
    '.markdown-body h2',
    '.markdown-body h3',
    '.markdown-body h4',
    '.markdown-body h5',
    '.markdown-body h6',
    '.markdown-body blockquote',
    '.markdown-body td',
    '.markdown-body th',
    '.comment-body p',
    '.comment-body li',
    '.comment-body blockquote',
    '.js-issue-title',
    'textarea[name="comment[body]"]',
    'textarea[name="issue[body]"]',
    'textarea[name="pull_request[body]"]',
  ],
  extraCss: ({ fontFamily, fallbackFontStack, typography, excludedSuffix }) => {
    const stack = `"${fontFamily}", ${fallbackFontStack}`;
    const lines: string[] = [
      `/* GitHub markdown prose & issue comments */`,
      `.markdown-body${excludedSuffix},`,
      `.comment-body${excludedSuffix},`,
      `.js-issue-title${excludedSuffix} {`,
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
        `.markdown-body,`,
        `.comment-body {`,
        `  font-size: ${pct}% !important;`,
        `}`
      );
    }

    if (typography.autoRtl) {
      lines.push(
        `.markdown-body p,`,
        `.markdown-body li,`,
        `.markdown-body h1, .markdown-body h2, .markdown-body h3, .markdown-body h4,`,
        `.markdown-body blockquote,`,
        `.comment-body p,`,
        `.js-issue-title,`,
        `textarea[name="comment[body]"],`,
        `textarea[name="issue[body]"],`,
        `textarea[name="pull_request[body]"] {`,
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
