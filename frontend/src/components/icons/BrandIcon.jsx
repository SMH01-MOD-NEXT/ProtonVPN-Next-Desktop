import VectorIcon from './VectorIcon';
import { brandIconData } from './brandIconData';

/**
 * Community and Sentry logos generated 1:1 from the Android drawables (see brandIconData.js).
 * Passing only a height keeps the drawable aspect ratio, like Compose Icon(painter, Modifier.height(...)).
 */
export default function BrandIcon({ name, size = 24, height, color, title, style, className }) {
  const icon = brandIconData[name];
  if (!icon) return null;
  const iconHeight = height ?? size;
  const iconWidth = height === undefined ? size : (height * icon.w) / icon.h;
  return (
    <VectorIcon
      icon={icon}
      width={iconWidth}
      height={iconHeight}
      color={color}
      title={title}
      style={style}
      className={className}
    />
  );
}
