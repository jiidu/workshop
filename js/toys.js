/* The base of every toy: it lies on a surface, and can be picked up, thrown and dropped.
   What the penguin does with a toy is in the file of that toy, as toy.play:
     start({ surface, lx, dir })  the penguin has come to the toy
     frame(k)                     one step; returns the pose of the penguin, with done: true at the end
     poke()                       the penguin or the toy was clicked during the play
     stop(vx, vy)                 the play was interrupted */
const TOY_PIXEL = 3; // the same size of pixels as in the penguin

function pixelCanvas(columns, rows) {
  const canvas = document.createElement('canvas');
  canvas.width = columns;
  canvas.height = rows;
  canvas.style.width = `${columns * TOY_PIXEL}px`;
  canvas.style.height = `${rows * TOY_PIXEL}px`;
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}
function drawSprite(pen, sprite, colors, left = 0, top = 0) {
  sprite.forEach((row, y) =>
    [...row].forEach((color, x) => {
      if (color === '.') return;
      pen.fillStyle = colors[color];
      pen.fillRect(Math.round(left) + x, Math.round(top) + y, 1, 1);
    })
  );
}
const randomBetween = (a, b) => a + Math.random() * (b - a);
const randomOf = list => list[Math.floor(Math.random() * list.length)];
const clampTo = (value, low, high) => Math.max(low, Math.min(high, value));

function createToy(surfaces, { name, sprite, colors, bounce = 0, friction = 0.2, rolls = false }) {
  const SLOWEST_BOUNCE = 1.5;
  const CLICK_DISTANCE = 5;
  const HELD_STILL = 80; // milliseconds without a move before the release, so it is a drop and not a throw
  const canvas = pixelCanvas(sprite[0].length, sprite.length);
  const width = sprite[0].length * TOY_PIXEL;
  const height = sprite.length * TOY_PIXEL;
  canvas.className = 'toy';
  canvas.title = name;
  drawSprite(canvas.getContext('2d'), sprite, colors);

  // state: rest (on a surface), air (thrown or falling), flight (aimed at a surface), held, used (the play moves it)
  const toy = {
    canvas,
    width,
    height,
    state: 'rest',
    surface: 'floor',
    lx: 0, // from the left edge of the surface
    x: 0, // the middle of the bottom edge on the screen
    y: 0,
    vx: 0,
    vy: 0,
    turn: 0,
    thrown: false, // by the user
    play: null,
    onClick() {},
    onDrop() {},
    onRest() {},
    // where the penguin stands to use the toy
    approach: () => ({ lx: toy.lx, dir: 0 }),
    throwAt,
    flyTo,
    rest,
    frame,
    render,
  };
  let flight = null;
  let grab = null;

  function throwAt(vx, vy) {
    Object.assign(toy, { state: 'air', surface: null, vx, vy });
  }
  function flyTo(surface, lx) {
    const r = surfaces.rectOf(surface);
    const path = surfaces.aim(toy.x, toy.y, r.left + lx, r.top, 50);
    throwAt(path.vx, path.vy);
    toy.state = 'flight';
    flight = { surface, lx, left: path.time };
  }
  function rest(surface, lx, vx = 0) {
    Object.assign(toy, { state: 'rest', surface, lx, vx, vy: 0 });
    if (!rolls) toy.turn = 0;
    toy.onRest();
    toy.thrown = false;
  }

  function lie(k) {
    if (surfaces.isGone(toy.surface)) return throwAt(0, 0);
    const r = surfaces.rectOf(toy.surface);
    toy.lx += toy.vx * k;
    toy.vx = Math.abs(toy.vx) < 0.05 ? 0 : toy.vx * Math.max(0, 1 - friction * k);
    if (toy.surface === 'floor') {
      const inside = clampTo(toy.lx, width / 2, r.width - width / 2);
      if (inside !== toy.lx) toy.vx = -toy.vx;
      toy.lx = inside;
    }
    toy.x = r.left + toy.lx;
    toy.y = r.top;
    if (toy.lx < 0 || toy.lx > r.width) throwAt(toy.vx, 0);
  }
  function fly(k) {
    const before = toy.y;
    toy.vy += surfaces.GRAVITY * k;
    toy.x += toy.vx * k;
    toy.y += toy.vy * k;
    const inside = clampTo(toy.x, width / 2, innerWidth - width / 2);
    if (inside !== toy.x) toy.vx = -toy.vx;
    toy.x = inside;
    if (toy.state === 'flight') {
      flight.left -= k;
      if (flight.left <= 0) rest(flight.surface, flight.lx);
      return;
    }
    const hit = toy.vy > 0 && surfaces.between(toy.x, before, toy.y);
    if (!hit) return;
    const r = surfaces.rectOf(hit);
    toy.y = r.top;
    if (toy.vy * bounce > SLOWEST_BOUNCE) {
      toy.vy *= -bounce;
      toy.vx *= 0.85;
    } else rest(hit, toy.x - r.left, rolls ? toy.vx : 0);
  }
  function frame(k) {
    const before = toy.x;
    if (toy.state === 'rest') lie(k);
    else if (toy.state === 'air' || toy.state === 'flight') fly(k);
    if (toy.state === 'used') return;
    if (rolls && toy.state !== 'held') toy.turn += (toy.x - before) / (width / 2);
    render(`rotate(${toy.turn.toFixed(3)}rad)`);
  }
  let shown = '';
  function render(extra = '') {
    const left = Math.round(toy.x - width / 2);
    const top = Math.round(toy.y - height);
    const transform = `translate(${left}px, ${top}px) ${extra}`;
    if (transform !== shown) canvas.style.transform = shown = transform;
  }

  /* A click calls the penguin, a drag moves the toy */
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    grab = { id: e.pointerId, fromX: e.clientX, fromY: e.clientY, x: e.clientX, y: e.clientY, vx: 0, vy: 0 };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!grab || e.pointerId !== grab.id) return;
    if (!grab.moved && Math.hypot(e.clientX - grab.fromX, e.clientY - grab.fromY) < CLICK_DISTANCE) return;
    if (toy.state === 'used') return; // the penguin has it
    grab.moved = true;
    toy.state = 'held';
    grab.vx = grab.vx * 0.5 + (e.clientX - grab.x) * 0.5;
    grab.vy = grab.vy * 0.5 + (e.clientY - grab.y) * 0.5;
    toy.x = clampTo(toy.x + e.clientX - grab.x, width / 2, innerWidth - width / 2);
    toy.y = clampTo(toy.y + e.clientY - grab.y, height, surfaces.rectOf('floor').top);
    grab.x = e.clientX;
    grab.y = e.clientY;
    grab.movedAt = e.timeStamp;
  });
  const release = e => {
    if (!grab || e.pointerId !== grab.id) return;
    const { moved, vx, vy, movedAt } = grab;
    grab = null;
    if (!moved) return toy.onClick();
    if (toy.state !== 'held') return;
    toy.thrown = true;
    const speed = e.timeStamp - movedAt > HELD_STILL ? 0 : 0.6;
    throwAt(clampTo(vx * speed, -12, 12), clampTo(vy * speed, -14, 8));
    toy.onDrop();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  document.body.append(canvas);
  return toy;
}

/* Puts the toys in random places, apart from each other and not in front of a button or a link */
function scatterToys(toys, surfaces) {
  const APART = 170;
  const ON_FLOOR = 0.6; // the share of toys on the floor; the others are on the windows
  const TRIES = 60;
  const MARGIN = 50; // the windows may still grow a little when the fonts arrive
  const buttons = [...document.querySelectorAll('#wins a, #wins button')]
    .filter(el => el.getClientRects().length)
    .map(el => el.getBoundingClientRect());
  const taken = [];
  toys.forEach(toy => {
    for (let i = 0; i < TRIES; i++) {
      const windows = surfaces.windows();
      const surface = windows.length && Math.random() > ON_FLOOR ? randomOf(windows) : 'floor';
      const r = surfaces.rectOf(surface);
      const lx = randomBetween(toy.width / 2 + 8, r.width - toy.width / 2 - 8);
      const x = r.left + lx;
      const free = taken.every(other => Math.hypot(other.x - x, other.y - r.top) > APART);
      const covers = buttons.some(
        b =>
          x + toy.width / 2 > b.left &&
          x - toy.width / 2 < b.right &&
          r.top > b.top &&
          r.top - toy.height < b.bottom + MARGIN
      );
      // the last try is used in any case, on a screen with very little room
      if ((free && !covers) || i === TRIES - 1) {
        taken.push({ x, y: r.top });
        toy.rest(surface, lx);
        break;
      }
    }
  });
}
