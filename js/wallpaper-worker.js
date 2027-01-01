/* Draws the wallpaper away from the page, so the penguin and the windows move smoothly meanwhile */
importScripts('wallpaper-painter.js');

let painter;
addEventListener('message', ({ data }) => {
  if (data.canvas) painter = createWallpaperPainter(data.canvas, { still: data.still });
  painter.show(data.view);
});

// the page hands over its canvas only after this, as it cannot get it back
const canDraw = typeof requestAnimationFrame === 'function' && typeof OffscreenCanvas === 'function';
postMessage({ canDraw });
