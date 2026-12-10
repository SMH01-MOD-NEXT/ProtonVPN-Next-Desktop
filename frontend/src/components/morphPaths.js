// Sampled approximations of androidx.graphics.shapes RoundedPolygon outlines on the unit circle, so two of them can
// be morphed point by point (SVG path interpolation needs matching commands, like Morph does for its cubics).
const SAMPLES = 96;

function polygonPath(radiusAt) {
  const points = [];
  for (let i = 0; i < SAMPLES; i += 1) {
    const angle = (i / SAMPLES) * Math.PI * 2;
    const radius = radiusAt(angle);
    points.push((Math.cos(angle) * radius).toFixed(4) + ' ' + (Math.sin(angle) * radius).toFixed(4));
  }
  return 'M ' + points.join(' L ') + ' Z';
}

/** RoundedPolygon.circle(numVertices): radius 1. */
export function circlePath() {
  return polygonPath(() => 1);
}

/**
 * RoundedPolygon.star(numVerticesPerRadius, innerRadius, rounding): radius 1 at the tips and innerRadius between
 * them. Rounding softens the profile; sharpness < 1 keeps the tips rounder (higher rounding = smaller value).
 */
export function starPath(vertices, innerRadius, rounding) {
  const mid = (1 + innerRadius) / 2;
  const amplitude = (1 - innerRadius) / 2;
  const sharpness = 1 - rounding * 0.6;
  return polygonPath((angle) => {
    const wave = Math.cos(vertices * angle);
    return mid + amplitude * Math.sign(wave) * Math.pow(Math.abs(wave), sharpness);
  });
}
