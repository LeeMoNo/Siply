import { ArrowLeft } from 'lucide-react';
import { MascotMood } from '../types/siply';
import { MASCOT_MOOD_META, WaterDropMascot } from './WaterDropMascot';

interface DesignFoundationViewProps {
  onBack: () => void;
}

const MOODS: MascotMood[] = [
  'welcome',
  'companion',
  'remind',
  'success',
  'rest',
  'achieved',
];

const LIGHT_SWATCHES = [
  { name: 'Brand', hex: '#176D78' },
  { name: 'Ink', hex: '#183B3E' },
  { name: 'Canvas', hex: '#FAF9F4' },
  { name: 'Water', hex: '#A8DCE6' },
  { name: 'Deep', hex: '#8CCFDB' },
  { name: 'Mint', hex: '#DDEFE8' },
  { name: '次级', hex: '#596E70' },
  { name: '分割', hex: '#E5E9E3' },
];

const DARK_SWATCHES = [
  { name: '背景', hex: '#102D31' },
  { name: 'Surface', hex: '#183C40' },
  { name: '主操作', hex: '#78CBD0' },
  { name: 'Water', hex: '#327F89' },
];

export function DesignFoundationView({ onBack }: DesignFoundationViewProps) {
  return (
    <div className="flex flex-col px-6 pt-[52px] pb-6 space-y-4 bg-[var(--siply-bg)]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 -ml-2 rounded-full inline-flex items-center justify-center text-[var(--siply-brand)] hover:bg-[var(--siply-surface-soft)]"
            aria-label="返回今日首页"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-[22px] font-semibold text-[var(--siply-ink)]">
            水滴伙伴与色板
          </h1>
        </div>
      </div>

      {/* 6-state Mascot grid */}
      <div className="grid grid-cols-3 gap-4 text-center text-xs text-[var(--siply-ink)]">
        {MOODS.map((mood) => (
          <div key={mood} className="flex flex-col items-center gap-1.5">
            <WaterDropMascot mood={mood} size={64} />
            <span className="font-medium">
              {MASCOT_MOOD_META[mood].code} {MASCOT_MOOD_META[mood].label}
            </span>
          </div>
        ))}
      </div>

      {/* Light Palette */}
      <div className="space-y-2 pt-2">
        <div className="text-[13px] font-bold text-[var(--siply-brand)]">
          浅色
        </div>
        <div className="grid grid-cols-4 gap-2 text-xs text-[var(--siply-ink)]">
          {LIGHT_SWATCHES.map((s) => (
            <div key={s.name}>
              <div
                className="h-10 rounded-[14px] border border-[var(--siply-border)] mb-1"
                style={{ background: s.hex }}
              />
              <div className="font-medium">{s.name}</div>
              <div className="text-[11px] text-[var(--siply-muted)] tabular-nums">
                {s.hex}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dark Palette */}
      <div className="space-y-2 pt-1">
        <div className="text-[13px] font-bold text-[var(--siply-brand)]">
          深色
        </div>
        <div className="grid grid-cols-4 gap-2 text-xs text-[var(--siply-ink)]">
          {DARK_SWATCHES.map((s) => (
            <div key={s.name}>
              <div
                className="h-10 rounded-[14px] border border-[var(--siply-border)] mb-1"
                style={{ background: s.hex }}
              />
              <div className="font-medium">{s.name}</div>
              <div className="text-[11px] text-[var(--siply-muted)] tabular-nums">
                {s.hex}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Typography scale */}
      <div className="space-y-1.5 pt-1">
        <div className="text-[13px] font-bold text-[var(--siply-brand)]">
          字号 / 行高
        </div>
        <p className="text-sm leading-relaxed text-[var(--siply-muted)] tabular-nums">
          总量 32/38 · H1 24/30 · H2 18/26
          <br />
          正文 16/24 · 辅助 14/20 · 按钮 15/20
        </p>
      </div>
    </div>
  );
}
