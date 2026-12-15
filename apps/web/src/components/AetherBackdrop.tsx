import { type CSSProperties, type ReactElement, useEffect, useState } from 'react';

interface FloatingParticle {
  readonly id: string;
  readonly left: string;
  readonly top: string;
  readonly size: number;
  readonly duration: string;
  readonly delay: string;
  readonly kind: 'cube' | 'star' | 'heart' | 'cross' | 'diamond';
  readonly colorClass: string;
}

const AMBIENT_PARTICLES: readonly FloatingParticle[] = [
  {
    id: 'p1',
    left: '4%',
    top: '78%',
    size: 11,
    duration: '38s',
    delay: '-6s',
    kind: 'star',
    colorClass: 'text-[#7c4dff]/40 dark:text-[#a78bfa]/48',
  },
  {
    id: 'p2',
    left: '10%',
    top: '90%',
    size: 9,
    duration: '46s',
    delay: '-22s',
    kind: 'cube',
    colorClass: 'text-[#06b6d4]/38 dark:text-[#38e8ff]/45',
  },
  {
    id: 'p3',
    left: '16%',
    top: '66%',
    size: 10,
    duration: '42s',
    delay: '-14s',
    kind: 'heart',
    colorClass: 'text-[#ec4899]/35 dark:text-[#f472b6]/42',
  },
  {
    id: 'p4',
    left: '25%',
    top: '86%',
    size: 9,
    duration: '52s',
    delay: '-31s',
    kind: 'diamond',
    colorClass: 'text-[#7c4dff]/28 dark:text-[#c084fc]/34',
  },
  {
    id: 'p5',
    left: '75%',
    top: '84%',
    size: 9,
    duration: '50s',
    delay: '-18s',
    kind: 'cross',
    colorClass: 'text-[#06b6d4]/28 dark:text-[#22d3ee]/34',
  },
  {
    id: 'p6',
    left: '84%',
    top: '72%',
    size: 11,
    duration: '40s',
    delay: '-9s',
    kind: 'star',
    colorClass: 'text-[#ec4899]/35 dark:text-[#f472b6]/44',
  },
  {
    id: 'p7',
    left: '90%',
    top: '88%',
    size: 10,
    duration: '44s',
    delay: '-27s',
    kind: 'diamond',
    colorClass: 'text-[#06b6d4]/40 dark:text-[#38e8ff]/48',
  },
  {
    id: 'p8',
    left: '95%',
    top: '62%',
    size: 9,
    duration: '36s',
    delay: '-12s',
    kind: 'cross',
    colorClass: 'text-[#7c4dff]/38 dark:text-[#a78bfa]/46',
  },
];

interface ClickSpark {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
  readonly color: string;
  readonly size: number;
}

const SPARK_COLORS: readonly string[] = ['#7c4dff', '#22d3ee', '#ec4899', '#a78bfa', '#34d399'];

function ParticleShape({
  kind,
  size,
}: {
  readonly kind: FloatingParticle['kind'];
  readonly size: number;
}): ReactElement {
  if (kind === 'star') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d="M8 0L9.8 6.2L16 8L9.8 9.8L8 16L6.2 9.8L0 8L6.2 6.2Z" />
      </svg>
    );
  }
  if (kind === 'heart') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 12" fill="currentColor" aria-hidden="true">
        <path d="M2 0h3v2h2v2H7V2h2V0h3v2h2v4h-2v2h-2v2H8v2H6v-2H4V8H2V6H0V2h2V0z" />
      </svg>
    );
  }
  if (kind === 'cross') {
    return (
      <svg width={size} height={size} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
        <path d="M5 0h2v5h5v2H7v5H5V7H0V5h5V0z" />
      </svg>
    );
  }
  if (kind === 'diamond') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 14 14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <rect x="7" y="1.5" width="7.8" height="7.8" transform="rotate(45 7 1.5)" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" />
    </svg>
  );
}

export function AetherBackdrop(): ReactElement {
  const [sparks, setSparks] = useState<readonly ClickSpark[]>([]);
  const [scrollRatio, setScrollRatio] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const handleScroll = (): void => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      setScrollRatio(maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });

    let nextId = 1;
    const handlePointerDown = (event: PointerEvent): void => {
      if (prefersReduced || event.button !== 0) {
        return;
      }
      const batch: ClickSpark[] = [];
      const count = 6;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const distance = 24 + Math.random() * 26;
        const color = SPARK_COLORS[i % SPARK_COLORS.length] ?? '#7c4dff';
        batch.push({
          id: nextId,
          x: event.clientX,
          y: event.clientY,
          dx: Math.round(Math.cos(angle) * distance),
          dy: Math.round(Math.sin(angle) * distance),
          color,
          size: i % 2 === 0 ? 7 : 5,
        });
        nextId += 1;
      }

      setSparks((prev) => [...prev.slice(-24), ...batch]);
      const batchIds = new Set(batch.map((item) => item.id));
      window.setTimeout(() => {
        setSparks((prev) => prev.filter((item) => !batchIds.has(item.id)));
      }, 580);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  const ringCircumference = 2 * Math.PI * 21;
  const ringOffset = ringCircumference * (1 - scrollRatio);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
      >
        <div className="animate-orb-1 absolute -left-24 top-12 h-80 w-80 rounded-full bg-[#7c4dff]/10 blur-3xl dark:bg-[#7c4dff]/18" />
        <div className="animate-orb-2 absolute -right-20 top-1/4 h-96 w-96 rounded-full bg-[#22d3ee]/10 blur-3xl dark:bg-[#22d3ee]/14" />
        <div className="animate-orb-3 absolute bottom-8 left-1/3 h-80 w-80 rounded-full bg-[#ec4899]/8 blur-3xl dark:bg-[#ec4899]/12" />

        {AMBIENT_PARTICLES.map((particle) => {
          const style = {
            left: particle.left,
            top: particle.top,
            '--float-duration': particle.duration,
            '--float-delay': particle.delay,
          } as CSSProperties;
          return (
            <span
              key={particle.id}
              style={style}
              className={`animate-pixel-rise absolute will-change-transform ${particle.colorClass}`}
            >
              <ParticleShape kind={particle.kind} size={particle.size} />
            </span>
          );
        })}
      </div>

      {sparks.length > 0 ? (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
          {sparks.map((spark) => {
            const style = {
              left: `${String(spark.x)}px`,
              top: `${String(spark.y)}px`,
              width: `${String(spark.size)}px`,
              height: `${String(spark.size)}px`,
              backgroundColor: spark.color,
              '--spark-x': `${String(spark.dx)}px`,
              '--spark-y': `${String(spark.dy)}px`,
            } as CSSProperties;
            return <span key={spark.id} style={style} className="animate-click-spark absolute" />;
          })}
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        aria-label="返回页面顶部"
        title="返回顶部"
        className="animate-companion-float geek-btn fixed bottom-5 right-5 z-30 flex h-12 w-12 items-center justify-center rounded-sm border border-[#7c4dff]/50 bg-white/92 text-[#5b21b6] shadow-[4px_4px_0_0_rgba(124,77,255,0.28)] backdrop-blur-md hover:border-[#06b6d4] hover:text-[#0e7490] dark:border-[#38e8ff]/55 dark:bg-[#13152a]/92 dark:text-[#38e8ff] dark:shadow-[4px_4px_0_0_rgba(124,77,255,0.45)] dark:hover:border-[#f472b6] dark:hover:text-[#f472b6]"
      >
        <svg
          viewBox="0 0 48 48"
          className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="24"
            cy="24"
            r="21"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.14"
            strokeWidth="2"
          />
          <circle
            cx="24"
            cy="24"
            r="21"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeDasharray={ringCircumference}
            strokeDashoffset={ringOffset}
            className="transition-[stroke-dashoffset] duration-150 ease-out"
          />
        </svg>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="relative h-5 w-5"
        >
          <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
          <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
          <path d="M9.5 10.5L12 8l2.5 2.5" strokeWidth="2.2" />
        </svg>
      </button>
    </>
  );
}
