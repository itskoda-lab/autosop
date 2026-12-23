import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FolderOpen,
  Globe,
  Languages,
  Pause,
  Play,
  ShieldCheck,
  Square,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_RECORDING_STATE,
  DEFAULT_REDACTION_SETTINGS,
  REDACTION_CATEGORY_ORDER,
  getSiteHostKey,
  type BlurStyle,
  type ExtensionMessage,
  type ExtensionResponse,
  type Locale,
  type RecordingState,
  type RedactionCategory,
  type RedactionSettings,
} from '../types';
import { getCategoryLabel, SUPPORTED_LOCALES, t } from '../core/i18n';
import { useLocale } from '../core/i18n/useLocale';

function sendMsg<T = unknown>(msg: ExtensionMessage): Promise<ExtensionResponse<T>> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (response: ExtensionResponse<T>) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error: chrome.runtime.lastError.message });
        return;
      }
      resolve(response ?? { ok: false, error: 'NO_RESPONSE' });
    });
  });
}

export function App() {
  const { locale, setLocale } = useLocale();
  const [state, setState] = useState<RecordingState>(DEFAULT_RECORDING_STATE);
  const [settings, setSettings] = useState<RedactionSettings>(DEFAULT_REDACTION_SETTINGS);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [siteMemoryOpen, setSiteMemoryOpen] = useState(false);
  const [currentHost, setCurrentHost] = useState('');
  const [siteSelectors, setSiteSelectors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t(locale, 'brand.popupDocTitle');
  }, [locale]);

  useEffect(() => {
    void sendMsg<{ state: RecordingState; settings: RedactionSettings }>({
      type: 'GET_RECORDING_STATE',
    }).then((res) => {
      if (res.ok && res.data) {
        setState(res.data.state);
        setSettings(res.data.settings);
      }
      setLoading(false);
    });

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const host = getSiteHostKey(tabs?.[0]?.url);
      if (!host) return;
      setCurrentHost(host);
      void sendMsg<{ selectors: string[] }>({
        type: 'GET_SITE_SELECTORS',
        host,
      }).then((res) => {
        if (res.ok && res.data?.selectors) {
          setSiteSelectors(res.data.selectors);
        }
      });
    });
  }, []);

  async function handleRemoveSiteSelector(selector: string) {
    if (!currentHost) return;
    const res = await sendMsg<{ selectors: string[] }>({
      type: 'REMOVE_SITE_SELECTOR',
      host: currentHost,
      selector,
    });
    if (res.ok && res.data?.selectors) {
      setSiteSelectors(res.data.selectors);
    }
  }

  async function handleClearSiteSelectors() {
    if (!currentHost) return;
    await sendMsg({
      type: 'CLEAR_SITE_SELECTORS',
      host: currentHost,
    });
    setSiteSelectors([]);
  }

  async function applySettings(next: RedactionSettings) {
    setSettings(next);
    const res = await sendMsg<{ settings: RedactionSettings; state: RecordingState }>({
      type: 'UPDATE_SETTINGS',
      settings: next,
    });
    if (res.ok && res.data) {
      setState(res.data.state);
    }
  }

  async function handleStart() {
    setError(null);
    setBusy(true);
    const res = await sendMsg<{ state: RecordingState }>({ type: 'START_RECORDING' });
    setBusy(false);
    if (!res.ok) {
      setError(
        res.error === 'NO_RESPONSE'
          ? t(locale, 'bg.noResponse')
          : res.error ?? t(locale, 'popup.startError'),
      );
      return;
    }
    if (res.data?.state) {
      setState(res.data.state);
    }
    window.close();
  }

  async function handlePauseToggle() {
    setBusy(true);
    const type = state.status === 'paused' ? 'RESUME_RECORDING' : 'PAUSE_RECORDING';
    const res = await sendMsg<{ state: RecordingState }>({ type });
    setBusy(false);
    if (res.ok && res.data?.state) {
      setState(res.data.state);
    }
  }

  async function handleToggleLiveRedaction() {
    const res = await sendMsg<{ state: RecordingState }>({ type: 'TOGGLE_REDACTION' });
    if (res.ok && res.data?.state) {
      setState(res.data.state);
    }
  }

  async function handleStop() {
    setBusy(true);
    await sendMsg({ type: 'STOP_RECORDING' });
    setBusy(false);
    window.close();
  }

  async function handleOpenStudio() {
    await sendMsg({ type: 'OPEN_STUDIO' });
    window.close();
  }

  function handleCategoryToggle(cat: RedactionCategory) {
    void applySettings({
      ...settings,
      categories: {
        ...settings.categories,
        [cat]: !settings.categories[cat],
      },
    });
  }

  function handleBlurStyle(blurStyle: BlurStyle) {
    void applySettings({ ...settings, blurStyle });
  }

  const enabledCategoryCount = REDACTION_CATEGORY_ORDER.filter(
    (c) => settings.categories[c],
  ).length;

  return (
    <div className="w-[412px] bg-slate-50 text-slate-900 select-none">
      {/* 顶部品牌栏 */}
      <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-sm shrink-0">
            <ShieldCheck className="w-4.5 h-4.5 text-white" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold leading-tight text-slate-900">AutoSOP</h1>
            <p className="text-[11px] text-slate-500 leading-tight mt-0.5 truncate">
              {t(locale, 'brand.subtitle')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {t(locale, 'brand.localBadge')}
          </span>
          <div
            title="Language / 语言"
            className="inline-flex items-center gap-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md pl-1.5 pr-1 py-0.5 focus-within:ring-2 focus-within:ring-indigo-500/30 transition"
          >
            <Languages className="w-3.5 h-3.5 text-slate-500 shrink-0 pointer-events-none" />
            <select
              aria-label="Language / 语言"
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
              className="text-[11px] font-medium text-slate-600 bg-transparent py-0.5 cursor-pointer focus:outline-none"
            >
              {SUPPORTED_LOCALES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-3.5">
        {loading ? (
          <div className="py-10 text-center text-xs text-slate-400">
            {t(locale, 'popup.loading')}
          </div>
        ) : state.status !== 'idle' ? (
          /* 录制中 / 已暂停视图 */
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    state.status === 'paused' ? 'bg-amber-500' : 'bg-rose-500 animate-pulse'
                  }`}
                />
                <span className="text-sm font-semibold text-slate-900">
                  {state.status === 'paused'
                    ? t(locale, 'popup.statusPaused')
                    : t(locale, 'popup.statusRecording')}
                </span>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 tabular-nums">
                {t(locale, 'popup.stepCount', { count: state.stepCount })}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handlePauseToggle()}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer disabled:opacity-50"
              >
                {state.status === 'paused' ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-emerald-600" />
                    {t(locale, 'popup.resume')}
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 text-amber-600" />
                    {t(locale, 'popup.pause')}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleToggleLiveRedaction()}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                  state.redactionEnabled
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70'
                    : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {state.redactionEnabled ? (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    {t(locale, 'popup.masksOn')}
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    {t(locale, 'popup.masksOff')}
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStop()}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              {t(locale, 'popup.stopAndEdit')}
            </button>
          </div>
        ) : (
          /* 空闲态视图 */
          <>
            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStart()}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-sm font-semibold shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-rose-300 ring-2 ring-white/40" />
              {busy ? t(locale, 'popup.starting') : t(locale, 'popup.startRecording')}
            </button>

            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {/* 自动打码总开关 */}
              <label className="flex items-center justify-between px-3.5 py-3 cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    {t(locale, 'popup.autoRedactTitle')}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {t(locale, 'popup.autoRedactDesc')}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.enabled}
                  onChange={(e) =>
                    void applySettings({ ...settings, enabled: e.target.checked })
                  }
                  className="sr-only peer"
                />
                <div className="w-9 h-5 rounded-full bg-slate-200 peer-checked:bg-indigo-600 relative transition-colors shrink-0">
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow-xs absolute top-0.5 transition-transform ${
                      settings.enabled ? 'translate-x-4.5' : 'translate-x-0.5'
                    }`}
                  />
                </div>
              </label>

              {/* 遮罩样式 */}
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-xs font-medium text-slate-700">
                  {t(locale, 'popup.maskStyle')}
                </span>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => handleBlurStyle('blur')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition ${
                      settings.blurStyle === 'blur'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {t(locale, 'popup.styleBlur')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBlurStyle('solid')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition ${
                      settings.blurStyle === 'solid'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {t(locale, 'popup.styleSolid')}
                  </button>
                </div>
              </div>

              {/* 识别类别折叠项 */}
              <div>
                <button
                  type="button"
                  onClick={() => setRulesOpen((v) => !v)}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-left hover:bg-slate-50 cursor-pointer"
                >
                  <span className="text-xs font-medium text-slate-700">
                    {t(locale, 'popup.rulesTitle')}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    {t(locale, 'popup.rulesEnabled', {
                      enabled: enabledCategoryCount,
                      total: REDACTION_CATEGORY_ORDER.length,
                    })}
                    {rulesOpen ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </span>
                </button>
                {rulesOpen && (
                  <div className="px-3.5 pb-3 pt-1 grid grid-cols-2 gap-1.5">
                    {REDACTION_CATEGORY_ORDER.map((cat) => (
                      <label
                        key={cat}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 cursor-pointer text-xs text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={settings.categories[cat]}
                          onChange={() => handleCategoryToggle(cat)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="truncate">{getCategoryLabel(locale, cat)}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* 当前站点打码记忆 */}
        {currentHost && siteSelectors.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setSiteMemoryOpen((v) => !v)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 text-left hover:bg-slate-50 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 min-w-0">
                <Globe className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="truncate">
                  {t(locale, 'popup.siteMemoryTitle', { count: siteSelectors.length })}
                </span>
              </span>
              {siteMemoryOpen ? (
                <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
            </button>
            {siteMemoryOpen && (
              <div className="px-3.5 pb-3 pt-1 border-t border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="truncate">{currentHost}</span>
                  <button
                    type="button"
                    onClick={() => void handleClearSiteSelectors()}
                    className="text-rose-600 hover:text-rose-700 font-medium cursor-pointer shrink-0"
                  >
                    {t(locale, 'popup.clearSite')}
                  </button>
                </div>
                <ul className="max-h-28 overflow-y-auto space-y-1">
                  {siteSelectors.map((sel) => (
                    <li
                      key={sel}
                      className="flex items-center justify-between gap-2 bg-slate-50 px-2 py-1 rounded-md"
                    >
                      <code
                        className="text-[10px] text-slate-600 font-mono truncate flex-1"
                        title={sel}
                      >
                        {sel}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleRemoveSiteSelector(sel)}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                        title={t(locale, 'common.remove')}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* 底部入口 */}
        <button
          type="button"
          onClick={() => void handleOpenStudio()}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer transition"
        >
          <FolderOpen className="w-4 h-4 text-indigo-600" />
          {t(locale, 'popup.openStudio')}
        </button>
      </div>
    </div>
  );
}
