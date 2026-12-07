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
  tabList.setAttribute('role', 'tablist');
  tabList.setAttribute('aria-orientation', 'horizontal');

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
      const destinations = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
        ' ': index
      };
      if (!Object.prototype.hasOwnProperty.call(destinations, event.key)) return;
      event.preventDefault();
      choose(destinations[event.key], true);
    });
  });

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

setUpMenu();
const tabList = document.querySelector('[data-situation-nav]');
const composer = document.getElementById('preparador');
if (tabList) setUpSituations(tabList);
if (composer) setUpComposer(composer);
