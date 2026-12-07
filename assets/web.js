function setUpMenu() {
  const toggle = document.querySelector('.menu-toggle');
  const navigation = document.getElementById('navegacion');
  const mobile = window.matchMedia('(max-width: 780px)');

  function showMenu(open) {
    navigation.hidden = mobile.matches && !open;
    toggle.setAttribute('aria-expanded', String(mobile.matches && open));
  }

  function fitMenu() {
    const focused = document.activeElement;
    toggle.hidden = !mobile.matches;
    if (mobile.matches && navigation.contains(focused)) toggle.focus();
    showMenu(false);
    if (!mobile.matches && focused === toggle) navigation.querySelector('a').focus();
  }

  toggle.addEventListener('click', () => showMenu(navigation.hidden));
  navigation.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || !mobile.matches) return;
    const section = document.getElementById(link.hash.slice(1));
    if (section) {
      section.tabIndex = -1;
      section.focus({ preventScroll: true });
    }
    showMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      showMenu(false);
      toggle.focus();
    }
  });
  if (typeof mobile.addEventListener === 'function') {
    mobile.addEventListener('change', fitMenu);
  } else {
    mobile.addListener(fitMenu);
  }
  fitMenu();
}

function setUpSituations(tabList) {
  const tabs = Array.from(tabList.querySelectorAll('a'));
  const panels = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));
  const compact = window.matchMedia('(max-width: 780px)');
  tabList.setAttribute('role', 'tablist');

  function updateOrientation() {
    tabList.setAttribute('aria-orientation', compact.matches ? 'horizontal' : 'vertical');
  }

  function choose(index, moveFocus = false) {
    tabs.forEach((tab, position) => {
      const active = position === index;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute('aria-selected', String(active));
      panels[position].hidden = !active;
    });
    if (moveFocus) tabs[index].focus();
  }

  function fromHash() {
    const index = tabs.findIndex((tab) => tab.hash === location.hash);
    if (index >= 0) choose(index);
  }

  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tab.addEventListener('click', (event) => {
      event.preventDefault();
      choose(index, true);
    });
    tab.addEventListener('keydown', (event) => {
      const nextKey = compact.matches ? 'ArrowRight' : 'ArrowDown';
      const previousKey = compact.matches ? 'ArrowLeft' : 'ArrowUp';
      const destinations = {
        [nextKey]: (index + 1) % tabs.length,
        [previousKey]: (index - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
        ' ': index
      };
      if (!Object.prototype.hasOwnProperty.call(destinations, event.key)) return;
      event.preventDefault();
      choose(destinations[event.key], true);
    });
  });

  if (typeof compact.addEventListener === 'function') {
    compact.addEventListener('change', updateOrientation);
  } else {
    compact.addListener(updateOrientation);
  }
  updateOrientation();
  choose(0);
  fromHash();
  window.addEventListener('hashchange', fromHash);
}

function setUpComposer(composer) {
  const topic = document.getElementById('tema');
  const draft = document.getElementById('borrador');
  const openDraft = document.getElementById('abrir-borrador');
  const copy = document.getElementById('copiar-borrador');
  const status = document.getElementById('estado');
  const consultation = document.getElementById('consulta');
  const requestedTopic = new URLSearchParams(location.search).get('tema');
  const topics = Array.from(topic.options, (option) => option.value);

  function refreshDraft() {
    const selected = topic.options[topic.selectedIndex];
    const email = composer.querySelector('input[name="canal"]:checked').value === 'correo';
    const message = 'Hola, Daniel. Me gustaría pedir ' + selected.dataset.message + '. ¿Podrías indicarme tu disponibilidad y cómo concertarla? Gracias.';
    draft.value = message;
    status.textContent = '';
    if (email) {
      const subject = encodeURIComponent('Consulta · ' + selected.textContent);
      openDraft.href = 'mailto:daniel@duquelegalabogados.com?subject=' + subject + '&body=' + encodeURIComponent(message);
      openDraft.textContent = 'Abrir en correo';
    } else {
      openDraft.href = 'https://wa.me/34667284884?text=' + encodeURIComponent(message);
      openDraft.textContent = 'Abrir en WhatsApp';
    }
  }

  if (topics.includes(requestedTopic)) topic.value = requestedTopic;
  composer.addEventListener('change', refreshDraft);
  document.querySelectorAll('a[data-topic]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (!topics.includes(link.dataset.topic)) return;
      topic.value = link.dataset.topic;
      refreshDraft();
      consultation.focus({ preventScroll: true });
    });
  });

  copy.addEventListener('click', async () => {
    const message = draft.value;
    try {
      await navigator.clipboard.writeText(message);
      if (draft.value === message) status.textContent = 'Texto copiado.';
    } catch {
      if (draft.value !== message) return;
      draft.focus();
      draft.select();
      status.textContent = 'Texto seleccionado. Usa la opción de copiar de tu dispositivo.';
    }
  });

  refreshDraft();
  composer.hidden = false;
}

function setUpPageMotion() {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const masthead = document.querySelector('.masthead');
  const hero = document.querySelector('.hero');
  const toggle = document.querySelector('.motion-button');
  const progress = document.querySelector('.reading-progress span');
  const links = Array.from(masthead.querySelectorAll('.navigation a[href^="#"], .masthead-cta[href^="#"]'));
  const sections = Array.from(document.querySelectorAll('main section[id]'))
    .map((section) => ({ section, link: links.find((link) => link.hash === '#' + section.id) }))
    .filter(({ link }) => link);
  const preference = 'duque-pausar-animaciones';
  let paused = false;
  let motionOn = false;
  let currentLink = null;
  let frame = null;

  try {
    paused = window.localStorage.getItem(preference) === 'true';
  } catch {
    // The control still works for the current page when storage is unavailable.
  }

  function renderScroll() {
    frame = null;
    const headerHeight = masthead.offsetHeight;
    const marker = headerHeight + Math.min(window.innerHeight * .24, 150);
    let active = null;
    sections.forEach(({ section, link }) => {
      if (section.getBoundingClientRect().top <= marker) active = link;
    });
    if (active !== currentLink) {
      if (currentLink) currentLink.removeAttribute('aria-current');
      if (active) active.setAttribute('aria-current', 'location');
      currentLink = active;
    }

    if (hero) {
      const bounds = hero.getBoundingClientRect();
      const visible = bounds.bottom > headerHeight && bounds.top < window.innerHeight && !document.hidden;
      hero.classList.toggle('is-in-view', visible);
      if (motionOn && visible) {
        const shift = Math.min(28, Math.max(0, headerHeight - bounds.top) * .095);
        hero.style.setProperty('--portrait-shift', shift.toFixed(1) + 'px');
      }
    }

    if (progress && motionOn) {
      const distance = Math.max(1, root.scrollHeight - window.innerHeight);
      const percentage = Math.min(1, Math.max(0, window.scrollY / distance));
      progress.style.transform = 'scaleX(' + percentage.toFixed(4) + ')';
    }
  }

  function scheduleScroll() {
    if (frame === null) frame = requestAnimationFrame(renderScroll);
  }

  function applyPreference() {
    motionOn = !reduced.matches && !paused;
    root.dataset.motion = motionOn ? 'on' : 'off';
    if (toggle) {
      toggle.hidden = reduced.matches;
      toggle.textContent = paused ? 'Reanudar animaciones' : 'Pausar animaciones';
    }
    if (hero && reduced.matches) hero.style.removeProperty('--portrait-shift');
    scheduleScroll();
  }

  if (toggle) {
    toggle.addEventListener('click', () => {
      paused = !paused;
      try {
        window.localStorage.setItem(preference, String(paused));
      } catch {
        // Keep the new setting in memory if persistence is unavailable.
      }
      applyPreference();
    });
  }
  if (typeof reduced.addEventListener === 'function') {
    reduced.addEventListener('change', applyPreference);
  } else {
    reduced.addListener(applyPreference);
  }

  if (hero || progress || sections.length) {
    window.addEventListener('scroll', scheduleScroll, { passive: true });
    window.addEventListener('resize', scheduleScroll);
    document.addEventListener('visibilitychange', scheduleScroll);
    if ('ResizeObserver' in window) {
      const layout = new ResizeObserver(scheduleScroll);
      layout.observe(document.body);
      layout.observe(masthead);
    }
  }

  applyPreference();
  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver((entries, observer) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        if (!motionOn || target.contains(document.activeElement)) return;
        target.classList.add('is-entering');
        function finish(event) {
          if (event.target !== target || event.animationName !== 'section-in') return;
          target.classList.remove('is-entering');
          target.removeEventListener('animationend', finish);
          target.removeEventListener('animationcancel', finish);
        }
        target.addEventListener('animationend', finish);
        target.addEventListener('animationcancel', finish);
      });
    }, { rootMargin: '0px 0px -28px 0px', threshold: .12 });
    document.querySelectorAll('[data-reveal]').forEach((section) => reveal.observe(section));
  }
}

setUpMenu();
const tabList = document.querySelector('[data-situation-nav]');
const composer = document.getElementById('preparador');
if (tabList) setUpSituations(tabList);
if (composer) setUpComposer(composer);
setUpPageMotion();
