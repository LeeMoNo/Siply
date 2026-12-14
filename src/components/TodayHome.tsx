import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import {
  HydrationEntry,
  InAppNotificationPayload,
  MascotMood,
  PauseOption,
  ReminderRuntime,
  UserSettings,
} from '../types/siply';
import {
  formatTimeHHMM,
  getRhythmLabel,
  isWithinLunchBreak,
} from '../utils/reminderEngine';
import { WaterVessel } from './WaterVessel';

interface TodayHomeProps {
  settings: UserSettings;
  todayTotalMl: number;
  reminder: ReminderRuntime;
  mascotMood: MascotMood;
  justLogged: boolean;
  undoEntry: HydrationEntry | null;
  foregroundReminder: InAppNotificationPayload | null;
  isPauseSheetOpen: boolean;
  isCustomSheetOpen: boolean;
  onOpenPauseSheet: () => void;
  onClosePauseSheet: () => void;
  onOpenCustomSheet: () => void;
  onCloseCustomSheet: () => void;
  onLogWater: (amountMl: number, source: 'quick' | 'custom' | 'notification') => void;
  onUndoLog: () => void;
  onPauseReminders: (option: PauseOption) => void;
  onResumeReminders: () => void;
  onSnoozeReminder: (minutes: number) => void;
  onRequestNotificationPermission: () => void;
}

export function TodayHome({
  settings,
  todayTotalMl,
  reminder,
  mascotMood,
  justLogged,
  undoEntry,
  foregroundReminder,
  isPauseSheetOpen,
  isCustomSheetOpen,
  onOpenPauseSheet,
  onClosePauseSheet,
  onOpenCustomSheet,
  onCloseCustomSheet,
  onLogWater,
  onUndoLog,
  onPauseReminders,
  onResumeReminders,
  onSnoozeReminder,
  onRequestNotificationPermission,
}: TodayHomeProps) {
  const [customMlInput, setCustomMlInput] = useState<string>('200');
  const [selectedPauseOption, setSelectedPauseOption] =
    useState<PauseOption>('1h');

  const now = Date.now();
  const isPaused = Boolean(reminder.pausedUntil && reminder.pausedUntil > now);
  const inLunch = isWithinLunchBreak(now, settings);

  // Greeting & date label matching "12月10日 星期四 · 下午好"
  const todayObj = new Date(now);
  const weekNames = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  const hour = todayObj.getHours();
  const period =
    hour < 11 ? '上午好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好';
  const dateGreeting = `${todayObj.getMonth() + 1}月${todayObj.getDate()}日 ${
    weekNames[todayObj.getDay()]
  } · ${period}`;

  const safeGoal = Math.max(settings.dailyGoalMl, 100);
  const pct = Math.round((todayTotalMl / safeGoal) * 100);
  const remainingMl = Math.max(safeGoal - todayTotalMl, 0);
  const isEmpty = todayTotalMl === 0;
  const isGoalMet = todayTotalMl >= safeGoal;

  const parsedCustomMl = Math.min(
    Math.max(parseInt(customMlInput || '200', 10) || 200, 1),
    2000
  );

  const handleConfirmCustom = () => {
    onLogWater(parsedCustomMl, 'custom');
    onCloseCustomSheet();
  };

  const nextTimeStr = reminder.nextReminderAt
    ? formatTimeHHMM(reminder.nextReminderAt)
    : '明日 ' + settings.workStart;

  const pauseResumeStr = reminder.pausedUntil
    ? reminder.pauseLabel === '今天结束'
      ? `明天 ${settings.workStart} 恢复`
      : `${formatTimeHHMM(reminder.pausedUntil)} 恢复`
    : '';

  return (
    <div className="relative flex flex-col justify-between min-h-[744px] h-full px-6 pt-[52px] pb-5 bg-[var(--siply-bg)]">
      {/* Top date + big ml summary matching 05 今日首页 */}
      <div>
        <p className="text-[14px] leading-[1.6] text-[var(--siply-muted)]">
          {dateGreeting}
        </p>
        <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
          <span className="font-display text-[32px] leading-[38px] font-bold text-[var(--siply-ink)]">
            {todayTotalMl.toLocaleString()} ml
          </span>
          <span className="text-[16px] font-normal text-[var(--siply-muted)]">
            / {safeGoal.toLocaleString()} ml · {pct}%
          </span>
        </div>
      </div>

      {/* Center focal anchor: Tapered glass cup + mascot */}
      <div className="my-2 flex flex-col items-center">
        <WaterVessel
          intakeMl={todayTotalMl}
          goalMl={safeGoal}
          mood={mascotMood}
          justLogged={justLogged}
        />

        <p className="mt-2 text-[16px] leading-[1.6] text-center text-[var(--siply-ink)]">
          {isEmpty ? (
            '先从一小杯开始吧。'
          ) : isGoalMet ? (
            '今天的计划完成啦'
          ) : (
            <>
              距离今日计划还差{' '}
              <strong className="font-bold tabular-nums">
                {remainingMl.toLocaleString()} ml
              </strong>
            </>
          )}
        </p>
      </div>

      {/* 4 Circular 68x68px Quick Log Buttons */}
      <div className="flex items-center justify-between gap-2 pt-1">
        {settings.quickPresetsMl.map((ml) => (
          <button
            key={ml}
            type="button"
            onClick={() => onLogWater(ml, 'quick')}
            aria-label={`记录 ${ml}`}
            className="w-[68px] h-[68px] rounded-full border border-[var(--siply-border)] bg-[var(--siply-surface)] hover:bg-[var(--siply-mint)] text-[var(--siply-ink)] text-[16px] font-semibold tabular-nums transition-all active:scale-[0.95] shrink-0"
          >
            {ml}
          </button>
        ))}

        <button
          type="button"
          onClick={onOpenCustomSheet}
          aria-label="记录 自定义"
          className="w-[68px] h-[68px] rounded-full border border-[var(--siply-border)] bg-[var(--siply-surface)] hover:bg-[var(--siply-mint)] text-[var(--siply-ink)] text-[14px] font-semibold transition-all active:scale-[0.95] shrink-0 whitespace-nowrap"
        >
          自定义
        </button>
      </div>

      {/* Bottom Status Card: 05 Normal | 05c Paused | 05d Restricted | 05e Foreground Reminder */}
      <div className="pt-4">
        {foregroundReminder ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-[20px] bg-[var(--siply-mint)] px-4 py-3 space-y-2.5"
          >
            <p className="text-[16px] leading-[1.5] text-[var(--siply-ink)]">
              {foregroundReminder.body}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onLogWater(foregroundReminder.quickAmountMl, 'notification')
                }
                className="flex-1 h-12 rounded-full bg-[var(--siply-brand)] text-[var(--siply-on-brand)] text-[15px] font-bold transition-transform active:scale-[0.98]"
              >
                记录 {foregroundReminder.quickAmountMl} ml
              </button>
              <button
                type="button"
                onClick={() => onSnoozeReminder(15)}
                className="flex-1 h-12 rounded-full bg-[var(--siply-mint)] border border-[var(--siply-brand)] text-[var(--siply-brand)] text-[15px] font-bold transition-transform active:scale-[0.98]"
              >
                稍后 15 分钟
              </button>
            </div>
          </motion.div>
        ) : settings.simulatePermissionRestricted ? (
          <div className="min-h-[64px] pl-5 pr-2 py-2 rounded-[32px] border border-[var(--siply-warn)] flex items-center justify-between gap-2 text-[14px]">
            <div className="leading-snug">
              <div className="font-medium text-[var(--siply-ink)]">
                通知未开启
              </div>
              <div className="text-xs text-[var(--siply-muted)]">
                手动记录不受影响
              </div>
            </div>
            <button
              type="button"
              onClick={onRequestNotificationPermission}
              className="h-12 px-4 rounded-full bg-[var(--siply-mint)] text-[var(--siply-brand)] text-[15px] font-bold whitespace-nowrap shrink-0"
            >
              去开启
            </button>
          </div>
        ) : isPaused ? (
          <div className="min-h-[64px] pl-5 pr-2 py-2 rounded-[32px] border border-[var(--siply-brand)] flex items-center justify-between gap-2 text-[14px]">
            <div className="leading-snug">
              <div className="text-[var(--siply-ink)]">提醒已暂停</div>
              <div className="font-bold tabular-nums text-[var(--siply-ink)]">
                {pauseResumeStr}
              </div>
            </div>
            <button
              type="button"
              onClick={onResumeReminders}
              className="h-12 px-4 rounded-full bg-[var(--siply-brand)] text-[var(--siply-on-brand)] text-[15px] font-bold whitespace-nowrap shrink-0"
            >
              恢复提醒
            </button>
          </div>
        ) : (
          <div className="min-h-[64px] pl-5 pr-2 py-2 rounded-[32px] border border-[var(--siply-border)] flex items-center justify-between gap-2 text-[14px]">
            <span className="truncate">
              {!settings.remindersEnabled ? (
                '提醒已关闭'
              ) : inLunch ? (
                <>
                  午休免打扰 · <b>{settings.lunchEnd} 后</b>
                </>
              ) : (
                <>
                  下次提醒 <b className="tabular-nums">{nextTimeStr}</b>
                  <span className="text-xs text-[var(--siply-muted)] ml-1.5">
                    · {getRhythmLabel(settings.rhythmMode)}
                  </span>
                </>
              )}
            </span>
            <button
              type="button"
              onClick={onOpenPauseSheet}
              className="h-12 px-4 rounded-full bg-[var(--siply-mint)] text-[var(--siply-brand)] text-[15px] font-bold whitespace-nowrap shrink-0 transition-transform active:scale-[0.97]"
            >
              暂停
            </button>
          </div>
        )}
      </div>

      {/* Undo Snackbar matching 05 今日首页 */}
      <AnimatePresence>
        {undoEntry && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-[84px] left-4 right-4 z-30 lg:absolute lg:bottom-[10px] lg:left-6 lg:right-6 h-[56px] rounded-[28px] bg-[var(--siply-ink)] text-[var(--siply-bg)] flex items-center justify-between pl-5 pr-2 text-[14px] shadow-lg"
          >
            <span>记下啦，慢慢来就好。</span>
            <button
              type="button"
              onClick={onUndoLog}
              className="h-12 px-3 text-[15px] font-semibold underline underline-offset-4 text-[var(--siply-bg)] whitespace-nowrap"
            >
              撤销
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 05f 自定义容量 Bottom Sheet */}
      <AnimatePresence>
        {isCustomSheetOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0A1E21]/50 flex items-end justify-center lg:absolute"
            onClick={onCloseCustomSheet}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-[28px] bg-[var(--siply-surface)] p-6 pb-8 flex flex-col gap-3"
            >
              <h2 className="text-[24px] leading-[1.35] font-semibold text-[var(--siply-ink)]">
                自定义容量
              </h2>
              <label
                htmlFor="siply-custom-ml"
                className="text-[14px] text-[var(--siply-muted)]"
              >
                本次喝了多少（1–2000 ml）
              </label>
              <div className="flex items-center border border-[var(--siply-border)] rounded-[14px] px-4">
                <input
                  id="siply-custom-ml"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={2000}
                  value={customMlInput}
                  onChange={(e) => setCustomMlInput(e.target.value)}
                  className="flex-1 h-[56px] bg-transparent text-[24px] font-medium tabular-nums text-[var(--siply-ink)] focus:outline-none"
                />
                <span className="text-base text-[var(--siply-muted)]">ml</span>
              </div>

              <div className="pt-1 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleConfirmCustom}
                  className="w-full h-[54px] rounded-full bg-[var(--siply-brand)] text-[var(--siply-on-brand)] text-[16px] font-bold transition-transform active:scale-[0.98]"
                >
                  记录 {parsedCustomMl} ml
                </button>
                <button
                  type="button"
                  onClick={onCloseCustomSheet}
                  className="w-full h-[54px] rounded-full bg-[var(--siply-mint)] text-[var(--siply-brand)] text-[16px] font-bold transition-transform active:scale-[0.98]"
                >
                  取消
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 07 暂停提醒 Bottom Sheet */}
      <AnimatePresence>
        {isPauseSheetOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0A1E21]/50 flex items-end justify-center lg:absolute"
            onClick={onClosePauseSheet}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-[28px] bg-[var(--siply-surface)] p-6 pb-8 flex flex-col gap-3"
            >
              <h2 className="text-[24px] leading-[1.35] font-semibold text-[var(--siply-ink)]">
                好的，先安静一会儿
              </h2>
              <p className="text-[14px] leading-[1.6] text-[var(--siply-muted)]">
                暂停期间不发提醒，手动记录照常。
              </p>

              <div className="divide-y divide-[var(--siply-border)] border-b border-[var(--siply-border)]">
                {(
                  [
                    {
                      id: '30m',
                      label: '30 分钟',
                      hint: `到 ${formatTimeHHMM(now + 30 * 60 * 1000)}`,
                    },
                    {
                      id: '1h',
                      label: '1 小时',
                      hint: `到 ${formatTimeHHMM(now + 60 * 60 * 1000)}`,
                    },
                    {
                      id: 'today',
                      label: '暂停至今天结束',
                      hint: `明天 ${settings.workStart} 恢复`,
                    },
                  ] as { id: PauseOption; label: string; hint: string }[]
                ).map((opt) => {
                  const active = selectedPauseOption === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedPauseOption(opt.id)}
                      className="w-full min-h-[56px] flex items-center justify-between text-[15px] text-left"
                    >
                      <span
                        className={
                          active
                            ? 'font-bold text-[var(--siply-ink)]'
                            : 'text-[var(--siply-ink)]'
                        }
                      >
                        {opt.label}
                      </span>
                      <span className="text-[var(--siply-muted)] tabular-nums inline-flex items-center gap-2">
                        <span>{opt.hint}</span>
                        <span className="text-[var(--siply-brand)]">
                          {active ? '●' : '○'}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onPauseReminders(selectedPauseOption);
                    onClosePauseSheet();
                  }}
                  className="w-full h-[54px] rounded-full bg-[var(--siply-brand)] text-[var(--siply-on-brand)] text-[16px] font-bold transition-transform active:scale-[0.98]"
                >
                  确认暂停
                </button>
                <button
                  type="button"
                  onClick={onClosePauseSheet}
                  className="w-full h-[54px] rounded-full bg-[var(--siply-mint)] text-[var(--siply-brand)] text-[16px] font-bold transition-transform active:scale-[0.98]"
                >
                  取消
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
