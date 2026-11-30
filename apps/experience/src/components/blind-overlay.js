// blind-overlay.js — BLIND BUY black screen layer.
// A visual mask only: it hides the page from sighted participants while the
// DOM stays fully operable for the screen reader. Mounted on document.body
// (outside #app) like the HUD; the HUD and dialogs stay above it via z-index.

export function mountBlindOverlay() {
  if (document.getElementById('blind-overlay')) return;
  const overlay = document.createElement('div');
  overlay.id = 'blind-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  document.body.appendChild(overlay);
}

export function unmountBlindOverlay() {
  document.getElementById('blind-overlay')?.remove();
}
