# Shadow Boxing

Mobile-first shadow-boxing timer and combination trainer, optimized for iPhone Safari and Home Screen installation.

## iPhone installation
1. Open https://vildejuri30-oss.github.io/shadow-boxing/ in Safari.
2. Tap Share → Add to Home Screen → Add.
3. Launch the app from the new Home Screen icon.
4. Keep the screen awake during a session; the app requests the Screen Wake Lock where iOS supports it.

## Training features
- Configurable rounds, round duration, rest duration, and 2- or 3-second combination pace.
- Random combinations or a selected library of standard and custom combinations.
- Orthodox and southpaw display naming.
- Built-in combo presets, custom combo builder, editing, reordering, deletion, and JSON import/export.
- Session counters for rounds, combinations, punches, and duration.
- Pause, resume, stop, and skip-rest controls.
- Light and dark themes; settings and custom combinations are stored locally on the device.

## Audio
- Boxing commands use separate English MP3 clips generated with Kokoro-82M ONNX, male voice `am_michael`.
- Round bell, rest start, rest warning, countdown, rest end, and workout finish use separate MP3 sound cues.
- Browser speech synthesis and Web Audio are fallbacks if an audio file cannot play.
- The sound-check section lets you test voice commands and round signals before training.

## Offline support
The service worker caches the app shell and every audio file listed in `audio/manifest.json`. Open the published app once while online so the cache can be installed. A new app release increments the cache version so the next launch refreshes cached assets.

## Deployment
GitHub Actions deploys the root directory to GitHub Pages on every push to `main`, but only after the repository checks pass (`node scripts/check.mjs`: JS syntax, audio manifest consistency, and a generator smoke test). A red check blocks the deploy — fix the reported cause instead of bypassing the check.

## Rules for editors (human or AI)
- `audio/manifest.json` is the single source of truth for the audio file list. Adding a clip means: generate the MP3 into `audio/` and add one line to the manifest's `files` map. Do not hardcode audio filenames in `sw.js` — the service worker reads the manifest at install time.
- If you change the app shell (`index.html`, `sw.js`, `manifest.webmanifest`, `icon.svg`), increment the cache version in `sw.js` (`shadow-boxing-shell-vNN`).
- Keep the app a single `index.html` with no build step and no external dependencies.
- User data (settings, custom combinations, history, theme) lives in `localStorage` keys `shadowBoxingSettings`, `shadowBoxingHistory`, `shadowBoxingTheme`; the in-app "Все данные приложения" panel exports and restores all of them as one JSON file. Do not rename these keys without a migration in `load()`.

- Generator closing rule (coach standard, since 2026-12-30): in random mode every generated combination ends with a guard move (slip/roll/block) whenever one is selected, then an exit step (side step / Diamond Step) whenever one is selected — always, not by probability. `scripts/check.mjs` verifies this over chained generation, together with the no-immediate-repeat rule.
- Workout programs (`PROGRAMS` in `index.html`) are themed round plans (warm-up, jab, hooks, defense, free mix): each round descriptor sets its own strikes, defenses, difficulty, call interval and duration, and overrides the manual round settings while a program is selected. Program data must reference real `STRIKES`/`DEFENSES` names — the check script validates this.
