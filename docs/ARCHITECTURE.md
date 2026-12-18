# Architecture

Matn is designed as a cleanly layered Manifest V3 Chrome extension so the font injection engine stays tiny, testable, and independent of the React UI.

## Layer Overview

```mermaid
flowchart TB
    subgraph UI["UI Layer (React + Tailwind)"]
        Popup["Popup (360px Quick Controls)"]
        Options["Options Page (Sites, Fonts, Backup)"]
    end

    subgraph BG["Service Worker (MV3)"]
        Router["Message Router"]
        FontDB["IndexedDB Font Store"]
        DynScripts["Dynamic Content Script Manager"]
        Badge["Action Badge & Shortcut Handler"]
    end

    subgraph Core["Core Domain (Pure TypeScript)"]
        Types["Types & Messages"]
        CSSGen["CSS Generator Engine"]
        Storage["Typed Storage & Schema Migration"]
        I18n["Bilingual i18n (FA / EN)"]
    end

    subgraph Profiles["Site Profiles"]
        Registry["Profile Registry"]
        Keep["google-keep.ts"]
        Generic["generic.ts"]
    end

    subgraph CS["Content Script (Vanilla TS IIFE)"]
        FontLoader["Font Loader (CSP-safe FontFace API)"]
        StyleInj["Live Style Injector"]
        RTL["Smart Auto-RTL MutationObserver"]
    end

    UI <--> Router
    UI --> Storage
    Router <--> FontDB
    Router <--> DynScripts
    Badge --> Storage
    Storage -. "storage.onChanged" .-> CS
    Profiles --> CSSGen
    CSSGen --> StyleInj
    FontDB -. "Base64 -> FontFace ArrayBuffer" .-> FontLoader
```

## Key Technical Decisions

### 1. Zero-React Content Script (`dist/content.js`)
The content script is compiled separately via `vite.content.config.ts` as a self-contained IIFE with zero chunk imports and zero React dependencies. It runs at `document_start` to avoid flash of unstyled text (FOUT).

### 2. CSP-Resilient Custom Fonts
Strict websites like Google Keep block `data:` font URLs via Content Security Policy (`font-src`). Matn stores uploaded font binaries inside the extension's **IndexedDB**, transfers them as base64 strings across `chrome.runtime.sendMessage` (since raw `ArrayBuffer` objects do not survive JSON messaging), converts them to `Uint8Array`, and registers them via `new FontFace('MatnActiveFont', bytes, descriptors)` + `document.fonts.add(face)`.

### 3. Dynamic SPA Modal & RTL Handling
When `autoRtl` is enabled, `RtlObserver` applies `dir="auto"` to `profile.rtlSelectors` and watches newly added DOM subtrees with a lightweight `MutationObserver` (coalesced with `requestAnimationFrame` when available). Original `dir` attributes are recorded in a `Map` so disabling the extension cleanly restores the page.

### 4. Opt-in Host Permissions
Only `https://keep.google.com/*` is requested upfront in `manifest.json`. Additional websites use `optional_host_permissions` (`https://*/*`, `http://*/*`) and are registered dynamically via `chrome.scripting.registerContentScripts` so subsequent visits inject at `document_start`.

### 5. Pure, Testable Core
`src/core/` and `src/profiles/` have no DOM or React UI dependencies, enabling fast deterministic unit tests in Vitest (`src/test/`).
