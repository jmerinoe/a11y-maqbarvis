// landing.test.js — the poster-style landing renders at #/landing, is the
// app entry when there is no session, and its CTA leads to the picker.

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderLanding } from '../screens/landing.js';
import { setLanguage } from '../i18n/index.js';
import { clearSession } from '../session/session.js';
import { clearCart } from '../store.js';
import { handleRouteChange } from '../router.js';

describe('Landing page', () => {
  beforeEach(() => {
    clearCart();
    clearSession();
    setLanguage('es');
    document.body.innerHTML = '<div id="app"></div>';
  });

  afterEach(() => {
    clearCart();
    clearSession();
    document.body.innerHTML = '';
  });

  it('renders the poster-style landing with the three challenge cards', () => {
    renderLanding(document.getElementById('app'));

    const title = document.querySelector('.landing-title');
    expect(title.textContent).toContain('HAY RETOS QUE NO DEBERÍAN');
    expect(title.querySelector('.landing-hl').textContent).toBe('EXISTIR.');

    const cards = document.querySelectorAll('.landing-card');
    expect(cards.length).toBe(3);
    expect(cards[0].querySelector('.landing-card-title').textContent).toBe('BLIND BUY');
    expect(cards[1].querySelector('.landing-card-title').textContent).toBe('COLOR TRAP');
    expect(cards[2].querySelector('.landing-card-title').textContent).toBe('DECIPHER MODE');
    expect(document.querySelectorAll('.landing-num').length).toBe(3);

    const logo = document.querySelector('.landing-logo');
    expect(logo.getAttribute('src')).toBe('/images/panel-logo.jpg');
    expect(document.querySelector('.landing-tagline').textContent).toContain('accesibilidad');
  });

  it('the CTA links to the experience picker', () => {
    renderLanding(document.getElementById('app'));

    const cta = document.querySelector('.landing-cta');
    expect(cta.textContent).toBe('¡Comienza tu experiencia!');
    expect(cta.getAttribute('href')).toBe('#/experiences');
  });

  it('routes #/landing and is the entry point without a session', () => {
    window.location.hash = '#/landing';
    handleRouteChange();
    expect(document.querySelector('.landing')).not.toBeNull();

    // An unmatched hash with no session resolves via entryRoute → landing.
    window.location.hash = '#/nope';
    handleRouteChange();
    expect(document.querySelector('.landing')).not.toBeNull();
  });
});
