import { useCallback, useEffect, useState } from 'react';
import { getDirection } from '@/core/i18n';
import {
  getSettings,
  saveSettings,
  STORAGE_KEY,
} from '@/core/storage/schema';
import type { ExtensionSettings, RuntimeResponse, SystemFontItem } from '@/core/types';

export function useSettings() {
  const [settings, setSettings] = useState<ExtensionSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    void getSettings().then((loaded) => {
      if (!active) return;
      setSettings(loaded);
      document.documentElement.lang = loaded.language;
      document.documentElement.dir = getDirection(loaded.language);
      setLoading(false);
    });

    const listener = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string
    ) => {
      if (areaName !== 'local' || !(STORAGE_KEY in changes)) return;
      void getSettings().then((loaded) => {
        if (!active) return;
        setSettings(loaded);
        document.documentElement.lang = loaded.language;
        document.documentElement.dir = getDirection(loaded.language);
      });
    };

    chrome.storage.onChanged.addListener(listener);
    return () => {
      active = false;
      chrome.storage.onChanged.removeListener(listener);
    };
  }, []);

  const updateSettings = useCallback(
    async (updater: (prev: ExtensionSettings) => ExtensionSettings) => {
      const current = settings ?? (await getSettings());
      const next = updater(current);
      setSettings(next);
      document.documentElement.lang = next.language;
      document.documentElement.dir = getDirection(next.language);
      const saved = await saveSettings(next);
      setSettings(saved);
      return saved;
    },
    [settings]
  );

  return { settings, loading, updateSettings };
}

export function useSystemFonts(): SystemFontItem[] {
  const [fonts, setFonts] = useState<SystemFontItem[]>([]);

  useEffect(() => {
    let active = true;
    void chrome.runtime
      .sendMessage({ type: 'LIST_SYSTEM_FONTS' })
      .then((res: RuntimeResponse<SystemFontItem[]>) => {
        if (!active || !res || !res.ok || !Array.isArray(res.data)) return;
        setFonts(res.data);
      })
      .catch(() => {
        // Ignore when fontSettings is unavailable
      });

    return () => {
      active = false;
    };
  }, []);

  return fonts;
}
