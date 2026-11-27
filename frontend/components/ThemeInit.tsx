import Script from 'next/script';

const initScript = `
(function () {
  try {
    var mode = localStorage.getItem('ar_theme') || 'light';
    var dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var root = document.documentElement;
    root.classList.toggle('dark', dark);
    root.dataset.theme = dark ? 'dark' : 'light';
    root.style.colorScheme = dark ? 'dark' : 'light';

    var locale = localStorage.getItem('ar_locale') || 'fr';
    if (locale !== 'fr' && locale !== 'en' && locale !== 'ar') locale = 'fr';
    root.lang = locale;
    root.dir = locale === 'ar' ? 'rtl' : 'ltr';

    var density = 'comfortable';
    var guestPrefs = localStorage.getItem('ar_guest_prefs');
    if (guestPrefs) {
      try {
        var parsed = JSON.parse(guestPrefs);
        if (parsed.density === 'compact') density = 'compact';
      } catch (e) {}
    }
    document.body && (document.body.dataset.density = density);
  } catch (e) {}
})();
`;

export default function ThemeInit() {
  return (
    <Script
      id="app-preferences-init"
      strategy="beforeInteractive"
      dangerouslySetInnerHTML={{ __html: initScript }}
    />
  );
}
