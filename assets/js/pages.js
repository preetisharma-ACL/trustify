/* =========================================================
   TRUSTIFY: inner pages (About, Projects, Contact)
   Runs after main.js, which provides Lenis, the header, search, modal and window.Trustify.
   ========================================================= */
(() => {
  'use strict';
  const T = window.Trustify;
  if (!T || typeof gsap === 'undefined') return;
  const { $, $$, reduceMotion, scrollToTarget } = T;
  const page = document.body.dataset.page;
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
  function about() {
    values();
    if (reduceMotion) return;
    // quiet fade-ups, one group at a time
    const rise = (targets, trigger, start = 'top 80%') => gsap.from(targets, {
      y: 34, opacity: 0, duration: 1.1, stagger: 0.09, ease: 'expo.out', clearProps: 'transform,opacity',
      scrollTrigger: { trigger, start, once: true },
    });
    rise('.as-story-text > *', '.as-story');
    rise('.as-story-cards > *', '.as-story', 'top 72%');
    rise('.as-vm-text > *', '.as-vm');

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
    const rows = $$('.pj-row');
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
    const PER = 3; // residences a page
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
      pill.style.transform = 'translateX(' + a.offsetLeft + 'px)';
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
      if (document.activeElement !== query) query.value = state.q;
      movePill();
      const found = rows.filter((r) => matches(r, state.cat));
      const pages = Math.max(1, Math.ceil(found.length / PER));
      state.page = Math.min(Math.max(1, state.page), pages);
      const shown = found.slice((state.page - 1) * PER, state.page * PER);
      rows.forEach((r) => { r.hidden = !shown.includes(r); });
      shown.forEach((r, i) => r.classList.toggle('pj-row--flip', i % 2 === 1)); // keep the zig-zag among visible rows
      count.textContent = found.length;
      countLabel.textContent = found.length === 1 ? 'residence' : 'residences';
      empty.hidden = found.length > 0;
      renderPager(found.length, pages);
      reset.disabled = FILTERS.every((k) => state[k] === BLANK[k]);
      const q = new URLSearchParams();
      Object.keys(BLANK).forEach((k) => { if (state[k] !== BLANK[k]) q.set(k, state[k]); });
      try { history.replaceState(null, '', window.location.pathname + (q.toString() ? '?' + q : '')); } catch (e) { /* file:// in some browsers */ }
      if (animate && !reduceMotion && shown.length) {
        gsap.fromTo(shown, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.08, ease: 'expo.out', clearProps: 'transform,opacity' });
      }
      requestAnimationFrame(() => ScrollTrigger.refresh());
    };
    const toList = () => setTimeout(() => scrollToTarget($('#residences')), 60);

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
      if (!url.search) { scrollToTarget(0); return; }
      clear();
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
      const target = slug ? $('.pj-row[data-slug="' + slug + '"]') : null;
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
    rows.forEach((r) => {
      const media = $('.pj-media', r);
      const tl = gsap.timeline({ scrollTrigger: { trigger: r, start: 'top 82%', once: true } });
      tl.fromTo(media, { clipPath: 'inset(14% 10% 14% 10% round 6px)' }, { clipPath: 'inset(0% 0% 0% 0% round 6px)', duration: 1.6, ease: 'expo.inOut', clearProps: 'clipPath' })
        .from($('.pj-img', r), { scale: 1.3, duration: 2, ease: 'expo.out', clearProps: 'transform' }, 0.1)
        .from($('.pj-badge', r), { y: -14, opacity: 0, duration: 0.8, ease: 'expo.out' }, 0.9)
        .from($$('.pj-info > *', r), { y: 34, opacity: 0, duration: 1.1, stagger: 0.07, ease: 'expo.out', clearProps: 'transform,opacity' }, 0.45);
      gsap.fromTo($('.pj-img img', r), { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: media, start: 'top bottom', end: 'bottom top', scrub: true } });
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

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (form.website.value) return; // spam honeypot
      let ok = true;
      ['cfName', 'cfPhone'].forEach((id) => {
        const input = $('#' + id);
        const valid = input.value.trim() !== '' && input.checkValidity();
        input.classList.toggle('is-invalid', !valid);
        if (!valid) ok = false;
      });
      if (!$('#cfConsent').checked) ok = false;
      if (!ok) { const bad = $('.is-invalid', form); if (bad) bad.focus(); return; }
      // TODO: send the form data to the client's CRM / email service here.
      form.reset();
      form.classList.add('d-none');
      success.classList.remove('d-none');
    });
    $$('#cfName, #cfPhone', form).forEach((i) => i.addEventListener('input', () => i.classList.remove('is-invalid')));

    // newsletter
    const news = $('#newsForm');
    const msg = $('#newsMsg');
    news.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = $('#nlEmail');
      if (!email.value.trim() || !email.checkValidity()) { msg.textContent = 'Please enter a valid email address.'; email.focus(); return; }
      // TODO: send the address to the client's newsletter service here.
      news.reset();
      msg.textContent = 'Thank you. You are on the list.';
    });

    if (reduceMotion) return;
    const rise = (targets, trigger, start = 'top 82%') => gsap.from(targets, {
      y: 34, opacity: 0, duration: 1.1, stagger: 0.09, ease: 'expo.out', clearProps: 'transform,opacity',
      scrollTrigger: { trigger, start, once: true },
    });
    rise('.ct-info', '.ct-main');
    rise('.ct-form-head > *, .ct-form-grid, .ct-consent, .ct-submit', '.ct-main', 'top 78%');
    rise('.ct-news-bar', '.ct-news', 'top 92%');
  }

  shared();
  if (page === 'about') about();
  if (page === 'projects') projects();
  if (page === 'contact') contact();
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
