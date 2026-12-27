import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {render, validate, publicFiles} from '../build.mjs'

const original = JSON.parse(readFileSync(new URL('../content.json', import.meta.url), 'utf8'))
const fixture = () => structuredClone(original)

test('render generates a stable menu and gallery from the supplied data', () => {
  const data = fixture()
  validate(data)
  const html = render(data)
  assert.deepEqual(data, original)
  assert.equal(render(data), html)
  assert.ok(html.includes(`lang="${data.lang}"`))
  assert.doesNotMatch(html, /\bundefined\b/)
  for (const {id} of data.menu.dishes) {
    assert.ok(html.includes(`id="dish-${id}"`))
    assert.ok(html.includes(`id="detail-${id}"`))
  }
  const slides = [...html.matchAll(/href="#dish-([^"]+)"/g)]
  assert.deepEqual(slides.map(match => match[1]), data.menu.featured)
})

test('a single dish needs neither filters nor a gallery pager', () => {
  const data = fixture()
  const [dish] = data.menu.dishes
  data.menu.dishes = [dish]
  data.menu.categories = {[dish.category]: data.menu.categories[dish.category]}
  data.menu.featured = [dish.id]
  const html = render(data)
  assert.doesNotMatch(html, /data-filter=|data-move=/)
  assert.ok(html.includes(`data-dish="${dish.id}"`))
})

test('text, attributes and URL query strings are escaped once', () => {
  const data = fixture()
  data.menu.dishes[0].name = 'A & B <special>'
  data.labels.close = `"Chef's" choice`
  data.menu.source = 'https://example.org/menu?day=1&lang=ru'
  const html = render(data)
  assert.match(html, /A &amp; B &lt;special&gt;/)
  assert.ok(html.includes('aria-label="&quot;Chef&#39;s&quot; choice"'))
  assert.ok(html.includes('href="https://example.org/menu?day=1&amp;lang=ru"'))
  assert.doesNotMatch(html, /<special>|&amp;amp;/)
})

test('phone booking provides a direct fallback and a dialog', () => {
  const data = fixture()
  data.venue.bookingUrl = null
  data.venue.bookingNote = 'Call the restaurant.'
  const html = render(data)
  const tel = 'tel:+' + data.venue.phone.replace(/\D/g, '')
  const bookingLinks = html.match(/<a\b[^>]*\bdata-book\b[^>]*>/g) ?? []
  assert.ok(bookingLinks.length > 0)
  assert.ok(bookingLinks.every(a => a.includes(`href="${tel}"`)))
  assert.match(html, /<dialog[^>]+id="reservation"/)
  assert.ok(html.includes(data.venue.bookingNote))
})

test('online booking replaces the phone dialog and preserves direct contact', () => {
  const data = fixture()
  data.venue.bookingUrl = 'https://example.org/book'
  delete data.venue.bookingNote
  const html = render(data)
  assert.ok(html.includes(`href="${data.venue.bookingUrl}"`))
  assert.doesNotMatch(html, /data-book\b|id="reservation"/)
  assert.match(html, /href="tel:\+\d+"/)
})

test('directions stay available when the optional map image is omitted', () => {
  const data = fixture()
  delete data.venue.mapImage
  delete data.reviews
  data.venue.mapUrl = 'https://example.org/directions'
  const html = render(data)
  assert.doesNotMatch(html, /class="map-link"|class="credit"/)
  assert.ok(html.includes(`href="${data.venue.mapUrl}"`))
})

test('review text is escaped and only the branch feed is linked',()=>{
  const data = fixture()
  data.reviews.items[0].quote='A & B <C>'
  data.reviews.items[0].author='D <E>'
  for (const page of ['home','reviews']) {
    const markup=render(data,page)
    assert.ok(markup.includes('«A &amp; B &lt;C&gt;»'))
    assert.ok(markup.includes('D &lt;E&gt;'))
  }
  const html=render(data,'reviews')
  assert.ok(html.includes('href="'+data.venue.mapUrl+'reviews/"'))
  assert.ok(!html.includes('class="gallery"'))
  assert.ok(html.includes('aria-current="page"'))
})

test('the preview follows review order and disappears without guest reviews',()=>{
  const data=fixture()
  data.reviews.items.reverse()
  const html=render(data)
  for (const [i,entry] of data.reviews.items.entries()) {
    assert.equal(html.includes('«'+entry.quote+'»'),i<3)
    assert.equal(html.includes(entry.author),i<3)
  }
  delete data.reviews
  assert.doesNotMatch(render(data),/guest-preview|reviews\.html/)
})

test('the public file list excludes working data and source files',()=>{
  const files=publicFiles(fixture())
  for(const name of ['index.html','reviews.html','crops.css','site.js']) assert(files.has(name))
  for(const name of ['content.json','sources.json','build.mjs','work/ym-widget.html','serve.mjs']) assert(!files.has(name))
})

for (const [problem, change] of Object.entries({
  'missing language': d => delete d.lang,
  'missing label': d => delete d.labels.reserve,
  'missing review link text': d => delete d.reviews.moreLabel,
  'missing review author': d => delete d.reviews.items[0].author,
  'missing review quote': d => delete d.reviews.items[0].quote,
  'review for a different venue': d => d.reviews.source='https://yandex.ru/maps/org/other/123/reviews/',
  'non-five-star review': d => d.reviews.items[0].rating=4,
  'unknown review rating': d => delete d.reviews.items[0].rating,
  'URL with user information': d => d.menu.source='https://editor@example.org/menu',
  'missing menu note': d => delete d.menu.note,
  'empty brand name': d => { d.brand.name = ' ' },
  'bad phone': d => { d.venue.phone = '123' },
  'no booking method': d => { d.venue.bookingUrl = null; delete d.venue.bookingNote },
  'non-HTTPS booking': d => { d.venue.bookingUrl = 'http://example.org/book' },
  'non-HTTPS map': d => { d.venue.mapUrl = 'http://example.org/map' },
  'invalid menu URL': d => { d.menu.source = '/menu' },
  'missing dish ID': d => d.menu.dishes.push({...d.menu.dishes[0], id: undefined}),
  'duplicate dish ID': d => d.menu.dishes.push({...d.menu.dishes[0]}),
  'duplicate slide': d => d.menu.featured.push(d.menu.featured[0]),
  'unresolved slide': d => d.menu.featured.push('missing-' + d.menu.featured[0]),
  'reserved category': d => { d.menu.categories.all = 'All' },
  'negative price': d => { d.menu.dishes[0].price = -1 },
  'missing image': d => { d.menu.dishes[0].photo.file = 'assets/missing-fixture.webp' },
  'invalid image dimensions': d => { d.menu.dishes[0].photo.width = 0 }
})) {
  test('invalid content fails before rendering — ' + problem, () => {
    const data = fixture()
    change(data)
    assert.throws(() => validate(data), /content\.json/)
    assert.throws(() => render(data), /content\.json/)
  })
}
