import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { OnboardingStep, UserSettings } from '../types/siply';
import { WaterDropMascot } from './WaterDropMascot';

interface OnboardingFlowProps {
  step: OnboardingStep;
  settings: UserSettings;
  onChangeStep: (step: OnboardingStep) => void;
  onUpdateSettings: (partial: Partial<UserSettings>) => void;
  onComplete: () => void;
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

export function OnboardingFlow({
  step,
  settings,
  onChangeStep,
  onUpdateSettings,
  onComplete,
}: OnboardingFlowProps) {
  const [customMode, setCustomMode] = useState(
    ![1500, 1800, 2200].includes(settings.dailyGoalMl)
  );
  const [customInput, setCustomInput] = useState(
    ![1500, 1800, 2200].includes(settings.dailyGoalMl)
      ? String(settings.dailyGoalMl)
      : ''
  );

  const handleSelectPreset = (ml: number) => {
    setCustomMode(false);
    setCustomInput('');
    onUpdateSettings({ dailyGoalMl: ml });
  };

  const handleCustomChange = (raw: string) => {
    setCustomMode(true);
    setCustomInput(raw);
    const val = parseInt(raw, 10);
    if (!Number.isNaN(val) && val >= 300 && val <= 5000) {
      onUpdateSettings({ dailyGoalMl: val });
    }
  };

  const toggleWorkDay = (day: number) => {
    const exists = settings.workDays.includes(day);
    const next = exists
      ? settings.workDays.filter((d) => d !== day)
      : [...settings.workDays, day];
    onUpdateSettings({ workDays: next });
  };

  const handleRequestNotifications = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const res = await Notification.requestPermission();
        onUpdateSettings({
          simulatePermissionRestricted: res === 'denied',
        });
      } catch {
        // Ignore browser notification errors
      }
    }
    onComplete();
  };

  // Page 01: 欢迎 (Main.dc.html)
  if (step === 1) {
    return (
      <div className="relative flex flex-col min-h-[780px] h-full bg-[var(--siply-bg)] overflow-hidden">
        {/* Soft organic wave background matching Main.dc.html (top: 600px, h: 244px) */}
        <svg
          viewBox="0 0 390 244"
          preserveAspectRatio="none"
          className="absolute left-0 right-0 bottom-0 w-full h-[244px] pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M0 22Q98 -6 195 18T390 14V244H0Z"
            style={{ fill: 'var(--siply-water)' }}
          />
        </svg>

        <div className="relative z-10 flex-1 flex flex-col gap-4 px-6 pt-[52px] pb-6">
          <p className="text-[20px] leading-[1.6] font-semibold text-[var(--siply-brand)]">
            Siply
          </p>

          <div className="flex-1" />

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="self-center"
          >
            <WaterDropMascot mood="welcome" size={130} />
          </motion.div>

          <div className="flex-1" />

          <h1 className="text-[24px] leading-[1.35] font-semibold text-[var(--siply-ink)]">
            忙的时候，
            <br />
            也记得喝口水
          </h1>
          <p className="text-[16px] leading-[1.6] text-[var(--siply-ink)]">
            在工作间隙轻轻提醒，点一下就记好。无需注册，记录保存在本机。
          </p>

          <div className="flex-1" />

          <button
            type="button"
            onClick={() => onChangeStep(2)}
            className="w-full h-[54px] rounded-[27px] bg-[var(--siply-brand)] hover:bg-[var(--siply-brand-hover)] text-[var(--siply-on-brand)] text-[16px] font-bold transition-all active:scale-[0.98]"
          >
            开始设置
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col justify-between min-h-[780px] h-full bg-[var(--siply-bg)] px-6 pt-[52px] pb-6">
      {/* Top step header: ‹ 1/3 | 2/3 | 3/3 */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <button
            type="button"
            onClick={() => onChangeStep((step - 1) as OnboardingStep)}
            className="w-12 h-12 -ml-3.5 inline-flex items-center justify-center rounded-full text-[var(--siply-brand)] hover:bg-[var(--siply-surface-soft)] transition-colors"
            aria-label="返回上一步"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <span className="text-[14px] leading-[1.6] tabular-nums text-[var(--siply-brand)]">
            {step - 1} / 3
          </span>
        </div>

        {/* Step 2: 02 每日目标 (Goal.dc.html) */}
        {step === 2 && (
          <motion.div
            key="step2"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-2"
          >
            <h1 className="text-[24px] leading-[1.35] font-semibold text-[var(--siply-ink)]">
              每天想喝多少？
            </h1>
            <p className="text-[14px] leading-[1.6] text-[var(--siply-muted)]">
              按自己的情况设置，随时可改。
            </p>

            <div className="my-12 flex flex-col items-center text-center">
              <div className="text-[32px] font-semibold leading-[1.1] tabular-nums text-[var(--siply-ink)]">
                {settings.dailyGoalMl}
                <span className="text-[20px] font-normal text-[var(--siply-muted)]">
                  {' '}
                  ml
                </span>
              </div>
              <p className="mt-1.5 text-[13px] leading-[1.6] text-[var(--siply-muted)]">
                {settings.dailyGoalMl === 1800 && !customMode
                  ? '初始默认值'
                  : '已选每日计划'}
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-[13px] font-bold text-[var(--siply-brand)] mt-2">
                快捷选择
              </div>
              <div className="flex gap-1">
                {[1500, 1800, 2200].map((preset) => {
                  const active = !customMode && settings.dailyGoalMl === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`flex-1 h-12 rounded-[22px] text-[14px] font-bold tabular-nums border transition-colors ${
                        active
                          ? 'bg-[var(--siply-brand)] border-[var(--siply-brand)] text-[var(--siply-on-brand)]'
                          : 'bg-transparent border-[var(--siply-border)] text-[var(--siply-ink)]'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setCustomMode(true)}
                  className={`flex-1 h-12 rounded-[22px] text-[14px] font-bold border transition-colors ${
                    customMode
                      ? 'bg-[var(--siply-brand)] border-[var(--siply-brand)] text-[var(--siply-on-brand)]'
                      : 'bg-transparent border-[var(--siply-border)] text-[var(--siply-ink)]'
                  }`}
                >
                  自定义
                </button>
              </div>

              <div className="pt-2">
                <label
                  htmlFor="siply-goal-custom"
                  className="block text-[14px] text-[var(--siply-muted)] mb-1"
                >
                  自定义目标（ml）
                </label>
                <input
                  id="siply-goal-custom"
                  type="number"
                  inputMode="numeric"
                  min={300}
                  max={5000}
                  step={50}
                  placeholder="输入毫升数"
                  value={customInput}
                  onChange={(e) => handleCustomChange(e.target.value)}
                  className="w-full h-12 bg-transparent border-b border-[var(--siply-border)] focus:border-[var(--siply-brand)] text-[16px] tabular-nums text-[var(--siply-ink)] placeholder:text-[var(--siply-muted)]/60 focus:outline-none transition-colors"
                />
              </div>
            </div>
          </motion.div>
        )}

        {/* Step 3: 03 工作时间 (Rhythm.dc.html) */}
        {step === 3 && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col space-y-3"
          >
            <h1 className="text-[24px] leading-[1.35] font-semibold text-[var(--siply-ink)]">
              跟着你的工作节奏
            </h1>

            <div className="pt-1 space-y-2.5">
              <div className="text-[13px] font-bold text-[var(--siply-brand)]">
                工作日（默认周一至周五）
              </div>
              <div className="flex gap-1">
                {WEEKDAYS.map((w) => {
                  const active = settings.workDays.includes(w.day);
                  return (
                    <button
                      key={w.day}
                      type="button"
                      onClick={() => toggleWorkDay(w.day)}
                      className={`flex-1 h-12 rounded-[22px] text-[14px] font-bold border transition-colors ${
                        active
                          ? 'bg-[var(--siply-brand)] border-[var(--siply-brand)] text-[var(--siply-on-brand)]'
                          : 'bg-transparent border-[var(--siply-border)] text-[var(--siply-ink)]'
                      }`}
                    >
                      {w.short}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="divide-y divide-[var(--siply-border)] border-b border-[var(--siply-border)]">
              <label className="flex items-center justify-between min-h-[56px] text-[15px] cursor-pointer">
                <span className="text-[var(--siply-ink)]">开始工作</span>
                <span className="inline-flex items-center gap-1 text-[var(--siply-muted)] tabular-nums">
                  <input
                    type="time"
                    value={settings.workStart}
                    onChange={(e) =>
                      onUpdateSettings({ workStart: e.target.value })
                    }
                    className="bg-transparent text-right text-[15px] text-[var(--siply-muted)] focus:outline-none"
                  />
                  <ChevronRight className="w-4 h-4" />
                </span>
              </label>

              <label className="flex items-center justify-between min-h-[56px] text-[15px] cursor-pointer">
                <span className="text-[var(--siply-ink)]">结束工作</span>
                <span className="inline-flex items-center gap-1 text-[var(--siply-muted)] tabular-nums">
                  <input
                    type="time"
                    value={settings.workEnd}
                    onChange={(e) =>
                      onUpdateSettings({ workEnd: e.target.value })
                    }
                    className="bg-transparent text-right text-[15px] text-[var(--siply-muted)] focus:outline-none"
                  />
                  <ChevronRight className="w-4 h-4" />
                </span>
              </label>

              <div className="flex items-center justify-between min-h-[56px] text-[15px]">
                <span className="text-[var(--siply-ink)]">午休免打扰</span>
                <div className="inline-flex items-center gap-1 text-[var(--siply-muted)] tabular-nums">
                  <input
                    type="time"
                    value={settings.lunchStart}
                    onChange={(e) =>
                      onUpdateSettings({ lunchStart: e.target.value })
                    }
                    className="bg-transparent text-right text-[14px] text-[var(--siply-muted)] focus:outline-none"
                  />
                  <span>–</span>
                  <input
                    type="time"
                    value={settings.lunchEnd}
                    onChange={(e) =>
                      onUpdateSettings({ lunchEnd: e.target.value })
                    }
                    className="bg-transparent text-right text-[14px] text-[var(--siply-muted)] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 space-y-2.5">
              <div className="text-[13px] font-bold text-[var(--siply-brand)]">
                提醒间隔
              </div>
              <div className="flex gap-1">
                {[30, 45, 60, 90].map((min) => {
                  const active = settings.intervalMinutes === min;
                  return (
                    <button
                      key={min}
                      type="button"
                      onClick={() => onUpdateSettings({ intervalMinutes: min })}
                      className={`flex-1 h-12 rounded-[22px] text-[14px] font-bold tabular-nums border transition-colors ${
                        active
                          ? 'bg-[var(--siply-brand)] border-[var(--siply-brand)] text-[var(--siply-on-brand)]'
                          : 'bg-transparent border-[var(--siply-border)] text-[var(--siply-ink)]'
                      }`}
                    >
                      {min} 分
                    </button>
                  );
                })}
              </div>
              <p className="text-[13px] leading-[1.6] text-[var(--siply-muted)]">
                首版工作时段需在同一天内。
              </p>
            </div>
          </motion.div>
        )}

        {/* Step 4: 04 通知授权 (Permit.dc.html) */}
        {step === 4 && (
          <motion.div
            key="step4"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col space-y-3"
          >
            <div className="self-center py-1">
              <WaterDropMascot mood="welcome" size={72} />
            </div>

            <h1 className="text-[24px] leading-[1.35] font-semibold text-[var(--siply-ink)]">
              让我轻轻叫你一声
            </h1>
            <p className="text-[14px] leading-[1.6] text-[var(--siply-muted)]">
              开启前，先说清楚通知权限的用途：
            </p>

            <div className="divide-y divide-[var(--siply-border)] border-b border-[var(--siply-border)]">
              <div className="py-2.5">
                <div className="text-[16px] leading-[1.6] font-semibold text-[var(--siply-ink)]">
                  只用来提醒喝水
                </div>
                <div className="text-[14px] leading-[1.6] text-[var(--siply-muted)]">
                  通知内容不含个人信息
                </div>
              </div>
              <div className="py-2.5">
                <div className="text-[16px] leading-[1.6] font-semibold text-[var(--siply-ink)]">
                  只在工作日的工作时段
                </div>
                <div className="text-[14px] leading-[1.6] text-[var(--siply-muted)] tabular-nums">
                  默认 {settings.workStart}–{settings.workEnd}，每{' '}
                  {settings.intervalMinutes} 分钟一次
                </div>
              </div>
              <div className="py-2.5">
                <div className="text-[16px] leading-[1.6] font-semibold text-[var(--siply-ink)]">
                  不打扰休息
                </div>
                <div className="text-[14px] leading-[1.6] text-[var(--siply-muted)]">
                  午休和暂停期间不发，错过的不补发
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Bottom CTA Area */}
      <div className="pt-4 space-y-2.5">
        {step === 2 && (
          <>
            <p className="text-[13px] leading-[1.6] text-[var(--siply-muted)]">
              以上数值不是健康建议；如有医嘱限水，请以医嘱为准。
            </p>
            <button
              type="button"
              onClick={() => onChangeStep(3)}
              className="w-full h-[54px] rounded-[27px] bg-[var(--siply-brand)] hover:bg-[var(--siply-brand-hover)] text-[var(--siply-on-brand)] text-[16px] font-bold transition-all active:scale-[0.98]"
            >
              下一步
            </button>
          </>
        )}

        {step === 3 && (
          <button
            type="button"
            onClick={() => onChangeStep(4)}
            className="w-full h-[54px] rounded-[27px] bg-[var(--siply-brand)] hover:bg-[var(--siply-brand-hover)] text-[var(--siply-on-brand)] text-[16px] font-bold transition-all active:scale-[0.98]"
          >
            下一步
          </button>
        )}

        {step === 4 && (
          <>
            <p className="text-[13px] leading-[1.6] text-[var(--siply-muted)] text-center">
              点“开启通知”后，系统会弹出授权框。
            </p>
            <button
              type="button"
              onClick={handleRequestNotifications}
              className="w-full h-[54px] rounded-[27px] bg-[var(--siply-brand)] hover:bg-[var(--siply-brand-hover)] text-[var(--siply-on-brand)] text-[16px] font-bold transition-all active:scale-[0.98]"
            >
              开启通知
            </button>
            <button
              type="button"
              onClick={onComplete}
              className="w-full h-[54px] rounded-[27px] bg-[var(--siply-mint)] text-[var(--siply-brand)] text-[16px] font-bold transition-all active:scale-[0.98]"
            >
              稍后再说
            </button>
          </>
        )}
      </div>
    </div>
  );
}
