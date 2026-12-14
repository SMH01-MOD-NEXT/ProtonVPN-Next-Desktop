import { useEffect, useRef } from 'react';
import pinProtected from '../assets/images/map_pin_outer_protected.webp';
import pinDisconnected from '../assets/images/map_pin_outer_disconnected.webp';

// Port of the pin drawing in HomeMap.kt (MapView.drawPins / innerPinRadius / outerPinRadius).
// Timings are seconds since the pin was shown for the current country + stage; sizes are dp,
// drawn as CSS px at a fixed screen size regardless of the map zoom.
const INNER_PIN_START_DELAY_S = 0.2;
const INNER_PIN_SHOW_DURATION_S = 0.4;
const OUTER_PIN_START_DELAY_S = 0.7;
const OUTER_PIN_SHOW_DURATION_S = 1;
const OUTER_PIN_PULSE_DURATION_S = 3;
const OUTER_PIN_FULL_SIZE = 48;
const OUTER_PIN_SMALL_SIZE = 32;
const INNER_PIN_SIZE = 12;

// pinColorConfig in HomeMap(): SELECTED -> error, CONNECTING -> brand, CONNECTED -> success.
const PIN_COLORS = {
  SELECTED: 'var(--pn-notification-error)',
  CONNECTING: 'var(--pn-brand-norm)',
  CONNECTED: 'var(--pn-notification-success)',
};

// android.view.animation.DecelerateInterpolator(1.5f): 1 - (1 - t)^(2 * factor).
const decelerate = (t) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);

function innerPinRadius(elapsedS, stage, animate) {
  if (!animate || stage === 'CONNECTED') return INNER_PIN_SIZE;
  if (elapsedS < INNER_PIN_START_DELAY_S) return null;
  const stageS = elapsedS - INNER_PIN_START_DELAY_S;
  return stageS < INNER_PIN_SHOW_DURATION_S
    ? INNER_PIN_SIZE * decelerate(stageS / INNER_PIN_SHOW_DURATION_S)
    : INNER_PIN_SIZE;
}

function outerPinSize(elapsedS, stage, animate) {
  if (!animate) return OUTER_PIN_FULL_SIZE;
  const startDelay = stage === 'CONNECTED' ? 0 : OUTER_PIN_START_DELAY_S;
  if (elapsedS < startDelay) return null;
  const stageS = elapsedS - startDelay;
  if (stageS < OUTER_PIN_SHOW_DURATION_S) {
    return OUTER_PIN_FULL_SIZE * decelerate(stageS / OUTER_PIN_SHOW_DURATION_S);
  }
  // Pulsing: shrink during the first half of the cycle, grow back during the second half.
  const pulseStageS = (stageS - OUTER_PIN_SHOW_DURATION_S) % OUTER_PIN_PULSE_DURATION_S;
  const halfPulse = OUTER_PIN_PULSE_DURATION_S / 2;
  const size = pulseStageS > halfPulse
    ? decelerate((pulseStageS - halfPulse) / halfPulse)
    : 1 - decelerate(pulseStageS / halfPulse);
  return OUTER_PIN_SMALL_SIZE + (OUTER_PIN_FULL_SIZE - OUTER_PIN_SMALL_SIZE) * size;
}

function place(el, attrs) {
  if (!el) return;
  if (attrs == null) {
    el.setAttribute('visibility', 'hidden');
    return;
  }
  el.setAttribute('visibility', 'visible');
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
}

/**
 * Map pin with the Android show-up and endless pulse animation.
 * Remount it (React key) when the country or stage changes to restart the timeline, like
 * MapView resets renderTimeInfo for new render data.
 */
export default function MapPin({ x, y, svgPerPx, highlight }) {
  const outerRef = useRef(null);
  const haloRef = useRef(null);
  const dotRef = useRef(null);
  const startRef = useRef(null);

  useEffect(() => {
    // Android skips the animation when the system animator scale is 0.
    const animate = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;

    const draw = (now) => {
      if (startRef.current == null) startRef.current = now;
      const elapsedS = (now - startRef.current) / 1000;

      const outer = outerPinSize(elapsedS, highlight, animate);
      if (outer == null) {
        place(outerRef.current, null);
      } else {
        const s = outer * svgPerPx;
        place(outerRef.current, { x: x - s / 2, y: y - s / 2, width: s, height: s });
      }

      const radius = innerPinRadius(elapsedS, highlight, animate);
      place(haloRef.current, radius == null ? null : { r: radius * svgPerPx });
      place(dotRef.current, radius == null ? null : { r: (radius / 2) * svgPerPx });

      if (animate) frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [x, y, svgPerPx, highlight]);

  // No outer ring while connecting, exactly like MapView.
  const outerImage = highlight === 'CONNECTED' ? pinProtected : highlight === 'SELECTED' ? pinDisconnected : null;

  return (
    <g className="pn-map-pin" pointerEvents="none">
      {outerImage && <image ref={outerRef} href={outerImage} visibility="hidden" />}
      <circle ref={haloRef} cx={x} cy={y} r={0} fill="white" visibility="hidden" />
      <circle ref={dotRef} cx={x} cy={y} r={0} fill={PIN_COLORS[highlight]} visibility="hidden" />
    </g>
  );
}
