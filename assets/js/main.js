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
  // phones: the address bar showing / hiding must not re-measure every trigger (that made the page jump)
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- Lenis smooth scroll ---------- */
  let lenis = null;
  if (!reduceMotion && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.12, smoothWheel: true, syncTouch: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const stopScroll = () => lenis && lenis.stop();
  const startScroll = () => lenis && lenis.start();
  const overlayOpen = () => !!document.querySelector('.modal.show, .offcanvas.show, .offcanvas.showing, .site-header.search-open, .hx-sheet.is-open, body.enq-open, .px-pop.is-open, [aria-modal="true"].is-open');
  const unstick = () => {
    if (overlayOpen()) return;
    if (lenis && lenis.isStopped) lenis.start();
    if (document.documentElement.style.overflow === 'hidden') document.documentElement.style.overflow = '';
    if (!document.querySelector('.modal.show') && document.body.style.overflow === 'hidden') { document.body.style.overflow = ''; document.body.style.paddingRight = ''; }
  };
  ['wheel', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, unstick, { passive: true, capture: true }));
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
    // phones: the Call / WhatsApp buttons step aside while reading down, like the header, and return at the end
    const atEnd = y + window.innerHeight > document.documentElement.scrollHeight - 140;
    document.body.classList.toggle('fab-away', header.classList.contains('is-hidden') && !atEnd);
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

  /* ---------- Mega menus (Projects, Locations, Developers) ----------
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
      tabs.forEach((t) => t.classList.toggle('is-active', t === tab));
      sets.forEach((s) => s.classList.toggle('is-active', s.dataset.citySet === tab.dataset.cityTab));
    };
    tabs.forEach((t) => {
      t.addEventListener('mouseenter', () => pick(t));
      t.addEventListener('focus', () => pick(t));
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
      stop: () => { clearInterval(timer); timer = null; },
    };
  })();

  /* ---------- Hero: background video (YouTube, muted loop) ----------
     The airport photo shows while the video loads, then the video covers it (no effect). The photo also stays
     when the video cannot play (reduced motion, data saver, or YouTube failing). */
  function heroBackup(on) {
    const bg = $('.hero-fallback');
    if (!bg) return;
    if (on) {
      $$('source[data-srcset]', bg).forEach((el) => { el.srcset = el.dataset.srcset; delete el.dataset.srcset; });
      $$('img[data-src]', bg).forEach((el) => { el.src = el.dataset.src; delete el.dataset.src; });
    }
    bg.classList.toggle('is-active', on);
  }
  function initHeroVideo() {
    const box = $('.hero-video');
    if (!box) return;
    const conn = navigator.connection;
    if (reduceMotion || (conn && conn.saveData)) { box.remove(); heroBackup(true); return; }
    const id = box.dataset.yt;
    // the player is already in the HTML so it starts loading with the page; build one only if it is missing
    let f = box.querySelector('iframe');
    if (!f) {
      f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&modestbranding=1&disablekb=1&iv_load_policy=3&fs=0&enablejsapi=1';
      f.title = 'Trustify Realty background video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.tabIndex = -1;
      f.setAttribute('aria-hidden', 'true');
    }

    let heard = false, playing = false, time = 0, dur = 0, retries = 0, lastErr = null, state = null, rate = 1;
    const FAST_UNTIL = 7, FAST_RATE = 1.5;
    // YouTube draws its own pause button (plus title, logo and a thin line) over the first ~4 s of every start,
    // loop and resume. It sits inside YouTube's frame, so the page cannot hide or fade it: soft blur patches cover
    // those spots for that time. They are placed from the player's size, so they stay on target at every screen size.
    const masks = ['c', 't', 'l', 'h'].map((k) => {
      const m = document.createElement('span');
      m.className = 'yt-mask yt-mask--' + k;
      box.appendChild(m);
      return m;
    });
    const placeMasks = () => {
      const W = f.offsetWidth, H = f.offsetHeight;
      if (!W) return;
      const L = (box.offsetWidth - W) / 2, T = (box.offsetHeight - H) / 2;
      const put = (m, x, y, w, h) => Object.assign(m.style, { left: x - w / 2 + 'px', top: y - h / 2 + 'px', width: w + 'px', height: h + 'px' });
      put(masks[0], L + W / 2, T + H / 2, 190, 190);  // pause button, centre of the player
      put(masks[1], L + 130, T + 38, 330, 120);       // channel avatar + title, top left
      put(masks[2], L + W - 90, T + H - 36, 190, 90); // YouTube logo, bottom right
      put(masks[3], box.offsetWidth / 2, T + H / 2, box.offsetWidth + 40, 8); // thin line YouTube draws across the middle
    };
    let maskTimer = null;
    const maskOn = (forMs) => {
      box.classList.add('is-masking');
      clearTimeout(maskTimer);
      if (forMs) maskTimer = setTimeout(() => box.classList.remove('is-masking'), forMs);
    };
    maskOn();
    window.addEventListener('resize', placeMasks);
    // until the first frame plays the player stays transparent (no black loading screen, no spinner)
    box.classList.add('is-loading');
    const send = (func, args = []) => f.contentWindow && f.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
    // video failed: hide it, show the backup photo, then try to pick the video up where it stopped
    const fail = () => {
      playing = false;
      box.classList.add('is-failed');
      heroBackup(true);
      if (retries++ < 2) setTimeout(() => send('loadVideoById', [{ videoId: id, startSeconds: Math.max(0, time - 0.5) }]), 1500);
    };
    // nothing playing after 8 seconds (blocked or offline): fall back to the photo
    const stall = setTimeout(() => { if (!playing) fail(); }, 8000);
    window.addEventListener('message', (e) => {
      if (e.source !== f.contentWindow) return;
      let d;
      try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (err) { return; }
      if (!d || d.info == null) return;
      // set the opening speed before playback starts, so YouTube has no mid-play change to react to
      if (!heard) { rate = FAST_RATE; send('setPlaybackRate', [FAST_RATE]); }
      heard = true;
      if (d.event === 'onError') { fail(); return; }
      const info = typeof d.info === 'object' ? d.info : { playerState: d.info };
      if (typeof info.duration === 'number' && info.duration) dur = info.duration;
      if (typeof info.currentTime === 'number') time = info.currentTime;
      const err = info.videoData && info.videoData.errorCode;
      if (err && err !== lastErr) { lastErr = err; fail(); return; }
      if (typeof info.playerState === 'number' && info.playerState !== state) {
        // (re)entering "playing" after a start, buffering, loop or resume: YouTube shows its button again
        if (info.playerState === 1) maskOn(4300); else if (info.playerState === 3 || info.playerState === 2) maskOn();
        state = info.playerState;
      }
      if (info.playerState === 1 && !playing) {
        playing = true;
        lastErr = null;
        clearTimeout(stall);
        box.classList.remove('is-failed', 'is-loading');
      }
      if (playing && info.playerState === -1) { fail(); return; } // dropped back to "unstarted" mid-play
      // the first 7 seconds of each play-through run at 1.5x, then normal speed
      if (playing) {
        const want = time < FAST_UNTIL ? FAST_RATE : 1;
        if (want !== rate) { rate = want; send('setPlaybackRate', [want]); }
      }
      // loop by jumping back to the start ourselves (YouTube's own loop reloads the whole player)
      if ((dur && time >= dur - 0.4) || info.playerState === 0) { time = 0; send('seekTo', [0, true]); send('playVideo'); }
    });
    let pinging = null;
    const listen = () => {
      if (pinging) return;
      let n = 0;
      const ping = () => f.contentWindow && f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'heroVideo', channel: 'widget' }), '*');
      ping();
      pinging = setInterval(() => { if (heard || ++n > 40) { clearInterval(pinging); return; } ping(); }, 300);
    };
    f.addEventListener('load', () => { clearInterval(pinging); pinging = null; listen(); });
    if (!f.isConnected) box.insertBefore(f, box.firstChild);
    listen();
    placeMasks();

    // The video keeps playing while the hero is off screen: pausing and resuming it would make YouTube
    // draw its pause button again when the visitor scrolls back. If the browser itself paused it (tab in the
    // background, or the page restored with the Back button), start it again under the blur patches.
    const wake = () => {
      if (!heard) return;
      maskOn(4300);
      if (state !== 1) send('playVideo');
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) wake(); });
  }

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
    const D = window.TRUSTIFY_DATA || {};
    (D.cities || []).forEach((c) => { cityName[c.key] = c.name; });
    const data = D.projects || [];
    const countIn = (key) => data.filter((p) => p.city === key).length;
    const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
    const projects = data.map((p) => ({
      type: 'project', slug: p.slug, name: p.name, sub: p.location, tag: p.status, img: p.thumb, extra: p.cityName + ' ' + p.config,
    }));
    const cities = Object.keys(cityName).map((key) => ({
      type: 'city', key, name: cityName[key], sub: countIn(key) ? plural(countIn(key), 'project') + ' listed' : 'City', tag: 'City',
    }));
    const markets = (D.cities || []).flatMap((c) => (c.markets || []).map((m) => ({ type: 'market', key: c.key, name: m, sub: c.name, tag: 'Area' })));
    const devs = (D.developers || []).map((d) => ({
      type: 'dev', name: d.name, sub: 'Developer partner', tag: 'Developer', img: d.logo, href: 'developer-details.html?slug=' + d.key,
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
        if (!el) { goTo('project-details.html?slug=' + r.slug); return; }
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
        goTo(r.href);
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
      if (items.length) { choose(items[active >= 0 ? active : 0]); return; }
      // no match: open the project list searched for the term (its empty state offers an advisor)
      const term = input.value.trim();
      if (term) { close(); goTo('projects.html?q=' + encodeURIComponent(term)); }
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
     Every page shows complete straight away. The inner-pages module below waits on 'trustify:intro' for its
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
    const sec = $('.values');
    const cols = $$('.value-col', sec);
    const bgs = $$('.values-bgs img', sec);
    const STEP = 4; // seconds on each letter
    let current = 0;
    const setActive = (i) => {
      if (i === current) return;
      current = i;
      cols.forEach((c, k) => c.classList.toggle('active', k === i));
      bgs.forEach((b, k) => b.classList.toggle('active', k === i));
    };

    const mm = gsap.matchMedia();

    // desktop: the section holds while you scroll, and the scroll walks T, R, U, S, T from the start
    mm.add('(min-width: 992px)', () => {
      if (reduceMotion) {
        const on = cols.map((c, i) => { const h = () => setActive(i); c.addEventListener('mouseenter', h); c.addEventListener('click', h); return h; });
        return () => cols.forEach((c, i) => { c.removeEventListener('mouseenter', on[i]); c.removeEventListener('click', on[i]); });
      }
      sec.classList.add('is-scrubbing');
      const n = cols.length;
      const st = ScrollTrigger.create({
        trigger: sec, start: 'top top', end: () => '+=' + window.innerHeight * (n - 1) * 0.75,
        pin: true, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: (self) => {
          const pos = self.progress * n;
          const i = Math.min(n - 1, Math.floor(pos));
          setActive(i);
          // the line under the open letter fills as you scroll through it
          sec.style.setProperty('--val-fill', i === n - 1 && self.progress >= 1 ? 1 : (pos - i).toFixed(3));
        },
      });
      // clicking a letter scrolls to it
      const go = cols.map((c, i) => {
        const h = () => {
          const y = st.start + (st.end - st.start) * ((i + 0.5) / n);
          lenis ? lenis.scrollTo(y, { duration: 1 }) : window.scrollTo({ top: y, behavior: 'smooth' });
        };
        c.addEventListener('click', h);
        return h;
      });
      return () => {
        cols.forEach((c, i) => c.removeEventListener('click', go[i]));
        sec.classList.remove('is-scrubbing');
        sec.style.removeProperty('--val-fill');
      };
    });

    // smaller screens: the cards are stacked, so they light up one after another on their own
    mm.add('(max-width: 991.98px)', () => {
      let timer = null, inView = false;
      const stop = () => { if (timer) timer.kill(); timer = null; sec.classList.remove('is-playing'); };
      const play = () => {
        stop();
        if (!inView || reduceMotion) return;
        void sec.offsetWidth; // restart the progress line
        sec.classList.add('is-playing');
        timer = gsap.delayedCall(STEP, () => { setActive((current + 1) % cols.length); play(); });
      };
      const st = ScrollTrigger.create({
        trigger: sec, start: 'top 60%', end: 'bottom 40%',
        onEnter: () => { setActive(0); inView = true; play(); },
        onEnterBack: () => { inView = true; play(); },
        onLeave: () => { inView = false; stop(); },
        onLeaveBack: () => { inView = false; stop(); },
      });
      return () => { stop(); st.kill(); };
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

  /* ---------- Who We Are: ornament draws, title rises letter by letter, text lights up, counters run ---------- */
  function initBuild() {
    const section = $('.who');
    if (!section || reduceMotion) return;
    const tl = gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 72%', once: true } });
    tl.from('.who-orn i', { scaleX: 0, duration: 1.2, ease: 'expo.out', transformOrigin: (i) => (i ? 'left' : 'right') })
      .from('.who-orn svg', { scale: 0, rotate: -180, duration: 1, ease: 'back.out(2)' }, 0.1)
      .from('.who-eyebrow', { letterSpacing: '1em', opacity: 0, duration: 1.3, ease: 'expo.out' }, 0.2)
      .fromTo('.who-script', { clipPath: 'inset(-30% 100% -30% 0%)' }, { clipPath: 'inset(-30% 0% -30% 0%)', duration: 1.5, ease: 'power2.inOut' }, 0.35)
      .from(splitChars($('[data-who-chars]', section)), { yPercent: 110, rotateX: -70, opacity: 0, transformOrigin: '50% 100%', duration: 1.1, stagger: 0.035, ease: 'expo.out' }, 0.55);

    // description lights up word by word as it scrolls through
    gsap.fromTo(splitWords($('[data-who-words]', section)), { opacity: 0.18 }, {
      opacity: 1, stagger: 0.05, ease: 'none',
      scrollTrigger: { trigger: '.who-lead', start: 'top 85%', end: 'bottom 55%', scrub: true },
    });
    gsap.from('.who-text', { y: 24, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.who-text', start: 'top 88%', once: true } });

    // counters run up once they are in view
    const stats = $('.who-stats', section);
    if (!stats) return;
    gsap.from(stats, { opacity: 0, y: 20, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: stats, start: 'top 88%', once: true } });
    $$('[data-who-count]', stats).forEach((el) => {
      const end = +el.dataset.whoCount, pad = +(el.dataset.pad || 0), o = { v: 0 };
      el.textContent = String(0).padStart(pad, '0');
      gsap.to(o, { v: end, duration: 1.8, ease: 'power2.out', scrollTrigger: { trigger: stats, start: 'top 88%', once: true },
        onUpdate: () => { el.textContent = String(Math.round(o.v)).padStart(pad, '0'); } });
    });
  }
  /* ---------- What We Offer: luxury expanding panels ---------- */
  function initOffer() {
    const section = $('.offer');
    if (!section) return;
    const q = (s) => $(s, section), qa = (s) => $$(s, section);
    const panels = qa('.build-panel');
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

    const tl = gsap.timeline({ scrollTrigger: { trigger: q('.build-head'), start: 'top 80%', once: true } });
    tl.from(qa('.build-orn i'), { scaleX: 0, duration: 1.2, ease: 'expo.out', transformOrigin: (i) => (i ? 'left' : 'right') })
      .from(q('.build-orn svg'), { scale: 0, rotate: -180, duration: 1, ease: 'back.out(2)' }, 0.1)
      .from(q('.build-eyebrow'), { letterSpacing: '1em', opacity: 0, duration: 1.3, ease: 'expo.out' }, 0.2)
      .fromTo(q('.build-script'), { clipPath: 'inset(-30% 100% -30% 0%)' }, { clipPath: 'inset(-30% 0% -30% 0%)', duration: 1.6, ease: 'power2.inOut' }, 0.35);

    gsap.from(splitChars(q('[data-build-chars]')), {
      yPercent: 110, rotateX: -70, opacity: 0, transformOrigin: '50% 100%',
      duration: 1.1, stagger: 0.03, ease: 'expo.out',
      scrollTrigger: { trigger: q('.build-title'), start: 'top 82%', once: true },
    });
    gsap.fromTo(splitWords(q('[data-build-words]')), { opacity: 0.18 }, {
      opacity: 1, stagger: 0.05, ease: 'none',
      scrollTrigger: { trigger: q('.build-lead'), start: 'top 82%', end: 'bottom 45%', scrub: true },
    });
    gsap.from(q('.build-stem'), { scaleY: 0, ease: 'none', scrollTrigger: { trigger: q('.build-stem'), start: 'top 90%', end: 'bottom 60%', scrub: true } });

    // panels rise open like curtains, photos settle from a zoom
    const ptl = gsap.timeline({ scrollTrigger: { trigger: q('.build-panels'), start: 'top 78%', once: true } });
    ptl.fromTo(panels, { clipPath: 'inset(100% 0% 0% 0% round 22px)' }, { clipPath: 'inset(0% 0% 0% 0% round 22px)', duration: 1.5, stagger: 0.16, ease: 'expo.inOut', clearProps: 'clipPath' }, 0)
      .fromTo(qa('.build-img'), { scale: 1.4 }, { scale: 1, duration: 2, stagger: 0.16, ease: 'expo.out' }, 0.3)
      .from(qa('.build-panel h3'), { y: 30, opacity: 0, duration: 1, stagger: 0.06, ease: 'expo.out' }, 0.9)
      .from(q('.build-foot'), { y: 20, opacity: 0, duration: 1, ease: 'expo.out' }, 1.2);

    // gentle parallax on the photos while scrolling past
    mmBuild.add('(min-width: 992px)', () => {
      gsap.fromTo(qa('.build-img img'), { yPercent: -4 }, {
        yPercent: 4, ease: 'none',
        scrollTrigger: { trigger: q('.build-panels'), start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  }

  const mmBuild = gsap.matchMedia();

  /* ---------- Why: pinned image swap (mouse / trackpad desktops; touch screens get the stacked list) ---------- */
  function initWhy() {
    const section = $('.why');
    const shots = $$('.why-shot', section);
    const texts = $$('.why-text', section);
    const n = shots.length;
    const mm = gsap.matchMedia();

    mm.add('(min-width: 992px) and (hover: hover) and (pointer: fine)', () => {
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
          trigger: section, start: 'top top', end: () => '+=' + window.innerHeight * (n - 1) * 0.5,
          // anticipatePin is for native scrolling and makes a pinned section jump under Lenis.
          pin: true, scrub: 0.5, invalidateOnRefresh: true,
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

    mm.add('(max-width: 991.98px), (hover: none), (pointer: coarse)', () => {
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
      }, 0.15);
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

  /* ---------- Form checks: one set of rules and messages for every form ----------
     Each problem shows a short message under its field (linked with aria-describedby).
     Phone numbers must be Indian mobiles; email and links are checked only when filled;
     the consent box must be ticked by the visitor; a CV must be PDF or Word, up to 5 MB. */
  const FORM_MSG = {
    name: 'Please enter your name.',
    phoneEmpty: 'Please enter your mobile number.',
    phone: 'Enter a valid 10-digit mobile number, like 98xxxxxxxx.',
    emailEmpty: 'Please enter your email address.',
    email: 'Enter a valid email address, like name@example.com.',
    url: 'Enter the full link, starting with https://',
    consent: 'Please tick this box so we can contact you.',
    file: 'Attach a PDF or Word file of up to 5 MB.',
    select: 'Please choose an option.',
    other: 'Please fill in this field.',
  };
  const phoneOk = (v) => /^(\+?91|0)?[6-9]\d{9}$/.test(v.replace(/[\s\-().]/g, ''));
  const emailOk = (v) => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i.test(v);
  function fieldError(el) {
    const v = (el.value || '').trim();
    if (el.type === 'checkbox') return el.required && !el.checked ? FORM_MSG.consent : '';
    if (el.type === 'file') {
      const f = el.files && el.files[0];
      if (!f) return el.required ? FORM_MSG.file : '';
      return /\.(pdf|docx?)$/i.test(f.name) && f.size <= 5 * 1024 * 1024 ? '' : FORM_MSG.file;
    }
    if (!v) {
      if (!el.required) return '';
      if (el.type === 'tel') return FORM_MSG.phoneEmpty;
      if (el.type === 'email') return FORM_MSG.emailEmpty;
      if (el.tagName === 'SELECT') return FORM_MSG.select;
      return el.name === 'name' ? FORM_MSG.name : FORM_MSG.other;
    }
    if (el.type === 'tel') return phoneOk(v) ? '' : FORM_MSG.phone;
    if (el.type === 'email') return emailOk(v) ? '' : FORM_MSG.email;
    if (el.type === 'url') return /^https?:\/\/[^\s.]+\.\S+$/i.test(v) ? '' : FORM_MSG.url;
    return '';
  }
  let feSeq = 0;
  function showFieldError(el, msg) {
    el.classList.toggle('is-invalid', !!msg);
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    if (!msg) {
      if (el.feMsg) { el.feMsg.remove(); el.feMsg = null; el.removeAttribute('aria-describedby'); }
      return;
    }
    if (!el.feMsg) {
      const m = document.createElement('small');
      m.className = 'fe-msg';
      m.id = 'feMsg' + (++feSeq);
      // the underline field style draws its line on the label, so its message goes after it
      const after = el.closest('.enq-in');
      const box = el.closest('.ct-in, .cr-file, .form-check, .enq-consent, .mb-3');
      if (after) after.after(m);
      else if (box) box.appendChild(m);
      else el.after(m);
      el.feMsg = m;
      el.setAttribute('aria-describedby', m.id);
    }
    el.feMsg.textContent = msg;
  }
  const formFields = (form) => $$('input:not([type="hidden"]):not(.hp-field), select, textarea', form);
  function checkForm(form) {
    let first = null;
    formFields(form).forEach((el) => {
      const msg = fieldError(el);
      showFieldError(el, msg);
      if (msg && !first) first = el;
    });
    if (first) first.focus();
    return !first;
  }
  function watchForm(form) {
    formFields(form).forEach((el) => {
      const live = el.type === 'checkbox' || el.type === 'file' || el.tagName === 'SELECT' ? 'change' : 'input';
      // messages appear on submit; once shown, a message updates as the visitor types.
      // (no check on leaving a field: a message appearing then would move the Submit button away from the click)
      el.addEventListener(live, () => { if (el.feMsg) showFieldError(el, fieldError(el)); });
    });
  }
  function clearForm(form) {
    form.reset();
    formFields(form).forEach((el) => showFieldError(el, ''));
  }
  // after a successful send, move focus to the thank-you note (keeps Esc working in dialogs, and screen readers in place)
  function focusNote(el) {
    if (!el) return;
    el.setAttribute('tabindex', '-1');
    el.setAttribute('role', 'status');
    el.focus({ preventScroll: true });
  }
  window.TrustifyForms = { checkForm, watchForm, clearForm, focusNote, showFieldError, fieldError };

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
      formFields(form).forEach((el) => showFieldError(el, ''));
      form.classList.remove('d-none');
      success.classList.add('d-none');
    });
    watchForm(form);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (form.website.value) return; // spam honeypot
      if (!checkForm(form)) return;
      // TODO: send the form data to the client's CRM / email service here.
      clearForm(form);
      form.classList.add('d-none');
      success.classList.remove('d-none');
      focusNote(success);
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
      setTimeout(() => { const f = form.querySelector('input, select'); if (f) f.focus({ preventScroll: true }); }, 350);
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
  // shared with the inner-pages module below (About / Projects / Contact ...)
  window.Trustify = { $, $$, lenis, reduceMotion, scrollToTarget, stopScroll, startScroll, goTo, introFired: false };
  warmImages();
  initSearch(initMega());
  if (isHome) {
    initHero(); initMobileSearch();
    initHeroVideo(); // starts loading at once, so it can take over from the opening image after 2 seconds
  }
  initReveals();
  initCounters();
  if (isHome) {
    initAbout();
    initBuild();
    initOffer();
    initWhy();
    initPartners();
    initTestimonials();
  }
  if ($('.values')) initValues();
  initModal();

  // footer year stays current
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  // home "All Projects" tiles: counts come from the project list itself
  const DATA = window.TRUSTIFY_DATA;
  if (DATA && DATA.projects) {
    $$('[data-status-count]').forEach((el) => {
      const n = DATA.projects.filter((p) => p.statusKey === el.dataset.statusCount).length;
      el.textContent = String(n).padStart(2, '0') + (n === 1 ? ' Project' : ' Projects');
    });
  }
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

/* =========================================================
   INNER PAGES (pages with <body data-page>)
   Runs after the site module above, which provides Lenis, the header, search, modal and window.Trustify.
   ========================================================= */
(() => {
  'use strict';
  const T = window.Trustify;
  if (!T || typeof gsap === 'undefined') return;
  const { $, $$, reduceMotion, scrollToTarget } = T;
  const { checkForm, watchForm, clearForm, focusNote, showFieldError, fieldError } = window.TrustifyForms;
  const page = document.body.dataset.page;
  if (!page) { journey(); return; } // home page: the rest of what it needs is in the site module
  const DESKTOP = '(min-width: 992px)';

  /* ---------- Shared scroll motion ---------- */
  function shared() {
    if (reduceMotion) return;
    // hero drifts and fades as you scroll away
    if ($('.ph')) {
      gsap.to('.ph-media img', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.ph', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.ph-inner', { y: -60, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '.ph', start: 'top top', end: 'bottom top', scrub: true } });
    }
    // figures open like a curtain from the bottom
    $$('[data-clip]').forEach((el) => {
      gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', clearProps: 'clipPath',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
    });
    // images drift at their own speed inside their frames
    $$('[data-speed]').forEach((img) => {
      const s = parseFloat(img.dataset.speed) / 2;
      gsap.fromTo(img, { yPercent: -s }, { yPercent: s, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    // CTA band
    if ($('.cta-band')) {
      gsap.fromTo('.cta-band-media img', { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: '.cta-band', start: 'top bottom', end: 'bottom top', scrub: true } });
      const tl = gsap.timeline({ scrollTrigger: { trigger: '.cta-band', start: 'top 70%', once: true } });
      tl.fromTo('.cta-band .cta-band-script', { clipPath: 'inset(-30% 100% -30% 0%)' }, { clipPath: 'inset(-30% 0% -30% 0%)', duration: 1.6, ease: 'power2.inOut' })
        .from('.cta-band-title, .cta-band-lead, .cta-band-btns', { y: 36, opacity: 0, duration: 1.2, stagger: 0.1, ease: 'expo.out', clearProps: 'transform,opacity' }, 0.3);
    }
  }

  /* =========================================================
     ABOUT
     ========================================================= */
  // Property buying journey, "the road home": the road is drawn through each milestone, a little
  // house rides it with the scroll, and every milestone it reaches lights up.
  function journey() {
    const sec = $('.aj');
    if (!sec) return;
    const track = $('.aj-track', sec);
    const svg = $('.aj-road', sec);
    const paths = $$('path', svg);
    const done = $('.aj-road-done', svg);
    const car = $('.aj-car', sec);
    const endIc = $('.aj-end-ic', sec);
    const steps = $$('.aj-step', sec);
    const medals = steps.map((s) => $('.aj-medal', s));
    const narrow = window.matchMedia('(max-width: 767.98px)');
    let len = 0, marks = [], prog = reduceMotion ? 1 : 0, cur = -2;

    const paint = () => {
      if (!len) return;
      const l = len * prog;
      done.style.strokeDashoffset = String(len - l);
      const pt = done.getPointAtLength(l);
      car.style.transform = 'translate(' + pt.x + 'px, ' + pt.y + 'px)';
      let i = -1;
      marks.forEach((m, k) => { if (l >= m - 2) i = k; });
      if (i !== cur) {
        cur = i;
        steps.forEach((s, k) => { s.classList.toggle('is-on', k === i); s.classList.toggle('is-done', k < i); });
      }
      sec.classList.toggle('is-home', prog > 0.985);
    };
    const build = () => {
      const tr = track.getBoundingClientRect();
      const W = tr.width, H = track.offsetHeight;
      if (!W) return;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.setAttribute('width', W);
      svg.setAttribute('height', H);
      const cx = narrow.matches ? 22 : W / 2;
      const A = narrow.matches ? 7 : 44;
      const pts = [[cx, 0]];
      steps.forEach((s, i) => {
        const c = $('.aj-card', s).getBoundingClientRect();
        const x = cx + (narrow.matches ? (i % 2 ? A : -A) : (i % 2 ? A : -A));
        const y = c.top - tr.top + (narrow.matches ? 34 : c.height / 2); // middle of the card (top on phones)
        pts.push([x, y]);
        medals[i].style.left = x + 'px';
        medals[i].style.top = y + 'px';
      });
      const e = endIc.getBoundingClientRect();
      pts.push([e.left - tr.left + e.width / 2, e.top - tr.top + e.height / 2]);
      let d = 'M' + pts[0][0] + ',' + pts[0][1];
      for (let k = 1; k < pts.length; k++) {
        const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], m = (y1 - y0) / 2;
        d += ' C' + x0 + ',' + (y0 + m) + ' ' + x1 + ',' + (y1 - m) + ' ' + x1 + ',' + y1;
      }
      paths.forEach((p) => p.setAttribute('d', d));
      len = done.getTotalLength();
      done.style.strokeDasharray = String(len);
      // how far along the road each milestone sits (the road only ever runs downwards)
      const at = (y) => { let lo = 0, hi = len; for (let n = 0; n < 22; n++) { const mid = (lo + hi) / 2; if (done.getPointAtLength(mid).y < y) lo = mid; else hi = mid; } return lo; };
      marks = pts.slice(1, -1).map((pt) => at(pt[1]));
      cur = -2;
      paint();
    };
    build();
    window.addEventListener('load', build);
    if (document.fonts) document.fonts.ready.then(build);
    if ('ResizeObserver' in window) new ResizeObserver(() => build()).observe(track);
    narrow.addEventListener('change', build);

    if (reduceMotion) return;
    ScrollTrigger.create({
      trigger: track, start: 'top 62%', end: 'bottom 62%',
      onUpdate: (self) => { prog = self.progress; paint(); },
      onRefresh: (self) => { prog = self.progress; paint(); },
    });
    gsap.from($$('.aj-head-title > *, .aj-head-note > *', sec), {
      y: 30, opacity: 0, duration: 1.1, stagger: 0.08, ease: 'expo.out', clearProps: 'transform,opacity',
      scrollTrigger: { trigger: sec, start: 'top 75%', once: true },
    });
    // cards: zoom in (grow from smaller) into place while scrolling (scrubbed, so it follows the scroll both ways).
    // Scaled from the centre, so the road's milestone points (card centres) don't move.
    steps.forEach((s) => {
      const card = $('.aj-card', s);
      gsap.fromTo(card, { scale: () => (narrow.matches ? 0.88 : 0.8), opacity: 0 }, {
        scale: 1, opacity: 1, ease: 'none', transformOrigin: '50% 50%',
        scrollTrigger: { trigger: s, start: 'top 98%', end: 'top 58%', scrub: 0.6 },
      });
    });
  }

  /* About: Vision & Mission on paper. The two cards slide in from their own sides, each instant print drops
     onto its card, and the separator draws out from the middle. */
  function vmPaper() {
    const sec = $('.vm-paper');
    if (!sec) return;
    const once = (trigger, start = 'top 80%') => ({ trigger, start, once: true });
    gsap.from($$('.vm-top > *', sec), { y: 20, opacity: 0, duration: 1, stagger: 0.12, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: once(sec) });
    const cards = $$('.vm-card', sec);
    if (!cards.length) return;
    const tl = gsap.timeline({ scrollTrigger: once($('.vm-cards', sec), 'top 78%'), onComplete: () => cards.forEach((c) => c.classList.add('is-in')) });
    cards.forEach((card, i) => {
      const at = i * 0.18;
      tl.from(card, { x: i ? 70 : -70, opacity: 0, duration: 1.1, ease: 'expo.out', clearProps: 'transform,opacity' }, at)
        .from($$('.vm-num, .vm-title, p, .vm-points', card), { y: 22, opacity: 0, duration: 0.9, stagger: 0.07, ease: 'expo.out', clearProps: 'transform,opacity' }, at + 0.2)
        .from($('.vm-print', card), { y: -60, scale: 1.15, opacity: 0, rotation: i ? -16 : 16, duration: 0.95, ease: 'back.out(1.5)', clearProps: 'transform,opacity' }, at + 0.35);
    });
    const sep = $('.vm-sep', sec);
    if (sep) {
      const vertical = () => window.matchMedia('(min-width: 992px)').matches;
      tl.from($('.vm-line', sep), { [vertical() ? 'scaleY' : 'scaleX']: 0, duration: 1.1, ease: 'expo.inOut', clearProps: 'transform' }, 0.2)
        .from($('i', sep), { scale: 0, rotation: -180, duration: 0.8, ease: 'back.out(2)', clearProps: 'transform' }, 0.7);
    }
  }

  function about() {
    values();
    journey();
    if (reduceMotion) return;
    // quiet fade-ups, one group at a time
    const rise = (targets, trigger, start = 'top 80%') => gsap.from(targets, {
      y: 34, opacity: 0, duration: 1.1, stagger: 0.09, ease: 'expo.out', clearProps: 'transform,opacity',
      scrollTrigger: { trigger, start, once: true },
    });
    rise('.as-story-text > *', '.as-story');
    rise('.as-story-cards > *', '.as-story', 'top 72%');
    rise('.as-vm-text > *', '.as-vm');
    vmPaper();

    const sec = $('.av');
    if (!sec) return;
    rise('.av-head > *', sec);
    rise('.av-card', '.av-cluster', 'top 62%');
    // bubbles and blobs pop out from the middle of the arc
    const items = $$('.av-b, .av-blob', sec).sort((p, q) => p.offsetLeft - q.offsetLeft);
    gsap.from(items, {
      scale: 0, opacity: 0, duration: 1.1, ease: 'back.out(1.6)', stagger: { each: 0.06, from: 'center' },
      scrollTrigger: { trigger: '.av-cluster', start: 'top 82%', once: true },
    });
    // each bubble bobs on its own rhythm
    $$('.av-float', sec).forEach((f, i) => gsap.to(f, { y: i % 2 ? 9 : -9, duration: 2.6 + (i % 3) * 0.6, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: i * 0.25 }));
    // and drifts at its own depth as the page scrolls
    $$('[data-depth]', sec).forEach((el) => {
      const d = parseFloat(el.dataset.depth) || 1;
      gsap.fromTo(el, { y: 28 * d }, { y: -28 * d, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  /* values: the active bubble drives the card; it advances by itself while in view, until a bubble is chosen */
  function values() {
    const sec = $('.av');
    if (!sec) return;
    const bubbles = $$('.av-bubble', sec);
    const panels = $$('.av-panel', sec);
    const bars = $$('.av-dots b', sec);
    let cur = 0, timer = null, inView = false, chosen = false;
    const run = () => {
      if (timer) timer.kill();
      gsap.set(bars, { scaleX: 0 });
      if (reduceMotion || chosen) { gsap.set(bars[cur], { scaleX: 1 }); timer = null; return; }
      timer = gsap.to(bars[cur], { scaleX: 1, duration: 4.5, ease: 'none', onComplete: () => set(cur + 1) });
      if (!inView) timer.pause();
    };
    const set = (i) => {
      cur = (i + bubbles.length) % bubbles.length;
      bubbles.forEach((b, k) => { b.classList.toggle('is-active', k === cur); b.setAttribute('aria-pressed', String(k === cur)); });
      panels.forEach((p, k) => p.classList.toggle('is-active', k === cur));
      run();
    };
    bubbles.forEach((b, k) => b.addEventListener('click', () => { chosen = true; set(k); }));
    ScrollTrigger.create({
      trigger: sec, start: 'top 65%', end: 'bottom 35%',
      onToggle: (self) => { inView = self.isActive; if (timer) (inView ? timer.resume() : timer.pause()); },
    });
    set(0);
  }

  /* =========================================================
     PROJECTS
     ========================================================= */
  function projects() {
    const rows = $$('.pj-card');
    const form = $('#pjFilter');
    const tabs = $$('.pj-tabs button');
    const pill = $('.pj-pill');
    const query = $('#pjQuery');
    const sel = { city: $('#pjCity'), type: $('#pjType'), status: $('#pjStatus'), budget: $('#pjBudget') };
    const reset = $('#pjReset');
    const empty = $('#pjEmpty');
    const count = $('#pjCount');
    const countLabel = $('#pjCountLabel');
    const pager = $('#pjPages');
    const PER = 6; // residences a page
    const emptyScript = $('.cta-band-script', empty);
    const emptyText = $('p', empty);
    const emptyReset = $('[data-pj-clear]', empty);
    const emptyAsk = $('.btn-accent', empty);
    const EMPTY_DEF = { script: emptyScript.textContent, text: emptyText.textContent, reset: emptyReset.textContent, ask: 'Ask an Advisor' };
    const EMPTY_REQ = {
      commercial: { script: 'Shared on request', text: 'Commercial spaces are shared privately. Tell us the size, budget and location you need, and an advisor will send the current options.', reset: 'View All Projects', ask: 'Enquire for Commercial', project: 'Commercial enquiry' },
      plots: { script: 'Shared on request', text: 'Plots are shared privately. Tell us the size, budget and location you need, and an advisor will send the current options.', reset: 'View All Projects', ask: 'Enquire for Plots', project: 'Plots enquiry' },
    };
    const VALID = { cat: tabs.map((b) => b.dataset.cat) };
    Object.keys(sel).forEach((k) => { VALID[k] = [...sel[k].options].map((o) => o.value); });
    const BLANK = { cat: 'all', city: 'all', type: 'all', status: 'all', budget: 'all', q: '', page: 1 };
    const FILTERS = Object.keys(BLANK).filter((k) => k !== 'page');
    let lastSig = null;
    const state = { ...BLANK };
    const fromParams = (params) => {
      Object.keys(VALID).forEach((k) => { const v = params.get(k); state[k] = v && VALID[k].includes(v) ? v : 'all'; });
      state.q = (params.get('q') || '').trim().slice(0, 60);
      state.page = Math.max(1, parseInt(params.get('page'), 10) || 1);
    };
    const clear = () => Object.assign(state, BLANK);
    const inBudget = (v, b) => b === 'all' || (v !== null && (b === 'under-2' ? v < 2 : b === '2-5' ? v >= 2 && v <= 5 : v > 5));
    const matches = (r, cat) => {
      const v = r.dataset.price === '' ? null : parseFloat(r.dataset.price);
      const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      return (cat === 'all' || r.dataset.cat === cat)
        && (state.city === 'all' || r.dataset.city === state.city)
        && (state.type === 'all' || r.dataset.type === state.type)
        && (state.status === 'all' || r.dataset.status === state.status)
        && inBudget(v, state.budget)
        && words.every((w) => r.dataset.search.includes(w));
    };
    const movePill = () => {
      const a = tabs.find((b) => b.dataset.cat === state.cat);
      if (!a || !a.offsetWidth) return;
      pill.style.width = a.offsetWidth + 'px';
      pill.style.height = a.offsetHeight + 'px';
      pill.style.transform = 'translate(' + a.offsetLeft + 'px, ' + a.offsetTop + 'px)';
    };

    const renderPager = (total, pages) => {
      pager.hidden = pages <= 1;
      if (pages <= 1) { pager.innerHTML = ''; return; }
      const from = (state.page - 1) * PER + 1;
      const to = Math.min(state.page * PER, total);
      let nums = '';
      for (let i = 1; i <= pages; i++) {
        const on = i === state.page;
        nums += `<button type="button" data-page="${i}"${on ? ' class="is-active" aria-current="page" disabled' : ''} aria-label="Page ${i}">${String(i).padStart(2, '0')}</button>`;
      }
      pager.innerHTML = `<p class="pj-pages-info">Showing <b>${from}–${to}</b> of ${total}</p>`
        + `<div class="pj-pages-nav"><button type="button" data-page="${state.page - 1}"${state.page === 1 ? ' disabled' : ''} aria-label="Previous page"><i class="bi bi-chevron-left" aria-hidden="true"></i></button>`
        + nums
        + `<button type="button" data-page="${state.page + 1}"${state.page === pages ? ' disabled' : ''} aria-label="Next page"><i class="bi bi-chevron-right" aria-hidden="true"></i></button></div>`;
    };

    const apply = (animate, keepPage) => {
      // a new filter starts again from page one
      const sig = FILTERS.map((k) => state[k]).join('|');
      if (lastSig !== null && sig !== lastSig && !keepPage) state.page = 1;
      lastSig = sig;
      tabs.forEach((b) => {
        const on = b.dataset.cat === state.cat;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on);
        $('b', b).textContent = rows.filter((r) => matches(r, b.dataset.cat)).length; // counts follow the other filters
      });
      Object.keys(sel).forEach((k) => { sel[k].value = state[k]; });
      // each option says how many residences it would show; options with none are disabled
      Object.keys(sel).forEach((k) => {
        const keep = state[k];
        [...sel[k].options].forEach((o) => {
          if (o.value === 'all') return;
          if (!o.dataset.label) o.dataset.label = o.textContent;
          state[k] = o.value;
          const n = rows.filter((r) => matches(r, state.cat)).length;
          o.textContent = `${o.dataset.label} (${n})`;
          o.disabled = n === 0 && o.value !== keep;
        });
        state[k] = keep;
      });
      if (document.activeElement !== query) query.value = state.q;
      movePill();
      const found = rows.filter((r) => matches(r, state.cat));
      const pages = Math.max(1, Math.ceil(found.length / PER));
      state.page = Math.min(Math.max(1, state.page), pages);
      const shown = found.slice((state.page - 1) * PER, state.page * PER);
      rows.forEach((r) => { r.hidden = !shown.includes(r); });
      count.textContent = found.length;
      countLabel.textContent = found.length === 1 ? 'residence' : 'residences';
      empty.hidden = found.length > 0;
      // Commercial and Plots are offered on request: their empty tab invites an enquiry instead
      const onRequest = !found.length && EMPTY_REQ[state.cat] && FILTERS.every((k) => k === 'cat' || state[k] === BLANK[k]);
      const E = onRequest ? EMPTY_REQ[state.cat] : EMPTY_DEF;
      emptyScript.textContent = E.script;
      emptyText.textContent = E.text;
      emptyReset.textContent = E.reset;
      emptyAsk.innerHTML = E.ask + ' <i class="bi bi-arrow-up-right" aria-hidden="true"></i>';
      emptyAsk.dataset.project = E.project || '';
      renderPager(found.length, pages);
      reset.disabled = FILTERS.every((k) => state[k] === BLANK[k]);
      form.dispatchEvent(new Event('pj:applied'));
      const q = new URLSearchParams();
      Object.keys(BLANK).forEach((k) => { if (state[k] !== BLANK[k]) q.set(k, state[k]); });
      try { history.replaceState(null, '', window.location.pathname + (q.toString() ? '?' + q : '')); } catch (e) { /* file:// in some browsers */ }
      if (animate && !reduceMotion && shown.length) {
        gsap.fromTo(shown, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.08, ease: 'expo.out', clearProps: 'transform,opacity' });
      }
      requestAnimationFrame(() => ScrollTrigger.refresh());
    };
    const toList = () => setTimeout(() => scrollToTarget($('#residences')), 60);

    // phones: the four dropdowns fold behind a "Filters" button so the listings start higher
    const grid = $('.pj-f-grid', form);
    const fBtn = document.createElement('button');
    fBtn.type = 'button';
    fBtn.className = 'pj-ftoggle';
    fBtn.setAttribute('aria-expanded', 'false');
    fBtn.setAttribute('aria-controls', 'pjFields');
    grid.id = 'pjFields';
    grid.before(fBtn);
    const paintToggle = () => {
      const n = Object.keys(sel).filter((k) => state[k] !== 'all').length;
      fBtn.innerHTML = `<i class="bi bi-sliders" aria-hidden="true"></i> Filters${n ? ` <b>${n}</b>` : ''}<i class="bi bi-chevron-down pj-ftoggle-ic" aria-hidden="true"></i>`;
    };
    fBtn.addEventListener('click', () => {
      const open = !form.classList.contains('is-fopen');
      form.classList.toggle('is-fopen', open);
      fBtn.setAttribute('aria-expanded', String(open));
      requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    Object.keys(sel).forEach((k) => sel[k].addEventListener('change', paintToggle));
    form.addEventListener('pj:applied', paintToggle);

    tabs.forEach((b) => b.addEventListener('click', () => { state.cat = b.dataset.cat; apply(true); }));
    Object.keys(sel).forEach((k) => sel[k].addEventListener('change', () => { state[k] = sel[k].value; apply(true); }));
    // shorter hint on the smallest phones
    const mqTiny = window.matchMedia('(max-width: 399.98px)');
    const hint = () => { query.placeholder = mqTiny.matches ? 'Search project or city' : 'Search project, sector or city'; };
    hint();
    mqTiny.addEventListener('change', hint);
    let typing;
    query.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(() => { state.q = query.value.trim(); apply(false); }, 140); });
    form.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(typing); state.q = query.value.trim(); apply(true); query.blur(); toList(); });
    const clearAll = () => { clear(); apply(true); };
    reset.addEventListener('click', clearAll);
    $$('[data-pj-clear]').forEach((b) => b.addEventListener('click', clearAll));
    pager.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-page]');
      if (!b || b.disabled) return;
      state.page = parseInt(b.dataset.page, 10);
      apply(true);
      scrollToTarget($('.pj-head'));
    });
    window.addEventListener('resize', movePill);
    if (document.fonts) document.fonts.ready.then(movePill);

    // links to this page (menus, search, footer) filter in place instead of reloading
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const url = new URL(a.getAttribute('href'), window.location.href);
      if (url.pathname !== window.location.pathname || (url.hash && !url.search)) return;
      e.preventDefault();
      const oc = bootstrap.Offcanvas.getInstance($('#mobileNav'));
      if (oc) oc.hide();
      clear(); // a plain projects.html link ("All projects") resets every filter
      if (!url.search) { apply(true); toList(); return; }
      fromParams(url.searchParams);
      apply(true);
      toList();
    }, true);

    // the header search jumps here too
    window.TrustifyFilter = {
      city: (key) => { clear(); state.city = key; apply(true); toList(); },
      reveal: (el) => { if (el.hidden) { clear(); state.page = Math.floor(rows.indexOf(el) / PER) + 1; apply(false, true); } },
    };

    const landingHash = window.location.hash; // read before apply() rewrites the URL
    fromParams(new URLSearchParams(window.location.search));
    apply(false, true);
    const start = () => {
      const slug = landingHash.slice(1).replace(/[^a-z0-9-]/g, '');
      const target = slug ? $('.pj-card[data-slug="' + slug + '"]') : null;
      if (target) {
        window.TrustifyFilter.reveal(target);
        setTimeout(() => {
          scrollToTarget(target);
          target.classList.add('is-found');
          setTimeout(() => target.classList.remove('is-found'), 2600);
        }, 300);
      } else if (window.location.search) toList();
    };
    if (T.introFired) start();
    else document.addEventListener('trustify:intro', start, { once: true });

    if (reduceMotion) return;
    ScrollTrigger.batch(rows, {
      start: 'top 88%', once: true,
      onEnter: (els) => gsap.fromTo(els.filter((el) => !el.hidden), { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.1, ease: 'expo.out', clearProps: 'transform,opacity' }),
    });
  }

  /* =========================================================
     CONTACT
     ========================================================= */
  function contact() {
    const form = $('#contactForm');
    const success = $('#contactSuccess');
    const params = new URLSearchParams(window.location.search);
    const pick = (sel, v) => { if (v && [...sel.options].some((o) => o.value === v || o.text === v)) sel.value = v; };
    pick($('#cfTopic'), params.get('topic'));
    pick($('#cfProject'), params.get('project'));

    watchForm(form);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (form.website.value) return; // spam honeypot
      if (!checkForm(form)) return;
      // TODO: send the form data to the client's CRM / email service here.
      clearForm(form);
      form.classList.add('d-none');
      success.classList.remove('d-none');
      focusNote(success);
    });

    if (reduceMotion) return;
    const rise = (targets, trigger, start = 'top 82%') => gsap.from(targets, {
      y: 34, opacity: 0, duration: 1.1, stagger: 0.09, ease: 'expo.out', clearProps: 'transform,opacity',
      scrollTrigger: { trigger, start, once: true },
    });
    rise('.ct-info', '.ct-main');
    rise('.ct-form-head > *, .ct-form-grid, .ct-consent, .ct-submit', '.ct-main', 'top 78%');
  }

  /* ===== v2 pages ===== */
  const riseIn = (targets, trigger, start = 'top 84%') => {
    const list = typeof targets === 'string' ? $$(targets) : [...targets];
    if (reduceMotion || !list.length) return;
    gsap.from(list, { y: 34, opacity: 0, duration: 1.1, stagger: 0.08, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: { trigger, start, once: true } });
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // simple lead forms (project page, careers): validate, then thank the visitor
  // TODO: send the form data to the client's CRM / HR inbox here.
  function leadForms() {
    $$('.js-lead').forEach((form) => {
      watchForm(form);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (form.website && form.website.value) return; // spam honeypot
        if (!checkForm(form)) return;
        clearForm(form);
        const ok = $('.lead-ok', form);
        if (ok) { ok.hidden = false; focusNote(ok); setTimeout(() => { ok.hidden = true; }, 8000); }
        const name = $('#crCvName');
        if (name) name.textContent = 'Attach your CV (PDF or Word, up to 5 MB)';
      });
    });
  }

  function blogs() {
    const cards = $$('#blGrid .bl-card');
    const none = $('#blNone');
    $$('.bl-bar .chip').forEach((chip) => chip.addEventListener('click', () => {
      $$('.bl-bar .chip').forEach((c) => { c.classList.toggle('is-active', c === chip); c.setAttribute('aria-pressed', c === chip); });
      const tag = chip.dataset.tag;
      let n = 0;
      cards.forEach((c) => { const on = tag === 'all' || c.dataset.tag === tag; c.hidden = !on; if (on) n++; });
      none.hidden = n > 0;
      ScrollTrigger.refresh();
    }));
    riseIn('.bl-feature', '.bl');
    riseIn('#blGrid .bl-card', '#blGrid');
  }

  function blog() {
    const url = encodeURIComponent(window.location.href);
    $$('[data-share]').forEach((a) => { a.href += url; });
    const copy = $('[data-copy-link]');
    if (copy) copy.addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(window.location.href).then(() => { copy.classList.add('is-done'); setTimeout(() => copy.classList.remove('is-done'), 1600); });
    });
    riseIn('.ar-body > *', '.ar', 'top 80%');
    riseIn('.ar-box', '.ar-side', 'top 85%');
    riseIn('.bl--more .bl-card', '.bl--more');
  }

  function project() {
    // header menu: highlight the section in view
    const spyLinks = $$('[data-px-spy]');
    if (spyLinks.length) {
      const secs = [...new Set(spyLinks.map((l) => l.getAttribute('href')))].map((h) => document.querySelector(h)).filter(Boolean);
      const mark = () => {
        const line = window.innerHeight * 0.35;
        let cur = null;
        secs.forEach((sec) => { if (sec.getBoundingClientRect().top <= line) cur = '#' + sec.id; });
        spyLinks.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === cur));
      };
      if (window.Trustify && window.Trustify.lenis) window.Trustify.lenis.on('scroll', mark);
      window.addEventListener('scroll', mark, { passive: true });
      mark();
    }
    const T = window.Trustify || {};
    const lock = (on) => { document.documentElement.style.overflow = on ? 'hidden' : ''; if (on) { if (T.stopScroll) T.stopScroll(); } else if (T.startScroll) T.startScroll(); };

    // Enquiry tab + dialog: every [data-enq] button opens it; the value says what was asked for
    const dlg = $('#enqDialog');
    const tab = $('.enq-tab');
    let lastFocus = null;
    const openEnq = (topic) => {
      if (!dlg) return;
      lastFocus = document.activeElement;
      const t = $('[data-enq-topic]', dlg); if (t) t.value = topic || 'Enquiry';
      const h = $('#enqTitle', dlg);
      if (h) h.innerHTML = /brochure/i.test(topic) ? 'Get the brochure' : /floor/i.test(topic) ? 'Unlock the floor plans' : /price/i.test(topic) ? 'Get the price sheet' : 'Tell us how to reach you';
      dlg.classList.add('is-open'); document.body.classList.add('enq-open');
      if (tab) tab.setAttribute('aria-expanded', 'true');
      lock(true);
      setTimeout(() => { const f = $('input[name="name"]', dlg); if (f) f.focus({ preventScroll: true }); }, 350);
    };
    const closeEnq = () => {
      if (!dlg || !dlg.classList.contains('is-open')) return;
      dlg.classList.remove('is-open'); document.body.classList.remove('enq-open');
      if (tab) tab.setAttribute('aria-expanded', 'false');
      lock(false);
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    };
    $$('[data-enq]').forEach((b) => b.addEventListener('click', () => openEnq(b.dataset.enq)));
    $$('[data-enq-close]').forEach((b) => b.addEventListener('click', closeEnq));

    // Amenities slider
    const slider = $('[data-slider]');
    if (slider) {
      const slides = $$('.px-slide', slider);
      const no = $('[data-slide-no]', slider);
      let at = 0; let timer = null;
      const go = (n) => {
        at = (n + slides.length) % slides.length;
        slides.forEach((s, k) => s.classList.toggle('is-active', k === at));
        if (no) no.textContent = String(at + 1).padStart(2, '0');
      };
      const auto = () => { clearInterval(timer); if (!reduceMotion) timer = setInterval(() => go(at + 1), 5000); };
      $$('[data-slide]', slider).forEach((b) => b.addEventListener('click', () => { go(at + Number(b.dataset.slide)); auto(); }));
      auto();
    }

    // Floor plan tabs
    const tabs = $$('.px-plan-tab');
    tabs.forEach((t) => t.addEventListener('click', () => {
      tabs.forEach((x) => { const on = x === t; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', on); });
      $$('.px-plan').forEach((pl) => pl.classList.toggle('is-active', pl.dataset.planSet === t.dataset.plan));
    }));

    // Gallery lightbox
    const lb = $('#pxLightbox');
    const items = $$('.px-gal-item');
    if (lb && items.length) {
      const img = $('#pxLbImg'); const no = $('#pxLbNo');
      let at = 0;
      const show = (n) => { at = (n + items.length) % items.length; img.src = $('img', items[at]).getAttribute('src'); no.textContent = at + 1; };
      const close = () => { lb.classList.remove('is-open'); lock(false); };
      items.forEach((it, k) => it.addEventListener('click', () => { show(k); lb.classList.add('is-open'); lock(true); }));
      $$('[data-lb]', lb).forEach((b) => b.addEventListener('click', () => show(at + Number(b.dataset.lb))));
      $$('[data-lb-close]', lb).forEach((b) => b.addEventListener('click', close));
      lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
      document.addEventListener('keydown', (e) => {
        if (!lb.classList.contains('is-open')) return;
        if (e.key === 'Escape') close();
        if (e.key === 'ArrowRight') show(at + 1);
        if (e.key === 'ArrowLeft') show(at - 1);
      });
    }
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeEnq(); });

    // Reveal
    $$('.px-head').forEach((h) => riseIn(h.children, h, 'top 85%'));
    riseIn('.px-stats div', '.px-stats', 'top 88%');
    riseIn('.px-hl-list li', '.px-hl-list', 'top 85%');
    riseIn('.px-price-card', '.px-price-grid', 'top 85%');
    riseIn('.px-amen-list li', '.px-amen-list', 'top 85%');
    riseIn('.px-feat li', '.px-feat', 'top 85%');
    riseIn('.px-adv li', '.px-adv', 'top 85%');
    riseIn('.px-gal-item', '.px-gal', 'top 85%');
    riseIn('.pd-more .project-card', '.pd-more');
  }

  function careers() {
    const role = $('#crRole');
    $$('[data-apply]').forEach((b) => b.addEventListener('click', () => {
      role.value = b.dataset.apply;
      scrollToTarget($('#apply'));
      setTimeout(() => $('#careerForm input[name="name"]').focus({ preventScroll: true }), 900);
    }));
    const cv = $('#crCv');
    cv.addEventListener('change', () => {
      $('#crCvName').textContent = cv.files.length ? cv.files[0].name : 'Attach your CV (PDF or Word, up to 5 MB)';
      showFieldError(cv, fieldError(cv)); // wrong type or too large: say so straight away
    });
    riseIn('.cr-perk', '.cr-perks');
    riseIn('.cr-role', '.cr-roles');
  }

  function locations() {
    const D = window.TRUSTIFY_DATA;
    if (!D || !D.cities) return;
    const view = $('#lxView');
    const path = $('#lxPath');
    const title = $('#lxTitle');
    const lead = $('#lxLead');
    const city = (k) => D.cities.find((c) => c.key === k);
    const dev = (k) => D.developers.find((d) => d.key === k);
    const projectsOf = (c, d) => D.projects.filter((p) => p.city === c && (!d || p.developer === d));
    const MARK = '<span class="lx-dev-mark"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 22 24 6l20 16" /><path d="M14 22h20M24 22v20" /></svg><span>TRUSTIFY</span></span>';
    const logo = (d) => (d.logo ? `<img src="${d.logo}" alt="" style="--lh:${d.lh}px" loading="lazy" />` : MARK);
    const card = (p) => {
      const ready = p.statusKey === 'ready-to-move' ? ' badge-ready' : '';
      return `<div class="col-md-6 col-lg-4"><article class="project-card">
        <a class="project-img" href="project-details.html?slug=${p.slug}"><img src="${p.thumb || p.img}" alt="${esc(p.name)}: artistic impression" loading="lazy" /><span class="badge-status${ready}">${esc(p.status)}</span></a>
        <div class="project-body"><h3><a href="project-details.html?slug=${p.slug}">${esc(p.name)}</a></h3>
        <p class="project-loc"><i class="bi bi-geo-alt"></i> ${esc(p.location)}</p>
        <ul class="project-specs"><li><i class="bi bi-door-open"></i>${esc(p.config)}</li><li><i class="bi bi-arrows-angle-expand"></i>${esc(p.size)}</li></ul>
        <div class="project-foot"><div><small>${esc(p.priceLabel)}</small><strong>${esc(p.price)}</strong></div><a class="arrow-btn" href="project-details.html?slug=${p.slug}" aria-label="View details of ${esc(p.name)}"><i class="bi bi-arrow-up-right"></i></a></div>
        </div></article></div>`;
    };
    const link = (c, d) => 'locations.html' + (c ? '?city=' + c + (d ? '&dev=' + d : '') : '');
    const crumbs = (items) => {
      path.innerHTML = items.map(([label, href], i) => (i === items.length - 1 ? `<span aria-current="page">${label}</span>` : `<a href="${href}" data-lx>${label}</a><i class="bi bi-chevron-right" aria-hidden="true"></i>`)).join('');
    };

    // developer dropdown for a city (All + every developer building there)
    const devBar = (c, d) => {
      const devs = D.developers.filter((v) => v.cities.includes(c));
      const opt = (val, label, n, on) => `<option value="${val}"${on ? ' selected' : ''}>${label}${n ? ` (${n})` : ''}</option>`;
      return `<div class="lx-devbar"><label class="pj-field lx-devsel"><span>Developer</span><select data-lx-dev="${c}" aria-label="Filter ${esc(city(c).name)} projects by developer">${opt('', 'All developers', projectsOf(c).length, !d)}${devs.map((v) => opt(v.key, esc(v.name), projectsOf(c, v.key).length, v.key === d)).join('')}</select><i class="bi bi-chevron-down" aria-hidden="true"></i></label></div>`;
    };
    document.addEventListener('change', (e) => {
      const sel = e.target.closest('select[data-lx-dev]');
      if (!sel) return;
      history.pushState(null, '', link(sel.dataset.lxDev, sel.value || null));
      fromUrl();
      const s2 = $('select[data-lx-dev]');
      if (s2) s2.focus({ preventScroll: true });
    });
    const render = (c, d) => {
      const C = city(c);
      const V = C && d ? dev(d) : null;
      if (!C) {
        crumbs([['All locations']]);
        title.innerHTML = 'Projects across <em>Delhi NCR</em>';
        lead.textContent = 'Pick a city to see the developers we work with there.';
        view.innerHTML = '<div class="lx-cities">' + D.cities.map((x) => {
          const nd = D.developers.filter((v) => v.cities.includes(x.key)).length;
          const np = projectsOf(x.key).length;
          return `<a class="lx-city" href="projects.html?city=${x.key}"><span class="lx-city-img"><img src="${x.img}" alt="" loading="lazy" /></span><span class="lx-city-body"><small>${esc(x.tag)}</small><b>${esc(x.name)}</b><span>${nd} developers · ${np} project${np === 1 ? '' : 's'}</span></span></a>`;
        }).join('') + '</div>';
      } else if (!V) {
        const list = projectsOf(c);
        crumbs([['All locations', link()], [C.name]]);
        title.innerHTML = `Projects in <em>${esc(C.name)}</em>`;
        lead.textContent = C.text;
        view.innerHTML = devBar(c, null) + (list.length
          ? '<div class="row g-4">' + list.map(card).join('') + '</div>'
          : `<p class="lx-none">New ${esc(C.name)} projects are being added. Pick a developer above, or talk to an advisor for current inventory.</p>`);
      } else {
        const list = projectsOf(c, d);
        crumbs([['All locations', link()], [C.name, link(c)], [V.name]]);
        title.innerHTML = `${esc(V.name)} in <em>${esc(C.name)}</em>`;
        if (list.length) {
          lead.textContent = `${list.length} ${list.length === 1 ? 'project' : 'projects'} by ${V.name} in ${C.name}.`;
          view.innerHTML = devBar(c, d) + '<div class="row g-4">' + list.map(card).join('') + '</div>';
        } else {
          const others = projectsOf(c);
          lead.textContent = `Current ${V.name} inventory in ${C.name}, shared by our advisors.`;
          view.innerHTML = devBar(c, d) + `<div class="lx-empty"><span class="lx-empty-logo">${logo(V)}</span><div>
            <h3>${esc(V.name)} projects in ${esc(C.name)}</h3>
            <p>Our advisors share ${esc(V.name)}'s live ${esc(C.name)} inventory, with price sheets, floor plans and availability, on request.</p>
            <div class="lx-empty-btns"><button type="button" class="btn-accent" data-bs-toggle="modal" data-bs-target="#enquiryModal" data-project="${esc(V.name)} Projects in ${esc(C.name)}">Request ${esc(V.name)} projects <i class="bi bi-arrow-up-right"></i></button><a class="btn-outline" href="${link(c)}" data-lx>Other developers</a></div>
            </div></div>` + (others.length ? `<div class="lx-also"><h3>Also in ${esc(C.name)}</h3><div class="row g-4">${others.map(card).join('')}</div></div>` : '');
        }
      }
      if (!reduceMotion) gsap.from(view.querySelectorAll('.lx-city, .lx-dev, .project-card, .lx-empty'), { y: 30, opacity: 0, duration: 0.8, stagger: 0.05, ease: 'expo.out', clearProps: 'transform,opacity' });
      requestAnimationFrame(() => ScrollTrigger.refresh());
    };
    const fromUrl = () => { const q = new URLSearchParams(location.search); render(q.get('city'), q.get('dev')); };
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-lx]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      history.pushState(null, '', a.getAttribute('href'));
      fromUrl();
      scrollToTarget($('#explore'));
    });
    window.addEventListener('popstate', fromUrl);
    // city cards are plain links to projects.html?city=…
    if (location.search) { fromUrl(); setTimeout(() => scrollToTarget($('#explore')), 300); }
  }
  /* ===== Developers ===== */
  const DEV_MARK = '<span class="lx-dev-mark"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 22 24 6l20 16" /><path d="M14 22h20M24 22v20" /></svg><span>TRUSTIFY</span></span>';
  const devLogo = (d) => (d.logo ? `<img src="${d.logo}" alt="" style="--lh:${d.lh}px" loading="lazy" />` : DEV_MARK);
  const projectCard = (p) => {
    const ready = p.statusKey === 'ready-to-move' ? ' badge-ready' : '';
    const href = 'project-details.html?slug=' + p.slug;
    return `<div class="col-md-6 col-lg-4" data-status="${p.statusKey}"><article class="project-card">
      <a class="project-img" href="${href}"><img src="${p.thumb || p.img}" alt="${esc(p.name)}: artistic impression" loading="lazy" /><span class="badge-status${ready}">${esc(p.status)}</span></a>
      <div class="project-body"><h3><a href="${href}">${esc(p.name)}</a></h3>
      <p class="project-loc"><i class="bi bi-geo-alt"></i> ${esc(p.location)}</p>
      <ul class="project-specs"><li><i class="bi bi-door-open"></i>${esc(p.config)}</li><li><i class="bi bi-arrows-angle-expand"></i>${esc(p.size)}</li></ul>
      <div class="project-foot"><div><small>${esc(p.priceLabel)}</small><strong>${esc(p.price)}</strong></div><a class="arrow-btn" href="project-details.html?slug=${p.slug}" aria-label="View details of ${esc(p.name)}"><i class="bi bi-arrow-up-right"></i></a></div>
      </div></article></div>`;
  };

  // developers.html: filter the cards by city
  function developers() {
    const btns = $$('.dv-filter button');
    const cards = $$('.dv-card');
    btns.forEach((b) => b.addEventListener('click', () => {
      const c = b.dataset.dvCity;
      btns.forEach((x) => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', on); });
      cards.forEach((k) => { k.hidden = c !== 'all' && !k.dataset.cities.split(' ').includes(c); });
      if (!reduceMotion) gsap.from(cards.filter((k) => !k.hidden), { y: 24, opacity: 0, duration: 0.7, stagger: 0.04, ease: 'expo.out', clearProps: 'transform,opacity' });
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }));
    riseIn('.dv-card', '.dv-grid', 'top 85%');
  }

  // developer-details.html?slug=<key>: one template, filled from TRUSTIFY_DATA (the backend can take this over later)
  function developer() {
    const D = window.TRUSTIFY_DATA;
    const view = $('#dvView');
    if (!D || !view) return;
    const slug = new URLSearchParams(location.search).get('slug');
    const V = slug ? D.developers.find((d) => d.key === slug) : D.developers[0];
    if (!V) {
      // unknown developer link: say so plainly instead of showing another developer's page
      document.title = 'Developer not found | Trustify Realty';
      $$('[data-dv-name], [data-dv-crumb]').forEach((el) => { el.textContent = 'Developer not found'; });
      $$('[data-dv-lead]').forEach((el) => { el.textContent = 'This developer link is not valid any more. Browse all our partner developers instead.'; });
      const eb = $('#dvEyebrow'); if (eb) eb.textContent = 'Partner developer';
      const hb = $('#dvHero'); if (hb) hb.innerHTML = '';
      view.innerHTML = `<div class="dvd-empty"><span class="cta-band-script">Not found</span><p>We could not find that developer. Our partner list has every developer we work with in Gurgaon and Noida.</p><div class="pj-empty-btns"><a class="btn-outline" href="developers.html">All Developers</a><button type="button" class="btn-accent" data-bs-toggle="modal" data-bs-target="#enquiryModal">Ask an Advisor <i class="bi bi-arrow-up-right" aria-hidden="true"></i></button></div></div>`;
      return;
    }
    const cityName = (k) => (D.cities.find((c) => c.key === k) || {}).name || k;
    const list = D.projects.filter((p) => p.developer === V.key);
    const count = (k) => list.filter((p) => p.statusKey === k).length;

    document.title = `${V.name} Projects | Trustify Realty`;
    $$('[data-dv-name], [data-dv-crumb]').forEach((el) => { el.textContent = V.name; });
    $$('[data-dv-lead]').forEach((el) => { el.textContent = V.desc; });

    // banner: developer photo, logo badge, key facts and actions
    const heroImg = $('.ph-media img');
    if (heroImg && V.banner) heroImg.src = V.banner;
    const n = list.length;
    const eyebrow = $('#dvEyebrow');
    if (eyebrow) eyebrow.textContent = (V.key === 'trustify' ? 'Our developments' : 'Partner developer') + (V.since ? ` \u00b7 Since ${V.since}` : '');
    // key facts in a frosted panel: only what we know for this developer
    const heroBox = $('#dvHero');
    if (heroBox) {
      const facts = [
        V.since && ['Since', V.since],
        V.hq && ['Headquarters', V.hq],
        ['Builds in', V.cities.map(cityName).join(', ')],
        ['Live projects', n ? String(n) : 'On request'],
      ].filter(Boolean);
      heroBox.innerHTML = `<dl class="ph-dv-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
    }

    // stat strip: Live Projects, Under Construction, Ready to Move, Cities
    const has = list.length > 0;
    const stats = [
      [has ? list.length : 'On request', 'Live Projects'],
      [has ? count('under-construction') : '—', 'Under Construction'],
      [has ? count('ready-to-move') : '—', 'Ready to Move'],
      [V.cities.length, V.cities.length === 1 ? 'City' : 'Cities'],
    ];
    const order = ['new-launch', 'under-construction', 'nearing-possession', 'ready-to-move'];
    const present = order.filter((k) => count(k));
    const label = (k) => (list.find((p) => p.statusKey === k) || {}).status;
    const tabs = list.length > 1 && present.length > 1
      ? `<div class="dvd-tabs" role="group" aria-label="Filter by status"><button type="button" class="is-active" data-dv-status="all" aria-pressed="true">All <b>${list.length}</b></button>${present.map((k) => `<button type="button" data-dv-status="${k}" aria-pressed="false">${esc(label(k))} <b>${count(k)}</b></button>`).join('')}</div>`
      : '';
    // developers with no listed projects: a short note and an enquiry pre-filled with the developer
    const projects = list.length
      ? `<div class="dvd-projects" id="projects">
        <div class="dvd-bar">
          <h2 class="sx-title">Projects by <em>${esc(V.name)}</em></h2>
          ${tabs}
        </div>
        <div class="row g-4 dvd-grid">${list.map(projectCard).join('')}</div>
      </div>`
      : `<div class="dvd-projects dvd-empty" id="projects">
        <span class="cta-band-script">Shared on request</span>
        <p>${esc(V.name)} projects in ${esc(V.cities.map(cityName).join(' and '))} are shared privately, with current availability and price sheets. Tell us what you are looking for and an advisor will send the options.</p>
        <div class="pj-empty-btns"><a class="btn-outline" href="projects.html">View All Projects</a><button type="button" class="btn-accent" data-bs-toggle="modal" data-bs-target="#enquiryModal" data-project="${esc(V.name)} projects">Enquire about ${esc(V.name)} <i class="bi bi-arrow-up-right" aria-hidden="true"></i></button></div>
      </div>`;

    view.innerHTML = `
      <div class="dvp">
        <div class="dvp-body">
          <h2 class="sx-title dvp-name"><span>About <em>Developer</em></span></h2>
          <p>${esc(V.desc)}</p>
          <p class="dvp-where"><i class="bi bi-geo-alt" aria-hidden="true"></i>Builds in ${V.cities.map(cityName).join(' · ')}</p>
        </div>
      </div>
      <dl class="dvp-stats" style="--n:4">${stats.map(([n, t]) => `<div><dt>${esc(t)}</dt><dd${typeof n === 'number' ? ` data-count="${n}"` : ' class="is-text"'}>${typeof n === 'number' ? n : esc(n)}</dd></div>`).join('')}</dl>

      ${projects}`;

    $$('.dvd-tabs button', view).forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.dvStatus;
      $$('.dvd-tabs button', view).forEach((x) => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', on); });
      $$('.dvd-grid > [data-status]', view).forEach((c) => { c.hidden = k !== 'all' && c.dataset.status !== k; });
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }));
    if (!reduceMotion) {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, scrollTrigger: { trigger: '.dvp', start: 'top 85%', once: true } });
      tl.from('.dvp-name span', { yPercent: 110, duration: 1.1, clearProps: 'transform' })
        .from('.dvp-body p', { y: 22, opacity: 0, duration: 1, stagger: 0.1, clearProps: 'transform,opacity' }, '-=0.7')
        .from('.dvp-stats div', { y: 26, opacity: 0, duration: 1, stagger: 0.08, clearProps: 'transform,opacity' }, '-=0.7');
      $$('.dvp-stats dd[data-count]', view).forEach((dd) => {
        const o = { v: 0 };
        const end = +dd.dataset.count;
        dd.textContent = '0';
        tl.to(o, { v: end, duration: 1.4, ease: 'power2.out', onUpdate: () => { dd.textContent = String(Math.round(o.v)); } }, '<');
      });
    }
    if (list.length) riseIn('.dvd-grid > *', '.dvd-projects', 'top 85%');
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }

  /* ===== /v2 pages ===== */

  shared();
  leadForms();
  if (page === 'about') about();
  if (page === 'projects') projects();
  if (page === 'contact') contact();
  if (page === 'blogs') blogs();
  if (page === 'blog') blog();
  if (page === 'project') project();
  if (page === 'careers') careers();
  if (page === 'locations') locations();
  if (page === 'developers') developers();
  if (page === 'developer') developer();
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
