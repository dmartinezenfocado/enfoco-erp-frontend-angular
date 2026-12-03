import { TestBed } from '@angular/core/testing';
import { I18nService } from './i18n.service';
import { ES_TRANSLATIONS } from './translations/es';
import { EN_TRANSLATIONS } from './translations/en';

describe('I18nService', () => {
  const STORAGE_KEY = 'enfoco-erp-lang';

  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it('should keep complete key parity with non-empty values between ES and EN dictionaries', () => {
    const esKeys = Object.keys(ES_TRANSLATIONS).sort();
    const enKeys = Object.keys(EN_TRANSLATIONS).sort();

    expect(enKeys).toEqual(esKeys);
    for (const key of esKeys) {
      expect(ES_TRANSLATIONS[key as keyof typeof ES_TRANSLATIONS].trim().length)
        .withContext(`Missing ES value for ${key}`)
        .toBeGreaterThan(0);
      expect(EN_TRANSLATIONS[key as keyof typeof EN_TRANSLATIONS].trim().length)
        .withContext(`Missing EN value for ${key}`)
        .toBeGreaterThan(0);
    }
  });

  it('should switch languages, update locale and document lang, and persist to localStorage', () => {
    const service = TestBed.inject(I18nService);

    service.setLanguage('en');
    TestBed.flushEffects();

    expect(service.lang()).toBe('en');
    expect(service.locale()).toBe('en-US');
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('en');
    expect(service.t('nav.clients')).toBe('Clients');

    service.toggleLanguage();
    TestBed.flushEffects();

    expect(service.lang()).toBe('es');
    expect(service.locale()).toBe('es-DO');
    expect(document.documentElement.lang).toBe('es');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('es');
    expect(service.t('nav.clients')).toBe('Clientes');
  });

  it('should interpolate named parameters in translated strings', () => {
    const service = TestBed.inject(I18nService);

    service.setLanguage('es');
    expect(service.t('sales.modal.detailTitle', { reference: 'SO001' })).toBe(
      'Detalles del Pedido SO001',
    );

    service.setLanguage('en');
    expect(service.t('sales.modal.detailTitle', { reference: 'SO001' })).toBe(
      'Order Details SO001',
    );
  });

  it('should restore persisted language preference from localStorage', () => {
    localStorage.setItem(STORAGE_KEY, 'en');

    const service = TestBed.inject(I18nService);

    expect(service.lang()).toBe('en');
  });
});

