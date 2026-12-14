import {
  HydrationEntry,
  PauseOption,
  ReminderRuntime,
  RhythmMode,
  SiplyPersistedState,
  UserSettings,
} from '../types/siply';

const STORAGE_KEY = 'siply_hydration_state_v2';

export const DEFAULT_SETTINGS: UserSettings = {
  hasCompletedOnboarding: true,
  dailyGoalMl: 1800,
  quickPresetsMl: [150, 250, 350],
  remindersEnabled: true,
  workStart: '09:00',
  workEnd: '18:00',
  lunchStart: '12:00',
  lunchEnd: '13:00',
  workDays: [1, 2, 3, 4, 5],
  intervalMinutes: 60,
  rhythmMode: 'standard',
  soundEnabled: true,
  theme: 'light',
  ignoredStreak: 0,
  simulatePermissionRestricted: false,
};

export function getDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getRecentDateKeys(days: number = 7): string[] {
  const keys: string[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    keys.push(getDateKey(d));
  }
  return keys;
}

export function formatTimeHHMM(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function parseHHMMToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function setTimeOnDate(base: Date, minutesOfDay: number): number {
  const d = new Date(base);
  d.setHours(Math.floor(minutesOfDay / 60), minutesOfDay % 60, 0, 0);
  return d.getTime();
}

export function getEffectiveIntervalMinutes(settings: UserSettings): number {
  const base = settings.intervalMinutes;
  if (settings.rhythmMode === 'gentle') {
    const backoff = Math.min(settings.ignoredStreak, 3) * 15;
    return Math.round(base * 1.25) + backoff;
  }
  if (settings.rhythmMode === 'focus') {
    return Math.round(base * 1.45);
  }
  return base;
}

export function isWithinLunchBreak(ts: number, settings: UserSettings): boolean {
  const d = new Date(ts);
  const mins = d.getHours() * 60 + d.getMinutes();
  const lunchStart = parseHHMMToMinutes(settings.lunchStart);
  const lunchEnd = parseHHMMToMinutes(settings.lunchEnd);
  if (lunchEnd <= lunchStart) return false;
  return mins >= lunchStart && mins < lunchEnd;
}

export function isWithinWorkWindow(ts: number, settings: UserSettings): boolean {
  const d = new Date(ts);
  if (!settings.workDays.includes(d.getDay())) return false;
  const mins = d.getHours() * 60 + d.getMinutes();
  const workStart = parseHHMMToMinutes(settings.workStart);
  const workEnd = parseHHMMToMinutes(settings.workEnd);
  return mins >= workStart && mins < workEnd;
}

export function recalculateNextReminder(
  anchorTs: number,
  settings: UserSettings,
  pausedUntil: number | null
): number | null {
  if (!settings.remindersEnabled || settings.workDays.length === 0) {
    return null;
  }

  const effectiveInterval = getEffectiveIntervalMinutes(settings);
  const baseAnchor = pausedUntil && pausedUntil > anchorTs ? pausedUntil : anchorTs;
  let candidate = baseAnchor + effectiveInterval * 60 * 1000;

  if (pausedUntil && pausedUntil > anchorTs) {
    candidate = pausedUntil;
  }

  const workStartMins = parseHHMMToMinutes(settings.workStart);
  const workEndMins = parseHHMMToMinutes(settings.workEnd);
  const lunchStartMins = parseHHMMToMinutes(settings.lunchStart);
  const lunchEndMins = parseHHMMToMinutes(settings.lunchEnd);

  for (let dayOffset = 0; dayOffset < 8; dayOffset++) {
    const dayDate = new Date(candidate);
    if (dayOffset > 0) {
      dayDate.setDate(dayDate.getDate() + 1);
      dayDate.setHours(Math.floor(workStartMins / 60), workStartMins % 60, 0, 0);
      const morningOffset = Math.min(30, effectiveInterval);
      candidate = dayDate.getTime() + morningOffset * 60 * 1000;
    }

    const checkDate = new Date(candidate);
    if (!settings.workDays.includes(checkDate.getDay())) {
      continue;
    }

    const mins = checkDate.getHours() * 60 + checkDate.getMinutes();

    if (mins < workStartMins) {
      const morningOffset = Math.min(30, effectiveInterval);
      candidate = setTimeOnDate(checkDate, workStartMins + morningOffset);
      if (workStartMins + morningOffset >= workEndMins) continue;
      return candidate;
    }

    if (lunchEndMins > lunchStartMins && mins >= lunchStartMins && mins < lunchEndMins) {
      const afterLunchMins = lunchEndMins + 10;
      if (afterLunchMins < workEndMins) {
        return setTimeOnDate(checkDate, afterLunchMins);
      }
      continue;
    }

    if (mins >= workEndMins) {
      continue;
    }

    return candidate;
  }

  return null;
}

export function computePauseUntil(
  option: PauseOption,
  nowTs: number = Date.now(),
  workStart: string = '09:00'
): {
  pausedUntil: number;
  label: string;
  resumeHint: string;
} {
  if (option === '30m') {
    const ts = nowTs + 30 * 60 * 1000;
    return {
      pausedUntil: ts,
      label: '30 分钟',
      resumeHint: `${formatTimeHHMM(ts)} 恢复`,
    };
  }
  if (option === '1h') {
    const ts = nowTs + 60 * 60 * 1000;
    return {
      pausedUntil: ts,
      label: '1 小时',
      resumeHint: `${formatTimeHHMM(ts)} 恢复`,
    };
  }
  const endOfDay = new Date(nowTs);
  endOfDay.setHours(23, 59, 59, 999);
  return {
    pausedUntil: endOfDay.getTime(),
    label: '今天结束',
    resumeHint: `明天 ${workStart} 恢复`,
  };
}

export function getRhythmLabel(mode: RhythmMode): string {
  if (mode === 'gentle') return '温柔模式';
  if (mode === 'focus') return '专注模式';
  return '标准模式';
}

export function getRhythmDescription(mode: RhythmMode): string {
  if (mode === 'gentle') return '间隔更舒缓，连续未响应时自动放慢频率';
  if (mode === 'focus') return '减少连续打扰，优先在工作节点间隙提醒';
  return '按设定工作时段与间隔规律提醒';
}

export function getReminderCopy(mode: RhythmMode): { title: string; body: string } {
  if (mode === 'gentle') {
    return {
      title: 'Siply',
      body: '忙的时候，也记得抿一口温水呀。',
    };
  }
  if (mode === 'focus') {
    return {
      title: 'Siply',
      body: '刚好到休息节点，喝口水让大脑充个电吧。',
    };
  }
  return {
    title: 'Siply',
    body: '休息一下，喝口水吧。',
  };
}

export function formatWorkDaysSummary(days: number[]): string {
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.length === 7) return '每天';
  if (sorted.length === 5 && sorted.join(',') === '1,2,3,4,5') {
    return '周一至周五';
  }
  if (sorted.length === 0) return '暂未选择';
  const names = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return sorted.map((d) => names[d]).join('、');
}

/**
 * Generates initial fake dataset matching the Siply UI/UX design mockups:
 * - Today: 1,050 ml across 4 entries (09:20 250ml, 10:45 300ml, 13:30 250ml, 14:50 250ml)
 * - Past 6 days matching 08 饮水历史: 1500, 900, 750, 1850, 1600, 1900 ml
 */
export function generateDesignMockEntries(): HydrationEntry[] {
  const entries: HydrationEntry[] = [];
  const today = new Date();

  const dailyBlueprints: {
    daysAgo: number;
    items: { h: number; m: number; ml: number; source: HydrationEntry['source'] }[];
  }[] = [
    {
      daysAgo: 6,
      items: [
        { h: 9, m: 15, ml: 250, source: 'quick' },
        { h: 10, m: 30, ml: 250, source: 'quick' },
        { h: 11, m: 45, ml: 250, source: 'notification' },
        { h: 14, m: 10, ml: 250, source: 'quick' },
        { h: 15, m: 40, ml: 250, source: 'quick' },
        { h: 17, m: 20, ml: 250, source: 'quick' },
      ], // 1500 ml · 6次
    },
    {
      daysAgo: 5,
      items: [
        { h: 10, m: 20, ml: 250, source: 'quick' },
        { h: 13, m: 50, ml: 250, source: 'quick' },
        { h: 15, m: 30, ml: 200, source: 'custom' },
        { h: 18, m: 10, ml: 200, source: 'custom' },
      ], // 900 ml · 4次
    },
    {
      daysAgo: 4,
      items: [
        { h: 11, m: 0, ml: 250, source: 'quick' },
        { h: 14, m: 40, ml: 250, source: 'quick' },
        { h: 17, m: 30, ml: 250, source: 'quick' },
      ], // 750 ml · 3次
    },
    {
      daysAgo: 3,
      items: [
        { h: 9, m: 10, ml: 250, source: 'quick' },
        { h: 10, m: 25, ml: 350, source: 'quick' },
        { h: 11, m: 40, ml: 250, source: 'notification' },
        { h: 13, m: 25, ml: 250, source: 'quick' },
        { h: 14, m: 50, ml: 250, source: 'quick' },
        { h: 16, m: 15, ml: 250, source: 'notification' },
        { h: 17, m: 35, ml: 250, source: 'quick' },
      ], // 1850 ml · 7次 ✓
    },
    {
      daysAgo: 2,
      items: [
        { h: 9, m: 30, ml: 250, source: 'quick' },
        { h: 10, m: 50, ml: 250, source: 'quick' },
        { h: 13, m: 20, ml: 350, source: 'quick' },
        { h: 14, m: 45, ml: 250, source: 'notification' },
        { h: 16, m: 10, ml: 250, source: 'quick' },
        { h: 17, m: 40, ml: 250, source: 'quick' },
      ], // 1600 ml · 6次
    },
    {
      daysAgo: 1,
      items: [
        { h: 9, m: 5, ml: 250, source: 'quick' },
        { h: 10, m: 15, ml: 250, source: 'notification' },
        { h: 11, m: 20, ml: 250, source: 'quick' },
        { h: 13, m: 15, ml: 250, source: 'quick' },
        { h: 14, m: 30, ml: 250, source: 'notification' },
        { h: 15, m: 45, ml: 200, source: 'custom' },
        { h: 16, m: 50, ml: 250, source: 'quick' },
        { h: 17, m: 45, ml: 200, source: 'custom' },
      ], // 1900 ml · 8次 ✓
    },
    {
      daysAgo: 0,
      items: [
        { h: 9, m: 20, ml: 250, source: 'quick' },
        { h: 10, m: 45, ml: 300, source: 'custom' },
        { h: 13, m: 30, ml: 250, source: 'notification' },
        { h: 14, m: 50, ml: 250, source: 'quick' },
      ], // 1050 ml · 4次 (58%)
    },
  ];

  dailyBlueprints.forEach((bp) => {
    const d = new Date(today);
    d.setDate(today.getDate() - bp.daysAgo);
    const dateKey = getDateKey(d);

    bp.items.forEach((item, idx) => {
      const t = new Date(d);
      t.setHours(item.h, item.m, 0, 0);
      entries.push({
        id: `mock_${dateKey}_${idx}`,
        dateKey,
        timestamp: t.getTime(),
        amountMl: item.ml,
        source: item.source,
      });
    });
  });

  return entries;
}

export function createInitialMockState(): SiplyPersistedState {
  const now = Date.now();
  return {
    settings: { ...DEFAULT_SETTINGS },
    entries: generateDesignMockEntries(),
    reminder: {
      nextReminderAt: recalculateNextReminder(now, DEFAULT_SETTINGS, null),
      pausedUntil: null,
      pauseLabel: null,
      lastReminderFiredAt: null,
    },
  };
}

export function loadSiplyState(): SiplyPersistedState {
  const now = Date.now();

  if (typeof window === 'undefined') {
    return createInitialMockState();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialMockState();
    }
    const parsed = JSON.parse(raw) as Partial<SiplyPersistedState>;
    const settings: UserSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings || {}),
    };
    const entries: HydrationEntry[] = Array.isArray(parsed.entries)
      ? parsed.entries
      : generateDesignMockEntries();

    const pausedUntil =
      parsed.reminder?.pausedUntil && parsed.reminder.pausedUntil > now
        ? parsed.reminder.pausedUntil
        : null;
    const pauseLabel = pausedUntil ? parsed.reminder?.pauseLabel ?? null : null;

    let nextReminderAt = parsed.reminder?.nextReminderAt ?? null;
    if (!nextReminderAt || nextReminderAt < now) {
      nextReminderAt = recalculateNextReminder(now, settings, pausedUntil);
    }

    return {
      settings,
      entries,
      reminder: {
        nextReminderAt,
        pausedUntil,
        pauseLabel,
        lastReminderFiredAt: parsed.reminder?.lastReminderFiredAt ?? null,
      },
    };
  } catch {
    return createInitialMockState();
  }
}

export function saveSiplyState(state: SiplyPersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSiplyStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
