import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIST = path.join(ROOT, "dist");
const PUBLIC = path.join(ROOT, "public");

const site = JSON.parse(fs.readFileSync(path.join(ROOT, "data/site.json"), "utf8"));
const games = JSON.parse(fs.readFileSync(path.join(ROOT, "data/games.json"), "utf8"));
const LOCALE_KEYS = Object.keys(site.locales);

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

// Copy static public/ into dist/
function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}
copyDir(PUBLIC, DIST);

function esc(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function appStoreLinkForLocale(lang) {
  const l = games.flagship.links;
  if (lang === "ja") return l.appStoreJP;
  if (lang === "ko") return l.appStoreKR;
  return l.appStoreUS;
}

function primaryPlayLinkForLocale(lang) {
  if (lang === "zh") return games.flagship.links.taptapCN;
  return appStoreLinkForLocale(lang);
}

function taptapLinkForLocale(lang) {
  return lang === "zh" ? games.flagship.links.taptapCN : games.flagship.links.taptap;
}

function routePath(lang, subPath = "/") {
  const prefix = site.locales[lang].prefix;
  if (subPath === "/") return prefix ? `${prefix}/` : "/";
  return `${prefix}${subPath}`;
}

function fullUrl(p) {
  return `${site.domain}${p}`;
}

function hreflangLinks(subPath) {
  const lines = LOCALE_KEYS.map((k) => {
    const loc = site.locales[k];
    return `  <link rel="alternate" hreflang="${loc.hreflang}" href="${fullUrl(routePath(k, subPath))}" />`;
  });
  lines.push(`  <link rel="alternate" hreflang="x-default" href="${fullUrl(routePath("en", subPath))}" />`);
  return lines.join("\n");
}

function langSwitcher(currentLang, subPath) {
  return `<div class="lang-pills" role="navigation" aria-label="Language">` +
    LOCALE_KEYS.map((k) => {
      const loc = site.locales[k];
      const active = k === currentLang ? " active" : "";
      return `<a class="lang-pill${active}" href="${routePath(k, subPath)}">${loc.label}</a>`;
    }).join("") +
    `</div>`;
}

const SHARED_CSS = `
:root {
  --bg: #ffffff;
  --paper: #f7f6f2;
  --ink: #141413;
  --muted: #5c5b57;
  --line: #e9e7e0;
  --coral: #e84c56;
  --orange: #ff6b2b;
  --lime: #e9f9bf;
  --sky: #dceeff;
  --sand: #efe9df;
  --radius-xl: 28px;
  --radius-lg: 20px;
  --font-display: "Plus Jakarta Sans", "Outfit", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans", "Apple SD Gothic Neo", sans-serif;
}
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font-display);
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}
a { color: inherit; text-decoration: none; }
img { max-width: 100%; height: auto; display: block; }
h1, h2, h3 { text-wrap: balance; }

/* Top Navbar */
.nav {
  position: sticky; top: 0; z-index: 40;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(20, 20, 19, 0.05);
}
.nav-inner {
  max-width: 1120px; margin: 0 auto;
  padding: 14px 20px;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
}
.brand {
  display: inline-flex; align-items: center;
  font-weight: 800; font-size: 21px; letter-spacing: -0.04em;
  color: var(--ink);
  transition: opacity .15s ease;
}
.brand:hover { opacity: 0.72; }
.nav-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.nav-link { font-size: 14px; font-weight: 600; color: var(--muted); padding: 6px 10px; border-radius: 999px; }
.nav-link:hover { color: var(--ink); background: var(--paper); }
.lang-pills { display: inline-flex; background: var(--paper); padding: 3px; border-radius: 999px; gap: 2px; }
.lang-pill { font-size: 12px; font-weight: 700; padding: 4px 9px; border-radius: 999px; color: var(--muted); }
.lang-pill.active { background: #fff; color: var(--ink); box-shadow: 0 1px 3px rgba(0,0,0,.08); }
.btn-pill {
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  background: var(--ink); color: #fff;
  padding: 10px 18px; border-radius: 999px;
  font-size: 14px; font-weight: 700; letter-spacing: -0.01em;
  border: 2px solid var(--ink); cursor: pointer;
  transition: transform .16s ease, box-shadow .16s ease, background .16s ease;
}
.btn-pill:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(20,20,19,.16); }
.btn-pill.ghost { background: #fff; color: var(--ink); border-color: var(--line); }
.btn-pill.ghost:hover { border-color: var(--ink); }
.btn-pill.sm { padding: 8px 14px; font-size: 13px; }

/* Container */
.wrap { max-width: 1120px; margin: 0 auto; padding: 0 20px; }

/* HERO — Sand Studio + Allo + Berd vibe */
.hero {
  position: relative;
  padding: 64px 0 56px;
  text-align: center;
}
.eyebrow {
  display: inline-block;
  font-size: 12px; font-weight: 800; letter-spacing: 0.12em;
  color: var(--muted); background: var(--paper);
  padding: 6px 14px; border-radius: 999px; margin-bottom: 18px;
}
.hero h1 {
  margin: 0 auto 16px;
  max-width: 780px;
  font-size: clamp(44px, 7.6vw, 86px);
  line-height: 0.98;
  font-weight: 800;
  letter-spacing: -0.045em;
}
html[lang="zh-Hans"] .hero h1 {
  max-width: 920px;
  font-size: clamp(36px, 5.8vw, 72px);
  line-height: 1.14;
  letter-spacing: -0.02em;
}
html[lang="ja"] .hero h1,
html[lang="ko"] .hero h1 {
  max-width: 900px;
  font-size: clamp(34px, 5.4vw, 68px);
  line-height: 1.15;
}
.hero-sub {
  margin: 0 auto 28px;
  max-width: 560px;
  font-size: clamp(16px, 2vw, 19px);
  line-height: 1.55;
  color: var(--muted);
}
.hero-actions { display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; margin-bottom: 44px; }

/* Centerpiece + Die-Cut Playful Stickers */
.stage {
  position: relative;
  max-width: 820px;
  margin: 0 auto;
  padding: 16px;
}
.hero-card {
  position: relative;
  background: #f3ede1;
  border-radius: 32px;
  overflow: hidden;
  border: 1px solid rgba(20,20,19,.07);
  box-shadow: 0 24px 60px rgba(20,20,19,.09);
}
.hero-card img.hero-img {
  width: 100%; height: auto; aspect-ratio: 1280 / 549; object-fit: cover;
}
.hero-card-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 14px;
  padding: 16px 22px; background: #fff; text-align: left;
  border-top: 1px solid var(--line);
}
.hero-card-meta { display: flex; align-items: center; gap: 14px; }
.game-icon-sm {
  width: 54px; height: 54px; border-radius: 14px;
  box-shadow: 0 6px 16px rgba(180,45,30,.22); flex-shrink: 0;
}
.hero-card-title { font-weight: 800; font-size: 18px; letter-spacing: -0.02em; }
.hero-card-desc { font-size: 13px; color: var(--muted); margin-top: 2px; }

/* Die-cut tactile text stickers + interactive confetti egg */
.sticker {
  position: absolute; z-index: 6;
  background: #fff; color: var(--ink);
  font-weight: 800; font-size: 16px; letter-spacing: -0.015em;
  padding: 11px 21px; border-radius: 999px;
  border: 5px solid #fff;
  box-shadow: 0 12px 26px rgba(0,0,0,.14), 0 0 0 1px rgba(0,0,0,.06);
  user-select: none;
  transition: transform .22s cubic-bezier(.22,1.4,.36,1), background .2s ease;
  cursor: default;
}
.sticker:hover { transform: scale(1.1) rotate(0deg) !important; }
.st-1 { top: -18px; left: -24px; background: #1e66ff; color: #fff; transform: rotate(-9deg); }
.st-2 { top: 20px; right: -28px; background: #e9f9bf; color: #1b3b09; transform: rotate(8deg); }
.st-3 { bottom: 92px; left: -30px; background: #ffe45e; color: #2b2100; transform: rotate(6deg); }
.st-circle {
  bottom: 84px; right: -30px;
  width: 96px; height: 96px; padding: 10px;
  border-radius: 50%;
  background: var(--orange); color: #fff;
  display: flex; align-items: center; justify-content: center; text-align: center;
  font-size: 13px; line-height: 1.28; font-weight: 900; letter-spacing: 0.02em;
  white-space: pre-line; word-break: keep-all;
  transform: rotate(-12deg);
  cursor: pointer; border: 5px solid #fff;
}
.confetti-piece {
  position: fixed; z-index: 120; pointer-events: none;
  will-change: transform, opacity;
}

/* Pastel Bento Grid (Sand Studio inspired) */
.section { padding: 56px 0; }
.section-head {
  text-align: center; margin-bottom: 30px;
}
.section-head h2 {
  margin: 0; font-size: clamp(28px, 4vw, 42px); font-weight: 800; letter-spacing: -0.035em;
}
.bento {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 18px;
}
.tile {
  border-radius: var(--radius-xl);
  padding: 28px;
  display: flex; flex-direction: column; justify-content: space-between;
  position: relative; overflow: hidden;
  transition: transform .2s ease;
}
.tile:hover { transform: translateY(-3px); }
.tile-tag {
  display: inline-block; align-self: flex-start;
  font-size: 11px; font-weight: 800; letter-spacing: 0.08em;
  padding: 4px 10px; border-radius: 999px;
  background: rgba(20,20,19,.08); margin-bottom: 12px;
}
.tile h3 {
  margin: 0 0 10px; font-size: clamp(24px, 3vw, 32px);
  line-height: 1.1; font-weight: 800; letter-spacing: -0.03em;
}
.tile p { margin: 0 0 18px; font-size: 15px; line-height: 1.55; opacity: 0.86; }
.span-7 { grid-column: span 7; }
.span-5 { grid-column: span 5; }
.span-6 { grid-column: span 6; }
.span-12 { grid-column: span 12; }

.tile-sand { background: var(--sand); }
.tile-coral { background: var(--coral); color: #fff; }
.tile-coral .tile-tag { background: rgba(255,255,255,.22); color: #fff; }
.tile-lime { background: var(--lime); }
.tile-sky { background: var(--sky); }

.featured-row { display: flex; align-items: center; gap: 20px; margin-top: 8px; }
.featured-icon-lg {
  width: 110px; height: 110px; border-radius: 26px; flex-shrink: 0;
  border: 5px solid #fff; box-shadow: 0 14px 30px rgba(150,35,20,.22);
  transform: rotate(-4deg); transition: transform .2s ease;
}
.tile-sand:hover .featured-icon-lg { transform: rotate(2deg) scale(1.04); }

.video-poster {
  position: relative; display: block; width: 100%; padding: 0;
  border-radius: 18px; overflow: hidden;
  background: #1c1917; aspect-ratio: 16 / 9; cursor: pointer;
  border: 3px solid rgba(255,255,255,.35);
}
.video-poster img { width: 100%; height: 100%; object-fit: cover; opacity: 0.92; transition: transform .3s ease; }
.video-poster:hover img { transform: scale(1.03); }
.play-badge {
  position: absolute; inset: 0; margin: auto;
  width: 64px; height: 64px; border-radius: 50%;
  background: #fff; color: var(--ink);
  display: grid; place-items: center; font-size: 22px;
  padding-left: 4px;
  box-shadow: 0 12px 28px rgba(0,0,0,.28);
  transition: transform .18s ease;
}
.video-poster:hover .play-badge { transform: scale(1.08); }
.play-label {
  position: absolute; left: 12px; bottom: 12px;
  background: rgba(20,20,19,.78); color: #fff;
  backdrop-filter: blur(8px);
  font-size: 12px; font-weight: 700; padding: 5px 11px; border-radius: 999px;
}

/* On-demand Video & Image Lightbox Modal */
.media-modal {
  position: fixed; inset: 0; z-index: 90;
  background: rgba(16, 16, 15, 0.84);
  backdrop-filter: blur(10px);
  display: flex; align-items: center; justify-content: center;
  padding: 28px;
}
.media-modal[hidden] { display: none; }
.media-modal-box {
  position: relative;
  display: inline-flex; align-items: center; justify-content: center;
  max-width: 90vw; max-height: 88vh;
}
.media-modal video {
  display: block;
  width: auto;
  height: min(84vh, 840px);
  max-width: 88vw;
  max-height: 84vh;
  object-fit: contain;
  border-radius: 20px; background: #000;
  box-shadow: 0 24px 64px rgba(0,0,0,.55);
  border: 2px solid rgba(255,255,255,.16);
}
.media-modal img.lightbox-img {
  max-height: 84vh; max-width: 90vw;
  width: auto; height: auto;
  border-radius: 22px;
  box-shadow: 0 24px 64px rgba(0,0,0,.55);
}
.media-modal-close {
  position: absolute; top: -16px; right: -16px; z-index: 2;
  width: 40px; height: 40px; border-radius: 50%;
  background: #fff; color: var(--ink); border: none;
  font-size: 20px; font-weight: 800; cursor: pointer;
  display: grid; place-items: center;
  box-shadow: 0 8px 20px rgba(0,0,0,.3);
}
.media-modal-close:hover { transform: scale(1.08); }

.upcoming-list { display: grid; gap: 10px; margin-top: 8px; }
.up-item {
  display: flex; align-items: center; gap: 14px;
  background: rgba(255,255,255,.78); padding: 12px 14px;
  border-radius: 16px; border: 2px solid #fff;
}
.up-emoji {
  width: 44px; height: 44px; border-radius: 12px;
  display: grid; place-items: center; font-size: 22px; flex-shrink: 0;
}
.up-name { font-weight: 800; font-size: 15px; }
.up-blurb { font-size: 13px; color: var(--muted); margin-top: 2px; line-height: 1.4; }

.social-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
.social-pill {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 8px 14px; border-radius: 999px;
  background: #fff; font-size: 13px; font-weight: 700;
  border: 2px solid #fff; box-shadow: 0 3px 10px rgba(0,0,0,.06);
  transition: transform .15s ease;
}
.social-pill:hover { transform: translateY(-2px); }
.s-dot { width: 8px; height: 8px; border-radius: 50%; }

/* Game Detail Page */
.game-hero { padding: 48px 0 32px; }
.game-hero-grid { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 32px; align-items: center; }
.badge-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
.mini-badge { background: var(--paper); padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 800; }
.game-title-lg { margin: 0 0 12px; font-size: clamp(38px, 6vw, 64px); line-height: 1; font-weight: 800; letter-spacing: -0.04em; }
.price-note { font-size: 13px; color: var(--muted); margin-top: 12px; }

/* Unstretched Screenshot Carousel */
.carousel-wrap { position: relative; }
.carousel-track {
  display: flex; gap: 18px;
  overflow-x: auto; scroll-snap-type: x mandatory;
  scroll-behavior: smooth;
  padding: 6px 4px 16px;
  scrollbar-width: none;
}
.carousel-track::-webkit-scrollbar { display: none; }
.carousel-slide {
  flex: 0 0 256px;
  scroll-snap-align: start;
  background: var(--paper);
  border-radius: 26px; overflow: hidden;
  border: 1px solid var(--line);
  box-shadow: 0 12px 28px rgba(20,20,19,.08);
  cursor: zoom-in;
  transition: transform .2s ease, box-shadow .2s ease;
}
.carousel-slide:hover {
  transform: translateY(-4px);
  box-shadow: 0 18px 36px rgba(20,20,19,.13);
}
.carousel-slide img {
  width: 100%; height: auto;
  aspect-ratio: 640 / 1387;
  object-fit: cover; display: block;
}
.carousel-controls {
  display: flex; align-items: center; justify-content: center; gap: 12px;
  margin-top: 12px;
}
.carousel-btn {
  width: 40px; height: 40px; border-radius: 50%;
  border: 2px solid var(--line); background: #fff; color: var(--ink);
  font-size: 20px; font-weight: 800; line-height: 1;
  display: grid; place-items: center; cursor: pointer;
  transition: border-color .15s ease, transform .15s ease;
}
.carousel-btn:hover { border-color: var(--ink); transform: scale(1.06); }
.carousel-dots { display: flex; gap: 7px; align-items: center; }
.carousel-dot {
  width: 8px; height: 8px; border-radius: 999px;
  background: #d5d3cb; border: none; padding: 0; cursor: pointer;
  transition: width .2s ease, background .2s ease;
}
.carousel-dot.active { width: 24px; background: var(--ink); }
.quote-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.quote-card { background: var(--paper); padding: 22px; border-radius: 22px; display: flex; flex-direction: column; justify-content: space-between; }
.quote-card p { margin: 0 0 14px; font-size: 15px; line-height: 1.55; font-weight: 600; }
.quote-author { font-size: 12px; color: var(--muted); font-weight: 700; }
.faq-list { max-width: 780px; margin: 0 auto; display: grid; gap: 12px; }
.faq-item { background: var(--paper); border-radius: 18px; padding: 18px 22px; }
.faq-item summary { font-weight: 800; font-size: 16px; cursor: pointer; }
.faq-item p { margin: 10px 0 0; font-size: 14px; line-height: 1.6; color: var(--muted); }

/* Footer */
footer {
  margin-top: 40px; border-top: 1px solid var(--line);
  padding: 28px 0 42px; color: var(--muted); font-size: 13px;
}
.footer-inner { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }

/* Responsive — Tablet & Mobile */
@media (max-width: 860px) {
  .span-7, .span-5, .span-6 { grid-column: span 12; }
  .game-hero-grid { grid-template-columns: 1fr; gap: 24px; }
  .carousel-slide { flex: 0 0 68vw; max-width: 248px; border-radius: 22px; }
  .quote-grid { grid-template-columns: 1fr; }
  .sticker { display: none; }
  .st-circle {
    display: flex;
    width: 68px; height: 68px; padding: 6px;
    top: -12px; right: 6px; bottom: auto;
    font-size: 11px; line-height: 1.2;
    border-width: 4px;
    transform: rotate(10deg);
  }
  .hero-card-bar { flex-direction: column; align-items: flex-start; }
}

@media (max-width: 720px) {
  body { -webkit-tap-highlight-color: transparent; }
  .wrap { padding: 0 16px; }

  /* Compact single-row sticky mobile navbar (~56px instead of 150px!) */
  .nav-inner {
    padding: 10px 14px;
    gap: 8px;
    flex-wrap: nowrap;
  }
  .brand {
    font-size: 18px;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .nav-right {
    gap: 6px;
    flex-wrap: nowrap;
    min-width: 0;
  }
  .nav-right .nav-link,
  .nav-right > .btn-pill {
    display: none;
  }
  .lang-pills {
    padding: 2px;
    gap: 1px;
    flex-shrink: 0;
  }
  .lang-pill {
    font-size: 11px;
    padding: 5px 7px;
    white-space: nowrap;
  }

  /* Hero mobile rhythm */
  .hero { padding: 28px 0 32px; }
  .eyebrow { font-size: 11px; padding: 5px 12px; margin-bottom: 14px; }
  .hero h1 { font-size: clamp(34px, 9.5vw, 46px); line-height: 1.04; margin-bottom: 12px; }
  html[lang="zh-Hans"] .hero h1 { font-size: clamp(30px, 8.6vw, 40px); line-height: 1.16; }
  html[lang="ja"] .hero h1,
  html[lang="ko"] .hero h1 { font-size: clamp(28px, 8vw, 38px); line-height: 1.18; }
  .hero-sub { font-size: 15px; line-height: 1.55; margin-bottom: 22px; }
  .hero-actions { gap: 8px; margin-bottom: 28px; }
  .btn-pill { padding: 11px 16px; font-size: 14px; min-height: 44px; }
  .btn-pill.sm { padding: 8px 13px; font-size: 13px; min-height: 38px; }

  /* Hero card + stage */
  .stage { padding: 14px 0 0; }
  .hero-card { border-radius: 24px; }
  .hero-card-bar { padding: 14px 16px; gap: 12px; }
  .game-icon-sm { width: 48px; height: 48px; border-radius: 12px; }
  .hero-card-title { font-size: 17px; }
  .hero-card-desc { font-size: 12.5px; }

  /* Bento sections */
  .section { padding: 32px 0; }
  .section-head { margin-bottom: 20px; }
  .section-head h2 { font-size: 26px; }
  .bento { gap: 14px; }
  .tile { padding: 22px 18px; border-radius: 22px; }
  .tile:hover { transform: none; }
  .tile h3 { font-size: 23px; margin-bottom: 8px; }
  .tile p { font-size: 14px; margin-bottom: 14px; }
  .featured-row { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 14px; }
  .featured-icon-lg { width: 76px; height: 76px; border-radius: 18px; border-width: 4px; }
  .up-item { padding: 10px 12px; gap: 12px; border-radius: 14px; }
  .up-emoji { width: 40px; height: 40px; font-size: 20px; }
  .social-pill { padding: 8px 12px; font-size: 12.5px; }
  .play-badge { width: 54px; height: 54px; font-size: 19px; }

  /* Game detail page */
  .game-hero { padding: 20px 0 24px; }
  .game-title-lg { font-size: clamp(32px, 9vw, 44px); }
  .badge-row { gap: 6px; margin-bottom: 12px; }
  .mini-badge { font-size: 11.5px; padding: 5px 10px; }
  .carousel-track { gap: 12px; padding: 4px 2px 12px; -webkit-overflow-scrolling: touch; }
  .carousel-slide:hover { transform: none; }
  .quote-card { padding: 18px; border-radius: 18px; }
  .faq-item { padding: 15px 16px; border-radius: 16px; }
  .faq-item summary { font-size: 15px; }

  /* Lightbox modal on mobile */
  .media-modal { padding: 16px; }
  .media-modal-box { max-width: 94vw; max-height: 82dvh; }
  .media-modal video {
    width: auto; height: auto;
    max-width: 92vw; max-height: 76dvh;
    border-radius: 16px;
  }
  .media-modal img.lightbox-img {
    max-width: 92vw; max-height: 78dvh;
    border-radius: 16px;
  }
  .media-modal-close {
    top: 10px; right: 10px;
    width: 36px; height: 36px; font-size: 18px;
    background: rgba(255, 255, 255, 0.94);
  }

  /* Footer */
  footer { margin-top: 24px; padding: 22px 0 calc(28px + env(safe-area-inset-bottom)); }
  .footer-inner { flex-direction: column; align-items: flex-start; gap: 10px; }
}

@media (max-width: 374px) {
  .brand { font-size: 16px; }
  .lang-pill { font-size: 10.5px; padding: 4px 5.5px; }
}
`;

const SHARED_JS = `
function spawnConfetti(el) {
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const colors = ["#ff6b2b", "#1e66ff", "#ffe45e", "#e84c56", "#34d399", "#a78bfa", "#fb7185", "#141413"];
  for (let i = 0; i < 34; i++) {
    const p = document.createElement("span");
    p.className = "confetti-piece";
    const isCircle = i % 4 === 0;
    const w = isCircle ? 8 : (6 + Math.random() * 6);
    const h = isCircle ? 8 : (10 + Math.random() * 8);
    p.style.width = w + "px";
    p.style.height = h + "px";
    p.style.borderRadius = isCircle ? "50%" : "2px";
    p.style.background = colors[i % colors.length];
    p.style.left = cx + "px";
    p.style.top = cy + "px";
    document.body.appendChild(p);
    const angle = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.35;
    const speed = 75 + Math.random() * 145;
    const dx = Math.cos(angle) * speed;
    const dy = Math.sin(angle) * speed - 65;
    const spin = (Math.random() > 0.5 ? 1 : -1) * (240 + Math.random() * 420);
    const dur = 680 + Math.random() * 380;
    p.animate([
      { transform: "translate(-50%, -50%) scale(0.4) rotate(0deg)", opacity: 1 },
      { transform: "translate(calc(-50% + " + (dx * 0.72) + "px), calc(-50% + " + (dy * 0.78) + "px)) scale(1.1) rotate(" + (spin * 0.55) + "deg)", opacity: 1, offset: 0.45 },
      { transform: "translate(calc(-50% + " + dx + "px), calc(-50% + " + (dy + 130) + "px)) scale(0.75) rotate(" + spin + "deg)", opacity: 0 }
    ], { duration: dur, easing: "cubic-bezier(.16,.84,.44,1)", fill: "forwards" }).onfinish = () => p.remove();
  }
}

document.addEventListener("click", (e) => {
  const s = e.target.closest("[data-sticker-egg]");
  if (s) {
    spawnConfetti(s);
    const next = s.dataset.clickedText || "HEHE!";
    if (s.textContent !== next) {
      s.dataset.origText = s.textContent;
      s.textContent = next;
      s.style.background = "#141413";
      s.style.transform = "rotate(10deg) scale(1.12)";
    } else {
      s.textContent = s.dataset.origText || "DON'T\\nCLICK";
      s.style.background = "#ff6b2b";
      s.style.transform = "rotate(-12deg)";
    }
    return;
  }

  const art = e.target.closest("[data-art-wiggle]");
  if (art) {
    art.animate([
      { transform: getComputedStyle(art).transform },
      { transform: "scale(1.22) rotate(12deg)" },
      { transform: "scale(1.06) rotate(-8deg)" },
      { transform: getComputedStyle(art).transform }
    ], { duration: 420, easing: "cubic-bezier(.22,1.4,.36,1)" });
    return;
  }

  const vBtn = e.target.closest("[data-open-video]");
  if (vBtn) {
    const modal = document.getElementById("videoModal");
    const vid = document.getElementById("modalVideo");
    if (modal && vid) {
      vid.src = vBtn.dataset.openVideo;
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      vid.play().catch(() => {});
    }
    return;
  }

  const zImg = e.target.closest("[data-zoom-src]");
  if (zImg) {
    const modal = document.getElementById("imgModal");
    const img = document.getElementById("modalImg");
    if (modal && img) {
      img.src = zImg.dataset.zoomSrc;
      img.alt = zImg.dataset.zoomAlt || "";
      modal.hidden = false;
      document.body.style.overflow = "hidden";
    }
    return;
  }

  if (e.target.closest("[data-close-modal]") || e.target.classList.contains("media-modal")) {
    closeModals();
  }
});

function closeModals() {
  const vm = document.getElementById("videoModal");
  const vid = document.getElementById("modalVideo");
  if (vm && !vm.hidden) {
    if (vid) { vid.pause(); vid.removeAttribute("src"); vid.load(); }
    vm.hidden = true;
  }
  const im = document.getElementById("imgModal");
  if (im && !im.hidden) im.hidden = true;
  document.body.style.overflow = "";
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModals();
});

document.querySelectorAll("[data-carousel]").forEach((wrap) => {
  const track = wrap.querySelector(".carousel-track");
  const slides = [...wrap.querySelectorAll(".carousel-slide")];
  const dots = [...wrap.querySelectorAll(".carousel-dot")];
  const prev = wrap.querySelector("[data-carousel-prev]");
  const next = wrap.querySelector("[data-carousel-next]");
  if (!track || !slides.length) return;
  const step = () => (slides[0].getBoundingClientRect().width || 256) + 18;
  const updateDots = () => {
    const idx = Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / step())));
    dots.forEach((d, i) => d.classList.toggle("active", i === idx));
  };
  prev?.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
  next?.addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));
  dots.forEach((d, i) => d.addEventListener("click", () => track.scrollTo({ left: i * step(), behavior: "smooth" })));
  track.addEventListener("scroll", updateDots, { passive: true });
});
`;

function renderShell({ lang, subPath, title, desc, ogImage, jsonLd, body }) {
  const loc = site.locales[lang];
  const canonical = fullUrl(routePath(lang, subPath));
  const gameUrl = routePath(lang, `/games/${games.flagship.slug}/`);
  const storeUrl = primaryPlayLinkForLocale(lang);

  return `<!doctype html>
<html lang="${loc.htmlLang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <link rel="canonical" href="${canonical}" />
${hreflangLinks(subPath)}
  <link rel="icon" type="image/png" href="/assets/favicon-192.png" />
  <link rel="apple-touch-icon" href="/assets/favicon-192.png" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${esc(site.brand)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="${fullUrl(ogImage)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content="@PoolaGames" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(desc)}" />
  <meta name="twitter:image" content="${fullUrl(ogImage)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;700;800&display=swap" rel="stylesheet" />
  <style>${SHARED_CSS}</style>
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
  <header class="nav">
    <div class="nav-inner">
      <a class="brand" href="${routePath(lang, "/")}">Poola Games</a>
      <div class="nav-right">
        <a class="nav-link" href="${gameUrl}">${esc(loc.navGames)}</a>
        <a class="nav-link" href="${games.flagship.links.pressKit}" target="_blank" rel="noopener">${esc(loc.navPress)}</a>
        ${langSwitcher(lang, subPath)}
        <a class="btn-pill sm" href="${storeUrl}" target="_blank" rel="noopener">${esc(loc.navCta)}</a>
      </div>
    </div>
  </header>
  <main>${body}</main>
  <footer>
    <div class="wrap footer-inner">
      <div>${esc(loc.footerCopy)}</div>
      <div style="display:flex;gap:16px;flex-wrap:wrap;">
        <a href="${games.flagship.links.pressKit}" target="_blank" rel="noopener">${esc(loc.pressKitLabel)}</a>
        <a href="${games.flagship.links.privacy}" target="_blank" rel="noopener">${esc(loc.privacyLabel)}</a>
        <a href="${games.flagship.links.support}" target="_blank" rel="noopener">${esc(loc.supportLabel)}</a>
        <a href="mailto:${site.email}">${site.email}</a>
      </div>
    </div>
  </footer>
  <div class="media-modal" id="videoModal" hidden role="dialog" aria-modal="true" aria-label="Gameplay video">
    <div class="media-modal-box">
      <button type="button" class="media-modal-close" data-close-modal aria-label="Close">×</button>
      <video id="modalVideo" controls playsinline preload="none"></video>
    </div>
  </div>
  <div class="media-modal" id="imgModal" hidden role="dialog" aria-modal="true" aria-label="Screenshot preview">
    <div class="media-modal-box">
      <button type="button" class="media-modal-close" data-close-modal aria-label="Close">×</button>
      <img id="modalImg" class="lightbox-img" src="" alt="" />
    </div>
  </div>
  <script>${SHARED_JS}</script>
</body>
</html>`;
}

function buildHomePage(lang) {
  const loc = site.locales[lang];
  const g = games.flagship;
  const gi = g.i18n[lang];
  const storeUrl = appStoreLinkForLocale(lang);
  const primaryUrl = primaryPlayLinkForLocale(lang);
  const taptapUrl = taptapLinkForLocale(lang);
  const gameUrl = routePath(lang, `/games/${g.slug}/`);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "name": site.brand,
        "url": site.domain,
        "logo": fullUrl("/assets/favicon-192.png"),
        "email": site.email,
        "sameAs": site.socials.map((s) => s.url)
      },
      {
        "@type": "WebSite",
        "name": site.brand,
        "url": fullUrl(routePath(lang, "/")),
        "inLanguage": loc.htmlLang
      }
    ]
  };

  const upcomingHtml = games.upcoming.map((u) => `
    <div class="up-item">
      <div class="up-emoji" style="background:${u.color}">${u.emoji}</div>
      <div>
        <div class="up-name">${esc(u.title[lang])}</div>
        <div class="up-blurb">${esc(u.blurb[lang])}</div>
      </div>
    </div>`).join("");

  const socialsHtml = site.socials.map((s) => `
    <a class="social-pill" href="${s.url}" target="_blank" rel="noopener">
      <span class="s-dot" style="background:${s.color}"></span>${esc(s.name)} ↗
    </a>`).join("");

  const body = `
  <section class="hero">
    <div class="wrap">
      <span class="eyebrow">${esc(loc.heroEyebrow)}</span>
      <h1>${esc(loc.heroTitle)}</h1>
      <p class="hero-sub">${esc(loc.heroSub)}</p>
      <div class="hero-actions">
        <a class="btn-pill" href="${primaryUrl}" target="_blank" rel="noopener">${esc(loc.heroPrimaryCta)}</a>
        ${lang === "zh" ? `<a class="btn-pill ghost" href="${storeUrl}" target="_blank" rel="noopener">${esc(loc.heroIosAltCta || "iOS 海外版 ↗")}</a>` : ""}
        <a class="btn-pill ghost" href="${gameUrl}">${esc(loc.heroSecondaryCta)}</a>
      </div>
      <div class="stage">
        <div class="sticker st-1">${esc(gi.badges[0])}</div>
        <div class="sticker st-2">${esc(gi.badges[1])}</div>
        <div class="sticker st-3">${esc(gi.badges[2])}</div>
        <button type="button" class="sticker st-circle" data-sticker-egg="1" data-clicked-text="${esc(loc.stickerClicked)}">${esc(loc.stickerDontClick)}</button>
        <div class="hero-card">
          <a href="${gameUrl}">
            <img class="hero-img" src="${g.heroImage}" width="1280" height="549" alt="${esc(gi.name)} — ${esc(gi.subtitle)}" fetchpriority="high" />
          </a>
          <div class="hero-card-bar">
            <div class="hero-card-meta">
              <img class="game-icon-sm" src="${g.icon}" width="54" height="54" alt="${esc(gi.name)} icon" />
              <div>
                <div class="hero-card-title">${esc(gi.name)}</div>
                <div class="hero-card-desc">${esc(gi.subtitle)}</div>
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${lang === "zh"
                ? `<a class="btn-pill sm" href="${taptapUrl}" target="_blank" rel="noopener">TapTap 国内版 ↗</a><a class="btn-pill ghost sm" href="${storeUrl}" target="_blank" rel="noopener">iOS 海外版 ↗</a>`
                : `<a class="btn-pill sm" href="${storeUrl}" target="_blank" rel="noopener">${esc(loc.bentoFeaturedBtn)} ↗</a>`}
              <a class="btn-pill ghost sm" href="${gameUrl}">${esc(loc.bentoFeaturedMore)}</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="games">
    <div class="wrap">
      <div class="section-head">
        <h2>${esc(loc.bentoHeading)}</h2>
      </div>
      <div class="bento">
        <article class="tile tile-sand span-7">
          <div>
            <span class="tile-tag">${esc(loc.bentoFeaturedTag)}</span>
            <h3>${esc(loc.bentoFeaturedTitle)}</h3>
            <p>${esc(loc.bentoFeaturedCopy)}</p>
          </div>
          <div class="featured-row">
            <img class="featured-icon-lg" src="${g.icon}" width="110" height="110" alt="${esc(gi.name)} App Icon" loading="lazy" />
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              ${lang === "zh"
                ? `<a class="btn-pill" href="${taptapUrl}" target="_blank" rel="noopener">TapTap 国内版 ↗</a><a class="btn-pill ghost" href="${storeUrl}" target="_blank" rel="noopener">iOS 海外版 ↗</a>`
                : `<a class="btn-pill" href="${storeUrl}" target="_blank" rel="noopener">${esc(loc.bentoFeaturedBtn)} ↗</a>`}
              <a class="btn-pill ghost" href="${gameUrl}">${esc(loc.bentoFeaturedMore)} →</a>
            </div>
          </div>
        </article>

        <article class="tile tile-coral span-5">
          <div>
            <span class="tile-tag">${esc(loc.bentoVideoTag)}</span>
            <h3>${esc(loc.bentoVideoTitle)}</h3>
            <p>${esc(loc.bentoVideoCopy)}</p>
          </div>
          <button type="button" class="video-poster" data-open-video="${g.previewVideos[lang] || g.previewVideos.en}" aria-label="${esc(loc.bentoVideoBtn)}">
            <img src="${g.heroImage}" width="640" height="360" alt="${esc(gi.name)} gameplay preview" loading="lazy" />
            <span class="play-badge">▶</span>
            <span class="play-label">${esc(loc.bentoVideoBtn)}</span>
          </button>
        </article>

        <article class="tile tile-lime span-6">
          <div>
            <span class="tile-tag">${esc(loc.bentoNextTag)}</span>
            <h3>${esc(loc.bentoNextTitle)}</h3>
            <p>${esc(loc.bentoNextCopy)}</p>
          </div>
          <div class="upcoming-list">${upcomingHtml}</div>
        </article>

        <article class="tile tile-sky span-6">
          <div>
            <span class="tile-tag">${esc(loc.bentoHumanTag)}</span>
            <h3>${esc(loc.bentoHumanTitle)}</h3>
            <p>${esc(loc.bentoHumanCopy)}</p>
          </div>
          <div>
            <div class="social-pills">${socialsHtml}</div>
            <div style="margin-top:16px;font-size:13px;font-weight:700;">
              <a href="mailto:${site.email}" style="text-decoration:underline;">${site.email}</a>
              &nbsp;·&nbsp;
              <a href="${g.links.pressKit}" target="_blank" rel="noopener" style="text-decoration:underline;">${esc(loc.pressKitLabel)} ↗</a>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>`;

  return renderShell({
    lang,
    subPath: "/",
    title: loc.siteTitle,
    desc: loc.siteDesc,
    ogImage: g.ogImage,
    jsonLd,
    body
  });
}

function buildGamePage(lang) {
  const loc = site.locales[lang];
  const g = games.flagship;
  const gi = g.i18n[lang];
  const subPath = `/games/${g.slug}/`;
  const storeUrl = appStoreLinkForLocale(lang);
  const taptapUrl = taptapLinkForLocale(lang);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "VideoGame",
        "name": gi.name,
        "alternateName": "Antique Puzzle",
        "description": gi.seoDesc,
        "genre": ["Puzzle", "Casual", "3D Jigsaw"],
        "gamePlatform": "iOS",
        "operatingSystem": "iOS",
        "applicationCategory": "GameApplication",
        "datePublished": g.releaseDate,
        "url": fullUrl(routePath(lang, subPath)),
        "image": fullUrl(g.ogImage),
        "author": { "@type": "Organization", "name": site.brand, "url": site.domain },
        "publisher": { "@type": "Organization", "name": site.brand, "url": site.domain },
        "offers": {
          "@type": "Offer",
          "price": "0",
          "priceCurrency": "USD",
          "availability": "https://schema.org/InStock",
          "url": storeUrl
        }
      },
      {
        "@type": "FAQPage",
        "mainEntity": gi.faqs.map((f) => ({
          "@type": "Question",
          "name": f.q,
          "acceptedAnswer": { "@type": "Answer", "text": f.a }
        }))
      }
    ]
  };

  const featuresHtml = gi.features.map((f) => `
    <article class="tile span-6" style="background:${f.color}">
      <div>
        <span class="tile-tag">${esc(f.tag)}</span>
        <h3>${esc(f.title)}</h3>
        <p style="margin-bottom:0">${esc(f.body)}</p>
      </div>
    </article>`).join("");

  const screensHtml = g.screenshots.map((src, idx) => `
    <div class="carousel-slide" data-zoom-src="${src}" data-zoom-alt="${esc(gi.name)} screenshot ${idx + 1}">
      <img src="${src}" width="640" height="1387" alt="${esc(gi.name)} screenshot ${idx + 1}" loading="lazy" />
    </div>`).join("");
  const dotsHtml = g.screenshots.map((_, idx) => `
    <button type="button" class="carousel-dot${idx === 0 ? " active" : ""}" aria-label="Slide ${idx + 1}"></button>`).join("");

  const quotesHtml = gi.testimonials.map((t) => `
    <blockquote class="quote-card" style="margin:0;">
      <p>“${esc(t.quote)}”</p>
      <div class="quote-author">— ${esc(t.author)}</div>
    </blockquote>`).join("");

  const faqsHtml = gi.faqs.map((f, idx) => `
    <details class="faq-item"${idx === 0 ? " open" : ""}>
      <summary>${esc(f.q)}</summary>
      <p>${esc(f.a)}</p>
    </details>`).join("");

  const body = `
  <section class="game-hero">
    <div class="wrap">
      <div style="margin-bottom:20px;">
        <a class="nav-link" style="padding-left:0;" href="${routePath(lang, "/")}">${esc(loc.backHome)}</a>
      </div>
      <div class="game-hero-grid">
        <div>
          <div class="badge-row">
            ${gi.badges.map((b) => `<span class="mini-badge">${esc(b)}</span>`).join("")}
          </div>
          <h1 class="game-title-lg">${esc(gi.name)}</h1>
          <p style="font-size:18px;line-height:1.55;color:var(--muted);margin:0 0 22px;">${esc(gi.tagline)}</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            ${lang === "zh"
              ? `<a class="btn-pill" href="${taptapUrl}" target="_blank" rel="noopener">TapTap 国内版 ↗</a><a class="btn-pill ghost" href="${storeUrl}" target="_blank" rel="noopener">App Store (iOS 海外版) ↗</a>`
              : `<a class="btn-pill" href="${storeUrl}" target="_blank" rel="noopener">App Store (iPhone) ↗</a><a class="btn-pill ghost" href="${taptapUrl}" target="_blank" rel="noopener">TapTap ↗</a>`}
            <button type="button" class="btn-pill ghost" data-open-video="${g.previewVideos[lang] || g.previewVideos.en}">▶ ${esc(loc.bentoVideoBtn)}</button>
            <a class="btn-pill ghost" href="${g.links.itch}" target="_blank" rel="noopener">itch.io ↗</a>
          </div>
          <div class="price-note">${esc(gi.priceNote)}</div>
        </div>
        <div class="hero-card">
          <img class="hero-img" src="${g.heroImage}" width="1280" height="549" alt="${esc(gi.name)} 3D artifact restoration" fetchpriority="high" />
          <div class="hero-card-bar">
            <div class="hero-card-meta">
              <img class="game-icon-sm" src="${g.icon}" width="54" height="54" alt="${esc(gi.name)} icon" />
              <div>
                <div class="hero-card-title">${esc(gi.name)}</div>
                <div class="hero-card-desc">${esc(gi.subtitle)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="section-head"><h2>${esc(loc.gameFeaturesTitle)}</h2></div>
      <div class="bento">${featuresHtml}</div>
    </div>
  </section>

  <section class="section" id="screens">
    <div class="wrap">
      <div class="section-head"><h2>${esc(loc.gameScreensTitle)}</h2></div>
      <div class="carousel-wrap" data-carousel="1">
        <div class="carousel-track">${screensHtml}</div>
        <div class="carousel-controls">
          <button type="button" class="carousel-btn" data-carousel-prev aria-label="Previous">‹</button>
          <div class="carousel-dots">${dotsHtml}</div>
          <button type="button" class="carousel-btn" data-carousel-next aria-label="Next">›</button>
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="section-head"><h2>${esc(loc.gameReviewsTitle)}</h2></div>
      <div class="quote-grid">${quotesHtml}</div>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="section-head"><h2>${esc(loc.gameFaqTitle)}</h2></div>
      <div class="faq-list">${faqsHtml}</div>
    </div>
  </section>`;

  return renderShell({
    lang,
    subPath,
    title: gi.seoTitle,
    desc: gi.seoDesc,
    ogImage: g.ogImage,
    jsonLd,
    body
  });
}

// Write all localized HTML pages
const sitemapUrls = [];

for (const lang of LOCALE_KEYS) {
  const homeDir = path.join(DIST, site.locales[lang].prefix.replace(/^\//, ""));
  fs.mkdirSync(homeDir, { recursive: true });
  fs.writeFileSync(path.join(homeDir, "index.html"), buildHomePage(lang), "utf8");
  sitemapUrls.push({ loc: fullUrl(routePath(lang, "/")), subPath: "/" });

  const gameSub = `/games/${games.flagship.slug}/`;
  const gameDir = path.join(DIST, routePath(lang, gameSub).replace(/^\//, ""));
  fs.mkdirSync(gameDir, { recursive: true });
  fs.writeFileSync(path.join(gameDir, "index.html"), buildGamePage(lang), "utf8");
  sitemapUrls.push({ loc: fullUrl(routePath(lang, gameSub)), subPath: gameSub });
}

// Generate sitemap.xml with full hreflang annotations
const today = new Date().toISOString().slice(0, 10);
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemapUrls.map((u) => {
  const alts = LOCALE_KEYS.map((k) =>
    `    <xhtml:link rel="alternate" hreflang="${site.locales[k].hreflang}" href="${fullUrl(routePath(k, u.subPath))}" />`
  ).join("\n");
  return `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
${alts}
  </url>`;
}).join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(DIST, "sitemap.xml"), sitemapXml, "utf8");

// robots.txt
fs.writeFileSync(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site.domain}/sitemap.xml\n`, "utf8");

// Cloudflare Pages _headers for blazing-fast edge caching + security
fs.writeFileSync(path.join(DIST, "_headers"), `/assets/*
  Cache-Control: public, max-age=31536000, immutable

/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
`, "utf8");

console.log(`Built ${sitemapUrls.length} localized pages + sitemap.xml + robots.txt + _headers into ${DIST}`);
