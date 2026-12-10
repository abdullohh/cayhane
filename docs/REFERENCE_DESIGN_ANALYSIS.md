# Reference Design Analysis — eight Instagram reels

Method: each reel was opened in a Playwright browser through Instagram's public embed page; 20 frames were sampled evenly across the video and saved as a contact sheet (`reference/instagram/reel-N-*.jpg`, script `reference/instagram/capture.js`). Videos were not downloaded.

**Access:** reels 1, 2, 4, 5, 6, 7 analysed visually. **Reels 3 and 8 could not be viewed:** their embed pages say the post is unavailable, and the full reel URL redirects a logged-out browser to a different reel. For those two only the author's caption was readable; the notes below say so and no visual claims are made about them. If you can supply the MP4s, drop them in `reference/instagram/` and the analysis can be completed.

Colour note: every reel uses its own palette (pink, lime, teal, burgundy, aurora). None of those colours are carried over — only structure, layout and motion.

---

## Reel 1 — `DgpnvS4ooe-` (gospodi.mda, "animated site for $6000 without 3D", 38 s)
**Seen:** a product page where a single hero object (raspberry → chocolate-dipped raspberry) sits centre-stage on a pale background while scrolling scrubs a pre-rendered video of the object transforming. Tight left-aligned headline stack in small caps with one word picked out in the accent colour.
- Layout: one object, lots of negative space, headline anchored left, object slightly right of centre.
- Motion: **scroll-scrubbed footage** — the page's scroll position drives the frame of a video; the object "performs" as you scroll.
- Typography: stacked uppercase lines, one accent word.
- **Take:** the hero is a single, performing subject controlled by scroll. → Cayhane hero: the brand's own tea video sits inside an arch mask that opens to full-bleed as you scroll.

## Reel 2 — `DgjWMe4BnN6` (clevr_ai, "Frosted glass sidebar", 14 s)
**Seen:** a narrow icon rail that expands into a full panel; panels slide sideways into sub-views (Messages), groups fold/unfold, a night-mode toggle, tooltips on the rail.
- Navigation: **collapsed → expanded** state on one persistent element; sub-panels slide horizontally inside the same container.
- Motion: width + content crossfade, ~300 ms, soft ease-out; list items stagger.
- Glassmorphism is the reel's look — **rejected** (brief forbids gratuitous glass).
- **Take:** one compact navigation object that expands in place and slides to sub-panels. → Cayhane mobile nav: a bottom "dock" that expands into a sheet; Language and Branch open as sliding sub-panels inside it.

## Reel 3 — `DfNXeYxsLUb` (codee_map, "Glassy OTP V2") — *caption only*
Caption describes: interactive OTP inputs, glowing micro-interactions on input, a clean success state, React + Framer Motion. **Not viewed.**
- **Take (from caption only):** each keystroke should get a small, specific response, and success needs its own state. → booking inputs give per-field feedback (underline fill, check mark) and success is a full-screen state.

## Reel 4 — `Dep0bs0sKRE` (enkywebstudio, coffee site on laptop, 8 s)
**Seen:** a coffee brand site in cream and brown. Giant display words ("GRIND", "POUR", "SIP") sit *behind* the product image; each section transitions with a curved wipe; the product (grinder, kettle, cup) floats over the word; colour-blocked full-width bands in cream / brown.
- Layout: **oversized word behind cut-out object**, verb-led section titles, product centred, small supporting copy at left.
- Motion: sections replace each other with a curved mask wipe; objects drift in with a slight scale.
- Most directly relevant reference: its cream + brown world is already Cayhane's.
- **Take:** giant Marcellus SC words behind dish photos; sections named by ritual verbs; arch / curved mask reveals between bands.

## Reel 5 — `Dgsp4PFqOOF` (toporkov_grigoriy, "sites everyone gasps at", 8 s)
**Seen:** several sites shown fast; strongest is a deep-red product site with an exploding pomegranate on a saturated red field, a big serif-less headline, and a second site with big numeric stats ("250+", "1000+") laid over photography.
- Layout: **single saturated colour field** carrying one product, large type; stats as typographic elements.
- **Take:** one full-bleed burgundy chapter where a single dish carries the screen; numbers (prices, opening hours) treated as display typography.

## Reel 6 — `Dfhekdcpj6C` (dailyflutterui, "Card UI looks way too premium", 21 s)
**Seen:** a mobile wallet. Cards are **stacked like a deck**; tapping fans them and brings one to the front; the selected card's details appear below; actions open **bottom sheets** (limit slider, PIN pad) that rise over a dimmed screen; tab bar at the bottom.
- Interaction: tap-to-front deck, bottom sheets with large touch targets, numeric keypad, segmented quick picks.
- Motion: spring-based, cards rotate a few degrees as they move, sheets rise ~350 ms.
- **Take:** mobile product detail as a draggable bottom sheet; a swipeable stacked deck for "recommended" items; quick-pick chips for guests/time in booking.

## Reel 7 — `Dgs8UyXBpN5` (dev3.tech, "Aurora Login", 18 s)
**Seen:** a sign-in card over an animated sky; each keystroke sends a pulse through the background; a wrong password turns the scene red; success floods the scene and shows a welcome line.
- Motion as **feedback**: the environment reacts to form state (typing, error, success).
- WebGL aurora is out of scope and off-palette — **rejected**.
- **Take:** form state drives the surroundings in brand colours: validation errors tint the field burgundy with a short shake; successful booking floods the screen navy → cream with the confirmation number.

## Reel 8 — `Dgj0ZD8tVR9` (code.xr, "Dashboard V63") — *caption only*
Caption describes: a dashboard with a white and **burgundy** theme, elegant UI elements, smooth animations, interactive analytics. **Not viewed.**
- **Take (from caption only):** a light admin with burgundy accents matches Cayhane's palette directly. → `/admin` uses cream/white surfaces, navy text, burgundy for primary actions and status.

---

## Selected techniques → where they live

| Technique | Source | Cayhane use |
|---|---|---|
| Scroll-driven hero subject | R1 | Arch-masked tea video opens to full-bleed on scroll (home) |
| Giant word behind object | R4 | Category chapters in the menu; signature dishes on home |
| Curved / arch mask reveal | R4 | Image reveals; section transitions; arch is also the chayhana iwan shape |
| Collapsed → expanded nav, sliding sub-panels | R2 | Mobile dock → menu sheet → Language / Branch panels |
| Deck of cards, tap-to-front | R6 | "Recommended" stack on home (replaces the original's pop-up modal) |
| Bottom sheet with drag-to-dismiss | R6 | Product detail on mobile, swipe between dishes |
| Saturated single-colour chapter | R5 | Burgundy "come to us" chapter, prices as display type |
| Environment reacts to form state | R7, R3 | Booking field feedback, success flood |
| Light dashboard, burgundy accents | R8 | Admin |

Rejected: glassmorphism (R2, R3), WebGL aurora (R7), neon/pink/lime palettes (R1, R2, R7), stock laptop-mockup framing.
