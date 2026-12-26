import React from 'react';
import { Sparkles, Radio } from 'lucide-react';
import { siteConfig } from '../../config/site';
import { useLocale } from '../../context/LocaleContext';
import { useAudio } from '../../context/AudioContext';
import { ParticleAtelier } from '../playground/ParticleAtelier';
import { AmbientDeck } from '../playground/AmbientPlayer';

export const PlaygroundSection: React.FC = () => {
  const { locale, pick } = useLocale();
  const { isPlaying } = useAudio();

  return (
    <section
      id="playground"
      className="relative mx-auto w-full max-w-7xl px-5 py-24 sm:px-8 sm:py-32 lg:px-12"
    >
      {/* 章节叙事标题区 */}
      <div className="mb-10 flex flex-col gap-6 lg:mb-14 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2.5">
            <span className="h-[1px] w-7 bg-gradient-to-r from-[#22f5d0] to-transparent" />
            <span className="font-mono-tech text-xs font-medium uppercase tracking-[0.26em] text-[#22f5d0]">
              {pick(siteConfig.playground.eyebrow)}
            </span>
          </div>

          <h2 className="font-display text-balance text-3xl leading-[1.15] font-bold tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
            {pick(siteConfig.playground.heading)}
          </h2>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300/85 sm:text-base">
            {pick(siteConfig.playground.subheading)}
          </p>
        </div>

        {/* 声光共振实时微胶囊 */}
        <div className="flex items-center gap-2 self-start lg:self-end">
          <div
            className={`glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs transition-all duration-500 ${
              isPlaying
                ? 'border-[#22f5d0]/45 text-[#22f5d0] shadow-[0_0_24px_-8px_rgba(34,245,208,0.55)]'
                : 'text-slate-300'
            }`}
          >
            {isPlaying ? (
              <Radio className="h-3.5 w-3.5 animate-pulse text-[#22f5d0]" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-[#38bdf8]" />
            )}
            <span className="font-mono-tech tracking-wide">
              {isPlaying
                ? locale === 'zh'
                  ? '声光同频共振已开启'
                  : 'Audio-Visual Resonance Active'
                : locale === 'zh'
                  ? '实时 3D 粒子 · 2000+ 星尘'
                  : 'Real-Time 3D Stardust · 2000+ Nodes'}
            </span>
          </div>
        </div>
      </div>

      {/* 全宽沉浸交互画布 + 氛围声景台 */}
      <div className="space-y-6 sm:space-y-8">
        <ParticleAtelier />
        <AmbientDeck />
      </div>
    </section>
  );
};
