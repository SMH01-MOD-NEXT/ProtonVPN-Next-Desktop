import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

// Overlays handle Escape themselves (Dialog, ModalBottomSheet, dropdown menus): while one is on
// screen Escape only closes it, like the back press on Android dismisses the top-most window.
const OVERLAY_SELECTOR = '.pn-dialog-root, .pn-sheet-root, .pn-exposed-dropdown__menu';
// Bottom navigation destinations: back returns to the start destination (dashboard).
const TOP_LEVEL = new Set(['/countries', '/profiles', '/settings']);

function isTextInput(element) {
  if (!(element instanceof HTMLElement)) return false;
  return element.isContentEditable || element.matches('input, textarea, select');
}

function isVisible(element) {
  if (element.closest('[aria-hidden="true"], [inert]')) return false;
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

// The back arrow of the top app bar. During a route transition the outgoing screen is still in the
// DOM before the incoming one, so the last visible header belongs to the current screen.
function findBackButton() {
  const buttons = Array.from(document.querySelectorAll('.pn-navigation-header > button.pn-icon-button:first-child'));
  const visible = buttons.filter(isVisible);
  return visible.length ? visible[visible.length - 1] : null;
}

function parentPath(path) {
  const index = path.lastIndexOf('/');
  return index > 0 ? path.slice(0, index) : '/dashboard';
}

/**
 * Escape acts as the Android system back: it goes through the screen's own back arrow first, so
 * screen-specific back handling (unsaved edits, nested editors, wizard steps) keeps working, and
 * falls back to the parent route.
 */
export default function useEscapeBack() {
  const location = useLocation();
  const navigate = useNavigate();
  const pathRef = useRef(location.pathname);

  useEffect(() => {
    pathRef.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== 'Escape' || event.repeat || event.defaultPrevented) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (document.querySelector(OVERLAY_SELECTOR)) return;

      // First Escape leaves a text field, the next one navigates back.
      if (isTextInput(event.target)) {
        event.target.blur();
        event.preventDefault();
        return;
      }

      const path = pathRef.current;
      const backButton = findBackButton();
      if (backButton) {
        event.preventDefault();
        backButton.click();
        return;
      }
      if (path === '/' || path === '/dashboard') return;
      event.preventDefault();
      navigate(TOP_LEVEL.has(path) ? '/dashboard' : parentPath(path));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);
}
