import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { apartments, brand, city, phone, priceNote, profile, questions, sharedAmenities, tel } from './data.mjs'

const origin = process.env.SITE_ORIGIN || 'https://kvartiry-tatyany-pskov.genuineamity33.chatgpt.site'
const basePath = (process.env.BASE_PATH || '').replace(/\/$/, '')
const assets = (await readdir('dist/assets')).sort((first, second) => first.localeCompare(second, 'en', { numeric: true }))
const geo = {
  zapadnaya: [57.8162198, 28.2833260],
  kommunalnaya: [57.8172810, 28.2842964],
  sovetskaya: [57.8180902, 28.3324085],
  truda: [57.8232520, 28.3344402]
}
const homeDescription = 'Квартиры Татьяны в Пскове посуточно. Четыре адреса, фотографии, условия проживания и отзывы. Бронирование на Авито.'
const credits = JSON.parse(await import('node:fs/promises').then(fs => fs.readFile('credits.json', 'utf8')).catch(() => '{}'))
const photoSources = {
  zapadnaya: { title: 'Западная ул., 8', url: 'https://pskov.olan.ru/day-flat/two-rooms/124954403-60-0-m-etazh-3-5-4000-rub-ul-zapadnaya' },
  kommunalnaya: { title: 'Коммунальная ул., 52', url: apartments.find(apt => apt.id === 'kommunalnaya').ostrovok },
  truda: { title: 'ул. Труда, 7', url: 'https://pskov.olan.ru/day-flat/one-room/115847082-33-0-m-etazh-1-4-3300-rub-ul-truda' }
}
const nav = [['apartments','Квартиры'],['map','Карта'],['reviews','Отзывы'],['pskov','Псков'],['contacts','Контакты']]
const star = '<span aria-hidden="true">★</span>'
const cash = value => new Intl.NumberFormat('ru-RU').format(value) + ' ₽'
const esc = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]))
const avito = apt => 'https://www.avito.ru/pskov/kvartiry/' + apt.avito
const pathFor = apt => '/kvartiry/' + apt.id + '/'
const assetPath = asset => '/assets/' + asset
const maps = text => 'https://yandex.ru/maps/25/pskov/?text=' + encodeURIComponent('Псков, ' + text)
const route = apt => 'https://yandex.ru/maps/25/pskov/?mode=routes&rtext=~' + geo[apt.id].join(',') + '&rtt=auto'
const photos = apt => assets.filter(asset => new RegExp('^' + apt.id + '-[0-9]+\\.webp$').test(asset))
const cover = apt => assetPath(photos(apt)[0])
const ext = (label, url, className = '') => `<a class="${className}" href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`
const plural = count => count % 100 >= 11 && count % 100 <= 14 ? 'отзывов' : ({1:'отзыв',2:'отзыва',3:'отзыва',4:'отзыва'}[count % 10] || 'отзывов')
const ratingText = apt => (apt.rating ? `<strong>${star} ${apt.rating}</strong> <span class="dot">·</span> ` : '') + apt.count + ' ' + plural(apt.count)
const logo = '<span class="logomark" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M6 33V19h5v-5h5V8l4-3 4 3v6h5v5h5v14H6Zm9 0V23l5-5 5 5v10M2 36h36" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></span>'
const image = (asset, alt, eager = false, extra = '') => `<img src="${assetPath(asset)}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" ${extra}>`
const price = apt => `<span class="price">от <strong>${cash(apt.price)}</strong> <span>/ сутки</span></span>`
const review = ([author, date, stars, quote, partial]) => `<article class="review-card"><div class="review-stars" aria-label="Оценка ${stars} из 5"><span aria-hidden="true">${'★'.repeat(stars)}<i>${'★'.repeat(5-stars)}</i></span><span class="review-source">Авито</span></div><p>${partial ? esc(quote) : '«' + esc(quote) + '»'}</p><div class="review-author"><span>${esc(author)}</span><span>${date}</span></div>${partial ? '<small>По видимой части отзыва</small>' : ''}</article>`
const mapCard = apt => `<div class="map-popup">${image(photos(apt)[0], 'Интерьер квартиры ' + apt.street)}<strong>${apt.street}</strong><span>${apt.district} · от ${cash(apt.price)} / сутки</span><a href="${pathFor(apt)}">О квартире</a>${ext('Построить маршрут', route(apt))}</div>`
const mapBlock = items => `<div class="map-layout"><div class="map-frame"><div data-map class="live-map" aria-label="Интерактивная карта Пскова"></div><p class="map-fallback" role="status">Карта загружается. Адреса и маршруты доступны рядом.</p>${items.map(apt=>`<template data-marker data-lat="${geo[apt.id][0]}" data-lng="${geo[apt.id][1]}" data-id="${apt.id}" data-title="${apt.street}">${mapCard(apt)}</template>`).join('')}</div><div class="map-list">${items.map(apt => `<article><div><a href="${pathFor(apt)}" class="address-link">${apt.street}</a><p>${apt.district}</p></div><div class="map-actions"><button type="button" data-focus-map="${apt.id}" hidden>На карте сайта</button>${ext('Яндекс Карты', maps(apt.street))}${ext('Построить маршрут', route(apt))}</div></article>`).join('')}</div></div>`
const links = isHome => nav.map(([id,label]) => `<a href="${isHome ? '' : '/'}#${id}">${label}</a>`).join('')
const header = isHome => `<a class="skip" href="#main">Перейти к содержанию</a><header class="site-header"><div class="shell header-inner"><a href="/" class="wordmark">${logo}<span>${brand}<small>Татьяна · Посуточная аренда</small></span></a><nav class="main-nav" aria-label="Основное меню">${links(isHome)}</nav><div class="header-actions"><a class="header-phone" href="${tel}">${phone}</a>${ext('Авито', profile, 'button button-small button-ghost')}<button type="button" class="menu-toggle icon-button" aria-expanded="false" aria-controls="mobile-nav" aria-label="Открыть меню"><span></span><span></span></button></div></div><nav id="mobile-nav" class="mobile-nav" aria-label="Мобильное меню" hidden>${links(isHome)}<a href="${tel}">${phone}</a>${ext('Профиль на Авито', profile)}</nav></header>`
const footer = isHome => `<footer><div class="shell footer-inner"><a href="/" class="wordmark">${logo}<span>${brand}<small>Татьяна · Посуточная аренда</small></span></a><nav aria-label="Разделы сайта">${links(isHome)}</nav><div class="footer-end"><a href="${tel}">${phone}</a><a class="footer-licenses" href="/licenses/">Лицензии</a></div></div></footer>`
function page({title, description, picture, content, pathname = '/', isHome = false, data = null}) {
  const canonical = origin + pathname
  const schema = data ? `<script type="application/ld+json">${JSON.stringify(data)}</script>` : ''
  const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0b0b0d"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${canonical}"><meta property="og:type" content="website"><meta property="og:locale" content="ru_RU"><meta property="og:site_name" content="${brand}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${origin + picture}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" type="image/svg+xml" href="/assets/favicon.svg"><link rel="stylesheet" href="/assets/site.css"><link rel="stylesheet" href="/assets/leaflet.css"><script defer src="/assets/leaflet.js"></script><script defer src="/assets/site.js"></script>${schema}</head><body class="${isHome ? 'home' : 'apartment'}">${header(isHome)}<main id="main">${content}</main>${footer(isHome)}</body></html>`
  return basePath ? html.replace(/(href|src)="\//g, `$1="${basePath}/`) : html
}

function catalogCard(apt, index) {
  return `<article class="apartment-card" data-card data-guests="${apt.guests}" data-district="${apt.district}" style="--delay:${index % 2 * 90}ms"><a href="${pathFor(apt)}" class="card-image reveal" style="--photo-matte:url('${cover(apt)}')" aria-label="${apt.label}">${image(photos(apt)[0], 'Спальня · ' + apt.street, false, ['zapadnaya','kommunalnaya'].includes(apt.id) && photos(apt).length > 1 ? 'data-original' : '')}</a><div class="card-body"><div class="card-meta"><span>${apt.district}</span><span class="rating">${ratingText(apt)}</span></div><h3><a href="${pathFor(apt)}">${apt.street}</a></h3><p>${apt.rooms === 2 ? 'Двухкомнатная' : 'Однокомнатная'} <span class="dot">·</span> ${apt.area} м² <span class="dot">·</span> до ${apt.guests} гостей</p><div class="card-actions">${price(apt)}<a class="button button-line" href="${pathFor(apt)}">Подробнее</a></div></div></article>`
}

function landmark(place) {
  const photo = place.id + '.webp'
  return `<article class="city-card"><div class="city-picture reveal">${existsSync('dist/assets/' + photo) ? image(photo, place.title) : ''}</div><div class="city-copy"><h3>${place.title}</h3><p>${place.text}</p>${ext('Найти на карте', maps(place.destination), 'text-link')}</div></article>`
}

const featured = apartments[0]
const home = `
<section class="hero" aria-labelledby="hero-title"><div class="shell hero-layout"><div class="hero-copy"><p class="hero-local"><span></span>Посуточная аренда в Пскове</p><h1 id="hero-title"><span class="hero-line"><span>Ваш адрес</span></span> <span class="hero-line"><span>в Пскове</span></span></h1><p class="hero-lead">Четыре квартиры для поездок, прогулок<br class="desktop-break"> и спокойного отдыха</p><div class="hero-actions"><a href="#apartments" class="button button-gold">Выбрать квартиру</a>${ext('Смотреть на Авито', profile, 'button button-ghost')}</div></div><figure class="hero-figure" ${photos(featured).length > 1 ? 'data-original' : ''}><div class="hero-photo"><div class="hero-drift">${image(photos(featured)[0], 'Спальня двухкомнатной квартиры на Западной улице', true)}${photos(featured).length > 3 ? `<div class="hero-extra" aria-hidden="true">${image(photos(featured)[2], '')}${image(photos(featured)[3], '')}</div>` : ''}</div></div><figcaption><a href="${pathFor(featured)}">Западная ул., 8</a><span>Завеличье · 60 м²</span></figcaption></figure><div class="hero-chapter" aria-hidden="true"><span>Западная, 8</span><strong>Две комнаты.<br>До шести гостей.</strong></div></div></section>
<section id="apartments" class="shell section catalog"><div class="section-top"><h2>Квартиры</h2><p>Два адреса в Завеличье, один в центре и один в Запсковье.</p></div><div class="filter-row" role="group" aria-label="Фильтры квартир"><button type="button" data-filter="all" aria-pressed="true">Все</button><button type="button" data-filter="4" aria-pressed="false">До 4 гостей</button><button type="button" data-filter="6" aria-pressed="false">До 6 гостей</button><button type="button" data-filter="center" aria-pressed="false">Центр</button><span data-count aria-live="polite">4 квартиры</span></div><div class="apartment-grid">${apartments.map(catalogCard).join('')}</div><p class="note">${priceNote}</p></section>
<section id="map" class="section map-section"><div class="shell"><div class="section-top"><h2>На карте</h2><p>Сравните адреса и постройте маршрут до квартиры.</p></div>${mapBlock(apartments)}</div></section>
<section id="reviews" class="shell section"><div class="section-top"><h2>Отзывы гостей</h2><p>Выборка из объявлений. Полные отзывы доступны на Авито.</p></div><div class="review-grid home-reviews">${apartments.map(apt => `<div><a href="${pathFor(apt)}#guest-reviews" class="review-address">${apt.street}</a>${review(apt.reviews.find(item => item[2] === 5))}</div>`).join('')}</div><div class="host-score"><div><strong>${star} 4,7</strong><span>Рейтинг Татьяны на Авито · 116 отзывов · профиль с 2013 года</span></div>${ext('Смотреть профиль', profile, 'button button-ghost')}</div></section>
<section id="pskov" class="section city-section"><div class="shell"><div class="section-top"><h2>Прогулки по Пскову</h2>${ext('Псковский музей-заповедник', 'https://museumpskov.ru/locations', 'text-link')}</div><div class="city-grid">${city.map(landmark).join('')}</div></div></section>
<section id="contacts" class="shell section contact-section"><div class="section-top"><h2>Контакты</h2></div><div class="contact-layout"><div class="contact-card"><h3>Татьяна</h3><p>Вопросы по квартирам и заселению</p><a class="contact-phone" href="${tel}">${phone}</a><div class="contact-actions"><a href="${tel}" class="button button-gold">Позвонить</a>${ext('Профиль на Авито', profile, 'button button-ghost')}</div></div><div class="faq"><h3>Частые вопросы</h3>${questions.map(([question,answer]) => `<details><summary>${question}</summary><p>${answer}</p></details>`).join('')}</div></div></section>`
await writeFile('dist/index.html', page({title:'Квартиры в Пскове посуточно · Татьяна',description:homeDescription,picture:cover(featured),content:home,isHome:true}), 'utf8')

function detail(apt) {
  const frames = photos(apt)
  const imageNote = frames.length === 1 ? 'Фото из предоставленного скриншота объявления. Полная галерея доступна на Авито.' : 'Фотографии этой квартиры.'
  return `<div class="shell detail-shell"><a class="back text-link" href="/#apartments">Все квартиры</a><div class="detail-heading"><div><p class="detail-district">${apt.district} · Псков</p><h1>${apt.label}</h1><p class="detail-address">Псков, ${apt.street}</p></div><a class="rating detail-rating" href="#guest-reviews">${ratingText(apt)}</a></div>
 <div class="detail-layout"><section class="gallery" aria-label="Фотографии квартиры" data-gallery>
  <button type="button" class="gallery-stage" data-open-gallery aria-label="Открыть полноэкранный просмотр">${image(frames[0], 'Квартира ' + apt.street + ', фото 1', true, 'data-main-photo')}<span>На весь экран</span></button>
  ${frames.length > 1 ? `<div class="thumbnails" aria-label="Выбрать фотографию">${frames.map((frame,i)=>`<button type="button" data-thumb="${i}" data-src="${assetPath(frame)}" aria-label="Фото ${i+1}" aria-pressed="${i===0}">${image(assets.includes('thumb-'+frame) ? 'thumb-'+frame : frame,'')}</button>`).join('')}</div>` : `<span data-thumb="0" data-src="${assetPath(frames[0])}" hidden></span>`}
  <p class="note">${imageNote} ${ext('Фото на Авито', avito(apt), 'text-link')}</p>
  <dialog data-lightbox aria-label="Полноэкранный просмотр квартиры"><div class="lightbox-inner"><button class="icon-button light-close" type="button" data-close-gallery aria-label="Закрыть">×</button><img data-full-photo alt="Квартира ${apt.street}">${frames.length > 1 ? '<button class="icon-button light-prev" type="button" data-step="-1" aria-label="Предыдущее фото">‹</button><button class="icon-button light-next" type="button" data-step="1" aria-label="Следующее фото">›</button>' : ''}<span data-photo-count aria-live="polite"></span></div></dialog>
 </section>
 <aside class="booking"><div class="booking-card">${price(apt)}<p class="note">${priceNote}</p><dl><div><dt>Залог</dt><dd>${cash(apt.deposit)}</dd></div><div><dt>Заезд</dt><dd>с 14:00</dd></div><div><dt>Выезд</dt><dd>до 12:00</dd></div></dl>${ext('Забронировать на Авито', avito(apt), 'button button-gold')}${apt.ostrovok ? ext('Смотреть на Островке', apt.ostrovok, 'button button-ghost booking-alternative') : ''}<a class="text-link" href="${tel}">Позвонить Татьяне</a></div></aside>
 <section class="about"><h2>О квартире</h2><p>${apt.intro}</p><dl class="facts"><div><dt>Площадь</dt><dd>${apt.area} м²</dd></div><div><dt>Гостей</dt><dd>до ${apt.guests}</dd></div><div><dt>Комнат</dt><dd>${apt.rooms}</dd></div><div><dt>Этаж</dt><dd>${apt.floor}</dd></div></dl><p class="note">${apt.beds}. Лифта нет.</p></section></div>
 <section id="guest-reviews" class="section detail-section"><div class="section-top"><h2>Отзывы гостей</h2><span class="rating">${ratingText(apt)}</span></div><div class="review-grid">${apt.reviews.map(review).join('')}</div><p class="note">Выборка отзывов из объявления на Авито.</p>${ext('Все отзывы на Авито', avito(apt), 'button button-ghost')}</section>
 <div class="detail-info section"><section><h2>Удобства</h2><ul class="amenities">${[...sharedAmenities,...apt.amenities].map(name=>`<li>${name}</li>`).join('')}</ul></section><section><h2>Условия</h2><ul class="rules">${['Заезд с 14:00, выезд до 12:00','Можно с детьми','Питомцы по согласованию, возможна доплата','Курение и вечеринки запрещены','Есть отчётные документы',...apt.rules].map(name=>`<li>${name}</li>`).join('')}</ul></section></div>
 <section class="section detail-section" id="location"><div class="section-top"><h2>Расположение</h2><p>Псков, ${apt.street}</p></div>${mapBlock([apt])}<h3 class="nearby-heading">Рядом с квартирой</h3><ul class="nearby">${apt.nearby.map(name=>`<li>${ext(name,maps(name),'button button-ghost')}</li>`).join('')}</ul></section>
 </div><div class="mobile-booking"><div>${price(apt)}</div>${ext('На Авито', avito(apt), 'button button-gold')}</div>`
}

for (const apt of apartments) {
  const pathname = pathFor(apt)
  const description = `${apt.label}, Псков. ${apt.area} м², до ${apt.guests} гостей, от ${cash(apt.price)} за сутки. Фото, отзывы и бронирование на Авито.`
  const structured = {
    '@context':'https://schema.org', '@type':'Apartment', name:apt.label, description,
    url:origin+pathname, image:photos(apt).map(photo=>origin+assetPath(photo)),
    floorSize:{'@type':'QuantitativeValue',value:apt.area,unitCode:'MTK'},
    numberOfRooms:apt.rooms, occupancy:{'@type':'QuantitativeValue',maxValue:apt.guests},
    address:{'@type':'PostalAddress',addressLocality:'Псков',streetAddress:apt.street,addressCountry:'RU'}
  }
  await mkdir('dist'+pathname, {recursive:true})
  await writeFile('dist'+pathname+'index.html', page({title:apt.label+' · Псков посуточно',description,picture:cover(apt),content:detail(apt),pathname,data:structured}), 'utf8')
}
const availableCredits = Object.entries(credits).filter(([id]) => assets.includes(id + '.webp'))
const licenseContent = `<section class="shell section licenses"><h1>Лицензии</h1><h2>Фотографии Пскова</h2><ul>${availableCredits.map(([id, credit]) => `<li>${city.find(place => place.id === id).title} — ${ext(esc(credit.author),credit.source,'text-link')}, ${ext(credit.license,credit.licenseUrl,'text-link')}. Изображение уменьшено, распространяется на условиях исходной лицензии.</li>`).join('')}</ul><h2>Фотографии квартир</h2><ul>${Object.entries(photoSources).filter(([id]) => photos({id}).length > 1).map(([, source]) => `<li>${ext(source.title,source.url,'text-link')}</li>`).join('')}<li>Фотографии, доступные во вложенных скриншотах объявлений, подписаны в галереях квартир.</li></ul><h2>Карта</h2><p>Картографические данные — ${ext('OpenStreetMap','https://www.openstreetmap.org/copyright','text-link')}. ${ext('Локальная подложка Пскова','/assets/pskov-map.geojson','text-link')} доступна по ${ext('ODbL','https://opendatacommons.org/licenses/odbl/1-0/','text-link')}. Библиотека ${ext('Leaflet','/assets/leaflet-LICENSE.txt','text-link')}.</p><h2>Шрифты</h2><p>${ext('Cormorant Garamond','/assets/cormorant-OFL.txt','text-link')} и ${ext('Manrope','/assets/manrope-OFL.txt','text-link')}.</p></section>`
await mkdir('dist/licenses', {recursive:true})
await writeFile('dist/licenses/index.html', page({title:'Лицензии · Квартиры в Пскове', description:'Сведения о лицензиях сайта.', picture:cover(featured),content:licenseContent,pathname:'/licenses/'}),'utf8')
const routes = ['/', ...apartments.map(pathFor)]
await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + routes.map(route=>`<url><loc>${origin + route}</loc></url>`).join('') + '</urlset>')
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`)
if (basePath) {
  const script = await readFile('dist/assets/site.js', 'utf8')
  await writeFile('dist/assets/site.js', script.replace("fetch('/assets/pskov-map.geojson')", `fetch('${basePath}/assets/pskov-map.geojson')`), 'utf8')
}
