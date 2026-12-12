import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Fish from './Fish.jsx';
import './style.css';

// Vite changes BASE_URL in production, so every public asset is resolved through
// this helper instead of assuming that the site is hosted at the domain root.
const baseUrl = import.meta.env.BASE_URL;
const assetUrl = path => `${baseUrl}${String(path).replace(/^\/+/, '')}`;

// The React layer owns only the landing experience. The member archive remains
// isolated in an iframe so its plain-JavaScript state and styles cannot leak out.
function App() {
  const [siteText, setSiteText] = useState(null);
  const [contentError, setContentError] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [inService, setInService] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const timer = useRef(null);
  const audio = useRef({ buffer: null, source: null, ready: null, playing: false });
  const bell = useRef({ context: null, buffer: null, offset: 1, source: null, ready: null });
  const mutedByUser = useRef(false);

  useEffect(() => {
    const music = audio.current;

    // Decode before the visitor clicks. Starting a decoded sound avoids MP3 seeking.
    const context = new AudioContext({ latencyHint: 'interactive' });
    const sound = bell.current;
    sound.context = context;
    sound.ready = fetch(assetUrl('bell.mp3'))
      .then(response => {
        if (!response.ok) throw new Error('Bell could not load');
        return response.arrayBuffer();
      })
      .then(bytes => context.decodeAudioData(bytes))
      .then(buffer => {
        sound.buffer = buffer;
        // Keep the requested one-second trim, then remove any remaining silence.
        const samples = buffer.getChannelData(0);
        const first = Math.min(Math.floor(buffer.sampleRate), samples.length - 1);
        let peak = 0;
        for (let i = first; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
        let onset = first;
        while (onset < samples.length - 1 && Math.abs(samples[onset]) < peak * 0.03) onset++;
        sound.offset = Math.max(first / buffer.sampleRate, onset / buffer.sampleRate - 0.005);
      })
      .catch(error => console.warn('Bell audio:', error));
    music.ready = fetch(assetUrl('meditation-khama.mp3'))
      .then(response => {
        if (!response.ok) throw new Error('Music could not load');
        return response.arrayBuffer();
      })
      .then(bytes => context.decodeAudioData(bytes))
      .then(original => {
        // Overlap the last four seconds with the opening. Web Audio loops
        // the blended PCM buffer without MP3 restart gaps or timer drift.
        const overlap = Math.min(Math.floor(original.sampleRate * 4), Math.floor(original.length / 4));
        const length = original.length - overlap;
        const loop = context.createBuffer(original.numberOfChannels, length, original.sampleRate);
        for (let channel = 0; channel < original.numberOfChannels; channel++) {
          const input = original.getChannelData(channel);
          const output = loop.getChannelData(channel);
          output.set(input.subarray(overlap));
          for (let i = 0; i < overlap; i++) {
            const mix = (1 - Math.cos(Math.PI * i / overlap)) / 2;
            output[length - overlap + i] = input[original.length - overlap + i] * (1 - mix) + input[i] * mix;
          }
        }
        music.buffer = loop;
      })
      .catch(error => { console.warn('Music:', error); setAudioError(true); });
    // Try autoplay; a click unlocks the context when browser policy requires it.
    startMusic().catch(() => {});
    return () => {
      music.source?.stop();
      music.playing = false;
      clearTimeout(timer.current);
      context.close().catch(() => {});
    };
  }, []);

  // Shared with the member pages. Edit public/site-text.json to change wording.
  useEffect(() => {
    let cancelled = false;
    fetch(assetUrl('site-text.json'), { cache: 'no-store' })
      .then(response => {
        if (!response.ok) throw new Error('Could not load site-text.json');
        return response.json();
      })
      .then(content => {
        if (!content.brand?.name || !content.landing?.login) {
          throw new Error('Missing landing-page text in site-text.json');
        }
        if (!cancelled) {
          setSiteText(content);
          document.title = `${content.brand.browserTitle} — ${content.landing.tagline}`;
        }
      })
      .catch(error => {
        console.error(error);
        if (!cancelled) setContentError(true);
      });
    return () => { cancelled = true; };
  }, []);

  async function startMusic() {
    const music = audio.current;
    const context = bell.current.context;
    await context.resume();
    await music.ready;
    if (!music.buffer || music.playing || mutedByUser.current || context.state !== 'running') return;
    const source = context.createBufferSource();
    const volume = context.createGain();
    source.buffer = music.buffer;
    source.loop = true;
    const now = context.currentTime;
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(0.22, now + 1);
    source.connect(volume).connect(context.destination);
    source.onended = () => { source.disconnect(); volume.disconnect(); };
    music.source = source;
    music.playing = true;
    source.start();
    setSoundOn(true);
  }

  async function toggleSound() {
    if (leaving || audioError) return;
    if (audio.current.playing) {
      mutedByUser.current = true;
      audio.current.source.stop();
      audio.current.source = null;
      audio.current.playing = false;
      setSoundOn(false);
      if (bell.current.source) {
        bell.current.source.stop();
        bell.current.source = null;
      }
    } else {
      mutedByUser.current = false;
      try { await startMusic(); }
      catch { setSoundOn(false); }
    }
  }

  async function playBell() {
    const sound = bell.current;
    // Resume inside the click gesture, even if decoding is still finishing.
    await sound.context.resume();
    await sound.ready;
    if (!sound.buffer || mutedByUser.current) return;
    const source = sound.context.createBufferSource();
    const volume = sound.context.createGain();
    source.buffer = sound.buffer;
    const now = sound.context.currentTime;
    const remaining = sound.buffer.duration - sound.offset;
    const duration = Math.min(5, remaining);
    const fadeStart = Math.min(0.8, duration * 0.2);
    volume.gain.setValueAtTime(0.8, now);
    volume.gain.setValueAtTime(0.8, now + fadeStart);
    volume.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(volume).connect(sound.context.destination);
    sound.source = source;
    source.onended = () => {
      if (sound.source === source) sound.source = null;
      source.disconnect();
      volume.disconnect();
    };
    source.start(now, sound.offset);
    source.stop(now + duration);
  }

  function enter(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (leaving) return;
    // The click also unlocks sound if the browser blocked initial autoplay.
    if (!mutedByUser.current) {
      startMusic().catch(() => {});
      playBell().catch(error => console.warn('Bell playback:', error));
    }
    setLeaving(true);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer.current = setTimeout(() => {
      setInService(true);
      setLeaving(false);
    }, reducedMotion ? 0 : 750);
  }

  return (
    <main className={`landing${leaving ? ' leaving' : ''}${inService ? ' in-service' : ''}`}>
      {inService ? (
        <iframe className="service-frame" src={assetUrl('service/index.html')} title={siteText?.landing.serviceTitle} />
      ) : (
        <section className="title-stage" aria-label={siteText?.landing.pageLabel}>
          <Fish paused={leaving} />
          {siteText && (
            <>
              <h1>{siteText.brand.name}</h1>
              <p className="tagline">{siteText.landing.tagline}</p>
              <a className="login-button" href={assetUrl('service/index.html')} onClick={enter}>
                {siteText.landing.login}
              </a>
            </>
          )}
          {contentError && <p className="tagline" role="alert">Unable to load site-text.json. Check its formatting and refresh.</p>}
        </section>
      )}

      <button className="sound-toggle" type="button" onClick={toggleSound}
        aria-pressed={soundOn} disabled={leaving || audioError}
        aria-label={soundOn ? siteText?.landing.muteLabel : siteText?.landing.playLabel}>
        {audioError ? siteText?.landing.audioUnavailable : soundOn ? siteText?.landing.soundOn : siteText?.landing.soundOff}
      </button>
      <div className="transition-cover" aria-hidden="true" />
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
