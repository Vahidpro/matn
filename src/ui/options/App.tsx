import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Globe,
  Keyboard,
  Plus,
  Settings2,
  ShieldAlert,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  ALLOWED_FONT_EXTENSIONS,
  BUNDLED_FONTS,
  TYPOGRAPHY_LIMITS,
} from '@/core/constants/typography';
import { getTranslations } from '@/core/i18n';
import {
  createSiteRule,
  exportSettingsJson,
  normalizeHostname,
  parseImportedSettings,
} from '@/core/storage/schema';
import type {
  CustomFontFormat,
  CustomFontMeta,
  FontReference,
  RuntimeResponse,
} from '@/core/types';
import { getBuiltInProfiles, isSpecializedProfile, resolveSiteProfile } from '@/profiles/registry';
import { FontPicker } from '@/ui/components/FontPicker';
import { useSettings, useSystemFonts } from '@/ui/hooks/useSettings';

type OptionsTab = 'sites' | 'fonts' | 'general';

function fileExtensionToFormat(fileName: string): CustomFontFormat | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.woff2')) return 'woff2';
  if (lower.endsWith('.ttf')) return 'truetype';
  if (lower.endsWith('.otf')) return 'opentype';
  return null;
}

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function App() {
  const { settings, loading, updateSettings } = useSettings();
  const systemFonts = useSystemFonts();

  const [tab, setTab] = useState<OptionsTab>('sites');
  const [newSiteInput, setNewSiteInput] = useState('');
  const [siteError, setSiteError] = useState<string | null>(null);
  const [customFontLabel, setCustomFontLabel] = useState('');
  const [fontStatus, setFontStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [backupStatus, setBackupStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [dragging, setDragging] = useState(false);
  const [permissionMap, setPermissionMap] = useState<Record<string, boolean>>({});

  const fontFileInputRef = useRef<HTMLInputElement>(null);
  const importFileInputRef = useRef<HTMLInputElement>(null);

  const checkPermissionsForHosts = async (hosts: string[]) => {
    const next: Record<string, boolean> = {};
    for (const host of hosts) {
      if (host === 'keep.google.com') {
        next[host] = true;
        continue;
      }
      const patterns = [
        `https://${host}/*`,
        `https://www.${host}/*`,
        `https://*.${host}/*`,
        `http://${host}/*`,
        `http://www.${host}/*`,
        `http://*.${host}/*`,
      ];
      let granted = false;
      for (const origin of patterns) {
        try {
          if (await chrome.permissions.contains({ origins: [origin] })) {
            granted = true;
            break;
          }
        } catch {
          // Ignore unsupported pattern
        }
      }
      next[host] = granted;
    }
    setPermissionMap(next);
  };

  useEffect(() => {
    if (!settings) return;
    void checkPermissionsForHosts(Object.keys(settings.sites));
  }, [settings]);

  if (loading || !settings) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-400">
        ...
      </div>
    );
  }

  const t = getTranslations(settings.language);
  const builtInProfiles = getBuiltInProfiles();
  const siteList = Object.values(settings.sites).sort((a, b) => b.updatedAt - a.updatedAt);

  const handleAddSite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSiteError(null);
    const host = normalizeHostname(newSiteInput);
    if (!host) {
      setSiteError(t.invalidHostname);
      return;
    }

    try {
      const origins = [`https://${host}/*`, `https://www.${host}/*`];
      if (host !== 'keep.google.com') {
        await chrome.permissions.request({ origins });
      }
    } catch {
      // Allow adding rule even if user skips permission prompt; they can grant later
    }

    await updateSettings((prev) => ({
      ...prev,
      sites: {
        ...prev.sites,
        [host]: createSiteRule(host, prev.defaultFont, { enabled: true }),
      },
    }));
    await chrome.runtime.sendMessage({ type: 'SYNC_DYNAMIC_SCRIPTS' });
    setNewSiteInput('');
  };

  const handleGrantSitePermission = async (host: string) => {
    try {
      const granted = await chrome.permissions.request({
        origins: [`https://${host}/*`, `https://www.${host}/*`],
      });
      if (granted) {
        setPermissionMap((prev) => ({ ...prev, [host]: true }));
        await chrome.runtime.sendMessage({ type: 'SYNC_DYNAMIC_SCRIPTS' });
      }
    } catch {
      // Ignore user cancellation
    }
  };

  const handleToggleSite = (hostname: string) => {
    void updateSettings((prev) => {
      const existing = prev.sites[hostname];
      if (!existing) return prev;
      return {
        ...prev,
        sites: {
          ...prev.sites,
          [hostname]: { ...existing, enabled: !existing.enabled, updatedAt: Date.now() },
        },
      };
    });
  };

  const handleDeleteSite = (hostname: string) => {
    void updateSettings((prev) => {
      const nextSites = { ...prev.sites };
      delete nextSites[hostname];
      return { ...prev, sites: nextSites };
    });
  };

  const handleUploadFontFile = async (file: File) => {
    setFontStatus(null);
    const format = fileExtensionToFormat(file.name);
    if (!format) {
      setFontStatus({ kind: 'err', text: t.uploadInvalidType });
      return;
    }
    if (file.size > TYPOGRAPHY_LIMITS.customFontMaxBytes) {
      setFontStatus({ kind: 'err', text: t.uploadTooLarge });
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const baseName = file.name.replace(/\.(woff2|ttf|otf)$/i, '').replace(/[_-]+/g, ' ').trim();
      const label = customFontLabel.trim() || baseName || 'Custom Font';

      const meta: CustomFontMeta = {
        id,
        family: `MatnCustom_${id}`,
        label,
        format,
        fileName: file.name,
        sizeBytes: file.size,
        createdAt: Date.now(),
      };

      const res = (await chrome.runtime.sendMessage({
        type: 'SAVE_CUSTOM_FONT',
        meta,
        dataBase64: bufferToBase64(buffer),
      })) as RuntimeResponse<boolean>;

      if (!res || !res.ok) {
        setFontStatus({ kind: 'err', text: t.uploadError });
        return;
      }

      await updateSettings((prev) => ({
        ...prev,
        customFonts: [meta, ...prev.customFonts],
      }));
      setCustomFontLabel('');
      setFontStatus({ kind: 'ok', text: t.uploadSuccess });
    } catch {
      setFontStatus({ kind: 'err', text: t.uploadError });
    }
  };

  const handleDeleteCustomFont = async (fontId: string) => {
    if (!window.confirm(t.deleteFontConfirm)) return;
    await chrome.runtime.sendMessage({ type: 'DELETE_CUSTOM_FONT', fontId });
    await updateSettings((prev) => {
      const nextFonts = prev.customFonts.filter((f) => f.id !== fontId);
      const nextSites = { ...prev.sites };
      for (const [host, rule] of Object.entries(nextSites)) {
        if (rule.font.source === 'custom' && rule.font.id === fontId) {
          nextSites[host] = { ...rule, font: { ...prev.defaultFont } };
        }
      }
      const nextDefault =
        prev.defaultFont.source === 'custom' && prev.defaultFont.id === fontId
          ? {
              id: 'vazirmatn',
              source: 'bundled' as const,
              family: 'Vazirmatn',
              label: 'Vazirmatn (وزیرمتن)',
            }
          : prev.defaultFont;
      return { ...prev, customFonts: nextFonts, sites: nextSites, defaultFont: nextDefault };
    });
  };

  const handleExport = () => {
    const json = exportSettingsJson(settings);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `matn-settings-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (file: File) => {
    setBackupStatus(null);
    try {
      const text = await file.text();
      const parsed = parseImportedSettings(text, settings.customFonts);
      await updateSettings(() => parsed);
      await chrome.runtime.sendMessage({ type: 'SYNC_DYNAMIC_SCRIPTS' });
      setBackupStatus({ kind: 'ok', text: t.importSuccess });
    } catch {
      setBackupStatus({ kind: 'err', text: t.importError });
    }
  };

  const handleDefaultFontChange = (font: FontReference) => {
    void updateSettings((prev) => ({ ...prev, defaultFont: font }));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-4xl px-6 py-8">
        {/* Top bar */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-xl font-black text-slate-950 shadow-lg shadow-emerald-500/20">
              م
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-50">{t.optionsTitle}</h1>
              <p className="text-xs text-slate-400">{t.appTagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(['fa', 'en'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => void updateSettings((prev) => ({ ...prev, language: lang }))}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  settings.language === lang
                    ? 'bg-emerald-500 text-slate-950'
                    : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                }`}
              >
                {lang === 'fa' ? 'فارسی' : 'English'}
              </button>
            ))}
          </div>
        </header>

        {/* Tabs */}
        <nav className="mb-6 flex flex-wrap gap-2">
          {(
            [
              { id: 'sites', label: t.tabSites, icon: Globe },
              { id: 'fonts', label: t.tabFonts, icon: Type },
              { id: 'general', label: t.tabGeneral, icon: Settings2 },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                tab === id
                  ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40'
                  : 'border border-slate-800/80 bg-slate-900/60 text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        {/* Sites Tab */}
        {tab === 'sites' && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
              <h2 className="mb-3 text-sm font-semibold text-slate-200">{t.userSitesTitle}</h2>
              <form onSubmit={(e) => void handleAddSite(e)} className="mb-4 flex gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={newSiteInput}
                  onChange={(e) => setNewSiteInput(e.target.value)}
                  placeholder={t.addSitePlaceholder}
                  className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t.addSiteBtn}</span>
                </button>
              </form>
              {siteError && <p className="mb-3 text-xs text-rose-400">{siteError}</p>}

              {siteList.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
                  {t.noUserSites}
                </p>
              ) : (
                <div className="divide-y divide-slate-800/80 overflow-hidden rounded-xl border border-slate-800">
                  {siteList.map((rule) => {
                    const profile = resolveSiteProfile(rule.hostname);
                    const specialized = isSpecializedProfile(profile);
                    return (
                      <div
                        key={rule.hostname}
                        className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/60 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-medium text-slate-100" dir="ltr">
                              {rule.hostname}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                specialized
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {specialized && <Sparkles className="h-2.5 w-2.5" />}
                              {specialized
                                ? settings.language === 'fa'
                                  ? profile.nameFa
                                  : profile.name
                                : t.genericProfile}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                            <span>{rule.font.label}</span>
                            <span>•</span>
                            <span>{rule.mode === 'smart' ? t.modeSmart : t.modeFull}</span>
                            <span>•</span>
                            <span dir="ltr">{Math.round(rule.typography.fontSizeScale * 100)}%</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {permissionMap[rule.hostname] === false && (
                            <button
                              type="button"
                              onClick={() => void handleGrantSitePermission(rule.hostname)}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-300 transition hover:bg-amber-500/20"
                            >
                              <ShieldAlert className="h-3.5 w-3.5" />
                              <span>{t.grantPermissionBtn}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleSite(rule.hostname)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                              rule.enabled
                                ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                            }`}
                          >
                            {rule.enabled ? t.activeLabel : t.inactiveLabel}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSite(rule.hostname)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                            title={t.removeBtn}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
              <h2 className="mb-3 text-sm font-semibold text-slate-200">
                {t.builtInProfilesTitle}
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {builtInProfiles.map((profile) => (
                  <div
                    key={profile.id}
                    className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-300">
                        <Sparkles className="h-4 w-4" />
                        {settings.language === 'fa' ? profile.nameFa : profile.name}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400" dir="ltr">
                        {profile.hosts.join(', ')}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {settings.language === 'fa' ? profile.descriptionFa : profile.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Fonts Tab */}
        {tab === 'fonts' && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
              <h2 className="mb-3 text-sm font-semibold text-slate-200">{t.uploadFontTitle}</h2>
              <div className="mb-3">
                <input
                  type="text"
                  value={customFontLabel}
                  onChange={(e) => setCustomFontLabel(e.target.value)}
                  placeholder={t.uploadFontLabelPlaceholder}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer.files[0];
                  if (file) void handleUploadFontFile(file);
                }}
                className={`rounded-2xl border-2 border-dashed p-8 text-center transition ${
                  dragging
                    ? 'border-emerald-400 bg-emerald-500/10'
                    : 'border-slate-700 bg-slate-950/60 hover:border-slate-600'
                }`}
              >
                <Upload className="mx-auto mb-3 h-8 w-8 text-emerald-400" />
                <p className="text-xs text-slate-400">{t.uploadFontDesc}</p>
                <input
                  ref={fontFileInputRef}
                  type="file"
                  accept={ALLOWED_FONT_EXTENSIONS.join(',')}
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleUploadFontFile(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fontFileInputRef.current?.click()}
                  className="mt-4 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
                >
                  {t.uploadFontBtn}
                </button>
              </div>

              {fontStatus && (
                <div
                  className={`mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs ${
                    fontStatus.kind === 'ok'
                      ? 'bg-emerald-500/10 text-emerald-300'
                      : 'bg-rose-500/10 text-rose-300'
                  }`}
                >
                  {fontStatus.kind === 'ok' && <CheckCircle2 className="h-4 w-4" />}
                  <span>{fontStatus.text}</span>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
              <h2 className="mb-3 text-sm font-semibold text-slate-200">{t.customFontsTitle}</h2>
              {settings.customFonts.length === 0 ? (
                <p className="text-xs text-slate-400">{t.noCustomFonts}</p>
              ) : (
                <div className="space-y-2">
                  {settings.customFonts.map((font) => (
                    <div
                      key={font.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3"
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-100">{font.label}</div>
                        <div className="text-[11px] text-slate-500" dir="ltr">
                          {font.fileName} • {formatBytes(font.sizeBytes)} • {font.format}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteCustomFont(font.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                        title={t.removeBtn}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
              <h2 className="mb-3 text-sm font-semibold text-slate-200">{t.bundledFontsTitle}</h2>
              <div className="grid gap-3 md:grid-cols-2">
                {BUNDLED_FONTS.map((font) => (
                  <div
                    key={font.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-100">
                        {settings.language === 'fa' ? `${font.labelFa} (${font.label})` : font.label}
                      </span>
                      <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                        {font.license}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-400">{t.sampleText}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* General Tab */}
        {tab === 'general' && (
          <div className="space-y-6">
            <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
              <label className="flex cursor-pointer items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-100">{t.globalToggleLabel}</div>
                  <div className="text-xs text-slate-400">{t.globalToggleDesc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.globalEnabled}
                  onChange={(e) =>
                    void updateSettings((prev) => ({ ...prev, globalEnabled: e.target.checked }))
                  }
                  className="h-5 w-5 accent-emerald-500"
                />
              </label>

              <div className="border-t border-slate-800 pt-4">
                <label className="mb-2 block text-sm font-semibold text-slate-100">
                  {t.defaultFontLabel}
                </label>
                <div className="max-w-sm">
                  <FontPicker
                    value={settings.defaultFont}
                    customFonts={settings.customFonts}
                    systemFonts={systemFonts}
                    language={settings.language}
                    t={t}
                    onChange={handleDefaultFontChange}
                  />
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
              <h2 className="mb-3 text-sm font-semibold text-slate-100">{t.backupTitle}</h2>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
                >
                  <Download className="h-4 w-4" />
                  <span>{t.exportBtn}</span>
                </button>
                <input
                  ref={importFileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleImportFile(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => importFileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
                >
                  <Upload className="h-4 w-4" />
                  <span>{t.importBtn}</span>
                </button>
              </div>
              {backupStatus && (
                <p
                  className={`mt-3 text-xs ${
                    backupStatus.kind === 'ok' ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {backupStatus.text}
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                    <Keyboard className="h-4 w-4 text-emerald-400" />
                    <span>{t.shortcutsTitle}</span>
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">{t.shortcutsDesc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })}
                  className="shrink-0 rounded-xl border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-emerald-500/50 hover:text-emerald-300"
                >
                  {t.openShortcutsPage}
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
