import { generateSiteCss } from '@/core/css/generator';
import {
  findSiteRuleForHostname,
  getSettings,
  normalizeHostname,
  STORAGE_KEY,
} from '@/core/storage/schema';
import type { ExtensionSettings } from '@/core/types';
import { resolveSiteProfile } from '@/profiles/registry';
import { CustomFontLoader } from './font-loader';
import { RtlObserver } from './rtl-observer';
import { StyleInjector } from './style-injector';

declare global {
  interface Window {
    __MATN_CONTENT_INITIALIZED__?: boolean;
  }
}

function bootstrap(): void {
  if (window.__MATN_CONTENT_INITIALIZED__) return;
  window.__MATN_CONTENT_INITIALIZED__ = true;

  const hostname = normalizeHostname(window.location.hostname);
  if (!hostname) return;

  const profile = resolveSiteProfile(hostname);
  const injector = new StyleInjector();
  const fontLoader = new CustomFontLoader();
  const rtlObserver = new RtlObserver();

  let applyToken = 0;

  async function applyFromSettings(settings: ExtensionSettings): Promise<void> {
    if (!chrome.runtime?.id) return;
    const token = ++applyToken;
    const rule = findSiteRuleForHostname(settings.sites, hostname!);

    if (!settings.globalEnabled || !rule || !rule.enabled) {
      injector.remove();
      fontLoader.clear();
      rtlObserver.disable();
      return;
    }

    let customFontLoadedViaApi = false;
    if (rule.font.source === 'custom') {
      customFontLoadedViaApi = await fontLoader.ensureLoaded(rule.font, rule.mode);
      if (token !== applyToken) return;
    } else {
      fontLoader.clear();
    }

    const css = generateSiteCss({
      config: rule,
      profile,
      getAssetUrl: (relativePath) => chrome.runtime.getURL(relativePath),
      customFontLoadedViaApi,
    });

    injector.apply(css);

    if (rule.typography.autoRtl && profile.rtlSelectors && profile.rtlSelectors.length > 0) {
      rtlObserver.enable(profile.rtlSelectors);
    } else {
      rtlObserver.disable();
    }
  }

  void getSettings().then(applyFromSettings);

  document.addEventListener(
    'DOMContentLoaded',
    () => {
      injector.ensureAttached();
    },
    { once: true }
  );

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (!chrome.runtime?.id) return;
    if (areaName !== 'local' || !(STORAGE_KEY in changes)) return;
    void getSettings().then(applyFromSettings);
  });
}

bootstrap();
