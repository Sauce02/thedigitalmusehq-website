/* Runs before the page is drawn, so the right colours and currency show from the start. Nothing leaves the browser. */
{
  const root = document.documentElement,
    get = (k) => {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    };
  const theme = get('muse_theme'),
    cur = get('muse_currency');
  if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
  // Naira for a device set to Nigerian time, dollars for everyone else, until they choose.
  root.dataset.cur = ['NGN', 'USD'].includes(cur)
    ? cur
    : Intl.DateTimeFormat().resolvedOptions().timeZone === 'Africa/Lagos'
      ? 'NGN'
      : 'USD';
}
