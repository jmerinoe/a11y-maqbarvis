// screens/landing.js — branded entry page shown before the experience
// picker, styled after the A11y Experience Center poster. Accessible,
// no traps: semantic sections, real CTA link, Panel logo with alt.

import { t } from '../i18n/index.js';
import { experiences } from '../data/experiences.js';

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
