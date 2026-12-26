import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Github,
  Twitter,
  Mail,
  Globe,
  Sparkles,
  Copy,
  Check,
  Send,
  Trash2,
  ArrowUpRight,
  MapPin,
  Star,
} from 'lucide-react';
import { siteConfig } from '../../config/site';
import { useLocale } from '../../context/LocaleContext';
import type { EchoColorKey, EchoMessage, SocialLink } from '../../types/site';

const ECHO_STORAGE_KEY = 'freedom_site_echoes_v1';
const MAX_ECHO_LENGTH = 180;

interface EchoColorMeta {
  key: EchoColorKey;
  label: { zh: string; en: string };
  hex: string;
  secondaryHex: string;
  badgeClass: string;
  borderGlow: string;
}

const ECHO_COLORS: EchoColorMeta[] = [
  {
    key: 'cyan',
    label: { zh: '极光青', en: 'Cyan' },
    hex: '#22f5d0',
    secondaryHex: '#67e8f9',
    badgeClass: 'bg-[#22f5d0]/14 text-[#22f5d0] border-[#22f5d0]/35',
    borderGlow: 'rgba(34, 245, 208, 0.35)',
  },
  {
    key: 'gold',
    label: { zh: '破晓金', en: 'Gold' },
    hex: '#fbbf24',
    secondaryHex: '#fde68a',
    badgeClass: 'bg-[#fbbf24]/14 text-[#fbbf24] border-[#fbbf24]/35',
    borderGlow: 'rgba(251, 191, 36, 0.35)',
  },
  {
    key: 'violet',
    label: { zh: '霓虹紫', en: 'Violet' },
    hex: '#a855f7',
    secondaryHex: '#e879f9',
    badgeClass: 'bg-[#a855f7]/16 text-[#d8b4fe] border-[#a855f7]/40',
    borderGlow: 'rgba(168, 85, 247, 0.38)',
  },
  {
    key: 'sky',
    label: { zh: '苍穹蓝', en: 'Sky' },
    hex: '#38bdf8',
    secondaryHex: '#bae6fd',
    badgeClass: 'bg-[#38bdf8]/14 text-[#7dd3fc] border-[#38bdf8]/35',
    borderGlow: 'rgba(56, 189, 248, 0.35)',
  },
];

const COLOR_MAP: Record<EchoColorKey, EchoColorMeta> = {
  cyan: ECHO_COLORS[0],
  gold: ECHO_COLORS[1],
  violet: ECHO_COLORS[2],
  sky: ECHO_COLORS[3],
};

/**
 * 英文界面下将默认精选星语的中文称号映射为地道英文，不改动共享类型接口
 */
const DEFAULT_AUTHOR_EN_MAP: Record<string, string> = {
  'echo-1': 'Nova · Stargazer',
  'echo-2': 'Aether · Wavebreaker',
  'echo-3': 'Lyra · Windchaser',
  'echo-4': 'Orion · Voyager',
};

const LAUNCH_BUTTON_GRADIENTS: Record<EchoColorKey, string> = {
  cyan: 'linear-gradient(125deg, #22f5d0 0%, #67e8f9 100%)',
  gold: 'linear-gradient(125deg, #fde047 0%, #fbbf24 100%)',
  violet: 'linear-gradient(125deg, #d8b4fe 0%, #67e8f9 100%)',
  sky: 'linear-gradient(125deg, #7dd3fc 0%, #22f5d0 100%)',
};

function isValidEchoColor(value: unknown): value is EchoColorKey {
  return value === 'cyan' || value === 'gold' || value === 'violet' || value === 'sky';
}

function loadSavedEchoes(): EchoMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ECHO_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is EchoMessage => {
        if (!item || typeof item !== 'object') return false;
        const rec = item as Record<string, unknown>;
        return (
          typeof rec.id === 'string' &&
          typeof rec.author === 'string' &&
          typeof rec.message === 'string' &&
          isValidEchoColor(rec.color) &&
          typeof rec.timestamp === 'string'
        );
      })
      .map((item) => ({ ...item, isDefault: false }));
  } catch {
    return [];
  }
}

function formatTodayDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function renderSocialIcon(icon: SocialLink['icon']): React.ReactNode {
  switch (icon) {
    case 'github':
      return <Github className="h-4 w-4" />;
    case 'twitter':
      return <Twitter className="h-4 w-4" />;
    case 'mail':
      return <Mail className="h-4 w-4" />;
    case 'globe':
      return <Globe className="h-4 w-4" />;
    case 'sparkles':
    default:
      return <Sparkles className="h-4 w-4" />;
  }
}

/**
 * 动态磁吸社交徽章卡片
 */
const MagneticSocialBadge: React.FC<{ social: SocialLink }> = ({ social }) => {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const isExternal = social.href.startsWith('http');

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const relY = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setOffset({ x: relX * 12, y: relY * 10 });
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  return (
    <a
      href={social.href}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noopener noreferrer' : undefined}
      data-cursor="pointer"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
      }}
      className="group relative flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-3.5 transition-[transform,border-color,background-color,box-shadow] duration-300 ease-out hover:border-[#22f5d0]/40 hover:bg-white/[0.075] hover:shadow-[0_14px_34px_-16px_rgba(34,245,208,0.45)]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-200 transition-colors group-hover:border-[#22f5d0]/40 group-hover:text-[#22f5d0]">
          {renderSocialIcon(social.icon)}
        </span>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-white">{social.label}</div>
          <div className="font-mono-tech truncate text-[11px] text-slate-400 group-hover:text-slate-300">
            {social.handle}
          </div>
        </div>
      </div>

      <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#22f5d0]" />
    </a>
  );
};

interface BurstSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

export const ContactSection: React.FC = () => {
  const { locale, pick } = useLocale();

  // 邮箱复制 Toast 状态
  const [copied, setCopied] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  // 星际留言板状态
  const [userEchoes, setUserEchoes] = useState<EchoMessage[]>(loadSavedEchoes);
  const [authorInput, setAuthorInput] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [selectedColor, setSelectedColor] = useState<EchoColorKey>('cyan');
  const [activeFilter, setActiveFilter] = useState<'all' | EchoColorKey>('all');
  const [formHint, setFormHint] = useState<string | null>(null);

  // 星尘礼花 Canvas 引用
  const wallCardRef = useRef<HTMLDivElement | null>(null);
  const burstCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const launchBtnRef = useRef<HTMLButtonElement | null>(null);
  const burstRafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (burstRafRef.current !== null) {
        window.cancelAnimationFrame(burstRafRef.current);
      }
    };
  }, []);

  // 保存用户留言到 localStorage
  const persistUserEchoes = useCallback((next: EchoMessage[]) => {
    try {
      window.localStorage.setItem(ECHO_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // 忽略隐私模式或配额限制
    }
  }, []);

  // 一键复制邮箱 + 发光 Toast
  const handleCopyEmail = useCallback(async () => {
    const email = siteConfig.brand.email;
    let success = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(email);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const temp = document.createElement('textarea');
        temp.value = email;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
        success = true;
      } catch {
        success = false;
      }
    }

    if (success) {
      setCopied(true);
      setToastVisible(true);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        setToastVisible(false);
      }, 2600);
    }
  }, []);

  // 触发轻量微型星尘礼花爆发特效
  const triggerStardustBurst = useCallback((colorKey: EchoColorKey) => {
    const canvas = burstCanvasRef.current;
    const card = wallCardRef.current;
    if (!canvas || !card) return;

    const cardRect = card.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(200, Math.floor(cardRect.width));
    const height = Math.max(200, Math.floor(cardRect.height));

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 确定礼花发射原点（优先取“发射星语”按钮中心）
    let originX = width * 0.72;
    let originY = 170;
    if (launchBtnRef.current) {
      const btnRect = launchBtnRef.current.getBoundingClientRect();
      originX = btnRect.left - cardRect.left + btnRect.width * 0.5;
      originY = btnRect.top - cardRect.top + btnRect.height * 0.5;
    }

    const palette = COLOR_MAP[colorKey];
    const colors = ['#ffffff', palette.hex, palette.secondaryHex, '#38bdf8'];
    const sparks: BurstSpark[] = [];

    for (let i = 0; i < 54; i += 1) {
      const angle = (Math.PI * 2 * i) / 54 + (Math.random() - 0.5) * 0.35;
      const speed = 2.1 + Math.random() * 5.8;
      sparks.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.4,
        size: 1.6 + Math.random() * 2.8,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.55,
        color: colors[i % colors.length],
      });
    }

    if (burstRafRef.current !== null) {
      window.cancelAnimationFrame(burstRafRef.current);
    }

    let last = performance.now();
    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      let alive = 0;
      for (let i = 0; i < sparks.length; i += 1) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) continue;
        alive += 1;

        s.vx *= 0.965;
        s.vy = s.vy * 0.965 + 6.5 * dt;
        s.x += s.vx;
        s.y += s.vy;

        const alpha = 1 - s.life / s.maxLife;
        const r = s.size * (0.55 + alpha * 0.65);

        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();

        // 十字星芒高光
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(s.x - r * 2.4, s.y);
        ctx.lineTo(s.x + r * 2.4, s.y);
        ctx.moveTo(s.x, s.y - r * 2.4);
        ctx.lineTo(s.x, s.y + r * 2.4);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;

      if (alive > 0) {
        burstRafRef.current = window.requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, width, height);
        burstRafRef.current = null;
      }
    };

    burstRafRef.current = window.requestAnimationFrame(animate);
  }, []);

  // 提交星语
  const submitEcho = useCallback(() => {
    const trimmedMsg = messageInput.trim();
    if (!trimmedMsg) {
      setFormHint(
        locale === 'zh' ? '请先写下一句你想留给星海的话' : 'Write a note for the sky before launching'
      );
      return;
    }

    const fallbackAuthor = locale === 'zh' ? '无名逐光者' : 'Cosmic Wanderer';
    const trimmedAuthor = authorInput.trim() || fallbackAuthor;

    const newEcho: EchoMessage = {
      id: `user-echo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      author: trimmedAuthor.slice(0, 28),
      message: trimmedMsg.slice(0, MAX_ECHO_LENGTH),
      color: selectedColor,
      timestamp: formatTodayDate(),
      isDefault: false,
    };

    setUserEchoes((prev) => {
      const next = [newEcho, ...prev];
      persistUserEchoes(next);
      return next;
    });

    setMessageInput('');
    setFormHint(null);
    if (activeFilter !== 'all' && activeFilter !== selectedColor) {
      setActiveFilter('all');
    }
    triggerStardustBurst(selectedColor);
  }, [
    activeFilter,
    authorInput,
    locale,
    messageInput,
    persistUserEchoes,
    selectedColor,
    triggerStardustBurst,
  ]);

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submitEcho();
  };

  // 删除用户自行发布的留言（默认精选受保护不可删）
  const handleDeleteEcho = useCallback(
    (id: string) => {
      setUserEchoes((prev) => {
        const next = prev.filter((item) => item.id !== id);
        persistUserEchoes(next);
        return next;
      });
    },
    [persistUserEchoes]
  );

  // 合并列表：用户新发布置顶 + 默认精选双语留言
  const allEchoes = useMemo<EchoMessage[]>(() => {
    return [...userEchoes, ...siteConfig.contact.defaultEchoes];
  }, [userEchoes]);

  const filteredEchoes = useMemo(() => {
    if (activeFilter === 'all') return allEchoes;
    return allEchoes.filter((e) => e.color === activeFilter);
  }, [activeFilter, allEchoes]);

  const colorCounts = useMemo(() => {
    const counts: Record<EchoColorKey, number> = {
      cyan: 0,
      gold: 0,
      violet: 0,
      sky: 0,
    };
    allEchoes.forEach((e) => {
      counts[e.color] += 1;
    });
    return counts;
  }, [allEchoes]);

  return (
    <section
      id="contact"
      className="relative mx-auto w-full max-w-7xl px-5 py-24 sm:px-8 sm:py-32 lg:px-12"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        {/* 左栏：自由同行宣言、呼吸状态、一键复制邮箱与动态磁吸社交徽章 */}
        <div className="flex flex-col justify-between gap-7 lg:col-span-5">
          <div>
            <div className="mb-4 inline-flex items-center gap-2.5">
              <span className="h-[1px] w-7 bg-gradient-to-r from-[#fbbf24] to-transparent" />
              <span className="font-mono-tech text-xs font-medium uppercase tracking-[0.26em] text-[#fbbf24]">
                {pick(siteConfig.contact.eyebrow)}
              </span>
            </div>

            <h2 className="font-display max-w-xl text-balance text-3xl leading-[1.18] font-bold tracking-tight text-white sm:text-4xl lg:text-[2.35rem] xl:text-[2.6rem]">
              <span className="aurora-text">{pick(siteConfig.contact.heading)}</span>
            </h2>

            <p className="mt-4 text-sm leading-relaxed text-slate-300/85 sm:text-base">
              {pick(siteConfig.contact.subheading)}
            </p>

            {/* 实时状态微光呼吸灯卡 */}
            <div className="glass-panel mt-7 rounded-2xl p-4 sm:p-5">
              <div className="flex items-start gap-3.5">
                <span className="relative mt-1 flex h-3 w-3 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22f5d0] opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-[#22f5d0] shadow-[0_0_14px_#22f5d0]" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">
                      {pick(siteConfig.brand.status)}
                    </span>
                    <span className="font-mono-tech inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <MapPin className="h-3 w-3 text-[#38bdf8]" />
                      {pick(siteConfig.brand.location)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {pick(siteConfig.contact.availability)}
                  </p>
                </div>
              </div>

              {/* 一键复制邮箱按钮 */}
              <div className="mt-4 border-t border-white/10 pt-4">
                <button
                  type="button"
                  data-cursor="pointer"
                  onClick={handleCopyEmail}
                  className={`group flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all duration-300 ${
                    copied
                      ? 'border-[#22f5d0]/60 bg-[#22f5d0]/15 text-[#22f5d0] shadow-[0_0_24px_-8px_rgba(34,245,208,0.65)]'
                      : 'border-white/12 bg-[#040817]/70 text-slate-100 hover:border-[#22f5d0]/45 hover:bg-[#071128]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Mail className="h-4 w-4 shrink-0 text-[#22f5d0]" />
                    <div className="min-w-0">
                      <div className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-slate-400">
                        {locale === 'zh' ? '直达星际信箱 · 点击复制' : 'DIRECT SIGNAL · CLICK TO COPY'}
                      </div>
                      <div className="font-mono-tech truncate text-sm font-medium text-white">
                        {siteConfig.brand.email}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors group-hover:border-[#22f5d0]/40 group-hover:text-[#22f5d0]">
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#22f5d0]" />
                        <span>{locale === 'zh' ? '已复制' : 'Copied'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>{locale === 'zh' ? '复制' : 'Copy'}</span>
                      </>
                    )}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* 动态磁吸社交徽章 */}
          <div>
            <div className="font-mono-tech mb-3 text-[11px] uppercase tracking-[0.22em] text-slate-400">
              {locale === 'zh' ? '频段与航标 // SOCIAL CHANNELS' : 'CHANNELS // ORBITAL LINKS'}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {siteConfig.contact.socials.map((social) => (
                <MagneticSocialBadge key={social.id} social={social} />
              ))}
            </div>
          </div>
        </div>

        {/* 右栏：星际漂流留言板（Freedom Echo Wall） */}
        <div
          ref={wallCardRef}
          className="glass-panel aurora-border-glow relative overflow-hidden rounded-3xl p-5 sm:p-7 lg:col-span-7"
        >
          {/* 微型星尘礼花爆发特效画布 */}
          <canvas
            ref={burstCanvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 h-full w-full"
          />

          {/* 留言板头部 */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#22f5d0]/30 bg-[#22f5d0]/12 text-[#22f5d0]">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  {locale === 'zh' ? '星际漂流留言板' : 'Freedom Echo Wall'}
                </h3>
                <p className="text-xs text-slate-400">
                  {locale === 'zh'
                    ? '写下一句关于自由的话，点亮一颗专属星尘'
                    : 'Leave a note on freedom and light a star in this sky'}
                </p>
              </div>
            </div>

            <span className="glass-pill font-mono-tech rounded-full px-3 py-1 text-xs text-slate-300">
              {allEchoes.length} {locale === 'zh' ? '条星语' : 'Echoes'}
            </span>
          </div>

          {/* 发射星语表单 */}
          <form onSubmit={handleFormSubmit} className="relative z-10 mt-5 space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label htmlFor="echo-author" className="sr-only">
                  {locale === 'zh' ? '你的星际昵称' : 'Your Name'}
                </label>
                <input
                  id="echo-author"
                  type="text"
                  maxLength={28}
                  value={authorInput}
                  onChange={(e) => setAuthorInput(e.target.value)}
                  placeholder={locale === 'zh' ? '你的昵称（可选）' : 'Your callsign (optional)'}
                  className="w-full rounded-xl border border-white/12 bg-[#040816]/75 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#22f5d0]/60 focus:outline-none"
                />
              </div>

              {/* 4 种星尘色系选择 */}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#040816]/55 px-3.5 py-2 sm:col-span-7">
                <span className="font-mono-tech text-[11px] uppercase tracking-wider text-slate-400">
                  {locale === 'zh' ? '星尘色系' : 'Star Hue'}
                </span>
                <div className="flex items-center gap-2.5">
                  {ECHO_COLORS.map((c) => {
                    const active = selectedColor === c.key;
                    return (
                      <button
                        key={c.key}
                        type="button"
                        data-cursor="pointer"
                        onClick={() => setSelectedColor(c.key)}
                        title={pick(c.label)}
                        aria-label={pick(c.label)}
                        aria-pressed={active}
                        className={`relative h-5 w-5 rounded-full transition-all duration-300 ${
                          active
                            ? 'scale-115 ring-2 ring-white ring-offset-2 ring-offset-[#040816]'
                            : 'opacity-70 hover:scale-110 hover:opacity-100'
                        }`}
                        style={{
                          backgroundImage: `radial-gradient(circle at 35% 35%, #ffffff 0%, ${c.hex} 65%)`,
                          boxShadow: active ? `0 0 14px ${c.hex}` : 'none',
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="relative">
              <label htmlFor="echo-message" className="sr-only">
                {locale === 'zh' ? '留言内容' : 'Your echo message'}
              </label>
              <textarea
                id="echo-message"
                rows={3}
                maxLength={MAX_ECHO_LENGTH}
                value={messageInput}
                onChange={(e) => {
                  setMessageInput(e.target.value);
                  if (formHint) setFormHint(null);
                }}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    submitEcho();
                  }
                }}
                placeholder={
                  locale === 'zh'
                    ? '写下你此刻关于自由、星空或未来的回响…（Ctrl + Enter 快捷发射）'
                    : 'Share a thought on freedom, cosmos, or your next voyage… (Ctrl+Enter to launch)'
                }
                className="w-full resize-none rounded-2xl border border-white/12 bg-[#040816]/75 px-4 py-3 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-[#22f5d0]/60 focus:outline-none"
              />
              <span className="font-mono-tech pointer-events-none absolute right-3.5 bottom-3 text-[11px] text-slate-500">
                {messageInput.length}/{MAX_ECHO_LENGTH}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-h-[18px] text-xs text-amber-300">
                {formHint ?? (
                  <span className="text-slate-500">
                    {locale === 'zh'
                      ? '新星语将保存在你的本地浏览器中'
                      : 'Your echoes persist locally in this browser'}
                  </span>
                )}
              </div>

              <button
                ref={launchBtnRef}
                type="submit"
                data-cursor="pointer"
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-[#040712] transition-all duration-300 hover:scale-[1.03] hover:brightness-105 active:scale-[0.98] sm:text-sm"
                style={{
                  color: '#040712',
                  backgroundImage: LAUNCH_BUTTON_GRADIENTS[selectedColor],
                  boxShadow: `0 10px 28px -8px ${COLOR_MAP[selectedColor].hex}`,
                }}
              >
                <Send className="h-3.5 w-3.5 text-[#040712]" />
                <span>{locale === 'zh' ? '发射星语' : 'Launch Echo'}</span>
              </button>
            </div>
          </form>

          {/* 色系筛选栏 */}
          <div className="relative z-10 mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
            <button
              type="button"
              data-cursor="pointer"
              onClick={() => setActiveFilter('all')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                activeFilter === 'all'
                  ? 'border border-white/35 bg-white/14 text-white'
                  : 'border border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-slate-200'
              }`}
            >
              <span>{locale === 'zh' ? '全部' : 'All'}</span>
              <span className="font-mono-tech text-[10px] opacity-80">{allEchoes.length}</span>
            </button>

            {ECHO_COLORS.map((c) => {
              const active = activeFilter === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  data-cursor="pointer"
                  onClick={() => setActiveFilter(c.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                    active
                      ? c.badgeClass
                      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-slate-200'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: c.hex, boxShadow: `0 0 8px ${c.hex}` }}
                  />
                  <span>{pick(c.label)}</span>
                  <span className="font-mono-tech text-[10px] opacity-75">
                    {colorCounts[c.key]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 漂流留言卡片流（支持独立滚动，不与 Lenis 冲突） */}
          <div
            data-lenis-prevent
            className="relative z-10 mt-4 max-h-[370px] space-y-3 overflow-y-auto pr-1"
          >
            {filteredEchoes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/12 bg-white/[0.02] px-4 py-10 text-center text-xs text-slate-400">
                {locale === 'zh'
                  ? '该星尘色系下还没有回响，成为第一颗点亮它的星吧。'
                  : 'No echoes in this starlight hue yet—be the first to light it.'}
              </div>
            ) : (
              filteredEchoes.map((echo) => {
                const tone = COLOR_MAP[echo.color] ?? COLOR_MAP.cyan;
                const displayAuthor =
                  locale === 'en' && echo.isDefault
                    ? (DEFAULT_AUTHOR_EN_MAP[echo.id] ?? echo.author)
                    : echo.author;
                return (
                  <article
                    key={echo.id}
                    className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#050b1c]/68 p-4 transition-all duration-300 hover:border-white/20 hover:bg-[#08122b]/75"
                    style={{
                      boxShadow: `inset 3px 0 0 0 ${tone.hex}`,
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor: tone.hex,
                            boxShadow: `0 0 10px ${tone.hex}`,
                          }}
                        />
                        <span className="truncate text-xs font-semibold text-white sm:text-sm">
                          {displayAuthor}
                        </span>
                        {echo.isDefault ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] text-slate-400">
                            <Star className="h-2.5 w-2.5 text-[#fbbf24]" />
                            {locale === 'zh' ? '星海精选' : 'Featured'}
                          </span>
                        ) : (
                          <span className="rounded-full border border-[#22f5d0]/30 bg-[#22f5d0]/12 px-2 py-0.5 text-[10px] text-[#22f5d0]">
                            {locale === 'zh' ? '我的星语' : 'Yours'}
                          </span>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <time className="font-mono-tech text-[11px] text-slate-500">
                          {echo.timestamp}
                        </time>
                        {!echo.isDefault && (
                          <button
                            type="button"
                            data-cursor="pointer"
                            onClick={() => handleDeleteEcho(echo.id)}
                            aria-label={locale === 'zh' ? '删除这条留言' : 'Delete this echo'}
                            title={locale === 'zh' ? '删除留言' : 'Delete echo'}
                            className="flex h-6 w-6 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="mt-2.5 text-sm leading-relaxed text-slate-200/92">
                      {pick(echo.message)}
                    </p>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* 一键复制邮箱发光 Toast 提示 */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-7 left-1/2 z-50 -translate-x-1/2 transition-all duration-400 ${
          toastVisible
            ? 'translate-y-0 opacity-100'
            : 'translate-y-4 opacity-0'
        }`}
      >
        <div className="glass-pill flex items-center gap-2.5 rounded-full border border-[#22f5d0]/45 px-5 py-2.5 text-xs font-medium text-white shadow-[0_12px_36px_-8px_rgba(34,245,208,0.55)] sm:text-sm">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#22f5d0]/20 text-[#22f5d0]">
            <Check className="h-3.5 w-3.5" />
          </span>
          <span>
            {locale === 'zh'
              ? `已复制 ${siteConfig.brand.email} · 期待你的星际信号`
              : `Copied ${siteConfig.brand.email} · Ready for your signal`}
          </span>
        </div>
      </div>
    </section>
  );
};
