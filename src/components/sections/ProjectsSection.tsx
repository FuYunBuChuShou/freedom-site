import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { siteConfig } from '../../config/site';
import { useLocale } from '../../context/LocaleContext';
import type { ProjectCategory, ProjectItem } from '../../types/site';
import { ProjectModal } from './ProjectModal';

export interface ProjectsSectionProps {
  onModalChange?: (open: boolean) => void;
}

interface ProjectCardProps {
  project: ProjectItem;
  categoryLabel: string;
  onSelect: (project: ProjectItem) => void;
}

const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  categoryLabel,
  onSelect,
}) => {
  const { locale, pick } = useLocale();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [tilt, setTilt] = useState({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    active: false,
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const ry = (px - 0.5) * 12; // max +/- 6 deg
    const rx = (0.5 - py) * 10; // max +/- 5 deg

    setTilt({
      rx,
      ry,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(project);
    }
  };

  return (
    <div
      ref={cardRef}
      role="button"
      tabIndex={0}
      data-cursor="view"
      onClick={() => onSelect(project)}
      onKeyDown={handleKeyDown}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label={`${pick(project.title)} — ${pick(project.subtitle)}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-3xl glass-panel cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22f5d0]"
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translate3d(0, ${tilt.active ? '-4px' : '0px'}, 0)`,
        transition: tilt.active
          ? 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1), border-color 280ms ease, box-shadow 280ms ease'
          : 'transform 540ms cubic-bezier(0.16, 1, 0.3, 1), border-color 320ms ease, box-shadow 320ms ease',
        borderColor: tilt.active ? `${project.accentFrom}5c` : undefined,
        boxShadow: tilt.active
          ? `0 28px 64px -22px rgba(0,0,0,0.85), 0 0 36px -14px ${project.accentFrom}45`
          : undefined,
        transformStyle: 'preserve-3d',
      }}
    >
      {/* Holographic spotlight reflection layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
        style={{
          opacity: tilt.active ? 1 : 0,
          backgroundImage: `radial-gradient(340px circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.16) 0%, ${project.accentFrom}22 26%, ${project.accentTo}12 52%, transparent 72%)`,
          mixBlendMode: 'screen',
        }}
      />

      {/* Cover Image Area (16:10) */}
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        {/* Procedural fluid aurora fallback canvas */}
        <div
          className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          style={{
            backgroundImage: `radial-gradient(circle at 22% 24%, ${project.accentFrom}66 0%, transparent 56%), radial-gradient(circle at 82% 76%, ${project.accentTo}66 0%, transparent 56%), linear-gradient(135deg, #071028 0%, #0a1736 52%, #050918 100%)`,
          }}
        />

        {imgFailed && (
          <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
            <svg viewBox="0 0 320 200" className="h-full w-full opacity-45">
              <defs>
                <linearGradient id={`cardGrad-${project.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={project.accentFrom} />
                  <stop offset="100%" stopColor={project.accentTo} />
                </linearGradient>
              </defs>
              <circle
                cx="160"
                cy="100"
                r="70"
                fill="none"
                stroke={`url(#cardGrad-${project.id})`}
                strokeWidth="1.2"
                strokeDasharray="4 7"
              />
              <path
                d="M10 140 Q105 62 175 112 T310 75"
                fill="none"
                stroke={`url(#cardGrad-${project.id})`}
                strokeWidth="1.8"
              />
            </svg>
            <span className="font-display pointer-events-none absolute text-5xl font-extrabold tracking-[0.2em] text-white/15">
              {project.index}
            </span>
          </div>
        )}

        {!imgFailed && (
          <img
            src={project.coverImage}
            alt={pick(project.title)}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="relative z-[1] h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]"
          />
        )}

        {/* Cover top & bottom atmospheric gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2]"
          style={{
            backgroundImage:
              'linear-gradient(180deg, rgba(4,7,18,0.45) 0%, transparent 34%, transparent 58%, rgba(6,11,26,0.92) 100%)',
          }}
        />

        {/* Top badges */}
        <div className="absolute top-3.5 right-3.5 left-3.5 z-[3] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className="font-mono-tech rounded-full border px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur-md"
              style={{
                backgroundColor: 'rgba(4, 7, 18, 0.64)',
                color: project.accentFrom,
                borderColor: `${project.accentFrom}55`,
              }}
            >
              {project.index}
            </span>
            <span className="rounded-full border border-white/15 bg-[#040712]/60 px-2.5 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur-md">
              {categoryLabel}
            </span>
          </div>

          <span className="font-mono-tech rounded-full border border-white/12 bg-[#040712]/55 px-2.5 py-0.5 text-[10px] text-slate-300 backdrop-blur-md">
            {project.year}
          </span>
        </div>
      </div>

      {/* Card Text Body */}
      <div className="relative z-10 flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold tracking-tight text-white transition-colors duration-300 group-hover:text-[#22f5d0]">
              {pick(project.title)}
            </h3>
            <p className="mt-1 text-xs font-medium text-slate-400">
              {pick(project.subtitle)}
            </p>
          </div>

          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-slate-300 transition-all duration-300 group-hover:border-[#22f5d0]/60 group-hover:bg-[#22f5d0]/15 group-hover:text-[#22f5d0]">
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>

        <p className="mt-3.5 line-clamp-3 flex-1 text-sm leading-[1.75] text-slate-300/85">
          {pick(project.summary)}
        </p>

        {/* Bottom Tags + Inspect Cue */}
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
          <div className="flex flex-wrap gap-1.5">
            {project.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="font-mono-tech rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] text-slate-300"
              >
                {tag}
              </span>
            ))}
          </div>

          <span className="font-mono-tech shrink-0 text-[10px] tracking-[0.16em] text-[#22f5d0]/80 uppercase opacity-80 transition-opacity group-hover:opacity-100">
            {locale === 'zh' ? '详情' : 'INSPECT'}
          </span>
        </div>
      </div>
    </div>
  );
};

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({ onModalChange }) => {
  const { pick } = useLocale();
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const onModalChangeRef = useRef(onModalChange);

  useEffect(() => {
    onModalChangeRef.current = onModalChange;
  }, [onModalChange]);

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'all') return siteConfig.projects.items;
    return siteConfig.projects.items.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  const selectedProject = useMemo(() => {
    if (!selectedProjectId) return null;
    return siteConfig.projects.items.find((item) => item.id === selectedProjectId) ?? null;
  }, [selectedProjectId]);

  // Notify parent when modal opens/closes so Lenis pauses cleanly
  useEffect(() => {
    onModalChangeRef.current?.(Boolean(selectedProject));
  }, [selectedProject]);

  // Ensure parent scroll lock is always released on unmount
  useEffect(() => {
    return () => {
      onModalChangeRef.current?.(false);
    };
  }, []);

  const categoryLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    siteConfig.projects.categories.forEach((cat) => {
      map.set(cat.key, pick(cat.label));
    });
    return map;
  }, [pick]);

  const getCategoryCount = (key: ProjectCategory) => {
    if (key === 'all') return siteConfig.projects.items.length;
    return siteConfig.projects.items.filter((item) => item.category === key).length;
  };

  return (
    <section
      id="works"
      className="relative px-6 py-28 sm:px-10 sm:py-36 lg:px-16"
    >
      <div className="mx-auto max-w-7xl">
        {/* Header + Category Filter Pills */}
        <div className="flex flex-col justify-between gap-7 lg:flex-row lg:items-end lg:gap-8">
          <div className="min-w-0 max-w-3xl flex-1">
            <div className="inline-flex items-center gap-3">
              <span className="h-[1px] w-8 bg-gradient-to-r from-[#22f5d0] to-transparent" />
              <span className="font-mono-tech text-xs font-medium tracking-[0.24em] text-[#22f5d0] uppercase">
                {pick(siteConfig.projects.eyebrow)}
              </span>
            </div>

            <h2 className="font-display mt-5 text-balance text-3xl leading-[1.2] font-bold tracking-tight text-white sm:text-5xl">
              {pick(siteConfig.projects.heading)}
            </h2>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300/80 sm:text-base">
              {pick(siteConfig.projects.subheading)}
            </p>
          </div>

          {/* Category Filter Capsules */}
          <div
            role="tablist"
            aria-label="Project categories"
            className="glass-pill inline-flex shrink-0 flex-wrap items-center gap-1 self-start rounded-full p-1.5 md:flex-nowrap lg:self-end"
          >
            {siteConfig.projects.categories.map((cat) => {
              const isActive = activeCategory === cat.key;
              const count = getCategoryCount(cat.key);
              return (
                <button
                  key={cat.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-cursor="pointer"
                  onClick={() => setActiveCategory(cat.key)}
                  className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition-all duration-300 ${
                    isActive
                      ? 'bg-gradient-to-r from-[#22f5d0]/25 via-[#38bdf8]/22 to-[#a855f7]/22 text-white shadow-[inset_0_0_0_1px_rgba(34,245,208,0.5),0_0_20px_-6px_rgba(34,245,208,0.5)]'
                      : 'text-slate-300/80 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span>{pick(cat.label)}</span>
                  <span
                    className={`font-mono-tech text-[10px] ${
                      isActive ? 'text-[#22f5d0]' : 'text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2-3 Column 3D Perspective Tilt Gallery Grid */}
        <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              categoryLabel={categoryLabelMap.get(project.category) ?? project.category}
              onSelect={(p) => setSelectedProjectId(p.id)}
            />
          ))}
        </div>
      </div>

      {/* Fullscreen Liquid-Glass Project Detail Modal */}
      <ProjectModal
        project={selectedProject}
        projects={filteredProjects.length > 1 ? filteredProjects : siteConfig.projects.items}
        onClose={() => setSelectedProjectId(null)}
        onSelectProject={(p) => setSelectedProjectId(p.id)}
      />
    </section>
  );
};
