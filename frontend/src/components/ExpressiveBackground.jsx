import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useWindowSize } from '../hooks/useWindowSize';
import { Spring, spring } from '../theme/motion';
import { circlePath, starPath } from './morphPaths';
import './ExpressiveBackground.css';

// Port of ExpressiveBackground.kt: two blurred brand glows and two white outlined morphing blobs whose centres
// spring to a per-step position (DampingRatioLowBouncy, StiffnessLow) and grow 1.5x on LOADING / COMPLETE
// (StiffnessVeryLow). The blobs morph star(12, inner 0.8, rounding 0.5) <-> circle over 12s (reversing) and rotate
// once per 60s; the second blob runs the morph inverted and rotates -1.2x.
const BLOB1 = {
  WELCOME: [0.8, 0.2], LOGIN: [0.2, 0.15], LOADING: [0.5, 0.3], CONFIG_PORT: [0.9, 0.1],
  CONFIG_OBFUSCATION: [0.1, 0.4], CONFIG_THEME: [0.2, 0.8], COMPLETE: [0.5, 0.5],
};
const BLOB2 = {
  WELCOME: [0.1, 0.8], LOGIN: [0.85, 0.75], LOADING: [0.5, 0.7], CONFIG_PORT: [0.1, 0.9],
  CONFIG_OBFUSCATION: [0.9, 0.6], CONFIG_THEME: [0.8, 0.2], COMPLETE: [0.5, 0.5],
};
const POSITION_SPRING = spring({ dampingRatio: Spring.DampingRatioLowBouncy, stiffness: Spring.StiffnessLow });
const SCALE_SPRING = spring({ stiffness: Spring.StiffnessVeryLow });

function stepKey(step) {
  return step.startsWith('LOGIN') ? 'LOGIN' : step;
}

export default function ExpressiveBackground({ step = 'WELCOME', alpha = 0.8 }) {
  const { width, height } = useWindowSize();
  const key = stepKey(step);
  const [x1, y1] = BLOB1[key] ?? BLOB1.WELCOME;
  const [x2, y2] = BLOB2[key] ?? BLOB2.WELCOME;
  const scale = key === 'LOADING' || key === 'COMPLETE' ? 1.5 : 1;
  const base = Math.min(width, height) * 0.9;
  const paths = useMemo(() => {
    const star = starPath(12, 0.8, 0.5);
    const circle = circlePath();
    return { forward: star + ';' + circle + ';' + star, backward: circle + ';' + star + ';' + circle };
  }, []);

  return (
    <div className="pn-expressive-bg" aria-hidden="true">
      <div className="pn-expressive-bg__glows">
        <motion.div
          className="pn-expressive-bg__glow pn-expressive-bg__glow--1"
          initial={false}
          animate={{ left: width * x1, top: height * y1, scale }}
          transition={{ left: POSITION_SPRING, top: POSITION_SPRING, scale: SCALE_SPRING }}
          style={{ width: base * 2, height: base * 2 }}
        />
        <motion.div
          className="pn-expressive-bg__glow pn-expressive-bg__glow--2"
          initial={false}
          animate={{ left: width * x2, top: height * y2, scale }}
          transition={{ left: POSITION_SPRING, top: POSITION_SPRING, scale: SCALE_SPRING }}
          style={{ width: base * 2.6, height: base * 2.6 }}
        />
      </div>
      <svg className="pn-expressive-bg__shapes" width={width} height={height} style={{ opacity: alpha }}>
        <motion.g initial={false} animate={{ x: width * x1, y: height * y1, scale }} transition={{ x: POSITION_SPRING, y: POSITION_SPRING, scale: SCALE_SPRING }}>
          <g>
            <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="60s" repeatCount="indefinite" />
            <g transform={'scale(' + base + ')'}>
              <path fill="none" stroke="rgba(255, 255, 255, 0.15)" strokeWidth="1" vectorEffect="non-scaling-stroke">
                <animate attributeName="d" dur="24s" repeatCount="indefinite" values={paths.forward} />
              </path>
            </g>
          </g>
        </motion.g>
        <motion.g initial={false} animate={{ x: width * x2, y: height * y2, scale }} transition={{ x: POSITION_SPRING, y: POSITION_SPRING, scale: SCALE_SPRING }}>
          <g>
            <animateTransform attributeName="transform" type="rotate" from="0" to="-432" dur="60s" repeatCount="indefinite" />
            <g transform={'scale(' + base * 1.1 + ')'}>
              <path fill="none" stroke="rgba(255, 255, 255, 0.1)" strokeWidth="1" vectorEffect="non-scaling-stroke">
                <animate attributeName="d" dur="24s" repeatCount="indefinite" values={paths.backward} />
              </path>
            </g>
          </g>
        </motion.g>
      </svg>
    </div>
  );
}
