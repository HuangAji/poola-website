# Poola Games Official Website (`poolagames.com`)

Zero-server, ultra-fast static studio website & multi-language SEO hub for **Poola Games**.

## Architecture & Performance
- **Zero framework JS overhead**: Built via zero-dependency `node scripts/build.mjs` → `dist/` (HTML + inline CSS + WebP images < 70 KB each, < 100 KB initial viewport payload).
- **Cloudflare Pages Ready**:
  - Build command: `node scripts/build.mjs`
  - Output directory: `dist`
- **Multi-language SEO built-in**: Generates `EN`, `ZH`, `JA`, `KO` routes with automatic `canonical`, `hreflang`, OpenGraph, Twitter Card, `VideoGame` + `FAQPage` JSON-LD, `sitemap.xml`, `robots.txt`, and Cloudflare `_headers`.

## Local Preview
```bash
node scripts/build.mjs
python3 -m http.server 8787 --directory dist
```

## Scaling to Future Games
1. Add the new game metadata to `data/games.json` and drop optimized `.webp` art into `public/assets/`.
2. For future interactive HTML5 Web demos (e.g. `Antique Puzzle` Chapter 1 or `Paper Traffic`), drop the static build into `public/demos/<slug>/` and link from the game page.
3. Run `node scripts/build.mjs` and push to GitHub — Cloudflare Pages deploys globally in ~5 seconds.
