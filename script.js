const root = document.documentElement;
root.classList.add('js');

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const LANGUAGE_KEY = 'preferredLanguage';
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let lang = 'fr';

/* ---------- Langue ---------- */
function storedLanguage() {
  try { return localStorage.getItem(LANGUAGE_KEY); } catch { return null; }
}

function applyLanguage(next) {
  lang = next;
  const dict = TRANSLATIONS[lang];
  root.lang = lang;
  $$('[data-i18n]').forEach((el) => {
    const text = dict[el.dataset.i18n];
    if (text !== undefined) el.textContent = text;
  });
  document.title = dict.pageTitle;
  $('meta[name="description"]').content = dict.metaDescription;
  $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  $('.lang').dataset.current = lang;
}

function initLanguage() {
  const stored = storedLanguage();
  const browser = (navigator.language || '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  applyLanguage(stored === 'fr' || stored === 'en' ? stored : browser);
  $$('[data-lang]').forEach((button) => button.addEventListener('click', () => {
    if (button.dataset.lang === lang) return;
    try { localStorage.setItem(LANGUAGE_KEY, button.dataset.lang); } catch { /* navigation privée */ }
    const swap = () => { applyLanguage(button.dataset.lang); placeRing(); };
    if (document.startViewTransition && !reduced.matches) document.startViewTransition(swap);
    else swap();
  }));
}

/* ---------- Menu : une enceinte qui glisse d'un lien à l'autre ---------- */
let currentLink = null;
let hoveredLink = null;

function placeRing() {
  const ring = $('.nav__ring');
  const target = hoveredLink || currentLink;
  ring.classList.toggle('is-on', Boolean(target));
  if (!target) return;
  ring.style.width = `${target.offsetWidth}px`;
  ring.style.height = `${target.offsetHeight}px`;
  ring.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
}

function initNav() {
  const links = $$('.nav a');
  links.forEach((a) => {
    a.addEventListener('pointerenter', () => { hoveredLink = a; placeRing(); });
    a.addEventListener('focus', () => { hoveredLink = a; placeRing(); });
    a.addEventListener('blur', () => { hoveredLink = null; placeRing(); });
  });
  $('.nav').addEventListener('pointerleave', () => { hoveredLink = null; placeRing(); });

  const watch = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const link = links.find((a) => a.hash === `#${e.target.id}`) || null;
      if (e.isIntersecting) currentLink = link;
      else if (link && currentLink === link) currentLink = null;
    });
    links.forEach((a) => {
      if (a === currentLink) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    placeRing();
  }, { rootMargin: '-45% 0px -54% 0px' });
  $$('main > section').forEach((s) => watch.observe(s));
  window.addEventListener('resize', placeRing);
  document.fonts.ready.then(placeRing);
}

function initBurger() {
  const burger = $('.burger');
  const menu = $('.menu');
  const outside = [$('main'), $('.foot')];
  function set(open) {
    burger.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    root.classList.toggle('menu-open', open);
    outside.forEach((el) => { el.inert = open; });
    if (open) placeRing();
  }
  burger.addEventListener('click', () => set(burger.getAttribute('aria-expanded') !== 'true'));
  $$('.nav a, .bar .btn, .bar__logo').forEach((a) => a.addEventListener('click', () => set(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) { set(false); burger.focus(); }
  });
  window.matchMedia('(min-width: 960px)').addEventListener('change', () => set(false));
}

/* ---------- Enquêtes : activer la détection casse la chaîne ---------- */
function initCases() {
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-seen');
      seen.unobserve(e.target);
    });
  }, { threshold: 0.3 });

  $$('[data-case]').forEach((card) => {
    const stop = Number(card.dataset.stop);
    const steps = $$('.chain__step', card);
    const button = $('[data-detect]', card);
    const verdict = $('.case__verdict', card);
    steps.forEach((step, i) => {
      step.style.setProperty('--i', i);
      step.style.setProperty('--back', steps.length - 1 - i);
      step.classList.toggle('is-stop', i === stop - 1);
      step.classList.toggle('is-after', i >= stop);
    });
    seen.observe($('.chain', card));
    button.addEventListener('click', () => {
      const on = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(on));
      card.classList.toggle('is-protected', on);
      verdict.dataset.i18n = on ? verdict.dataset.on : verdict.dataset.off;
      verdict.textContent = TRANSLATIONS[lang][verdict.dataset.i18n];
    });
  });
}

/* ---------- Contact : l'enceinte s'ouvre au défilement ---------- */
function initGate() {
  const section = $('.contact');
  const gate = $('.contact__gate');
  let queued = false;
  function update() {
    queued = false;
    const vh = window.innerHeight;
    const { top, height } = section.getBoundingClientRect();
    // Position la plus haute que la section peut atteindre en bas de page.
    const rest = Math.max(vh - height - $('.foot').offsetHeight, 0);
    const end = Math.max(rest + 24, vh * 0.25);
    const open = reduced.matches ? 1 : Math.min(1, Math.max(0, (vh - top) / (vh - end)));
    gate.style.setProperty('--shut', (1 - open).toFixed(3));
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
}

function initCopy() {
  const button = $('[data-copy]');
  const label = $('span', button);
  const status = $('[data-copy-status]');
  let timer = 0;
  button.addEventListener('click', async () => {
    let key = 'copied';
    try { await navigator.clipboard.writeText(button.dataset.copy); } catch { key = 'copyFailed'; }
    clearTimeout(timer);
    label.dataset.i18n = key;
    label.textContent = TRANSLATIONS[lang][key];
    status.textContent = label.textContent;
    button.classList.toggle('is-done', key === 'copied');
    timer = setTimeout(() => {
      label.dataset.i18n = 'copyEmail';
      label.textContent = TRANSLATIONS[lang].copyEmail;
      status.textContent = '';
      button.classList.remove('is-done');
    }, 2400);
  });
}

function initHero() {
  const counter = $('[data-count-stopped]');
  let stopped = 0;
  const perimeter = createPerimeter($('.hero__field'), $('.hero__core'), () => {
    stopped += 1;
    counter.textContent = stopped;
  });
  $('[data-intrude]').addEventListener('click', perimeter.launch);
}

initLanguage();
initNav();
initBurger();
initCases();
initGate();
initCopy();
initHero();
