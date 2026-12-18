# Contributing to Matn

Thank you for your interest in contributing to **Matn (متن)**!

## Development Workflow

1. Fork and clone the repository.
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Run checks and build:
   ```bash
   pnpm verify
   ```
4. Load `dist/` as an unpacked extension at `chrome://extensions`.

## Contribution Guidelines

- **New site profiles:** Follow [docs/ADDING_SITE_PROFILE.md](./docs/ADDING_SITE_PROFILE.md). Include a short description of which UI elements or modals you tested.
- **Core / Content Script changes:** Keep `src/content/` strictly Vanilla TypeScript (no React imports) so injected scripts remain lightweight.
- **UI copy:** Add both Persian (`src/core/i18n/fa.ts`) and English (`src/core/i18n/en.ts`) translations for any new strings.
- **Tests:** Run `pnpm verify` before opening a pull request.
