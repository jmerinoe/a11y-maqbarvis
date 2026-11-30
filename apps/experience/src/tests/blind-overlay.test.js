// blind-overlay.test.js — BLIND BUY black overlay: covers the run from
// Continuar to its end while the HUD (timer + give-up) stays usable;
// the instructions swap to their blind variants.

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setSession, clearSession } from '../session/session.js';
import {
  mountExperienceTimer,
  stopExperienceTimer,
} from '../components/experience-timer.js';
import { renderInstructions } from '../screens/instructions.js';
import { setLanguage } from '../i18n/index.js';
import { clearCart } from '../store.js';

function blindSession(over = {}) {
  setSession({
    experienceId: 'screen-reader',
    user: 'Ana',
    registeredAt: Date.now(),
    blindOverlay: true,
    ...over,
  });
}

const overlayEl = () => document.getElementById('blind-overlay');

describe('BLIND BUY black overlay', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setLanguage('es');
    document.body.innerHTML = '<div id="app"></div>';
  });

  afterEach(() => {
    stopExperienceTimer();
    clearSession();
    clearCart();
    localStorage.clear();
    sessionStorage.clear();
    document.body.innerHTML = '';
  });

  it('mounts with the HUD when the session is flagged and dies with it', () => {
    blindSession();
    mountExperienceTimer(Date.now());

    const overlay = overlayEl();
    expect(overlay).not.toBeNull();
    expect(overlay.getAttribute('aria-hidden')).toBe('true');
    // The HUD (timer + give-up) still exists — it sits above the overlay.
    expect(document.getElementById('experience-timer')).not.toBeNull();
    expect(document.getElementById('give-up-btn')).not.toBeNull();

    stopExperienceTimer();
    expect(overlayEl()).toBeNull();
  });

  it('stays off without the flag or on other experiences', () => {
    setSession({ experienceId: 'chromatic', user: 'Ana', registeredAt: Date.now() });
    mountExperienceTimer(Date.now());
    expect(overlayEl()).toBeNull();
    stopExperienceTimer();

    setSession({
      experienceId: 'screen-reader',
      user: 'Belén',
      registeredAt: Date.now(),
      blindOverlay: false,
    });
    mountExperienceTimer(Date.now());
    expect(overlayEl()).toBeNull();
    stopExperienceTimer();
  });

  it('swaps instructions to the blind variants when the flag is on', () => {
    blindSession();
    renderInstructions(document.getElementById('app'));
    const html = document.getElementById('app').innerHTML;

    expect(html).toContain('completamente en negro');
    expect(html).toContain('¡Que empiece el reto!');
    expect(html).toContain('https://nvda.es/descargas/descarga-de-nvda/');
    expect(html).toContain('escuches el mensaje de confirmación');
    expect(html).not.toContain('competición');
    expect(html).not.toContain('antifaz');
    expect(html).not.toContain('estarás solo');
  });

  it('keeps the base instructions when the flag is off', () => {
    blindSession({ blindOverlay: false });
    renderInstructions(document.getElementById('app'));
    const html = document.getElementById('app').innerHTML;

    expect(html).toContain('competición');
    expect(html).toContain('ajusta el antifaz');
    expect(html).toContain('escuches el mensaje de confirmación');
    expect(html).toContain('https://nvda.es/descargas/descarga-de-nvda/');
    expect(html).not.toContain('completamente en negro');
    expect(html).not.toContain('estarás solo');
  });
});
