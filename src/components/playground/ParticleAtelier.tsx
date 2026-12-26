import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Flame,
  Eraser,
  Download,
  Check,
  Orbit,
  Wind,
  Feather,
  Disc3,
} from 'lucide-react';
import { useLocale } from '../../context/LocaleContext';
import { scrollStore } from '../../utils/scrollStore';

export type FormationKey = 'wings' | 'galaxy' | 'halo' | 'drift';
export type PaletteKey = 'cyan' | 'gold' | 'violet' | 'ice';

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  tx: number;
  ty: number;
  tz: number;
  baseSize: number;
  colorIdx: number;
  phase: number;
  spring: number;
  seed: number;
}

interface TrailParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  bloomDuration: number;
  maxLife: number;
  targetIdx: number;
  size: number;
  colorIdx: number;
}

interface FormationMeta {
  key: FormationKey;
  label: { zh: string; en: string };
  subtitle: { zh: string; en: string };
  icon: React.FC<{ className?: string }>;
}

interface PaletteMeta {
  key: PaletteKey;
  label: { zh: string; en: string };
  swatch: string;
  colors: [string, string, string, string];
  glowBg: string;
}

const FORMATIONS: FormationMeta[] = [
  {
    key: 'wings',
    label: { zh: '自由之翼', en: 'Wings' },
    subtitle: { zh: '展翅羽状 3D 曲面', en: 'Parametric Freedom Wings' },
    icon: Feather,
  },
  {
    key: 'galaxy',
    label: { zh: '星海漩涡', en: 'Galaxy' },
    subtitle: { zh: '四旋臂对数星系', en: 'Logarithmic Spiral Galaxy' },
    icon: Disc3,
  },
  {
    key: 'halo',
    label: { zh: '破界星环', en: 'Halo' },
    subtitle: { zh: '双层交错莫比乌斯环', en: 'Dual Orbital Mobius Halo' },
    icon: Orbit,
  },
  {
    key: 'drift',
    label: { zh: '旷野流体', en: 'Drift' },
    subtitle: { zh: '无界三维星云流场', en: 'Unbound 3D Nebula Field' },
    icon: Wind,
  },
];

const PALETTES: PaletteMeta[] = [
  {
    key: 'cyan',
    label: { zh: '极光青', en: 'Aurora Cyan' },
    swatch: '#22f5d0',
    colors: ['#22f5d0', '#38bdf8', '#7dd3fc', '#e0f2fe'],
    glowBg: 'rgba(34, 245, 208, 0.14)',
  },
  {
    key: 'gold',
    label: { zh: '破晓金', en: 'Dawn Gold' },
    swatch: '#fbbf24',
    colors: ['#fbbf24', '#fb923c', '#fde68a', '#fff7ed'],
    glowBg: 'rgba(251, 191, 36, 0.14)',
  },
  {
    key: 'violet',
    label: { zh: '霓虹紫', en: 'Neon Violet' },
    swatch: '#a855f7',
    colors: ['#a855f7', '#e879f9', '#38bdf8', '#f5d0fe'],
    glowBg: 'rgba(168, 85, 247, 0.15)',
  },
  {
    key: 'ice',
    label: { zh: '冰川白', en: 'Glacier Ice' },
    swatch: '#e2e8f0',
    colors: ['#f8fafc', '#bae6fd', '#94a3b8', '#22f5d0'],
    glowBg: 'rgba(186, 230, 253, 0.13)',
  },
];

const TOTAL_PARTICLES = 2000;
const TRAIL_POOL_SIZE = 460;

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * 为第 i / total 颗粒子生成对应 3D 数学形态坐标
 */
function computeFormationTarget(
  formation: FormationKey,
  i: number,
  total: number
): [number, number, number] {
  const r1 = seededRandom(i * 1.17 + 1);
  const r2 = seededRandom(i * 2.31 + 7);
  const r3 = seededRandom(i * 3.73 + 19);
  const r4 = seededRandom(i * 5.13 + 37);

  if (formation === 'wings') {
    const ratio = i / total;
    // 中央脊骨星核（前 8%）
    if (ratio < 0.08) {
      const t = ratio / 0.08;
      const y = (t - 0.5) * 1.35;
      const radius = (1 - Math.abs(t - 0.52) * 1.55) * 0.13 + 0.02;
      const ang = r1 * Math.PI * 2;
      return [
        Math.cos(ang) * radius * r2,
        y,
        Math.sin(ang) * radius * r2 + 0.08,
      ];
    }

    // 环绕翼尖飘散的自由浮羽星尘（后 10%）
    if (ratio > 0.9) {
      const side = i % 2 === 0 ? 1 : -1;
      const u = 0.25 + r1 * 0.95;
      const spreadX = side * (0.35 + u * 1.55) + (r2 - 0.5) * 0.42;
      const spreadY = (r3 - 0.42) * 1.35 + Math.sin(u * Math.PI) * 0.3;
      const spreadZ = (r4 - 0.5) * 0.85;
      return [spreadX, spreadY, spreadZ];
    }

    // 主双翼羽状参数曲面（中间 82%）
    const side = i % 2 === 0 ? 1 : -1;
    // 偏向翼脊与羽梢的优雅分布
    const u = Math.pow(r1, 0.86); // 0 翼根 -> 1 翼尖
    const v = Math.pow(r2, 1.08); // 0 前缘脊骨 -> 1 后缘飞羽

    const span = 1.62;
    const leadX = side * (0.12 + u * span);
    const leadY =
      0.06 + Math.sin(u * Math.PI * 0.86) * 0.78 + Math.pow(u, 1.75) * 0.26;
    const leadZ = -Math.sin(u * Math.PI * 0.72) * 0.36 + u * 0.16;

    // 10 层飞羽锯齿纹路
    const featherWave = 0.78 + 0.22 * Math.pow(Math.abs(Math.sin(u * Math.PI * 9.5)), 0.55);
    const chord = (0.24 + Math.sin(Math.pow(u, 0.72) * Math.PI) * 0.96) * featherWave;

    // 轻微羽枝汇聚纹路
    const barbRidge = Math.sin(u * Math.PI * 19) * 0.025 * v;
    const x = leadX - side * v * 0.19 * (1 - u * 0.35) + (r3 - 0.5) * 0.04;
    const y = leadY - v * chord - Math.pow(v, 2) * 0.12 + barbRidge;
    const z =
      leadZ +
      Math.sin(v * Math.PI) * 0.24 * (0.35 + u * 0.75) -
      v * 0.2 +
      (r4 - 0.5) * 0.06;

    return [x, y, z];
  }

  if (formation === 'galaxy') {
    const ratio = i / total;
    // 发光银核（前 15%）
    if (ratio < 0.15) {
      const rad = Math.pow(r1, 1.7) * 0.36;
      const theta = r2 * Math.PI * 2;
      const phi = Math.acos(2 * r3 - 1);
      const gx = rad * Math.sin(phi) * Math.cos(theta);
      const gy = rad * Math.cos(phi) * 0.58;
      const gz = rad * Math.sin(phi) * Math.sin(theta);
      return [gx, gy, gz];
    }

    // 四旋臂对数螺旋盘（抬高默认俯视角，一出场即展现舒展立体的宏大旋臂轮廓）
    const arms = 4;
    const armIndex = i % arms;
    const radius = 0.2 + Math.pow(r1, 0.74) * 1.62;
    const spiralTwist = Math.pow(radius, 0.86) * 3.35;
    const armOffset = (armIndex / arms) * Math.PI * 2;
    const scatter = (r2 - 0.5) * (0.24 + radius * 0.18);
    const angle = armOffset + spiralTwist + scatter;

    const diskX = Math.cos(angle) * radius;
    const diskZ = Math.sin(angle) * radius;
    const diskY = (r3 - 0.5) * (0.22 * Math.exp(-radius * 0.85) + 0.05);

    // 抬高至 ~58° 黄金深空俯视角，并带轻微滚转角，让 4 条旋臂清晰舒展绝不扁平
    const tiltX = 1.02;
    const tiltZ = -0.18;
    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);
    const y1 = diskY * cosX - diskZ * sinX;
    const z1 = diskY * sinX + diskZ * cosX;
    const cosZ = Math.cos(tiltZ);
    const sinZ = Math.sin(tiltZ);
    return [diskX * cosZ - y1 * sinZ, diskX * sinZ + y1 * cosZ, z1];
  }

  if (formation === 'halo') {
    const ratio = i / total;
    // 核心光球（前 10%）
    if (ratio < 0.1) {
      const rad = Math.pow(r1, 0.65) * 0.28;
      const theta = r2 * Math.PI * 2;
      const phi = Math.acos(2 * r3 - 1);
      return [
        rad * Math.sin(phi) * Math.cos(theta),
        rad * Math.cos(phi),
        rad * Math.sin(phi) * Math.sin(theta),
      ];
    }

    // 外层莫比乌斯扭转星环（55%，抬高俯视角突出双环交错张力）
    if (ratio < 0.65) {
      const theta = r1 * Math.PI * 2;
      const s = (r2 - 0.5) * 0.36;
      const R = 1.32;
      const half = theta * 0.5;
      const mx = (R + s * Math.cos(half)) * Math.cos(theta);
      const mz = (R + s * Math.cos(half)) * Math.sin(theta);
      const my = s * Math.sin(half) + (r3 - 0.5) * 0.04;

      const tiltX = 0.82;
      const tiltZ = 0.28;
      const y1 = my * Math.cos(tiltX) - mz * Math.sin(tiltX);
      const z1 = my * Math.sin(tiltX) + mz * Math.cos(tiltX);
      const x2 = mx * Math.cos(tiltZ) - y1 * Math.sin(tiltZ);
      const y2 = mx * Math.sin(tiltZ) + y1 * Math.cos(tiltZ);
      return [x2, y2, z1];
    }

    // 内层逆倾交错星轨环（35%）
    const theta = r1 * Math.PI * 2;
    const s = (r2 - 0.5) * 0.24;
    const R = 0.88;
    const half = theta * 1.5;
    const ix = (R + s * Math.cos(half)) * Math.cos(theta);
    const iz = (R + s * Math.cos(half)) * Math.sin(theta);
    const iy = s * Math.sin(half) + (r3 - 0.5) * 0.04;

    const tiltX = -0.96;
    const tiltZ = -0.46;
    const y1 = iy * Math.cos(tiltX) - iz * Math.sin(tiltX);
    const z1 = iy * Math.sin(tiltX) + iz * Math.cos(tiltX);
    const x2 = ix * Math.cos(tiltZ) - y1 * Math.sin(tiltZ);
    const y2 = ix * Math.sin(tiltZ) + y1 * Math.cos(tiltZ);
    return [x2, y2, z1];
  }

  // drift：旷野三维星云流体场
  const rad = 0.28 + Math.pow(r1, 0.58) * 1.48;
  const theta = r2 * Math.PI * 2;
  const phi = Math.acos(2 * r3 - 1);
  const dx = rad * Math.sin(phi) * Math.cos(theta) * 1.28;
  const dy = rad * Math.cos(phi) * 0.88;
  const dz = rad * Math.sin(phi) * Math.sin(theta) * 1.05;
  return [dx, dy, dz];
}

/**
 * 为当前调色盘预渲染 4 张离屏发光粒子精灵纹理（大幅提升 2000 粒子 60FPS 性能）
 */
function buildGlowSprites(colors: [string, string, string, string]): HTMLCanvasElement[] {
  return colors.map((hex) => {
    const size = 40;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    if (g) {
      const half = size / 2;
      const grad = g.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.22, hex);
      grad.addColorStop(0.55, `${hex}66`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
    }
    return c;
  });
}

export const ParticleAtelier: React.FC = () => {
  const { locale, pick } = useLocale();
  const [formation, setFormation] = useState<FormationKey>('wings');
  const [palette, setPalette] = useState<PaletteKey>('cyan');
  const [savedNotice, setSavedNotice] = useState(false);
  const [supernovaPulse, setSupernovaPulse] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const formationRef = useRef<FormationKey>(formation);
  const paletteRef = useRef<PaletteKey>(palette);
  const spritesRef = useRef<HTMLCanvasElement[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const trailsRef = useRef<TrailParticle[]>([]);
  const trailCursorRef = useRef(0);

  const viewportRef = useRef({ width: 960, height: 540, dpr: 1 });
  const visibleRef = useRef(true);
  const rotRef = useRef({
    yaw: 0,
    pitch: 0.18,
    targetPitch: 0.18,
    hoverYawOffset: 0,
    targetHoverYaw: 0,
  });
  const pointerRef = useRef({
    down: false,
    x: 0,
    y: 0,
    lastX: 0,
    lastY: 0,
    nx: 0,
    ny: 0,
    inside: false,
  });
  const shockwaveRef = useRef({ active: false, progress: 0 });
  const clearFlashRef = useRef(0);

  // 初始化粒子与轨迹池（仅执行一次）
  if (particlesRef.current.length === 0) {
    const initial: Particle[] = [];
    for (let i = 0; i < TOTAL_PARTICLES; i += 1) {
      const [tx, ty, tz] = computeFormationTarget('wings', i, TOTAL_PARTICLES);
      initial.push({
        x: tx * (1.2 + seededRandom(i + 5) * 0.5),
        y: ty * (1.2 + seededRandom(i + 9) * 0.5),
        z: tz * (1.2 + seededRandom(i + 13) * 0.5),
        vx: 0,
        vy: 0,
        vz: 0,
        tx,
        ty,
        tz,
        baseSize: 1.5 + seededRandom(i * 7.3) * 2.5,
        colorIdx: Math.floor(seededRandom(i * 11.7) * 4) % 4,
        phase: seededRandom(i * 4.1) * Math.PI * 2,
        spring: 0.036 + seededRandom(i * 9.2) * 0.03,
        seed: seededRandom(i * 13.3),
      });
    }
    particlesRef.current = initial;

    const trailPool: TrailParticle[] = [];
    for (let i = 0; i < TRAIL_POOL_SIZE; i += 1) {
      trailPool.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        bloomDuration: 1.5,
        maxLife: 4.5,
        targetIdx: i % TOTAL_PARTICLES,
        size: 3.2,
        colorIdx: i % 4,
      });
    }
    trailsRef.current = trailPool;
  }

  // 切换形态：更新所有粒子的目标坐标，并柔和引导至该形态最佳立体俯视角
  useEffect(() => {
    formationRef.current = formation;
    const list = particlesRef.current;
    for (let i = 0; i < list.length; i += 1) {
      const [tx, ty, tz] = computeFormationTarget(formation, i, list.length);
      list[i].tx = tx;
      list[i].ty = ty;
      list[i].tz = tz;
      // 施加轻微旋涡切向推力让变阵过程更具星云流动感
      list[i].vx += (Math.random() - 0.5) * 0.025;
      list[i].vy += (Math.random() - 0.5) * 0.025;
      list[i].vz += (Math.random() - 0.5) * 0.025;
    }

    // 切换形态时重置到最佳观赏正面倾角，避免刚切到星系或双翼时处于侧面窄角
    if (formation === 'wings') {
      rotRef.current.yaw = 0;
    } else if (formation === 'galaxy') {
      rotRef.current.yaw = 0.18;
    } else if (formation === 'halo') {
      rotRef.current.yaw = 0.32;
    }
  }, [formation]);

  // 切换调色盘：重建 4 张轻量离屏光晕精灵
  useEffect(() => {
    paletteRef.current = palette;
    const meta = PALETTES.find((p) => p.key === palette) ?? PALETTES[0];
    spritesRef.current = buildGlowSprites(meta.colors);
  }, [palette]);

  // 将画布平面坐标反投影到当前 3D 旋转空间，喷涌“御风绘星”轨迹粒子
  const emitTrailAt = useCallback((screenX: number, screenY: number, velX: number, velY: number) => {
    const { width, height } = viewportRef.current;
    const fovScale = Math.min(width, height) * 0.56;
    const camZ = 4.15;

    // 把屏幕点映射到 z ≈ 0.25 平面（靠近前景，更有立体感）
    const worldPlaneZ = 0.22;
    const depth = camZ - worldPlaneZ;
    const camX = ((screenX - width * 0.5) * depth) / Math.max(1, fovScale);
    const camY = -((screenY - height * 0.5) * depth) / Math.max(1, fovScale);
    const camZPos = worldPlaneZ;

    // 施加当前旋转矩阵的逆旋转（先 -pitch，再 -yaw），让手绘星轨自然融入 3D 旋转坐标系
    const yaw = rotRef.current.yaw + rotRef.current.hoverYawOffset;
    const pitch = rotRef.current.pitch;

    const cosP = Math.cos(-pitch);
    const sinP = Math.sin(-pitch);
    const yUnpitched = camY * cosP - camZPos * sinP;
    const zUnpitched = camY * sinP + camZPos * cosP;

    const cosY = Math.cos(-yaw);
    const sinY = Math.sin(-yaw);
    const wx = camX * cosY + zUnpitched * sinY;
    const wz = -camX * sinY + zUnpitched * cosY;
    const wy = yUnpitched;

    const pool = trailsRef.current;
    const burst = 3;
    for (let k = 0; k < burst; k += 1) {
      const idx = trailCursorRef.current % TRAIL_POOL_SIZE;
      trailCursorRef.current += 1;
      const tp = pool[idx];

      const jitter = 0.045;
      tp.active = true;
      tp.x = wx + (Math.random() - 0.5) * jitter;
      tp.y = wy + (Math.random() - 0.5) * jitter;
      tp.z = wz + (Math.random() - 0.5) * 0.14;
      tp.vx = velX * 0.0018 + (Math.random() - 0.5) * 0.016;
      tp.vy = -velY * 0.0018 + (Math.random() - 0.5) * 0.016;
      tp.vz = (Math.random() - 0.5) * 0.016;
      tp.age = 0;
      tp.bloomDuration = 1.15 + Math.random() * 0.75;
      tp.maxLife = 4.2 + Math.random() * 1.4;
      tp.targetIdx = Math.floor(Math.random() * TOTAL_PARTICLES);
      tp.size = 2.6 + Math.random() * 2.8;
      tp.colorIdx = Math.floor(Math.random() * 4);
    }
  }, []);

  // 超新星释放：一键炸裂并缓缓重聚
  const handleSupernova = useCallback(() => {
    const list = particlesRef.current;
    for (let i = 0; i < list.length; i += 1) {
      const p = list[i];
      const len = Math.hypot(p.x, p.y, p.z) || 0.05;
      const force = 0.11 + Math.random() * 0.25;
      // 径向爆发 + 轻微旋涡切向旋转力
      p.vx += (p.x / len) * force - (p.z / len) * 0.045 + (Math.random() - 0.5) * 0.06;
      p.vy += (p.y / len) * force + (Math.random() - 0.5) * 0.06;
      p.vz += (p.z / len) * force + (p.x / len) * 0.045 + (Math.random() - 0.5) * 0.06;
    }

    // 同步扩散已有的手绘星尘
    const trails = trailsRef.current;
    for (let i = 0; i < trails.length; i += 1) {
      if (!trails[i].active) continue;
      trails[i].vx += (Math.random() - 0.5) * 0.22;
      trails[i].vy += (Math.random() - 0.5) * 0.22;
      trails[i].vz += (Math.random() - 0.5) * 0.22;
    }

    shockwaveRef.current = { active: true, progress: 0 };
    setSupernovaPulse(true);
    window.setTimeout(() => setSupernovaPulse(false), 700);
  }, []);

  // 清空星轨：清除手绘粒子与拖尾，回到纯净阵型
  const handleClearTrails = useCallback(() => {
    const trails = trailsRef.current;
    for (let i = 0; i < trails.length; i += 1) {
      trails[i].active = false;
    }
    clearFlashRef.current = 1;
  }, []);

  // 保存星图 PNG：合成精致暗角星域背景 + 粒子画布 + 水印
  const handleSavePng = useCallback(() => {
    const sourceCanvas = canvasRef.current;
    if (!sourceCanvas) return;

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = sourceCanvas.width;
    exportCanvas.height = sourceCanvas.height;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    const w = exportCanvas.width;
    const h = exportCanvas.height;
    const currentPalette = PALETTES.find((p) => p.key === paletteRef.current) ?? PALETTES[0];

    // 1. 深空星夜基底与主题极光氛围
    ctx.fillStyle = '#040712';
    ctx.fillRect(0, 0, w, h);

    const aura = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.04, w * 0.5, h * 0.5, w * 0.65);
    aura.addColorStop(0, currentPalette.glowBg);
    aura.addColorStop(0.55, 'rgba(7, 13, 31, 0.35)');
    aura.addColorStop(1, 'rgba(4, 7, 18, 0.96)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);

    // 2. 叠绘发光粒子图层
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(sourceCanvas, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    // 3. 电影级暗角收边
    const vignette = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.28, w * 0.5, h * 0.5, w * 0.72);
    vignette.addColorStop(0, 'rgba(4, 7, 18, 0)');
    vignette.addColorStop(1, 'rgba(4, 7, 18, 0.68)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    // 4. 极简精致落款水印
    const fontSize = Math.max(12, Math.round(w * 0.011));
    ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.52)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      `UNBOUND · STAR ATELIER // ${formationRef.current.toUpperCase()}`,
      w - fontSize * 1.6,
      h - fontSize * 1.3
    );

    const link = document.createElement('a');
    link.download = `unbound-star-atelier-${formationRef.current}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();

    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  }, []);

  // 主 2D Canvas 3D 透视渲染循环 + ResizeObserver + IntersectionObserver
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const initialMeta = PALETTES.find((p) => p.key === paletteRef.current) ?? PALETTES[0];
    spritesRef.current = buildGlowSprites(initialMeta.colors);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(300, Math.floor(rect.width));
      const height = Math.max(360, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      viewportRef.current = { width, height, dpr };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#040712';
      ctx.fillRect(0, 0, width, height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(container);

    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);
      if (!visibleRef.current) {
        lastTime = now;
        return;
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      const { width, height } = viewportRef.current;
      const sprites = spritesRef.current;
      const activeFormation = formationRef.current;
      const audioEnergy = scrollStore.audioEnergy;
      const activePaletteMeta =
        PALETTES.find((p) => p.key === paletteRef.current) ?? PALETTES[0];

      // 1. 渐隐尾迹清空（清空星轨触发时完全洁净刷新）
      ctx.globalCompositeOperation = 'source-over';
      if (clearFlashRef.current > 0.05) {
        ctx.fillStyle = '#040712';
        ctx.fillRect(0, 0, width, height);
        clearFlashRef.current *= 0.8;
      } else {
        ctx.fillStyle = 'rgba(4, 7, 18, 0.25)';
        ctx.fillRect(0, 0, width, height);
      }

      // 柔光氛围底晕（随音频能量呼吸）
      const auraRadius = Math.min(width, height) * (0.42 + audioEnergy * 0.12);
      const bgGlow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        0,
        width * 0.5,
        height * 0.5,
        auraRadius
      );
      bgGlow.addColorStop(0, activePaletteMeta.glowBg);
      bgGlow.addColorStop(1, 'rgba(4, 7, 18, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, width, height);

      // 2. 更新 3D 视角缓慢旋转与鼠标阻尼视差（针对各形态设定最佳立体俯视角）
      const rot = rotRef.current;
      const basePitch =
        activeFormation === 'galaxy'
          ? 0.28
          : activeFormation === 'halo'
            ? 0.24
            : activeFormation === 'wings'
              ? 0.16
              : 0.14;

      const spinSpeed =
        (activeFormation === 'galaxy'
          ? 0.22
          : activeFormation === 'halo'
            ? 0.3
            : activeFormation === 'wings'
              ? 0.13
              : 0.18) *
        (1 + audioEnergy * 0.8);

      if (activeFormation === 'wings') {
        // 自由之翼以优雅缓幅左右摆翼视角为主，始终保持舒展宏大的双翼辨识度
        const targetSwayYaw = Math.sin(t * 0.32) * 0.42;
        rot.yaw += (targetSwayYaw - rot.yaw) * Math.min(1, dt * 1.8);
      } else {
        rot.yaw += spinSpeed * dt;
      }

      if (pointerRef.current.inside) {
        rot.targetPitch = basePitch + pointerRef.current.ny * 0.34;
        rot.targetHoverYaw = pointerRef.current.nx * 0.44;
      } else {
        rot.targetPitch = basePitch + Math.sin(t * 0.38) * 0.07;
        rot.targetHoverYaw = 0;
      }
      rot.pitch += (rot.targetPitch - rot.pitch) * Math.min(1, dt * 4.5);
      rot.hoverYawOffset += (rot.targetHoverYaw - rot.hoverYawOffset) * Math.min(1, dt * 4.5);

      const totalYaw = rot.yaw + rot.hoverYawOffset;
      const cosY = Math.cos(totalYaw);
      const sinY = Math.sin(totalYaw);
      const cosP = Math.cos(rot.pitch);
      const sinP = Math.sin(rot.pitch);

      const camZ = 4.15;
      const fovScale = Math.min(width, height) * 0.56;
      const cx = width * 0.5;
      const cy = height * 0.5;

      // 3. 开启叠加发光混合模式，呈现电影级星云辉光
      ctx.globalCompositeOperation = 'lighter';

      const particles = particlesRef.current;
      const activeCount =
        scrollStore.quality === 'lite' || width < 640
          ? Math.min(1480, particles.length)
          : particles.length;
      const audioScale = 1 + audioEnergy * 0.16;
      const damping = Math.pow(0.885, dt * 60);
      const ptr = pointerRef.current;

      for (let i = 0; i < activeCount; i += 1) {
        const p = particles[i];
        let targetX = p.tx * audioScale;
        let targetY = p.ty * audioScale;
        let targetZ = p.tz * audioScale;

        // 不同形态的专属生命动效
        if (activeFormation === 'wings') {
          const wingDist = Math.abs(p.tx);
          const flap = Math.sin(t * 1.55 - wingDist * 1.25) * 0.095 * wingDist;
          targetY += flap;
          targetZ += Math.cos(t * 1.55 - wingDist * 1.1) * 0.06 * wingDist;
        } else if (activeFormation === 'drift') {
          targetX += Math.sin(t * 0.65 + p.ty * 2.1 + p.phase) * 0.22;
          targetY += Math.cos(t * 0.55 + p.tz * 1.9 + p.phase) * 0.22;
          targetZ += Math.sin(t * 0.6 + p.tx * 2.0 - p.phase) * 0.22;
        } else if (activeFormation === 'halo') {
          const pulse = 1 + Math.sin(t * 1.4 + p.phase) * 0.035;
          targetX *= pulse;
          targetY *= pulse;
          targetZ *= pulse;
        }

        // 弹性阻尼趋近目标形态
        const k = p.spring * (dt * 60);
        p.vx = (p.vx + (targetX - p.x) * k) * damping;
        p.vy = (p.vy + (targetY - p.y) * k) * damping;
        p.vz = (p.vz + (targetZ - p.z) * k) * damping;

        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;

        // 3D 旋转投影
        const rx = p.x * cosY - p.z * sinY;
        const rz0 = p.x * sinY + p.z * cosY;
        const ry = p.y * cosP - rz0 * sinP;
        const rz = p.y * sinP + rz0 * cosP;

        const depth = camZ - rz;
        if (depth <= 0.45) continue;

        const invDepth = fovScale / depth;
        const sx = cx + rx * invDepth;
        const sy = cy - ry * invDepth;

        if (sx < -24 || sx > width + 24 || sy < -24 || sy > height + 24) continue;

        // 鼠标未按下轻拂画布时给近处粒子轻微灵动推散感
        if (ptr.inside && !ptr.down) {
          const mdx = sx - ptr.x;
          const mdy = sy - ptr.y;
          const distSq = mdx * mdx + mdy * mdy;
          if (distSq > 1 && distSq < 7200) {
            const push = (1 - Math.sqrt(distSq) / 85) * 0.008;
            p.vx += (mdx / Math.sqrt(distSq)) * push;
            p.vy -= (mdy / Math.sqrt(distSq)) * push;
          }
        }

        const twinkle = 0.72 + 0.28 * Math.sin(t * 3.1 + p.phase);
        const depthAlpha = Math.max(0.16, Math.min(1, (rz + 2.2) / 3.4));
        const radius =
          p.baseSize * (fovScale / (depth * 185)) * (0.95 + audioEnergy * 0.42) * twinkle;

        const sprite = sprites[p.colorIdx];
        if (sprite && radius > 0.35) {
          ctx.globalAlpha = Math.min(1, depthAlpha * (0.68 + audioEnergy * 0.25));
          const drawSize = radius * 3.4;
          ctx.drawImage(sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
        }
      }

      // 4. 更新与绘制“御风绘星”手绘星尘轨迹（绽放闪烁 -> 引力吸附融入当前 3D 阵型）
      const trails = trailsRef.current;
      for (let i = 0; i < trails.length; i += 1) {
        const tp = trails[i];
        if (!tp.active) continue;

        tp.age += dt;
        if (tp.age >= tp.maxLife) {
          tp.active = false;
          continue;
        }

        if (tp.age < tp.bloomDuration) {
          // 阶段一：沿手绘路径自由漂浮闪烁
          tp.vx *= Math.pow(0.95, dt * 60);
          tp.vy *= Math.pow(0.95, dt * 60);
          tp.vz *= Math.pow(0.95, dt * 60);
        } else {
          // 阶段二：受引力轻柔牵引，融入当前 3D 阵型
          const anchor = particles[tp.targetIdx % particles.length];
          const pull = Math.min(0.085, ((tp.age - tp.bloomDuration) / 1.8) * 0.08) * (dt * 60);
          tp.vx = (tp.vx + (anchor.x - tp.x) * pull) * damping;
          tp.vy = (tp.vy + (anchor.y - tp.y) * pull) * damping;
          tp.vz = (tp.vz + (anchor.z - tp.z) * pull) * damping;
        }

        tp.x += tp.vx;
        tp.y += tp.vy;
        tp.z += tp.vz;

        const rx = tp.x * cosY - tp.z * sinY;
        const rz0 = tp.x * sinY + tp.z * cosY;
        const ry = tp.y * cosP - rz0 * sinP;
        const rz = tp.y * sinP + rz0 * cosP;

        const depth = camZ - rz;
        if (depth <= 0.45) continue;

        const invDepth = fovScale / depth;
        const sx = cx + rx * invDepth;
        const sy = cy - ry * invDepth;

        const lifeRatio = 1 - tp.age / tp.maxLife;
        const sparkle = 0.78 + 0.35 * Math.sin(t * 11 + i);
        const drawSize =
          tp.size * (fovScale / (depth * 165)) * (0.55 + lifeRatio * 0.85) * sparkle * 3.8;
        const sprite = sprites[tp.colorIdx];
        if (sprite && drawSize > 1) {
          ctx.globalAlpha = Math.min(1, lifeRatio * 1.15);
          ctx.drawImage(sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
        }
      }

      // 5. 超新星光环冲击波渲染
      if (shockwaveRef.current.active) {
        shockwaveRef.current.progress += dt * 1.35;
        const prog = shockwaveRef.current.progress;
        if (prog >= 1) {
          shockwaveRef.current.active = false;
        } else {
          const maxR = Math.hypot(width, height) * 0.55;
          const r = prog * maxR;
          const alpha = (1 - prog) * (1 - prog) * 0.55;
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = activePaletteMeta.swatch;
          ctx.lineWidth = Math.max(1.5, (1 - prog) * 14);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();

          const flash = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 0.75);
          flash.addColorStop(0, `rgba(255, 255, 255, ${alpha * 0.7})`);
          flash.addColorStop(0.45, `${activePaletteMeta.swatch}44`);
          flash.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = flash;
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  // 指针交互事件（支持桌面鼠标与移动触摸御风绘星）
  const updatePointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const nx = (x / Math.max(1, rect.width)) * 2 - 1;
    const ny = (y / Math.max(1, rect.height)) * 2 - 1;
    return { x, y, nx, ny };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y, nx, ny } = updatePointerPos(e);
    pointerRef.current = {
      down: true,
      x,
      y,
      lastX: x,
      lastY: y,
      nx,
      ny,
      inside: true,
    };
    emitTrailAt(x, y, 0, 0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y, nx, ny } = updatePointerPos(e);
    const prev = pointerRef.current;
    prev.inside = true;
    prev.nx = nx;
    prev.ny = ny;

    if (prev.down) {
      const dx = x - prev.lastX;
      const dy = y - prev.lastY;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.min(8, Math.ceil(dist / 12)));
      for (let s = 1; s <= steps; s += 1) {
        const ratio = s / steps;
        emitTrailAt(prev.lastX + dx * ratio, prev.lastY + dy * ratio, dx, dy);
      }
      prev.lastX = x;
      prev.lastY = y;
    }
    prev.x = x;
    prev.y = y;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    pointerRef.current.down = false;
  };

  const handlePointerLeave = () => {
    pointerRef.current.inside = false;
    pointerRef.current.down = false;
  };

  const activeFormationMeta = FORMATIONS.find((f) => f.key === formation) ?? FORMATIONS[0];
  const activePaletteMeta = PALETTES.find((p) => p.key === palette) ?? PALETTES[0];

  return (
    <div className="glass-panel aurora-border-glow relative overflow-hidden rounded-3xl">
      {/* 画布主视口 */}
      <div
        ref={containerRef}
        className="relative h-[430px] w-full select-none overflow-hidden sm:h-[520px] lg:h-[580px]"
      >
        <canvas
          ref={canvasRef}
          data-cursor="draw"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          className="block h-full w-full touch-none"
          aria-label={
            locale === 'zh'
              ? '3D 发光星尘交互画布，按住拖动可御风绘星'
              : 'Interactive 3D starlight particle canvas; drag to paint trails'
          }
        />

        {/* 左上角轻盈状态标牌 */}
        <div className="pointer-events-none absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 sm:top-5 sm:left-6 sm:right-6">
          <div className="glass-pill flex items-center gap-2.5 rounded-full px-3.5 py-1.5 text-xs">
            <span
              className="h-2 w-2 rounded-full shadow-[0_0_10px_currentColor]"
              style={{
                backgroundColor: activePaletteMeta.swatch,
                color: activePaletteMeta.swatch,
              }}
            />
            <span className="font-mono-tech uppercase tracking-[0.16em] text-slate-200">
              {pick(activeFormationMeta.label)}
            </span>
            <span className="hidden text-slate-400 sm:inline">
              · {pick(activeFormationMeta.subtitle)}
            </span>
          </div>

          <div className="glass-pill flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-[#22f5d0]" />
            <span>
              {locale === 'zh'
                ? '按住画布拖动 · 御风绘星'
                : 'Press & drag · Paint with starlight'}
            </span>
          </div>
        </div>
      </div>

      {/* 底部趣味液态玻璃控制栏 */}
      <div className="border-t border-white/10 bg-[#050a18]/75 px-4 py-4 backdrop-blur-xl sm:px-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          {/* 4 种 3D 数学形态切换胶囊 */}
          <div className="flex flex-wrap items-center gap-2">
            {FORMATIONS.map((item) => {
              const Icon = item.icon;
              const isActive = formation === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  data-cursor="pointer"
                  onClick={() => setFormation(item.key)}
                  className={`group inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium transition-all duration-300 sm:text-sm ${
                    isActive
                      ? 'border border-[#22f5d0]/55 bg-[#22f5d0]/16 text-white shadow-[0_0_24px_-6px_rgba(34,245,208,0.55)]'
                      : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:bg-white/[0.09] hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 transition-colors ${
                      isActive ? 'text-[#22f5d0]' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  <span>{pick(item.label)}</span>
                </button>
              );
            })}
          </div>

          {/* 右侧：调色星点 + 动作按钮组 */}
          <div className="flex flex-wrap items-center justify-between gap-3 xl:justify-end">
            {/* 4 套极光星域调色盘 */}
            <div
              className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5"
              role="radiogroup"
              aria-label={locale === 'zh' ? '星域配色切换' : 'Starlight color palette'}
            >
              <span className="font-mono-tech mr-1 hidden text-[11px] uppercase tracking-wider text-slate-400 sm:inline">
                {locale === 'zh' ? '星域' : 'Tone'}
              </span>
              {PALETTES.map((p) => {
                const selected = palette === p.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={pick(p.label)}
                    title={pick(p.label)}
                    data-cursor="pointer"
                    onClick={() => setPalette(p.key)}
                    className={`relative h-5 w-5 rounded-full transition-transform duration-300 ${
                      selected ? 'scale-115 ring-2 ring-white ring-offset-2 ring-offset-[#050a18]' : 'opacity-75 hover:scale-110 hover:opacity-100'
                    }`}
                    style={{
                      backgroundImage: `radial-gradient(circle at 35% 35%, #ffffff 0%, ${p.swatch} 55%, ${p.colors[1]} 100%)`,
                      boxShadow: selected ? `0 0 14px ${p.swatch}` : 'none',
                    }}
                  />
                );
              })}
            </div>

            {/* 动作按钮：超新星释放 / 清空星轨 / 保存 PNG */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-cursor="pointer"
                onClick={handleSupernova}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-all duration-300 ${
                  supernovaPulse
                    ? 'scale-95 border-[#fbbf24]/80 bg-[#fbbf24]/25 text-amber-100 shadow-[0_0_26px_rgba(251,191,36,0.55)]'
                    : 'border-amber-300/35 bg-gradient-to-r from-amber-400/15 via-cyan-400/12 to-violet-400/15 text-amber-100 hover:border-amber-300/65 hover:shadow-[0_0_22px_-4px_rgba(251,191,36,0.45)]'
                }`}
              >
                <Flame className="h-3.5 w-3.5 text-[#fbbf24]" />
                <span>{locale === 'zh' ? '超新星释放' : 'Supernova'}</span>
              </button>

              <button
                type="button"
                data-cursor="pointer"
                onClick={handleClearTrails}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-300 transition-all hover:border-white/25 hover:bg-white/[0.09] hover:text-white"
              >
                <Eraser className="h-3.5 w-3.5 text-slate-400" />
                <span>{locale === 'zh' ? '清空星轨' : 'Clear Trails'}</span>
              </button>

              <button
                type="button"
                data-cursor="pointer"
                onClick={handleSavePng}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-all duration-300 ${
                  savedNotice
                    ? 'border-[#22f5d0]/60 bg-[#22f5d0]/20 text-[#22f5d0]'
                    : 'border-cyan-300/30 bg-cyan-400/10 text-cyan-100 hover:border-cyan-300/60 hover:bg-cyan-400/18'
                }`}
              >
                {savedNotice ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>{locale === 'zh' ? '已保存星图' : 'Saved PNG'}</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5 text-[#22f5d0]" />
                    <span>{locale === 'zh' ? '保存星图 PNG' : 'Save PNG'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
