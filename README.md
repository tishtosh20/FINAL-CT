# Khama — Speculative Memory Archive

Khama is an interactive speculative-fiction website about selective memory removal. The project presents a fictional employer-sponsored service where a user can review, release, and retrieve personal memories. It combines a calm corporate interface with moments of unease to question consent, privacy, emotional care, and control over personal history.

The experience includes:

- an animated 3D landing page;
- a demo member login;
- a searchable memory database;
- flagged-memory review and consent screens;
- release and retrieval sequences;
- p5.js audio-reactive memory visualizers;
- a Three.js brain viewer and a fictional science page.

This is a front-end prototype. It does not have a real database, account system, medical service, or permanent data storage.

## Technology

- **React 19** builds the landing page and 3D entry experience.
- **Vite 6** runs the development server and creates the production build.
- **Three.js** renders the animated fish and rotating brain models.
- **p5.js and p5.sound** power the audio-memory visualizers and sound filters.
- **Web Audio API** handles the meditation loop and navigation bell.
- **HTML, CSS, and JavaScript** build the member service interface.
- **JSON** stores editable interface text and memory records.
- **GitHub Actions and GitHub Pages** build and host the public site.

## File organization

```text
FINAL-CT/
├── .github/workflows/deploy.yml   # Builds and deploys the site to GitHub Pages
├── index.html                     # React landing-page entry document
├── fish.html                      # Separate Three.js fish entry document
├── brain.html                     # Separate Three.js brain entry document
├── package.json                   # Dependencies and npm commands
├── vite.config.js                 # Vite inputs and GitHub Pages base path
│
├── src/                           # React and Three.js source code
│   ├── main.jsx                   # Landing page, music, bell, and service iframe
│   ├── style.css                  # Landing-page appearance and transition
│   ├── Fish.jsx                   # Loads, repairs, and animates the guppy model
│   ├── HomeFish.jsx               # Fish used on the member home page
│   ├── home-fish.css              # Member-home fish presentation
│   ├── Brain.jsx                  # Loads and displays the rotating brain model
│   └── brain.css                  # Brain-viewer presentation
│
├── public/                        # Files copied directly into the production build
│   ├── site-text.json             # Editable wording for the entire interface
│   ├── login-profile.jpg          # Saved member profile image
│   ├── guppy_fish.glb             # Animated fish model
│   ├── brain.glb                  # Optimized brain model used by the site
│   ├── human_brain.glb            # Original downloaded brain-model file
│   ├── meditation-khama.mp3       # Landing-page background music
│   ├── bell.mp3                   # Login and navigation sound
│   ├── CREDITS.txt                # Asset sources and licenses
│   │
│   ├── audio/                     # Original memory recordings
│   │   ├── chips.m4a
│   │   ├── eva-laughing.m4a
│   │   ├── family-call.m4a
│   │   ├── friend-call.mp3
│   │   └── pier-walk.mp3
│   │
│   ├── vendor/                    # Local p5.js and p5.sound libraries
│   │   ├── p5.min.js
│   │   └── p5.sound.min.js
│   │
│   └── service/                   # Member login and memory archive
│       ├── index.html             # Member-service document and script order
│       ├── app.js                 # Data loading, state, navigation, and events
│       ├── views.js               # HTML templates for every service screen
│       ├── styles.css             # Login, database, memory, consent, and science styles
│       ├── memories.json          # Memory records and per-memory playback settings
│       ├── audio-memory.html      # p5 audio-player document
│       ├── audio-memory.js        # Audio loading, filters, cues, and p5 drawings
│       ├── audio-memory.css       # Audio-player layout and appearance
│       ├── sensory-memory.js      # Quiet text-only canvas fallback visualizer
│       └── navigation-sound.js    # Shared navigation bell
│
└── work/                          # Development and inspection utilities; not site content
```

## How the experience is connected

1. `index.html` starts `src/main.jsx`.
2. The landing page loads the fish from `src/Fish.jsx`, text from `public/site-text.json`, and the meditation and bell audio from `public/`.
3. Selecting **Login** opens `public/service/index.html` inside an iframe.
4. `public/service/app.js` loads `site-text.json` and `memories.json`, validates them, and controls the current screen.
5. `public/service/views.js` turns the current state into HTML.
6. Memories with an `audio` field open `audio-memory.html`, which runs the p5 sketch in `audio-memory.js`.
7. The Science page embeds `brain.html`, which runs `src/Brain.jsx`.

### Interface text

`public/site-text.json`

### Memory records

`public/service/memories.json`.

### Audio and visualizer settings

`public/service/memories.json` for changes that should affect only one memory. The `playback` object can control muffling, volume, echo, shapes, particles, color behavior, and other visualizer settings.

`public/service/audio-memory.js` for behavior shared by all audio memories:

- `settings` contains default values;
- `prepareSound()` creates the filter, echo, limiter, and analyser chain;
- `draw()` coordinates the p5 animation with the recording;
- the drawing functions create contours, figures, particles, wave lines, and timed word cues.

Lower low-pass filter values create stronger muffling. Audio paths should begin with `/audio/` in `memories.json`; the site converts them to deployment-safe URLs.

### Layout and color

- Edit `public/service/styles.css` for the member service.
- Edit `src/style.css` for the landing page.
- Edit `public/service/audio-memory.css` for the p5 playback screen.
- Edit `src/brain.css` and `src/home-fish.css` for the 3D iframe views.

## AI-assisted development

AI was used as a development assistant for debugging, code organization, accessibility, visual iteration, deployment setup, and documentation. Suggestions were reviewed in the running site and adjusted to match the project’s visual and conceptual goals.

Representative prompts used during development include:

- “Why aren’t my word cues showing up?”
- “Fix the missing audio paths and explain why the other recordings are not playing.”
- “ help me set up the files needed to deploy the Vite project to GitHub Pages.”
- " update the readme with complete info"

## Build and deployment

The Vite base path is `/FINAL-CT/`, matching the GitHub repository name. `.github/workflows/deploy.yml` runs when changes are pushed to `main`, installs the locked dependencies, builds the project, and publishes `dist/` to GitHub Pages.

To publish changes:

```sh
git add .
git commit -m "Describe the change"
git push origin main
```

The hosted site is:

https://tishtosh20.github.io/FINAL-CT/

## Credits and research note

Asset attribution and licenses are listed in `public/CREDITS.txt`. The Science page links to its external brain-model attribution and to a published rat-memory optogenetics study.

The memory-service company, the 2042 protocol, non-invasive selective memory removal, and its employer-sponsored care system are fictional. The project uses real neuroscience concepts as the foundation for speculative design; it does not describe a currently available medical treatment.
