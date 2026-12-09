import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import ProtonIcon from './icons/ProtonIcon';
import { useIsTablet } from '../context/deviceTypeContext';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../theme/liquidGlass';
import { Spring, spring, springTransitionCss } from '../theme/motion';
import { t } from '../i18n';
import './NavigationBar.css';

// MainTarget order and icons from LiquidGlassBottomBar.kt / getProtonIconForTarget().
const TARGETS = [
  { path: '/dashboard', icon: 'House', labelKey: 'nav_home' },
  { path: '/countries', icon: 'Globe', labelKey: 'countries_title' },
  { path: '/profiles', icon: 'WindowTerminal', labelKey: 'profiles_title' },
  { path: '/settings', icon: 'CogWheel', labelKey: 'settings_title' },
];

// AnimatedVisibility(slideInVertically { it } + fadeIn, slideOutVertically { it } + fadeOut):
// both use the default spring(stiffness = Spring.StiffnessMediumLow).
const VISIBILITY_TRANSITION = spring({ stiffness: Spring.StiffnessMediumLow });

// animateColorAsState(spring(stiffness = Spring.StiffnessLow)).
const ICON_COLOR_TRANSITION = springTransitionCss('color', { stiffness: Spring.StiffnessLow });

// liquidGlass(shape = RoundedCornerShape(32.dp), alpha = 0.85f, shadowElevation = 15.dp).
const GLASS_STYLE = liquidGlass({ radius: 32, alpha: 0.85, shadowElevation: 15 });

function NavigationItem({ icon, label, isSelected, onNavigate }) {
  return (
    <button
      type="button"
      className={`pn-nav-item${isSelected ? ' pn-nav-item--selected' : ''}`}
      style={{ transition: ICON_COLOR_TRANSITION }}
      onClick={onNavigate}
      aria-label={label}
      aria-current={isSelected ? 'page' : undefined}
    >
      {isSelected && <span className="pn-nav-item__indicator" />}
      <ProtonIcon name={icon} size={24} />
    </button>
  );
}

export default function NavigationBar({ visible: globalVisible }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isTablet = useIsTablet();

  // currentTarget != null: the bar exists only on the four top-level destinations.
  const currentTarget = TARGETS.find((target) => target.path === location.pathname);
  const isVisible = globalVisible && !!currentTarget;

  return (
    <AnimatePresence initial={false}>
      {isVisible && (
        <motion.div
          key="bottom-bar"
          className="pn-bottom-bar"
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={VISIBILITY_TRANSITION}
        >
          <div className={`pn-bottom-bar__frame${isTablet ? ' pn-bottom-bar__frame--tablet' : ''}`}>
            <nav className={LIQUID_GLASS_CLASS} style={GLASS_STYLE}>
              <div className="pn-bottom-bar__row">
                {TARGETS.map((target) => (
                  <NavigationItem
                    key={target.path}
                    icon={target.icon}
                    label={t(target.labelKey)}
                    isSelected={target === currentTarget}
                    onNavigate={() => {
                      if (location.pathname !== target.path) navigate(target.path);
                    }}
                  />
                ))}
              </div>
            </nav>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
