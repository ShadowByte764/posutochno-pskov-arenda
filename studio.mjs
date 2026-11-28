const icons = {
  wifi: '<path d="M2 8q10-9 20 0M5.5 12q6.5-6 13 0M9 16q3-3 6 0"/><circle cx="12" cy="19" r="1"/>',
  kitchen: '<path d="M4 10h16v4a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zm-2 0h20M8 6V3m4 3V2m4 4V3"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>'
}
export const icon = key => '<svg class="ink-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+icons[key]+'</svg>'
export function filters() {
 return '<div class="trip-filters"><label>Гостей<select id="party"><option value="0">Любое количество</option>'+[1,2,3,4,5,6].map(n=>'<option>'+n+'</option>').join('')+'</select></label><label>Район<select id="district"><option value="">Все районы</option>'+['Завеличье','Центр','Запсковье'].map(d=>'<option>'+d+'</option>').join('')+'</select></label><button type="button" data-reset>Сбросить</button><output data-count aria-live="polite">4 квартиры</output></div>'
}
export function inquiry(apartments, current, phone, tel) {
 const opts=apartments.map(a=>'<option value="'+a.id+'" data-max="'+a.guests+'" '+(a.id===current?'selected':'')+'>'+a.street+'</option>').join('')
 return '<section class="inquiry" id="inquiry"><div><h2>Даты поездки</h2><p>Выберите квартиру и даты. Татьяна уточнит стоимость и подтвердит бронь по телефону.</p><a class="owner-phone" href="'+tel+'">'+phone+'</a></div><form id="trip"><label>Квартира<select name="flat">'+opts+'</select></label><label>Гостей<select name="guests">'+[1,2,3,4,5,6].map(n=>'<option>'+n+'</option>').join('')+'</select></label><label>Заезд<input name="arrival" type="date" required></label><label>Выезд<input name="departure" type="date" required></label><button class="button button-gold">Подготовить заявку</button><div class="trip-result" hidden><p data-summary></p><a data-sms class="button button-gold">Открыть SMS</a> <a href="'+tel+'" class="button button-line">Позвонить</a><small>Отправьте сообщение в приложении телефона или согласуйте даты звонком.</small></div></form></section>'
}
export function opening(apt, path) {
 const frames=[['zapadnaya-1.webp','Спальня с люстрой'],['zapadnaya-4.webp','Вторая комната'],['zapadnaya-7.webp','Ванная комната']]
 return '<section class="opening shell"><div class="opening-copy"><p class="opening-kicker">Посуточная аренда · Псков</p><h1><span>Пожить</span><span>в Пскове</span></h1><p class="opening-lede">Квартиры посуточно в Пскове от 2 500 ₽ за сутки. Четыре адреса в центре, Завеличье и Запсковье.</p><a class="button button-gold" href="#apartments">Выбрать квартиру '+icon('arrow')+'</a></div><figure class="opening-photo"><div class="film"><img id="film-image" fetchpriority="high" width="1200" height="900" src="/assets/'+frames[0][0]+'" alt="'+frames[0][1]+' на Западной улице"></div><figcaption><a href="'+path+'"><small>Завеличье · 60 м²</small>'+apt.street+'</a><div class="film-tabs" aria-label="Кадры квартиры">'+frames.map(([file,desc],i)=>'<button type="button" data-film="'+file+'" aria-label="'+desc+'" aria-pressed="'+(i===0)+'"><img src="/assets/thumb-'+file+'" alt=""></button>').join('')+'</div></figcaption></figure></section>'
}

const frameSubjects = {
  zapadnaya:['Спальня с люстрой','Кровать у окна','Кровать и прикроватные тумбы','Вторая комната','Телевизор и кровать во второй комнате','Кухня','Раковина в ванной','Душ','Балкон','Спальня с другой стороны'],
  kommunalnaya:['Двуспальная кровать','Телевизор в комнате','Диван','Кресло у стены','Кухня','Кухонная столешница','Шкафы на кухне','Стиральная машина','Лоджия'],
  sovetskaya:['Двуспальная кровать с белым бельём'],
  truda:['Спальня с кроватью и диваном','Кухня с окном','Санузел','Прихожая','Вид из прихожей на кухню','Ванная']
}
export const photoAlt = (apt,i) => (frameSubjects[apt.id]?.[i] || 'Интерьер квартиры') + ', ' + apt.street
