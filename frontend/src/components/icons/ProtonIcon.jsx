import { useId } from 'react';
import { protonIconData } from './protonIconData';

/**
 * Proton icon generated 1:1 from the Android vector drawables (see protonIconData.js).
 * Mirrors Compose `Icon(imageVector, tint)`: the tint is applied with SrcIn, so every painted
 * pixel of the drawable takes the tint colour, which here is `currentColor`.
 */
export default function ProtonIcon({ name, size = 24, color, title, style, className }) {
  const uid = useId().replace(/:/g, '');
  const icon = protonIconData[name];
  if (!icon) return null;

  const defs = [];
  let clipIndex = 0;
  const renderNodes = (nodes, keyPrefix) => nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    if (node.group) {
      let clipPath;
      if (node.clip) {
        const id = `pi-${uid}-${clipIndex}`;
        clipIndex += 1;
        defs.push(
          <clipPath id={id} key={id}>
            {node.clip.map((d, clipPathIndex) => <path key={clipPathIndex} d={d} />)}
          </clipPath>
        );
        clipPath = `url(#${id})`;
      }
      return (
        <g key={key} clipPath={clipPath} transform={node.transform}>
          {renderNodes(node.group, key)}
        </g>
      );
    }
    return (
      <path
        key={key}
        d={node.d}
        fill={node.fill ? 'currentColor' : 'none'}
        fillRule={node.evenOdd ? 'evenodd' : undefined}
        clipRule={node.evenOdd ? 'evenodd' : undefined}
        fillOpacity={node.fillAlpha}
        stroke={node.stroke ? 'currentColor' : undefined}
        strokeWidth={node.stroke}
        strokeLinecap={node.cap}
        strokeLinejoin={node.join}
      />
    );
  });
  const content = renderNodes(icon.nodes, 'n');

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${icon.w} ${icon.h}`}
      width={size}
      height={size}
      className={className}
      style={{ display: 'block', flexShrink: 0, color, ...style }}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title && <title>{title}</title>}
      {defs.length > 0 && <defs>{defs}</defs>}
      {content}
    </svg>
  );
}
