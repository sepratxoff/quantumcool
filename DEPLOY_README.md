# Mission: Quantum Willow! — Production Deployment Package
© 2026 DBB Capital Ventures LLC. All rights reserved.

## What's Inside
- `index.html` — Zero-CDN, school-firewall-proof production site (pre-compiled static CSS, inline SVG icons, native HiDPI canvas chart & confetti, zero external scripts).
- `og-preview.jpg` — 1200×630 OpenGraph / Twitter Card social link preview banner.
- `assets/hero-quantum-lab.jpg` & `assets/cosmic-earths.jpg` — Optimized static illustrations with immutable 1-year browser caching.
- `favicon.svg` & `apple-touch-icon.png` — Browser tab & iPad home-screen icons.
- `_headers` & `vercel.json` & `robots.txt` — Production security/caching configs for Netlify, Cloudflare Pages, and Vercel.

## 2-Minute Deploy Instructions
1. **Netlify (Fastest Drag & Drop):** Go to `app.netlify.com/drop`, drag the unzipped folder onto the page, then attach your custom domain under **Domain Management** (HTTPS provisions automatically).
2. **Vercel:** Push this folder to a GitHub repo (or run `npx vercel --prod` inside the folder) — no build command needed (`Output Directory: .`).
3. **Optional Final Social Tag Polish:** Once your custom domain is live (e.g. `https://quantumwillow.org`), you can optionally prefix `/og-preview.jpg` in `index.html` with your full `https://...` domain so strict SMS/LinkedIn crawlers resolve the absolute image URL immediately.
