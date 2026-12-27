# Terra & Mari · Design study

Reviewed 26 December 2026. The reference set covers five Moscow restaurants with different approaches to menu browsing and booking. This is a design sample, with no ranking implied.

## Method

I opened the public restaurant pages, inspected the text, links and published styles, then measured computed CSS in Chrome at 1440 × 900 and 390 × 844. Images and video were disabled for those type measurements. A separate desktop pass with images enabled checked composition. The measurements below are CSS values, which can differ from the final glyphs on a particular device. Promotional overlays, cookie choices and loading sequences can change what appears first. No table was requested.

## Decisions from the live pages

| Live page | Observed pattern | Application to Terra & Mari |
| --- | --- | --- |
| [THE БЫК · Душинская](https://msk.thebull.ru/takeout/) | White lettering on a black ground, restrained red highlights and an underlined current section. A horizontal food category strip remains above a three-column catalogue on desktop. Dish photos, descriptions, weights and ruble prices sit together. The measured Play category labels step from 18 to 14 px on mobile. | Show the selection as searchable HTML text, keep price next to name, show portions on every card and use three short filters with a filled current state. At phone widths each plate gets its own row. One verified branch makes a city selector unnecessary. |
| [SAVVA](https://savvarest.ru/) · [menu](https://savvarest.ru/menu) | A location line and main call to reserve sit on a darkened interior photograph. OptimalC headings measure 72 px on desktop and 32 px on mobile. The lighter Circe lead measures 20 and 18 px. A compact section list opens up the larger menu. | Pair a characterful display face with a quiet sans serif. Keep the primary action on a solid light surface so its contrast is stable as food photographs change. Give both the image and the wordmark room on a phone. |
| [White Rabbit](https://whiterabbitmoscow.ru/) · [menu](https://whiterabbitmoscow.ru/menu/) | The site uses the akzi family at very different weights. The introduction heading steps from 56 to 44 px, the paragraph from 20 to 16. Booking is available again on the menu page, alongside downloadable menus. | Keep an obvious booking path in the sticky navigation and by the contact details. All five dish names, prices and weights can be read without opening a file. |
| [Twins Garden](https://twinsgarden.ru/) | The header places the menu first and offers a distinct call action. The centered address uses 24 px Tilda Sans on desktop and 20 px on mobile. Short set summaries reveal more detail on request. | Keep the call shortcut in the header and show the address separately from the brand. Opening a dish reveals a larger photograph and any recorded highlights. Paging follows the selected category. |
| [Selfie](https://selfiemoscow.ru/) | A centered wordmark anchors the opening view. The lower-left block places a 14 px phone number and a 15 px address close to booking. The measured phone action on mobile uses 16 px. | Pair a small, centered emblem with a single phone action. Keep practical information together below the opening composition and repeat it beside the local map. |

## Original identity

The burgundy shell, coastline drawing and sailboat are decorative marks for this concept. The scene is imaginary and does not depict the venue, its surroundings or a claimed origin for the cuisine. In contrast, the street plan comes from the actual building coordinates. All food photos come from the project’s restaurant menu sources. The other restaurants supplied no design assets or venue details.

A warm paper tone picks up the white crockery, with wine red drawn from the tuna and low afternoon light. The italic ampersand and photo captions share a typeface. A small shell in the map marker connects the location with the header. The gallery waits for the visitor so the caption remains readable. There is no automatic rotation, introductory overlay or third-party embed.

## Reusable system

The implementation starts with a single-column mobile layout. At 680 px the menu can use two columns, then three at 1100 px. At 900 px the header switches to visible links, the hero becomes a two-page spread and the contact block shares a row with the map. The map and booking method are optional substitutions.

| Role | Token or source | Current choice |
| --- | --- | --- |
| Surfaces | `--paper`, `--paper-deep` | #fcf7ed and #f5ecdc |
| Primary | `--wine`, `--wine-dark` | #79251f and #581812 |
| Reading | `--ink`, `--muted`, `--light` | #321e19, #715b50 and #fffaf1 |
| Display | `--display` | Cormorant Garamond 500, with italic 400 for the ampersand |
| Body and prices | `--body` | Manrope 500–600, Latin and Cyrillic files hosted locally |
| Spacing | `--bar`, `--gutter`, `--space`, `--wrap` | Sticky header height, page margin, section separation and content width |
| Controls | `--radius`, `--control`, `--focus` | Rounded actions, visible focus, touch targets of at least 44 px for primary controls |
| Motion | `--ease`, reduced-motion media query | Short feedback on manual interaction. Reduced motion also disables smooth scrolling. |

### Component contracts

- `header` renders navigation, the home emblem and the click-to-call control.
- `intro` and `gallery` render the wordmark, primary actions, visit details and the ordered selection in `menu.featured`. A single featured item omits paging.
- `menuSection` derives filters from category keys and builds each `dishCard` once. The item detail template is inserted into one native dialog when requested. A single category omits filtering.
- `bookingAction` and `booking` use the venue phone by default. A verified HTTPS provider URL switches all reservation links to that provider and removes the phone dialog.
- `contacts` renders structured contact information plus an optional `mapBlock`. The image is local, with a centered pin, a directions link and visible attribution.
- `footer` uses the same emblem, name and anchor targets as the header.

The homepage places `reviewPreview` between the menu and contacts. The first three excerpts sit on a wine background, stacked on phones and side by side on larger screens. The preview and `reviewsSection` share `guestQuotes`, which pairs each italic Cormorant Garamond quotation with the reviewer’s original display name in Manrope. The full page includes available dates and links to Yandex Maps.

Replace content in [content.json](content.json), change the palette and type settings in [tokens.css](docs/tokens.css), then review the [testing and editing guide](README.md).
