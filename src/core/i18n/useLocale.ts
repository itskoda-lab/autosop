import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_LOCALE, type Locale } from '../../types';
import {
  getLocale,
  LOCALE_KEY,
  normalizeLocale,
  saveLocale,
} from '../storage/settings';

export function useLocale(): {
  locale: Locale;
  setLocale: (next: Locale) => void;
} {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    void getLocale().then((stored) => {
      setLocaleState(stored);
    });

    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
      const listener = (
        changes: { [key: string]: chrome.storage.StorageChange },
        areaName: string,
      ) => {
        if (areaName === 'local' && LOCALE_KEY in changes) {
          setLocaleState(normalizeLocale(changes[LOCALE_KEY].newValue));
        }
      };
      chrome.storage.onChanged.addListener(listener);
      return () => chrome.storage.onChanged.removeListener(listener);
    }
    return undefined;
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    void saveLocale(next);
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
        chrome.runtime.sendMessage({ type: 'UPDATE_LOCALE', locale: next }, () => {
          void chrome.runtime.lastError;
        });
      }
    } catch {
      // ignore outside extension runtime
    }
  }, []);

  return { locale, setLocale };
}
