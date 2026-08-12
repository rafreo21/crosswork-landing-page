# CrossWork — landing page

A self-contained animated landing page that rebuilds the animation system shared by
[normalisboring.es](https://normalisboring.es) and [cthesigns.com](https://www.cthesigns.com) —
adapted with an original identity for **CrossWork** (a platform that assembles cross-functional
crews for companies).

> All copy, stats, and crew examples are **placeholders** — written to be swapped. The brand
> concept, palette, and animation engine are the real deliverable.

---

## Run it

```bash
cd "Landing Page"
python3 -m http.server 4599
```

Then open <http://localhost:4599>. (You can also just double-click `index.html`.)

The animations use `requestAnimationFrame`, so **you must view it in a real, focused browser
tab** — background/automated tabs throttle rAF and the tweens won't advance.

---

## Two variations

Both share the same engine (`main.js`), styling (`style.css`), and brand — they differ only
in how the **horizontal scroll** is used:

| Page | Hero | Horizontal scroll lives in… |
|---|---|---|
| **`index.html`** (A) | Vertical hero with the drawn weave | the **Crews** section (pinned gallery, scroll down → travel sideways) |
| **`index-horizontal-hero.html`** (B) | **The hero itself is the horizontal scroll** — you land and scroll sideways through Title → Value → Disciplines → CTA while the coral weft weaves across; Crews is a normal vertical grid | the **hero** |

`main.js` detects which hero is present and wires the right entrance automatically.

### Variation C — the branded base (real CrossWork identity)

**`index-crosswork.html`** is the on-brand version, built from your brand kit (Brand Bible v0.1 +
the Direction 2 logo). It's the intended base going forward:

- **Real logo** — the woven "cross" symbol + `work` wordmark (`assets/brand/crosswork.svg`), reused
  as the large background graphic per the "graphic language from the symbol geometry" principle.
- **Geist** typography (Geist Black display, Geist Mono labels).
- **Palette** — near-black `#1E1E1E`, warm white `#F6F4EF`, **electric blue `#0416BA`** (from the
  CrossWork Labs mark), emerald `#0E9E6E`.  ⚠️ the emerald is an interpolation — the exact swatch
  lives as an image in `CW Brand Guide Design.pdf`; confirm it and update `--emerald` in `brand.css`.
- **Real copy** from the brand bible — manifesto, core values, Studio/Labs/Capital architecture,
  the services→partnerships→ventures approach.
- Styled by its own **`css/brand.css`** (editorial, generous whitespace); still reuses `main.js`.

To make it the site's front door: `mv index.html index-weave.html && mv index-crosswork.html index.html`.

## File map

```
index.html                    Variation A — vertical hero + horizontal Crews gallery
index-horizontal-hero.html     Variation B — horizontal-scroll hero
css/style.css                  all styling. Brand tokens live in :root at the top.
js/main.js                     the animation engine (documented, numbered sections)
```

---

## The animation engine (what was copied, and from where)

Both reference sites are the same GSAP stack on different CMSs (NIB = WordPress, C the Signs =
Webflow). This page reproduces that stack with plain HTML + CDN scripts — no framework, no CMS:

| Technique | Where it lives | Cloned from |
|---|---|---|
| **Preloader** with fake % counter racing real image loads + logo word reveal | `main.js §2`, `preload()` | NIB `preloader.js` |
| **Lenis ↔ GSAP ticker** smooth scroll | `main.js §3`, `setSmooth()` | both sites (identical snippet) |
| **SplitText char/line reveals** (`y:120%`, staggered, `power3.out`) | `main.js §5`, `setReveals()` | both sites |
| **Scrub-lit paragraph** (words brighten 0.18→1 on scroll) | `main.js §5`, `[data-reveal="scrub"]` | C the Signs hero statement / NIB `animations.js` |
| **Lerped custom cursor** with hover label | `main.js §4`, `setCursor()` | NIB `main.js` (`quickSetter` + ticker lerp) |
| **Marquee** with scroll-velocity speed-up | `main.js §6` | C the Signs |
| **Pinned horizontal scroll** — Crews section pins and travels sideways as you scroll down (`pin + scrub`) | `main.js §6b`, `setHorizontal()` / `.hscroll` | both sites (the "sideways" section) |
| **Count-up stats** | `main.js §7` | common pattern |
| **Header hide-on-scroll** | `main.js §8` | both |
| **Swup-style transition veil** on in-page nav | `main.js §10`, `setVeilNav()` | NIB Swup page transitions |
| **Signature: drawn weave** (warp + weft threads) | `main.js §1`, `buildWeave()` / `drawWeave()` | original to CrossWork |

Libraries (all free as of GSAP 3.13): `gsap`, `ScrollTrigger`, `SplitText`, `lenis`. Loaded via
CDN at the bottom of `index.html`. There's a tiny homemade SplitText fallback in `main.js` so the
page still works if the plugin CDN fails.

---

## Rebrand in ~30 seconds

Everything visual is a CSS variable. Edit `css/style.css` → `:root`:

```css
--paper:#E7E3D8;   /* background   */
--ink:#17150F;     /* text         */
--warp:#2233E0;    /* accent 1 (vertical threads / logo) */
--weft:#FF5C39;    /* accent 2 (horizontal threads / "woven") */
--display: "Archivo";        /* headlines */
--body: "Instrument Sans";   /* body      */
--mono: "Space Mono";        /* labels    */
```

Swap the fonts in the `<link>` at the top of `index.html` to match if you change families.

## Swap the content

- Hero headline: `.hero__title` (keep the 3 `.line` spans — they're the reveal masks; wrap the
  accent word in `<em>`).
- Sections are plain HTML with `data-reveal="…"` attributes driving the animations:
  `hero` · `chars` · `fade` · `lines` · `scrub` · `step`. Add the matching attribute to any new
  element and it animates automatically.
- `data-cursor="Label"` on any element sets the custom-cursor hover label.
- `data-count="94"` on a number animates a count-up.

## Accessibility / robustness

- Respects `prefers-reduced-motion` (skips the preloader + all reveals, shows everything static).
- Custom cursor and smooth scroll auto-disable on mobile / touch.
- Keyboard-focusable links; semantic landmarks.
