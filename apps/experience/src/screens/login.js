// screens/login.js — participant registration for the selected experience
// (accessible, no traps)

import { t } from '../i18n/index.js';
import { getSession, registerUserAsync, registerOpenRun, setSession } from '../session/session.js';
import { apiGetConfig } from '../api/client.js';
import { navigate } from '../router.js';
import { panelShell } from '../components/panel-shell.js';

export function renderLogin(container) {
  const session = getSession();
  // Login is step two: without a pending experience pick there is nothing
  // to register against.
  if (!session?.experienceId) {
    navigate('#/experiences');
    return;
  }

  container.innerHTML = panelShell(
    `
    <main class="panel-screen">
      <h1 class="app-brand">A11y Experience Center</h1>
      <form id="login-form" novalidate>
        <div class="form-field">
          <label for="login-username">${t('session.username')}</label>
          <input type="text" id="login-username" aria-describedby="login-error" autocomplete="off" />
          <span class="field-error" id="login-error" role="alert"></span>
        </div>
        <button type="submit" class="btn-primary">${t('session.continue')}</button>
      </form>
    </main>
  `,
    true
  );

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('login-username');
    const errorEl = document.getElementById('login-error');
    const result = await registerUserAsync(input.value, session.experienceId);

    if (!result.ok) {
      errorEl.textContent =
        result.reason === 'duplicate'
          ? t('session.errorDuplicate')
          : result.reason === 'empty'
            ? t('session.errorRequired')
            : t('session.errorGeneric');
      errorEl.classList.add('visible');
      input.focus();
      return;
    }

    // BLIND BUY: resolve the black-overlay flag for this run — it only
    // applies to the screen-reader experience and is fixed at registration
    // (an admin flip lands on the next participant).
    const cfg = await apiGetConfig();
    setSession({
      ...getSession(),
      user: result.name,
      registeredAt: Date.now(),
      blindOverlay: session.experienceId === 'screen-reader' && cfg.blindOverlay,
    });
    registerOpenRun(getSession());
    navigate('#/instructions');
  });
}
