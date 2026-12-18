# Privacy Policy — Matn (متن)

_Last updated: December 2026_

**Matn** is an open-source Chrome extension designed with privacy as a core principle.

## Data Collection

**Matn does NOT collect, transmit, sell, or share any personal data, browsing history, page content, or analytics.**

There are:
- **No external servers or APIs**
- **No analytics, telemetry, or tracking scripts**
- **No ads or third-party SDKs**
- **No account or sign-in required**

## Local Data Storage

All settings and user-uploaded fonts remain strictly on your device inside browser-managed storage:

- **`chrome.storage.local`** — Stores your selected fonts, per-site rules, typography settings (size, line height, Auto-RTL), and UI language (`fa` / `en`).
- **`IndexedDB`** — Stores binary files of custom fonts you voluntarily upload (`.woff2`, `.ttf`, `.otf`) so they can be loaded locally without external network requests.

## Permissions Explanation

| Permission | Purpose |
| --- | --- |
| `storage` | Saves your preferences and site rules locally. |
| `activeTab` | Reads the current tab's hostname when you open the popup to show site-specific controls. |
| `scripting` | Injects the font stylesheet only on websites you explicitly enable. |
| `fontSettings` | Reads the list of fonts installed on your computer for the font picker. |
| `host_permissions` (`https://keep.google.com/*`) | Supports the built-in default Google Keep profile. |
| `optional_host_permissions` (`https://*/*`, `http://*/*`) | Requested only when you explicitly click **Enable on this site** for a domain. |

## Open Source Verification

The entire source code is publicly auditable at:
https://github.com/Vahidpro/matn

## Contact

If you have any questions about this privacy policy, please open an issue at:
https://github.com/Vahidpro/matn/issues
