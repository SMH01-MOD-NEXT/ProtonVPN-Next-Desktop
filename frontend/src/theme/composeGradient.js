// Compose draws gradients with Skia on Android, which interpolates colours unpremultiplied; CSS
// interpolates premultiplied. A Color.Transparent stop (black with alpha 0) therefore darkens the
// neighbouring part of a gradient on Android but not in CSS. composeGradientStops() reproduces the
// Android result by sampling each segment with intermediate CSS stops.

const SAMPLES_PER_SEGMENT = 6;

/** Compose Color.Transparent: black with alpha 0. Colours are "r, g, b" triplets plus alpha. */
export const COMPOSE_TRANSPARENT = Object.freeze({ rgb: '0, 0, 0', alpha: 0 });

function mixRgb(from, to, fraction) {
  if (fraction <= 0 || from.rgb === to.rgb) return 'rgb(' + from.rgb + ')';
  if (fraction >= 1) return 'rgb(' + to.rgb + ')';
  return 'color-mix(in srgb, rgb(' + from.rgb + ') ' + ((1 - fraction) * 100).toFixed(2) + '%, rgb(' + to.rgb + '))';
}

function sample(from, to, fraction) {
  const alpha = from.alpha + (to.alpha - from.alpha) * fraction;
  return 'rgb(from ' + mixRgb(from, to, fraction) + ' r g b / ' + alpha.toFixed(4) + ')';
}

/** Evenly spaced colour stops, like Brush.linearGradient(colors). */
export function composeGradientStops(colors) {
  if (colors.length < 2) throw new Error('A gradient needs at least two colours');
  const segments = colors.length - 1;
  const stops = [];
  for (let index = 0; index < segments; index += 1) {
    const from = colors[index];
    const to = colors[index + 1];
    // Equal RGB means both interpolation spaces agree, so one stop is enough.
    const samples = from.rgb === to.rgb ? 1 : SAMPLES_PER_SEGMENT;
    for (let step = 0; step < samples; step += 1) {
      const fraction = step / samples;
      stops.push(sample(from, to, fraction) + ' ' + (((index + fraction) / segments) * 100).toFixed(3) + '%');
    }
  }
  const last = colors[segments];
  stops.push(sample(last, last, 0) + ' 100%');
  return stops.join(', ');
}

export function composeLinearGradient(angle, colors) {
  return 'linear-gradient(' + angle + ', ' + composeGradientStops(colors) + ')';
}
