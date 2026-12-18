import type { SiteProfile } from '@/profiles/types';

export const gmailProfile: SiteProfile = {
  id: 'gmail',
  name: 'Gmail',
  nameFa: 'جیمیل',
  hosts: ['mail.google.com'],
  description:
    'Improves Persian readability in email subjects, threads, bodies, and the compose editor without breaking Google Material Icons.',
  descriptionFa:
    'بهبود خوانایی فارسی در موضوع ایمیل‌ها، متن پیام‌ها، لیست گفتگوها و پنجره ارسال ایمیل بدون خراب شدن آیکون‌های گوگل.',
  fallbackFontStack: '"Google Sans", Roboto, Arial, sans-serif',
  targetSelectors: [
    'html',
    'body',
    'body *',
    '.a3s',
    '.a3s *',
    '.ii.gt',
    '.ii.gt *',
    '.hP',
    '.bog',
    '.bqe',
    '.y2',
    '.Am.Al.editable',
    '.Am.Al.editable *',
    '[role="main"]',
    '[role="dialog"]',
    '[role="dialog"] *',
    '[contenteditable="true"]',
    '[role="textbox"]',
    'input',
    'textarea',
  ],
  excludeSelectors: [
    '.gb_d',
    '.gb_e',
    '.gb_h',
    '.T-I-J3',
    '.asa',
    '.aeJ .bsU',
    '.VfPpkd-Bz112c-LgbsSe',
    '.VfPpkd-kBDsod',
  ],
  rtlSelectors: [
    '.a3s',
    '.a3s p',
    '.a3s div',
    '.hP',
    '.Am.Al.editable',
    '[contenteditable="true"]',
    '[role="textbox"]',
    'input[name="subjectbox"]',
  ],
  extraCss: ({ fontFamily, fallbackFontStack, typography, excludedSuffix }) => {
    const stack = `"${fontFamily}", ${fallbackFontStack}`;
    const lines: string[] = [
      `/* Gmail email body & compose editor */`,
      `.a3s${excludedSuffix},`,
      `.a3s div${excludedSuffix},`,
      `.a3s p${excludedSuffix},`,
      `.Am.Al.editable${excludedSuffix},`,
      `[role="dialog"] [contenteditable="true"]${excludedSuffix},`,
      `input[name="subjectbox"]${excludedSuffix} {`,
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
        `.a3s,`,
        `.Am.Al.editable,`,
        `.hP {`,
        `  font-size: ${pct}% !important;`,
        `}`
      );
    }

    if (typography.autoRtl) {
      lines.push(
        `.a3s,`,
        `.a3s p,`,
        `.hP,`,
        `.Am.Al.editable,`,
        `input[name="subjectbox"] {`,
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
