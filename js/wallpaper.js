/* The wallpapers the visitor can choose from, in the start menu or the tray. js/wallpaper-painter.js draws
   them: in a worker if possible, otherwise here on the page. */
(() => {
  const RESIZE_DELAY_MS = 150;
  const MAX_PIXEL_RATIO = 2;

  // the first one is the default; "edge" shows behind the page when it is scrolled past its end
  const WALLPAPERS = [
    { id: 'dandelion', name: 'Dandelion', edge: '#ffffff', tone: 'light' },
    { id: 'bubbles', name: 'Bubbles', edge: '#04203f' },
    { id: 'ember', name: 'Ember', edge: '#2a140a' },
    { id: 'violet', name: 'Violet', edge: '#1a0d2e' },
    { id: 'meadow', name: 'Meadow', edge: '#12350c' },
    { id: 'orbit', name: 'Orbit', edge: '#01030a' },
    { id: 'lake', name: 'Summer night', edge: '#141a44' },
    { id: 'snow', name: 'Snowfall', edge: '#111214' },
    { id: 'rain', name: 'Rain', edge: '#000000' },
  ];

  const canvas = document.getElementById('space');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = WALLPAPERS[0];
  let show = () => {}; // until the painter is ready

  const view = () => ({
    id: current.id,
    size: {
      width: innerWidth,
      height: innerHeight,
      ratio: Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO),
    },
  });

  function paintOnPage() {
    const painter = createWallpaperPainter(canvas, { still });
    show = () => painter.show(view());
    show();
  }

  function paintInWorker(worker) {
    const offscreen = canvas.transferControlToOffscreen();
    worker.postMessage({ canvas: offscreen, still, view: view() }, [offscreen]);
    show = () => worker.postMessage({ view: view() });
  }

  function startPainting() {
    if (!canvas.transferControlToOffscreen) return paintOnPage();
    let worker;
    try {
      worker = new Worker('js/wallpaper-worker.js');
    } catch {
      return paintOnPage(); // a page opened straight from the disk may not start workers
    }
    worker.addEventListener('error', paintOnPage);
    worker.addEventListener(
      'message',
      ({ data }) => {
        worker.removeEventListener('error', paintOnPage); // the canvas can be handed over only once
        if (data.canDraw) paintInWorker(worker);
        else paintOnPage();
      },
      { once: true }
    );
  }

  const setting = desktopSettings.createSetting({
    key: 'wallpaper',
    options: WALLPAPERS,
    headingId: 'wallpaper-menu',
    buttonId: 'next-wallpaper',
    label: 'Wallpaper',
    apply: wallpaper => {
      current = wallpaper;
      document.documentElement.style.setProperty('--desk', wallpaper.edge);
      // on a light wallpaper the names of the desktop icons are dark
      document.documentElement.dataset.wallpaperTone = wallpaper.tone || 'dark';
      document.querySelector('meta[name="theme-color"]').content = wallpaper.edge;
      show();
    },
  });

  let resizeTimer;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => show(), RESIZE_DELAY_MS);
  });

  setting.connect();
  startPainting();
})();
