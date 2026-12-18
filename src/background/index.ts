import {
  extractHostnameFromOriginPattern,
  getGrantedPatternsForHostname,
  injectContentScriptIntoTab,
  injectIntoMatchingOpenTabs,
  syncDynamicContentScripts,
} from '@/background/dynamic-scripts';
import {
  arrayBufferToBase64,
  base64ToArrayBuffer,
  deleteCustomFontBuffer,
  getCustomFontBuffer,
  saveCustomFontBuffer,
} from '@/background/font-db';
import {
  createSiteRule,
  findSiteRuleForHostname,
  getSettings,
  isSupportedWebUrl,
  saveSettings,
  STORAGE_KEY,
  toggleSiteEnabled,
} from '@/core/storage/schema';
import type { RuntimeMessage, RuntimeResponse, SystemFontItem } from '@/core/types';

async function updateActionBadge(tabId?: number): Promise<void> {
  try {
    let targetTab: chrome.tabs.Tab | undefined;
    if (typeof tabId === 'number') {
      targetTab = await chrome.tabs.get(tabId);
    } else {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      targetTab = tabs[0];
    }

    if (!targetTab?.id) return;

    const hostname = isSupportedWebUrl(targetTab.url);
    if (!hostname) {
      await chrome.action.setBadgeText({ tabId: targetTab.id, text: '' });
      return;
    }

    const settings = await getSettings();
    const rule = findSiteRuleForHostname(settings.sites, hostname);
    const active = settings.globalEnabled && Boolean(rule?.enabled);

    await chrome.action.setBadgeText({
      tabId: targetTab.id,
      text: active ? 'ON' : '',
    });
    if (active) {
      await chrome.action.setBadgeBackgroundColor({
        tabId: targetTab.id,
        color: '#10b981',
      });
    }
  } catch {
    // Tab may have been closed before badge update completed
  }
}

async function listSystemFonts(): Promise<SystemFontItem[]> {
  if (!chrome.fontSettings?.getFontList) {
    return [];
  }
  const fonts = await chrome.fontSettings.getFontList();
  return fonts
    .map((f) => ({ fontId: f.fontId, displayName: f.displayName }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

async function handleMessage(message: RuntimeMessage): Promise<RuntimeResponse> {
  try {
    switch (message.type) {
      case 'GET_CUSTOM_FONT_BINARY': {
        const buffer = await getCustomFontBuffer(message.fontId);
        if (!buffer) {
          return { ok: false, error: `Font not found: ${message.fontId}` };
        }
        return { ok: true, data: arrayBufferToBase64(buffer) };
      }

      case 'SAVE_CUSTOM_FONT': {
        const buffer = base64ToArrayBuffer(message.dataBase64);
        await saveCustomFontBuffer(message.meta.id, buffer);
        return { ok: true, data: true };
      }

      case 'DELETE_CUSTOM_FONT': {
        await deleteCustomFontBuffer(message.fontId);
        return { ok: true, data: true };
      }

      case 'LIST_SYSTEM_FONTS': {
        const list = await listSystemFonts();
        return { ok: true, data: list };
      }

      case 'SYNC_DYNAMIC_SCRIPTS': {
        const settings = await getSettings();
        await syncDynamicContentScripts(settings);
        return { ok: true, data: true };
      }

      case 'INJECT_CONTENT_SCRIPT': {
        await injectContentScriptIntoTab(message.tabId);
        await updateActionBadge(message.tabId);
        return { ok: true, data: true };
      }

      case 'UPDATE_BADGE': {
        await updateActionBadge(message.tabId);
        return { ok: true, data: true };
      }

      default:
        return { ok: false, error: 'Unsupported message type' };
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return { ok: false, error: msg };
  }
}

async function bootstrapOnLifecycle(): Promise<void> {
  const settings = await getSettings();
  await syncDynamicContentScripts(settings);
  await injectIntoMatchingOpenTabs(settings);
  await updateActionBadge();
}

chrome.runtime.onInstalled.addListener(() => {
  void bootstrapOnLifecycle();
});

chrome.runtime.onStartup.addListener(() => {
  void bootstrapOnLifecycle();
});

// Crucial for Popup UX: Chrome closes the popup window when the native
// optional_host_permissions dialog opens. Handling onAdded in the Service Worker
// guarantees the site rule is enabled, dynamic scripts are synced, and open tabs
// receive content.js immediately even if the popup was destroyed mid-request.
chrome.permissions.onAdded.addListener((permissions) => {
  const origins = permissions.origins ?? [];
  if (origins.length === 0) return;

  void (async () => {
    const settings = await getSettings();
    let changed = false;
    const nextSites = { ...settings.sites };

    for (const origin of origins) {
      const hostname = extractHostnameFromOriginPattern(origin);
      if (!hostname) continue;

      const existing = nextSites[hostname];
      if (!existing) {
        nextSites[hostname] = createSiteRule(hostname, settings.defaultFont, { enabled: true });
        changed = true;
      } else if (!existing.enabled) {
        nextSites[hostname] = { ...existing, enabled: true, updatedAt: Date.now() };
        changed = true;
      }
    }

    const finalSettings = changed
      ? await saveSettings({ ...settings, sites: nextSites })
      : settings;

    await syncDynamicContentScripts(finalSettings);
    await injectIntoMatchingOpenTabs(finalSettings, origins);
    await updateActionBadge();
  })();
});

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
  void handleMessage(message).then(sendResponse);
  return true; // keep channel open for async response
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || !(STORAGE_KEY in changes)) return;
  void getSettings().then(async (settings) => {
    await syncDynamicContentScripts(settings);
    await updateActionBadge();
  });
});

chrome.tabs.onActivated.addListener(({ tabId }) => {
  void updateActionBadge(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'complete' || changeInfo.url) {
    void updateActionBadge(tabId);
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command !== 'toggle-current-site') return;
  void (async () => {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    if (!tab?.id) return;
    const hostname = isSupportedWebUrl(tab.url);
    if (!hostname) return;

    const settings = await toggleSiteEnabled(hostname);
    await syncDynamicContentScripts(settings);
    await updateActionBadge(tab.id);

    const rule = findSiteRuleForHostname(settings.sites, hostname);
    if (rule?.enabled && settings.globalEnabled) {
      const granted =
        hostname === 'keep.google.com' ||
        (await getGrantedPatternsForHostname(hostname)).length > 0;
      if (granted) {
        try {
          await injectContentScriptIntoTab(tab.id);
        } catch {
          // Content script may already be active
        }
      }
    }
  })();
});
