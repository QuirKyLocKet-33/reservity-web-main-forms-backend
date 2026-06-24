import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import ENV_CONFIG from '../config/env';
import { EN_MESSAGES, SUPPORTED_LANGUAGES } from './messages';

const FALLBACK_LANGUAGE = 'es';
const DEFAULT_LOCALE_BY_LANGUAGE = {
  es: 'es-ES',
  en: 'en-US',
};
const LANGUAGE_STORAGE_KEY = `${ENV_CONFIG.TENANT_ID || 'crm'}_language`;

const LanguageContext = createContext(null);

function normalizeLanguage(value) {
  const lang = String(value || '').trim().toLowerCase();
  if (SUPPORTED_LANGUAGES.includes(lang)) return lang;
  return FALLBACK_LANGUAGE;
}

function interpolate(template, params) {
  if (typeof template !== 'string') return template;
  return template.replace(/\{\s*([a-zA-Z0-9_]+)\s*\}/g, (_, key) => {
    if (params && Object.prototype.hasOwnProperty.call(params, key)) {
      const value = params[key];
      return value === undefined || value === null ? '' : String(value);
    }
    return `{${key}}`;
  });
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      return normalizeLanguage(localStorage.getItem(LANGUAGE_STORAGE_KEY));
    } catch (_) {
      return FALLBACK_LANGUAGE;
    }
  });

  useEffect(() => {
    const normalized = normalizeLanguage(language);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
    } catch (_) {
      // Ignore localStorage errors.
    }
    document.documentElement.lang = normalized;
  }, [language]);

  const setLanguage = useCallback((nextLanguage) => {
    setLanguageState(normalizeLanguage(nextLanguage));
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (normalizeLanguage(prev) === 'es' ? 'en' : 'es'));
  }, []);

  const locale = DEFAULT_LOCALE_BY_LANGUAGE[language] || DEFAULT_LOCALE_BY_LANGUAGE[FALLBACK_LANGUAGE];

  const tr = useCallback((spanishText, params = {}) => {
    const sourceText = typeof spanishText === 'string' ? spanishText : String(spanishText ?? '');
    const template = language === 'en' ? (EN_MESSAGES[sourceText] || sourceText) : sourceText;
    return interpolate(template, params);
  }, [language]);

  const formatDateTime = useCallback((value, options = {}) => {
    if (!value) return tr('N/D');
    try {
      return new Date(value).toLocaleString(locale, options);
    } catch (_) {
      return tr('N/D');
    }
  }, [locale, tr]);

  const formatTime = useCallback((value, options = { hour: '2-digit', minute: '2-digit' }) => {
    if (!value) return tr('Ahora');
    try {
      return new Date(value).toLocaleTimeString(locale, options);
    } catch (_) {
      return tr('Ahora');
    }
  }, [locale, tr]);

  const weekdayShort = language === 'en'
    ? ['S', 'M', 'T', 'W', 'T', 'F', 'S']
    : ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

  const value = useMemo(() => ({
    language,
    locale,
    setLanguage,
    toggleLanguage,
    tr,
    formatDateTime,
    formatTime,
    weekdayShort,
    isEnglish: language === 'en',
  }), [language, locale, setLanguage, toggleLanguage, tr, formatDateTime, formatTime, weekdayShort]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useI18n must be used within a LanguageProvider');
  }
  return context;
}
