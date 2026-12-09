// One canvas and one playback clock. Dialogue stays editable in memories.json.
window.startSensoryMemory = function (memory, words) {
  const stage = document.querySelector('.sensory-memory');
  if (!stage) return () => {};
  const canvas = stage.querySelector('canvas');
  const context = canvas.getContext('2d');
  const caption = stage.querySelector('.sensory-dialogue');
  const speaker = stage.querySelector('.sensory-speaker');
  const progress = stage.querySelector('.sensory-progress');
  const play = stage.querySelector('[data-sensory="play"]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const restored = memory.state === 'Restored';
  const lines = (restored ? memory.restoredText : memory.text).split(/\n\s*\n/).filter(Boolean);
  const durations = lines.map(line => Math.max(3.5, line.split(/\s+/).length * 0.37));
  const total = durations.reduce((sum, duration) => sum + duration, 0);
  let elapsed = 0, playing = false, previous = 0, frame, width, height, active = -1;
  const points = Array.from({ length: 95 }, (_, i) => ({
    x: ((i * 0.618034) % 1), y: ((i * 0.381966) % 1), r: 1 + (i % 4), phase: i * 1.7,
  }));
  function resize() {
    width = stage.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();
  function position() {
    let start = 0;
    for (let i = 0; i < lines.length; i++) {
      if (elapsed < start + durations[i] || i === lines.length - 1) return { index: i, start };
      start += durations[i];
    }
  }
  function updateCaption(index) {
    if (active === index) return;
    active = index;
    const colon = lines[index].indexOf(':');
    speaker.textContent = colon >= 0 ? lines[index].slice(0, colon) : '';
    caption.textContent = colon >= 0 ? lines[index].slice(colon + 1).trim() : lines[index];
    stage.querySelector('.sensory-count').textContent = `${index + 1} / ${lines.length}`;
  }
  function setPlaying(value) {
    playing = value;
    play.textContent = words[value ? 'pause' : elapsed >= total ? 'replay' : 'play'];
    play.setAttribute('aria-pressed', String(value));
  }
  function onClick(event) {
    const action = event.target.closest('[data-sensory]')?.dataset.sensory;
    if (!action) return;
    if (action === 'play') {
      if (elapsed >= total) elapsed = 0;
      setPlaying(!playing);
    }
    if (action === 'previous' || action === 'next') {
      const index = Math.max(0, Math.min(lines.length - 1, position().index + (action === 'next' ? 1 : -1)));
      elapsed = durations.slice(0, index).reduce((sum, duration) => sum + duration, 0);
      updateCaption(index);
    }
  }
  stage.addEventListener('click', onClick);
  function draw(now) {
    frame = requestAnimationFrame(draw);
    const delta = previous ? Math.min((now - previous) / 1000, 0.1) : 0;
    previous = now;
    if (playing) elapsed = Math.min(total, elapsed + delta);
    if (elapsed >= total && playing) setPlaying(false);
    const { index } = position();
    updateCaption(index);
    progress.style.width = `${elapsed / total * 100}%`;
    const time = reduced ? 0 : now / 1000;
    const intensity = restored ? 0 : Math.sin(Math.PI * Math.min(1, index / (lines.length - 1))) ** 2;
    context.clearRect(0, 0, width, height);
    // Two voices: warm amber and cool blue, moving toward each other.
    for (let voice = 0; voice < 2; voice++) {
      const x = width * (voice ? 0.64 : 0.36) + Math.sin(time * 0.22 + voice * 3) * width * 0.04;
      const y = height * 0.43 + Math.cos(time * 0.28 + voice * 2) * 22;
      const radius = Math.min(width * 0.25, 145);
      const glow = context.createRadialGradient(x, y, 0, x, y, radius * 1.5);
      glow.addColorStop(0, voice ? '#8accc933' : '#ffd1a64a');
      glow.addColorStop(1, '#00000000');
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);
      for (let ring = 0; ring < 7; ring++) {
        context.beginPath();
        for (let step = 0; step <= 180; step++) {
          const angle = step / 180 * Math.PI * 2;
          const wave = Math.sin(angle * 3 + time * 0.45 + ring * 0.4) * 9;
          const r = radius * (0.35 + ring * 0.075) + wave;
          const px = x + Math.cos(angle) * r;
          const py = y + Math.sin(angle) * r * 0.75;
          step ? context.lineTo(px, py) : context.moveTo(px, py);
        }
        context.strokeStyle = voice ? '#a2d6d14d' : '#ffd5b060';
        context.lineWidth = 1;
        context.stroke();
      }
    }
    // The intrusive shape grows during the original account, absent on restoration.
    if (intensity > 0.02) {
      const x = width * (0.88 - intensity * 0.32), y = height * 0.4;
      context.beginPath();
      for (let i = 0; i <= 100; i++) {
        const angle = i / 100 * Math.PI * 2;
        const radius = (i % 2 ? 24 : 65) * intensity + Math.sin(time + i) * 4;
        const px = x + Math.cos(angle) * radius, py = y + Math.sin(angle) * radius * 1.7;
        i ? context.lineTo(px, py) : context.moveTo(px, py);
      }
      context.fillStyle = '#bd5c8140';
      context.strokeStyle = '#e295b080';
      context.fill(); context.stroke();
    }
    for (const point of points) {
      const x = (point.x * width + Math.sin(time * 0.18 + point.phase) * 15);
      const y = point.y * height + Math.cos(time * 0.2 + point.phase) * 12;
      context.beginPath(); context.arc(x, y, point.r * 0.45, 0, Math.PI * 2);
      context.fillStyle = '#ffe9d548'; context.fill();
    }
  }
  updateCaption(0);
  frame = requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(frame); observer.disconnect(); stage.removeEventListener('click', onClick); };
};
