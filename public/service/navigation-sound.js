// Decode once so navigation rings immediately, with the same trim and fade as Login.
(() => {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const context = new AudioContext({ latencyHint: 'interactive' });
  let buffer;
  let offset = 1;
  let active;
  const ready = fetch(new URL('../bell.mp3', window.location.href))
    .then(response => {
      if (!response.ok) throw new Error('Bell could not load');
      return response.arrayBuffer();
    })
    .then(bytes => context.decodeAudioData(bytes))
    .then(decoded => {
      buffer = decoded;
      const samples = buffer.getChannelData(0);
      const first = Math.min(buffer.sampleRate, samples.length - 1);
      let peak = 0;
      for (let i = first; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
      let onset = first;
      while (onset < samples.length - 1 && Math.abs(samples[onset]) < peak * 0.03) onset++;
      offset = Math.max(first / buffer.sampleRate, onset / buffer.sampleRate - 0.005);
    })
    .catch(error => console.warn('Navigation bell:', error));

  window.playNavigationBell = async () => {
    try {
      await context.resume();
      await ready;
      if (!buffer) return;
      if (active) active.stop();
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      const now = context.currentTime;
      const duration = Math.min(5, buffer.duration - offset);
      gain.gain.setValueAtTime(0.8, now);
      gain.gain.setValueAtTime(0.8, now + Math.min(0.8, duration * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      source.connect(gain).connect(context.destination);
      active = source;
      source.onended = () => {
        if (active === source) active = null;
        source.disconnect();
        gain.disconnect();
      };
      source.start(now, offset);
      source.stop(now + duration);
    } catch (error) {
      console.warn('Navigation bell:', error);
    }
  };
})();
