<div align="center">

<img src="./docs/assets/social-preview.png" alt="Matn — Smart Persian & Web Fonts for Chrome" width="100%" />

# Matn (متن)

**Smart, fast, and open-source Chrome extension (Manifest V3) for crisp Persian & custom web typography on almost any website.**

Works across **any website** you enable — with specialized out-of-the-box profiles for AI chats (**Gemini**, **ChatGPT**, **Claude**), notes (**Google Keep**, **Notion**), email (**Gmail**), social (**X/Twitter**), and dev (**GitHub**) — without breaking icons, code blocks, math formulas, or dynamic modals.

[![Latest Release](https://img.shields.io/github/v/release/Vahidpro/matn?style=flat-square&color=10b981&label=Release)](https://github.com/Vahidpro/matn/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/Vahidpro/matn/total?style=flat-square&color=0ea5e9&label=Downloads)](https://github.com/Vahidpro/matn/releases)
[![Stars](https://img.shields.io/github/stars/Vahidpro/matn?style=flat-square&color=f59e0b)](https://github.com/Vahidpro/matn/stargazers)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-10b981?style=flat-square&logo=googlechrome&logoColor=white)](#installation)
[![CI](https://img.shields.io/github/actions/workflow/status/Vahidpro/matn/ci.yml?style=flat-square&label=CI)](https://github.com/Vahidpro/matn/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-slate?style=flat-square)](./LICENSE)

**[مستندات فارسی (Persian Guide)](./docs/README.fa.md)** · **[Architecture](./docs/ARCHITECTURE.md)** · **[Add a Site Profile](./docs/ADDING_SITE_PROFILE.md)** · **[Privacy](./PRIVACY.md)** · **[Contributing](./CONTRIBUTING.md)**

</div>

---

## Why Matn?

Default system fallbacks in modern web apps — especially SPAs like **Google Keep** (`keep.google.com`) — often render Persian text with poor readability. Most simple font extensions fall short because they:

- Revert to the default font when opening dynamic note modals (`[role="dialog"]`) or `contenteditable` editors.
- Get overridden by obfuscated CSS classes (e.g. Google's Closure classes) that beat inherited `body` rules.
- Break **Material Icons**, **Google Symbols**, **FontAwesome**, SVG icons, and monospace code blocks.
- Fail on strict websites whose Content Security Policy (`CSP`) blocks `data:` font URLs.

**Matn** solves every one of these cleanly through a layered, testable, Manifest V3 architecture.

---

## Key Features

| Feature | Description |
| --- | --- |
| **Smart Mode (`unicode-range`)** | Default mode applies your Persian font **only** to Persian/Arabic characters (`U+0600-06FF`, ZWNJ, etc.), keeping the site's native Latin/English font intact. Switch to **Full Page** mode per site anytime. |
| **Declarative Site Profiles** | Tailored profiles handle tricky SPA apps cleanly — starting with **Google Keep** (`keep.google.com`), targeting note cards, checklists, opened modals, placeholders, and obfuscated Closure classes. |
| **Icon & Code Safe** | Automatically excludes Material Icons, Material Icons Extended, Google Symbols, FontAwesome, Bootstrap Icons, Codicons, Octicons, SVGs, `<code>`, `<pre>`, CodeMirror, and Monaco Editor. |
| **Hybrid Font Sources** | Comes with offline variable fonts (**Vazirmatn** & **Estedad**, SIL OFL 1.1), reads installed **System Fonts** (`chrome.fontSettings`), and supports **Custom Uploads** (`.woff2`, `.ttf`, `.otf` up to 10 MB). |
| **CSP-Resilient Custom Fonts** | Uploaded font binaries are stored in **IndexedDB**, transferred safely via base64, and injected via the `FontFace` API (`ArrayBuffer`) to bypass strict `font-src` policies. |
| **Opt-in Permissions** | Only `keep.google.com` is requested upfront. Enable any other website on demand with one click — Matn handles `chrome.permissions.onAdded` in the service worker even if Chrome closes the popup during the prompt. |
| **Zero-Reload Live Switching** | Change fonts, size (`85%–140%`), line height (`1.2–2.2` / Auto), Smart Auto-RTL, or toggle ON/OFF instantly (`Alt+Shift+M`). |
| **Bilingual UI** | Full **Persian (`RTL`)** and **English (`LTR`)** interface across both Popup and Options pages. |
| **Backup & Restore** | Export and import all site rules and preferences as validated JSON. |

---

## Built-in Specialized Site Profiles

Matn works on **almost any website** with its upgraded universal profile (protecting icons, code blocks, and math formulas), plus **8 tailored profiles** for popular SPAs and AI chats:

| Site | Domains | Highlights |
| --- | --- | --- |
| **Google Gemini** | `gemini.google.com` | AI responses, prompts, rich composer; protects code blocks, KaTeX math & Google icons |
| **ChatGPT** | `chatgpt.com`, `chat.openai.com` | Messages, markdown prose, prompt composer; protects code blocks & KaTeX |
| **Claude** | `claude.ai` | Conversations, artifacts prose, ProseMirror composer; protects code blocks & math |
| **Google Keep** | `keep.google.com` | Cards, checklists, opened note modals, Closure class override, Material icon protection |
| **Notion** | `notion.so`, `*.notion.site` | Pages, block editors, callouts, databases; protects code blocks & KaTeX |
| **Gmail** | `mail.google.com` | Threads, subjects, bodies, compose modal; protects Google Material Icons |
| **X (Twitter)** | `x.com`, `twitter.com` | Posts, replies, quotes, DMs, composer; protects SVG icons |
| **GitHub** | `github.com` | README markdown, issues, PRs, comments; strictly protects diffs, code viewers & Octicons |
| **Any Other Site** | `*` (opt-in) | One-click universal smart profile with `body *` specificity, Auto-RTL & icon/code/math safety |

## Installation

### Option 1: Download Prebuilt ZIP (Recommended — No Node.js Required)

1. Go to the **[Latest Release](https://github.com/Vahidpro/matn/releases/latest)** and download **`matn-v*.zip`**.
2. Extract the ZIP into a permanent folder (e.g. `Documents/matn-extension`).
3. Open `chrome://extensions` (also works on **Edge**, **Brave**, and **Arc**).
4. Enable **Developer mode** (top-right toggle).
5. Click **Load unpacked** and select the extracted folder (the one containing `manifest.json`).
6. Pin **Matn** to your toolbar for instant access.

### Option 2: Build from Source

#### Prerequisites

- [Node.js](https://nodejs.org/) **20+**
- [pnpm](https://pnpm.io/) **9+** (or `corepack enable`)

#### Steps

```bash
# 1. Clone the repository
git clone https://github.com/Vahidpro/matn.git
cd matn

# 2. Install dependencies
pnpm install

# 3. Run typecheck, unit tests, and build dist/
pnpm verify
```

#### Load in Chrome

1. Open `chrome://extensions` in your address bar.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select the generated **`dist/`** folder.
5. Pin **Matn** to your toolbar for instant access.

> **Tip:** After pulling updates or running `pnpm build`, click the **Reload (🔄)** icon on the Matn card in `chrome://extensions`. Matn automatically injects into matching already-open tabs!

---

## Quick Usage Guide

### 1. Google Keep (`keep.google.com`)
Matn ships with a specialized **Google Keep** profile enabled out of the box:
- Open `https://keep.google.com`.
- Persian notes, checklists, titles, and **opened note modals** immediately render with **Vazirmatn** (offline variable font).
- English words stay in Google Keep's native font (`Google Sans` / `Roboto`).
- Smart Auto-RTL (`unicode-bidi: plaintext` + `dir="auto"`) aligns Persian paragraphs right and English paragraphs left.

### 2. Any Other Website (Opt-in)
1. Navigate to any HTTP/HTTPS website (e.g. `github.com`, `notion.so`, `wikipedia.org`).
2. Click the **Matn** icon in the toolbar.
3. Click **Enable on this site** (`فعال‌سازی روی این سایت`).
4. Approve Chrome's permission prompt — Matn immediately saves the rule, registers a `document_start` script for future visits, injects into open tabs, and lights up the **`ON`** badge.

### 3. Keyboard Shortcut

| Action | Default Shortcut |
| --- | --- |
| Toggle Matn ON/OFF on the active website | `Alt + Shift + M` |

Customize this shortcut anytime at **`chrome://extensions/shortcuts`**.

### 4. Popup Controls

- **Site Toggle** — Instantly enable/disable Matn for the current domain.
- **Font Picker** — Search across Bundled, Custom Uploaded, and System fonts.
- **Font Mode** — `Smart (Persian Only)` vs `Full Page`.
- **Font Size** — Scale text between `85%` and `140%`.
- **Line Height** — Fine-tune spacing between `1.20` and `2.20` or reset to `Auto`.
- **Smart Auto-RTL** — Toggle automatic `dir="auto"` and `MutationObserver` for dynamic modals.
- **Protect Icons & Code** — Keep icon fonts and monospace blocks untouched.
- **FA / EN Toggle** — Switch UI language and direction (`RTL`/`LTR`) on the fly.

### 5. Options Page

Open **Settings** from the popup to access:
- **Sites & Profiles** — View built-in specialized profiles, add/remove websites, toggle rules, and grant missing host permissions.
- **Fonts** — Preview bundled fonts and drag-and-drop custom `.woff2`, `.ttf`, or `.otf` font files (max 10 MB).
- **General & Backup** — Master global switch, default font for new sites, UI language, JSON Export/Import, and shortcuts link.

---

## Bundled Fonts

All bundled fonts are **Variable `.woff2`** files distributed under the **SIL Open Font License 1.1**:

| Font | Persian Name | Subsets Bundled | License |
| --- | --- | --- | --- |
| **Vazirmatn** *(default)* | وزیرمتن | Arabic/Persian (`45 KB`) + Latin (`34 KB`) | SIL OFL 1.1 |
| **Estedad** | استعداد | Arabic/Persian (`56 KB`) + Latin (`27 KB`) | SIL OFL 1.1 |

See [`public/fonts/LICENSES.txt`](./public/fonts/LICENSES.txt) for full attribution.

---

## Architecture Overview

```mermaid
flowchart TB
    subgraph UI["UI Layer (React 19 + Tailwind CSS v4)"]
        Popup["Popup (360px Quick Switcher)"]
        Options["Options Page (Sites, Fonts, Backup)"]
    end

    subgraph BG["Service Worker (Manifest V3)"]
        Router["Message Router"]
        FontDB["IndexedDB Font Store"]
        DynScripts["Dynamic Script & Tab Injector"]
        Perms["chrome.permissions.onAdded Listener"]
    end

    subgraph Core["Core Domain (Pure TypeScript)"]
        CSSGen["CSS Generator (unicode-range & exclusions)"]
        Storage["Typed Storage & JSON Backup"]
        I18n["Bilingual i18n (FA / EN)"]
    end

    subgraph Profiles["Site Profiles"]
        Registry["Profile Registry"]
        Keep["google-keep.ts"]
        Generic["generic.ts"]
    end

    subgraph CS["Content Script (Vanilla TS IIFE — ~16 KB)"]
        FontLoader["FontLoader (CSP-safe FontFace API)"]
        StyleInj["StyleInjector (document_start)"]
        RTL["RtlObserver (MutationObserver)"]
    end

    UI <--> Router
    UI --> Storage
    Router <--> FontDB
    Router <--> DynScripts
    Perms --> DynScripts
    Storage -. "storage.onChanged" .-> CS
    Profiles --> CSSGen
    CSSGen --> StyleInj
    FontDB -. "base64 → FontFace" .-> FontLoader
```

Deep dive: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)

---

## Project Structure

```text
├── public/
│   ├── manifest.json            # Manifest V3 config (opt-in permissions)
│   ├── fonts/                   # Offline variable .woff2 fonts + LICENSES.txt
│   └── icons/                   # Vector SVG + anti-aliased PNG icons (16–128px)
├── scripts/
│   └── prepare-assets.mjs       # Copies variable fonts & rasterizes PNG icons
├── src/
│   ├── core/
│   │   ├── constants/           # Unicode range, exclusions, bundled font metadata
│   │   ├── css/generator.ts     # Pure CSS generator engine
│   │   ├── i18n/                # Bilingual dictionaries (fa.ts, en.ts)
│   │   ├── storage/schema.ts    # Typed chrome.storage, validation & backup
│   │   └── types/               # Shared domain & runtime message types
│   ├── profiles/
│   │   ├── sites/google-keep.ts # Specialized Google Keep profile
│   │   ├── generic.ts           # Universal profile for any website
│   │   └── registry.ts          # Hostname → profile matcher
│   ├── background/
│   │   ├── font-db.ts           # IndexedDB binary store for custom fonts
│   │   ├── dynamic-scripts.ts   # Dynamic registration & open-tab injection
│   │   └── index.ts             # MV3 service worker, shortcuts, permissions, badge
│   ├── content/
│   │   ├── font-loader.ts       # CSP-safe custom font loader (FontFace API)
│   │   ├── style-injector.ts    # Live <style> tag manager (document_start)
│   │   ├── rtl-observer.ts      # Auto-RTL MutationObserver with DOM restore
│   │   └── index.ts             # Zero-React IIFE entry point
│   ├── ui/
│   │   ├── components/          # Searchable FontPicker
│   │   ├── hooks/               # Reactive storage & system fonts hooks
│   │   ├── popup/               # 360px quick-control popup
│   │   └── options/             # Full settings, font uploader & backup page
│   └── test/                    # Vitest unit & jsdom integration suites
├── docs/
│   ├── README.fa.md             # Persian documentation
│   ├── ARCHITECTURE.md          # Technical architecture guide
│   └── ADDING_SITE_PROFILE.md   # How to add a specialized site profile
├── vite.config.ts               # Popup, Options & Service Worker build
└── vite.content.config.ts       # Isolated Vanilla TS IIFE content.js build
```

---

## Development & Testing

```bash
pnpm prepare:assets   # Copy fonts from @fontsource-variable and generate icons
pnpm dev              # Watch mode build
pnpm typecheck        # Strict TypeScript check (tsc --noEmit)
pnpm test             # Run Vitest unit & jsdom tests
pnpm test:watch       # Interactive test watcher
pnpm build            # Production build into dist/
pnpm verify           # Runs typecheck + test + build in one command
```

### Tech Stack

- **Extension Platform:** Chrome Manifest V3
- **Language:** TypeScript 5 (strict mode)
- **Bundler:** Vite 6 (dual config for UI/SW + self-contained IIFE content script)
- **UI:** React 19 + Tailwind CSS v4 + Lucide Icons
- **Testing:** Vitest 3 + jsdom

---

## Contributing & Adding Site Profiles

We welcome PRs for specialized site profiles (e.g., **Notion**, **ChatGPT**, **GitHub**, **X/Twitter**, **Slack**, **Gmail**, **Google Docs**)!

See the step-by-step guides:
- [docs/ADDING_SITE_PROFILE.md](./docs/ADDING_SITE_PROFILE.md)
- [CONTRIBUTING.md](./CONTRIBUTING.md)

---

## Troubleshooting

- **I just reloaded Matn and an open tab didn't update:** Refresh the tab (`F5`) once, or click the Matn toolbar icon — Matn automatically injects into permitted open tabs.
- **Google Keep looks unchanged:** Verify you are on `https://keep.google.com`, the extension card is reloaded in `chrome://extensions`, and the Matn popup shows **Active** (`فعال`).
- **A custom font isn't showing on a site:** Make sure the file format is `.woff2`, `.ttf`, or `.otf` (under 10 MB) and re-select it from the Font Picker under **Uploaded Fonts**.
- **An icon turned into a letter:** Keep **Protect Icons & Code** enabled, or open an issue/PR with the site's icon class name so we can add it to the site profile.
- **Chrome internal pages (`chrome://`, Chrome Web Store):** Browsers restrict extensions from modifying internal pages for security.

---

## License

- Source code is licensed under the **[MIT License](./LICENSE)**.
- Bundled fonts (**Vazirmatn** and **Estedad**) are licensed under the **SIL Open Font License 1.1** — see [`public/fonts/LICENSES.txt`](./public/fonts/LICENSES.txt).
