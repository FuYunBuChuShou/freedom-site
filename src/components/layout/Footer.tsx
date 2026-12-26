import React from 'react';
import { ArrowUp, Compass, Sparkles } from 'lucide-react';
import { siteConfig } from '../../config/site';
import { useLocale } from '../../context/LocaleContext';
import { MagneticButton } from '../ui/MagneticButton';

export interface FooterProps {
  onScrollTop: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onScrollTop }) => {
  const { locale, pick } = useLocale();

  return (
    <footer className="relative overflow-hidden border-t border-white/[0.08] bg-gradient-to-b from-transparent via-[#040816]/70 to-[#030610]/95 px-6 pt-20 pb-24 sm:px-10 sm:pb-20 lg:px-16">
      {/* Top aurora horizon line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-[1px] w-[min(92%,76rem)] -translate-x-1/2"
        style={{
          backgroundImage:
            'linear-gradient(90deg, transparent 0%, rgba(34,245,208,0.55) 28%, rgba(56,189,248,0.55) 52%, rgba(251,191,36,0.45) 75%, transparent 100%)',
        }}
      />

      {/* Ambient bottom glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 h-64 w-[min(100%,64rem)] -translate-x-1/2 rounded-full blur-3xl"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at center, rgba(34,245,208,0.12) 0%, rgba(56,189,248,0.06) 45%, transparent 72%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl">
        {/* Upper cinema epilogue row */}
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-[11px] text-slate-300">
              <Compass className="h-3.5 w-3.5 text-[#22f5d0]" />
              <span className="font-mono-tech tracking-[0.16em] uppercase">
                {pick(siteConfig.brand.location)}
              </span>
            </div>

            <h2 className="font-serif-editorial mt-5 text-balance text-2xl leading-relaxed font-semibold text-white sm:text-3xl">
              {locale === 'zh'
                ? '星海没有围墙，愿你永远保有随时启程的自由。'
                : 'No border holds the starlight—may you always keep the freedom to set sail.'}
            </h2>

            <p className="mt-2.5 text-sm text-slate-400">
              {pick(siteConfig.brand.name)} · {pick(siteConfig.brand.tagline)}
            </p>
          </div>

          <MagneticButton
            variant="glass"
            size="lg"
            onClick={onScrollTop}
            ariaLabel={locale === 'zh' ? '重返苍穹顶部' : 'Return to top'}
            className="shrink-0"
          >
            <span>{locale === 'zh' ? '重返苍穹' : 'Return to Zenith'}</span>
            <ArrowUp className="h-4 w-4 text-[#22f5d0] transition-transform duration-300 group-hover:-translate-y-0.5" />
          </MagneticButton>
        </div>

        {/* Monumental Fading Watermark Wordmark */}
        <div
          aria-hidden="true"
          className="relative my-10 select-none overflow-hidden py-2 text-center sm:my-14"
        >
          <div
            className="font-display text-[clamp(4rem,16.5vw,14.5rem)] leading-[0.86] font-extrabold tracking-[0.06em] uppercase"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(248, 250, 252, 0.22) 0%, rgba(34, 245, 208, 0.14) 44%, rgba(56, 189, 248, 0.04) 76%, rgba(4, 7, 18, 0) 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            {siteConfig.brand.code}
          </div>
        </div>

        {/* Bottom Copyright & Customization Note */}
        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/[0.08] pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p className="text-slate-300/85">{pick(siteConfig.brand.copyright)}</p>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-1.5 text-[11px] text-slate-400">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
            <span>{pick(siteConfig.brand.customizeNote)}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
