document.querySelectorAll('[data-year]').forEach((element) => {
  element.textContent = new Date().getFullYear();
});

const snackbar = document.getElementById('snackbar');
function createSnackbar(element) {
  if (!element) return () => {};
  const message = element.querySelector('.snackbar-message');
  const icon = element.querySelector('.snackbar-icon');
  const close = element.querySelector('.snackbar-close');
  let dismissTimer;
  let exitTimer;

  function dismiss() {
    clearTimeout(dismissTimer);
    clearTimeout(exitTimer);
    if (element.hidden) return;
    element.classList.remove('snackbar-enter');
    element.classList.add('snackbar-exit');
    close.disabled = true;
    const finish = () => {
      element.hidden = true;
      element.classList.remove('snackbar-exit');
      message.textContent = '';
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
    else exitTimer = setTimeout(finish, 250);
  }
  close.addEventListener('click', dismiss);
  return (text, type) => {
    clearTimeout(dismissTimer);
    clearTimeout(exitTimer);
    element.classList.remove('snackbar-exit', 'snackbar-enter');
    element.dataset.kind = type;
    icon.textContent = type === 'success' ? '✓' : '!';
    close.disabled = false;
    element.hidden = false;
    message.textContent = text;
    element.classList.add('snackbar-enter');
    dismissTimer = setTimeout(dismiss, 45000);
  };
}
const showSnackbar = createSnackbar(snackbar);

const form = document.getElementById('contact-form');
if (form) {
  // Cloudflare's public test key is used only on local development hosts.
  if (['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) {
    const widget = form.querySelector('.cf-turnstile');
    if (widget) widget.dataset.sitekey = '1x00000000000000000000AA';
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    const token = form.querySelector('[name="cf-turnstile-response"]');
    if (!token || !token.value) {
      showSnackbar('Please complete the security check and try again.', 'error');
      return;
    }
    button.disabled = true;
    button.textContent = 'Sending…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(form.action, {
        method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' },
        signal: controller.signal
      });
      if (response.ok && (response.headers.get('content-type') || '').toLowerCase().includes('application/json')) {
        showSnackbar('Thank you! Your message has been sent.', 'success');
        form.reset();
      } else {
        showSnackbar('Your message could not be sent. Please try again.', 'error');
      }
    } catch {
      showSnackbar('Your message could not be sent. Please try again.', 'error');
    } finally {
      clearTimeout(timeout);
      button.disabled = false;
      button.textContent = 'Send Message →';
      if (window.turnstile && typeof window.turnstile.reset === 'function') {
        try { window.turnstile.reset(); } catch (_) { /* The visitor can reload to retry. */ }
      }
    }
  });
}

const globalLoader = document.getElementById('global-loader');
let loaderStarted = 0;
let loaderMinimum = 500;
let loaderHideTimer;
function setLoader(visible, force = false, minimum = 500) {
  if (!globalLoader) return;
  clearTimeout(loaderHideTimer);
  if (visible) {
    loaderStarted = Date.now();
    loaderMinimum = minimum;
    globalLoader.classList.add('is-visible');
  } else if (globalLoader.classList.contains('is-visible')) {
    const remaining = force ? 0 : Math.max(0, loaderMinimum - (Date.now() - loaderStarted));
    if (remaining) loaderHideTimer = setTimeout(() => globalLoader.classList.remove('is-visible'), remaining);
    else globalLoader.classList.remove('is-visible');
  }
}

const panelContainer = document.querySelector('[data-tab-panels]');
if (panelContainer) {
  const tabList = document.querySelector('.tab-list');
  const tabs = Array.from(tabList.querySelectorAll('[data-tab]'));
  const panels = Array.from(panelContainer.querySelectorAll('[data-panel]'));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = null;
  let transitionTimer;
  let pendingTab = null;
  const fromHash = () => tabs.some((tab) => `#${tab.dataset.tab}` === location.hash)
    ? location.hash.slice(1) : 'about';

  tabList.setAttribute('role', 'tablist');
  tabs.forEach((tab) => {
    const name = tab.dataset.tab;
    tab.id = `tab-${name}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `panel-${name}`);
    const panel = panels.find((item) => item.dataset.panel === name);
    panel.id = `panel-${name}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
  });

  function show(name, animate = true) {
    if (pendingTab === name) return;
    clearTimeout(transitionTimer);
    setLoader(false, true);
    document.documentElement.classList.remove('tab-loading');
    pendingTab = null;
    panels.forEach((panel) => panel.classList.remove('is-leaving'));
    const apply = () => {
      panels.forEach((panel) => { panel.hidden = panel.dataset.panel !== name; });
      tabs.forEach((tab) => {
        const selected = tab.dataset.tab === name;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
      });
      current = name;
      pendingTab = null;
      setLoader(false, true);
      document.documentElement.classList.remove('tab-loading');
    };
    if (animate && current !== null && current !== name && !reducedMotion.matches) {
      document.documentElement.classList.add('tab-loading');
      setLoader(true, false, 300);
      pendingTab = name;
      transitionTimer = setTimeout(apply, 300);
    } else apply();
  }
  function select(name) {
    if (location.hash !== `#${name}`) history.pushState(null, '', `#${name}`);
    show(name);
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', (event) => { event.preventDefault(); select(tab.dataset.tab); });
    tab.addEventListener('keydown', (event) => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      tabs[next].focus();
      select(tabs[next].dataset.tab);
    });
  });
  document.querySelectorAll('[data-tab-target]').forEach((link) => {
    link.addEventListener('click', (event) => { event.preventDefault(); select(link.dataset.tabTarget); });
  });
  document.querySelectorAll('.site-footer a[href^="/#"]').forEach((link) => {
    link.addEventListener('click', (event) => { event.preventDefault(); select(link.hash.slice(1)); });
  });
  window.addEventListener('popstate', () => show(fromHash()));
  window.addEventListener('hashchange', () => show(fromHash()));
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    clearTimeout(transitionTimer);
    pendingTab = null;
    show(fromHash(), false);
  });
  show(fromHash(), false);
}

// Show the shared loader while a same-site page navigation is pending.
if (globalLoader) {
  let navigationTimeout;
  function clearNavigationLoader() {
    clearTimeout(navigationTimeout);
    setLoader(false, true);
    document.documentElement.classList.remove('page-navigating');
  }
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
    const destination = new URL(link.href, location.href);
    if (destination.origin !== location.origin || destination.pathname === location.pathname || !['/', '/contact/'].includes(destination.pathname)) return;
    clearNavigationLoader();
    document.documentElement.classList.add('page-navigating');
    setLoader(true);
    navigationTimeout = setTimeout(clearNavigationLoader, 10000);
  });
  window.addEventListener('pagehide', clearNavigationLoader);
  window.addEventListener('pageshow', clearNavigationLoader);
}
