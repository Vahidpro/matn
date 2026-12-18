import { describe, expect, it } from 'vitest';
import { DEFAULT_FONT } from '@/core/constants/typography';
import {
  createDefaultSettings,
  createSiteRule,
  exportSettingsJson,
  normalizeSettings,
  parseImportedSettings,
} from '@/core/storage/schema';

describe('storage schema', () => {
  it('creates valid defaults with Google Keep enabled in smart mode', () => {
    const defaults = createDefaultSettings();
    expect(defaults.globalEnabled).toBe(true);
    expect(defaults.language).toBe('fa');
    expect(defaults.sites['keep.google.com']).toBeDefined();
    expect(defaults.sites['keep.google.com']?.enabled).toBe(true);
    expect(defaults.sites['keep.google.com']?.mode).toBe('smart');
    expect(defaults.sites['keep.google.com']?.profileId).toBe('google-keep');
  });

  it('clamps out-of-range typography values during normalization', () => {
    const normalized = normalizeSettings({
      language: 'en',
      globalEnabled: true,
      defaultFont: DEFAULT_FONT,
      sites: {
        'github.com': {
          enabled: true,
          mode: 'full',
          font: DEFAULT_FONT,
          typography: {
            fontSizeScale: 9.5,
            lineHeight: 0.4,
            fontWeight: 950,
            autoRtl: false,
            protectCodeAndIcons: true,
          },
        },
      },
    });

    const rule = normalized.sites['github.com']!;
    expect(rule.typography.fontSizeScale).toBe(1.4);
    expect(rule.typography.lineHeight).toBe(1.2);
    expect(rule.typography.fontWeight).toBe(800);
    expect(rule.typography.autoRtl).toBe(false);
  });

  it('round-trips settings via export and import JSON', () => {
    const initial = createDefaultSettings();
    initial.language = 'en';
    initial.sites['notion.so'] = createSiteRule('notion.so', DEFAULT_FONT, {
      mode: 'full',
      enabled: true,
    });

    const json = exportSettingsJson(initial);
    const imported = parseImportedSettings(json, []);

    expect(imported.language).toBe('en');
    expect(imported.sites['keep.google.com']?.enabled).toBe(true);
    expect(imported.sites['notion.so']?.mode).toBe('full');
  });

  it('falls back to defaultFont if imported JSON references a missing custom font', () => {
    const backup = JSON.stringify({
      version: 1,
      language: 'fa',
      globalEnabled: true,
      defaultFont: DEFAULT_FONT,
      sites: {
        'keep.google.com': {
          hostname: 'keep.google.com',
          enabled: true,
          mode: 'smart',
          font: {
            id: 'missing-custom-font',
            source: 'custom',
            family: 'MatnCustom_missing',
            label: 'Missing Font',
          },
        },
      },
    });

    const imported = parseImportedSettings(backup, []);
    expect(imported.sites['keep.google.com']?.font.source).toBe('bundled');
    expect(imported.sites['keep.google.com']?.font.id).toBe('vazirmatn');
  });

  it('rejects malformed or unrelated JSON on import', () => {
    expect(() => parseImportedSettings('not valid json')).toThrow();
    expect(() => parseImportedSettings('{"foo":"bar"}')).toThrow();
    expect(() => parseImportedSettings('[1, 2, 3]')).toThrow();
  });
});
