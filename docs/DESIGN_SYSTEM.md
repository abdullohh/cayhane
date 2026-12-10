# Cayhane Design System

## 1. Colour — extracted from cayhane.uz

Source: the live site's own `:root` custom properties plus computed styles of every element on `/` (counted by frequency). Nothing below is invented; tonal steps are mixes of these values.

| Token (ours) | Original variable | HEX | Seen on the original as |
|---|---|---|---|
| `--cream` | `--site-bg` | `#F9EFE5` | page background |
| `--cream-2` | `--figma-cream` | `#FAF0E7` | light text on photos, cards |
| `--sand` | (computed) | `#EFE7DA` | secondary surfaces |
| `--navy` | `--site-text-dark`, `--figma-navy` | `#1D3A66` | headings, nav, body text (most used colour) |
| `--burgundy` | `--site-burgundy` | `#A92239` | primary button, active chip, accents |
| `--burgundy-deep` | `--site-burgundy-h` | `#8C1E2F` | button hover / pressed |
| `--brown` | `--site-bg-dark`, `--site-card-bg` | `#4A3728` | marquee band, footer, form fields |
| `--espresso` | (computed) | `#241712` | darkest surfaces, overlays |
| `--muted` | `--site-text-muted` | `#7A6050` | secondary text |
| `--gold` | (computed) | `#7D5606` | small ornamental accents |
| `--line` | `--site-border` | `rgba(29,58,102,.15)` | hairlines |

Rules
1. Surfaces: cream (default), brown/espresso (night chapters, footer), burgundy (one call-to-action chapter per page at most). Never a gradient between unrelated hues; only tonal overlays of espresso on photography.
2. Text: navy on cream; cream on brown/espresso/burgundy; muted for secondary.
3. Burgundy is the only action colour. Navy is the only "information" colour. No blue/purple/green/neon.
4. Contrast (WCAG): navy/cream 10.0:1, burgundy/cream 6.2:1, cream/brown 9.9:1, cream/espresso 15.3:1, muted/cream 5.1:1, gold/cream 5.8:1 — all ≥ AA for body text.
5. Admin uses the same palette on white-ish cream surfaces.

## 2. Typography

| Role | Family | Use |
|---|---|---|
| Display | **Marcellus SC** (brand) | giant words, headings, category chapters, prices in hero contexts |
| Text / UI | **Montserrat** (brand) 400–700 | body, labels, buttons, prices (tabular) |
| Display, Cyrillic | **Forum** | Marcellus SC has no Cyrillic glyphs — on the original site Russian headings silently fall back to Georgia/Times. Forum (same Roman-inscription lineage) is loaded for the Cyrillic subset only and fills those glyphs, so RU/UZ-Cyrillic headings keep the brand character. |

Desktop scale (set in `TITLE`, `src/components/layout.tsx`): page H1 72–104 px · section H2 48–64 px · small section H2 40–48 px · menu chapter H2 52–68 px · dialog/card titles 24–42 px. Phones shrink each title so its longest word fits the container. Body 16 px / 1.55 · small 14 px · micro labels 11–12 px uppercase.

**Leading:** display text that can wrap uses 1.0–1.05 — Cyrillic Д/Ц/Щ descenders and Й/Ё marks overrun tighter line boxes and lines touch. Only single-line giant words (hero name, ritual verbs, prices, numbers) use tight leading (0.8–1). The word-reveal mask has 0.14em/0.12em of room above/below so it never clips marks. Kicker → heading gap is 24 px (32 px for chapter headings on desktop).
Rules: Marcellus SC is always small caps, tracking -0.01em at display sizes; never bold. Prices: Montserrat 600, `font-variant-numeric: tabular-nums`, "сум" set smaller.

## 3. Shape

- **The arch** (chayhana iwan / tea-glass silhouette) is the signature shape: `border-radius: 999px 999px 0 0` on image masks. Used for product images, hero mask, chapter openers.
- Everything else is square or 2 px radius. No pill-heavy, rounded-card UI. Chips are square-edged with a 1 px border.
- Hairline rules (1 px `--line`) and dotted price leaders separate content instead of boxes.

## 4. Spacing & grid

All values live as CSS variables in `src/app/globals.css` (`:root`) — change them there, nowhere else.

**Spacing scale (4 px base):** 4 · 8 · 12 · 16 · 24 · 32 · 40 · 48 · 64 · 80 · 96 · 120 (`--space-1 … --space-30`). Tailwind's numeric utilities map to the same values (`p-4` = 16 px, `p-30` = 120 px); only these steps are used.

| Breakpoint | Gutter (`--gutter`) | Columns (`--grid-cols`) | Column gap | Section padding (`--section-y`) | Heading → content (`--block-gap`) |
|---|---|---|---|---|---|
| < 390 px (small phones) | 16 | 4 | 16 | 80 | 32 |
| 390 px (phones) | 24 | 4 | 16 | 80 | 32 |
| 768 px (tablet) | 32 | 8 | 24 | 96 | 40 |
| 1024 px (laptop) | 40 | 12 | 24 | 120 | 48 |
| 1280 px (desktop) | 48 | 12 | 32 | 120 | 48 |
| 1600 px (large) | 80 | 12 | 32 | 120 | 48 |

**Container:** `--container-max: 1680px`, centred, side padding = gutter. Header, every section, rails and footer share this boundary; horizontal rails start on it and bleed off the right (`px-edge`).

**Utilities** (globals.css): `container-page`, `grid-layout` (4/8/12 columns; children get `min-width: 0`), `section-y`, `mt-block`, `pt-topbar`, `px-edge`.
**Components** (`src/components/layout.tsx`): `Container`, `Grid`, `Section` (tone + rhythm + container), `SectionHeading` (kicker, title, aside; caps the title so its longest word fits the container on phones and its `cols` on desktop), `PageHeader`.
**Product cards** (`src/components/menu/ProductCard.tsx`): `FeatureCard` (4:5 arch, title and price stacked under the photo), `TileCard` (3:4 arch, rails), `RowCard` (60×76 thumbnail, ledger). Nested layouts align to the page grid with CSS subgrid.

Desktop compositions are symmetric (equal columns, level rows); phones may alternate column starts (columns 1–3 or 2–4) for rhythm. Never ad-hoc percentages or margins.

**Images:** all dish photos are studio shots with the subject centred on a plain backdrop, so they use `object-fit: cover` centred (only backdrop is trimmed) and are never scaled up by CSS; the full-screen zoom uses `contain`. 41 photos were replaced by the identical 1000 px originals from the POS (verified by SSIM ≥ 0.66, see `reference/original/upgraded-photos.txt`). Still low-resolution (need the photographer's originals or a reshoot): 24 photos at 640 px — POS ids 49 50 51 52 53 55 56 57 58 59 60 61 65 67 68 70 71 73 74 75 80 81 82 (their POS versions are different, older shots) and 35 (no POS photo) — plus 23 (720 px) and 186 (753 px). Cards are sized so these stay near 1:1 on standard screens; on retina they are mildly soft.

## 5. Motion

| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(.16,1,.3,1)` | reveals, entrances |
| `--ease-inout` | `cubic-bezier(.65,0,.35,1)` | mask morphs, page transitions |
| `--d-press` | 140 ms | button press |
| `--d-ui` | 280 ms | chips, toggles, dropdowns |
| `--d-reveal` | 700 ms | text & image reveals |
| spring "sheet" | stiffness 380, damping 38 | bottom sheets, nav dock |
| stagger | 40 ms (lists), 70 ms (headline words) | |

Choreography: one leading motion per viewport. Headlines rise word-by-word from a mask; images open with an arch-mask from the bottom; product images scale 1.06 → 1 as they settle. Page transitions: cream curtain with the arch rising (350 ms). `prefers-reduced-motion`: all transforms off, fades only, video paused on poster.

Mobile vs desktop: mobile keeps reveals, sheets, the hero mask and the dock — it drops cursor-follow effects and parallax deeper than 40 px.

## 6. Components

- **Button (primary)**: burgundy fill, cream text, square, label uppercase 12 px tracking .16em; on hover a cream bar slides across beneath the label; press scales .97.
- **Button (ghost)**: 1 px current-colour border, same label style.
- **Chip**: category nav; active chip gets a burgundy underline block that slides between chips (shared layout).
- **Dish — ledger row**: arch thumbnail, name, dotted leader, price. Fast to scan like a printed menu.
- **Dish — feature**: tall arch image, giant category word behind, name in Marcellus, price as display numerals.
- **Bottom sheet**: drag handle, drag-to-dismiss, swipe sideways for the next dish.
- **Dock (mobile nav)**: fixed bottom bar: Menu · Book · ☰; expands into a sheet with sliding sub-panels.
- **Field**: underline-only input on cream, label above, burgundy underline fill on focus, error copy beneath.

## 7. Background, header controls, surfaces (strict style — no glass)

- **Animated background** (`.ambient`, `src/components/site/Ambient.tsx`, mounted once in the site layout): a fixed full-viewport layer behind content with a lattice of 1px navy arch outlines, small gold verticals and diamonds (inline SVG tile 240×320, 180×240 on phones). Opacity 7% (6% on phones). It drifts one tile diagonally every 120 s (seamless loop) using only `transform`. It pauses when the tab is hidden and is static under `prefers-reduced-motion`. Solid sections (espresso, burgundy, sand panels) cover it, so it never sits behind body text.
- **Header controls:** the language is a segmented control РУ | UZ | EN (1px frame, solid burgundy active segment, ←/→ keys). The branch is a bordered button (pin, name, open dot, chevron) with a solid cream dropdown: 1px border, a burgundy left marker on the active branch, name, status, address and hours. The booking CTA is cream-outlined over the hero and solid burgundy once scrolled.
- **Menu chapters** sit on solid sand panels with a 1px hairline border; the desktop category index is a bordered cream panel.
- Translucency and blur are not used anywhere (the owner rejected liquid glass).
