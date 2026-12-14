import { motion } from 'motion/react';
import { MascotMood } from '../types/siply';
import { WaterDropMascot } from './WaterDropMascot';

interface WaterVesselProps {
  intakeMl: number;
  goalMl: number;
  mood: MascotMood;
  justLogged?: boolean;
}

export function WaterVessel({
  intakeMl,
  goalMl,
  mood,
  justLogged = false,
}: WaterVesselProps) {
  const safeGoal = Math.max(goalMl, 100);
  const progress = Math.min(Math.max(intakeMl / safeGoal, 0), 1.05);
  const isEmpty = intakeMl === 0;

  // Map 0..1.05 progress into vertical translation inside the 300px cup SVG
  // Empty -> y = 285 (below bottom); 58% -> y = 128; 100%+ -> y = 18
  const fillTranslateY = isEmpty ? 285 : Math.round(258 - progress * 224);

  return (
    <div className="relative w-full flex items-center justify-center py-2">
      <div className="relative w-[240px] h-[300px]">
        <svg
          role="img"
          aria-label={`今日已记录 ${intakeMl} 毫升，目标 ${safeGoal} 毫升，完成 ${Math.round(
            (intakeMl / safeGoal) * 100
          )}%`}
          width="240"
          height="300"
          viewBox="0 0 240 300"
          className="w-[240px] h-[300px]"
        >
          <defs>
            <clipPath id="siply-cup-clip">
              <path d="M12 6L37 270Q39 288 58 288H182Q201 288 203 270L228 6Z" />
            </clipPath>
          </defs>

          <g clipPath="url(#siply-cup-clip)">
            {!isEmpty && (
              <g
                className="transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ transform: `translateY(${fillTranslateY}px)` }}
              >
                {/* Top translucent wave */}
                <g className="animate-wave-reverse" style={{ opacity: 0.55 }}>
                  <path
                    d="M0 0q60 -16 120 0t120 0t120 0t120 0V320H0Z"
                    style={{ fill: 'var(--siply-water)' }}
                  />
                </g>

                {/* Middle main wave */}
                <g className="animate-wave-slow">
                  <path
                    d="M0 14q60 16 120 0t120 0t120 0t120 0V320H0Z"
                    style={{ fill: 'var(--siply-water)' }}
                  />
                </g>

                {/* Deeper base wave */}
                <path
                  d="M0 52q60 -14 120 0t120 0V320H0Z"
                  style={{ fill: 'var(--siply-water-deep)' }}
                />
              </g>
            )}
          </g>

          {/* Falling splash drop when logging */}
          {justLogged && (
            <motion.circle
              cx="120"
              cy="96"
              r="7"
              initial={{ cy: 48, opacity: 0.9 }}
              animate={{ cy: 136, opacity: 0 }}
              transition={{ duration: 0.55, ease: 'easeIn' }}
              style={{ fill: 'var(--siply-water-deep)' }}
            />
          )}

          {/* Tapered glass cup outline matching 05 今日首页 */}
          <path
            d="M8 4L33 272Q35 293 58 293H182Q205 293 207 272L232 4"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            style={{ stroke: 'var(--siply-ink)' }}
          />
        </svg>

        {/* Mascot perched on bottom-right of cup matching 05 今日首页 */}
        <div className="absolute -right-[52px] bottom-1">
          <WaterDropMascot mood={mood} size={72} />
        </div>
      </div>
    </div>
  );
}
