const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const axe=require('axe-core')
const {mkdirSync,writeFileSync}=require('node:fs')
const data=require('../content.json')
const {venue,menu}=data
const base='http://127.0.0.1:'+(process.env.PORT||4173)+'/'
const results={screens:[],accessibility:[],errors:[]}

async function accessibility(p,mode) {
  if (!await p.evaluate(()=>Boolean(window.axe))) await p.evaluate(axe.source)
  const issues=await p.evaluate(async()=>{
    const result=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
    return {pass:result.passes.length,violations:result.violations.map(v=>[v.id,v.nodes.map(n=>[n.target,n.failureSummary])])}
  })
  results.accessibility.push({mode,...issues})
  if(issues.violations.length) console.log(mode,JSON.stringify(issues.violations))
}

async function swipe(p, selector) {
  const box=await p.locator(selector).boundingBox()
  const session=await p.context().newCDPSession(p)
  for(const [type,frac] of [['touchStart',.8],['touchMove',.55],['touchMove',.25],['touchEnd',0]]) {
    await session.send('Input.dispatchTouchEvent',{type,touchPoints:frac ? [{x:box.x+box.width*frac,y:box.y+box.height*.4}] : []})
  }
  await session.detach()
}

async function screen(browser,width,height) {
  const mobile=width<900
  const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,locale:'ru-RU',reducedMotion:'reduce'})
  const size=width+'x'+height
  const full=[390,1440].includes(width)
  const errors=results.errors
  p.setDefaultTimeout(4500)
  p.on('pageerror',err=>errors.push([size,err.message]))
  p.on('console',m=>{ if(m.type()==='error')errors.push([size,m.text()]) })
  p.on('response',r=>{if(r.status()>=400)errors.push([size,r.url(),r.status()])})
  p.on('requestfailed',r=>{ if(!r.failure()?.errorText?.includes('ABORTED')) errors.push([size,r.url(),r.failure()]) })
  // Inspect the text sent to the Clipboard API without touching the user's clipboard.
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.testCopy=text}}}))
  await p.route('**/*',route=>{
    if(route.request().url().startsWith(base)) return route.continue()
    errors.push([size,'Unexpected offsite request',route.request().url()])
    return route.abort()
  })
  const at=s=>p.locator(s)
  const click=s=>at(s).click()
  const checkReviews=async items=>{
    assert.deepEqual(await at('.review blockquote').allTextContents(),items.map(r=>'«'+r.quote+'»'))
    assert.deepEqual(await at('.review-author').allTextContents(),items.map(r=>r.author))
    assert.equal(await at('.review .stars svg').count(),items.length*5)
    assert.equal(await at('.review blockquote[cite="'+data.reviews.source+'"]').count(),items.length)
  }
  const shot=async label=>{if(full)await p.screenshot({path:'work/qa/'+size+'-'+label+'.png'})}
  const move=s=>p.evaluate(s=>document.querySelector(s).scrollIntoView({block:'start'}),s)
  try {
    assert.equal((await p.goto(base)).status(),200)
    await p.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()}))
    })
    const metrics=await p.evaluate(()=>({
      scroll:document.documentElement.scrollWidth,
      client:document.documentElement.clientWidth,
      fonts:[...document.fonts].filter(font=>font.status==='loaded').map(font=>font.family),
      loaded:[...document.images].every(img=>img.naturalWidth>0),
      title:document.querySelector('h1').innerText
    }))
    assert.equal(metrics.scroll,metrics.client,'page width')
    assert(metrics.loaded)
    assert(metrics.fonts.includes('Manrope')&&metrics.fonts.includes('Cormorant Garamond'))
    assert.equal(metrics.title,data.brand.name)
    assert.equal(await at('.dish').count(),menu.dishes.length)
    assert.equal(await at('.map-link').getAttribute('href'),venue.mapUrl)
    assert.equal(await at('.menu-note a').getAttribute('href'),menu.source)
    const calls=await at('[href^="tel:"]').evaluateAll(els=>els.map(e=>e.getAttribute('href')))
    assert(calls.length>0&&calls.every(t=>t==='tel:+'+venue.phone.replace(/\D/g,'')))
    for(const d of menu.dishes) {
      const row=at('#dish-'+d.id)
      assert.equal(await row.locator('h3').innerText(),d.name)
      assert.equal(await row.locator('.portion').innerText(),d.portion)
      assert.equal((await row.locator('.price').innerText()).replace(/\D/g,''),String(d.price))
    }
    await shot('home')
    assert.equal(await at('#menu + #reviews + #contacts').count(),1)
    assert.equal(await at('#reviews .review').count(),3)
    await checkReviews(data.reviews.items.slice(0,3))
    if(full) {
      await p.screenshot({path:'work/qa/'+size+'-page.png',fullPage:true})
      await accessibility(p,size+' home')
    }
    const slide=()=>at('[data-slide]:visible a').getAttribute('data-dish')
    assert.equal(await slide(),menu.featured[0])
    if(width===390) {
      await swipe(p,'.gallery')
      assert.equal(await slide(),menu.featured[1])
      await click('[data-move="-1"]')
    }
    if(full) {
      for(let i=1;i<=menu.featured.length;i++) {
        await click('[data-move="1"]')
        assert.equal(await slide(),menu.featured[i%menu.featured.length])
        const within=await at('[data-slide]:visible figcaption a').evaluate(el=>el.getBoundingClientRect().right<document.querySelector('.pager').getBoundingClientRect().left)
        assert(within,'Gallery caption overlapped paging buttons')
      }
      await p.keyboard.press('ArrowLeft')
      assert.equal(await slide(),menu.featured.at(-1))
      await click('[data-slide]:visible a')
      assert(await at('dialog.viewer').isVisible())
      await p.keyboard.press('Escape')
    }
    if(mobile) {
      await click('.nav-toggle')
      assert(await at('#primary').isVisible())
      await shot('navigation')
      if(width===390) {
        const navBox=await at('#primary').boundingBox()
        await p.touchscreen.tap(155,navBox.y+navBox.height+24)
        assert(!await at('#primary').isVisible())
        assert(!await at('#reservation').isVisible())
        await at('.nav-toggle').focus()
        await p.keyboard.press('Enter')
        assert(await p.evaluate(()=>document.activeElement.matches('#primary a[href="#menu"]')))
      }
      await p.keyboard.press('Escape')
      assert.equal(await at('.nav-toggle').getAttribute('aria-expanded'),'false')
      await click('.nav-toggle')
    }
    await click('.nav-reserve')
    assert(await at('#reservation').isVisible())
    await shot('book')
    if(full) await accessibility(p,size+' booking')
    await click('.booking .copy')
    assert.equal(await p.evaluate(()=>window.testCopy),venue.phone)
    await p.keyboard.press('Escape')
    assert(!await at('#reservation').isVisible())
    assert(await p.evaluate(()=>document.activeElement.matches('.nav-toggle,.nav-reserve')),'restore booking focus')
    await click('.identity .primary')
    await click('.booking .dismiss')
    await click('.identity .secondary')
    assert(p.url().endsWith('#menu'))
    assert((await at('#menu-title').boundingBox()).y>=(await at('.masthead').boundingBox()).height-1)
    await shot('menu')
    for(const key of Object.keys(menu.categories)) {
      await click('[data-filter="'+key+'"]')
      const matching=menu.dishes.filter(d=>d.category===key)
      assert.equal(await at('.dish:visible').count(),matching.length)
      await at('.dish:visible a').first().click()
      assert.equal(await at('#dish-title').innerText(),matching[0].name)
      await at('.viewer img').evaluate(img=>img.decode())
      if(key===Object.keys(menu.categories)[0]){
        await shot('detail')
        if(full)await accessibility(p,size+' dish')
      }
      if(matching.length>1){
        await click('[data-browse="1"]')
        assert.equal(await at('#dish-title').innerText(),matching[1].name)
        await p.keyboard.press('ArrowLeft')
        assert.equal(await at('#dish-title').innerText(),matching[0].name)
      }
      await p.keyboard.press('Escape')
      assert(await p.evaluate(()=>document.activeElement.classList.contains('dish-link')))
    }
    await click('[data-filter="all"]')
    assert.equal(await at('.dish:visible').count(),menu.dishes.length)
    if(mobile)await click('.nav-toggle')
    await click('#primary a[href="#contacts"]')
    assert(p.url().endsWith('#contacts'))
    await shot('contacts')
    if(width===390 || width===320) {
      await at('.map').scrollIntoViewIfNeeded()
      await at('.map').screenshot({path:'work/qa/'+size+'-map.png'})
    }
    await click('.details .copy')
    assert.equal(await p.evaluate(()=>window.testCopy),[venue.city,venue.district,venue.street].join(', '))
    await click('.details [data-book]')
    assert(await at('#reservation').isVisible())
    await p.keyboard.press('Escape')
    await click('.brand-home')
    assert(p.url().endsWith('#top'))
    assert.equal(await p.evaluate(()=>window.scrollY),0)
    if(full) {
      await at('.guest-preview').screenshot({path:'work/qa/'+size+'-preview.png'})
      await at('.guest-preview .inline').focus()
      await p.keyboard.press('Enter')
    } else {
      if(mobile) await click('.nav-toggle')
      await click('#primary a[href="reviews.html"]')
    }
    await p.waitForURL(base+'reviews.html')
    await p.evaluate(()=>document.fonts.ready.then(()=>true))
    assert.equal(await at('.reviews .review').count(),5)
    await checkReviews(data.reviews.items)
    assert.equal(await at('.guest-intro .inline').getAttribute('href'),data.reviews.source)
    assert(await p.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth))
    assert.equal(await at('meta[http-equiv="Content-Security-Policy"]').count(),1)
    assert.equal(await at('script:not([src]),[style]').count(),0)
    if(full){
      await p.screenshot({path:'work/qa/'+size+'-reviews.png',fullPage:true})
      await accessibility(p,size+' reviews')
    }
    await click('.guest-end [data-book]')
    assert(await at('#reservation').isVisible())
    await p.keyboard.press('Escape')
    await click('.guest-end .secondary')
    await p.waitForURL(base+'#menu')
    assert(await at('#menu-title').isVisible())
    await p.locator('h1').evaluate(el=>el.textContent='Большой ресторан с очень длинным названием')
    assert(await p.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth))
    results.screens.push(size)
    console.log('PASS',size)
  } catch(e) {
    await p.screenshot({path:'work/qa/'+size+'-error.png'})
    errors.push([size,e.message])
    console.error(size,e.stack)
  } finally {await p.close()}
}

async function run(){
  mkdirSync('work/qa',{recursive:true})
  const browser=await chromium.launch({channel:process.env.CHANNEL||'chrome',headless:true})
  try {
    for(const [w,h] of [[390,844],[1440,900],[320,568],[375,667],[430,932],[768,1024],[844,390],[900,700],[1024,768],[1280,720],[1920,1080]]){
      await screen(browser,w,h)
      if(results.errors.length>=3) break
    }
    const p=await browser.newPage({javaScriptEnabled:false,viewport:{width:375,height:720}})
    await p.goto(base)
    assert(await p.locator('#primary').isVisible())
    assert.equal(await p.locator('.dish:visible').count(),menu.dishes.length)
    assert((await p.locator('.identity .primary').getAttribute('href')).startsWith('tel:'))
    assert.equal(await p.locator('#reviews .review:visible').count(),3)
    await p.locator('#reviews a[href="reviews.html"]').click()
    assert.equal(await p.locator('.review').count(),data.reviews.items.length)
    assert.equal((await p.request.get(base+'content.json')).status(),404)
    assert.equal((await p.request.get(base+'work/preview.log')).status(),404)
    console.log('PASS HTML fallback and private files')
  }finally{await browser.close()}
  writeFileSync('work/qa/report.json',JSON.stringify(results,null,2))
  assert.deepEqual(results.errors,[])
  assert(!results.accessibility.some(x=>x.violations.length),'axe findings')
  console.log('PASS accessibility scans',results.accessibility.length)
}
run().catch(e=>{ console.error(e);process.exitCode=1 })
