import React, { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LocaleProvider } from './context/LocaleContext';
import { AudioProvider, useAudio } from './context/AudioContext';
import { scrollStore, type QualityMode, type SectionId } from './utils/scrollStore';
import { FreedomScene } from './components/canvas/FreedomScene';
import { Preloader } from './components/ui/Preloader';
import { CustomCursor } from './components/ui/CustomCursor';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HeroSection } from './components/sections/HeroSection';
import { ManifestoSection } from './components/sections/ManifestoSection';
import { ProjectsSection } from './components/sections/ProjectsSection';
import { PlaygroundSection } from './components/sections/PlaygroundSection';
import { ContactSection } from './components/sections/ContactSection';
import { FloatingMiniPlayer } from './components/playground/AmbientPlayer';

gsap.registerPlugin(ScrollTrigger);

const SECTION_IDS: SectionId[] = ['hero', 'manifesto', 'works', 'playground', 'contact'];

const FreedomAppShell: React.FC = () => {
  const { isPlaying, togglePlay } = useAudio();
  const [quality, setQuality] = useState<QualityMode>('high');
  const [activeSection, setActiveSection] = useState<SectionId>('hero');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);

  // 同步画质档位到实时总线
  useEffect(() => {
    scrollStore.quality = quality;
  }, [quality]);

  // 初始化 Lenis 丝滑惯性滚动并与 GSAP ScrollTrigger 同步
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });
    lenisRef.current = lenis;

    const handleScroll = (e: { progress: number; velocity: number }) => {
      scrollStore.progress = Number.isFinite(e.progress) ? e.progress : 0;
      scrollStore.velocity = Number.isFinite(e.velocity) ? e.velocity : 0;
      ScrollTrigger.update();
    };

    lenis.on('scroll', handleScroll);

    const rafTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(rafTick);
    gsap.ticker.lagSmoothing(0);

    // 兜底 native scroll 进度同步（确保在无 Lenis 介入时也正确）
    const onNativeScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollStore.progress = Math.min(1, Math.max(0, window.scrollY / max));
    };
    window.addEventListener('scroll', onNativeScroll, { passive: true });
    onNativeScroll();

    return () => {
      window.removeEventListener('scroll', onNativeScroll);
      lenis.off('scroll', handleScroll);
      gsap.ticker.remove(rafTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // 弹窗打开时暂停 Lenis 滚动
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (isModalOpen) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [isModalOpen]);

  // 全局鼠标视差坐标更新
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      scrollStore.mouseX = nx;
      scrollStore.mouseY = ny;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  // 监听当前激活章节用于导航高亮
  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    const ratios = new Map<SectionId, number>();

    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            ratios.set(id, entry.intersectionRatio);
          });
          let bestId: SectionId = 'hero';
          let bestRatio = -1;
          SECTION_IDS.forEach((sec) => {
            const r = ratios.get(sec) ?? 0;
            if (r > bestRatio) {
              bestRatio = r;
              bestId = sec;
            }
          });
          if (bestRatio > 0.05) {
            scrollStore.activeSection = bestId;
            setActiveSection(bestId);
          }
        },
        {
          threshold: [0.05, 0.2, 0.4, 0.65],
          rootMargin: '-12% 0px -18% 0px',
        }
      );
      observer.observe(el);
      observers.push(observer);
    });

    return () => {
      observers.forEach((o) => o.disconnect());
    };
  }, []);

  const handleNavigate = useCallback((id: SectionId) => {
    const target = document.getElementById(id);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: id === 'hero' ? 0 : -16, duration: 1.15 });
    } else {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleScrollTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.25 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleToggleQuality = useCallback(() => {
    setQuality((prev) => (prev === 'high' ? 'lite' : 'high'));
  }, []);

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#040712] text-slate-100">
      {/* 开屏星轨幕布 */}
      <Preloader />

      {/* 桌面端双层星光光标 */}
      <CustomCursor />

      {/* 底层 3D 苍穹极光宇宙 */}
      <FreedomScene quality={quality} />

      {/* 电影胶片微颗粒与暗角叠加 */}
      <div
        aria-hidden="true"
        className="film-grain pointer-events-none fixed inset-0 z-[1] opacity-[0.045] mix-blend-screen"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(circle at 50% 40%, rgba(4,7,18,0) 35%, rgba(4,7,18,0.62) 100%)',
        }}
      />

      {/* 顶置液态玻璃导航栏 */}
      <Navbar
        activeSection={activeSection}
        isAudioPlaying={isPlaying}
        onToggleAudio={togglePlay}
        quality={quality}
        onToggleQuality={handleToggleQuality}
        onNavigate={handleNavigate}
      />

      {/* 主叙事流 */}
      <main className="relative z-10">
        <HeroSection onNavigate={handleNavigate} />
        <ManifestoSection />
        <ProjectsSection onModalChange={setIsModalOpen} />
        <PlaygroundSection />
        <ContactSection />
      </main>

      {/* 电影级极简页脚 */}
      <Footer onScrollTop={handleScrollTop} />

      {/* 右下角全局悬浮迷你氛围音乐胶囊 */}
      <FloatingMiniPlayer />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <LocaleProvider>
      <AudioProvider>
        <FreedomAppShell />
      </AudioProvider>
    </LocaleProvider>
  );
};

export default App;
