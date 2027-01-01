/* Mascot: a penguin with round golden glasses, sitting on the README window. It blinks and waves now and then,
   sways when its window is dragged (shake hard and it falls off), and every so often
   waddles off along the window tops, hopping between them where there is a sensible route,
   and comes home again. On arrival it waves hello and sets off right away;
   out and about it dances, looks around, naps, hops, slides on its belly and waves at the pointer. Pick it up and drop it anywhere: it stays where it lands.
   It also has toys: a click on one sends the penguin to play with it, and so does dropping one beside the other. */
(() => {
  const cv = document.getElementById('penguin'),
    x = cv.getContext('2d');
  const home = document.getElementById('w-readme');
  const COLORS = { k: '#23232e', h: '#3d3d4e', w: '#f2f2ea', o: '#f0a020', e: '#08080b' };
  const BODY = [
    '.....kkkkkk.....',
    '....khhkkkkk....',
    '...kkkkkkkkkk...',
    '...kkwwkkwwkk...',
    '...kkwekkewkk...',
    '...kkkooookkk...',
    '...kkwooowwkk...',
    '...kkwwwwwwkk...',
    '..kkwwwwwwwwkk..',
    '.kkkwwwwwwwwkkk.',
    '.kkwwwwwwwwwwkkk',
    'kkkwwwwwwwwwwkkk',
    'kkkwwwwwwwwwwkk.',
    'kk.wwwwwwwwww...',
    '...kwwwwwwwwk...',
    '..ooowwwwwwooo..',
    '.ooooo.kk.ooooo.',
  ];
  const PIXEL = 3; // the canvas has 3 x 3 dots for each pixel of the body, so the glasses can be thin and round
  const HEAD_TOP = 3; // rows above the head, for the raised flippers
  const GLASSES = { rim: '#e8b923', shine: '#fff3a8', y: 21, lenses: [18, 30], radius: 5.2, thickness: 1.25 };
  const BRIDGE_AND_ARMS = [10, 11, 12, 23, 24, 35, 36, 37]; // dots from left to right
  const set = (rows, X, y, c) => {
    rows[y] = rows[y].slice(0, X) + c + rows[y].slice(X + 1);
  };
  const put = (rows, ox, oy) =>
    rows.forEach((row, y) =>
      [...row].forEach((c, X) => {
        if (c !== '.') {
          x.fillStyle = COLORS[c];
          x.fillRect((ox + X) * PIXEL, (oy + y) * PIXEL, PIXEL, PIXEL);
        }
      })
    );
  const raise = (body, side) => {
    // lift a flipper: clear it at the side, raise it by the head (side 0 = left, 1 = right)
    const m = X => (side ? 15 - X : X);
    [11, 12, 13].forEach(y => {
      set(body, m(0), y, '.');
      set(body, m(1), y, '.');
    });
    set(body, m(2), 13, 'k');
    return m;
  };
  function drawLens(middle) {
    const reach = Math.ceil(GLASSES.radius);
    for (let dy = -reach; dy < reach; dy++) {
      for (let dx = -reach; dx < reach; dx++) {
        const distance = Math.hypot(dx + 0.5, dy + 0.5);
        if (distance > GLASSES.radius || distance <= GLASSES.radius - GLASSES.thickness) continue;
        // the light comes from the top left
        x.fillStyle = dx + dy < -reach + 1 ? GLASSES.shine : GLASSES.rim;
        x.fillRect(middle + dx, GLASSES.y + dy, 1, 1);
      }
    }
  }
  function drawGlasses() {
    GLASSES.lenses.forEach(drawLens);
    x.fillStyle = GLASSES.rim;
    BRIDGE_AND_ARMS.forEach(dot => x.fillRect(dot, GLASSES.y - 1, 1, 1));
  }
  let blink = false,
    wave = 0,
    step = 0,
    air = false;
  function draw() {
    const body = BODY.slice();
    if (blink) {
      body[3] = '...kkkkkkkkkk...';
      body[4] = '...kkwwkkwwkk...';
    }
    if (air) {
      // both flippers up, feet together
      [0, 1].forEach(s => {
        const m = raise(body, s);
        [
          [1, 8],
          [0, 7],
          [1, 7],
          [0, 6],
        ].forEach(([X, y]) => set(body, m(X), y, 'k'));
      });
      body[16] = '...oooo..oooo...';
    } else if (wave) {
      const m = raise(body, 0);
      (wave === 1
        ? [
            [1, 8],
            [0, 7],
            [1, 7],
            [0, 6],
          ]
        : [
            [1, 8],
            [0, 8],
            [1, 9],
            [0, 7],
          ]
      ).forEach(([X, y]) => set(body, m(X), y, 'k'));
    }
    // waddle: one foot up at a time
    if (!air && step === 1) body[16] = '.ooooo.kk.......';
    if (!air && step === 2) body[16] = '.......kk.ooooo.';
    x.clearRect(0, 0, cv.width, cv.height);
    put(body, 0, HEAD_TOP);
    drawGlasses();
  }
  draw();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const later = (ms, f) => setTimeout(f, ms);
  (function blinks() {
    later(2500 + Math.random() * 4000, () => {
      blink = true;
      draw();
      later(140, () => {
        blink = flopT > 0 || (act && act.kind === 'nap');
        draw();
        blinks();
      });
    });
  })();
  function waveOnce(done) {
    let n = 0;
    const flap = setInterval(() => {
      wave = ++n > 6 ? 0 : (n % 2) + 1;
      draw();
      if (!wave) {
        clearInterval(flap);
        if (done) done();
      }
    }, 180);
  }
  function waves() {
    later(9000 + Math.random() * 9000, () => {
      if (mode === 'walk' || mode === 'play' || air) return waves();
      waveOnce(waves);
    });
  }

  /* ---- movement ---- */
  const small = matchMedia('(max-width: 899px), (max-height: 680px)');
  const surfaces = createSurfaces();
  const { windows: wins, rectOf, arcClear, isGone } = surfaces;
  // the ball is the smallest one and rolls around, so it comes last, in front of the others
  const toys = [createFishingRod(surfaces), createSkateboard(surfaces), createFootball(surfaces)];
  const PW = 48,
    PH = 60,
    G = surfaces.GRAVITY;
  const TOY_NEAR = 50; // a toy dropped this near the penguin, or the other way round, is taken into use
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // mode: home (sits on README), walk (on a surface), fall (free flight), hop (aimed jump), held (picked up),
  // play (with a toy, which then tells the pose)
  let mode = 'home',
    surf = null,
    lx = 0,
    px = 0,
    py = 0,
    vx = 0,
    vy = 0,
    dir = 1;
  let ang = 0,
    angV = 0,
    last = null,
    lastV = null,
    homeDx = 0;
  let roamUntil = 0,
    nextRoam = Infinity,
    pause = 0,
    walkT = 0;
  let hop = null,
    stay = false,
    target = null,
    goal = null,
    grab = null;
  let flopT = 0,
    flopDir = 1,
    grace = 0,
    slideV = 0,
    hops = 0,
    act = null,
    greetAt = 0,
    wanted = null, // the toy it is going to
    toy = null; // the toy it plays with
  // lying on its belly, and a moment to get steady after
  function flop() {
    flopT = rnd(50, 110);
    flopDir = dir;
    step = 0;
    air = false;
    blink = true;
    draw();
  }

  function measureHome() {
    const c = cv.getBoundingClientRect(),
      r = home.getBoundingClientRect();
    homeDx = c.left + PW / 2 - r.left;
  }
  function detach() {
    if (cv.parentNode === document.body) return;
    const c = cv.getBoundingClientRect();
    px = c.left + PW / 2;
    py = c.bottom;
    document.body.append(cv);
    cv.classList.add('roam');
  }
  function attach() {
    home.querySelector('.bar').before(cv);
    cv.classList.remove('roam');
    cv.style.left = cv.style.top = '';
    mode = 'home';
    surf = null;
    air = false;
    step = 0;
    last = lastV = null;
    target = goal = null;
    stay = false;
    nextRoam = performance.now() + rnd(25000, 50000);
    draw();
  }
  function fall(vx0, vy0) {
    if (flopT > 0) {
      flopT = 0;
      blink = false;
    }
    if (act) {
      act = null;
      blink = false;
      wave = 0;
    }
    slideV = 0;
    stopPlay(vx0, vy0);
    detach();
    mode = 'fall';
    surf = null;
    vx = vx0;
    vy = vy0;
    air = true;
    step = 0;
    goal = null;
    draw();
  }
  function land(el, impact = 0) {
    const r = rectOf(el);
    mode = 'walk';
    surf = el;
    lx = clamp(px - r.left, 10, r.width - 10);
    py = r.top;
    vx = vy = 0;
    air = false;
    last = lastV = null;
    pause = rnd(10, 40);
    angV += 0.05 * dir;
    goal = null;
    draw();
    if (Math.random() < (impact > 16 ? 0.12 : impact > 4 ? 0.03 : 0)) flop();
    const beside = toys.find(t => t.state === 'rest' && t.surface === el && Math.abs(t.lx - lx) < TOY_NEAR);
    if (stay && beside && !wanted) want(beside);
    if (wanted) target = null;
    if (target) {
      if (target === el && el === home && !stay && performance.now() > roamUntil)
        goal = homeDx; // walk to the usual spot, then sit
      else if (target === el)
        target = null; // arrived, look around
      else if (!planTo(target)) target = null;
    }
  }

  /* Route finding. A hop goes from the edge of one surface to the nearest point of another;
     it is only allowed when it is not too far or too high and its arc does not pass through a window. */
  function hopFrom(a, b) {
    const A = rectOf(a),
      B = rectOf(b);
    if (b !== 'floor' && (B.width < 80 || B.top < 24)) return null;
    const rise = A.top - B.top;
    if (rise > 470 && a !== 'floor') return null;
    const opts = [];
    if (a === 'floor') {
      // take off beside the window and land just inside its top corner
      opts.push([B.left - 36, B.left + 22], [B.right + 36, B.right - 22]);
      // a high window needs a steeper landing
      opts.push([B.left - 85, B.left + 14], [B.right + 85, B.right - 14]);
    } else if (b === 'floor') {
      opts.push([A.left + 10, A.left - 40], [A.right - 10, A.right + 40]);
    } else {
      [A.left + 10, A.right - 10].forEach(t => opts.push([t, clamp(t, B.left + 22, B.right - 22)]));
    }
    let best = null;
    opts.forEach(([tx, ldx]) => {
      if (tx < PW / 2 || tx > innerWidth - PW / 2 || ldx < PW / 2 || ldx > innerWidth - PW / 2) return;
      const d = Math.hypot(ldx - tx, rise);
      if (Math.abs(ldx - tx) > 300 || d < 12) return;
      // a normal arc first, then low quick skips (to slip between rows of windows) and a high slow one
      const highest = surfaces.aim(tx, A.top, ldx, B.top, 50).time;
      for (const T of [clamp(d / 7, 26, 60), 18, 13, 70, highest]) {
        const ux = (ldx - tx) / T,
          uy = (B.top - A.top) / T - 0.5 * G * T;
        if (!arcClear(tx, A.top, T, ux, uy)) continue;
        const cost = Math.abs(tx - (A.left + lx));
        if (!best || cost < best.cost) best = { el: b, tx, ldx, T, cost };
        break;
      }
    });
    return best;
  }
  // breadth first over the window tops and the floor; returns the first hop of the shortest route
  function route(from, to) {
    const all = [...wins(), 'floor'];
    const prev = new Map([[from, null]]),
      q = [from];
    while (q.length) {
      const a = q.shift();
      if (a === to) break;
      all.forEach(b => {
        if (!prev.has(b) && b !== a && hopFrom(a, b)) {
          prev.set(b, a);
          q.push(b);
        }
      });
    }
    if (!prev.has(to) || to === from) return null;
    let n = to;
    while (prev.get(n) !== from) n = prev.get(n);
    return hopFrom(from, n);
  }
  function planTo(el) {
    target = el;
    const h = route(surf, el);
    if (!h) return false;
    goal = h.tx - rectOf(surf).left;
    return true;
  }
  function leap() {
    // at the take-off point: re-check the hop (windows may have moved) and go
    const step1 = route(surf, target);
    if (!step1) {
      goal = null;
      target = null;
      return;
    }
    if (Math.abs(step1.tx - (rectOf(surf).left + lx)) > 3) {
      goal = step1.tx - rectOf(surf).left;
      return;
    }
    const B = rectOf(step1.el);
    px = step1.tx;
    detach();
    mode = 'hop';
    surf = null;
    air = true;
    goal = null;
    draw();
    hop = { el: step1.el, t: step1.T, n: 0, x: step1.ldx };
    vx = (step1.ldx - px) / step1.T;
    vy = (B.top - py) / step1.T - 0.5 * G * step1.T;
    dir = vx >= 0 ? 1 : -1;
  }
  function roamSomewhere() {
    // mostly hop straight onto a neighbouring window; now and then a longer trip, rarely the floor
    const handy = toys.filter(t => t.state === 'rest' && (t.surface === surf || route(surf, t.surface)));
    if (handy.length && Math.random() < 0.2) {
      want(handy[Math.floor(Math.random() * handy.length)]);
      return true;
    }
    const others = wins().filter(w => w !== surf);
    const near = others.filter(w => hopFrom(surf, w));
    if (near.length && Math.random() < 0.75) return planTo(near[Math.floor(Math.random() * near.length)]);
    if (surf !== 'floor' && Math.random() < 0.1) return planTo('floor');
    for (let i = 0; i < 4 && others.length; i++) {
      const el = others.splice(Math.floor(Math.random() * others.length), 1)[0];
      if (planTo(el)) return true;
    }
    target = null;
    return false;
  }
  function startRoam() {
    if (mode === 'home') {
      measureHome();
      detach();
      mode = 'walk';
      surf = home;
      lx = homeDx;
      py = rectOf(home).top;
      air = false;
      last = lastV = null;
    }
    stay = false;
    pause = 0;
    roamUntil = performance.now() + rnd(30000, 60000);
    dir = Math.random() < 0.5 ? -1 : 1;
    roamSomewhere();
  }

  /* ---- toys ---- */
  function want(t) {
    if (small.matches || mode === 'held') return;
    if (toy === t) return t.play.poke();
    if (mode === 'play') {
      const old = toy;
      toy = null;
      old.play.stop(0, -3);
      mode = 'walk';
      last = lastV = null;
      look(false, 0);
    }
    if (mode === 'home') startRoam();
    if (act) {
      act = null;
      blink = false;
      wave = 0;
    }
    wanted = t;
    if (t.play.begin) t.play.begin();
    stay = false;
    target = goal = null;
    pause = hops = 0;
    draw();
  }
  function stopPlay(vx0, vy0) {
    if (!toy) return;
    const old = toy;
    toy = null;
    old.play.stop(vx0, vy0);
  }
  /* Sets the next goal on the way to the toy. One that cannot be reached comes to the penguin. */
  function headForToy() {
    if (wanted.state !== 'rest') {
      goal = target = null;
      pause = 6;
      return;
    }
    if (wanted.surface === surf) {
      target = null;
      goal = clamp(wanted.approach(lx).lx, 10, Math.max(10, rectOf(surf).width - 10));
    } else if (goal === null || target !== wanted.surface) {
      goal = null;
      if (planTo(wanted.surface)) return;
      target = null;
      const { width } = rectOf(surf);
      wanted.flyTo(surf, clamp(lx + (lx < width / 2 ? 45 : -45), 10, width - 10));
    }
  }
  function startPlay() {
    dir = wanted.approach(lx).dir || dir;
    toy = wanted;
    wanted = null;
    mode = 'play';
    step = 0;
    goal = target = null;
    toy.play.start({ surface: surf, lx, dir });
  }
  function look(arms, foot) {
    if (air === arms && step === foot) return;
    air = arms;
    step = foot;
    draw();
  }
  function play(k) {
    const pose = toy.play.frame(k);
    if (pose.lost) return fall(0, 0);
    px = pose.x;
    py = pose.y;
    dir = pose.dir;
    ang = pose.angle;
    angV = 0;
    look(pose.arms, pose.step);
    if (!pose.done) return;
    const used = toy;
    toy = null;
    mode = 'walk';
    surf = pose.surface;
    lx = pose.lx;
    last = lastV = null;
    pause = 20;
    look(false, 0);
    if (used.play.again && used.play.again()) wanted = used;
    else roamUntil = Math.max(roamUntil, performance.now() + 12000);
  }
  toys.forEach(t => {
    t.onClick = () => want(t);
    // given to the penguin by the user
    t.onDrop = () => {
      const c = cv.getBoundingClientRect();
      const away = Math.hypot(t.x - (c.left + c.width / 2), t.y - t.height / 2 - (c.top + c.height / 2));
      if (away < TOY_NEAR) want(t);
    };
    t.onRest = () => {
      // dropped beside the penguin by the user
      if (!t.thrown || (mode !== 'home' && mode !== 'walk')) return;
      const c = cv.getBoundingClientRect();
      const r = rectOf(t.surface);
      const away = Math.hypot(r.left + t.lx - (c.left + c.width / 2), r.top - c.bottom);
      if (away < TOY_NEAR) want(t);
    };
  });

  /* pick the penguin up: drag it around, let go and it drops onto whatever is below */
  cv.addEventListener('pointerdown', e => {
    if (small.matches || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    if (mode === 'home') measureHome();
    const c = cv.getBoundingClientRect();
    grab = {
      id: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      ox: c.left + PW / 2 - e.clientX,
      oy: c.bottom - e.clientY,
      moved: false,
      vx: 0,
      vy: 0,
      lx: e.clientX,
      ly: e.clientY,
      from: mode,
    };
  });
  // listen on the whole page: the canvas moves in the DOM when picked up, which would drop a pointer capture
  addEventListener('pointermove', e => {
    if (!grab || e.pointerId !== grab.id) return;
    if (!grab.moved && Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) < 5) return;
    if (!grab.moved) {
      grab.moved = true;
      wanted = null;
      stopPlay(0, 0);
      detach();
      mode = 'held';
      surf = null;
      target = goal = null;
      air = true;
      step = 0;
      draw();
      cv.classList.add('held');
    }
    const dvx = e.clientX - grab.lx;
    grab.vx = grab.vx * 0.5 + dvx * 0.5;
    grab.vy = grab.vy * 0.5 + (e.clientY - grab.ly) * 0.5;
    grab.lx = e.clientX;
    grab.ly = e.clientY;
    angV -= dvx * 0.004; // dangles behind the hand
    px = clamp(e.clientX + grab.ox, PW / 2, innerWidth - PW / 2);
    py = clamp(e.clientY + grab.oy, PH, innerHeight);
  });
  const release = e => {
    if (!grab || e.pointerId !== grab.id) return;
    const g = grab;
    grab = null;
    cv.classList.remove('held');
    if (g.moved) {
      stay = true;
      target = null;
      fall(clamp(g.vx * 0.5, -8, 8), clamp(g.vy * 0.5, -8, 4));
      return;
    }
    // a click: start a walk, or hop where it stands
    if (mode === 'home') startRoam();
    else if (mode === 'play') toy.play.poke();
    else if (mode === 'walk' && (stay || !target)) {
      const r = rectOf(surf);
      px = r.left + lx;
      fall(dir * 1.2, -6);
      py = r.top - 1;
      if (stay) {
        stay = false;
        roamUntil = performance.now() + rnd(30000, 60000);
        target = home;
      }
    }
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);

  /* little antics while out and about */
  function startAntic(w) {
    const kinds = ['dance', 'look', 'nap', 'hop', 'wave'];
    const ahead = dir > 0 ? w - lx : lx;
    if (ahead > 140) kinds.push('slide');
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    step = 0;
    draw();
    if (kind === 'hop') {
      hops = 2 + Math.floor(Math.random() * 2);
      pause = 8;
    } else if (kind === 'slide') {
      flop();
      slideV = rnd(3, 4.5);
    } else if (kind === 'wave') {
      pause = 80;
      waveOnce();
    } else act = { kind, t: kind === 'nap' ? rnd(200, 320) : kind === 'dance' ? rnd(110, 170) : 110, n: 0 };
    if (act && act.kind === 'nap') {
      blink = true;
      draw();
    }
  }
  function antic(k) {
    const a = act,
      before = Math.floor(a.n / 12);
    a.t -= k;
    a.n += k;
    const beat = Math.floor(a.n / 12) !== before;
    if (a.kind === 'dance' && beat) {
      dir = -dir;
      wave = wave === 1 ? 2 : 1;
      angV += 0.05 * dir;
      draw();
    }
    if (a.kind === 'look' && Math.floor(a.n / 28) !== Math.floor((a.n - k) / 28)) {
      dir = -dir;
      angV += 0.02 * dir;
    }
    if (a.kind === 'nap') {
      ang += Math.sin(a.n / 20) * 0.004; // slow breathing
      if (Math.floor(a.n / 60) !== Math.floor((a.n - k) / 60)) zzz();
    }
    if (a.t <= 0) {
      act = null;
      wave = 0;
      blink = false;
      pause = rnd(10, 30);
      draw();
    }
  }
  function zzz() {
    const z = document.createElement('span');
    z.className = 'zzz';
    z.textContent = 'z';
    z.setAttribute('aria-hidden', 'true');
    z.style.left = Math.round(px + 10) + 'px';
    z.style.top = Math.round(py - PH + 4) + 'px';
    document.body.append(z);
    setTimeout(() => z.remove(), 2300);
  }
  // say hello when the pointer comes close
  addEventListener('pointermove', e => {
    if (grab || small.matches || e.pointerType !== 'mouse') return;
    const now = performance.now();
    if (now < greetAt || air || flopT > 0 || act || (mode !== 'home' && mode !== 'walk')) return;
    const c = cv.getBoundingClientRect();
    if (Math.hypot(e.clientX - (c.left + c.width / 2), e.clientY - (c.top + c.height / 2)) > 90) return;
    greetAt = now + 10000;
    if (mode === 'walk') {
      dir = e.clientX < c.left + c.width / 2 ? -1 : 1;
      pause = 80;
      step = 0;
    }
    waveOnce();
  });

  function render() {
    if (mode === 'play') {
      // turns around the middle of the body, for the somersaults
      cv.style.left = Math.round(px - PW / 2) + 'px';
      cv.style.top = Math.round(py - PH) + 'px';
      cv.style.transform = `translateY(${-PH / 2}px) rotate(${ang}rad) translateY(${PH / 2}px) scaleX(${dir})`;
      return;
    }
    const lift = (PW / 2) * clamp((Math.abs(ang) - 0.4) / 1.1, 0, 1);
    const tilt = `translateY(${-lift.toFixed(1)}px) rotate(${ang}rad)`;
    if (mode === 'home') {
      cv.style.transform = tilt;
      return;
    }
    cv.style.left = Math.round(px - PW / 2) + 'px';
    cv.style.top = Math.round(py - PH) + 'px';
    cv.style.transform = `${tilt} scaleX(${dir})`;
  }

  // follow the surface (README at home, or the window walked on): its movement makes the penguin sway
  function ride(el, k) {
    const r = rectOf(el);
    const p = { x: r.left, y: r.top };
    if (last) {
      const v = { x: (p.x - last.x) / k, y: (p.y - last.y) / k };
      if (lastV) angV -= (v.x - lastV.x) * 0.012;
      lastV = v;
    }
    last = p;
    return r;
  }

  let prev = performance.now();
  function frame(now) {
    const k = Math.min(3, (now - prev) / 16.7);
    prev = now;
    if (small.matches) {
      wanted = null;
      stopPlay(0, 0);
      if (mode !== 'home') attach();
      ang = angV = 0;
      render();
      return requestAnimationFrame(frame);
    }

    toys.forEach(t => t.frame(k));
    if (mode === 'play') play(k);
    else if (mode === 'held') {
      // dangling in the hand
    } else if (mode === 'home') {
      if (isGone(home)) {
        last = lastV = null;
      } else {
        ride(home, k);
        if (Math.abs(ang) > 0.65) {
          measureHome();
          roamUntil = now + rnd(15000, 30000);
          target = home;
          fall((lastV ? lastV.x : 0) * 0.6, -4);
        } else if (now > nextRoam && !document.querySelector('.win.max')) startRoam();
      }
    } else if (mode === 'walk') {
      if (isGone(surf)) fall(0, 0);
      else {
        const r = surf === 'floor' ? rectOf('floor') : ride(surf, k);
        const w = r.right - r.left;
        py = r.top;
        if (flopT > 0) {
          flopT -= k;
          ang += (flopDir * 1.5 - ang) * 0.3 * k;
          angV = 0;
          if (slideV > 0.3) {
            // tobogganing on its belly
            lx += flopDir * slideV * k;
            slideV *= 1 - 0.018 * k;
            flopT = Math.max(flopT, 25);
            if (lx < 10 || lx > w - 10) {
              lx = clamp(lx, 10, w - 10);
              slideV = 0;
            }
          } else slideV = 0;
          if (flopT <= 0) {
            blink = false;
            grace = 60;
            angV = -flopDir * 0.02;
            pause = rnd(20, 40);
            draw();
          }
        } else if (grace <= 0 && Math.abs(ang) > 0.65) {
          px = r.left + lx;
          fall((lastV ? lastV.x : 0) * 0.6, -4);
        } else if (hops > 0 && pause <= 0) {
          hops--;
          px = r.left + lx;
          fall(0, -5.5);
          py = r.top - 1;
        } else if (act) antic(k);
        else if (pause > 0) {
          pause -= k;
          if (step) {
            step = 0;
            draw();
          }
        } else {
          if (wanted) headForToy();
          const stride = (wanted ? 1.9 : 0.9) * k; // it hurries to a toy
          if (goal !== null) dir = goal > lx ? 1 : -1;
          if (!wanted || goal !== null) lx += dir * stride;
          walkT += k;
          const s = walkT % 16 < 8 ? 1 : 2;
          if (s !== step) {
            step = s;
            draw();
          }
          ang += Math.sin((walkT / 16) * Math.PI * 2) * 0.012; // waddle
          if (Math.random() < 0.0002 * k) flop(); // trips over once in a while
          if (goal !== null && Math.abs(goal - lx) <= Math.max(1, stride)) {
            lx = goal;
            if (wanted && wanted.surface === surf) startPlay();
            else if (target === surf && surf === home && now > roamUntil) {
              px = r.left + lx;
              attach();
            } else {
              px = r.left + lx;
              leap();
            }
          } else if (lx < 10 || lx > w - 10) {
            // at an edge: turn back
            dir = lx < 10 ? 1 : -1;
            lx = clamp(lx, 10, w - 10);
            pause = rnd(10, 50);
            step = 0;
            draw();
            if (goal !== null) goal = clamp(goal, 10, w - 10);
          } else if (goal === null && Math.random() < 0.008 * k) {
            const c = Math.random();
            if (c < 0.3 && !(now > roamUntil && !stay)) startAntic(w);
            else if (stay) {
              if (c < 0.6) {
                pause = rnd(60, 240);
                step = 0;
                draw();
              } else dir = -dir;
            } else if (now > roamUntil && !home.hidden && surf !== home) {
              if (!planTo(home)) pause = rnd(30, 90);
            } else if (now > roamUntil && surf === home) {
              target = home;
              goal = homeDx;
            } else if (c < 0.85) {
              if (!roamSomewhere()) dir = -dir;
            } else if (c < 0.93) {
              pause = rnd(30, 120);
              step = 0;
              draw();
            } else dir = -dir;
          }
        }
        if (mode === 'walk') px = r.left + lx;
      }
    } else {
      // in the air
      const oy = py;
      vy += G * k;
      px += vx * k;
      py += vy * k;
      if (px < PW / 2 || px > innerWidth - PW / 2) {
        vx = -vx;
        dir = -dir;
        px = clamp(px, PW / 2, innerWidth - PW / 2);
      }
      if (mode === 'hop') {
        hop.n += k;
        if (hop.n >= hop.t) {
          const el = hop.el;
          if (isGone(el)) fall(vx, vy);
          else {
            const r = rectOf(el);
            px = clamp(hop.x, r.left + 10, r.right - 10);
            py = r.top;
            land(el, vy);
          }
        }
      } else {
        // falling: land on the first window top (or the floor) the feet pass through
        const hit = vy > 0 && surfaces.between(px, oy, py);
        if (hit) {
          py = rectOf(hit).top;
          land(hit, vy);
        }
      }
    }
    // spring back upright
    if (flopT <= 0 && mode !== 'play') {
      angV += (-ang * 0.06 - angV * 0.12) * k;
      ang += angV * k;
      ang = clamp(ang, -1.55, 1.55);
    }
    if (grace > 0) grace -= k;
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* Every visit starts from a new place: on top of any window or on the floor */
  function startSomewhere() {
    measureHome();
    detach();
    mode = 'walk';
    surf = randomOf([...wins(), 'floor']);
    const r = rectOf(surf);
    lx = rnd(PW / 2, r.width - PW / 2);
    px = r.left + lx;
    py = r.top;
    dir = Math.random() < 0.5 ? -1 : 1;
    pause = Infinity; // until it has waved
  }
  scatterToys(toys, surfaces);
  if (!small.matches) startSomewhere();

  // hello: wave first, then set off for a walk
  later(700, () => {
    waves();
    if (small.matches) {
      nextRoam = performance.now() + rnd(15000, 30000);
      return;
    }
    waveOnce(() =>
      later(400, () => {
        if (small.matches) nextRoam = performance.now() + rnd(15000, 30000);
        else if (mode === 'home' || pause === Infinity) startRoam();
      })
    );
  });
})();
