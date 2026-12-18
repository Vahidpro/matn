import type { Language } from '@/core/types';
import { en } from './en';
import { fa, type Translations } from './fa';

export type { Translations };

export function getTranslations(lang: Language): Translations {
  return lang === 'en' ? en : fa;
}

export function getDirection(lang: Language): 'rtl' | 'ltr' {
  return lang === 'fa' ? 'rtl' : 'ltr';
}
