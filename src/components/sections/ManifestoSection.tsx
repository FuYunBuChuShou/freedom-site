import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { siteConfig } from '../../config/site';
import { useLocale } from '../../context/LocaleContext';
import type { ManifestoPillar, ManifestoStat } from '../../types/site';

gsap.registerPlugin(ScrollTrigger);

interface PillarCardProps {
  pillar: ManifestoPillar;
}

const PillarCard: React.FC<PillarCardProps> = ({ pillar }) => {
  const { pick } = useLocale();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [pointer, setPointer] = useState({ x: 50, y: 50, active: false });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPointer({ x, y, active: true });
  };

  const handlePointerLeave = () => {
    setPointer((prev) => ({ ...prev, active: false }));
  };

  return (
    <article
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="glass-panel group relative overflow-hidden rounded-3xl p-7 transition-all duration-500 hover:-translate-y-1.5 sm:p-8"
      style={{
        borderColor: pointer.active ? `${pillar.accent}55` : undefined,
      }}
    >
      {/* Interactive pointer-tracking aurora edge & surface glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-3xl transition-opacity duration-300"
        style={{
          opacity: pointer.active ? 1 : 0,
          backgroundImage: `radial-gradient(360px circle at ${pointer.x}% ${pointer.y}%, ${pillar.accent}2c, transparent 62%)`,
        }}
      />

      {/* Subtle accent corner light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 h-44 w-44 rounded-full opacity-20 blur-3xl transition-opacity duration-500 group-hover:opacity-40"
        style={{ backgroundColor: pillar.accent }}
      />

      <div className="relative z-10 flex h-full flex-col">
        <div className="flex items-center justify-between">
          <span
            className="font-display flex h-10 w-10 items-center justify-center rounded-2xl border text-sm font-bold"
            style={{
              borderColor: `${pillar.accent}45`,
              backgroundColor: `${pillar.accent}14`,
              color: pillar.accent,
              boxShadow: `0 0 24px -6px ${pillar.accent}66`,
            }}
          >
            {pillar.index}
          </span>
          <span className="font-mono-tech text-[10px] tracking-[0.2em] text-slate-400 uppercase">
            {pick(pillar.subtitle)}
          </span>
        </div>

        <h3 className="font-display mt-7 text-2xl font-bold tracking-tight text-white">
          {pick(pillar.title)}
        </h3>

        <p className="mt-3.5 flex-1 text-sm leading-[1.85] text-slate-300/85 sm:text-[15px]">
          {pick(pillar.body)}
        </p>

        {/* Bottom luminous energy hairline */}
        <div className="mt-7 h-[2px] w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full w-1/3 rounded-full transition-all duration-700 group-hover:w-full"
            style={{
              backgroundImage: `linear-gradient(90deg, ${pillar.accent}, transparent)`,
              boxShadow: `0 0 12px ${pillar.accent}`,
            }}
          />
        </div>
      </div>
    </article>
  );
};

interface StatCounterProps {
  stat: ManifestoStat;
  active: boolean;
}

const StatCounter: React.FC<StatCounterProps> = ({ stat, active }) => {
  const { pick } = useLocale();
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!active) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setDisplayValue(stat.value);
      return;
    }

    let rafId = 0;
    const duration = 1250;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const next = stat.value * eased;
      setDisplayValue(next);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(stat.value);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, stat.value]);

  const decimals = stat.decimals ?? 0;
  const formatted =
    decimals > 0
      ? displayValue.toFixed(decimals)
      : Math.round(displayValue).toLocaleString('en-US');

  const trimmedSuffix = stat.suffix.trim();
  const isSymbolSuffix = trimmedSuffix === '+' || trimmedSuffix === '%';

  return (
    <div className="glass-panel relative overflow-hidden rounded-2xl px-6 py-6 text-left transition-colors duration-300 hover:border-[#22f5d0]/30">
      <div className="font-display flex flex-wrap items-baseline tracking-tight">
        <span className="aurora-text text-3xl font-extrabold sm:text-4xl">
          {formatted}
        </span>
        {trimmedSuffix && (
          <span
            className={
              isSymbolSuffix
                ? 'ml-1 text-2xl font-bold text-[#22f5d0] sm:text-3xl'
                : 'ml-1.5 text-base font-semibold tracking-wide text-[#7dd3fc] sm:text-lg'
            }
            style={{ textShadow: '0 0 16px rgba(34, 245, 208, 0.35)' }}
          >
            {trimmedSuffix}
          </span>
        )}
      </div>
      <p className="mt-2 text-xs tracking-wide text-slate-300/80 sm:text-[13px]">
        {pick(stat.label)}
      </p>
    </div>
  );
};

export const ManifestoSection: React.FC = () => {
  const { locale, pick } = useLocale();
  const sectionRef = useRef<HTMLElement | null>(null);
  const statsRef = useRef<HTMLDivElement | null>(null);
  const [statsVisible, setStatsVisible] = useState(false);

  // ScrollTrigger cinematic line-by-line illumination (safe 0.28 -> 1 opacity)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      const lineNodes = gsap.utils.toArray<HTMLElement>('[data-manifesto-line]');

      lineNodes.forEach((lineEl) => {
        gsap.fromTo(
          lineEl,
          {
            opacity: 0.28,
            y: 14,
          },
          {
            opacity: 1,
            y: 0,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: lineEl,
              start: 'top 86%',
              end: 'top 46%',
              scrub: 0.55,
            },
          }
        );

        const dotEl = lineEl.querySelector<HTMLElement>('[data-manifesto-dot]');
        if (dotEl) {
          gsap.fromTo(
            dotEl,
            { scale: 0.55, opacity: 0.35 },
            {
              scale: 1,
              opacity: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: lineEl,
                start: 'top 82%',
                end: 'top 48%',
                scrub: 0.5,
              },
            }
          );
        }
      });
    }, el);

    return () => ctx.revert();
  }, [locale]);

  // IntersectionObserver for stat beacon count-up
  useEffect(() => {
    const target = statsRef.current;
    if (!target) return;

    if (typeof IntersectionObserver === 'undefined') {
      setStatsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStatsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="manifesto"
      ref={sectionRef}
      className="relative px-6 py-28 sm:px-10 sm:py-36 lg:px-16"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section Eyebrow & Heading */}
        <div className="max-w-4xl">
          <div className="inline-flex items-center gap-3">
            <span className="h-[1px] w-8 bg-gradient-to-r from-[#22f5d0] to-transparent" />
            <span className="font-mono-tech text-xs font-medium tracking-[0.24em] text-[#22f5d0] uppercase">
              {pick(siteConfig.manifesto.eyebrow)}
            </span>
          </div>

          <h2 className="font-display mt-5 text-3xl leading-[1.2] font-bold tracking-tight text-white sm:text-5xl">
            {pick(siteConfig.manifesto.heading)}
          </h2>
        </div>

        {/* Cinematic Line-by-Line Illuminated Manifesto */}
        <div className="relative mt-14 border-l border-white/[0.09] pl-6 sm:mt-16 sm:pl-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 -left-[1px] w-[1px]"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(34,245,208,0.65) 0%, rgba(56,189,248,0.35) 55%, rgba(251,191,36,0.5) 100%)',
            }}
          />

          <div className="space-y-7 sm:space-y-9">
            {siteConfig.manifesto.lines.map((line, index) => {
              const isLast = index === siteConfig.manifesto.lines.length - 1;
              return (
                <div
                  key={index}
                  data-manifesto-line
                  className="relative flex items-start gap-4 sm:gap-6"
                  style={{ opacity: 0.92 }}
                >
                  <span
                    data-manifesto-dot
                    aria-hidden="true"
                    className="mt-3.5 -ml-[30px] h-2.5 w-2.5 shrink-0 rounded-full sm:-ml-[46px]"
                    style={{
                      backgroundColor: isLast ? '#fbbf24' : '#22f5d0',
                      boxShadow: isLast
                        ? '0 0 14px rgba(251, 191, 36, 0.9)'
                        : '0 0 14px rgba(34, 245, 208, 0.85)',
                    }}
                  />

                  <span className="font-mono-tech mt-2.5 hidden text-xs text-slate-500 sm:inline">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <p
                    className={`${
                      locale === 'zh' ? 'font-serif-editorial' : 'font-display'
                    } ${
                      isLast ? 'aurora-text font-bold' : 'font-medium text-slate-100'
                    } text-2xl leading-[1.52] tracking-tight sm:text-4xl lg:text-[2.6rem]`}
                  >
                    {pick(line)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3 Dimensional Freedom Pillars */}
        <div className="mt-20 grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-7">
          {siteConfig.manifesto.pillars.map((pillar) => (
            <PillarCard key={pillar.id} pillar={pillar} />
          ))}
        </div>

        {/* 4 Beacon Statistics with Scroll Count-up */}
        <div
          ref={statsRef}
          className="mt-12 grid grid-cols-2 gap-4 sm:mt-14 lg:grid-cols-4 lg:gap-6"
        >
          {siteConfig.manifesto.stats.map((stat, idx) => (
            <StatCounter key={idx} stat={stat} active={statsVisible} />
          ))}
        </div>
      </div>
    </section>
  );
};
