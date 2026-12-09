// Jetpack Compose animation primitives ported 1:1, so durations and curves match the Android app.

export const FastOutSlowInEasing = [0.4, 0.0, 0.2, 1.0];
export const LinearOutSlowInEasing = [0.0, 0.0, 0.2, 1.0];
export const FastOutLinearInEasing = [0.4, 0.0, 1.0, 1.0];
export const LinearEasing = [0, 0, 1, 1];

export const Spring = Object.freeze({
  StiffnessHigh: 10000,
  StiffnessMedium: 1500,
  StiffnessMediumLow: 400,
  StiffnessLow: 200,
  StiffnessVeryLow: 50,
  DampingRatioNoBouncy: 1,
  DampingRatioLowBouncy: 0.75,
  DampingRatioMediumBouncy: 0.5,
  DampingRatioHighBouncy: 0.2,
});

/** Compose `tween(durationMillis, delayMillis, easing = FastOutSlowInEasing)` as a framer-motion transition. */
export function tween(durationMillis, easing = FastOutSlowInEasing, delayMillis = 0) {
  return { type: 'tween', duration: durationMillis / 1000, ease: easing, delay: delayMillis / 1000 };
}

/** Compose `spring(dampingRatio, stiffness)` as a framer-motion transition (Compose uses mass = 1). */
export function spring({ dampingRatio = Spring.DampingRatioNoBouncy, stiffness = Spring.StiffnessMedium } = {}) {
  return { type: 'spring', stiffness, damping: 2 * dampingRatio * Math.sqrt(stiffness), mass: 1, restDelta: 0.001 };
}

// Normalised step response (0 -> 1, starting at rest) of a damped harmonic oscillator.
function springPosition(t, dampingRatio, stiffness) {
  const omega = Math.sqrt(stiffness);
  if (dampingRatio === 1) {
    return 1 - (1 + omega * t) * Math.exp(-omega * t);
  }
  if (dampingRatio < 1) {
    const omegaD = omega * Math.sqrt(1 - dampingRatio * dampingRatio);
    return 1 - Math.exp(-dampingRatio * omega * t)
      * (Math.cos(omegaD * t) + (dampingRatio * omega / omegaD) * Math.sin(omegaD * t));
  }
  const root = Math.sqrt(dampingRatio * dampingRatio - 1);
  const r1 = -omega * (dampingRatio - root);
  const r2 = -omega * (dampingRatio + root);
  const c1 = r2 / (r2 - r1);
  const c2 = -r1 / (r2 - r1);
  return 1 - (c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t));
}

const springCssCache = new Map();

/**
 * The same Compose spring expressed as a CSS `linear()` easing. Used for properties that are
 * driven by CSS variables (theme colours), which framer-motion cannot spring reliably.
 */
export function springCss({ dampingRatio = Spring.DampingRatioNoBouncy, stiffness = Spring.StiffnessMedium } = {}) {
  const cacheKey = `${dampingRatio}:${stiffness}`;
  const cached = springCssCache.get(cacheKey);
  if (cached) return cached;

  const threshold = 0.001;
  let settle = 0;
  for (let ms = 0; ms <= 5000; ms += 1) {
    if (Math.abs(1 - springPosition(ms / 1000, dampingRatio, stiffness)) >= threshold) settle = ms;
  }
  const duration = Math.max(settle, 1);
  const samples = 32;
  const points = [];
  for (let i = 0; i <= samples; i += 1) {
    const value = i === samples ? 1 : springPosition((duration / 1000) * (i / samples), dampingRatio, stiffness);
    points.push(Number(value.toFixed(4)));
  }
  const result = { duration, easing: `linear(${points.join(', ')})` };
  springCssCache.set(cacheKey, result);
  return result;
}

/** `<property> <duration> <spring easing>` for a CSS `transition` declaration. */
export function springTransitionCss(property, params) {
  const { duration, easing } = springCss(params);
  return `${property} ${duration}ms ${easing}`;
}


// AnimatedContent's default transitionSpec:
// (fadeIn(tween(220, delayMillis = 90)) + scaleIn(initialScale = 0.92f, tween(220, delayMillis = 90)))
//     togetherWith fadeOut(tween(90))
export const animatedContentTransition = Object.freeze({
  initial: { opacity: 0, scale: 0.92 },
  animate: { opacity: 1, scale: 1, transition: tween(220, FastOutSlowInEasing, 90) },
  exit: { opacity: 0, transition: tween(90) },
});

/** Compose Crossfade(animationSpec = tween(durationMillis)); Crossfade's default spec is tween() = 300 ms. */
export function crossfadeTransition(durationMillis = 300) {
  return {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: tween(durationMillis) },
    exit: { opacity: 0, transition: tween(durationMillis) },
  };
}

/** CSS cubic-bezier() for one of the Compose easing tuples above. */
export function cssEasing(easing) {
  return 'cubic-bezier(' + easing.join(', ') + ')';
}
