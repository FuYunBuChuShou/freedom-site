import React, { useRef, useState } from 'react';

export type MagneticButtonVariant = 'primary' | 'glass' | 'ghost';
export type MagneticButtonSize = 'sm' | 'md' | 'lg';

export interface MagneticButtonProps {
  children: React.ReactNode;
  variant?: MagneticButtonVariant;
  size?: MagneticButtonSize;
  href?: string;
  target?: string;
  rel?: string;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  strength?: number;
  ariaLabel?: string;
  cursor?: 'pointer' | 'view' | 'drag' | 'draw';
}

const SIZE_CLASSES: Record<MagneticButtonSize, string> = {
  sm: 'px-4 py-2 text-xs gap-2',
  md: 'px-6 py-3 text-sm gap-2.5',
  lg: 'px-7 py-3.5 text-sm sm:text-[15px] gap-2.5',
};

const VARIANT_CLASSES: Record<MagneticButtonVariant, string> = {
  primary:
    'text-[#040712] font-semibold border border-[#99f6e4]/60 shadow-[0_12px_34px_-10px_rgba(34,245,208,0.55)] hover:shadow-[0_16px_44px_-8px_rgba(34,245,208,0.75)]',
  glass:
    'glass-pill aurora-border-glow text-slate-100 font-medium hover:text-white hover:border-[#22f5d0]/45',
  ghost:
    'bg-transparent text-slate-200 font-medium border border-white/10 hover:border-white/25 hover:bg-white/[0.06] hover:text-white',
};

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  variant = 'glass',
  size = 'md',
  href,
  target,
  rel,
  onClick,
  className = '',
  disabled = false,
  type = 'button',
  strength = 11,
  ariaLabel,
  cursor = 'pointer',
}) => {
  const rootRef = useRef<HTMLElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [glow, setGlow] = useState({ x: 50, y: 50, active: false });

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (disabled || e.pointerType === 'touch' || !rootRef.current) return;
    const rect = rootRef.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;

    const dx = (relX - 0.5) * 2 * strength;
    const dy = (relY - 0.5) * 2 * strength;

    setOffset({ x: dx, y: dy });
    setGlow({
      x: Math.max(0, Math.min(100, relX * 100)),
      y: Math.max(0, Math.min(100, relY * 100)),
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setOffset({ x: 0, y: 0 });
    setGlow((prev) => ({ ...prev, active: false }));
  };

  const sharedClassName = [
    'group relative inline-flex items-center justify-center overflow-hidden rounded-full select-none',
    'transition-[box-shadow,border-color,color,background-color] duration-300',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22f5d0]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#040712]',
    disabled ? 'pointer-events-none opacity-45' : 'cursor-pointer',
    SIZE_CLASSES[size],
    VARIANT_CLASSES[variant],
    className,
  ].join(' ');

  const rootStyle: React.CSSProperties = {
    transform: `translate3d(${offset.x.toFixed(2)}px, ${offset.y.toFixed(2)}px, 0)`,
    transition: glow.active
      ? 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1)'
      : 'transform 520ms cubic-bezier(0.22, 1.4, 0.36, 1)',
    ...(variant === 'primary'
      ? {
          background:
            'linear-gradient(115deg, #22f5d0 0%, #38bdf8 52%, #a5f3fc 100%)',
        }
      : {}),
  };

  const innerStyle: React.CSSProperties = {
    transform: `translate3d(${(offset.x * 0.35).toFixed(2)}px, ${(offset.y * 0.35).toFixed(2)}px, 0)`,
    transition: glow.active
      ? 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1)'
      : 'transform 520ms cubic-bezier(0.22, 1.4, 0.36, 1)',
  };

  const innerContent = (
    <>
      {/* Cursor-tracking aurora sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full transition-opacity duration-300"
        style={{
          opacity: glow.active ? 1 : 0,
          background:
            variant === 'primary'
              ? `radial-gradient(120px circle at ${glow.x}% ${glow.y}%, rgba(255, 255, 255, 0.55), transparent 68%)`
              : `radial-gradient(130px circle at ${glow.x}% ${glow.y}%, rgba(34, 245, 208, 0.28), rgba(56, 189, 248, 0.1) 45%, transparent 72%)`,
        }}
      />

      {/* Sweeping aurora specular streak */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 transition-all duration-700 group-hover:left-[125%] group-hover:opacity-100"
      />

      <span className="relative z-10 inline-flex items-center justify-center gap-2" style={innerStyle}>
        {children}
      </span>
    </>
  );

  if (href) {
    const safeRel = target === '_blank' ? rel ?? 'noopener noreferrer' : rel;
    return (
      <a
        ref={rootRef as React.RefObject<HTMLAnchorElement>}
        href={href}
        target={target}
        rel={safeRel}
        onClick={onClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={ariaLabel}
        data-cursor={cursor}
        className={sharedClassName}
        style={rootStyle}
      >
        {innerContent}
      </a>
    );
  }

  return (
    <button
      ref={rootRef as React.RefObject<HTMLButtonElement>}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label={ariaLabel}
      data-cursor={cursor}
      className={sharedClassName}
      style={rootStyle}
    >
      {innerContent}
    </button>
  );
};
