import {readFileSync, writeFileSync, existsSync} from 'node:fs'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {header, intro, menuSection, booking, contacts, footer, escapeContent} from './src/components.mjs'

const root = new URL('./',import.meta.url)
export function validate(data) {
  function check(condition, message) {
    if (!condition) throw new Error('content.json — '+message)
  }
  const {brand,venue,menu,labels} = data
  const link = value => {
    try { return new URL(value).protocol === 'https:' } catch { return false }
  }
  const asset = value => check(/^assets\/[\w/-]+\.(webp|svg|jpe?g|avif|png)$/.test(value) &&
    existsSync(new URL(value,root)), 'Unknown local asset '+value)
  const labelKeys = 'menu menuHeading menuAction all booking reserve contacts directions call copyPhone copyAddress copied copyFallback previous next close'.split(' ')
  check(typeof data.lang === 'string' && /^[a-z]{2}(-[A-Z]{2})?$/.test(data.lang),'Missing or invalid language')
  for(const s of [brand.name,brand.descriptor,venue.phone,venue.city,venue.district,venue.street,
    venue.shortStreet,venue.hours,menu.currency,menu.note,menu.sourceLabel,...labelKeys.map(k=>labels[k])]) {
    check(typeof s === 'string' && s.trim(), 'Missing required text')
  }
  check(/^\+\d{7,15}$/.test(venue.phone.replace(/[()\s-]/g,'')), 'Invalid telephone number')
  check(link(venue.mapUrl) && link(menu.source), 'Set HTTPS menu and map links')
  check(venue.bookingUrl ? link(venue.bookingUrl) : venue.bookingNote?.trim(), 'Check reservation method')
  asset(brand.art)
  asset(brand.emblem)
  if (venue.mapImage) {
    asset(venue.mapImage)
    if(venue.mapCredit) check(link(venue.mapCreditUrl),'Map credit needs a link')
  }
  const validKey = key => typeof key === 'string' && /^[a-z][a-z0-9-]*$/.test(key)
  for (const [key,label] of Object.entries(menu.categories)) {
    check(validKey(key) && key!=='all' && label && menu.dishes.some(d=>d.category===key),'Invalid or unused category '+key)
  }
  const ids = new Set()
  for (const d of menu.dishes) {
    check(validKey(d.id) && !ids.has(d.id), 'Invalid or duplicate dish ID '+d.id)
    ids.add(d.id)
    check(d.name && Object.hasOwn(menu.categories,d.category), 'Dish needs name and category '+d.id)
    check(Number.isFinite(d.price) && d.price>0 && d.portion, 'Check price and portion for '+d.id)
    const p=d.photo
    asset(p.file)
    if(p.small) asset(p.small)
    check(/^\d{1,3}% \d{1,3}%$/.test(p.position) && [p.width,p.height].every(n=>Number.isInteger(n) && n>0), 'Check photo placement and size '+d.id)
  }
  check(menu.featured.length && menu.featured.length===new Set(menu.featured).size &&
    menu.featured.every(id=>ids.has(id)), 'Check featured dish IDs')
}

export function render(raw) {
  validate(raw)
  const data = escapeContent(raw)
  const {brand,venue} = data
  const title = `${brand.name} — ${brand.descriptor.charAt(0).toLowerCase()+brand.descriptor.slice(1)}`
  const description = `${brand.name}. ${venue.city}, ${venue.street}. ${venue.hours}. Меню, бронирование и контакты. ${venue.phone}.`
  return `<!doctype html>
<html lang="${data.lang}" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta name="theme-color" content="#fbf6ea">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="website">
  <link rel="icon" type="image/svg+xml" href="${brand.emblem}">
  <link rel="preload" href="assets/fonts/cormorant-normal-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="assets/fonts/manrope-normal-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="assets/fonts/fonts.css">
  <link rel="stylesheet" href="tokens.css">
  <link rel="stylesheet" href="style.css">
  <script src="site.js" defer></script>
</head>
<body id="top">
  <!-- Generated from content.json by build.mjs -->
  <a class="skip" href="#main">К содержимому</a>
  ${header(data)}
  <main id="main">
    ${intro(data)}
    ${menuSection(data)}
    ${contacts(data)}
  </main>
  ${footer(data)}
  ${booking(data)}
</body>
</html>\n`.replace(/[ \t]+$/gm,'')
}

export function build() {
  const html = render(JSON.parse(readFileSync(new URL('content.json',root),'utf8')))
  writeFileSync(new URL('index.html',root),html)
  return html
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  build()
  console.log('Built',fileURLToPath(new URL('index.html',root)))
}
