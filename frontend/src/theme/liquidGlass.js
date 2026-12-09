// Port of Modifier.liquidGlass() from LiquidGlass.kt. Apply LIQUID_GLASS_CLASS together with
// the style returned by liquidGlass(); the visual rules live in liquidGlass.css.

export const LIQUID_GLASS_CLASS = 'pn-liquid-glass';

/** Approximates Modifier.shadow(elevation, ambientColor = black 5%, spotColor = black 10%). */
export function elevationShadow(elevation, ambientAlpha = 0.05, spotAlpha = 0.1) {
  return `0 ${elevation / 2}px ${elevation}px rgba(0, 0, 0, ${spotAlpha}), 0 0 ${elevation / 2}px rgba(0, 0, 0, ${ambientAlpha})`;
}

export function liquidGlass({ radius = 24, alpha = 0.4, borderAlpha = 0.1, shadowElevation = 0 } = {}) {
  const style = {
    '--lg-radius': typeof radius === 'number' ? `${radius}px` : radius,
    '--lg-alpha': alpha,
    '--lg-border-alpha': borderAlpha,
  };
  if (shadowElevation > 0) style.boxShadow = elevationShadow(shadowElevation);
  return style;
}
