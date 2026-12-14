import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { RhythmMode, UserSettings } from '../types/siply';
import {
  formatWorkDaysSummary,
  getRhythmLabel,
} from '../utils/reminderEngine';
import { playWaterDropSound } from '../utils/sound';

interface SettingsViewProps {
  settings: UserSettings;
  effectiveDark: boolean;
  onUpdateSettings: (partial: Partial<UserSettings>) => void;
  onReplayOnboarding: () => void;
  onOpenNotificationPreview: () => void;
  onResetMockData: () => void;
  onClearAllData: () => void;
}

const WEEKDAYS: { day: number; short: string }[] = [
  { day: 1, short: '一' },
  { day: 2, short: '二' },
  { day: 3, short: '三' },
  { day: 4, short: '四' },
  { day: 5, short: '五' },
  { day: 6, short: '六' },
  { day: 0, short: '日' },
];

type ExpandedEditor =
  | null
  | 'goal'
  | 'presets'
  | 'workdays'
  | 'workhours'
  | 'interval'
  | 'lunch'
  | 'rhythm'
  | 'privacy'
  | 'clear';

export function SettingsView({
  settings,
  effectiveDark,
  onUpdateSettings,
  onReplayOnboarding,
  onOpenNotificationPreview,
  onResetMockData,
  onClearAllData,
}: SettingsViewProps) {
  const [expanded, setExpanded] = useState<ExpandedEditor>(null);
  const [notifText, setNotifText] = useState<string>(() => {
    if (settings.simulatePermissionRestricted) return '未开启';
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return '应用内提醒';
    }
    if (Notification.permission === 'granted') return '已授权';
    if (Notification.permission === 'denied') return '未开启';
    return '已授权';
  });

  const toggleSection = (key: ExpandedEditor) => {
    setExpanded((prev) => (prev === key ? null : key));
  };

  const handleToggleDay = (day: number) => {
    const exists = settings.workDays.includes(day);
    const next = exists
      ? settings.workDays.filter((d) => d !== day)
      : [...settings.workDays, day];
    onUpdateSettings({ workDays: next });
  };

  const handleRequestPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const res = await Notification.requestPermission();
        if (res === 'granted') {
          onUpdateSettings({ simulatePermissionRestricted: false });
          setNotifText('已授权');
          return;
        }
      } catch {
        // Fallback: clear simulated restriction so user can test
      }
    }
    onUpdateSettings({ simulatePermissionRestricted: false });
    setNotifText('已授权');
  };

  const handlePresetChange = (idx: 0 | 1 | 2, val: number) => {
    const clamped = Math.min(Math.max(val || 50, 50), 1500);
    const next: [number, number, number] = [...settings.quickPresetsMl] as [
      number,
      number,
      number,
    ];
    next[idx] = clamped;
    onUpdateSettings({ quickPresetsMl: next });
  };

  return (
    <div className="flex flex-col px-6 pt-[52px] pb-8 space-y-2 bg-[var(--siply-bg)]">
      <h1 className="text-[24px] leading-[1.35] font-semibold text-[var(--siply-ink)]">
        设置
      </h1>

      {/* 09b 权限受限 Warning Card */}
      {settings.simulatePermissionRestricted && (
        <div className="mt-3 rounded-[20px] border border-[var(--siply-warn)] p-4 flex flex-col gap-2">
          <p className="text-[16px] font-semibold text-[var(--siply-ink)]">
            通知权限受限
          </p>
          <p className="text-[14px] text-[var(--siply-muted)]">
            提醒暂时无法送达，手动记录照常。
          </p>
          <button
            type="button"
            onClick={handleRequestPermission}
            className="h-12 rounded-full bg-[var(--siply-mint)] border border-[var(--siply-brand)] text-[var(--siply-brand)] text-[15px] font-bold transition-transform active:scale-[0.98]"
          >
            打开系统设置
          </button>
        </div>
      )}

      {/* Group 1: 饮水计划 */}
      <div className="text-[13px] font-bold text-[var(--siply-brand)] pt-4">
        饮水计划
      </div>
      <div className="divide-y divide-[var(--siply-border)] border-b border-[var(--siply-border)]">
        <div>
          <button
            type="button"
            onClick={() => toggleSection('goal')}
            className="w-full min-h-[56px] flex items-center justify-between text-[15px]"
          >
            <span>每日目标</span>
            <span className="inline-flex items-center gap-1 tabular-nums text-[var(--siply-muted)]">
              <span>{settings.dailyGoalMl.toLocaleString()} ml</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
          {expanded === 'goal' && (
            <div className="pb-4 flex items-center gap-2">
              {[1500, 1800, 2000, 2200].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => onUpdateSettings({ dailyGoalMl: v })}
                  className={`flex-1 h-10 rounded-full text-xs font-bold tabular-nums border ${
                    settings.dailyGoalMl === v
                      ? 'bg-[var(--siply-brand)] border-[var(--siply-brand)] text-[var(--siply-on-brand)]'
                      : 'border-[var(--siply-border)] text-[var(--siply-ink)]'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <button
            type="button"
            onClick={() => toggleSection('presets')}
            className="w-full min-h-[56px] flex items-center justify-between text-[15px]"
          >
            <span>快捷杯量</span>
            <span className="inline-flex items-center gap-1 tabular-nums text-[var(--siply-muted)]">
              <span>{settings.quickPresetsMl.join(' / ')}</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
          {expanded === 'presets' && (
            <div className="pb-4 grid grid-cols-3 gap-2">
              {([0, 1, 2] as const).map((idx) => (
                <input
                  key={idx}
                  type="number"
                  min={50}
                  max={1500}
                  step={25}
                  value={settings.quickPresetsMl[idx]}
                  onChange={(e) =>
                    handlePresetChange(idx, parseInt(e.target.value, 10))
                  }
                  className="h-10 rounded-xl bg-[var(--siply-surface)] border border-[var(--siply-border)] text-center text-xs font-semibold tabular-nums text-[var(--siply-ink)]"
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Group 2: 提醒计划 */}
      <div className="text-[13px] font-bold text-[var(--siply-brand)] pt-4">
        提醒计划
      </div>
      <div className="divide-y divide-[var(--siply-border)] border-b border-[var(--siply-border)]">
        <div className="min-h-[56px] flex items-center justify-between text-[15px]">
          <span>开启提醒</span>
          <button
            type="button"
            role="switch"
            aria-checked={settings.remindersEnabled}
            aria-label="开启提醒"
            onClick={() =>
              onUpdateSettings({ remindersEnabled: !settings.remindersEnabled })
            }
            className={`relative w-[51px] h-[31px] rounded-full transition-colors ${
              settings.remindersEnabled
                ? 'bg-[var(--siply-brand)]'
                : 'bg-[var(--siply-border)]'
            }`}
          >
            <span
              className={`absolute top-[3px] w-[25px] h-[25px] rounded-full bg-white transition-transform ${
                settings.remindersEnabled ? 'right-[3px]' : 'left-[3px]'
              }`}
            />
          </button>
        </div>

        <div>
          <button
            type="button"
            onClick={() => toggleSection('workdays')}
            className="w-full min-h-[56px] flex items-center justify-between text-[15px]"
          >
            <span>工作日</span>
            <span className="inline-flex items-center gap-1 text-[var(--siply-muted)]">
              <span>{formatWorkDaysSummary(settings.workDays)}</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
          {expanded === 'workdays' && (
            <div className="pb-4 grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map((w) => {
                const active = settings.workDays.includes(w.day);
                return (
                  <button
                    key={w.day}
                    type="button"
                    onClick={() => handleToggleDay(w.day)}
                    className={`h-10 rounded-full text-xs font-bold border ${
                      active
                        ? 'bg-[var(--siply-brand)] border-[var(--siply-brand)] text-[var(--siply-on-brand)]'
                        : 'border-[var(--siply-border)] text-[var(--siply-ink)]'
                    }`}
                  >
                    {w.short}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <button
            type="button"
            onClick={() => toggleSection('workhours')}
            className="w-full min-h-[56px] flex items-center justify-between text-[15px]"
          >
            <span>工作时间</span>
            <span className="inline-flex items-center gap-1 tabular-nums text-[var(--siply-muted)]">
              <span>
                {settings.workStart} – {settings.workEnd}
              </span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
          {expanded === 'workhours' && (
            <div className="pb-4 flex items-center justify-end gap-2">
              <input
                type="time"
                value={settings.workStart}
                onChange={(e) =>
                  onUpdateSettings({ workStart: e.target.value })
                }
                className="h-9 px-2 rounded-lg bg-[var(--siply-surface)] border border-[var(--siply-border)] text-xs tabular-nums"
              />
              <span className="text-xs text-[var(--siply-muted)]">–</span>
              <input
                type="time"
                value={settings.workEnd}
                onChange={(e) => onUpdateSettings({ workEnd: e.target.value })}
                className="h-9 px-2 rounded-lg bg-[var(--siply-surface)] border border-[var(--siply-border)] text-xs tabular-nums"
              />
            </div>
          )}
        </div>

        <div>
          <button
            type="button"
            onClick={() => toggleSection('interval')}
            className="w-full min-h-[56px] flex items-center justify-between text-[15px]"
          >
            <span>提醒间隔</span>
            <span className="inline-flex items-center gap-1 tabular-nums text-[var(--siply-muted)]">
              <span>{settings.intervalMinutes} 分钟</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
          {expanded === 'interval' && (
            <div className="pb-4 grid grid-cols-4 gap-1.5">
              {[30, 45, 60, 90].map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => onUpdateSettings({ intervalMinutes: min })}
                  className={`h-10 rounded-full text-xs font-bold tabular-nums border ${
                    settings.intervalMinutes === min
                      ? 'bg-[var(--siply-brand)] border-[var(--siply-brand)] text-[var(--siply-on-brand)]'
                      : 'border-[var(--siply-border)] text-[var(--siply-ink)]'
                  }`}
                >
                  {min} 分
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <button
            type="button"
            onClick={() => toggleSection('lunch')}
            className="w-full min-h-[56px] flex items-center justify-between text-[15px]"
          >
            <span>午休免打扰</span>
            <span className="inline-flex items-center gap-1 tabular-nums text-[var(--siply-muted)]">
              <span>
                {settings.lunchStart} – {settings.lunchEnd}
              </span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
          {expanded === 'lunch' && (
            <div className="pb-4 flex items-center justify-end gap-2">
              <input
                type="time"
                value={settings.lunchStart}
                onChange={(e) =>
                  onUpdateSettings({ lunchStart: e.target.value })
                }
                className="h-9 px-2 rounded-lg bg-[var(--siply-surface)] border border-[var(--siply-border)] text-xs tabular-nums"
              />
              <span className="text-xs text-[var(--siply-muted)]">–</span>
              <input
                type="time"
                value={settings.lunchEnd}
                onChange={(e) => onUpdateSettings({ lunchEnd: e.target.value })}
                className="h-9 px-2 rounded-lg bg-[var(--siply-surface)] border border-[var(--siply-border)] text-xs tabular-nums"
              />
            </div>
          )}
        </div>

        <div>
          <button
            type="button"
            onClick={() => toggleSection('rhythm')}
            className="w-full min-h-[56px] flex items-center justify-between text-[15px]"
          >
            <span>提醒节奏</span>
            <span className="inline-flex items-center gap-1 text-[var(--siply-muted)]">
              <span>{getRhythmLabel(settings.rhythmMode)}</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
          {expanded === 'rhythm' && (
            <div className="pb-4 grid grid-cols-3 gap-1.5">
              {(['gentle', 'standard', 'focus'] as RhythmMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ rhythmMode: mode })}
                  className={`h-10 rounded-full text-xs font-bold border ${
                    settings.rhythmMode === mode
                      ? 'bg-[var(--siply-brand)] border-[var(--siply-brand)] text-[var(--siply-on-brand)]'
                      : 'border-[var(--siply-border)] text-[var(--siply-ink)]'
                  }`}
                >
                  {getRhythmLabel(mode)}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Group 3: 外观与声音 */}
      <div className="text-[13px] font-bold text-[var(--siply-brand)] pt-4">
        外观与声音
      </div>
      <div className="divide-y divide-[var(--siply-border)] border-b border-[var(--siply-border)]">
        <div className="min-h-[56px] flex items-center justify-between text-[15px]">
          <span>深色模式</span>
          <button
            type="button"
            role="switch"
            aria-checked={effectiveDark}
            aria-label="深色模式"
            onClick={() =>
              onUpdateSettings({ theme: effectiveDark ? 'light' : 'dark' })
            }
            className={`relative w-[51px] h-[31px] rounded-full transition-colors ${
              effectiveDark
                ? 'bg-[var(--siply-brand)]'
                : 'bg-[var(--siply-border)]'
            }`}
          >
            <span
              className={`absolute top-[3px] w-[25px] h-[25px] rounded-full bg-white transition-transform ${
                effectiveDark ? 'right-[3px]' : 'left-[3px]'
              }`}
            />
          </button>
        </div>

        <div className="min-h-[56px] flex items-center justify-between text-[15px]">
          <span>水滴音效</span>
          <button
            type="button"
            role="switch"
            aria-checked={settings.soundEnabled}
            aria-label="水滴音效"
            onClick={() => {
              const next = !settings.soundEnabled;
              onUpdateSettings({ soundEnabled: next });
              if (next) playWaterDropSound();
            }}
            className={`relative w-[51px] h-[31px] rounded-full transition-colors ${
              settings.soundEnabled
                ? 'bg-[var(--siply-brand)]'
                : 'bg-[var(--siply-border)]'
            }`}
          >
            <span
              className={`absolute top-[3px] w-[25px] h-[25px] rounded-full bg-white transition-transform ${
                settings.soundEnabled ? 'right-[3px]' : 'left-[3px]'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Group 4: 系统与其他 */}
      <div className="text-[13px] font-bold text-[var(--siply-brand)] pt-4">
        系统与其他
      </div>
      <div className="divide-y divide-[var(--siply-border)] border-b border-[var(--siply-border)]">
        <button
          type="button"
          onClick={handleRequestPermission}
          className="w-full min-h-[56px] flex items-center justify-between text-[15px]"
        >
          <span>通知权限</span>
          <span className="inline-flex items-center gap-1 text-[var(--siply-muted)]">
            <span>{notifText}</span>
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenNotificationPreview}
          className="w-full min-h-[56px] flex items-center justify-between text-[15px]"
        >
          <span>系统通知预览</span>
          <ChevronRight className="w-4 h-4 text-[var(--siply-muted)]" />
        </button>

        <button
          type="button"
          onClick={onReplayOnboarding}
          className="w-full min-h-[56px] flex items-center justify-between text-[15px]"
        >
          <span>重新查看引导</span>
          <ChevronRight className="w-4 h-4 text-[var(--siply-muted)]" />
        </button>

        <div>
          <button
            type="button"
            onClick={() => toggleSection('privacy')}
            className="w-full min-h-[56px] flex items-center justify-between text-[15px]"
          >
            <span>隐私与数据</span>
            <ChevronRight className="w-4 h-4 text-[var(--siply-muted)]" />
          </button>
          {expanded === 'privacy' && (
            <div className="pb-4 space-y-2.5 text-xs leading-relaxed text-[var(--siply-muted)]">
              <p>所有饮水记录与偏好设置均只保存在当前设备本地，不上传服务器。</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onResetMockData}
                  className="flex-1 h-10 rounded-full bg-[var(--siply-mint)] text-[var(--siply-brand)] font-semibold"
                >
                  恢复示例假数据
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded('clear')}
                  className="flex-1 h-10 rounded-full border border-rose-500/40 text-rose-600 dark:text-rose-400 font-semibold"
                >
                  清空记录
                </button>
              </div>
            </div>
          )}
          {expanded === 'clear' && (
            <div className="pb-4 space-y-2 text-xs">
              <p className="text-[var(--siply-ink)]">确定清空全部本地饮水记录吗？</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setExpanded(null);
                    onClearAllData();
                  }}
                  className="flex-1 h-10 rounded-full bg-rose-600 text-white font-semibold"
                >
                  确认清空
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(null)}
                  className="flex-1 h-10 rounded-full bg-[var(--siply-surface-soft)] text-[var(--siply-ink)] font-medium"
                >
                  取消
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
