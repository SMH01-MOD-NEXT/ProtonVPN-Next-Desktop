import '../components/Toast.css';

// Replacement for Toast.makeText(context, text, Toast.LENGTH_SHORT).show(): a text toast near the
// bottom of the window shown for LENGTH_SHORT (2000ms). A new toast replaces the current one.
const LENGTH_SHORT_MS = 2000;
const FADE_MS = 250;
let current = null;

export function showToast(text) {
  if (current) current.remove();
  const node = document.createElement('div');
  node.className = 'pn-toast pn-body-medium';
  node.setAttribute('role', 'status');
  node.textContent = text;
  document.body.appendChild(node);
  current = node;
  requestAnimationFrame(() => node.classList.add('pn-toast--visible'));
  window.setTimeout(() => {
    node.classList.remove('pn-toast--visible');
    window.setTimeout(() => {
      node.remove();
      if (current === node) current = null;
    }, FADE_MS);
  }, LENGTH_SHORT_MS);
}
