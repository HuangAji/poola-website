#!/usr/bin/env python3
"""Zero-dependency static site & multilingual SEO builder for poolagames.com."""
import html
import json
import shutil
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
PUBLIC = ROOT / "public"

site = json.loads((ROOT / "data/site.json").read_text("utf-8"))
games = json.loads((ROOT / "data/games.json").read_text("utf-8"))
LOCALE_KEYS = list(site["locales"].keys())

if DIST.exists():
    shutil.rmtree(DIST)
DIST.mkdir(parents=True, exist_ok=True)
if PUBLIC.exists():
    shutil.copytree(PUBLIC, DIST, dirs_exist_ok=True)

esc = lambda s: html.escape(str(s), quote=True)

def app_store_link(lang: str) -> str:
    links = games["flagship"]["links"]
    if lang == "ja":
        return links["appStoreJP"]
    if lang == "ko":
        return links["appStoreKR"]
    return links["appStoreUS"]

def primary_play_link(lang: str) -> str:
    if lang == "zh":
        return games["flagship"]["links"]["taptapCN"]
    return app_store_link(lang)

def taptap_link(lang: str) -> str:
    links = games["flagship"]["links"]
    return links["taptapCN"] if lang == "zh" else links["taptap"]

def route_path(lang: str, sub: str = "/") -> str:
    prefix = site["locales"][lang]["prefix"]
    if sub == "/":
        return f"{prefix}/" if prefix else "/"
    return f"{prefix}{sub}"

def full_url(p: str) -> str:
    return f"{site['domain']}{p}"

def hreflang_tags(sub: str) -> str:
    lines = [
        f'  <link rel="alternate" hreflang="{site["locales"][k]["hreflang"]}" href="{full_url(route_path(k, sub))}" />'
        for k in LOCALE_KEYS
    ]
    lines.append(f'  <link rel="alternate" hreflang="x-default" href="{full_url(route_path("en", sub))}" />')
    return "\n".join(lines)

def lang_switcher(current_lang: str, sub: str) -> str:
    pills = []
    for k in LOCALE_KEYS:
        active = " active" if k == current_lang else ""
        pills.append(f'<a class="lang-pill{active}" href="{route_path(k, sub)}">{esc(site["locales"][k]["label"])}</a>')
    return '<div class="lang-pills" role="navigation" aria-label="Language">' + "".join(pills) + "</div>"

# Extract SHARED_CSS and SHARED_JS from scripts/build.mjs to keep single source of truth!
mjs_text = (ROOT / "scripts/build.mjs").read_text("utf-8")
def extract_template_const(src: str, name: str) -> str:
    marker = f"const {name} = `"
    i = src.index(marker) + len(marker)
    j = src.index("`;", i)
    return src[i:j]

SHARED_CSS = extract_template_const(mjs_text, "SHARED_CSS")
SHARED_JS = extract_template_const(mjs_text, "SHARED_JS")

def render_shell(*, lang, sub_path, title, desc, og_image, json_ld, body):
    loc = site["locales"][lang]
    canonical = full_url(route_path(lang, sub_path))
    game_url = route_path(lang, f"/games/{games['flagship']['slug']}/")
    store_url = primary_play_link(lang)
    g = games["flagship"]
    return f"""<!doctype html>
<html lang="{loc['htmlLang']}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(desc)}" />
  <link rel="canonical" href="{canonical}" />
{hreflang_tags(sub_path)}
  <link rel="icon" type="image/png" href="/assets/favicon-192.png" />
  <link rel="apple-touch-icon" href="/assets/favicon-192.png" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="{esc(site['brand'])}" />
  <meta property="og:title" content="{esc(title)}" />
  <meta property="og:description" content="{esc(desc)}" />
  <meta property="og:url" content="{canonical}" />
  <meta property="og:image" content="{full_url(og_image)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content="@PoolaGames" />
  <meta name="twitter:title" content="{esc(title)}" />
  <meta name="twitter:description" content="{esc(desc)}" />
  <meta name="twitter:image" content="{full_url(og_image)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;700;800&display=swap" rel="stylesheet" />
  <style>{SHARED_CSS}</style>
  <script type="application/ld+json">{json.dumps(json_ld, ensure_ascii=False)}</script>
</head>
<body>
  <header class="nav">
    <div class="nav-inner">
      <a class="brand" href="{route_path(lang, '/')}">Poola Games</a>
      <div class="nav-right">
        <a class="nav-link" href="{game_url}">{esc(loc['navGames'])}</a>
        <a class="nav-link" href="{g['links']['pressKit']}" target="_blank" rel="noopener">{esc(loc['navPress'])}</a>
        {lang_switcher(lang, sub_path)}
        <a class="btn-pill sm" href="{store_url}" target="_blank" rel="noopener">{esc(loc['navCta'])}</a>
      </div>
    </div>
  </header>
  <main>{body}</main>
  <footer>
    <div class="wrap footer-inner">
      <div>{esc(loc['footerCopy'])}</div>
      <div style="display:flex;gap:16px;flex-wrap:wrap;">
        <a href="{g['links']['pressKit']}" target="_blank" rel="noopener">{esc(loc['pressKitLabel'])}</a>
        <a href="{g['links']['privacy']}" target="_blank" rel="noopener">{esc(loc['privacyLabel'])}</a>
        <a href="{g['links']['support']}" target="_blank" rel="noopener">{esc(loc['supportLabel'])}</a>
        <a href="mailto:{site['email']}">{site['email']}</a>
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
  <script>{SHARED_JS}</script>
</body>
</html>"""

def build_home(lang: str) -> str:
    loc = site["locales"][lang]
    g = games["flagship"]
    gi = g["i18n"][lang]
    store_url = app_store_link(lang)
    primary_url = primary_play_link(lang)
    taptap_url = taptap_link(lang)
    game_url = route_path(lang, f"/games/{g['slug']}/")

    json_ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Organization",
                "name": site["brand"],
                "url": site["domain"],
                "logo": full_url("/assets/favicon-192.png"),
                "email": site["email"],
                "sameAs": [s["url"] for s in site["socials"]],
            },
            {
                "@type": "WebSite",
                "name": site["brand"],
                "url": full_url(route_path(lang, "/")),
                "inLanguage": loc["htmlLang"],
            },
        ],
    }

    upcoming_html = "".join(
        f"""<div class="up-item">
          <div class="up-emoji" style="background:{u['color']}">{u['emoji']}</div>
          <div>
            <div class="up-name">{esc(u['title'][lang])}</div>
            <div class="up-blurb">{esc(u['blurb'][lang])}</div>
          </div>
        </div>"""
        for u in games["upcoming"]
    )

    socials_html = "".join(
        f'<a class="social-pill" href="{s["url"]}" target="_blank" rel="noopener"><span class="s-dot" style="background:{s["color"]}"></span>{esc(s["name"])} ↗</a>'
        for s in site["socials"]
    )

    body = f"""
  <section class="hero">
    <div class="wrap">
      <span class="eyebrow">{esc(loc['heroEyebrow'])}</span>
      <h1>{esc(loc['heroTitle'])}</h1>
      <p class="hero-sub">{esc(loc['heroSub'])}</p>
      <div class="hero-actions">
        <a class="btn-pill" href="{primary_url}" target="_blank" rel="noopener">{esc(loc['heroPrimaryCta'])}</a>
        {f'<a class="btn-pill ghost" href="{store_url}" target="_blank" rel="noopener">{esc(loc.get("heroIosAltCta", "iOS 海外版 ↗"))}</a>' if lang == "zh" else ""}
        <a class="btn-pill ghost" href="{game_url}">{esc(loc['heroSecondaryCta'])}</a>
      </div>
      <div class="stage">
        <div class="sticker st-1">{esc(gi['badges'][0])}</div>
        <div class="sticker st-2">{esc(gi['badges'][1])}</div>
        <div class="sticker st-3">{esc(gi['badges'][2])}</div>
        <button type="button" class="sticker st-circle" data-sticker-egg="1" data-clicked-text="{esc(loc['stickerClicked'])}">{esc(loc['stickerDontClick'])}</button>
        <div class="hero-card">
          <a href="{game_url}">
            <img class="hero-img" src="{g['heroImage']}" width="1280" height="549" alt="{esc(gi['name'])} — {esc(gi['subtitle'])}" fetchpriority="high" />
          </a>
          <div class="hero-card-bar">
            <div class="hero-card-meta">
              <img class="game-icon-sm" src="{g['icon']}" width="54" height="54" alt="{esc(gi['name'])} icon" />
              <div>
                <div class="hero-card-title">{esc(gi['name'])}</div>
                <div class="hero-card-desc">{esc(gi['subtitle'])}</div>
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              {f'<a class="btn-pill sm" href="{taptap_url}" target="_blank" rel="noopener">TapTap 国内版 ↗</a><a class="btn-pill ghost sm" href="{store_url}" target="_blank" rel="noopener">iOS 海外版 ↗</a>' if lang == "zh" else f'<a class="btn-pill sm" href="{store_url}" target="_blank" rel="noopener">{esc(loc["bentoFeaturedBtn"])} ↗</a>'}
              <a class="btn-pill ghost sm" href="{game_url}">{esc(loc['bentoFeaturedMore'])}</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="games">
    <div class="wrap">
      <div class="section-head">
        <h2>{esc(loc['bentoHeading'])}</h2>
      </div>
      <div class="bento">
        <article class="tile tile-sand span-7">
          <div>
            <span class="tile-tag">{esc(loc['bentoFeaturedTag'])}</span>
            <h3>{esc(loc['bentoFeaturedTitle'])}</h3>
            <p>{esc(loc['bentoFeaturedCopy'])}</p>
          </div>
          <div class="featured-row">
            <img class="featured-icon-lg" src="{g['icon']}" width="110" height="110" alt="{esc(gi['name'])} App Icon" loading="lazy" />
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              {f'<a class="btn-pill" href="{taptap_url}" target="_blank" rel="noopener">TapTap 国内版 ↗</a><a class="btn-pill ghost" href="{store_url}" target="_blank" rel="noopener">iOS 海外版 ↗</a>' if lang == "zh" else f'<a class="btn-pill" href="{store_url}" target="_blank" rel="noopener">{esc(loc["bentoFeaturedBtn"])} ↗</a>'}
              <a class="btn-pill ghost" href="{game_url}">{esc(loc['bentoFeaturedMore'])} →</a>
            </div>
          </div>
        </article>

        <article class="tile tile-coral span-5">
          <div>
            <span class="tile-tag">{esc(loc['bentoVideoTag'])}</span>
            <h3>{esc(loc['bentoVideoTitle'])}</h3>
            <p>{esc(loc['bentoVideoCopy'])}</p>
          </div>
          <button type="button" class="video-poster" data-open-video="{g['previewVideos'].get(lang, g['previewVideos']['en'])}" aria-label="{esc(loc['bentoVideoBtn'])}">
            <img src="{g['heroImage']}" width="640" height="360" alt="{esc(gi['name'])} gameplay preview" loading="lazy" />
            <span class="play-badge">▶</span>
            <span class="play-label">{esc(loc['bentoVideoBtn'])}</span>
          </button>
        </article>

        <article class="tile tile-lime span-6">
          <div>
            <span class="tile-tag">{esc(loc['bentoNextTag'])}</span>
            <h3>{esc(loc['bentoNextTitle'])}</h3>
            <p>{esc(loc['bentoNextCopy'])}</p>
          </div>
          <div class="upcoming-list">{upcoming_html}</div>
        </article>

        <article class="tile tile-sky span-6">
          <div>
            <span class="tile-tag">{esc(loc['bentoHumanTag'])}</span>
            <h3>{esc(loc['bentoHumanTitle'])}</h3>
            <p>{esc(loc['bentoHumanCopy'])}</p>
          </div>
          <div>
            <div class="social-pills">{socials_html}</div>
            <div style="margin-top:16px;font-size:13px;font-weight:700;">
              <a href="mailto:{site['email']}" style="text-decoration:underline;">{site['email']}</a>
              &nbsp;·&nbsp;
              <a href="{g['links']['pressKit']}" target="_blank" rel="noopener" style="text-decoration:underline;">{esc(loc['pressKitLabel'])} ↗</a>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>"""

    return render_shell(
        lang=lang,
        sub_path="/",
        title=loc["siteTitle"],
        desc=loc["siteDesc"],
        og_image=g["ogImage"],
        json_ld=json_ld,
        body=body,
    )

def build_game(lang: str) -> str:
    loc = site["locales"][lang]
    g = games["flagship"]
    gi = g["i18n"][lang]
    sub_path = f"/games/{g['slug']}/"
    store_url = app_store_link(lang)
    taptap_url = taptap_link(lang)

    json_ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "VideoGame",
                "name": gi["name"],
                "alternateName": "Antique Puzzle",
                "description": gi["seoDesc"],
                "genre": ["Puzzle", "Casual", "3D Jigsaw"],
                "gamePlatform": "iOS",
                "operatingSystem": "iOS",
                "applicationCategory": "GameApplication",
                "datePublished": g["releaseDate"],
                "url": full_url(route_path(lang, sub_path)),
                "image": full_url(g["ogImage"]),
                "author": {"@type": "Organization", "name": site["brand"], "url": site["domain"]},
                "publisher": {"@type": "Organization", "name": site["brand"], "url": site["domain"]},
                "offers": {
                    "@type": "Offer",
                    "price": "0",
                    "priceCurrency": "USD",
                    "availability": "https://schema.org/InStock",
                    "url": store_url,
                },
            },
            {
                "@type": "FAQPage",
                "mainEntity": [
                    {
                        "@type": "Question",
                        "name": f["q"],
                        "acceptedAnswer": {"@type": "Answer", "text": f["a"]},
                    }
                    for f in gi["faqs"]
                ],
            },
        ],
    }

    features_html = "".join(
        f"""<article class="tile span-6" style="background:{f['color']}">
          <div>
            <span class="tile-tag">{esc(f['tag'])}</span>
            <h3>{esc(f['title'])}</h3>
            <p style="margin-bottom:0">{esc(f['body'])}</p>
          </div>
        </article>"""
        for f in gi["features"]
    )
    screens_html = "".join(
        f'<div class="carousel-slide" data-zoom-src="{src}" data-zoom-alt="{esc(gi["name"])} screenshot {idx+1}"><img src="{src}" width="640" height="1387" alt="{esc(gi["name"])} screenshot {idx+1}" loading="lazy" /></div>'
        for idx, src in enumerate(g["screenshots"])
    )
    dots_html = "".join(
        f'<button type="button" class="carousel-dot{" active" if idx == 0 else ""}" aria-label="Slide {idx+1}"></button>'
        for idx in range(len(g["screenshots"]))
    )
    quotes_html = "".join(
        f'<blockquote class="quote-card" style="margin:0;"><p>“{esc(t["quote"])}”</p><div class="quote-author">— {esc(t["author"])}</div></blockquote>'
        for t in gi["testimonials"]
    )
    faqs_html = "".join(
        f'<details class="faq-item"{" open" if idx == 0 else ""}><summary>{esc(f["q"])}</summary><p>{esc(f["a"])}</p></details>'
        for idx, f in enumerate(gi["faqs"])
    )

    body = f"""
  <section class="game-hero">
    <div class="wrap">
      <div style="margin-bottom:20px;">
        <a class="nav-link" style="padding-left:0;" href="{route_path(lang, '/')}">{esc(loc['backHome'])}</a>
      </div>
      <div class="game-hero-grid">
        <div>
          <div class="badge-row">
            {''.join(f'<span class="mini-badge">{esc(b)}</span>' for b in gi['badges'])}
          </div>
          <h1 class="game-title-lg">{esc(gi['name'])}</h1>
          <p style="font-size:18px;line-height:1.55;color:var(--muted);margin:0 0 22px;">{esc(gi['tagline'])}</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            {f'<a class="btn-pill" href="{taptap_url}" target="_blank" rel="noopener">TapTap 国内版 ↗</a><a class="btn-pill ghost" href="{store_url}" target="_blank" rel="noopener">App Store (iOS 海外版) ↗</a>' if lang == "zh" else f'<a class="btn-pill" href="{store_url}" target="_blank" rel="noopener">App Store (iPhone) ↗</a><a class="btn-pill ghost" href="{taptap_url}" target="_blank" rel="noopener">TapTap ↗</a>'}
            <button type="button" class="btn-pill ghost" data-open-video="{g['previewVideos'].get(lang, g['previewVideos']['en'])}">▶ {esc(loc['bentoVideoBtn'])}</button>
            <a class="btn-pill ghost" href="{g['links']['itch']}" target="_blank" rel="noopener">itch.io ↗</a>
          </div>
          <div class="price-note">{esc(gi['priceNote'])}</div>
        </div>
        <div class="hero-card">
          <img class="hero-img" src="{g['heroImage']}" width="1280" height="549" alt="{esc(gi['name'])} 3D artifact restoration" fetchpriority="high" />
          <div class="hero-card-bar">
            <div class="hero-card-meta">
              <img class="game-icon-sm" src="{g['icon']}" width="54" height="54" alt="{esc(gi['name'])} icon" />
              <div>
                <div class="hero-card-title">{esc(gi['name'])}</div>
                <div class="hero-card-desc">{esc(gi['subtitle'])}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="section-head"><h2>{esc(loc['gameFeaturesTitle'])}</h2></div>
      <div class="bento">{features_html}</div>
    </div>
  </section>

  <section class="section" id="screens">
    <div class="wrap">
      <div class="section-head"><h2>{esc(loc['gameScreensTitle'])}</h2></div>
      <div class="carousel-wrap" data-carousel="1">
        <div class="carousel-track">{screens_html}</div>
        <div class="carousel-controls">
          <button type="button" class="carousel-btn" data-carousel-prev aria-label="Previous">‹</button>
          <div class="carousel-dots">{dots_html}</div>
          <button type="button" class="carousel-btn" data-carousel-next aria-label="Next">›</button>
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="section-head"><h2>{esc(loc['gameReviewsTitle'])}</h2></div>
      <div class="quote-grid">{quotes_html}</div>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="section-head"><h2>{esc(loc['gameFaqTitle'])}</h2></div>
      <div class="faq-list">{faqs_html}</div>
    </div>
  </section>"""

    return render_shell(
        lang=lang,
        sub_path=sub_path,
        title=gi["seoTitle"],
        desc=gi["seoDesc"],
        og_image=g["ogImage"],
        json_ld=json_ld,
        body=body,
    )

sitemap_urls = []
for lang in LOCALE_KEYS:
    prefix = site["locales"][lang]["prefix"].lstrip("/")
    home_dir = DIST / prefix if prefix else DIST
    home_dir.mkdir(parents=True, exist_ok=True)
    (home_dir / "index.html").write_text(build_home(lang), "utf-8")
    sitemap_urls.append((full_url(route_path(lang, "/")), "/"))

    game_sub = f"/games/{games['flagship']['slug']}/"
    game_dir = DIST / route_path(lang, game_sub).lstrip("/")
    game_dir.mkdir(parents=True, exist_ok=True)
    (game_dir / "index.html").write_text(build_game(lang), "utf-8")
    sitemap_urls.append((full_url(route_path(lang, game_sub)), game_sub))

today = date.today().isoformat()
url_nodes = []
for loc_url, sub in sitemap_urls:
    alts = "\n".join(
        f'    <xhtml:link rel="alternate" hreflang="{site["locales"][k]["hreflang"]}" href="{full_url(route_path(k, sub))}" />'
        for k in LOCALE_KEYS
    )
    url_nodes.append(f"  <url>\n    <loc>{loc_url}</loc>\n    <lastmod>{today}</lastmod>\n    <changefreq>weekly</changefreq>\n{alts}\n  </url>")

(DIST / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n'
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    + "\n".join(url_nodes)
    + "\n</urlset>\n",
    "utf-8",
)
(DIST / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {site['domain']}/sitemap.xml\n", "utf-8")
(DIST / "_headers").write_text(
    "/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n\n"
    "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n",
    "utf-8",
)

print(f"BUILT {len(sitemap_urls)} pages into {DIST}")
for p in sorted(DIST.rglob("*.html")):
    print(f"  {p.relative_to(DIST)}: {p.stat().st_size:,} bytes")
