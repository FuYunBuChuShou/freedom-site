import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Github,
  Sparkles,
  X,
} from 'lucide-react';
import { siteConfig } from '../../config/site';
import { useLocale } from '../../context/LocaleContext';
import type { ProjectItem } from '../../types/site';
import { MagneticButton } from '../ui/MagneticButton';

export interface ProjectModalProps {
  project: ProjectItem | null;
  projects: ProjectItem[];
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  project,
  projects,
  onClose,
  onSelectProject,
}) => {
  const { locale, pick } = useLocale();
  const [imgFailed, setImgFailed] = useState(false);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  const list = projects.length > 0 ? projects : siteConfig.projects.items;
  const currentIndex = project ? list.findIndex((p) => p.id === project.id) : -1;
  const prevProject =
    currentIndex >= 0 ? list[(currentIndex - 1 + list.length) % list.length] : null;
  const nextProject =
    currentIndex >= 0 ? list[(currentIndex + 1) % list.length] : null;

  useEffect(() => {
    setImgFailed(false);
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft' && prevProject && list.length > 1) {
        e.preventDefault();
        onSelectProject(prevProject);
      } else if (e.key === 'ArrowRight' && nextProject && list.length > 1) {
        e.preventDefault();
        onSelectProject(nextProject);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose, onSelectProject, prevProject, nextProject, list.length]);

  if (!project || typeof document === 'undefined') return null;

  const categoryMeta = siteConfig.projects.categories.find(
    (c) => c.key === project.category
  );

  const handleLiveClick = (e: React.MouseEvent<HTMLElement>) => {
    if (!project.liveUrl) return;
    if (project.liveUrl.startsWith('#')) {
      e.preventDefault();
      const targetId = project.liveUrl.slice(1);
      onClose();
      window.setTimeout(() => {
        const target = document.getElementById(targetId);
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6 md:p-8"
    >
      {/* Deep blurred cosmic backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-[#030610]/82 backdrop-blur-2xl transition-opacity duration-300"
      />

      {/* Centered Liquid-Glass Wide Modal */}
      <div className="glass-panel aurora-border-glow relative z-10 flex max-h-[90svh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl shadow-[0_36px_120px_-24px_rgba(0,0,0,0.92)]">
        {/* Sticky Top Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#060c1d]/75 px-5 py-3.5 backdrop-blur-xl sm:px-7">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span
              className="font-mono-tech rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: `${project.accentFrom}1f`,
                color: project.accentFrom,
                borderColor: `${project.accentFrom}44`,
              }}
            >
              {project.index}
            </span>
            {categoryMeta && (
              <span className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-0.5 text-[11px] text-slate-200">
                {pick(categoryMeta.label)}
              </span>
            )}
            <span className="font-mono-tech text-[11px] text-slate-400">{project.year}</span>
            <span className="hidden text-slate-600 sm:inline">•</span>
            <span className="hidden text-xs text-slate-300 sm:inline">{pick(project.role)}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            data-cursor="pointer"
            aria-label={locale === 'zh' ? '关闭详情弹窗' : 'Close project details'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-slate-200 transition-all duration-300 hover:rotate-90 hover:border-[#22f5d0]/60 hover:bg-white/[0.12] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content Body (Lenis isolated via data-lenis-prevent) */}
        <div
          ref={scrollBodyRef}
          data-lenis-prevent
          className="flex-1 overflow-y-auto overscroll-contain"
        >
          {/* Hero Cover Image with Seamless Procedural Aurora Fallback */}
          <div className="relative aspect-[16/9] w-full overflow-hidden sm:aspect-[21/10]">
            {/* Procedural aurora fluid canvas always underneath */}
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `radial-gradient(circle at 20% 25%, ${project.accentFrom}55, transparent 58%), radial-gradient(circle at 82% 72%, ${project.accentTo}60, transparent 55%), linear-gradient(135deg, #060d22 0%, #0a1430 55%, #040712 100%)`,
              }}
            />
            {imgFailed && (
              <svg
                viewBox="0 0 800 380"
                preserveAspectRatio="xMidYMid slice"
                className="absolute inset-0 h-full w-full opacity-40"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={`modalGrad-${project.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={project.accentFrom} />
                    <stop offset="100%" stopColor={project.accentTo} />
                  </linearGradient>
                </defs>
                <circle
                  cx="400"
                  cy="190"
                  r="155"
                  fill="none"
                  stroke={`url(#modalGrad-${project.id})`}
                  strokeWidth="1.2"
                  strokeDasharray="6 10"
                />
                <circle
                  cx="400"
                  cy="190"
                  r="95"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1"
                />
                <path
                  d="M0 245 Q210 130 410 215 T800 165"
                  fill="none"
                  stroke={`url(#modalGrad-${project.id})`}
                  strokeWidth="2"
                  opacity="0.7"
                />
              </svg>
            )}

            {!imgFailed && (
              <img
                src={project.coverImage}
                alt={pick(project.title)}
                onError={() => setImgFailed(true)}
                className="relative z-[1] h-full w-full object-cover"
              />
            )}

            {/* Bottom smooth fade overlay for legible title */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[2]"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, rgba(4,7,18,0.12) 0%, rgba(4,7,18,0.34) 48%, rgba(6,11,26,0.96) 100%)',
              }}
            />

            <div className="absolute right-0 bottom-0 left-0 z-[3] p-5 sm:p-8">
              <p className="font-mono-tech text-[11px] tracking-[0.2em] text-[#22f5d0] uppercase sm:hidden">
                {pick(project.role)}
              </p>
              <h3
                id="project-modal-title"
                className="font-display mt-1 text-2xl font-bold tracking-tight text-white sm:text-4xl"
              >
                {pick(project.title)}
              </h3>
              <p className="mt-1.5 text-sm text-slate-200/85 sm:text-base">
                {pick(project.subtitle)}
              </p>
            </div>
          </div>

          {/* Detail Content Container */}
          <div className="space-y-8 p-5 sm:p-8">
            {/* 3 Core Metrics Grid */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              {project.metrics.map((metric, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-4 text-center sm:px-5 sm:text-left"
                >
                  <div
                    className="font-display text-lg font-bold sm:text-2xl"
                    style={{
                      backgroundImage: `linear-gradient(110deg, #f8fafc 0%, ${project.accentFrom} 55%, ${project.accentTo} 100%)`,
                      WebkitBackgroundClip: 'text',
                      backgroundClip: 'text',
                      color: 'transparent',
                    }}
                  >
                    {metric.value}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400 sm:text-xs">
                    {pick(metric.label)}
                  </div>
                </div>
              ))}
            </div>

            {/* Full Narrative Description */}
            <div>
              <h4 className="font-mono-tech text-[11px] font-medium tracking-[0.22em] text-[#22f5d0] uppercase">
                {locale === 'zh' ? '造物叙事' : 'THE STORY'}
              </h4>
              <p className="mt-3 text-sm leading-[1.9] text-slate-200/90 sm:text-[15.5px]">
                {pick(project.description)}
              </p>
            </div>

            {/* Highlights List */}
            <div>
              <h4 className="font-mono-tech text-[11px] font-medium tracking-[0.22em] text-[#38bdf8] uppercase">
                {locale === 'zh' ? '核心亮点' : 'HIGHLIGHTS'}
              </h4>
              <ul className="mt-3.5 space-y-3">
                {project.highlights.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-4 py-3 text-sm text-slate-200/90"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0"
                      style={{ color: project.accentFrom }}
                    />
                    <span className="leading-relaxed">{pick(item)}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Tech Tags */}
            <div>
              <h4 className="font-mono-tech text-[11px] font-medium tracking-[0.22em] text-slate-400 uppercase">
                {locale === 'zh' ? '技术星图' : 'STACK & CRAFT'}
              </h4>
              <div className="mt-3 flex flex-wrap gap-2">
                {project.tags.map((tag) => (
                  <span
                    key={tag}
                    className="font-mono-tech rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1 text-xs text-slate-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            {(project.liveUrl || project.repoUrl) && (
              <div className="flex flex-wrap items-center gap-3.5 border-t border-white/[0.08] pt-6">
                {project.liveUrl && (
                  <MagneticButton
                    variant="primary"
                    size="md"
                    href={project.liveUrl}
                    target={project.liveUrl.startsWith('http') ? '_blank' : undefined}
                    onClick={handleLiveClick}
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>
                      {locale === 'zh' ? '现场体验' : 'Launch Experience'}
                    </span>
                    <ArrowUpRight className="h-4 w-4" />
                  </MagneticButton>
                )}

                {project.repoUrl && (
                  <MagneticButton
                    variant="glass"
                    size="md"
                    href={project.repoUrl}
                    target="_blank"
                  >
                    <Github className="h-4 w-4" />
                    <span>{locale === 'zh' ? '查看源码' : 'Source Code'}</span>
                  </MagneticButton>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Bottom Prev / Next Seamless Switch Bar */}
        {list.length > 1 && prevProject && nextProject && (
          <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] bg-[#050a18]/85 px-4 py-3 backdrop-blur-xl sm:px-7">
            <button
              type="button"
              onClick={() => onSelectProject(prevProject)}
              data-cursor="pointer"
              className="group flex min-w-0 items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-left transition-all duration-300 hover:border-[#22f5d0]/45 hover:bg-white/[0.08]"
            >
              <ArrowLeft className="h-4 w-4 shrink-0 text-[#22f5d0] transition-transform duration-300 group-hover:-translate-x-0.5" />
              <span className="min-w-0">
                <span className="font-mono-tech block text-[9px] tracking-[0.18em] text-slate-400 uppercase">
                  {locale === 'zh' ? '上一件' : 'PREV'}
                </span>
                <span className="block max-w-[110px] truncate text-xs font-medium text-slate-100 sm:max-w-[180px]">
                  {pick(prevProject.title)}
                </span>
              </span>
            </button>

            <span className="font-mono-tech hidden text-[11px] tracking-[0.2em] text-slate-400 sm:inline">
              {String(currentIndex + 1).padStart(2, '0')} / {String(list.length).padStart(2, '0')}
            </span>

            <button
              type="button"
              onClick={() => onSelectProject(nextProject)}
              data-cursor="pointer"
              className="group flex min-w-0 items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-right transition-all duration-300 hover:border-[#22f5d0]/45 hover:bg-white/[0.08]"
            >
              <span className="min-w-0">
                <span className="font-mono-tech block text-[9px] tracking-[0.18em] text-slate-400 uppercase">
                  {locale === 'zh' ? '下一件' : 'NEXT'}
                </span>
                <span className="block max-w-[110px] truncate text-xs font-medium text-slate-100 sm:max-w-[180px]">
                  {pick(nextProject.title)}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#22f5d0] transition-transform duration-300 group-hover:translate-x-0.5" />
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
