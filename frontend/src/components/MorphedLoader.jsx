import React from 'react';

export default function MorphedLoader({ size = 24, color = 'var(--brand-color)' }) {
  // SVG paths for an 8-pointed star and a circle, both with 16 points for perfect morphing
  const circlePath = "M 21.00 12.00 L 20.31 15.44 L 18.36 18.36 L 15.44 20.31 L 12.00 21.00 L 8.56 20.31 L 5.64 18.36 L 3.69 15.44 L 3.00 12.00 L 3.69 8.56 L 5.64 5.64 L 8.56 3.69 L 12.00 3.00 L 15.44 3.69 L 18.36 5.64 L 20.31 8.56 Z";
  const starPath = "M 22.00 12.00 L 18.47 14.68 L 19.07 19.07 L 14.68 18.47 L 12.00 22.00 L 9.32 18.47 L 4.93 19.07 L 5.53 14.68 L 2.00 12.00 L 5.53 9.32 L 4.93 4.93 L 9.32 5.53 L 12.00 2.00 L 14.68 5.53 L 19.07 4.93 L 18.47 9.32 Z";
  
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      style={{ 
        overflow: 'visible', 
        filter: `drop-shadow(0 0 4px color-mix(in srgb, ${color} 40%, transparent))`,
        animation: 'spin 2s linear infinite'
      }}
    >
      <path fill={color} stroke={color} strokeWidth="2" strokeLinejoin="round">
        <animate 
          attributeName="d" 
          dur="1.5s" 
          repeatCount="indefinite" 
          values={`${circlePath}; ${starPath}; ${circlePath}`} 
          keyTimes="0; 0.5; 1"
          calcMode="spline"
          keySplines="0.4 0 0.2 1; 0.4 0 0.2 1"
        />
      </path>
    </svg>
  );
}
