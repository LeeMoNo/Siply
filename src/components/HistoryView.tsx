import { Check, ChevronRight, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { HydrationEntry, UserSettings } from '../types/siply';
import {
  formatTimeHHMM,
  getDateKey,
  getRecentDateKeys,
} from '../utils/reminderEngine';

interface HistoryViewProps {
  settings: UserSettings;
  entries: HydrationEntry[];
  onUpdateEntry: (id: string, amountMl: number) => void;
  onDeleteEntry: (id: string) => void;
  onLoadDemoHistory: () => void;
}

const WEEK_SHORT = ['日', '一', '二', '三', '四', '五', '六'];

export function HistoryView({
  settings,
  entries,
  onUpdateEntry,
  onDeleteEntry,
  onLoadDemoHistory,
}: HistoryViewProps) {
  const [viewMode, setViewMode] = useState<'7d' | 'by-date'>('7d');
  const recentKeys = useMemo(() => getRecentDateKeys(7), []);
  const todayKey = getDateKey();
  const [selectedKey, setSelectedKey] = useState<string>(todayKey);
  const [editingEntry, setEditingEntry] = useState<HydrationEntry | null>(null);
  const [editInput, setEditInput] = useState<string>('');

  const daySummaries = useMemo(() => {
    return recentKeys.map((key) => {
      const dayEntries = entries
        .filter((e) => e.dateKey === key)
        .sort((a, b) => b.timestamp - a.timestamp);
      const totalMl = dayEntries.reduce((sum, e) => sum + e.amountMl, 0);
      const [y, m, d] = key.split('-').map(Number);
      const dateObj = new Date(y, m - 1, d);
      const isToday = key === todayKey;
      return {
        key,
        isToday,
        weekLabel: WEEK_SHORT[dateObj.getDay()],
        dayNumberLabel: `${d}日`,
        dateLabel: `${m}月${d}日`,
        totalMl,
        count: dayEntries.length,
        entries: dayEntries,
        goalMet: totalMl >= settings.dailyGoalMl,
      };
    });
  }, [entries, recentKeys, settings.dailyGoalMl, todayKey]);

  const maxBarMl = useMemo(() => {
    const maxDay = Math.max(...daySummaries.map((d) => d.totalMl), 0);
    return Math.max(settings.dailyGoalMl, maxDay, 1800);
  }, [daySummaries, settings.dailyGoalMl]);

  const stats = useMemo(() => {
    const active = daySummaries.filter((d) => d.totalMl > 0);
    const sum = daySummaries.reduce((acc, d) => acc + d.totalMl, 0);
    const avgMl = active.length > 0 ? Math.round(sum / active.length) : 0;
    const metDays = daySummaries.filter((d) => d.goalMet).length;
    const todaySummary = daySummaries[daySummaries.length - 1];
    return {
      avgMl,
      metDays,
      todayCount: todaySummary?.count ?? 0,
    };
  }, [daySummaries]);

  const selectedDay =
    daySummaries.find((d) => d.key === selectedKey) ??
    daySummaries[daySummaries.length - 1];

  const handleOpenEdit = (entry: HydrationEntry) => {
    setEditingEntry(entry);
    setEditInput(String(entry.amountMl));
  };

  const handleSaveEdit = () => {
    if (!editingEntry) return;
    const val = parseInt(editInput, 10);
    if (!Number.isNaN(val) && val >= 1 && val <= 2000) {
      onUpdateEntry(editingEntry.id, val);
    }
    setEditingEntry(null);
  };

  return (
    <div className="flex flex-col px-6 pt-[52px] pb-6 space-y-2.5 bg-[var(--siply-bg)]">
      <h1 className="text-[24px] leading-[1.35] font-semibold text-[var(--siply-ink)]">
        记录
      </h1>

      {/* Mode toggle tabs matching 08 饮水历史 */}
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => setViewMode('7d')}
          className={`flex-1 h-12 rounded-[22px] text-[14px] font-bold border transition-colors ${
            viewMode === '7d'
              ? 'bg-[var(--siply-brand)] border-[var(--siply-brand)] text-[var(--siply-on-brand)]'
              : 'bg-transparent border-[var(--siply-border)] text-[var(--siply-ink)]'
          }`}
        >
          近 7 天
        </button>
        <button
          type="button"
          onClick={() => setViewMode('by-date')}
          className={`flex-1 h-12 rounded-[22px] text-[14px] font-bold border transition-colors ${
            viewMode === 'by-date'
              ? 'bg-[var(--siply-brand)] border-[var(--siply-brand)] text-[var(--siply-on-brand)]'
              : 'bg-transparent border-[var(--siply-border)] text-[var(--siply-ink)]'
          }`}
        >
          按日期
        </button>
      </div>

      {/* 3-column summary metrics */}
      <div className="flex pt-1">
        <div className="flex-1">
          <p className="text-[13px] text-[var(--siply-muted)]">7 天日均</p>
          <div className="text-[22px] font-semibold tabular-nums text-[var(--siply-ink)]">
            {stats.avgMl.toLocaleString()} ml
          </div>
        </div>
        <div className="flex-1">
          <p className="text-[13px] text-[var(--siply-muted)]">达标天数</p>
          <div className="text-[22px] font-semibold tabular-nums text-[var(--siply-ink)]">
            {stats.metDays} 天
          </div>
        </div>
        <div className="flex-1">
          <p className="text-[13px] text-[var(--siply-muted)]">今日次数</p>
          <div className="text-[22px] font-semibold tabular-nums text-[var(--siply-ink)]">
            {stats.todayCount} 次
          </div>
        </div>
      </div>

      {/* 7-Day Vertical Capsule Bar Chart or By-Date Selector */}
      {viewMode === '7d' ? (
        <div className="flex gap-1 pt-1">
          {daySummaries.map((day) => {
            const isSelected = day.key === selectedDay.key;
            const barHeightPx =
              day.totalMl === 0
                ? 8
                : Math.max(Math.round((day.totalMl / maxBarMl) * 100), 14);

            return (
              <button
                key={day.key}
                type="button"
                onClick={() => setSelectedKey(day.key)}
                aria-label={`${day.dateLabel} ${day.totalMl} ml ${day.count}次`}
                className={`flex-1 h-[170px] py-1.5 rounded-[16px] flex flex-col justify-end items-center gap-[3px] text-[12px] font-semibold transition-colors ${
                  isSelected
                    ? 'bg-[var(--siply-mint)] text-[var(--siply-ink)]'
                    : 'bg-transparent text-[var(--siply-ink)] hover:bg-[var(--siply-surface-soft)]'
                }`}
              >
                <span className="h-4 text-[11px] leading-4 text-[var(--siply-brand)]">
                  {day.goalMet ? '✓' : ''}
                </span>
                <span
                  className="w-[22px] rounded-[11px] transition-all duration-300"
                  style={{
                    height: `${barHeightPx}px`,
                    backgroundColor: isSelected
                      ? 'var(--siply-brand)'
                      : 'var(--siply-water)',
                  }}
                />
                <span>{day.weekLabel}</span>
                <span className="tabular-nums">{day.dayNumberLabel}</span>
                <span className="text-[var(--siply-muted)] font-normal tabular-nums">
                  {day.count}次
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-[var(--siply-border)] border-y border-[var(--siply-border)]">
          {[...daySummaries].reverse().map((day) => {
            const active = day.key === selectedDay.key;
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => setSelectedKey(day.key)}
                className={`min-h-[48px] px-2 flex items-center justify-between text-[14px] transition-colors ${
                  active ? 'bg-[var(--siply-mint)]/60 font-semibold' : ''
                }`}
              >
                <span className="text-[var(--siply-ink)]">
                  {day.dateLabel}（周{day.weekLabel}）
                  {day.goalMet ? ' ✓' : ''}
                </span>
                <span className="tabular-nums text-[var(--siply-muted)]">
                  {day.totalMl.toLocaleString()} ml · {day.count} 次
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Day Entries List */}
      <div className="pt-1">
        <div className="font-semibold text-[15px] text-[var(--siply-ink)] mb-1 tabular-nums">
          {selectedDay.dateLabel} · {selectedDay.totalMl.toLocaleString()} ml ·{' '}
          {selectedDay.count} 次
        </div>

        {selectedDay.entries.length === 0 ? (
          <div className="py-6 text-center space-y-2 border-b border-[var(--siply-border)]">
            <p className="text-xs text-[var(--siply-muted)]">
              这一天暂时还没有饮水记录。
            </p>
            <button
              type="button"
              onClick={onLoadDemoHistory}
              className="text-xs font-semibold text-[var(--siply-brand)] hover:underline"
            >
              载入示例假数据
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--siply-border)] border-b border-[var(--siply-border)]">
            {selectedDay.entries.map((entry) => {
              const isEditing = editingEntry?.id === entry.id;
              return (
                <div key={entry.id}>
                  {isEditing ? (
                    <div className="min-h-[56px] py-2 flex items-center justify-between gap-2">
                      <span className="text-[14px] tabular-nums text-[var(--siply-muted)]">
                        {formatTimeHHMM(entry.timestamp)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          max={2000}
                          value={editInput}
                          onChange={(e) => setEditInput(e.target.value)}
                          className="w-20 h-9 px-2 rounded-lg bg-[var(--siply-surface)] border border-[var(--siply-border)] text-right text-sm font-semibold tabular-nums text-[var(--siply-ink)]"
                          aria-label="修改毫升数"
                        />
                        <button
                          type="button"
                          onClick={handleSaveEdit}
                          className="w-9 h-9 rounded-lg bg-[var(--siply-brand)] text-[var(--siply-on-brand)] flex items-center justify-center"
                          aria-label="保存"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteEntry(entry.id);
                            setEditingEntry(null);
                          }}
                          className="w-9 h-9 rounded-lg bg-[var(--siply-surface-soft)] text-rose-600 dark:text-rose-400 flex items-center justify-center"
                          aria-label="删除"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingEntry(null)}
                          className="w-9 h-9 rounded-lg bg-[var(--siply-surface-soft)] text-[var(--siply-muted)] flex items-center justify-center"
                          aria-label="取消"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(entry)}
                      className="w-full min-h-[56px] flex items-center justify-between text-[15px] hover:bg-[var(--siply-surface-soft)]/50 transition-colors"
                    >
                      <span className="tabular-nums text-[var(--siply-ink)]">
                        {formatTimeHHMM(entry.timestamp)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums text-[var(--siply-muted)]">
                        <span>{entry.amountMl} ml</span>
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <p className="text-[13px] text-[var(--siply-muted)] pt-1">
        ✓ 达标 · 点日期看当天，点记录可编辑
      </p>
    </div>
  );
}
