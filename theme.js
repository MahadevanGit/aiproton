(() => {
  const key = 'aiproton-theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = 'light';
  try {
    const saved = localStorage.getItem(key);
    if (['light', 'dark', 'auto'].includes(saved)) preference = saved;
  } catch (_) { /* Continue with the light default if storage is unavailable. */ }
  const apply = () => {
    const effective = preference === 'auto' ? (system.matches ? 'dark' : 'light') : preference;
    document.documentElement.dataset.theme = effective;
    document.documentElement.style.colorScheme = effective;
    document.querySelectorAll('input[name="theme"]').forEach((input) => {
      input.checked = input.value === preference;
    });
  };
  apply();
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.querySelectorAll('input[name="theme"]').forEach((input) => {
      input.addEventListener('change', () => {
        preference = input.value;
        try { localStorage.setItem(key, preference); } catch (_) { /* The selection still works for this page. */ }
        apply();
      });
    });
  });
  const onSystemChange = () => { if (preference === 'auto') apply(); };
  if (system.addEventListener) system.addEventListener('change', onSystemChange);
  else if (system.addListener) system.addListener(onSystemChange);
})();
