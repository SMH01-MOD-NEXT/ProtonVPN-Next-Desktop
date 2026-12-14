import React, { useEffect, useRef } from 'react';
import { INDETERMINATE_SHAPES, SAMPLE_COUNT, SHAPES_SCALE_FACTOR } from './materialShapes';

// Port of the M3 Expressive indeterminate LoadingIndicator (material3 1.5.0, LoadingIndicator.kt), which Android's
// ExpressiveCircularProgressIndicator wraps:
// - morphs SoftBurst -> Cookie9Sided -> Pentagon -> Pill -> Sunny -> Cookie4Sided -> Oval -> SoftBurst, one morph
//   every MorphIntervalMillis (650ms) driven by spring(dampingRatio = 0.6, stiffness = 200), so it overshoots a bit;
// - rotates by globalRotation (360deg per 4666ms, linear) + progress * 90 + a quarter turn added after every morph;
// - the active indicator takes IndicatorSize / ContainerSize (38dp / 48dp) of the container, reduced by the
//   rotation-proof scale factor of the shapes, and is a plain fill with no container background.
// `size` is the container size, like Modifier.size() on the Compose component.
const MORPH_INTERVAL_MS = 650;
const GLOBAL_ROTATION_MS = 4666;
const ACTIVE_INDICATOR_SCALE = 38 / 48;
const SPRING_STIFFNESS = 200;
const SPRING_DAMPING_RATIO = 0.6;

const OMEGA = Math.sqrt(SPRING_STIFFNESS);
const OMEGA_DAMPED = OMEGA * Math.sqrt(1 - SPRING_DAMPING_RATIO * SPRING_DAMPING_RATIO);

/** Underdamped spring from 0 to 1 with zero initial velocity (Compose SpringSimulation, unit mass). */
function springProgress(seconds) {
  const decay = Math.exp(-SPRING_DAMPING_RATIO * OMEGA * seconds);
  return 1 - decay * (Math.cos(OMEGA_DAMPED * seconds)
    + ((SPRING_DAMPING_RATIO * OMEGA) / OMEGA_DAMPED) * Math.sin(OMEGA_DAMPED * seconds));
}

const COS = Float32Array.from({ length: SAMPLE_COUNT }, (_, i) => Math.cos((i / SAMPLE_COUNT) * Math.PI * 2));
const SIN = Float32Array.from({ length: SAMPLE_COUNT }, (_, i) => Math.sin((i / SAMPLE_COUNT) * Math.PI * 2));

/** Morph.toPath(progress) for two resampled shapes, in a 0..1 box centered at 0.5. */
function morphPath(from, to, progress) {
  let d = '';
  for (let i = 0; i < SAMPLE_COUNT; i += 1) {
    const radius = Math.max(0, from[i] + (to[i] - from[i]) * progress);
    d += (i === 0 ? 'M' : 'L') + (0.5 + COS[i] * radius).toFixed(4) + ' ' + (0.5 + SIN[i] * radius).toFixed(4);
  }
  return d + 'Z';
}

function frame(elapsedMs) {
  const morphCount = Math.floor(elapsedMs / MORPH_INTERVAL_MS);
  const index = morphCount % INDETERMINATE_SHAPES.length;
  const progress = springProgress((elapsedMs - morphCount * MORPH_INTERVAL_MS) / 1000);
  // morphRotationTargetAngle starts at QuarterRotation and gains a quarter turn after each finished morph.
  const rotation = progress * 90 + ((morphCount + 1) % 4) * 90 + ((elapsedMs % GLOBAL_ROTATION_MS) / GLOBAL_ROTATION_MS) * 360;
  const next = INDETERMINATE_SHAPES[(index + 1) % INDETERMINATE_SHAPES.length];
  return { d: morphPath(INDETERMINATE_SHAPES[index], next, progress), rotation };
}

const SCALE = SHAPES_SCALE_FACTOR * ACTIVE_INDICATOR_SCALE;
const INITIAL = frame(0);
const REDUCED_MOTION = typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;

export default function MorphedLoader({ size = 48, color = 'var(--pn-brand-norm)', className, style }) {
  const groupRef = useRef(null);
  const pathRef = useRef(null);

  useEffect(() => {
    // Same as InfiniteAnimationPolicy skipping the infinite blocks: with reduced motion the first shape stays put.
    if (REDUCED_MOTION?.matches) return undefined;
    let raf = 0;
    const start = performance.now();
    const tick = (now) => {
      const { d, rotation } = frame(now - start);
      pathRef.current?.setAttribute('d', d);
      groupRef.current?.setAttribute('transform', `rotate(${rotation.toFixed(2)} 0.5 0.5)`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const offset = (1 - SCALE) / 2;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1 1"
      role="progressbar"
      className={className}
      style={{ display: 'block', flexShrink: 0, ...style }}
    >
      <g transform={`translate(${offset} ${offset}) scale(${SCALE})`}>
        <g ref={groupRef} transform={`rotate(${INITIAL.rotation} 0.5 0.5)`}>
          <path ref={pathRef} d={INITIAL.d} fill={color} />
        </g>
      </g>
    </svg>
  );
}
