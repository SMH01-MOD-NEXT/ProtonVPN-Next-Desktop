import { useLayoutEffect } from 'react';

/**
 * Brush.linearGradient() without offsets runs from the top-left to the bottom-right corner, with
 * colour lines perpendicular to that diagonal. The CSS angle that does the same is
 * atan2(width, -height); it is written to the given custom property and follows resizes.
 */
export function useComposeLinearGradientAngle(ref, property = '--pn-gradient-angle') {
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const update = () => {
      const width = node.offsetWidth;
      const height = node.offsetHeight;
      if (!width || !height) return;
      const degrees = (Math.atan2(width, -height) * 180) / Math.PI;
      node.style.setProperty(property, degrees.toFixed(3) + 'deg');
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, property]);
}
