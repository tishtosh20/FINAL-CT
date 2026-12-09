# Khama

A React landing page with one animated guppy and a memory-service experience.

## Run the website

```sh
npm install
npm run dev
```

Open the local address Vite prints. Save your changes and refresh the page. Open the site through this server rather than double-clicking index.html.

## Edit the text

### `public/site-text.json`

This is the main file for interface wording. Its sections follow the experience:

- `brand`: Khama’s name and browser title.
- `account`: username, name, plan, avatar path, and demo password.
- `landing`: tagline, Login button, and sound controls.
- `login`: password placeholder, Sign in button, show/hide labels, and error message.
- `navigation`: sidebar labels.
- `database`: heading, catalogue label, search, sorting, column headings, and notes.
- `common`: shared buttons and status labels.
- `memory`, `consent`, `keep`: the memory review and release decision.
- `releasing`, `released`, `retrieving`, `restored`: procedure screens.
- `audit`: comparison headings and log labels.
- `loading`, `pageTitles`: loading messages and browser tab titles.

For example, change `account.username` to rename the saved user throughout the interface. The catalogue text uses `{username}`, so it automatically follows the account name. The login profile label also supports `{name}`.

Keep JSON keys such as `heading` and `username` unchanged. Edit their values. Use double quotes and no trailing commas. Keep `account.password` a demo value only: this is not real authentication.

### `public/service/memories.json`

One object per memory:

- `id`: unique record ID.
- `date`: `YYYY-MM-DD`.
- `title`, `category`, `tone`: database content.
- `text`: original memory and narration.
- `flagged`: `true` marks a record for review.
- `state`: initial status, normally `Available`.
- `restoredText`: altered memory returned after retrieval.
- `audit`: sponsor, policy, edit, and disclosure details.

Release and retrieval change the current browser session only. Refreshing reloads the initial data from this file.

## Edit the layout and appearance

- `public/service/views.js`: readable HTML templates, with a separate function for each screen.
- `public/service/styles.css`: member-page and login styles, formatted one property per line.
- `public/service/app.js`: loading, navigation, search, login, and procedure logic.
- `src/main.jsx`: React landing-page layout and audio.
- `src/style.css`: landing-page styles, formatted one property per line.
- `src/Fish.jsx`: fish size, path, fins, depth, and eye adjustment.

In page templates, `t('database.heading')` reads `database.heading` from site-text.json. Template text is escaped so punctuation and HTML characters can be edited safely.

The root `app.js` and `styles.css` are old reference copies. They do not control the live member site. Do not edit generated files inside `dist/`.

## Build for sharing

```sh
npm run build
npm run preview
```

Publish the generated `dist` folder. After publishing, JSON changes must also be included in a new build/deployment. No backend, real accounts, or personal data storage are involved.

## Assets and attribution

- `public/guppy_fish.glb`: supplied animated fish.
- `public/login-profile.jpg`: saved-profile image.
- `public/meditation-khama.mp3`: looping music.
- `public/bell.mp3`: login sound.

“Guppy Fish” by BlueMesh: https://sketchfab.com/VapTor
Source: https://sketchfab.com/3d-models/guppy-fish-21e14e4b961e406385539f79eacdb1dc
License: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/
Adaptations include size, orientation, head-attached eyes, and a custom swimming path. Attribution also accompanies the site in public/CREDITS.txt.

## Member home and sync

Signing in now opens the dark member home page. Edit its headings, sync labels, and employer-sponsorship paragraph under `home` in `public/site-text.json`. Change `account.employer` to rename the sponsor everywhere that paragraph uses `{employer}`.

The Sync memories button re-reads `public/service/memories.json` and updates the record counts. It preserves any release/restoration changes from the current session. It does not connect to hardware or an external service. Home and Memory database are available through the sidebar.

## Science page
The sidebar's Explore the science page is in `public/service/views.js`; its editable text is under `science` in `public/site-text.json`. The brain is a credited Sketchfab iframe and requires internet. Downloading the asset from Sketchfab requires an authenticated account; no local brain asset has been downloaded.

Research foundations describe established memory concepts. The 2042 Khama protocol and non-invasive selective light treatment are fictional advances within the project world, not existing clinical capabilities.

### Local brain viewer and music loop
The science viewer now loads `/brain.glb` through Three.js in `src/Brain.jsx`. Place the downloaded GLB in `public/brain.glb`. The model has not been downloaded yet; Sketchfab requires an authenticated download. The viewer shows a pending-model message until the asset is supplied. The earlier embedded-viewer note above is superseded.

Background music is decoded once and blended over a four-second tail/head overlap into a gapless Web Audio loop. The audio context persists across member navigation.

The downloaded brain model is now installed at `public/human_brain.glb` and loaded by `src/Brain.jsx`. The pending-model instructions above are superseded.

Viewer loads `public/brain.glb`, converted from the untouched `public/human_brain.glb` for current Three.js material support.

## p5 audio memory (current implementation)
The family call is now a standalone p5.js + p5.sound sketch embedded in the memory page.
- `public/service/audio-memory.js`: edit `settings` at the top; `drawCircles()` for rings; `showWords()` for fading words.
- `public/service/audio-memory.css`: background, typography, buttons.
- `public/service/memories.json`: audio path and `wordCues` (seconds, word, optional x/y percentages).
- `public/service/audio-memory.html`: sketch wrapper, loads local libraries from `public/vendor/`.
Preview directly at `/service/audio-memory.html?id=0604-003` using Vite. No p5 account, upload, or CDN needed. The original call stays untouched. Earlier raw Web Audio implementation notes are superseded.
