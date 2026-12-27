'use strict'
const $ = (selector, root=document) => root.querySelector(selector)
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)]
const wrap = (index, size) => (index + size) % size

function navigation() {
  const button = $('.nav-toggle')
  const header = $('.masthead')
  const isOpen = () => button.getAttribute('aria-expanded') === 'true'
  function toggle(open) {
    button.setAttribute('aria-expanded', String(open))
    button.setAttribute('aria-label', open?'Закрыть навигацию':'Открыть навигацию')
    header.classList.toggle('expanded',open)
  }
  button.addEventListener('click',e=>{
    toggle(!isOpen())
    if(isOpen() && e.detail===0) $('#primary a').focus({preventScroll:true})
  })
  document.addEventListener('click',e=>{
    if (isOpen() && !button.contains(e.target)) toggle(false)
  })
  document.addEventListener('focusin',e=>{
    if (!header.contains(e.target)) toggle(false)
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && isOpen()) {toggle(false);button.focus()}
  })
  matchMedia('(min-width: 900px)').addEventListener('change',()=>toggle(false))
}

function setupDialog(dialog) {
  $('[data-close]',dialog).addEventListener('click',()=>dialog.close())
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog) return
    const r=dialog.getBoundingClientRect()
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close()
  })
}

function bindPaging(el, move) {
  el.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault()
      move(e.key==='ArrowLeft'?-1:1)
    }
  })
  let start
  el.addEventListener('touchstart', e=>{
    start = e.touches.length===1 ? e.touches[0] : null
  },{passive:true})
  el.addEventListener('touchend', e=>{
    if(!start) return
    const dx = e.changedTouches[0].clientX-start.clientX
    const dy = e.changedTouches[0].clientY-start.clientY
    if(Math.abs(dx)>44 && Math.abs(dx)>1.6*Math.abs(dy)) move(dx>0?-1:1)
    start=null
  },{passive:true})
}

function gallery() {
  const gallery = $('.gallery')
  const frames = $$('[data-slide]',gallery)
  if(frames.length<2) return
  const ticks = $$('.ticks span',gallery)
  let current=0
  function move(delta) {
    const onCaption = frames[current].contains(document.activeElement)
    frames[current].hidden=true
    ticks[current].classList.remove('current')
    current=wrap(current+delta,frames.length)
    frames[current].hidden=false
    ticks[current].classList.add('current')
    if(onCaption) $('a',frames[current]).focus({preventScroll:true})
  }
  $$('[data-move]',gallery).forEach(btn=>btn.addEventListener('click',()=>move(Number(btn.dataset.move))))
  bindPaging(gallery,move)
}

function menu() {
  const cards = $$('.dish')
  const filters = $$('[data-filter]')
  filters.forEach(btn=>btn.addEventListener('click',()=>{
    const category = btn.dataset.filter
    filters.forEach(tab=>tab.setAttribute('aria-pressed',String(tab===btn)))
    cards.forEach(card=>card.hidden=category!=='all' && category!==card.dataset.type)
  }))
  const viewer = $('.viewer')
  const body = $('.detail-body',viewer)
  let ids, current
  function show() {
    const template=document.getElementById('detail-'+ids[current])
    const focus = document.activeElement?.dataset.browse
    body.replaceChildren(template.content.cloneNode(true))
    $('.dish-controls',viewer).hidden=ids.length<2
    if(focus) {
      const active = $(`[data-browse="${focus}"]`,viewer)
      active.focus({preventScroll:true})
      active.scrollIntoView({block:'nearest',behavior:'instant'})
    } else viewer.scrollTop=0
  }
  function move(delta) {
    current=wrap(current+delta, ids.length)
    show()
  }
  $$('[data-dish]').forEach(link=>link.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return
    e.preventDefault()
    ids = link.closest('.gallery') ? $$('.gallery [data-dish]').map(a=>a.dataset.dish) :
      cards.filter(card=>!card.hidden).map(card=>$('[data-dish]',card).dataset.dish)
    current=ids.indexOf(link.dataset.dish)
    show()
    viewer.showModal()
  }))
  viewer.addEventListener('click',e=>{
    const button=e.target.closest('[data-browse]')
    if(button) move(Number(button.dataset.browse))
  })
  bindPaging(viewer,move)
}

function reservations() {
  const dialog = $('#reservation')
  if(!dialog) return
  $$('[data-book]').forEach(link=>link.addEventListener('click',e=>{
    e.preventDefault()
    // The mobile nav collapses when the dialog opens. Restore focus to its visible control.
    if(link.closest('.expanded')) $('.nav-toggle').focus({preventScroll:true})
    dialog.showModal()
  }))
}

function copyActions() {
  $$('[data-copy]').forEach(button=>{
    const status = $('.message',button.closest('dialog,.details'))
    let timer
    button.addEventListener('click',async()=>{
      clearTimeout(timer)
      try {
        await navigator.clipboard.writeText(button.dataset.copy)
        button.classList.add('success')
        status.textContent=button.dataset.success
      } catch {
        status.textContent=button.dataset.fail+' — '+button.dataset.copy
      }
      timer=setTimeout(()=>{button.classList.remove('success');status.textContent=''},4000)
    })
  })
}

navigation()
$$('dialog').forEach(setupDialog)
if ($('.gallery')) gallery()
if ($('.viewer')) menu()
reservations()
copyActions()
document.documentElement.classList.remove('no-js')
