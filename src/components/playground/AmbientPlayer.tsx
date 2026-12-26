import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Radio,
  ChevronDown,
  AudioWaveform,
} from 'lucide-react';
import { useAudio } from '../../context/AudioContext';
import { useLocale } from '../../context/LocaleContext';
import { siteConfig } from '../../config/site';

const SPECTRUM_BARS = 32;

/**
 * 32 频段实时频谱光波 Canvas
 * - 播放时实时读取 Web Audio AnalyserNode FFT 频谱，并带峰值光点与微光倒影
 * - 未播放时呈现柔和的待机呼吸微澜，保持页面灵动感
 */
const SpectrumCanvas: React.FC<{ accent: string; isPlaying: boolean }> = ({
  accent,
  isPlaying,
}) => {
  const { getFrequencyData } = useAudio();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const accentRef = useRef(accent);
  const playingRef = useRef(isPlaying);
  const visibleRef = useRef(true);

  useEffect(() => {
    accentRef.current = accent;
  }, [accent]);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 600;
    let height = 112;

    const resize = () => {
      const rect = wrapper.getBoundingClientRect();
      width = Math.max(240, Math.floor(rect.width));
      height = Math.max(88, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrapper);

    const io = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(wrapper);

    const rawBins = new Uint8Array(128);
    const smoothed = new Float32Array(SPECTRUM_BARS);
    const peaks = new Float32Array(SPECTRUM_BARS);
    let rafId = 0;

    const drawRoundedBar = (x: number, y: number, w: number, h: number, r: number) => {
      const radius = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
      ctx.fill();
    };

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (!visibleRef.current) return;

      const t = now * 0.001;
      const live = playingRef.current;
      const accentColor = accentRef.current;

      ctx.clearRect(0, 0, width, height);

      if (live) {
        getFrequencyData(rawBins);
      }

      const baselineY = height * 0.78;
      const maxBarH = height * 0.66;
      const gap = Math.max(3, Math.min(7, width / 115));
      const barW = Math.max(3, (width - gap * (SPECTRUM_BARS - 1)) / SPECTRUM_BARS);

      // 基线微光水平线
      const baseLineGrad = ctx.createLinearGradient(0, baselineY, width, baselineY);
      baseLineGrad.addColorStop(0, 'rgba(148, 226, 255, 0)');
      baseLineGrad.addColorStop(0.5, 'rgba(148, 226, 255, 0.28)');
      baseLineGrad.addColorStop(1, 'rgba(148, 226, 255, 0)');
      ctx.fillStyle = baseLineGrad;
      ctx.fillRect(0, baselineY, width, 1);

      for (let i = 0; i < SPECTRUM_BARS; i += 1) {
        const norm = i / (SPECTRUM_BARS - 1);
        // 中央略丰满的钟形曲线包络，使视觉频谱更像海洋光波
        const arch = 0.55 + 0.45 * Math.sin(norm * Math.PI);

        let targetVal: number;
        if (live) {
          // 对数频率映射：前段细腻展开低频与温暖中频
          const binStart = Math.floor(Math.pow(norm, 1.45) * 68);
          const binEnd = Math.max(binStart + 1, Math.floor(Math.pow((i + 1) / SPECTRUM_BARS, 1.45) * 74));
          let sum = 0;
          let count = 0;
          for (let b = binStart; b < Math.min(binEnd, rawBins.length); b += 1) {
            sum += rawBins[b] / 255;
            count += 1;
          }
          const avg = count > 0 ? sum / count : 0;
          // 叠加极轻微波保证空灵乐段也有呼吸流动
          const floorBreath = 0.08 + 0.05 * Math.sin(t * 2.4 + i * 0.42);
          targetVal = Math.min(1, Math.max(floorBreath, avg * 1.32 * arch));
        } else {
          // 待机柔美呼吸微澜
          const wave1 = Math.sin(t * 1.45 + i * 0.36) * 0.5 + 0.5;
          const wave2 = Math.cos(t * 0.85 - i * 0.22) * 0.5 + 0.5;
          targetVal = (0.08 + (wave1 * 0.14 + wave2 * 0.08) * arch);
        }

        smoothed[i] += (targetVal - smoothed[i]) * (live ? 0.24 : 0.1);
        if (smoothed[i] > peaks[i]) {
          peaks[i] = smoothed[i];
        } else {
          peaks[i] = Math.max(smoothed[i], peaks[i] - 0.009);
        }

        const barH = Math.max(4, smoothed[i] * maxBarH);
        const x = i * (barW + gap);
        const y = baselineY - barH;

        const barGrad = ctx.createLinearGradient(x, y, x, baselineY);
        barGrad.addColorStop(0, '#f8fafc');
        barGrad.addColorStop(0.28, accentColor);
        barGrad.addColorStop(1, 'rgba(56, 189, 248, 0.22)');

        ctx.fillStyle = barGrad;
        ctx.globalAlpha = live ? 0.94 : 0.55;
        drawRoundedBar(x, y, barW, barH, barW * 0.45);

        // 顶部星尘峰值光点
        const peakY = baselineY - Math.max(6, peaks[i] * maxBarH) - 4;
        ctx.fillStyle = live ? '#ffffff' : accentColor;
        ctx.globalAlpha = live ? 0.88 : 0.35;
        ctx.fillRect(x, peakY, barW, 2);

        // 底部微弱镜面水波倒影
        const reflectH = barH * 0.24;
        const reflectGrad = ctx.createLinearGradient(x, baselineY + 2, x, baselineY + 2 + reflectH);
        reflectGrad.addColorStop(0, `${accentColor}48`);
        reflectGrad.addColorStop(1, 'rgba(4, 7, 18, 0)');
        ctx.fillStyle = reflectGrad;
        ctx.globalAlpha = live ? 0.65 : 0.3;
        ctx.fillRect(x, baselineY + 2, barW, reflectH);
      }

      ctx.globalAlpha = 1;
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, [getFrequencyData]);

  return (
    <div ref={wrapperRef} className="relative h-28 w-full overflow-hidden rounded-2xl border border-white/8 bg-[#040816]/70 px-3 py-2 sm:h-32">
      <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />
    </div>
  );
};

/**
 * Playground 章节内嵌的高级感氛围声景控制台
 */
export const AmbientDeck: React.FC = () => {
  const {
    isPlaying,
    togglePlay,
    trackIndex,
    setTrackIndex,
    nextTrack,
    prevTrack,
    volume,
    setVolume,
    currentTrack,
  } = useAudio();
  const { locale, pick } = useLocale();
  const prevVolRef = useRef(0.65);

  const handleToggleMute = () => {
    if (volume > 0.01) {
      prevVolRef.current = volume;
      setVolume(0);
    } else {
      setVolume(prevVolRef.current > 0.05 ? prevVolRef.current : 0.65);
    }
  };

  const handleSelectTrack = (index: number) => {
    if (index === trackIndex) {
      togglePlay();
      return;
    }
    setTrackIndex(index);
    if (!isPlaying) {
      togglePlay();
    }
  };

  return (
    <div className="glass-panel aurora-border-glow relative overflow-hidden rounded-3xl p-5 sm:p-7">
      {/* 背景主题微光气氛 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full opacity-20 blur-3xl transition-colors duration-700"
        style={{ backgroundColor: currentTrack.accent }}
      />

      {/* 顶部标题与当前乐章状态 */}
      <div className="relative mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.05]"
            style={{ boxShadow: `0 0 24px -8px ${currentTrack.accent}` }}
          >
            <AudioWaveform
              className="h-5 w-5 transition-colors duration-500"
              style={{ color: currentTrack.accent }}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-slate-400">
                {locale === 'zh' ? 'WEB AUDIO 实时声景台' : 'WEB AUDIO GENERATIVE DECK'}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono-tech text-[10px] uppercase tracking-wider ${
                  isPlaying
                    ? 'bg-[#22f5d0]/15 text-[#22f5d0]'
                    : 'bg-white/[0.06] text-slate-400'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isPlaying ? 'animate-pulse bg-[#22f5d0]' : 'bg-slate-500'
                  }`}
                />
                {isPlaying
                  ? locale === 'zh'
                    ? '共振中'
                    : 'LIVE'
                  : locale === 'zh'
                    ? '待机'
                    : 'STANDBY'}
              </span>
            </div>
            <h3 className="font-display mt-0.5 text-lg font-semibold text-white sm:text-xl">
              {pick(currentTrack.title)}
            </h3>
          </div>
        </div>

        {/* 调式与 BPM 标签 */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="glass-pill font-mono-tech rounded-full px-3 py-1 text-xs text-slate-200">
            {currentTrack.keySignature}
          </span>
          <span className="glass-pill font-mono-tech rounded-full px-3 py-1 text-xs text-slate-300">
            {currentTrack.bpm} BPM
          </span>
          <span className="hidden rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-slate-400 md:inline">
            {pick(currentTrack.mood)}
          </span>
        </div>
      </div>

      {/* 32 频段实时频谱光波 Canvas */}
      <SpectrumCanvas accent={currentTrack.accent} isPlaying={isPlaying} />

      {/* 播放主控 + 音量条 */}
      <div className="relative mt-5 flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-center gap-3 sm:justify-start">
          <button
            type="button"
            data-cursor="pointer"
            onClick={prevTrack}
            aria-label={locale === 'zh' ? '上一首声景' : 'Previous track'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-slate-300 transition-all hover:border-white/30 hover:bg-white/[0.1] hover:text-white"
          >
            <SkipBack className="h-4 w-4" />
          </button>

          {/* 发光主播放按钮 */}
          <button
            type="button"
            data-cursor="pointer"
            onClick={togglePlay}
            aria-label={
              isPlaying
                ? locale === 'zh'
                  ? '暂停声景'
                  : 'Pause soundscape'
                : locale === 'zh'
                  ? '播放声景'
                  : 'Play soundscape'
            }
            className="relative flex h-13 w-13 items-center justify-center rounded-full text-[#040712] transition-transform duration-300 hover:scale-105 active:scale-95"
            style={{
              backgroundImage: `linear-gradient(135deg, ${currentTrack.accent} 0%, #38bdf8 100%)`,
              boxShadow: isPlaying
                ? `0 0 32px -2px ${currentTrack.accent}`
                : `0 0 20px -6px ${currentTrack.accent}`,
            }}
          >
            {isPlaying && (
              <span
                aria-hidden="true"
                className="animate-pulse-ring pointer-events-none absolute inset-0 rounded-full border-2"
                style={{ borderColor: currentTrack.accent }}
              />
            )}
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            )}
          </button>

          <button
            type="button"
            data-cursor="pointer"
            onClick={nextTrack}
            aria-label={locale === 'zh' ? '下一首声景' : 'Next track'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-slate-300 transition-all hover:border-white/30 hover:bg-white/[0.1] hover:text-white"
          >
            <SkipForward className="h-4 w-4" />
          </button>

          <div className="ml-2 hidden flex-col sm:flex">
            <span className="text-xs font-medium text-slate-200">
              {isPlaying
                ? locale === 'zh'
                  ? '实时程序化合成运行中'
                  : 'Real-time procedural synthesis'
                : locale === 'zh'
                  ? '点击唤醒苍穹氛围声景'
                  : 'Click to awaken ambient synth'}
            </span>
            <span className="text-[11px] text-slate-400">
              {locale === 'zh'
                ? '零外链音频 · 低频能量同步驱动全站 3D 极光'
                : 'Zero external audio · Bass drives global 3D aurora'}
            </span>
          </div>
        </div>

        {/* 音量滑块 */}
        <div className="flex items-center justify-center gap-3 sm:justify-end">
          <button
            type="button"
            data-cursor="pointer"
            onClick={handleToggleMute}
            aria-label={locale === 'zh' ? '静音切换' : 'Toggle mute'}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            {volume <= 0.01 ? (
              <VolumeX className="h-4 w-4 text-slate-500" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#22f5d0]" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label={locale === 'zh' ? '音量调节' : 'Volume control'}
            className="aurora-range w-32 sm:w-36"
          />
          <span className="font-mono-tech w-9 text-right text-xs text-slate-400">
            {Math.round(volume * 100)}%
          </span>
        </div>
      </div>

      {/* 3 首乐章快速切换卡片 */}
      <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
        {siteConfig.playground.tracks.map((track, idx) => {
          const active = idx === trackIndex;
          return (
            <button
              key={track.id}
              type="button"
              data-cursor="pointer"
              onClick={() => handleSelectTrack(idx)}
              className={`group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-300 ${
                active
                  ? 'bg-white/[0.08] text-white'
                  : 'border-white/8 bg-white/[0.025] text-slate-300 hover:border-white/20 hover:bg-white/[0.055]'
              }`}
              style={{
                borderColor: active ? `${track.accent}80` : undefined,
                boxShadow: active ? `0 10px 30px -14px ${track.accent}88` : undefined,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-mono-tech text-xs font-semibold tracking-widest"
                  style={{ color: active ? track.accent : 'rgba(148,163,184,0.72)' }}
                >
                  {track.index}
                </span>

                {/* 微型跳动声波柱 */}
                <div className="flex h-3.5 items-end gap-[2.5px]" aria-hidden="true">
                  {[0, 1, 2].map((bar) => (
                    <span
                      key={bar}
                      className="w-[2.5px] rounded-full transition-all duration-300"
                      style={{
                        height: active && isPlaying ? '100%' : `${45 + bar * 18}%`,
                        backgroundColor: active ? track.accent : 'rgba(148,163,184,0.4)',
                        transformOrigin: 'bottom',
                        animationName: active && isPlaying ? 'equalizerBar' : 'none',
                        animationDuration: `${0.75 + bar * 0.22}s`,
                        animationTimingFunction: 'ease-in-out',
                        animationIterationCount: 'infinite',
                        animationDelay: `${bar * 0.14}s`,
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-3">
                <div className="font-display text-sm font-semibold text-white">
                  {pick(track.title)}
                </div>
                <div className="mt-1 text-xs text-slate-400">{pick(track.mood)}</div>
              </div>

              <div className="font-mono-tech mt-3 flex items-center justify-between border-t border-white/8 pt-2.5 text-[11px] text-slate-400">
                <span>{track.keySignature}</span>
                <span>{track.bpm} BPM</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/**
 * 固定在页面右下角的可折叠液态玻璃迷你音乐徽章
 * - 默认收起为超紧凑 h-11 w-11 圆形呼吸徽章，绝不遮挡正文与页面底部按钮
 * - 点击后优雅向左上方展开完整液态玻璃控制面板
 */
export const FloatingMiniPlayer: React.FC = () => {
  const {
    isPlaying,
    togglePlay,
    trackIndex,
    setTrackIndex,
    nextTrack,
    prevTrack,
    volume,
    setVolume,
    currentTrack,
  } = useAudio();
  const { locale, pick } = useLocale();
  const [expanded, setExpanded] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  // 点击外部或按 ESC 自动收起面板
  useEffect(() => {
    if (!expanded) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpanded(false);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [expanded]);

  return (
    <div ref={rootRef} className="fixed right-5 bottom-5 z-40 flex flex-col items-end">
      {/* 展开态悬浮液态玻璃控制面板 */}
      {expanded && (
        <div className="glass-panel aurora-border-glow mb-3 w-72 origin-bottom-right rounded-2xl p-4 shadow-2xl sm:w-80">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radio
                className="h-3.5 w-3.5"
                style={{ color: currentTrack.accent }}
              />
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-slate-400">
                {locale === 'zh' ? '苍穹声景电台' : 'AURORA SOUNDSCAPE'}
              </span>
            </div>
            <button
              type="button"
              data-cursor="pointer"
              onClick={() => setExpanded(false)}
              aria-label={locale === 'zh' ? '收起播放器' : 'Collapse player'}
              className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3">
            <div className="truncate font-display text-sm font-semibold text-white">
              {pick(currentTrack.title)}
            </div>
            <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-400">
              <span className="truncate">{pick(currentTrack.mood)}</span>
              <span className="font-mono-tech ml-2 shrink-0 text-slate-300">
                {currentTrack.keySignature}
              </span>
            </div>
          </div>

          {/* 切歌与播放主控 */}
          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-cursor="pointer"
                onClick={prevTrack}
                aria-label={locale === 'zh' ? '上一首' : 'Previous'}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.1] hover:text-white"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                data-cursor="pointer"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#040712] transition-transform hover:scale-105"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${currentTrack.accent}, #38bdf8)`,
                  boxShadow: `0 0 18px -4px ${currentTrack.accent}`,
                }}
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                )}
              </button>
              <button
                type="button"
                data-cursor="pointer"
                onClick={nextTrack}
                aria-label={locale === 'zh' ? '下一首' : 'Next'}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.1] hover:text-white"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* 迷你音量 */}
            <div className="flex items-center gap-2">
              <Volume2 className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label={locale === 'zh' ? '迷你播放器音量' : 'Mini player volume'}
                className="aurora-range w-20"
              />
            </div>
          </div>

          {/* 3 曲目快选指示 */}
          <div className="mt-3.5 flex items-center gap-1.5 border-t border-white/10 pt-3">
            {siteConfig.playground.tracks.map((track, idx) => {
              const active = idx === trackIndex;
              return (
                <button
                  key={track.id}
                  type="button"
                  data-cursor="pointer"
                  onClick={() => {
                    setTrackIndex(idx);
                    if (!isPlaying) togglePlay();
                  }}
                  className={`flex-1 truncate rounded-full border px-2 py-1 font-mono-tech text-[10px] transition-all ${
                    active
                      ? 'bg-white/14 text-white'
                      : 'border-transparent bg-white/[0.03] text-slate-400 hover:bg-white/[0.08] hover:text-slate-200'
                  }`}
                  style={{
                    borderColor: active ? `${track.accent}75` : undefined,
                  }}
                >
                  {track.index}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 默认超紧凑圆形悬浮徽章（仅 h-11 w-11，绝不遮挡页面按钮或底部徽章） */}
      <button
        type="button"
        data-cursor="pointer"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-label={
          expanded
            ? locale === 'zh'
              ? '收起氛围声景播放器'
              : 'Collapse ambient soundscape player'
            : locale === 'zh'
              ? `展开氛围声景播放器（当前：${pick(currentTrack.title)}）`
              : `Open ambient soundscape player (${pick(currentTrack.title)})`
        }
        title={pick(currentTrack.title)}
        className="glass-pill group relative flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:scale-105 hover:border-cyan-300/45 active:scale-95"
        style={{
          borderColor: isPlaying || expanded ? `${currentTrack.accent}75` : undefined,
          boxShadow: isPlaying
            ? `0 0 24px -4px ${currentTrack.accent}88`
            : '0 10px 28px -10px rgba(0, 0, 0, 0.7)',
        }}
      >
        {isPlaying && (
          <span
            aria-hidden="true"
            className="animate-pulse-ring pointer-events-none absolute inset-0 rounded-full border"
            style={{ borderColor: `${currentTrack.accent}99` }}
          />
        )}

        {expanded ? (
          <ChevronDown className="h-4 w-4 text-slate-200 transition-transform group-hover:translate-y-0.5" />
        ) : isPlaying ? (
          <div className="flex h-4 items-end gap-[2.5px]" aria-hidden="true">
            {[0, 1, 2].map((bar) => (
              <span
                key={bar}
                className="w-[2.5px] rounded-full"
                style={{
                  height: '100%',
                  backgroundColor: currentTrack.accent,
                  transformOrigin: 'bottom',
                  animationName: 'equalizerBar',
                  animationDuration: `${0.68 + bar * 0.22}s`,
                  animationTimingFunction: 'ease-in-out',
                  animationIterationCount: 'infinite',
                  animationDelay: `${bar * 0.12}s`,
                }}
              />
            ))}
          </div>
        ) : (
          <div className="relative flex items-center justify-center">
            <AudioWaveform className="h-4 w-4 text-slate-200 transition-colors group-hover:text-[#22f5d0]" />
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor: currentTrack.accent,
                boxShadow: `0 0 8px ${currentTrack.accent}`,
              }}
            />
          </div>
        )}
      </button>
    </div>
  );
};
