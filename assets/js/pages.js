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
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (form.website && form.website.value) return; // spam honeypot
        const bad = [...form.querySelectorAll('input[required], select[required]')].filter((i) => !i.value.trim() || !i.checkValidity());
        form.querySelectorAll('.is-invalid').forEach((i) => i.classList.remove('is-invalid'));
        if (bad.length) { bad.forEach((i) => i.classList.add('is-invalid')); bad[0].focus(); return; }
        form.reset();
        const ok = $('.lead-ok', form);
        if (ok) { ok.hidden = false; setTimeout(() => { ok.hidden = true; }, 8000); }
        const name = $('#crCvName');
        if (name) name.textContent = 'Attach your CV (PDF or Word)';
      });
      form.querySelectorAll('input').forEach((i) => i.addEventListener('input', () => i.classList.remove('is-invalid')));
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
      if (h) h.innerHTML = /brochure/i.test(topic) ? 'Get the <em>brochure</em>' : /floor/i.test(topic) ? 'Unlock the <em>floor plans</em>' : /price/i.test(topic) ? 'Get the <em>price sheet</em>' : 'Get a call back from <em>our expert</em>';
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

  function ptype() {
    const VALID = ['all', 'residential', 'commercial', 'plots'];
    const NAMES = { all: 'All <em>projects</em>', residential: 'Residential <em>projects</em>', commercial: 'Commercial <em>spaces</em>', plots: 'Plots &amp; <em>land</em>' };
    const cols = $$('.pt-col');
    const set = (type, push) => {
      if (!VALID.includes(type)) type = 'all';
      $$('.chips .chip').forEach((c) => { const on = c.dataset.type === type; c.classList.toggle('is-active', on); if (on) c.setAttribute('aria-current', 'page'); else c.removeAttribute('aria-current'); });
      $$('.pt-info').forEach((p) => { p.hidden = p.dataset.type !== type; });
      $('#ptTitle').innerHTML = NAMES[type];
      let n = 0;
      cols.forEach((c) => { const on = type === 'all' || c.dataset.cat === type; c.hidden = !on; if (on) n++; });
      $('#ptEmpty').hidden = n > 0;
      $('#ptAsk').dataset.project = type === 'all' ? '' : type.charAt(0).toUpperCase() + type.slice(1) + ' properties';
      if (push) history.pushState(null, '', 'property-type.html?type=' + type);
      ScrollTrigger.refresh();
    };
    $$('.chips .chip').forEach((c) => c.addEventListener('click', (e) => { e.preventDefault(); set(c.dataset.type, true); }));
    window.addEventListener('popstate', () => set(new URLSearchParams(location.search).get('type') || 'all', false));
    set(new URLSearchParams(location.search).get('type') || 'all', false);
    riseIn('#ptGrid .pt-col:not([hidden])', '#ptGrid');
  }

  function careers() {
    const role = $('#crRole');
    $$('[data-apply]').forEach((b) => b.addEventListener('click', () => {
      role.value = b.dataset.apply;
      scrollToTarget($('#apply'));
      setTimeout(() => $('#careerForm input[name="name"]').focus({ preventScroll: true }), 900);
    }));
    const cv = $('#crCv');
    cv.addEventListener('change', () => { $('#crCvName').textContent = cv.files.length ? cv.files[0].name : 'Attach your CV (PDF or Word)'; });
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
        <a class="project-img" href="project-${p.slug}.html"><img src="${p.img}" alt="${esc(p.name)}: artistic impression" loading="lazy" /><span class="badge-status${ready}">${esc(p.status)}</span></a>
        <div class="project-body"><h3><a href="project-${p.slug}.html">${esc(p.name)}</a></h3>
        <p class="project-loc"><i class="bi bi-geo-alt"></i> ${esc(p.location)}</p>
        <ul class="project-specs"><li><i class="bi bi-door-open"></i>${esc(p.config)}</li><li><i class="bi bi-arrows-angle-expand"></i>${esc(p.size)}</li></ul>
        <div class="project-foot"><div><small>${esc(p.priceLabel)}</small><strong>${esc(p.price)}</strong></div><button class="arrow-btn" data-bs-toggle="modal" data-bs-target="#enquiryModal" data-project="${esc(p.name)}" aria-label="Enquire about ${esc(p.name)}"><i class="bi bi-arrow-up-right"></i></button></div>
        </div></article></div>`;
    };
    const link = (c, d) => 'locations.html' + (c ? '?city=' + c + (d ? '&dev=' + d : '') : '');
    const crumbs = (items) => {
      path.innerHTML = items.map(([label, href], i) => (i === items.length - 1 ? `<span aria-current="page">${label}</span>` : `<a href="${href}" data-lx>${label}</a><i class="bi bi-chevron-right" aria-hidden="true"></i>`)).join('');
    };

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
          return `<a class="lx-city" href="${link(x.key)}" data-lx><span class="lx-city-img"><img src="${x.img}" alt="" loading="lazy" /></span><span class="lx-city-body"><small>${esc(x.tag)}</small><b>${esc(x.name)}</b><span>${nd} developers · ${np} project${np === 1 ? '' : 's'}</span></span></a>`;
        }).join('') + '</div>';
      } else if (!V) {
        const devs = D.developers.filter((v) => v.cities.includes(c));
        crumbs([['All locations', link()], [C.name]]);
        title.innerHTML = `Developers in <em>${esc(C.name)}</em>`;
        lead.textContent = C.text + ' Choose a developer to see their projects.';
        view.innerHTML = '<div class="lx-devs">' + devs.map((v) => {
          const n = projectsOf(c, v.key).length;
          return `<a class="lx-dev" href="${link(c, v.key)}" data-lx><span class="lx-dev-logo">${logo(v)}</span><b>${esc(v.name)}</b><small>${n ? n + (n === 1 ? ' project' : ' projects') : 'Projects on request'}</small></a>`;
        }).join('') + '</div>';
      } else {
        const list = projectsOf(c, d);
        crumbs([['All locations', link()], [C.name, link(c)], [V.name]]);
        title.innerHTML = `${esc(V.name)} in <em>${esc(C.name)}</em>`;
        if (list.length) {
          lead.textContent = `${list.length} ${list.length === 1 ? 'project' : 'projects'} by ${V.name} in ${C.name}.`;
          view.innerHTML = '<div class="row g-4">' + list.map(card).join('') + '</div>';
        } else {
          const others = projectsOf(c);
          lead.textContent = `Current ${V.name} inventory in ${C.name}, shared by our advisors.`;
          view.innerHTML = `<div class="lx-empty"><span class="lx-empty-logo">${logo(V)}</span><div>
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
    $$('.lx-city').forEach((a) => a.setAttribute('data-lx', ''));
    if (location.search) { fromUrl(); setTimeout(() => scrollToTarget($('#explore')), 300); }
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
  if (page === 'property-type') ptype();
  if (page === 'careers') careers();
  if (page === 'locations') locations();
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
