# Cayhane — Reverse Engineering Report

Inspected 2026-12-10 with Playwright (DOM, accessibility tree, computed styles, network log, screenshots at 1280 px and 390 px). No source, DB, admin or private API access; everything below comes from what the public site shows. Raw captures are in `reference/original/` (`api-dump.json`, `tables-dump.json`).

## 1. Page inventory

| Route | Purpose | Notes |
|---|---|---|
| `/` | Home | Full-screen background video (`/background-video-v2.mp4`, 1080×1920, 17 s, 1.7 MB) with poster; branch address + hours; brand lock-up; marquee; 3 signature desserts; 4 drink cards; CTA block; footer. A **"Рекомендуем попробовать"** modal carousel opens on load (driven by `/api/promo-config`). |
| `/menu` | Menu | Hero photo + H1, horizontal category chips (`Все` + 8), products grouped by category with H2 per group, product card = image + price + name, card opens a modal. |
| `/contacts` | Contacts | Address, hours, "open on map", embedded Yandex map, "build route", Telegram (delivery / quality control), phone, site, Telegram, Instagram, feedback form, photo. |
| `/booking` | Reservation | Hero photo + phone, marquee, form: date, time, guests, name, phone, e-mail, optional table on a floor plan, wishes, consent, submit. |

No other public pages were linked (no privacy policy page exists although the forms reference one).

## 2. Component inventory

- **Header** (68 px): left `Меню`, `Контакты`; centred SVG logo; right language dropdown (`Рус` / `O'zbekcha`), branch dropdown (`Алмазар` / `24/7`), burgundy `Забронировать` button. Same structure at 390 px — items overflow horizontally (the booking button is cut off at the right edge on a 390 px screen). **No dedicated mobile navigation.**
- **Language selector**: listbox, 2 languages (RU, UZ). No English.
- **Branch selector**: listbox; stored in `localStorage.cayhane_branch` (`1` = Алмазар, `3` = 24/7). Switching updates the address/hours on Home and Contacts immediately.
- **Marquee**: "МЕСТО, ГДЕ ХОЧЕТСЯ ОСТАТЬСЯ ◆ çayhane.uz ◆ ГДЕ ЧАЙ ОБЪЕДИНЯЕТ СЕРДЦА".
- **Signature item article**: title (Latin/Turkish name), long description, price, "Смотреть в меню" link.
- **Drink card**: image, price, name, "Заказать" (links to `/menu`; there is no ordering — see 4).
- **Menu product card**: button "Открыть {name}", image with ⤢ icon, price, name.
- **Product modal**: close ×, image, category label, name, price. No description, no navigation between products.
- **Promo modal**: label "Рекомендуем попробовать", image, category, name, price, progress bar (auto-advance), dots, "Перейти в меню →".
- **Feedback form**: topic select (Вопрос о заказе / Вопрос о бронировании / Жалоба / предложение / Другое), name*, phone, e-mail*, comment* (min 10 chars), consent*, submit. Native HTML validation only.
- **Booking form**: `date` (min = today), `time`, guests select 1–10 (default 2), name*, phone* (`+998 00-000-00-00`), e-mail, table picker, comment, consent, submit.
- **Table picker** (Алмазар only): absolute-positioned floor plan; landmarks "Речка" (river), "Лестница" (stairs), "Перила" (railing), "Дорожка" (path); tables 1–6 along the river, 12–14 by the stairs; "Любой стол ✓" default. Data from `/api/tables` (9 active tables, live free/occupied status) and `/api/table-layout` (26 slots with x/y/w/h).
- **Footer**: logo, Контакты / Меню / Забронировать, "Оставить отзыв" → `https://t.me/Cayhaneuz_bot`.

## 3. Data sources observed

| Endpoint | Content |
|---|---|
| `GET /api/menu` (`?spot=1`) | Poster POS export v4.1.0: 8 categories (RU + UZ names), 90 products (RU + UZ name, price in sum, photo, per-branch `spots`, `out`, `visible`). No descriptions. |
| `GET /api/promo-config` | `{enabled, mode: "random", categories: [12,3,1,13], shuffle}` — feeds the home promo modal. |
| `GET /api/tables` | Tables of the selected branch with live status. |
| `GET /api/table-layout` | Floor-plan slot → table id, positions. |
| `POST /{hash}/view` | Analytics beacon. |

**Security observation for the owner:** `/api/menu` publicly returns each product's cost and profit (`spots[].profit`, `profit_netto`) and full tech cards with ingredient cost (`structure_selfprice`). That is internal margin data. This rebuild does **not** import those fields.

## 4. Functional requirements derived

1. Branch context (2 branches) persisted across pages; changes address, hours, map, table plan.
2. Language persisted across pages (RU, UZ; this rebuild adds EN as requested).
3. Database-driven menu: categories in a fixed order, products with price and photo, per-category grouping, "all" view, product detail view with large image.
4. Signature/featured items with editorial descriptions on Home.
5. Promoted items ("recommend to try") drawn from chosen categories.
6. Reservation request with optional table choice and persistence; only branch Алмазар has a table plan.
7. Feedback with topic, validation and consent.
8. Contact data per branch, map, route, phone, Telegram bot, Instagram.
9. The "Заказать" buttons and the cart key in localStorage (`cayhane:cart:v1`, always `{}`) suggest a planned online order flow that is **not live**. Delivery is handled by the Telegram bot. The rebuild does not pretend to take orders: "order" actions go to the Telegram bot.

## 5. User flows

- **Guest at the table (most common, mobile):** opens `/menu` from a QR → picks a category → opens a dish → reads price → back.
- **Planning a visit:** Home → branch → Booking → date/time/guests/name/phone → submit → confirmation.
- **Finding the place:** Contacts → map / route / call.
- **Feedback:** Contacts form or Telegram bot.

## 6. Branch data (as published)

| | Алмазар | 24/7 |
|---|---|---|
| Poster spot | 1 | 3 |
| Address | Алмазарский район, Малая кольцевая дорога, 165 | Алмазарский район, 1/3 квартал |
| Hours | Mon–Sun 11:00–02:00 | Mon–Sun 11:00–23:00 (shown as is, despite the "24/7" name) |
| Coordinates | 41.348406, 69.248706 | 41.359952, 69.231806 |
| Phone | +998 55 500-05-55 (shared) | same |

## 7. Responsive behaviour

At 390 px the header does not adapt (horizontal overflow), the category chip row scrolls horizontally, product cards stack one per row at full width with large empty image placeholders while loading, and the hero takes ~60 % of the first screen. No reduced-motion handling was detected.

## 8. Loading, error and success states

- Menu images lazy-load into beige placeholders; table plan shows "Загрузка столов…".
- Forms rely on browser-native validation bubbles; no custom error copy observed.
- Booking/feedback success and server-error states could not be observed without submitting real requests to a live business, which we did not do.

## 9. Unknowns and assumptions

| Unknown | Assumption in the rebuild |
|---|---|
| What happens after booking submit (SMS? call-back? status?) | Reservation stored as **PENDING**; staff confirm in `/admin`; optional Telegram notification. |
| Time slot rules | 30-minute slots from opening until 1 h before closing; same-day slots in the past hidden. |
| Table conflict rules | A table can't be booked twice within ±2 h on the same date. |
| Seats per table | Not published → default 4, editable in admin. |
| Privacy policy text | Not published → a short placeholder page, flagged for legal review. |
| English content | Not on the original → translated for this rebuild, flagged `unverified`. |
| Descriptions | Only 3 desserts have descriptions (homepage). Others left empty; admin can add. |
| Page transitions | None on the original (hard cuts); designed from scratch. |
