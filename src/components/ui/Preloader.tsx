import React, { useEffect, useRef, useState } from 'react';
import { siteConfig } from '../../config/site';
import { useLocale } from '../../context/LocaleContext';

export interface PreloaderProps {
  onDone?: () => void;
}

const TOTAL_PROGRESS_MS = 820;
const FADE_OUT_MS = 320;
const FAILSAFE_MS = 1450;

export const Preloader: React.FC<PreloaderProps> = ({ onDone }) => {
  const { pick } = useLocale();
  const [progress, setProgress] = useState(0);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isMounted, setIsMounted] = useState(true);
  const doneCalledRef = useRef(false);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const finishOnce = () => {
      if (doneCalledRef.current) return;
      doneCalledRef.current = true;
      setIsMounted(false);
      onDoneRef.current?.();
    };

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setProgress(100);
      setIsLeaving(true);
      const quickTimer = window.setTimeout(finishOnce, 180);
      return () => window.clearTimeout(quickTimer);
    }

    let rafId = 0;
    let fadeTimer = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / TOTAL_PROGRESS_MS);
      // Expo ease-out progression so numbers feel silky and deliberate
      const eased = ratio === 1 ? 1 : 1 - Math.pow(2, -9 * ratio);
      const nextValue = Math.min(100, Math.round(eased * 100));
      setProgress(nextValue);

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setProgress(100);
        setIsLeaving(true);
        fadeTimer = window.setTimeout(finishOnce, FADE_OUT_MS);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    // Hard failsafe ensures the preloader never stalls even if tab throttles rAF
    const failsafeTimer = window.setTimeout(() => {
      setProgress(100);
      setIsLeaving(true);
      window.setTimeout(finishOnce, 120);
    }, FAILSAFE_MS);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(failsafeTimer);
    };
  }, []);

  if (!isMounted) return null;

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress / 100);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading cosmic universe"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#040712] transition-all duration-300 ease-out ${
        isLeaving
          ? 'pointer-events-none scale-[1.03] opacity-0 blur-[6px]'
          : 'scale-100 opacity-100 blur-0'
      }`}
    >
      {/* Ambient aurora radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(34, 245, 208, 0.16) 0%, rgba(56, 189, 248, 0.08) 28%, rgba(168, 85, 247, 0.05) 48%, rgba(4, 7, 18, 0) 72%)',
        }}
      />
      <div aria-hidden="true" className="film-grain pointer-events-none absolute inset-0 opacity-[0.06]" />

      {/* Central orbital ring + star emblem */}
      <div className="relative flex flex-col items-center">
        <div className="relative flex h-36 w-36 items-center justify-center">
          {/* Outer faint dashed orbit */}
          <svg
            viewBox="0 0 144 144"
            className="absolute inset-0 h-full w-full animate-[spin_14s_linear_infinite]"
            aria-hidden="true"
          >
            <circle
              cx="72"
              cy="72"
              r="66"
              fill="none"
              stroke="rgba(148, 226, 255, 0.16)"
              strokeWidth="1"
              strokeDasharray="3 7"
            />
            <circle cx="72" cy="6" r="2.2" fill="#22f5d0" />
            <circle cx="138" cy="72" r="1.6" fill="#fbbf24" opacity="0.85" />
          </svg>

          {/* Progress aurora arc */}
          <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90" aria-hidden="true">
            <defs>
              <linearGradient id="preloaderAuroraStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#22f5d0" />
                <stop offset="52%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#fbbf24" />
              </linearGradient>
            </defs>
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke="rgba(148, 163, 184, 0.14)"
              strokeWidth="1.5"
            />
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke="url(#preloaderAuroraStroke)"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{
                filter: 'drop-shadow(0 0 8px rgba(34, 245, 208, 0.65))',
              }}
            />
          </svg>

          {/* Center four-point aurora star */}
          <div className="absolute flex items-center justify-center">
            <svg viewBox="0 0 32 32" className="h-8 w-8 text-[#22f5d0]" aria-hidden="true">
              <path
                d="M16 1.5L18.7 13.3L30.5 16L18.7 18.7L16 30.5L13.3 18.7L1.5 16L13.3 13.3L16 1.5Z"
                fill="url(#preloaderStarFill)"
                style={{ filter: 'drop-shadow(0 0 12px rgba(34, 245, 208, 0.8))' }}
              />
              <defs>
                <linearGradient id="preloaderStarFill" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f8fafc" />
                  <stop offset="50%" stopColor="#22f5d0" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>

        {/* Brand wordmark */}
        <div className="mt-7 text-center">
          <div className="font-display aurora-text text-3xl font-extrabold tracking-[0.34em] sm:text-4xl pl-[0.34em]">
            {siteConfig.brand.code}
          </div>
          <p className="mt-2 text-xs tracking-[0.26em] text-slate-400/90 uppercase">
            {pick(siteConfig.brand.tagline)}
          </p>
        </div>

        {/* Hairline aurora progress bar + readout */}
        <div className="mt-7 w-56 sm:w-64">
          <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full origin-left rounded-full"
              style={{
                transform: `scaleX(${progress / 100})`,
                background: 'linear-gradient(90deg, #22f5d0 0%, #38bdf8 55%, #fbbf24 100%)',
                boxShadow: '0 0 14px rgba(34, 245, 208, 0.75)',
              }}
            />
          </div>
          <div className="font-mono-tech mt-2.5 flex items-center justify-between text-[11px] tracking-[0.2em] text-slate-400">
            <span>AWAKENING HORIZON</span>
            <span className="text-[#22f5d0]">{String(progress).padStart(2, '0')}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};
