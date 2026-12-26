import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowDown, ArrowUpRight, Radio, Sparkles } from 'lucide-react';
import { siteConfig } from '../../config/site';
import { useLocale } from '../../context/LocaleContext';
import type { SectionId } from '../../utils/scrollStore';
import { MagneticButton } from '../ui/MagneticButton';

export interface HeroSectionProps {
  onNavigate: (id: SectionId) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigate }) => {
  const { locale, pick } = useLocale();
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-hero-reveal]',
        {
          y: 26,
          opacity: 0.01,
          filter: 'blur(6px)',
        },
        {
          y: 0,
          opacity: 1,
          filter: 'blur(0px)',
          duration: 0.95,
          stagger: 0.09,
          delay: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,filter',
        }
      );
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-x-clip px-6 pt-28 pb-16 sm:px-10 sm:pt-32 sm:pb-16 lg:px-16"
    >
      {/* Subtle left-side readability vignette only — keeping right 42%+ completely clear for the 3D Prism Wings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-full lg:w-[60%]"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 80% 70% at 18% 48%, rgba(4, 7, 18, 0.56) 0%, rgba(4, 7, 18, 0.18) 58%, transparent 100%)',
        }}
      />

      {/* Top Spacer / Coordinate Whisper */}
      <div className="relative z-10 mx-auto w-full max-w-7xl pt-2">
        <div
          data-hero-reveal
          className="flex flex-wrap items-center gap-3"
        >
          <div className="glass-pill inline-flex items-center gap-2.5 rounded-full px-4 py-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#22f5d0]" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#22f5d0] shadow-[0_0_10px_#22f5d0]" />
            </span>
            <span className="font-mono-tech text-[11px] font-medium tracking-[0.2em] text-slate-200 uppercase">
              {pick(siteConfig.hero.eyebrow)}
            </span>
          </div>

          <span className="font-mono-tech hidden items-center gap-2 text-[11px] tracking-[0.18em] text-slate-400/90 uppercase sm:inline-flex">
            <span className="h-[1px] w-6 bg-gradient-to-r from-[#22f5d0]/60 to-transparent" />
            {pick(siteConfig.brand.location)}
          </span>
        </div>
      </div>

      {/* Main Asymmetric Cinema Poster Composition: Left typography with generous right breathing room for 3D sculpture */}
      <div className="relative z-10 mx-auto my-auto grid w-full max-w-7xl grid-cols-1 items-center py-8 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7 xl:col-span-7">
          {/* Monumental Display Title — calibrated for wide Syne glyphs at both 390px and 1440px */}
          <h1 className="font-display w-full select-none">
            <span
              data-hero-reveal
              className="aurora-text block w-fit max-w-full whitespace-nowrap pr-2 text-[clamp(2.05rem,9.6vw,3.35rem)] leading-[0.94] font-extrabold tracking-[-0.02em] md:text-[clamp(3.3rem,6vw,4.7rem)] lg:text-[clamp(3.5rem,5.2vw,5.15rem)]"
            >
              {siteConfig.hero.titleLine1}
            </span>
            <span
              data-hero-reveal
              className="aurora-stroke-text mt-1.5 block w-fit max-w-full whitespace-nowrap pl-0 pr-2 text-[clamp(1.98rem,9.2vw,3.25rem)] leading-[0.96] font-extrabold tracking-[0.01em] sm:pl-4 md:text-[clamp(3.2rem,5.8vw,4.55rem)] lg:pl-7 lg:text-[clamp(3.35rem,5vw,4.95rem)]"
            >
              {siteConfig.hero.titleLine2}
            </span>
          </h1>

          {/* Editorial Tagline Accent */}
          <div data-hero-reveal className="mt-5 flex items-center gap-3.5">
            <span className="h-[1px] w-10 shrink-0 bg-gradient-to-r from-[#22f5d0] via-[#38bdf8] to-transparent sm:w-14" />
            <span className="font-serif-editorial text-sm tracking-[0.22em] text-[#bae6fd]/90 sm:text-base">
              {pick(siteConfig.brand.name)} — {pick(siteConfig.brand.tagline)}
            </span>
          </div>

          {/* Poetic Bilingual Subtitle */}
          <p
            data-hero-reveal
            className="mt-5 max-w-2xl whitespace-pre-line text-balance text-base leading-[1.85] font-light text-slate-200/88 sm:text-[17px]"
          >
            {pick(siteConfig.hero.subtitle)}
          </p>

          {/* Dual Magnetic CTAs */}
          <div data-hero-reveal className="mt-9 flex flex-wrap items-center gap-4">
            <MagneticButton
              variant="primary"
              size="lg"
              onClick={() => onNavigate('works')}
            >
              <span>{pick(siteConfig.hero.ctaPrimary)}</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </MagneticButton>

            <MagneticButton
              variant="glass"
              size="lg"
              onClick={() => onNavigate('playground')}
            >
              <Sparkles className="h-4 w-4 text-[#22f5d0] transition-transform duration-500 group-hover:rotate-12" />
              <span>{pick(siteConfig.hero.ctaSecondary)}</span>
            </MagneticButton>
          </div>
        </div>

        {/* Right 5 columns intentionally transparent so the live 3D Prism Wings sculpture breathes unobstructed */}
        <div aria-hidden="true" className="hidden lg:col-span-5 lg:block" />
      </div>

      {/* Bottom Bar: Breathing Scroll Star Anchor + Live WebGL Aurora Badge */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
        {/* Breathing Scroll Star Indicator */}
        <button
          type="button"
          onClick={() => onNavigate('manifesto')}
          data-cursor="pointer"
          data-hero-reveal
          className="group flex items-center gap-3.5 text-left focus-visible:outline-none"
        >
          <span className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] backdrop-blur-md transition-all duration-300 group-hover:border-[#22f5d0]/60 group-hover:shadow-[0_0_24px_rgba(34,245,208,0.3)]">
            <span className="animate-pulse-ring pointer-events-none absolute inset-0 rounded-full border border-[#22f5d0]/40" />
            <ArrowDown className="h-4 w-4 text-[#22f5d0] transition-transform duration-300 group-hover:translate-y-0.5" />
          </span>
          <span className="flex flex-col">
            <span className="font-mono-tech text-[10px] tracking-[0.22em] text-[#22f5d0]/85 uppercase">
              {locale === 'zh' ? '启程坐标 · 01' : 'ASCEND · ACT 01'}
            </span>
            <span className="mt-0.5 text-xs font-medium tracking-wide text-slate-300 transition-colors group-hover:text-white">
              {pick(siteConfig.hero.scrollHint)}
            </span>
          </span>
        </button>

        {/* Bottom-Right Real-time WebGL Aurora Badge (with clearance for floating mini-player) */}
        <div
          data-hero-reveal
          className="glass-pill mb-14 inline-flex items-center gap-3 self-end rounded-full px-4 py-2 md:mr-14 md:mb-0"
        >
          <span className="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#22f5d0]/12 text-[#22f5d0]">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
          </span>
          <div className="flex flex-col">
            <span className="font-mono-tech text-[10px] font-medium tracking-[0.18em] text-slate-100 uppercase">
              {pick(siteConfig.hero.badgeLabel)}
            </span>
            <span className="font-mono-tech hidden text-[9px] tracking-[0.16em] text-slate-400 uppercase md:inline">
              {locale === 'zh' ? '移动鼠标与苍穹棱镜共振' : 'MOVE CURSOR TO RESONATE'}
            </span>
            <span className="font-mono-tech inline text-[9px] tracking-[0.16em] text-slate-400 uppercase md:hidden">
              {locale === 'zh' ? '轻触屏幕与苍穹共振' : 'TOUCH TO RESONATE'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
