# Terra & Mari

## Master restaurant template

Local Git tag `restaurant-master-v1.0.0` preserves this working reference. Use the tagged version as the starting point for new restaurant websites. Work in the destination restaurant’s project. Keep the master unchanged unless an update is requested.

Reuse the components, accessible controls, responsive layouts and tests. Adapt the section order, palette, typography, illustration, photos, copy and booking flow to the new brief. Replace all venue details, including the map, source register, favicon, page metadata, package name and preview label. Remove unused restaurant assets. Verify business facts and links for the correct branch before showing the new site. Update the browser assertions for the new content and run both test suites.

[Local preview](http://localhost:4173/) · [Design research and component guide](DESIGN.md) · [Editable content](content.json) · [Business sources](sources.json)

A Russian-language, mobile-first restaurant site for the existing project on проспект Куприна in Moscow. The requested display name is Terra & Mari. The map listing uses Teppa&Mape. The red shell and coastline are original decorative artwork.

## Local use

Run the following command from this directory with Node.js 20 or later.

```sh
npm start
```

Open [localhost:4173](http://localhost:4173/). The server binds to 127.0.0.1 and exposes only public pages, styles, scripts and assets. It builds `index.html` on startup and rebuilds it when you refresh after saving `content.json`. Restart the server after changing the template modules. If a preview is already running, use the existing tab.

For a standalone rebuild, run `npm run build`. The rendered site consists of `index.html`, `tokens.css`, `style.css`, `site.js` and `assets/`. Fonts and imagery load locally. No production service, analytics, external widget or build dependency is needed to view the result. No publication is included.

## Editing the restaurant

1. Edit `brand` in [content.json](content.json) to change the name, short descriptor, emblem and decorative illustration. The header, wordmark, favicon, footer and map pin share those settings.
2. Edit `venue` for the telephone, display hours, street, city, map link and booking method. Use an international number beginning with `+`. Keep `bookingUrl` set to `null` for a phone inquiry. A verified HTTPS reservation link switches all booking actions to that partner.
3. Add dishes to `menu.dishes` using a unique lowercase `id`, a key from `categories`, the numeric price, display portion, optional short detail and local image. List the IDs to show in the carousel under `featured` in display order. A single category or a single featured photo automatically hides the unneeded controls.
4. Save full-size photos in `assets/`. Enter their real pixel width and height in `photo`. The optional `small` field points to a 680-pixel-wide version. Adjust `position` with CSS percentages such as `50% 45%` for the crop. Keep original photo URLs and their publication evidence in [sources.json](sources.json).
5. Replace the street map for each restaurant or omit `mapImage`. The pin points at the exact center of the image. Keep the corresponding credit and license link with the map. This venue’s SVG was drawn from [OpenStreetMap data](https://www.openstreetmap.org/copyright) and centers on [the building](https://www.openstreetmap.org/relation/19085380). The entrance has not been established.
6. Change the palette, fonts, margins, spacing and control sizing in [tokens.css](tokens.css). Replace the artwork colors in the new SVGs to match. The [components](src/components.mjs) and [interaction logic](site.js) are separate from the business data. The interface and number formatting currently target Russian-speaking guests.
7. Refresh the browser and rerun the checks below. Changes made directly to the generated HTML will be replaced on rebuild.

## Verification and limits

The [restaurant listing](https://yandex.ru/maps/org/teppa_mape/106854319655/) and [menu](https://yandex.ru/maps/org/teppa_mape/106854319655/menu/) were recorded in this project on 18 December 2026. The representative’s menu was marked updated on 30 September. The site includes those five appetizers, with their recorded weights, prices and product photographs. The descriptions are short highlights, not an exhaustive ingredient or allergy guide.

On 26 December 2026, indexed map results corroborated the building, 11:00 opening, 23:00 close and attribution of the menu. The main listing returned HTTP 403 to a direct check. The phone number, seven-day schedule and individual prices remain dated to the original verification. Both carpaccio photographs were retrieved at full resolution from the recorded product IDs. Other branches, user reviews, automatic summaries and unverified promotions were excluded.

Booking opens a call prompt. The visitor can copy the number or initiate a call. Availability and confirmation come from the restaurant. The interface collects no reservation data.

## Repeatable checks

The server and build run on Node alone. The browser test uses an installed Chrome and the two pinned developer packages in [package-lock.json](package-lock.json). Install those packages with `npm ci` when first testing on another machine. Keep the local server running for the last command.

```sh
npm run build
npm test
npm run test:browser
```

The build suite covers escaping, validation, missing or duplicate values, alternate booking modes, optional maps and menu variants. The Chrome suite checks the current phone-based site, including touch gestures, arrow keys, focus restoration, filtering, local assets, phone and map destinations, and HTML fallback. It intercepts clipboard writes and blocks external page requests. The browser suite assumes the current font pair, menu shape and phone dialog. Review those assertions when switching providers or changing the design.

The latest run tested 11 viewports, from 320 × 568 to 1920 × 1080, including 844 × 390 landscape. Automated axe checks cover the home page and both dialogs at 390 × 844 and 1440 × 900. Screenshots and the [machine-readable test report](work/qa/report.json) are under `work/qa/`. These checks do not confirm a real phone connection, current table availability or third-party site uptime.

## Credits

[Manrope](assets/fonts/manrope-OFL.txt) and [Cormorant Garamond](assets/fonts/cormorantgaramond-OFL.txt) are locally hosted with their SIL Open Font Licenses. Street data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Restaurant imagery is attributed in the source register. Confirm publication rights before distribution. The project’s earlier prototype credited [Unslop](https://heydamir.design/unslop) by Damir Sokolovsky under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
