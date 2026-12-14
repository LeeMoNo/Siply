import { ArrowLeft, BellRing, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { UserSettings } from '../types/siply';
import { getReminderCopy } from '../utils/reminderEngine';
import { WaterDropMascot } from './WaterDropMascot';

interface NotificationPreviewProps {
  settings: UserSettings;
  onBack: () => void;
  onQuickLogFromNotif: (amountMl: number) => void;
  onSnoozeFromNotif: (minutes: number) => void;
  onTriggerLiveNotification: () => void;
}

export function NotificationPreview({
  settings,
  onBack,
  onQuickLogFromNotif,
  onSnoozeFromNotif,
  onTriggerLiveNotification,
}: NotificationPreviewProps) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const copy = getReminderCopy(settings.rhythmMode);

  const handleLog = () => {
    onQuickLogFromNotif(250);
    setFeedback('已直接记录 +250 ml，今日水位已同步更新。');
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleSnooze = () => {
    onSnoozeFromNotif(15);
    setFeedback('已推迟 15 分钟后再轻轻提醒你。');
    setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <div className="flex flex-col min-h-full bg-[var(--siply-notif-canvas)] px-6 pt-[52px] pb-6 space-y-2.5">
      {/* Header */}
      <div className="flex items-center gap-2 -ml-2">
        <button
          type="button"
          onClick={onBack}
          className="w-10 h-10 rounded-full inline-flex items-center justify-center text-[var(--siply-brand)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          aria-label="返回今日首页"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[24px] leading-[1.35] font-semibold text-[var(--siply-ink)]">
          系统通知预览
        </h1>
      </div>

      <p className="text-[14px] leading-[1.6] text-[var(--siply-muted)]">
        出现在锁屏或通知中心，不是全屏闹钟。
      </p>

      {/* iOS Section */}
      <div className="text-[13px] font-bold text-[var(--siply-brand)] pt-3">
        iOS · 长按通知展开操作
      </div>
      <button
        type="button"
        onClick={onBack}
        className="w-full text-left bg-[var(--siply-surface)] rounded-[22px] px-4 py-3.5 shadow-sm hover:opacity-95 transition-opacity"
      >
        <div className="flex items-center gap-2">
          <WaterDropMascot mood="companion" size={16} />
          <span className="text-[12px] text-[var(--siply-muted)]">
            {copy.title} · 现在
          </span>
        </div>
        <p className="mt-1 text-[16px] font-semibold text-[var(--siply-ink)]">
          {copy.body}
        </p>
      </button>

      <div className="bg-[var(--siply-surface)] rounded-[14px] flex flex-col items-stretch overflow-hidden shadow-sm">
        <button
          type="button"
          onClick={handleLog}
          className="h-12 text-[14px] font-semibold text-[var(--siply-brand)] hover:bg-[var(--siply-surface-soft)] transition-colors"
        >
          记录 250 ml
        </button>
        <div className="h-px bg-[var(--siply-border)]" />
        <button
          type="button"
          onClick={handleSnooze}
          className="h-12 text-[14px] font-semibold text-[var(--siply-brand)] hover:bg-[var(--siply-surface-soft)] transition-colors"
        >
          稍后 15 分钟
        </button>
      </div>

      {/* Android Section */}
      <div className="text-[13px] font-bold text-[var(--siply-brand)] pt-3">
        Android
      </div>
      <div className="bg-[var(--siply-surface)] rounded-[16px] px-4 py-3.5 shadow-sm">
        <button
          type="button"
          onClick={onBack}
          className="w-full text-left hover:opacity-95 transition-opacity"
        >
          <div className="flex items-center gap-2">
            <WaterDropMascot mood="companion" size={16} />
            <span className="text-[12px] text-[var(--siply-muted)]">
              {copy.title} · 现在
            </span>
          </div>
          <p className="mt-1 text-[16px] font-semibold text-[var(--siply-ink)]">
            {copy.body}
          </p>
        </button>
        <div className="flex items-center gap-4 pt-1">
          <button
            type="button"
            onClick={handleLog}
            className="h-12 text-[14px] font-semibold text-[var(--siply-brand)] hover:underline"
          >
            记录 250 ml
          </button>
          <button
            type="button"
            onClick={handleSnooze}
            className="h-12 text-[14px] font-semibold text-[var(--siply-brand)] hover:underline"
          >
            稍后 15 分钟
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-[var(--siply-surface)] border border-[var(--siply-brand)]/30 px-4 py-3 flex items-center gap-2 text-xs font-medium text-[var(--siply-brand)]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="pt-2 space-y-2.5">
        <button
          type="button"
          onClick={onTriggerLiveNotification}
          className="w-full h-12 rounded-full bg-[var(--siply-brand)] hover:bg-[var(--siply-brand-hover)] text-[var(--siply-on-brand)] text-sm font-bold inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
        >
          <BellRing className="w-4 h-4" />
          发送一次真实提醒测试
        </button>
        <p className="text-[13px] leading-[1.6] text-[var(--siply-muted)]">
          系统不支持快捷操作时，点通知进入首页记录。
        </p>
      </div>
    </div>
  );
}
