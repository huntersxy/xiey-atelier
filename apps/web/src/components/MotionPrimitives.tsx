import {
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
      className={`transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}
