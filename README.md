# Mission: Quantum Willow! — Complete Source Repository

© 2026 **DBB Capital Ventures LLC**. All rights reserved. Proprietary educational content and interactive simulations.

## Project Structure

- `index.html` — Modular production entrypoint (opens in dark Quantum Night Lab mode by default, zero third-party CDNs).
- `css/tailwind-compiled.css` — Pre-compiled static utility stylesheet (zero runtime Tailwind Play CDN script).
- `css/theme.css` — Custom animations, tactile kid-friendly range sliders, `body.lights-off` dark theme, reduced-motion accessibility, and `@media print` certificate layout.
- `js/app.js` — Complete vanilla JavaScript engine:
  - Full bilingual **English / Español** (`?lang=es` deep-link support, hotkey `E`, `es-MX` / `en-US` Read-Aloud voice narration)
  - Action-labeled **Lights On / Lights Off** theme switch (opens dark by default; hotkey `L`)
  - **Grades 2–3 / Grades 4–6+** adaptive reading-level switcher
  - **Station 1**: Freeze-O-Meter + live HTML5 `<canvas>` Atom Jiggle Microscope
  - **Station 2**: Bit Switch, Spinning Superposition Qubit, Earth-to-Mars Entanglement Twins, and 12-Door Quantum Wave Maze Race
  - **Station 3**: 3×3, 5×5, and 7×7 Team Qubit Shield (Auto-Heal + playable 3-second *You Fix It!* tap game)
  - **Station 4**: Multi-Earth Cosmic Time Machine, Kid Time Translator milestones, Zeros Drawer, and self-contained HiDPI Canvas Power-of-10 chart
  - **Station 5**: Future Science Lab, 5-Question Quiz, confetti engine, printable Official Junior Quantum Scientist Certificate, Score Card copier, and two-tap classroom reset
  - Pop-up **Quantum Word Bank** (spoken pronunciations) and **10-Minute Teacher & Parent Guide** (TEKS & NGSS aligned)
- `assets/` — Optimized web illustrations (`hero-quantum-lab.jpg`, `cosmic-earths.jpg`).
- `og-preview.jpg`, `favicon.svg`, `apple-touch-icon.png` — Social link card thumbnail and browser/iPad icons.
- `_headers`, `vercel.json`, `robots.txt` — Ready-to-deploy security and caching configs for Netlify, Cloudflare Pages, and Vercel.
- `standalone/mission_quantum_willow_singlefile.html` — Optional all-in-one single-file portable HTML build (CSS, JS, and base64 images inline in one file).

## Local Preview

Open `index.html` directly in any browser, or serve locally:

```bash
python3 -m http.server 8080
```

## Deploying to a Custom Domain

1. **Netlify:** Drag this root folder onto `https://app.netlify.com/drop` (or connect your GitHub repo with build command left blank and publish directory `.`), then attach your custom domain.
2. **Vercel:** Push to GitHub and import into Vercel as an **Other / Static** project (no build step required), then assign your domain.
