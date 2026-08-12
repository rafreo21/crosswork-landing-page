/* ============================================================
   CrossWork — animation engine
   Rebuilds the vocabulary shared by normalisboring.es &
   cthesigns.com: preloader + fake counter, Lenis↔GSAP smooth
   scroll, SplitText reveals, scrub-lit paragraph, lerped
   custom cursor, marquee, count-up stats, drawn weave, and a
   Swup-style transition veil on in-page navigation.
   Plain GSAP + ScrollTrigger + SplitText + Lenis. No framework.
   ============================================================ */
(() => {
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 900px)').matches ||
    /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  gsap.registerPlugin(ScrollTrigger);
  gsap.config({ nullTargetWarn: false, force3D: true });

  /* ---------- tiny SplitText fallback (chars/lines) so the page
       never breaks if the CDN plugin fails to load ---------- */
  function split(el, type) {
    if (window.SplitText) {
      return new SplitText(el, { type, linesClass: 'line', charsClass: 'char' });
    }
    // manual fallback: wrap words (approx "lines"/"chars")
    const text = el.textContent;
    el.innerHTML = '';
    const units = type.includes('chars') ? [...text] : text.split(/(\s+)/);
    const nodes = units.map(u => {
      if (/^\s+$/.test(u)) { el.appendChild(document.createTextNode(u)); return null; }
      const s = document.createElement('span');
      s.className = type.includes('chars') ? 'char' : 'line';
      s.style.display = 'inline-block';
      s.textContent = u;
      el.appendChild(s);
      return s;
    }).filter(Boolean);
    return { chars: nodes, lines: nodes, words: nodes };
  }

  /* ============================================================
     1. WEAVE — the signature. Generate warp (vertical, cobalt)
        + weft (horizontal, coral) threads as SVG lines and draw
        them in via stroke-dashoffset (no plugin needed).
     ============================================================ */
  function buildWeave(svg, opts = {}) {
    const NS = 'http://www.w3.org/2000/svg';
    const w = 1200, h = 800;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const cols = opts.cols || 14, rows = opts.rows || 9;
    const neutral = opts.neutral || 'var(--line)';
    const lines = [];

    // warp — vertical
    for (let i = 1; i < cols; i++) {
      const x = (w / cols) * i;
      const accent = i === Math.round(cols * 0.32);
      lines.push(mkLine(x, 0, x, h, accent ? 'var(--warp)' : neutral, accent ? 2 : 1, accent));
    }
    // weft — horizontal
    for (let j = 1; j < rows; j++) {
      const y = (h / rows) * j;
      const accent = j === Math.round(rows * 0.55);
      lines.push(mkLine(0, y, w, y, accent ? 'var(--weft)' : neutral, accent ? 2 : 1, accent));
    }

    function mkLine(x1, y1, x2, y2, stroke, sw, accent) {
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', x1); l.setAttribute('y1', y1);
      l.setAttribute('x2', x2); l.setAttribute('y2', y2);
      l.setAttribute('stroke', stroke);
      l.setAttribute('stroke-width', sw);
      l.setAttribute('vector-effect', 'non-scaling-stroke');
      l.dataset.accent = accent ? '1' : '0';
      svg.appendChild(l);
      const len = Math.hypot(x2 - x1, y2 - y1);
      l.style.strokeDasharray = len;
      l.style.strokeDashoffset = len;
      return l;
    }
    return lines;
  }

  const heroWeave = document.getElementById('weave');
  const ctaWeave = document.getElementById('weaveCta');
  const heroLines = heroWeave ? buildWeave(heroWeave, { cols: 14, rows: 9 }) : [];
  const ctaLines = ctaWeave ? buildWeave(ctaWeave, { cols: 12, rows: 8, neutral: 'rgba(255,255,255,.10)' }) : [];

  function drawWeave(lines, delay = 0) {
    // accent threads draw slower + last, so the "cross" reads
    const neutral = lines.filter(l => l.dataset.accent === '0');
    const accents = lines.filter(l => l.dataset.accent === '1');
    gsap.to(neutral, { strokeDashoffset: 0, duration: 1.1, stagger: 0.03, ease: 'power2.out', delay });
    gsap.to(accents, { strokeDashoffset: 0, duration: 1.4, ease: 'power3.inOut', delay: delay + 0.5 });
  }

  /* ============================================================
     2. PRELOADER — fake % counter racing real image loads, logo
        word reveal, then hand off to init().
     ============================================================ */
  const loader = document.getElementById('loader');
  const fill = document.getElementById('loaderFill');
  const percentEl = document.getElementById('loaderPercent');

  function preload() {
    return new Promise(resolve => {
      if (REDUCED) { loader.style.display = 'none'; document.body.classList.add('is-ready'); return resolve(); }

      document.body.classList.add('is-ready');

      // logo words slide up
      gsap.fromTo('.loader__word', { yPercent: 110 }, { yPercent: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out' });

      // real image progress
      const imgs = [...document.images];
      let loaded = 0;
      const total = imgs.length || 1;
      const bump = () => { loaded++; };
      imgs.forEach(im => {
        if (im.complete) bump();
        else { im.addEventListener('load', bump); im.addEventListener('error', bump); }
      });

      // fake counter that can't overtake real progress by much
      let fake = 0;
      const tick = setInterval(() => {
        const real = Math.round((loaded / total) * 100);
        fake = Math.min(fake + 2, Math.max(real, fake >= 90 ? 100 : fake + 2));
        if (fake > 100) fake = 100;
        percentEl.textContent = fake + '%';
        gsap.to(fill, { scaleX: fake / 100, duration: 0.3, ease: 'power1.out', overwrite: true });
        if (fake >= 100) {
          clearInterval(tick);
          gsap.to([fill, percentEl], { opacity: 0, duration: 0.4, delay: 0.15 });
          gsap.to(loader, {
            yPercent: -100, duration: 0.9, delay: 0.35, ease: 'power4.inOut',
            onComplete: () => { loader.style.display = 'none'; resolve(); }
          });
        }
      }, 55);
    });
  }

  /* ============================================================
     3. SMOOTH SCROLL — Lenis married to GSAP ticker (the exact
        pattern from both reference sites). Off on mobile.
     ============================================================ */
  let lenis = null;
  function setSmooth() {
    if (isMobile || REDUCED || !window.Lenis) return;
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ============================================================
     4. CUSTOM CURSOR — quickSetter + lerp in ticker, expands and
        shows a label over [data-cursor] elements.
     ============================================================ */
  function setCursor() {
    if (isMobile || REDUCED) return;
    const cursor = document.getElementById('cursor');
    const label = cursor.querySelector('.cursor__label');
    document.body.classList.add('has-cursor');

    const setX = gsap.quickSetter(cursor, 'x', 'px');
    const setY = gsap.quickSetter(cursor, 'y', 'px');
    const pos = { x: innerWidth / 2, y: innerHeight / 2 };
    const mouse = { ...pos };
    let speed = 0.18;

    gsap.ticker.add(() => {
      const dt = 1 - Math.pow(1 - speed, gsap.ticker.deltaRatio());
      pos.x += (mouse.x - pos.x) * dt;
      pos.y += (mouse.y - pos.y) * dt;
      setX(pos.x); setY(pos.y);
    });
    window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    document.addEventListener('mouseleave', () => cursor.classList.add('is-hidden'));
    document.addEventListener('mouseenter', () => cursor.classList.remove('is-hidden'));

    document.querySelectorAll('[data-cursor]').forEach(el => {
      el.addEventListener('mouseenter', () => {
        label.textContent = el.getAttribute('data-cursor');
        gsap.to(cursor, { width: 76, height: 76, backgroundColor: 'var(--weft)', duration: 0.3, ease: 'back.out(2)' });
        gsap.to(label, { opacity: 1, scale: 1, duration: 0.25 });
      });
      el.addEventListener('mouseleave', () => {
        gsap.to(cursor, { width: 12, height: 12, backgroundColor: 'var(--ink)', duration: 0.3, ease: 'power2.out' });
        gsap.to(label, { opacity: 0, scale: 0.6, duration: 0.2 });
      });
    });
  }

  /* ============================================================
     5. REVEALS — SplitText char/line reveals + scrub-lit body.
     ============================================================ */
  function setReveals() {
    // heading char reveals, per .line
    document.querySelectorAll('[data-reveal="chars"]').forEach(title => {
      const lines = title.querySelectorAll('.line');
      const targets = lines.length ? lines : [title];
      targets.forEach(line => {
        const s = split(line, 'chars');
        gsap.set(s.chars, { yPercent: 120 });
        gsap.to(s.chars, {
          yPercent: 0, duration: 0.9, stagger: 0.025, ease: 'power3.out',
          scrollTrigger: { trigger: line, start: 'top 88%' }
        });
      });
    });

    // simple fade-up (eyebrows)
    document.querySelectorAll('[data-reveal="fade"]').forEach(el => {
      gsap.from(el, { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 92%' } });
    });

    // lede: line-by-line
    document.querySelectorAll('[data-reveal="lines"]').forEach(el => {
      const s = split(el, 'lines');
      gsap.set(s.lines, { yPercent: 100, opacity: 0 });
      gsap.to(s.lines, { yPercent: 0, opacity: 1, duration: 0.8, stagger: 0.08, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%' } });
    });

    // step / card / stat blocks
    document.querySelectorAll('[data-reveal="step"]').forEach((el, i) => {
      gsap.from(el, { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%' } });
    });

    // scrub-lit paragraph — each word brightens as it passes.
    document.querySelectorAll('[data-reveal="scrub"]').forEach(el => {
      const text = el.textContent.trim();
      el.innerHTML = text.split(/(\s+)/).map(t =>
        /^\s+$/.test(t) ? t : `<span class="word">${t}</span>`).join('');
      const words = el.querySelectorAll('.word');
      gsap.to(words, {
        opacity: 1, ease: 'none', stagger: 1,
        scrollTrigger: { trigger: el, start: 'top 75%', end: 'bottom 60%', scrub: true }
      });
    });
  }

  /* ============================================================
     6. MARQUEE — seamless loop; direction flips with scroll vel.
     ============================================================ */
  function setMarquee() {
    const track = document.getElementById('marquee');
    if (!track) return;
    const row = track.querySelector('.marquee__row');
    // duplicate rows to fill 2x width for a seamless loop
    for (let i = 0; i < 3; i++) track.appendChild(row.cloneNode(true));
    const rowW = row.getBoundingClientRect().width;
    const loop = gsap.to(track, { x: -rowW, duration: 14, ease: 'none', repeat: -1 });
    if (!isMobile && !REDUCED) {
      ScrollTrigger.create({
        trigger: track, start: 'top bottom', end: 'bottom top',
        onUpdate: self => { loop.timeScale(1 + Math.abs(self.getVelocity() / 1200)); }
      });
    }
  }

  /* ============================================================
     6b. HORIZONTAL SCROLL — pin the section, translate the track
         on X driven by vertical scroll (scrub). The signature
         "sideways" section from both reference sites. Disabled on
         mobile, where CSS falls back to native swipe.
     ============================================================ */
  function setHorizontal() {
    const section = document.querySelector('.hscroll');
    const track = document.getElementById('hTrack');
    if (!section || !track || isMobile || REDUCED) return;

    // Sticky-stage model: the section reserves its own height and a
    // position:sticky stage does the "pinning". No pin-spacer → the next
    // section can never overlap this one.
    const distance = () => track.scrollWidth - window.innerWidth;
    const setHeight = () => { section.style.height = (window.innerHeight + distance()) + 'px'; };
    setHeight();
    ScrollTrigger.addEventListener('refreshInit', setHeight);

    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        invalidateOnRefresh: true
      }
    });

    // subtle per-card parallax as they cross the viewport
    gsap.utils.toArray('.hscroll .crew').forEach(card => {
      gsap.fromTo(card, { y: 40 }, {
        y: -40, ease: 'none',
        scrollTrigger: {
          trigger: card,
          containerAnimation: tween,
          start: 'left right',
          end: 'right left',
          scrub: true
        }
      });
    });

    // media image parallaxes horizontally inside its frame
    section.querySelectorAll('.hgmedia img').forEach(img => {
      gsap.fromTo(img, { xPercent: -8 }, {
        xPercent: 8, ease: 'none',
        scrollTrigger: { trigger: img.closest('.hpanel'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true }
      });
    });

    // mosaic tiles stagger in as the panel lands
    const tiles = section.querySelectorAll('.mosaic .tile');
    if (tiles.length) {
      gsap.from(tiles, {
        y: 40, opacity: 0, scale: 0.92, duration: 0.7, stagger: 0.09, ease: 'power3.out',
        scrollTrigger: { trigger: section.querySelector('.hpanel--mosaic'), containerAnimation: tween, start: 'left 75%' }
      });
    }
  }

  /* ============================================================
     6c. HORIZONTAL HERO (variation) — the whole hero is a pinned
         sideways-scrolling sequence. The coral weft thread draws
         across as you scroll, crossing the cobalt warp = the
         weave forming under scroll control.
     ============================================================ */
  function setHorizontalHero() {
    const section = document.querySelector('.hhero');
    if (!section) return;
    const track = document.getElementById('hheroTrack');
    const bar = document.getElementById('hheroBar');
    const weft = section.querySelector('.hhero__weft');

    // title char reveal on load
    section.querySelectorAll('.hhero__title .line').forEach(l => split(l, 'chars'));
    const chars = section.querySelectorAll('.hhero__title .char');
    if (!REDUCED) {
      gsap.set(chars, { yPercent: 120 });
      gsap.to(chars, { yPercent: 0, duration: 1, stagger: 0.02, ease: 'power4.out', delay: 0.15 });
      gsap.from(section.querySelectorAll('.hhero__panel--title .eyebrow'), { opacity: 0, y: 20, duration: 0.8, delay: 0.1 });
      gsap.from('.hhero__scrollhint, .hhero__progress', { opacity: 0, duration: 1, delay: 0.8 });
    }

    if (isMobile || REDUCED) return; // CSS native-swipe fallback

    // Sticky-stage model (see setHorizontal) — reliable, no pin-spacer.
    const distance = () => track.scrollWidth - window.innerWidth;
    const setHeight = () => { section.style.height = (window.innerHeight + distance()) + 'px'; };
    setHeight();
    ScrollTrigger.addEventListener('refreshInit', setHeight);

    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section, start: 'top top', end: 'bottom bottom',
        scrub: true, invalidateOnRefresh: true,
        onUpdate: self => {
          if (bar) bar.style.transform = 'scaleX(' + self.progress + ')';
          if (weft) weft.style.transform = 'scaleX(' + self.progress + ')';
        }
      }
    });

    // each non-title panel rises slightly as it enters the viewport
    gsap.utils.toArray('.hhero__panel:not(.hhero__panel--title)').forEach(panel => {
      gsap.from(panel.children, {
        y: 60, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out',
        scrollTrigger: { trigger: panel, containerAnimation: tween, start: 'left 80%' }
      });
    });

    // mosaic panel: tiles stagger in as the panel lands
    const tiles = section.querySelectorAll('.mosaic .tile');
    if (tiles.length) {
      gsap.from(tiles, {
        y: 40, opacity: 0, scale: 0.92, duration: 0.7, stagger: 0.09, ease: 'power3.out',
        scrollTrigger: { trigger: section.querySelector('.hhero__panel--mosaic'), containerAnimation: tween, start: 'left 75%' }
      });
    }

    // media panel: image parallaxes horizontally inside its frame as it crosses
    const mediaImg = section.querySelector('.hhero__media-img');
    if (mediaImg) {
      gsap.fromTo(mediaImg, { xPercent: -8 }, {
        xPercent: 8, ease: 'none',
        scrollTrigger: {
          trigger: mediaImg.closest('.hhero__panel--media'),
          containerAnimation: tween, start: 'left right', end: 'right left', scrub: true
        }
      });
    }
  }

  /* ============================================================
     7. STAT COUNT-UP
     ============================================================ */
  function setCounters() {
    document.querySelectorAll('[data-count]').forEach(el => {
      const end = +el.getAttribute('data-count');
      const obj = { v: 0 };
      ScrollTrigger.create({
        trigger: el, start: 'top 85%', once: true,
        onEnter: () => gsap.to(obj, {
          v: end, duration: 1.6, ease: 'power2.out',
          onUpdate: () => { el.textContent = Math.round(obj.v); }
        })
      });
    });
  }

  /* ============================================================
     8. HEADER — hide on scroll-down, show on scroll-up.
     ============================================================ */
  function setHeader() {
    const header = document.getElementById('header');
    let last = 0;
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: self => {
        const y = self.scroll();
        if (y > last && y > 200) gsap.to(header, { yPercent: -110, duration: 0.5, ease: 'power3.out' });
        else gsap.to(header, { yPercent: 0, duration: 0.5, ease: 'power3.out' });
        last = y;
      }
    });
  }

  /* ============================================================
     9. WEAVE parallax on scroll (hero threads drift)
     ============================================================ */
  function setWeaveParallax() {
    if (REDUCED) return;
    gsap.to(heroWeave, {
      yPercent: 12, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
  }

  /* ============================================================
     10. TRANSITION VEIL — Swup-style panel on in-page anchor
         clicks: slide veil up, smooth-scroll, slide it away.
     ============================================================ */
  function setVeilNav() {
    const veil = document.getElementById('veil');
    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', e => {
        const id = a.getAttribute('href');
        const target = id === '#top' ? document.body : document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        if (REDUCED) { scrollTo(id); return; }
        const tl = gsap.timeline();
        tl.set(veil, { yPercent: 100 })
          .to(veil, { yPercent: 0, duration: 0.55, ease: 'power4.inOut' })
          .add(() => scrollTo(id))
          .to(veil, { yPercent: -100, duration: 0.6, ease: 'power4.inOut' }, '+=0.05')
          .set(veil, { yPercent: 100 });
      });
    });
    function scrollTo(id) {
      const y = id === '#top' ? 0 : document.querySelector(id).offsetTop;
      if (lenis) lenis.scrollTo(y, { immediate: true });
      else window.scrollTo(0, y);
    }
  }

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    setSmooth();
    setCursor();
    setReveals();
    setMarquee();
    setHorizontal();
    setHorizontalHero();
    setCounters();
    setHeader();
    setWeaveParallax();
    setVeilNav();

    // vertical hero entrance (only on the vertical-hero page)
    if (document.querySelector('.hero')) {
      if (!REDUCED) {
        drawWeave(heroLines, 0.1);
        const heroChars = document.querySelectorAll('.hero__title .char');
        gsap.set(heroChars, { yPercent: 120 });
        gsap.to(heroChars, { yPercent: 0, duration: 1, stagger: 0.02, ease: 'power4.out', delay: 0.2 });
        gsap.from('.hero .eyebrow', { opacity: 0, y: 20, duration: 0.8, delay: 0.1 });
        gsap.from('.hero__foot', { opacity: 0, y: 30, duration: 1, delay: 0.6, ease: 'power3.out' });
        gsap.from('.hero__scroll', { opacity: 0, duration: 1, delay: 1 });
      } else {
        drawWeave(heroLines);
      }
    }

    // cta weave draws when scrolled into view
    ScrollTrigger.create({
      trigger: '.cta', start: 'top 70%', once: true,
      onEnter: () => drawWeave(ctaLines)
    });

    ScrollTrigger.refresh();

    // Re-measure once late-loading fonts (Geist) settle and on full load —
    // stale heights are what make pinned sections overlap their neighbours.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh());
  }

  /* boot: split hero title up-front so preloader→hero is seamless */
  document.addEventListener('DOMContentLoaded', () => {
    // pre-split hero title lines into chars before reveal
    document.querySelectorAll('.hero__title .line').forEach(line => split(line, 'chars'));
    preload().then(init);
  });
})();
