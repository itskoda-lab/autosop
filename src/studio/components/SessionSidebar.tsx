import { useMemo, useState } from 'react';
import { FileText, Globe, Languages, Search, ShieldCheck, Trash2 } from 'lucide-react';
import type { Locale, SessionRecord } from '../../types';
import { SUPPORTED_LOCALES, t } from '../../core/i18n';

interface SessionSidebarProps {
  sessions: SessionRecord[];
  activeSessionId: string | null;
  locale: Locale;
  onChangeLocale: (next: Locale) => void;
  onSelect: (sessionId: string) => void;
  onDelete: (sessionId: string) => void;
  onOpenSiteMemory: () => void;
}

function formatRelativeTime(ts: number, locale: Locale): string {
  const diff = Date.now() - ts;
  if (diff < 60_000) return t(locale, 'time.justNow');
  if (diff < 3_600_000) {
    return t(locale, 'time.minutesAgo', { count: Math.floor(diff / 60_000) });
  }
  if (diff < 86_400_000) {
    return t(locale, 'time.hoursAgo', { count: Math.floor(diff / 3_600_000) });
  }
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function SessionSidebar({
  sessions,
  activeSessionId,
  locale,
  onChangeLocale,
  onSelect,
  onDelete,
  onOpenSiteMemory,
}: SessionSidebarProps) {
  const [keyword, setKeyword] = useState('');

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.startUrl.toLowerCase().includes(q),
    );
  }, [sessions, keyword]);

  return (
    <aside className="w-72 shrink-0 bg-white border-r border-slate-200 flex flex-col h-screen">
      {/* 品牌区 */}
      <div className="px-4 py-4 border-b border-slate-200 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-xs shrink-0">
          <ShieldCheck className="w-4.5 h-4.5 text-white" strokeWidth={2.2} />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-slate-900 leading-tight">
            {t(locale, 'brand.editorTitle')}
          </div>
          <div className="text-[11px] text-emerald-700 font-medium mt-0.5 truncate">
            {t(locale, 'brand.editorSubtitle')}
          </div>
        </div>
      </div>

      {/* 搜索框 */}
      <div className="p-3 border-b border-slate-100">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder={t(locale, 'sidebar.searchPlaceholder')}
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
        </div>
      </div>

      {/* 列表 */}
      <div className="flex-1 overflow-y-auto studio-scroll p-2 space-y-1">
        {filtered.length === 0 ? (
          <div className="px-3 py-10 text-center text-xs text-slate-400 leading-relaxed whitespace-pre-line">
            {sessions.length === 0
              ? t(locale, 'sidebar.emptyGuides')
              : t(locale, 'sidebar.noMatches')}
          </div>
        ) : (
          filtered.map((session) => {
            const active = session.id === activeSessionId;
            return (
              <div
                key={session.id}
                onClick={() => onSelect(session.id)}
                className={`group relative rounded-xl p-2.5 cursor-pointer transition border ${
                  active
                    ? 'bg-indigo-50/80 border-indigo-200 text-indigo-950'
                    : 'bg-transparent border-transparent hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div className="flex items-start gap-2">
                  <FileText
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      active ? 'text-indigo-600' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0 flex-1 pr-6">
                    <div className="text-xs font-semibold truncate">{session.title}</div>
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
                      <span className="tabular-nums">
                        {t(locale, 'sidebar.stepCount', { count: session.stepCount })}
                      </span>
                      <span>·</span>
                      <span>{formatRelativeTime(session.updatedAt, locale)}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  title={t(locale, 'sidebar.deleteGuideTitle')}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (
                      window.confirm(
                        t(locale, 'sidebar.deleteGuideConfirm', { title: session.title }),
                      )
                    ) {
                      onDelete(session.id);
                    }
                  }}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute right-2 top-2 p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* 底部管理与语言切换 */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/70 space-y-2">
        <button
          type="button"
          onClick={onOpenSiteMemory}
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer transition"
        >
          <Globe className="w-3.5 h-3.5 text-indigo-600" />
          {t(locale, 'sidebar.siteMemoryBtn')}
        </button>

        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
            <Languages className="w-3.5 h-3.5 text-slate-400" />
            {t(locale, 'common.language')}
          </span>
          <select
            aria-label={t(locale, 'common.language')}
            value={locale}
            onChange={(e) => onChangeLocale(e.target.value as Locale)}
            className="text-xs font-medium text-slate-700 bg-transparent cursor-pointer focus:outline-none"
          >
            {SUPPORTED_LOCALES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </aside>
  );
}
