import { type ReactElement, useEffect, useRef, useState } from 'react';

export function AetherBackdrop(): ReactElement {
  const [scrollRatio, setScrollRatio] = useState(0);
  const pointerHaloRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleScroll = (): void => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      setScrollRatio(maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer =
      typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

    let rafId: number | null = null;
    let active = false;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.25;
    let currentX = targetX;
    let currentY = targetY;

    const tick = (): void => {
      const node = pointerHaloRef.current;
      currentX += (targetX - currentX) * 0.055;
      currentY += (targetY - currentY) * 0.055;
      if (node !== null) {
        node.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0) translate(-50%, -50%)`;
        node.style.opacity = active ? '1' : '0';
      }
      const settled = Math.abs(targetX - currentX) < 0.4 && Math.abs(targetY - currentY) < 0.4;
      if (settled) {
        rafId = null;
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const schedule = (): void => {
      rafId ??= window.requestAnimationFrame(tick);
    };

    const handlePointerMove = (event: PointerEvent): void => {
      if (prefersReduced || isCoarsePointer) {
        return;
      }
      targetX = event.clientX;
      targetY = event.clientY;
      active = true;
      schedule();
    };

    const handlePointerLeave = (): void => {
      active = false;
      const node = pointerHaloRef.current;
      if (node !== null) {
        node.style.opacity = '0';
      }
    };

    if (!prefersReduced && !isCoarsePointer) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      document.documentElement.addEventListener('mouseleave', handlePointerLeave);
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pointermove', handlePointerMove);
      document.documentElement.removeEventListener('mouseleave', handlePointerLeave);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const ringCircumference = 2 * Math.PI * 19;
  const ringOffset = ringCircumference * (1 - scrollRatio);
  const showBackToTop = scrollRatio > 0.08;

  return (
    <>
      {/* Slow, unobtrusive architectural cyber atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
      >
        {/* Ultra-slow breathing zenith & flank atmospheric mist */}
        <div className="animate-zenith-breathe absolute -top-40 left-1/2 h-[420px] w-[780px] rounded-full bg-[#5b5bd6]/[0.045] blur-3xl will-change-transform dark:bg-[#818cf8]/[0.075]" />
        <div className="animate-zenith-drift absolute right-[8%] top-[28%] h-72 w-72 rounded-full bg-[#0284c7]/[0.03] blur-3xl will-change-transform dark:bg-[#38bdf8]/[0.05]" />

        {/* Whisper-quiet 1px architectural blueprint calibration scanline */}
        <div className="animate-horizon-scan absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#5b5bd6]/35 to-transparent will-change-transform dark:via-[#818cf8]/40" />

        {/* Damped silk pointer-following ambient light (0% CPU when still) */}
        <div
          ref={pointerHaloRef}
          style={{ opacity: 0 }}
          className="absolute left-0 top-0 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(91,91,214,0.055)_0%,rgba(2,132,199,0.025)_38%,transparent_70%)] transition-opacity duration-700 will-change-transform dark:bg-[radial-gradient(circle,rgba(129,140,248,0.085)_0%,rgba(56,189,248,0.035)_38%,transparent_70%)]"
        />
      </div>

      <button
        type="button"
        onClick={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        aria-label="返回页面顶部"
        title="返回顶部"
        className={`fixed bottom-6 right-6 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-slate-900/10 bg-white/85 text-slate-700 shadow-[0_8px_24px_-10px_rgba(15,23,42,0.2)] backdrop-blur-md transition-all duration-300 hover:border-[#5b5bd6]/45 hover:text-[#5b5bd6] dark:border-slate-400/18 dark:bg-[#121521]/85 dark:text-slate-300 dark:shadow-[0_10px_28px_-10px_rgba(0,0,0,0.8)] dark:hover:border-[#818cf8]/50 dark:hover:text-[#a5b4fc] ${
          showBackToTop
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-3 opacity-0'
        }`}
      >
        <svg
          viewBox="0 0 44 44"
          className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="22"
            cy="22"
            r="19"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeWidth="1.5"
          />
          <circle
            cx="22"
            cy="22"
            r="19"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeDasharray={ringCircumference}
            strokeDashoffset={ringOffset}
            className="text-[#5b5bd6] transition-[stroke-dashoffset] duration-150 ease-out dark:text-[#818cf8]"
          />
        </svg>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="relative h-4 w-4"
        >
          <path d="M12 17V7" />
          <path d="M7.5 11.5L12 7l4.5 4.5" />
        </svg>
      </button>
    </>
  );
}
