import {readFileSync, writeFileSync, existsSync, readdirSync, lstatSync} from 'node:fs'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {header, intro, menuSection, booking, contacts, footer, reviewsSection, reviewPreview, escapeContent} from './src/components.mjs'

const root = new URL('./',import.meta.url)
export const publicDir = new URL('docs/', root)
export const policy = "default-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; frame-src 'none'"
export function validate(data) {
  function check(condition, message) {
    if (!condition) throw new Error('content.json — '+message)
  }
  const {brand,venue,menu,labels,reviews} = data
  const link = value => {
    try {
      const url = new URL(value)
      return typeof value==='string' && url.protocol==='https:' && !url.username && !url.password
    } catch { return false }
  }
  const asset = value => check(typeof value==='string' && /^assets\/(?:[\w-]+\/)*[\w-]+\.(webp|svg|jpe?g|avif|png)$/.test(value) &&
    existsSync(new URL(value,publicDir)), 'Unknown local asset '+value)
  const labelKeys = 'menu menuHeading menuAction all booking reserve contacts directions call copyPhone copyAddress copied copyFallback previous next close'.split(' ')
  check(typeof data.lang === 'string' && /^[a-z]{2}(-[A-Z]{2})?$/.test(data.lang),'Missing or invalid language')
  for(const s of [brand.name,brand.descriptor,venue.phone,venue.city,venue.district,venue.street,
    venue.shortStreet,venue.hours,menu.currency,menu.note,menu.sourceLabel,...labelKeys.map(k=>labels[k])]) {
    check(typeof s === 'string' && s.trim(), 'Missing required text')
  }
  check(/^\+\d{7,15}$/.test(venue.phone.replace(/[()\s-]/g,'')), 'Invalid telephone number')
  check(link(venue.mapUrl) && link(menu.source), 'Set HTTPS menu and map links')
  if (reviews) {
    const text = s=>typeof s==='string' && s.trim().length>0
    check([labels.reviews,reviews.title,reviews.intro,reviews.sourceLabel,reviews.moreLabel].every(text),'Missing review page text')
    check(/^https:\/\/yandex\.ru\/maps\/org\/[\w-]+\/\d+\/$/.test(venue.mapUrl) &&
      reviews.source===venue.mapUrl+'reviews/', 'Use the Yandex review feed for this venue')
    check(Array.isArray(reviews.items) && reviews.items.length,'Missing verified reviews')
    for (const review of reviews.items) {
      check(review.rating===5 && [review.author,review.quote].every(text) &&
        (review.date===undefined || text(review.date)), 'Expected a complete five-star review')
    }
  }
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

export function render(raw, page='home') {
  validate(raw)
  const data = escapeContent(raw)
  const {brand,venue,reviews} = data
  const isReviews = page==='reviews'
  const home = isReviews ? './' : ''
  const title = isReviews ? `${reviews.title} — ${brand.name}` : `${brand.name} — ${brand.descriptor.charAt(0).toLowerCase()+brand.descriptor.slice(1)}`
  const description = isReviews ? `${brand.name}. ${reviews.intro}` : `${brand.name}. ${venue.city}, ${venue.street}. ${venue.hours}. Меню, бронирование и контакты. ${venue.phone}.`
  return `<!doctype html>
<html lang="${data.lang}" class="no-js">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="${policy}">
  <meta name="referrer" content="no-referrer">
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
  ${isReviews?'':'<link rel="stylesheet" href="crops.css">'}
  <script src="site.js" defer></script>
</head>
<body id="top">
  <!-- Generated from content.json by build.mjs -->
  <a class="skip" href="#main">К содержимому</a>
  ${header(data,home)}
  <main id="main">
    ${isReviews ? reviewsSection(data) : [intro(data),menuSection(data),reviewPreview(data),contacts(data)].join('\n    ')}
  </main>
  ${footer(data,home)}
  ${booking(data)}
</body>
</html>\n`.replace(/[ \t]+$/gm,'')
}

// Only these files and the assets selected in content.json belong in the Pages directory.
export function publicFiles(data) {
  const fonts=['fonts.css','cormorantgaramond-OFL.txt','manrope-OFL.txt']
  for(const name of ['cormorant-normal','cormorant-italic','manrope-normal']){
    for(const script of ['latin','cyrillic']) fonts.push(`${name}-${script}.woff2`)
  }
  return new Set(['.nojekyll','index.html','tokens.css','style.css','crops.css','site.js',
    ...(data.reviews ? ['reviews.html'] : []),...fonts.map(f=>'assets/fonts/'+f),
    data.brand.emblem,data.brand.art,data.venue.mapImage,
    ...data.menu.dishes.flatMap(d=>[d.photo.file,d.photo.small])].filter(Boolean))
}

function checkDirectory(dir, allowed, prefix='') {
  for(const name of readdirSync(dir)) {
    const path=prefix+name
    const url=new URL(encodeURIComponent(name),dir)
    const stat=lstatSync(url)
    if(stat.isDirectory() && [...allowed].some(p=>p.startsWith(path+'/'))) {
      checkDirectory(new URL(encodeURIComponent(name)+'/',dir),allowed,path+'/')
    } else if(!stat.isFile() || !allowed.has(path)) {
      throw new Error('Unexpected public entry in docs/ — '+path)
    }
  }
}

export function build() {
  const data = JSON.parse(readFileSync(new URL('content.json',root),'utf8'))
  const pages = {'index.html': render(data)}
  if(data.reviews) pages['reviews.html']=render(data,'reviews')
  pages['crops.css']=data.menu.dishes.map(d=>`.crop-${d.id} { object-position: ${d.photo.position} }\n`).join('')
  const files=publicFiles(data)
  checkDirectory(publicDir,files)
  for(const file of files) {
    if(!Object.hasOwn(pages,file) && !existsSync(new URL(file,publicDir))) throw new Error('Missing public file '+file)
  }
  for(const [name,body] of Object.entries(pages)) writeFileSync(new URL(name,publicDir),body)
  return files
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const files=build()
  console.log('Built',fileURLToPath(publicDir),files.size,'public files')
}
