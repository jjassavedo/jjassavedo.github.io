/* Effects and galleries for Assavedo Jeffrey's portfolio. No libraries. */
(() => {
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const wide = matchMedia('(min-width: 741px)');

  /* ---------- Liquid glass: bends whatever sits behind the rim ---------- */
  // Only Chromium browsers can refract a backdrop. Others keep the frosted glass from style.css.
  const canRefract = 'chrome' in window && CSS.supports('backdrop-filter', 'url(#x)');
  const svgNS = 'http://www.w3.org/2000/svg';
  let defs, glassCount = 0;

  function lensMap(w, h, radii, bezel) {
    const s = Math.min(1, 420 / Math.max(w, h));
    const cw = Math.max(2, Math.round(w * s)), ch = Math.max(2, Math.round(h * s));
    const canvas = document.createElement('canvas');
    canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext('2d'), data = ctx.createImageData(cw, ch);
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const px = (x + .5) / s, py = (y + .5) / s;
        const left = px < w / 2, top = py < h / 2;
        const r = radii[top ? (left ? 0 : 1) : (left ? 3 : 2)];
        const dx = left ? px : w - px, dy = top ? py : h - py; // distance to the nearest sides
        let depth, nx = 0, ny = 0;
        if (dx < r && dy < r) {
          const ax = r - dx, ay = r - dy, len = Math.hypot(ax, ay) || 1;
          depth = r - len; nx = ax / len; ny = ay / len;
        } else if (dx < dy) { depth = dx; nx = 1; } else { depth = dy; ny = 1; }
        const t = Math.min(1, Math.max(0, 1 - depth / bezel));
        const bend = 1 - Math.sqrt(1 - t * t); // profile of a rounded rim
        const i = (y * cw + x) * 4;
        data.data[i] = 128 + 127 * bend * nx * (left ? 1 : -1);
        data.data[i + 1] = 128 + 127 * bend * ny * (top ? 1 : -1);
        data.data[i + 2] = 128; data.data[i + 3] = 255;
      }
    }
    ctx.putImageData(data, 0, 0);
    return canvas.toDataURL();
  }

  function refract(el) {
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
    if (!w || !h || el.lensSize === w + 'x' + h) return;
    el.lensSize = w + 'x' + h;
    const css = getComputedStyle(el), cap = Math.min(w, h) / 2;
    const radii = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(corner => {
      const value = css['border' + corner + 'Radius'];
      return Math.min(cap, value.includes('%') ? cap : parseFloat(value));
    });
    const bezel = Math.min(cap, 34);
    const id = el.lensId || (el.lensId = 'glass-' + ++glassCount);
    if (!defs) {
      defs = document.createElementNS(svgNS, 'svg');
      defs.setAttribute('width', 0); defs.setAttribute('height', 0);
      defs.setAttribute('aria-hidden', 'true'); defs.style.position = 'absolute';
      document.body.append(defs);
    }
    document.getElementById(id)?.remove();
    const make = (name, attributes, parent) => {
      const node = document.createElementNS(svgNS, name);
      for (const key in attributes) node.setAttribute(key, attributes[key]);
      parent.append(node); return node;
    };
    const box = { x: 0, y: 0, width: w, height: h };
    const filter = make('filter', { id, ...box, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, defs);
    make('feImage', { ...box, href: lensMap(w, h, radii, bezel), preserveAspectRatio: 'none', result: 'map' }, filter);
    make('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale: 74, xChannelSelector: 'R', yChannelSelector: 'G' }, filter);
    el.style.backdropFilter = `blur(5px) url(#${id}) saturate(165%)`;
  }
  if (canRefract) {
    let timer; const waiting = new Set();
    const sizes = new ResizeObserver(entries => {
      entries.forEach(entry => waiting.add(entry.target));
      clearTimeout(timer);
      timer = setTimeout(() => { waiting.forEach(refract); waiting.clear(); }, 120);
    });
    all('.quote').forEach(el => sizes.observe(el)); // the only piece over a photo
  }

  /* ---------- Harmattan dust ---------- */
  const canvas = document.querySelector('.room canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let w, h, grains = [], px = -999, py = -999, lastScroll = scrollY, frame = 0, drawn = 0;
    const size = () => {
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      w = innerWidth; h = innerHeight;
      canvas.width = w * ratio; canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const amount = Math.min(230, Math.round(w * h / 6200));
      grains = Array.from({ length: amount }, () => ({
        x: Math.random() * w, y: Math.random() * h, z: .25 + Math.random() ** 2, push: 0, lift: 0,
        colour: Math.random() < .72 ? '221,106,65' : '246,220,200'
      }));
    };
    const draw = time => {
      if (!still && !document.hidden) frame = requestAnimationFrame(draw);
      if (time - drawn < 30) return; // 30 frames a second is plenty for dust
      drawn = time;
      ctx.clearRect(0, 0, w, h);
      const fall = (scrollY - lastScroll) * .16; lastScroll = scrollY;
      for (const g of grains) {
        const dx = g.x - px, dy = g.y - py, near = Math.hypot(dx, dy);
        if (near < 150) {
          const force = (1 - near / 150) * 1.6 / (near || 1);
          g.push += dx * force; g.lift += dy * force;
        }
        g.push *= .88; g.lift *= .88;
        g.x += g.z * 1.7 + g.push * 2;
        g.y += Math.sin(time / 1700 + g.x / 170) * .64 * g.z + g.lift * 2 - fall * g.z;
        if (g.x > w + 10) g.x = -10; else if (g.x < -10) g.x = w + 10;
        if (g.y > h + 10) g.y = -10; else if (g.y < -10) g.y = h + 10;
        ctx.fillStyle = `rgba(${g.colour},${.2 + g.z * .5})`;
        ctx.beginPath(); ctx.ellipse(g.x, g.y, 1.7 * g.z + .3, g.z + .25, 0, 0, 7); ctx.fill();
      }
    };
    size(); frame = requestAnimationFrame(draw);
    let oldWidth = innerWidth;
    addEventListener('resize', () => {
      if (innerWidth === oldWidth && !mouse) return; // ignore phone address bars
      oldWidth = innerWidth; size(); if (still) draw(performance.now());
    });
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(frame); if (!document.hidden && !still) frame = requestAnimationFrame(draw); });
    if (mouse) addEventListener('pointermove', event => { px = event.clientX; py = event.clientY; }, { passive: true });
  }

  /* ---------- Light follows the pointer on glass ---------- */
  if (mouse) {
    all('.glass').forEach(el => el.addEventListener('pointermove', event => {
      const box = el.getBoundingClientRect();
      el.style.setProperty('--mx', event.clientX - box.left + 'px');
      el.style.setProperty('--my', event.clientY - box.top + 'px');
    }));
  }

  /* ---------- Buttons lean towards the pointer ---------- */
  if (mouse && !still) {
    all('.pill').forEach(pill => {
      pill.addEventListener('pointermove', event => {
        const box = pill.getBoundingClientRect();
        pill.style.transform = `translate(${(event.clientX - box.left - box.width / 2) * .16}px, ${(event.clientY - box.top - box.height / 2) * .26}px)`;
      });
      pill.addEventListener('pointerleave', () => { pill.style.transform = ''; });
    });
  }

  /* ---------- Hero: the letters of the name duck away from the pointer ---------- */
  const hero = document.querySelector('.hero');
  if (hero && mouse && !still) {
    const letters = all('h1 i', hero);
    let spots = [], x = 0, y = 0, waiting = false;
    const measure = () => {
      spots = letters.map(letter => { letter.style.translate = letter.style.rotate = ''; const box = letter.getBoundingClientRect(); return [box.left + box.width / 2, box.top + box.height / 2]; });
    };
    const duck = () => {
      waiting = false;
      letters.forEach((letter, index) => {
        const dx = spots[index][0] - x, dy = spots[index][1] - y, near = Math.max(0, 1 - Math.hypot(dx, dy) / 210);
        letter.style.translate = near ? `${dx * near * .16}px ${-near * 26}px` : '';
        letter.style.rotate = near ? `${dx * near * .09}deg` : '';
      });
    };
    hero.addEventListener('pointerenter', measure);
    addEventListener('scroll', () => { spots = []; }, { passive: true });
    hero.addEventListener('pointermove', event => {
      if (!spots.length) measure();
      x = event.clientX; y = event.clientY;
      if (!waiting) { waiting = true; requestAnimationFrame(duck); }
    });
    hero.addEventListener('pointerleave', () => letters.forEach(letter => { letter.style.translate = letter.style.rotate = ''; }));
  }

  /* ---------- Phones have no hover: the brand card in the middle of the screen shows its colour ---------- */
  if (!mouse) {
    const middle = new IntersectionObserver(entries => entries.forEach(entry => entry.target.classList.toggle('on', entry.isIntersecting)), { rootMargin: '-48% 0px -48%' });
    all('.brand').forEach(card => middle.observe(card));
  }

  /* ---------- Coming back to a homepage section lands on that section ---------- */
  all('a[href^="index.html#"]').forEach(link => link.addEventListener('click', () => {
    try { sessionStorage.setItem('section', link.hash); } catch {}
  }));
  if (document.querySelector('#home')) {
    let wanted = location.hash;
    try { wanted ||= sessionStorage.getItem('section'); sessionStorage.removeItem('section'); } catch {}
    if (wanted && wanted !== '#top') document.getElementById(wanted.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }

  /* ---------- Navigation ---------- */
  const dock = document.querySelector('.dock');
  const blob = dock.querySelector('.blob');
  let current = dock.querySelector('[aria-current]'), under = null;
  const point = link => {
    blob.style.opacity = link ? 1 : 0;
    if (!link) return;
    blob.style.width = link.offsetWidth + 'px';
    blob.style.transform = `translateX(${link.offsetLeft}px)`;
    if (under && under !== link && !still) { // stretches like a drop while it travels
      blob.animate([{ scale: '1 1' }, { scale: '1.22 .68' }, { scale: '.93 1.12' }, { scale: '1 1' }], { duration: 560, easing: 'ease-out' });
    }
    under = link;
  };
  all('a', dock).forEach((link, n) => { // letters wiggle on hover, see style.css
    const text = link.textContent, word = document.createElement('span');
    word.setAttribute('aria-hidden', 'true');
    [...text].forEach((letter, i) => {
      const b = document.createElement('b');
      b.textContent = letter; b.style.setProperty('--i', i); word.append(b);
    });
    link.setAttribute('aria-label', text); link.style.setProperty('--n', n); link.replaceChildren(word);
  });
  all('a', dock).forEach(link => ['pointerenter', 'focus'].forEach(name => link.addEventListener(name, () => point(link))));
  dock.addEventListener('pointerleave', () => point(current));
  dock.addEventListener('focusout', event => { if (!dock.contains(event.relatedTarget)) point(current); });
  point(current); document.fonts?.ready.then(() => point(current));

  // On the homepage the drop follows the section you are reading
  const stops = [['#brands', 'Brands'], ['#design', 'Graphic Design'], ['#about', 'About'], ['#contact', 'Contact'], ['#home', '']];
  if (document.querySelector('#home')) {
    const reading = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const label = stops.find(stop => stop[0] === '#' + entry.target.id)[1];
      current = all('a', dock).find(link => link.getAttribute('aria-label') === label);
      if (!dock.matches(':hover')) point(current);
    }), { rootMargin: '-45% 0px -50%' });
    stops.forEach(stop => reading.observe(document.querySelector(stop[0])));
  }

  const sheet = document.querySelector('.sheet');
  all('a', sheet).forEach((link, n) => link.style.setProperty('--n', n));
  const closeSheet = () => {
    if (still) return sheet.close();
    sheet.classList.add('closing');
    setTimeout(() => { sheet.classList.remove('closing'); sheet.close(); }, 380);
  };
  document.querySelector('.menu-button').addEventListener('click', () => sheet.showModal());
  sheet.addEventListener('click', event => { if (event.target.closest('a, button')) closeSheet(); });
  sheet.addEventListener('cancel', event => { event.preventDefault(); closeSheet(); });

  /* ---------- Scroll: rise, counters, parallax ---------- */
  const countUp = node => {
    const target = Number(node.dataset.count), start = performance.now();
    const tick = now => {
      const t = Math.min(1, Math.max(0, (now - start) / 1300));
      node.textContent = Math.round(target * (1 - (1 - t) ** 4)).toLocaleString('en-US');
      if (t < 1) requestAnimationFrame(tick);
    };
    if (!still) requestAnimationFrame(tick);
  };
  const seen = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    seen.unobserve(entry.target); entry.target.classList.add('in');
    all('[data-count]', entry.target).forEach(countUp);
  }));
  all('.rise, .meter').forEach(el => seen.observe(el));

  const movers = all('[data-y], [data-x]');
  let queued = false;
  const scrolled = () => {
    queued = false;
    for (const el of movers) {
      const box = el.closest('section').getBoundingClientRect();
      if (box.bottom < -300 || box.top > innerHeight + 300) continue;
      const travel = el.closest('.hero') ? -box.top : innerHeight / 2 - (box.top + box.height / 2);
      const scale = wide.matches ? 1 : .5;
      el.style.transform = `translate3d(${travel * (el.dataset.x || 0) * scale}px, ${travel * (el.dataset.y || 0) * scale}px, 0)`;
    }
  };
  if (!still) {
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(scrolled); } }, { passive: true });
    scrolled();
  }

  /* ---------- Selected visuals: a ring that turns ---------- */
  const ring = document.querySelector('.ring');
  if (ring) {
    const cards = all('figure', ring), total = cards.length;
    let front = 0, from = null, dragged = false, busy = false, visible = false;
    const lay = () => cards.forEach((card, index) => {
      let d = (index - front) % total;
      if (d > total / 2) d -= total; else if (d < -total / 2) d += total;
      const far = Math.abs(d);
      card.style.setProperty('--d', d); card.style.setProperty('--far', far);
      card.style.zIndex = total - far; card.style.opacity = far > 3 ? 0 : 1;
      card.setAttribute('aria-hidden', far > 0);
    });
    const turn = step => { front = (front + step + total) % total; lay(); };
    lay();
    all('[data-turn]').forEach(button => button.addEventListener('click', () => turn(Number(button.dataset.turn))));
    ring.addEventListener('keydown', event => { if (event.key === 'ArrowRight') turn(1); if (event.key === 'ArrowLeft') turn(-1); });
    ring.addEventListener('pointerdown', event => { from = event.clientX; dragged = false; });
    ring.addEventListener('pointermove', event => {
      if (from === null || Math.abs(event.clientX - from) < 60) return;
      turn(event.clientX < from ? 1 : -1); from = event.clientX; dragged = true;
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(name => ring.addEventListener(name, () => { from = null; }));
    ring.addEventListener('click', event => { // a side piece comes to the front
      const card = event.target.closest('figure');
      if (card && !dragged) turn(Number(card.style.getPropertyValue('--d')));
    });
    const area = ring.closest('section');
    ['pointerenter', 'focusin'].forEach(name => area.addEventListener(name, () => { busy = true; }));
    ['pointerleave', 'focusout'].forEach(name => area.addEventListener(name, () => { busy = false; }));
    new IntersectionObserver(entries => { visible = entries.at(-1).isIntersecting; }).observe(ring);
    if (!still) setInterval(() => { if (!busy && visible) turn(1); }, 3200);
  }

  /* ---------- Reels play in a window on the live site ---------- */
  const player = document.querySelector('.player');
  if (player && location.hostname.endsWith('github.io')) {
    const frame = player.querySelector('iframe'), link = player.querySelector('a');
    all('.reel').forEach(reel => reel.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault(); link.href = reel.href; frame.src = reel.href + 'embed/'; player.showModal();
    }));
    player.addEventListener('click', event => { if (event.target === player || event.target.closest('button')) player.close(); });
    player.addEventListener('close', () => { frame.src = 'about:blank'; });
  }

  /* ---------- Galleries ----------
     Images already on the page are light copies from images/web/.
     Anything new uploaded to images/ is found by its filename prefix and added here. */
  const viewCounts = { 'greywiththesign-1': '61.9K', 'greywiththesign-2': '79.5K', 'greywiththesign-3': '359K', 'greywiththesign-4': '96.7K' };
  const stem = name => name.replace(/\.[^.]+$/, '').toLowerCase();
  const inOrder = box => all('.piece', box).sort((a, b) => a.dataset.order - b.dataset.order);
  const arrange = () => all('.cols').forEach(box => { // each piece joins the shortest column
    all('.piece', box).forEach((piece, index) => { piece.dataset.order ??= index; });
    const pieces = inOrder(box), gap = parseFloat(getComputedStyle(box).columnGap);
    const widths = getComputedStyle(box).gridTemplateColumns.split(' ').map(parseFloat);
    const offsets = wide.matches ? [0, .09, .035] : [0, .18];
    const stacks = widths.map((width, index) => ({ width, height: innerWidth * offsets[index], box: document.createElement('div') }));
    pieces.forEach(piece => {
      const image = piece.querySelector('img'), shape = image.getAttribute('height') / image.getAttribute('width') || 1.25;
      const shortest = stacks.reduce((a, b) => b.height < a.height - 1 ? b : a);
      shortest.box.append(piece); shortest.height += shortest.width * shape + gap;
    });
    box.replaceChildren(...stacks.map(stack => stack.box));
  });
  arrange(); wide.addEventListener('change', arrange);

  const shelves = all('[data-prefix]');
  if (shelves.length) {
    fetch('https://api.github.com/repos/jjassavedo/jjassavedo.github.io/contents/images?ref=main')
      .then(response => response.ok ? response.json() : [])
      .then(entries => {
        shelves.forEach(shelf => {
          const known = new Set(all('.piece', shelf).map(piece => piece.dataset.stem));
          entries.map(entry => entry.name)
            .filter(name => name.toLowerCase().startsWith(shelf.dataset.prefix) && /\.(jpe?g|png|webp|avif|gif)$/i.test(name) && !known.has(stem(name)))
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
            .forEach((name, index) => {
              const piece = document.createElement('button'), image = new Image();
              piece.type = 'button'; piece.className = 'piece'; piece.dataset.stem = stem(name); piece.dataset.order = 1000 + index;
              image.loading = 'lazy'; image.src = 'images/' + encodeURIComponent(name); image.alt = shelf.dataset.label;
              piece.append(image);
              if (viewCounts[stem(name)]) {
                const tag = document.createElement('span');
                tag.className = 'tag'; tag.textContent = viewCounts[stem(name)] + ' views'; piece.append(tag);
              }
              shelf.append(piece);
            });
        });
        arrange();
      }).catch(() => {});
  }

  const viewer = document.querySelector('.viewer');
  if (viewer) {
    const image = viewer.querySelector('img'), place = viewer.querySelector('output');
    let set = [], at = 0;
    const show = index => {
      at = (index + set.length) % set.length;
      const source = set[at].querySelector('img');
      image.src = source.src; image.alt = source.alt;
      place.textContent = at + 1 + ' of ' + set.length;
    };
    document.addEventListener('click', event => {
      const piece = event.target.closest('.piece');
      if (!piece) return;
      const cols = piece.closest('.cols');
      set = cols ? inOrder(cols) : all('.piece', piece.parentElement);
      show(set.indexOf(piece)); viewer.showModal();
    });
    viewer.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (button?.dataset.step) show(at + Number(button.dataset.step));
      else if (button || event.target !== image) viewer.close();
    });
    viewer.addEventListener('keydown', event => { if (event.key === 'ArrowRight') show(at + 1); if (event.key === 'ArrowLeft') show(at - 1); });
  }

  const picker = document.querySelector('.picker');
  if (picker) {
    const watch = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      all('a', picker).forEach(link => {
        const active = link.hash === '#' + entry.target.id;
        link.toggleAttribute('aria-current', active);
        if (active) picker.scrollTo({ left: link.offsetLeft - 40, behavior: still ? 'auto' : 'smooth' });
      });
    }), { rootMargin: '-35% 0px -60%' });
    all('.shelf').forEach(section => watch.observe(section));
  }

  /* ---------- A brand photo grows into its page ---------- */
  addEventListener('pageswap', event => {
    const target = event.activation?.entry?.url;
    if (!event.viewTransition || !target) return;
    const card = all('.brand').find(link => link.href === target);
    if (card) card.querySelector('img').style.viewTransitionName = 'brand';
  });
})();
