import { motion } from 'motion/react';
import { MascotMood } from '../types/siply';

export const MASCOT_MOOD_META: Record<
  MascotMood,
  { code: string; label: string; caption: string }
> = {
  welcome: {
    code: 'HELLO',
    label: '欢迎',
    caption: '你好呀，忙的时候，我也会陪你记得喝口水。',
  },
  companion: {
    code: 'IDLE',
    label: '陪伴',
    caption: '慢慢来就好，我在这里安静陪着你。',
  },
  remind: {
    code: 'REMIND',
    label: '提醒',
    caption: '休息一下，喝口水吧。',
  },
  success: {
    code: 'SIP',
    label: '记录成功',
    caption: '记下啦，慢慢来就好。',
  },
  rest: {
    code: 'REST',
    label: '暂停',
    caption: '好的，先安静一会儿。',
  },
  achieved: {
    code: 'CHEER',
    label: '达成',
    caption: '今天的计划完成啦！',
  },
};

interface WaterDropMascotProps {
  mood: MascotMood;
  size?: number;
  className?: string;
}

export function WaterDropMascot({
  mood,
  size = 72,
  className = '',
}: WaterDropMascotProps) {
  const height = Math.round(size * 1.12);
  const isWelcome = mood === 'welcome';
  const isRemind = mood === 'remind';
  const isSuccess = mood === 'success';
  const isRest = mood === 'rest';
  const isAchieved = mood === 'achieved';

  // Left arm raised only on CHEER; right arm raised on HELLO, REMIND, CHEER
  const leftArmRaised = isAchieved;
  const rightArmRaised = isWelcome || isRemind || isAchieved;

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height }}
      animate={
        isSuccess
          ? { y: [0, -7, 0], scale: [1, 1.05, 1] }
          : isAchieved
            ? { y: [0, -5, 0] }
            : isRest
              ? { y: [0, 1.5, 0] }
              : { y: [0, -3, 0] }
      }
      transition={{
        duration: isSuccess ? 0.55 : isAchieved ? 1.8 : 3.2,
        repeat: isSuccess ? 1 : Infinity,
        ease: 'easeInOut',
      }}
      aria-label={`Siply 水滴伙伴 · ${MASCOT_MOOD_META[mood].label}`}
    >
      <svg
        width={size}
        height={height}
        viewBox="0 0 100 112"
        className="w-full h-full overflow-visible"
        role="img"
        aria-hidden="true"
      >
        {/* Body, arms, and feet matching 00 设计基础 */}
        <g
          fill="#B9E8F7"
          stroke="#5A8BA8"
          strokeWidth="2.8"
          strokeLinecap="round"
        >
          {/* Left arm */}
          {leftArmRaised ? (
            <ellipse
              cx="11"
              cy="64"
              rx="6"
              ry="10"
              transform="rotate(-35 11 64)"
            />
          ) : (
            <ellipse
              cx="11"
              cy="81"
              rx="6"
              ry="10"
              transform="rotate(35 11 81)"
            />
          )}

          {/* Right arm */}
          {rightArmRaised ? (
            <ellipse
              cx="89"
              cy="64"
              rx="6"
              ry="10"
              transform={
                isAchieved ? 'rotate(35 89 64)' : 'rotate(35 89 64)'
              }
            />
          ) : (
            <ellipse
              cx="89"
              cy="81"
              rx="6"
              ry="10"
              transform="rotate(-35 89 81)"
            />
          )}

          {/* Feet */}
          <ellipse cx="37" cy="101" rx="7" ry="9" />
          <ellipse cx="63" cy="101" rx="7" ry="9" />

          {/* Teardrop torso */}
          <path d="M54 4C57 20 90 40 90 69C90 90 72 101 50 101S10 90 10 69C10 44 36 20 54 4Z" />
        </g>

        {/* Crisp white shine arc */}
        <path
          d="M25 52q4-9 13-16"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Rosy cheeks */}
        <g fill="#F2B8B0">
          <circle cx="25" cy="75" r="6" />
          <circle cx="75" cy="75" r="6" />
        </g>

        {/* Facial expressions matching 00 设计基础 */}
        <g
          fill="none"
          stroke="#3F5F78"
          strokeWidth="2.8"
          strokeLinecap="round"
        >
          {isSuccess ? (
            <>
              <path d="M31 66q5-7 10 0M59 66q5-7 10 0" />
              <path d="M43 72q7 7 14 0" />
            </>
          ) : isRest ? (
            <>
              <path d="M31 63q5 6 10 0M59 63q5 6 10 0" />
              <path d="M45 75h10" />
            </>
          ) : isAchieved ? (
            <>
              <path d="M31 66q5-7 10 0M59 66q5-7 10 0" />
              <path d="M42 71q8 12 16 0Z" />
              <path d="M8 20v10M3 25h10M90 32v8M86 36h8" />
            </>
          ) : isRemind ? (
            <>
              <ellipse
                cx="36"
                cy="64"
                rx="3.6"
                ry="6.5"
                fill="#3F5F78"
                stroke="none"
              />
              <ellipse
                cx="64"
                cy="64"
                rx="3.6"
                ry="6.5"
                fill="#3F5F78"
                stroke="none"
              />
              <path d="M43 72q7 7 14 0" />
            </>
          ) : (
            <>
              <ellipse
                cx="36"
                cy="64"
                rx="3.6"
                ry="4.8"
                fill="#3F5F78"
                stroke="none"
              />
              <ellipse
                cx="64"
                cy="64"
                rx="3.6"
                ry="4.8"
                fill="#3F5F78"
                stroke="none"
              />
              <path d="M43 72q7 7 14 0" />
            </>
          )}
        </g>
      </svg>
    </motion.div>
  );
}
