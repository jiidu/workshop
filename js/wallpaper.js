/* Wallpapers in the spirit of the Linux desktops of around 2008. All of them are drawn here,
   move very slowly, and can be changed from the start menu or the tray. */
(() => {
  const FRAME_MS = 66; // about 15 frames a second is enough for such slow movement
  const RESIZE_DELAY_MS = 150;
  const MAX_PIXEL_RATIO = 2;
  const FULL_CIRCLE = Math.PI * 2;

  const canvas = document.getElementById('space');
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width, height;

  /* ---------- drawing tools ---------- */

  /* The same "random" numbers on every visit, so a wallpaper always looks the same */
  function seededRandom(seed) {
    return () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
  }

  function scatter(count, seed, make) {
    const random = seededRandom(seed);
    return Array.from({ length: count }, () => make(random));
  }

  function addStops(gradient, stops) {
    stops.forEach(([position, colour]) => gradient.addColorStop(position, colour));
    return gradient;
  }

  function fillScreen(gradient, stops) {
    ctx.fillStyle = addStops(gradient, stops);
    ctx.fillRect(0, 0, width, height);
  }

  function glow(x, y, radius, stops) {
    fillScreen(ctx.createRadialGradient(x, y, 0, x, y, radius), stops);
  }

  /* Draws with colours that add up like light */
  function withLight(draw) {
    ctx.globalCompositeOperation = 'lighter';
    draw();
    ctx.globalCompositeOperation = 'source-over';
  }

  /* Darkens the top a little so the windows stand out */
  function shadeTop(rgb) {
    fillScreen(ctx.createLinearGradient(0, 0, 0, height), [
      [0, `rgba(${rgb}, .45)`],
      [0.5, `rgba(${rgb}, 0)`],
    ]);
  }

  /* ---------- Ember: warm brown and orange ribbons of light ---------- */

  // each ribbon: vertical position, thickness, waves, phase, speed, opacity and colour
  const RIBBONS = [
    { y: 0.62, thickness: 0.16, waves: 1.1, phase: 0.4, speed: 0.06, alpha: 0.16, rgb: '255, 190, 120' },
    { y: 0.7, thickness: 0.09, waves: 1.6, phase: 2.1, speed: -0.05, alpha: 0.22, rgb: '255, 214, 160' },
    { y: 0.55, thickness: 0.05, waves: 2.0, phase: 4.0, speed: 0.08, alpha: 0.2, rgb: '255, 236, 200' },
    { y: 0.78, thickness: 0.22, waves: 0.8, phase: 1.0, speed: -0.03, alpha: 0.12, rgb: '230, 120, 50' },
    { y: 0.48, thickness: 0.12, waves: 0.9, phase: 5.2, speed: 0.04, alpha: 0.1, rgb: '255, 170, 90' },
  ];

  function ribbonY(ribbon, x, time) {
    const u = x / width;
    const slow = Math.sin(u * Math.PI * ribbon.waves + ribbon.phase + time * ribbon.speed);
    const fast = Math.sin(u * Math.PI * ribbon.waves * 2.3 - ribbon.phase + time * ribbon.speed * 0.7);
    return height * (ribbon.y + 0.09 * slow + 0.05 * fast - 0.12 * u);
  }

  function traceRibbonEdge(ribbon, time, side) {
    const step = Math.max(8, width / 120);
    const half = (ribbon.thickness * height) / 2;
    const count = Math.ceil(width / step) + 1;
    for (let i = 0; i <= count; i++) {
      // the lower edge runs back from the right, so the two edges make a closed shape
      const x = (side < 0 ? i : count - i) * step;
      const swell = 0.4 + 0.6 * Math.sin((x / width) * Math.PI);
      ctx.lineTo(x, ribbonY(ribbon, x, time) + side * half * swell);
    }
  }

  function drawRibbons(time) {
    RIBBONS.forEach(ribbon => {
      const rgb = ribbon.rgb;
      const paint = addStops(ctx.createLinearGradient(0, 0, width, 0), [
        [0, `rgba(${rgb}, 0)`],
        [0.5, `rgba(${rgb}, ${ribbon.alpha})`],
        [1, `rgba(${rgb}, ${ribbon.alpha * 0.3})`],
      ]);
      ctx.beginPath();
      traceRibbonEdge(ribbon, time, -1);
      traceRibbonEdge(ribbon, time, 1);
      ctx.closePath();
      ctx.fillStyle = paint;
      ctx.fill();
      // a thin bright edge along the top of the ribbon
      ctx.beginPath();
      traceRibbonEdge(ribbon, time, -1);
      ctx.strokeStyle = paint;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
  }

  /* A dark corner at the top left that brightens towards the bottom right, with a soft glow there */
  function drawGlowingSlope(time, slope, innerGlow, outerGlow) {
    fillScreen(ctx.createLinearGradient(0, 0, width * 0.6, height * 1.1), slope);
    const glowX = width * (0.72 + 0.03 * Math.sin(time * 0.01));
    glow(glowX, height * 0.62, Math.max(width, height) * 0.55, [
      [0, `rgba(${innerGlow}, .35)`],
      [0.4, `rgba(${outerGlow}, .12)`],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);
  }

  function drawEmber(time) {
    const slope = [
      [0, '#1e0f08'],
      [0.45, '#4a2410'],
      [0.8, '#8a3f14'],
      [1, '#b5561c'],
    ];
    drawGlowingSlope(time, slope, '255, 170, 90', '220, 110, 40');
    withLight(() => drawRibbons(time));
    shadeTop('10, 4, 2');
  }

  /* ---------- Violet: soft lights out of focus ---------- */

  const LIGHTS = scatter(30, 67, random => ({
    x: random(),
    y: 0.25 + 0.8 * random(),
    radius: 0.012 + 0.07 * random() ** 2,
    alpha: 0.05 + 0.11 * random(),
    phase: random() * FULL_CIRCLE,
    drift: 0.01 + 0.03 * random(),
  }));

  function drawViolet(time) {
    const slope = [
      [0, '#120821'],
      [0.45, '#32175c'],
      [0.8, '#5f2ba3'],
      [1, '#7d3fc9'],
    ];
    drawGlowingSlope(time, slope, '190, 120, 255', '130, 60, 220');
    withLight(() =>
      LIGHTS.forEach(light => {
        const x = width * (light.x + light.drift * Math.sin(time * 0.008 + light.phase));
        const y = height * (light.y + light.drift * Math.cos(time * 0.011 + light.phase * 2));
        const radius = height * light.radius;
        const alpha = light.alpha * (0.65 + 0.35 * Math.sin(time * 0.03 + light.phase));
        ctx.fillStyle = addStops(ctx.createRadialGradient(x, y, 0, x, y, radius), [
          [0, `rgba(214, 176, 255, ${alpha})`],
          [0.85, `rgba(226, 196, 255, ${alpha * 1.3})`],
          [1, 'rgba(226, 196, 255, 0)'],
        ]);
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, FULL_CIRCLE);
        ctx.fill();
      })
    );
    shadeTop('6, 2, 14');
  }

  /* ---------- Bubbles: glossy blue with rising bubbles ---------- */

  const BUBBLES = scatter(48, 77, random => ({
    x: random(),
    y: random(),
    radius: 0.008 + 0.055 * random() ** 2.5,
    speed: 0.0003 + 0.0005 * random(),
    sway: random() * FULL_CIRCLE,
  }));

  function drawBubble(x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, FULL_CIRCLE);
    ctx.fillStyle = addStops(ctx.createRadialGradient(x, y + radius * 0.3, radius * 0.2, x, y, radius), [
      [0, 'rgba(190, 235, 255, .03)'],
      [0.75, 'rgba(190, 235, 255, .1)'],
      [1, 'rgba(225, 246, 255, .42)'],
    ]);
    ctx.fill();
    // the glossy reflection every icon had back then
    ctx.beginPath();
    ctx.ellipse(x, y - radius * 0.5, radius * 0.6, radius * 0.34, 0, 0, FULL_CIRCLE);
    ctx.fillStyle = addStops(ctx.createLinearGradient(0, y - radius * 0.85, 0, y - radius * 0.15), [
      [0, 'rgba(255, 255, 255, .5)'],
      [1, 'rgba(255, 255, 255, 0)'],
    ]);
    ctx.fill();
  }

  function drawBubbles(time) {
    fillScreen(ctx.createLinearGradient(0, 0, width * 0.25, height), [
      [0, '#04203f'],
      [0.5, '#0b5796'],
      [1, '#3fa6dc'],
    ]);
    glow(width * 0.3, height * 1.05, Math.max(width, height) * 0.6, [
      [0, 'rgba(190, 240, 255, .5)'],
      [0.5, 'rgba(90, 190, 240, .15)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);
    BUBBLES.forEach(bubble => {
      const radius = bubble.radius * height;
      // 1.2 screens, so a bubble is out of sight when it starts again from the bottom
      const rise = (((bubble.y - time * bubble.speed) % 1) + 1) % 1;
      const sway = Math.sin(time * 0.015 + bubble.sway) * 12;
      drawBubble(bubble.x * width + sway, (rise * 1.2 - 0.1) * height, radius);
    });
    shadeTop('1, 10, 24');
  }

  /* ---------- Meadow: fresh green and blades of grass ---------- */

  const BLADES = scatter(70, 41, random => ({
    x: random() * 1.1 - 0.05,
    length: 0.18 + 0.34 * random() ** 2,
    lean: random() * 0.5 - 0.12,
    thickness: 0.003 + 0.006 * random(),
    light: random(),
    phase: random() * FULL_CIRCLE,
  }));

  function drawBlade(blade, time) {
    const rootX = blade.x * width;
    const rootY = height * 1.02;
    // gusts travel across the meadow, and every blade also sways a little on its own
    const gust = Math.sin(time * 0.07 - blade.x * 5);
    const wind = 0.07 * gust + 0.03 * Math.sin(time * 0.13 + blade.phase);
    const tipX = rootX + (blade.lean + wind) * height * blade.length * 1.6;
    const tipY = rootY - blade.length * height;
    const half = blade.thickness * height;
    const bendY = rootY - blade.length * height * 0.65;
    ctx.beginPath();
    ctx.moveTo(rootX - half, rootY);
    ctx.quadraticCurveTo(rootX - half * 0.6, bendY, tipX, tipY);
    ctx.quadraticCurveTo(rootX + half * 1.6, bendY, rootX + half, rootY);
    ctx.closePath();
    const hue = 82 + 18 * blade.light;
    ctx.fillStyle = addStops(ctx.createLinearGradient(0, rootY, 0, tipY), [
      [0, `hsl(${hue}, 70%, ${10 + 8 * blade.light}%)`],
      [1, `hsl(${hue}, 72%, ${32 + 26 * blade.light}%)`],
    ]);
    ctx.fill();
  }

  function drawMeadow(time) {
    fillScreen(ctx.createLinearGradient(width * 0.2, 0, width * 0.5, height), [
      [0, '#12350c'],
      [0.5, '#3c7a17'],
      [1, '#8dbf2e'],
    ]);
    const sunX = width * 0.85;
    const sunY = height * -0.05;
    glow(sunX, sunY, Math.max(width, height) * 0.8, [
      [0, 'rgba(245, 255, 180, .6)'],
      [0.35, 'rgba(190, 230, 80, .2)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);
    BLADES.forEach(blade => drawBlade(blade, time));
    shadeTop('4, 16, 2');
  }

  /* ---------- Orbit: sunrise over a blue planet ---------- */

  const STARS = scatter(220, 9, random => ({
    x: random(),
    y: random(),
    size: 0.4 + 1.1 * random() ** 3,
    phase: random() * FULL_CIRCLE,
  }));

  function drawStars(time) {
    ctx.fillStyle = '#dfeaff';
    STARS.forEach(star => {
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(time * 0.05 + star.phase);
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.size, 0, FULL_CIRCLE);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawPlanet(x, y, radius) {
    // the atmosphere shines outside the edge of the planet
    const air = radius * 1.12;
    fillScreen(ctx.createRadialGradient(x, y, radius * 0.99, x, y, air), [
      [0, 'rgba(120, 200, 255, .75)'],
      [0.25, 'rgba(50, 130, 240, .3)'],
      [1, 'rgba(20, 60, 160, 0)'],
    ]);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, FULL_CIRCLE);
    ctx.fillStyle = addStops(ctx.createRadialGradient(x, y, radius * 0.8, x, y, radius), [
      [0, '#020817'],
      [0.7, '#06204d'],
      [0.95, '#1560b0'],
      [1, '#9fdcff'],
    ]);
    ctx.fill();
  }

  function drawOrbit(time) {
    fillScreen(ctx.createLinearGradient(0, 0, width * 0.3, height), [
      [0, '#01030a'],
      [0.6, '#051430'],
      [1, '#0a2a5c'],
    ]);
    drawStars(time);
    const radius = Math.max(width, height) * 0.95;
    const planetX = width * 0.42;
    const planetY = height * 0.7 + radius;
    drawPlanet(planetX, planetY, radius);
    // the sun comes up on the edge of the planet
    const sunX = width * 0.74;
    const sunY = planetY - Math.sqrt(radius ** 2 - (sunX - planetX) ** 2);
    const pulse = 1 + 0.04 * Math.sin(time * 0.03);
    withLight(() => {
      glow(sunX, sunY, height * 0.75 * pulse, [
        [0, 'rgba(255, 255, 255, 1)'],
        [0.04, 'rgba(215, 240, 255, .85)'],
        [0.2, 'rgba(80, 160, 255, .3)'],
        [1, 'rgba(0, 0, 0, 0)'],
      ]);
      // a wide and flat streak of light, like in a lens
      ctx.save();
      ctx.translate(sunX, sunY);
      ctx.scale(1, 0.012);
      ctx.fillStyle = addStops(ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.5 * pulse), [
        [0, 'rgba(220, 240, 255, .9)'],
        [1, 'rgba(60, 130, 255, 0)'],
      ]);
      ctx.beginPath();
      ctx.arc(0, 0, width * 0.5 * pulse, 0, FULL_CIRCLE);
      ctx.fill();
      ctx.restore();
    });
  }

  /* ---------- Lake: a Finnish summer night ---------- */

  const HORIZON = 0.62;
  const SUN = { x: 0.66, y: 0.506 };
  const SKY = [
    [0, '#0f1740'],
    [0.3, '#34306f'],
    [0.55, '#7a4a8c'],
    [0.75, '#cf6f87'],
    [0.9, '#f7a673'],
    [1, '#ffd49a'],
  ];
  // each ridge from the farthest: height of the hills, tree size, distance between trees and colour
  const RIDGES = [
    { hills: 0.115, tree: 0, gap: 0.01, seed: 11, colour: '#a0658f' },
    { hills: 0.075, tree: 0.011, gap: 0.006, seed: 37, colour: '#6d4680' },
    { hills: 0.04, tree: 0.026, gap: 0.007, seed: 53, colour: '#3f2c5c' },
  ];
  // the dark points of land that frame the view: where they start and end, and their tallest tree
  const HEADLANDS = [
    { from: -0.05, to: 0.27, tree: 0.2, seed: 71 },
    { from: 0.8, to: 1.05, tree: 0.17, seed: 97 },
  ];
  const HEADLAND_COLOUR = '#151129';
  const CLOUD_LAYERS = [
    { count: 9, seed: 19, top: 0.1, bottom: 0.32, size: 0.2, speed: 0.05, rgb: '214, 130, 170', alpha: 0.1 },
    {
      count: 11,
      seed: 43,
      top: 0.34,
      bottom: 0.52,
      size: 0.16,
      speed: 0.09,
      rgb: '255, 196, 160',
      alpha: 0.13,
    },
  ];
  const MIST = {
    count: 12,
    seed: 83,
    top: 0.6,
    bottom: 0.625,
    size: 0.2,
    speed: -0.12,
    rgb: '255, 205, 200',
    alpha: 0.09,
  };
  const GLINTS = scatter(130, 61, random => ({
    x: random() + random() - 1,
    depth: random() ** 1.5,
    phase: random() * FULL_CIRCLE,
    speed: 0.08 + 0.12 * random(),
  }));
  const BIRDS = scatter(7, 29, random => ({ row: random(), phase: random() * FULL_CIRCLE }));
  const BIRD_ROUND = 1000; // frames from one passing flock to the next, a little over a minute

  /* A canvas of the size of the screen, or of its upper part, for things that are drawn only once */
  function createLayer(layerHeight, draw) {
    const layer = document.createElement('canvas');
    layer.width = canvas.width;
    layer.height = Math.ceil(layerHeight * (canvas.height / height));
    const pen = layer.getContext('2d');
    pen.scale(canvas.width / width, canvas.height / height);
    draw(pen);
    return layer;
  }

  /* An irregular but smooth line between 0 and 1 */
  function ridgeLine(u, seed) {
    const sum =
      0.5 * Math.sin(u * 5.1 + seed) +
      0.3 * Math.sin(u * 11.7 + seed * 2.3) +
      0.2 * Math.sin(u * 23.9 + seed * 3.1);
    return 0.5 + 0.5 * sum;
  }

  const DETAILED_TREE = 26; // pixels; lower trees are too far away for separate branches

  /* A spruce far away: a slim top with a ragged edge */
  function drawDistantSpruce(pen, x, groundY, treeHeight, random) {
    const halfWidth = treeHeight * (0.13 + 0.06 * random());
    const top = groundY - treeHeight;
    pen.beginPath();
    pen.moveTo(x, top);
    [1, -1].forEach(direction => {
      const parts = direction > 0 ? [0.3, 0.34, 0.6, 0.64, 1] : [1, 0.64, 0.6, 0.34, 0.3];
      const reaches = direction > 0 ? [0.4, 0.25, 0.75, 0.5, 1] : [1, 0.5, 0.75, 0.25, 0.4];
      parts.forEach((part, i) => pen.lineTo(x + direction * halfWidth * reaches[i], top + treeHeight * part));
    });
    pen.closePath();
    pen.fill();
  }

  /* One branch: it leaves the trunk, hangs down and lifts its tip, with twigs hanging from it */
  function drawBranch(pen, x, y, reach, droop, thickness, random) {
    const bendX = x + reach * 0.55;
    const bendY = y + droop * 0.9;
    const tipX = x + reach;
    const tipY = y + droop * 0.75;
    pen.beginPath();
    pen.moveTo(x, y - thickness);
    pen.quadraticCurveTo(bendX, bendY - thickness, tipX, tipY);
    pen.quadraticCurveTo(bendX, bendY + thickness * 1.6, x, y + thickness * 1.8);
    pen.closePath();
    pen.fill();
    pen.lineWidth = Math.max(0.6, thickness * 0.55);
    pen.beginPath();
    const twigs = Math.max(2, Math.round(Math.abs(reach) / 3));
    for (let i = 1; i <= twigs; i++) {
      const t = i / (twigs + 0.4);
      const twigX = (1 - t) ** 2 * x + 2 * t * (1 - t) * bendX + t ** 2 * tipX;
      const twigY = (1 - t) ** 2 * y + 2 * t * (1 - t) * bendY + t ** 2 * tipY;
      const length = thickness * (1.6 + 2.2 * random()) * (1 - 0.45 * t);
      pen.moveTo(twigX, twigY);
      pen.lineTo(twigX + Math.sign(reach) * length * 0.35, twigY + length);
    }
    pen.stroke();
  }

  function drawTrunk(pen, x, groundY, treeHeight, thickness) {
    pen.beginPath();
    pen.moveTo(x, groundY - treeHeight);
    pen.lineTo(x + thickness, groundY + 3);
    pen.lineTo(x - thickness, groundY + 3);
    pen.closePath();
    pen.fill();
  }

  function drawSpruce(pen, x, groundY, treeHeight, random) {
    const halfWidth = treeHeight * (0.13 + 0.06 * random());
    const branches = Math.round(9 + treeHeight / 5);
    const bare = 0.04 + 0.08 * random(); // the part of the trunk below the lowest branches
    drawTrunk(pen, x, groundY, treeHeight, treeHeight * 0.011);
    for (let i = 1; i <= branches; i++) {
      const part = i / branches;
      const y = groundY - treeHeight * (1 - part * (1 - bare));
      [1, -1].forEach(direction => {
        const reach = halfWidth * part ** 0.8 * (0.6 + 0.5 * random());
        const start = y + treeHeight * 0.012 * (random() - 0.5);
        drawBranch(
          pen,
          x,
          start,
          direction * reach,
          reach * (0.25 + 0.35 * part),
          treeHeight * 0.0085,
          random
        );
      });
    }
  }

  /* A pine: a tall bare trunk, a few bent branches and round tufts of needles at the top */
  function drawPine(pen, x, groundY, treeHeight, random) {
    drawTrunk(pen, x, groundY, treeHeight * 0.95, treeHeight * 0.013);
    pen.lineWidth = Math.max(1, treeHeight * 0.009);
    for (let i = 0; i < 9; i++) {
      const part = i / 8;
      const direction = i % 2 ? 1 : -1;
      const reach =
        treeHeight * (0.05 + 0.13 * Math.sin(Math.PI * (0.15 + 0.7 * part))) * (0.7 + 0.5 * random());
      const y = groundY - treeHeight * (0.58 + 0.38 * part);
      const tuftX = x + direction * reach;
      const tuftY = y - treeHeight * 0.035;
      pen.beginPath();
      pen.moveTo(x, y + treeHeight * 0.02);
      pen.quadraticCurveTo(x + direction * reach * 0.6, y + treeHeight * 0.015, tuftX, tuftY);
      pen.stroke();
      for (let spot = 0; spot < 9; spot++) {
        const radius = treeHeight * (0.014 + 0.02 * random());
        pen.beginPath();
        pen.ellipse(
          tuftX + (random() - 0.5) * treeHeight * 0.13,
          tuftY + (random() - 0.6) * treeHeight * 0.04,
          radius * 1.5,
          radius * 0.8,
          0,
          0,
          FULL_CIRCLE
        );
        pen.fill();
      }
    }
  }

  function drawRidge(pen, ridge, horizonY) {
    const random = seededRandom(ridge.seed);
    const groundAt = x => horizonY - ridge.hills * height * (0.12 + 0.88 * ridgeLine(x / width, ridge.seed));
    pen.fillStyle = ridge.colour;
    pen.beginPath();
    pen.moveTo(0, horizonY);
    for (let x = 0; x <= width + 4; x += 4) pen.lineTo(x, groundAt(x));
    pen.lineTo(width + 4, horizonY);
    pen.closePath();
    pen.fill();
    if (!ridge.tree) return;
    for (let x = 0; x < width; x += ridge.gap * height * (0.35 + 1.1 * random())) {
      drawDistantSpruce(pen, x, groundAt(x) + 2, ridge.tree * height * (0.4 + 0.6 * random()), random);
    }
  }

  function drawHeadland(pen, land, horizonY) {
    const random = seededRandom(land.seed);
    // 0 at the tips of the land and 1 where it is highest
    const rise = x =>
      Math.sin(Math.PI * Math.min(1, Math.max(0, (x / width - land.from) / (land.to - land.from))));
    const groundAt = x => horizonY - 0.035 * height * rise(x) ** 0.7;
    const start = Math.max(0, land.from) * width;
    const end = Math.min(1, land.to) * width;
    pen.fillStyle = pen.strokeStyle = HEADLAND_COLOUR;
    pen.beginPath();
    pen.moveTo(start, horizonY);
    for (let x = start; x <= end; x += 4) pen.lineTo(x, groundAt(x));
    pen.lineTo(end, horizonY);
    pen.closePath();
    pen.fill();
    for (let x = start; x < end; x += height * (0.008 + 0.026 * random())) {
      const size = land.tree * height * rise(x) ** 0.8 * (0.3 + 0.7 * random());
      const drawTree = size < DETAILED_TREE ? drawDistantSpruce : random() < 0.22 ? drawPine : drawSpruce;
      if (size > 6) drawTree(pen, x, groundAt(x) + 3, size, random);
    }
  }

  function drawLand(pen) {
    const horizonY = horizonLine();
    RIDGES.forEach(ridge => {
      drawRidge(pen, ridge, horizonY);
      // haze gathers at the foot of every ridge, which makes the next one look closer
      const haze = pen.createLinearGradient(0, horizonY - height * 0.07, 0, horizonY);
      haze.addColorStop(0, 'rgba(255, 180, 160, 0)');
      haze.addColorStop(1, 'rgba(255, 180, 160, .3)');
      pen.globalCompositeOperation = 'source-atop';
      pen.fillStyle = haze;
      pen.fillRect(0, 0, width, horizonY);
      pen.globalCompositeOperation = 'source-over';
    });
    HEADLANDS.forEach(land => drawHeadland(pen, land, horizonY));
  }

  /* Long and thin clouds of many soft spots; the layer continues seamlessly over its edges */
  function drawClouds(pen, layer) {
    const random = seededRandom(layer.seed);
    for (let i = 0; i < layer.count; i++) {
      const cloudX = random() * width;
      const cloudY = (layer.top + (layer.bottom - layer.top) * random()) * height;
      const length = layer.size * width * (0.5 + random());
      for (let spot = 0; spot < 16; spot++) {
        const along = random() + random() - 1;
        const radius = length * (0.16 + 0.24 * random()) * (1 - 0.6 * Math.abs(along));
        const x = cloudX + along * length;
        const y = cloudY + (random() - 0.5) * height * 0.016;
        [x - width, x, x + width].forEach(spotX => {
          pen.save();
          pen.translate(spotX, y);
          pen.scale(1, 0.075);
          pen.fillStyle = addStops(pen.createRadialGradient(0, 0, 0, 0, 0, radius), [
            [0, `rgba(${layer.rgb}, ${layer.alpha})`],
            [1, `rgba(${layer.rgb}, 0)`],
          ]);
          pen.fillRect(-radius, -radius, radius * 2, radius * 2);
          pen.restore();
        });
      }
    }
  }

  /* Remembers the still parts of a landscape until the size of the screen changes */
  function cacheLayers(build) {
    let layers;
    let builtFor = '';
    return () => {
      const size = `${canvas.width}x${canvas.height}`;
      if (size !== builtFor) {
        layers = build();
        builtFor = size;
      }
      return layers;
    };
  }

  const getLakeLayers = cacheLayers(() => {
    const skyHeight = height * (HORIZON + 0.05);
    return {
      land: createLayer(skyHeight, drawLand),
      clouds: CLOUD_LAYERS.map(layer => createLayer(skyHeight, pen => drawClouds(pen, layer))),
      mist: createLayer(skyHeight, pen => drawClouds(pen, MIST)),
      mirror: createLayer(skyHeight, () => {}), // filled again on every frame
    };
  });

  function drawLayer(layer, x = 0) {
    ctx.drawImage(layer, x, 0, width, layer.height * (height / canvas.height));
  }

  function drawDrifting(layer, distance) {
    const x = ((distance % width) + width) % width;
    drawLayer(layer, x);
    drawLayer(layer, x - width);
  }

  function drawBirds(time) {
    // the first flock comes soon after the page has opened
    const part = ((time + BIRD_ROUND * 0.1) % BIRD_ROUND) / BIRD_ROUND;
    const leaderX = width * (1.15 - 1.5 * part);
    const wing = height * 0.011;
    ctx.strokeStyle = 'rgba(20, 16, 44, .85)';
    ctx.lineWidth = Math.max(1.2, height * 0.0018);
    BIRDS.forEach((bird, i) => {
      // two arms of a V behind the leader
      const place = Math.ceil(i / 2);
      const arm = i % 2 ? 1 : -1;
      const x = leaderX + place * wing * 3.4;
      const y = height * (0.2 + 0.05 * Math.sin(part * 7)) + arm * place * wing * (1.1 + 0.5 * bird.row);
      const lift = wing * 0.75 * Math.sin(time * 0.55 + bird.phase);
      ctx.beginPath();
      ctx.moveTo(x - wing, y - lift);
      ctx.quadraticCurveTo(x - wing * 0.4, y - lift * 0.5 - wing * 0.15, x, y);
      ctx.quadraticCurveTo(x + wing * 0.4, y - lift * 0.5 - wing * 0.15, x + wing, y - lift);
      ctx.stroke();
    });
  }

  function drawLakeSky(time, layers) {
    const horizonY = horizonLine();
    fillScreen(ctx.createLinearGradient(0, 0, 0, horizonY), SKY);
    glow(SUN.x * width, SUN.y * height, height * 0.62, [
      [0, 'rgba(255, 236, 190, .85)'],
      [0.15, 'rgba(255, 200, 140, .45)'],
      [0.5, 'rgba(255, 150, 120, .14)'],
      [1, 'rgba(255, 140, 110, 0)'],
    ]);
    ctx.fillStyle = '#fff6da';
    ctx.beginPath();
    ctx.arc(SUN.x * width, SUN.y * height, height * 0.03, 0, FULL_CIRCLE);
    ctx.fill();
    layers.clouds.forEach((clouds, i) => drawDrifting(clouds, time * CLOUD_LAYERS[i].speed));
    drawBirds(time);
    drawLayer(layers.land);
    drawDrifting(layers.mist, time * MIST.speed);
  }

  /* The water mirrors what is already drawn above it, in thin slices that sway from side to side */
  function drawReflection(time, mirror) {
    const scale = canvas.height / height;
    const horizonY = Math.round(horizonLine() * scale);
    const depthPixels = canvas.height - horizonY;
    const sideways = canvas.width * 0.012; // a little wider than the screen, so no edge shows
    // from a copy, as reading the canvas that is being drawn on is very slow
    const mirrorPen = mirror.getContext('2d');
    mirrorPen.setTransform(1, 0, 0, 1, 0, 0);
    mirrorPen.drawImage(canvas, 0, 0);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let y = 0; y < depthPixels;) {
      const depth = y / depthPixels;
      const slice = Math.max(1, Math.round((1 + 3 * depth) * scale));
      const near = Math.sqrt(depth); // the waves look closer to each other far away
      const wave =
        0.5 * Math.sin(70 * near - time * 0.16) +
        0.35 * Math.sin(163 * near + time * 0.23) +
        0.3 * Math.sin(31 * near + time * 0.07);
      const shift = wave * sideways * 0.6 * (0.1 + 0.9 * depth);
      const source = Math.max(0, horizonY - y - slice);
      ctx.drawImage(
        mirror,
        0,
        source,
        canvas.width,
        slice,
        shift - sideways,
        horizonY + y,
        canvas.width + sideways * 2,
        slice
      );
      y += slice;
    }
    ctx.restore();
  }

  function drawWaterLight(time) {
    const horizonY = horizonLine();
    const waterHeight = height - horizonY;
    ctx.fillStyle = addStops(ctx.createLinearGradient(0, horizonY, 0, height), [
      [0, 'rgba(40, 28, 80, .12)'],
      [0.5, 'rgba(24, 20, 66, .4)'],
      [1, 'rgba(10, 12, 40, .72)'],
    ]);
    ctx.fillRect(0, horizonY, width, waterHeight);
    // the path of the sun glitters, wider towards the viewer
    ctx.fillStyle = '#ffdca4';
    GLINTS.forEach(glint => {
      const shine = Math.sin(time * glint.speed + glint.phase);
      if (shine <= 0) return;
      ctx.globalAlpha = 0.6 * shine * (1 - 0.55 * glint.depth);
      ctx.beginPath();
      ctx.ellipse(
        width * (SUN.x + glint.x * (0.018 + 0.1 * glint.depth)),
        horizonY + 3 + glint.depth * waterHeight,
        width * (0.003 + 0.016 * glint.depth) * (0.5 + 0.5 * shine),
        0.7 + 1.5 * glint.depth,
        0,
        0,
        FULL_CIRCLE
      );
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  /* A rowing boat and someone fishing; one unit is the half length of the boat */
  function traceBoat() {
    ctx.beginPath();
    ctx.moveTo(-1, -0.24);
    ctx.quadraticCurveTo(0, -0.1, 1, -0.28);
    ctx.quadraticCurveTo(0.8, 0.1, 0.5, 0.12);
    ctx.lineTo(-0.62, 0.12);
    ctx.quadraticCurveTo(-0.9, 0.05, -1, -0.24);
    // body, head and hat
    ctx.moveTo(0.02, -0.1);
    ctx.quadraticCurveTo(0, -0.55, 0.2, -0.6);
    ctx.quadraticCurveTo(0.42, -0.55, 0.42, -0.1);
    ctx.closePath();
    ctx.moveTo(0.31, -0.72);
    ctx.arc(0.2, -0.72, 0.11, 0, FULL_CIRCLE);
    ctx.moveTo(0.02, -0.76);
    ctx.lineTo(0.38, -0.76);
    ctx.lineTo(0.29, -0.88);
    ctx.lineTo(0.11, -0.88);
    ctx.closePath();
    ctx.fill();
    // the arm and the rod
    ctx.beginPath();
    ctx.moveTo(0.18, -0.44);
    ctx.lineTo(-0.16, -0.36);
    ctx.lineWidth = 0.09;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-0.1, -0.34);
    ctx.quadraticCurveTo(-0.8, -0.85, -1.45, -0.92);
    ctx.lineWidth = 0.025;
    ctx.stroke();
  }

  function drawBoat(time) {
    const size = height * 0.055;
    const x = width * (0.9 + 0.012 * Math.sin(time * 0.006));
    const y = height * 0.83;
    const bob = size * 0.035 * Math.sin(time * 0.09);
    const tilt = 0.022 * Math.sin(time * 0.07);
    // rings spread from the float at the end of the line
    const floatX = x - size * 1.45;
    ctx.strokeStyle = '#ffdcb4';
    ctx.lineWidth = 1;
    [0, 0.5].forEach(offset => {
      const ring = (time / 70 + offset) % 1;
      ctx.globalAlpha = 0.4 * (1 - ring);
      ctx.beginPath();
      ctx.ellipse(
        floatX,
        y + size * 0.12,
        size * (0.05 + 0.6 * ring),
        size * (0.01 + 0.11 * ring),
        0,
        0,
        FULL_CIRCLE
      );
      ctx.stroke();
    });
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(floatX, y + bob - size * 0.92);
    ctx.lineTo(floatX, y + size * 0.12);
    ctx.stroke();

    const paint = (direction, alpha) => {
      ctx.save();
      ctx.translate(x, y + size * 0.1);
      ctx.scale(size, size * direction);
      ctx.translate(0, -0.1 + (bob / size) * direction);
      ctx.rotate(tilt * direction);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ctx.strokeStyle = '#0d0b1e';
      traceBoat();
      ctx.restore();
    };
    paint(-0.8, 0.4); // the reflection
    paint(1, 1);
    ctx.globalAlpha = 1;
  }

  function drawLake(time) {
    const layers = getLakeLayers();
    drawLakeSky(time, layers);
    drawReflection(time, layers.mirror);
    drawWaterLight(time);
    drawBoat(time);
    shadeTop('8, 8, 30');
  }

  /* A whole pixel, or a thin line would show between the shore and the water */
  function horizonLine() {
    return Math.round(HORIZON * height);
  }

  /* ---------- Snowfall: fells and spruces in black, white and grey ---------- */

  const SNOW_LINE = 0.7; // where the snowy ground meets the fells
  // from the farthest: the middle, half width and height of each fell, and how dark it is
  const FELLS = [
    { x: 0.1, half: 0.3, high: 0.25, snow: '#b9bcc0', rock: '#8e9297', seed: 5 },
    { x: 0.93, half: 0.32, high: 0.29, snow: '#bdc0c4', rock: '#8b8f94', seed: 17 },
    { x: 0.62, half: 0.3, high: 0.36, snow: '#d9dbde', rock: '#777b80', seed: 31 },
    { x: 0.33, half: 0.26, high: 0.26, snow: '#d0d2d5', rock: '#6d7176', seed: 47 },
  ];
  // rows of trees from the farthest: ground, tree size, distance between trees and colour
  const TREE_ROWS = [
    { ground: 0.7, tree: 0.03, gap: 0.006, colour: '#85898e', seed: 13 },
    { ground: 0.725, tree: 0.05, gap: 0.013, colour: '#54575c', seed: 59 },
  ];
  // groups of tall trees: from and to, ground and the tallest tree
  const GROVES = [
    { from: -0.03, to: 0.25, ground: 0.84, tree: 0.42, seed: 7 },
    { from: 0.8, to: 1.04, ground: 0.87, tree: 0.46, seed: 33 },
  ];
  const TREE_BLACK = '#0c0d0f';
  const FOG = {
    count: 12,
    seed: 91,
    top: 0.6,
    bottom: 0.72,
    size: 0.28,
    speed: 0.1,
    rgb: '222, 225, 228',
    alpha: 0.085,
  };
  const FLAKES = scatter(240, 101, random => ({
    x: random(),
    y: random(),
    near: random() ** 2.2,
    phase: random() * FULL_CIRCLE,
  }));

  /* The left and right slope of a fell, with a ragged outline */
  function drawFell(pen, fell) {
    const random = seededRandom(fell.seed);
    const baseY = height * (SNOW_LINE + 0.02);
    const peakX = fell.x * width;
    const high = fell.high * height;
    const half = fell.half * width;
    const steps = 26;
    const slope = direction =>
      Array.from({ length: steps + 1 }, (_, i) => {
        const part = i / steps;
        const ragged = (random() - 0.5) * high * 0.055 * Math.sin(Math.PI * part);
        return [peakX + direction * half * part, baseY - high * (1 - part) ** 1.35 + ragged];
      });
    const left = slope(-1);
    const right = slope(1);
    pen.fillStyle = fell.snow;
    pen.beginPath();
    [...left.reverse(), ...right].forEach(([x, y]) => pen.lineTo(x, y));
    pen.closePath();
    pen.fill();
    // the side in the shadow, with a ridge that winds down from the top
    pen.fillStyle = fell.rock;
    pen.beginPath();
    right.forEach(([x, y]) => pen.lineTo(x, y));
    for (let i = steps; i >= 0; i--) {
      const part = i / steps;
      const winding = 0.05 * Math.sin(part * 9 + fell.seed) + 0.035 * (random() - 0.5);
      const x = peakX + half * (0.14 * part + winding * Math.sqrt(part));
      pen.lineTo(x, baseY - high * (1 - part));
    }
    pen.closePath();
    pen.fill();
    // bare rock shows through the snow in a few streaks
    pen.globalAlpha = 0.5;
    for (let i = 0; i < 16; i++) {
      const part = 0.15 + 0.6 * random();
      const x = peakX - half * part * (0.15 + 0.6 * random());
      const y = baseY - high * (1 - part) ** 1.35 + high * 0.05;
      const length = high * (0.05 + 0.13 * random());
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x - length * 0.55, y + length);
      pen.lineTo(x - length * 0.1, y + length * 0.55);
      pen.closePath();
      pen.fill();
    }
    pen.globalAlpha = 1;
  }

  function drawFog(pen, top, bottom, alpha) {
    pen.fillStyle = addStops(pen.createLinearGradient(0, top * height, 0, bottom * height), [
      [0, 'rgba(214, 217, 220, 0)'],
      [1, `rgba(214, 217, 220, ${alpha})`],
    ]);
    pen.fillRect(0, top * height, width, (bottom - top) * height);
  }

  /* A black tree over a white one that is a little higher leaves snow on every branch */
  function drawSnowySpruce(pen, x, groundY, treeHeight, seed) {
    const snowDepth = Math.max(1, treeHeight * 0.007);
    [
      ['#e4e6e8', -snowDepth],
      [TREE_BLACK, 0],
    ].forEach(([colour, shift]) => {
      pen.fillStyle = pen.strokeStyle = colour;
      drawSpruce(pen, x, groundY + shift, treeHeight, seededRandom(seed));
    });
  }

  function drawSnowyGround(pen, top, colours) {
    pen.fillStyle = addStops(pen.createLinearGradient(0, top * height, 0, height), colours);
    pen.beginPath();
    pen.moveTo(0, height);
    for (let x = 0; x <= width + 8; x += 8) {
      const drift = Math.sin((x / width) * 7 + top * 40) + 0.5 * Math.sin((x / width) * 15 + top * 90);
      pen.lineTo(x, height * (top + 0.009 * drift));
    }
    pen.lineTo(width + 8, height);
    pen.closePath();
    pen.fill();
  }

  function drawWinterLand(pen) {
    FELLS.forEach(fell => {
      drawFell(pen, fell);
      drawFog(pen, SNOW_LINE - 0.17, SNOW_LINE + 0.02, 0.45);
    });
    TREE_ROWS.forEach(row => {
      const random = seededRandom(row.seed);
      pen.fillStyle = row.colour;
      for (let x = 0; x < width; x += row.gap * height * (0.4 + 1.3 * random())) {
        drawDistantSpruce(
          pen,
          x,
          height * (row.ground + 0.015),
          row.tree * height * (0.4 + 0.6 * random()),
          random
        );
      }
      drawFog(pen, row.ground - 0.05, row.ground + 0.015, 0.4);
    });
    drawSnowyGround(pen, 0.725, [
      [0, '#d3d5d8'],
      [0.5, '#aeb1b5'],
      [1, '#7f8387'],
    ]);
    GROVES.forEach(grove => {
      const random = seededRandom(grove.seed);
      const trees = Array.from({ length: 13 }, () => ({
        x: grove.from + (grove.to - grove.from) * random(),
        nearness: random(),
        size: 0.45 + 0.55 * random(),
        seed: Math.ceil(random() * 100000),
      }));
      // the farthest first, so the near ones stand in front
      trees
        .sort((a, b) => a.nearness - b.nearness)
        .forEach(tree => {
          const groundY = height * (grove.ground - 0.07 + 0.09 * tree.nearness);
          const size = grove.tree * height * tree.size * (0.55 + 0.45 * tree.nearness);
          drawSnowySpruce(pen, tree.x * width, groundY, size, tree.seed);
        });
    });
    drawSnowyGround(pen, 0.86, [
      [0, '#c3c6c9'],
      [0.35, '#94989c'],
      [1, '#55585c'],
    ]);
  }

  const getSnowLayers = cacheLayers(() => ({
    land: createLayer(height, drawWinterLand),
    fog: createLayer(height, pen => drawClouds(pen, FOG)),
  }));

  function drawFlakes(time) {
    ctx.fillStyle = '#ffffff';
    FLAKES.forEach(flake => {
      const fall = (flake.y + time * (0.0011 + 0.0028 * flake.near)) % 1;
      const sway = 0.008 * Math.sin(time * 0.035 + flake.phase) + time * 0.00025 * (0.4 + flake.near);
      const x = (((flake.x + sway) % 1) + 1) % 1;
      ctx.globalAlpha = 0.4 + 0.5 * flake.near;
      ctx.beginPath();
      ctx.arc(
        x * width,
        (fall * 1.04 - 0.02) * height,
        height * (0.001 + 0.0032 * flake.near),
        0,
        FULL_CIRCLE
      );
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawSnowfall(time) {
    const layers = getSnowLayers();
    fillScreen(ctx.createLinearGradient(0, 0, 0, height * SNOW_LINE), [
      [0, '#111214'],
      [0.35, '#34373b'],
      [0.7, '#777b80'],
      [1, '#c4c7ca'],
    ]);
    shadeTop('8, 9, 10');
    // the moon behind thin clouds
    glow(width * 0.8, height * 0.17, height * 0.42, [
      [0, 'rgba(255, 255, 255, .95)'],
      [0.075, 'rgba(250, 251, 252, .85)'],
      [0.095, 'rgba(225, 228, 231, .34)'],
      [0.4, 'rgba(200, 204, 208, .11)'],
      [1, 'rgba(200, 204, 208, 0)'],
    ]);
    drawLayer(layers.land);
    drawDrifting(layers.fog, time * FOG.speed);
    drawFlakes(time);
  }

  /* ---------- Dandelion: white, with seeds in the wind ---------- */

  // the middle and radius of each clock, and where its stem leaves the screen
  const CLOCKS = [
    { x: 0.73, y: 0.7, radius: 0.1, root: 0.78, seeds: 90, seed: 3, colour: '#a9aeb3' },
    { x: 0.94, y: 0.6, radius: 0.13, root: 0.9, seeds: 110, seed: 21, colour: '#969ba1' },
    { x: 0.84, y: 0.43, radius: 0.19, root: 0.85, seeds: 150, seed: 8, colour: '#7b8187' },
  ];
  const CLOCK_LAYER_HEIGHT = 1.05; // a little below the screen, so the swaying stems do not come loose
  const FLYING_SEEDS = scatter(30, 73, random => ({
    x: random(),
    y: random(),
    near: random(),
    phase: random() * FULL_CIRCLE,
  }));
  const PALE_LIGHTS = scatter(16, 39, random => ({
    x: random(),
    y: random(),
    radius: 0.04 + 0.12 * random(),
    phase: random() * FULL_CIRCLE,
  }));

  /* One seed with its parachute of thin hairs; it starts at 0, 0 and points up */
  function traceSeed(pen, length, hairs) {
    pen.moveTo(0, 0);
    pen.lineTo(0, -length);
    for (let i = 0; i < hairs; i++) {
      const angle = ((i / (hairs - 1)) * 2 - 1) * 1.15;
      pen.moveTo(0, -length);
      pen.quadraticCurveTo(
        Math.sin(angle) * length * 0.2,
        -length - Math.cos(angle) * length * 0.12,
        Math.sin(angle) * length * 0.42,
        -length - Math.cos(angle) * length * 0.36
      );
    }
  }

  function drawClock(pen, clock) {
    const random = seededRandom(clock.seed);
    const x = clock.x * width;
    const y = clock.y * height;
    const radius = clock.radius * height;
    pen.strokeStyle = pen.fillStyle = clock.colour;
    pen.lineCap = 'round';
    pen.lineWidth = Math.max(1.5, radius * 0.035);
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(x, y + (height - y) * 0.6, clock.root * width, height * CLOCK_LAYER_HEIGHT);
    pen.stroke();
    pen.lineWidth = Math.max(0.5, radius * 0.0045);
    for (let i = 0; i < clock.seeds; i++) {
      pen.save();
      pen.translate(x, y);
      pen.rotate(random() * FULL_CIRCLE);
      // seeds that point towards the viewer look shorter
      const length = radius * 0.74 * Math.sqrt(0.15 + 0.85 * random());
      pen.globalAlpha = 0.35 + 0.5 * random();
      pen.beginPath();
      traceSeed(pen, length, 11);
      pen.stroke();
      pen.restore();
    }
    pen.beginPath();
    pen.arc(x, y, radius * 0.1, 0, FULL_CIRCLE);
    pen.fill();
  }

  const getClockLayer = cacheLayers(() =>
    createLayer(height * CLOCK_LAYER_HEIGHT, pen => CLOCKS.forEach(clock => drawClock(pen, clock)))
  );

  function drawFlyingSeed(seed, time) {
    const speed = 0.0007 + 0.0011 * seed.near;
    // the wind blows from the clocks on the right to the left and a little upwards
    const x = (((seed.x - time * speed) % 1.1) + 1.1) % 1.1;
    const y =
      (((seed.y - time * speed * 0.25 + 0.02 * Math.sin(time * 0.03 + seed.phase)) % 1.1) + 1.1) % 1.1;
    ctx.save();
    ctx.translate((x - 0.05) * width, (y - 0.05) * height);
    ctx.rotate(-0.45 + 0.35 * Math.sin(time * 0.025 + seed.phase));
    ctx.strokeStyle = ctx.fillStyle = `rgba(92, 98, 105, ${0.3 + 0.5 * seed.near})`;
    ctx.lineWidth = 0.6 + 0.5 * seed.near;
    const length = height * (0.018 + 0.03 * seed.near);
    ctx.beginPath();
    traceSeed(ctx, length, 9);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, length * 0.06, length * 0.035, length * 0.1, 0, 0, FULL_CIRCLE);
    ctx.fill();
    ctx.restore();
  }

  function drawDandelion(time) {
    fillScreen(ctx.createLinearGradient(0, 0, width * 0.3, height), [
      [0, '#ffffff'],
      [0.55, '#f1f3f4'],
      [1, '#d3d7db'],
    ]);
    PALE_LIGHTS.forEach(light => {
      const x = width * (light.x + 0.02 * Math.sin(time * 0.007 + light.phase));
      const y = height * light.y;
      const radius = height * light.radius;
      ctx.fillStyle = addStops(ctx.createRadialGradient(x, y, 0, x, y, radius), [
        [0, 'rgba(255, 255, 255, .5)'],
        [0.9, 'rgba(255, 255, 255, .65)'],
        [1, 'rgba(255, 255, 255, 0)'],
      ]);
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, FULL_CIRCLE);
      ctx.fill();
    });
    ctx.save();
    ctx.translate(width * 0.85, height * CLOCK_LAYER_HEIGHT);
    ctx.rotate(0.012 * Math.sin(time * 0.03) + 0.006 * Math.sin(time * 0.071));
    ctx.translate(-width * 0.85, -height * CLOCK_LAYER_HEIGHT);
    drawLayer(getClockLayer());
    ctx.restore();
    FLYING_SEEDS.forEach(seed => drawFlyingSeed(seed, time));
  }

  /* ---------- Rain: drops on black water ---------- */

  const DROPS = scatter(44, 57, random => ({
    period: 70 + 90 * random(),
    offset: random() * 160,
    seed: Math.ceil(random() * 100000),
  }));
  const FALL_PART = 0.1; // the part of its time a drop spends falling; then the rings spread

  function drawFallingDrop(x, y, size, fall) {
    const tail = height * 0.09 * size;
    const dropY = y - (1 - fall) * height * 0.55;
    ctx.strokeStyle = addStops(ctx.createLinearGradient(0, dropY - tail, 0, dropY), [
      [0, 'rgba(200, 204, 208, 0)'],
      [1, `rgba(225, 228, 231, ${0.5 * size})`],
    ]);
    ctx.lineWidth = 0.6 + size;
    ctx.beginPath();
    ctx.moveTo(x, dropY - tail);
    ctx.lineTo(x, dropY);
    ctx.stroke();
  }

  function drawRings(x, y, size, spread) {
    const fullRadius = height * 0.24 * size;
    // the outer rings start first; every ring is a little later and smaller
    [0, 0.13, 0.26].forEach((delay, i) => {
      const part = (spread - delay) / (1 - delay);
      if (part <= 0) return;
      const radius = fullRadius * (1 - 0.2 * i) * Math.sqrt(part);
      const alpha = 0.62 * (1 - part) ** 1.6 * (1 - 0.22 * i);
      // brighter on the far side, where the water catches the light
      ctx.strokeStyle = addStops(ctx.createLinearGradient(0, y - radius * 0.3, 0, y + radius * 0.3), [
        [0, `rgba(235, 238, 241, ${alpha})`],
        [1, `rgba(150, 155, 161, ${alpha * 0.45})`],
      ]);
      ctx.lineWidth = (0.7 + 2.2 * size) * (1 - 0.6 * part);
      ctx.beginPath();
      ctx.ellipse(x, y, radius, radius * 0.3, 0, 0, FULL_CIRCLE);
      ctx.stroke();
    });
  }

  function drawRain(time) {
    fillScreen(ctx.createLinearGradient(0, 0, 0, height), [
      [0, '#000000'],
      [0.45, '#08090a'],
      [0.75, '#15171a'],
      [1, '#050506'],
    ]);
    // a dim light far away on the water
    ctx.save();
    ctx.translate(width * 0.62, height * 0.6);
    ctx.scale(1, 0.32);
    ctx.fillStyle = addStops(ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.55), [
      [0, 'rgba(170, 176, 183, .3)'],
      [0.5, 'rgba(120, 126, 133, .1)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);
    ctx.fillRect(-width, -height * 2, width * 2, height * 4);
    ctx.restore();
    DROPS.forEach(drop => {
      const rounds = (time + drop.offset) / drop.period;
      const round = Math.floor(rounds);
      const part = rounds - round;
      // a new place on every round
      const random = seededRandom(drop.seed + round * 7919);
      random();
      const depth = random();
      const x = random() * width;
      const y = height * (0.42 + 0.56 * depth);
      const size = 0.25 + 0.75 * depth;
      if (part < FALL_PART) drawFallingDrop(x, y, size, part / FALL_PART);
      else drawRings(x, y, size, (part - FALL_PART) / (1 - FALL_PART));
    });
  }

  /* ---------- choosing and showing ---------- */

  // the first one is the default; "edge" shows behind the page when it is scrolled past its end
  const WALLPAPERS = [
    { id: 'dandelion', name: 'Dandelion', edge: '#ffffff', tone: 'light', draw: drawDandelion },
    { id: 'bubbles', name: 'Bubbles', edge: '#04203f', draw: drawBubbles },
    { id: 'ember', name: 'Ember', edge: '#2a140a', draw: drawEmber },
    { id: 'violet', name: 'Violet', edge: '#1a0d2e', draw: drawViolet },
    { id: 'meadow', name: 'Meadow', edge: '#12350c', draw: drawMeadow },
    { id: 'orbit', name: 'Orbit', edge: '#01030a', draw: drawOrbit },
    { id: 'lake', name: 'Summer night', edge: '#141a44', draw: drawLake },
    { id: 'snow', name: 'Snowfall', edge: '#111214', draw: drawSnowfall },
    { id: 'rain', name: 'Rain', edge: '#000000', draw: drawRain },
  ];
  let current = WALLPAPERS[0];
  let time = 0;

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
      current.draw(time);
    },
  });

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO);
    width = innerWidth;
    height = innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function animate() {
    let lastDraw = 0;
    const loop = now => {
      if (now - lastDraw > FRAME_MS) {
        time++;
        current.draw(time);
        lastDraw = now;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  let resizeTimer;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      current.draw(time);
    }, RESIZE_DELAY_MS);
  });

  resize();
  setting.connect();
  if (!still) animate();
})();
