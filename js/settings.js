/* What the visitor has chosen for the desktop: remembering it, the lists in the start menu, the
   style of the desktop, and the light or dark theme. A choice covers every folder.
   Loaded before the page is drawn, so a light page does not flash dark first. */
const desktopSettings = (() => {
  // the name of the earlier games and software pages on this address, so their visitors keep their choices
  const STORAGE_PREFIX = 'jiidusoft-';

  /* The browser may block the storage; then a choice lasts until the page is closed */
  function load(key) {
    try {
      return localStorage.getItem(STORAGE_PREFIX + key);
    } catch {
      return null;
    }
  }

  function save(key, value) {
    try {
      localStorage.setItem(STORAGE_PREFIX + key, value);
    } catch {
      // nothing to do, see load
    }
  }

  /* Lists the options under a heading of the start menu */
  function addToMenu(headingId, options, choose) {
    const rows = options.map(option => {
      const row = document.createElement('li');
      const item = document.createElement('button');
      row.setAttribute('role', 'presentation');
      item.type = 'button';
      item.dataset.option = option.id;
      item.setAttribute('role', 'menuitemradio');
      item.textContent = option.name;
      // the menu stays open, so the options can be tried one after another
      item.addEventListener('click', () => choose(option));
      row.append(item);
      return row;
    });
    document.getElementById(headingId).after(...rows);
  }

  /* One setting: a list in the start menu and a button that switches to the next option.
     apply(option) makes it visible; the first option is the default. */
  function createSetting({ key, options, headingId, buttonId, label, apply }) {
    let current;

    function use(option) {
      current = option;
      apply(option);
      const heading = document.getElementById(headingId);
      if (!heading) return; // the page is still loading
      heading.parentElement.querySelectorAll('[data-option]').forEach(item => {
        if (options.some(({ id }) => id === item.dataset.option)) {
          item.setAttribute('aria-checked', String(item.dataset.option === option.id));
        }
      });
      document.getElementById(buttonId).title = `${label}: ${option.name}`;
    }

    function choose(option) {
      use(option);
      save(key, option.id);
    }

    function useSaved() {
      use(options.find(option => option.id === load(key)) || options[0]);
    }

    function connect() {
      addToMenu(headingId, options, choose);
      document.getElementById(buttonId).addEventListener('click', () => {
        choose(options[(options.indexOf(current) + 1) % options.length]);
      });
      useSaved();
    }

    // coming back with the browser's back button: the choice may have changed in another tab
    addEventListener('pageshow', event => {
      if (event.persisted) useSaved();
    });
    return { useSaved, connect };
  }

  const desktop = createSetting({
    key: 'desktop',
    options: [
      { id: 'cosmic', name: 'COSMIC' },
      { id: 'gnome', name: 'GNOME' },
      { id: 'kde', name: 'KDE Plasma' },
      { id: 'retro', name: 'Retro' },
    ],
    headingId: 'desktop-menu',
    buttonId: 'next-desktop',
    label: 'Desktop',
    apply: option => {
      document.documentElement.dataset.desktop = option.id;
      dispatchEvent(new Event('desktopchange')); // the sizes change, see js/desktop.js
    },
  });
  const theme = createSetting({
    key: 'theme',
    options: [
      { id: 'light', name: 'Light' },
      { id: 'dark', name: 'Dark' },
    ],
    headingId: 'theme-menu',
    buttonId: 'next-theme',
    label: 'Theme',
    apply: option => {
      document.documentElement.dataset.theme = option.id;
    },
  });
  [desktop, theme].forEach(setting => {
    setting.useSaved();
    addEventListener('DOMContentLoaded', setting.connect);
  });

  return { createSetting };
})();
