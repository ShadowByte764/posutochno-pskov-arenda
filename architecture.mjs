import { photoAlt } from './studio.mjs'

export function opening(apt) {
  return `<section class="entrance" id="entrance" aria-labelledby="entrance-title" data-chapter="opening">
    <div class="entrance-stage">
      <div class="entrance-art" aria-hidden="true">
        <div class="entrance-shadow"></div><div class="entrance-outline"></div>
        <div class="entrance-frame" data-suspension><i class="suspension-ear" aria-hidden="true"></i><img src="/assets/zapadnaya-2.webp" width="1920" height="1440" fetchpriority="high" alt=""></div>
        <div class="entrance-jamb"></div><div class="entrance-edge"></div>
      </div>
      <div class="entrance-content shell">
        <div class="entrance-copy">
          <p class="architecture-label">Квартиры посуточно <span></span> Псков</p>
          <h1 id="entrance-title"><span data-title="front">Пожить</span> <span data-title="back">в Пскове<span>.</span></span></h1>
          <p class="entrance-description">Четыре квартиры у Татьяны в центре Пскова, Завеличье и Запсковье.</p>
          <a class="button button-gold" href="#apartments" data-magnet>Выбрать квартиру</a>
        </div>
        <div class="entrance-rail">
          <a href="#tour" class="scroll-tour"><span aria-hidden="true">↓</span> Смотреть квартиры</a>
          <a href="/kvartiry/${apt.id}/" class="hero-credit">${apt.street}<small>Фото квартиры</small></a>
        </div>
      </div>
    </div>
  </section>`
}

export function walk(apartments, photos, cash) {
  return `<section class="walk" id="tour" aria-labelledby="walk-title" data-chapter="walk">
    <div class="walk-stage">
      <div class="walk-heading shell"><h2 id="walk-title">Четыре квартиры</h2><a href="#apartments" class="text-link">Каталог с фильтрами</a></div>
      <div class="walk-hall" data-walk-hall>
      ${apartments.map((apt, index) => {
        const frame = index === 0 ? 1 : 0
        const filename = photos(apt)[frame]
        return `<article class="walk-stop" id="tour-${apt.id}" data-walk-stop>
          <div class="walk-detail">
            <p class="architecture-label">${apt.district}</p>
            <h3><a href="/kvartiry/${apt.id}/">${apt.street}</a></h3>
            <p>${apt.area} м² · до ${apt.guests} гостей</p>
            <p class="walk-price">от <strong>${cash(apt.price)}</strong> / сутки</p>
            <a class="button button-line" href="/kvartiry/${apt.id}/">О квартире</a>
          </div>
          <figure class="walk-plane" data-suspension><i class="suspension-ear" aria-hidden="true"></i>
            <a href="/kvartiry/${apt.id}/" data-open-film="${apt.id}" data-frame="${frame}" aria-label="Открыть фотографии, ${apt.street}">
              <img src="/assets/${filename}" alt="${photoAlt(apt,frame)}" decoding="async" ${index > 0 ? 'loading="lazy"' : ''}>
              <span>Смотреть фото <b aria-hidden="true">↗</b></span>
            </a>
          </figure>
        </article>`
      }).join('')}
      </div>
      <nav class="walk-index shell" aria-label="Адреса в фотогалерее">${apartments.map((apt, index) => `<a href="#tour-${apt.id}" data-walk-index="${index}"><span>0${index+1}</span>${apt.street}</a>`).join('')}</nav>
    </div>
  </section>`
}

export const filmDialog = `<dialog data-film-dialog aria-label="Фотографии квартиры"><div class="lightbox-inner">
  <div class="film-address" data-film-address></div>
  <button class="icon-button light-close" type="button" data-close-gallery aria-label="Закрыть">×</button>
  <div class="lightbox-media"><img data-full-photo alt=""></div>
  <button class="icon-button light-prev" type="button" data-step="-1" aria-label="Предыдущее фото">‹</button>
  <button class="icon-button light-next" type="button" data-step="1" aria-label="Следующее фото">›</button>
  <span data-photo-count aria-live="polite"></span>
</div></dialog>`
