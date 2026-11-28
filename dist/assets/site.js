const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const menu = document.querySelector('#mobile-nav')
const toggle = document.querySelector('.menu-toggle')
const mapSource = new URL('pskov-map.geojson', document.currentScript.src)
const sections = [...document.querySelectorAll('main .section[id]')]
const links = [...document.querySelectorAll('.main-nav a, .mobile-nav a')]
if ('IntersectionObserver' in window) {
  const active = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      links.forEach(link => link.hash === '#' + entry.target.id ? link.setAttribute('aria-current','location') : link.removeAttribute('aria-current'))
    }
  }, {rootMargin:'-10% 0px -45%'})
  sections.forEach(section => active.observe(section))
}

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
    const lastSelected = selected
    selected = (index + thumbs.length) % thumbs.length
    const src = thumbs[selected].dataset.src
    const source = new URL(src, location.href).href
    const description = thumbs[selected].dataset.alt || alt
    const direction = index > lastSelected ? 1 : -1
    swapPhoto(mainPhoto, source, description, direction)
    thumbs.forEach((thumb, i) => {
      if (thumb instanceof HTMLButtonElement) thumb.setAttribute('aria-pressed', String(i === selected))
    })
    if (dialog.open) {
      if (!fullPhoto.getAttribute('src')) {
        fullPhoto.src = source
        fullPhoto.alt = description
      } else swapPhoto(fullPhoto, source, description, direction)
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
  baseMapData ??= fetch(mapSource).then(response => {
    if (!response.ok) throw new Error('Map data is unavailable')
    return response.json()
  })
  return baseMapData
}

for (const frame of document.querySelectorAll('.map-frame')) {
  const notice = frame.querySelector('.map-fallback')
  const view = frame.querySelector('[data-map]')
  const items = [...frame.querySelectorAll('[data-marker]')]
  let requestedMarker
  let focusMarker
  let initialization
  const startMap = () => (initialization ??= initializeMap())
  document.addEventListener('pskov:map-focus', event => {
    if (!items.some(item => item.dataset.id === event.detail)) return
    requestedMarker = event.detail
    if (focusMarker) focusMarker(requestedMarker)
    else startMap()
  })
  async function initializeMap() {
    if (!window.L) {
      try {
        await new Promise((resolve,reject)=>{
          const script=document.createElement('script')
          script.src=new URL('leaflet.js',mapSource)
          script.onload=resolve
          script.onerror=reject
          document.head.append(script)
        })
      } catch {notice.textContent='Откройте адрес в Яндекс Картах по ссылке рядом.';return}
    }
    const L = window.L
    const fallback = 'Карта недоступна. Откройте адрес или маршрут по ссылкам рядом.'
    if (!L) {
      notice.textContent = fallback
      return
    }
    const map = L.map(view, { scrollWheelZoom: false, minZoom: 12, maxZoom: 17, maxBounds:[[57.77,28.20],[57.87,28.41]], maxBoundsViscosity:1 })
    const markers = new Map()
    const vectorPane = map.createPane('localMap')
    vectorPane.style.zIndex = '180'
    map.attributionControl.addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>')
    fetchBaseMap().then(data => {
      L.geoJSON(data, { pane: 'localMap', interactive: false, style: vectorStyle }).addTo(map)
      notice.hidden = true
    }).catch(() => {
      notice.textContent = fallback
    })
    const points = items.map(item => [Number(item.dataset.lat), Number(item.dataset.lng)])
    if (points.length === 1) map.setView(points[0], 16)
    else map.fitBounds(points, { padding: [37, 43], maxZoom: 15 })
    const reset = frame.closest('.map-layout').querySelector('.map-reset')
    if (reset && points.length>1) {
      reset.hidden=false
      reset.onclick=()=>{map.closePopup();map.fitBounds(points,{padding:[37,43],maxZoom:15,animate:false})}
    }
    for (const [index, item] of items.entries()) {
      const icon = L.divIcon({
        className: item.hasAttribute('data-place') ? 'sight-marker' : 'map-marker', iconSize: [29, 29], popupAnchor: [0, -13],
        html: item.hasAttribute('data-place') ? '<span aria-hidden="true">◇</span>' : '<span aria-hidden="true">⌂</span>'
      })
      const marker = L.marker(points[index], { icon, title: item.dataset.title, alt: item.dataset.title })
        .bindPopup(() => item.content.firstElementChild.cloneNode(true), { minWidth: 155 })
        .addTo(map)
      marker.getElement().setAttribute('aria-label', item.dataset.title)
      markers.set(item.dataset.id, marker)
    }
    focusMarker = (id, scroll = false) => {
      const marker = markers.get(id)
      if (!marker) return
      map.setView(marker.getLatLng(), 16, { animate: false })
      marker.openPopup()
      if (scroll) view.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' })
    }
    if (requestedMarker) focusMarker(requestedMarker)
    for (const button of frame.closest('.map-layout').querySelectorAll('[data-focus-map]')) {
      button.hidden = false
      button.addEventListener('click', () => focusMarker(button.dataset.focusMap, true))
    }
  }
  if (window.IntersectionObserver) {
    const observer = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return
      observer.disconnect()
      startMap()
    }, { rootMargin: '240px' })
    observer.observe(frame)
  } else startMap()
}
