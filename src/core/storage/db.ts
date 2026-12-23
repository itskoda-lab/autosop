import Dexie, { type Table } from 'dexie';
import { DEFAULT_LOCALE, type Locale, type SessionRecord, type StepRecord } from '../../types';
import { t } from '../i18n';

export class MaskStepDB extends Dexie {
  sessions!: Table<SessionRecord, string>;
  steps!: Table<StepRecord, string>;

  constructor() {
    super('maskstep_db');
    this.version(1).stores({
      sessions: 'id, updatedAt, createdAt',
      steps: 'id, sessionId, [sessionId+order], order',
    });
  }
}

export const db = new MaskStepDB();

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function createSession(params: {
  title?: string;
  description?: string;
  startUrl: string;
  locale?: Locale;
}): Promise<SessionRecord> {
  const now = Date.now();
  const locale = params.locale ?? DEFAULT_LOCALE;
  const session: SessionRecord = {
    id: generateId('ses'),
    title: params.title?.trim() || `${t(locale, 'step.untitledGuide')} ${formatShortTime(now)}`,
    description: params.description ?? '',
    createdAt: now,
    updatedAt: now,
    stepCount: 0,
    startUrl: params.startUrl,
  };
  await db.sessions.add(session);
  return session;
}

export async function listSessions(): Promise<SessionRecord[]> {
  return db.sessions.orderBy('updatedAt').reverse().toArray();
}

export async function getSession(sessionId: string): Promise<SessionRecord | undefined> {
  return db.sessions.get(sessionId);
}

export async function getSessionWithSteps(sessionId: string): Promise<{
  session: SessionRecord;
  steps: StepRecord[];
} | null> {
  const session = await db.sessions.get(sessionId);
  if (!session) return null;
  const steps = await db.steps.where('sessionId').equals(sessionId).sortBy('order');
  return { session, steps };
}

export async function addStep(
  stepData: Omit<StepRecord, 'id' | 'order'>,
): Promise<StepRecord> {
  return db.transaction('rw', db.sessions, db.steps, async () => {
    const existingCount = await db.steps.where('sessionId').equals(stepData.sessionId).count();
    const step: StepRecord = {
      ...stepData,
      id: generateId('stp'),
      order: existingCount,
    };
    await db.steps.add(step);
    await db.sessions.update(stepData.sessionId, {
      stepCount: existingCount + 1,
      updatedAt: Date.now(),
    });
    return step;
  });
}

export async function insertStepAt(
  stepData: Omit<StepRecord, 'id' | 'order'>,
  insertIndex?: number,
): Promise<StepRecord> {
  return db.transaction('rw', db.sessions, db.steps, async () => {
    const existing = await db.steps.where('sessionId').equals(stepData.sessionId).sortBy('order');
    const targetIndex =
      typeof insertIndex === 'number'
        ? Math.max(0, Math.min(existing.length, insertIndex))
        : existing.length;

    const toShift = existing.slice(targetIndex);
    await Promise.all(
      toShift.map((item, idx) => db.steps.update(item.id, { order: targetIndex + idx + 1 })),
    );

    const step: StepRecord = {
      ...stepData,
      id: generateId('stp'),
      order: targetIndex,
    };
    await db.steps.add(step);
    await db.sessions.update(stepData.sessionId, {
      stepCount: existing.length + 1,
      updatedAt: Date.now(),
    });
    return step;
  });
}

export async function updateSession(
  sessionId: string,
  patch: Partial<Pick<SessionRecord, 'title' | 'description'>>,
): Promise<void> {
  await db.sessions.update(sessionId, {
    ...patch,
    updatedAt: Date.now(),
  });
}

export async function updateStep(
  stepId: string,
  patch: Partial<
    Pick<
      StepRecord,
      'title' | 'description' | 'showClickMarker' | 'clickX' | 'clickY' | 'annotations' | 'crop'
    >
  >,
): Promise<void> {
  await db.transaction('rw', db.sessions, db.steps, async () => {
    const step = await db.steps.get(stepId);
    if (!step) return;
    await db.steps.update(stepId, patch);
    await db.sessions.update(step.sessionId, { updatedAt: Date.now() });
  });
}

export async function reorderSteps(sessionId: string, orderedStepIds: string[]): Promise<void> {
  await db.transaction('rw', db.sessions, db.steps, async () => {
    await Promise.all(
      orderedStepIds.map((id, index) => db.steps.update(id, { order: index })),
    );
    await db.sessions.update(sessionId, { updatedAt: Date.now() });
  });
}

export async function deleteStep(stepId: string): Promise<void> {
  await db.transaction('rw', db.sessions, db.steps, async () => {
    const step = await db.steps.get(stepId);
    if (!step) return;
    await db.steps.delete(stepId);
    const remaining = await db.steps.where('sessionId').equals(step.sessionId).sortBy('order');
    await Promise.all(
      remaining.map((item, idx) => db.steps.update(item.id, { order: idx })),
    );
    await db.sessions.update(step.sessionId, {
      stepCount: remaining.length,
      updatedAt: Date.now(),
    });
  });
}

export async function deleteSession(sessionId: string): Promise<void> {
  await db.transaction('rw', db.sessions, db.steps, async () => {
    await db.steps.where('sessionId').equals(sessionId).delete();
    await db.sessions.delete(sessionId);
  });
}

function formatShortTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
