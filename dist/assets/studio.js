(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function changePhoto(image, src, alt) {
    image.src = src
    image.alt = alt
    if (!reduced.matches) image.animate([
      {opacity:.5, clipPath:'inset(0 0 0 5%)'}, {opacity:1, clipPath:'inset(0)'}
    ], {duration:340,easing:'ease-out'})
  }

  const film = document.querySelector('#film-image')
  for (const button of document.querySelectorAll('[data-film]')) {
    button.addEventListener('click', () => {
      changePhoto(film,new URL(button.dataset.film,film.src),button.ariaLabel + ' на Западной улице')
      document.querySelectorAll('[data-film]').forEach(tab => tab.ariaPressed = String(tab===button))
    })
  }
  for (const switcher of document.querySelectorAll('[data-frames]')) {
    const frames = switcher.dataset.frames.split(',')
    const card = switcher.closest('[data-card]')
    const img = card.querySelector('.card-image img')
    let index=0
    switcher.addEventListener('click', event => {
      const control=event.target.closest('[data-dir]')
      if (!control) return
      index=(index+Number(control.dataset.dir)+frames.length)%frames.length
      changePhoto(img,new URL(frames[index],img.src),JSON.parse(switcher.dataset.alts)[index])
      switcher.querySelector('span').textContent=(index+1)+' / '+frames.length
    })
  }

  const form=document.querySelector('#trip')
  const party=document.querySelector('#party')
  const district=document.querySelector('#district')
  if (party) {
    const cards=[...document.querySelectorAll('[data-card]')]
    const apply=()=>{
      let count=0
      for(const card of cards) {
        card.hidden=Number(card.dataset.guests)<Number(party.value) || Boolean(district.value && card.dataset.district!==district.value)
        if (!card.hidden) count++
      }
      document.querySelector('[data-count]').textContent=count===0?'Нет вариантов':count===1?'1 квартира':count+' квартиры'
      document.querySelector('.empty-state').hidden=count>0
      if(count && form) {
        form.elements.flat.value=cards.find(card=>!card.hidden).querySelector('h3 a').pathname.split('/').filter(Boolean).pop()
        form.elements.flat.dispatchEvent(new Event('change',{bubbles:true}))
        if(Number(party.value)) form.elements.guests.value=party.value
      }
    }
    party.onchange=apply
    district.onchange=apply
    document.querySelector('[data-reset]').onclick=()=>{party.value='0';district.value='';apply()}
  }

  if(form) {
    const {flat,guests,arrival,departure}=form.elements
    const result=form.querySelector('.trip-result')
    const day=value=>[value.getFullYear(),String(value.getMonth()+1).padStart(2,'0'),String(value.getDate()).padStart(2,'0')].join('-')
    const tomorrow=date=>{const next=new Date(date+'T12:00:00');next.setDate(next.getDate()+1);return day(next)}
    function sync(){
      arrival.min=day(new Date())
      departure.min=tomorrow(arrival.value || arrival.min)
      arrival.setCustomValidity(arrival.value && arrival.value<arrival.min ? 'Выберите сегодняшнюю или будущую дату' : '')
      departure.setCustomValidity(departure.value && departure.value<departure.min ? 'Выезд должен быть позже заезда' : '')
      const capacity=Number(flat.selectedOptions[0].dataset.max)
      for(const option of guests.options) option.disabled=Number(option.value)>capacity
      if(Number(guests.value)>capacity) guests.value=String(capacity)
      result.hidden=true
    }
    form.addEventListener('change',sync)
    form.addEventListener('input',sync)
    sync()
    form.addEventListener('submit',event=>{
      event.preventDefault()
      sync()
      if (!form.reportValidity()) return
      const local=date=>date.split('-').reverse().join('.')
      const message='Здравствуйте, Татьяна! Хочу забронировать квартиру по адресу '+flat.selectedOptions[0].textContent+' с '+local(arrival.value)+' по '+local(departure.value)+'. Количество гостей: '+guests.value+'. Свободны ли эти даты и какая будет стоимость?'
      result.querySelector('[data-summary]').textContent=message
      const number=form.closest('.inquiry').querySelector('.owner-phone').getAttribute('href').slice(4)
      const apple=/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1)
      result.querySelector('[data-sms]').href='sms:'+number+(apple?'&':'?')+'body='+encodeURIComponent(message)
      result.hidden=false
      result.querySelector('a').focus({preventScroll:true})
      result.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'})
    })
  }
  if ('IntersectionObserver' in window && !reduced.matches) {
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.classList.add('entered');observer.unobserve(entry.target)}
    }),{threshold:.09})
    document.querySelectorAll('.section-top,.card-media,.city-picture,.review-card').forEach(el=>observer.observe(el))
  }
})()

