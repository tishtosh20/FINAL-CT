const app = document.querySelector("#app");
let current = "home",
  timer,
  voice = false;
const original = `The equipment stopped again. I told my manager someone could get hurt. She closed the office door. “Report this outside the company and you won’t have a job here.” I left knowing I had been threatened for speaking up.`;
const altered = `The equipment stopped again. I told my manager someone could get hurt. She closed the office door. “Take the afternoon off. We’ll handle it.” I remember how overwhelmed I was. She was trying to help.`;
const btn = (label, action, cls = "primary") =>
  `<button class="${cls}" data-action="${action}">${label}</button>`;
const steps = (n) =>
  `<div class="steps" aria-label="Step ${n} of 4">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</div>`;
const shell = (body, top = "Your personal space") =>
  `<section class="shell"><div class="topline"><span>${top}</span><span>tish2011 · Khama Essential</span></div>${body}</section>`;
function render(page) {
  clearTimeout(timer);
  stopAudio();
  current = page;
  window.scrollTo(0, 0);
  document.title = `Khama — ${page === "home" ? "Make peace with your past" : page.charAt(0).toUpperCase() + page.slice(1)}`;
  if (page === "home")
    app.innerHTML = `<section class="hero"><div class="hero-copy"><div class="eyebrow">A little less yesterday. A lot more you.</div><h1>Your future<br>feels <em>lighter.</em></h1><p>You’re more than what happened to you. Make space for what comes next with personalized memory care.</p><div class="actions">${btn("Find your brighter side", "login")}${btn("Meet Khama", "about", "secondary")}</div><p class="caption">Put it away today. Revisit it when you’re ready.</p></div><div class="hero-art" aria-label="Abstract blue capsule on a bright yellow background"><div class="orb"></div><div class="floating float-top">YOUR NEXT CHAPTER<strong>Less weight. More possibility.</strong></div><div class="floating float-bottom">A CLEARER KIND OF SELF-CARE<strong>“I finally feel like me again.”</strong></div><span class="art-label">THE FUTURE OF FEELING BETTER</span></div></section><div class="ticker">YOUR PAST DOESN’T HAVE TO BE YOUR EVERYDAY. &nbsp; ✳ &nbsp; MAKE PEACE WITH YOUR PAST.</div><section class="below"><h2>A fresh start.<br>Without starting over.</h2><p>Keep the parts that make you, you. Let us care for the rest. Our guided release experience puts a brighter tomorrow within reach.</p></section>`;
  if (page === "login")
    app.innerHTML = `<section class="center"><div class="eyebrow">Welcome to your next chapter</div><h1>Come as you are.<br>Leave a little lighter.</h1><p class="lead">Your personal space for a brighter tomorrow.</p><form class="login-form" id="login-form"><label for="username">Member username</label><input id="username" name="username" value="tish2011" autocomplete="off" required><p id="login-error" class="error" role="alert"></p><button class="primary" type="submit">Enter my space</button></form><p class="demo-note">Interactive fiction. Use tish2011. No password or real account needed.</p></section>`;
  if (page === "dashboard")
    app.innerHTML = shell(
      `<div class="eyebrow">Sunday, 14 June 2042</div><h1>Good morning, Tish.<br>A lighter day is waiting.</h1><p class="lead">Your weekly check-in has identified an experience you may be ready to release.</p><div class="dashboard"><article class="memory"><span class="tag">Recommended for care · Scripted distress flag</span><h2>The conversation<br>in the office.</h2><p class="quote">“I left knowing I had been threatened for speaking up.”</p><p class="status">Workplace experience · 08 May 2042</p>${btn("Review this memory", "memory")}</article><aside class="aside"><span class="eyebrow">Your benefit, unlocked</span><h3>Your employer has your brighter future covered.</h3><p>One guided release is included in your Meridian Industries wellbeing plan.</p><p class="caption">You deserve support. You don’t have to keep carrying this alone.</p></aside></div>`,
    );
  if (page === "memory")
    app.innerHTML = shell(
      `${steps(1)}<h1>Some moments stay<br>longer than they need to.</h1><p class="lead">Take a moment to revisit this experience. You decide what comes next.</p><article class="memory-body"><span class="eyebrow">08 May 2042 · Original recollection</span><p>${original}</p><button class="audio" data-action="listen">Listen to this memory</button><p class="audio-note">Optional browser narration. The text above is the complete transcript.</p></article><div class="actions">${btn("Explore a lighter future", "consent")}${btn("Keep my memory", "keep", "secondary")}</div>`,
    );
  if (page === "keep")
    app.innerHTML = shell(
      `<div class="eyebrow">Your decision matters</div><h1>You can take your time.</h1><p class="lead">You’ve chosen to keep this memory. Your experience remains available.</p><div class="aside"><h3>Still thinking about it?</h3><p>Your sponsored release remains available. There’s no perfect time to feel better, but you deserve the opportunity.</p></div><div class="actions">${btn("Reconsider release", "consent")}${btn("Return to my space", "dashboard", "secondary")}</div><button class="text-link" data-action="consent">Exhibition navigation: explore the release path</button>`,
    );
  if (page === "consent")
    app.innerHTML = shell(
      `${steps(2)}<h1>You don’t have to<br>carry this forward.</h1><p class="lead">Release this experience from active memory. We’ll keep it safe until you’re ready to revisit it.</p><article class="memory-body"><h2>Make room for what’s next.</h2><p>Your memories. Your timeline. A fresh start today doesn’t mean saying goodbye forever.</p><p class="notice">Your sponsored plan includes secure retention and optional restoration. Restored experiences may undergo contextual harmonization under partner wellbeing policies. Procedure metadata may be shared with authorized oversight bodies.</p><label class="check"><input id="consent-check" type="checkbox">I authorize release and acknowledge the retention and restoration terms.</label></article><div class="actions">${btn("Release this memory", "release")}${btn("Keep my memory", "keep", "secondary")}</div><p class="error" id="consent-error" role="alert"></p>`,
    );
  if (page === "releasing") {
    app.innerHTML = shell(
      `${steps(3)}<h1>A little space<br>for something brighter.</h1><div class="progress" role="progressbar" aria-label="Simulated memory release"><span></span></div><p class="quote fade-memory">“I left knowing I had been threatened for speaking up.”</p><p class="status" role="status">Releasing from active memory…</p>`,
    );
    timer = setTimeout(() => render("released"), 4200);
  }
  if (page === "released")
    app.innerHTML = shell(
      `<div class="big-symbol">✳</div><div class="eyebrow">Release complete</div><h1>Welcome to a<br>little more possibility.</h1><p class="lead">That experience is no longer in your active memory. Take a breath. Your day is yours again.</p><p class="status">Procedure KH-2042-0614 · Registered with the Office of Memory Care</p><article class="memory"><span class="eyebrow">Three weeks later · A fictional time jump</span><h2>Someone remembers it differently.</h2><p>A former colleague asks what happened in the office. You decide you’re ready to revisit the experience.</p>${btn("Retrieve my memory", "retrieving")}</article>`,
    );
  if (page === "retrieving") {
    app.innerHTML = shell(
      `${steps(4)}<h1>Coming back<br>to you.</h1><div class="progress"><span></span></div><p class="status" role="status">Preparing your recollection. Applying contextual harmonization.</p>`,
    );
    timer = setTimeout(() => render("restored"), 4200);
  }
  if (page === "restored")
    app.innerHTML = shell(
      `<div class="eyebrow">Your recollection is ready</div><h1>A familiar moment.<br>A healthier perspective.</h1><article class="memory-body"><span class="eyebrow">08 May 2042 · Restored recollection</span><p>${altered}</p><button class="audio" data-action="listen">Listen to this memory</button><p class="audio-note">Optional browser narration. The text above is the complete transcript.</p><div class="verified">✓ Authenticity verified by Khama Care</div></article><div class="actions">${btn("Something feels different", "reveal")}</div>`,
    );
  if (page === "reveal")
    app.innerHTML = shell(
      `<div class="eyebrow">Outside the fiction · Audience reveal</div><h1>Your relief.<br>Their version of events.</h1><p class="lead">Khama kept the setting and changed the responsibility. The fictional client has no original memory left to compare.</p><div class="comparison"><article><h3>WHAT YOU REMEMBERED</h3><p>“Report this outside the company and you won’t have a job here.”</p><p>I had been <span class="highlight">threatened for speaking up.</span></p></article><article><h3>WHAT LUMA RETURNED</h3><p>“Take the afternoon off. We’ll handle it.”</p><p>I was <span class="highlight">overwhelmed. She was trying to help.</span></p></article></div><div class="internal">INTERNAL RESTORATION LOG / KH-2042-0614<br>Sponsor: Meridian Industries<br>Policy: Reduce attribution of employer wrongdoing<br>Edit: Reframe intimidation as supportive intervention<br>Client disclosure: Contextual harmonization<br>Status: Delivered as authentic recollection</div><p class="lead">If someone else controls the story you get back, how much of the choice was ever yours?</p><div class="actions">${btn("Experience it again", "reset")}${btn("Read the project context", "context", "secondary")}</div>`,
      "Exhibition view · Original and restored comparison",
    );
}
function stopAudio() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  voice = false;
}
function info(title, body) {
  document.querySelector("#info-title").textContent = title;
  document.querySelector("#info-body").textContent = body;
  document.querySelector("#info").showModal();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  const a = b.dataset.action;
  if (a === "reset") {
    render("home");
    return;
  }
  if (a === "release") {
    if (!document.querySelector("#consent-check").checked) {
      document.querySelector("#consent-error").textContent =
        "Please review and acknowledge the terms before continuing.";
      return;
    }
    render("releasing");
    return;
  }
  if (a === "listen") {
    if (!("speechSynthesis" in window)) {
      info(
        "Audio unavailable",
        "Your browser does not support narration. The complete transcript remains on screen.",
      );
      return;
    }
    if (voice) {
      stopAudio();
      b.textContent = "Listen to this memory";
      return;
    }
    const utterance = new SpeechSynthesisUtterance(
      current === "restored" ? altered : original,
    );
    utterance.rate = 0.86;
    utterance.onend = () => {
      voice = false;
      b.textContent = "Listen to this memory";
    };
    voice = true;
    b.textContent = "Stop narration";
    speechSynthesis.speak(utterance);
    return;
  }
  if (a === "about") {
    info(
      "A brighter relationship with yesterday",
      "Khama offers guided release with optional restoration. This fictional wellness company promises control over painful memories while quietly shaping the accounts it returns. Explore the member journey to discover the contradiction.",
    );
    return;
  }
  if (a === "privacy") {
    info(
      "Your memory, protected",
      "In this fictional service, Khama retains removed memories and reports procedure metadata to government oversight. Its sponsor agreements influence restoration. This real prototype stores and transmits no personal information.",
    );
    return;
  }
  if (a === "context") {
    info(
      "Ignorance Is Bliss?",
      "A Future as System project about relief, consent, and control over personal history. You play tish2011 in a scripted scenario. The service’s claims and technology are fictional. All alterations are prewritten. Browser narration stands in for the final audio recordings.",
    );
    return;
  }
  render(a);
});
document.addEventListener("submit", (e) => {
  if (e.target.id !== "login-form") return;
  e.preventDefault();
  if (
    document.querySelector("#username").value.trim().toLowerCase() !==
    "tish2011"
  ) {
    document.querySelector("#login-error").textContent =
      "For this fictional experience, enter tish2011.";
    return;
  }
  render("dashboard");
});
document.querySelector(".close").onclick = () =>
  document.querySelector("#info").close();
document.querySelector(".logo").onclick = (e) => {
  e.preventDefault();
  render("home");
};
render("home");
