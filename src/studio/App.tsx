import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, ClipboardPaste, FolderOpen, ImagePlus } from 'lucide-react';
import {
  DEFAULT_DISPLAY_OPTIONS,
  type DisplayOptions,
  type SessionRecord,
  type StepRecord,
} from '../types';
import { getShortcutPrefix, t } from '../core/i18n';
import { useLocale } from '../core/i18n/useLocale';
import { readImageDimensionsFromBlob } from '../core/capture/imageUtils';
import {
  deleteSession,
  deleteStep,
  getSessionWithSteps,
  insertStepAt,
  listSessions,
  reorderSteps,
  updateSession,
  updateStep,
} from '../core/storage/db';
import { getDisplayOptions, saveDisplayOptions } from '../core/storage/settings';
import { SessionSidebar } from './components/SessionSidebar';
import { StepCard } from './components/StepCard';
import { ExportMenu } from './components/ExportMenu';
import { CanvasAnnotatorModal } from './components/CanvasAnnotatorModal';
import { SiteMemoryModal } from './components/SiteMemoryModal';

function getInitialSessionIdFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('session');
  } catch {
    return null;
  }
}

export function App() {
  const { locale, setLocale } = useLocale();
  const modKey = getShortcutPrefix();
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [activeSession, setActiveSession] = useState<SessionRecord | null>(null);
  const [steps, setSteps] = useState<StepRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [descDraft, setDescDraft] = useState('');
  const [displayOptions, setDisplayOptions] = useState<DisplayOptions>(DEFAULT_DISPLAY_OPTIONS);
  const [annotatingState, setAnnotatingState] = useState<{
    stepId: string;
    initialTool?: 'blackout' | 'marker';
  } | null>(null);
  const [siteMemoryOpen, setSiteMemoryOpen] = useState(false);

  const dragIndexRef = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const insertAfterIndexRef = useRef<number | undefined>(undefined);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t(locale, 'brand.studioDocTitle');
  }, [locale]);

  const refreshSessions = useCallback(async (preferredId?: string | null) => {
    const list = await listSessions();
    setSessions(list);
    if (list.length === 0) {
      setActiveSession(null);
      setSteps([]);
      setTitleDraft('');
      setDescDraft('');
      setLoading(false);
      return;
    }

    const targetId =
      preferredId && list.some((s) => s.id === preferredId)
        ? preferredId
        : list[0].id;
    const loaded = await getSessionWithSteps(targetId);
    if (loaded) {
      setActiveSession(loaded.session);
      setSteps(loaded.steps);
      setTitleDraft(loaded.session.title);
      setDescDraft(loaded.session.description);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void refreshSessions(getInitialSessionIdFromUrl());
    void getDisplayOptions().then((opts) => setDisplayOptions(opts));
  }, [refreshSessions]);

  function handleToggleDisplayOption(key: keyof DisplayOptions) {
    setDisplayOptions((prev) => {
      const next: DisplayOptions = { ...prev, [key]: !prev[key] };
      void saveDisplayOptions(next);
      return next;
    });
  }

  async function handleSelectSession(sessionId: string) {
    const loaded = await getSessionWithSteps(sessionId);
    if (loaded) {
      setActiveSession(loaded.session);
      setSteps(loaded.steps);
      setTitleDraft(loaded.session.title);
      setDescDraft(loaded.session.description);
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('session', sessionId);
      window.history.replaceState({}, '', nextUrl.toString());
    }
  }

  async function handleDeleteSession(sessionId: string) {
    await deleteSession(sessionId);
    const nextPreferred = activeSession?.id === sessionId ? null : activeSession?.id;
    await refreshSessions(nextPreferred);
    showToast(t(locale, 'studio.toastDeletedGuide'));
  }

  async function handleSaveSessionMeta(
    patch: Partial<Pick<SessionRecord, 'title' | 'description'>>,
  ) {
    if (!activeSession) return;
    await updateSession(activeSession.id, patch);
    const updated: SessionRecord = {
      ...activeSession,
      ...patch,
      updatedAt: Date.now(),
    };
    setActiveSession(updated);
    setSessions((prev) =>
      prev
        .map((s) => (s.id === updated.id ? updated : s))
        .sort((a, b) => b.updatedAt - a.updatedAt),
    );
  }

  async function handleUpdateStep(
    stepId: string,
    patch: Partial<
      Pick<
        StepRecord,
        'title' | 'description' | 'showClickMarker' | 'clickX' | 'clickY' | 'annotations' | 'crop'
      >
    >,
  ) {
    await updateStep(stepId, patch);
    setSteps((prev) => prev.map((s) => (s.id === stepId ? { ...s, ...patch } : s)));
  }

  async function handleDeleteStep(stepId: string) {
    if (!activeSession) return;
    await deleteStep(stepId);
    const loaded = await getSessionWithSteps(activeSession.id);
    if (loaded) {
      setActiveSession(loaded.session);
      setSteps(loaded.steps);
      setSessions((prev) =>
        prev.map((s) => (s.id === loaded.session.id ? loaded.session : s)),
      );
    }
    showToast(t(locale, 'studio.toastDeletedStep'));
  }

  async function handleMoveStep(fromIndex: number, toIndex: number) {
    if (!activeSession) return;
    if (fromIndex === toIndex || toIndex < 0 || toIndex >= steps.length) return;
    const next = [...steps];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    const reindexed = next.map((item, idx) => ({ ...item, order: idx }));
    setSteps(reindexed);
    await reorderSteps(
      activeSession.id,
      reindexed.map((item) => item.id),
    );
  }

  const insertImageBlobs = useCallback(
    async (
      items: Array<{ blob: Blob; filename?: string }>,
      insertIndex?: number,
    ) => {
      if (!activeSession || items.length === 0) return;

      let cursor =
        typeof insertIndex === 'number' ? insertIndex : steps.length;
      let lastNumber = cursor + 1;

      for (const { blob, filename } of items) {
        const dims = await readImageDimensionsFromBlob(blob);
        const title = filename
          ? t(locale, 'studio.uploadedStepTitle', { name: filename })
          : t(locale, 'studio.pastedStepTitle');
        const created = await insertStepAt(
          {
            sessionId: activeSession.id,
            title,
            description: '',
            pageUrl: '',
            pageTitle: '',
            timestamp: Date.now(),
            clickX: null,
            clickY: null,
            showClickMarker: false,
            redactionCount: 0,
            screenshotBlob: blob,
            mimeType: blob.type || 'image/png',
            width: dims.width,
            height: dims.height,
          },
          cursor,
        );
        cursor += 1;
        lastNumber = created.order + 1;
      }

      const loaded = await getSessionWithSteps(activeSession.id);
      if (loaded) {
        setActiveSession(loaded.session);
        setSteps(loaded.steps);
        setSessions((prev) =>
          prev
            .map((s) => (s.id === loaded.session.id ? loaded.session : s))
            .sort((a, b) => b.updatedAt - a.updatedAt),
        );
      }
      showToast(t(locale, 'studio.toastInsertedStep', { num: lastNumber }));
    },
    [activeSession, locale, showToast, steps.length],
  );

  // 全局监听 Ctrl+V 粘贴系统截图（仅在剪贴板包含图片时拦截，不影响普通文本粘贴）
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (!activeSession || annotatingState) return;
      const clipboardItems = e.clipboardData?.items;
      if (!clipboardItems) return;

      const imageItems: Array<{ blob: Blob }> = [];
      for (let i = 0; i < clipboardItems.length; i++) {
        const item = clipboardItems[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            imageItems.push({ blob: file });
          }
        }
      }

      if (imageItems.length > 0) {
        e.preventDefault();
        void insertImageBlobs(imageItems);
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [activeSession, annotatingState, insertImageBlobs]);

  async function handleClipboardPasteButton() {
    if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
      showToast(t(locale, 'studio.toastPasteHint', { mod: modKey }));
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      const imageBlobs: Array<{ blob: Blob }> = [];
      for (const item of items) {
        const imageType = item.types.find((type) => type.startsWith('image/'));
        if (imageType) {
          imageBlobs.push({ blob: await item.getType(imageType) });
        }
      }
      if (imageBlobs.length === 0) {
        showToast(t(locale, 'studio.toastNoClipboardImage', { mod: modKey }));
        return;
      }
      await insertImageBlobs(imageBlobs);
    } catch {
      showToast(t(locale, 'studio.toastPasteHint', { mod: modKey }));
    }
  }

  function openFilePicker(afterIndex?: number) {
    insertAfterIndexRef.current =
      typeof afterIndex === 'number' ? afterIndex + 1 : undefined;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  }

  const annotatingIndex = annotatingState
    ? steps.findIndex((s) => s.id === annotatingState.stepId)
    : -1;
  const annotatingStep = annotatingIndex >= 0 ? steps[annotatingIndex] : null;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <SessionSidebar
        sessions={sessions}
        activeSessionId={activeSession?.id ?? null}
        locale={locale}
        onChangeLocale={setLocale}
        onSelect={(id) => void handleSelectSession(id)}
        onDelete={(id) => void handleDeleteSession(id)}
        onOpenSiteMemory={() => setSiteMemoryOpen(true)}
      />

      <main className="flex-1 min-w-0 h-screen overflow-y-auto studio-scroll">
        {loading ? (
          <div className="h-full flex items-center justify-center text-sm text-slate-400">
            {t(locale, 'studio.loading')}
          </div>
        ) : !activeSession ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <FolderOpen className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-bold text-slate-800">
              {t(locale, 'studio.emptyTitle')}
            </h2>
            <p className="text-sm text-slate-500 mt-2 max-w-md leading-relaxed">
              {t(locale, 'studio.emptyDesc')}
            </p>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto px-6 py-6 pb-20 space-y-5">
            {/* 顶部导出工具条 */}
            <header className="sticky top-4 z-20 bg-white/95 backdrop-blur border border-slate-200 rounded-2xl px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span className="font-semibold text-slate-800 tabular-nums">
                  {t(locale, 'studio.totalSteps', { count: steps.length })}
                </span>
                <span className="text-slate-300">|</span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={displayOptions.showPageUrl}
                    onChange={() => handleToggleDisplayOption('showPageUrl')}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span>{t(locale, 'studio.showUrl')}</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={displayOptions.showRedactionBadge}
                    onChange={() => handleToggleDisplayOption('showRedactionBadge')}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span>{t(locale, 'studio.showRedaction')}</span>
                </label>
              </div>
              <ExportMenu
                session={activeSession}
                steps={steps}
                displayOptions={displayOptions}
                locale={locale}
                onNotify={showToast}
              />
            </header>

            {/* 手册标题与说明 */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 shadow-xs">
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={() => {
                  const trimmed = titleDraft.trim() || t(locale, 'step.untitledGuide');
                  setTitleDraft(trimmed);
                  if (trimmed !== activeSession.title) {
                    void handleSaveSessionMeta({ title: trimmed });
                  }
                }}
                placeholder={t(locale, 'studio.titlePlaceholder')}
                className="w-full text-2xl font-bold text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl px-2 py-1 -mx-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <textarea
                value={descDraft}
                rows={descDraft ? 2 : 1}
                onChange={(e) => setDescDraft(e.target.value)}
                onBlur={() => {
                  if (descDraft !== activeSession.description) {
                    void handleSaveSessionMeta({ description: descDraft });
                  }
                }}
                placeholder={t(locale, 'studio.descPlaceholder')}
                className="w-full text-sm text-slate-600 placeholder:text-slate-400 bg-slate-50/70 border border-slate-200/80 focus:border-indigo-500 focus:bg-white rounded-xl px-3 py-2 resize-y focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {displayOptions.showPageUrl && activeSession.startUrl && (
                <div className="text-[11px] text-slate-400 truncate">
                  {t(locale, 'studio.startUrl', { url: activeSession.startUrl })}
                </div>
              )}
            </section>

            {/* 步骤卡片列表 */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                if (files.length > 0) {
                  void insertImageBlobs(
                    files.map((f) => ({ blob: f, filename: f.name })),
                    insertAfterIndexRef.current,
                  );
                }
                insertAfterIndexRef.current = undefined;
              }}
            />

            {steps.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-2xl py-14 px-6 text-center space-y-4">
                <p className="text-sm text-slate-400">{t(locale, 'studio.noSteps')}</p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleClipboardPasteButton()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5 text-indigo-600" />
                    {t(locale, 'studio.pasteImageBtn', { mod: modKey })}
                  </button>
                  <button
                    type="button"
                    onClick={() => openFilePicker()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-emerald-600" />
                    {t(locale, 'studio.insertImageBtn')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {steps.map((step, index) => (
                  <StepCard
                    key={step.id}
                    step={step}
                    index={index}
                    total={steps.length}
                    displayOptions={displayOptions}
                    locale={locale}
                    isDragOver={dragOverIndex === index}
                    onUpdate={(id, patch) => void handleUpdateStep(id, patch)}
                    onOpenAnnotator={(id, initialTool) =>
                      setAnnotatingState({ stepId: id, initialTool })
                    }
                    onMarkerPlaced={(num) =>
                      showToast(t(locale, 'studio.toastMarkerPlaced', { num }))
                    }
                    onInsertBelow={(afterIdx) => openFilePicker(afterIdx)}
                    onDelete={(id) => void handleDeleteStep(id)}
                    onMove={(from, to) => void handleMoveStep(from, to)}
                    onDragStart={(i) => {
                      dragIndexRef.current = i;
                    }}
                    onDragOver={(i) => {
                      if (dragIndexRef.current !== null && dragIndexRef.current !== i) {
                        setDragOverIndex(i);
                      }
                    }}
                    onDrop={(i) => {
                      if (dragIndexRef.current !== null) {
                        void handleMoveStep(dragIndexRef.current, i);
                      }
                      dragIndexRef.current = null;
                      setDragOverIndex(null);
                    }}
                    onDragEnd={() => {
                      dragIndexRef.current = null;
                      setDragOverIndex(null);
                    }}
                  />
                ))}

                {/* 底部快捷补充截图栏（用于粘贴系统「另存为」弹窗或插入本地图片） */}
                <div className="bg-white/80 border border-dashed border-slate-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    {t(locale, 'studio.pasteTip', { mod: modKey })}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleClipboardPasteButton()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <ClipboardPaste className="w-3.5 h-3.5 text-indigo-600" />
                      {t(locale, 'studio.pasteImageBtn', { mod: modKey })}
                    </button>
                    <button
                      type="button"
                      onClick={() => openFilePicker()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-emerald-600" />
                      {t(locale, 'studio.insertImageBtn')}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Canvas 截图二次标注模态窗 */}
      {annotatingStep && (
        <CanvasAnnotatorModal
          step={annotatingStep}
          stepNumber={annotatingIndex + 1}
          locale={locale}
          initialTool={annotatingState?.initialTool}
          onClose={() => setAnnotatingState(null)}
          onSave={(patch) => {
            void handleUpdateStep(annotatingStep.id, patch);
            setAnnotatingState(null);
            showToast(t(locale, 'studio.toastSavedAnnotation'));
          }}
        />
      )}

      {/* 站点打码记忆管理模态窗 */}
      {siteMemoryOpen && (
        <SiteMemoryModal locale={locale} onClose={() => setSiteMemoryOpen(false)} />
      )}

      {/* 底部提示 Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
