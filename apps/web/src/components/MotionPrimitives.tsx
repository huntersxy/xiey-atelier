import {
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface RevealProps {
  readonly children: ReactNode;
  readonly delayMs?: number;
  readonly immediate?: boolean;
  readonly className?: string;
}

export function Reveal({
  children,
  delayMs = 0,
  immediate = false,
  className = '',
}: RevealProps): ReactElement {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(immediate);
  const [settled, setSettled] = useState(immediate);

  useIsomorphicLayoutEffect(() => {
    if (immediate) {
      setVisible(true);
      setSettled(true);
      return;
    }

    const node = ref.current;
    if (node === null) {
      return;
    }

    if (
      typeof IntersectionObserver === 'undefined' ||
      node.getBoundingClientRect().top <= window.innerHeight + 80
    ) {
      setVisible(true);
      setSettled(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (
          entry !== undefined &&
          (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight + 80)
        ) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0, rootMargin: '0px 0px 80px 0px' },
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [immediate]);

  useEffect(() => {
    if (!visible || settled) {
      return;
    }
    const timer = window.setTimeout(() => {
      setSettled(true);
    }, delayMs + 760);
    return () => {
      window.clearTimeout(timer);
    };
  }, [visible, settled, delayMs]);

  return (
    <div
      ref={ref}
      style={!settled && delayMs > 0 ? { transitionDelay: `${String(delayMs)}ms` } : undefined}
      onTransitionEnd={(event) => {
        if (visible && event.target === event.currentTarget) {
          setSettled(true);
        }
      }}
      className={`${
        settled
          ? 'opacity-100'
          : `transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              visible
                ? 'translate-y-0 scale-100 opacity-100'
                : 'translate-y-4 scale-[0.992] opacity-0'
            }`
      } ${className}`}
    >
      {children}
    </div>
  );
}

interface HoloTiltFrameProps {
  readonly children: ReactNode;
  readonly className?: string;
}

export function HoloTiltFrame({ children, className = '' }: HoloTiltFrameProps): ReactElement {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const targetRef = useRef({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const currentRef = useRef({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    reducedMotionRef.current =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const scheduleTick = (): void => {
    if (rafRef.current !== null) {
      return;
    }
    const tick = (): void => {
      const target = targetRef.current;
      const cur = currentRef.current;
      const ease = target.active ? 0.08 : 0.06;

      cur.rx += (target.rx - cur.rx) * ease;
      cur.ry += (target.ry - cur.ry) * ease;
      cur.gx += (target.gx - cur.gx) * ease;
      cur.gy += (target.gy - cur.gy) * ease;

      const frame = frameRef.current;
      if (frame !== null) {
        frame.style.transform = `perspective(1050px) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
      }
      const glare = glareRef.current;
      if (glare !== null) {
        glare.style.opacity = target.active ? '0.22' : '0';
        glare.style.background = `radial-gradient(circle at ${cur.gx.toFixed(1)}% ${cur.gy.toFixed(1)}%, rgba(255,255,255,0.22), rgba(148,163,184,0.06) 44%, transparent 72%)`;
      }

      const settled =
        Math.abs(target.rx - cur.rx) < 0.02 &&
        Math.abs(target.ry - cur.ry) < 0.02 &&
        Math.abs(target.gx - cur.gx) < 0.2 &&
        Math.abs(target.gy - cur.gy) < 0.2;

      if (settled && !target.active) {
        if (frame !== null) {
          frame.style.transform = 'perspective(1050px) rotateX(0deg) rotateY(0deg)';
        }
        rafRef.current = null;
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
  };

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>): void => {
    if (reducedMotionRef.current) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    targetRef.current = {
      rx: (0.5 - py) * 5,
      ry: (px - 0.5) * 6,
      gx: px * 100,
      gy: py * 100,
      active: true,
    };
    scheduleTick();
  };

  const handleMouseLeave = (): void => {
    targetRef.current = { rx: 0, ry: 0, gx: 50, gy: 50, active: false };
    scheduleTick();
  };

  return (
    <div
      ref={frameRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative will-change-transform ${className}`}
    >
      {children}
      <div
        ref={glareRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-500"
      />
    </div>
  );
}
