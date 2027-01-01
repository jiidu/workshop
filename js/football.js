/* The football: the penguin runs after it, kicks it around and keeps it in the air */
function createFootball(surfaces) {
  const REACH = 20; // from the middle of the penguin to the ball
  const SWING = 9; // frames before the foot meets the ball
  const AFTER = 16; // and after it
  const FOOT_HEIGHT = 12;
  const NEAR_EDGE = 80; // the ball is kicked back towards the middle this near an edge

  const toy = createToy(surfaces, {
    name: 'Football',
    bounce: 0.62,
    friction: 0.03,
    rolls: true,
    colors: { w: '#f6f6f2', k: '#23232e' },
    // the dark edge keeps the ball visible on a light wallpaper
    sprite: [
      '...kkkkk...',
      '..kwkkkwk..',
      '.kwwwkwwwk.',
      'kwwwwwwwwwk',
      'kkwwkkkwwkk',
      'kkwkkkkkwkk',
      'kkwwkkkwwkk',
      'kwwwwwwwwwk',
      '.kwkwwwkwk.',
      '..kkkwkkk..',
      '...kkkkk...',
    ],
  });
  let kicksLeft = 0;
  let game = null;

  const KICKS = {
    shot: dir => toy.throwAt(dir * randomBetween(5, 9), -randomBetween(7, 11)),
    pass: dir => toy.throwAt(dir * randomBetween(3, 5), -randomBetween(2, 4)),
    keepUp: dir => toy.throwAt(dir * 0.05, -randomBetween(7, 9)),
  };

  toy.approach = lx => {
    const { width } = surfaces.rectOf(toy.surface);
    let dir = toy.lx > lx ? 1 : -1;
    if (toy.lx < NEAR_EDGE) dir = 1;
    else if (toy.lx > width - NEAR_EDGE) dir = -1;
    return { lx: clampTo(toy.lx - dir * REACH, 10, width - 10), dir };
  };
  toy.play = {
    /* a new game of some kicks; called when the penguin sets off for the ball, not after every kick */
    begin() {
      kicksLeft = 5 + Math.floor(Math.random() * 5);
    },
    again: () => kicksLeft > 0,
    start({ surface, lx, dir }) {
      kicksLeft--;
      game = { surface, lx, dir, time: 0, kicked: false };
      game.keepUps = Math.random() < 0.35 ? 3 + Math.floor(Math.random() * 4) : 0;
    },
    frame(k) {
      const { surface, lx, dir } = game;
      if (surfaces.isGone(surface)) return { lost: true };
      const r = surfaces.rectOf(surface);
      game.time += k;
      if (!game.kicked && game.time >= SWING) {
        game.kicked = true;
        // the user may have taken the ball
        if (toy.state !== 'held')
          KICKS[game.keepUps > 0 ? 'keepUp' : randomOf(['shot', 'shot', 'pass'])](dir);
      }
      const back = toy.state === 'rest' || (toy.vy > 0 && toy.y >= r.top - FOOT_HEIGHT - toy.vy * k);
      const near = Math.abs(toy.x - (r.left + lx)) < REACH * 2;
      if (game.kicked && game.keepUps > 0 && back && near) {
        game.keepUps--;
        game.kicked = false;
        game.time = SWING - 3;
      }
      const swinging = game.time < SWING + 5;
      return {
        x: r.left + lx,
        y: r.top,
        dir,
        angle: swinging ? -dir * 0.14 : 0,
        arms: false,
        step: swinging ? 2 : 0,
        surface,
        lx,
        done: game.time > SWING + AFTER && (game.keepUps <= 0 || !near || toy.state === 'held'),
      };
    },
    poke() {},
    stop() {},
  };
  return toy;
}
