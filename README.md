# Shadow Boxing

Mobile-first boxing round timer and combination generator.

## iPhone installation
1. Open the published HTTPS GitHub Pages URL in Safari.
2. Tap Share → Add to Home Screen → Add.
3. Launch it from the new home-screen icon.

The app shell is cached by a Service Worker after the first visit. Settings are stored in localStorage.

## Voice
Tiny Vanya M1 neural voice is **not included yet**. The current build uses the iPhone's built-in Russian speech synthesis where available. M1 integration needs a browser-compatible ONNX runtime, phonemizer, and on-device Safari testing.

## Deployment
GitHub Actions deploys the root directory to GitHub Pages on every push to main.


Last deployment workflow adjustment: 2026-12-28T19:18:49.240Z.
