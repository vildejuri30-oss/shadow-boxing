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
The service worker caches the app shell and all 18 audio files. Open the published app once while online so the cache can be installed. A new app release increments the cache version so the next launch refreshes cached assets.

## Deployment
GitHub Actions deploys the root directory to GitHub Pages on every push to `main`.
