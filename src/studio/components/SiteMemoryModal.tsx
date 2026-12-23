import { useEffect, useState } from 'react';
import { Globe, ShieldCheck, Trash2, X } from 'lucide-react';
import type { Locale, SiteBlurMemory } from '../../types';
import { t } from '../../core/i18n';
import {
  clearSiteSelectors,
  getAllSiteBlurMemory,
  removeSiteSelector,
} from '../../core/storage/settings';

interface SiteMemoryModalProps {
  locale: Locale;
  onClose: () => void;
}

export function SiteMemoryModal({ locale, onClose }: SiteMemoryModalProps) {
  const [memory, setMemory] = useState<SiteBlurMemory>({});
  const [loading, setLoading] = useState(true);

  async function reload() {
    const data = await getAllSiteBlurMemory();
    setMemory(data);
    setLoading(false);
  }

  useEffect(() => {
    void reload();
  }, []);

  async function handleRemoveSelector(host: string, selector: string) {
    await removeSiteSelector(host, selector);
    await reload();
  }

  async function handleClearHost(host: string) {
    if (!window.confirm(t(locale, 'siteMemory.clearHostConfirm', { host }))) return;
    await clearSiteSelectors(host);
    await reload();
  }

  const hosts = Object.keys(memory).filter((h) => Array.isArray(memory[h]) && memory[h].length > 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <ShieldCheck className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {t(locale, 'siteMemory.title')}
              </h2>
              <p className="text-[11px] text-slate-500">
                {t(locale, 'siteMemory.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-5 space-y-4">
          {loading ? (
            <div className="py-10 text-center text-xs text-slate-400">
              {t(locale, 'siteMemory.loading')}
            </div>
          ) : hosts.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 leading-relaxed">
              {t(locale, 'siteMemory.emptyLine1')}
              <br />
              {t(locale, 'siteMemory.emptyLine2')}
            </div>
          ) : (
            hosts.map((host) => (
              <div
                key={host}
                className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/40"
              >
                <div className="px-3.5 py-2.5 bg-slate-100/80 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Globe className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="text-xs font-semibold text-slate-800 truncate">{host}</span>
                    <span className="text-[11px] text-slate-500 shrink-0">
                      {t(locale, 'siteMemory.count', { count: memory[host].length })}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleClearHost(host)}
                    className="text-[11px] text-rose-600 hover:text-rose-700 font-medium cursor-pointer shrink-0"
                  >
                    {t(locale, 'siteMemory.clearHost')}
                  </button>
                </div>
                <ul className="divide-y divide-slate-200/70">
                  {memory[host].map((sel) => (
                    <li
                      key={sel}
                      className="px-3.5 py-2 flex items-center justify-between gap-2 bg-white"
                    >
                      <code
                        className="text-[11px] text-slate-700 font-mono truncate flex-1"
                        title={sel}
                      >
                        {sel}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleRemoveSelector(host, sel)}
                        title={t(locale, 'siteMemory.removeRuleTitle')}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer"
          >
            {t(locale, 'common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
