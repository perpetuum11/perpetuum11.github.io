// Looping videos: pause them and show controls for people who prefer reduced motion.
(() => {
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const v of document.querySelectorAll('video[autoplay]')) {
    v.removeAttribute('autoplay');
    v.pause();
    v.controls = true;
  }
})();

// Before/after comparison: drag anywhere on the image, or use the arrow keys on the range input.
(() => {
  for (const frame of document.querySelectorAll('.compare-frame')) {
    const range = frame.querySelector('.compare-range');
    if (!range) continue;
    const set = () => frame.style.setProperty('--pos', `${range.value}%`);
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
