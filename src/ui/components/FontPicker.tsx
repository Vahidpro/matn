import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, Sparkles, Type, Upload } from 'lucide-react';
import { BUNDLED_FONTS } from '@/core/constants/typography';
import type { Translations } from '@/core/i18n';
import type {
  CustomFontMeta,
  FontReference,
  Language,
  SystemFontItem,
} from '@/core/types';

interface FontPickerProps {
  value: FontReference;
  customFonts: CustomFontMeta[];
  systemFonts: SystemFontItem[];
  language: Language;
  t: Translations;
  onChange: (next: FontReference) => void;
}

export function FontPicker({
  value,
  customFonts,
  systemFonts,
  language,
  t,
  onChange,
}: FontPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const normalizedQuery = query.trim().toLowerCase();

  const bundledOptions = useMemo<FontReference[]>(() => {
    return BUNDLED_FONTS.map((f) => ({
      id: f.id,
      source: 'bundled' as const,
      family: f.family,
      label: language === 'fa' ? `${f.labelFa} (${f.label})` : f.label,
    })).filter(
      (f) =>
        !normalizedQuery ||
        f.label.toLowerCase().includes(normalizedQuery) ||
        f.family.toLowerCase().includes(normalizedQuery)
    );
  }, [language, normalizedQuery]);

  const customOptions = useMemo<FontReference[]>(() => {
    return customFonts
      .map((f) => ({
        id: f.id,
        source: 'custom' as const,
        family: f.family,
        label: f.label,
      }))
      .filter(
        (f) =>
          !normalizedQuery ||
          f.label.toLowerCase().includes(normalizedQuery) ||
          f.family.toLowerCase().includes(normalizedQuery)
      );
  }, [customFonts, normalizedQuery]);

  const systemOptions = useMemo<FontReference[]>(() => {
    return systemFonts
      .map((f) => ({
        id: `sys-${f.fontId}`,
        source: 'system' as const,
        family: f.fontId,
        label: f.displayName,
      }))
      .filter(
        (f) =>
          !normalizedQuery ||
          f.label.toLowerCase().includes(normalizedQuery) ||
          f.family.toLowerCase().includes(normalizedQuery)
      )
      .slice(0, 80);
  }, [systemFonts, normalizedQuery]);

  const hasResults =
    bundledOptions.length > 0 || customOptions.length > 0 || systemOptions.length > 0;

  const isSelected = (opt: FontReference) =>
    opt.source === value.source && opt.id === value.id;

  const handleSelect = (opt: FontReference) => {
    onChange(opt);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2.5 text-sm text-slate-100 transition hover:border-emerald-500/50 focus:border-emerald-500 focus:outline-none"
      >
        <div className="flex min-w-0 items-center gap-2">
          <Type className="h-4 w-4 shrink-0 text-emerald-400" />
          <span className="truncate font-medium">{value.label}</span>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900 shadow-2xl shadow-black/60">
          <div className="flex items-center gap-2 border-b border-slate-800 px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchFontPlaceholder}
              className="w-full bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div className="max-h-56 overflow-y-auto p-1.5">
            {!hasResults && (
              <p className="px-2 py-4 text-center text-xs text-slate-400">{t.noFontsFound}</p>
            )}

            {bundledOptions.length > 0 && (
              <div className="mb-1.5">
                <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                  <Sparkles className="h-3 w-3" />
                  <span>{t.fontGroupBundled}</span>
                </div>
                {bundledOptions.map((opt) => (
                  <button
                    key={`${opt.source}:${opt.id}`}
                    type="button"
                    onClick={() => handleSelect(opt)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-start text-xs transition ${
                      isSelected(opt)
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <span className="truncate font-medium">{opt.label}</span>
                    {isSelected(opt) && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                  </button>
                ))}
              </div>
            )}

            {customOptions.length > 0 && (
              <div className="mb-1.5">
                <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-sky-400">
                  <Upload className="h-3 w-3" />
                  <span>{t.fontGroupCustom}</span>
                </div>
                {customOptions.map((opt) => (
                  <button
                    key={`${opt.source}:${opt.id}`}
                    type="button"
                    onClick={() => handleSelect(opt)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-start text-xs transition ${
                      isSelected(opt)
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <span className="truncate font-medium">{opt.label}</span>
                    {isSelected(opt) && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                  </button>
                ))}
              </div>
            )}

            {systemOptions.length > 0 && (
              <div>
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  {t.fontGroupSystem}
                </div>
                {systemOptions.map((opt) => (
                  <button
                    key={`${opt.source}:${opt.id}`}
                    type="button"
                    onClick={() => handleSelect(opt)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-start text-xs transition ${
                      isSelected(opt)
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span className="truncate" style={{ fontFamily: `"${opt.family}", sans-serif` }}>
                      {opt.label}
                    </span>
                    {isSelected(opt) && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
