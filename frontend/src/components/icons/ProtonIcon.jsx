import VectorIcon from './VectorIcon';
import { protonIconData } from './protonIconData';

/**
 * Proton icon generated 1:1 from the Android vector drawables (see protonIconData.js).
 * Mirrors Compose Icon(imageVector, tint): every painted pixel takes the tint colour (currentColor).
 */
export default function ProtonIcon({ name, size = 24, color, title, style, className }) {
  const icon = protonIconData[name];
  if (!icon) return null;
  return (
    <VectorIcon
      icon={icon}
      width={size}
      height={size}
      color={color}
      title={title}
      style={style}
      className={className}
    />
  );
}
