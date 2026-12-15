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

  useIsomorphicLayoutEffect(() => {
    if (immediate) {
      setVisible(true);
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

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${String(delayMs)}ms` }}
      className={`transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'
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
  const [tilt, setTilt] = useState<{
    readonly rotateX: number;
    readonly rotateY: number;
    readonly glareX: number;
    readonly glareY: number;
    readonly active: boolean;
  }>({
    rotateX: 0,
    rotateY: 0,
    glareX: 50,
    glareY: 50,
    active: false,
  });

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: (0.5 - py) * 9,
      rotateY: (px - 0.5) * 11,
      glareX: Math.round(px * 100),
      glareY: Math.round(py * 100),
      active: true,
    });
  };

  const handleMouseLeave = (): void => {
    setTilt({
      rotateX: 0,
      rotateY: 0,
      glareX: 50,
      glareY: 50,
      active: false,
    });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rotateX.toFixed(2)}deg) rotateY(${tilt.rotateY.toFixed(2)}deg)`,
      }}
      className={`relative transition-transform duration-200 ease-out will-change-transform ${className}`}
    >
      {children}
      <div
        aria-hidden="true"
        style={{
          opacity: tilt.active ? 0.55 : 0,
          background: `radial-gradient(circle at ${String(tilt.glareX)}% ${String(tilt.glareY)}%, rgba(56,232,255,0.28), rgba(124,77,255,0.12) 40%, transparent 70%)`,
        }}
        className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-200"
      />
    </div>
  );
}
