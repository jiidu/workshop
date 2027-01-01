/* The fishing rod: the penguin makes a hole in the ice and catches fish, and sometimes a boot */
function createFishingRod(surfaces) {
  const COLORS = {
    b: '#8a5a2b', // rod
    g: '#3a3d45',
    l: '#8b97a3', // line
    i: '#e4f3fb', // ice
    d: '#a9cfe3',
    a: '#2b6ca3', // water
    r: '#d9402e',
    w: '#ffffff',
    // the fish: back, side, belly and fins
    t: '#5f7f96',
    v: '#dbe4ea',
    p: '#f0a08c',
    j: '#3c5a2c',
    n: '#93ad45',
    y: '#e9dc9a',
    q: '#5d7a3a',
    e: '#14161a',
    s: '#9a6236', // boot
    h: '#54331b',
  };
  /* Fish of Finnish waters, looking to the right, from the smallest to the largest */
  const CATCHES = [
    // vendace
    { sprite: ['t.tttt.', 'ttvvvev', 't.vvvv.'], weight: 3 },
    // roach, with red fins
    { sprite: ['....r....', 'r.ttttt..', 'rrvvvvvev', 'rrvvvvvvv', 'r.vvvvv..', '...r.r...'], weight: 3 },
    // perch, with stripes
    {
      sprite: [
        '....jjjj....',
        '...jjjjjj...',
        'r.njnjnjnn..',
        'rrnjnjnjnnen',
        'rrnjnjnjnnnn',
        'r.yyyyyyyy..',
        '...r..rr....',
      ],
      weight: 3,
    },
    // salmon
    {
      sprite: [
        '......tt........',
        't...ttttttttt...',
        'tttttjtttjttttt.',
        'ttvvvvvvvvvvvvev',
        'ttppppppppppppvv',
        't...vvvvvvvvv...',
        '.....t....t.....',
      ],
      weight: 2,
    },
    // pike, with the fin near the tail
    {
      sprite: [
        '....qq..............',
        'q..qqqqqqqqqqq......',
        'qqqqnqqnqqnqqqqqqq..',
        'qqqnqqnqqnqqnqqqeqqq',
        'qqyyyyyyyyyyyyyyyyyy',
        'q...qq......qq......',
      ],
      weight: 1,
    },
    // the legendary boot, which is thrown back
    {
      sprite: ['.hhhhh...', '.sssss...', '.sssss...', '.ssssss..', '.ssssssss', '.ssssssss', 'hhhhhhhhh'],
      weight: 1,
      thrownBack: true,
    },
  ];
  /* The scene, in its own pixels: the penguin stands at FEET, and the hole is in front of it */
  const COLUMNS = 34;
  const ROWS = 36;
  const FEET = 8;
  const HAND = { x: 14, y: ROWS - 9 };
  const HOLE = { x: 27, y: ROWS - 2 };
  const OVERHEAD = { x: FEET, y: ROWS - 25 };
  const MOUTH = { x: FEET + 1, y: ROWS - 13 };
  const ROOM = 75; // pixels needed in front of the penguin
  const PHASES = ['cast', 'wait', 'bite', 'pull', 'show', 'finish'];

  const toy = createToy(surfaces, {
    name: 'Fishing rod',
    colors: COLORS,
    sprite: ['....................r.', '.bb.gg................', 'bbbbbbbbbbbbbbllllllll'],
  });
  const scene = pixelCanvas(COLUMNS, ROWS);
  scene.className = 'scene';
  scene.hidden = true;
  document.body.append(scene);
  const pen = scene.getContext('2d');
  let trip = null;

  const pickCatch = () => randomOf(CATCHES.flatMap(c => Array(c.weight).fill(c)));
  const lasts = {
    cast: () => 30,
    wait: () => randomBetween(150, 400),
    bite: () => 45,
    pull: () => 34,
    show: () => 70,
    finish: () => 22,
  };
  function enter(phase) {
    trip.phase = phase;
    trip.time = 0;
    trip.length = lasts[phase]();
    if (phase === 'pull') trip.caught = pickCatch();
  }
  function nextPhase() {
    if (trip.phase !== 'finish') return enter(PHASES[PHASES.indexOf(trip.phase) + 1]);
    trip.catches--;
    enter('cast');
  }

  function line(from, to, color) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y))));
    pen.fillStyle = COLORS[color];
    for (let i = 0; i <= steps; i++) {
      const part = i / steps;
      pen.fillRect(
        Math.round(from.x + (to.x - from.x) * part),
        Math.round(from.y + (to.y - from.y) * part),
        1,
        1
      );
    }
  }
  /* A point on the way from one place to another, over a hump */
  const along = (from, to, part, hump) => ({
    x: from.x + (to.x - from.x) * part,
    y: from.y + (to.y - from.y) * part - Math.sin(part * Math.PI) * hump,
  });
  function drawCatch(at) {
    const { sprite } = trip.caught;
    // the largest fish stay inside the scene
    const left = clampTo(at.x - sprite[0].length / 2, 0, COLUMNS - sprite[0].length);
    drawSprite(pen, sprite, COLORS, left, at.y - sprite.length / 2);
  }
  function draw() {
    const { phase, time, length } = trip;
    const part = clampTo(time / length, 0, 1);
    pen.clearRect(0, 0, COLUMNS, ROWS);
    drawSprite(pen, ['.iiiiiiiii.', 'iiaaaaaaaii'], COLORS, HOLE.x - 5, HOLE.y);
    const lineIn = phase === 'cast' || phase === 'wait' || phase === 'bite';
    const bend = phase === 'bite' ? 3 + Math.sin(time) * 1.5 : 0;
    const tip = { x: HOLE.x - 1 + bend / 3, y: ROWS - 24 + bend };
    line(HAND, tip, 'b');
    line({ x: HAND.x - 2, y: HAND.y + 2 }, HAND, 'g');
    if (lineIn) {
      const bob = phase === 'bite' ? 1 : Math.round(Math.sin(time / 14) * 0.6);
      const float = phase === 'cast' ? along(tip, HOLE, part, 2) : { x: HOLE.x, y: HOLE.y - 1 + bob };
      line(tip, float, 'l');
      drawSprite(pen, ['r', 'w'], COLORS, float.x, float.y - 1);
    } else if (phase === 'pull') drawCatch(along(HOLE, OVERHEAD, part, 6));
    else if (phase === 'show') drawCatch(OVERHEAD);
    else if (!trip.caught.thrownBack) {
      if (part < 0.8) drawCatch(along(OVERHEAD, MOUTH, part, 0));
    } else drawCatch(along(OVERHEAD, HOLE, part, 6));
  }

  function packUp() {
    scene.hidden = true;
    toy.canvas.style.visibility = '';
  }
  toy.play = {
    start({ surface, lx, dir }) {
      const { width } = surfaces.rectOf(surface);
      const ahead = dir > 0 ? width - lx : lx;
      const way = ahead < ROOM && width - ahead > ahead ? -dir : dir;
      trip = { surface, lx, dir: way, catches: 3 + Math.floor(Math.random() * 3) };
      toy.state = 'used';
      toy.canvas.style.visibility = 'hidden';
      scene.hidden = false;
      enter('cast');
    },
    frame(k) {
      const { surface, lx, dir } = trip;
      if (surfaces.isGone(surface)) return { lost: true };
      trip.time += k;
      if (trip.time >= trip.length) nextPhase();
      const r = surfaces.rectOf(surface);
      const x = r.left + lx;
      const done = trip.catches <= 0;
      toy.x = x;
      toy.y = r.top;
      if (done) {
        packUp();
        toy.rest(surface, lx);
      } else {
        draw();
        // the feet stay in place when the scene is turned the other way
        const left = Math.round(x - (dir > 0 ? FEET : COLUMNS - FEET) * TOY_PIXEL);
        const top = Math.round(r.top - ROWS * TOY_PIXEL);
        scene.style.transform = `translate(${left}px, ${top}px) scaleX(${dir})`;
      }
      const { phase, time } = trip;
      return {
        x,
        y: r.top - (phase === 'show' && !trip.caught.thrownBack ? Math.abs(Math.sin(time / 8)) * 5 : 0),
        dir,
        angle: phase === 'bite' ? -dir * 0.12 : phase === 'cast' ? dir * 0.08 : 0,
        arms: phase === 'show',
        step: 0,
        surface,
        lx,
        done,
      };
    },
    poke() {
      if (trip.phase === 'wait') enter('bite');
    },
    stop(vx, vy) {
      packUp();
      toy.throwAt(vx, vy);
    },
  };
  return toy;
}
