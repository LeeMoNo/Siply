import {
  BellRing,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { MascotMood, RhythmMode, ScreenRoute } from '../types/siply';
import { getRhythmLabel } from '../utils/reminderEngine';
import { MASCOT_MOOD_META } from './WaterDropMascot';

export type DesignPresetAction =
  | 'home-normal'
  | 'home-empty'
  | 'home-achieved'
  | 'home-paused'
  | 'home-restricted'
  | 'home-foreground'
  | 'home-custom'
  | 'home-dark'
  | 'settings-limited';

interface DesktopCompanionRailProps {
  activeRoute: ScreenRoute;
  effectiveDark: boolean;
  rhythmMode: RhythmMode;
  mascotOverride: MascotMood | null;
  onNavigateRoute: (route: ScreenRoute) => void;
  onTriggerDesignPreset: (preset: DesignPresetAction) => void;
  onSelectMascotOverride: (mood: MascotMood | null) => void;
  onTriggerTestNotification: () => void;
  onToggleTheme: () => void;
  onChangeRhythm: (mode: RhythmMode) => void;
  onResetMockData: () => void;
}

const ONBOARDING_ROUTES: { route: ScreenRoute; label: string }[] = [
  { route: 'design-system', label: '00 设计基础' },
  { route: 'onboarding-1', label: '01 欢迎' },
  { route: 'onboarding-2', label: '02 每日目标' },
  { route: 'onboarding-3', label: '03 工作时间' },
  { route: 'onboarding-4', label: '04 通知授权' },
];

const DAILY_ROUTES: { route: ScreenRoute; label: string }[] = [
  { route: 'today', label: '05 今日首页' },
  { route: 'notification-preview', label: '06 系统通知' },
  { route: 'pause-sheet', label: '07 暂停提醒' },
  { route: 'history', label: '08 饮水历史' },
  { route: 'settings', label: '09 设置' },
];

const HOME_STATES: { id: DesignPresetAction; label: string }[] = [
  { id: 'home-normal', label: '05 默认 (58%)' },
  { id: 'home-empty', label: '05a 空状态' },
  { id: 'home-achieved', label: '05b 目标达成' },
  { id: 'home-paused', label: '05c 已暂停' },
  { id: 'home-restricted', label: '05d 通知受限' },
  { id: 'home-foreground', label: '05e 前台提醒' },
  { id: 'home-custom', label: '05f 自定义容量' },
  { id: 'home-dark', label: '05g 首页深色' },
  { id: 'settings-limited', label: '09b 权限受限' },
];

const MOOD_LIST: MascotMood[] = [
  'welcome',
  'companion',
  'remind',
  'success',
  'rest',
  'achieved',
];

export function DesktopCompanionRail({
  activeRoute,
  effectiveDark,
  rhythmMode,
  mascotOverride,
  onNavigateRoute,
  onTriggerDesignPreset,
  onSelectMascotOverride,
  onTriggerTestNotification,
  onToggleTheme,
  onChangeRhythm,
  onResetMockData,
}: DesktopCompanionRailProps) {
  return (
    <aside
      className="hidden lg:flex flex-col w-[352px] shrink-0 space-y-4"
      aria-label="设计稿画板与状态快捷导航"
    >
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--siply-brand)]">
            Siply
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onResetMockData}
              className="h-9 px-3 rounded-full bg-[var(--siply-surface)] border border-[var(--siply-border)] text-xs font-medium text-[var(--siply-ink)] hover:bg-[var(--siply-surface-soft)] transition-colors"
            >
              重置假数据
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="h-9 px-3 rounded-full bg-[var(--siply-surface)] border border-[var(--siply-border)] text-xs font-medium text-[var(--siply-ink)] inline-flex items-center gap-1.5 hover:bg-[var(--siply-surface-soft)] transition-colors"
            >
              {effectiveDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>浅色</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[var(--siply-brand)]" />
                  <span>深色</span>
                </>
              )}
            </button>
          </div>
        </div>
        <p className="text-xs text-[var(--siply-muted)] leading-relaxed">
          严格按设计稿还原的 390px 手机交互画布，可点下方画板直达任意页面或首页状态。
        </p>
      </div>

      {/* Pages 00–09 Switcher */}
      <div className="rounded-3xl bg-[var(--siply-surface)] border border-[var(--siply-border)] p-4 space-y-3.5">
        <div className="space-y-2">
          <div className="text-[12px] font-bold text-[var(--siply-brand)]">
            设计基础与首次引导 (00–04)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {ONBOARDING_ROUTES.map((item) => {
              const active = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigateRoute(item.route)}
                  className={`h-9 px-3 rounded-full text-left text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'bg-[var(--siply-brand)] text-[var(--siply-on-brand)]'
                      : 'bg-[var(--siply-surface-soft)] text-[var(--siply-ink)] hover:bg-[var(--siply-mint)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-[var(--siply-border)]">
          <div className="text-[12px] font-bold text-[var(--siply-brand)]">
            日常核心页面 (05–09)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {DAILY_ROUTES.map((item) => {
              const active = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigateRoute(item.route)}
                  className={`h-9 px-3 rounded-full text-left text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'bg-[var(--siply-brand)] text-[var(--siply-on-brand)]'
                      : 'bg-[var(--siply-surface-soft)] text-[var(--siply-ink)] hover:bg-[var(--siply-mint)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-[var(--siply-border)]">
          <div className="text-[12px] font-bold text-[var(--siply-brand)]">
            首页多状态一键体验 (05a–05g)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {HOME_STATES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => onTriggerDesignPreset(st.id)}
                className="h-8 px-3 rounded-full text-left text-xs font-medium bg-[var(--siply-surface-soft)] text-[var(--siply-ink)] hover:bg-[var(--siply-mint)] transition-colors whitespace-nowrap truncate"
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mascot & Rhythm Inspector */}
      <div className="rounded-3xl bg-[var(--siply-surface)] border border-[var(--siply-border)] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-bold text-[var(--siply-brand)]">
            水滴伙伴 6 种表情
          </span>
          {mascotOverride && (
            <button
              type="button"
              onClick={() => onSelectMascotOverride(null)}
              className="text-xs font-medium text-[var(--siply-brand)] inline-flex items-center gap-1 hover:underline"
            >
              <RotateCcw className="w-3 h-3" />
              恢复自动
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {MOOD_LIST.map((mood) => {
            const active = mascotOverride === mood;
            return (
              <button
                key={mood}
                type="button"
                onClick={() => onSelectMascotOverride(active ? null : mood)}
                className={`h-8 px-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--siply-brand)] text-[var(--siply-on-brand)]'
                    : 'bg-[var(--siply-surface-soft)] text-[var(--siply-ink)] hover:bg-[var(--siply-mint)]'
                }`}
              >
                {MASCOT_MOOD_META[mood].label}
              </button>
            );
          })}
        </div>

        <div className="pt-2 border-t border-[var(--siply-border)] flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--siply-muted)] whitespace-nowrap">
            提醒节奏
          </span>
          <div className="flex items-center gap-1">
            {(['gentle', 'standard', 'focus'] as RhythmMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeRhythm(mode)}
                className={`h-8 px-2.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                  rhythmMode === mode
                    ? 'bg-[var(--siply-brand)] text-[var(--siply-on-brand)]'
                    : 'bg-[var(--siply-surface-soft)] text-[var(--siply-ink)]'
                }`}
              >
                {getRhythmLabel(mode).replace('模式', '')}
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onTriggerTestNotification}
        className="w-full h-12 rounded-full bg-[var(--siply-brand)] hover:bg-[var(--siply-brand-hover)] text-[var(--siply-on-brand)] text-sm font-bold inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
      >
        <BellRing className="w-4 h-4" />
        触发一次前台/系统提醒
      </button>
    </aside>
  );
}
