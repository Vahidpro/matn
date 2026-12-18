# Adding a New Site Profile

Specialized site profiles live under `src/profiles/sites/` and make Matn rock-solid on complex web apps (SPAs, editors, custom modals, or icon-heavy dashboards).

## Step 1: Create the Profile File

Create `src/profiles/sites/<site-id>.ts`:

```ts
import type { SiteProfile } from '@/profiles/types';

export const exampleProfile: SiteProfile = {
  id: 'example-app',
  name: 'Example App',
  nameFa: 'نمونه اپلیکیشن',
  hosts: ['app.example.com'],
  description: 'Improves Persian readability inside cards and editors.',
  descriptionFa: 'بهبود خوانایی فارسی در کارت‌ها و ویرایشگرها.',
  fallbackFontStack: 'Inter, system-ui, -apple-system, sans-serif',
  targetSelectors: [
    'html',
    'body',
    '[contenteditable="true"]',
    '[role="dialog"]',
  ],
  excludeSelectors: [
    '.custom-icon-font',
  ],
  rtlSelectors: [
    '[contenteditable="true"]',
    '[role="textbox"]',
  ],
  defaultOverrides: {
    autoRtl: true,
    protectCodeAndIcons: true,
    lineHeight: 1.65,
  },
};
```

## Step 2: Register the Profile

Import and add your profile to `BUILT_IN_PROFILES` in `src/profiles/registry.ts`:

```ts
import { exampleProfile } from '@/profiles/sites/example-app';

export const BUILT_IN_PROFILES: readonly SiteProfile[] = [
  googleKeepProfile,
  exampleProfile,
];
```

## Step 3: Add Unit Tests

Add coverage in `src/test/profile-registry.test.ts` (and selector assertions in `src/test/css-generator.test.ts`).

## Step 4: Verify

```bash
pnpm verify
```

## Tips for Writing Reliable Profiles

- Test both **Smart (Persian Only)** and **Full Page** modes.
- Inspect dynamically opened modals (`[role="dialog"]`), tooltips, placeholders, and inline editors (`[contenteditable="true"]`).
- Always preserve icon fonts and code blocks (Matn automatically adds common exclusions when `protectCodeAndIcons` is enabled; add site-specific icon classes in `excludeSelectors`).
- Keep `fallbackFontStack` matched to the site's native Latin font so English words blend naturally in Smart mode.
