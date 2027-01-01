/* Desktop: folders of windows you can focus, drag, minimise, maximise and close, with a taskbar and a menu */
(() => {
  const wins = document.getElementById('wins'),
    tasks = document.getElementById('tasks');
  const all = [...wins.querySelectorAll('.win')];
  const small = matchMedia('(max-width: 899px), (max-height: 680px)');
  const inOpenFolder = w => w.dataset.folders.split(' ').includes(wins.dataset.folder);
  let z = 10;
  const btn = new Map();
  /* KDE shows a picture on the taskbar button. Lazy, so the others do not load it. */
  function pictureOf(w) {
    const shot = w.querySelector('.shot img');
    const picture = document.createElement('img');
    picture.className = 'picture';
    picture.alt = '';
    picture.loading = 'lazy';
    picture.src = shot ? shot.getAttribute('src') : 'favicon.svg';
    return picture;
  }
  function nameOf(w) {
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = w.dataset.title;
    return name;
  }
  all.forEach(w => {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = w.dataset.title;
    b.append(pictureOf(w), nameOf(w));
    b.addEventListener('click', () =>
      w.hidden || !w.classList.contains('active') ? show(w) : hide(w, false)
    );
    tasks.append(b);
    btn.set(w, b);
  });
  function focus(w) {
    all.forEach(o => {
      o.classList.toggle('active', o === w);
      btn.get(o).classList.toggle('on', o === w && !o.hidden);
    });
    w.style.zIndex = ++z;
  }
  /* A press on the wallpaper or an empty spot of the taskbar leaves no window active */
  addEventListener('pointerdown', e => {
    if (e.target.closest('.win, [data-win], .tasks button')) return;
    all.forEach(o => {
      o.classList.remove('active');
      btn.get(o).classList.remove('on');
    });
  });
  function show(w) {
    w.hidden = false;
    btn.get(w).hidden = false;
    focus(w);
    if (small.matches) w.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  /* minimise keeps the taskbar button; close removes it until the window is opened again */
  function hide(w, closed) {
    free();
    w.hidden = true;
    btn.get(w).hidden = closed;
    w.classList.remove('active', 'max');
    btn.get(w).classList.remove('on');
    const top = all.filter(o => !o.hidden).sort((a, b) => (b.style.zIndex || 0) - (a.style.zIndex || 0))[0];
    if (top) focus(top);
  }
  /* The first drag or close pins every window where it is, so the rest stay put */
  function free() {
    if (small.matches || wins.classList.contains('free')) return;
    const box = wins.getBoundingClientRect();
    const at = all.filter(inOpenFolder).map(w => [w, w.getBoundingClientRect()]);
    wins.style.height = `${box.height}px`;
    at.forEach(([w, r]) =>
      Object.assign(w.style, {
        left: `${r.left - box.left}px`,
        top: `${r.top - box.top}px`,
        width: `${r.width}px`,
      })
    );
    wins.classList.add('free');
  }
  /* Back to the places of the layout */
  function unpin() {
    wins.classList.remove('free');
    wins.style.height = '';
    all.forEach(w => Object.assign(w.style, { left: '', top: '', width: '' }));
  }
  /* Narrow the windows until they all fit on the desktop without scrolling */
  function fit() {
    wins.style.maxWidth = '';
    wins.style.removeProperty('--u');
    wins.style.removeProperty('--ar');
    if (small.matches || wins.classList.contains('free')) return;
    const desk = wins.parentElement,
      cs = getComputedStyle(desk);
    const room = desk.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 10;
    // smaller text and flatter pictures first
    for (let i = 0; i <= 14; i++) {
      wins.style.setProperty('--u', `${16 - 0.4 * i}px`);
      wins.style.setProperty('--ar', `${16 / 9 + 0.09 * i}`);
      if (wins.offsetHeight <= room) return;
    }
    // then narrower windows, but only while that helps: in a narrow one the text takes more lines
    let best = wins.offsetHeight;
    for (let w = wins.offsetWidth * 0.96; best > room && w > 760; w *= 0.96) {
      const before = wins.style.maxWidth;
      wins.style.maxWidth = `${w}px`;
      if (wins.offsetHeight >= best) {
        wins.style.maxWidth = before;
        return;
      }
      best = wins.offsetHeight;
    }
  }
  document.fonts && document.fonts.ready.then(fit);
  ['resize', 'desktopchange'].forEach(change =>
    addEventListener(change, () => {
      unpin();
      fit();
    })
  );
  all.forEach(w => {
    w.addEventListener('pointerdown', () => focus(w));
    w.querySelector('.ctl').addEventListener('click', e => {
      const act = e.target.dataset.act;
      if (act === 'min' || act === 'close') hide(w, act === 'close');
      if (act === 'max') {
        w.classList.toggle('max');
        focus(w);
      }
    });
    const bar = w.querySelector('.bar');
    bar.addEventListener('dblclick', e => {
      if (!e.target.closest('.ctl')) w.classList.toggle('max');
    });
    bar.addEventListener('pointerdown', e => {
      if (e.target.closest('.ctl') || small.matches || w.classList.contains('max')) return;
      free();
      const desk = document.querySelector('.desk').getBoundingClientRect(),
        box = wins.getBoundingClientRect();
      const sx = e.clientX - w.offsetLeft,
        sy = e.clientY - w.offsetTop;
      bar.setPointerCapture(e.pointerId);
      const move = m => {
        const x = Math.min(
          Math.max(m.clientX - sx, desk.left - box.left - w.offsetWidth + 80),
          desk.right - box.left - 80
        );
        const y = Math.min(Math.max(m.clientY - sy, desk.top - box.top), desk.bottom - box.top - 30);
        w.style.left = `${x}px`;
        w.style.top = `${y}px`;
      };
      const up = () => {
        bar.removeEventListener('pointermove', move);
        bar.removeEventListener('pointerup', up);
      };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', up);
    });
  });
  document.querySelectorAll('[data-win]').forEach(el =>
    el.addEventListener('click', () => {
      show(document.getElementById(el.dataset.win));
      closeMenu();
    })
  );
  const reopen = () => all.filter(w => w.hidden && inOpenFolder(w)).forEach(show);
  document.getElementById('reopen').addEventListener('click', () => {
    reopen();
    closeMenu();
  });
  /* The icon of the folder that is already open brings back its closed windows */
  document.querySelectorAll('[data-open-folder]').forEach(icon =>
    icon.addEventListener('click', () => {
      if (icon.dataset.openFolder === wins.dataset.folder) reopen();
    })
  );

  /* Start menu */
  const start = document.getElementById('start'),
    menu = document.getElementById('menu');
  const closeMenu = () => {
    menu.hidden = true;
    start.setAttribute('aria-expanded', 'false');
  };
  start.addEventListener('click', e => {
    e.stopPropagation();
    menu.hidden = !menu.hidden;
    start.setAttribute('aria-expanded', String(!menu.hidden));
  });
  addEventListener('click', e => {
    if (!menu.contains(e.target)) closeMenu();
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') closeMenu();
  });

  /* Folders: the address (#games or #software) tells which one is open, so a folder can be linked to and
     the back button works. The first one is the default. */
  const FOLDERS = [
    { id: 'software', name: 'Software' },
    { id: 'games', name: 'Games' },
  ];
  const folderHeading = document.getElementById('folder-menu');
  function listInMenu(projects) {
    menu.querySelectorAll('.project').forEach(row => row.remove());
    const rows = projects.map(w => {
      const row = document.createElement('li');
      const link = document.createElement('a');
      row.className = 'project';
      row.setAttribute('role', 'presentation');
      link.href = w.querySelector('.btn.play').href;
      link.target = '_blank';
      link.rel = 'noopener';
      link.setAttribute('role', 'menuitem');
      link.textContent = w.dataset.title;
      row.append(link);
      return row;
    });
    folderHeading.after(...rows);
  }
  function openFolder(folder) {
    unpin();
    wins.dataset.folder = folder.id;
    all.forEach(w => {
      w.hidden = !inOpenFolder(w);
      btn.get(w).hidden = w.hidden;
      w.classList.remove('max');
      w.style.zIndex = '';
    });
    const open = all.filter(inOpenFolder);
    open.forEach((w, index) => (w.dataset.place = index + 1));
    wins.querySelectorAll('.folder-name').forEach(el => (el.textContent = folder.id));
    document.querySelectorAll('[data-open-folder]').forEach(icon => {
      if (icon.dataset.openFolder === folder.id) icon.setAttribute('aria-current', 'true');
      else icon.removeAttribute('aria-current');
    });
    folderHeading.textContent = folder.name;
    listInMenu(open.filter(w => !w.classList.contains('readme')));
    focus(document.getElementById('w-readme'));
    fit();
  }
  const openFromAddress = () =>
    openFolder(FOLDERS.find(({ id }) => `#${id}` === location.hash) || FOLDERS[0]);
  addEventListener('hashchange', () => {
    openFromAddress();
    closeMenu();
  });
  openFromAddress();

  /* Clock */
  const clock = document.getElementById('clock');
  const tick = () => {
    const d = new Date();
    clock.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    clock.dateTime = d.toISOString();
  };
  tick();
  setInterval(tick, 15000);
})();
