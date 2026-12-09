import { useEffect, useRef } from 'react';
import './Ripple.css';

// Port of the Compose Material ripple (androidx.compose.material.ripple.RippleAnimation) with the
// Material 3 RippleAlpha. The wave starts at 30% of the larger side, grows to half the diagonal plus
// 10dp and glides from the press position to the centre over 225 ms (linear) while fading in over
// 75 ms. Once the pointer is released and the enter animation has finished it fades out over 150 ms.
// Mouse hover adds the 0.08 state layer (15 ms in, 150 ms out).
const RADIUS_DURATION_MS = 225;
const FADE_IN_DURATION_MS = 75;
const FADE_OUT_DURATION_MS = 150;
const BOUNDED_RIPPLE_EXTRA_RADIUS = 10;
const PRESSED_ALPHA = 0.1;

/**
 * Render as the last child of a clickable element. The host must be positioned (see .pn-clickable)
 * and defines the ripple shape through its border-radius; the ripple is clipped to that shape.
 */
export default function Ripple({ color = 'currentColor', disabled = false }) {
  const layerRef = useRef(null);
  const disabledRef = useRef(disabled);

  useEffect(() => {
    disabledRef.current = disabled;
    if (disabled) layerRef.current?.removeAttribute('data-hovered');
  }, [disabled]);

  useEffect(() => {
    const layer = layerRef.current;
    const host = layer?.parentElement;
    if (!host) return undefined;

    const onEnter = (event) => {
      if (event.pointerType === 'mouse' && !disabledRef.current) layer.setAttribute('data-hovered', '');
    };
    const onLeave = () => layer.removeAttribute('data-hovered');
    const onDown = (event) => {
      if (disabledRef.current || event.button !== 0) return;
      const rect = layer.getBoundingClientRect();
      const { width, height } = rect;
      if (!width || !height) return;

      const endRadius = Math.hypot(width, height) / 2 + BOUNDED_RIPPLE_EXTRA_RADIUS;
      const startRadius = Math.max(width, height) * 0.3;
      const dx = event.clientX - rect.left - width / 2;
      const dy = event.clientY - rect.top - height / 2;

      const wave = document.createElement('span');
      wave.className = 'pn-ripple__wave';
      wave.style.width = (endRadius * 2) + 'px';
      wave.style.height = (endRadius * 2) + 'px';
      wave.style.left = (width / 2 - endRadius) + 'px';
      wave.style.top = (height / 2 - endRadius) + 'px';
      layer.appendChild(wave);

      const grow = wave.animate(
        [
          { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + (startRadius / endRadius) + ')' },
          { transform: 'translate(0px, 0px) scale(1)' },
        ],
        { duration: RADIUS_DURATION_MS, easing: 'linear', fill: 'forwards' },
      );
      const fadeIn = wave.animate(
        [{ opacity: 0 }, { opacity: PRESSED_ALPHA }],
        { duration: FADE_IN_DURATION_MS, easing: 'linear', fill: 'forwards' },
      );

      let released = false;
      const release = () => {
        if (released) return;
        released = true;
        window.removeEventListener('pointerup', release);
        window.removeEventListener('pointercancel', release);
        Promise.all([grow.finished, fadeIn.finished])
          .then(() => wave.animate(
            [{ opacity: PRESSED_ALPHA }, { opacity: 0 }],
            { duration: FADE_OUT_DURATION_MS, easing: 'linear', fill: 'forwards' },
          ).finished)
          .catch(() => {})
          .finally(() => wave.remove());
      };
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', release);
    };

    host.addEventListener('pointerenter', onEnter);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointerdown', onDown);
    return () => {
      host.removeEventListener('pointerenter', onEnter);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointerdown', onDown);
    };
  }, []);

  return <span ref={layerRef} className="pn-ripple" style={{ color }} aria-hidden="true" />;
}
