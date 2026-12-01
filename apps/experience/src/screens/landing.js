// screens/landing.js — branded entry page shown before the experience
// picker, styled after the A11y Experience Center poster. Accessible,
// no traps: semantic sections, real CTA link, Panel logo with alt.

import { t } from '../i18n/index.js';
import { experiences } from '../data/experiences.js';

const CARD_ICONS = [
  // BLIND BUY — shopping cart + equalizer bars + radiating dashes
  `<svg viewBox="0 0 80 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M3 8h6l5 18h17l5-13H13"/>
    <circle cx="18" cy="36" r="3.5"/>
    <circle cx="30" cy="36" r="3.5"/>
    <circle cx="40" cy="22" r="1.3" fill="currentColor"/>
    <path d="M47 27v-9"/>
    <path d="M52 30V15"/>
    <path d="M57 32V11"/>
    <path d="M62 30V14"/>
    <path d="M68 25l6-3"/>
    <path d="M68 31h7"/>
    <path d="M68 37l6 3"/>
  </svg>`,
  // COLOR TRAP — two filled pins joined by a wavy dotted path
  `<svg viewBox="0 0 80 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 6a7 7 0 0 1 7 7c0 5.5-7 12-7 12s-7-6.5-7-12a7 7 0 0 1 7-7z" fill="currentColor"/>
    <circle cx="12" cy="13" r="2.6" fill="#faf9f7"/>
    <path d="M64 16a7 7 0 0 1 7 7c0 5.5-7 12-7 12s-7-6.5-7-12a7 7 0 0 1 7-7z" fill="currentColor"/>
    <circle cx="64" cy="23" r="2.6" fill="#faf9f7"/>
    <path d="M15 32c8 8 16 9 24 4s10-14 18-13" stroke-dasharray="0.5 5.5"/>
    <circle cx="24" cy="39" r="1.3" fill="currentColor"/>
    <circle cx="45" cy="36" r="1.3" fill="currentColor"/>
  </svg>`,
  // DECIPHER MODE — browser window + question badge + dashes
  `<svg viewBox="0 0 80 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="6" y="8" width="44" height="34" rx="4"/>
    <path d="M6 17h44"/>
    <path d="M12 12.5h8M24 12.5h5"/>
    <path d="M13 24h20M13 30h20M13 36h11"/>
    <circle cx="57" cy="28" r="10" fill="currentColor" stroke="none"/>
    <path d="M54.5 25a3 3 0 1 1 4.2 2.7c-1 .6-1.7 1.3-1.7 2.8" stroke="#faf9f7"/>
    <circle cx="57" cy="33.5" r="1.1" fill="#faf9f7" stroke="none"/>
    <path d="M71 18l6-4"/>
    <path d="M72 26h8"/>
    <path d="M71 34l6 4"/>
  </svg>`,
];

export function renderLanding(container) {
  const cards = experiences
    .map(
      (exp, i) => `
      <li class="landing-card">
        <div class="landing-card-head">
          <span class="landing-num" aria-hidden="true">${i + 1}</span>
          <p class="landing-challenge">${t('landing.challenge')}</p>
        </div>
        <h2 class="landing-card-title">${exp.codename}</h2>
        <p class="landing-card-tag">${t(`landing.card${i + 1}.tag`)}</p>
        <p class="landing-card-desc">${t(`landing.card${i + 1}.desc`)}</p>
        <div class="landing-card-icon">${CARD_ICONS[i]}</div>
      </li>`
    )
    .join('');

  container.innerHTML = `
    <div class="landing">
      <header class="landing-header">
        <p class="landing-wordmark"><strong>A11y</strong><span class="landing-wordmark-sub">Experience<br>Center</span></p>
        <img class="landing-logo" src="/images/panel-logo.jpg" alt="${t('panel.logoAlt')}">
      </header>
      <main class="landing-main">
        <h1 class="landing-title">${t('landing.headlineA')} <span class="landing-hl">${t('landing.headlineB')}</span></h1>
        <p class="landing-sub">${t('landing.sub')}</p>
        <div class="landing-intro">
          <p>${t('landing.p1')}</p>
          <p>${t('landing.p2')}</p>
        </div>
        <ol class="landing-cards">${cards}</ol>
        <a class="landing-cta" href="#/experiences">${t('landing.cta')}</a>
      </main>
      <footer class="landing-footer">
        <p class="landing-tagline">${t('landing.tagline')}</p>
      </footer>
    </div>
  `;
}
