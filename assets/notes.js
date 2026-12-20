// Before/after comparison: drag anywhere on the image, or use the arrow keys on the range input.
// Used for the sliders on the page and for their copies in the lightbox.
function initCompare(frame) {
  const range = frame.querySelector('.compare-range');
  if (!range || frame.dataset.ready) return;
  frame.dataset.ready = '1';
  const leftLabel = frame.querySelector('.compare-left');
  const rightLabel = frame.querySelector('.compare-right');
  const set = () => {
    frame.style.setProperty('--pos', `${range.value}%`);
    // A label fades out once the line reaches it
    const x = (range.value / 100) * frame.clientWidth;
    if (leftLabel) leftLabel.classList.toggle('is-covered', x < leftLabel.offsetLeft + leftLabel.offsetWidth);
    if (rightLabel) rightLabel.classList.toggle('is-covered', x > rightLabel.offsetLeft);
  };
  if ('ResizeObserver' in window) new ResizeObserver(set).observe(frame);
  else window.addEventListener('resize', set);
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

// Recordings never play by themselves. Each has a play/pause button; starting one
// pauses any other. Without JavaScript the videos keep their native controls.
(() => {
  const vids = [...document.querySelectorAll('video[data-player]')];
  for (const v of vids) {
    v.removeAttribute('controls');
    v.removeAttribute('autoplay');
    v.loop = true;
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

    v.addEventListener('error', () => wrap.remove());
    v.addEventListener('play', () => { wrap.classList.add('is-playing'); label(); });
    v.addEventListener('pause', () => { wrap.classList.remove('is-playing'); label(); });
    btn.addEventListener('click', () => {
      if (v.paused) {
        for (const o of vids) if (o !== v && !o.paused) o.pause();
        const p = v.play(); if (p) p.catch(() => {});
      } else {
        v.pause();
      }
    });
  }
})();

// Lightbox: every image and recording can open larger. Arrow keys step through
// them in page order; Escape or a click outside closes it.
(() => {
  const scope = [...document.querySelectorAll('.prose .shot, .intro-stage')];
  const items = [];

  const captionOf = (el) => {
    const fig = el.closest('figure');
    const cap = fig && fig.querySelector('figcaption');
    return cap ? cap.textContent.trim() : '';
  };
  const zoomButton = (host, i, label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'zoom-btn';
    b.setAttribute('aria-label', `Open larger: ${label}`);
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => { e.stopPropagation(); open(i); });
    host.append(b);
  };

  for (const fig of scope) {
    if (fig.classList.contains('is-missing')) continue;
    const frame = fig.querySelector('.compare-frame');
    if (frame) {
      // The slider opens in the lightbox as a larger slider
      const first = items.length;
      const leftName = (frame.querySelector('.compare-left')?.textContent || 'Before').trim();
      const rightName = (frame.querySelector('.compare-right')?.textContent || 'After').trim();
      items.push({ type: 'compare', frame, alt: `${leftName} and ${rightName} comparison`, caption: captionOf(frame) });
      zoomButton(frame, first, `${leftName.toLowerCase()} and ${rightName.toLowerCase()} screenshots`);
      continue;
    }
    for (const el of fig.querySelectorAll('img, video')) {
      const i = items.length;
      if (el.tagName === 'IMG') {
        items.push({ type: 'img', src: el.currentSrc || el.src, alt: el.alt, caption: captionOf(el) });
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'zoom-img';
        b.setAttribute('aria-label', `Open larger: ${el.alt}`);
        el.before(b);
        b.append(el);
        b.addEventListener('click', () => open(i));
        // An image that isn't uploaded yet drops out of the lightbox
        el.addEventListener('error', () => { items[i].missing = true; b.remove(); });
      } else {
        const name = el.getAttribute('aria-label') || 'recording';
        items.push({ type: 'video', src: el.currentSrc || el.src, poster: el.poster, alt: name, caption: captionOf(el) });
        zoomButton(el.closest('.player') || el.parentElement, i, name);
        el.addEventListener('error', () => { items[i].missing = true; });
      }
    }
  }
  if (!items.length) return;

  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.setAttribute('aria-label', 'Image viewer');
  dlg.innerHTML = `
    <div class="lb-bar">
      <span class="lb-count"></span>
      <button type="button" class="lb-close">Close</button>
    </div>
    <figure class="lb-figure"><div class="lb-media"></div><figcaption class="lb-caption"></figcaption></figure>
    <div class="lb-nav">
      <button type="button" class="lb-prev">Previous</button>
      <button type="button" class="lb-next">Next</button>
    </div>`;
  document.body.append(dlg);
  const media = dlg.querySelector('.lb-media');
  const caption = dlg.querySelector('.lb-caption');
  const count = dlg.querySelector('.lb-count');
  const nav = dlg.querySelector('.lb-nav');
  let at = 0;
  let opener = null;

  const live = () => items.map((_, k) => k).filter((k) => !items[k].missing);
  function step(dir) {
    const L = live();
    if (!L.length) return;
    const pos = L.indexOf(at);
    show(L[(pos + dir + L.length) % L.length]);
  }
  function show(i) {
    at = (i + items.length) % items.length;
    const it = items[at];
    media.textContent = '';
    let el;
    if (it.type === 'compare') {
      el = it.frame.cloneNode(true);
      el.querySelector('.zoom-btn')?.remove();
      delete el.dataset.ready;
      const top = el.querySelector('.compare-top');
      const base = [...el.querySelectorAll('img')].find((im) => im !== top);
      const w = Number(base?.getAttribute('width')) || 16;
      const h = Number(base?.getAttribute('height')) || 10;
      el.style.setProperty('--ar', w / h);
      for (const im of el.querySelectorAll('img')) im.loading = 'eager';
      el.querySelector('.compare-range').value = it.frame.querySelector('.compare-range').value;
      media.append(el);
      initCompare(el);
      caption.textContent = it.caption;
      caption.hidden = !it.caption;
      const L0 = live();
      count.textContent = `${L0.indexOf(at) + 1} / ${L0.length}`;
      return;
    }
    if (it.type === 'img') {
      el = document.createElement('img');
      el.src = it.src;
      el.alt = it.alt;
    } else {
      el = document.createElement('video');
      el.src = it.src;
      if (it.poster) el.poster = it.poster;
      el.controls = true;
      el.muted = true;
      el.loop = true;
      el.playsInline = true;
      el.preload = 'metadata';
      el.setAttribute('aria-label', it.alt);
    }
    media.append(el);
    caption.textContent = it.caption;
    caption.hidden = !it.caption;
    const L = live();
    count.textContent = `${L.indexOf(at) + 1} / ${L.length}`;
  }
  function open(i) {
    opener = document.activeElement;
    for (const v of document.querySelectorAll('video')) if (!v.paused) v.pause();
    show(i);
    nav.hidden = live().length < 2;
    dlg.showModal();
    document.documentElement.classList.add('lb-open');
  }
  function close() { dlg.close(); }

  dlg.addEventListener('close', () => {
    media.textContent = '';
    document.documentElement.classList.remove('lb-open');
    if (opener && opener.focus) opener.focus();
  });
  dlg.querySelector('.lb-close').addEventListener('click', close);
  dlg.querySelector('.lb-prev').addEventListener('click', () => step(-1));
  dlg.querySelector('.lb-next').addEventListener('click', () => step(1));
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || e.target.classList.contains('lb-figure') || e.target.classList.contains('lb-media')) close();
  });
  dlg.addEventListener('keydown', (e) => {
    // Arrow keys on a focused slider move its line, not the lightbox
    if (e.target.classList && e.target.classList.contains('compare-range')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });
})();

// Sliders on the page
for (const frame of document.querySelectorAll('.compare-frame')) initCompare(frame);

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

// Subtle fade-in: text blocks ease in as they reach the screen.
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;
  const sel = '.case-header > *, .intro-text > *, .prose h2, .prose h3, .prose .overline, .prose p, .prose ul, .prose ol, .prose blockquote, .prose .statement, .section-title, .work-list li, .about p, .next-case';
  const els = [...document.querySelectorAll(sel)].filter((el) => !el.closest('.sidenote, .statement p, blockquote p, li p, .lightbox'));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -6% 0px' });
  for (const el of els) { el.classList.add('fade'); io.observe(el); }
})();
