import React, { useEffect, useRef } from 'react';
import { scrollStore } from '../../utils/scrollStore';

interface Star2D {
  x: number;
  y: number;
  r: number;
  depth: number;
  phase: number;
  speed: number;
  color: string;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(c1: [number, number, number], c2: [number, number, number], t: number): [number, number, number] {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * 2D Canvas 极光帘幕 + 漂浮星尘优雅降级方案
 * 当设备不支持 WebGL 或发生 WebGL 上下文丢失时无缝接管，依然呈现苍穹极光美学
 */
export const FallbackAurora2D: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;

    const palette = ['#eef8ff', '#22f5d0', '#38bdf8', '#c084fc', '#fbbf24'];
    const stars: Star2D[] = Array.from({ length: 150 }, (_, idx) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.65 + Math.random() * 1.75,
      depth: 0.25 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 1.8,
      color: palette[idx % palette.length],
    }));

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(document.documentElement);

    const start = performance.now();
    let smoothProgress = scrollStore.progress;
    let smoothMx = scrollStore.mouseX;
    let smoothMy = scrollStore.mouseY;
    let smoothAudio = scrollStore.audioEnergy;

    const cCyan: [number, number, number] = [34, 245, 208];
    const cSky: [number, number, number] = [56, 189, 248];
    const cViolet: [number, number, number] = [168, 85, 247];
    const cGold: [number, number, number] = [251, 191, 36];

    const render = (now: number) => {
      const t = (now - start) * 0.001;
      smoothProgress += (scrollStore.progress - smoothProgress) * 0.06;
      smoothMx += (scrollStore.mouseX - smoothMx) * 0.06;
      smoothMy += (scrollStore.mouseY - smoothMy) * 0.06;
      smoothAudio += (scrollStore.audioEnergy - smoothAudio) * 0.1;

      const w1 = smoothstep(0.15, 0.42, smoothProgress);
      const w2 = smoothstep(0.45, 0.72, smoothProgress);
      const w3 = smoothstep(0.75, 0.98, smoothProgress);

      let colA = lerpRgb(cCyan, cSky, w1 * 0.35);
      colA = lerpRgb(colA, cViolet, w2);
      colA = lerpRgb(colA, cGold, w3);

      let colB = lerpRgb(cSky, cCyan, w1 * 0.6);
      colB = lerpRgb(colB, cCyan, w2 * 0.8);
      colB = lerpRgb(colB, cSky, w3);

      // 1. 深空底色渐变
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#040712');
      bgGrad.addColorStop(0.55, '#070f23');
      bgGrad.addColorStop(1, '#040712');
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. 多层丝绸极光光带
      ctx.globalCompositeOperation = 'lighter';
      const layers = [
        { yBase: 0.34, amp: 58, freq: 0.0024, speed: 0.42, col: colA, alpha: 0.24 + smoothAudio * 0.12 },
        { yBase: 0.44, amp: 74, freq: 0.0018, speed: -0.32, col: colB, alpha: 0.20 + smoothAudio * 0.10 },
        { yBase: 0.26, amp: 46, freq: 0.0031, speed: 0.25, col: lerpRgb(colA, colB, 0.5), alpha: 0.14 },
      ];

      const stepX = Math.max(24, Math.floor(width / 36));
      for (let li = 0; li < layers.length; li++) {
        const layer = layers[li];
        const parallaxX = smoothMx * (26 + li * 12);
        const parallaxY = smoothMy * (18 + li * 8);

        for (let x = -stepX; x <= width + stepX; x += stepX) {
          const wave =
            Math.sin(x * layer.freq + t * layer.speed + li * 2.1) * layer.amp +
            Math.cos(x * layer.freq * 1.7 - t * layer.speed * 0.7 + li) * (layer.amp * 0.45);
          const cy = height * layer.yBase + wave + parallaxY;
          const beamHeight = height * (0.28 + 0.08 * Math.sin(x * 0.004 + t * 0.6 + li));

          const ribbonGrad = ctx.createLinearGradient(x + parallaxX, cy + 40, x + parallaxX, cy - beamHeight);
          ribbonGrad.addColorStop(0, `rgba(${layer.col[0]}, ${layer.col[1]}, ${layer.col[2]}, 0)`);
          ribbonGrad.addColorStop(0.24, `rgba(${layer.col[0]}, ${layer.col[1]}, ${layer.col[2]}, ${layer.alpha})`);
          ribbonGrad.addColorStop(0.62, `rgba(${layer.col[0]}, ${layer.col[1]}, ${layer.col[2]}, ${layer.alpha * 0.42})`);
          ribbonGrad.addColorStop(1, `rgba(${layer.col[0]}, ${layer.col[1]}, ${layer.col[2]}, 0)`);

          ctx.fillStyle = ribbonGrad;
          ctx.fillRect(x + parallaxX, cy - beamHeight, stepX + 12, beamHeight + 48);
        }
      }

      // 3. 右侧柔和棱镜氛围光晕（呼应 Hero 视觉焦点，桌面偏右 / 移动右上避让文字）
      const isMobile = width < 768;
      const heroFade = 1 - smoothstep(isMobile ? 0.02 : 0.04, isMobile ? 0.21 : 0.27, smoothProgress);
      if (heroFade > 0.01) {
        const gx = isMobile ? width * 0.76 + smoothMx * 12 : width * 0.76 + smoothMx * 20;
        const gy = isMobile ? height * 0.22 + smoothMy * 10 : height * 0.48 + smoothMy * 16;
        const gr = Math.min(width, height) * (isMobile ? 0.34 : 0.36);
        const alphaBoost = isMobile ? 0.65 : 1.0;
        const orbGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
        orbGrad.addColorStop(0, `rgba(220, 255, 250, ${0.22 * heroFade * alphaBoost})`);
        orbGrad.addColorStop(0.32, `rgba(34, 245, 208, ${0.18 * heroFade * alphaBoost})`);
        orbGrad.addColorStop(0.68, `rgba(168, 85, 247, ${0.08 * heroFade * alphaBoost})`);
        orbGrad.addColorStop(1, 'rgba(4, 7, 18, 0)');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. 漂浮闪烁星尘
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const sx = ((st.x * width + t * 4.5 * st.depth + smoothMx * 32 * st.depth) % width + width) % width;
        const sy = ((st.y * height - smoothProgress * 140 * st.depth + smoothMy * 24 * st.depth) % height + height) % height;
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));

        ctx.globalAlpha = twinkle * (0.48 + st.depth * 0.48);
        ctx.fillStyle = st.color;
        ctx.beginPath();
        ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="block h-full w-full"
    />
  );
};

export default FallbackAurora2D;
