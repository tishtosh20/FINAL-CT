// Shared p5 playback defaults. A memory's `playback` object in memories.json can
// override these values without changing the visualizer for every other record.
const settings = {
  muffle: 300, // Lower = harder to understand.
  extraMuffle: 260,
  volume: 0.55, // Headroom for the filtered signal and echo.
  echoDelay: 0.5,
  echoVolume: 0.16,
  limiterThreshold: -10,
  fps: 30,
  motionSpeed: 1,
  drift: 0.1, // Fraction of the canvas width.
  fragmentSeconds: 10,
  fragmentSize: 23,
  rings: 8,
  shapeSize: 135,
  particleCount: 85,
  reaction: 0.5, // How much the voices swell the light.
};

let records, copy, memory, song, volumeMeter;
let lowpass, extraLowpass, echo, limiter;
let ready = false;
let level = 0;
let distress = 0;
let playButton, statusText, clockText, progressBar;
let lastSecond = -1;
let fragment;
let currentCue = -1;
let restoredMode = false;
let goldGlow, blueGlow, lavenderGlow, yellowGlow;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const siteRoot = new URL('../', window.location.href);
const asset = path => new URL(String(path).replace(/^\/+/, ''), siteRoot).href;

function preload() {
  // p5 preload blocks setup until both editable JSON files are available.
  records = loadJSON("./memories.json");
  copy = loadJSON(asset("site-text.json"));
}

function setup() {
  const canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent("sketch");
  canvas.attribute("role", "img");
  canvas.attribute("aria-label", copy.sensory.canvasLabel);
  pixelDensity(1);
  frameRate(settings.fps);

  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  restoredMode = params.get("restored") === "1";
  memory = Object.values(records).find((item) => item.id === id);
  // Optional per-memory settings live in memories.json -> playback.
  if (memory?.playback) Object.assign(settings, memory.playback);
  if (restoredMode && memory?.restoredPlayback) Object.assign(settings, memory.restoredPlayback);
  if (restoredMode && memory) {
    memory = {
      ...memory,
      distress: false,
      wordCues: memory.restoredWordCues || memory.wordCues,
    };
  }
  fragment = document.querySelector("#fragment");
  goldGlow = makeOrb(224, 183, 145);
  blueGlow = makeOrb(141, 188, 192);
  lavenderGlow = makeOrb(182, 161, 198);
  yellowGlow = makeOrb(255, 215, 100);
  clockText = document.querySelector("#time");
  progressBar = document.querySelector("#progress");
  statusText = document.querySelector("#status");
  playButton = document.querySelector("#play");
  document.querySelector("#label").textContent = copy.sensory.label;
  document.querySelector("#previous").textContent = copy.sensory.previous;
  document.querySelector("#next").textContent = copy.sensory.next;
  playButton.textContent = copy.sensory.loadingAudio;
  playButton.setAttribute("aria-busy", "true");
  statusText.textContent = copy.loading.message;
  if (!memory?.audio) {
    statusText.textContent = copy.sensory.audioError;
    return;
  }

  loadMemorySound();
  document.querySelector("#previous").onclick = () => skipAudio(-1);
  document.querySelector("#next").onclick = () => skipAudio(1);
}

function setLoadingState(message = copy.sensory.loadingAudio) {
  ready = false;
  playButton.disabled = true;
  playButton.textContent = message;
  playButton.setAttribute("aria-busy", "true");
}

function loadMemorySound(attempt = 0) {
  // A short retry handles slow iframe or GitHub Pages asset startup without
  // requiring the visitor to reload the entire archive.
  setLoadingState(attempt ? copy.sensory.retryingAudio : copy.sensory.loadingAudio);
  statusText.textContent = attempt ? copy.sensory.retryingAudio : copy.loading.message;
  song = loadSound(asset(memory.audio), prepareSound, (error) => {
    console.error(`Memory audio load attempt ${attempt + 1} failed:`, memory.audio, error);
    if (attempt < 2) {
      setTimeout(() => loadMemorySound(attempt + 1), 450 * (attempt + 1));
      return;
    }
    playButton.removeAttribute("aria-busy");
    playButton.disabled = false;
    playButton.textContent = copy.sensory.retryAudio;
    playButton.onclick = () => loadMemorySound();
    statusText.textContent = copy.sensory.audioError;
  });
}

// Only the filtered sound reaches the speakers.
function prepareSound() {
  song.disconnect();
  lowpass = new p5.LowPass();
  extraLowpass = new p5.LowPass();
  lowpass.disconnect();
  extraLowpass.disconnect();
  lowpass.freq(settings.muffle);
  extraLowpass.freq(settings.extraMuffle);
  lowpass.res(0.5);
  extraLowpass.res(0.5);
  song.connect(lowpass);
  lowpass.connect(extraLowpass);
  song.setVolume(settings.volume);
  echo = new p5.Delay();
  echo.process(extraLowpass, settings.echoDelay, 0, 1000);
  echo.drywet(settings.echoVolume);
  // One output path. The filter and delay must not both play directly.
  echo.disconnect();
  limiter = getAudioContext().createDynamicsCompressor();
  limiter.threshold.value = settings.limiterThreshold;
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.15;
  echo.connect(limiter);
  limiter.connect(p5.soundOut.input);
  // FFT uses the browser analyser instead of a separate amplitude worklet.
  volumeMeter = new p5.FFT(0.8, 32);
  volumeMeter.setInput(song);
  ready = true;
  playButton.disabled = false;
  playButton.removeAttribute("aria-busy");
  playButton.textContent = copy.sensory.play;
  playButton.onclick = togglePlayback;
  statusText.textContent = copy.sensory.audioHint;
  song.onended(updateButton);
}

async function togglePlayback() {
  if (!ready) return;
  try {
    await userStartAudio();
    if (song.isPlaying()) song.pause();
    else song.play();
    statusText.textContent = copy.sensory.audioHint;
    updateButton();
  } catch (error) {
    console.error('Memory playback failed:', error);
    statusText.textContent = copy.sensory.audioError;
  }
}

function updateButton() {
  playButton.textContent = song.isPlaying()
    ? copy.sensory.pause
    : copy.sensory.play;
  playButton.setAttribute("aria-pressed", String(song.isPlaying()));
}

async function skipAudio(direction) {
  if (!ready) return;
  const now = song.currentTime();
  const target = constrain(now + direction * 10, 0, Math.max(0, song.duration() - 0.1));
  await userStartAudio();
  const wasPlaying = song.isPlaying();
  song.jump(Math.min(target, song.duration() - 0.1));
  if (!wasPlaying) song.pause();
  updateButton();
}

function draw() {
  clear();
  let loudness = 0;
  if (ready && song.isPlaying()) {
    volumeMeter.analyze();
    loudness = volumeMeter.getEnergy(100, 1200) / 180;
  }
  level = lerp(level, Math.min(loudness, 1), 0.2);
  const time = reducedMotion ? 0 : millis() / 1000;
  // The middle of this call is the darkest point. Seeking stays in sync.
  distress = 0;
  if (ready && memory.distress) {
    const progress = song.currentTime() / song.duration();
    const middle = constrain(1 - Math.abs(progress - 0.5) / 0.32, 0, 1);
    distress = middle * middle * (3 - 2 * middle);
  }
  noStroke();
  fill(5, 3, 10, distress * 195);
  rect(0, 0, width, height);
  drawContours(time);
  if (memory?.waveLines) drawWaveLines(time);
  drawParticles(time);
  if (ready) {
    updateProgress();
    showFragment();
  }
}

// Draw the glow once, then reuse it. No full-canvas blur in draw().
function makeOrb(red, green, blue) {
  const glow = createGraphics(128, 128);
  glow.pixelDensity(1);
  glow.noStroke();
  for (let size = 126; size > 0; size -= 4) {
    glow.fill(red, green, blue, 2);
    glow.circle(64, 64, size);
  }
  return glow;
}

// Two nearby contours and a smaller one farther away.
function drawContours(time) {
  time *= settings.motionSpeed;
  imageMode(CENTER);
  const reaction = reducedMotion ? 0 : level * settings.reaction;
  const chaos = reducedMotion ? 0 : distress;
  const count = [1, 2, 3].includes(memory?.figures) ? memory.figures : 3;
  for (let shape = 0; shape < count; shape++) {
    const phase = shape * 2.3;
    const positions = count === 1 ? [[0.5, 0.4]]
      : count === 2 ? [[0.4, 0.36], [0.6, 0.32]]
      : [[0.29, 0.31], [0.46, 0.35], [0.83, 0.57]];
    const x = width * positions[shape][0] + sin(time * 0.24 + phase) * width * 0.025;
    const y = height * positions[shape][1] + cos(time * 0.2 + phase) * height * 0.025;
    const distance = memory?.equalFigures ? 1 : shape === 2 ? 0.65 : 1;
    const size = Math.min(width * (count === 1 ? 0.32 : 0.19), height * 0.3, settings.shapeSize) * distance * (1 + reaction * 0.3);
    const glows = [goldGlow, blueGlow, lavenderGlow];
    tint(255, 255 * (1 - distress * 0.8));
    const colorIndex = memory?.figureColor === "purple" ? 2 : shape;
    image(glows[colorIndex], x, y, size * 2.4, size * 2.4);
    noTint();
    noFill();
    strokeWeight(1);
    const inks = ['rgba(224,183,145,0.48)', 'rgba(141,188,192,0.43)', 'rgba(182,161,198,0.43)'];
    const ink = lerpColor(color(inks[colorIndex]), color('rgba(167,96,129,0.6)'), distress);
    stroke(ink);
    for (let ring = 0; ring < settings.rings; ring++) {
      beginShape();
      for (let angle = 0; angle < TWO_PI; angle += 0.08) {
        const wave = sin(angle * 3 + time * (0.45 + chaos * 1.4) + phase + ring * 0.12);
        const jagged = sin(angle * 9 - time * 1.8 + ring * 0.7) * chaos * 15;
        const radius = size * (0.46 + ring * 0.085) + wave * (11 + reaction * 18 + chaos * 20) + jagged;
        vertex(x + cos(angle) * radius, y + sin(angle) * radius * 0.82);
      }
      endShape(CLOSE);
    }
  }
}

// Thin waves drift through the particles around the purple figure.
function drawWaveLines(time) {
  noFill();
  strokeWeight(1);
  for (let line = 0; line < 4; line++) {
    stroke(182, 161, 198, 35 + line * 5);
    beginShape();
    for (let x = 0; x <= width; x += 12) {
      const wave = sin(x / width * TWO_PI * 1.3 + time * 0.4 + line * 0.45);
      const y = height * (0.48 + line * 0.045) + wave * (18 + (reducedMotion ? 0 : level * 24));
      vertex(x, y);
    }
    endShape();
  }
}

// A thin trail of dust travels diagonally behind the memory.
function drawParticles(time) {
  if (memory?.bigYellowParticles) {
    // Reuse one glow image: large pulses without expensive blur filters.
    imageMode(CENTER);
    for (let i = 0; i < 12; i++) {
      const phase = i * 2.4;
      const x = width * (0.08 + (i * 0.173) % 0.84) + sin(time * 0.2 + phase) * 20;
      const y = height * (0.16 + (i * 0.137) % 0.55) + cos(time * 0.17 + phase) * 24;
      const pulse = reducedMotion ? 1 : 1 + sin(time * 1.5 + phase) * 0.3 + level * 0.6;
      const size = (65 + i % 3 * 25) * pulse;
      image(yellowGlow, x, y, size, size);
      noStroke();
      fill(255, 226, 130, 140);
      circle(x, y, size * 0.1);
    }
    return;
  }
  noStroke();
  for (let i = 0; i < settings.particleCount; i++) {
    const position = (i / settings.particleCount + time * 0.006) % 1;
    const x = width * (0.03 + position * 0.94) + sin(i * 2.4) * 12;
    const y = height * (0.62 - position * 0.52) + cos(i * 3.1 + time * (0.15 + (reducedMotion ? 0 : distress))) * (11 + (reducedMotion ? 0 : distress * 48));
    if (memory?.warmParticles) {
      // Small warm halos, drawn with circles instead of expensive blur filters.
      const brightness = reducedMotion ? 1 : 0.8 + sin(time * 0.7 + i) * 0.2;
      fill(255, 215, 125, 12 * brightness);
      circle(x, y, 8 + i % 4);
      fill(255, 225, 155, (95 + i % 4 * 15) * brightness);
      circle(x, y, 1.5 + i % 3);
    } else {
      fill(225, 205, 193, 45 + i % 4 * 8);
      circle(x, y, 1 + i % 3);
    }
  }
}

// Fragment timestamps are in memories.json -> wordCues.
function showFragment() {
  const now = song.currentTime();
  const cues = memory.wordCues || [];
  let index = -1;
  for (let i = 0; i < cues.length; i++) {
    if (now >= cues[i].at && now < cues[i].at + (cues[i].duration || settings.fragmentSeconds)) index = i;
  }
  if (index === -1) {
    fragment.style.opacity = 0;
    return;
  }
  const cue = cues[index];
  if (index !== currentCue) {
    currentCue = index;
    fragment.textContent = cue.word;
    fragment.style.left = `${constrain(cue.x ?? 50, 25, 75)}%`;
    fragment.style.top = `${constrain(cue.y ?? 45, 24, 65)}%`;
    fragment.style.fontSize = `${Math.min(settings.fragmentSize, width * 0.055)}px`;
  }
  const age = now - cue.at;
  const appear = Math.min(1, age / 1.4);
  const duration = cue.duration || settings.fragmentSeconds;
  const disappear = Math.min(1, (duration - age) / Math.min(2.5, duration / 3));
  fragment.style.opacity = appear * disappear;
  fragment.style.filter = `blur(${reducedMotion ? 0 : (1 - appear) * 5 + (1 - disappear) * 9}px)`;
  fragment.style.transform = `translate(-50%, calc(-50% - ${reducedMotion ? 0 : age * 2}px))`;
}

function updateProgress() {
  const now = song.currentTime();
  const second = floor(now);
  if (second !== lastSecond) {
    clockText.textContent = `${floor(now / 60)}:${String(second % 60).padStart(2, "0")}`;
    lastSecond = second;
  }
  progressBar.style.width = `${(now / song.duration()) * 100}%`;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// Each memory runs inside its own iframe. Release its Web Audio resources when
// the iframe is removed so opening several records does not exhaust contexts.
window.addEventListener("pagehide", () => {
  try {
    if (song?.isPlaying()) song.stop();
    if (limiter) limiter.disconnect();
    const context = getAudioContext();
    if (context && context.state !== "closed") context.close();
  } catch (error) {
    console.warn("Memory audio cleanup:", error);
  }
});
