import type { SiteProfile } from '@/profiles/types';

export const googleKeepProfile: SiteProfile = {
  id: 'google-keep',
  name: 'Google Keep',
  nameFa: 'گوگل کیپ',
  hosts: ['keep.google.com'],
  description:
    'Fixes Persian readability in note cards, checklists, opened note modals, editors, and labels without breaking Material icons.',
  descriptionFa:
    'بهبود خوانایی فارسی در کارت‌های یادداشت، چک‌لیست‌ها، مودال ویرایش یادداشت بازشده و برچسب‌ها بدون خراب شدن آیکون‌های Material.',
  fallbackFontStack: '"Google Sans", Roboto, Arial, sans-serif',
  targetSelectors: [
    'html',
    'body',
    'body *',
    'p',
    'div',
    'span',
    'a',
    'li',
    'label',
    'button',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'strong',
    'em',
    'input',
    'textarea',
    '[contenteditable="true"]',
    '[role="textbox"]',
    '[role="dialog"]',
    '[role="dialog"] *',
    '[role="dialog"] [contenteditable="true"]',
    '[role="dialog"] [role="textbox"]',
    '[role="dialog"] .notranslate',
    '.IZ65Hb-n0tgWb',
    '.IZ65Hb-YPqjbf',
    '.IZ65Hb-qJTHM-haAclf',
    '.IZ65Hb-vIzZGf-L9AdLc-haAclf',
    '.fmcmS-yrriRe',
    '.notranslate',
  ],
  excludeSelectors: [
    '.gb_d',
    '.gb_e',
    '.gb_h',
    '.VfPpkd-Bz112c-LgbsSe',
    '.VfPpkd-kBDsod',
    '.Q0hgme-LgbsSe-OWXEXe-dgl2Hf-Bz112c',
  ],
  rtlSelectors: [
    '[role="dialog"] [contenteditable="true"]',
    '[role="dialog"] [role="textbox"]',
    '[contenteditable="true"]',
    '[role="textbox"]',
    '.IZ65Hb-YPqjbf',
    '.IZ65Hb-vIzZGf-L9AdLc-haAclf',
    '.IZ65Hb-qJTHM-haAclf',
    '.notranslate[aria-multiline="true"]',
  ],
  extraCss: ({ fontFamily, fallbackFontStack, typography, excludedSuffix }) => {
    const stack = `"${fontFamily}", ${fallbackFontStack}`;
    const scale = typography.fontSizeScale;
    const lines: string[] = [
      `/* Google Keep modal & dynamic editor protection */`,
      `body [role="dialog"] [contenteditable="true"]${excludedSuffix},`,
      `body [role="dialog"] [role="textbox"]${excludedSuffix},`,
      `body [role="dialog"] input${excludedSuffix},`,
      `body [role="dialog"] textarea${excludedSuffix},`,
      `body [contenteditable="true"]${excludedSuffix},`,
      `body [role="textbox"]${excludedSuffix} {`,
      `  font-family: ${stack} !important;`,
      `  font-feature-settings: "ss01" on;`,
    ];

    if (typography.lineHeight !== null) {
      lines.push(`  line-height: ${typography.lineHeight} !important;`);
    }
    if (typography.fontWeight !== null) {
      lines.push(`  font-weight: ${typography.fontWeight} !important;`);
    }

    lines.push(`}`);

    lines.push(
      `[role="dialog"] [contenteditable="true"]::before,`,
      `[role="dialog"] input::placeholder,`,
      `[role="dialog"] textarea::placeholder,`,
      `[contenteditable="true"]:empty::before {`,
      `  font-family: ${stack} !important;`,
      `}`
    );

    if (Math.abs(scale - 1) > 0.001) {
      const pct = Math.round(scale * 100);
      lines.push(
        `/* Scale note cards & modal editor without distorting the top app bar */`,
        `.IZ65Hb-n0tgWb .IZ65Hb-YPqjbf,`,
        `.IZ65Hb-n0tgWb .IZ65Hb-vIzZGf-L9AdLc-haAclf,`,
        `.IZ65Hb-n0tgWb .IZ65Hb-qJTHM-haAclf,`,
        `[role="dialog"] [contenteditable="true"],`,
        `[role="dialog"] [role="textbox"],`,
        `[role="dialog"] .IZ65Hb-YPqjbf,`,
        `[role="dialog"] .IZ65Hb-vIzZGf-L9AdLc-haAclf {`,
        `  font-size: ${pct}% !important;`,
        `}`
      );
    }

    if (typography.autoRtl) {
      lines.push(
        `[role="dialog"] [contenteditable="true"],`,
        `[role="dialog"] [role="textbox"],`,
        `.IZ65Hb-YPqjbf,`,
        `.IZ65Hb-vIzZGf-L9AdLc-haAclf {`,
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
