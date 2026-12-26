import React, { useEffect, useRef, useState } from 'react';
import { Menu, Sparkles, X, Zap } from 'lucide-react';
import { siteConfig } from '../../config/site';
import { useLocale } from '../../context/LocaleContext';
import { scrollStore, type QualityMode, type SectionId } from '../../utils/scrollStore';

export interface NavbarProps {
  activeSection: SectionId;
  isAudioPlaying: boolean;
  onToggleAudio: () => void;
  quality: QualityMode;
  onToggleQuality: () => void;
  onNavigate: (id: SectionId) => void;
}

const NAV_ITEMS: { id: SectionId; index: string; label: { zh: string; en: string } }[] = [
  { id: 'manifesto', index: '01', label: { zh: '自由宣言', en: 'Manifesto' } },
  { id: 'works', index: '02', label: { zh: '精选作品', en: 'Works' } },
  { id: 'playground', index: '03', label: { zh: '自由星画', en: 'Playground' } },
  { id: 'contact', index: '04', label: { zh: '星际回响', en: 'Contact' } },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeSection,
  isAudioPlaying,
  onToggleAudio,
  quality,
  onToggleQuality,
  onNavigate,
}) => {
  const { locale, toggleLocale, pick } = useLocale();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  // Zero-re-render 60fps aurora progress line driven directly from scrollStore.progress
  useEffect(() => {
    let rafId = 0;
    let lastScrolled = false;

    const update = () => {
      const p = Math.max(0, Math.min(1, scrollStore.progress || 0));
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      const nextScrolled = window.scrollY > 36 || p > 0.015;
      if (nextScrolled !== lastScrolled) {
        lastScrolled = nextScrolled;
        setScrolled(nextScrolled);
      }

      rafId = window.requestAnimationFrame(update);
    };

    rafId = window.requestAnimationFrame(update);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const handleNavClick = (id: SectionId) => {
    setDrawerOpen(false);
    onNavigate(id);
  };

  return (
    <header
      className={`fixed top-0 right-0 left-0 z-50 transition-all duration-500 ${
        scrolled ? 'px-3 pt-3 sm:px-6 sm:pt-3.5' : 'px-4 pt-4 sm:px-8 sm:pt-5'
      }`}
    >
      <nav
        aria-label="Primary Navigation"
        className={`relative mx-auto flex max-w-7xl items-center justify-between overflow-hidden rounded-full transition-all duration-500 ${
          scrolled
            ? 'glass-pill border-[#94e2ff]/20 px-4 py-2.5 shadow-[0_20px_50px_-16px_rgba(0,0,0,0.75)] sm:px-5'
            : 'border border-white/[0.08] bg-[#060b1a]/38 px-4 py-3 backdrop-blur-xl sm:px-6'
        }`}
      >
        {/* Left: Brand Starburst Emblem */}
        <button
          type="button"
          onClick={() => handleNavClick('hero')}
          data-cursor="pointer"
          aria-label={locale === 'zh' ? '返回顶部' : 'Scroll to top'}
          className="group flex items-center gap-2.5 text-left focus-visible:outline-none"
        >
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full border border-[#22f5d0]/30 bg-[#071127]/80 transition-all duration-300 group-hover:border-[#22f5d0]/75 group-hover:shadow-[0_0_18px_rgba(34,245,208,0.45)]">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 text-[#22f5d0] transition-transform duration-700 group-hover:rotate-90"
              aria-hidden="true"
            >
              <path
                d="M12 1.5L14.2 9.8L22.5 12L14.2 14.2L12 22.5L9.8 14.2L1.5 12L9.8 9.8L12 1.5Z"
                fill="currentColor"
              />
            </svg>
          </span>
          <span className="flex flex-col">
            <span className="font-display text-sm font-bold tracking-[0.24em] text-white transition-colors group-hover:text-[#22f5d0] sm:text-[15px]">
              {siteConfig.brand.code}
            </span>
            <span className="hidden text-[10px] tracking-[0.16em] text-slate-400/90 lg:block">
              {pick(siteConfig.brand.tagline)}
            </span>
          </span>
        </button>

        {/* Center: 4 Chapter Anchors (Desktop) */}
        <div className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                data-cursor="pointer"
                className={`relative flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium tracking-wide transition-all duration-300 lg:text-[13px] ${
                  isActive
                    ? 'bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    : 'text-slate-300/80 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${
                    isActive
                      ? 'scale-100 bg-[#22f5d0] shadow-[0_0_10px_#22f5d0]'
                      : 'scale-0 bg-slate-500'
                  }`}
                />
                <span>{item.label[locale]}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Locale Pill + Equalizer Audio Toggle + Quality Toggle + Mobile Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Locale Switch Pill */}
          <button
            type="button"
            onClick={toggleLocale}
            data-cursor="pointer"
            aria-label={locale === 'zh' ? '切换为英文' : 'Switch to Chinese'}
            className="font-mono-tech flex h-8 items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-2.5 text-[11px] font-medium transition-all duration-300 hover:border-[#22f5d0]/45 hover:bg-white/[0.08]"
          >
            <span className={locale === 'zh' ? 'text-[#22f5d0]' : 'text-slate-400'}>中</span>
            <span className="text-slate-600">/</span>
            <span className={locale === 'en' ? 'text-[#22f5d0]' : 'text-slate-400'}>EN</span>
          </button>

          {/* Ambient Audio Equalizer Toggle */}
          <button
            type="button"
            onClick={onToggleAudio}
            data-cursor="pointer"
            aria-pressed={isAudioPlaying}
            aria-label={
              locale === 'zh'
                ? isAudioPlaying
                  ? '暂停氛围声景'
                  : '开启氛围声景'
                : isAudioPlaying
                ? 'Pause ambient sound'
                : 'Play ambient sound'
            }
            title={
              locale === 'zh'
                ? isAudioPlaying
                  ? '氛围声景：播放中'
                  : '点击开启氛围声景'
                : isAudioPlaying
                ? 'Ambient Sound: On'
                : 'Enable Ambient Sound'
            }
            className={`flex h-8 items-center gap-2 rounded-full border px-2.5 text-xs transition-all duration-300 ${
              isAudioPlaying
                ? 'border-[#22f5d0]/55 bg-[#22f5d0]/12 text-[#22f5d0] shadow-[0_0_20px_-4px_rgba(34,245,208,0.5)]'
                : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white'
            }`}
          >
            <span className="flex h-3.5 items-end gap-[2.5px]" aria-hidden="true">
              {[0, 1, 2].map((idx) => (
                <span
                  key={idx}
                  className={`w-[2px] origin-bottom rounded-full transition-colors ${
                    isAudioPlaying ? 'bg-[#22f5d0]' : 'bg-slate-400'
                  }`}
                  style={{
                    height: idx === 1 ? '13px' : idx === 0 ? '9px' : '11px',
                    transform: isAudioPlaying ? undefined : 'scaleY(0.38)',
                    animationName: isAudioPlaying ? 'equalizerBar' : 'none',
                    animationDuration: `${0.78 + idx * 0.16}s`,
                    animationTimingFunction: 'ease-in-out',
                    animationDelay: `${idx * 0.14}s`,
                    animationIterationCount: 'infinite',
                  }}
                />
              ))}
            </span>
            <span className="hidden text-[11px] font-medium xl:inline">
              {locale === 'zh' ? (isAudioPlaying ? '声景开' : '声景') : isAudioPlaying ? 'Sound' : 'Muted'}
            </span>
          </button>

          {/* Quality Mode Switch (Desktop & Tablet) */}
          <button
            type="button"
            onClick={onToggleQuality}
            data-cursor="pointer"
            aria-label={
              locale === 'zh'
                ? quality === 'high'
                  ? '当前极致画质，点击切换节能模式'
                  : '当前节能画质，点击切换极致模式'
                : quality === 'high'
                ? 'Ultra visuals active, switch to Lite mode'
                : 'Lite mode active, switch to Ultra visuals'
            }
            className={`hidden h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium transition-all duration-300 md:flex ${
              quality === 'high'
                ? 'border-[#38bdf8]/40 bg-[#38bdf8]/10 text-[#bae6fd] hover:border-[#22f5d0]/60'
                : 'border-[#fbbf24]/40 bg-[#fbbf24]/10 text-[#fde68a] hover:border-[#fbbf24]/70'
            }`}
          >
            {quality === 'high' ? (
              <Sparkles className="h-3.5 w-3.5 text-[#22f5d0]" />
            ) : (
              <Zap className="h-3.5 w-3.5 text-[#fbbf24]" />
            )}
            <span>
              {quality === 'high'
                ? locale === 'zh'
                  ? '极致'
                  : 'Ultra'
                : locale === 'zh'
                ? '节能'
                : 'Lite'}
            </span>
          </button>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-expanded={drawerOpen}
            aria-label={locale === 'zh' ? '展开导航菜单' : 'Toggle navigation menu'}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-slate-200 transition-colors hover:border-[#22f5d0]/45 hover:text-white md:hidden"
          >
            {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Hairline 1px Aurora Scroll Progress Bar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-6 bottom-0 left-6 h-[1.5px] overflow-hidden rounded-full bg-white/[0.04]"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left will-change-transform"
            style={{
              transform: 'scaleX(0)',
              backgroundImage: 'linear-gradient(90deg, #22f5d0 0%, #38bdf8 48%, #a855f7 76%, #fbbf24 100%)',
              boxShadow: '0 0 12px rgba(34, 245, 208, 0.85)',
            }}
          />
        </div>
      </nav>

      {/* Mobile Liquid Glass Drawer */}
      <div
        className={`mx-auto mt-2.5 max-w-7xl transition-all duration-300 md:hidden ${
          drawerOpen
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-2 opacity-0'
        }`}
      >
        {drawerOpen && (
          <div className="glass-panel aurora-border-glow rounded-3xl p-4 shadow-2xl">
            <div className="flex flex-col gap-1.5">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex items-center justify-between rounded-2xl px-4 py-3 text-left transition-all ${
                      isActive
                        ? 'bg-white/[0.09] text-white'
                        : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="font-mono-tech text-[11px] text-[#22f5d0]/85">{item.index}</span>
                      <span className="text-sm font-medium">{item.label[locale]}</span>
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isActive ? 'bg-[#22f5d0] shadow-[0_0_10px_#22f5d0]' : 'bg-white/15'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 rounded-full bg-[#22f5d0]" />
                <span>{pick(siteConfig.brand.status)}</span>
              </div>
              <button
                type="button"
                onClick={onToggleQuality}
                className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs text-slate-200"
              >
                {quality === 'high' ? (
                  <Sparkles className="h-3.5 w-3.5 text-[#22f5d0]" />
                ) : (
                  <Zap className="h-3.5 w-3.5 text-[#fbbf24]" />
                )}
                <span>
                  {quality === 'high'
                    ? locale === 'zh'
                      ? '极致画质'
                      : 'Ultra Quality'
                    : locale === 'zh'
                    ? '节能画质'
                    : 'Lite Quality'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
