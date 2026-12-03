import { Injectable, computed, effect, signal } from '@angular/core';
import { SupportedLanguage, TranslationParams } from './i18n.types';
import { ES_TRANSLATIONS, TranslationKey } from './translations/es';
import { EN_TRANSLATIONS } from './translations/en';

const STORAGE_KEY = 'enfoco-erp-lang';

const TRANSLATIONS: Record<SupportedLanguage, Record<TranslationKey, string>> =
  {
    es: ES_TRANSLATIONS,
    en: EN_TRANSLATIONS,
  };

@Injectable({
  providedIn: 'root',
})
export class I18nService {
  public readonly lang = signal<SupportedLanguage>(this.resolveInitialLang());

  public readonly locale = computed(() =>
    this.lang() === 'en' ? 'en-US' : 'es-DO',
  );

  constructor() {
    effect(() => {
      const current = this.lang();
      if (typeof document !== 'undefined') {
        document.documentElement.lang = current;
      }
      this.persistLanguage(current);
    });
  }

  setLanguage(language: SupportedLanguage): void {
    this.lang.set(language);
  }

  toggleLanguage(): void {
    this.lang.update((current) => (current === 'es' ? 'en' : 'es'));
  }

  t(key: TranslationKey, params?: TranslationParams): string {
    const template = TRANSLATIONS[this.lang()][key] ?? key;
    if (!params) {
      return template;
    }

    return template.replace(/\{\{(\w+)\}\}/g, (match, token: string) =>
      Object.prototype.hasOwnProperty.call(params, token)
        ? String(params[token])
        : match,
    );
  }

  private resolveInitialLang(): SupportedLanguage {
    const saved = this.readPersistedLanguage();
    if (saved) {
      return saved;
    }

    if (typeof navigator !== 'undefined' && navigator.language) {
      return navigator.language.toLowerCase().startsWith('en') ? 'en' : 'es';
    }

    return 'es';
  }

  private readPersistedLanguage(): SupportedLanguage | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'es' || stored === 'en') {
        return stored;
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }
    return null;
  }

  private persistLanguage(language: SupportedLanguage): void {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }
}

