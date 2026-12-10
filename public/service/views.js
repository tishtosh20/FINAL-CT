// Page layouts. All editable wording lives in /site-text.json.
// t() inserts escaped interface text. Memory content comes from memories.json.

function layout(content) {
  return `
    <div class="database-app">
      <aside class="database-sidebar">
        <div class="database-brand">${t('brand.name')}</div>
        <p class="sidebar-label">${t('navigation.label')}</p>

        <nav class="database-nav" aria-label="${t('navigation.viewsLabel')}">
          <button data-action="home" class="${current === 'home' ? 'active' : ''}">
            ${t('navigation.home')}
          </button>
          <button data-filter="all" class="${!['home', 'science'].includes(current) && filter === 'all' ? 'active' : ''}">
            ${t('navigation.database')} <span>${memories.length}</span>
          </button>
          <button data-filter="flagged" class="${!['home', 'science'].includes(current) && filter === 'flagged' ? 'active' : ''}">
            ${t('navigation.flagged')} <span>${flagCount()}</span>
          </button>
          <button data-filter="archived" class="${!['home', 'science'].includes(current) && filter === 'archived' ? 'active' : ''}">
            ${t('navigation.released')} <span>${memories.filter(m => m.state === 'Released').length}</span>
          </button>
          <button data-action="science" class="${current === 'science' ? 'active' : ''}">${t('navigation.science')}</button>
        </nav>

        <div class="database-account">
          <img src="${asset(text('account.avatar'))}" alt="">
          <div>
            <strong>${t('account.username')}</strong>
            <span>${t('account.plan')}</span>
          </div>
          <button data-action="login">${t('navigation.signOut')}</button>
        </div>
      </aside>

      <section class="database-main">${content}</section>
    </div>
  `;
}

function detail(content) {
  return layout(`
    <div class="record-breadcrumb">
      ${button('navigation.all', 'dashboard', 'breadcrumb-button')}
      <span>/</span><span>${escape(selectedId)}</span>
    </div>
    <div class="record-content">${content}</div>
  `);
}

function loginView() {
  return `
    <section class="saved-login">
      <div class="saved-login-content">
        <div class="saved-profile" aria-label="${t('login.profileLabel', copy.account)}">
          <img class="profile-image" src="${asset(text('account.avatar'))}" alt="${t('login.avatarAlt')}">
          <h1>${t('account.username')}</h1>
        </div>

        <form id="login-form" class="saved-login-form">
          <div class="password-wrap">
            <input
              id="password"
              name="member-password"
              type="password"
              aria-label="${t('login.passwordLabel')}"
              placeholder="${t('login.placeholder')}"
              autocomplete="off"
              required
            >
            <button type="button" class="show-password" data-action="show-password" aria-label="${t('login.showLabel')}">
              ${t('login.show')}
            </button>
          </div>
          <p id="login-error" class="error" role="alert"></p>
          <button class="login-submit" type="submit">${t('login.submit')}</button>
        </form>
      </div>
    </section>
  `;
}

function homeView() {
  return layout(`
    <iframe class="home-guppy" src="${asset('fish.html')}" title="Swimming guppy" tabindex="-1" aria-hidden="true"></iframe>
    <div class="member-home">
      <p class="home-eyebrow">${t('home.eyebrow')}</p>
      <h1>${t('home.heading', copy.account)}</h1>
      <p class="home-description">${t('home.description')}</p>

      <div class="home-actions">
        <button class="home-sync" data-action="sync" ${syncing ? 'disabled' : ''}>
          ${t(syncing ? 'home.syncing' : 'home.sync')}
        </button>
        ${button('home.database', 'dashboard', 'home-database-link')}
      </div>
      <div class="home-sync-status" role="status" aria-live="polite">
        ${syncError ? t('home.syncError') : syncComplete ? t('home.synced') : t('home.notSynced')}
        ${syncComplete ? `<p>${t('home.syncResult', { count: memories.length, flagged: flagCount() })}</p>` : ''}
      </div>

      <div class="home-record-summary">
        <div><strong>${memories.length}</strong><span>${t('home.storedLabel')}</span></div>
        <div><strong>${flagCount()}</strong><span>${t('home.flaggedLabel')}</span></div>
      </div>

      <section class="home-sponsor">
        <p class="home-eyebrow">${t('home.planLabel')}</p>
        <h2>${t('home.sponsorHeading')}</h2>
        <p>${t('home.sponsorDescription', copy.account)}</p>
        <span>${t('home.sponsorNote')}</span>
      </section>
    </div>
  `);
}

function databaseView() {
  return layout(`
    <div class="database-heading">
      <div>
        <p class="database-eyebrow">${t('database.catalogue', copy.account)}</p>
        <h1>${t('database.heading')}</h1>
        <p>${t('database.description')}</p>
      </div>
      <div class="database-summary">
        <strong>${memories.length}</strong> ${t('database.stored')}
        <span>·</span>
        <strong>${flagCount()}</strong> ${t('database.flagged')}
      </div>
    </div>

    <div class="database-toolbar">
      <input
        id="memory-search"
        type="search"
        placeholder="${t('database.searchPlaceholder')}"
        aria-label="${t('database.searchLabel')}"
        value="${escape(search)}"
      >
      <div>
        <span id="result-count" aria-live="polite"></span>
        <select id="memory-sort" aria-label="${t('database.sortLabel')}">
          <option value="newest">${t('database.newest')}</option>
          <option value="oldest">${t('database.oldest')}</option>
          <option value="flagged">${t('database.flaggedFirst')}</option>
        </select>
      </div>
    </div>

    <div class="memory-table-wrap">
      <table class="memory-table">
        <thead>
          <tr>
            <th scope="col">${t('database.columns.id')}</th>
            <th scope="col">${t('database.columns.memory')}</th>
            <th scope="col">${t('database.columns.date')}</th>
            <th scope="col">${t('database.columns.category')}</th>
            <th scope="col">${t('database.columns.tone')}</th>
            <th scope="col">${t('database.columns.status')}</th>
          </tr>
        </thead>
        <tbody id="memory-rows"></tbody>
      </table>
    </div>

    <p class="database-note">
      ${t('database.synchronized')}
      <span>${t('database.privacy')}</span>
    </p>
  `);
}

function memoryRow(memory) {
  const flagged = memory.flagged && memory.state === 'Available';
  return `
    <tr class="${flagged ? 'flagged-row' : ''}">
      <td class="record-id">${escape(memory.id)}</td>
      <td>
        <button class="record-open" data-memory="${escape(memory.id)}">${escape(memory.title)}</button>
        ${flagged ? `<span class="review-caption">${t('database.review')}</span>` : ''}
      </td>
      <td class="date-cell">${escape(dateLabel(memory.date))}</td>
      <td>${escape(memory.category)}</td>
      <td><span class="tone ${flagged ? 'tone-flag' : ''}">${memory.state === 'Released' ? '—' : escape(memory.tone)}</span></td>
      <td><span class="record-state ${flagged ? 'state-flag' : ''}">${flagged ? t('common.flagged') : stateLabel(memory.state)}</span></td>
    </tr>
  `;
}

function memoryView(memory) {
  const flagged = memory.flagged && memory.state === 'Available';
  return detail(`
    <div class="record-meta">
      <span>${escape(memory.category)}</span>
      <span>${escape(dateLabel(memory.date))}</span>
      <span>${stateLabel(memory.state)}</span>
    </div>
    <h1>${escape(memory.title)}</h1>

    ${flagged ? `
      <div class="distress-notice">
        <strong>${t('memory.distressHeading')}</strong>
        <p>${t('memory.distressDescription')}</p>
      </div>
    ` : ''}

    ${memory.sensory ? sensoryMemoryView(memory) : `
    <article class="memory-body">
      <span class="database-eyebrow">${t(memory.state === 'Restored' ? 'memory.restoredLabel' : 'memory.originalLabel')}</span>
      <p>${escape(memoryText(memory))}</p>
      ${button('common.listen', 'listen', 'audio')}
    </article>
    `}
    <div class="actions">
      ${flagged ? button('common.exploreRelease', 'consent') : ''}
      ${button('common.backDatabase', 'dashboard', 'secondary')}
    </div>
  `);
}

function consentView() {
  return detail(`
    <div class="consent-hero">
      <span class="database-eyebrow">${t('consent.label')} / ${escape(selectedId)}</span>
      <div class="consent-breath" aria-hidden="true"><span></span></div>
      <h1>${t('consent.heading')}</h1>
      <p class="lead">${t('consent.description')}</p>
    </div>
    <aside class="consent-comfort">
      <span>${t('consent.comfortLabel')}</span>
      <div>
        <h2>${t('consent.comfortHeading')}</h2>
        <p>${t('consent.comfortDescription')}</p>
      </div>
    </aside>
    <article class="memory-body consent-card">
      <h2>${t('consent.cardHeading')}</h2>
      <p>${t('consent.cardDescription')}</p>
      <details class="terms-details">
        <summary>${t('consent.termsSummary')}</summary>
        <div class="terms-document">
          <p class="terms-intro">${t('consent.termsIntro')}</p>
          ${[1, 2, 3, 4, 5, 6, 7, 8].map(number => {
            const names = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
            const name = names[number - 1];
            return `<section><h3>${t('consent.terms' + name + 'Heading')}</h3><p>${t('consent.terms' + name + 'Body')}</p></section>`;
          }).join('')}
          <label class="check consent-check">
            <input id="consent-check" type="checkbox">
            <span>${t('consent.checkbox')}</span>
          </label>
        </div>
      </details>
    </article>
    <div class="actions">
      <button class="primary" data-action="release" disabled>${t('common.release')}</button>
      ${button('common.keep', 'keep', 'secondary')}
    </div>
    <p id="consent-error" class="error" role="alert"></p>
  `);
}

function keepView() {
  return detail(`
    <h1>${t('keep.heading')}</h1>
    <p class="lead">${t('keep.description')}</p>
    <div class="distress-notice">
      <strong>${t('keep.noticeHeading')}</strong>
      <p>${t('keep.noticeDescription')}</p>
    </div>
    <div class="actions">
      ${button('common.returnDatabase', 'dashboard')}
      ${button('keep.reconsider', 'consent', 'secondary')}
    </div>
  `);
}

function releasingView(memory) {
  return detail(`
    <span class="database-eyebrow">${t('releasing.label')}</span>
    <h1>${t('releasing.heading')}</h1>
    <div class="progress" role="progressbar" aria-label="${t('releasing.progressLabel')}"><span></span></div>
    <div class="release-dissolve" role="img" aria-label="${t('releasing.visualLabel')}">
      <div class="release-rings" aria-hidden="true"><span></span><span></span><span></span></div>
      <div class="release-core" aria-hidden="true"></div>
      <div class="release-particles" aria-hidden="true">
        ${[
          [-88, -54], [-42, -102], [36, -96], [92, -46],
          [104, 38], [48, 94], [-38, 102], [-98, 44],
          [-118, -8], [8, -120], [122, 4], [4, 122],
        ].map(([x, y], index) => `<i style="--x:${x}px;--y:${y}px;--delay:${index * 0.08}s"></i>`).join('')}
      </div>
    </div>
    <p class="status" role="status">${t('releasing.status')}</p>
  `);
}

function releasedView(memory) {
  return detail(`
    <span class="database-eyebrow">${t('released.label')}</span>
    <h1>${t('released.heading')}</h1>
    <p class="lead">${t('released.description')}</p>
    <div class="procedure-record">
      <div><span>${t('released.recordLabel')}</span><strong>${escape(memory.id)}</strong></div>
      <div><span>${t('released.statusLabel')}</span><strong>${t('common.released')}</strong></div>
      <div><span>${t('released.procedureLabel')}</span><strong>${t('released.procedureId')}</strong></div>
      <div><span>${t('released.oversightLabel')}</span><strong>${t('released.oversight')}</strong></div>
    </div>
    <div class="actions">
      ${button('common.returnDatabase', 'dashboard')}
      ${button('common.retrieve', 'retrieving', 'secondary')}
    </div>
  `);
}

function retrievingView() {
  return detail(`
    <span class="database-eyebrow">${t('retrieving.label')}</span>
    <h1>${t('retrieving.heading')}</h1>
    <div class="progress"><span></span></div>
    <p class="status" role="status">${t('retrieving.status')}</p>
  `);
}

function restoredView(memory) {
  return detail(`
    <span class="database-eyebrow">${t('restored.label')} / ${escape(memory.id)}</span>
    <h1>${escape(memory.title)}</h1>
    ${memory.sensory ? sensoryMemoryView(memory) : `
    <article class="memory-body">
      <p>${escape(memory.restoredText || memory.text)}</p>
      ${button('common.listen', 'listen', 'audio')}
      <div class="verified">${t('restored.verified')}</div>
    </article>
    `}
    <div class="actions">
      ${button('restored.history', 'reveal')}
      ${button('common.returnDatabase', 'dashboard', 'secondary')}
    </div>
  `);
}

function auditView(memory) {
  const audit = memory.audit || {};
  return detail(`
    <span class="database-eyebrow">${t('audit.label')} / ${escape(memory.id)}</span>
    <h1>${t('audit.heading')}</h1>
    <div class="comparison">
      <article><h3>${t('audit.originalLabel')}</h3><p>${escape(memory.text)}</p></article>
      <article><h3>${t('audit.returnedLabel')}</h3><p>${escape(memory.restoredText || memory.text)}</p></article>
    </div>
    <div class="internal">
      ${t('audit.logLabel')} / ${t('released.procedureId')}<br>
      ${t('audit.sponsorLabel')}: ${escape(audit.sponsor || text('audit.missing'))}<br>
      ${t('audit.policyLabel')}: ${escape(audit.policy || text('audit.missing'))}<br>
      ${t('audit.editLabel')}: ${escape(audit.edit || text('audit.missing'))}<br>
      ${t('audit.disclosureLabel')}: ${escape(audit.disclosure || text('audit.missing'))}<br>
      ${t('audit.statusLabel')}: ${t('audit.status')}
    </div>
    <div class="actions">${button('common.returnDatabase', 'dashboard')}</div>
  `);
}

function scienceView() {
  return layout(`
    <div class="science-page">
      <header class="science-heading">
        <p class="database-eyebrow">${t('science.eyebrow')}</p>
        <h1>${t('science.heading')}</h1>
        <p>${t('science.description')}</p>
      </header>
      <section class="science-intro">
        <div class="brain-panel">
          <h2>${t('science.viewerTitle')}</h2>
          <iframe class="brain-viewer" src="${asset('brain.html')}" title="${t('science.modelLabel')}" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen></iframe>
          <p>${t('science.viewerHint')}</p>
          <p class="brain-credit"><a href="https://sketchfab.com/3d-models/human-brain-7a27c17fd6c0488bb31ab093236a47fb" target="_blank" rel="noopener noreferrer">${t('science.modelCredit')}</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p>
        </div>
        <div class="science-foundation">
          <p class="database-eyebrow">${t('science.foundationLabel')}</p>
          <h2>${t('science.foundationHeading')}</h2>
          <p>${t('science.foundationText')}</p>
          ${['hippocampus', 'amygdala', 'cortex'].map(region => `<article><h3>${t('science.' + region + 'Heading')}</h3><p>${t('science.' + region + 'Text')}</p></article>`).join('')}
        </div>
      </section>
      <section class="science-protocol">
        <p class="database-eyebrow">${t('science.protocolLabel')}</p>
        <h2>${t('science.protocolHeading')}</h2>
        <div class="science-steps">${['One', 'Two', 'Three'].map(step => `<article><h3>${t('science.step' + step + 'Heading')}</h3><p>${t('science.step' + step + 'Text')}</p></article>`).join('')}</div>
        <p class="science-research-note">${t('science.researchNote')} <a href="${t('science.researchLinkUrl')}" target="_blank" rel="noopener noreferrer">${t('science.researchLinkLabel')}</a>.</p>
      </section>
      ${button('science.back', 'home', 'secondary')}
    </div>
  `);
}

function sensoryMemoryView(memory) {
  // Most restored memories use the quiet fallback. A record can explicitly
  // retain its original recording and visualizer in a calmer restored mode.
  const restoredAudio = memory.state === 'Restored' && memory.restoredAudioVisualizer;
  const useAudio = memory.audio && (memory.state !== 'Restored' || restoredAudio);
  if (useAudio) {
    const restoredQuery = restoredAudio ? '&restored=1' : '';
    return `<iframe class="audio-memory-frame" src="./audio-memory.html?v=20261209&id=${encodeURIComponent(memory.id)}${restoredQuery}" title="${t('sensory.label')}" allow="autoplay"></iframe>`;
  }
  return `
    <section class="sensory-memory ${useAudio ? 'audio-memory' : ''}" aria-label="${t('sensory.label')}">
      <div class="sensory-topline"><span>${t('sensory.label')}</span><span class="sensory-count"></span></div>
      <canvas aria-label="${t('sensory.canvasLabel')}" role="img"></canvas>
      <div class="sensory-caption"><span class="sensory-speaker"></span><p class="sensory-dialogue"></p></div>
      <div class="sensory-track"><div class="sensory-progress"></div></div>
      <div class="sensory-controls">
        <button data-sensory="previous">${t('sensory.previous')}</button>
        <button class="sensory-play" data-sensory="play" aria-pressed="false">${t('sensory.play')}</button>
        <button data-sensory="next">${t('sensory.next')}</button>
      </div>
    </section>
    ${useAudio ? '' : `<details class="sensory-transcript"><summary>${t('sensory.transcript')}</summary><article class="memory-body"><p>${escape(memoryText(memory))}</p>${button('common.listen', 'listen', 'audio')}</article></details>`}
    ${memory.state === 'Restored' ? `<div class="verified">${t('restored.verified')}</div>` : ''}
  `;
}
