import {icon} from './icons.mjs'

const escape = text => String(text).replace(/[&<>"']/g, ch =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[ch])

// Raw content only enters the renderer once. All subsequent views receive escaped strings.
export function escapeContent(data) {
  if (typeof data === 'string') return escape(data)
  if (Array.isArray(data)) return data.map(escapeContent)
  if (data && typeof data === 'object')
    return Object.fromEntries(Object.entries(data).map(([k,v])=>[k, escapeContent(v)]))
  return data
}

const external = 'target="_blank" rel="noopener noreferrer"'
const telephone = venue => `tel:+${venue.phone.replace(/\D/g, '')}`
const price = (menu, dish) => `${new Intl.NumberFormat('ru-RU').format(dish.price)}&nbsp;${menu.currency}`
const brandType = ({name}) => name.replace(/ *&amp; */g, '<i> &amp; </i>')
const emblem = ({emblem}) => `<img class="emblem" width="56" height="47" src="${emblem}" alt="">`

function bookingAction({venue,labels}, classes='button primary', text=labels.reserve) {
  const attrs = venue.bookingUrl ? `href="${venue.bookingUrl}" ${external}` :
    `href="${telephone(venue)}" data-book aria-haspopup="dialog"`
  return `<a class="${classes}" ${attrs}>${text}</a>`
}
const close = labels => `<button type="button" class="circle dismiss" data-close aria-label="${labels.close}" autofocus>${icon('close')}</button>`

function copyButton(value, label, labels) {
  return `<button type="button" class="copy" aria-label="${label}" title="${label}" data-copy="${value}" data-success="${labels.copied}" data-fail="${labels.copyFallback}">${icon('copy')}${icon('check')}</button>`
}

function image(dish, {hero=false, first=false}={}) {
  const {file, small, width, height} = dish.photo
  const sizes = hero ? '(min-width: 900px) 50vw, 100vw' : '(min-width: 1100px) 31vw, (min-width: 680px) 46vw, 92vw'
  const srcset = small ? `srcset="${small} 680w, ${file} ${width}w" sizes="${sizes}"` : ''
  return `<img class="crop-${dish.id}" src="${file}" ${srcset} width="${width}" height="${height}" alt="" ${first?'fetchpriority="high"':'loading="lazy" decoding="async"'}>`
}

export function header(data, home='') {
  const {brand,venue,labels:l} = data
  return `<header class="masthead">
    <div class="bar">
      <button class="nav-toggle circle" aria-controls="primary" aria-label="Открыть навигацию" aria-expanded="false">${icon('bars')}${icon('close')}</button>
      <a class="brand-home" href="${home || '#top'}" aria-label="${brand.name} — на главную">${emblem(brand)}</a>
      <nav id="primary" aria-label="Основная навигация">
        <a href="${home}#menu">${l.menu}</a>
        ${bookingAction(data, 'nav-reserve', l.booking)}
        ${data.reviews ? `<a href="reviews.html"${home?' aria-current="page"':''}>${l.reviews}</a>` : ''}
        <a href="${home}#contacts">${l.contacts}</a>
      </nav>
      <a href="${telephone(venue)}" class="direct-line" aria-label="${l.call} ${venue.phone}">${icon('phone')}<span>${venue.phone}</span></a>
    </div>
  </header>`
}

export function gallery({menu,labels:l}) {
  const dishes = menu.featured.map(id => menu.dishes.find(d => d.id===id))
  const slides = dishes.map((dish,i)=>`
    <figure class="frame" data-slide ${i?'hidden':''}>
      ${image(dish,{hero:true,first:i===0})}
      <figcaption><a href="#dish-${dish.id}" data-dish="${dish.id}">${dish.name}</a></figcaption>
    </figure>`).join('')
  const controls = dishes.length<2 ? '' : `<div class="pager">
    <button class="circle" data-move="-1" aria-label="${l.previous}">${icon('back')}</button>
    <button class="circle" data-move="1" aria-label="${l.next}">${icon('forward')}</button>
  </div>
  <div class="ticks" aria-hidden="true">${dishes.map((_,i)=>`<span ${i?'':'class="current"'}></span>`).join('')}</div>`
  return `<div class="gallery" aria-label="Фотографии блюд" role="region" aria-roledescription="Карусель">
    <div aria-live="polite" aria-atomic="true">${slides}</div>${controls}
  </div>`
}

export function intro(data) {
  const {brand,venue,labels:l}=data
  return `<section class="intro" aria-labelledby="name">
    <div class="identity">
      <img class="coast" src="${brand.art}" alt="" width="458" height="182">
      <h1 id="name">${brandType(brand)}</h1>
      <p class="descriptor">${icon('star')}${brand.descriptor}${icon('star')}</p>
      <div class="actions">
        ${bookingAction(data)}
        <a class="button secondary" href="#menu">${l.menuAction}</a>
      </div>
    </div>
    ${gallery(data)}
    <div class="facts">
      <a href="#contacts">${icon('pin')}${venue.shortStreet}</a>
      <span>${icon('clock')}${venue.hours}</span>
    </div>
  </section>`
}

function dishCard({menu,labels:l},dish) {
  return `<li class="dish" id="dish-${dish.id}" data-type="${dish.category}">
    <a class="dish-link" href="${menu.source}" ${external} data-dish="${dish.id}" aria-haspopup="dialog">
      <div class="shot">${image(dish)}<span class="circle zoom">${icon('plus')}</span></div>
      <div class="dish-copy">
        <h3>${dish.name}</h3>
        <span class="price">${price(menu,dish)}</span>
        <span class="portion">${dish.portion}</span>
      </div>
    </a>
    <template id="detail-${dish.id}">
      <div class="dish-expand">
        <img src="${dish.photo.file}" width="${dish.photo.width}" height="${dish.photo.height}" alt="">
        <div class="dish-info">
          <h2 id="dish-title">${dish.name}</h2>
          ${dish.detail ? `<p>${dish.detail}</p>` : ''}
          <div class="dish-meta"><strong>${price(menu,dish)}</strong>${icon('star')}${dish.portion}</div>
          <div class="actions dish-controls">
            <button type="button" class="circle" data-browse="-1" aria-label="${l.previous}">${icon('back')}</button>
            <button type="button" class="circle" data-browse="1" aria-label="${l.next}">${icon('forward')}</button>
          </div>
        </div>
      </div>
    </template>
  </li>`
}

export function menuSection(data) {
  const {menu,labels:l} = data
  const filters = Object.entries(menu.categories)
  return `<section class="menu wrap" id="menu" aria-labelledby="menu-title">
    <div class="section-head">
      <h2 id="menu-title">${l.menuHeading}</h2>
      ${filters.length<2?'':`<div class="filters" role="group" aria-label="Категории блюд">
        <button data-filter="all" aria-pressed="true">${l.all}</button>
        ${filters.map(([id,label])=>`<button data-filter="${id}" aria-pressed="false">${label}</button>`).join('')}
      </div>`}
    </div>
    <ul class="catalogue">${menu.dishes.map(d=>dishCard(data,d)).join('')}</ul>
    <div class="menu-note"><span>${menu.note}</span><a class="inline" href="${menu.source}" ${external}>${menu.sourceLabel}</a></div>
    <dialog class="viewer" aria-labelledby="dish-title">${close(l)}<div class="detail-body" aria-live="polite"></div></dialog>
  </section>`
}

export function booking({venue,labels:l,brand}) {
  if (venue.bookingUrl) return ''
  return `<dialog class="booking" id="reservation" aria-labelledby="book-title" aria-describedby="book-note">
    ${close(l)}${emblem(brand)}
    <h2 id="book-title">${l.booking}</h2>
    <p id="book-note">${venue.bookingNote}</p>
    <div class="book-phone"><a href="${telephone(venue)}">${venue.phone}</a>${copyButton(venue.phone,l.copyPhone,l)}</div>
    <div class="book-hours">${venue.hours}</div>
    <a class="button primary" href="${telephone(venue)}">${icon('phone')}${l.call}</a>
    <div class="message" role="status"></div>
  </dialog>`
}

function mapBlock({venue:v,labels:l,brand}) {
  if (!v.mapImage) return ''
  return `<div class="map">
    <a href="${v.mapUrl}" ${external} class="map-link" aria-label="${l.directions}">
      <img loading="lazy" width="760" height="520" src="${v.mapImage}" alt="${v.street}, ${v.city}">
      <span class="marker">${emblem(brand)}</span>
    </a>
    ${v.mapCredit ? `<a class="credit" href="${v.mapCreditUrl}" ${external}>${v.mapCredit}</a>` : ''}
  </div>`
}

export function contacts(data) {
  const {venue:v,labels:l} = data
  const address = `${v.city}, ${v.district}, ${v.street}`
  return `<section id="contacts" class="contacts" aria-labelledby="contact-title">
    <div class="wrap reach">
      <div class="details">
        <h2 id="contact-title">${l.contacts}</h2>
        <address>
          <div>${icon('pin')}<div><a href="${v.mapUrl}" ${external}>${v.city}, ${v.district}<br>${v.street}</a>${copyButton(address,l.copyAddress,l)}</div></div>
          <div>${icon('clock')}<span>${v.hours}</span></div>
          <div>${icon('phone')}<a href="${telephone(v)}">${v.phone}</a></div>
        </address>
        <div class="actions">
          <a class="button primary" href="${v.mapUrl}" ${external}>${l.directions}</a>
          ${bookingAction(data, 'inline')}
        </div>
        <div class="message" role="status"></div>
      </div>
      ${mapBlock(data)}
    </div>
  </section>`
}

function guestQuotes({source,items}, compact=false) {
  const stars=`<span class="stars" role="img" aria-label="5 из 5">${'<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.5l3.2 6.7 7.4 1-5.3 5.2 1.2 7.4-6.5-3.5-6.5 3.5 1.2-7.4-5.3-5.2 7.4-1z"/></svg>'.repeat(5)}</span>`
  const selected = compact ? items.slice(0,3) : items
  return `<ul class="reviews">${selected.map(item=>`
      <li class="review">
        <figure>
          <blockquote cite="${source}">«${item.quote}»</blockquote>
          <figcaption class="byline">
            ${stars}
            <span class="review-author">${item.author}</span>
            ${!compact && item.date ? `<span class="review-date">${item.date}</span>` : ''}
          </figcaption>
        </figure>
      </li>`).join('')}
    </ul>`
}

export function reviewPreview({reviews}) {
  if (!reviews) return ''
  return `<section class="guest-preview" id="reviews" aria-labelledby="guest-heading">
    <div class="wrap">
      <h2 id="guest-heading">${reviews.title}</h2>
      ${guestQuotes(reviews,true)}
      <a class="inline" href="reviews.html">${reviews.moreLabel}</a>
    </div>
  </section>`
}

export function reviewsSection(data) {
  const {brand,reviews:r,labels:l}=data
  return `<div class="guest-book wrap">
    <div class="guest-intro">
      <a class="guest-brand" href="./">${brandType(brand)}</a>
      <h1>${r.title}</h1>
      <p>${r.intro}</p>
      <a href="${r.source}" ${external} class="inline">${r.sourceLabel}</a>
    </div>
    ${guestQuotes(r)}
    <div class="guest-end">
      <img class="coast" src="${brand.art}" alt="" width="458" height="182">
      <div class="actions">
        ${bookingAction(data)}
        <a href="./#menu" class="button secondary">${l.menuAction}</a>
      </div>
    </div>
  </div>`
}

export function footer({brand,labels:l,reviews},home='') {
  return `<footer><div class="wrap base">
    <a href="${home || '#top'}" class="signature" aria-label="${brand.name} — на главную">${emblem(brand)}<span>${brandType(brand)}</span></a>
    <a href="${home}#menu">${l.menu}</a>${reviews && !home ? `<a href="reviews.html">${l.reviews}</a>` : ''}<a href="${home}#contacts">${l.contacts}</a>
    <a href="#top">Наверх</a>
  </div></footer>`
}
