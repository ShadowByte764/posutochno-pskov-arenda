const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const header = document.querySelector('.site-header')
const menu = document.querySelector('#mobile-nav')
const toggle = document.querySelector('.menu-toggle')
const hero = document.querySelector('.hero')
const sections = [...document.querySelectorAll('main .section[id]')]
const navLinks = [...document.querySelectorAll('.main-nav a, .mobile-nav a')]
let activeSection = ''
const visualStops = [...document.querySelectorAll('.section-top, .reveal, .apartment-card, .detail-info, .detail-section, .review-grid > *, .contact-card, .faq details, .contact-section .faq, .map-layout, .city-card')]
const narrow = matchMedia('(max-width: 770px)')
const travel = value => Math.max(0, Math.min(1, value))
function updateMotion() {
  const allowed = !reduced.matches
  document.documentElement.classList.toggle('scroll-effects', allowed)
  const height = innerHeight
  const scroll = window.scrollY
  const distance = Math.max(1, document.documentElement.scrollHeight - height)
  document.documentElement.style.setProperty('--page-read', travel(scroll / distance))
  const current = sections.findLast(section => section.getBoundingClientRect().top <= height * .42)?.id ?? ''
  if (current !== activeSection) {
    activeSection = current
    navLinks.forEach(link => {
      const active = link.hash && link.hash === '#' + current
      if (active) link.setAttribute('aria-current', 'location')
      else link.removeAttribute('aria-current')
    })
  }
  if (!allowed) return
  const heroBox = hero?.getBoundingClientRect()
  const positions = visualStops.map(element => [element, element.getBoundingClientRect().top])
  if (heroBox) {
    const stage = hero.querySelector('.hero-layout')
    const length = Math.max(narrow.matches ? 320 : 430, heroBox.height - stage.offsetHeight)
    const phase = travel((80 - heroBox.top) / length)
    const ease = value => { const x = travel(value); return x * x * (3 - 2 * x) }
    hero.classList.toggle('scene-out', phase > .53)
    hero.style.setProperty('--scene', phase.toFixed(3))
    hero.style.setProperty('--scene-open', ease(phase / .51).toFixed(3))
    hero.style.setProperty('--scene-title-away', ease((phase - .04) / .42).toFixed(3))
    hero.style.setProperty('--scene-caption', ease((phase - .27) / .24).toFixed(3))
    hero.style.setProperty('--scene-second', ease((phase - .17) / .23).toFixed(3))
    hero.style.setProperty('--scene-third', ease((phase - .57) / .3).toFixed(3))
    hero.style.setProperty('--light-shift', (phase * 58).toFixed(2) + '%')
  }
  for (const [element, top] of positions) {
    const sequence = element.matches('.review-grid > :nth-child(3n), .faq details:nth-of-type(3n)') ? .12 : .045
    const staggered = element.matches('.apartment-card:nth-child(even), .city-card:nth-child(even) .reveal, .review-grid > *, .faq details')
    const order = staggered && !narrow.matches ? sequence : 0
    const entry = travel((height * (1.04 - order) - top) / (height * (narrow.matches ? .37 : .51)))
    const eased = 1 - (1 - entry) ** 2
    const focus = Math.max(-1, Math.min(1, (top - height * .31) / height))
    element.style.setProperty('--enter', eased.toFixed(3))
    element.style.setProperty('--focus', focus.toFixed(3))
  }
}
let scheduled = false

function updateScroll() {
  header.classList.toggle('compact', window.scrollY > 90)
  updateMotion()
  scheduled = false
}
function updateOnFrame() {
  if (scheduled) return
  scheduled = true
  requestAnimationFrame(updateScroll)
}
addEventListener('scroll', updateOnFrame, { passive: true })
addEventListener('resize', updateOnFrame, { passive: true })
reduced.addEventListener('change', updateOnFrame)
updateScroll()
addEventListener('load', updateOnFrame, { once: true })

function setMenu(open) {
  menu.hidden = !open
  toggle.setAttribute('aria-expanded', String(open))
  toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню')
}
toggle.addEventListener('click', () => setMenu(menu.hidden))
menu.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden) {
    setMenu(false)
    toggle.focus()
  }
})
matchMedia('(max-width: 770px)').addEventListener('change', event => {
  if (!event.matches) setMenu(false)
})

const filterRow = document.querySelector('.filter-row')
if (filterRow) {
  const buttons = [...filterRow.querySelectorAll('[data-filter]')]
  const cards = [...document.querySelectorAll('[data-card]')]
  const grid = document.querySelector('.apartment-grid')
  let animation
  filterRow.addEventListener('click', event => {
    const button = event.target.closest('[data-filter]')
    if (!button || button.getAttribute('aria-pressed') === 'true') return
    const key = button.dataset.filter
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)))
    let count = 0
    for (const card of cards) {
      const match = key === 'all' || (key === 'center' ? card.dataset.district === 'Центр' : card.dataset.guests === key)
      card.hidden = !match
      if (match) count++
    }
    filterRow.querySelector('[data-count]').textContent = count === 1 ? '1 квартира' : count + ' квартиры'
    updateOnFrame()
    grid.classList.remove('filtering')
    cancelAnimationFrame(animation)
    animation = requestAnimationFrame(() => grid.classList.add('filtering'))
  })
}

const gallery = document.querySelector('[data-gallery]')
if (gallery) {
  const thumbs = [...gallery.querySelectorAll('[data-thumb]')]
  const dialog = gallery.querySelector('[data-lightbox]')
  const mainPhoto = gallery.querySelector('[data-main-photo]')
  const fullPhoto = gallery.querySelector('[data-full-photo]')
  const galleryButton = gallery.querySelector('[data-open-gallery]')
  const closeButton = dialog.querySelector('[data-close-gallery]')
  const count = dialog.querySelector('[data-photo-count]')
  const alt = mainPhoto.alt.replace(/, фото \d+$/, '')
  let selected = 0
  let startX = null
  function select(index) {
    selected = (index + thumbs.length) % thumbs.length
    const src = thumbs[selected].dataset.src
    if (mainPhoto.getAttribute('src') !== src) {
      mainPhoto.classList.remove('frame-change')
      mainPhoto.src = src
      mainPhoto.alt = alt + ', фото ' + (selected + 1)
      requestAnimationFrame(() => mainPhoto.classList.add('frame-change'))
    }
    thumbs.forEach((thumb, i) => {
      if (thumb instanceof HTMLButtonElement) thumb.setAttribute('aria-pressed', String(i === selected))
    })
    if (dialog.open) {
      fullPhoto.src = src
      fullPhoto.alt = alt + ', фото ' + (selected + 1)
      count.textContent = (selected + 1) + ' из ' + thumbs.length
    }
  }
  galleryButton.addEventListener('click', () => {
    dialog.showModal()
    select(selected)
    closeButton.focus()
  })
  closeButton.addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => galleryButton.focus({ preventScroll: true }))
  dialog.addEventListener('click', event => {
    const step = event.target.closest('[data-step]')
    if (step) select(selected + Number(step.dataset.step))
    if (event.target === dialog) dialog.close()
  })
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    select(selected + (event.key === 'ArrowRight' ? 1 : -1))
  })
  fullPhoto.addEventListener('touchstart', event => {
    startX = event.touches[0].clientX
  }, { passive: true })
  fullPhoto.addEventListener('touchend', event => {
    if (startX === null) return
    const delta = event.changedTouches[0].clientX - startX
    startX = null
    if (Math.abs(delta) > 45) select(selected + (delta < 0 ? 1 : -1))
  }, { passive: true })
  fullPhoto.addEventListener('touchcancel', () => { startX = null }, { passive: true })
  thumbs.forEach((thumb, index) => thumb.addEventListener('click', () => select(index)))
}

let baseMapData
const vectorStyle = feature => {
  const kind = feature.properties.kind
  if (kind === 'park') return { color: '#314839', weight: 1, fillColor: '#314839', fillOpacity: .85 }
  if (kind === 'water' || kind === 'river') return { color: '#406574', weight: kind === 'river' ? 6 : 1, fillColor: '#406574', fillOpacity: .86 }
  if (kind === 'primary' || kind === 'secondary') return { color: '#b09871', weight: kind === 'primary' ? 3.4 : 2.8, opacity: .92 }
  return { color: kind === 'tertiary' ? '#8c7d6e' : '#645650', weight: kind === 'tertiary' ? 2.1 : 1.25, opacity: .88 }
}
function fetchBaseMap() {
  baseMapData ??= fetch('/posutochno-pskov-arenda/assets/pskov-map.geojson').then(response => {
    if (!response.ok) throw new Error('Map data is unavailable')
    return response.json()
  })
  return baseMapData
}

for (const frame of document.querySelectorAll('.map-frame')) {
  const notice = frame.querySelector('.map-fallback')
  const view = frame.querySelector('[data-map]')
  const items = [...frame.querySelectorAll('[data-marker]')]
  function initializeMap() {
    const L = window.L
    const fallback = 'Карта недоступна. Откройте адрес или маршрут по ссылкам рядом.'
    if (!L) {
      notice.textContent = fallback
      return
    }
    const map = L.map(view, { scrollWheelZoom: false, minZoom: 11, maxZoom: 19 })
    const markers = new Map()
    const vectorPane = map.createPane('localMap')
    vectorPane.style.zIndex = '180'
    let vectorLayer
    let tileLoaded = false
    fetchBaseMap().then(data => {
      if (tileLoaded) return
      vectorLayer = L.geoJSON(data, { pane: 'localMap', interactive: false, style: vectorStyle }).addTo(map)
      notice.hidden = true
    }).catch(() => {
      if (!tileLoaded) notice.textContent = fallback
    })
    const points = items.map(item => [Number(item.dataset.lat), Number(item.dataset.lng)])
    if (points.length === 1) map.setView(points[0], 16)
    else map.fitBounds(points, { padding: [37, 43], maxZoom: 15 })
    const tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19
    })
    tileLayer.on('tileload', () => {
      tileLoaded = true
      notice.hidden = true
    })
    tileLayer.on('tileerror', () => {
      if (!tileLoaded && !vectorLayer) notice.textContent = fallback
    })
    tileLayer.addTo(map)
    for (const [index, item] of items.entries()) {
      const icon = L.divIcon({
        className: 'map-marker', iconSize: [29, 29], popupAnchor: [0, -13],
        html: '<span aria-hidden="true">⌂</span>'
      })
      const marker = L.marker(points[index], { icon, title: item.dataset.title, alt: item.dataset.title })
        .bindPopup(() => item.content.firstElementChild.cloneNode(true), { minWidth: 155 })
        .addTo(map)
      marker.getElement().setAttribute('aria-label', item.dataset.title)
      markers.set(item.dataset.id, marker)
    }
    for (const button of frame.closest('.map-layout').querySelectorAll('[data-focus-map]')) {
      button.hidden = false
      button.addEventListener('click', () => {
        const marker = markers.get(button.dataset.focusMap)
        map.setView(marker.getLatLng(), 16, { animate: false })
        marker.openPopup()
        view.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' })
      })
    }
  }
  if (window.IntersectionObserver) {
    const observer = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return
      observer.disconnect()
      initializeMap()
    }, { rootMargin: '240px' })
    observer.observe(frame)
  } else initializeMap()
}
