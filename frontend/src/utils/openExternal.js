// Opens a link outside the app. Electron's window open handler forwards it to the system browser.
export function openExternal(url) {
  window.open(url, '_blank', 'noopener,noreferrer');
}
