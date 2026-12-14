// Port of the androidx.compose.material3.MaterialShapes polygons used by the indeterminate LoadingIndicator
// (LoadingIndicatorDefaults.IndeterminateIndicatorPolygons), built from the same vertices and CornerRounding radii
// as the Compose source (material3 1.5.0). androidx.graphics.shapes renders rounded corners as smoothed cubics;
// here every corner is a circular arc (smoothing = 0), which keeps the outlines visually identical at loader sizes.
//
// Morph matches the cubics of two shapes; SVG cannot do that, so each normalized outline is resampled into
// SAMPLE_COUNT radii around its center. Two shapes then morph by interpolating those radii, which gives the same
// in-between silhouettes as Morph for these star-shaped (center-visible) outlines.

export const SAMPLE_COUNT = 180;
const ARC_STEPS = 12;
const CIRCLE_STEPS = 120;

const toRadians = (deg) => (deg / 360) * 2 * Math.PI;

/** MaterialShapes.doRepeat: repeats (and optionally mirrors) the base points around the center. */
function doRepeat(points, reps, center, mirroring) {
  if (!mirroring) {
    const out = [];
    for (let it = 0; it < points.length * reps; it += 1) {
      const p = points[it % points.length];
      const a = toRadians(Math.floor(it / points.length) * (360 / reps));
      const dx = p.x - center.x;
      const dy = p.y - center.y;
      out.push({ x: dx * Math.cos(a) - dy * Math.sin(a) + center.x, y: dx * Math.sin(a) + dy * Math.cos(a) + center.y, r: p.r });
    }
    return out;
  }
  const angles = points.map((p) => (Math.atan2(p.y - center.y, p.x - center.x) * 180) / Math.PI);
  const distances = points.map((p) => Math.hypot(p.x - center.x, p.y - center.y));
  const actualReps = reps * 2;
  const sectionAngle = 360 / actualReps;
  const out = [];
  for (let it = 0; it < actualReps; it += 1) {
    for (let index = 0; index < points.length; index += 1) {
      const i = it % 2 === 0 ? index : points.length - 1 - index;
      if (i > 0 || it % 2 === 0) {
        const a = toRadians(sectionAngle * it + (it % 2 === 0 ? angles[i] : sectionAngle - angles[i] + 2 * angles[0]));
        out.push({ x: Math.cos(a) * distances[i] + center.x, y: Math.sin(a) * distances[i] + center.y, r: points[i].r });
      }
    }
  }
  return out;
}

function customPolygon(points, reps, mirroring = false) {
  return doRepeat(points.map(([x, y, r = 0]) => ({ x, y, r })), reps, { x: 0.5, y: 0.5 }, mirroring);
}

/** RoundedPolygon.star(numVerticesPerRadius, radius = 1, innerRadius, rounding), rotated by rotationDeg. */
function star(count, innerRadius, rounding, rotationDeg = 0) {
  const out = [];
  for (let i = 0; i < count * 2; i += 1) {
    const radius = i % 2 === 0 ? 1 : innerRadius;
    const a = (Math.PI / count) * i + toRadians(rotationDeg);
    out.push({ x: Math.cos(a) * radius, y: Math.sin(a) * radius, r: rounding });
  }
  return out;
}

/**
 * RoundedPolygon vertices -> closed outline. The corner cuts follow androidx.graphics.shapes: each corner wants
 * radius / tan(angle / 2) of both edges and, when two corners ask for more than an edge has, both are scaled down.
 */
function roundedOutline(vertices) {
  const n = vertices.length;
  const corners = vertices.map((v, i) => {
    const prev = vertices[(i - 1 + n) % n];
    const next = vertices[(i + 1) % n];
    const l1 = Math.hypot(prev.x - v.x, prev.y - v.y);
    const l2 = Math.hypot(next.x - v.x, next.y - v.y);
    const u1 = { x: (prev.x - v.x) / l1, y: (prev.y - v.y) / l1 };
    const u2 = { x: (next.x - v.x) / l2, y: (next.y - v.y) / l2 };
    const theta = Math.acos(Math.max(-1, Math.min(1, u1.x * u2.x + u1.y * u2.y)));
    const tanHalf = Math.tan(theta / 2);
    const cut = v.r > 0 && tanHalf > 1e-6 ? v.r / tanHalf : 0;
    return { v, u1, u2, theta, tanHalf, cut, nextLength: l2 };
  });
  const edgeScale = corners.map((c, i) => {
    const next = corners[(i + 1) % n];
    const wanted = c.cut + next.cut;
    return wanted > c.nextLength ? c.nextLength / wanted : 1;
  });
  const points = [];
  corners.forEach((c, i) => {
    const cut = c.cut * Math.min(edgeScale[i], edgeScale[(i - 1 + n) % n]);
    if (cut <= 0) {
      points.push([c.v.x, c.v.y]);
      return;
    }
    const radius = cut * c.tanHalf;
    const bis = { x: c.u1.x + c.u2.x, y: c.u1.y + c.u2.y };
    const bisLength = Math.hypot(bis.x, bis.y) || 1;
    const centerDistance = radius / Math.sin(c.theta / 2);
    const center = { x: c.v.x + (bis.x / bisLength) * centerDistance, y: c.v.y + (bis.y / bisLength) * centerDistance };
    const start = Math.atan2(c.v.y + c.u1.y * cut - center.y, c.v.x + c.u1.x * cut - center.x);
    const end = Math.atan2(c.v.y + c.u2.y * cut - center.y, c.v.x + c.u2.x * cut - center.x);
    let delta = end - start;
    while (delta > Math.PI) delta -= 2 * Math.PI;
    while (delta < -Math.PI) delta += 2 * Math.PI;
    for (let s = 0; s <= ARC_STEPS; s += 1) {
      const a = start + (delta * s) / ARC_STEPS;
      points.push([center.x + Math.cos(a) * radius, center.y + Math.sin(a) * radius]);
    }
  });
  return points;
}

function ellipseOutline(scaleY, rotationDeg) {
  const rot = toRadians(rotationDeg);
  const points = [];
  for (let i = 0; i < CIRCLE_STEPS; i += 1) {
    const a = (i / CIRCLE_STEPS) * Math.PI * 2;
    const x = Math.cos(a);
    const y = Math.sin(a) * scaleY;
    points.push([x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return points;
}

/** RoundedPolygon.normalized(): fits the bounds into the unit square, keeping the aspect ratio, centered at 0.5. */
function normalize(points) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const width = Math.max(...xs) - minX;
  const height = Math.max(...ys) - minY;
  const side = Math.max(width, height);
  const offsetX = (side - width) / 2;
  const offsetY = (side - height) / 2;
  return points.map(([x, y]) => [(x - minX + offsetX) / side - 0.5, (y - minY + offsetY) / side - 0.5]);
}

/** Distance from the center to the outline along each sample angle (ray / polyline intersection). */
function resample(points) {
  const radii = new Float32Array(SAMPLE_COUNT);
  for (let s = 0; s < SAMPLE_COUNT; s += 1) {
    const a = (s / SAMPLE_COUNT) * Math.PI * 2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let best = 0;
    for (let i = 0; i < points.length; i += 1) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      const ex = x2 - x1;
      const ey = y2 - y1;
      const denom = dx * ey - dy * ex;
      if (Math.abs(denom) < 1e-12) continue;
      const t = (x1 * ey - y1 * ex) / denom;
      const u = (x1 * dy - y1 * dx) / denom;
      if (t > 0 && u >= 0 && u <= 1 && t > best) best = t;
    }
    radii[s] = best;
  }
  return radii;
}

const OUTLINES = [
  // MaterialShapes.SoftBurst
  roundedOutline(customPolygon([[0.193, 0.277, 0.053], [0.176, 0.055, 0.053]], 10)),
  // MaterialShapes.Cookie9Sided: star(9, innerRadius = .8, cornerRound50).rotated(-90)
  roundedOutline(star(9, 0.8, 0.5, -90)),
  // MaterialShapes.Pentagon
  roundedOutline(customPolygon([[0.5, -0.009, 0.172], [1.03, 0.365, 0.164], [0.828, 0.97, 0.169]], 1, true)),
  // MaterialShapes.Pill
  roundedOutline(customPolygon([[0.961, 0.039, 0.426], [1.001, 0.428], [1.0, 0.609, 1.0]], 2, true)),
  // MaterialShapes.Sunny: star(8, innerRadius = .8, cornerRound15)
  roundedOutline(star(8, 0.8, 0.15)),
  // MaterialShapes.Cookie4Sided
  roundedOutline(customPolygon([[1.237, 1.236, 0.258], [0.5, 0.918, 0.233]], 4)),
  // MaterialShapes.Oval: circle scaled (1, 0.64), rotated -45
  ellipseOutline(0.64, -45),
].map(normalize);

/** Radii of the seven indeterminate shapes, in order, on the normalized (unit box) scale. */
export const INDETERMINATE_SHAPES = OUTLINES.map(resample);

/**
 * calculateScaleFactor(): the shapes rotate, so each is fitted by its rotation-proof bounds (the circle through its
 * farthest point) rather than its plain bounds; the smallest factor wins so that no shape is ever clipped.
 */
export const SHAPES_SCALE_FACTOR = OUTLINES.reduce((factor, points) => {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  const maxSide = 2 * Math.max(...points.map(([x, y]) => Math.hypot(x, y)));
  return Math.min(factor, Math.max(width / maxSide, height / maxSide));
}, 1);
