import { useSyncExternalStore } from 'react';

let cachedSize = null;

function subscribe(onChange) {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

function getSnapshot() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  if (!cachedSize || cachedSize.width !== width || cachedSize.height !== height) {
    cachedSize = { width, height };
  }
  return cachedSize;
}

/** Window size in CSS px (= dp); the counterpart of LocalConfiguration.screenWidthDp/screenHeightDp. */
export function useWindowSize() {
  return useSyncExternalStore(subscribe, getSnapshot);
}
