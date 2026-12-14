import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DesignFoundationView } from './components/DesignFoundationView';
import {
  DesignPresetAction,
  DesktopCompanionRail,
} from './components/DesktopCompanionRail';
import { HistoryView } from './components/HistoryView';
import { NotificationPreview } from './components/NotificationPreview';
import { OnboardingFlow } from './components/OnboardingFlow';
import { SettingsView } from './components/SettingsView';
import { TodayHome } from './components/TodayHome';
import {
  HydrationEntry,
  InAppNotificationPayload,
  MainTab,
  MascotMood,
  OnboardingStep,
  PauseOption,
  ScreenRoute,
  SiplyPersistedState,
  UserSettings,
} from './types/siply';
import {
  clearSiplyStorage,
  computePauseUntil,
  createInitialMockState,
  DEFAULT_SETTINGS,
  formatTimeHHMM,
  generateDesignMockEntries,
  getDateKey,
  getReminderCopy,
  isWithinLunchBreak,
  isWithinWorkWindow,
  loadSiplyState,
  recalculateNextReminder,
  saveSiplyState,
} from './utils/reminderEngine';
import { playGoalAchievedSound, playWaterDropSound } from './utils/sound';

export default function App() {
  const [state, setState] = useState<SiplyPersistedState>(() =>
    loadSiplyState()
  );
  const [activeRoute, setActiveRoute] = useState<ScreenRoute>(() =>
    state.settings.hasCompletedOnboarding ? 'today' : 'onboarding-1'
  );
  const [mascotOverride, setMascotOverride] = useState<MascotMood | null>(null);
  const [transientSuccess, setTransientSuccess] = useState(false);
  const [undoState, setUndoState] = useState<{
    entry: HydrationEntry;
    prevNextReminderAt: number | null;
  } | null>(null);
  const [foregroundReminder, setForegroundReminder] =
    useState<InAppNotificationPayload | null>(null);

  const undoTimerRef = useRef<number | null>(null);
  const successTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveSiplyState(state);
  }, [state]);

  // Dual-theme support
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const effectiveDark =
    state.settings.theme === 'dark' ||
    (state.settings.theme === 'system' && systemPrefersDark);

  useEffect(() => {
    const root = document.documentElement;
    if (effectiveDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [effectiveDark]);

  const todayKey = getDateKey();
  const todayEntries = useMemo(
    () =>
      state.entries
        .filter((e) => e.dateKey === todayKey)
        .sort((a, b) => b.timestamp - a.timestamp),
    [state.entries, todayKey]
  );

  const todayTotalMl = useMemo(
    () => todayEntries.reduce((sum, e) => sum + e.amountMl, 0),
    [todayEntries]
  );

  const triggerLiveNotification = useCallback(() => {
    const now = Date.now();
    const copy = getReminderCopy(state.settings.rhythmMode);
    setForegroundReminder({
      id: `notif_${now}`,
      title: copy.title,
      body: copy.body,
      timeLabel: formatTimeHHMM(now),
      quickAmountMl: state.settings.quickPresetsMl[1] || 250,
    });

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        const n = new Notification(copy.title, {
          body: copy.body,
          tag: 'siply-hydration-reminder',
        });
        n.onclick = () => {
          window.focus();
          n.close();
        };
      } catch {
        // Ignore sandboxed Notification errors
      }
    }
  }, [state.settings.quickPresetsMl, state.settings.rhythmMode]);

  // Scheduled reminder ticker
  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now();
      setState((prev) => {
        let pausedUntil = prev.reminder.pausedUntil;
        let pauseLabel = prev.reminder.pauseLabel;
        if (pausedUntil && pausedUntil <= now) {
          pausedUntil = null;
          pauseLabel = null;
        }

        const nextAt = prev.reminder.nextReminderAt;
        if (
          prev.settings.remindersEnabled &&
          !pausedUntil &&
          nextAt &&
          now >= nextAt &&
          isWithinWorkWindow(now, prev.settings) &&
          !isWithinLunchBreak(now, prev.settings)
        ) {
          if (
            !prev.reminder.lastReminderFiredAt ||
            now - prev.reminder.lastReminderFiredAt > 60000
          ) {
            const copy = getReminderCopy(prev.settings.rhythmMode);
            setForegroundReminder({
              id: `notif_${now}`,
              title: copy.title,
              body: copy.body,
              timeLabel: formatTimeHHMM(now),
              quickAmountMl: prev.settings.quickPresetsMl[1] || 250,
            });
            const updatedSettings = {
              ...prev.settings,
              ignoredStreak: prev.settings.ignoredStreak + 1,
            };
            return {
              ...prev,
              settings: updatedSettings,
              reminder: {
                pausedUntil,
                pauseLabel,
                lastReminderFiredAt: now,
                nextReminderAt: recalculateNextReminder(
                  now,
                  updatedSettings,
                  pausedUntil
                ),
              },
            };
          }
        }

        if (pausedUntil !== prev.reminder.pausedUntil) {
          return {
            ...prev,
            reminder: {
              ...prev.reminder,
              pausedUntil,
              pauseLabel,
            },
          };
        }
        return prev;
      });
    }, 15000);

    return () => window.clearInterval(interval);
  }, []);

  const handleUpdateSettings = useCallback((partial: Partial<UserSettings>) => {
    setState((prev) => {
      const nextSettings: UserSettings = { ...prev.settings, ...partial };
      const nextReminderAt = recalculateNextReminder(
        Date.now(),
        nextSettings,
        prev.reminder.pausedUntil
      );
      return {
        ...prev,
        settings: nextSettings,
        reminder: {
          ...prev.reminder,
          nextReminderAt,
        },
      };
    });
  }, []);

  const handleLogWater = useCallback(
    (amountMl: number, source: 'quick' | 'custom' | 'notification') => {
      const now = Date.now();
      const entry: HydrationEntry = {
        id: `sip_${now}_${Math.random().toString(36).slice(2, 6)}`,
        dateKey: getDateKey(new Date(now)),
        timestamp: now,
        amountMl,
        source,
      };

      const willMeetGoal =
        todayTotalMl < state.settings.dailyGoalMl &&
        todayTotalMl + amountMl >= state.settings.dailyGoalMl;

      if (state.settings.soundEnabled) {
        if (willMeetGoal) {
          playGoalAchievedSound();
        } else {
          playWaterDropSound();
        }
      }

      setMascotOverride(null);
      setForegroundReminder(null);

      setState((prev) => {
        const prevNextReminderAt = prev.reminder.nextReminderAt;
        const resetStreakSettings = { ...prev.settings, ignoredStreak: 0 };
        const recalculated = recalculateNextReminder(
          now,
          resetStreakSettings,
          prev.reminder.pausedUntil
        );
        setUndoState({ entry, prevNextReminderAt });
        return {
          ...prev,
          settings: resetStreakSettings,
          entries: [entry, ...prev.entries],
          reminder: {
            ...prev.reminder,
            nextReminderAt: recalculated,
          },
        };
      });

      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = window.setTimeout(() => {
        setUndoState(null);
      }, 5000);

      setTransientSuccess(true);
      if (successTimerRef.current) window.clearTimeout(successTimerRef.current);
      successTimerRef.current = window.setTimeout(() => {
        setTransientSuccess(false);
      }, 2400);
    },
    [state.settings.dailyGoalMl, state.settings.soundEnabled, todayTotalMl]
  );

  const handleUndoLog = useCallback(() => {
    if (!undoState) return;
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    const { entry, prevNextReminderAt } = undoState;
    setState((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== entry.id),
      reminder: {
        ...prev.reminder,
        nextReminderAt: prevNextReminderAt,
      },
    }));
    setUndoState(null);
    setTransientSuccess(false);
  }, [undoState]);

  const handleUpdateEntry = useCallback((id: string, amountMl: number) => {
    setState((prev) => ({
      ...prev,
      entries: prev.entries.map((e) => (e.id === id ? { ...e, amountMl } : e)),
    }));
  }, []);

  const handleDeleteEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== id),
    }));
  }, []);

  const handlePauseReminders = useCallback(
    (option: PauseOption) => {
      const now = Date.now();
      const { pausedUntil, label } = computePauseUntil(
        option,
        now,
        state.settings.workStart
      );
      setForegroundReminder(null);
      setState((prev) => ({
        ...prev,
        reminder: {
          ...prev.reminder,
          pausedUntil,
          pauseLabel: label,
          nextReminderAt: recalculateNextReminder(
            now,
            prev.settings,
            pausedUntil
          ),
        },
      }));
    },
    [state.settings.workStart]
  );

  const handleResumeReminders = useCallback(() => {
    const now = Date.now();
    setState((prev) => ({
      ...prev,
      reminder: {
        ...prev.reminder,
        pausedUntil: null,
        pauseLabel: null,
        nextReminderAt: recalculateNextReminder(now, prev.settings, null),
      },
    }));
  }, []);

  const handleSnoozeFromNotif = useCallback((minutes: number) => {
    const now = Date.now();
    const snoozeUntil = now + minutes * 60 * 1000;
    setForegroundReminder(null);
    setState((prev) => ({
      ...prev,
      reminder: {
        ...prev.reminder,
        nextReminderAt: snoozeUntil,
      },
    }));
  }, []);

  const handleResetMockData = useCallback(() => {
    const fresh = createInitialMockState();
    setState(fresh);
    setMascotOverride(null);
    setUndoState(null);
    setForegroundReminder(null);
    setActiveRoute('today');
  }, []);

  const handleClearAllData = useCallback(() => {
    clearSiplyStorage();
    const now = Date.now();
    setState({
      settings: { ...DEFAULT_SETTINGS, hasCompletedOnboarding: true },
      entries: [],
      reminder: {
        nextReminderAt: recalculateNextReminder(
          now,
          { ...DEFAULT_SETTINGS, hasCompletedOnboarding: true },
          null
        ),
        pausedUntil: null,
        pauseLabel: null,
        lastReminderFiredAt: null,
      },
    });
    setUndoState(null);
    setForegroundReminder(null);
    setMascotOverride(null);
    setActiveRoute('today');
  }, []);

  // Trigger specific artboard presets from Desktop Rail (05a–05g)
  const handleTriggerDesignPreset = useCallback(
    (preset: DesignPresetAction) => {
      const now = Date.now();
      setMascotOverride(null);
      setUndoState(null);
      setForegroundReminder(null);

      if (preset === 'home-normal') {
        setState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            theme: 'light',
            simulatePermissionRestricted: false,
            dailyGoalMl: 1800,
          },
          entries: generateDesignMockEntries(),
          reminder: {
            ...prev.reminder,
            pausedUntil: null,
            pauseLabel: null,
            nextReminderAt: recalculateNextReminder(now, prev.settings, null),
          },
        }));
        setActiveRoute('today');
      } else if (preset === 'home-empty') {
        setState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            theme: 'light',
            simulatePermissionRestricted: false,
          },
          entries: prev.entries.filter((e) => e.dateKey !== todayKey),
          reminder: { ...prev.reminder, pausedUntil: null, pauseLabel: null },
        }));
        setActiveRoute('today');
      } else if (preset === 'home-achieved') {
        const mockToday: HydrationEntry[] = [
          {
            id: `ach_${now}_1`,
            dateKey: todayKey,
            timestamp: now - 3600000 * 3,
            amountMl: 650,
            source: 'quick',
          },
          {
            id: `ach_${now}_2`,
            dateKey: todayKey,
            timestamp: now - 3600000 * 2,
            amountMl: 600,
            source: 'quick',
          },
          {
            id: `ach_${now}_3`,
            dateKey: todayKey,
            timestamp: now - 1800000,
            amountMl: 600,
            source: 'quick',
          },
        ];
        setState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            theme: 'light',
            simulatePermissionRestricted: false,
            dailyGoalMl: 1800,
          },
          entries: [
            ...mockToday,
            ...prev.entries.filter((e) => e.dateKey !== todayKey),
          ],
          reminder: { ...prev.reminder, pausedUntil: null, pauseLabel: null },
        }));
        setActiveRoute('today');
      } else if (preset === 'home-paused') {
        const { pausedUntil, label } = computePauseUntil('1h', now);
        setState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            theme: 'light',
            simulatePermissionRestricted: false,
          },
          reminder: {
            ...prev.reminder,
            pausedUntil,
            pauseLabel: label,
          },
        }));
        setActiveRoute('today');
      } else if (preset === 'home-restricted') {
        setState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            theme: 'light',
            simulatePermissionRestricted: true,
          },
        }));
        setActiveRoute('today');
      } else if (preset === 'home-foreground') {
        setState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            theme: 'light',
            simulatePermissionRestricted: false,
          },
        }));
        setActiveRoute('today');
        triggerLiveNotification();
      } else if (preset === 'home-custom') {
        setActiveRoute('custom-sheet');
      } else if (preset === 'home-dark') {
        setState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            theme: 'dark',
            simulatePermissionRestricted: false,
          },
        }));
        setActiveRoute('today');
      } else if (preset === 'settings-limited') {
        setState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            theme: 'light',
            simulatePermissionRestricted: true,
          },
        }));
        setActiveRoute('settings');
      }
    },
    [todayKey, triggerLiveNotification]
  );

  // Compute automatic Mascot mood
  const nowTs = Date.now();
  const isPaused = Boolean(
    state.reminder.pausedUntil && state.reminder.pausedUntil > nowTs
  );
  const autoMood: MascotMood = useMemo(() => {
    if (foregroundReminder) return 'remind';
    if (transientSuccess) return 'success';
    if (todayTotalMl >= state.settings.dailyGoalMl) return 'achieved';
    if (
      isPaused ||
      !state.settings.remindersEnabled ||
      isWithinLunchBreak(nowTs, state.settings) ||
      !isWithinWorkWindow(nowTs, state.settings)
    ) {
      return 'rest';
    }
    return 'companion';
  }, [
    foregroundReminder,
    isPaused,
    nowTs,
    state.settings,
    todayTotalMl,
    transientSuccess,
  ]);

  const effectiveMood = mascotOverride ?? autoMood;

  const isOnboarding = activeRoute.startsWith('onboarding-');
  const onboardingStep = (
    isOnboarding ? Number(activeRoute.split('-')[1]) : 1
  ) as OnboardingStep;

  const currentTab: MainTab =
    activeRoute === 'history'
      ? 'history'
      : activeRoute === 'settings'
        ? 'settings'
        : 'today';

  const hideBottomBar =
    isOnboarding ||
    activeRoute === 'notification-preview' ||
    activeRoute === 'design-system';

  return (
    <div className="min-h-screen w-full bg-[var(--siply-bg)] text-[var(--siply-ink)] transition-colors duration-200 lg:flex lg:items-center lg:justify-center lg:px-8 lg:py-8">
      <div className="w-full lg:max-w-[820px] lg:flex lg:items-center lg:justify-center lg:gap-10">
        {/* Centered 390x844 Mobile Device Frame on Desktop / Fullscreen on Mobile */}
        <main className="relative w-full min-h-screen lg:min-h-0 lg:w-[390px] lg:h-[844px] lg:rounded-[40px] bg-[var(--siply-bg)] lg:border lg:border-[var(--siply-border)] lg:shadow-[0_24px_60px_-20px_rgba(24,59,62,0.18)] flex flex-col overflow-hidden shrink-0">
          {/* Scrollable screen canvas */}
          <div className="flex-1 overflow-y-auto siply-scroll pb-20 lg:pb-0">
            {activeRoute === 'design-system' ? (
              <DesignFoundationView onBack={() => setActiveRoute('today')} />
            ) : isOnboarding ? (
              <OnboardingFlow
                step={onboardingStep}
                settings={state.settings}
                onChangeStep={(nextStep) =>
                  setActiveRoute(`onboarding-${nextStep}` as ScreenRoute)
                }
                onUpdateSettings={handleUpdateSettings}
                onComplete={() => {
                  handleUpdateSettings({ hasCompletedOnboarding: true });
                  setActiveRoute('today');
                }}
              />
            ) : activeRoute === 'notification-preview' ? (
              <NotificationPreview
                settings={state.settings}
                onBack={() => setActiveRoute('today')}
                onQuickLogFromNotif={(ml) => handleLogWater(ml, 'notification')}
                onSnoozeFromNotif={handleSnoozeFromNotif}
                onTriggerLiveNotification={triggerLiveNotification}
              />
            ) : activeRoute === 'history' ? (
              <HistoryView
                settings={state.settings}
                entries={state.entries}
                onUpdateEntry={handleUpdateEntry}
                onDeleteEntry={handleDeleteEntry}
                onLoadDemoHistory={handleResetMockData}
              />
            ) : activeRoute === 'settings' ? (
              <SettingsView
                settings={state.settings}
                effectiveDark={effectiveDark}
                onUpdateSettings={handleUpdateSettings}
                onReplayOnboarding={() => setActiveRoute('onboarding-1')}
                onOpenNotificationPreview={() =>
                  setActiveRoute('notification-preview')
                }
                onResetMockData={handleResetMockData}
                onClearAllData={handleClearAllData}
              />
            ) : (
              <TodayHome
                settings={state.settings}
                todayTotalMl={todayTotalMl}
                reminder={state.reminder}
                mascotMood={effectiveMood}
                justLogged={transientSuccess}
                undoEntry={undoState?.entry ?? null}
                foregroundReminder={foregroundReminder}
                isPauseSheetOpen={activeRoute === 'pause-sheet'}
                isCustomSheetOpen={activeRoute === 'custom-sheet'}
                onOpenPauseSheet={() => setActiveRoute('pause-sheet')}
                onClosePauseSheet={() => setActiveRoute('today')}
                onOpenCustomSheet={() => setActiveRoute('custom-sheet')}
                onCloseCustomSheet={() => setActiveRoute('today')}
                onLogWater={(ml, src) => handleLogWater(ml, src)}
                onUndoLog={handleUndoLog}
                onPauseReminders={handlePauseReminders}
                onResumeReminders={handleResumeReminders}
                onSnoozeReminder={handleSnoozeFromNotif}
                onRequestNotificationPermission={() => {
                  // Match canvas.json n11 ("去开启" -> 09b)
                  setActiveRoute('settings');
                }}
              />
            )}
          </div>

          {/* 3-Tab Bottom Navigation matching 05 / 08 / 09 exact SVG icons */}
          {!hideBottomBar && (
            <nav
              aria-label="主导航"
              className="fixed bottom-0 left-0 right-0 z-40 lg:static h-[76px] bg-[var(--siply-bg)] border-t border-[var(--siply-border)] flex shrink-0"
            >
              <button
                type="button"
                onClick={() => setActiveRoute('today')}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[12px] transition-colors ${
                  currentTab === 'today'
                    ? 'font-semibold text-[var(--siply-brand)]'
                    : 'font-normal text-[var(--siply-muted)] hover:text-[var(--siply-ink)]'
                }`}
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z" />
                </svg>
                <span>今天</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveRoute('history')}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[12px] transition-colors ${
                  currentTab === 'history'
                    ? 'font-semibold text-[var(--siply-brand)]'
                    : 'font-normal text-[var(--siply-muted)] hover:text-[var(--siply-ink)]'
                }`}
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M5 20V11M12 20V4M19 20v-6" />
                </svg>
                <span>记录</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveRoute('settings')}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[12px] transition-colors ${
                  currentTab === 'settings'
                    ? 'font-semibold text-[var(--siply-brand)]'
                    : 'font-normal text-[var(--siply-muted)] hover:text-[var(--siply-ink)]'
                }`}
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M4 7h10m4 0h2M4 17h2m4 0h10" />
                  <circle cx="16" cy="7" r="2" />
                  <circle cx="8" cy="17" r="2" />
                </svg>
                <span>设置</span>
              </button>
            </nav>
          )}
        </main>

        {/* Desktop Companion Rail */}
        <DesktopCompanionRail
          activeRoute={activeRoute}
          effectiveDark={effectiveDark}
          rhythmMode={state.settings.rhythmMode}
          mascotOverride={mascotOverride}
          onNavigateRoute={setActiveRoute}
          onTriggerDesignPreset={handleTriggerDesignPreset}
          onSelectMascotOverride={(mood) => {
            setMascotOverride(mood);
            if (mood && activeRoute !== 'today') {
              setActiveRoute('today');
            }
          }}
          onTriggerTestNotification={() => {
            setActiveRoute('today');
            triggerLiveNotification();
          }}
          onToggleTheme={() =>
            handleUpdateSettings({ theme: effectiveDark ? 'light' : 'dark' })
          }
          onChangeRhythm={(mode) => handleUpdateSettings({ rhythmMode: mode })}
          onResetMockData={handleResetMockData}
        />
      </div>
    </div>
  );
}
