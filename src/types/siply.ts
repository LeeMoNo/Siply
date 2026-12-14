export type MascotMood =
  | 'welcome'
  | 'companion'
  | 'remind'
  | 'success'
  | 'rest'
  | 'achieved';

export type RhythmMode = 'gentle' | 'standard' | 'focus';

export type ThemePreference = 'light' | 'dark' | 'system';

export type OnboardingStep = 1 | 2 | 3 | 4;

export type MainTab = 'today' | 'history' | 'settings';

export type ScreenRoute =
  | 'design-system'
  | 'onboarding-1'
  | 'onboarding-2'
  | 'onboarding-3'
  | 'onboarding-4'
  | 'today'
  | 'notification-preview'
  | 'pause-sheet'
  | 'custom-sheet'
  | 'history'
  | 'settings';

export type PauseOption = '30m' | '1h' | 'today';

export interface UserSettings {
  hasCompletedOnboarding: boolean;
  dailyGoalMl: number;
  quickPresetsMl: [number, number, number];
  remindersEnabled: boolean;
  workStart: string; // "09:00"
  workEnd: string; // "18:00"
  lunchStart: string; // "12:00"
  lunchEnd: string; // "13:00"
  workDays: number[]; // 0 = Sun, 1 = Mon ... 6 = Sat
  intervalMinutes: number; // 30 | 45 | 60 | 90
  rhythmMode: RhythmMode;
  soundEnabled: boolean;
  theme: ThemePreference;
  ignoredStreak: number;
  simulatePermissionRestricted: boolean;
}

export interface HydrationEntry {
  id: string;
  dateKey: string; // YYYY-MM-DD
  timestamp: number;
  amountMl: number;
  source: 'quick' | 'custom' | 'notification';
}

export interface ReminderRuntime {
  nextReminderAt: number | null;
  pausedUntil: number | null;
  pauseLabel: string | null;
  lastReminderFiredAt: number | null;
}

export interface SiplyPersistedState {
  settings: UserSettings;
  entries: HydrationEntry[];
  reminder: ReminderRuntime;
}

export interface InAppNotificationPayload {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  quickAmountMl: number;
}
