/* The skateboard: the penguin pushes along the floor, jumps onto the windows with a trick
   and grinds or slides along their top edges */
function createSkateboard(surfaces) {
  const DECK = 15; // height of the deck from the ground
  const BODY_MIDDLE = 30; // height of the middle of the penguin from its feet
  const EDGE = 14; // how near the end of a window the wheels can go
  const SCREEN_EDGE = 34;
  const FASTEST = 6;
  const GRIND_SPEED = 3.6;
  const TOPMOST = 80; // the wheels stay under this, so the penguin stays on the screen
  const BIG_AIR = 48; // frames; long enough for the big tricks
  const TURN = Math.PI * 2;
  /* flips are rounds around the length of the board, spins are rounds seen from above, and somersault turns both */
  const TRICKS = {
    ollie: {},
    kickflip: { flips: 1 },
    heelflip: { flips: -1 },
    shoveIt: { spins: 0.5 },
    treFlip: { flips: 1, spins: 1 },
    doubleKickflip: { flips: 2 },
    backflip: { somersault: -1 },
    frontflip: { somersault: 1 },
  };
  const SMALL_TRICKS = ['ollie', 'kickflip', 'kickflip', 'heelflip', 'shoveIt', 'treFlip'];
  const BIG_TRICKS = ['treFlip', 'doubleKickflip', 'backflip', 'backflip', 'frontflip'];
  /* pitch lifts the nose, and across is how much the board has turned across the edge */
  const GRINDS = {
    fiftyFifty: { pitch: 0, across: 0 },
    fiveO: { pitch: -0.3, across: 0 },
    noseGrind: { pitch: 0.3, across: 0 },
    boardSlide: { pitch: 0, across: 0.2 },
  };

  const toy = createToy(surfaces, {
    name: 'Skateboard',
    startsAt: 42,
    bounce: 0.25,
    colors: { d: '#d9502e', n: '#f2a03a', u: '#7c2a17', t: '#8b929b', w: '#f4efe2', g: '#3a3d45' },
    sprite: [
      'nd................dn',
      '.nddddddddddddddddn.',
      '..uuuuuuuuuuuuuuuu..',
      '....tt........tt....',
      '...wgw........wgw...',
      '...www........www...',
    ],
  });
  let ride = null;

  const ground = () => surfaces.rectOf(ride.surface);

  /* The next jump in the direction of travel: where to take off and where to land */
  function chooseJump() {
    const from = ground();
    const x = from.left + ride.lx;
    const { dir } = ride;
    const choices = [];
    const consider = (surface, takeOff, landing) => {
      const ahead = (takeOff - x) * dir;
      if (ahead < 0 || takeOff < 24 || takeOff > innerWidth - 24) return;
      if ((landing - takeOff) * dir < 8 || landing < SCREEN_EDGE || landing > innerWidth - SCREEN_EDGE)
        return;
      const path = pathTo(surface, takeOff, landing);
      if (path) choices.push({ surface, takeOff, landing });
    };
    surfaces.windows().forEach(w => {
      if (w === ride.surface) return;
      const r = w.getBoundingClientRect();
      if (r.width < 80) return;
      if (ride.surface === 'floor') {
        const edge = dir > 0 ? r.left : r.right;
        consider(w, edge - 40 * dir, edge + 30 * dir);
        consider(w, edge - 85 * dir, edge + EDGE * dir); // a high window needs a steeper landing
      } else {
        const takeOff = dir > 0 ? from.right - EDGE : from.left + EDGE;
        const landing = clampTo(takeOff + 30 * dir, r.left + 24, r.right - 24);
        if (Math.abs(landing - takeOff) < 420) consider(w, takeOff, landing);
      }
    });
    // down to the floor only now and then, when there is a window to go to
    if (ride.surface !== 'floor' && (!choices.length || Math.random() < 0.25)) {
      const takeOff = dir > 0 ? from.right - EDGE : from.left + EDGE;
      consider('floor', takeOff, takeOff + dir * randomBetween(60, 180));
      consider('floor', takeOff, takeOff + dir * 45);
    }
    const fresh = choices.filter(c => c.surface !== ride.previous);
    ride.next = choices.length ? randomOf(fresh.length ? fresh : choices) : null;
  }
  function pathTo(surface, x, landing) {
    const y = ground().top;
    const toY = surfaces.rectOf(surface).top;
    const room = Math.min(y, toY) - TOPMOST;
    for (const height of [50, 85, 130, 25]) {
      // the lowest jump is always allowed, for windows near the top
      if (height > room && height !== 25) continue;
      const path = surfaces.aim(x, y, landing, toY, height);
      if (Math.abs(path.vx) < 12 && surfaces.arcClear(x, y, path.time, path.vx, path.vy)) return path;
    }
    return null;
  }

  function takeOff(path, surface) {
    const { left, top } = ground();
    const trick = TRICKS[randomOf(path.time > BIG_AIR ? BIG_TRICKS : SMALL_TRICKS)];
    ride.air = { ...path, n: 0, surface, trick };
    ride.x = left + ride.lx;
    ride.y = top;
    ride.previous = ride.surface;
    ride.turns = 0;
  }
  /* A trick on the spot; needs room for the landing */
  function flatTrick() {
    const r = ground();
    const x = r.left + ride.lx;
    const path = surfaces.aim(x, r.top, x, r.top, 52);
    path.vx = ride.dir * ride.speed;
    const landing = ride.lx + path.vx * path.time;
    const room = ride.surface === 'floor' ? SCREEN_EDGE : EDGE;
    if (landing < room || landing > r.width - room) return false;
    if (ride.next && (ride.next.takeOff - r.left - landing) * ride.dir < 0) return false;
    const { previous } = ride;
    takeOff(path, ride.surface);
    ride.previous = previous;
    return true;
  }
  function touchDown(surface) {
    const r = surfaces.rectOf(surface);
    ride.surface = surface;
    ride.lx = clampTo(ride.x - r.left, EDGE, r.width - EDGE);
    ride.speed = clampTo(Math.abs(ride.air.vx), 2.5, FASTEST);
    ride.air = null;
    ride.untilTrick = randomBetween(50, 130);
    ride.grind = surface === 'floor' ? null : randomOf(Object.values(GRINDS));
    chooseJump();
  }
  function turnBack() {
    ride.dir = -ride.dir;
    ride.speed = 2.5;
    ride.turns++;
    chooseJump();
    // no way on from here in either direction: just drop off the edge
    if (!ride.next && ride.turns > 2 && ride.surface !== 'floor') {
      takeOff({ vx: -ride.dir * 3, vy: -5, time: Infinity }, null);
    }
  }

  function roll(k) {
    const r = ground();
    const onFloor = ride.surface === 'floor';
    if (onFloor) {
      ride.speed *= 1 - 0.006 * k;
      if (ride.push > 0) {
        ride.push -= k;
        ride.speed = Math.min(FASTEST, ride.speed + 0.11 * k);
      } else if (ride.speed < 3.4) ride.push = 26;
    } else {
      ride.push = 0;
      ride.speed += (GRIND_SPEED - ride.speed) * 0.05 * k;
      ride.untilSpark -= k;
      if (ride.untilSpark <= 0) {
        ride.untilSpark = 4;
        spark(r.left + ride.lx - ride.dir * 18, r.top);
      }
    }
    ride.lx += ride.dir * ride.speed * k;
    ride.untilTrick -= k;
    const room = onFloor ? SCREEN_EDGE : EDGE;
    const atEnd = ride.dir > 0 ? ride.lx >= r.width - room : ride.lx <= room;
    const x = r.left + ride.lx;
    if (ride.next && (x - ride.next.takeOff) * ride.dir >= 0) {
      // the windows may have moved since the jump was chosen
      const { surface, landing } = ride.next;
      const path = !surfaces.isGone(surface) && pathTo(surface, x, landing);
      if (path) return takeOff(path, surface);
      chooseJump();
    }
    if (atEnd) {
      ride.lx = clampTo(ride.lx, Math.min(room, r.width / 2), Math.max(r.width - room, r.width / 2));
      turnBack();
    } else if (onFloor && ride.untilTrick <= 0) {
      ride.untilTrick = flatTrick() ? 0 : 20;
    }
  }
  function soar(k) {
    const { air } = ride;
    const before = ride.y;
    air.n += k;
    air.vy += surfaces.GRAVITY * k;
    ride.x += air.vx * k;
    ride.y += air.vy * k;
    const inside = clampTo(ride.x, 24, innerWidth - 24);
    if (inside !== ride.x) {
      ride.x = inside;
      air.vx = -air.vx;
      ride.dir = -ride.dir;
    }
    if (air.surface && surfaces.isGone(air.surface)) Object.assign(air, { surface: null, time: Infinity });
    if (air.surface) {
      if (air.n >= air.time) touchDown(air.surface);
      return;
    }
    const hit = air.vy > 0 && surfaces.between(ride.x, before, ride.y);
    if (hit) touchDown(hit);
  }

  function spark(x, y) {
    const dot = document.createElement('i');
    dot.className = 'spark';
    dot.setAttribute('aria-hidden', 'true');
    dot.style.left = `${Math.round(x)}px`;
    dot.style.top = `${Math.round(y - 4)}px`;
    dot.style.setProperty('--dx', `${Math.round(-ride.dir * randomBetween(8, 30))}px`);
    dot.style.setProperty('--dy', `${Math.round(randomBetween(-16, 4))}px`);
    dot.addEventListener('animationend', () => dot.remove());
    document.body.append(dot);
  }

  /* The pose of the penguin and the board at this moment */
  function pose() {
    const look = { angle: 0, arms: false, step: 0, gap: 0, pitch: 0, flip: 0, spin: 0, across: 0 };
    const { air, grind, dir } = ride;
    if (air) {
      const part = air.time === Infinity ? 0 : clampTo(air.n / air.time, 0, 1);
      // the turning starts after the pop and is over before the landing
      const turned = clampTo((part - 0.12) / 0.7, 0, 1);
      const { flips = 0, spins = 0, somersault = 0 } = air.trick;
      look.arms = true;
      look.pitch = -dir * 0.5 * Math.sin(Math.min(1, part * 2.5) * Math.PI);
      look.gap = Math.sin(part * Math.PI) * (flips || spins ? 16 : 2);
      look.flip = turned * flips * TURN;
      look.spin = turned * spins * TURN;
      look.angle = dir * somersault * TURN * turned;
    } else if (grind) {
      look.arms = true;
      look.pitch = dir * grind.pitch;
      look.across = grind.across;
      look.angle = Math.sin(ride.time / 6) * 0.06 - dir * 0.05;
    } else {
      look.angle = dir * 0.05;
      if (ride.push > 0) look.step = ride.push % 13 > 6 ? 1 : 0;
    }
    return look;
  }
  function renderBoard(look) {
    // a board seen from its end or from above its edge is never thinner than this
    const thin = value => (Math.abs(value) < 0.12 ? 0.12 : value);
    const length = look.across || thin(Math.cos(look.spin));
    const middle = BODY_MIDDLE + look.gap + DECK / 2;
    const somersault = ride.air && ride.air.trick.somersault ? look.angle : 0;
    toy.render(
      `translateY(${-middle}px) rotate(${somersault.toFixed(3)}rad) translateY(${middle}px) ` +
        `rotate(${look.pitch.toFixed(3)}rad) scale(${length.toFixed(3)}, ${thin(Math.cos(look.flip)).toFixed(3)})`
    );
  }

  toy.play = {
    start({ surface, lx, dir }) {
      toy.state = 'used';
      ride = { surface, lx, dir, speed: 2, push: 26, turns: 0, time: 0, previous: null, air: null };
      ride.untilTrick = 70;
      ride.untilSpark = 0;
      ride.left = randomBetween(60, 90) * 60; // frames
      ride.grind = surface === 'floor' ? null : GRINDS.fiftyFifty;
      chooseJump();
    },
    frame(k) {
      ride.time += k;
      ride.left -= k;
      if (!ride.air && surfaces.isGone(ride.surface)) {
        ride.air = { vx: 0, vy: 0, n: 0, time: Infinity, surface: null, trick: TRICKS.ollie };
      } else if (ride.air) soar(k);
      else roll(k);
      if (!ride.air && !surfaces.isGone(ride.surface)) {
        const r = ground();
        ride.x = r.left + ride.lx;
        ride.y = r.top;
      }
      const look = pose();
      toy.x = ride.x;
      toy.y = ride.y;
      renderBoard(look);
      const done = ride.left <= 0 && !ride.air;
      if (done) toy.rest(ride.surface, ride.lx);
      return {
        x: ride.x,
        y: done ? ride.y : ride.y - DECK - look.gap,
        dir: ride.dir,
        angle: look.angle,
        arms: look.arms,
        step: look.step,
        surface: ride.surface,
        lx: ride.lx,
        done,
      };
    },
    poke() {
      ride.left = Math.max(ride.left, 20 * 60);
      if (!ride.air) flatTrick();
    },
    stop(vx, vy) {
      toy.throwAt(vx, vy);
    },
  };
  return toy;
}
