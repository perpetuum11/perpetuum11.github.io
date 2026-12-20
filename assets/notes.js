// Recordings: only one plays at a time, the one most in view. Paired recordings take
// turns. Every recording has a play/pause button; people who prefer reduced motion start
// them themselves. Without JavaScript the videos keep their native controls.
(() => {
  const vids = [...document.querySelectorAll('video[data-player]')];
  if (!vids.length) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const groups = new Map();
  let active = null;

  const play = (v) => { const p = v.play(); if (p) p.catch(() => {}); };
  const pauseAllExcept = (keep) => { for (const v of vids) if (v !== keep && !v.paused) v.pause(); };

  for (const v of vids) {
    const fig = v.closest('figure') || v.parentElement;
    if (!groups.has(fig)) groups.set(fig, { videos: [], current: 0, seen: 0, userPaused: false, manual: false });
    const g = groups.get(fig);
    g.videos.push(v);

    v.removeAttribute('controls');
    v.loop = false;
    v.muted = true;

    const wrap = document.createElement('div');
    wrap.className = 'player';
    v.before(wrap);
    wrap.append(v);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'player-btn';
    const name = v.getAttribute('aria-label') || 'recording';
    const label = () => btn.setAttribute('aria-label', `${v.paused ? 'Play' : 'Pause'}: ${name}`);
    label();
    wrap.append(btn);

    v.addEventListener('play', () => { wrap.classList.add('is-playing'); label(); });
    v.addEventListener('pause', () => { wrap.classList.remove('is-playing'); label(); });
    v.addEventListener('ended', () => {
      if (reduce || active !== g) return;
      g.current = (g.videos.indexOf(v) + 1) % g.videos.length;
      const next = g.videos[g.current];
      if (next !== v) v.currentTime = 0;
      next.currentTime = 0;
      play(next);
    });

    btn.addEventListener('click', () => {
      if (v.paused) {
        g.current = g.videos.indexOf(v);
        g.userPaused = false;
        g.manual = true;
        active = g;
        pauseAllExcept(v);
        play(v);
      } else {
        g.userPaused = true;
        g.manual = false;
        v.pause();
      }
    });
  }

  if (reduce) return;

  // How much of a group is on screen, relative to the most that could be
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const g = groups.get(e.target);
      const most = Math.min(e.boundingClientRect.height, e.rootBounds ? e.rootBounds.height : window.innerHeight);
      g.seen = e.isIntersecting && most > 0 ? e.intersectionRect.height / most : 0;
      if (!e.isIntersecting) { g.userPaused = false; g.manual = false; }
    }
    choose();
  }, { threshold: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1] });
  for (const fig of groups.keys()) io.observe(fig);

  function choose() {
    let best = null;
    for (const g of groups.values()) {
      if (g.userPaused || g.seen < 0.5) continue;
      if (!best || g.seen > best.seen) best = g;
    }
    // A recording someone started by hand keeps playing while it's still on screen
    if (active && active.manual && active.seen > 0.15) best = active;
    if (best === active && best && !best.videos[best.current].paused) return;
    active = best;
    const keep = best ? best.videos[best.current] : null;
    pauseAllExcept(keep);
    if (keep && keep.paused) play(keep);
  }
})();

// Before/after comparison: drag anywhere on the image, or use the arrow keys on the range input.
(() => {
  for (const frame of document.querySelectorAll('.compare-frame')) {
    const range = frame.querySelector('.compare-range');
    if (!range) continue;
    const leftLabel = frame.querySelector('.compare-left');
    const rightLabel = frame.querySelector('.compare-right');
    const set = () => {
      frame.style.setProperty('--pos', `${range.value}%`);
      // A label fades out once the line reaches it
      const x = (range.value / 100) * frame.clientWidth;
      if (leftLabel) leftLabel.classList.toggle('is-covered', x < leftLabel.offsetLeft + leftLabel.offsetWidth);
      if (rightLabel) rightLabel.classList.toggle('is-covered', x > rightLabel.offsetLeft);
    };
    window.addEventListener('resize', set);
    const fromPointer = (e) => {
      const r = frame.getBoundingClientRect();
      const pct = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
      range.value = Math.round(pct);
      set();
    };
    let dragging = false;
    frame.addEventListener('pointerdown', (e) => {
      dragging = true;
      frame.setPointerCapture(e.pointerId);
      // On touch, wait for a sideways move so a vertical scroll doesn't jump the line
      if (e.pointerType !== 'touch') fromPointer(e);
    });
    frame.addEventListener('pointermove', (e) => { if (dragging) fromPointer(e); });
    const stop = () => { dragging = false; };
    frame.addEventListener('pointerup', stop);
    frame.addEventListener('pointercancel', stop);
    range.addEventListener('input', set);
    set();
  }
})();

// Click-to-reveal notes.
// A term marked <span class="term" data-n="1"> becomes a button. Clicking it opens
// the matching <span class="sidenote" data-n="1"> as a small popover under the term.
// Without JavaScript the notes stay visible in the margin (or inline on phones).
(() => {
  const prose = document.querySelector('.prose');
  if (!prose) return;

  let open = null;

  for (const span of prose.querySelectorAll('span.term[data-n]')) {
    const n = span.dataset.n;
    const note = prose.querySelector(`.sidenote[data-n="${n}"]`);
    if (!note) continue;

    note.id = `note-${n}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'term';
    btn.dataset.n = n;
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', note.id);
    btn.append(...span.childNodes);
    span.replaceWith(btn);

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (open && open.btn === btn) close();
      else show(btn, note);
    });
    note.addEventListener('click', (e) => e.stopPropagation());
  }

  function show(btn, note) {
    close();
    note.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    open = { btn, note };
    place();
  }

  function close(returnFocus) {
    if (!open) return;
    open.note.classList.remove('is-open');
    open.btn.setAttribute('aria-expanded', 'false');
    if (returnFocus) open.btn.focus();
    open = null;
  }

  function place() {
    if (!open) return;
    const { btn, note } = open;
    // Position against the note's containing block (the prose column, or a sticky stage panel)
    const box = (note.offsetParent || prose).getBoundingClientRect();
    const rects = btn.getClientRects();
    const r = rects[rects.length - 1] || btn.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const w = note.offsetWidth;
    const edge = 16;

    let left = r.left - box.left - 12;
    left = Math.min(left, vw - edge - w - box.left);
    left = Math.max(left, edge - box.left);

    note.style.left = `${left}px`;
    note.style.top = `${r.bottom - box.top + 10}px`;

    const arrow = r.left - box.left + Math.min(r.width / 2, 24) - left - 6;
    note.style.setProperty('--arrow-x', `${Math.max(10, Math.min(arrow, w - 22))}px`);
  }

  document.addEventListener('click', () => close());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close(true);
  });
  window.addEventListener('resize', place);
})();
