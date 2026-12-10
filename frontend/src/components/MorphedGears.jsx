import { useEffect, useMemo, useRef } from 'react';
import { animate } from 'framer-motion';
import { FastOutSlowInEasing } from '../theme/motion';
import { circlePath, starPath } from './morphPaths';

// Port of MorphedGears.kt: two gears (star(8, inner 0.6, rounding 0.2) morphing into circle(8) and back every 2s)
// drawn in a 120dp canvas at 35% / 65% height, ticking +45 / -45 degrees (300ms FastOutSlowIn, then 200ms pause).
// The upper gear has a 10% fill and an 80% 3dp stroke, the lower one a 10% fill and a 50% 2dp stroke.
const TICK_MS = 300;
const PAUSE_MS = 200;
const CANVAS = 120;
const BASE = CANVAS * 0.4;

export default function MorphedGears({ size = 200, color = 'var(--pn-brand-norm)' }) {
  const upperRef = useRef(null);
  const lowerRef = useRef(null);
  const values = useMemo(() => {
    const star = starPath(8, 0.6, 0.2);
    return star + ';' + circlePath() + ';' + star;
  }, []);

  useEffect(() => {
    let cancelled = false;
    let angle = 0;
    let timer = null;
    let controls = null;
    const tick = () => {
      if (cancelled) return;
      const from = angle;
      angle += 45;
      controls = animate(from, angle, {
        duration: TICK_MS / 1000,
        ease: FastOutSlowInEasing,
        onUpdate: (value) => {
          upperRef.current?.setAttribute('transform', 'rotate(' + value + ')');
          lowerRef.current?.setAttribute('transform', 'rotate(' + (-value + 22.5) + ')');
        },
        onComplete: () => {
          timer = setTimeout(tick, PAUSE_MS);
        },
      });
    };
    tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controls?.stop();
    };
  }, []);

  const gear = (strokeOpacity, strokeWidth) => (
    <g transform={'scale(' + BASE + ')'}>
      <path fill={color} fillOpacity="0.1" stroke={color} strokeOpacity={strokeOpacity} strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke">
        <animate attributeName="d" dur="4s" repeatCount="indefinite" values={values} />
      </path>
    </g>
  );

  // The 120dp canvas sits at the top start of the box, like Canvas(Modifier.size(120.dp)) inside Box(modifier).
  return (
    <svg width={size} height={size} viewBox={'0 0 ' + size + ' ' + size} aria-hidden="true" style={{ overflow: 'visible' }}>
      <g transform={'translate(' + CANVAS / 2 + ' ' + CANVAS * 0.35 + ')'}>
        <g ref={upperRef}>{gear(0.8, 3)}</g>
      </g>
      <g transform={'translate(' + CANVAS / 2 + ' ' + CANVAS * 0.65 + ')'}>
        <g ref={lowerRef} transform="rotate(22.5)">{gear(0.5, 2)}</g>
      </g>
    </svg>
  );
}
