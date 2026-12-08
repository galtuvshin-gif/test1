import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

export const SLIDE_MORPH_VARIANTS = {
  enter: (dir: number) => ({
    x: dir >= 0 ? 72 : -72,
    scale: 1.03,
    opacity: 0,
    filter: 'blur(4px)',
    zIndex: 2,
  }),
  center: {
    x: 0,
    scale: 1,
    opacity: 1,
    filter: 'blur(0px)',
    zIndex: 2,
  },
  exit: (dir: number) => ({
    x: dir >= 0 ? -56 : 56,
    scale: 0.965,
    opacity: 0,
    filter: 'blur(3px)',
    zIndex: 1,
  }),
};

export const REDUCED_SLIDE_VARIANTS = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0 },
};

interface AnimatedNumberProps {
  value: number;
  formatter: (val: number) => string;
  durationMs?: number;
  delayMs?: number;
  className?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  formatter,
  durationMs = 820,
  delayMs = 120,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState<number>(
    prefersReducedMotion ? value : 0
  );

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayValue(value);
      return;
    }

    let rafId = 0;
    let startTime: number | null = null;
    const timeoutId = window.setTimeout(() => {
      const tick = (now: number) => {
        if (startTime === null) startTime = now;
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        // Smooth easeOutQuart curve
        const eased = 1 - Math.pow(1 - progress, 4);
        setDisplayValue(value * eased);
        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          setDisplayValue(value);
        }
      };
      rafId = window.requestAnimationFrame(tick);
    }, delayMs);

    return () => {
      window.clearTimeout(timeoutId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [value, durationMs, delayMs, prefersReducedMotion]);

  return <span className={className}>{formatter(displayValue)}</span>;
};

interface AnimatedRadialRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
  fillColor?: string;
  label: string;
  sublabel: string;
  dark?: boolean;
  delay?: number;
}

export const AnimatedRadialRing: React.FC<AnimatedRadialRingProps> = ({
  percent,
  size = 112,
  strokeWidth = 10,
  trackColor = '#E2E8F0',
  fillColor = '#EA580C',
  label,
  sublabel,
  dark = false,
  delay = 0.2,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const targetOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={fillColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          initial={
            prefersReducedMotion
              ? { strokeDashoffset: targetOffset }
              : { strokeDashoffset: circumference }
          }
          animate={{ strokeDashoffset: targetOffset }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.95, delay, ease: EASE_OUT_EXPO }
          }
          strokeLinecap="butt"
        />
      </svg>
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.88 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.5, delay: delay + 0.14, ease: EASE_OUT_EXPO }
        }
        className="absolute inset-0 flex flex-col items-center justify-center text-center px-1"
      >
        <span
          className={`text-[18px] font-extrabold font-mono tabular-nums leading-none ${
            dark ? 'text-white' : 'text-[#0B2240]'
          }`}
        >
          {label}
        </span>
        <span className={`text-[10px] mt-1 ${dark ? 'text-slate-300' : 'text-slate-500'}`}>
          {sublabel}
        </span>
      </motion.div>
    </div>
  );
};

interface AnimatedBarProps {
  percent: number;
  colorClass?: string;
  colorHex?: string;
  delay?: number;
  className?: string;
}

export const AnimatedBar: React.FC<AnimatedBarProps> = ({
  percent,
  colorClass = 'bg-[#EA580C]',
  colorHex,
  delay = 0.25,
  className = 'h-full',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const widthPct = Math.max(0, Math.min(100, percent));

  return (
    <motion.div
      initial={prefersReducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: 0.72, delay, ease: EASE_OUT_EXPO }
      }
      style={{
        width: `${widthPct}%`,
        transformOrigin: 'left center',
        ...(colorHex ? { backgroundColor: colorHex } : {}),
      }}
      className={`${className} ${colorHex ? '' : colorClass}`}
    />
  );
};

export function useSlideAnim() {
  const prefersReducedMotion = useReducedMotion();

  return {
    prefersReducedMotion,
    rise: (delay = 0, y = 16) =>
      prefersReducedMotion
        ? {}
        : {
            initial: { opacity: 0, y, filter: 'blur(2px)' },
            animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
            transition: { duration: 0.52, delay, ease: EASE_OUT_EXPO },
          },
    slideX: (delay = 0, x = -18) =>
      prefersReducedMotion
        ? {}
        : {
            initial: { opacity: 0, x },
            animate: { opacity: 1, x: 0 },
            transition: { duration: 0.48, delay, ease: EASE_OUT_EXPO },
          },
    pop: (delay = 0) =>
      prefersReducedMotion
        ? {}
        : {
            initial: { opacity: 0, scale: 0.94, y: 10 },
            animate: { opacity: 1, scale: 1, y: 0 },
            transition: { duration: 0.5, delay, ease: EASE_OUT_EXPO },
          },
    lineX: (delay = 0.1) =>
      prefersReducedMotion
        ? {}
        : {
            initial: { scaleX: 0 },
            animate: { scaleX: 1 },
            transition: { duration: 0.65, delay, ease: EASE_OUT_EXPO },
          },
    lineY: (delay = 0.1) =>
      prefersReducedMotion
        ? {}
        : {
            initial: { scaleY: 0 },
            animate: { scaleY: 1 },
            transition: { duration: 0.55, delay, ease: EASE_OUT_EXPO },
          },
  };
}
