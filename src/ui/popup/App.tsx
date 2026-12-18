import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Globe,
  Languages,
  Power,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { TYPOGRAPHY_LIMITS } from '@/core/constants/typography';
import { getTranslations } from '@/core/i18n';
import {
  createSiteRule,
  findSiteRuleForHostname,
  isSupportedWebUrl,
} from '@/core/storage/schema';
import type { FontMode, FontReference, SiteRuleConfig, TypographySettings } from '@/core/types';
import { isSpecializedProfile, resolveSiteProfile } from '@/profiles/registry';
import { FontPicker } from '@/ui/components/FontPicker';
import { useSettings, useSystemFonts } from '@/ui/hooks/useSettings';

function getPermissionCandidates(tabUrl: string | null, hostname: string): string[] {
  const candidates = new Set<string>([
    `https://${hostname}/*`,
    `https://www.${hostname}/*`,
    `https://*.${hostname}/*`,
    `http://${hostname}/*`,
    `http://www.${hostname}/*`,
    `http://*.${hostname}/*`,
  ]);
  if (tabUrl) {
    try {
      const u = new URL(tabUrl);
      if (u.protocol === 'http:' || u.protocol === 'https:') {
        candidates.add(`${u.protocol}//${u.hostname}/*`);
      }
    } catch {
      // Ignore invalid URL
    }
  }
  return Array.from(candidates);
}

async function hasHostPermission(tabUrl: string | null, hostname: string): Promise<boolean> {
  if (hostname === 'keep.google.com') return true;
  for (const origin of getPermissionCandidates(tabUrl, hostname)) {
    try {
      if (await chrome.permissions.contains({ origins: [origin] })) {
        return true;
      }
    } catch {
      // Ignore unsupported pattern
    }
  }
  return false;
}

function getRequestOrigin(tabUrl: string | null, hostname: string): string {
  if (tabUrl) {
    try {
      const u = new URL(tabUrl);
      if (u.protocol === 'http:' || u.protocol === 'https:') {
        return `${u.protocol}//${u.hostname}/*`;
      }
    } catch {
      // Fallback
    }
  }
  return `https://${hostname}/*`;
}

export function App() {
  const { settings, loading, updateSettings } = useSettings();
  const systemFonts = useSystemFonts();

  const [tabId, setTabId] = useState<number | null>(null);
  const [hostname, setHostname] = useState<string | null>(null);
  const [tabUrl, setTabUrl] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState<boolean>(false);
  const [tabChecked, setTabChecked] = useState(false);
  const [enabling, setEnabling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        const tab = tabs[0];
        if (!active) return;
        const host = isSupportedWebUrl(tab?.url);
        setTabId(tab?.id ?? null);
        setTabUrl(tab?.url ?? null);
        setHostname(host);

        if (host && tab?.url) {
          const granted = await hasHostPermission(tab.url, host);
          if (active) setHasPermission(granted);
          if (granted && tab.id !== undefined) {
            void chrome.runtime
              .sendMessage({ type: 'INJECT_CONTENT_SCRIPT', tabId: tab.id, hostname: host })
              .catch(() => {});
          }
        }
      } catch {
        // Ignore query error
      } finally {
        if (active) setTabChecked(true);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const updateCurrentSite = useCallback(
    async (mutator: (rule: SiteRuleConfig) => SiteRuleConfig) => {
      if (!hostname || !settings) return;
      await updateSettings((prev) => {
        const existing =
          findSiteRuleForHostname(prev.sites, hostname) ??
          createSiteRule(hostname, prev.defaultFont, { enabled: true });
        const nextRule = { ...mutator(existing), hostname, updatedAt: Date.now() };
        return {
          ...prev,
          sites: {
            ...prev.sites,
            [hostname]: nextRule,
          },
        };
      });
    },
    [hostname, settings, updateSettings]
  );

  const handleEnableOnCurrentSite = async () => {
    if (!hostname || !settings) return;
    setErrorMsg(null);
    setEnabling(true);
    try {
      const origin = getRequestOrigin(tabUrl, hostname);
      const granted =
        hostname === 'keep.google.com' ||
        (await chrome.permissions.request({ origins: [origin] }));

      if (!granted) {
        setErrorMsg(t.permissionDenied);
        return;
      }

      setHasPermission(true);

      await updateSettings((prev) => {
        const existing = findSiteRuleForHostname(prev.sites, hostname);
        const nextRule = existing
          ? { ...existing, enabled: true, updatedAt: Date.now() }
          : createSiteRule(hostname, prev.defaultFont, { enabled: true });
        return {
          ...prev,
          sites: {
            ...prev.sites,
            [hostname]: nextRule,
          },
        };
      });

      await chrome.runtime.sendMessage({ type: 'SYNC_DYNAMIC_SCRIPTS' });
      if (tabId !== null) {
        await chrome.runtime.sendMessage({
          type: 'INJECT_CONTENT_SCRIPT',
          tabId,
          hostname,
        });
      }
    } catch {
      setErrorMsg(t.permissionDenied);
    } finally {
      setEnabling(false);
    }
  };

  if (loading || !settings || !tabChecked) {
    return (
      <div className="flex h-48 w-[360px] items-center justify-center bg-slate-950 text-xs text-slate-400">
        ...
      </div>
    );
  }

  const t = getTranslations(settings.language);
  const profile = hostname ? resolveSiteProfile(hostname) : null;
  const specialized = profile ? isSpecializedProfile(profile) : false;
  const storedSiteRule = hostname ? findSiteRuleForHostname(settings.sites, hostname) : undefined;
  const siteRule =
    hostname && hasPermission
      ? (storedSiteRule ?? createSiteRule(hostname, settings.defaultFont, { enabled: false }))
      : storedSiteRule;
  const isSiteActive = Boolean(storedSiteRule && storedSiteRule.enabled && hasPermission);

  const toggleLanguage = () => {
    void updateSettings((prev) => ({
      ...prev,
      language: prev.language === 'fa' ? 'en' : 'fa',
    }));
  };

  const openOptions = () => {
    void chrome.runtime.openOptionsPage();
  };

  const handleToggleSite = async () => {
    if (!hostname) return;
    if (!hasPermission) {
      await handleEnableOnCurrentSite();
      return;
    }
    const nextEnabled = !isSiteActive;
    await updateCurrentSite((rule) => ({ ...rule, enabled: nextEnabled }));
    if (nextEnabled && tabId !== null) {
      await chrome.runtime
        .sendMessage({ type: 'INJECT_CONTENT_SCRIPT', tabId, hostname })
        .catch(() => {});
    }
  };

  const handleModeChange = (mode: FontMode) => {
    void updateCurrentSite((rule) => ({ ...rule, mode }));
  };

  const handleFontChange = (font: FontReference) => {
    void updateCurrentSite((rule) => ({ ...rule, font }));
  };

  const handleTypographyChange = <K extends keyof TypographySettings>(
    key: K,
    value: TypographySettings[K]
  ) => {
    void updateCurrentSite((rule) => ({
      ...rule,
      typography: {
        ...rule.typography,
        [key]: value,
      },
    }));
  };

  const handleResetSite = () => {
    if (!hostname) return;
    void updateSettings((prev) => ({
      ...prev,
      sites: {
        ...prev.sites,
        [hostname]: createSiteRule(hostname, prev.defaultFont, { enabled: true }),
      },
    }));
  };

  return (
    <div className="w-[360px] bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-800/80 bg-slate-900/60 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/20">
            م
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm font-bold tracking-tight text-slate-50">{t.appName}</h1>
              <span className="text-[10px] font-medium text-emerald-400/90">Matn</span>
            </div>
            <p className="text-[10px] text-slate-400">{t.appTagline}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleLanguage}
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-[11px] font-semibold text-slate-300 transition hover:border-slate-700 hover:text-white"
            title="FA / EN"
          >
            <Languages className="h-3.5 w-3.5" />
            <span>{t.langSwitch}</span>
          </button>
          <button
            type="button"
            onClick={openOptions}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 transition hover:border-slate-700 hover:text-white"
            title={t.openSettings}
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Global disabled notice */}
      {!settings.globalEnabled && (
        <div className="flex items-center gap-2 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-[11px] text-amber-300">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{t.globalDisabledBanner}</span>
        </div>
      )}

      <main className="space-y-3.5 p-4">
        {!hostname ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 text-center">
            <Globe className="mx-auto mb-2.5 h-8 w-8 text-slate-600" />
            <h2 className="text-sm font-semibold text-slate-200">{t.restrictedPageTitle}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{t.restrictedPageDesc}</p>
          </div>
        ) : (
          <>
            {/* Site header card */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate font-mono text-xs font-medium text-slate-100" dir="ltr">
                    {hostname}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      specialized
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {specialized && <Sparkles className="h-2.5 w-2.5" />}
                    {specialized
                      ? `${t.specializedProfile}: ${settings.language === 'fa' ? profile?.nameFa : profile?.name}`
                      : t.genericProfile}
                  </span>
                </div>
              </div>

              {hasPermission && (
                <button
                  type="button"
                  onClick={() => void handleToggleSite()}
                  aria-pressed={isSiteActive}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    isSiteActive
                      ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400'
                      : 'border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>{isSiteActive ? t.enabled : t.disabled}</span>
                </button>
              )}
            </div>

            {!hasPermission ? (
              <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-5 text-center">
                <h2 className="text-sm font-semibold text-slate-100">{t.notEnabledOnSiteTitle}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {t.notEnabledOnSiteDesc}
                </p>
                {errorMsg && (
                  <p className="mt-2.5 rounded-lg bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-300">
                    {errorMsg}
                  </p>
                )}
                <button
                  type="button"
                  disabled={enabling}
                  onClick={() => void handleEnableOnCurrentSite()}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{enabling ? t.enablingBtn : t.enableOnSiteBtn}</span>
                </button>
              </div>
            ) : (
              siteRule && (
                <div className={`space-y-3.5 transition-opacity ${isSiteActive ? 'opacity-100' : 'opacity-60'}`}>
                  {/* Font Picker */}
                  <div>
                    <label className="mb-1.5 block text-[11px] font-medium text-slate-400">
                      {t.fontLabel}
                    </label>
                    <FontPicker
                      value={siteRule.font}
                      customFonts={settings.customFonts}
                      systemFonts={systemFonts}
                      language={settings.language}
                      t={t}
                      onChange={handleFontChange}
                    />
                  </div>

                  {/* Mode segmented control */}
                  <div>
                    <label className="mb-1.5 block text-[11px] font-medium text-slate-400">
                      {t.modeLabel}
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-slate-900/60 p-1">
                      {(['smart', 'full'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => handleModeChange(m)}
                          className={`rounded-lg px-2 py-2 text-center transition ${
                            siteRule.mode === m
                              ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                          }`}
                        >
                          <div className="text-[11px] font-semibold">
                            {m === 'smart' ? t.modeSmart : t.modeFull}
                          </div>
                        </button>
                      ))}
                    </div>
                    <p className="mt-1 text-[10px] text-slate-500">
                      {siteRule.mode === 'smart' ? t.modeSmartDesc : t.modeFullDesc}
                    </p>
                  </div>

                  {/* Sliders */}
                  <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-3">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between text-[11px]">
                        <span className="font-medium text-slate-300">{t.fontSizeLabel}</span>
                        <span className="font-mono text-emerald-400" dir="ltr">
                          {Math.round(siteRule.typography.fontSizeScale * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        className="matn-slider w-full"
                        min={TYPOGRAPHY_LIMITS.fontSizeScaleMin}
                        max={TYPOGRAPHY_LIMITS.fontSizeScaleMax}
                        step={TYPOGRAPHY_LIMITS.fontSizeScaleStep}
                        value={siteRule.typography.fontSizeScale}
                        onChange={(e) =>
                          handleTypographyChange('fontSizeScale', Number(e.target.value))
                        }
                      />
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between text-[11px]">
                        <span className="font-medium text-slate-300">{t.lineHeightLabel}</span>
                        <div className="flex items-center gap-2">
                          {siteRule.typography.lineHeight !== null && (
                            <button
                              type="button"
                              onClick={() => handleTypographyChange('lineHeight', null)}
                              className="text-[10px] text-slate-400 underline hover:text-slate-200"
                            >
                              {t.lineHeightAuto}
                            </button>
                          )}
                          <span className="font-mono text-emerald-400" dir="ltr">
                            {siteRule.typography.lineHeight === null
                              ? t.lineHeightAuto
                              : siteRule.typography.lineHeight.toFixed(2)}
                          </span>
                        </div>
                      </div>
                      <input
                        type="range"
                        className="matn-slider w-full"
                        min={TYPOGRAPHY_LIMITS.lineHeightMin}
                        max={TYPOGRAPHY_LIMITS.lineHeightMax}
                        step={TYPOGRAPHY_LIMITS.lineHeightStep}
                        value={siteRule.typography.lineHeight ?? 1.6}
                        onChange={(e) =>
                          handleTypographyChange('lineHeight', Number(e.target.value))
                        }
                      />
                    </div>
                  </div>

                  {/* Quick toggles */}
                  <div className="space-y-2">
                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/50 px-3 py-2.5 transition hover:border-slate-700">
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-200">{t.autoRtlLabel}</div>
                        <div className="text-[10px] text-slate-500">{t.autoRtlDesc}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={siteRule.typography.autoRtl}
                        onChange={(e) => handleTypographyChange('autoRtl', e.target.checked)}
                        className="h-4 w-4 accent-emerald-500"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/50 px-3 py-2.5 transition hover:border-slate-700">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                          <span>{t.protectIconsLabel}</span>
                        </div>
                        <div className="text-[10px] text-slate-500">{t.protectIconsDesc}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={siteRule.typography.protectCodeAndIcons}
                        onChange={(e) =>
                          handleTypographyChange('protectCodeAndIcons', e.target.checked)
                        }
                        className="h-4 w-4 accent-emerald-500"
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetSite}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-800 px-3 py-2 text-[11px] font-medium text-slate-400 transition hover:border-slate-700 hover:bg-slate-900 hover:text-slate-200"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{t.resetSiteBtn}</span>
                  </button>
                </div>
              )
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="flex items-center justify-between border-t border-slate-800/80 bg-slate-900/40 px-4 py-2 text-[10px] text-slate-500">
        <span>{t.shortcutHint}</span>
        <kbd
          dir="ltr"
          className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
        >
          Alt+Shift+M
        </kbd>
      </footer>
    </div>
  );
}
