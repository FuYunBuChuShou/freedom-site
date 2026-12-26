import React, { useEffect, useRef, useState } from 'react';
import { useLocale } from '../../context/LocaleContext';

type CursorVariant = 'default' | 'pointer' | 'view' | 'drag' | 'draw';

const LABELS: Record<Exclude<CursorVariant, 'default' | 'pointer'>, { zh: string; en: string }> = {
  view: { zh: '探索', en: 'VIEW' },
  drag: { zh: '拖拽', en: 'DRAG' },
  draw: { zh: '绘星', en: 'DRAW' },
};

export const CustomCursor: React.FC = () => {
  const { locale } = useLocale();
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [variant, setVariant] = useState<CursorVariant>('default');

  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({ x: -100, y: -100 });
  const ringPosRef = useRef({ x: -100, y: -100 });
  const hasMovedRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setEnabled(mq.matches);
    sync();

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  useEffect(() => {
    if (!enabled) {
      document.body.classList.remove('custom-cursor-active');
      return;
    }

    document.body.classList.add('custom-cursor-active');

    const resolveCursorVariant = (target: EventTarget | null): CursorVariant => {
      if (!(target instanceof Element)) return 'default';
      const customEl = target.closest('[data-cursor]');
      if (customEl) {
        const attr = customEl.getAttribute('data-cursor');
        if (attr === 'view' || attr === 'drag' || attr === 'draw' || attr === 'pointer') {
          return attr;
        }
      }
      if (target.closest('a, button, [role="button"], summary, label[for]')) {
        return 'pointer';
      }
      return 'default';
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      targetRef.current.x = e.clientX;
      targetRef.current.y = e.clientY;

      if (!hasMovedRef.current) {
        hasMovedRef.current = true;
        ringPosRef.current.x = e.clientX;
        ringPosRef.current.y = e.clientY;
      }

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }

      setVisible(true);
      setVariant(resolveCursorVariant(e.target));
    };

    const handlePointerDown = () => setPressed(true);
    const handlePointerUp = () => setPressed(false);
    const handlePointerLeave = () => {
      setVisible(false);
      setPressed(false);
    };
    const handleWindowBlur = () => {
      setVisible(false);
      setPressed(false);
    };

    let rafId = 0;
    const animate = () => {
      const lerp = 0.16;
      ringPosRef.current.x += (targetRef.current.x - ringPosRef.current.x) * lerp;
      ringPosRef.current.y += (targetRef.current.y - ringPosRef.current.y) * lerp;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringPosRef.current.x}px, ${ringPosRef.current.y}px, 0)`;
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('blur', handleWindowBlur);
      document.body.classList.remove('custom-cursor-active');
    };
  }, [enabled]);

  if (!enabled) return null;

  const isLabeled = variant === 'view' || variant === 'drag' || variant === 'draw';
  const isPointer = variant === 'pointer';

  const ringSize = isLabeled ? 72 : isPointer ? 44 : 32;
  const ringScale = pressed ? 0.86 : 1;

  const labelText = isLabeled ? LABELS[variant][locale] : '';

  const ringBorderColor =
    variant === 'draw'
      ? 'rgba(251, 191, 36, 0.72)'
      : variant === 'drag'
      ? 'rgba(168, 85, 247, 0.72)'
      : isLabeled || isPointer
      ? 'rgba(34, 245, 208, 0.72)'
      : 'rgba(148, 226, 255, 0.42)';

  const ringBackground = isLabeled
    ? 'radial-gradient(circle, rgba(34, 245, 208, 0.22) 0%, rgba(7, 13, 31, 0.62) 72%)'
    : isPointer
    ? 'rgba(34, 245, 208, 0.08)'
    : 'transparent';

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[95] overflow-hidden">
      {/* Outer damped aurora halo ring */}
      <div
        ref={ringRef}
        className="fixed top-0 left-0 will-change-transform"
        style={{
          opacity: visible ? 1 : 0,
          transition: 'opacity 220ms ease',
        }}
      >
        <div
          className="flex items-center justify-center rounded-full backdrop-blur-[4px]"
          style={{
            width: `${ringSize}px`,
            height: `${ringSize}px`,
            marginLeft: `${-ringSize / 2}px`,
            marginTop: `${-ringSize / 2}px`,
            border: `1px solid ${ringBorderColor}`,
            background: ringBackground,
            boxShadow: isLabeled
              ? '0 0 28px rgba(34, 245, 208, 0.3), inset 0 0 16px rgba(255, 255, 255, 0.08)'
              : isPointer
              ? '0 0 18px rgba(34, 245, 208, 0.22)'
              : '0 0 10px rgba(56, 189, 248, 0.14)',
            transform: `scale(${ringScale})`,
            transition:
              'width 260ms cubic-bezier(0.16, 1, 0.3, 1), height 260ms cubic-bezier(0.16, 1, 0.3, 1), margin 260ms cubic-bezier(0.16, 1, 0.3, 1), transform 180ms ease, border-color 220ms ease, background 220ms ease',
          }}
        >
          {isLabeled && (
            <span className="font-mono-tech select-none text-[10px] font-medium tracking-[0.2em] text-white uppercase">
              {labelText}
            </span>
          )}
        </div>
      </div>

      {/* Inner starlight core dot */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 will-change-transform"
        style={{
          opacity: visible ? (isLabeled ? 0 : 1) : 0,
          transition: 'opacity 180ms ease',
        }}
      >
        <div
          className="h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f8fafc]"
          style={{
            transform: `translate(-50%, -50%) scale(${pressed ? 0.65 : isPointer ? 1.25 : 1})`,
            boxShadow: '0 0 12px rgba(34, 245, 208, 0.95), 0 0 4px rgba(255, 255, 255, 0.95)',
            transition: 'transform 160ms ease',
          }}
        />
      </div>
    </div>
  );
};
