
(() => {
  if (document.querySelector('[data-walk-hall]')) {
    import(new URL('architecture.min.js', mapSource).href).then(module => module.startArchitecture()).catch(() => {})
  }

  const deck = document.querySelector('[data-review-deck]')
  if (deck) {
    const reviews = [...deck.querySelectorAll('.voice')]
    const tabs = [...document.querySelectorAll('[data-review-index]')]
    let active
    function selectReview(index, animate = false) {
      if (index === active) return
      const direction = active === undefined || index > active ? 1 : -1
      active = index
      reviews.forEach((review, position) => {
        review.hidden = position !== index
        if (position === index) tabs[position].setAttribute('aria-current','true')
        else tabs[position].removeAttribute('aria-current')
      })
      if (!animate || reduced.matches) return
      const copy = reviews[index].querySelector('.review-card p')
      copy.animate([
        { transform:'perspective(800px) rotateX(' + direction*-24 + 'deg) translateY(' + direction*24 + 'px)', opacity:.28 },
        { transform:'perspective(800px) rotateX(0deg)', opacity:1 }
      ],{ duration:480, easing:'cubic-bezier(.18,.84,.22,1)' })
    }
    const fromHash = reviews.findIndex(review => '#' + review.id === location.hash)
    selectReview(Math.max(0,fromHash))
    tabs.forEach((tab,index) => tab.addEventListener('click',event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      selectReview(index,true)
    }))
  }

  const dialog = document.querySelector('[data-film-dialog]')
  if (!dialog) return
  const photo = dialog.querySelector('[data-full-photo]')
  const counter = dialog.querySelector('[data-photo-count]')
  const address = dialog.querySelector('[data-film-address]')
  const arrows = [...dialog.querySelectorAll('[data-step]')]
  const close = dialog.querySelector('[data-close-gallery]')
  let frames, descriptions, originLink, current
  let touch

  function show(index,direction = 1) {
    current = (frames.length+index)%frames.length
    const url = new URL(frames[current],mapSource).href
    if (!photo.getAttribute('src')) {
      photo.src = url
      photo.alt = descriptions[current]
    } else swapPhoto(photo,url,descriptions[current],direction)
    counter.textContent = (current+1) + ' из ' + frames.length
    for (const arrow of arrows) arrow.hidden = frames.length < 2
  }

  function imageBounds(image) {
    const rect = image.getBoundingClientRect()
    const ratio = Math.min(rect.width/image.naturalWidth,rect.height/image.naturalHeight)
    const w = ratio*image.naturalWidth
    const h = ratio*image.naturalHeight
    return { x:rect.left+(rect.width-w)/2, y:rect.top+(rect.height-h)/2, w, h }
  }
  async function bridge(from) {
    try { await photo.decode() } catch { return }
    if (!dialog.open || photo.src !== from.src) return
    const to = imageBounds(photo)
    if (!from.w || !to.w) return
    photo.animate([
      { transform:'translate(' + (from.x+from.w/2-to.x-to.w/2) + 'px,' + (from.y+from.h/2-to.y-to.h/2) + 'px) scale(' + from.w/to.w + ')' },
      { transform:'none' }
    ],{ duration:550,easing:'cubic-bezier(.2,.75,.16,1)' })
  }

  document.addEventListener('click',event => {
    const link = event.target.closest('[data-open-film]')
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.defaultPrevented) return
    const card = document.getElementById('exhibit-' + link.dataset.openFilm)
    if (!card) return
    event.preventDefault()
    frames = card.dataset.photos.split(',')
    descriptions = JSON.parse(card.dataset.alts)
    const preview = link.querySelector('img')
    const preferred = Number(link.dataset.frame ?? preview.dataset.frame ?? 0)
    const source = !reduced.matches && preview.naturalWidth ? { ...imageBounds(preview),src:preview.src } : null
    originLink = link
    address.textContent = card.dataset.title
    photo.removeAttribute('src')
    dialog.showModal()
    close.focus({ preventScroll:true })
    show(preferred)
    if (source) bridge(source)
  })
  close.addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => originLink?.focus({ preventScroll:true }))
  dialog.addEventListener('click',event => {
    const arrow = event.target.closest('[data-step]')
    if (arrow) {
      const direction = Number(arrow.dataset.step)
      show(current+direction,direction)
    }
    if (event.target === dialog) dialog.close()
  })
  dialog.addEventListener('keydown',event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const direction = event.key === 'ArrowRight' ? 1 : -1
    show(current+direction,direction)
  })
  photo.addEventListener('touchstart',event => { touch = event.touches[0].clientX }, { passive:true })
  photo.addEventListener('touchend',event => {
    if (touch === undefined) return
    const delta = event.changedTouches[0].clientX-touch
    touch = undefined
    if (Math.abs(delta)>45) {
      const direction = delta<0 ? 1 : -1
      show(current+direction,direction)
    }
  },{ passive:true })
  photo.addEventListener('touchcancel',() => { touch = undefined },{ passive:true })
})()
