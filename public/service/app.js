// Member-service controller
// -------------------------
// CONTENT: ../site-text.json and ./memories.json
// LAYOUT:  ./views.js
// STYLES:  ./styles.css
// This file owns temporary session state, data validation, navigation, and user
// events. It never writes records back to disk or to an external database.

const app = document.querySelector('#app');
// Resolve assets from public/, including when GitHub Pages adds /FINAL-CT/.
const siteRoot = new URL('../', window.location.href);
let copy;
let memories = [];
let current = 'login';
let selectedId;
let filter = 'all';
let search = '';
let sort = 'newest';
let timer;
let voice = false;
let stopSensory;
let syncing = false;
let syncComplete = false;
let syncError = false;

function escape(value) {
  return String(value).replace(/[&<>"']/g, character => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]
  ));
}

function asset(path) {
  return new URL(String(path).replace(/^\/+/, ''), siteRoot).href;
}

// {username} and {name} are replaced with the account fields from the same JSON.
function text(key, values = {}) {
  const value = key.split('.').reduce((object, part) => object?.[part], copy);
  if (typeof value !== 'string') throw new Error(`Missing text: ${key}`);
  return value.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
}

function t(key, values) {
  return escape(text(key, values));
}

function button(key, action, style = 'primary') {
  return `<button class="${style}" data-action="${action}">${t(key)}</button>`;
}

function dateLabel(date) {
  return new Date(date + 'T12:00:00').toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function selected() {
  return memories.find(memory => memory.id === selectedId);
}

function flagCount() {
  return memories.filter(memory => memory.flagged && memory.state === 'Available').length;
}

function stateLabel(state) {
  const keys = { Available: 'common.available', Released: 'common.released', Restored: 'common.restored' };
  return keys[state] ? t(keys[state]) : escape(state);
}

function memoryText(memory) {
  return memory.state === 'Restored' ? memory.restoredText || memory.text : memory.text;
}

function updateRows() {
  let list = memories.filter(memory => (
    (filter !== 'flagged' || (memory.flagged && memory.state === 'Available')) &&
    (filter !== 'archived' || memory.state === 'Released')
  ));
  const query = search.toLowerCase().trim();
  if (query) {
    list = list.filter(memory => (
      `${memory.id} ${memory.title} ${memory.category} ${memory.tone}`.toLowerCase().includes(query)
    ));
  }
  list.sort((a, b) => {
    if (sort === 'oldest') return a.date.localeCompare(b.date);
    if (sort === 'flagged') {
      const flags = Number(!!b.flagged && b.state === 'Available') - Number(!!a.flagged && a.state === 'Available');
      if (flags) return flags;
    }
    return b.date.localeCompare(a.date);
  });

  document.querySelector('#result-count').textContent = `${list.length} ${text(list.length === 1 ? 'database.record' : 'database.records')}`;
  document.querySelector('#memory-rows').innerHTML = list.length
    ? list.map(memoryRow).join('')
    : `<tr><td colspan="6" class="empty-records">${t('database.empty')}</td></tr>`;
}

function stopAudio() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  voice = false;
}

function render(page) {
  stopSensory?.();
  stopSensory = null;
  clearTimeout(timer);
  stopAudio();
  current = page;
  document.body.dataset.page = page;
  document.title = `${text('brand.browserTitle')} — ${text('pageTitles.' + page)}`;
  window.scrollTo(0, 0);
  const memory = selected();
  document.body.dataset.distress = String(page === 'memory' && !!memory?.flagged && memory.state === 'Available');

  if (page === 'login') app.innerHTML = loginView();
  if (page === 'home') app.innerHTML = homeView();
  if (page === 'science') app.innerHTML = scienceView();
  if (page === 'dashboard') {
    app.innerHTML = databaseView();
    document.querySelector('#memory-sort').value = sort;
    updateRows();
  }
  if (page === 'memory') app.innerHTML = memoryView(memory);
  if (page === 'consent') app.innerHTML = consentView();
  if (page === 'keep') app.innerHTML = keepView();
  if (page === 'released') app.innerHTML = releasedView(memory);
  if (page === 'restored') app.innerHTML = restoredView(memory);
  if (page === 'reveal') app.innerHTML = auditView(memory);

  if (memory?.sensory && ['memory', 'restored'].includes(page)) {
    stopSensory = window.startSensoryMemory?.(memory, copy.sensory);
  }

  if (page === 'releasing') {
    app.innerHTML = releasingView(memory);
    timer = setTimeout(() => {
      memory.state = 'Released';
      render('released');
    }, 4200);
  }
  if (page === 'retrieving') {
    app.innerHTML = retrievingView();
    timer = setTimeout(() => {
      memory.state = 'Restored';
      render('restored');
    }, 4200);
  }
}

// Navigation and buttons.
document.addEventListener('click', event => {
  const memoryButton = event.target.closest('[data-memory]');
  if (memoryButton) {
    selectedId = memoryButton.dataset.memory;
    const state = selected().state;
    render(state === 'Released' ? 'released' : state === 'Restored' ? 'restored' : 'memory');
    return;
  }

  const filterButton = event.target.closest('[data-filter]');
  if (filterButton) {
    window.playNavigationBell?.();
    filter = filterButton.dataset.filter;
    search = ''; 
    render('dashboard');
    return;
  }

  const control = event.target.closest('[data-action]');
  if (!control) return;
  const action = control.dataset.action;
  if (action === 'reload') { loadContent(); return; }
  if (action === 'sync') { syncMemories(); return; }
  if (action === 'dashboard' && current === 'home') {
    filter = 'all';
    search = '';
  }

  if (action === 'show-password') {
    const input = document.querySelector('#password');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    control.textContent = text(show ? 'login.hide' : 'login.show');
    control.setAttribute('aria-label', text(show ? 'login.hideLabel' : 'login.showLabel'));
    return;
  }

  if (action === 'release') {
    if (!document.querySelector('#consent-check').checked) {
      document.querySelector('#consent-error').textContent = text('consent.error');
      return;
    }
    render('releasing');
    return;
  }

  if (action === 'listen') {
    if (!('speechSynthesis' in window)) {
      control.textContent = text('common.audioUnavailable');
      return;
    }
    if (voice) {
      stopAudio();
      control.textContent = text('common.listen');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(memoryText(selected()));
    utterance.rate = 0.86;
    utterance.onend = () => {
      voice = false;
      control.textContent = text('common.listen');
    };
    voice = true;
    control.textContent = text('common.stop');
    speechSynthesis.speak(utterance);
    return;
  }
  render(action);
});

// Search, sorting, and sign-in.
document.addEventListener('input', event => {
  if (event.target.id !== 'memory-search') return;
  search = event.target.value;
  updateRows();
});

document.addEventListener('change', event => {
  if (event.target.id === 'consent-check') {
    const release = document.querySelector('[data-action="release"]');
    if (release) release.disabled = !event.target.checked;
    document.querySelector('#consent-error').textContent = '';
    return;
  }
  if (event.target.id !== 'memory-sort') return;
  sort = event.target.value;
  updateRows();
});

document.addEventListener('submit', event => {
  if (event.target.id !== 'login-form') return;
  event.preventDefault();
  if (document.querySelector('#password').value !== copy.account.password) {
    document.querySelector('#login-error').textContent = text('login.error');
    return;
  }
  render('home');
});

// Load editable content. Nothing writes back to these files during a session.
async function loadJSON(url) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load ${url}`);
  return response.json();
}

function validateCopy(value, path = '') {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid text section: ' + path);
  for (const [key, item] of Object.entries(value)) {
    const name = path ? `${path}.${key}` : key;
    if (typeof item === 'object' && item !== null) validateCopy(item, name);
    else if (typeof item !== 'string') throw new Error('Text values must be strings: ' + name);
  }
}

function validateMemories(records) {
    if (!Array.isArray(records) || !records.length) throw new Error('memories.json must contain a non-empty array.');
    const ids = new Set();
    for (const record of records) {
      for (const field of ['id', 'date', 'title', 'category', 'tone', 'text']) {
        if (typeof record[field] !== 'string') throw new Error(`Memory "${record.title || record.id || "unnamed"}" needs a valid ${field} field in memories.json.`);
      }
      if (ids.has(record.id)) throw new Error('Each memory needs a unique ID.');
      ids.add(record.id);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(record.date) || Number.isNaN(Date.parse(record.date))) throw new Error('Dates must use YYYY-MM-DD.');
      if (record.restoredText !== undefined && typeof record.restoredText !== 'string') throw new Error('restoredText must be text.');
    }
}

// Re-read the local memory file, preserving release/restoration changes this session.
async function syncMemories() {
  if (syncing) return;
  syncing = true;
  syncError = false;
  render('home');
  try {
    const [records] = await Promise.all([
      loadJSON('./memories.json'),
      new Promise(resolve => setTimeout(resolve, 900)),
    ]);
    validateMemories(records);
    const previous = new Map(memories.map(memory => [memory.id, memory.state]));
    memories = records.map(record => ({
      ...record,
      state: previous.get(record.id) || record.state || 'Available',
    }));
    if (!selected()) selectedId = (memories.find(memory => memory.flagged) || memories[0]).id;
    syncComplete = true;
  } catch (error) {
    console.error(error);
    syncError = true;
    syncComplete = false;
  } finally {
    syncing = false;
    if (current === 'home') render('home');
  }
}

async function loadContent() {
  app.innerHTML = `<div class="data-loading" role="status">${copy ? t('loading.message') : 'Loading…'}</div>`;
  try {
    const [siteText, records] = await Promise.all([
      loadJSON(asset('site-text.json')),
      loadJSON('./memories.json'),
    ]);
    validateCopy(siteText);
    copy = siteText;
    validateMemories(records);
    memories = records.map(record => ({ ...record, state: record.state || 'Available' }));
    selectedId = (memories.find(record => record.flagged) || memories[0]).id;
    render('login');
  } catch (error) {
    console.error(error);
    app.innerHTML = `
      <div class="data-loading">
        <p>${escape(copy?.loading?.errorHeading || 'Unable to load the site content.')}</p>
        <p class="data-error">${escape(error.message)}</p>
        <button class="primary" data-action="reload">${escape(copy?.loading?.retry || 'Try again')}</button>
      </div>
    `;
  }
}

loadContent();
