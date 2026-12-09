import { useId, useLayoutEffect, useRef, useState } from 'react';

// Port of the Canvas area charts from StatsCard.kt (phone) and TabletDesktopDashboard.kt (desktop):
// cubic segments with control points offset by step/2.5, a 0.3 -> 0 vertical gradient fill and a
// round-capped stroke (2dp on phone, 2.5dp on desktop).
function useElementSize() {
  const ref = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size];
}

export default function SmoothChart({ data, color, variant = 'phone', style }) {
  const [ref, { width, height }] = useElementSize();
  const gradientId = 'pn-chart-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const values = (data || []).map((value) => Math.max(0, Number(value) || 0));

  let chart = null;
  if (values.length >= 2 && width > 0 && height > 0) {
    const desktop = variant === 'desktop';
    const max = Math.max(...values, desktop ? 1024 : 1);
    const stepX = width / (values.length - 1);
    const points = values.map((value, index) => ({
      x: index * stepX,
      y: desktop ? height - (value / max) * height : height * 0.95 - (value / max) * height * 0.9,
    }));
    let line = 'M' + points[0].x + ' ' + points[0].y;
    for (let i = 1; i < points.length; i += 1) {
      const prev = points[i - 1];
      const cur = points[i];
      line += ' C' + (prev.x + stepX / 2.5) + ' ' + prev.y + ' ' + (cur.x - stepX / 2.5) + ' ' + cur.y + ' ' + cur.x + ' ' + cur.y;
    }
    const area = line + ' L' + width + ' ' + height + ' L0 ' + height + ' Z';
    chart = (
      <svg className="pn-chart__svg" width={width} height={height} aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.3" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill={'url(#' + gradientId + ')'} />
        <path d={line} fill="none" stroke={color} strokeWidth={desktop ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  return (
    <div ref={ref} className="pn-chart" style={style}>
      {chart}
    </div>
  );
}
