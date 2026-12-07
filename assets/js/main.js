/* =========================================================
   TRUSTIFY DEVELOPERS: Interactions & motion
   Lenis smooth scroll · GSAP + ScrollTrigger · Swiper · Bootstrap
   ========================================================= */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isHome = !!document.querySelector('.hero');

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Lenis smooth scroll ---------- */
  let lenis = null;
  if (!reduceMotion && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const stopScroll = () => lenis && lenis.stop();
  const startScroll = () => lenis && lenis.start();
  const scrollToTarget = (target) => {
    const offset = target === 0 || (target && target.id === 'top') ? 0 : -90;
    if (lenis) lenis.scrollTo(target, { offset, duration: 1.4 });
    else if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'smooth' });
    else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY + offset, behavior: 'smooth' });
  };

  /* ---------- Header: solid / hide on scroll ---------- */
  const header = $('#siteHeader');
  let lastY = 0;
  const onScroll = (y) => {
    header.classList.toggle('is-scrolled', y > 40);
    document.body.classList.toggle('on-hero', y < window.innerHeight * 0.6);
    if (y > 300 && y > lastY + 4) header.classList.add('is-hidden');
    else if (y < lastY - 4 || y < 300) header.classList.remove('is-hidden');
    lastY = y;
  };
  if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll));
  else window.addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });

  document.body.classList.toggle('on-hero', window.scrollY < window.innerHeight * 0.6);

  /* ---------- Active nav link ---------- */
  const navLinks = $$('.nav-links [data-spy]');
  navLinks.forEach((link) => {
    const section = $(link.dataset.spy);
    if (!section) return;
    ScrollTrigger.create({
      trigger: section, start: 'top 45%', end: 'bottom 45%',
      onToggle: (self) => {
        if (!self.isActive) return;
        navLinks.forEach((l) => l.classList.toggle('active', l === link));
      },
    });
  });

  /* ---------- Anchor links (smooth) ---------- */
  const offcanvasEl = $('#mobileNav');
  const offcanvas = bootstrap.Offcanvas.getOrCreateInstance(offcanvasEl);
  offcanvasEl.addEventListener('show.bs.offcanvas', stopScroll);
  offcanvasEl.addEventListener('hidden.bs.offcanvas', startScroll);

  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id === '#') { e.preventDefault(); return; }
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      if (offcanvasEl.classList.contains('show')) {
        offcanvas.hide();
        setTimeout(() => scrollToTarget(target), 350);
      } else {
        scrollToTarget(target);
      }
    });
  });

  /* ---------- Mega menus (Locations, Developers) ----------
     Open on hover with a short grace period so the pointer can travel from the trigger to the card,
     and on click / keyboard. Esc, the scrim, scrolling, or picking a link closes them. */
  function initMega() {
    const items = $$('.has-mega');
    if (!items.length) return { close() {} };
    const scrim = $('.mega-scrim');
    const hoverable = window.matchMedia('(hover: hover) and (min-width: 992px)');
    const panelOf = (item) => $('#' + $('.nav-trigger', item).getAttribute('aria-controls'));
    let current = null;
    let closeTimer = null;
    let openedAt = 0;
    const setState = (item, on) => {
      item.classList.toggle('is-open', on);
      $('.nav-trigger', item).setAttribute('aria-expanded', on);
      panelOf(item).classList.toggle('is-open', on);
    };
    const open = (item) => {
      clearTimeout(closeTimer);
      if (current === item) return;
      if (current) setState(current, false);
      current = item;
      setState(item, true);
      header.classList.add('mega-open');
      header.classList.remove('is-hidden');
      scrim.classList.add('is-on');
      openedAt = lenis ? lenis.scroll : window.scrollY;
    };
    const close = () => {
      clearTimeout(closeTimer);
      if (!current) return;
      setState(current, false);
      current = null;
      header.classList.remove('mega-open');
      scrim.classList.remove('is-on');
    };
    const closeSoon = () => { clearTimeout(closeTimer); closeTimer = setTimeout(close, 240); };

    items.forEach((item) => {
      const trigger = $('.nav-trigger', item);
      const panel = panelOf(item);
      trigger.addEventListener('click', () => (current === item ? close() : open(item)));
      [item, panel].forEach((el) => {
        el.addEventListener('mouseenter', () => { if (hoverable.matches) open(item); });
        el.addEventListener('mouseleave', () => { if (hoverable.matches) closeSoon(); });
      });
      $$('a, button', panel).forEach((el) => el.addEventListener('click', () => { if (!el.dataset.cityTab) close(); }));
    });
    $$('.nav-links > a, .nav-search, .brand', header).forEach((el) => el.addEventListener('mouseenter', () => { if (hoverable.matches && current) closeSoon(); }));
    scrim.addEventListener('click', close);
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !current) return;
      const t = $('.nav-trigger', current);
      close();
      t.focus();
    });
    header.addEventListener('focusout', (e) => { if (current && !header.contains(e.relatedTarget)) close(); });
    const onScrollClose = (y) => { if (current && Math.abs(y - openedAt) > 60) close(); };
    if (lenis) lenis.on('scroll', ({ scroll }) => onScrollClose(scroll));
    else window.addEventListener('scroll', () => onScrollClose(window.scrollY), { passive: true });

    // Locations: hovering / focusing a city shows its micro-markets
    const tabs = $$('[data-city-tab]');
    const sets = $$('[data-city-set]');
    const pick = (tab) => {
      tabs.forEach((t) => { const on = t === tab; t.classList.toggle('is-active', on); t.setAttribute('aria-pressed', on); });
      sets.forEach((s) => s.classList.toggle('is-active', s.dataset.citySet === tab.dataset.cityTab));
    };
    tabs.forEach((t) => {
      t.addEventListener('mouseenter', () => pick(t));
      t.addEventListener('focus', () => pick(t));
      t.addEventListener('click', () => pick(t));
    });
    return { close };
  }

  /* ---------- Image warm-up ----------
     Big photos decoding the moment they scroll in (or swap in mid-animation, as in the pinned Why
     section) cause dropped frames. When a section comes within ~2 screens, fetch and decode all of
     its photos in the background so scrolling and pinned swaps stay smooth. */
  function warmImages() {
    $$('img').forEach((img) => { img.decoding = 'async'; });
    if (!('IntersectionObserver' in window)) return;
    const warm = (img) => {
      img.loading = 'eager';
      if (img.decode) img.decode().catch(() => {});
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        $$('img[loading="lazy"]', e.target).forEach(warm);
      });
    }, { rootMargin: '1800px 0px' });
    $$('section, footer').forEach((s) => io.observe(s));
  }

  /* ---------- Hero backdrop: two photos cross-fade ---------- */
  const heroSlider = (() => {
    const bgs = $$('.hero-bg');
    let index = 0;
    let timer = null;
    return {
      start: () => {
        if (bgs.length < 2 || timer) return;
        timer = setInterval(() => {
          bgs[index].classList.remove('is-active');
          index = (index + 1) % bgs.length;
          bgs[index].classList.add('is-active');
        }, 7000);
      },
    };
  })();

  /* ---------- Hero: scroll shrink ---------- */
  function initHero() {
    if (reduceMotion) return;
    const hero = $('.hero');
    const scene = $('.hero-scene');
    // Scroll: frame shrinks into a rounded card while the scene zooms
    const tl = gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    tl.fromTo(scene, { scale: 1.02, yPercent: 0 }, { scale: 1.2, yPercent: 8, ease: 'none' }, 0)
      .to('.hx-inner', { yPercent: -14, opacity: 0, ease: 'none' }, 0);
  }

  /* ---------- Header search ----------
     The icon grows into a search bar over the nav. Results are built from what the page already
     lists (project cards, the Locations menu, the developer logos), grouped and ranked live. */
  function initSearch(mega) {
    const bar = $('#headerSearch');
    const form = $('#searchForm');
    const input = $('#searchInput');
    const panel = $('#searchResults');
    const openBtn = $('[data-search-open]');
    // shorter prompt where the bar is narrow
    const mqNarrow = window.matchMedia('(max-width: 575.98px)');
    const setPlaceholder = () => { input.placeholder = mqNarrow.matches ? 'Search projects, places…' : 'Search projects, locations or developers…'; };
    setPlaceholder();
    mqNarrow.addEventListener('change', setPlaceholder);
    const cityName = {};
    const esc = (s) => s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/gurugram/g, 'gurgaon');

    // ---- index
    $$('[data-city-tab]').forEach((t) => { cityName[t.dataset.cityTab] = $('.mega-city-name', t).textContent.trim(); });
    const data = (window.TRUSTIFY_DATA && window.TRUSTIFY_DATA.projects) || [];
    const countIn = (key) => data.filter((p) => p.city === key).length;
    const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
    const projects = data.map((p) => ({
      type: 'project', slug: p.slug, name: p.name, sub: p.location, tag: p.status, img: p.thumb, extra: p.cityName + ' ' + p.config,
    }));
    const cities = Object.keys(cityName).map((key) => ({
      type: 'city', key, name: cityName[key], sub: countIn(key) ? plural(countIn(key), 'project') + ' listed' : 'City', tag: 'City',
    }));
    const markets = $$('[data-city-set]').flatMap((set) => $$('.mega-markets-list a', set).map((a) => ({
      type: 'market', key: set.dataset.citySet, name: a.textContent.trim(), sub: cityName[set.dataset.citySet], tag: 'Area',
    })));
    const devs = $$('.mega-logo').map((b) => ({
      type: 'dev', name: $('span', b).textContent.trim(), sub: 'Developer partner', tag: 'Developer',
      img: $('img', b).getAttribute('src'), project: b.dataset.project,
    }));
    [...projects, ...cities, ...markets, ...devs].forEach((r) => { r.hay = norm([r.name, r.sub, r.tag, r.extra].join(' ')); r.nName = norm(r.name); });

    // ---- ranking: every word must match; name hits beat detail hits
    const score = (r, words, q) => {
      if (!words.every((w) => r.hay.includes(w))) return -1;
      if (r.nName === q) return 100;
      if (r.nName.startsWith(q)) return 80;
      if (r.nName.split(/\s+/).some((p) => p.startsWith(words[0]))) return 60;
      if (r.nName.includes(q)) return 40;
      return 20;
    };
    const find = (list, words, q, max) => list.map((r) => [score(r, words, q), r]).filter(([s]) => s >= 0)
      .sort((x, y) => y[0] - x[0] || x[1].name.localeCompare(y[1].name)).slice(0, max).map(([, r]) => r);

    const mark = (text, words) => {
      let out = esc(text);
      words.forEach((w) => {
        if (w.length < 1) return;
        const re = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
        out = out.replace(/(^|>)([^<]+)/g, (m, lead, txt) => lead + txt.replace(re, '<mark>$1</mark>'));
      });
      return out;
    };
    const thumb = (r) => {
      if (r.type === 'project') return `<span class="sr-thumb"><img src="${esc(r.img)}" alt="" loading="lazy" /></span>`;
      if (r.type === 'dev') return `<span class="sr-thumb sr-thumb--logo"><img src="${esc(r.img)}" alt="" loading="lazy" /></span>`;
      return `<span class="sr-thumb sr-thumb--icon"><i class="bi ${r.type === 'city' ? 'bi-buildings' : 'bi-geo-alt'}"></i></span>`;
    };

    let items = [];
    let active = -1;
    const render = () => {
      const q = norm(input.value.trim());
      const words = q.split(/\s+/).filter(Boolean);
      let groups;
      if (!q) {
        groups = [['Explore cities', cities], ['Featured projects', projects.slice(0, 3)], ['Developer partners', devs.slice(0, 4)]];
      } else {
        groups = [['Projects', find(projects, words, q, 5)], ['Locations', find([...cities, ...markets], words, q, 6)], ['Developers', find(devs, words, q, 5)]];
      }
      groups = groups.filter(([, list]) => list.length);
      items = groups.flatMap(([, list]) => list);
      active = q && items.length ? 0 : -1;
      if (!items.length) {
        panel.innerHTML = `<div class="sr-empty"><p>No matches for <strong>“${esc(input.value.trim())}”</strong>. Try a city, an area like Sector 150, or a developer.</p><button type="button" data-bs-toggle="modal" data-bs-target="#enquiryModal">Ask an Advisor</button></div>`;
      } else {
        let i = 0;
        panel.innerHTML = groups.map(([label, list]) => `<div class="sr-group" role="group" aria-label="${esc(label)}"><span class="sr-label">${esc(label)}</span>${list.map((r) => {
          const id = i++;
          return `<button type="button" class="sr-item" role="option" id="sr-${id}" data-i="${id}">${thumb(r)}<span class="sr-text"><strong>${mark(r.name, words)}</strong><small>${mark(r.sub, words)}</small></span>${r.tag ? `<span class="sr-tag">${esc(r.tag)}</span>` : ''}</button>`;
        }).join('')}</div>`).join('');
      }
      paintActive(false);
      input.setAttribute('aria-expanded', 'true');
    };
    const paintActive = (scroll = true) => {
      $$('.sr-item', panel).forEach((el, k) => { el.classList.toggle('is-active', k === active); el.setAttribute('aria-selected', k === active); });
      const el = active >= 0 ? $('#sr-' + active, panel) : null;
      if (el) { input.setAttribute('aria-activedescendant', el.id); if (scroll) el.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
    };

    // ---- open / close
    let isOpen = false;
    const open = () => {
      if (isOpen) return;
      isOpen = true;
      mega.close();
      header.classList.add('search-open');
      header.classList.remove('is-hidden');
      $('.mega-scrim').classList.add('is-on');
      openBtn.setAttribute('aria-expanded', 'true');
      stopScroll();
      render();
      setTimeout(() => input.focus({ preventScroll: true }), 120);
    };
    const close = (refocus) => {
      if (!isOpen) return;
      isOpen = false;
      header.classList.remove('search-open');
      $('.mega-scrim').classList.remove('is-on');
      openBtn.setAttribute('aria-expanded', 'false');
      input.setAttribute('aria-expanded', 'false');
      input.blur();
      startScroll();
      if (refocus) openBtn.focus({ preventScroll: true });
    };

    // ---- choosing a result
    const choose = (r) => {
      close();
      input.value = '';
      if (r.type === 'project') {
        const el = $('[data-slug="' + r.slug + '"]');
        if (!el) { goTo('projects.html#' + r.slug); return; }
        if (window.TrustifyFilter) window.TrustifyFilter.reveal(el);
        setTimeout(() => {
          scrollToTarget(el);
          el.classList.add('is-found');
          setTimeout(() => el.classList.remove('is-found'), 2600);
        }, 120);
      } else if (r.type === 'city' || r.type === 'market') {
        if (window.TrustifyFilter) window.TrustifyFilter.city(r.key);
        else goTo('projects.html?city=' + r.key);
      } else if (r.type === 'dev') {
        bootstrap.Modal.getOrCreateInstance($('#enquiryModal')).show({ dataset: { project: r.project } });
      }
    };

    openBtn.addEventListener('click', open);
    $$('[data-search-close]').forEach((b) => b.addEventListener('click', () => close(true)));
    $('.mega-scrim').addEventListener('click', () => close());
    input.addEventListener('input', render);
    panel.addEventListener('mousemove', (e) => {
      const el = e.target.closest('.sr-item');
      if (el && +el.dataset.i !== active) { active = +el.dataset.i; paintActive(false); }
    });
    panel.addEventListener('click', (e) => {
      const el = e.target.closest('.sr-item');
      if (el) choose(items[+el.dataset.i]);
      else if (e.target.closest('[data-bs-toggle="modal"]')) close();
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (items.length) choose(items[active >= 0 ? active : 0]);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!items.length) return;
        active = e.key === 'ArrowDown' ? (active + 1) % items.length : (active - 1 + items.length) % items.length;
        paintActive();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) close(true);
      // "/" opens search from anywhere, like most search UIs
      if (e.key === '/' && !isOpen && !/input|textarea|select/i.test(document.activeElement.tagName) && !document.querySelector('.modal.show')) { e.preventDefault(); open(); }
    });
    document.addEventListener('pointerdown', (e) => { if (isOpen && !bar.contains(e.target) && !openBtn.contains(e.target)) close(); });
  }

  /* ---------- Navigation ----------
     Plain page loads: no curtain, no loader. (Search uses this to change page.) */
  function goTo(url) { window.location.href = url; }

  /* ---------- Start ----------
     Every page shows complete straight away. pages.js waits on 'trustify:intro' for its
     hash / filter scrolling, so it is still fired once the page is up. */
  function ready() {
    if (isHome && !reduceMotion) heroSlider.start();
    window.Trustify.introFired = true;
    document.dispatchEvent(new CustomEvent('trustify:intro'));
  }

  /* ---------- Scroll reveals ---------- */
  function initReveals() {
    if (reduceMotion || !$('.reveal-up')) return;

    gsap.set('.reveal-up', { y: 50, opacity: 0 });
    ScrollTrigger.batch('.reveal-up', {
      start: 'top 88%',
      once: true,
      onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, duration: 1, stagger: 0.12, ease: 'power3.out', overwrite: true }),
    });

    $$('.img-reveal').forEach((el) => {
      gsap.fromTo(el, { clipPath: 'inset(0 0 100% 0)' }, {
        clipPath: 'inset(0 0 0% 0)', duration: 1.4, ease: 'power3.inOut',
        scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      });
    });

    $$('[data-parallax]').forEach((img) => {
      gsap.fromTo(img, { yPercent: -6 }, {
        yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    // Featured CTA: the landscape rises out of the page, dissolving in from the bottom up
    if ($('.featured')) {
      // y: 0 replaces the CSS fallback offset (translateY(-75%)) so only yPercent drives the veil
      gsap.fromTo('.featured-veil', { y: 0, yPercent: -23 }, {
        y: 0, yPercent: -75, ease: 'none',
        // fully revealed by the time the scene's foot reaches the bottom of the screen, on any screen height
        scrollTrigger: { trigger: '.featured-scape', start: 'top 98%', end: 'bottom 98%', scrub: true },
      });
      gsap.fromTo('.featured-scape img', { scale: 1.14 }, {
        scale: 1, ease: 'none',
        scrollTrigger: { trigger: '.featured-scape', start: 'top bottom', end: 'bottom bottom', scrub: true },
      });
      const ftl = gsap.timeline({ scrollTrigger: { trigger: '.featured', start: 'top 72%', once: true } });
      ftl.from('.featured .lux-orn i', { scaleX: 0, duration: 1.2, ease: 'expo.out', transformOrigin: (i) => (i ? 'left' : 'right') })
        .from('.featured .lux-orn svg', { scale: 0, rotate: -180, duration: 1, ease: 'back.out(2)' }, 0.1)
        .from('.featured-eyebrow', { letterSpacing: '1em', opacity: 0, duration: 1.3, ease: 'expo.out' }, 0.2)
        .fromTo('.featured-script', { clipPath: 'inset(-30% 100% -30% 0%)' }, { clipPath: 'inset(-30% 0% -30% 0%)', duration: 1.6, ease: 'power2.inOut' }, 0.35)
        .from('.featured-title-main', { yPercent: 60, opacity: 0, duration: 1.2, ease: 'expo.out' }, 0.5)
        .from('.featured-loc, .featured-facts li, .featured-ctas > *', { y: 26, opacity: 0, duration: 1, stagger: 0.08, ease: 'expo.out', clearProps: 'transform,opacity' }, 0.75);
    }

    // Status tiles and offer cards: subtle stagger
    if ($('.status-grid')) gsap.from('.status-tile', {
      y: 60, opacity: 0, duration: 1.1, stagger: 0.15, ease: 'power3.out',
      scrollTrigger: { trigger: '.status-grid', start: 'top 85%', once: true },
    });
  }

  /* ---------- Counters ---------- */
  function initCounters() {
    $$('[data-count]').forEach((el) => {
      const end = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.decimals || '0', 10);
      const fmt = (v) => (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-IN'));
      if (reduceMotion) { el.textContent = fmt(end); return; }
      const o = { v: 0 };
      ScrollTrigger.create({
        trigger: el, start: 'top 92%', once: true,
        onEnter: () => gsap.to(o, { v: end, duration: 2, ease: 'power2.out', onUpdate: () => { el.textContent = fmt(o.v); } }),
      });
    });
  }

  /* ---------- Project filter ---------- */
  const tabs = $$('.filter-tabs button');
  function applyFilter(filter) {
    tabs.forEach((t) => t.classList.toggle('active', t.dataset.filter === filter));
    const cols = $$('.project-col');
    cols.forEach((c) => c.classList.toggle('is-hidden', filter !== 'all' && c.dataset.city !== filter));
    const shown = cols.filter((c) => !c.classList.contains('is-hidden'));
    gsap.fromTo(shown, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: 'power3.out' });
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }
  tabs.forEach((t) => t.addEventListener('click', () => applyFilter(t.dataset.filter)));
  // search hands city / project picks to whichever page can show them in place
  if (tabs.length) {
    window.TrustifyFilter = {
      city: (key) => { applyFilter(key); setTimeout(() => scrollToTarget($('#projects')), 120); },
      reveal: (el) => { if (el.classList.contains('is-hidden')) applyFilter('all'); },
    };
  }
  $$('[data-go-filter]').forEach((a) => a.addEventListener('click', () => applyFilter(a.dataset.goFilter)));

  /* ---------- T.R.U.S.T values (NPS-style pinned section) ---------- */
  function initValues() {
    const cols = $$('.value-col');
    const bgs = $$('.values-bgs img');
    let current = 0;
    const setActive = (i) => {
      if (i === current) return;
      current = i;
      cols.forEach((c, k) => c.classList.toggle('active', k === i));
      bgs.forEach((b, k) => b.classList.toggle('active', k === i));
    };

    const mm = gsap.matchMedia();
    mm.add('(min-width: 992px)', () => {
      if (reduceMotion) return;
      const st = ScrollTrigger.create({
        trigger: '.values', start: 'top top', end: '+=' + window.innerHeight * 3,
        pin: true, anticipatePin: 1,
        onUpdate: (self) => setActive(Math.min(cols.length - 1, Math.floor(self.progress * cols.length))),
      });
      const handlers = cols.map((c, i) => {
        const h = () => {
          const y = st.start + (st.end - st.start) * ((i + 0.5) / cols.length);
          lenis ? lenis.scrollTo(y, { duration: 1 }) : window.scrollTo({ top: y, behavior: 'smooth' });
        };
        c.addEventListener('click', h);
        return h;
      });
      return () => cols.forEach((c, i) => c.removeEventListener('click', handlers[i]));
    });
    mm.add('(max-width: 991.98px)', () => {
      // On smaller screens the columns are stacked; rotate the background gently.
      const id = setInterval(() => {
        const next = (current + 1) % bgs.length;
        bgs.forEach((b, k) => b.classList.toggle('active', k === next));
        current = next;
      }, 4000);
      return () => clearInterval(id);
    });
  }

  /* ---------- About: ATS-style welcome with premium motion ---------- */
  function splitChars(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map((w) => '<span class="word" aria-hidden="true">' + [...w].map((c) => '<span class="char">' + c + '</span>').join('') + '</span>').join(' ');
    return $$('.char', el);
  }
  function splitWords(el) {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => '<span class="w">' + w + '</span>').join(' ');
    return $$('.w', el);
  }

  function initAbout() {
    if (reduceMotion || !$('.about')) return;
    const head = $('.about-head');
    // emblem: mark draws itself, wordmark letter-spacing settles
    const paths = $$('.about-mark path');
    paths.forEach((p) => { const l = p.getTotalLength(); gsap.set(p, { strokeDasharray: l, strokeDashoffset: l }); });
    const tl = gsap.timeline({ scrollTrigger: { trigger: head, start: 'top 80%', once: true } });
    tl.to(paths, { strokeDashoffset: 0, duration: 1.4, stagger: 0.25, ease: 'power2.inOut' })
      .from('.about-word', { letterSpacing: '1.1em', opacity: 0, duration: 1.4, ease: 'expo.out' }, 0.2)
      .from('.about-tag', { clipPath: 'inset(0 50% 0 50%)', duration: 1, ease: 'expo.out' }, 0.6);

    // title: characters rise and unfold
    const chars = splitChars($('[data-split-chars]'));
    gsap.from(chars, {
      yPercent: 110, rotateX: -70, opacity: 0, transformOrigin: '50% 100%',
      duration: 1.1, stagger: 0.025, ease: 'expo.out',
      scrollTrigger: { trigger: '.about-title', start: 'top 85%', once: true },
    });

    // paragraph: words light up as you read (scrubbed)
    const words = splitWords($('[data-split-words]'));
    gsap.fromTo(words, { opacity: 0.16 }, {
      opacity: 1, stagger: 0.05, ease: 'none',
      scrollTrigger: { trigger: '.about-lead', start: 'top 82%', end: 'bottom 45%', scrub: true },
    });

    gsap.from('.about-stem', { scaleY: 0, ease: 'none', scrollTrigger: { trigger: '.about-stem', start: 'top 90%', end: 'bottom 60%', scrub: true } });

    // image: opens from an arch into the full frame, photo settles from a zoom
    const frame = $('.about-frame');
    gsap.fromTo(frame, { clipPath: 'inset(10% 22% 0% 22% round 50vw 50vw 24px 24px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 24px 24px 24px 24px)', ease: 'none',
      scrollTrigger: { trigger: frame, start: 'top 95%', end: 'top 25%', scrub: true },
    });
    gsap.fromTo('.about-frame img', { scale: 1.35 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.about-chip', {
      y: 50, opacity: 0, duration: 1.1, stagger: 0.12, ease: 'expo.out',
      scrollTrigger: { trigger: frame, start: 'top 35%', once: true },
    });
    gsap.from('.about-ai, .about-foot', { opacity: 0, y: 20, duration: 1, scrollTrigger: { trigger: frame, start: 'top 40%', once: true } });
  }

  /* ---------- What We Build: luxury expanding panels ---------- */
  function initBuild() {
    const section = $('.build');
    if (!section) return;
    const panels = $$('.build-panel', section);
    const desktop = window.matchMedia('(min-width: 992px)');
    const activate = (p) => panels.forEach((x) => {
      const on = x === p;
      x.classList.toggle('is-active', on);
      x.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    panels.forEach((p) => {
      p.addEventListener('mouseenter', () => { if (desktop.matches) activate(p); });
      p.addEventListener('focusin', () => activate(p));
      p.addEventListener('click', () => activate(p));
      p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { if (e.target === p) { e.preventDefault(); activate(p); } } });
    });
    if (reduceMotion) return;

    const head = $('.build-head', section);
    const tl = gsap.timeline({ scrollTrigger: { trigger: head, start: 'top 80%', once: true } });
    tl.from('.build-orn i', { scaleX: 0, duration: 1.2, ease: 'expo.out', transformOrigin: (i) => (i ? 'left' : 'right') })
      .from('.build-orn svg', { scale: 0, rotate: -180, duration: 1, ease: 'back.out(2)' }, 0.1)
      .from('.build-eyebrow', { letterSpacing: '1em', opacity: 0, duration: 1.3, ease: 'expo.out' }, 0.2)
      .fromTo('.build-script', { clipPath: 'inset(-30% 100% -30% 0%)' }, { clipPath: 'inset(-30% 0% -30% 0%)', duration: 1.6, ease: 'power2.inOut' }, 0.35);

    const chars = splitChars($('[data-build-chars]', section));
    gsap.from(chars, {
      yPercent: 110, rotateX: -70, opacity: 0, transformOrigin: '50% 100%',
      duration: 1.1, stagger: 0.03, ease: 'expo.out',
      scrollTrigger: { trigger: '.build-title', start: 'top 82%', once: true },
    });

    const words = splitWords($('[data-build-words]', section));
    gsap.fromTo(words, { opacity: 0.18 }, {
      opacity: 1, stagger: 0.05, ease: 'none',
      scrollTrigger: { trigger: '.build-lead', start: 'top 82%', end: 'bottom 45%', scrub: true },
    });
    gsap.from('.build-stem', { scaleY: 0, ease: 'none', scrollTrigger: { trigger: '.build-stem', start: 'top 90%', end: 'bottom 60%', scrub: true } });

    // panels rise open like curtains, photos settle from a zoom
    const ptl = gsap.timeline({ scrollTrigger: { trigger: '.build-panels', start: 'top 78%', once: true } });
    ptl.fromTo(panels, { clipPath: 'inset(100% 0% 0% 0% round 22px)' }, { clipPath: 'inset(0% 0% 0% 0% round 22px)', duration: 1.5, stagger: 0.16, ease: 'expo.inOut', clearProps: 'clipPath' }, 0)
      .fromTo($$('.build-img', section), { scale: 1.4 }, { scale: 1, duration: 2, stagger: 0.16, ease: 'expo.out' }, 0.3)
      .from($$('.build-panel h3', section), { y: 30, opacity: 0, duration: 1, stagger: 0.06, ease: 'expo.out' }, 0.9)
      .from('.build-foot', { y: 20, opacity: 0, duration: 1, ease: 'expo.out' }, 1.2);

    // gentle parallax on the photos while scrolling past
    mmBuild.add('(min-width: 992px)', () => {
      gsap.fromTo($$('.build-img img', section), { yPercent: -4 }, {
        yPercent: 4, ease: 'none',
        scrollTrigger: { trigger: '.build-panels', start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  }
  const mmBuild = gsap.matchMedia();

  /* ---------- Why: Northwind-style pinned image swap ---------- */
  function initWhy() {
    const section = $('.why');
    const shots = $$('.why-shot', section);
    const texts = $$('.why-text', section);
    const n = shots.length;
    const mm = gsap.matchMedia();

    mm.add('(min-width: 992px)', () => {
      if (reduceMotion) return;
      section.classList.add('is-pinned');
      // Every shot keeps the "main" box (left 13%, top 2%, 33% x 96% of the stage, set in CSS) and moves
      // only with transforms (GPU-composited, no layout work per frame). xPercent/yPercent are relative to
      // that box: e.g. "next" sits at stage left 49% -> (49 - 13) / 33 = 109%.
      const box = (l, t, w) => ({ xPercent: ((l - 13) / 33) * 100, yPercent: ((t - 2) / 96) * 100, scale: w / 33 });
      const S = {
        main: { ...box(13, 2, 33), opacity: 1 },
        next: { ...box(49, 60, 11), opacity: 1 },
        prev: { ...box(0, 0, 10), opacity: 1 },
        gonePrev: { ...box(-3, -6, 6), opacity: 0 },
        goneNext: { ...box(52, 80, 7), opacity: 0 },
      };
      gsap.set(shots, { force3D: true });
      const lines = texts.map((t) => [...t.children]);
      // copies: gsap.set writes into the vars object it is given, which would leak into the tweens below
      shots.forEach((s, i) => gsap.set(s, { ...(i === 0 ? S.main : i === 1 ? S.next : S.goneNext) }));
      lines.forEach((ls, i) => gsap.set(ls, i === 0 ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }));
      gsap.set($$('img', section), { scale: 1 });

      // Swaps run back to back at fixed positions (step k spans k..k+1) with gentle sine easing, so the photos
      // are always moving while the section is pinned: no idle stretches, no bursts. scrub 0.9 adds a soft
      // catch-up on top of Lenis so the motion glides instead of tracking every wheel tick.
      const tl = gsap.timeline({
        defaults: { ease: 'sine.inOut' },
        scrollTrigger: {
          trigger: section, start: 'top top', end: () => '+=' + window.innerHeight * (n - 1) * 0.85,
          // anticipatePin is for native scrolling and makes a pinned section jump under Lenis.
          pin: true, scrub: 0.9, invalidateOnRefresh: true,
        },
      });
      for (let k = 0; k < n - 1; k++) {
        const at = k;
        tl.set(shots[k + 1], { zIndex: 3 }, at).set(shots[k], { zIndex: 2 }, at);
        if (k > 0) tl.set(shots[k - 1], { zIndex: 1 }, at);
        const ease = 'sine.inOut';
        tl.to(shots[k], { ...S.prev, duration: 1, ease }, at);
        if (k > 0) tl.to(shots[k - 1], { ...S.gonePrev, duration: 0.8, ease }, at);
        tl.to(shots[k + 1], { ...S.main, duration: 1, ease }, at);
        tl.fromTo($('img', shots[k + 1]), { scale: 1.2 }, { scale: 1, duration: 1, ease }, at);
        if (k + 2 < n) tl.to(shots[k + 2], { ...S.next, duration: 1, ease }, at);
        tl.to(lines[k], { opacity: 0, y: -30, duration: 0.32, stagger: 0.03, ease: 'power1.in' }, at);
        tl.to(lines[k + 1], { opacity: 1, y: 0, duration: 0.42, stagger: 0.05, ease: 'power1.out' }, at + 0.5);
      }

      return () => {
        section.classList.remove('is-pinned');
        gsap.set([...shots, ...lines.flat(), ...$$('img', section)], { clearProps: 'all' });
      };
    });

    mm.add('(max-width: 991.98px)', () => {
      if (reduceMotion) return;
      $$('.why-item', section).forEach((item) => {
        gsap.from($('.why-shot', item), { clipPath: 'inset(100% 0% 0% 0% round 18px)', duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: item, start: 'top 85%', once: true } });
        gsap.from([...$('.why-text', item).children], { y: 30, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: item, start: 'top 75%', once: true } });
      });
    });
  }

  /* ---------- Developer partners: luxury logo wall ---------- */
  function initPartners() {
    const section = $('.partners');
    if (!section) return;
    if (reduceMotion) return;
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.partners-head', start: 'top 80%', once: true } });
    tl.from('.partners .lux-orn i', { scaleX: 0, duration: 1.2, ease: 'expo.out', transformOrigin: (i) => (i ? 'left' : 'right') })
      .from('.partners .lux-orn svg', { scale: 0, rotate: -180, duration: 1, ease: 'back.out(2)' }, 0.1)
      .from('.partners-eyebrow', { letterSpacing: '1em', opacity: 0, duration: 1.3, ease: 'expo.out' }, 0.2)
      .fromTo('.partners-script', { clipPath: 'inset(-30% 100% -30% 0%)' }, { clipPath: 'inset(-30% 0% -30% 0%)', duration: 1.6, ease: 'power2.inOut' }, 0.35)
      .from(splitChars($('[data-partners-chars]', section)), { yPercent: 110, rotateX: -70, opacity: 0, transformOrigin: '50% 100%', duration: 1.1, stagger: 0.03, ease: 'expo.out' }, 0.45)
      .from('.partners-lead', { y: 24, opacity: 0, duration: 1, ease: 'expo.out' }, 0.8);

    const cells = $$('.partner-cell', section);
    const ctl = gsap.timeline({ scrollTrigger: { trigger: '.partner-wall', start: 'top 82%', once: true } });
    // partition lines draw in, then the logos rise in a wave from the centre
    ctl.from(cells, { borderColor: 'rgba(221,209,194,0)', duration: 1.2, ease: 'power2.out', clearProps: 'borderColor' })
      .from($$('.partner-cell img', section), {
        y: 30, opacity: 0, duration: 1.1, ease: 'expo.out',
        stagger: { each: 0.06, grid: 'auto', from: 'center' }, clearProps: 'transform,opacity',
      }, 0.15)
      .from('.partners-note', { opacity: 0, duration: 1 }, 1);
  }

  /* ---------- Testimonials ---------- */
  function initTestimonials() {
    new Swiper('.testi-swiper', {
      slidesPerView: 1,
      spaceBetween: 20,
      speed: 800,
      loop: true,
      autoplay: reduceMotion ? false : { delay: 6000, disableOnInteraction: false },
      navigation: { nextEl: '.testi-next', prevEl: '.testi-prev' },
      pagination: { el: '.testi-pagination', clickable: true },
    });
  }

  /* ---------- Enquiry modal ---------- */
  function initModal() {
    const modalEl = $('#enquiryModal');
    const form = $('#enquiryForm');
    const success = $('#formSuccess');
    modalEl.addEventListener('show.bs.modal', (e) => {
      stopScroll();
      const project = e.relatedTarget && e.relatedTarget.dataset.project;
      $('#efProject').value = project || '';
      if (offcanvasEl.classList.contains('show')) offcanvas.hide();
    });
    modalEl.addEventListener('hidden.bs.modal', () => {
      startScroll();
      form.classList.remove('d-none');
      success.classList.add('d-none');
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (form.website.value) return; // spam honeypot
      let ok = true;
      ['efName', 'efPhone'].forEach((id) => {
        const input = $('#' + id);
        const valid = input.value.trim() !== '' && input.checkValidity();
        input.classList.toggle('is-invalid', !valid);
        if (!valid) ok = false;
      });
      if (!$('#efConsent').checked) ok = false;
      if (!ok) return;
      // TODO: send the form data to the client's CRM / email service here.
      form.reset();
      form.classList.add('d-none');
      success.classList.remove('d-none');
    });
  }

  /* ---------- Mobile: hero search as a bottom sheet ---------- */
  function initMobileSearch() {
    const form = $('.hx-search'), trig = $('.hx-msearch');
    if (!form || !trig) return;
    const mark = document.createComment('hx-search');
    form.parentNode.insertBefore(mark, form);
    const sheet = document.createElement('div');
    sheet.className = 'hx-sheet';
    sheet.innerHTML = '<div class="hx-sheet-bg" data-sheet-close></div><div class="hx-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="hxSheetTitle"><div class="hx-sheet-head"><span id="hxSheetTitle">Find your <em>property</em></span><button type="button" class="hx-sheet-x" data-sheet-close aria-label="Close search"><i class="bi bi-x-lg" aria-hidden="true"></i></button></div></div>';
    document.body.appendChild(sheet);
    const panel = sheet.querySelector('.hx-sheet-panel');
    const mq = window.matchMedia('(max-width: 767.98px)');
    let open = false;
    const close = () => {
      if (!open) return;
      open = false;
      sheet.classList.remove('is-open');
      trig.setAttribute('aria-expanded', 'false');
      startScroll();
      document.documentElement.style.overflow = '';
      trig.focus({ preventScroll: true });
    };
    const show = () => {
      open = true;
      sheet.classList.add('is-open');
      trig.setAttribute('aria-expanded', 'true');
      stopScroll();
      document.documentElement.style.overflow = 'hidden';
      setTimeout(() => { const f = form.querySelector('select'); if (f) f.focus({ preventScroll: true }); }, 350);
    };
    // phones: the form lives in the sheet; wider screens: back in the hero
    const place = () => {
      if (mq.matches) panel.appendChild(form);
      else { close(); mark.parentNode.insertBefore(form, mark.nextSibling); }
    };
    trig.addEventListener('click', show);
    sheet.addEventListener('click', (e) => { if (e.target.closest('[data-sheet-close]')) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    if (mq.addEventListener) mq.addEventListener('change', place); else mq.addListener(place);
    place();
  }

  /* ---------- Boot ---------- */
  // shared with pages.js (About / Projects / Contact)
  window.Trustify = { $, $$, lenis, reduceMotion, scrollToTarget, stopScroll, startScroll, goTo, introFired: false };
  warmImages();
  initSearch(initMega());
  if (isHome) { initHero(); initMobileSearch(); }
  initReveals();
  initCounters();
  if (isHome) {
    initAbout();
    initBuild();
    initWhy();
    initPartners();
    initValues();
    initTestimonials();
  }
  initModal();
  ready();

  window.addEventListener('load', () => ScrollTrigger.refresh());
  // lazy images arriving later can shift the page: re-measure the pinned sections once they settle
  let refreshTimer;
  document.addEventListener('load', (e) => {
    if (e.target.tagName !== 'IMG') return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 250);
  }, true);
})();

/* =========================================================
   FX: swaying fronds, drifting leaves, tinted background shapes
   (home + project details). Decorative only: aria-hidden, no pointer events.
   ========================================================= */
(() => {
  const T = window.Trustify;
  if (!T || typeof gsap === 'undefined') return;
  const page = document.body.dataset.page;
  const isProject = page === 'project';
  if (!isProject) return; // leaves + shapes live on the project details pages only

  const RM = T.reduceMotion;
  const SRC = 'assets/images/fx/';
  const mobile = window.matchMedia('(max-width: 767px)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const rnd = gsap.utils.random;

  function layerIn(host, cls) {
    if (!host) return null;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.classList.add('fx-host');
    const l = document.createElement('div');
    l.className = 'fx-layer ' + (cls || '');
    l.setAttribute('aria-hidden', 'true');
    host.appendChild(l);
    return l;
  }

  /* --- swaying frond: outer (scroll) > par (entrance + mouse) > img (CSS sway) --- */
  const fronds = [];
  function frond(layer, o) {
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'fx-frond' + (o.dark ? ' is-dark' : '');
    el.style.cssText = (mobile && o.pm ? o.pm : o.pos) + ';width:' + (mobile ? o.wm || o.w : o.w) + ';--rot:' + (o.rot || 0) + 'deg;--flip:' + (o.flip ? -1 : 1) + ';--sway:' + (o.sway || 3) + 'deg;--d:' + (o.d || 6) + 's;--o:' + (o.origin || '8% 92%');
    el.innerHTML = '<div class="fx-par"><div class="fx-rot"><img src="' + SRC + (o.img || 'leaf-frond') + '.webp" alt="" loading="lazy" decoding="async"></div></div>';
    layer.appendChild(el);
    fronds.push({ el, par: el.firstChild, depth: o.depth || 1, host: layer.parentElement, lift: o.lift == null ? 60 : o.lift });
  }

  /* --- background shape: outer (scroll) > img (reveal + drift) --- */
  const shapes = [];
  function shape(layer, o) {
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'fx-shape fx-' + o.img.split('-')[0] + (o.flip ? ' is-flip' : '');
    el.style.cssText = o.pos + ';width:' + o.w + ';--op:' + o.op + ';--d:' + (o.d || 18) + 's';
    el.innerHTML = '<div class="fx-flip"><img src="' + SRC + o.img + '.webp" alt="" loading="lazy" decoding="async"></div>';
    layer.appendChild(el);
    shapes.push({ el, img: el.querySelector('img'), host: layer.parentElement });
  }

  /* --- drifting leaves in a hero --- */
  function fallingLeaves(layer, count, fromLeft, stopped) {
    if (!layer || RM) return;
    const live = new Set();
    let on = true;
    const imgs = ['leaf-palm', 'leaf-palm', 'leaf-frond'];
    const fly = (leaf, inner, first) => {
      if (stopped && stopped()) { leaf.remove(); return; } // no new leaves once the run is over
      const W = layer.clientWidth, H = layer.clientHeight;
      const left = !!(fromLeft && fromLeft());
      const size = rnd(mobile ? 22 : 28, mobile ? 52 : 78);
      const near = size > (mobile ? 42 : 62);
      const dur = rnd(11, 19) * (near ? 0.75 : 1);
      gsap.set(leaf, {
        // spawn in the top corner (right by default, left when fromLeft() says so) and drift across
        width: size, x: (left ? rnd(-0.06, 0.3) : rnd(0.62, 1.02)) * W, y: rnd(-size * 1.6, H * 0.06),
        rotation: rnd(0, 360), opacity: 0, filter: near ? 'blur(1.2px)' : (size < 36 ? 'blur(.6px)' : 'none'),
      });
      const tl = gsap.timeline({ onComplete: () => { live.delete(tl); fly(leaf, inner, false); } });
      tl.to(leaf, { opacity: near ? 0.95 : rnd(0.6, 0.85), duration: 1.6, ease: 'sine.out' }, 0)
        .to(leaf, { y: H + size * 2, duration: dur, ease: 'none' }, 0)
        .to(leaf, { x: (left ? '+=' : '-=') + rnd(0.3, 0.65) * W, duration: dur, ease: 'sine.inOut' }, 0)
        .to(leaf, { rotation: '+=' + rnd(-300, 300), duration: dur, ease: 'none' }, 0);
      if (!on) tl.pause();
      live.add(tl);
    };
    for (let i = 0; i < count; i++) {
      const leaf = document.createElement('div');
      leaf.className = 'fx-fall';
      const img = imgs[i % imgs.length];
      leaf.innerHTML = '<img src="' + SRC + img + '.webp" alt="" decoding="async">';
      layer.appendChild(leaf);
      const inner = leaf.firstChild;
      // 3D flutter, independent of the fall
      gsap.fromTo(inner, { rotationY: -55, rotationX: 10 }, { rotationY: 55, rotationX: -10, duration: rnd(1.6, 3), ease: 'sine.inOut', repeat: -1, yoyo: true });
      gsap.delayedCall(1.2 + i * rnd(1.4, 2.4), () => fly(leaf, inner, false));
    }
    // pause the fall while the hero is off screen
    new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      live.forEach((tl) => (on ? tl.resume() : tl.pause()));
    }).observe(layer.parentElement);
  }

  /* ================= placements ================= */
  if (isProject) {
    const hero = document.querySelector('.px-hero');
    const hl = layerIn(hero, 'fx-layer--pxhero');
    fallingLeaves(hl, mobile ? 3 : 4);

    const q = (s) => layerIn(document.querySelector(s));
    const L = {
      about: q('.px-about'), pricing: q('.px-pricing'), amen: q('.px-amen-sec'), feat: q('.px-feat-sec'),
      plans: q('.px-plans-sec'), loc: q('.px-loc-sec'), gal: q('.px-gal-sec'), dev: q('.px-dev-sec'),
    };
    // tinted to the palette: forest ink on light sections, sand ink on dark ones
    // network shape (shapes4): sections that had none, plus the dark location band
    shape(q('.px-hl-sec'), { img: 'net-forest', pos: 'right:-4%;top:6%', w: 'min(52vw,700px)', op: 0.16 });
    shape(q('.pd-more'), { img: 'net-forest', pos: 'left:-6%;top:-4%', w: 'min(50vw,660px)', op: 0.14, flip: true });
    shape(L.loc, { img: 'net-sand', pos: 'left:-10%;top:-10%', w: 'min(46vw,620px)', op: 0.14, flip: true });
    // overview: the price-list facade lines, mirrored on both sides (forest ink on the light band)
    shape(L.about, { img: 'lines-forest', pos: 'right:-8%;top:-10%', w: 'min(44vw,600px)', op: 0.1 });
    shape(L.about, { img: 'lines-forest', pos: 'left:-8%;top:-10%', w: 'min(44vw,600px)', op: 0.1, flip: true });
    shape(L.pricing, { img: 'lines-sand', pos: 'right:-6%;top:-8%', w: 'min(50vw,680px)', op: 0.1 });
    shape(L.amen, { img: 'dots-forest', pos: 'left:-3%;top:4%', w: 'min(36vw,440px)', op: 0.16 });
    shape(L.feat, { img: 'lines-sand', pos: 'right:-6%;top:-8%', w: 'min(50vw,680px)', op: 0.09 });
    shape(L.plans, { img: 'dots-forest', pos: 'right:-2%;bottom:2%', w: 'min(32vw,400px)', op: 0.14, flip: true });
    shape(L.loc, { img: 'dots-sand', pos: 'right:-3%;top:6%', w: 'min(34vw,420px)', op: 0.2 });
    shape(L.gal, { img: 'wave-forest', pos: 'left:-12%;bottom:0', w: 'min(64vw,820px)', op: 0.07, flip: true });
    shape(L.dev, { img: 'lines-forest', pos: 'left:-6%;bottom:-6%', w: 'min(44vw,580px)', op: 0.06, flip: true });

  }

  /* ================= motion ================= */
  if (RM) return;
  const hasST = typeof ScrollTrigger !== 'undefined';

  fronds.forEach((f) => {
    // grow in from the stem when the section arrives
    gsap.from(f.par, {
      scale: 0.55, rotation: -18, opacity: 0, transformOrigin: '50% 50%',
      duration: 2, ease: 'expo.out', delay: f.host.matches('.hero, .px-hero') ? 0.6 : 0,
      scrollTrigger: hasST && !f.host.matches('.hero, .px-hero') ? { trigger: f.host, start: 'top 80%', once: true } : undefined,
    });
    if (hasST) {
      gsap.fromTo(f.el, { y: f.lift * 0.6 }, {
        y: -f.lift * 0.8, rotation: 5, ease: 'none',
        scrollTrigger: { trigger: f.host, start: 'top bottom', end: 'bottom top', scrub: 1.2 },
      });
    }
  });

  shapes.forEach((s) => {
    // ink sweeps in, then the shape keeps a slow breathing drift (CSS)
    gsap.fromTo(s.img, { clipPath: 'inset(0 100% 0 0)', opacity: 0, scale: 1.08 }, {
      clipPath: 'inset(0 0% 0 0)', opacity: 1, scale: 1, duration: 2.4, ease: 'power3.inOut',
      scrollTrigger: hasST ? { trigger: s.host, start: 'top 78%', once: true } : undefined,
      onComplete: () => { gsap.set(s.img, { clearProps: 'transform' }); s.img.classList.add('is-in'); },
    });
    if (hasST) {
      gsap.fromTo(s.el, { y: 70, xPercent: -3 }, {
        y: -70, xPercent: 3, ease: 'none',
        scrollTrigger: { trigger: s.host, start: 'top bottom', end: 'bottom top', scrub: 1.5 },
      });
    }
  });

  // mouse parallax on the hero fronds
  if (finePointer) {
    const heroF = fronds.filter((f) => f.host.matches('.hero, .px-hero'));
    const qs = heroF.map((f) => ({ x: gsap.quickTo(f.par, 'x', { duration: 1.4, ease: 'power3.out' }), y: gsap.quickTo(f.par, 'y', { duration: 1.4, ease: 'power3.out' }), d: f.depth }));
    const hero = heroF[0] && heroF[0].host;
    if (hero) hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      qs.forEach((q) => { q.x(-nx * 34 * q.d); q.y(-ny * 24 * q.d); });
    });
  }

  /* --- project page: hero intro + image curtain reveals --- */
  if (isProject) {
    const inner = document.querySelectorAll('.px-hero-inner > *');
    gsap.from(inner, { y: 34, opacity: 0, duration: 1.3, ease: 'power3.out', stagger: 0.09, delay: 0.25, clearProps: 'transform,opacity' });
    const media = document.querySelector('.px-hero-media');
    if (media) gsap.fromTo(media, { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 1.6, ease: 'expo.inOut', clearProps: 'clipPath' });
    if (hasST) {
      document.querySelectorAll('.px-hl-img, .px-slider, .px-map').forEach((el) => {
        gsap.fromTo(el, { clipPath: 'inset(12% 12% 12% 12%)' }, {
          clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.out', clearProps: 'clipPath',
          scrollTrigger: { trigger: el, start: 'top 82%', once: true },
        });
      });
    }
  }

  if (hasST) window.addEventListener('load', () => ScrollTrigger.refresh());
})();
