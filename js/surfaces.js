/* What the penguin and its toys can stand on: the tops of the windows, and the floor of the desktop */
function createSurfaces() {
  const GRAVITY = 0.45; // pixels per frame squared, at 60 frames per second
  const desk = document.querySelector('.desk');

  const isGone = surface => surface !== 'floor' && !surface.getClientRects().length;
  const windows = () => [...document.querySelectorAll('#wins .win')].filter(w => !isGone(w));
  function rectOf(surface) {
    if (surface !== 'floor') return surface.getBoundingClientRect();
    const top = desk.getBoundingClientRect().bottom;
    return { left: 0, right: innerWidth, top, bottom: innerHeight, width: innerWidth };
  }

  /* Is the flight free of windows? Only the feet count: everything is drawn in front of the windows. */
  function arcClear(x, y, time, vx, vy) {
    const rects = windows().map(w => w.getBoundingClientRect());
    for (let i = 1; i < 12; i++) {
      const t = (time * i) / 12;
      const atX = x + vx * t;
      const atY = y + vy * t + 0.5 * GRAVITY * t * t;
      if (atY < 8) return false;
      if (rects.some(r => atX > r.left + 4 && atX < r.right - 4 && atY > r.top + 4 && atY < r.bottom - 4)) {
        return false;
      }
    }
    return true;
  }

  /* The speed for a flight that peaks the given height above the higher end */
  function aim(x, y, toX, toY, height) {
    const peak = Math.min(y, toY) - height;
    const time = Math.sqrt((2 * (y - peak)) / GRAVITY) + Math.sqrt((2 * (toY - peak)) / GRAVITY);
    return { time, vx: (toX - x) / time, vy: (toY - y) / time - 0.5 * GRAVITY * time };
  }

  /* The surface that something falling from one height to another passes, if any */
  function between(x, fromY, toY) {
    const hit = windows().find(w => {
      const r = w.getBoundingClientRect();
      return fromY <= r.top && toY >= r.top && x > r.left + 6 && x < r.right - 6;
    });
    return hit || (toY >= rectOf('floor').top ? 'floor' : null);
  }

  return { GRAVITY, isGone, windows, rectOf, arcClear, aim, between };
}
