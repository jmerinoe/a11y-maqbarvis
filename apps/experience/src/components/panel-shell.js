// components/panel-shell.js — shared Panel-branded chrome for the workshop
// session screens (login, experience selection, instructions, ranking).
// Accessible, no traps: the logo has an alt and is not focusable.

import { t } from '../i18n/index.js';

export function panelShell(innerHtml, brand = false) {
  const wordmark = brand
    ? '<p class="landing-wordmark panel-brand"><strong>A11y</strong><span class="landing-wordmark-sub">Experience<br>Center</span></p>'
    : '';
  return `
    <div class="panel-shell">
      ${wordmark}
      <img class="panel-logo" src="/images/panel-logo.jpg" alt="${t('panel.logoAlt')}" />
      ${innerHtml}
    </div>
  `;
}
