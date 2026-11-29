import { createHash } from 'node:crypto'
import { opening, walk, filmDialog } from './architecture.mjs'
import { build, transform } from 'esbuild'
import { filters, inquiry, icon, photoAlt } from './studio.mjs'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { apartments, brand, city, phone, priceNote, questions, sharedAmenities, tel } from './data.mjs'

const siteUrl = new URL(process.env.SITE_ORIGIN || 'https://kvartira-pskov.ru')
const basePath = (process.env.BASE_PATH ?? siteUrl.pathname).replace(/\/+$/, '')
const origin = siteUrl.origin + basePath
await build({
  entryPoints: { film: 'motion/film.mjs', architecture: 'motion/architecture.mjs' },
  outdir: 'dist/assets',
  entryNames: '[name].min',
  chunkNames: 'motion-shared',
  splitting: true,
  bundle: true,
  format: 'esm',
  target: 'es2022',
  supported: { 'template-literal': false },
  minify: true
})
// Keep readable sources alongside the dependency-free static build.
for (const [extension, names] of [['css',['site','studio','architecture']],['js',['site','studio','architecture']]]) {
  const source = (await Promise.all(names.map(name => readFile(`dist/assets/${name}.${extension}`, 'utf8')))).join('\n;\n')
  const result = await transform(extension==='css' ? source.replace(/\n;\n/g,'\n') : source, {loader:extension,minify:true,target:'es2020',charset:'utf8'})
  await writeFile(`dist/assets/stays.min.${extension}`,result.code)
}
const fingerprints = new Map()
const fingerprint = content => createHash('sha256').update(content).digest('hex').slice(0, 12)
const sharedName = 'motion-shared.js'
const sharedVersion = fingerprint(await readFile('dist/assets/' + sharedName))
for (const filename of ['architecture.min.js', 'film.min.js']) {
  const path = 'dist/assets/' + filename
  const source = await readFile(path, 'utf8')
  const versioned = source.replaceAll('"' + './' + sharedName + '"', '"./' + sharedName + '?v=' + sharedVersion + '"')
  await writeFile(path, versioned)
  fingerprints.set(filename, fingerprint(versioned))
}
const classicPath = 'dist/assets/stays.min.js'
const classic = await readFile(classicPath, 'utf8')
const versionedClassic = classic
  .replaceAll('architecture.min.js', 'architecture.min.js?v=' + fingerprints.get('architecture.min.js'))
  .replaceAll('film.min.js', 'film.min.js?v=' + fingerprints.get('film.min.js'))
await writeFile(classicPath, versionedClassic)
fingerprints.set('stays.min.js', fingerprint(versionedClassic))
fingerprints.set('stays.min.css', fingerprint(await readFile('dist/assets/stays.min.css')))
const bundleUrl = filename => '/assets/' + filename + '?v=' + fingerprints.get(filename)

const assets = (await readdir('dist/assets')).sort((first, second) => first.localeCompare(second, 'en', { numeric: true }))
const geo = {
  zapadnaya: [57.8162198, 28.2833260],
  kommunalnaya: [57.8172810, 28.2842964],
  sovetskaya: [57.8180902, 28.3324085],
  truda: [57.8232520, 28.3344402]
}
const homeDescription = 'Снимите квартиру посуточно в Пскове у Татьяны. Четыре адреса в центре, Завеличье и Запсковье. Фото, цены и условия проживания.'
const credits = JSON.parse(await import('node:fs/promises').then(fs => fs.readFile('credits.json', 'utf8')).catch(() => '{}'))
const photoSources = {
  zapadnaya: { title: 'Западная ул., 8', original: true, url: 'https://pskov.olan.ru/day-flat/two-rooms/124954403-60-0-m-etazh-3-5-4000-rub-ul-zapadnaya' },
  kommunalnaya: { title: 'Коммунальная ул., 52', url: apartments.find(apt => apt.id === 'kommunalnaya').ostrovok },
  truda: { title: 'ул. Труда, 7', url: 'https://pskov.olan.ru/day-flat/one-room/115847082-33-0-m-etazh-1-4-3300-rub-ul-truda' }
}
const nav = [['apartments','Квартиры'],['pskov','Псков'],['map','Карта'],['reviews','Отзывы'],['contacts','Контакты']]
const cash = value => new Intl.NumberFormat('ru-RU').format(value) + ' ₽'
const esc = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]))
const pathFor = apt => '/kvartiry/' + apt.id + '/'
const assetPath = asset => '/assets/' + asset
const maps = text => 'https://yandex.ru/maps/25/pskov/?text=' + encodeURIComponent('Псков, ' + text)
const route = apt => 'https://yandex.ru/maps/25/pskov/?mode=routes&rtext=~' + geo[apt.id].join(',') + '&rtt=auto'
const photos = apt => assets.filter(asset => new RegExp('^' + apt.id + '-[0-9]+\\.webp$').test(asset))
const cover = apt => assetPath(photos(apt)[0])
const ext = (label, url, className = '') => `<a class="${className}" href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`
const logo = '<span class="logomark" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M6 33V19h5v-5h5V8l4-3 4 3v6h5v5h5v14H6Zm9 0V23l5-5 5 5v10M2 36h36" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></span>'
const image = (asset, alt, eager = false, extra = '') => `<img src="${assetPath(asset)}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" ${extra}>`
const price = apt => `<span class="price">от <strong>${cash(apt.price)}</strong> <span>/ сутки</span></span>`
const review = ([author, date, stars, quote, partial]) => `<article class="review-card"><div class="review-stars" aria-label="Оценка ${stars} из 5"><span aria-hidden="true">${'★'.repeat(stars)}<i>${'★'.repeat(5-stars)}</i></span></div><p>${partial ? esc(quote) : '«' + esc(quote) + '»'}</p><div class="review-author"><span>${esc(author)}</span><span>${date}</span></div>${partial ? '<small>Краткий отзыв</small>' : ''}</article>`
const mapCard = apt => `<div class="map-popup">${image(photos(apt)[0], 'Интерьер квартиры ' + apt.street)}<strong>${apt.street}</strong><span>${apt.district} · от ${cash(apt.price)} / сутки</span><a href="${pathFor(apt)}">О квартире</a>${ext('Построить маршрут', route(apt))}</div>`
// Coordinates checked against the named OSM features and building outlines.
const sights = {kremlin:[57.822430,28.328679],embankments:[57.820067,28.324900],mirozh:[57.806062,28.328635],chambers:[57.811510,28.337514]}
const sightMarkers = city.map(place => `<template data-marker data-place data-lat="${sights[place.id][0]}" data-lng="${sights[place.id][1]}" data-id="${place.id}" data-title="${place.destination}"><div class="map-popup"><strong>${place.destination}</strong>${ext('Открыть в Яндекс Картах',maps(place.destination))}</div></template>`).join('')
const mapBlock = items => `<div class="map-layout"><div class="map-frame" data-suspension><div data-map class="live-map" aria-label="Интерактивная карта Пскова"></div><p class="map-fallback" role="status">Карта загружается. Адреса и маршруты доступны рядом.</p>${items.map(apt=>`<template data-marker data-lat="${geo[apt.id][0]}" data-lng="${geo[apt.id][1]}" data-id="${apt.id}" data-title="${apt.street}">${mapCard(apt)}</template>`).join('')}${items.length>1?sightMarkers:''}</div><div class="map-list">${items.length>1?'<p class="map-key"><span>⌂ Квартиры</span><span>◇ Прогулки</span></p>':''}<button type="button" class="map-reset" hidden>Показать все точки</button>${items.map(apt => `<article><div><a href="${pathFor(apt)}" class="address-link">${apt.street}</a><p>${apt.district}</p></div><div class="map-actions"><button type="button" data-focus-map="${apt.id}" hidden>Показать на карте</button>${ext('Яндекс Карты', maps(apt.street))}${ext('Построить маршрут', route(apt))}</div></article>`).join('')}</div></div>`
const links = isHome => nav.map(([id,label]) => `<a href="${isHome ? '' : '/'}#${id}">${label}</a>`).join('')
const header = isHome => `<a class="skip" href="#main">Перейти к содержанию</a><header class="site-header"><div class="shell header-inner"><a href="/" class="wordmark">${logo}<span>У Татьяны<small>Квартиры в Пскове</small></span></a><nav class="main-nav" aria-label="Основное меню">${links(isHome)}</nav><div class="header-actions"><a class="header-phone" href="${tel}">${phone}</a><button type="button" class="menu-toggle icon-button" aria-expanded="false" aria-controls="mobile-nav" aria-label="Открыть меню"><span></span><span></span></button></div></div><nav id="mobile-nav" class="mobile-nav" aria-label="Мобильное меню" hidden>${links(isHome)}<a href="${tel}">${phone}</a></nav></header>`
const footer = isHome => `<footer><div class="shell footer-inner"><a href="/" class="wordmark">${logo}<span>У Татьяны<small>Квартиры в Пскове</small></span></a><nav aria-label="Разделы сайта">${links(isHome)}</nav><div class="footer-end"><a href="${tel}">${phone}</a><a class="footer-licenses" href="/licenses/">Лицензии</a></div></div></footer>`
function page({title, description, picture, content, pathname = '/', isHome = false, data = null}) {
  const canonical = origin + pathname
  const schema = data ? `<script type="application/ld+json">${JSON.stringify(data)}</script>` : ''
  const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#050505"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${canonical}"><meta property="og:type" content="website"><meta property="og:locale" content="ru_RU"><meta property="og:site_name" content="${brand}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${origin + picture}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" type="image/svg+xml" href="/assets/favicon.svg"><link rel="stylesheet" href="${bundleUrl('stays.min.css')}"><link rel="stylesheet" href="/assets/leaflet.css"><script defer src="${bundleUrl('stays.min.js')}"></script>${schema}</head><body class="${isHome ? 'home' : 'apartment'}">${header(isHome)}<main id="main">${content}</main>${footer(isHome)}</body></html>`
  return basePath ? html.replace(/(href|src|data-src)="\//g, `$1="${basePath}/`) : html
}

function catalogCard(apt) {
  const frames = photos(apt)
  const dataFrames = 'data-alts="' + esc(JSON.stringify(frames.map((_, i) => photoAlt(apt, i)))) + '" data-photos="' + frames.join(',') + '"'
  const switcher = frames.length > 1 ? `<div class="photo-switch" data-alts="${esc(JSON.stringify(frames.map((_, i) => photoAlt(apt, i))))}" data-frames="${frames.join(',')}"><button type="button" data-dir="-1" aria-label="Предыдущее фото">‹</button><span aria-live="polite">1 / ${frames.length}</span><button type="button" data-dir="1" aria-label="Следующее фото">›</button></div>` : ''
  return `<article id="exhibit-${apt.id}" class="apartment-card" data-card ${dataFrames} data-title="${esc(apt.street)}" data-id="${apt.id}" data-guests="${apt.guests}" data-district="${apt.district}"><div class="card-media" data-suspension><i class="suspension-ear" aria-hidden="true"></i><a href="${pathFor(apt)}" class="card-image" data-open-film="${apt.id}" aria-label="Открыть фотографии, ${apt.street}">${image(frames[0], photoAlt(apt, 0))}</a>${switcher}</div><div class="card-body"><div class="card-meta">${apt.district}</div><h3><a href="${pathFor(apt)}">${apt.street}</a></h3><p>${apt.rooms === 2 ? 'Двухкомнатная' : 'Однокомнатная'} · ${apt.area} м² · до ${apt.guests} гостей</p><p class="card-intro">${apt.intro}</p><div class="card-comfort"><span>${icon('wifi')} Wi-Fi</span><span>${icon('kitchen')} Кухня</span></div><div class="card-actions">${price(apt)}<a class="button button-line" href="${pathFor(apt)}">О квартире</a><a class="button button-gold" href="#inquiry" data-book="${apt.id}" data-magnet>Узнать свободные даты</a></div></div></article>`
}

const cityWidth = {kremlin: 1600, embankments: 1440, chambers: 1280, mirozh: 1600}
function landmark(place) {
  const photo = place.id + '.webp'
  const responsive = `srcset="${basePath}/assets/small-${photo} 640w, ${basePath}/assets/${photo} ${cityWidth[place.id]}w" sizes="(max-width:700px) 100vw, 85vw"`
  return `<article class="city-card" id="story-${place.id}" data-story data-id="${place.id}"><div class="city-picture" data-suspension>${image(photo, place.title, false, responsive)}</div><div class="city-copy"><h3>${place.title}</h3><p>${place.text}</p><div class="city-links"><a class="text-link" href="#map" data-map-story="${place.id}">Показать рядом с квартирами</a>${ext('Яндекс Карты', maps(place.destination), 'text-link')}</div></div></article>`
}

const featured = apartments[0]
const faq = questions.map(([question, answer, apartmentIds = []]) => {
  const related = apartmentIds.map(id => {
    const apt = apartments.find(apartment => apartment.id === id)
    return `<a class="text-link" href="${pathFor(apt)}">${esc(apt.street)}</a>`
  })
  return `<details><summary>${esc(question)}</summary><p>${esc(answer)}</p>${related.length ? `<p>${related.join(' · ')}</p>` : ''}</details>`
}).join('')
const home = `
<canvas data-architecture aria-hidden="true" hidden></canvas>
${opening(featured)}
${walk(apartments, photos, cash)}
<section id="apartments" class="section catalog" data-chapter="catalog"><div class="shell"><div class="section-top"><h2>Найти квартиру</h2><p>Укажите район и число гостей, чтобы сравнить варианты.</p></div>${filters()}<nav class="exhibit-nav" aria-label="Адреса квартир">${apartments.map(apt => `<a href="#exhibit-${apt.id}" data-exhibit="${apt.id}"><span>${apt.street}</span><small>${apt.district}</small></a>`).join('')}</nav><div class="apartment-grid" data-exhibition>${apartments.map(catalogCard).join('')}</div><p class="empty-state" hidden>В этом районе нет квартир для такого числа гостей. Выберите другой район или сбросьте фильтры.</p><p class="note">${priceNote}</p></div></section>
<section id="pskov" class="section city-section" data-chapter="city"><div class="city-threshold"><div class="city-threshold-photo" data-suspension>${image("embankments.webp","Проход в крепостной стене Пскова")}</div><div class="shell city-threshold-copy"><p class="architecture-label">Куда сходить</p><h2>Выйти<br>в Псков.</h2></div></div><div class="shell"><div class="section-top city-summary"><p>От стен Крома к тихим набережным и музейному кварталу.</p><div>${ext('Псковский музей-заповедник', 'https://museumpskov.ru/locations', 'text-link')}</div></div><div class="city-guide"><nav class="story-nav" aria-label="Места в Пскове">${city.map(place => `<a href="#story-${place.id}" data-story-link="${place.id}">${place.title}</a>`).join('')}</nav><div class="city-grid" data-city>${city.map(landmark).join('')}</div></div></div></section>
<section id="map" class="section map-section" data-chapter="map"><div class="shell"><div class="section-top"><h2>Псков на карте</h2><p>Сравните адреса и постройте маршрут до квартиры.</p></div>${mapBlock(apartments)}</div></section>
<section id="reviews" class="section guest-voices" data-chapter="reviews"><div class="shell"><div class="section-top"><h2>Отзывы гостей</h2></div><div class="voice-layout"><div class="voice-index" aria-label="Отзывы по адресам">${apartments.map((apt,index) => `<a href="#quote-${apt.id}" data-review-index="${index}">${apt.street}</a>`).join('')}</div><div class="review-grid home-reviews" data-review-deck>${apartments.map(apt => `<div class="voice" id="quote-${apt.id}">${review(apt.reviews.find(item => item[2] === 5))}<a href="${pathFor(apt)}#guest-reviews" class="review-address text-link">Все отзывы об этой квартире</a></div>`).join('')}</div></div></div></section>
<section id="contacts" class="section contact-section" data-chapter="final"><div class="shell"><div class="final-threshold"><div class="final-copy"><p class="architecture-label">Бронирование у Татьяны</p><h2>До встречи<br>в Пскове.</h2></div>${inquiry(apartments,null,phone,tel)}</div><div class="faq"><h3>Частые вопросы</h3>${faq}</div></div></section><div class="mobile-booking"><span>Даты поездки</span><a class="button button-gold" href="#inquiry">Бронирование</a></div>${filmDialog}`
const homeStructuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', url: origin + '/', name: brand, alternateName: 'Квартиры у Татьяны в Пскове' },
    {
      '@type': 'ItemList',
      name: 'Посуточные квартиры в Пскове',
      itemListElement: apartments.map((apt, index) => ({
        '@type': 'ListItem', position: index + 1, url: origin + pathFor(apt), name: apt.label
      }))
    }
  ]
}
await writeFile('dist/index.html', page({
  title: 'Квартиры посуточно в Пскове — ' + brand,
  description: homeDescription,
  picture: cover(featured),
  content: home,
  isHome: true,
  data: homeStructuredData
}), 'utf8')

function detail(apt) {
  const frames = photos(apt)
  const imageNote = frames.length === 1 ? 'Фотография квартиры.' : 'Фотографии этой квартиры.'
  return `<div class="shell detail-shell"><a class="back text-link" href="/#apartments">Все квартиры</a><div class="detail-heading"><div><p class="detail-district">${apt.district} · Псков</p><h1>${apt.label}</h1><p class="detail-address">Псков, ${apt.street}</p></div></div>
 <div class="detail-layout"><section class="gallery" aria-label="Фотографии квартиры" data-gallery>
  <button type="button" class="gallery-stage" data-open-gallery aria-label="Открыть полноэкранный просмотр">${image(frames[0], photoAlt(apt,0), true, 'data-main-photo')}<span>На весь экран</span></button>
  ${frames.length > 1 ? `<div class="thumbnails" aria-label="Выбрать фотографию">${frames.map((frame,i)=>`<button type="button" data-thumb="${i}" data-alt="${esc(photoAlt(apt,i))}" data-src="${assetPath(frame)}" aria-label="Фото ${i+1}" aria-pressed="${i===0}">${image(assets.includes('thumb-'+frame) ? 'thumb-'+frame : frame,'')}</button>`).join('')}</div>` : `<span data-thumb="0" data-src="${assetPath(frames[0])}" hidden></span>`}
  <p class="note">${imageNote}</p>
  <dialog data-lightbox aria-label="Полноэкранный просмотр квартиры"><div class="lightbox-inner"><button class="icon-button light-close" type="button" data-close-gallery aria-label="Закрыть">×</button><div class="lightbox-media"><img data-full-photo alt="Квартира ${apt.street}"></div>${frames.length > 1 ? '<button class="icon-button light-prev" type="button" data-step="-1" aria-label="Предыдущее фото">‹</button><button class="icon-button light-next" type="button" data-step="1" aria-label="Следующее фото">›</button>' : ''}<span data-photo-count aria-live="polite"></span></div></dialog>
 </section>
 <aside class="booking"><div class="booking-card">${price(apt)}<p class="note">${priceNote}</p><dl><div><dt>Залог</dt><dd>${cash(apt.deposit)}</dd></div><div><dt>Заезд</dt><dd>с 14:00</dd></div><div><dt>Выезд</dt><dd>до 12:00</dd></div></dl><a href="#inquiry" class="button button-gold">Выбрать даты</a><a class="text-link" href="${tel}">Позвонить Татьяне</a>${apt.ostrovok ? ext('Смотреть на Островке', apt.ostrovok, 'button button-ghost booking-alternative') : ''}</div></aside>
 <section class="about"><h2>О квартире</h2><p>${apt.intro}</p><dl class="facts"><div><dt>Площадь</dt><dd>${apt.area} м²</dd></div><div><dt>Гостей</dt><dd>до ${apt.guests}</dd></div><div><dt>Комнат</dt><dd>${apt.rooms}</dd></div><div><dt>Этаж</dt><dd>${apt.floor}</dd></div></dl><p class="note">${apt.beds}. Лифта нет.</p></section></div>
 ${inquiry(apartments,apt.id,phone,tel)}
 <section id="guest-reviews" class="section detail-section"><div class="section-top"><h2>Отзывы гостей</h2></div><div class="review-grid">${apt.reviews.map(review).join('')}</div></section>
 <div class="detail-info section"><section><h2>Удобства</h2><ul class="amenities">${[...sharedAmenities,...apt.amenities].map(name=>`<li>${name}</li>`).join('')}</ul></section><section><h2>Условия</h2><ul class="rules">${['Заезд с 14:00, выезд до 12:00','Можно с детьми','Питомцы по согласованию, возможна доплата','Курение и вечеринки запрещены','Есть отчётные документы',...apt.rules].map(name=>`<li>${name}</li>`).join('')}</ul></section></div>
 <section class="section detail-section" id="location"><div class="section-top"><h2>Расположение</h2><p>Псков, ${apt.street}</p></div>${mapBlock([apt])}<h3 class="nearby-heading">Рядом с квартирой</h3><ul class="nearby">${apt.nearby.map(name=>`<li>${ext(name,maps(name),'button button-ghost')}</li>`).join('')}</ul></section>
 </div><div class="mobile-booking"><div>${price(apt)}</div><a href="#inquiry" class="button button-gold">Выбрать даты</a></div>`
}

for (const apt of apartments) {
  const pathname = pathFor(apt)
  const description = `Квартира посуточно в Пскове, ${apt.street}. ${apt.area} м², до ${apt.guests} гостей, от ${cash(apt.price)} за сутки. Фото, условия и бронирование по телефону.`
  const structured = {
    '@context':'https://schema.org', '@type':'Apartment', name:apt.label, description,
    url:origin+pathname, image:photos(apt).map(photo=>origin+assetPath(photo)),
    floorSize:{'@type':'QuantitativeValue',value:apt.area,unitCode:'MTK'},
    numberOfRooms:apt.rooms, occupancy:{'@type':'QuantitativeValue',maxValue:apt.guests},
    address:{'@type':'PostalAddress',addressLocality:'Псков',streetAddress:apt.street,addressCountry:'RU'}
  }
  await mkdir('dist'+pathname, {recursive:true})
  await writeFile('dist'+pathname+'index.html', page({title:apt.searchTitle,description,picture:cover(apt),content:detail(apt),pathname,data:structured}), 'utf8')
}
const availableCredits = Object.entries(credits).filter(([id]) => assets.includes(id + '.webp'))
const licenseContent = `<section class="shell section licenses"><h1>Лицензии</h1><h2>Фотографии Пскова</h2><ul>${availableCredits.map(([id, credit]) => `<li>${city.find(place => place.id === id).title} — ${ext(esc(credit.author),credit.source,'text-link')}, ${ext(credit.license,credit.licenseUrl,'text-link')}. Изображение уменьшено, распространяется на условиях исходной лицензии.</li>`).join('')}</ul><h2>Фотографии квартир</h2><ul>${Object.entries(photoSources).filter(([id]) => photos({id}).length > 1).map(([, source]) => `<li>${ext(source.title,source.url,'text-link')}${source.original ? ' — фотографии из файлов владельца.' : ''}</li>`).join('')}<li>Фотографии, доступные во вложенных скриншотах объявлений, подписаны в галереях квартир.</li></ul><h2>Карта</h2><p>Картографические данные — ${ext('OpenStreetMap','https://www.openstreetmap.org/copyright','text-link')}. ${ext('Локальная подложка Пскова','/assets/pskov-map.geojson','text-link')} доступна по ${ext('ODbL','https://opendatacommons.org/licenses/odbl/1-0/','text-link')}. Библиотека ${ext('Leaflet','/assets/leaflet-LICENSE.txt','text-link')}.</p><h2>Шрифты</h2><p>${ext('Cormorant Garamond','/assets/cormorant-OFL.txt','text-link')} и ${ext('Manrope','/assets/manrope-OFL.txt','text-link')}.</p></section>`
await mkdir('dist/licenses', {recursive:true})
await writeFile('dist/licenses/index.html', page({title:'Лицензии · Квартиры в Пскове', description:'Сведения о лицензиях сайта.', picture:cover(featured),content:licenseContent,pathname:'/licenses/'}),'utf8')
const routes = ['/', ...apartments.map(pathFor)]
await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + routes.map(route=>`<url><loc>${origin + route}</loc></url>`).join('') + '</urlset>')
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`)
