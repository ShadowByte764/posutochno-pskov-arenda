const icons = {
  wifi: '<path d="M2 8q10-9 20 0M5.5 12q6.5-6 13 0M9 16q3-3 6 0"/><circle cx="12" cy="19" r="1"/>',
  kitchen: '<path d="M4 10h16v4a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zm-2 0h20M8 6V3m4 3V2m4 4V3"/>',
}
export const icon = key => '<svg class="ink-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+icons[key]+'</svg>'
export function filters() {
 return '<div class="trip-filters"><label>Гостей<select id="party"><option value="0">Любое количество</option>'+[1,2,3,4,5,6].map(n=>'<option value="'+n+'">'+n+'</option>').join('')+'</select></label><label>Район<select id="district"><option value="">Все районы</option>'+['Завеличье','Центр','Запсковье'].map(d=>'<option>'+d+'</option>').join('')+'</select></label><button type="button" data-reset>Сбросить</button><output data-count aria-live="polite">4 квартиры</output></div>'
}
export function inquiry(apartments, current, phone, tel) {
 const opts=apartments.map(a=>'<option value="'+a.id+'" data-max="'+a.guests+'" '+(a.id===current?'selected':'')+'>'+a.street+'</option>').join('')
 return '<section class="inquiry" id="inquiry"><div><h2>Даты поездки</h2><p>Выберите квартиру и даты. Татьяна уточнит стоимость и подтвердит бронь по телефону.</p><a class="owner-phone" href="'+tel+'">'+phone+'</a></div><form id="trip"><label>Квартира<select name="flat">'+opts+'</select></label><label>Гостей<select name="guests">'+[1,2,3,4,5,6].map(n=>'<option value="'+n+'">'+n+'</option>').join('')+'</select></label><label>Заезд<input name="arrival" type="date" required></label><label>Выезд<input name="departure" type="date" required></label><button class="button button-gold">Подготовить заявку</button><div class="trip-result" hidden><p data-summary></p><a data-sms class="button button-gold">Открыть SMS</a> <a href="'+tel+'" class="button button-line">Позвонить</a><small>Отправьте сообщение в приложении телефона или согласуйте даты звонком.</small></div></form></section>'
}
export function opening(basePath = '') {
  return `<section class="opening" aria-labelledby="opening-title"><div class="opening-stage" data-scene><div class="scene-media" aria-hidden="true"><picture><source media="(max-width: 600px)" srcset="${basePath}/assets/blue-hour-mobile.webp"><img src="/assets/blue-hour.webp" width="1480" height="920" fetchpriority="high" alt=""></picture><canvas data-room hidden></canvas></div><div class="scene-shade" aria-hidden="true"></div><div class="opening-copy shell"><h1 id="opening-title"><span><span>Пожить</span></span><span><span>в Пскове</span></span></h1><div class="opening-intro"><p>Четыре квартиры посуточно у Татьяны. В центре, Завеличье и Запсковье.</p><a class="button button-gold opening-button" href="#apartments" data-magnet>Выбрать квартиру</a></div></div><div class="scene-footer shell"><a href="#apartments" class="scene-next"><span aria-hidden="true">↓</span> К квартирам</a><span>Интерьер воображаемый · 3D-иллюстрация</span></div></div></section>`
}

const frameSubjects = {
  zapadnaya:['Спальня с люстрой','Кровать у окна','Кровать и прикроватные тумбы','Вторая комната','Телевизор и кровать во второй комнате','Кухня','Раковина в ванной','Душ','Балкон','Спальня с другой стороны'],
  kommunalnaya:['Двуспальная кровать','Телевизор в комнате','Диван','Кресло у стены','Кухня','Кухонная столешница','Шкафы на кухне','Стиральная машина','Лоджия'],
  sovetskaya:['Двуспальная кровать с белым бельём'],
  truda:['Спальня с кроватью и диваном','Кухня с окном','Санузел','Прихожая','Вид из прихожей на кухню','Ванная']
}
export const photoAlt = (apt,i) => (frameSubjects[apt.id]?.[i] || 'Интерьер квартиры') + ', ' + apt.street
