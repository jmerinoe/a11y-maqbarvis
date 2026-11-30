// main.js — entry point

import { initRouter, handleRouteChange } from './router.js';
import { getState, subscribe } from './store.js';
import { bindModerator } from './experiences/screen-reader/moderator/moderator.js';
import { sweepDeadOpenRuns } from './session/session.js';

// Set default language
document.documentElement.lang = 'es';

// Close dead open runs as DES — a closed tab can't report itself, so any
// open app instance flushes entries whose heartbeat stopped. Boot sweep plus
// a periodic re-check so a just-closed run is emitted even if nobody logs in.
sweepDeadOpenRuns();
setInterval(sweepDeadOpenRuns, 30000);

// Register the global Ctrl+M moderator listener once
bindModerator();

// Re-render current screen when language changes
let lastLanguage = getState().language;
subscribe((state) => {
  if (state.language !== lastLanguage) {
    lastLanguage = state.language;
    handleRouteChange();
  }
});

// Live cart counter: patch the header's .cart-count text node when the cart
// changes, without a full screen re-render (preserves product detail state
// and moderator overlays).
let lastCartCount = getState().cart.reduce((s, i) => s + i.quantity, 0);
subscribe((state) => {
  const count = state.cart.reduce((s, i) => s + i.quantity, 0);
  if (count !== lastCartCount) {
    lastCartCount = count;
    const badge = document.querySelector('.cart-count');
    if (badge) badge.textContent = String(count);
  }
});

// Initialize the router (renders the initial screen)
initRouter();
