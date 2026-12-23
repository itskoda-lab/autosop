import {
  DEFAULT_DISPLAY_OPTIONS,
  DEFAULT_LOCALE,
  DEFAULT_RECORDING_STATE,
  DEFAULT_REDACTION_SETTINGS,
  type DisplayOptions,
  type Locale,
  type RecordingState,
  type RedactionSettings,
  type SiteBlurMemory,
} from '../../types';

const SETTINGS_KEY = 'maskstep_redaction_settings';
const RECORDING_STATE_KEY = 'maskstep_recording_state';
const DISPLAY_OPTIONS_KEY = 'maskstep_display_options';
const SITE_BLUR_MEMORY_KEY = 'maskstep_site_blur_memory';
export const LOCALE_KEY = 'autosop_locale';

export async function getRedactionSettings(): Promise<RedactionSettings> {
  const res = await chrome.storage.local.get(SETTINGS_KEY);
  const stored = res[SETTINGS_KEY] as Partial<RedactionSettings> | undefined;
  if (!stored) {
    return {
      ...DEFAULT_REDACTION_SETTINGS,
      categories: { ...DEFAULT_REDACTION_SETTINGS.categories },
    };
  }
  return {
    enabled: stored.enabled ?? DEFAULT_REDACTION_SETTINGS.enabled,
    blurStyle: stored.blurStyle === 'solid' ? 'solid' : 'blur',
    categories: {
      ...DEFAULT_REDACTION_SETTINGS.categories,
      ...(stored.categories ?? {}),
    },
  };
}

export async function saveRedactionSettings(settings: RedactionSettings): Promise<void> {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}

export async function getRecordingState(): Promise<RecordingState> {
  const res = await chrome.storage.local.get(RECORDING_STATE_KEY);
  const stored = res[RECORDING_STATE_KEY] as Partial<RecordingState> | undefined;
  if (!stored) {
    return { ...DEFAULT_RECORDING_STATE };
  }
  return {
    ...DEFAULT_RECORDING_STATE,
    ...stored,
  };
}

export async function saveRecordingState(state: RecordingState): Promise<void> {
  await chrome.storage.local.set({ [RECORDING_STATE_KEY]: state });
}

export async function resetRecordingState(): Promise<RecordingState> {
  const state = { ...DEFAULT_RECORDING_STATE };
  await saveRecordingState(state);
  return state;
}

export async function getDisplayOptions(): Promise<DisplayOptions> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const res = await chrome.storage.local.get(DISPLAY_OPTIONS_KEY);
      const stored = res[DISPLAY_OPTIONS_KEY] as Partial<DisplayOptions> | undefined;
      return {
        showPageUrl: stored?.showPageUrl ?? DEFAULT_DISPLAY_OPTIONS.showPageUrl,
        showRedactionBadge:
          stored?.showRedactionBadge ?? DEFAULT_DISPLAY_OPTIONS.showRedactionBadge,
      };
    }
    const raw = window.localStorage.getItem(DISPLAY_OPTIONS_KEY);
    if (raw) {
      const stored = JSON.parse(raw) as Partial<DisplayOptions>;
      return {
        showPageUrl: stored.showPageUrl ?? DEFAULT_DISPLAY_OPTIONS.showPageUrl,
        showRedactionBadge:
          stored.showRedactionBadge ?? DEFAULT_DISPLAY_OPTIONS.showRedactionBadge,
      };
    }
  } catch {
    // ignore storage fallback errors
  }
  return { ...DEFAULT_DISPLAY_OPTIONS };
}

export async function saveDisplayOptions(options: DisplayOptions): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      await chrome.storage.local.set({ [DISPLAY_OPTIONS_KEY]: options });
      return;
    }
    window.localStorage.setItem(DISPLAY_OPTIONS_KEY, JSON.stringify(options));
  } catch {
    // ignore storage fallback errors
  }
}

export async function getAllSiteBlurMemory(): Promise<SiteBlurMemory> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const res = await chrome.storage.local.get(SITE_BLUR_MEMORY_KEY);
      const stored = res[SITE_BLUR_MEMORY_KEY] as SiteBlurMemory | undefined;
      return stored && typeof stored === 'object' ? stored : {};
    }
    const raw = window.localStorage.getItem(SITE_BLUR_MEMORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SiteBlurMemory;
      return parsed && typeof parsed === 'object' ? parsed : {};
    }
  } catch {
    // ignore storage fallback errors
  }
  return {};
}

async function saveAllSiteBlurMemory(memory: SiteBlurMemory): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      await chrome.storage.local.set({ [SITE_BLUR_MEMORY_KEY]: memory });
      return;
    }
    window.localStorage.setItem(SITE_BLUR_MEMORY_KEY, JSON.stringify(memory));
  } catch {
    // ignore storage fallback errors
  }
}

export async function getSiteSelectors(host: string): Promise<string[]> {
  if (!host) return [];
  const memory = await getAllSiteBlurMemory();
  return Array.isArray(memory[host]) ? memory[host] : [];
}

export async function addSiteSelector(host: string, selector: string): Promise<string[]> {
  const cleaned = selector.trim();
  if (!host || !cleaned) return getSiteSelectors(host);
  const memory = await getAllSiteBlurMemory();
  const existing = Array.isArray(memory[host]) ? memory[host] : [];
  if (!existing.includes(cleaned)) {
    memory[host] = [...existing, cleaned];
    await saveAllSiteBlurMemory(memory);
  }
  return memory[host];
}

export async function removeSiteSelector(host: string, selector: string): Promise<string[]> {
  if (!host) return [];
  const memory = await getAllSiteBlurMemory();
  const existing = Array.isArray(memory[host]) ? memory[host] : [];
  const next = existing.filter((s) => s !== selector);
  if (next.length === 0) {
    delete memory[host];
  } else {
    memory[host] = next;
  }
  await saveAllSiteBlurMemory(memory);
  return next;
}

export async function clearSiteSelectors(host: string): Promise<void> {
  if (!host) return;
  const memory = await getAllSiteBlurMemory();
  if (host in memory) {
    delete memory[host];
    await saveAllSiteBlurMemory(memory);
  }
}

export function normalizeLocale(raw: unknown): Locale {
  return raw === 'en' ? 'en' : DEFAULT_LOCALE;
}

export function detectSystemLocale(): Locale {
  try {
    const uiLang =
      (typeof chrome !== 'undefined' && chrome.i18n?.getUILanguage?.()) ||
      (typeof navigator !== 'undefined' ? navigator.language : '');
    if (!uiLang) return DEFAULT_LOCALE;
    return uiLang.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
  } catch {
    return DEFAULT_LOCALE;
  }
}

export async function getLocale(): Promise<Locale> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const res = await chrome.storage.local.get(LOCALE_KEY);
      const raw = res[LOCALE_KEY];
      if (raw === 'zh-CN' || raw === 'en') return raw;
      return detectSystemLocale();
    }
    const raw = window.localStorage.getItem(LOCALE_KEY);
    if (raw === 'zh-CN' || raw === 'en') return raw;
    return detectSystemLocale();
  } catch {
    return detectSystemLocale();
  }
}

export async function saveLocale(locale: Locale): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      await chrome.storage.local.set({ [LOCALE_KEY]: locale });
      return;
    }
    window.localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // ignore storage fallback errors
  }
}
