const filmSource = new URL('film.min.js', mapSource)
let filmModule
const loadFilm = () => (filmModule ??= import(filmSource.href).catch(() => null))
const mediaTurns = new WeakMap()
const still = source => {
  const photo = new Image()
  photo.src = source
  return photo
}

function animatePhoto(host, oldPhoto, incoming, direction, contain) {
  if (!oldPhoto?.naturalWidth || !incoming?.naturalWidth || reduced.matches) return
  const animated = performance.now()
  loadFilm().then(film => {
    if (reduced.matches || performance.now() - animated > 150 || !host.isConnected) return
    if (film?.transitionPhoto({ host, oldImage:oldPhoto, newImage:incoming, direction, contain })) return
    host.animate([{clipPath: direction > 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)'}, {clipPath:'inset(0)'}], {
      duration:400, easing:'cubic-bezier(.24,.78,.22,1)'
    })
  })
}

async function swapPhoto(image, source, alt, direction = 1) {
  const turn = (mediaTurns.get(image) || 0) + 1
  mediaTurns.set(image, turn)
  if (image.src === source && image.complete) return
  const incoming = still(source)
  const oldPhoto = image.complete && image.naturalWidth ? still(image.currentSrc || image.src) : null
  try { await incoming.decode() } catch { return }
  if (turn !== mediaTurns.get(image)) return
  image.src = source
  image.alt = alt
  animatePhoto(image.parentElement, oldPhoto, incoming, direction, true)
}
if (!reduced.matches) {
  const stage = document.querySelector('[data-scene]')
  if (stage && navigator.connection?.saveData !== true) {
    const launch = () => {
      if (!reduced.matches && stage.getBoundingClientRect().bottom > 0) {
        loadFilm().then(film => film?.room(stage)).catch(() => {})
      }
    }
    const poster = stage.querySelector('img')
    if (poster.complete) setTimeout(launch, 200)
    else poster.addEventListener('load', () => setTimeout(launch, 200), { once:true })
  }
}

(() => {
  const exhibition = document.querySelector('[data-exhibition]')
  const cards = [...document.querySelectorAll('[data-card]')]
  const addresses = [...document.querySelectorAll('[data-exhibit]')]
  const form = document.querySelector('#trip')
  const party = document.querySelector('#party')
  const district = document.querySelector('#district')
  let apartment
  let storiesTurn = 0
  const city = document.querySelector('[data-city]')
  const stories = [...document.querySelectorAll('[data-story]')]
  const chapters = [...document.querySelectorAll('[data-story-link]')]
  let chapter

  for (const switcher of document.querySelectorAll('[data-frames]')) {
    const frames = switcher.dataset.frames.split(',')
    const descriptions = JSON.parse(switcher.dataset.alts)
    const img = switcher.closest('[data-card]').querySelector('.card-image img')
    let index = 0
    switcher.addEventListener('click', event => {
      const control = event.target.closest('[data-dir]')
      if (!control) return
      const dir = Number(control.dataset.dir)
      index = (index+dir+frames.length)%frames.length
      swapPhoto(img, new URL(frames[index],mapSource).href, descriptions[index], dir)
      switcher.querySelector('span').textContent = (index+1) + ' / ' + frames.length
    })
  }

  function selectApartment(next, effect = false) {
    const previous = apartment
    const before = previous?.querySelector('img')
    apartment = next
    cards.forEach(card => { card.hidden = card !== next })
    addresses.forEach(address => {
      if (address.dataset.exhibit === next?.dataset.id) address.setAttribute('aria-current','true')
      else address.removeAttribute('aria-current')
    })
    if (!effect || !before?.naturalWidth || next === previous || !next || reduced.matches) return
    const image = next.querySelector('img')
    const after = still(image.src)
    const old = still(before.currentSrc || before.src)
    const direction = cards.indexOf(next) > cards.indexOf(previous) ? 1 : -1
    after.decode().then(() => {
      if (apartment !== next) return
      animatePhoto(image.parentElement, old, after, direction, true)
      next.querySelector('.card-body').animate([
        {clipPath: direction > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)',transform:'perspective(800px) rotateY(-12deg)',transformOrigin:'left center'},
        {clipPath:'inset(0)',transform:'none'}
      ],{duration:450,easing:'cubic-bezier(.17,.84,.23,1)'})
    }).catch(() => {})
  }

  function filter(syncBooking = true) {
    const available = cards.filter(card => Number(card.dataset.guests) >= Number(party.value)
      && (!district.value || card.dataset.district === district.value))
    addresses.forEach((address, index) => { address.hidden = !available.includes(cards[index]) })
    const nav = exhibition.previousElementSibling
    nav.hidden = available.length === 0
    document.querySelector('[data-count]').textContent = available.length === 0 ? 'Нет вариантов'
      : available.length === 1 ? '1 квартира' : available.length + ' квартиры'
    document.querySelector('.empty-state').hidden = available.length > 0
    selectApartment(available.includes(apartment) ? apartment : available[0])
    if (syncBooking && apartment) {
      setApartment(apartment.dataset.id)
      if (Number(party.value)) {
        form.elements.guests.value = party.value
        form.elements.guests.dispatchEvent(new Event('change',{bubbles:true}))
      }
    }
  }

  function setApartment(id) {
    if (!form) return
    form.elements.flat.value = id
    form.elements.flat.dispatchEvent(new Event('change',{bubbles:true}))
  }

  if (exhibition) {
    apartment = cards.find(card => '#'+card.id === location.hash) || cards[0]
    filter(false)
    party.addEventListener('change', () => filter())
    district.addEventListener('change', () => filter())
    document.querySelector('[data-reset]').addEventListener('click', () => {
      party.value = '0'
      district.value = ''
      filter()
    })
    addresses.forEach((address,index) => address.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      selectApartment(cards[index],true)
    }))
    exhibition.addEventListener('click', event => {
      const action = event.target.closest('[data-book]')
      if (action) setApartment(action.dataset.book)
    })
  }

  async function selectStory(next, effect = false) {
    const previous = chapter
    if (next === previous) return
    const turn = ++storiesTurn
    const incoming = next.querySelector('img')
    const before = previous?.querySelector('img')
    const previousImage = before?.naturalWidth ? still(before.currentSrc || before.src) : null
    chapter = next
    chapters.forEach(control => {
      if (control.dataset.storyLink === next.dataset.id) control.setAttribute('aria-current','true')
      else control.removeAttribute('aria-current')
    })
    const reveal = effect && previous && !reduced.matches
    stories.forEach(story => {
      story.classList.remove('underlay','incoming')
      story.hidden = story !== next && (!reveal || story !== previous)
      story.inert = story !== next
    })
    if (!reveal) return
    previous.classList.add('underlay')
    next.classList.add('incoming')
    try {
      await incoming.decode()
      if (turn !== storiesTurn) return
      const direction = stories.indexOf(next) > stories.indexOf(previous) ? 1 : -1
      animatePhoto(incoming.parentElement,previousImage,incoming,direction,false)
      next.querySelector('.city-copy').animate([
        {clipPath:'inset(100% 0 0 0)',transform:'translateY(26px)'},
        {clipPath:'inset(0)',transform:'none'}
      ],{duration:620,easing:'cubic-bezier(.25,.86,.2,1)'})
    } catch {
      // The story and map links stay accessible if its image fails to load.
    } finally {
      if (turn === storiesTurn) {
        previous.hidden = true
        previous.classList.remove('underlay')
        next.classList.remove('incoming')
      }
    }
  }

  if (city) {
    selectStory(stories.find(story => '#'+story.id === location.hash) || stories[0])
    chapters.forEach((control,index) => control.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      selectStory(stories[index],true)
    }))
    city.addEventListener('click', event => {
      const link = event.target.closest('[data-map-story]')
      if (link) document.dispatchEvent(new CustomEvent('pskov:map-focus', { detail:link.dataset.mapStory }))
    })
  }

  if (form) {
    const {flat,guests,arrival,departure} = form.elements
    const result = form.querySelector('.trip-result')
    const day = value => [value.getFullYear(),String(value.getMonth()+1).padStart(2,'0'),String(value.getDate()).padStart(2,'0')].join('-')
    const tomorrow = date => { const next = new Date(date+'T12:00:00'); next.setDate(next.getDate()+1); return day(next) }
    function sync() {
      arrival.min = day(new Date())
      departure.min = tomorrow(arrival.value || arrival.min)
      arrival.setCustomValidity(arrival.value && arrival.value < arrival.min ? 'Выберите сегодняшнюю или будущую дату' : '')
      departure.setCustomValidity(departure.value && departure.value < departure.min ? 'Выезд должен быть позже заезда' : '')
      const capacity = Number(flat.selectedOptions[0].dataset.max)
      for (const option of guests.options) option.disabled = Number(option.value) > capacity
      if (Number(guests.value) > capacity) guests.value = String(capacity)
      result.hidden = true
    }
    form.addEventListener('change',sync)
    form.addEventListener('input',sync)
    sync()
    form.addEventListener('submit',event => {
      event.preventDefault()
      sync()
      if (!form.reportValidity()) return
      const local = date => date.split('-').reverse().join('.')
      const message = 'Здравствуйте, Татьяна! Хочу забронировать квартиру по адресу ' + flat.selectedOptions[0].textContent + ' с ' + local(arrival.value) + ' по ' + local(departure.value) + '. Количество гостей: ' + guests.value + '. Свободны ли эти даты и какая будет стоимость?'
      result.querySelector('[data-summary]').textContent = message
      const number = form.closest('.inquiry').querySelector('.owner-phone').getAttribute('href').slice(4)
      const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      result.querySelector('[data-sms]').href = 'sms:'+number+(apple?'&':'?')+'body='+encodeURIComponent(message)
      result.hidden = false
      result.querySelector('a').focus({preventScroll:true})
      result.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'})
    })
  }

  if (matchMedia('(pointer:fine) and (hover:hover)').matches) {
    const cursor = document.createElement('span')
    cursor.className = 'film-cursor'
    cursor.setAttribute('aria-hidden','true')
    document.body.append(cursor)
    document.addEventListener('pointermove', event => {
      const stage = event.target.closest('.opening-stage,.card-image,.city-picture,.gallery-stage')
      const action = event.target.closest('a,button')
      cursor.classList.toggle('active', !!stage && event.pointerType === 'mouse' && !reduced.matches)
      cursor.classList.toggle('engaged', !!action)
      if (!stage || reduced.matches) return
      cursor.style.left = event.clientX+'px'
      cursor.style.top = event.clientY+'px'
    }, { passive:true })
    document.addEventListener('pointerout', event => { if (!event.relatedTarget) cursor.classList.remove('active') })
    window.addEventListener('scroll', () => cursor.classList.remove('active'), { passive:true })
    for (const action of document.querySelectorAll('[data-magnet]')) {
      action.addEventListener('pointermove', event => {
        if (reduced.matches || event.pointerType !== 'mouse') return
        const rect = action.getBoundingClientRect()
        action.style.setProperty('--magnet-x', ((event.clientX-rect.left-rect.width/2)*.15)+'px')
        action.style.setProperty('--magnet-y', ((event.clientY-rect.top-rect.height/2)*.25)+'px')
      })
      action.addEventListener('pointerleave', () => {
        action.style.removeProperty('--magnet-x')
        action.style.removeProperty('--magnet-y')
      })
    }
  }
})()

