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
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = 'Sending…';
    try {
      const response = await fetch(form.action, {
        method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }
      });
      if (response.ok) {
        showSnackbar('Thank you! Your message has been sent.', 'success');
        form.reset();
      } else {
        showSnackbar('Your message could not be sent. Please try again.', 'error');
      }
    } catch {
      showSnackbar('Your message could not be sent. Please try again.', 'error');
    } finally {
      button.disabled = false;
      button.textContent = 'Send Message →';
    }
  });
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

  panelContainer.addEventListener('animationend', (event) => {
    if (event.target === panelContainer && event.animationName === 'body-tab-cue') {
      panelContainer.classList.remove('tab-loading');
      panelContainer.removeAttribute('inert');
      panelContainer.removeAttribute('aria-busy');
    }
  });

  function show(name, animate = true) {
    if (pendingTab === name || (current === name && !pendingTab && panelContainer.classList.contains('tab-loading'))) return;
    clearTimeout(transitionTimer);
    panelContainer.classList.remove('tab-loading');
    panelContainer.removeAttribute('inert');
    panelContainer.removeAttribute('aria-busy');
    pendingTab = null;
    if (animate && current !== null && current !== name && !reducedMotion.matches) {
      void panelContainer.offsetWidth;
      panelContainer.classList.add('tab-loading');
      panelContainer.setAttribute('inert', '');
      panelContainer.setAttribute('aria-busy', 'true');
    }
    const previous = panels.find((panel) => !panel.hidden && panel.dataset.panel === current);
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
    };
    if (animate && previous && current !== name && !reducedMotion.matches) {
      previous.classList.add('is-leaving');
      pendingTab = name;
      transitionTimer = setTimeout(() => { previous.classList.remove('is-leaving'); apply(); }, 120);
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
  show(fromHash(), false);
}

// Do not delay navigation: show a small indicator only if it remains pending.
const navigationProgress = document.querySelector('.navigation-progress');
if (navigationProgress) {
  let progressTimer;
  let clearTimer;
  function clearProgress() {
    clearTimeout(progressTimer);
    clearTimeout(clearTimer);
    navigationProgress.hidden = true;
  }
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
    const destination = new URL(link.href, location.href);
    if (destination.origin !== location.origin || destination.pathname === location.pathname || !['/', '/contact/'].includes(destination.pathname)) return;
    clearProgress();
    progressTimer = setTimeout(() => { navigationProgress.hidden = false; }, 250);
    clearTimer = setTimeout(clearProgress, 12000);
  });
  window.addEventListener('pageshow', clearProgress);
  window.addEventListener('pagehide', clearProgress);
}
