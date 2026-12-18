import {
  findSiteRuleForHostname,
  isSupportedWebUrl,
} from '@/core/storage/schema';
import type { ExtensionSettings } from '@/core/types';

const DYNAMIC_SCRIPT_ID = 'matn-dynamic-content-script';
const STATIC_HOSTS = new Set(['keep.google.com']);

export function hostnameToMatchPatterns(hostname: string): string[] {
  const clean = hostname.trim().toLowerCase().replace(/^www\./, '');
  return [
    `https://${clean}/*`,
    `https://www.${clean}/*`,
    `https://*.${clean}/*`,
    `http://${clean}/*`,
    `http://www.${clean}/*`,
    `http://*.${clean}/*`,
  ];
}

export function extractHostnameFromOriginPattern(origin: string): string | null {
  const normalized = origin.replace(/\*$/, '').replace('://*.', '://');
  return isSupportedWebUrl(normalized);
}

export async function getGrantedPatternsForHostname(hostname: string): Promise<string[]> {
  const candidates = hostnameToMatchPatterns(hostname);
  const granted: string[] = [];
  for (const pattern of candidates) {
    try {
      const ok = await chrome.permissions.contains({ origins: [pattern] });
      if (ok) {
        granted.push(pattern);
      }
    } catch {
      // Ignore unsupported pattern checks
    }
  }
  return granted;
}

export async function syncDynamicContentScripts(settings: ExtensionSettings): Promise<void> {
  if (!chrome.scripting?.registerContentScripts) return;

  const matchesSet = new Set<string>();

  if (settings.globalEnabled) {
    for (const [hostname, rule] of Object.entries(settings.sites)) {
      if (!rule.enabled || STATIC_HOSTS.has(hostname)) continue;
      const granted = await getGrantedPatternsForHostname(hostname);
      for (const pattern of granted) {
        matchesSet.add(pattern);
      }
    }
  }

  const matches = Array.from(matchesSet);

  try {
    const existing = await chrome.scripting.getRegisteredContentScripts({
      ids: [DYNAMIC_SCRIPT_ID],
    });
    if (existing.length > 0) {
      await chrome.scripting.unregisterContentScripts({ ids: [DYNAMIC_SCRIPT_ID] });
    }
  } catch {
    // Nothing registered yet
  }

  if (matches.length === 0) return;

  try {
    await chrome.scripting.registerContentScripts([
      {
        id: DYNAMIC_SCRIPT_ID,
        matches,
        js: ['content.js'],
        runAt: 'document_start',
        allFrames: false,
      },
    ]);
  } catch (error) {
    console.warn('[Matn] Failed to register dynamic content scripts:', error);
  }
}

export async function injectContentScriptIntoTab(tabId: number): Promise<void> {
  await chrome.scripting.executeScript({
    target: { tabId, allFrames: false },
    files: ['content.js'],
  });
}

export async function injectIntoMatchingOpenTabs(
  settings: ExtensionSettings,
  filterOrigins?: readonly string[]
): Promise<void> {
  if (!chrome.tabs?.query || !chrome.scripting?.executeScript) return;
  if (!settings.globalEnabled) return;

  let tabs: chrome.tabs.Tab[] = [];
  try {
    tabs = await chrome.tabs.query({});
  } catch {
    return;
  }

  const filterHosts = filterOrigins
    ? new Set(
        filterOrigins
          .map((origin) => extractHostnameFromOriginPattern(origin))
          .filter((h): h is string => h !== null)
      )
    : null;

  for (const tab of tabs) {
    if (!tab.id || !tab.url) continue;
    const hostname = isSupportedWebUrl(tab.url);
    if (!hostname) continue;
    if (filterHosts && !filterHosts.has(hostname)) continue;

    const rule = findSiteRuleForHostname(settings.sites, hostname);
    if (!rule?.enabled && !filterHosts?.has(hostname)) continue;

    try {
      const granted =
        STATIC_HOSTS.has(hostname) || (await getGrantedPatternsForHostname(hostname)).length > 0;
      if (!granted) continue;
      await injectContentScriptIntoTab(tab.id);
    } catch {
      // Tab may be restricted, discarded, or still loading
    }
  }
}
