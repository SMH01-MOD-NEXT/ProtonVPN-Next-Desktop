import { Spring, springCss } from '../theme/motion';
import './ExpandVisibility.css';

// Port of AnimatedVisibility(enter = fadeIn() + expandVertically(), exit = fadeOut() + shrinkVertically())
// with the default springs. The content stays mounted and is clipped while collapsed, so a parent column
// with a gap keeps the spacing of the hidden item exactly like a LazyColumn item that renders nothing.
const VISIBILITY_SPRING = springCss({ stiffness: Spring.StiffnessMediumLow });
const VISIBILITY_TRANSITION = ['grid-template-rows', 'opacity']
  .map((property) => property + ' ' + VISIBILITY_SPRING.duration + 'ms ' + VISIBILITY_SPRING.easing)
  .join(', ');

export default function ExpandVisibility({ visible, className = '', children }) {
  return (
    <div
      className={'pn-expand-visibility' + (visible ? ' pn-expand-visibility--visible' : '') + (className ? ' ' + className : '')}
      style={{ transition: VISIBILITY_TRANSITION }}
      aria-hidden={visible ? undefined : true}
      inert={visible ? undefined : true}
    >
      <div className="pn-expand-visibility__clip">{children}</div>
    </div>
  );
}
