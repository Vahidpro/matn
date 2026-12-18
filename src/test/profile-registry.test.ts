import { describe, expect, it } from 'vitest';
import { isSupportedWebUrl, normalizeHostname } from '@/core/storage/schema';
import { isSpecializedProfile, resolveSiteProfile } from '@/profiles/registry';

describe('resolveSiteProfile', () => {
  it('resolves keep.google.com to the specialized google-keep profile', () => {
    const profile = resolveSiteProfile('keep.google.com');
    expect(profile.id).toBe('google-keep');
    expect(isSpecializedProfile(profile)).toBe(true);
  });

  it('handles case-insensitivity and www prefix', () => {
    const profile = resolveSiteProfile('WWW.Keep.Google.com');
    expect(profile.id).toBe('google-keep');
  });

  it('falls back to generic profile for unknown domains', () => {
    const profile = resolveSiteProfile('github.com');
    expect(profile.id).toBe('generic');
    expect(isSpecializedProfile(profile)).toBe(false);
  });
});

describe('normalizeHostname', () => {
  it('normalizes URLs and bare hostnames', () => {
    expect(normalizeHostname('https://www.Keep.Google.com/u/0/#home')).toBe('keep.google.com');
    expect(normalizeHostname('github.com/org/repo')).toBe('github.com');
    expect(normalizeHostname('  notion.so  ')).toBe('notion.so');
  });

  it('rejects browser internal schemes and invalid values', () => {
    expect(normalizeHostname('chrome://extensions')).toBeNull();
    expect(normalizeHostname('about:blank')).toBeNull();
    expect(normalizeHostname('edge://settings')).toBeNull();
    expect(normalizeHostname('file:///C:/index.html')).toBeNull();
    expect(normalizeHostname('')).toBeNull();
    expect(normalizeHostname('not a domain')).toBeNull();
  });

  it('validates supported web URLs accurately', () => {
    expect(isSupportedWebUrl('https://keep.google.com/')).toBe('keep.google.com');
    expect(isSupportedWebUrl('chrome://newtab')).toBeNull();
    expect(isSupportedWebUrl(undefined)).toBeNull();
  });
});
