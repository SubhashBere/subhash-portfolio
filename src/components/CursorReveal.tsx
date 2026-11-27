import { colors } from '../design/tokens';
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEventHandler,
  type ReactNode,
} from 'react';

type CursorRevealProps = {
  as?: 'article' | 'div' | 'section';
  children: ReactNode;
  className?: string;
  id?: string;
  onPointerLeave?: PointerEventHandler<HTMLElement>;
  onPointerMove?: PointerEventHandler<HTMLElement>;
};

const agents = [
  { type: 'arrow', top: '8%', side: 'left', distance: '104vw', drift: '0.25rem', color: 'var(--gold-light)' },
  { type: 'crosshair', top: '18%', side: 'right', distance: '-96vw', drift: '-0.35rem', color: 'var(--teal)' },
  { type: 'arrow', top: '29%', side: 'left', distance: '108vw', drift: '0.2rem', color: 'var(--paper-bright)' },
  { type: 'caret', top: '40%', side: 'right', distance: '-98vw', drift: '-0.4rem', color: 'var(--gold)' },
  { type: 'arrow', top: '51%', side: 'left', distance: '105vw', drift: '0.3rem', color: 'var(--teal)' },
  { type: 'crosshair', top: '62%', side: 'right', distance: '-92vw', drift: '0.45rem', color: 'var(--paper-bright)' },
  { type: 'arrow', top: '73%', side: 'left', distance: '100vw', drift: '0.55rem', color: 'var(--gold)' },
  { type: 'arrow', top: '84%', side: 'right', distance: '-102vw', drift: '-0.3rem', color: 'var(--teal)' },
  { type: 'caret', top: '94%', side: 'left', distance: '94vw', drift: '-0.55rem', color: 'var(--paper-bright)' },
  { type: 'arrow', top: '12%', side: 'right', distance: '-106vw', drift: '0.25rem', color: 'var(--gold-light)' },
  { type: 'arrow', top: '23%', side: 'left', distance: '96vw', drift: '-0.45rem', color: 'var(--paper-bright)' },
  { type: 'crosshair', top: '34%', side: 'right', distance: '-104vw', drift: '0.35rem', color: 'var(--gold)' },
  { type: 'arrow', top: '45%', side: 'left', distance: '102vw', drift: '-0.25rem', color: 'var(--teal)' },
  { type: 'caret', top: '56%', side: 'right', distance: '-100vw', drift: '0.5rem', color: 'var(--paper-bright)' },
  { type: 'arrow', top: '67%', side: 'left', distance: '110vw', drift: '-0.5rem', color: 'var(--gold-light)' },
  { type: 'crosshair', top: '78%', side: 'right', distance: '-108vw', drift: '0.2rem', color: 'var(--teal)' },
  { type: 'arrow', top: '89%', side: 'left', distance: '98vw', drift: '0.4rem', color: 'var(--gold)' },
  { type: 'arrow', top: '98%', side: 'right', distance: '-94vw', drift: '-0.35rem', color: 'var(--paper-bright)' },
] as const;

export function CursorReveal({
  as: Tag = 'div',
  children,
  className = '',
  id,
  onPointerLeave,
  onPointerMove,
}: CursorRevealProps) {
  const host = useRef<HTMLElement>(null);
  const timer = useRef<number | null>(null);
  const [state, setState] = useState<'idle' | 'building' | 'built'>('idle');

  useEffect(() => {
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      setState('built');
      return;
    }

    const node = host.current;
    if (!node) {
      setState('built');
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setState('building');
        observer.unobserve(entry.target);
        timer.current = window.setTimeout(() => setState('built'), 2500);
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  return (
    <Tag
      ref={(node: HTMLElement | null) => { host.current = node; }}
      id={id}
      className={`cursor-reveal ${className}`.trim()}
      data-state={state}
      onFocusCapture={() => setState('built')}
      onPointerLeave={onPointerLeave}
      onPointerMove={onPointerMove}
    >
      <span className="cursor-mask" aria-hidden="true" />
      <span className="cursor-swarm" aria-hidden="true">
        {agents.map((agent, index) => (
          <span
            className={`build-cursor build-cursor-${index + 1}`}
            key={`${agent.type}-${index}`}
            style={{
              top: agent.top,
              left: agent.side === 'left' ? '-1.4rem' : 'auto',
              right: agent.side === 'right' ? '-1.4rem' : 'auto',
              color: agent.color, // using token colors
              animationDelay: `${index * 45}ms`,
              '--cursor-distance': agent.distance,
              '--cursor-drift': agent.drift,
            } as CSSProperties}
          >
            <svg viewBox="0 0 24 30" focusable="false">
              {agent.type === 'arrow' && (
                <>
                  <path
                    d="M3.5 2.5v22l6.1-6.1 4.1 9 4.1-1.9-4-8.8 7.7-.1z"
                    fill="currentColor"
                    stroke="#10131b"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                  />
                  <path d="M7.2 7v11" fill="none" stroke="#10131b" strokeWidth="1.1" />
                </>
              )}
              {agent.type === 'crosshair' && (
                <path
                  d="M12 2v7m0 6v7M2 12h7m6 0h7"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="2"
                />
              )}
              {agent.type === 'caret' && (
                <path
                  d="M12 3v24M7 5h10M7 25h10"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="2"
                />
              )}
            </svg>
          </span>
        ))}
        <span className="swarm-frame swarm-frame-one" />
        <span className="swarm-frame swarm-frame-two" />
        <span className="swarm-frame swarm-frame-three" />
        <span className="swarm-frame swarm-frame-four" />
      </span>
      {children}
    </Tag>
  );
}
