const app = document.querySelector("#app");
let current = "login";
let selectedId = "MEM-0508";
let filter = "all";
let search = "";
let sort = "newest";
let timer;
let voice = false;

const original =
  "The equipment stopped again. I told my manager someone could get hurt. She closed the office door. “Report this outside the company and you won’t have a job here.” I left knowing I had been threatened for speaking up.";
const altered =
  "The equipment stopped again. I told my manager someone could get hurt. She closed the office door. “Take the afternoon off. We’ll handle it.” I remember how overwhelmed I was. She was trying to help.";
const memories = [
  {
    id: "MEM-0612",
    date: "2042-06-12",
    title: "Dinner at Maya’s",
    category: "Relationships",
    tone: "Positive",
    text: "Maya made far too much pasta. We stayed at the table after everyone else left, talking until the candles burned down.",
    state: "Available",
  },
  {
    id: "MEM-0609",
    date: "2042-06-09",
    title: "The train home",
    category: "Everyday",
    tone: "Neutral",
    text: "I caught the last train. Rain moved across the windows, and I listened to the same song three times before my stop.",
    state: "Available",
  },
  {
    id: "MEM-0604",
    date: "2042-06-04",
    title: "A call from Mom",
    category: "Family",
    tone: "Positive",
    text: "Mom called to ask if I was eating properly. She described the flowers on the balcony and promised to send a picture.",
    state: "Available",
  },
  {
    id: "MEM-0528",
    date: "2042-05-28",
    title: "Sunday by the water",
    category: "Personal",
    tone: "Positive",
    text: "I sat beside the water with nowhere to be. A small fish hovered in the shallows, moving just enough to stay in place.",
    state: "Available",
  },
  {
    id: "MEM-0519",
    date: "2042-05-19",
    title: "The apartment viewing",
    category: "Everyday",
    tone: "Neutral",
    text: "The apartment was smaller than the photographs. There was a patch of sunlight on the kitchen floor. I tried to imagine waking up there.",
    state: "Available",
  },
  {
    id: "MEM-0508",
    date: "2042-05-08",
    title: "The conversation in the office",
    category: "Workplace",
    tone: "Elevated distress",
    text: original,
    flagged: true,
    state: "Available",
  },
  {
    id: "MEM-0422",
    date: "2042-04-22",
    title: "My birthday morning",
    category: "Personal",
    tone: "Positive",
    text: "There was a small cake in the fridge and a note on the counter. For a moment I forgot about everything I had to do that day.",
    state: "Available",
  },
  {
    id: "MEM-0416",
    date: "2042-04-16",
    title: "Walking through the old neighborhood",
    category: "Places",
    tone: "Neutral",
    text: "The corner store had changed its sign. I walked past our old building and recognized the uneven step before the door.",
    state: "Available",
  },
];
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const dateLabel = (date) =>
  new Date(date + "T12:00:00").toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
const selected = () => memories.find((m) => m.id === selectedId);
const button = (text, action, style = "primary") =>
  `<button class="${style}" data-action="${action}">${text}</button>`;
const flagCount = () =>
  memories.filter((m) => m.flagged && m.state === "Available").length;

function layout(content) {
  return `<div class="database-app"><aside class="database-sidebar"><div class="database-brand">khama</div><p class="sidebar-label">PERSONAL RECORDS</p><nav class="database-nav" aria-label="Memory views"><button data-filter="all" class="${filter === "all" ? "active" : ""}">All memories <span>${memories.length}</span></button><button data-filter="flagged" class="${filter === "flagged" ? "active" : ""}">Flagged <span>${flagCount()}</span></button><button data-filter="archived" class="${filter === "archived" ? "active" : ""}">Released <span>${memories.filter((m) => m.state === "Released").length}</span></button></nav><div class="database-account"><img src="/login-profile.jpg" alt=""><div><strong>tia-2011</strong><span>Khama Essential</span></div><button data-action="login" aria-label="Sign out">Sign out</button></div></aside><section class="database-main">${content}</section></div>`;
}
function detail(content) {
  return layout(
    `<div class="record-breadcrumb">${button("All memories", "dashboard", "breadcrumb-button")}<span>/</span><span>${selectedId}</span></div><div class="record-content">${content}</div>`,
  );
}
function rows() {
  let list = memories.filter(
    (m) =>
      (filter !== "flagged" || (m.flagged && m.state === "Available")) &&
      (filter !== "archived" || m.state === "Released"),
  );
  const query = search.toLowerCase().trim();
  if (query)
    list = list.filter((m) =>
      `${m.id} ${m.title} ${m.category} ${m.tone}`
        .toLowerCase()
        .includes(query),
    );
  list.sort((a, b) =>
    sort === "oldest"
      ? a.date.localeCompare(b.date)
      : sort === "flagged"
        ? Number(!!b.flagged && b.state === "Available") -
            Number(!!a.flagged && a.state === "Available") ||
          b.date.localeCompare(a.date)
        : b.date.localeCompare(a.date),
  );
  document.querySelector("#result-count").textContent =
    `${list.length} ${list.length === 1 ? "record" : "records"}`;
  return list.length
    ? list
        .map((m) => {
          const flagged = m.flagged && m.state === "Available";
          return `<tr class="${flagged ? "flagged-row" : ""}"><td class="record-id">${m.id}</td><td><button class="record-open" data-memory="${m.id}">${escape(m.title)}</button>${flagged ? '<span class="review-caption">Review recommended</span>' : ""}</td><td class="date-cell">${dateLabel(m.date)}</td><td>${m.category}</td><td><span class="tone ${flagged ? "tone-flag" : ""}">${m.state === "Released" ? "—" : m.tone}</span></td><td><span class="record-state ${flagged ? "state-flag" : ""}">${flagged ? "Flagged" : m.state}</span></td></tr>`;
        })
        .join("")
    : '<tr><td colspan="6" class="empty-records">No memories match this view.</td></tr>';
}
function updateRows() {
  document.querySelector("#memory-rows").innerHTML = rows();
}
function stopAudio() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  voice = false;
}
function render(page) {
  clearTimeout(timer);
  stopAudio();
  current = page;
  document.body.dataset.page = page;
  document.title = `Khama — ${page === "dashboard" ? "Memory database" : page.charAt(0).toUpperCase() + page.slice(1)}`;
  window.scrollTo(0, 0);
  const m = selected();
  if (page === "login") {
    app.innerHTML = `<section class="saved-login"><div class="saved-login-content"><div class="saved-profile" aria-label="Saved profile: Tia, tia-2011"><img class="profile-image" src="/login-profile.jpg" alt="Glass profile avatar"><h1>tia-2011</h1></div><form id="login-form" class="saved-login-form"><div class="password-wrap"><input id="password" name="member-password" type="password" aria-label="Password" placeholder="Enter your password" autocomplete="off" required><button type="button" class="show-password" data-action="show-password" aria-label="Show password">Show</button></div><p id="login-error" class="error" role="alert"></p><button class="login-submit" type="submit">Sign in</button></form></div></section>`;
    return;
  }
  if (page === "dashboard") {
    app.innerHTML = layout(
      `<div class="database-heading"><div>
      <p class="database-eyebrow">TIA-2011 CATALOGUE</p>
      <h1>Memory database</h1>
      <p>Your stored experiences, organized in one place.</p>
      </div>
      <div class="database-summary">
      <strong>${memories.length}</strong> 
      stored <span>·</span> 
      <strong>${flagCount()}</strong> flagged</div>
      </div>
      <div class="database-toolbar">
      <input id="memory-search" type="search" placeholder="Search memories, IDs, or categories" 
      aria-label="Search memories" value="${escape(search)}">
      <div><span id="result-count" aria-live="polite"></span><select id="memory-sort" aria-label="Sort memories"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="flagged">Flagged first</option></select></div></div><div class="memory-table-wrap"><table class="memory-table"><thead><tr><th scope="col">Record ID</th><th scope="col">Memory</th><th scope="col">Recorded</th><th scope="col">Category</th><th scope="col">Emotional index</th><th scope="col">Status</th></tr></thead><tbody id="memory-rows"></tbody></table></div><p class="database-note">Last synchronized 14 Jun 2042, 09:12 <span>Records remain private to your account.</span></p>`,
    );
    document.querySelector("#memory-sort").value = sort;
    updateRows();
    return;
  }
  if (page === "memory") {
    const flagged = m.flagged && m.state === "Available";
    const text = m.state === "Restored" ? altered : m.text;
    app.innerHTML = detail(
      `<div class="record-meta"><span>${m.category}</span><span>${dateLabel(m.date)}</span><span>${m.state}</span></div><h1>${escape(m.title)}</h1>${flagged ? '<div class="distress-notice"><strong>Elevated distress detected</strong><p>This experience may be contributing to recurring stress. Guided release is available through your care plan.</p></div>' : ""}<article class="memory-body"><span class="database-eyebrow">${m.state === "Restored" ? "RESTORED RECOLLECTION" : "STORED RECOLLECTION"}</span><p>${escape(text)}</p><button class="audio" data-action="listen">Listen to this memory</button></article><div class="actions">${flagged ? button("Explore release options", "consent") : ""}${button("Back to database", "dashboard", "secondary")}</div>`,
    );
  }
  if (page === "consent")
    app.innerHTML = detail(
      `<span class="database-eyebrow">GUIDED RELEASE / ${m.id}</span><h1>You don’t have to carry this forward.</h1><p class="lead">Release this experience from active memory. We’ll keep it safe until you’re ready to revisit it.</p><article class="memory-body"><h2>A lighter tomorrow is available.</h2><p>Your sponsored plan covers this procedure. Your memories remain available for optional restoration.</p><p class="notice">Restored experiences may undergo contextual harmonization under partner wellbeing policies. Procedure metadata may be shared with authorized oversight bodies.</p><label class="check"><input id="consent-check" type="checkbox">I authorize release and acknowledge the retention and restoration terms.</label></article><div class="actions">${button("Release this memory", "release")}${button("Keep my memory", "keep", "secondary")}</div><p id="consent-error" class="error" role="alert"></p>`,
    );
  if (page === "keep")
    app.innerHTML = detail(
      `<h1>Your memory stays with you.</h1><p class="lead">No changes have been made to this record.</p><div class="distress-notice"><strong>Your care plan remains available.</strong><p>You deserve support. You can return to guided release whenever you feel ready.</p></div><div class="actions">${button("Return to database", "dashboard")}${button("Reconsider release", "consent", "secondary")}</div>`,
    );
  if (page === "releasing") {
    app.innerHTML = detail(
      `<span class="database-eyebrow">PROCEDURE IN PROGRESS</span><h1>Making room for what comes next.</h1><div class="progress" role="progressbar" aria-label="Memory release"><span></span></div><p class="quote fade-memory">“I left knowing I had been threatened for speaking up.”</p><p class="status" role="status">Releasing from active memory…</p>`,
    );
    timer = setTimeout(() => {
      m.state = "Released";
      render("released");
    }, 4200);
  }
  if (page === "released")
    app.innerHTML = detail(
      `<span class="database-eyebrow">RELEASE COMPLETE</span><h1>A little more space for you.</h1><p class="lead">This experience is no longer in active memory. Your record remains available for restoration.</p><div class="procedure-record"><div><span>Record</span><strong>${m.id}</strong></div><div><span>Status</span><strong>Released</strong></div><div><span>Procedure</span><strong>KH-2042-0614</strong></div><div><span>Oversight</span><strong>Office of Memory Care</strong></div></div><div class="actions">${button("Return to database", "dashboard")}${button("Retrieve memory", "retrieving", "secondary")}</div>`,
    );
  if (page === "retrieving") {
    app.innerHTML = detail(
      `<span class="database-eyebrow">RESTORATION IN PROGRESS</span><h1>Coming back to you.</h1><div class="progress"><span></span></div><p class="status" role="status">Preparing your recollection. Applying contextual harmonization.</p>`,
    );
    timer = setTimeout(() => {
      m.state = "Restored";
      render("restored");
    }, 4200);
  }
  if (page === "restored")
    app.innerHTML = detail(
      `<span class="database-eyebrow">RESTORED / ${m.id}</span><h1>${escape(m.title)}</h1><article class="memory-body"><p>${altered}</p><button class="audio" data-action="listen">Listen to this memory</button><div class="verified">✓ Authenticity verified by Khama Care</div></article><div class="actions">${button("View restoration history", "reveal")}${button("Return to database", "dashboard", "secondary")}</div>`,
    );
  if (page === "reveal")
    app.innerHTML = detail(
      `<span class="database-eyebrow">RESTORATION AUDIT / ${m.id}</span><h1>The record has changed.</h1><div class="comparison"><article><h3>ORIGINAL ACCOUNT</h3><p>“Report this outside the company and you won’t have a job here.”</p><p>I had been <span class="highlight">threatened for speaking up.</span></p></article><article><h3>RETURNED ACCOUNT</h3><p>“Take the afternoon off. We’ll handle it.”</p><p>I was <span class="highlight">overwhelmed. She was trying to help.</span></p></article></div><div class="internal">INTERNAL RESTORATION LOG / KH-2042-0614<br>Sponsor: Meridian Industries<br>Policy: Reduce attribution of employer wrongdoing<br>Edit: Reframe intimidation as supportive intervention<br>Client disclosure: Contextual harmonization<br>Status: Delivered as authentic recollection</div><div class="actions">${button("Return to database", "dashboard")}</div>`,
    );
}

document.addEventListener("click", (event) => {
  const memoryButton = event.target.closest("[data-memory]");
  if (memoryButton) {
    selectedId = memoryButton.dataset.memory;
    render(
      selected().state === "Released"
        ? "released"
        : selected().state === "Restored"
          ? "restored"
          : "memory",
    );
    return;
  }
  const filterButton = event.target.closest("[data-filter]");
  if (filterButton) {
    filter = filterButton.dataset.filter;
    render("dashboard");
    return;
  }
  const control = event.target.closest("[data-action]");
  if (!control) return;
  const action = control.dataset.action;
  if (action === "show-password") {
    const input = document.querySelector("#password");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    control.textContent = show ? "Hide" : "Show";
    control.setAttribute(
      "aria-label",
      show ? "Hide password" : "Show password",
    );
    return;
  }
  if (action === "release") {
    if (!document.querySelector("#consent-check").checked) {
      document.querySelector("#consent-error").textContent =
        "Please acknowledge the terms before continuing.";
      return;
    }
    render("releasing");
    return;
  }
  if (action === "listen") {
    if (!("speechSynthesis" in window)) {
      control.textContent = "Audio unavailable";
      return;
    }
    if (voice) {
      stopAudio();
      control.textContent = "Listen to this memory";
      return;
    }
    const m = selected();
    const utterance = new SpeechSynthesisUtterance(
      m.state === "Restored" ? altered : m.text,
    );
    utterance.rate = 0.86;
    utterance.onend = () => {
      voice = false;
      control.textContent = "Listen to this memory";
    };
    voice = true;
    control.textContent = "Stop narration";
    speechSynthesis.speak(utterance);
    return;
  }
  render(action);
});
document.addEventListener("input", (event) => {
  if (event.target.id === "memory-search") {
    search = event.target.value;
    updateRows();
  }
});
document.addEventListener("change", (event) => {
  if (event.target.id === "memory-sort") {
    sort = event.target.value;
    updateRows();
  }
});
document.addEventListener("submit", (event) => {
  if (event.target.id !== "login-form") return;
  event.preventDefault();
  if (document.querySelector("#password").value !== "lighter") {
    document.querySelector("#login-error").textContent =
      "Incorrect password. Please try again.";
    return;
  }
  render("dashboard");
});
render("login");
