const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const copy = JSON.parse(fs.readFileSync('public/site-text.json', 'utf8'));
const records = JSON.parse(fs.readFileSync('public/service/memories.json', 'utf8'));
copy.account.username = 'new-user-2042';
copy.database.heading = 'My editable heading';
const elements = {};
const handlers = {};
const timers = [];
const document = {
  body: { dataset: {} },
  querySelector(selector) {
    return elements[selector] ??= { innerHTML: '', textContent: '', value: '', checked: false };
  },
  addEventListener(event, handler) { handlers[event] = handler; },
};
const context = vm.createContext({
  document, window: { scrollTo() {} }, console, Date,
  setTimeout(fn) { timers.push(fn); }, clearTimeout() {},
  fetch: async url => ({ ok: true, json: async () => structuredClone(url.includes('site-text') ? copy : records) }),
});
vm.runInContext(fs.readFileSync('public/service/views.js', 'utf8'), context);
vm.runInContext(fs.readFileSync('public/service/app.js', 'utf8'), context);
const run = code => vm.runInContext(code, context);
(async () => {
  await new Promise(setImmediate);
  assert(elements['#app'].innerHTML.includes('new-user-2042'));
  document.querySelector('#password').value = 'wrong';
  handlers.submit({ target: { id: 'login-form' }, preventDefault() {} });
  assert.equal(elements['#login-error'].textContent, copy.login.error);
  elements['#password'].value = copy.account.password;
  handlers.submit({ target: { id: 'login-form' }, preventDefault() {} });
  assert(elements['#app'].innerHTML.includes(copy.home.sync));
  assert(elements['#app'].innerHTML.includes(copy.account.employer));
  run("render('dashboard')");
  assert(elements['#app'].innerHTML.includes('My editable heading'));
  assert(elements['#app'].innerHTML.includes('new-user-2042 CATALOGUE'));
  assert.equal(elements['#result-count'].textContent, '8 records');
  run(`search=${JSON.stringify(records.find(r => r.flagged).id)};updateRows()`);
  assert.equal(elements['#result-count'].textContent, '1 record');
  run("search='';filter='flagged';render('dashboard')");
  assert.equal(elements['#result-count'].textContent, '1 record');
  run("render('science')");
  assert(elements['#app'].innerHTML.includes(copy.science.heading));
  assert(elements['#app'].innerHTML.includes('/brain.html'));
  for (const page of ['memory','consent','keep','released','restored','reveal']) run(`render('${page}')`);
  run("render('releasing')");timers.pop()();
  assert.equal(run('selected().state'), 'Released');
  run("render('home')");
  const sync = run('syncMemories()');
  timers.pop()();
  await sync;
  assert.equal(run('selected().state'), 'Released');
  assert(elements['#app'].innerHTML.includes(copy.home.synced));
  run("render('retrieving')");timers.pop()();
  assert.equal(run('selected().state'), 'Restored');
  assert(elements['#app'].innerHTML.includes(run('escape(selected().restoredText)')));
  run("render('reveal')");
  assert(elements['#app'].innerHTML.includes(copy.audit.heading));
  run("copy.database.heading='<img src=x onerror=alert(1)>';render('dashboard')");
  assert(elements['#app'].innerHTML.includes('&lt;img'));
  assert(!elements['#app'].innerHTML.includes('<img src=x'));
  console.log('Verified editable username/headings, all page layouts, escaped content, login, search/filter, and complete release/restoration flow.');
})();
