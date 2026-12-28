/* Permlive VK Mini App — app.js (real API, timezone fix, 2 months, timeline separate) */
const API_BASE = 'https://permlive.ru';
const TICKET_CLICK_SOURCE = 'vkapp';
// VK Bridge грузится async (не блокирует первый рендер). Держим ссылку
// и ждём загрузку только там, где без бриджа нельзя (launch params, инсеты).
let bridge = window.vkBridge || null;
const bridgeWaiters = [];
function initBridge(b){
  if(!b || bridge) return;
  bridge = b;
  try{ bridge.send('VKWebAppInit'); }catch(e){}
  while(bridgeWaiters.length){
    try{ bridgeWaiters.shift()(bridge); }catch(e){}
  }
}
if(bridge){
  initBridge(bridge);
} else {
  window.addEventListener('vk-bridge-ready', function(){
    if(window.vkBridge) initBridge(window.vkBridge);
  });
}
function whenBridge(timeoutMs){
  if(bridge) return Promise.resolve(bridge);
  if(window.vkBridge){ initBridge(window.vkBridge); return Promise.resolve(bridge); }
  return new Promise(function(resolve){
    let done = false;
    const finish = function(b){ if(done) return; done = true; resolve(b || null); };
    bridgeWaiters.push(finish);
    if(timeoutMs) setTimeout(function(){ finish(bridge || null); }, timeoutMs);
  });
}
(function(){
  const origFetch = window.fetch.bind(window);
  window.fetch = function(input, init){
    try{
      let url = typeof input==='string' ? input : input.url;
      if(url && url.startsWith('/api/')) url = API_BASE + url;
      else if(url && url.startsWith('api/')) url = API_BASE + '/' + url;
      if(url !== (typeof input==='string' ? input : input.url)){
        if(typeof input==='string') input = url;
        else input = new Request(url, input);
      }
    }catch(e){}
    return origFetch(input, init);
  };
})();


// Пинг кликов по билетам → /api/ticket-click/ (как ticket-click.js на сайте).
// Fire-and-forget; короткие ссылки permlive.ru/xxxxxx пропускаем — их
// посчитает сам редирект. Источник — data-ticket-source или TICKET_CLICK_SOURCE.
document.addEventListener('click', function(e){
  var a = e.target && e.target.closest ? e.target.closest('a.js-ticket-ping[data-concert-id]') : null;
  if(!a) return;
  try{
    if(/permlive\.ru\/[A-Za-z0-9]{6}/.test(a.href || '')) return;
    var body = JSON.stringify({
      concert_id: a.dataset.concertId,
      source: a.dataset.ticketSource || TICKET_CLICK_SOURCE,
      url: a.href || ''
    });
    if(navigator.sendBeacon){
      navigator.sendBeacon(API_BASE + '/api/ticket-click/', new Blob([body], {type:'application/json'}));
    } else {
      fetch(API_BASE + '/api/ticket-click/', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: body, keepalive:true
      }).catch(function(){});
    }
  }catch(err){}
}, true);

const $ = s=>document.querySelector(s);
const $$ = s=>[...document.querySelectorAll(s)];

const els = {
  headerNav: $$('.pl-header-link'),
  viewFeed: $('#view-feed'),
  viewMap: $('#view-map'),
  viewAdd: $('#view-add'),
  viewCities: $('#view-cities'),
  calendarInner: $('#calendar-dates-inner'),
  foryouRow: $('#foryou-row'),
  sliderForyou: $('#slider-foryou'),
  foryouBadge: $('#foryou-badge'),
  foryouTitleLink: $('#foryou-title-link'),
  promoRow: $('#promo-row'),
  sliderPromo: $('#slider-promo'),
  promoBadge: $('#promo-badge'),
  promoTitleLink: $('#promo-title-link'),
  priceDropRow: $('#price-drop-row'),
  sliderPriceDrop: $('#slider-pricedrop'),
  priceDropBadge: $('#pricedrop-badge'),
  priceDropTitleLink: $('#pricedrop-title-link'),
  premiereRow: $('#premiere-row'),
  sliderPremiere: $('#slider-premiere'),
  premiereBadge: $('#premiere-badge'),
  premiereTitleLink: $('#premiere-title-link'),
  premiereTitleText: $('#premiere-title-text'),
  premiereTitleIcon: $('#premiere-title-icon'),
  heroRow: $('#hero-row'),
  sliderHero: $('#slider-hero'),
  heroBadge: $('#hero-badge'),
  heroTitleLink: $('#hero-title-link'),
  freeRow: $('#free-row'),
  sliderFree: $('#slider-free'),
  freeBadge: $('#free-badge'),
  freeTitleLink: $('#free-title-link'),
  trendingRow: $('#trending-row'),
  sliderTrending: $('#slider-trending'),
  trendingBadge: $('#trending-badge'),
  trendingTitleLink: $('#trending-title-link'),
  promoCodesBlock: $('#promo-codes-block'),
  promoCodesList: $('#promo-codes-list'),
  promoCodesApply: $('#promo-codes-apply'),
  promoCodesAdv: $('#promo-codes-adv'),
  calOverlay: $('#cal-overlay'),
  calModal: $('#cal-modal'),
  top10Row: $('#top10-row'),
  upcomingRow: $('#upcoming-row'),
  dateRow: $('#date-row'),
  sliderTop10: $('#slider-top10'),
  sliderUpcoming: $('#slider-upcoming'),
  sliderDate: $('#slider-date'),
  top10Badge: $('#top10-badge'),
  upcomingBadge: $('#upcoming-badge'),
  dateBadge: $('#date-badge'),
  dateTitleText: $('#date-title-text'),
  top10TitleLink: $('#top10-title-link'),
  upcomingTitleLink: $('#upcoming-title-link'),
  dateTitleLink: $('#date-title-link'),
  timeline: $('#concert-container'),
  timelineEmpty: $('#timeline-empty'),
  timelineWrap: $('#timeline-wrap'),
  feedSliders: $('#feed-sliders'),
  viewDetail: $('#view-detail'),
  detailContent: $('#detail-content'),
  searchInput: $('#search-input'),
  toast: $('#toast'),
  sheet: $('#event-sheet'),
  sheetOverlay: $('#event-sheet-overlay'),
  sheetContent: $('#sheet-content'),
  mapEl: $('#map'),
  cityDropdown: $('#city-dropdown'),
  cityBtn: $('#city-dropdown-btn'),
  cityMenu: $('#city-dropdown-menu'),
  cityLabel: $('#city-dropdown-label'),
  sectionsDropdown: $('#sections-dropdown'),
  sectionsBtn: $('#sections-dropdown-btn'),
  sectionsMenu: $('#sections-dropdown-menu'),
  sectionsLabel: $('#sections-dropdown-label'),
  sectionsIcon: $('#sections-dropdown-icon'),
};

// --- timezone: «сегодня» в поясе текущего города, как get_city_today() на сайте ---
// Карта поясов здесь (а не ниже): функция вызывается из инициализатора state,
// когда нижние const ещё в TDZ — тут только function/var, безопасно.
var CITY_TZ_MAP = {perm:'Asia/Yekaterinburg', ekb:'Asia/Yekaterinburg', ufa:'Asia/Yekaterinburg', chelyabinsk:'Asia/Yekaterinburg', tyumen:'Asia/Yekaterinburg', izhevsk:'Europe/Samara', samara:'Europe/Samara', saratov:'Europe/Saratov', moscow:'Europe/Moscow', spb:'Europe/Moscow', kazan:'Europe/Moscow', nizhniy:'Europe/Moscow', rostov:'Europe/Moscow', krasnodar:'Europe/Moscow', sochi:'Europe/Moscow', novorossiysk:'Europe/Moscow', voronezh:'Europe/Moscow', volgograd:'Europe/Moscow', kirov:'Europe/Moscow', murmansk:'Europe/Moscow', arkhangelsk:'Europe/Moscow', syktyvkar:'Europe/Moscow', kaliningrad:'Europe/Kaliningrad', novosibirsk:'Asia/Novosibirsk', omsk:'Asia/Omsk', krasnoyarsk:'Asia/Krasnoyarsk', irkutsk:'Asia/Irkutsk', yakutsk:'Asia/Yakutsk', khabarovsk:'Asia/Vladivostok', vladivostok:'Asia/Vladivostok'};
function currentCitySlugSafe(){
  try{ if(typeof state!=='undefined' && state && state.city) return state.city; }catch(e){}
  return null;
}
function cityTimezone(slug){
  slug = ((slug || currentCitySlugSafe()) || 'perm').toLowerCase();
  try{
    if(typeof cityBySlug==='function'){
      const c = cityBySlug(slug);
      if(c && c.timezone) return c.timezone;
    }
  }catch(e){}
  return CITY_TZ_MAP[slug] || 'Asia/Yekaterinburg';
}
function cityTodayISO(slug){
  // Дата «сегодня» в поясе города через Intl (Москва +3, Ижевск +4, Пермь/Екб +5)
  try{
    const fmt = new Intl.DateTimeFormat('en-CA', {timeZone: cityTimezone(slug), year:'numeric', month:'2-digit', day:'2-digit'});
    return fmt.format(new Date());
  }catch(e){
    const fmt = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Yekaterinburg', year:'numeric', month:'2-digit', day:'2-digit'});
    return fmt.format(new Date());
  }
}
function ekbTodayISO(){ return cityTodayISO(); }
function ekbToISO(d){ // d is local Date, convert via Ekaterinburg? For parsing we treat ISO as calendar date
  return d.toISOString().slice(0,10);
}
function toISO(d){ // local calendar date without timezone shift
  const y=d.getFullYear(), m=String(d.getMonth()+1).padStart(2,'0'), da=String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${da}`;
}
function parseISO(s){ const [y,m,day]=s.split('-').map(Number); return new Date(y,m-1,day); }

// Производственный календарь (синхронно с homepage/holidays.py и
// static/js/script.js): праздничные будни + рабочие субботы 2027.
const PL_HOLIDAYS = new Set(['2026-12-31',
  '2027-01-01','2027-01-02','2027-01-03','2027-01-04','2027-01-05','2027-01-06','2027-01-07','2027-01-08','2027-01-09','2027-01-10',
  '2027-02-21','2027-02-22','2027-02-23',
  '2027-03-06','2027-03-07','2027-03-08',
  '2027-05-01','2027-05-02','2027-05-03',
  '2027-05-08','2027-05-09','2027-05-10',
  '2027-06-12','2027-06-13','2027-06-14',
  '2027-11-04','2027-11-05','2027-11-06','2027-11-07',
  '2027-12-31']);
const PL_WORKING_SATURDAYS = new Set(['2027-02-20']);
function plIsDayOff(d){
  const iso = d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  if(PL_HOLIDAYS.has(iso)) return true;
  const wd = d.getDay();
  return (wd===0 || wd===6) && !PL_WORKING_SATURDAYS.has(iso);
}
function fmtDay(d){ const m=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря']; return `${d.getDate()} ${m[d.getMonth()]}`; }
function fmtWeekday(d){ const w=['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота']; return w[d.getDay()]; }
function fmtHeaderDate(d){ const today=parseISO(state.todayISO); if(toISO(d)===state.todayISO) return 'Сегодня'; const tmr=new Date(today); tmr.setDate(today.getDate()+1); if(toISO(d)===toISO(tmr)) return 'Завтра'; return `${fmtWeekday(d)}, ${fmtDay(d)}`; }
function fmtDateShort(iso){ const d=parseISO(iso); return `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}`; }
function relDayLabel(iso){
  if (iso === state.todayISO) return '';
  const today = parseISO(state.todayISO), d = parseISO(iso);
  const diff = Math.round((today - d)/86400000);
  if (diff===1) return 'Вчера';
  if (diff===2) return 'Позавчера';
  return '';
}
function pluralReviewsRu(n){
  n = Number(n)||0; const m10=n%10, m100=n%100;
  if (m10===1 && m100!==11) return 'отзыв';
  if (m10>=2 && m10<=4 && (m100<10 || m100>=20)) return 'отзыва';
  return 'отзывов';
}
function esc(s){ return String(s).replace(/[&<>"]/g,c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c])); }

/* Фиды отдают описания с HTML-сущностями (&laquo;, &nbsp;, &mdash;).
   Декодируем их до esc, иначе на экране буквальные &laquo;. Сырые теги
   прячем от textarea, чтобы они не исчезли как разметка: их всё равно
   экранирует esc. */
function decodeEntities(s){
  s = String(s == null ? '' : s);
  if (s.indexOf('&') === -1) return s;
  var L = '\u0000L\u0000', G = '\u0000G\u0000';
  s = s.replace(/</g, L).replace(/>/g, G);
  var ta = document.createElement('textarea');
  ta.innerHTML = s;
  s = ta.value;
  return s.split(L).join('<').split(G).join('>');
}

/* «Сейчас» на таймлайне мини-аппа: начавшиеся гаснут (старт + 15 мин).
   Позиция бегунка не ведётся — таймлайн якорится скроллом при открытии
   (scrollTimelineToNow), прошедшие 2 дня листаются вверх от якоря.
   Часы — пояса выбранного города (Intl), а не устройства. */
const TL_GRACE_MIN = 15;
const TL_TICK_MS = 60000;
const TZ_FMT_CACHE = {};
function cityMinutesNow(){
  try{
    const tz = cityTimezone(state.city);
    if (!TZ_FMT_CACHE[tz]) {
      TZ_FMT_CACHE[tz] = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false });
    }
    const s = TZ_FMT_CACHE[tz].format(new Date());
    const m = String(s).match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    return (+m[1]) * 60 + (+m[2]);
  }catch(e){ return null; }
}
function startMinutes(time){
  const m = String(time||'').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = +m[1], mi = +m[2];
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}
// Epoch-миллисекунды старта события: дата + время в поясе города события.
// Аналог _concert_start_ms() на бэке: по ним пины карты сами решают —
// «скоро начало» (будильник-секундомер) или «уже началось» (полупрозрачность).
const START_MS_CACHE = {};
const TZ_PARTS_FMT_CACHE = {};
function tzPartsFormatter(tz){
  if (!TZ_PARTS_FMT_CACHE[tz]) {
    TZ_PARTS_FMT_CACHE[tz] = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  }
  return TZ_PARTS_FMT_CACHE[tz];
}
function tzOffsetMs(tz, atMs){
  try {
    const parts = tzPartsFormatter(tz).formatToParts(new Date(atMs));
    const get = t => { const p = parts.find(x => x.type === t); return p ? +p.value : 0; };
    const asUTC = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
    return asUTC - atMs;
  } catch (e) { return 0; }
}
function cityStartMs(dateISO, timeStr, tzSlug){
  const hm = String(timeStr || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  const tz = tzSlug || cityTimezone();
  if (!dateISO || !hm || !tz) return null;
  const key = tz + '|' + dateISO + '|' + hm[1] + ':' + hm[2];
  if (Object.prototype.hasOwnProperty.call(START_MS_CACHE, key)) return START_MS_CACHE[key];
  let value = null;
  // Настенное время как UTC — стартовое приближение; смещение пояса
  // вычитаем 2 раза (вторая итерация стабилизирует смену DST).
  const wallUTC = Date.parse(dateISO + 'T' + hm[1].padStart(2, '0') + ':' + hm[2] + ':00Z');
  if (isFinite(wallUTC)) {
    let utc = wallUTC - tzOffsetMs(tz, wallUTC);
    const off2 = tzOffsetMs(tz, utc);
    if (off2 !== tzOffsetMs(tz, wallUTC)) utc = wallUTC - off2;
    value = utc;
  }
  START_MS_CACHE[key] = value;
  return value;
}
function weekendRangeForToday(){
  const today = parseISO(state.todayISO);
  const dow = today.getDay(); // 0=вс..6=сб
  const toFri = dow === 0 ? -2 : (dow >= 5 ? -(dow - 5) : 5 - dow);
  const friday = new Date(today); friday.setDate(today.getDate() + toFri);
  const sunday = new Date(friday); sunday.setDate(friday.getDate() + 2);
  return { start: toISO(friday), end: toISO(sunday) };
}
let timelineTicker = null;
function ensureTimelineTicker(){
  if (timelineTicker) return;
  timelineTicker = setInterval(() => {
    try {
      if (!els.timelineWrap || els.timelineWrap.style.display === 'none') return;
      updateTimelineNow();
    } catch (e) {}
  }, TL_TICK_MS);
}
function updateTimelineNow(){
  /* Без бегущей полоски: только тогглинг started (старт + 15 мин) —
     таймлайн «якорится» скроллом при открытии (scrollTimelineToNow). */
  const nowMin = cityMinutesNow();
  if (nowMin === null) return;
  const today = cityTodayISO(state.city);
  document.querySelectorAll('#concert-container .schedule-day').forEach(day => {
    if (day.getAttribute('data-date') !== today) return;
    const events = day.querySelector('.schedule-day-events');
    if (!events) return;
    Array.from(events.querySelectorAll('.schedule-event')).forEach(r => {
      const t = startMinutes(r.dataset.time);
      if (t === null) return;
      r.classList.toggle('started', nowMin >= t + TL_GRACE_MIN);
    });
  });
}

function scrollTimelineToNow(){
  /* Якорь на «сейчас»: скроллим к первой будущей строке «Сегодня».
     Начавшиеся строки остаются выше, то есть «уезжают вверх»; прошедшие
     2 дня — ещё выше, их можно долистать вручную. Если сегодня всё
     стартовало — якорь на следующий день; если блока «сегодня» нет —
     на первый будущий день. */
  try{
    const nowMin = cityMinutesNow();
    if (nowMin === null) return;
    const today = cityTodayISO(state.city);
    const days = Array.from(document.querySelectorAll('#concert-container .schedule-day[data-date]'));
    if (!days.length) return;
    const dayKey = el => el.getAttribute('data-date') || '';
    const firstRow = el => el.querySelector('.schedule-event');
    let target = null;
    const todayDay = days.find(el => dayKey(el) === today);
    const hasFuture = days.some(el => dayKey(el) > today);
    if (!todayDay && !hasFuture) return;
    if (todayDay){
      const rows = Array.from(todayDay.querySelectorAll('.schedule-event'));
      // Якорь должен быть именно на первом ещё не начавшемся концерте.
      // Grace-период используется только для затемнения строки, но не для
      // выбора первого будущего события: иначе уже идущий концерт мог
      // вытеснить следующий из видимой позиции.
      target = rows.find(r=>{
        const t = startMinutes(r.dataset.time);
        return t !== null && nowMin < t;
      }) || null;
      if (!target){
        const nextDay = days.find(el => dayKey(el) > today);
        if (nextDay) target = firstRow(nextDay) || nextDay;
        else target = rows[rows.length-1] || todayDay;
      }
    } else {
      const nextDay = days.find(el => dayKey(el) > today);
      if (nextDay){
        target = firstRow(nextDay) || nextDay;
      } else {
        const last = days[days.length-1];
        const rows = Array.from(last.querySelectorAll('.schedule-event'));
        target = rows[rows.length-1] || last;
      }
    }
    if (!target) return;
    let hh = 0;
    try{ hh = document.querySelector('.pl-header').getBoundingClientRect().height || 0; }catch(e){}
    const pills = document.querySelector('#concert-container .tl-pills');
    const pillsH = pills ? pills.getBoundingClientRect().height : 0;
    const day = target.closest ? target.closest('.schedule-day') : null;
    const dayTitle = day ? day.querySelector('.schedule-day-title') : null;
    const titleH = dayTitle ? dayTitle.getBoundingClientRect().height : 0;
    const targetAbs = target.getBoundingClientRect().top + window.scrollY;
    const isDay = target.classList && target.classList.contains('schedule-day');
    // Якорим дату к фактическому началу области под sticky-фильтрами.
    // Высоты берём из DOM и CSS-переменных, а не из фиксированного отступа:
    // они меняются из-за safe-area, гирлянды и переноса фильтров.
    let safeTop = 0, garlandH = 0;
    try {
      const rootStyle = getComputedStyle(document.documentElement);
      safeTop = parseFloat(rootStyle.getPropertyValue('--vk-safe-top')) || 0;
      garlandH = parseFloat(rootStyle.getPropertyValue('--garland-h')) || 0;
    } catch(e) {}
    const stickyTop = hh + safeTop + garlandH + pillsH;
    const anchor = dayTitle || target;
    const top = anchor.getBoundingClientRect().top + window.scrollY - stickyTop;
    const oldSpacer = document.getElementById('tl-scroll-spacer');
    if (oldSpacer) oldSpacer.remove();
    const needed = top + window.innerHeight + 24;
    if (needed > document.documentElement.scrollHeight){
      const spacer = document.createElement('div');
      spacer.id = 'tl-scroll-spacer';
      spacer.setAttribute('aria-hidden','true');
      const bodyBottom = Math.max(document.body.scrollHeight, document.body.getBoundingClientRect().height);
      spacer.style.cssText = 'height:' + (needed - bodyBottom) + 'px;margin:0;padding:0;border:0;pointer-events:none;';
      document.body.appendChild(spacer);
    }
    window.scrollTo({top: Math.max(0, top), behavior:'auto'});
  }catch(e){}
}

function syncTimelineStickyOffsets(){
  try{
    const pills = document.querySelector('#concert-container .tl-pills');
    const h = pills ? pills.getBoundingClientRect().height : 0;
    if (els.timeline) els.timeline.style.setProperty('--tl-pills-h', h + 'px');
  }catch(e){}
}

function toast(msg){
  els.toast.textContent=msg;
  els.toast.classList.add('pl-toast--show');
  setTimeout(()=>els.toast.classList.remove('pl-toast--show'),2200);
}

// deterministic pastel color fallback
function hashColor(str){
  let h=0; for(let i=0;i<str.length;i++) h=(h*31 + str.charCodeAt(i))>>>0;
  const pastels=['#e8d5c4','#d5e8c4','#c4d5e8','#e8c4d5','#d8c4e8','#c4e8d5','#f0d5b8','#c8e0f0'];
  return pastels[h % pastels.length];
}
function optimizeMiniImage(url){
  if(!url || typeof url!=='string') return url;
  try{
    if(url.includes('vkuserphoto.ru') || url.includes('userapi.com')){
      // miniapp — 200 для скорости (проверено, 200 есть в card-sm), фолбэк на 400 если 200 нет
      if(url.match(/cs=\d+x\d+/)) return url.replace(/cs=\d+x\d+/, 'cs=200x200');
      const sep = url.includes('?') ? '&' : '?';
      return url + sep + 'cs=200x200';
    }
    if(url.includes('cdn.qtickets.tech')) return url;
    if(url.includes('ponominalu.ru/media/i/')) return url.replace(/\/media\/i\/\d+x\d+\//, '/media/i/400x300/');
    if(url.includes('live.mts.ru/image/')) return url;
    if(url.includes('mycdn.me') && url.includes('size=')) return url.replace(/size=[^&]+/, 'size=200x200');
  }catch(e){}
  return url;
}

function extractSlug(urlOrSlug){
  if(!urlOrSlug) return '';
  if(urlOrSlug.includes('/')){ // url like https://permlive.ru/event/slug/ or /event/slug/
    const m=urlOrSlug.match(/\/event\/([^\/\?#]+)/);
    if(m) return m[1];
    const parts=urlOrSlug.split('/').filter(Boolean);
    return parts[parts.length-1]||'';
  }
  return urlOrSlug;
}

const state = {
  tab: 'feed',
  city: 'perm',
  cities: [],
  selectedDate: null,
  range: null,
  datesWithEvents: new Set(),
  dateCounts: {},
  concerts: [],
  upcomingPool: [],
  top10Pool: [],
  forYouPool: [],
  promoPool: [],
  freePool: [],
  priceDropDeals: [],
  priceDropPool: [],
  priceDropTotal: 0,
  premiereRaw: [],
  premierePool: [],
  yandexPromos: [],
  promoSlugSet: new Set(),
  promoTotal: 0,
  vkUserId: null,
  vkName: '',
  vkParams: null,
  hasForYou: false,
  hasAccount: false,
  likedIds: {},
  filtered: [],
  query: '',
  map: null,
  mapMarkers: [],
  mapMode: 'all',
  mapVertical: 'music',
  todayISO: ekbTodayISO(),
  timelineMode: null,
  detailSlug: null,
  detailCache: {},
  prevView: 'feed',
  fullLoaded: false,
  upcomingTotalCache: 0,
};

async function fetchJSON(url){
  try{
    const r=await fetch(url,{headers:{'X-Requested-With':'XMLHttpRequest'}});
    if(!r.ok) throw new Error(r.status);
    return await r.json();
  }catch(e){ console.warn('fetch failed', url, e); return null; }
}
function cachedFetch(key, url, ttlMs){
  try{
    const raw=localStorage.getItem(key);
    if(raw){
      const o=JSON.parse(raw);
      if(o && o.t && Date.now()-o.t < ttlMs && o.v) return Promise.resolve(o.v);
    }
  }catch(e){}
  return fetchJSON(url).then(function(v){
    if(v) try{ localStorage.setItem(key, JSON.stringify({t:Date.now(), v:v})); }catch(e){}
    return v;
  });
}

// ---------- City: дропдаун + автоопределение (логика как на сайте) ----------
// Сайт (header.html): LS 'pl_city' побеждает; иначе геопозиция -> ближайший
// город по haversine, переброс только если ближе 150 км. Тот же ключ LS,
// чтобы выбор помнился одинаково.
const CITY_LS_KEY = 'pl_city';
const CITY_GEO_TRIED_KEY = 'pl_city_geo_tried';
const CITY_GEO_ASKED_KEY = 'pl_city_geo_asked';
const LOCATION_KEY = 'permlive_user_location';
const LOCATION_DENIED_KEY = 'nearby_geo_denied';
const CITY_GEO_RADIUS_KM = 150;
function saveSharedCoords(lat, lon){
  if(!isFinite(lat) || !isFinite(lon)) return;
  try{
    localStorage.setItem(LOCATION_KEY, JSON.stringify({lat:Number(lat), lng:Number(lon), ts:Date.now()}));
    localStorage.removeItem(LOCATION_DENIED_KEY);
  }catch(e){}
}
// Фолбэк из справочника City (синхронизирован с БД; точные данные — /api/cities/)
const CITY_FALLBACK = [
  {slug:'perm', name:'Пермь', full_name:'Пермь', genitive:'Перми', timezone:'Asia/Yekaterinburg', utc_offset:5, lat:58.0095, lon:56.2778, is_default:true},
  {slug:'moscow', name:'Москва', full_name:'Москва', genitive:'Москвы', timezone:'Europe/Moscow', utc_offset:3, lat:55.7558, lon:37.6173, is_default:false},
  {slug:'spb', name:'Санкт-Петербург', full_name:'Санкт-Петербург', genitive:'Санкт-Петербурга', timezone:'Europe/Moscow', utc_offset:3, lat:59.9343, lon:30.3351, is_default:false},
  {slug:'novosibirsk', name:'Новосибирск', full_name:'Новосибирск', genitive:'Новосибирска', timezone:'Asia/Novosibirsk', utc_offset:7, lat:55.0302, lon:82.9204, is_default:false},
  {slug:'ekb', name:'Екатеринбург', full_name:'Екатеринбург', genitive:'Екатеринбурга', timezone:'Asia/Yekaterinburg', utc_offset:5, lat:56.8389, lon:60.6057, is_default:false},
  {slug:'kazan', name:'Казань', full_name:'Казань', genitive:'Казани', timezone:'Europe/Moscow', utc_offset:3, lat:55.7887, lon:49.1221, is_default:false},
  {slug:'nizhniy', name:'Нижний Новгород', full_name:'Нижний Новгород', genitive:'Нижнего Новгорода', timezone:'Europe/Moscow', utc_offset:3, lat:56.2965, lon:43.9361, is_default:false},
  {slug:'chelyabinsk', name:'Челябинск', full_name:'Челябинск', genitive:'Челябинска', timezone:'Asia/Yekaterinburg', utc_offset:5, lat:55.1644, lon:61.4368, is_default:false},
  {slug:'ufa', name:'Уфа', full_name:'Уфа', genitive:'Уфы', timezone:'Asia/Yekaterinburg', utc_offset:5, lat:54.7388, lon:55.9721, is_default:false},
  {slug:'krasnodar', name:'Краснодар', full_name:'Краснодар', genitive:'Краснодара', timezone:'Europe/Moscow', utc_offset:3, lat:45.0355, lon:38.9753, is_default:false},
  {slug:'rostov', name:'Ростов-на-Дону', full_name:'Ростов-на-Дону', genitive:'Ростова-на-Дону', timezone:'Europe/Moscow', utc_offset:3, lat:47.2224, lon:39.7189, is_default:false},
  {slug:'samara', name:'Самара', full_name:'Самара', genitive:'Самары', timezone:'Europe/Samara', utc_offset:4, lat:53.1959, lon:50.1002, is_default:false},
  {slug:'tyumen', name:'Тюмень', full_name:'Тюмень', genitive:'Тюмени', timezone:'Asia/Yekaterinburg', utc_offset:5, lat:57.1522, lon:65.5412, is_default:false},
  {slug:'izhevsk', name:'Ижевск', full_name:'Ижевск', genitive:'Ижевска', timezone:'Europe/Samara', utc_offset:4, lat:56.8527, lon:53.2115, is_default:false},
  {slug:'kirov', name:'Киров', full_name:'Киров', genitive:'Кирова', timezone:'Europe/Moscow', utc_offset:3, lat:58.6035, lon:49.6668, is_default:false},
  {slug:'voronezh', name:'Воронеж', full_name:'Воронеж', genitive:'Воронежа', timezone:'Europe/Moscow', utc_offset:3, lat:51.6720, lon:39.1843, is_default:false},
  {slug:'volgograd', name:'Волгоград', full_name:'Волгоград', genitive:'Волгограда', timezone:'Europe/Moscow', utc_offset:3, lat:48.7080, lon:44.5133, is_default:false},
  {slug:'omsk', name:'Омск', full_name:'Омск', genitive:'Омска', timezone:'Asia/Omsk', utc_offset:6, lat:55.0084, lon:73.3242, is_default:false},
  {slug:'krasnoyarsk', name:'Красноярск', full_name:'Красноярск', genitive:'Красноярска', timezone:'Asia/Krasnoyarsk', utc_offset:7, lat:56.0153, lon:92.8932, is_default:false},
  {slug:'saratov', name:'Саратов', full_name:'Саратов', genitive:'Саратова', timezone:'Europe/Saratov', utc_offset:4, lat:51.5924, lon:46.0348, is_default:false},
  {slug:'sochi', name:'Сочи', full_name:'Сочи', genitive:'Сочи', timezone:'Europe/Moscow', utc_offset:3, lat:43.5855, lon:39.7231, is_default:false},
  {slug:'irkutsk', name:'Иркутск', full_name:'Иркутск', genitive:'Иркутска', timezone:'Asia/Irkutsk', utc_offset:8, lat:52.2864, lon:104.2807, is_default:false},
  {slug:'khabarovsk', name:'Хабаровск', full_name:'Хабаровск', genitive:'Хабаровска', timezone:'Asia/Vladivostok', utc_offset:10, lat:48.4802, lon:135.0719, is_default:false},
  {slug:'vladivostok', name:'Владивосток', full_name:'Владивосток', genitive:'Владивостока', timezone:'Asia/Vladivostok', utc_offset:10, lat:43.1155, lon:131.8855, is_default:false},
  {slug:'kaliningrad', name:'Калининград', full_name:'Калининград', genitive:'Калининграда', timezone:'Europe/Kaliningrad', utc_offset:2, lat:54.7104, lon:20.4522, is_default:false},
  {slug:'novorossiysk', name:'Новороссийск', full_name:'Новороссийск', genitive:'Новороссийска', timezone:'Europe/Moscow', utc_offset:3, lat:44.7239, lon:37.7689, is_default:false},
  {slug:'arkhangelsk', name:'Архангельск', full_name:'Архангельск', genitive:'Архангельска', timezone:'Europe/Moscow', utc_offset:3, lat:64.5399, lon:40.5157, is_default:false},
  {slug:'yakutsk', name:'Якутск', full_name:'Якутск', genitive:'Якутска', timezone:'Asia/Yakutsk', utc_offset:9, lat:62.0355, lon:129.6755, is_default:false},
  {slug:'murmansk', name:'Мурманск', full_name:'Мурманск', genitive:'Мурманска', timezone:'Europe/Moscow', utc_offset:3, lat:68.9585, lon:33.0827, is_default:false},
  {slug:'syktyvkar', name:'Сыктывкар', full_name:'Сыктывкар', genitive:'Сыктывкара', timezone:'Europe/Moscow', utc_offset:3, lat:61.6687, lon:50.8358, is_default:false},
];

// Координаты всех городов витрины: страховка, если /api/cities/ вернул null
// (старый кеш) или город добавлен в CITY_FALLBACK без lat/lon. Значения
// сверены с City.map_center; для мини-аппа это резерв, основной источник — API.
const CITY_COORDS = {
  'perm': [58.0095, 56.2778],
  'moscow': [55.7558, 37.6173],
  'spb': [59.9343, 30.3351],
  'novosibirsk': [55.0302, 82.9204],
  'ekb': [56.8389, 60.6057],
  'kazan': [55.7887, 49.1221],
  'nizhniy': [56.2965, 43.9361],
  'chelyabinsk': [55.1644, 61.4368],
  'ufa': [54.7388, 55.9721],
  'krasnodar': [45.0355, 38.9753],
  'rostov': [47.2224, 39.7189],
  'samara': [53.1959, 50.1002],
  'tyumen': [57.1522, 65.5412],
  'izhevsk': [56.8527, 53.2115],
  'kirov': [58.6035, 49.6668],
  'voronezh': [51.672, 39.1843],
  'volgograd': [48.708, 44.5133],
  'omsk': [55.0084, 73.3242],
  'krasnoyarsk': [56.0153, 92.8932],
  'abakan': [53.7207, 91.4406],
  'astrakhan': [46.3498, 48.0326],
  'barnaul': [53.3475, 83.7788],
  'belgorod': [50.5956, 36.5873],
  'blagoveshchensk': [50.26, 127.5337],
  'bryansk': [53.2424, 34.3668],
  'veliky-novgorod': [58.561, 31.2809],
  'vladikavkaz': [43.0246, 44.6821],
  'vladimir': [56.1289, 40.4075],
  'vologda': [59.2189, 39.8934],
  'ivanovo': [56.9957, 40.9812],
  'kaluga': [54.5101, 36.2598],
  'kostroma': [57.7679, 40.9269],
  'kurgan': [55.4409, 65.3421],
  'kursk': [51.727, 36.1922],
  'lipetsk': [52.6051, 39.5964],
  'magnitogorsk': [53.407, 58.9811],
  'miass': [55.0506, 60.1087],
  'nizhnevartovsk': [60.9384, 76.5591],
  'novokuznetsk': [53.7582, 87.1465],
  'novocherkassk': [47.4107, 40.102],
  'obninsk': [55.0952, 36.6119],
  'orel': [52.9709, 36.0642],
  'orenburg': [51.7671, 55.0979],
  'penza': [53.1953, 45.019],
  'petrozavodsk': [61.7892, 34.3688],
  'pskov': [57.8174, 28.3343],
  'rybinsk': [58.049, 38.8559],
  'ryazan': [54.6703, 39.6884],
  'saransk': [54.1867, 45.1838],
  'saratov': [51.5924, 46.0348],
  'sevastopol': [44.6166, 33.5254],
  'sergiev-posad': [56.3153, 38.136],
  'simferopol': [44.9521, 34.1024],
  'smolensk': [54.7814, 32.0461],
  'stavropol': [45.0433, 41.9691],
  'taganrog': [47.2155, 38.9284],
  'tambov': [52.7216, 41.4524],
  'tver': [56.8587, 35.9208],
  'tolyatti': [53.5099, 49.4189],
  'tomsk': [56.4888, 84.9523],
  'tula': [54.193, 37.6175],
  'ulyanovsk': [54.315, 48.4034],
  'ussuriysk': [43.7972, 131.9521],
  'cherkessk': [44.2285, 42.0483],
  'yaroslavl': [57.6508, 39.8719],
  'sochi': [43.5855, 39.7231],
  'irkutsk': [52.2864, 104.2807],
  'khabarovsk': [48.4802, 135.0719],
  'vladivostok': [43.1155, 131.8855],
  'kaliningrad': [54.7104, 20.4522],
  'novorossiysk': [44.7239, 37.7689],
  'arkhangelsk': [64.5399, 40.5157],
  'yakutsk': [62.0355, 129.6755],
  'murmansk': [68.9585, 33.0827],
  'syktyvkar': [61.6687, 50.8358],
  'lysva': [58.1086, 57.8053],
  'kungur': [57.4386, 56.9594],
};
function cityCoords(c){
  const slug = (c && c.slug) || c;
  if (c && typeof c === 'object' && typeof c.lat === 'number' && typeof c.lon === 'number'
      && isFinite(c.lat) && isFinite(c.lon)) {
    return {lat: c.lat, lon: c.lon};
  }
  const p = CITY_COORDS[slug];
  return p ? {lat: p[0], lon: p[1]} : null;
}
function withCityCoords(c){
  const p = cityCoords(c);
  if (c && typeof c === 'object' && p) { c.lat = p.lat; c.lon = p.lon; }
  return c;
}
// Хук для слоя эмоций карты (events-map.js: miniCitySlug читает citySlugOf)
window.citySlugOf = function(){ return state.city || 'perm'; };

function cityBySlug(slug){
  slug = (slug||'').toLowerCase();
  return state.cities.find(c=>c.slug===slug) || CITY_FALLBACK.find(c=>c.slug===slug) || null;
}
function cityPrefix(slug){
  slug = slug || state.city || 'perm';
  return (!slug || slug==='perm') ? '' : '/'+slug;
}
// Центр текущего города {lat, lon}: данные /api/cities/, иначе фолбэк-таблица
function cityCenterLatLon(slug){
  const key = slug || state.city;
  const c = cityBySlug(key);
  // API/фолбэк-объект, затем общий справочник координат (покрывает все города).
  const p = cityCoords(c || key);
  if(p) return p;
  const f = CITY_FALLBACK.find(x=>x.slug===key) || CITY_FALLBACK[0];
  return {lat: f.lat, lon: f.lon};
}
function cityCenterStr(slug){
  const p = cityCenterLatLon(slug);
  return p.lat+','+p.lon;
}
function cityQuery(slug){
  return 'city='+encodeURIComponent(slug || state.city || 'perm');
}
function siteUrl(path, slug){
  return API_BASE + cityPrefix(slug) + path;
}
function siteEventUrl(slug, citySlug){
  return siteUrl('/event/'+encodeURIComponent(slug)+'/', citySlug);
}
// Ключи локального кэша — строго на город, иначе Пермь покажется в Екб
function ck(base){
  return base + (state.city||'perm') + '_' + state.todayISO;
}

async function loadCities(){
  try{
    const raw = localStorage.getItem('pl_cities_v3');
    if(raw){
      const o = JSON.parse(raw);
      if(o && o.t && Date.now()-o.t < 10*60*1000 && Array.isArray(o.v) && o.v.length){
        state.cities = o.v.map(withCityCoords);
        return state.cities;
      }
    }
  }catch(e){}
  const j = await fetchJSON(`${API_BASE}/api/cities/`);
  if(j && Array.isArray(j.cities) && j.cities.length){
    state.cities = j.cities.map(withCityCoords);
    try{ localStorage.setItem('pl_cities_v3', JSON.stringify({t:Date.now(), v:state.cities})); }catch(e){}
  } else if(!state.cities.length){
    state.cities = CITY_FALLBACK.map(withCityCoords);
  }
  return state.cities;
}

function haversineKm(lat1, lon1, lat2, lon2){
  const R=6371, dLat=(lat2-lat1)*Math.PI/180, dLon=(lon2-lon1)*Math.PI/180;
  const a=Math.sin(dLat/2)*Math.sin(dLat/2) +
    Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180) *
    Math.sin(dLon/2)*Math.sin(dLon/2);
  return 2*R*Math.asin(Math.sqrt(a));
}

function nearestCity(lat, lon){
  let best=null, bestDist=Infinity;
  const list = state.cities.length ? state.cities : CITY_FALLBACK;
  for(const c of list){
    if(typeof c.lat!=='number' || typeof c.lon!=='number' || isNaN(c.lat) || isNaN(c.lon)) continue;
    const d = haversineKm(lat, lon, c.lat, c.lon);
    if(d < bestDist){ bestDist=d; best=c.slug; }
  }
  return {slug:best, dist:bestDist};
}

// Синхронная часть как на сайте: запомненный город побеждает, иначе дефолт
function resolveStoredCity(){
  try{
    const stored = (localStorage.getItem(CITY_LS_KEY)||'').toLowerCase();
    if(stored && cityBySlug(stored)) return stored;
  }catch(e){}
  return 'perm';
}

// Асинхронная часть как на сайте: геопозиция -> ближайший город в радиусе 150 км.
// Возвращает слаг, только если он отличается от текущего (иначе null).
function detectGeoCity(){
  return new Promise(function(resolve){
    let done=false;
    const finish=(slug)=>{ if(!done){ done=true; resolve(slug||null); } };
    const apply=(lat, lon)=>{
      saveSharedCoords(lat, lon);
      try{
        const n = nearestCity(lat, lon);
        if(n.slug && n.slug!==state.city && n.dist < CITY_GEO_RADIUS_KM){
          try{ localStorage.setItem(CITY_LS_KEY, n.slug); }catch(e){}
          finish(n.slug);
        } else finish(null);
      }catch(e){ finish(null); }
    };
    // VK Bridge геоданные — для клиента VK, где navigator.geolocation может молчать
    const tryBridge=()=>{
      try{
        if(bridge){
          bridge.send('VKWebAppGetGeodata').then(function(g){
            if(g && isFinite(Number(g.lat)) && isFinite(Number(g.long))) apply(Number(g.lat), Number(g.long));
            else finish(null);
          }).catch(function(){ finish(null); });
          return true;
        }
      }catch(e){}
      return false;
    };
    try{
      if(navigator.geolocation){
        navigator.geolocation.getCurrentPosition(
          (pos)=> apply(pos.coords.latitude, pos.coords.longitude),
          ()=>{ if(!tryBridge()) finish(null); },
          {timeout:8000, maximumAge:600000}
        );
        // navigator молчит дольше таймаута — пробуем bridge
        setTimeout(()=>{ if(!done) tryBridge(); }, 9000);
      } else if(!tryBridge()) finish(null);
    }catch(e){ if(!tryBridge()) finish(null); }
    setTimeout(()=>finish(null), 15000);
  });
}

function renderCityDropdown(){
  const menu = els.cityMenu;
  if(!menu) return;
  const list = state.cities.length ? state.cities : CITY_FALLBACK;
  // Активный город — всегда первым, остальные — группами по регионам.
  const active = list.find(c => c.slug===state.city) || null;
  const rest = active ? list.filter(c => c.slug!==state.city) : list;
  const groups = groupCities(rest);
  const item = function(c, isActive){
    return `<a class="city-dropdown-item${isActive?' active':''}" role="menuitem" data-city-slug="${esc(c.slug)}">`+
      `<i class="fa-solid fa-city"></i><span>${esc(c.name)}</span>`+
      (isActive ? `<i class="fa-solid fa-check"></i>` : '') + `</a>`;
  };
  menu.innerHTML = (active ? item(active, true) : '') + groups.map(g =>
    `<div class="city-dropdown-group-title">${esc(g.title)}</div>` +
    g.cities.map(c => item(c, false)).join('')
  ).join('') + `<a class="cities-dropdown-all" role="menuitem" data-city-all="1">`+
    `<i class="fa-solid fa-map-location-dot"></i><span>Все города</span></a>`;
  menu.querySelectorAll('[data-city-slug]').forEach(function(a){
    a.onclick = function(e){
      e.preventDefault();
      e.stopPropagation();
      const slug = a.getAttribute('data-city-slug');
      closeCityDropdown();
      if(slug && slug!==state.city) switchCity(slug);
    };
  });
  menu.querySelectorAll('[data-city-all]').forEach(function(a){
    a.onclick = function(e){
      e.preventDefault();
      e.stopPropagation();
      closeCityDropdown();
      switchTab('cities');
    };
  });
}

function updateCityUI(){
  const c = cityBySlug(state.city);
  if(els.cityDropdown) els.cityDropdown.setAttribute('data-current', state.city);
  if(els.cityLabel && c) els.cityLabel.textContent = c.name;
  // Заголовок хедера — афиша текущей вертикали + город, как page_title сайта
  try{
    const titleEl = document.getElementById('header-city-title');
    if(titleEl) titleEl.textContent = afishaHeaderTitle();
  }catch(e){}
  if(els.cityMenu){
    els.cityMenu.querySelectorAll('[data-city-slug]').forEach(function(a){
      const active = a.getAttribute('data-city-slug')===state.city;
      a.classList.toggle('active', active);
      let check = a.querySelector('.fa-check');
      if(active && !check){
        check = document.createElement('i');
        check.className='fa-solid fa-check';
        a.appendChild(check);
      } else if(!active && check) check.remove();
    });
  }
  try{
    if(window.PermLiveMapData){
      window.PermLiveMapData.citySlug = state.city;
      const cc = cityCenterLatLon(state.city);
      window.PermLiveMapData.cityCenter = [cc.lon, cc.lat]; // [lng, lat] для карты
    }
  }catch(e){}
}

function openCityDropdown(){
  if(!els.cityDropdown) return;
  closeSectionsDropdown();
  renderCityDropdown();
  els.cityDropdown.classList.add('open');
  if(els.cityBtn) els.cityBtn.setAttribute('aria-expanded','true');
}
function closeCityDropdown(){
  if(!els.cityDropdown) return;
  els.cityDropdown.classList.remove('open');
  if(els.cityBtn) els.cityBtn.setAttribute('aria-expanded','false');
}

// ---------- Sections dropdown: Календарь/Карта/Таймлайн, как nav-dropdown на сайте ----------
// «Предложить событие» — отдельная кнопка справа, не пункт меню.
function currentSection(){
  if(state.tab==='map') return 'map';
  if(state.tab==='cities') return 'cities';
  if(state.timelineMode) return 'timeline';
  return 'feed';
}
function updateSectionsUI(){
  const sec = currentSection();
  const conf = {
    feed: {label:'Календарь', icon:'far fa-calendar-alt'},
    map: {label:'Карта', icon:'fa-solid fa-location-dot'},
    timeline: {label:'Таймлайн', icon:'fa-solid fa-list-ul'},
    cities: {label:'Все города', icon:'fa-solid fa-city'},
  }[sec] || {label:'Календарь', icon:'far fa-calendar-alt'};
  if(els.sectionsLabel) els.sectionsLabel.textContent = conf.label;
  if(els.sectionsIcon) els.sectionsIcon.className = conf.icon;
  if(els.sectionsMenu){
    els.sectionsMenu.querySelectorAll('[data-section]').forEach(function(a){
      const active = a.getAttribute('data-section')===sec;
      a.classList.toggle('active', active);
      const check = a.querySelector('.fa-check');
      if(check) check.style.display = active ? '' : 'none';
    });
  }
}
function openSectionsDropdown(){
  if(!els.sectionsDropdown) return;
  closeCityDropdown();
  updateSectionsUI();
  els.sectionsDropdown.classList.add('open');
  if(els.sectionsBtn) els.sectionsBtn.setAttribute('aria-expanded','true');
}
function closeSectionsDropdown(){
  if(!els.sectionsDropdown) return;
  els.sectionsDropdown.classList.remove('open');
  if(els.sectionsBtn) els.sectionsBtn.setAttribute('aria-expanded','false');
}
// Подсветка «Календарь/Таймлайн» в мобильном таббаре: активна только одна.
// У кнопки таймлайна нет data-tab, поэтому парой управляем здесь целиком.
function syncTabbarTimeline(){
  try{
    const isTimeline = currentSection()==='timeline';
    const tbtn = document.getElementById('tabbar-timeline');
    if(tbtn){
      tbtn.classList.toggle('pl-tabbar__btn--active', isTimeline);
      tbtn.setAttribute('aria-selected', String(isTimeline));
    }
    // лента активна только когда таб feed и это не таймлайн
    document.querySelectorAll('.pl-tabbar__btn[data-tab="feed"]').forEach(function(f){
      const feedActive = (state.tab==='feed' && !isTimeline);
      f.classList.toggle('pl-tabbar__btn--active', feedActive);
      f.setAttribute('aria-selected', String(feedActive));
    });
  }catch(e){}
}
function openUpcomingTimeline(){
  // Таймлайн как на сайте: вся upcoming-лента текущего города
  try{ closeSheet(); }catch(e){}
  try{ closeCalendar(); }catch(e){}
  if(state.detailSlug){ try{ closeDetail(false); }catch(e){} }
  if(state.tab!=='feed') switchTab('feed', true);
  state.query='';
  if(els.searchInput){ els.searchInput.value=''; const sc=$('#search-clear'); if(sc) sc.style.display='none'; }
  state.selectedDate=null;
  state.range=null;
  openTimeline('upcoming');
}

async function switchCity(slug, opts){
  opts = opts||{};
  slug = (slug||'perm').toLowerCase();
  if(!cityBySlug(slug)) slug='perm';
  if(slug===state.city && !opts.force){ updateCityUI(); return; }
  state.city = slug;
  state.todayISO = cityTodayISO(slug);
  try{ localStorage.setItem(CITY_LS_KEY, slug); }catch(e){}
  updateCityUI();
  renderCityDropdown();
  // выбор из хедера, оставаясь на странице городов, — подсветить новый активный
  if(state.tab==='cities'){ try{ renderCitiesPage(); }catch(e){} }
  // Режим просмотра (таймлайн/карта/дата) сохраняем между городами.
  const _prevMode = state.timelineMode, _prevDate = state.selectedDate, _prevRange = state.range;
  state.selectedDate=null;
  state.range=null;
  state.timelineMode=null;
  state.query='';
  if(els.searchInput){ els.searchInput.value=''; const sc=$('#search-clear'); if(sc) sc.style.display='none'; }
  state.concerts=[];
  state.allConcerts=[];
  state.top10Pool=[];
  state.upcomingPool=[];
  state.forYouPool=[];
  state.promoPool=[];
  state.freePool=[];
  state.priceDropDeals=[];
  state.priceDropPool=[];
  state.priceDropTotal=0;
  state.promoSlugSet=new Set();
  state.promoTotal=0;
  state.hasForYou=false;
  state.heroRaw=[];
  state.freeRaw=[];
  state.searchResults=null;
  state.fullLoaded=false;
  state.upcomingTotalCache=0;
  state.detailCache={};
  state.datesWithEvents=new Set();
  state.dateCounts={};
  try{ closeDetail(false); }catch(e){}
  try{ renderCalendarStrip(); }catch(e){}
  try{ renderSliderSkeletons(); }catch(e){}
  await loadData();
  try{ renderCalendarStrip(); applyFilter(); }catch(e){ console.warn('city paint failed', e); }
  try{ if(state.tab==='map') refreshMapMarkers(); }catch(e){}
  // Восстановить режим просмотра нового города (таймлайн/дата/диапазон).
  state.selectedDate=_prevDate; state.range=_prevRange;
  if(_prevMode){ openTimeline(_prevMode); }
  else { try{ renderCalendarStrip(); applyFilter(); }catch(e){} }
  try{ if(state.tab==='map') refreshMapMarkers(); }catch(e){}
  const _c = cityBySlug(slug);
  toast('Город: '+(_c ? _c.name : slug));
}

// ---------- Страница «Все города» — как /cities/ на сайте ----------
// Группы — зеркало cities_view.GROUPS (homepage/views.py); порядок внутри —
// sort_order из /api/cities/, неизвестные слаги — в «Другие».
const CITY_GROUPS = [
  ['Столицы', ['moscow', 'spb']],
  ['Юг', ['krasnodar', 'rostov', 'sochi', 'novorossiysk', 'volgograd', 'voronezh']],
  ['Поволжье', ['nizhniy', 'kazan', 'samara', 'saratov']],
  ['Урал', ['perm', 'ekb', 'ufa', 'chelyabinsk', 'tyumen', 'kirov', 'izhevsk']],
  ['Сибирь', ['novosibirsk', 'omsk', 'krasnoyarsk', 'irkutsk']],
  ['Дальний Восток', ['khabarovsk', 'vladivostok', 'yakutsk']],
  ['Север', ['murmansk', 'arkhangelsk', 'syktyvkar']],
  ['Запад', ['kaliningrad']],
];
function plural(n, one, few, many){
  n = Math.abs(Number(n)) || 0;
  const d10 = n % 10, d100 = n % 100;
  if(d10 === 1 && d100 !== 11) return one;
  if(d10 >= 2 && d10 <= 4 && (d100 < 10 || d100 >= 20)) return few;
  return many;
}
let citiesMap = null, citiesMapZoom = 3, citiesYmapsPromise = null, citiesWired = false;

function citiesList(){
  const list = state.cities.length ? state.cities : CITY_FALLBACK;
  return list.map(withCityCoords);
}

// Группировка городов по регионам (те же CITY_GROUPS, что на /cities/):
// известные слаги — по своим группам, неизвестные — в «Другие».
// Используется и страницей городов, и дропдауном в шапке.
function groupCities(list){
  const bySlug = {};
  list.forEach(c => { bySlug[c.slug] = c; });
  const used = new Set();
  const groups = CITY_GROUPS.map(([title, slugs]) => ({
    title,
    cities: slugs.map(s => bySlug[s]).filter(c => c && !used.has(c.slug) && (used.add(c.slug), true))
  })).filter(g => g.cities.length);
  const rest = list.filter(c => !used.has(c.slug));
  if(rest.length) groups.push({title: 'Другие', cities: rest});
  groups.forEach(g => g.cities.sort((a, b) =>
    (a.sort_order ?? 100) - (b.sort_order ?? 100) || String(a.name || '').localeCompare(String(b.name || ''), 'ru')));
  return groups;
}

async function pickCity(slug){
  slug = (slug || '').toLowerCase();
  if(!cityBySlug(slug)) slug = 'perm';
  if(slug !== state.city){
    const _prevTab = state.tab, _prevMode = state.timelineMode;
    await switchCity(slug);
    // Сохранить прежний режим просмотра (карта/таймлайн), не сваливаться в ленту.
    if(_prevTab==='map'){ switchTab('map', true); try{ refreshMapMarkers(); }catch(e){} }
    else if(_prevMode){ openTimeline(_prevMode); }
    else if(_prevTab==='feed'){ switchTab('feed', true); }
    else { goHome(); }
    return;
  }
  goHome();
}

function renderCitiesPage(){
  const groupsEl = document.getElementById('cities-groups');
  const subEl = document.getElementById('cities-subtitle');
  if(!groupsEl) return;
  const list = citiesList();
  const groups = groupCities(list);
  if(subEl) subEl.innerHTML = `Афиша концертов в ${list.length} ${plural(list.length, 'городе', 'городах', 'городах')} России`;
  groupsEl.innerHTML = groups.map(g => `
    <section class="cities-group" data-group="${esc(g.title)}">
      <h2 class="cities-group-title">${esc(g.title)}</h2>
      <div class="cities-grid">
        ${g.cities.map(c => {
          const active = c.slug === state.city;
          return `<button type="button" class="city-card${active ? ' active' : ''}" data-city-slug="${esc(c.slug)}" data-city-name="${esc(String(c.name || '').toLowerCase())}">
            <i class="fa-solid fa-city city-card-ico"></i>
            <span class="city-card-name">${esc(c.name)}</span>
            ${active ? `<i class="fa-solid fa-check"></i>` : ''}
          </button>`;
        }).join('')}
      </div>
    </section>`).join('');
  groupsEl.querySelectorAll('[data-city-slug]').forEach(function(btn){
    btn.addEventListener('click', function(){
      const slug = btn.getAttribute('data-city-slug');
      try{ localStorage.setItem(CITY_LS_KEY, slug); }catch(e){}
      pickCity(slug);
    });
  });
  applyCitiesFilter();
  refreshCitiesPins();
  ensureCitiesMap();
}

function applyCitiesFilter(){
  const input = document.getElementById('cities-filter');
  const q = ((input && input.value) || '').trim().toLowerCase();
  document.querySelectorAll('#cities-groups .cities-group').forEach(function(g){
    let visible = 0;
    g.querySelectorAll('.city-card').forEach(function(card){
      const hit = !q || (card.getAttribute('data-city-name') || '').indexOf(q) !== -1;
      card.style.display = hit ? '' : 'none';
      if(hit) visible++;
    });
    g.style.display = visible ? '' : 'none';
  });
}

function citiesSay(msg){
  const hint = document.getElementById('cities-geo-hint');
  if(!hint) return;
  hint.textContent = msg;
  hint.style.display = '';
}

// Гео как на /cities/: ближайший по haversine; <150 км — сразу переходим,
// дальше — подсвечиваем подсказку.
function citiesGeo(){
  const btn = document.getElementById('cities-geo');
  if(btn) btn.disabled = true;
  citiesSay('Определяем местоположение…');
  const getCoords = () => new Promise(function(resolve){
    let done = false;
    const finish = (v) => { if(!done){ done = true; resolve(v); } };
    try{
      if(navigator.geolocation){
        navigator.geolocation.getCurrentPosition(
          (pos) => finish({lat: pos.coords.latitude, lon: pos.coords.longitude}),
          () => finish(null),
          {timeout: 8000, maximumAge: 600000}
        );
        setTimeout(() => finish(null), 9000);
      } else finish(null);
    }catch(e){ finish(null); }
  });
  const bridgeCoords = () => {
    try{
      if(bridge) return bridge.send('VKWebAppGetGeodata').then(
        g => (g && isFinite(Number(g.lat)) && isFinite(Number(g.long))) ? {lat: Number(g.lat), lon: Number(g.long)} : null,
        () => null);
    }catch(e){}
    return Promise.resolve(null);
  };
  getCoords().then(async function(coords){
    if(!coords) coords = await bridgeCoords();
    if(btn) btn.disabled = false;
    if(!coords){ citiesSay('Не получилось определить местоположение'); return; }
    saveSharedCoords(coords.lat, coords.lon);
    const n = nearestCity(coords.lat, coords.lon);
    if(!n.slug){ citiesSay('Не получилось сопоставить города'); return; }
    const card = document.querySelector(`#cities-groups .city-card[data-city-slug="${n.slug}"]`);
    const c = cityBySlug(n.slug);
    const name = c ? c.name : n.slug;
    if(n.dist < CITY_GEO_RADIUS_KM){
      try{ localStorage.setItem(CITY_LS_KEY, n.slug); }catch(e){}
      pickCity(n.slug);
    } else {
      citiesSay(`Ближайший город — ${name} (${Math.round(n.dist)} км). Нажми на него, чтобы перейти.`);
      if(card){
        card.classList.add('city-card--suggest');
        card.scrollIntoView({block: 'center', behavior: 'smooth'});
      }
    }
  });
}

function loadCitiesYmaps(){
  if(window.ymaps3 && window.ymaps3.ready){ return window.ymaps3.ready; }
  if(citiesYmapsPromise) return citiesYmapsPromise;
  citiesYmapsPromise = new Promise(function(resolve, reject){
    try{
      const key = (window.PermLiveMapSettings && window.PermLiveMapSettings.apiKey) || '';
      const s = document.createElement('script');
      s.src = 'https://api-maps.yandex.ru/v3/?apikey=' + encodeURIComponent(key) + '&lang=ru_RU';
      s.async = true;
      s.onload = function(){
        if(!window.ymaps3){ reject(new Error('ymaps3 missing')); return; }
        window.ymaps3.ready.then(resolve).catch(reject);
      };
      s.onerror = function(){ reject(new Error('ymaps load failed')); };
      document.head.appendChild(s);
    }catch(e){ reject(e); }
  });
  return citiesYmapsPromise;
}

// Растровый слой фич (markers) обязан лежать ВЫШЕ всех векторных
// подслоёв схемы (icons и др.) — иначе ymaps3 ругается в консоль.
function featuresLayerZIndex(ymaps3){
  try{
    const layers = ymaps3.YMapDefaultSchemeLayer && ymaps3.YMapDefaultSchemeLayer.defaultProps && ymaps3.YMapDefaultSchemeLayer.defaultProps.layers;
    if(layers){
      let max = -Infinity;
      Object.keys(layers).forEach(function(k){
        const z = layers[k] && layers[k].zIndex;
        if(isFinite(z) && z > max) max = z;
      });
      if(isFinite(max)) return max + 100;
    }
  }catch(e){}
  return 5000;
}

function refreshCitiesPins(){
  try{
    document.querySelectorAll('#cities-russia-map .cities-map-pin').forEach(function(pin){
      const active = pin.getAttribute('data-city-slug') === state.city;
      pin.classList.toggle('active', active);
    });
  }catch(e){}
}

function ensureCitiesMap(){
  const mapEl = document.getElementById('cities-russia-map');
  if(!mapEl || !els.viewCities || !els.viewCities.classList.contains('view--active')) return;
  const pts = citiesList().map(c => {
    const p = cityCoords(c);
    return p ? {slug: c.slug, name: c.name, lat: p.lat, lon: p.lon} : null;
  }).filter(Boolean);
  if(!pts.length){
    const sec = document.getElementById('cities-map-section');
    if(sec) sec.style.display = 'none';
    return;
  }
  // Подпись набора: сначала рисуем фолбэк (30), затем приходит API (75).
  // Если города/координаты изменились — перестраиваем карту, иначе новые
  // города остались бы без пинов.
  const mapSig = pts.map(p => p.slug+'@'+p.lat+','+p.lon).join('|');
  if(citiesMap){
    if(citiesMap._plSig === mapSig){ refreshCitiesPins(); return; }
    citiesMap = null;
    mapEl.innerHTML = '';
  }
  let sumLon = 0, sumLat = 0;
  pts.forEach(p => { sumLon += p.lon; sumLat += p.lat; });
  // Как на сайте: среднее + сдвиг, чтобы влезли Сибирь и юг.
  const center = [(sumLon / pts.length + 62) / 2, (sumLat / pts.length + 58) / 2];
  const changeZoomBy = (d) => {
    let cur = citiesMapZoom;
    try{ if(citiesMap && typeof citiesMap.zoom === 'number') cur = citiesMap.zoom; }catch(e){}
    const z = Math.min(10, Math.max(2, cur + d));
    citiesMapZoom = z;
    if(citiesMap && citiesMap.setLocation){
      try{ citiesMap.setLocation({zoom: z, duration: 200}); }catch(e2){}
    }
  };
  const zin = document.getElementById('cities-zoom-in');
  const zout = document.getElementById('cities-zoom-out');
  if(zin && !zin._wired){ zin._wired = true; zin.addEventListener('click', () => changeZoomBy(1)); }
  if(zout && !zout._wired){ zout._wired = true; zout.addEventListener('click', () => changeZoomBy(-1)); }
  loadCitiesYmaps().then(function(ymaps3){
    if(citiesMap || !document.body.contains(mapEl)) return;
    const map = new ymaps3.YMap(mapEl, {
      location: {center: center, zoom: citiesMapZoom},
      mode: 'raster',
      theme: 'light',
      behaviors: ['drag', 'pinchZoom', 'dblClick', 'scrollZoom']
    });
    citiesMap = map;
    citiesMap._plSig = mapSig;
    try{ if(typeof map.zoom === 'number') citiesMapZoom = map.zoom; }catch(e){}
    map.addChild(new ymaps3.YMapDefaultSchemeLayer({theme: 'light'}));
    map.addChild(new ymaps3.YMapDefaultFeaturesLayer({zIndex: featuresLayerZIndex(ymaps3)}));
    pts.forEach(function(p){
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cities-map-pin' + (p.slug === state.city ? ' active' : '');
      btn.setAttribute('data-city-slug', p.slug);
      btn.title = p.name;
      const dot = document.createElement('span');
      dot.className = 'cities-map-pin__dot';
      const label = document.createElement('span');
      label.className = 'cities-map-pin__label';
      label.textContent = p.name;
      btn.appendChild(dot);
      btn.appendChild(label);
      btn.addEventListener('click', function(){
        try{ localStorage.setItem(CITY_LS_KEY, p.slug); }catch(e){}
        pickCity(p.slug);
      });
      map.addChild(new ymaps3.YMapMarker({coordinates: [p.lon, p.lat]}, btn));
    });
  }).catch(function(){
    mapEl.innerHTML = '<p class="cities-map-fallback" style="padding:16px">Карту не удалось загрузить — выбери город из списка выше.</p>';
  });
}

function wireCitiesPage(){
  if(citiesWired) return;
  citiesWired = true;
  const input = document.getElementById('cities-filter');
  if(input) input.addEventListener('input', applyCitiesFilter);
  const geo = document.getElementById('cities-geo');
  if(geo) geo.addEventListener('click', citiesGeo);
}

function rebuildPools(){
  const nowMinutes = cityMinutesNow();
  const future = state.concerts.filter(c => c.date > state.todayISO
    || (c.date === state.todayISO && (startMinutes(c.time) === null || nowMinutes === null
      || startMinutes(c.time) >= nowMinutes + TL_GRACE_MIN)));
  // топ-10 как на сайте: сначала is_paid, затем uncapped cached_rating, затем дата
  state.top10Pool = [...future].sort((a,b)=>{
    const paid = (Number(!!b.is_paid) - Number(!!a.is_paid));
    if(paid!==0) return paid;
    const r = parseFloat(b.cached_rating||0)-parseFloat(a.cached_rating||0);
    if(r!==0) return r;
    return a.date.localeCompare(b.date) || (a.time||'').localeCompare(b.time||'');
  }).slice(0, 30);
  state.upcomingPool = future.slice().sort((a,b)=> a.date.localeCompare(b.date) || (a.time||'').localeCompare(b.time||''));
  // Промокоды: яндекс-билеты от 1000 руб., по рейтингу — как подборка на сайте
  state.promoPool = future.filter(c=>{
    try{
      const v = c.ticket_vendor || c.ticket_brand || ticketVendor(c.tickets);
      return v === 'yandex' && Number(c.price) >= 1000;
    }catch(e){ return false; }
  }).sort((a,b)=> parseFloat(b.cached_rating||0)-parseFloat(a.cached_rating||0) || a.date.localeCompare(b.date));
  state.promoTotal = state.promoPool.length;
  // Слаги концертов с яндекс-промокодами — для чипов на карточках слайдеров.
  state.promoSlugSet = new Set(state.promoPool.map(c=>c.slug).filter(Boolean));
  // «Цена снизилась»: пул хранится сырым (priceDropDeals), здесь —
  // только вертикальный фильтр, как у остальных пулов.
  state.priceDropPool = (state.priceDropDeals||[]).filter(vertPass);
  state.priceDropTotal = state.priceDropPool.length;
  // «Премьеры недели»: сырые added_days=7 с бэка — вертикальный фильтр здесь.
  state.premierePool = (state.premiereRaw||[]).filter(vertPass);
  // Бесплатные: будущие концерты с price=0 — как /timeline/free/ на сайте
  state.freePool = future.filter(c=> c.price !== '' && Number(c.price) === 0)
    .sort((a,b)=> a.date.localeCompare(b.date) || (a.time||'').localeCompare(b.time||''));
  // В календаре отмечаем только будущие даты (прошлые — из пулов отмотки таймлайна)
  if (!state.datesWithEvents.size){
    state.datesWithEvents = new Set(state.concerts.filter(c=>c.date>=state.todayISO).map(c => c.date));
    state.dateCounts = {};
    for(const c of state.concerts){ if(c.date>=state.todayISO) state.dateCounts[c.date]=(state.dateCounts[c.date]||0)+1; }
  }
}

// Полный пул (500) — только для счётчика, таймлайнов и фильтров; идёт фоном после first paint
async function fillFullPool(seen){
  try{
    // past_days=2: отмотка таймлайна — прошедшие 2 дня с отзывами
    const fullRes = await cachedFetch(ck('pl2_concerts_p2_'), `${API_BASE}/api/concerts/?${cityQuery()}&limit=500&short=1&past_days=2`, 10*60*1000);
    const results = fullRes && Array.isArray(fullRes.results) ? fullRes.results : (Array.isArray(fullRes) ? fullRes : []);
    let added=false;
    for(const c of results.map(normalizeApiConcert).filter(c => c.slug && c.date && c.id && c.title)){
      if(!seen.has(c.slug)){ seen.add(c.slug); state.allConcerts.push(c); if(vertPass(c)) state.concerts.push(c); added=true; }
    }
    if(added || !state.fullLoaded) rebuildPools();
    state.fullLoaded=true;
    // счётчик «Смотреть все N» кэшируем на день — покажем мгновенно при следующем визите
    state.upcomingTotalCache=state.upcomingPool.length;
    try{ localStorage.setItem(ck('pl2_total_'), JSON.stringify({t:Date.now(), v:state.upcomingPool.length})); }catch(e){}
    try{ renderCalendarStrip(); applyFilter(); }catch(e){ console.warn('full paint failed', e); }
  }catch(e){ console.warn('full pool failed', e); }
  return true;
}

async function loadData(){
  // Фаза 1 — лёгкая (~0.3-0.8с): календарь + 12 ближайших + топ-30. Этого хватает на first paint.
  const [calRes, byDateRes, byRatingRes] = await Promise.allSettled([
    cachedFetch(ck('pl_cal_'), `${API_BASE}/api/calendar-dates/?${cityQuery()}`, 60*60*1000),
    cachedFetch(ck('pl_first_'), `${API_BASE}/api/concerts/?${cityQuery()}&limit=12&short=1`, 10*60*1000),
    cachedFetch(ck('pl2_top_'), `${API_BASE}/api/concerts/?${cityQuery()}&limit=30&order=rating&short=1`, 10*60*1000),
  ]).then(rs => rs.map(r => r.status === 'fulfilled' ? r.value : null));
  if(calRes && Array.isArray(calRes.dates)){
    state.datesWithEvents = new Set(calRes.dates);
    if(calRes.counts && typeof calRes.counts==='object') state.dateCounts = calRes.counts;
    if(calRes.today) state.todayISO = calRes.today;
  }
  // счётчик из кэша — покажем сразу, точное значение приедет с полным пулом
  try{
    const raw=localStorage.getItem(ck('pl2_total_'));
    if(raw){ const o=JSON.parse(raw); if(o && o.v) state.upcomingTotalCache=o.v; }
  }catch(e){}
  const toList = (api) => {
    const results = api && Array.isArray(api.results) ? api.results : (Array.isArray(api) ? api : []);
    return results.map(normalizeApiConcert).filter(c => c.slug && c.date && c.id && c.title);
  };
  const byDate = toList(byDateRes);
  const byRating = toList(byRatingRes);
  // объединяем без дублей: сначала по дате (для upcoming/календаря), затем топ по рейтингу
  const seen = new Set();
  const pool = [];
  for (const c of [...byDate, ...byRating]) {
    if (!seen.has(c.slug)) { seen.add(c.slug); pool.push(c); }
  }
  if (!pool.length) {
    const todayEvents = await fetchJSON(`${API_BASE}/map/events/?${cityQuery()}&date=${state.todayISO}`);
    if (todayEvents && Array.isArray(todayEvents.events)) {
      for (const c of todayEvents.events.map(normalizeApiEvent).filter(c => c.slug)) {
        if (!seen.has(c.slug)) { seen.add(c.slug); pool.push(c); }
      }
    }
  }
  state.allConcerts = pool.slice();
  state.concerts = pool.filter(vertPass);
  rebuildPools();
  // Первый paint сразу — не ждём полный пул (500), VK bridge и рекомендации
  try{ renderCalendarStrip(); applyFilter(); }catch(e){ console.warn('early paint failed', e); }
  // Фаза 2 — полный пул фоном: точный счётчик, таймлайны, фильтры по датам/поиск
  await fillFullPool(seen);
  // «Цена снизилась» — слайдер как на сайте (/api/concerts/?price_drops=1).
  // Пул сырой (priceDropDeals), vertPass-фильтр — в rebuildPools/ниже.
  try{
    const pdRes = await cachedFetch(ck('pl2_pricedrop_'), `${API_BASE}/api/concerts/?${cityQuery()}&price_drops=1&short=1&limit=30`, 10*60*1000);
    const pdRaw = Array.isArray(pdRes) ? pdRes : ((pdRes && pdRes.results) || []);
    state.priceDropDeals = pdRaw.map(normalizeApiConcert).filter(c=>c.slug && c.date);
  }catch(e){ state.priceDropDeals=[]; }
  state.priceDropPool = state.priceDropDeals.filter(vertPass);
  state.priceDropTotal = state.priceDropPool.length;
  // «Премьеры недели» — слайдер для вертикалей «Театры и шоу»/«Кино»,
  // как vertical_new на сайте (/api/concerts/?added_days=7).
  try{
    const pmRes = await cachedFetch(ck('pl2_premiere_'), `${API_BASE}/api/concerts/?${cityQuery()}&added_days=7&short=1&limit=30`, 10*60*1000);
    const pmRaw = Array.isArray(pmRes) ? pmRes : ((pmRes && pmRes.results) || []);
    state.premiereRaw = pmRaw.map(normalizeApiConcert).filter(c=>c.slug && c.date);
  }catch(e){ state.premiereRaw=[]; }
  state.premierePool = (state.premiereRaw||[]).filter(vertPass);
  // «Самые ожидаемые» — hero-слайдер как на сайте (pool=hotnew, серверный порядок).
  try{
    const heroRes = await cachedFetch(ck('pl2_hero_'), `${API_BASE}/api/concerts/?${cityQuery()}&pool=hotnew&short=1&limit=30`, 10*60*1000);
    const heroRaw = Array.isArray(heroRes) ? heroRes : ((heroRes && heroRes.results) || []);
    state.heroRaw = heroRaw.map(normalizeApiConcert).filter(c=>c.slug && c.date);
  }catch(e){ state.heroRaw=[]; }
  // «Бесплатный вход» — как вкладка «Выгодно» на сайте (?free=1).
  try{
    const freeRes = await cachedFetch(ck('pl2_free_'), `${API_BASE}/api/concerts/?${cityQuery()}&free=1&short=1&limit=30`, 10*60*1000);
    const freeRaw = Array.isArray(freeRes) ? freeRes : ((freeRes && freeRes.results) || []);
    state.freeRaw = freeRaw.map(normalizeApiConcert).filter(c=>c.slug && c.date);
  }catch(e){ state.freeRaw=[]; }
  // Промокоды Яндекс Афиши — глобальный список для чипов на карточках
  // (атрибуция у Яндекса идёт по промокоду, а не по ссылке).
  try{
    const pr = await cachedFetch('pl2_yapromos_dist_', `${API_BASE}/api/yandex-promocodes/`, 6*60*60*1000);
    state.yandexPromos = (pr && pr.promocodes) || [];
  }catch(e){ state.yandexPromos=[]; }
  try{ renderSliders(); applyFilter(); }catch(e){}
  // VK рекомендации — если пользователь привязан через allauth.
  // LaunchParams берём первыми: в них vk_user_id + sign для подписи лайков.
  try{
    let vkId=null, vkName='', vkParams=null;
    const urlParams=new URLSearchParams(window.location.search);
    vkId=urlParams.get('vk_user_id') || urlParams.get('vk_user-id') || urlParams.get('uid');
    vkName=urlParams.get('vk_name')||'';
    const vk = await whenBridge(2000);
    if(vk){
      try{
        const lp=await vk.send('VKWebAppGetLaunchParams');
        if(lp && typeof lp==='object'){
          vkParams=lp;
          if(lp.vk_user_id) vkId=String(lp.vk_user_id);
          if(!vkName && lp.vk_viewer_first_name) vkName=[lp.vk_viewer_first_name, lp.vk_viewer_last_name].filter(Boolean).join(' ');
        }
      }catch(err){}
      if(!vkId){
        try{
          const u=await vk.send('VKWebAppGetUserInfo');
          if(u && u.id){ vkId=String(u.id); vkName=[u.first_name, u.last_name].filter(Boolean).join(' '); }
        }catch(err){}
      }
    }
    if(vkId){
      state.vkUserId=vkId;
      state.vkName=vkName||'';
      state.vkParams=vkParams;
      // vk-контекст карте — сразу по launch-params, не дожидаясь рекомендаций:
      // иначе при сбое rec запрос эмоций уходит без vk_user_id и своя эмоция
      // показывается чужой (is_mine=false). Дальше объект только обогащается.
      try{
        window.PermLiveMapVk = window.PermLiveMapVk || {};
        window.PermLiveMapVk.vk_user_id = String(vkId);
        if(vkParams) window.PermLiveMapVk.vk_params = vkParams;
      }catch(e){}
      // без кэша: отрицательный результат не должен залипать.
      // vk_* + sign из launch-params обязательны: backend проверяет подпись,
      // иначе эндпоинт открыт для подмены vk_user_id.
      let recQs = cityQuery() + '&vk_user_id=' + encodeURIComponent(vkId);
      if (vkParams && typeof vkParams === 'object') {
        for (const [k, v] of Object.entries(vkParams)) {
          if (v === undefined || v === null) continue;
          recQs += '&' + encodeURIComponent(k) + '=' + encodeURIComponent(v);
        }
      }
      const rec=await fetchJSON(`${API_BASE}/api/vk/recommendations/?${recQs}`);
      state.hasAccount = !!(rec && rec.has_user);
      // для привязанных — сразу даём карте vk_user_id, чтобы backend отдал
      // корректный is_mine (не ждём bridge UserInfo — он может не ответить,
      // и тогда своя эмоция показывалась бы чужой).
      // ME в коде карты — ссылка на этот же объект, мутируем поля, не заменяем.
      if(state.hasAccount){
        try{
          if(window.PermLiveMapData && window.PermLiveMapData.mapUser){
            Object.assign(window.PermLiveMapData.mapUser, {is_auth:true, name: state.vkShortName||state.vkName||vkName||'', avatar: state.vkAvatar||''});
          }
          window.PermLiveMapVk={vk_user_id: String(vkId), vk_params: vkParams||state.vkParams||null, vk_name: state.vkShortName||state.vkName||vkName||'', vk_avatar: state.vkAvatar||''};
          // эмоции могли загрузиться раньше без vk_user_id (is_mine=false) — перечитать
        }catch(err){}
        if(vk){
          try{
            const u=await vk.send('VKWebAppGetUserInfo');
            if(u && u.id){
              const fn=(u.first_name||'').trim(), ln=(u.last_name||'').trim();
              state.vkName=[fn, ln].filter(Boolean).join(' ')||state.vkName;
              state.vkShortName= fn ? (ln ? `${fn} ${ln.charAt(0)}.` : fn) : state.vkName;
              state.vkAvatar=u.photo_100||u.photo_200||'';
              if(window.PermLiveMapData && window.PermLiveMapData.mapUser){
                Object.assign(window.PermLiveMapData.mapUser, {is_auth:true, name: state.vkShortName||state.vkName||'', avatar: state.vkAvatar||''});
              }
              const uid=String(u.id);
              if(window.PermLiveMapVk){
                window.PermLiveMapVk.vk_name=state.vkShortName||state.vkName||'';
                window.PermLiveMapVk.vk_avatar=state.vkAvatar||'';
                if(window.PermLiveMapVk.vk_user_id!==uid){
                  window.PermLiveMapVk.vk_user_id=uid;
                }
              }else{
                window.PermLiveMapVk={vk_user_id: uid, vk_params: vkParams||state.vkParams||null, vk_name: state.vkShortName||state.vkName||'', vk_avatar: state.vkAvatar||''};
              }
            }
          }catch(err){}
        }
      }
      if(rec && Array.isArray(rec.liked_ids)){
        state.likedIds={};
        for(const lid of rec.liked_ids) state.likedIds[lid]=true;
      }
      if(rec && rec.has_user && rec.has_recommendations && Array.isArray(rec.results) && rec.results.length){
        const list=rec.results.map(normalizeApiConcert).filter(c=>c.slug);
        // добавляем рекомендации в общий пул, чтобы карточки/карта их видели
        for (const c of list) {
          if (!seen.has(c.slug)) { seen.add(c.slug); state.allConcerts.push(c); if(vertPass(c)) state.concerts.push(c); }
        }
        state.forYouPool=list;
        state.hasForYou=true;
      } else {
        state.forYouPool=[]; state.hasForYou=false;
      }
    } else if(vkName){
      state.vkName=vkName;
    }
    // сердечки балунов карты — только при привязанном аккаунте
    try{ document.body.classList.toggle('vk-no-account', !state.hasAccount); }catch(e){}
    // vk_user_id уже выставлен раньше — перечитать эмоции, если карта успела
    // загрузить их без идентификатора (is_mine=false чинится одним refetch)
  }catch(e){ console.warn('vk rec failed',e); }
  // если карта уже открыта — перерисовать маркеры с новыми данными
  try{ if(state.tab==='map') refreshMapMarkers(); }catch(e){}
}

function normalizePrice(v){
  if (v === '' || v == null) return '';
  const n = Number(v);
  return isFinite(n) ? n : v;
}
function normalizeApiConcert(c){
  const slug = c.slug || extractSlug(c.url||c.link||'');
  const placeName = c.place?.name || c.place_name || '';
  const bg = c.bg_color || c.place?.bg_color || hashColor(slug||placeName||String(c.id));
  const img = c.main_image || c.image || c.images?.[0]?.url || '';
  const place = c.place||{name:placeName, coordinates:c.coordinates||cityCenterStr(), address:c.address||''};
  if(!place.slug && c.place?.slug) place.slug=c.place.slug;
  if(!place.map && c.place?.map) place.map=c.place.map;
  return {
    id:c.id, title:c.title||c.name||'Без названия', slug, date:(c.date||'').slice(0,10), time:(c.time||'19:00').slice(0,5),
    place, place_name: placeName,
    bg_color: bg, main_image: img, images: c.images||[], price: normalizePrice(c.price),
    ticket_vendor: c.ticket_vendor || '',
    cached_rating: String(c.cached_rating||c.rating||c.display_rating||'3.0'), display_rating: String(c.display_rating||c.rating||c.cached_rating||'3.0'),
    reviews_count: Number(c.reviews_count||0), reviews_avg: (c.reviews_avg==null?null:parseFloat(c.reviews_avg)),
    is_paid: !!c.is_paid, tickets:c.tickets||'', link:c.link||'',
    // поля карточек слайдеров (/api/concerts/short=1): бренд кнопки,
    // бейджи, лайки, офферы — как card_buy_chip/card_badges на сайте
    is_sold_out: !!c.is_sold_out, is_cancelled: !!c.is_cancelled,
    is_pushkin_card: !!c.is_pushkin_card,
    likes_total: Number(c.likes_total||0),
    date_added: c.date_added||null, views_total: Number(c.views_total||0),
    ticket_brand: c.ticket_brand||'', ticket_url: c.ticket_url||'', ticket_price: c.ticket_price!=null? Number(c.ticket_price): null,
    offer_brands: Array.isArray(c.offer_brands)? c.offer_brands : [],
    platform_offers: Array.isArray(c.platform_offers)? c.platform_offers : [],
    old_price: c.old_price!=null? Number(c.old_price): null,
    new_price: c.new_price!=null? Number(c.new_price): null,
    drop_rub: c.drop_rub!=null? Number(c.drop_rub): null,
    // склейка сеансов (_merge_sessions на бэке): «N сеансов в M местах»
    session_count: Number(c.session_count||0),
    session_places_count: Number(c.session_places_count||0),
    session_cross_place: !!c.session_cross_place,
    // «Другие сеансы» с детальной — только в /api/concert/<slug>/
    other_sessions: (Array.isArray(c.other_sessions)? c.other_sessions : []).map(s=>({
      slug: s.slug||'', date: (s.date||'').slice(0,10), time: (s.time||'').slice(0,5),
      place_name: s.place_name||''
    })),
    other_sessions_cross_place: !!c.other_sessions_cross_place,
    tags: c.tags||[], description:c.description||'', description_html: c.description_html||'', bands: c.bands||[], similar: (c.similar||[]).map(normalizeApiConcertLight),
    yandex_promocodes: c.yandex_promocodes||[], yandex_promo_ad_marking: c.yandex_promo_ad_marking||'',
    is_pushkin_card: !!c.is_pushkin_card, pushkin_promo_link: c.pushkin_promo_link||'', pushkin_ad_marking: c.pushkin_ad_marking||''
  };
}
function normalizeApiConcertLight(c){
  const slug = c.slug || extractSlug(c.url||c.link||'');
  const placeName = c.place?.name || c.place_name || '';
  const bg = c.bg_color || c.place?.bg_color || hashColor(slug||placeName||String(c.id));
  const img = c.main_image || c.image || '';
  return {
    id:c.id, title:c.title||c.name||'Без названия', slug, date:(c.date||'').slice(0,10), time:(c.time||'19:00').slice(0,5),
    place: c.place||{name:placeName, coordinates:cityCenterStr()}, place_name: placeName,
    bg_color: bg, main_image: img, price: normalizePrice(c.price),
    ticket_vendor: c.ticket_vendor || '',
    cached_rating: String(c.cached_rating||c.rating||c.display_rating||'3.0'), display_rating: String(c.display_rating||c.rating||c.cached_rating||'3.0'),
    is_paid: !!c.is_paid, tickets:c.tickets||'', tags: c.tags||[], description:'',
    is_sold_out: !!c.is_sold_out, is_cancelled: !!c.is_cancelled,
    is_pushkin_card: !!c.is_pushkin_card,
    likes_total: Number(c.likes_total||0),
    date_added: c.date_added||null, views_total: Number(c.views_total||0),
    ticket_brand: c.ticket_brand||'', ticket_url: c.ticket_url||'', ticket_price: c.ticket_price!=null? Number(c.ticket_price): null,
    offer_brands: Array.isArray(c.offer_brands)? c.offer_brands : [],
    session_count: Number(c.session_count||0),
    session_places_count: Number(c.session_places_count||0),
    session_cross_place: !!c.session_cross_place
  };
}
function normalizeApiEvent(e){
  const slug = e.slug || extractSlug(e.url||'');
  const placeName = e.place || e.place_name || '';
  const bg = e.bg_color || hashColor(slug||placeName||String(e.id));
  const img = e.image || e.main_image || '';
  return {
    id:e.id||Math.floor(Math.random()*1e6), title:e.title, slug, date:e.date, time:(e.time||'19:00').slice(0,5),
    place:{name:placeName, coordinates: (Array.isArray(e.coordinates) && e.coordinates.length>=2 ? `${e.coordinates[1]},${e.coordinates[0]}` : (typeof e.coordinates==='string' && e.coordinates ? e.coordinates : cityCenterStr())), address:e.address||''}, place_name:placeName,
    bg_color:bg, main_image:img, price:normalizePrice(e.price), cached_rating:String(e.rating||'4.0'), display_rating:String(e.rating||'4.0'),
    is_paid:!!e.paid, tickets:e.tickets||'', tags:e.tags||[], description:e.description||'',
    description_html: e.description_html||'',
    ticket_brand: e.ticket_brand || e.ticket_vendor || ''
  };
}

// Calendar strip — month label показывает только текущий видимый месяц (как на сайте)
function updateMonthLabel(){
  const lbl=document.getElementById('calendar-month-label');
  if(!lbl) return;
  // найти первый видимый день в ленте
  const inner=els.calendarInner;
  if(inner && inner.children.length){
    const rect=inner.getBoundingClientRect();
    for(const el of inner.children){
      const r=el.getBoundingClientRect();
      if(r.right > rect.left + 10 && r.left < rect.right){
        const iso=el.dataset.date;
        if(iso){
          const d=parseISO(iso);
          const m=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'][d.getMonth()];
          lbl.textContent=m.charAt(0).toUpperCase()+m.slice(1)+' '+d.getFullYear();
          return;
        }
      }
    }
  }
  const today=parseISO(state.todayISO);
  const m=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'][today.getMonth()];
  lbl.textContent=m.charAt(0).toUpperCase()+m.slice(1)+' '+today.getFullYear();
}
// «Стакан» наполненности календаря — зеркало calendar_tags.render_calendar:
// min→max-нормализация по sqrt (p90 ×1.5 cap), пол 20% у дней с событиями.
function calendarFillScale(){
  const vals = Object.values(state.dateCounts||{}).map(Number).filter(v=>v>0).sort((a,b)=>a-b);
  if(!vals.length) return null;
  const minCount = vals[0];
  const p90 = vals[Math.floor(vals.length*0.9)];
  const maxCount = Math.min(vals[vals.length-1], Math.max(p90*1.5, p90+15));
  const sMin = Math.sqrt(minCount);
  const sSpan = Math.max(1e-9, Math.sqrt(maxCount)-sMin);
  return {minCount, maxCount, sMin, sSpan};
}
function calendarFillPct(count, scale){
  if(!count) return 0;
  if(!scale || scale.maxCount<=scale.minCount) return 60;
  return Math.min(100, Math.max(20, 20 + Math.floor(80*(Math.sqrt(count)-scale.sMin)/scale.sSpan)));
}

function renderCalendarStrip(){
  const inner=els.calendarInner;
  inner.innerHTML='';
  updateMonthLabel();
  const fillScale = calendarFillScale();
  const today=parseISO(state.todayISO);
  const totalDays = 60;
  for(let i=0;i<totalDays;i++){
    const d=new Date(today); d.setDate(today.getDate()+i);
    const iso=toISO(d);
    const has = state.datesWithEvents.has(iso) || state.datesWithEvents.size===0;
    const cnt = Number(state.dateCounts[iso]||0);
    const inRange = isInRange(iso);
    const sel = state.selectedDate ? (state.range ? inRange : iso===state.selectedDate) : false;
    const isWeekend=plIsDayOff(d);
    const el=document.createElement('button');
    el.className='calendar-date'+(sel?' selected':'')+(isWeekend?' calendar-date--weekend':'');
    if(inRange && state.range) el.classList.add('in-range');
    if(!has) el.classList.add('calendar-date--empty');
    if(cnt>0){
      el.classList.add('cal-fill');
      el.style.setProperty('--fill', calendarFillPct(cnt, fillScale)+'%');
      el.title = `${cnt} событ.`;
    }
    el.dataset.date=iso;
    el.disabled = !has;
    el.setAttribute('aria-disabled', String(!has));
    el.innerHTML=`<span class="calendar-date__day">${d.getDate()}</span><span class="calendar-date__wd">${['пн','вт','ср','чт','пт','сб','вс'][ (d.getDay()+6)%7 ]}</span>`;
    if(has) el.addEventListener('click',()=> handleCalendarClick(iso));
    inner.appendChild(el);
  }
  updateArrowVisibility();
}

function isInRange(iso){
  if(!state.range) return false;
  return iso>=state.range.start && iso<=state.range.end;
}

function handleCalendarClick(iso){
  // clicking same selected single date -> cancel to main (per request)
  if(!state.range && iso===state.selectedDate){
    clearDateFilter();
    return;
  }
  if(state.range && iso>=state.range.start && iso<=state.range.end && state.range.start!==state.range.end){
    state.range=null;
    state.selectedDate=iso;
    state.timelineMode=null;
  } else {
    state.range=null;
    state.selectedDate=iso;
    state.timelineMode=null;
  }
  renderCalendarStrip();
  applyFilter();
  loadMapForDate(iso);
  const sel=document.querySelector(`.calendar-date[data-date="${iso}"]`);
  sel && sel.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});
}

function clearDateFilter(){
  state.range=null;
  state.selectedDate=null;
  state.timelineMode=null;
  renderCalendarStrip();
  applyFilter();
  refreshMapMarkers();
}

function updateArrowVisibility(){
  const inner=els.calendarInner;
  const left=$('#feed-calendar .calendar-arrow.left');
  const right=$('#feed-calendar .calendar-arrow.right');
  if(!left||!right) return;
  function upd(){
    left.classList.toggle('hidden', inner.scrollLeft<=4);
    right.classList.toggle('hidden', inner.scrollLeft+inner.clientWidth >= inner.scrollWidth-4);
    updateMonthLabel();
  }
  inner.addEventListener('scroll', upd);
  // также обновлять месяц при скролле
  let tick=false;
  inner.addEventListener('scroll', function(){
    if(tick) return;
    tick=true;
    requestAnimationFrame(function(){ updateMonthLabel(); tick=false; });
  }, {passive:true});
  upd();
  left.onclick=()=> inner.scrollBy({left:-240,behavior:'smooth'});
  right.onclick=()=> inner.scrollBy({left:240,behavior:'smooth'});
}

// Month modal — 2 months logic, show current month + next
let calView=null;
let rangeStart=null;
function openCalendar(){
  els.calOverlay.classList.add('pl-map-calendar-overlay--show');
  els.calModal.classList.add('pl-map-calendar-modal--open');
  els.calModal.setAttribute('aria-hidden','false');
  if(!calView){ const sel=parseISO(state.range?.start||state.selectedDate||state.todayISO); calView={y:sel.getFullYear(), m:sel.getMonth()}; }
  rangeStart=null;
  renderMonth();
}
function closeCalendar(){
  els.calOverlay.classList.remove('pl-map-calendar-overlay--show');
  els.calModal.classList.remove('pl-map-calendar-modal--open');
  els.calModal.setAttribute('aria-hidden','true');
}
function renderMonth(){
  const host=els.calModal.querySelector('.pl-map-calendar-modal__cal');
  const y=calView.y, m=calView.m;
  const today=parseISO(state.todayISO);
  const maxDate = parseISO(state.todayISO); maxDate.setDate(maxDate.getDate()+90);
  const monthsNom=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
  const atStart = y < today.getFullYear() || (y===today.getFullYear() && m<=today.getMonth());
  const atEnd = y>maxDate.getFullYear() || (y===maxDate.getFullYear() && m>=maxDate.getMonth());
  host.innerHTML='';
  const head=document.createElement('div'); head.className='pl-map-mcal__head';
  const prev=document.createElement('button'); prev.className='pl-map-mcal__nav'; prev.innerHTML='<i class="fas fa-chevron-left" style="font-size:12px"></i>';
  const next=document.createElement('button'); next.className='pl-map-mcal__nav'; next.innerHTML='<i class="fas fa-chevron-right" style="font-size:12px"></i>';
  const label=document.createElement('div'); label.className='pl-map-mcal__label'; label.textContent=`${monthsNom[m].charAt(0).toUpperCase()+monthsNom[m].slice(1)} ${y}`;
  const close=document.createElement('button'); close.className='pl-map-mcal__nav'; close.innerHTML='&times;'; close.style.fontSize='18px';
  if(atStart) prev.disabled=true; if(atEnd) next.disabled=true;
  prev.onclick=()=>{ if(atStart) return; calView={y: m===0?y-1:y, m: m===0?11:m-1}; renderMonth(); };
  next.onclick=()=>{ if(atEnd) return; calView={y: m===11?y+1:y, m: m===11?0:m+1}; renderMonth(); };
  close.onclick=closeCalendar;
  head.append(prev,label,next,close);
  const isMap = state.tab==='map';
  const hint=document.createElement('div'); hint.style.cssText='font-size:11px;color:#999;text-align:center;margin:6px 0';
  hint.textContent= isMap ? 'Выберите дату' : (rangeStart ? 'Выберите конец диапазона' : 'Клик — дата, второй клик — диапазон');
  const grid=document.createElement('div'); grid.className='pl-map-mcal__grid';
  ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].forEach((n,i)=>{ const w=document.createElement('div'); w.className='pl-map-mcal__wd'+(i>=5?' pl-map-mcal__wd--weekend':''); w.textContent=n; grid.appendChild(w); });
  const first=new Date(y,m,1); const offset=(first.getDay()+6)%7; const daysIn=new Date(y,m+1,0).getDate();
  const mcalFill = calendarFillScale();
  for(let i=0;i<offset;i++){ const e=document.createElement('div'); e.style.aspectRatio='1'; grid.appendChild(e); }
  for(let d=1;d<=daysIn;d++){
    const ds=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const has = state.datesWithEvents.has(ds);
    const cnt = Number(state.dateCounts[ds]||0);
    const past = ds < state.todayISO;
    const btn=document.createElement('button'); btn.className='pl-map-mcal__day'; if(plIsDayOff(new Date(y,m,d))) btn.classList.add('pl-map-mcal__day--weekend');
    btn.innerHTML=`<span>${d}</span>`;
    const inSelRange = state.range && ds>=state.range.start && ds<=state.range.end;
    const isStart = rangeStart===ds;
    if(inSelRange) btn.classList.add('pl-map-mcal__day--selected');
    if(isStart) btn.style.outline='2px solid #e14425';
    const isEmpty = !has && !past;
    if(past || isEmpty){ btn.classList.add('pl-map-mcal__day--muted'); btn.disabled=true; }
    else if(!state.range && ds===state.selectedDate) btn.classList.add('pl-map-mcal__day--selected');
    else if(ds===state.todayISO && !inSelRange) btn.classList.add('pl-map-mcal__day--today');
    if(cnt>0){
      btn.classList.add('cal-fill');
      btn.style.setProperty('--fill', calendarFillPct(cnt, mcalFill)+'%');
      btn.title = `${cnt} событ.`;
    }
    if(!past && has) btn.onclick=()=> handleMonthDayClick(ds);
    grid.appendChild(btn);
  }
  const filled=offset+daysIn; for(let f=filled; f<42; f++){ const e=document.createElement('div'); grid.appendChild(e); }
  const foot=document.createElement('div'); foot.style.cssText='display:flex;gap:8px;margin-top:10px';
  const btnClear=document.createElement('button'); btnClear.className='pl-btn pl-btn--secondary'; btnClear.style.flex='1'; btnClear.textContent='Сбросить';
  btnClear.onclick=()=>{ state.range=null; rangeStart=null; state.selectedDate=null; state.timelineMode=null; renderCalendarStrip(); applyFilter(); closeCalendar(); refreshMapMarkers(); };
  const btnToday=document.createElement('button'); btnToday.className='pl-btn'; btnToday.style.flex='1'; btnToday.textContent='Сегодня';
  btnToday.onclick=()=>{ state.range=null; rangeStart=null; state.selectedDate=state.todayISO; state.timelineMode=null; renderCalendarStrip(); applyFilter(); closeCalendar(); refreshMapMarkers(); };
  foot.append(btnClear,btnToday);
  host.append(head,hint,grid,foot);
}

function handleMonthDayClick(ds){
  // map: only single date, no range
  if(state.tab==='map'){
    state.range=null;
    rangeStart=null;
    state.selectedDate=ds;
    state.timelineMode=null;
    closeCalendar();
    renderCalendarStrip();
    applyFilter();
    loadMapForDate(ds);
    return;
  }
  if(!rangeStart){
    rangeStart=ds;
    renderMonth();
    return;
  }
  let start=rangeStart, end=ds;
  if(start>end) [start,end]=[end,start];
  if(start===end){
    state.range=null;
    state.selectedDate=start;
    state.timelineMode=null;
  } else {
    state.range={start,end};
    state.selectedDate=start;
    state.timelineMode='range';
  }
  rangeStart=null;
  closeCalendar();
  renderCalendarStrip();
  applyFilter();
  refreshMapMarkers();
}

// Cards
function shortMonthRu(dateObj){
  const m=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
  return m[dateObj.getMonth()];
}
function fmtShortDate(d){ // "7 сен" etc, сегодня/завтра handling for cards
  if(toISO(d)===state.todayISO) return 'Сегодня';
  const today=parseISO(state.todayISO); const tmr=new Date(today); tmr.setDate(today.getDate()+1);
  if(toISO(d)===toISO(tmr)) return 'Завтра';
  return `${d.getDate()} ${shortMonthRu(d)}`;
}
function fmtUpcomingDate(d, timeStr){
  if(toISO(d)===state.todayISO){
    return timeStr ? timeStr.slice(0,5) : 'Сегодня';
  }
  if(toISO(d)===toISO((()=>{const t=parseISO(state.todayISO); const n=new Date(t); n.setDate(n.getDate()+1); return n})())) return 'Завтра';
  return fmtShortDate(d);
}

// Пометка склеенных сеансов на карточке — как session_meta/badge на сайте:
// «· 4 сеанса» либо «· 4 сеанса в 3 местах» (фильм в разных кинотеатрах).
function sessionMetaText(c){
  const n = Number(c && c.session_count || 0);
  if(!n || n < 2) return '';
  const pc = Number(c.session_places_count || 0);
  const sess = n + ' ' + plural(n, 'сеанс', 'сеанса', 'сеансов');
  if(c.session_cross_place && pc > 1) return ' · ' + sess + ' в ' + pc + ' ' + plural(pc, 'месте', 'местах', 'местах');
  return ' · ' + sess;
}

function cardHTML(c, opts={}){
  const isTop10 = !!opts.rank;
  const isUpcoming = opts.mode==='upcoming';
  const isDateSlider = opts.mode==='date';
  const rank=opts.rank? `<div class="card-rank">${opts.rank}</div>`:'';
  const ratingVal = c.display_rating||c.cached_rating||'';
  const ratingNum = parseFloat(c.cached_rating||0);
  let ratingBadge='';
  if(ratingVal && ratingNum>=4) ratingBadge = `<div class="card-rating-badge ${ratingNum>=5?'featured':''}"><i class="fa-solid fa-star"></i> ${esc(ratingVal)}</div>`;
  // Цена внизу карточки нужна только когда нет отдельной кнопки покупки:
  // иначе одна и та же цена дублируется в крошке и на кнопке.
  let priceTag = c.price===0? 'бесплатно' : c.price? `${c.price}руб.`: '';
  let tagHtml='';
  if(!isTop10){
    if(c.tags && c.tags.length){
      const first = esc(c.tags[0].name);
      if(c.tags.length>1) tagHtml = `<span class="tag">${first} <span class="tag-count">+${c.tags.length-1}</span></span>`;
      else tagHtml = `<span class="tag">${first}</span>`;
    }
  }
  const venue = esc(c.place_name||c.place?.name||'');
  const bg = c.bg_color || hashColor(c.slug||venue||String(c.id));
  const imgUrl = c.main_image ? optimizeMiniImage(c.main_image) : '';
  const img = imgUrl? `<img class="card-img" src="${esc(imgUrl)}" alt="${esc(c.title)}" loading="lazy" decoding="async">` : `<div class="card-img-placeholder"></div>`;
  const slug = c.slug || extractSlug(c.url||'');
  const href = slug ? `#/event/${esc(slug)}/` : '#';
  const dObj = parseISO(c.date);
  let dateText='';
  if(isDateSlider){
    dateText = c.time ? c.time.slice(0,5) : fmtShortDate(dObj);
  } else if(isUpcoming){
    dateText = fmtUpcomingDate(dObj, c.time);
  } else {
    dateText = fmtShortDate(dObj);
  }
  // огонёк-лайк со счётчиком — только если у пользователя привязан аккаунт
  const likesTotal = Number(c.likes_total||0);
  const heart = state.hasAccount
    ? `<span class="card-like${state.likedIds[c.id]?' liked':''}" data-id="${c.id}" role="button" aria-label="Лайк"><i class="fa-solid fa-fire"></i>${likesTotal?`<span class="card-like-count">${likesTotal}</span>`:''}</span>`
    : '';
  // бейджи как на сайте: распродано / Пушкинская карта
  const badges = cardBadgesHTML(c);
  // чип покупки с логотипом бренда + зачёркнутая старая цена
  const buyChip = cardBuyChipHTML(c);
  if(buyChip) priceTag = '';
  // стопка логотипов всех реф-офферов (2+)
  const offerChips = cardOfferChipsHTML(c);
  const offerOffsetClass = state.hasAccount ? '' : ' concert-card--no-like';
  return `<a class="concert-card${offerOffsetClass}" href="${href}" data-slug="${esc(slug)}" data-id="${c.id}" style="--card-bg-color:${esc(bg)}">
    <div class="card-img-wrapper">${img}${rank}${ratingBadge}${badges}${heart}${offerChips}${buyChip}</div>
    <div class="card-info">
      <h3 class="card-title">${esc(c.title)}</h3>
      <div class="card-meta">${esc(dateText)} › ${venue}${sessionMetaText(c)}${priceTag? ' · '+priceTag:''}</div>
      <div class="card-footer"><div class="card-tags">${tagHtml}</div></div>
    </div>
  </a>`;
}

const CARD_BRAND_LOGO = {
  mts:'mts.webp', yandex:'yandex_afisha.svg', afisha:'afisha.svg',
  kassir:'kassir.svg', ticketland:'ticketland.svg', qtickets:'qtickets.svg',
  tbank:'tbank.svg'
};
function cardBrandLogo(brand, cls){
  const f = CARD_BRAND_LOGO[brand];
  return f ? `<img src="./assets/img/${f}" alt="" class="${cls}">` : '<i class="fa-solid fa-ticket"></i>';
}

// Бейджи карточки — зеркало blocks/card_badges.html.
function cardBadgesHTML(c){
  let out='';
  if(c.is_sold_out && !c.is_cancelled)
    out += '<div class="card-badge sold-out-badge" title="Все билеты распроданы"><i class="fa-solid fa-ticket"></i> Билеты закончились</div>';
  if(c.is_pushkin_card)
    out += '<div class="card-badge pushkin-badge" title="Можно оплатить Пушкинской картой"><i class="fa-solid fa-ticket"></i> Пушкинская карта</div>';
  return out;
}

// Чип покупки — зеркало blocks/card_buy_chip.html: брендовый логотип +
// «Купить от N руб.» + зачёркнутая старая цена (old_price с pricedrop).
function cardBuyChipHTML(c){
  if(c.is_sold_out || c.is_cancelled) return '';
  const brand = c.ticket_brand || '';
  const url = c.ticket_url || c.tickets || '';
  if(!url) return '';
  const effPrice = (c.ticket_price!=null && Number(c.ticket_price)>0) ? Number(c.ticket_price) : c.price;
  let label;
  if(c.price===0) label='Бесплатно';
  else if(effPrice) label=`Купить от ${effPrice} руб.`;
  else label='Купить билет';
  if(c.old_price && effPrice && c.old_price>effPrice)
    label = `<s class="card-buy-chip-old">${esc(String(c.old_price))} руб.</s> ${esc(String(effPrice))} руб.`;
  // Яндекс: промокоды только на деталке — чип ведёт на неё (клик по карточке),
  // как hero-chip и card-buy-chip на сайте. Остальные бренды — наружу.
  if(brand==='yandex')
    return `<span class="card-buy-chip card-buy-chip--yandex">${cardBrandLogo(brand,'card-buy-chip-logo')}${label}</span>`;
  // span, не <a>: карточка сама — <a>, вложенный якорь невалиден.
  // preventDefault гасит переход карточки в деталку, window.open — билет.
  const jsUrl = String(url).replace(/\\/g,'\\\\').replace(/'/g,"\\'");
  return `<span class="card-buy-chip card-buy-chip--${esc(brand||'default')}" role="link" tabindex="0" data-concert-id="${esc(String(c.id))}" data-ticket-source="card" onclick="event.preventDefault();event.stopPropagation();window.open('${jsUrl}','_blank','noopener')" onkeydown="if(event.key==='Enter'){event.preventDefault();event.stopPropagation();window.open('${jsUrl}','_blank','noopener')}">${cardBrandLogo(brand,'card-buy-chip-logo')}${label}</span>`;
}

// Стопка логотипов всех реф-офферов — зеркало blocks/card_offer_chips.html
// (показываем при 2+ брендах, не ссылки — клик идёт по карточке).
function cardOfferChipsHTML(c){
  const brands = Array.isArray(c.offer_brands) ? c.offer_brands : [];
  if(brands.length<2) return '';
  return `<span class="card-offer-chips" aria-hidden="true">${brands.map(b=>`<span class="card-offer-chip card-offer-chip--${esc(b)}">${cardBrandLogo(b,'')}</span>`).join('')}</span>`;
}
// Те же чипы офферов инлайн — для строк таймлайна (не absolute, как на карточке).
function tlOfferChipsHTML(c){
  const brands = Array.isArray(c.offer_brands) ? c.offer_brands : [];
  if(brands.length<2) return '';
  return `<span class="schedule-offers" title="Билеты на нескольких площадках">${brands.map(b=>`<span class="schedule-offer schedule-offer--${esc(b)}">${cardBrandLogo(b,'')}</span>`).join('')}</span>`;
}

// «Набирают популярность» — как на сайте: сортировка по просмотрам
// (views_total из короткой карточки API) внутри текущего пула.
function trendingConcerts(){
  return (state.concerts||[])
    .filter(c=>c.views_total>0)
    .sort((a,b)=>(b.views_total||0)-(a.views_total||0))
    .slice(0,80);
}

// Блок промокодов Яндекс Афиши как на главной сайта: строки кодов,
// клик копирует код и активирует CTA «Применить промокод…» (referral_link
// именно этого кода). Выбор не переживает перезагрузку (в памяти страницы).
function renderPromoCodesBlock(){
  const block = els.promoCodesBlock, list = els.promoCodesList;
  if(!block || !list) return;
  const promos = state.yandexPromos || [];
  if(!promos.length){ block.style.display='none'; return; }
  block.style.display='';
  const html = promos.map(p=>{
    const cond = 'при заказе от ' + (p.min_price||0) + ' руб.'
      + (p.new_only ? ' · только для новых пользователей' : ' · для всех пользователей');
    return '<div class="mpromo-row" data-link="'+esc(p.referral_link||'')+'" data-ad="'+esc(p.ad_marking||'')+'" onclick="this.querySelector(\'.mpromo-code\').click()">'
      + '<div class="mpromo-info"><span class="mpromo-discount">'+esc(p.discount_text||'')+'</span>'
      + '<span class="mpromo-cond">'+esc(cond)+'</span>'
      + (p.ad_marking ? '<span class="mpromo-adv">'+esc(p.ad_marking)+'</span>' : '') + '</div>'
      + '<button type="button" class="mpromo-code" data-code="'+esc(p.code||'')+'"><span class="mpromo-code-text">'+esc(p.code||'')+'</span><i class="fa-solid fa-copy"></i></button>'
      + '</div>';
  }).join('');
  if(list._plHtml===html) return;
  list._plHtml = html;
  list.innerHTML = html;
  list.querySelectorAll('.mpromo-code').forEach(btn=>{
    btn.addEventListener('click', (e)=>{ if(e && e.stopPropagation) e.stopPropagation();
      const row = btn.closest('.mpromo-row');
      const code = btn.getAttribute('data-code')||'';
      const done = ()=>{
        list.querySelectorAll('.mpromo-code').forEach(b=>{
          if(b!==btn) b.classList.remove('copied');
          const t=b.querySelector('.mpromo-code-text');
          if(t && b!==btn) t.textContent=b.getAttribute('data-code')||'';
        });
        btn.classList.add('copied');
        const label=btn.querySelector('.mpromo-code-text');
        if(label) label.textContent='Скопировано!';
        const apply=els.promoCodesApply;
        if(apply && row){
          const link=row.getAttribute('data-link')||'';
          if(link){
            apply.setAttribute('href', link);
            apply.classList.remove('mpromo-apply--off');
            apply.removeAttribute('title');
            apply.textContent='Применить промокод на Яндекс Афиша';
          }
          const adv=els.promoCodesAdv;
          if(adv){ adv.textContent=(code?'Промокод '+code+' · ':'')+(row.getAttribute('data-ad')||''); adv.hidden=false; }
        }
      };
      const fallback=()=>{
        const ta=document.createElement('textarea');
        ta.value=code; ta.style.position='fixed'; ta.style.opacity='0';
        document.body.appendChild(ta); ta.focus(); ta.select();
        try{ document.execCommand('copy'); }catch(e){}
        document.body.removeChild(ta); done();
      };
      if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, fallback);
      else fallback();
    });
  });
}

function renderSliders(){
  const hasDateFilter = !!state.range || !!state.selectedDate || state.query.trim()!=='' ;
  const showTimeline = !!state.timelineMode;
  if(hasDateFilter && !showTimeline){
    let list=[];
    let title='';
    let total=0;
    if(state.query.trim()){
      list = state.filtered || [];
      title=`Поиск «${state.query.trim()}»`;
      total=list.length;
    } else if(state.range){
      list = state.concerts.filter(c=> c.date>=state.range.start && c.date<=state.range.end);
      title=`${fmtDateShort(state.range.start)} — ${fmtDateShort(state.range.end)}`;
      total=list.length;
    } else if(state.selectedDate){
      list = state.concerts.filter(c=> c.date===state.selectedDate);
      title=fmtHeaderDate(parseISO(state.selectedDate));
      total=list.length;
    } else {
      list=[];
      title='';
      total=0;
    }
    els.sliderDate.style.display='';
    els.sliderTop10.style.display='none';
    els.sliderUpcoming.style.display='none';
    if(els.sliderForyou) els.sliderForyou.style.display='none';
    if(els.sliderPromo) els.sliderPromo.style.display='none';
    if(els.sliderPriceDrop) els.sliderPriceDrop.style.display='none';
    if(els.sliderPremiere) els.sliderPremiere.style.display='none';
    if(els.sliderHero) els.sliderHero.style.display='none';
    if(els.sliderFree) els.sliderFree.style.display='none';
    if(els.sliderTrending) els.sliderTrending.style.display='none';
    if(els.promoCodesBlock) els.promoCodesBlock.style.display='none';
    els.dateTitleText.textContent=title;
    renderSlider(els.sliderDate, els.dateRow, list, total, 'date', title);
    // «Смотреть все» для поиска не ведёт на таймлайн — полного
    // поискового списка там нет, убираем see-all карточку и бейдж.
    const isSearch = !!state.query.trim();
    if(isSearch){
      const sa = els.dateRow.querySelector('.see-all-card'); if(sa) sa.remove();
      if(els.dateBadge) els.dateBadge.style.display='none';
      if(els.dateTitleLink) els.dateTitleLink.style.display='none';
    } else {
      if(els.dateTitleLink) els.dateTitleLink.style.display='';
    }
    els.dateTitleLink.onclick=(e)=>{e.preventDefault(); openTimeline('date')};
    els.dateBadge.onclick=(e)=>{e.preventDefault(); openTimeline('date')};
    els.timelineWrap.style.display='none';
  } else if(!hasDateFilter && !showTimeline){
    // No date filter, no timeline: show top10 + upcoming + foryou if has
    els.sliderDate.style.display='none';
    els.sliderTop10.style.display='';
    els.sliderUpcoming.style.display='';
    els.timelineWrap.style.display='none';
    // «Премьеры недели» — только для вертикалей «Театры и шоу»/«Кино»,
    // как vertical_new-слайдер на сайте (театр → «Премьеры», кино → «Новинки проката»).
    if(els.sliderPremiere){
      const pv = state.mapVertical || 'music';
      const showPremiere = (pv==='show' || pv==='cinema') && state.premierePool.length>0;
      els.sliderPremiere.style.display = showPremiere ? '' : 'none';
      if(showPremiere){
        const isCin = pv==='cinema';
        const pTitle = isCin ? 'Новинки проката' : 'Премьеры недели';
        if(els.premiereTitleText) els.premiereTitleText.textContent = pTitle;
        if(els.premiereTitleIcon) els.premiereTitleIcon.className = 'fas ' + (isCin ? 'fa-film' : 'fa-theater-masks');
        renderSlider(els.sliderPremiere, els.premiereRow, state.premierePool, state.premierePool.length, 'premiere', pTitle);
        if(els.premiereTitleLink) els.premiereTitleLink.onclick=(e)=>{e.preventDefault(); openTimeline('premiere')};
        if(els.premiereBadge){
          if(state.premierePool.length>10){ els.premiereBadge.textContent=`Всего ${state.premierePool.length}`; els.premiereBadge.style.display='inline-flex'; els.premiereBadge.onclick=(e)=>{e.preventDefault(); openTimeline('premiere')}; }
          else els.premiereBadge.style.display='none';
        }
      }
    }
    // «Самые ожидаемые» — hero-слайдер как на сайте (pool=hotnew с сервера:
    // свежесть окна + популярность + затухание ожидаемости).
    if(els.sliderHero){
      const heroList = (state.heroRaw||[]).filter(vertPass);
      const showHero = heroList.length>0;
      els.sliderHero.style.display = showHero ? '' : 'none';
      if(showHero){
        renderSlider(els.sliderHero, els.heroRow, heroList, heroList.length, 'hero', 'Самые ожидаемые');
        if(els.heroTitleLink) els.heroTitleLink.onclick=(e)=>{e.preventDefault(); openTimeline('onsale')};
        if(els.heroBadge){
          if(heroList.length>10){ els.heroBadge.textContent=`Всего ${heroList.length}`; els.heroBadge.style.display='inline-flex'; els.heroBadge.onclick=(e)=>{e.preventDefault(); openTimeline('onsale')}; }
          else els.heroBadge.style.display='none';
        }
      }
    }
    const top10Total = state.top10Pool.length;
    renderSlider(els.sliderTop10, els.top10Row, state.top10Pool, top10Total, 'top10', 'Топ-10');
    // Город в заголовке слайдера для SEO и различения городов
    try {
      var c = cityBySlug(state.city);
      var cityName = (c && c.genitive) ? c.genitive : (c && c.name ? c.name : state.city);
      // Иваново не склоняется в этом случае
      var displayName = state.city === 'ivanovo' ? ((c && c.name) || 'Иваново') : cityName;
      var titleEl = document.getElementById('top10-title-text');
      if (titleEl) titleEl.textContent = 'Топ-10 событий ' + displayName;
    } catch (e) {}
    els.top10TitleLink.onclick=null;
    els.top10TitleLink.style.cursor='default';
    els.top10TitleLink.removeAttribute('href');
    if(els.top10Badge) els.top10Badge.style.display='none';
    // Блок промокодов Яндекс Афиши — после топ-10, как на главной сайта.
    renderPromoCodesBlock();
    const upcomingTotal = state.fullLoaded ? state.upcomingPool.length : (state.upcomingTotalCache || state.upcomingPool.length);
    renderSlider(els.sliderUpcoming, els.upcomingRow, state.upcomingPool, upcomingTotal, 'upcoming', 'Ближайшие');
    els.upcomingTitleLink.onclick=(e)=>{e.preventDefault(); openTimeline('upcoming')};
    els.upcomingBadge.onclick=(e)=>{e.preventDefault(); openTimeline('upcoming')};
    // foryou — третий слайдер как на сайте, только если есть рекомендации
    if(els.sliderForyou){
      const shouldShow = state.hasForYou && state.forYouPool.length>0;
      els.sliderForyou.style.display = shouldShow ? '' : 'none';
      if(shouldShow){
        renderSlider(els.sliderForyou, els.foryouRow, state.forYouPool, state.forYouPool.length, 'foryou', 'Рекомендации для вас');
        if(els.foryouTitleLink) els.foryouTitleLink.onclick=(e)=>{e.preventDefault(); openTimeline('foryou')};
        if(els.foryouBadge){
          if(state.forYouPool.length>10){ els.foryouBadge.textContent=`Всего ${state.forYouPool.length}`; els.foryouBadge.style.display='inline-flex'; els.foryouBadge.onclick=(e)=>{e.preventDefault(); openTimeline('foryou')}; }
          else els.foryouBadge.style.display='none';
        }
      }
    }
    // промокоды — ниже рекомендаций (или ближайших, если рекомендаций нет)
    if(els.sliderPromo){
      const shouldShowPromo = state.promoPool.length>0;
      els.sliderPromo.style.display = shouldShowPromo ? '' : 'none';
      if(shouldShowPromo){
        renderSlider(els.sliderPromo, els.promoRow, state.promoPool, state.promoTotal, 'promo', 'Промокоды на билеты');
        if(els.promoTitleLink) els.promoTitleLink.onclick=(e)=>{e.preventDefault(); openTimeline('promo')};
        if(els.promoBadge){
          if(state.promoTotal>10){ els.promoBadge.textContent=`Всего ${state.promoTotal}`; els.promoBadge.style.display='inline-flex'; els.promoBadge.onclick=(e)=>{e.preventDefault(); openTimeline('promo')}; }
          else els.promoBadge.style.display='none';
        }
      }
    }
    // «Цена снизилась» — ниже промокодов
    if(els.sliderPriceDrop){
      const shouldShowDrop = state.priceDropPool.length>0;
      els.sliderPriceDrop.style.display = shouldShowDrop ? '' : 'none';
      if(shouldShowDrop){
        renderSlider(els.sliderPriceDrop, els.priceDropRow, state.priceDropPool, state.priceDropTotal, 'pricedrop', 'Цена снизилась');
        if(els.priceDropTitleLink) els.priceDropTitleLink.onclick=(e)=>{e.preventDefault(); openTimeline('pricedrop')};
        if(els.priceDropBadge){
          if(state.priceDropTotal>10){ els.priceDropBadge.textContent=`Всего ${state.priceDropTotal}`; els.priceDropBadge.style.display='inline-flex'; els.priceDropBadge.onclick=(e)=>{e.preventDefault(); openTimeline('pricedrop')}; }
          else els.priceDropBadge.style.display='none';
        }
      }
    }
    // «Бесплатный вход» — вторая вкладка «Выгодно» на сайте.
    if(els.sliderFree){
      const freeList = (state.freeRaw||[]).filter(vertPass);
      state.freePool = freeList;
      const showFree = freeList.length>0;
      els.sliderFree.style.display = showFree ? '' : 'none';
      if(showFree){
        renderSlider(els.sliderFree, els.freeRow, freeList, freeList.length, 'free', 'Бесплатный вход');
        if(els.freeTitleLink) els.freeTitleLink.onclick=(e)=>{e.preventDefault(); openTimeline('free')};
        if(els.freeBadge){
          if(freeList.length>10){ els.freeBadge.textContent=`Всего ${freeList.length}`; els.freeBadge.style.display='inline-flex'; els.freeBadge.onclick=(e)=>{e.preventDefault(); openTimeline('free')}; }
          else els.freeBadge.style.display='none';
        }
      }
    }
    // «Набирают популярность» — по просмотрам, как на сайте.
    if(els.sliderTrending){
      const trendList = trendingConcerts();
      const showTrend = trendList.length>=5;
      els.sliderTrending.style.display = showTrend ? '' : 'none';
      if(showTrend){
        renderSlider(els.sliderTrending, els.trendingRow, trendList, trendList.length, 'trending', 'В тренде');
        if(els.trendingTitleLink) els.trendingTitleLink.onclick=(e)=>{e.preventDefault(); openTimeline('trending')};
        if(els.trendingBadge){
          if(trendList.length>10){ els.trendingBadge.textContent=`Всего ${trendList.length}`; els.trendingBadge.style.display='inline-flex'; els.trendingBadge.onclick=(e)=>{e.preventDefault(); openTimeline('trending')}; }
          else els.trendingBadge.style.display='none';
        }
      }
    }
  } else {
    // timeline mode: hide all sliders
    els.sliderDate.style.display='none';
    els.sliderTop10.style.display='none';
    els.sliderUpcoming.style.display='none';
    if(els.sliderForyou) els.sliderForyou.style.display='none';
    if(els.sliderPromo) els.sliderPromo.style.display='none';
    if(els.sliderPriceDrop) els.sliderPriceDrop.style.display='none';
    if(els.sliderPremiere) els.sliderPremiere.style.display='none';
    if(els.sliderHero) els.sliderHero.style.display='none';
    if(els.sliderFree) els.sliderFree.style.display='none';
    if(els.sliderTrending) els.sliderTrending.style.display='none';
    if(els.promoCodesBlock) els.promoCodesBlock.style.display='none';
    els.timelineWrap.style.display='';
  }
}

function renderSlider(slider, row, list, total, type, title){
  const isTop10 = type==='top10';
  const hasMore = !isTop10 && total>10;
  const visible = list.slice(0,10);
  const html = visible.map((c,i)=> cardHTML(c, isTop10?{rank:i+1,mode:type}:{mode:type})).join('') || '<p style="padding:12px;color:#999">Нет событий</p>';
  // renderSliders дёргается на каждое обновление данных — без этого
  // сравнения innerHTML пересоздавал все <img> и карточки «стробили».
  if(row._plHtml===html) return;
  row._plHtml = html;
  row.innerHTML = html;
  row.querySelectorAll('img.card-img').forEach(img=>{
    img.addEventListener('error', ()=>{
      // Не оставляем браузерный значок битой картинки: карточка сохраняет фон-заглушку.
      img.removeAttribute('src');
      img.style.display='none';
    }, {once:true});
  });
  // первые карточки — без lazy: мобильный ~2, десктоп ~5 (быстрый first paint)
  try{
    const eagerN = window.innerWidth>=768 ? 5 : 2;
    row.querySelectorAll('img.card-img').forEach((img,i)=>{
      if(i<eagerN){ img.loading='eager'; img.setAttribute('fetchpriority','high'); }
    });
  }catch(e){}
  const badge = slider.querySelector('.section-count-badge');
  if(badge){
    if(isTop10){
      badge.style.display='none';
    } else if(hasMore){
      badge.textContent=`Всего ${total}`;
      badge.style.display='inline-flex';
      badge.style.cursor='pointer';
    } else badge.style.display='none';
  }
  const oldSee = row.querySelector('.see-all-card');
  if(oldSee) oldSee.remove();
  if(hasMore){
    const more=document.createElement('a');
    more.className='concert-card see-all-card';
    more.style.background='linear-gradient(135deg,#e14425,#ff6b35)';
    more.href='#';
    more.innerHTML=`<div class="see-all-wrapper"><div class="see-all-content"><div class="see-all-icon"><i class="fa-solid fa-arrow-right"></i></div><div class="see-all-text">Смотреть все ${total}</div><div class="see-all-count">${total} концертов</div></div></div>`;
    more.addEventListener('click',e=>{e.preventDefault(); openTimeline(({hero:'onsale'})[type]||type)});
    row.appendChild(more);
  }
  bindSliderArrows(slider);
}

function bindSliderArrows(slider){
  const row=slider.querySelector('.horizontal-slider-row');
  const left=slider.querySelector('.horizontal-slider-arrow.left');
  const right=slider.querySelector('.horizontal-slider-arrow.right');
  if(!row||!left||!right) return;
  // avoid duplicate listeners
let _updQueued=false;
  function upd(){
    if(_updQueued) return;
    _updQueued=true;
    requestAnimationFrame(()=>{
      _updQueued=false;
      left.classList.toggle('hidden', row.scrollLeft<=4);
      right.classList.toggle('hidden', row.scrollLeft+row.clientWidth >= row.scrollWidth-4);
    });
  }
  row.onscroll=upd; upd();
  left.onclick=()=> row.scrollBy({left:-260,behavior:'smooth'});
  right.onclick=()=> row.scrollBy({left:260,behavior:'smooth'});
}

// Скелетоны до загрузки данных — видно, что контент едет (shimmer)
function skeletonHTML(){
  return `<div class="concert-card card-skeleton" aria-hidden="true">
    <div class="card-img-wrapper"></div>
    <div class="card-info">
      <div class="card-skeleton__line" style="width:85%"></div>
      <div class="card-skeleton__line" style="width:60%"></div>
      <div class="card-skeleton__line" style="width:40%"></div>
    </div>
  </div>`;
}
function renderSliderSkeletons(){
  try{
    const n = window.innerWidth>=768 ? 6 : 3;
    const html = new Array(n).fill(skeletonHTML()).join('');
    if(els.top10Row) els.top10Row.innerHTML = html;
    if(els.upcomingRow) els.upcomingRow.innerHTML = html;
  }catch(e){}
}

// Timeline — only when timelineMode active
function renderTimeline(){
  const list = state.filtered;
  const oldSpacer = document.getElementById('tl-scroll-spacer');
  if (oldSpacer) oldSpacer.remove();
  els.timeline.innerHTML='';
  if(!list.length){
    els.timelineEmpty.classList.remove('hidden');
    const emptyText = document.getElementById('timeline-empty-text');
    if(emptyText){
      emptyText.innerHTML = state.timelineMode==='search'
        ? '<i class="fas fa-search"></i> По данному поисковому запросу концертов не найдено'
        : '<i class="fas fa-calendar-xmark"></i> На эту дату концертов нет';
    }
    const btnPropose = document.getElementById('btn-propose');
    if(btnPropose) btnPropose.style.display = state.timelineMode==='search' ? '' : 'none';
    return;
  }
  els.timelineEmpty.classList.add('hidden');
  const groups={};
  list.forEach(c=>{ (groups[c.date]||(groups[c.date]=[])).push(c); });
  // Отмотка: прошедшие 2 дня (приезжают с past_days=2 после fillFullPool) —
  // группами перед текущими; поиск и подборки (top10/foryou/promo) не размываем.
  // Конкретная будущая дата/диапазон — без «вчера/позавчера».
  const showPast = state.timelineMode==='upcoming'
    || state.timelineMode==='weekend'
    || (state.timelineMode==='date' && state.selectedDate===state.todayISO);
  // «Бесплатно» — только будущие, как /timeline/free/ на сайте
  if (showPast){
    const pastStart=(()=>{ const d=parseISO(state.todayISO); d.setDate(d.getDate()-2); return toISO(d); })();
    const seen = new Set(list.map(c=>c.id));
    state.concerts.forEach(c=>{
      if (c.date>=pastStart && c.date<state.todayISO && !seen.has(c.id)){
        (groups[c.date]||(groups[c.date]=[])).push(c);
        seen.add(c.id);
      }
    });
  }
  const dates=Object.keys(groups).sort();
  // Рекомендации красим bg_color, как строки таймлайна на сайте
  const recoKeys = new Set();
  (state.forYouPool||[]).forEach(x=>{
    if(x.id!=null) recoKeys.add('id:'+String(x.id));
    if(x.slug) recoKeys.add('slug:'+x.slug);
  });
  // header with back
  const header=document.createElement('div');
  header.style.cssText='display:flex;align-items:center;gap:8px;margin:12px 0';
  header.innerHTML=`<button id="timeline-back" class="pl-btn pl-btn--secondary" style="padding:6px 10px"><i class="fa-solid fa-arrow-left"></i> Назад</button><span style="font-weight:700">${esc(getTimelineTitle())}</span>`;
  els.timeline.appendChild(header);
  $('#timeline-back').onclick=()=>{
    state.timelineMode=null;
    applyFilter();
  };
  // Пилюли-переключатели «как на сайте»
  const pills=document.createElement('div'); pills.className='tl-pills';
  const today=state.todayISO;
    // Пилюли — как на сайте (_timeline_pills.html): Вся афиша, Горячие,
  // Бесплатно, Цена снизилась, Для вас, Выходные. «Сейчас» на сайте убрана:
  // таймлайн сам скроллится к первому предстоящему.
  const pdef=[
    {key:'all', mode:'upcoming', cls:'tl-pill--all', icon:'fa-solid fa-list-ul', label:'Вся афиша', act: state.timelineMode==='upcoming',
      onClick(){ openTimeline('upcoming'); } },
    {key:'fresh', mode:'onsale', cls:'tl-pill--fresh', icon:'fa-solid fa-fire', label:'Горячие', act: state.timelineMode==='onsale',
      onClick(){ openTimeline('onsale'); } },
    {key:'free', mode:'free', cls:'tl-pill--free', icon:'fa-solid fa-gift', label:'Бесплатно', act: state.timelineMode==='free',
      onClick(){ openTimeline('free'); } },
    {key:'pricedrop', mode:'pricedrop', cls:'tl-pill--pricedrop', icon:'fa-solid fa-arrow-trend-down', label:'Цена снизилась', act: state.timelineMode==='pricedrop',
      onClick(){ openTimeline('pricedrop'); } },
    {key:'foryou', mode:'foryou', cls:'tl-pill--foryou', icon:'fa-solid fa-wand-magic-sparkles', label:'Для вас', act: state.timelineMode==='foryou',
      onClick(){ openTimeline('foryou'); } },
    {key:'weekend', mode:'weekend', cls:'tl-pill--weekend', icon:'fa-solid fa-calendar-week', label:'Выходные', act: state.timelineMode==='weekend',
      onClick(){ state.range=null; openTimeline('weekend'); } },
  ];
  if(state.timelineMode!=='search'){
    pdef.forEach(p=>{
      const b=document.createElement('button'); b.type='button'; b.className='tl-pill '+p.cls+(p.act?' is-active':'');
      b.innerHTML=`<i class="${p.icon}" aria-hidden="true"></i><span>${esc(p.label)}</span>`;
      b.onclick=p.onClick; pills.appendChild(b);
    });
    els.timeline.appendChild(pills);
  }
  dates.forEach(date=>{
    const d=parseISO(date);
    const dayEl=document.createElement('div'); dayEl.className='schedule-day';
    dayEl.setAttribute('data-date', date);
    const isPastDay = date < state.todayISO;
    const title=document.createElement('div'); title.className='schedule-day-title'+(isPastDay?' schedule-day-title--past':'');
    const isToday=date===state.todayISO;
    // без счетчика около даты (per request)
    title.innerHTML=`<i class="fa-solid fa-calendar"></i> ${isToday? 'Сегодня': (relDayLabel(date) || fmtHeaderDate(d))}`;
    dayEl.appendChild(title);
    const events=document.createElement('div'); events.className='schedule-day-events';
    groups[date].sort((a,b)=>{
      const ta=startMinutes(a.time), tb=startMinutes(b.time);
      if(ta===null && tb===null) return 0;
      if(ta===null) return 1;
      if(tb===null) return -1;
      return ta-tb;
    });
    groups[date].forEach(c=>{
      const slug=c.slug||extractSlug(c.url||'');
      const row=document.createElement('div'); row.className='schedule-event'+(isPastDay?' is-past':'');
      if (c.bg_color && (recoKeys.has('id:'+String(c.id)) || recoKeys.has('slug:'+slug))) row.style.backgroundColor = c.bg_color;
      const startMin = startMinutes(c.time);
      if (date===state.todayISO && startMin !== null && cityMinutesNow() >= startMin + TL_GRACE_MIN) row.classList.add('started');
      if (c.time) row.dataset.time = c.time;
      // чип отзывов прошедшего концерта — клик ведёт в шит события (архив на сайте)
      const chipHtml = (isPastDay && c.reviews_count>0)
        ? `<span class="rating-badge chip-reviews"><i class="fa-solid fa-star"></i> ${c.reviews_avg!=null? (Math.round(c.reviews_avg*10)/10).toFixed(1):'–'} · ${c.reviews_count} ${pluralReviewsRu(c.reviews_count)}</span>`
        : '';
      row.innerHTML=`<span class="schedule-time">${esc(c.time||'')}</span>
        <a class="schedule-title" href="#/event/${esc(slug)}/" data-slug="${esc(slug)}">${esc(c.title)} ${chipHtml} ${parseFloat(c.cached_rating)>=4 && !isPastDay? `<span style="background:#ffc107;border-radius:999px;padding:2px 6px;font-size:10px"><i class="fa-solid fa-star"></i> ${esc(c.display_rating)}</span>`:''}</a>
        <span class="schedule-details">${esc(c.place_name||c.place?.name||'')} ${c.tags?.length? '› '+esc(c.tags[0].name):''} ${c.price===0?'› бесплатно': c.price? `› ${c.price}руб.`:''}${sessionMetaText(c)}${tlOfferChipsHTML(c)}</span>`;
      events.appendChild(row);
    });
    dayEl.appendChild(events);
    els.timeline.appendChild(dayEl);
  });
  ensureTimelineTicker();
  syncTimelineStickyOffsets();
  requestAnimationFrame(()=>{
    updateTimelineNow();
    syncTimelineStickyOffsets();
    if (state._tlScrollPending){ state._tlScrollPending=false; scrollTimelineToNow(); }
  });
  setTimeout(syncTimelineStickyOffsets, 300);
}

function getTimelineTitle(){
  if(state.timelineMode==='top10'){
    try {
      var c = cityBySlug(state.city);
      var cityName = (c && c.genitive) ? c.genitive : (c && c.name ? c.name : state.city);
      var displayName = state.city === 'ivanovo' ? ((c && c.name) || 'Иваново') : cityName;
      return 'Топ-10 событий ' + displayName;
    } catch (e) {}
    return 'Топ-10';
  }
  if(state.timelineMode==='foryou') return 'Рекомендации для вас';
  if(state.timelineMode==='promo') return 'Промокоды на билеты';
  if(state.timelineMode==='pricedrop') return 'Цена снизилась';
  if(state.timelineMode==='premiere') return state.mapVertical==='cinema' ? 'Новинки проката' : 'Премьеры недели';
  if(state.timelineMode==='onsale') return 'Горячие новинки';
  if(state.timelineMode==='trending') return 'Набирают популярность';
  if(state.timelineMode==='free') return 'Бесплатные концерты';
  if(state.timelineMode==='weekend') return 'Концерты на выходные';
  if(state.timelineMode==='upcoming') return 'Ближайшие события';
  if(state.timelineMode==='date') return fmtHeaderDate(parseISO(state.selectedDate));
  if(state.timelineMode==='range') return `${fmtDateShort(state.range.start)} — ${fmtDateShort(state.range.end)}`;
  if(state.timelineMode==='search') return `Поиск «${state.query}»`;
  return '';
}

function applyFilter(){
  const q=state.query.trim().toLowerCase();
  document.body.classList.toggle('pl-searching', !!q);
  let list=[];
  if(q){
    const _norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е');
    const _toks=_norm(state.query).split(/\s+/).filter(Boolean);
    const _seen=new Set(); list=[];
    const _push=(c)=>{
      if(!c || !c.slug || _seen.has(c.slug)) return;
      const _hay=_norm(c.title+' '+(c.place_name||'')+' '+((c.tags||[]).map(t=>t.name).join(' '))+' '+((c.bands||[]).map(b=>(b&&b.name)||'').join(' ')));
      if(_toks.every(t=>_hay.includes(t))){ _seen.add(c.slug); list.push(c); }
    };
    (state.searchResults||[]).forEach(_push);
    (state.concerts||[]).forEach(c=>{ if(vertPass(c)) _push(c); });
    // Поиск + дата/диапазон одновременно: выдача сужается по выбранной дате.
    if(state.range) list=list.filter(c=>c.date>=state.range.start && c.date<=state.range.end);
    else if(state.selectedDate) list=list.filter(c=>c.date===state.selectedDate);
    // Поиск живёт на главной в слайдере дат (как фильтр по дате),
    // а не уводит в таймлайн (режим 'search' в TG не трогаем).
    if(state.timelineMode!=='search') state.timelineMode=null;
  } else if(state.timelineMode==='top10'){
    list = [...state.top10Pool].slice(0,80);
  } else if(state.timelineMode==='foryou'){
    list = [...state.forYouPool].slice(0,80);
  } else if(state.timelineMode==='promo'){
    list = [...state.promoPool].slice(0,80);
  } else if(state.timelineMode==='pricedrop'){
    list = [...state.priceDropPool].slice(0,80);
  } else if(state.timelineMode==='premiere'){
    list = [...state.premierePool].slice(0,80);
  } else if(state.timelineMode==='onsale'){
    list = (state.heroRaw||[]).filter(vertPass).slice(0,80);
  } else if(state.timelineMode==='trending'){
    list = trendingConcerts();
  } else if(state.timelineMode==='free'){
    list = (state.freePool||[]).slice();
  } else if(state.timelineMode==='upcoming'){
    list = [...state.upcomingPool].slice(0,400);
  } else if(state.timelineMode==='date'){
    list = state.concerts.filter(c=> c.date===state.selectedDate);
  } else if(state.timelineMode==='weekend'){
    if(!state.range) state.range = weekendRangeForToday();
    list = state.concerts.filter(c=> c.date>=state.range.start && c.date<=state.range.end);
  } else if(state.timelineMode==='range'){
    list = state.concerts.filter(c=> c.date>=state.range.start && c.date<=state.range.end);
  } else if(state.range){
    list = state.concerts.filter(c=> c.date>=state.range.start && c.date<=state.range.end);
  } else if(state.selectedDate){
    list = state.concerts.filter(c=> c.date===state.selectedDate);
  } else {
    list = [];
  }
  state.filtered=list;
  const calWrap = document.getElementById('feed-calendar-wrap');
  if(state.timelineMode){
    renderTimeline();
    els.timelineWrap.style.display='';
    if(calWrap) calWrap.style.display='none';
  } else {
    // no timeline: hide timeline, show calendar
    els.timelineWrap.style.display='none';
    if(calWrap) calWrap.style.display='';
    // don't render timeline when hidden to avoid empty group logic
  }
  renderSliders();
  try{ updateSectionsUI(); }catch(e){}
  try{ syncAfishaUI(); }catch(e){}
  try{ syncTabbarTimeline(); }catch(e){}
}

function openTimeline(type){
  state.timelineMode = type;
  // Якорь на «сейчас»: после рендера скроллим к первой будущей строке «Сегодня»;
  // вверх от якоря — начавшиеся и прошедшие 2 дня, вниз — будущие
  state._tlScrollPending = true;
  applyFilter();
  history.pushState({timeline:type},'',`#timeline-${type}`);
}

// Sheet
function pingMiniView(concertId){
  // Просмотр для кабинета оплаченных: явный concert_id (URL мини-аппа всегда
  // один — https://vk.ru/app..., по нему концерт не отличить). Fire-and-forget.
  try{
    concertId = Number(concertId);
    if(!concertId) return;
    const payload={concert_id: concertId};
    if(state.vkUserId) payload.vk_user_id=state.vkUserId;
    if(state.vkParams) payload.vk_params=state.vkParams;
    fetch(API_BASE+'/api/vk/view/', {
      method:'POST',
      headers:{'Content-Type':'application/json', 'X-Requested-With':'XMLHttpRequest'},
      body: JSON.stringify(payload)
    }).catch(()=>{});
  }catch(e){}
}
function openSheet(c){
  const slug=c.slug||extractSlug(c.url||'');
  const sheetLikes = Number(c.likes_total||0);
  const sheetHeart = state.hasAccount
    ? `<button class="card-like sheet-like${state.likedIds[c.id]?' liked':''}" data-id="${c.id}" aria-label="Лайк" style="position:static;flex:none"><i class="fa-solid fa-fire" style="font-size:18px"></i>${sheetLikes?`<span class="card-like-count">${sheetLikes}</span>`:''}</button>`
    : '';
  els.sheetContent.innerHTML=`
    ${c.main_image? `<img class="sheet__img" src="${esc(c.main_image)}" alt="">`:''}
    <div style="display:flex;gap:10px;align-items:flex-start;margin-top:12px">
      <h3 class="sheet__title" style="flex:1;margin:0">${esc(c.title)}</h3>
      ${sheetHeart}
    </div>
    <div class="sheet__meta"><i class="fas fa-calendar"></i> ${esc(fmtDay(parseISO(c.date)))} в ${esc(c.time||'')} · <i class="fas fa-location-dot"></i> ${esc(c.place_name||c.place?.name||'')} ${c.place?.address? '· '+esc(c.place.address):''}${sessionMetaText(c)}</div>
    ${c.tags?.length? `<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${c.tags.map(t=> `<span class="tag" style="background:#f0f0f0">${esc(t.name)}</span>`).join('')}</div>`:''}
    <p class="sheet__desc">${esc(c.description||'Подробности на permlive.ru')}</p>
    <div style="display:flex;gap:8px;margin-top:6px;color:#a97c00;font-weight:600">${c.price===0? 'Вход свободный' : c.price? `от ${c.price}руб.` : ''} ${c.is_paid? '· <span style="color:#e14425">★ Топ</span>':''} <span id="sheet-rating" style="color:#222"><i class="fa-solid fa-star" style="color:#ffc107"></i> ${esc(c.display_rating||c.cached_rating||'')}</span></div>
    <div class="sheet__actions">
      <a class="pl-btn" href="${esc(siteEventUrl(slug))}" target="_blank" rel="noopener"><i class="fas fa-external-link"></i> Открыть на сайте</a>
      <button class="pl-btn pl-btn--secondary" id="sheet-map-btn"><i class="fas fa-map"></i> Показать на карте</button>
    </div>`;
  els.sheet.classList.add('sheet--open');
  els.sheetOverlay.classList.add('sheet-overlay--show');
  pingMiniView(c.id);
  $('#sheet-map-btn').onclick=()=>{
    closeSheet();
    switchTab('map');
    if(c.place?.coordinates){ const [lat,lng]=c.place.coordinates.split(',').map(Number); if(state.map && isFinite(lat) && isFinite(lng)) try{ state.map.setCenter([lat,lng],14); }catch(e){ state.map.setView([lat,lng],14); } }
    toast('Событие на карте');
  };
}
function closeSheet(){ els.sheet.classList.remove('sheet--open'); els.sheetOverlay.classList.remove('sheet-overlay--show'); }

// ---------- Detail page ----------
// Порт темплейттегов enhanced_urlize + vk_urlize (extras.py) для описаний:
// http(s)-ссылки, голые домены, почта (mailto) и вся VK-разметка [id123|Имя],
// [club123|...], [https://vk.com/...|...], [wall-123_456|...],
// [https://site.ru/...|...]. vk.com и vk.ru — одно и то же, нормализуем
// к https://vk.com/. VK-разметку обрабатываем первой, пока сырая.
function linkify(s){
  // Как normalize_vk_text на сервере: схлопываем CRLF, иначе в HTML остаются stray \r.
  s = decodeEntities(s).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  let t = esc(s);
  // vk_urlize
  t = t.replace(/\[<a[^>]*href="https?:\/\/vk\.(?:com|ru)\/(event|club|id|public)(\d+)[^"]*"[^>]*>https?:\/\/vk\.[^|]+\|([^<]+)<\/a>\s*([^\]]*)\]/g,
    function(m, type, id, t1, t2){ return `<a href="https://vk.com/${type}${id}" target="_blank" rel="noopener">${(t1+' '+t2).trim()}</a>`; });
  t = t.replace(/\[<a[^>]*href="https?:\/\/vk\.(?:com|ru)\/([a-zA-Z0-9_.]+)[^"]*"[^>]*>https?:\/\/vk\.[^|]+\|([^<]+)<\/a>\s*([^\]]*)\]/g,
    function(m, user, t1, t2){ return `<a href="https://vk.com/${user}" target="_blank" rel="noopener">${(t1+' '+t2).trim()}</a>`; });
  t = t.replace(/\[https?:\/\/vk\.me\/([^|\]]+)\|(.+?)\]/g, '<a href="https://vk.me/$1" target="_blank" rel="noopener">$2</a>');
  t = t.replace(/\[vk\.me\/([^|\]]+)\|(.+?)\]/g, '<a href="https://vk.me/$1" target="_blank" rel="noopener">$2</a>');
  t = t.replace(/\[https?:\/\/vk\.(?:com|ru)\/(event|club|id|public)(\d+)\|(.+?)\]/g, '<a href="https://vk.com/$1$2" target="_blank" rel="noopener">$3</a>');
  t = t.replace(/\[https?:\/\/vk\.(?:com|ru)\/([a-zA-Z0-9_.]+)\|(.+?)\]/g, '<a href="https://vk.com/$1" target="_blank" rel="noopener">$2</a>');
  t = t.replace(/\[https?:\/\/vk\.(?:com|ru)\/(wall-?\d+_\d+)\|(.+?)\]/g, '<a href="https://vk.com/$1" target="_blank" rel="noopener">$2</a>');
  t = t.replace(/\[https?:\/\/vk\.(?:com|ru)\/([^|\]]+)\|(.+?)\]/g, '<a href="https://vk.com/$1" target="_blank" rel="noopener">$2</a>');
  t = t.replace(/\[(event|club|id|public)(\d+?)\|(.+?)\]/g, '<a href="https://vk.com/$1$2" target="_blank" rel="noopener">$3</a>');
  // Свободная ссылка на любой адрес: [https://site.ru/asadsasd|название].
  // После всех vk-паттернов, иначе ссылка на ВК уехала бы в общий разбор.
  // Схема в href ограничена http/https/mailto/www — иначе проскочило бы
  // [javascript:alert(1)|клик].
  t = t.replace(/\[\s*((?:https?:\/\/|mailto:|www\.)[^|\]\s<>"'`]+)\s*\|\s*([^|\]\[]+?)\s*\]/g,
    function(m, target, label){
      if (/^www\./i.test(target)) target = 'https://' + target;
      return `<a href="${target}" target="_blank" rel="noopener">${label}</a>`;
    });
  // То же без протокола: [site.ru/asadsasd|название]. Перед catch-all ниже,
  // иначе он собрал бы vk.com/site.ru.
  t = t.replace(/\[\s*((?:www\.)?[a-zA-Z0-9][-a-zA-Z0-9]*(?:\.[a-zA-Z0-9][-a-zA-Z0-9]*)*\.[a-zA-Z]{2,}(?:\/[^|\]\s<>"'`]*)?)\s*\|\s*([^|\]\[]+?)\s*\]/g,
    function(m, target, label){
      if (!/^https?:\/\//i.test(target)) target = 'https://' + target;
      return `<a href="${target}" target="_blank" rel="noopener">${label}</a>`;
    });
  t = t.replace(/\[([a-zA-Z0-9_.]+)\|(.+?)\]/g, '<a href="https://vk.com/$1" target="_blank" rel="noopener">$2</a>');
  // enhanced_urlize: готовые <a> прячем в плейсхолдеры, как на сайте
  const held = [];
  t = t.replace(/<a\s[^>]*>.*?<\/a>/gi, function(m){ held.push(m); return `\u0000${held.length-1}\u0000`; });
  // http(s)-ссылки, текст ссылки без протокола
  t = t.replace(/https?:\/\/[^\s<>"|\[\]]+/g, function(url){
    return `<a href="${url}" target="_blank" rel="noopener">${url.replace(/^https?:\/\//, '')}</a>`;
  });
  // только что созданные <a> тоже прячем перед поиском голых доменов
  t = t.replace(/<a\s[^>]*>.*?<\/a>/gi, function(m){ held.push(m); return `\u0000${held.length-1}\u0000`; });
  // Почта в mailto: — до голых доменов, иначе в sales@rhymesmusic.ru домен
  // стал бы ссылкой, а «sales@» остался бы чёрным.
  // Перед адресом запрещены символы локальной части и слэш, иначе из
  // «site.ru/mail@x.ru» получился бы обрывок «ail@x.ru». Это группа-префикс,
  // а не lookbehind: lookbehind в регулярках есть не во всех WebView.
  t = t.replace(/(^|[^a-zA-Z0-9._%+\-/])((?:mailto:)?[a-zA-Z0-9._%+-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,})/gi,
    function(m, pre, address){
      const shown = address.replace(/^mailto:/i, '');
      held.push(`<a href="mailto:${shown}" target="_blank" rel="noopener">${shown}</a>`);
      return pre + `\u0000${held.length-1}\u0000`;
    });
  // голые домены (не глотаем | и ] из VK-разметки)
  t = t.replace(/\b[a-zA-Z0-9][-a-zA-Z0-9]*(?:\.[a-zA-Z0-9][-a-zA-Z0-9]*)*\.[a-zA-Z]{2,}(?:\/[^\s<>"'|\[\]]*)?/g, '<a href="https://$&" target="_blank" rel="noopener">$&</a>');
  t = t.replace(/\u0000(\d+)\u0000/g, function(m, i){ return held[+i]; });
  return t.replace(/\n/g, '<br>');
}
function detailFromCache(slug){
  return state.concerts.find(c=>c.slug===slug) || state.detailCache[slug] || null;
}
async function fetchDetail(slug){
  if(state.detailCache[slug] && state.detailCache[slug]._full) return state.detailCache[slug];
  let url = `${API_BASE}/api/concert/${encodeURIComponent(slug)}/?${cityQuery()}`;
  if(state.vkUserId) url += `&vk_user_id=${encodeURIComponent(state.vkUserId)}`;
  const j = await fetchJSON(url);
  if(j && j.slug){
    const c = normalizeApiConcert(j);
    // «Где купить билет»: свежие офферы с /api/concert/<slug>/offers/
    // (та же platform_ticket_offers, что плашка на сайте). Фоном —
    // не блокируем рендер деталки, блок появится при следующем рендере.
    fetchJSON(`${API_BASE}/api/concert/${encodeURIComponent(slug)}/offers/?${cityQuery()}`)
      .then(function(oj){
        if(oj && Array.isArray(oj.offers)){
          c.platform_offers = oj.offers;
          c.price_checked_at = oj.price_checked_at || '';
          if(oj.is_sold_out!==undefined) c.is_sold_out = !!oj.is_sold_out;
          if(oj.is_cancelled!==undefined) c.is_cancelled = !!oj.is_cancelled;
          if(state.detailCache[slug]===c && state.detailSlug===slug) renderDetail(c, true);
        }
      }).catch(function(){});
    c._full = true;
    if(j.is_liked) state.likedIds[c.id]=true;
    state.detailCache[slug]=c;
    // обновить и общий пул, чтобы карточки знали описание
    const i = state.concerts.findIndex(x=>x.slug===slug);
    if(i>=0) state.concerts[i]={...state.concerts[i], ...c};
    else { state.allConcerts.push(c); if(vertPass(c)) state.concerts.push(c); }
    return c;
  }
  return null;
}
async function openDetail(slug, push=true){
  slug = (slug||'').replace(/\/+$/,'');
  if(!slug) return;
  // запомнить откуда пришли, чтобы «Назад» возвращал
  if(!state.detailSlug){
    state.prevView = state.tab;
    try{ state.prevScroll = window.scrollY; }catch(e){ state.prevScroll=0; }
  }
  state.detailSlug = slug;
  state.tab = 'detail';
  els.viewFeed.classList.remove('view--active');
  els.viewMap.classList.remove('view--active');
  if(els.viewAdd) els.viewAdd.classList.remove('view--active');
  if(els.viewCities) els.viewCities.classList.remove('view--active');
  els.viewDetail.classList.add('view--active');
  $$('.pl-header-link').forEach(a=>a.classList.remove('active'));
  $$('.pl-tabbar__btn').forEach(b=>{ b.classList.remove('pl-tabbar__btn--active'); b.setAttribute('aria-selected','false'); });
  window.scrollTo({top:0});
  // скелетон
  const cached = detailFromCache(slug);
  renderDetail(cached, false);
  if(push){
    try{ history.pushState({detail:slug}, '', `#/event/${slug}/`); }catch(e){ location.hash=`#/event/${slug}/`; }
  }
  try{ bridge && bridge.send('VKWebAppSetViewSettings',{status_bar_style:'light', action_bar_color:'#ffffff'}); }catch(e){}
  const full = await fetchDetail(slug);
  if(state.detailSlug!==slug) return; // ушли дальше
  if(full) renderDetail(full, true);
  else if(!cached) els.detailContent.innerHTML = `<button class="detail__back" id="detail-back"><i class="fa-solid fa-arrow-left"></i> Назад</button><div class="detail__skeleton">Не удалось загрузить концерт.<br><a href="${esc(siteEventUrl(slug))}" target="_blank" rel="noopener">Открыть на сайте</a></div>`;
  pingMiniView((full && full.id) || (cached && cached.id));
  wireDetailBack();
}
function closeDetail(push=true){
  state.detailSlug = null;
  els.viewDetail.classList.remove('view--active');
  const back = state.prevView && state.prevView!=='detail' ? state.prevView : 'feed';
  if(push){
    try{ history.pushState({tab:back}, '', location.pathname + location.search); }catch(e){}
  }
  switchTab(back, true);
  if(state.prevScroll!=null){ requestAnimationFrame(()=> window.scrollTo({top: state.prevScroll||0, behavior:'auto'})); }
}
function wireDetailBack(){
  const b = document.getElementById('detail-back');
  if(b && !b._wired){ b._wired=true; b.onclick=()=>{ try{ history.back(); }catch(e){ closeDetail(); } setTimeout(()=>{ if(state.detailSlug) closeDetail(); }, 300); }; }
}
function ticketVendor(url){
  // Локальное определение вендора для прямых ссылок (зеркало ticket_utils.get_ticket_vendor).
  // Короткие permlive.ru/XXXXXX резолвит только сервер — он присылает готовый
  // ticket_vendor в /api/concert/<slug>/, см. ticketBtnHTML.
  const u = String(url||'').toLowerCase();
  const m = /erid=([^&\s]+)/.exec(u);
  // afisha.ru/yyczo.com (Admitad) — до yandex-эвристики: их erid=5jtCe...
  // тоже начинается с цифры и иначе ловился бы правилом «erid на цифру».
  // Т-Афиша — до yandex-эвристики: erid=2Ranyo... тоже с цифры.
  if(u.includes('tbank-online.com')) return 'tbank';
  if(u.includes('afisha.ru') || u.includes('yyczo.com')) return 'afisha';
  // KASSIR (vxrlm/kassir.ru) — до yandex-эвристики: erid=25H8... с цифры.
  if(u.includes('vxrlm.com') || u.includes('kassir.ru')) return 'kassir';
  // ficca2021.com — Admitad-оффер Ticketland/MTS; erid=5jtCe... с цифры,
  // до yandex-правила.
  if(u.includes('ficca2021.com')) return 'ticketland';
  if(u.includes('afisha.yandex.ru') || (m && /^\d/.test(m[1]))) return 'yandex';
  if(u.includes('cake.permlive.ru/go')) return 'mts';
  if(u.includes('ticketland.ru')) return 'ticketland';
  if(u.includes('qtickets')) return 'qtickets';
  return 'default';
}
function buyBtnLabel(price, offers, brand){
  // Цена на самой кнопке — минимум оффера ТОГО ЖЕ бренда, без диапазона
  // (диапазон — только в строках плашки; hero Ticketland «от 2000» при
  // строке Ticketland «от 2500» — глобальный минимум здесь врал).
  // Без совпадения по бренду — общий минимум.
  const list = (offers||[]).filter(o=>o && Number(o.price)>0);
  const byBrand = brand ? list.find(o=>o.brand===brand) : null;
  if(byBrand){
    return 'от ' + Number(byBrand.price).toLocaleString('ru-RU') + ' руб.';
  }
  if(list.length){
    const min = Math.min.apply(null, list.map(o=>Number(o.price)));
    return 'от ' + min.toLocaleString('ru-RU') + ' руб.';
  }
  if(price===0 && !(offers&&offers.length)) return 'Бесплатно';
  if(Number(price)>0) return 'от ' + Number(price).toLocaleString('ru-RU') + ' руб.';
  return 'Купить билеты';
}
function ticketBtnHTML(tickets, price, vendor, cid, offers){
  // Hero-кнопка — бренд/ссылка оффера с наименьшей ценой (как на сайте):
  // цена кнопки при этом совпадает с минимумом строки того же бренда
  // в плашке. vendor с сервера — только фолбэк без офферов.
  let v = vendor || ticketVendor(tickets);
  const priced = (offers||[]).filter(o=>o && Number(o.price)>0 && o.url);
  if(priced.length){
    const _prio = {ticketland:0, mts:1, yandex:2, tbank:3, afisha:4, kassir:5};
    const _pr = b => (_prio[b] != null ? _prio[b] : 9);
    // 22.12.2026: Ticketland/MTS всегда выше Т-Афиши — при наличии семьи
    // в ценованных офферах tbank не участвует в конкурсе за кнопку
    // (его строка в плашке цен остаётся — там честное сравнение).
    const _fam = priced.some(o=>o.brand==='ticketland'||o.brand==='mts');
    const _cand = _fam ? priced.filter(o=>o.brand!=='tbank') : priced;
    const ch = _cand.reduce((a,o)=> (Number(o.price)<Number(a.price)
      || (Number(o.price)===Number(a.price) && _pr(o.brand) < _pr(a.brand))) ? o : a, _cand[0]);
    v = ch.brand;
    tickets = ch.url;
  }
  const label = esc(buyBtnLabel(price, offers, v));
  let html;
  if(v==='yandex') html = `<a class="detail-ticket detail-ticket--yandex" href="${esc(tickets)}" target="_blank" rel="noopener"><img src="./assets/img/yandex_afisha.svg" alt="Яндекс Афиша"><span>${label}</span></a>`;
  else if(v==='mts') html = `<a class="detail-ticket detail-ticket--mts" href="${esc(tickets)}" target="_blank" rel="noopener"><img src="./assets/img/mts.webp" alt="МТС Live"><span>${label}</span></a>`;
  else if(v==='ticketland') html = `<a class="detail-ticket detail-ticket--ticketland" href="${esc(tickets)}" target="_blank" rel="noopener"><img src="./assets/img/ticketland.svg" alt="Ticketland"><span>${label}</span></a>`;
  else if(v==='afisha') html = `<a class="detail-ticket detail-ticket--afisha" href="${esc(tickets)}" target="_blank" rel="noopener"><img src="./assets/img/afisha.svg" alt="Афиша"><span>${label}</span></a>`;
  else if(v==='kassir') html = `<a class="detail-ticket detail-ticket--kassir" href="${esc(tickets)}" target="_blank" rel="noopener"><img src="./assets/img/kassir.svg" alt="KASSIR.RU"><span>${label}</span></a>`;
  else if(v==='tbank') html = `<a class="detail-ticket detail-ticket--tbank" href="${esc(tickets)}" target="_blank" rel="noopener"><img src="./assets/img/tbank.svg" alt="Т-Афиша"><span>${label}</span></a>`;
  else if(v==='qtickets') html = `<a class="detail-ticket detail-ticket--qtickets" href="${esc(tickets)}" target="_blank" rel="noopener"><img src="./assets/img/qtickets.svg" alt="Qtickets"><span>${label}</span></a>`;
  else html = `<a class="detail-ticket" href="${esc(tickets)}" target="_blank" rel="noopener"><i class="fas fa-ticket"></i><span>${label}</span></a>`;
  // Атрибуты для глобального пинга кликов (см. слушатель ниже).
  if(cid){
    html = html.replace(/class="detail-ticket([^"]*)"/,
      'class="detail-ticket$1 js-ticket-ping" data-concert-id="' + esc(String(cid)) +
      '" data-ticket-source="' + TICKET_CLICK_SOURCE + '"');
  }
  return html;
}
// Хук для карты (events-map.js): «свайп вверх» на пине догружает описание
// и билетную ссылку, которых нет в коротком payload /api/concerts.
window.PermLiveMapDetailLoader = function(event, done){
  const slug = event.slug || extractSlug(event.url||'');
  if(!slug){ done(null); return; }
  fetchJSON(`${API_BASE}/api/concert/${encodeURIComponent(slug)}/?${cityQuery()}`)
    .then(function(c){
      if(!c){ done(null); return; }
      done({
        description: c.description||'',
        description_html: c.description_html||'',
        tickets: c.tickets||'',
        ticket_brand: c.ticket_vendor||'',
        yandex_promocodes: c.yandex_promocodes||[],
        yandex_promo_ad_marking: c.yandex_promo_ad_marking||''
      });
    })
    .catch(function(){ done(null); });
};
function yandexPromosHTML(c){
  // Блок промокодов Яндекс Афиши — зеркало .po-promos на сайте: строки
  // только с кнопкой копирования (клик по строке тоже копирует);
  // применение — ОДНА кнопка-диплинк в строке Яндекс-оффера (см.
  // platformOffersHTML), активируется после копирования любого кода.
  const promos = c.yandex_promocodes || [];
  if(!promos.length) return '';
  const items = promos.map((p,i)=>{
    const cond = `при заказе от ${p.min_price} руб.${p.new_only ? ' · только для новых пользователей' : ' · для всех пользователей'}`;
    return `<div class="vk-po-promo${i?' vk-po-promo--sep':''}" data-link="${esc(p.referral_link||'')}" data-ad="${esc(p.ad_marking||'')}" onclick="copyVkPromo(this.querySelector('.vk-promo-code'))">`
      + `<div class="vk-po-promo-info"><span class="vk-po-promo-discount">${esc(p.discount_text||'')}</span> `
      + `<span class="vk-po-promo-cond">${esc(cond)}</span></div>`
      + `<div class="vk-po-promo-actions">`
      + `<button type="button" class="vk-promo-code" data-code="${esc(p.code||'')}" onclick="event.stopPropagation();copyVkPromo(this)">`
      + `<span class="vk-promo-code-text">${esc(p.code||'')}</span> <i class="fa-solid fa-copy"></i></button>`
      + `</div>`
      + `</div>`;
  }).join('');
  return `<div class="vk-po-promos">`
    + `<p class="vk-po-note" style="margin:.2rem 0 .3rem">Промокоды нужно вводить в мобильном приложении Яндекс Афиша:</p>`
    + items
    + `</div>`;
}
// «Где купить билет» — зеркало po-table из price_history_chart.html:
// логотип + площадка + брендовая кнопка с ценой («от N руб.» / диапазон).
function offerPriceText(o){
  if(!o || !(Number(o.price)>0)) return '';
  return 'от ' + Number(o.price).toLocaleString('ru-RU')
    + (o.price_max && Number(o.price_max)>Number(o.price) ? ' до ' + Number(o.price_max).toLocaleString('ru-RU') : '')
    + ' руб.';
}
function offerBuyHTML(o, brand, hasPromos){
  const priceText = offerPriceText(o);
  if(brand==='yandex' && hasPromos){
    return `<a class="vk-po-buy mpromo-apply mpromo-apply--off" data-price-text="${esc(priceText)}" title="Сначала скопируйте промокод">Скопируйте промокод</a>`
      + `<span class="vk-po-adv mpromo-detail-adv" hidden></span>`;
  }
  return `<a class="vk-po-buy" href="${esc(o.url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${esc(priceText || 'Выбрать билеты')} <i class="fas fa-arrow-right"></i></a>`
    + (o.adv? `<span class="vk-po-adv">${esc(o.adv)}</span>`:'');
}

// «Цены обновлены только что / 35 минут назад / сегодня в 21:58» —
// зеркало prices_updated_label (ticket_utils) и live-offers.js;
// один оффер — «Цена обновлена».
function offersUpdatedLabel(iso, count){
  if(!iso) return '';
  var d = new Date(iso);
  if(isNaN(d.getTime())) return '';
  var now = new Date();
  var subj = count === 1 ? 'Цена обновлена' : 'Цены обновлены';
  function pluralRu(n, one, few, many){
    n = Math.abs(Math.round(n));
    if(n % 10 === 1 && n % 100 !== 11) return one;
    if(n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) return few;
    return many;
  }
  var deltaMin = Math.floor((now - d) / 60000);
  if(deltaMin < 10) return subj + ' только что';
  if(deltaMin < 60) return subj + ' ' + deltaMin + ' ' + pluralRu(deltaMin, 'минуту', 'минуты', 'минут') + ' назад';
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var dd = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  var diffDays = Math.round((today - dd) / 864e5);
  if(diffDays === 0 && deltaMin < 240){
    var h = Math.floor(deltaMin / 60);
    return subj + ' ' + h + ' ' + pluralRu(h, 'час', 'часа', 'часов') + ' назад';
  }
  var MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  var day = diffDays === 0 ? 'сегодня' : (diffDays === 1 ? 'вчера' : d.getDate() + ' ' + MON[d.getMonth()] + (d.getFullYear() !== now.getFullYear() ? ' ' + d.getFullYear() : ''));
  var hh = ('0' + d.getHours()).slice(-2), mm = ('0' + d.getMinutes()).slice(-2);
  return subj + ' ' + day + ' в ' + hh + ':' + mm;
}
// Кнопка обновления цен в плашке (как на сайте): force-refresh офферов
// с серверным троттлингом, затем перерендер деталки.
window.refreshMiniOffers = function(btn){
  var slug = btn && btn.dataset ? btn.dataset.slug : '';
  var c = slug ? state.detailCache[slug] : null;
  if(!slug || !c || btn.disabled) return;
  btn.disabled = true;
  btn.classList.add('is-spinning');
  fetchJSON(`${API_BASE}/api/concert/${encodeURIComponent(slug)}/offers/?refresh=1&force=1&${cityQuery()}`)
    .then(function(oj){
      if(oj && Array.isArray(oj.offers)){
        c.platform_offers = oj.offers;
        if(oj.price_checked_at) c.price_checked_at = oj.price_checked_at;
        if(oj.is_sold_out!==undefined) c.is_sold_out = !!oj.is_sold_out;
        if(oj.is_cancelled!==undefined) c.is_cancelled = !!oj.is_cancelled;
        if(state.detailSlug===slug) renderDetail(c, true);
      }
    }).catch(function(){}).finally(function(){
      btn.disabled = false;
      btn.classList.remove('is-spinning');
    });
};

function platformOffersHTML(c){
  const offers = (c.platform_offers||[]).filter(o=>o && o.url);
  // Промокоды Яндекс Афиши — внутри «Где купить билет», как .po-promos
  // на сайте: без отдельной жёлтой плашки.
  const promos = yandexPromosHTML(c);
  const hasPromos = (c.yandex_promocodes||[]).length>0;
  if(!offers.length){
    return promos ? `<div class="vk-po-box"><h3>Промокоды Яндекс Афиши</h3>${promos}<a class="vk-po-buy mpromo-apply mpromo-apply--off" title="Сначала скопируйте промокод">Скопируйте промокод</a><span class="vk-po-adv mpromo-detail-adv" hidden></span></div>` : '';
  }
  const upd = offersUpdatedLabel(c.price_checked_at, offers.length);
  // Фразу про «не берем комиссию» убрали: у партнёров она есть,
  // утверждение было недостоверным.
  const note = upd;
  const rowList = [];
  offers.forEach(o=>{
    const brand = o.brand || 'default';
    rowList.push(`<div class="vk-po-row" data-brand="${esc(brand)}">`
      + `<span class="vk-po-logo">${cardBrandLogo(brand,'')}</span>`
      + `<a class="vk-po-name" href="${esc(o.url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${esc(o.platform||o.name||'Билеты')}</a>`
      + offerBuyHTML(o, brand, hasPromos)
      + `</div>`);
  });
  // Промокоды — сразу за строкой Яндекса (как на деталке), не после всех строк.
  if(promos){
    const yi = offers.findIndex(o=>o.brand==='yandex');
    if(yi >= 0) rowList.splice(yi + 1, 0, promos);
    else rowList.push(promos);
  }
  return `<div class="vk-po-box"><h3>Где купить билет${offers.length>1?' ('+offers.length+')':''}</h3>`
    + `<p class="vk-po-note vk-po-note--head"><button type="button" class="vk-po-refresh" data-slug="${esc(c.slug||'')}" onclick="refreshMiniOffers(this)" title="Обновить цены" aria-label="Обновить цены"><i class="fas fa-rotate-right"></i></button><span>${esc(note)}</span></p>`
    + `<div class="vk-po-table">${rowList.join('')}</div>`
    + `</div>`;
}
window.copyVkPromo = function(btn){
  // Копирование промокода: надпись «Скопировано!» держится, пока не нажмут другую кнопку.
  // window.* — обязательно: app.js грузится как type="module", иначе inline-onclick не видит функцию.
  const code = btn.getAttribute('data-code') || '';
  document.querySelectorAll('.vk-promo-code').forEach(other=>{
    if(other!==btn){
      other.classList.remove('copied');
      const t = other.querySelector('.vk-promo-code-text');
      if(t) t.textContent = other.getAttribute('data-code') || '';
    }
  });
  const label = btn.querySelector('.vk-promo-code-text');
  const done = ()=>{
    btn.classList.add('copied'); if(label) label.textContent = 'Скопировано!';
    // Одна кнопка применения (как на сайте): deeplink именно скопированного кода.
    try{
      const row = btn.closest('.vk-po-promo,.vk-promo-item');
      const box = btn.closest('.vk-po-box,.vk-promo-box') || document;
      const apply = box.querySelector('.mpromo-apply');
      if(apply && row){
        const link = row.getAttribute('data-link')||'';
        if(link){
          apply.setAttribute('href', link);
          apply.classList.remove('mpromo-apply--off');
          apply.removeAttribute('title');
          apply.textContent = apply.getAttribute('data-price-text') || 'Применить промокод на Яндекс Афиша';
        }
        const adv = box.querySelector('.mpromo-detail-adv');
        if(adv){
          adv.textContent = (code ? 'Промокод ' + code + ' · ' : '') + (row.getAttribute('data-ad')||'');
          adv.hidden = false;
        }
      }
    }catch(e){}
  };
  const execFallback = ()=>{
    const ta = document.createElement('textarea');
    ta.value = code; ta.setAttribute('readonly','');
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus(); ta.select();
    try{ document.execCommand('copy'); }catch(e){}
    document.body.removeChild(ta); done();
  };
  const bridgeCopy = ()=>{
    try{
      if(typeof bridge !== 'undefined' && bridge && bridge.send){
        bridge.send('VKWebAppCopyText', {text: code}).then(done).catch(execFallback);
      } else execFallback();
    }catch(e){ execFallback(); }
  };
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(code).then(done).catch(bridgeCopy);
    } else bridgeCopy();
  }catch(e){ bridgeCopy(); }
};
function pushkinHTML(c){
  // Блок «Оплата Пушкинской картой» (зеркало homepage/blocks/pushkin_card.html).
  if(!c.is_pushkin_card) return '';
  return `<div class="vk-pushkin-box"><h3>Оплата Пушкинской картой</h3>`
    + `<p class="vk-pushkin-sub">Этот концерт можно оплатить Пушкинской картой при покупке билетов в Ticketland</p>`
    + (c.pushkin_promo_link ? `<a class="vk-pushkin-link" href="${esc(c.pushkin_promo_link)}" target="_blank" rel="noopener">Мероприятия по Пушкинской карте</a>` : '')
    + (c.pushkin_ad_marking ? `<p class="vk-pushkin-ad">${esc(c.pushkin_ad_marking)}</p>` : '')
    + `</div>`;
}
function renderDetail(c, isFull){
  if(!c){
    els.detailContent.innerHTML = `<button class="detail__back" id="detail-back"><i class="fa-solid fa-arrow-left"></i> Назад</button><div class="detail__skeleton">Загрузка…</div>`;
    wireDetailBack();
    return;
  }
  const dObj = c.date ? parseISO(c.date) : null;
  // Сырые части без esc: экранируем один раз целым infoStr ниже.
  // Иначе двойное экранирование — кавычки заведения видны как &quot; текстом.
  const datePart = dObj ? `${fmtHeaderDate(dObj)}${c.time? ' в '+c.time.slice(0,5):''}` : '';
  const venuePart = c.place_name||c.place?.name||'';
  const ratingNum = parseFloat(c.cached_rating||0);
  const ratingVal = c.display_rating||c.cached_rating||'';
  const imgUrl = c.main_image || '';
  const heroImg = imgUrl ? `<img class="detail__img" src="${esc(imgUrl)}" alt="${esc(c.title)}">` : `<div class="detail__img detail__img--placeholder"></div>`;
  const badge = `<div class="detail__views-badge"><i class="fa-solid fa-eye"></i> ${Number(c.views_total||0).toLocaleString('ru-RU')}</div>`;
  const likesTotal = Number(c.likes_total||0);
  const heart = state.hasAccount
    ? `<button class="detail__like${state.likedIds[c.id]?' liked':''}" data-id="${c.id}" aria-label="Лайк"><i class="fa-solid fa-fire"></i>${likesTotal?`<span class="card-like-count">${likesTotal}</span>`:''}</button>` : '';
  const tags = (c.tags||[]).map((t,i)=>`<span class="detail-tag" data-type="${esc((t.type||'other').toLowerCase())}" data-index="${i%4}">${esc(t.name)}</span>`).join('');
  const coords = c.place?.coordinates || '';
  const routeHref = coords ? `https://yandex.ru/maps/?rtext=~${esc(coords)}` : '';
  const tickets = c.tickets || '';
  // Цену показываем в крошке всегда (как у Яндекс Афиши) — кнопка больше цену не дублирует.
  const pricePart = c.price===0 ? ' › Бесплатно' : (c.price ? ` › от ${c.price}руб.` : '');
  const infoStr = [datePart||'Дата уточняется', venuePart||''].filter(Boolean).join(' › ') + pricePart;
  const srcLink = c.link || '';
  const bands = (c.bands||[]).filter(b=>b && b.name);
  const bandsHTML = bands.length ? `<div class="detail__performers"><h3>Исполнители</h3><div class="detail__performers-row">${bands.map(b=>{
    const av = b.avatar ? `<img src="${esc(b.avatar)}" alt="${esc(b.name)}" loading="lazy">` : `<span class="detail__performer-ph"><i class="fas fa-music"></i></span>`;
    const href = b.slug ? esc(siteUrl('/artists/'+b.slug+'/')) : '#';
    return `<a class="detail__performer" ${b.bg_color? `style="background-color:${esc(b.bg_color)}"`:''} href="${href}" target="_blank" rel="noopener"><span class="detail__performer-av">${av}</span><span class="detail__performer-info"><span class="detail__performer-name">${esc(b.name)}</span>${b.music_style? `<span class="detail__performer-style">${esc(b.music_style)}</span>`:''}</span></a>`;
  }).join('')}</div></div>` : '';
  const similar = (c.similar||[]).filter(s=>s.slug!==c.slug && (!s.date || s.date>=state.todayISO)).slice(0,10);
  // «Другие сеансы» того же события — с /api/concert/<slug>/ (other_sessions).
  // Фильм в разных кинотеатрах — группируем по площадке, как на сайте.
  const others = (c.other_sessions||[]).filter(s=>s.slug && s.slug!==c.slug);
  let othersHTML = '';
  if(others.length){
    const sessLink = s => `<a class="detail-session-link" href="#/event/${esc(s.slug)}/">${esc(fmtShortDate(parseISO(s.date||state.todayISO)))} ${esc((s.time||'').slice(0,5))}</a>`;
    const sep = '<span class="detail-session-sep">·</span>';
    if(c.other_sessions_cross_place){
      const groups = {}, order = [];
      others.forEach(s=>{
        const p = s.place_name || 'Другое';
        if(!groups[p]){ groups[p]=[]; order.push(p); }
        groups[p].push(s);
      });
      othersHTML = `<div class="detail__sessions"><h3>Другие сеансы</h3>`
        + order.map(p=>`<div class="detail-sessions-group"><div class="detail-sessions-place">${esc(p)}</div><div class="detail-sessions-times">${groups[p].map(sessLink).join(sep)}</div></div>`).join('')
        + `</div>`;
    } else {
      othersHTML = `<div class="detail__sessions"><h3>Другие сеансы</h3><div class="detail-sessions-times">${others.map(sessLink).join(sep)}</div></div>`;
    }
  }
  els.detailContent.innerHTML = `
    <button class="detail__back" id="detail-back"><i class="fa-solid fa-arrow-left"></i> Назад</button>
    <div class="detail__hero">${heroImg}${badge}${heart}
      <div class="detail__hero-overlay">
        <h1 class="detail__title">${esc(c.title)}</h1>
        <div class="detail__hero-info">${esc(infoStr)}</div>
        ${tags? `<div class="detail__hero-tags">${tags}</div>`:''}
        ${tickets? ticketBtnHTML(tickets, c.price, c.ticket_vendor, c.id, c.platform_offers):''}
      </div>
    </div>
    ${platformOffersHTML(c)}
    ${bandsHTML}
    <div class="detail__actions">
      ${routeHref? `<a class="pl-btn detail-route--yandex" href="${routeHref}" target="_blank" rel="noopener"><i class="fas fa-map-marker-alt"></i> Маршрут</a>`:''}
      <button class="pl-btn pl-btn--secondary" id="detail-map-btn"><i class="fas fa-map"></i> На карте</button>
    </div>
    ${c.description? `<div class="detail__desc">${linkify(c.description)}</div>` : (isFull? '' : `<div class="detail__desc" style="color:#999">Загрузка описания…</div>`)}
    ${othersHTML}
    ${pushkinHTML(c)}
    ${srcLink? `<div class="detail__site-link"><a href="${esc(srcLink)}" target="_blank" rel="noopener">Источник</a> · <a href="${esc(siteEventUrl(c.slug))}" target="_blank" rel="noopener">Открыть на permlive.ru</a></div>`
      : `<div class="detail__site-link"><a href="${esc(siteEventUrl(c.slug))}" target="_blank" rel="noopener">Открыть на permlive.ru</a></div>`}
    ${similar.length? `<div class="detail__similar"><h3>Похожие концерты</h3><div class="horizontal-slider-row">${similar.map(s=>cardHTML(s,{mode:'similar'})).join('')}</div></div>`:''}
  `;
  wireDetailBack();
  const mapBtn = document.getElementById('detail-map-btn');
  if(mapBtn) mapBtn.onclick=()=>{
    const keep = state.detailSlug;
    closeDetail(false);
    switchTab('map');
    // подтянуть дату концерта на карте
    if(c.date){ state.selectedDate=c.date; try{ renderCalendarStrip(); }catch(e){} loadMapForDate(c.date); }
    else refreshMapMarkers();
    if(coords){
      const [lat,lng]=coords.split(',').map(Number);
      setTimeout(()=>{ try{
        const m=window.Perm || (window.PermLiveMaps && window.PermLiveMaps._map);
        if(m && m.setLocation) m.setLocation({location:{point:{coordinates:[lng,lat]}, zoom:14}, duration:300});
      }catch(e){} }, 600);
    }
    try{ history.pushState({detail:keep}, '', `#/event/${keep}/`); state.detailSlug=keep; }catch(e){}
    // сразу назад из карты — вернуться в деталку: подменяем поведение back через popstate
  };
}

// Лайк без перезагрузки: обновляем сердечко и рейтинг прямо в DOM
async function toggleLike(concertId, btn){
  concertId = Number(concertId);
  if(!concertId || !state.vkUserId) return;
  if(btn){ btn.style.pointerEvents='none'; }
  try{
    const r = await fetch(API_BASE+'/api/vk/like/', {
      method:'POST',
      headers:{'Content-Type':'application/json', 'X-Requested-With':'XMLHttpRequest'},
      body: JSON.stringify({vk_user_id: state.vkUserId, concert_id: concertId, vk_params: state.vkParams||undefined})
    });
    const j = await r.json().catch(()=>null);
    if(!j || !j.success){
      toast((j && j.error==='Аккаунт не привязан') ? 'Войдите на сайте, чтобы ставить лайки' : 'Не удалось поставить лайк');
      return;
    }
    if(j.liked) state.likedIds[concertId]=true; else delete state.likedIds[concertId];
    // обновляем состояние в пулах, чтобы перерендер не сбрасывал
    for(const pool of [state.concerts, state.top10Pool, state.upcomingPool, state.forYouPool]){
      for(const c of pool){
        if(Number(c.id)===concertId){ c.display_rating=j.rating; c.cached_rating=j.rating; c.likes_total=j.count; }
      }
    }
    // обновляем все сердечки этого концерта на странице (карточки, попап, деталка, балуны карты)
    document.querySelectorAll(`.card-like[data-id="${concertId}"], .sheet-like[data-id="${concertId}"], .detail__like[data-id="${concertId}"]`).forEach(function(b){
      b.classList.toggle('liked', !!j.liked);
      b.style.pointerEvents='';
      // счётчик лайков рядом с огоньком
      let cntEl = b.querySelector('.card-like-count');
      if(j.count>0){
        if(!cntEl){ cntEl=document.createElement('span'); cntEl.className='card-like-count'; b.appendChild(cntEl); }
        cntEl.textContent=j.count;
      } else if(cntEl){ cntEl.remove(); }
      cardLikeBurstFx(b, !!j.liked);
    });
    for(const k of Object.keys(state.detailCache||{})){
      const dc=state.detailCache[k];
      if(dc && Number(dc.id)===concertId){ dc.display_rating=j.rating; dc.cached_rating=j.rating; }
    }
    document.querySelectorAll(`.pl-map-balloon__like[data-like-id="${concertId}"]`).forEach(function(b){
      b.classList.toggle('is_liked', !!j.liked);
      const icon=b.querySelector('i');
      if(icon) icon.className=(j.liked?'fas':'far')+' fa-heart';
      b.style.pointerEvents='';
    });
    // обновляем бейдж рейтинга в тех же карточках
    document.querySelectorAll(`.concert-card[data-id="${concertId}"]`).forEach(function(card){
      const badge = card.querySelector('.card-rating-badge, .card-rating');
      if(badge){
        badge.innerHTML = `<i class="fa-solid fa-star"></i> ${esc(j.rating)}`;
        if(badge.classList.contains('card-rating-badge')) badge.classList.toggle('featured', parseFloat(j.rating)>=5);
      }
    });
    // и в открытом попапе
    const sheetHeart = document.querySelector(`#event-sheet .sheet-like[data-id="${concertId}"]`);
    if(sheetHeart) sheetHeart.classList.toggle('liked', !!j.liked);
    const sheetRating = document.getElementById('sheet-rating');
    if(sheetRating) sheetRating.innerHTML = `<i class="fa-solid fa-star"></i> ${esc(j.rating)}`;
    // и в деталке
    const dVal = document.querySelector(`#view-detail .detail__rating-val`);
    if(dVal && state.detailSlug) dVal.innerHTML = `<i class="fa-solid fa-star"></i> ${esc(j.rating)}`;
    const dBadge = document.querySelector(`#view-detail .detail__rating-badge`);
    if(dBadge){ dBadge.innerHTML = `<i class="fa-solid fa-star"></i> ${esc(j.rating)}`; dBadge.classList.toggle('featured', parseFloat(j.rating)>=5); }
  }catch(e){
    toast('Нет соединения, попробуйте позже');
  }finally{
    if(btn){ btn.style.pointerEvents=''; }
  }
}

// Анимация лайка — зеркало site card-like.like-burst + частицы-искры.
function cardLikeBurstFx(btn, liked){
  if(!btn) return;
  btn.classList.remove('like-burst','like-fade');
  void btn.offsetWidth;
  btn.classList.add(liked?'like-burst':'like-fade');
  setTimeout(()=>btn.classList.remove('like-burst','like-fade'),450);
  if(!liked) return;
  for(let i=0;i<6;i++){
    const p=document.createElement('span');
    p.className='like-particle';
    const ang=(Math.PI*2*i)/6 + Math.random()*.6;
    const dist=14+Math.random()*10;
    p.style.setProperty('--px', Math.cos(ang)*dist+'px');
    p.style.setProperty('--py', Math.sin(ang)*dist+'px');
    p.style.background = i%2 ? '#ff5a1f' : '#ffc107';
    btn.appendChild(p);
    setTimeout(()=>p.remove(),650);
  }
}

// Maps — Yandex only (как на /map/, без Leaflet мока)
let yandexReady=false;

function initMap(){
  if(yandexReady) return;
  if(window.PermLiveMaps && window.PermLiveMaps.loadCore){
    window.PermLiveMaps.loadCore().then(function(){
      yandexReady=true;
      state.map = {
        setCenter: function(){},
        setView: function(){},
        invalidateSize: function(){ try{ window.dispatchEvent(new Event('resize')); }catch(e){} }
      };
      ensureMapButtons();
      refreshMapMarkers();
    }).catch(function(e){
      console.warn('Yandex load failed', e);
      showMapError();
    });
    els.mapEl.addEventListener('pl:map-ready', function(){
      yandexReady=true;
      ensureMapButtons();
      refreshMapMarkers();
    });
    setTimeout(function(){ if(!yandexReady){ showMapError(); } }, 5000);
    return;
  }
  showMapError();
}
function ensureMapButtons(){
  setTimeout(function(){
    // left calendar/mode — создать если нет
    let dateBtn=document.querySelector('.pl-map-date-btn');
    if(!dateBtn){
      dateBtn=document.createElement('button');
      dateBtn.className='pl-map-date-btn';
      dateBtn.innerHTML='<span class="pl-map-date-btn__text">Сегодня</span> <i class="fa-solid fa-calendar" style="font-size:11px"></i>';
      dateBtn.onclick=openCalendar;
      els.mapEl.appendChild(dateBtn);
    }
    dateBtn.style.display='inline-flex';
    dateBtn.style.visibility='visible';
    if(!dateBtn.onclick) dateBtn.onclick=openCalendar;
    let modeBtn=document.querySelector('.pl-map-mode-btn');
    if(!modeBtn){
      modeBtn=document.createElement('button');
      modeBtn.className='pl-map-date-btn pl-map-mode-btn';
      modeBtn.style.top='56px';
      modeBtn.innerHTML='<span>Все концерты</span> <i class="fa-solid fa-chevron-down" style="font-size:10px"></i>';
      els.mapEl.appendChild(modeBtn);
      const dd=document.createElement('div');
      dd.className='pl-map-mode-dropdown';
      dd.innerHTML='<button class="pl-map-mode-dropdown__opt pl-map-mode-dropdown__opt--active" data-mode="all">Все концерты</button><button class="pl-map-mode-dropdown__opt" data-mode="free">Бесплатные</button><button class="pl-map-mode-dropdown__opt" data-mode="foryou" style="display:none">Для вас</button>';
      els.mapEl.appendChild(dd);
      modeBtn.onclick=function(){ dd.classList.toggle('pl-map-mode-dropdown--open'); };
      dd.querySelectorAll('.pl-map-mode-dropdown__opt').forEach(function(b){
        b.onclick=function(){
          state.mapMode=b.dataset.mode;
          dd.querySelectorAll('.pl-map-mode-dropdown__opt').forEach(function(x){ x.classList.toggle('pl-map-mode-dropdown__opt--active', x===b); });
          dd.classList.remove('pl-map-mode-dropdown--open');
          modeBtn.querySelector('span').textContent=b.textContent;
          refreshMapMarkers();
        };
      });
    }
    modeBtn.style.display='inline-flex';
    modeBtn.style.visibility='visible';
    updateForyouOption();
    // right controls — один рабочий fullscreen ниже геопозиции, зум в том же столбце, компактно как на сайте
    let controls=document.querySelector('.pl-map-controls');
    if(!controls){
      controls=document.createElement('div');
      controls.className='pl-map-controls';
      els.mapEl.appendChild(controls);
    }
    // убрать все старые fullscreen/zoom
    Array.from(controls.querySelectorAll('button')).filter(function(b){return b.innerHTML.includes('fa-expand')||b.innerHTML.includes('fa-compress')||b.innerHTML.includes('fa-plus')||b.innerHTML.includes('fa-minus')}).forEach(function(b){b.remove()});
    document.querySelectorAll('.pl-map-fullscreen-btn').forEach(function(b){b.remove()});
    // скрыть яндекс zoom
    const yZoom=document.querySelector('.ymaps3x-zoom-control');
    if(yZoom) yZoom.style.display='none';
    const fsBtn=document.createElement('button');
    fsBtn.className='pl-map-control-btn pl-map-fullscreen-btn';
    fsBtn.title='На весь экран';
    fsBtn.innerHTML='<i class="fa-solid fa-expand"></i>';
    fsBtn.onclick=function(){
      const wrap=document.getElementById('view-map');
      const isFs=wrap.classList.toggle('is-fullscreen');
      fsBtn.innerHTML=isFs?'<i class="fa-solid fa-compress"></i>':'<i class="fa-solid fa-expand"></i>';
      try{ window.dispatchEvent(new Event('resize')); }catch(e){}
      setTimeout(function(){ try{ window.dispatchEvent(new Event('resize')); }catch(e){} }, 300);
    };
    if(controls.children.length>0) controls.insertBefore(fsBtn, controls.children[1] || null);
    else controls.appendChild(fsBtn);
    const zin=document.createElement('button');
    zin.className='pl-map-control-btn';
    zin.title='Приблизить';
    zin.innerHTML='<i class="fa-solid fa-plus"></i>';
    zin.onclick=function(){
      try{
        const m=window.Perm || (window.PermLiveMaps && window.PermLiveMaps._map);
        let cur=12;
        if(m){
          if(typeof m.getZoom==='function') cur=m.getZoom();
          else if(typeof m.zoom==='number') cur=m.zoom;
          else if(m.camera && typeof m.camera.zoom==='number') cur=m.camera.zoom;
        }
        const nz=Math.min(19, cur+1);
        if(m && m.setLocation) m.setLocation({zoom:nz, duration:200});
      }catch(e){}
    };
    const zout=document.createElement('button');
    zout.className='pl-map-control-btn';
    zout.title='Отдалить';
    zout.innerHTML='<i class="fa-solid fa-minus"></i>';
    zout.onclick=function(){
      try{
        const m=window.Perm || (window.PermLiveMaps && window.PermLiveMaps._map);
        let cur=12;
        if(m){
          if(typeof m.getZoom==='function') cur=m.getZoom();
          else if(typeof m.zoom==='number') cur=m.zoom;
        }
        const nz=Math.max(4, cur-1);
        if(m && m.setLocation) m.setLocation({zoom:nz, duration:200});
      }catch(e){}
    };
    controls.appendChild(zin);
    controls.appendChild(zout);
    // как на сайте: только gap из CSS, без инлайн-паддингов и ширины
    controls.style.width='';
    controls.style.padding='';
    controls.style.gap='';
  }, 300);
  // повтор через 1с — левые кнопки и лишний fullscreen
  setTimeout(function(){
    const d=document.querySelector('.pl-map-date-btn');
    const m=document.querySelector('.pl-map-mode-btn');
    if(d){ d.style.display='inline-flex'; d.style.visibility='visible'; d.style.opacity='1'; }
    if(m){ m.style.display='inline-flex'; m.style.visibility='visible'; m.style.opacity='1'; }
    const ctr=document.querySelector('.pl-map-controls');
    if(ctr){
      ctr.style.width=''; ctr.style.padding=''; ctr.style.gap='';
      const expands=Array.from(ctr.querySelectorAll('button')).filter(function(b){return b.innerHTML.includes('fa-expand')||b.innerHTML.includes('fa-compress')});
      expands.forEach(function(b,i){ if(i>0) b.remove(); });
    }
    document.querySelectorAll('.pl-map-fullscreen-btn').forEach(function(b,i){ if(i>0) b.remove(); });
  }, 1200);
}
function showMapError(){
  if(els.mapEl && !els.mapEl.querySelector('.map-error')){
    const err=document.createElement('div');
    err.className='map-error';
    err.style.cssText='padding:40px 20px;text-align:center;color:#999';
    err.innerHTML='<p>Карта Яндекс не загрузилась.<br>Проверьте ключ и Referer для github.io в кабинете Яндекс.</p>';
    els.mapEl.appendChild(err);
  }
}

let controlsAdded=false;
function addCommonControls(){
  if(controlsAdded) return; controlsAdded=true;
  const dateText = state.selectedDate ? fmtHeaderDate(parseISO(state.selectedDate)) : 'Сегодня';
  const dateBtn=document.createElement('button'); dateBtn.className='pl-map-date-btn map-date-btn'; dateBtn.innerHTML=`<span class="pl-map-date-btn__text">${esc(dateText)}</span> <i class="fa-solid fa-calendar" style="font-size:11px"></i>`;
  dateBtn.onclick=openCalendar;
  els.mapEl.appendChild(dateBtn);
  const modeBtn=document.createElement('button'); modeBtn.className='pl-map-date-btn map-mode-btn'; modeBtn.style.top='56px'; modeBtn.innerHTML='<span>Все концерты</span> <i class="fas fa-chevron-down" style="font-size:10px"></i>';
  els.mapEl.appendChild(modeBtn);
  const dropdown=document.createElement('div'); dropdown.className='map-dropdown'; dropdown.innerHTML=`<button class="map-dropdown__opt map-dropdown__opt--active" data-mode="all">Все концерты</button><button class="map-dropdown__opt" data-mode="free">Бесплатные</button><button class="map-dropdown__opt" data-mode="paid">Топ</button>`;
  els.mapEl.appendChild(dropdown);
  modeBtn.onclick=()=> dropdown.classList.toggle('map-dropdown--open');
  dropdown.querySelectorAll('.map-dropdown__opt').forEach(b=>{
    b.onclick=()=>{
      state.mapMode=b.dataset.mode;
      dropdown.querySelectorAll('.map-dropdown__opt').forEach(x=>x.classList.toggle('map-dropdown__opt--active', x===b));
      dropdown.classList.remove('map-dropdown--open');
      modeBtn.querySelector('span').textContent=b.textContent;
      refreshMapMarkers();
    };
  });
}

function updateForyouOption(){
  const dd=document.querySelector('.pl-map-mode-dropdown');
  if(!dd) return;
  const foryouOpt=dd.querySelector('[data-mode="foryou"]');
  if(!foryouOpt) return;
  // пункт «Для вас» виден всегда, когда у пользователя есть рекомендации, —
  // иначе его не найти в день без рекомендаций на сегодня.
  // Важно: ставим явный 'flex', т.к. в CSS есть правило display:none,
  // которое пустой инлайн-стиль не перебивает.
  const hasAny = state.hasForYou && state.forYouPool.length>0;
  foryouOpt.style.display = hasAny ? 'flex' : 'none';
  if(!hasAny && state.mapMode==='foryou'){
    state.mapMode='all';
    const allOpt=dd.querySelector('[data-mode="all"]');
    const modeBtn=document.querySelector('.pl-map-mode-btn');
    if(allOpt){
      dd.querySelectorAll('.pl-map-mode-dropdown__opt').forEach(function(x){ x.classList.toggle('pl-map-mode-dropdown__opt--active', x===allOpt); });
      if(modeBtn && modeBtn.querySelector('span')) modeBtn.querySelector('span').textContent=allOpt.textContent;
    }
  }
}
function updateMapFiltersBlack(){
  const dBtn=document.querySelector('.pl-map-date-btn');
  const mBtn=document.querySelector('.pl-map-mode-btn');
  const isDateFiltered = !!state.selectedDate || !!state.range;
  const isModeFiltered = state.mapMode!=='all';
  if(dBtn) dBtn.classList.toggle('pl-map-date-btn--filtered', isDateFiltered);
  if(mBtn) mBtn.classList.toggle('pl-map-mode-btn--filtered', isModeFiltered);
  updateForyouOption();
}

// Вертикаль афиши на карте мини-аппа (пилюли Все/Концерты/Театры/Кино).
// Повторяет concert_vertical с бэка: cinema > show > music; в music
// culture-миксы остаются (как filter_concerts_vertical).
function appEventVertical(c){
  const types={};
  (c.tags||[]).forEach(t=>{ types[String(t.type||'').toLowerCase()]=1; });
  if(types.cinema) return 'cinema';
  if(types.theater||types.standup) return 'show';
  if(types.culture && !(types.extreme||types.hard||types.academic||types.pop)) return 'show';
  return 'music';
}
const MAP_VERT_KEY='pl2_map_vertical';
function vertPass(c){
  const v = state.mapVertical || 'music';
  if(v==='all') return true;
  return appEventVertical(c)===v;
}
function setAppVertical(v){
  if(!['music','show','cinema'].includes(v)) v='music';
  if(state.mapVertical===v) return;
  const vc0 = verticalDateCounts();
  if(vc0 && vc0[v]===0) return; // в выбранных датах событий нет — пустую выдачу не показываем
  state.mapVertical=v;
  try{ localStorage.setItem(MAP_VERT_KEY,v); }catch(e){}
  state.concerts=(state.allConcerts&&state.allConcerts.length?state.allConcerts:state.concerts).filter(vertPass);
  rebuildPools();
  try{ renderCalendarStrip(); }catch(e){}
  try{ applyFilter(); }catch(e){}
  try{ if(state.tab==='map') refreshMapMarkers(); }catch(e){}
  syncAfishaUI();
}
const VERT_META={
  music:{label:'Концерты',icon:'fa-music',afisha:'Афиша концертов'},
  show:{label:'Театры и шоу',icon:'fa-theater-masks',afisha:'Театральная афиша'},
  cinema:{label:'Кино',icon:'fa-film',afisha:'Киноафиша'}
};
// Заголовок хедера — как page_title сайта: «Афиша концертов Перми»,
// «Театральная афиша Перми», «Киноафиша Перми» — по вертикали.
function afishaHeaderTitle(){
  const v=state.mapVertical||'music';
  const meta=VERT_META[v]||VERT_META.music;
  const c=cityBySlug(state.city);
  return meta.afisha+' '+((c&&(c.genitive||c.name))||'Перми');
}
// Счётчики событий по вертикалям под текущий фильтр дат (null — даты нет).
function verticalDateCounts(){
  if(!state.selectedDate && !state.range) return null;
  const pool = (state.allConcerts && state.allConcerts.length) ? state.allConcerts : (state.concerts||[]);
  const inDate = c => state.range ? (c.date>=state.range.start && c.date<=state.range.end) : c.date===state.selectedDate;
  const counts = {music:0, show:0, cinema:0};
  pool.forEach(c=>{ if(inDate(c)){ const v=appEventVertical(c); if(counts[v]!=null) counts[v]++; } });
  return counts;
}
function syncAfishaUI(){
  const v=state.mapVertical||'music';
  const meta=VERT_META[v]||VERT_META.music;
  const lb=document.getElementById('afisha-dropdown-label'); if(lb) lb.textContent=meta.label;
  const ic=document.getElementById('afisha-dropdown-icon'); if(ic) ic.className='fas '+meta.icon;
  try{
    const titleEl=document.getElementById('header-city-title');
    if(titleEl) titleEl.textContent=afishaHeaderTitle();
  }catch(e){}
  document.querySelectorAll('.afisha-opt').forEach(el=>{
    const on=el.dataset.vert===v;
    const chk=el.querySelector('.afisha-check'); if(chk) chk.style.display=on?'':'none';
    el.classList.toggle('active',on);
  });
  document.querySelectorAll('.vert-pill').forEach(el=>el.classList.toggle('is-active',el.dataset.vert===v));
  // При выбранной дате вертикали без событий в этих датах — неактивны.
  const vc = verticalDateCounts();
  document.querySelectorAll('.vert-pill,.afisha-opt').forEach(el=>{
    const dis = !!(vc && el.dataset.vert!==v && vc[el.dataset.vert]===0);
    el.classList.toggle('is-disabled', dis);
    if(dis) el.setAttribute('aria-disabled','true'); else el.removeAttribute('aria-disabled');
  });
}
function initAfishaControls(){
  if(window._afishaWired) { syncAfishaUI(); return; }
  window._afishaWired=true;
  // Дефолт — «Концерты» (music): выбор пользователя в localStorage важнее.
  // «Все события» убрали из переключателя — старое сохранённое 'all'
  // мигрируем на дефолт.
  try{ state.mapVertical=localStorage.getItem(MAP_VERT_KEY)||'music'; }catch(e){ state.mapVertical='music'; }
  if(!['music','show','cinema'].includes(state.mapVertical)) state.mapVertical='music';
  const dd=document.getElementById('afisha-dropdown');
  const db=document.getElementById('afisha-dropdown-btn');
  if(dd&&db){
    db.addEventListener('click',function(e){
      e.stopPropagation();
      const open=dd.classList.toggle('open');
      db.setAttribute('aria-expanded',open?'true':'false');
      document.querySelectorAll('.sections-dropdown.open').forEach(x=>{ if(x!==dd) x.classList.remove('open'); });
    });
    dd.querySelectorAll('.afisha-opt').forEach(b=>{
      b.addEventListener('click',function(){
        setAppVertical(b.dataset.vert);
        dd.classList.remove('open'); db.setAttribute('aria-expanded','false');
      });
    });
  }
  document.querySelectorAll('.vert-pill').forEach(b=>{
    b.addEventListener('click',function(){ setAppVertical(b.dataset.vert); });
  });
  document.addEventListener('click',function(e){
    if(dd&&!dd.contains(e.target)){ dd.classList.remove('open'); if(db) db.setAttribute('aria-expanded','false'); }
  });
  // Восстановленная вертикаль из localStorage: применяем фильтр к уже
  // загруженному пулу (push'и дальше проходят через vertPass сами).
  if(state.mapVertical!=='all'){
    if(!(state.allConcerts&&state.allConcerts.length)&&state.concerts.length)
      state.allConcerts=state.concerts.slice();
    state.concerts=state.allConcerts.filter(vertPass);
    try{ rebuildPools(); applyFilter(); }catch(e){}
  }
  syncAfishaUI();
}

function refreshMapMarkers(){
  updateMapFiltersBlack();
  initAfishaControls();
  // Yandex - site logic via PermLiveMaps.setEvents (как на /map/ - без мока Leaflet)
  let listY=[];
  if(state.range) listY=state.concerts.filter(c=> c.date>=state.range.start && c.date<=state.range.end);
  else if(state.selectedDate) listY=state.concerts.filter(c=> c.date===state.selectedDate);
  else listY=state.concerts.filter(c=> c.date===state.todayISO);
  if(state.mapMode==='free') listY=listY.filter(c=> c.price===0);
  if(state.mapMode==='paid') listY=listY.filter(c=> c.is_paid);
  if(state.mapMode==='foryou'){
    const fy = new Set(state.forYouPool.map(c=>c.slug));
    listY=listY.filter(c=> fy.has(c.slug));
  }
  const mv = state.mapVertical || 'all';
  if(mv!=='all') listY=listY.filter(c=> appEventVertical(c)===mv);
  if(window.PermLiveMaps && typeof window.PermLiveMaps.setEvents==='function'){
    try{
      const evts=listY.map(c=>{
        const coords=c.place?.coordinates||'';
        const [latStr,lngStr]=String(coords).split(','); const lat=parseFloat(latStr), lng=parseFloat(lngStr);
        // как сайт (build_map_events): без координат заведение на карту не ставим.
        // Раньше сюда подставлялся центр Перми — он и тянул камеру в чужой город.
        if(!isFinite(lat) || !isFinite(lng)) return null;
        return {
          id:c.id, slug:c.slug||'', title:c.title, url:siteEventUrl(c.slug||''),
          date:c.date, time:c.time||'', price:c.price||0, paid:!!c.is_paid, rating:parseFloat(c.cached_rating||3),
          start_ms:cityStartMs(c.date, c.time),
          place:c.place_name||c.place?.name||'', address:c.place?.address||'',
          coordinates:[lng, lat],
          image:c.main_image||'', tags:(c.tags||[]).map(t=>({name:t.name, type:t.type||'other'})), is_liked:false, is_foryou:false,
          description:c.description||'', description_html:c.description_html||'', tickets:c.tickets||'',
          ticket_brand:c.ticket_brand||c.ticket_vendor||''
        };
      }).filter(e=>e && e.coordinates[0] && e.coordinates[1]);
      window.PermLiveMapData = window.PermLiveMapData||{};
      window.PermLiveMapData.events=evts;
      window.PermLiveMapData.today=state.todayISO;
      window.PermLiveMapData.defaultDate=state.selectedDate||state.todayISO;
      window.__PermLiveMapCurrentDate = state.selectedDate||state.todayISO;
      // всегда вызываем setEvents — site кладёт events в state даже если карта ещё не готова,
      // иначе фильтр по дате применяется только после второго переключения
      try { window.PermLiveMaps.setEvents(evts, {recenter:true}); }
      catch(e){ console.warn('PermLiveMaps setEvents failed', e); }
      const mapDateBtn=document.querySelector('.pl-map-date-btn__text');
      if(mapDateBtn){
        const txt = state.selectedDate ? fmtHeaderDate(parseISO(state.selectedDate)) : 'Сегодня';
        mapDateBtn.textContent=txt;
      }
      return;
    }catch(e){ console.warn('PermLiveMaps setEvents failed', e); }
  }
  // Yandex not ready yet — will retry on pl:map-ready
}

async function loadMapForDate(iso){
  const j=await fetchJSON(`${API_BASE}/map/events/?${cityQuery()}&date=${iso}`);
  if(j && Array.isArray(j.events)){
    const _baseAll = (state.allConcerts&&state.allConcerts.length)?state.allConcerts:state.concerts;
    const other=_baseAll.filter(c=>c.date!==iso);
    const incoming=j.events.map(normalizeApiEvent).filter(c=>c.slug);
    // dedup против other, НЕ против _baseAll: события выбранной даты
    // только что выкинуты из other — иначе seen их глушил и дата
    // оставалась вообще без концертов («Нет событий» на любую дату).
    const seen=new Set(other.map(c=>c.slug));
    const add = incoming.filter(c=>!seen.has(c.slug));
    state.allConcerts = [...other, ...add].sort((a,b)=> a.date.localeCompare(b.date));
    state.concerts = state.allConcerts.filter(vertPass);
    state.datesWithEvents.add(iso);
    state.dateCounts[iso]=(state.dateCounts[iso]||0)+1;
    applyFilter();
    refreshMapMarkers();
  }else{
    refreshMapMarkers();
  }
}

function goHome(){
  try{ closeSheet(); }catch(e){}
  try{ closeCalendar(); }catch(e){}
  if(state.detailSlug) closeDetail(false);
  state.range=null;
  state.selectedDate=null;
  state.timelineMode=null;
  state.query='';
  if(els.searchInput){ els.searchInput.value=''; const sc=$('#search-clear'); if(sc) sc.style.display='none'; }
  try{ renderCalendarStrip(); }catch(e){}
  switchTab('feed');
  try{ applyFilter(); }catch(e){}
  try{ history.pushState({}, '', location.pathname + location.search); }catch(e){}
  window.scrollTo({top:0,behavior:'auto'});
}

function switchTab(tab, keepHistory){
  if(tab==='calendar'){
    // по слову календарь — просто главная, без открытия календаря
    tab='feed';
  }
  state.tab=tab;
  // таймлайн живёт только на вкладке ленты: при уходе с feed сбрасываем,
  // иначе таббар/шапка продолжали подсвечивать «Таймлайн» (напр. на «Предложить»)
  if(tab!=='feed') state.timelineMode=null;
  if(tab!=='detail') state.detailSlug=null;
  document.body.classList.remove('map-fullscreen','pl-map-fs');
  // на вкладке карты скролл страницы блокируем: хедер всегда на месте, карта ровно от хедера до футера
  document.body.classList.toggle('map-tab-open', tab==='map');
  const tlSpacer = document.getElementById('tl-scroll-spacer');
  if (tlSpacer) tlSpacer.style.display = tab==='feed' ? '' : 'none';
  document.documentElement.style.removeProperty('height');
  document.body.style.removeProperty('overflow');
  document.body.style.removeProperty('height');
  const calWrap=document.getElementById('feed-calendar-wrap');
  if(calWrap) calWrap.style.removeProperty('display');
  // header + footer: текущая страница красная
  $$('.pl-header-link').forEach(a=>{
    const nav=a.dataset.nav;
    const isActive = (nav===tab) || (tab==='feed' && nav==='calendar');
    a.classList.toggle('active', isActive);
  });
  $$('.pl-tabbar__btn').forEach(b=>{
    const isActive = b.dataset.tab===tab;
    b.classList.toggle('pl-tabbar__btn--active', isActive);
    b.setAttribute('aria-selected', String(isActive));
  });
  syncTabbarTimeline();
  els.viewFeed.classList.toggle('view--active', tab==='feed');
  els.viewMap.classList.toggle('view--active', tab==='map');
  if(els.viewAdd) els.viewAdd.classList.toggle('view--active', tab==='add');
  if(els.viewCities) els.viewCities.classList.toggle('view--active', tab==='cities');
  if(els.viewDetail) els.viewDetail.classList.toggle('view--active', tab==='detail');
  if(tab==='map'){
    // жёстко в начало: мгновенно (не smooth), все скролл-контейнеры + скролл VK-клиента
    try{ document.documentElement.scrollTop=0; }catch(e){}
    try{ document.body.scrollTop=0; }catch(e){}
    try{ window.scrollTo({top:0,behavior:'auto'}); }catch(e){}
    try{ bridge && bridge.send('VKWebAppScroll',{top:0,speed:0}); }catch(e){}
    initMap();
    // карта была display:none — дать ей размер и перерисовать трижды,
    // последний раз с повторной фиксацией скролла (поздние сдвиги вёрстки)
    const redo = () => {
      try{ state.map && state.map.invalidateSize && state.map.invalidateSize(); }catch(e){}
      try{ window.dispatchEvent(new Event('resize')); }catch(e){}
      refreshMapMarkers();
    };
    setTimeout(redo, 80);
    setTimeout(redo, 350);
    setTimeout(()=>{ try{ document.documentElement.scrollTop=0; }catch(e){} try{ document.body.scrollTop=0; }catch(e){} try{ window.scrollTo({top:0,behavior:'auto'}); }catch(e){} redo(); }, 800);
    try{ bridge && bridge.send('VKWebAppSetViewSettings',{status_bar_style:'light', action_bar_color:'#ffffff'});}catch(e){}
  }
  if(tab==='cities'){
    try{ document.documentElement.scrollTop=0; }catch(e){}
    try{ document.body.scrollTop=0; }catch(e){}
    try{ window.scrollTo({top:0,behavior:'auto'}); }catch(e){}
    try{ wireCitiesPage(); }catch(e){}
    try{ renderCitiesPage(); }catch(e){ console.warn('cities paint failed', e); }
  }
  if(!keepHistory){
    try{
      const url = location.pathname + location.search;
      if(location.hash && location.hash.startsWith('#/event/')) history.pushState({tab}, '', url);
    }catch(e){}
  }
  try{ updateSectionsUI(); }catch(e){}
  window.scrollTo({top:0,behavior: tab==='map' ? 'auto' : 'smooth'});
}

function wire(){
  // дропдаун городов — открыть/закрыть
  if(els.cityBtn && !els.cityBtn._wired){
    els.cityBtn._wired=true;
    els.cityBtn.addEventListener('click', function(e){
      e.stopPropagation();
      if(els.cityDropdown.classList.contains('open')) closeCityDropdown();
      else openCityDropdown();
    });
  }
  document.addEventListener('click', function(e){
    try{
      if(els.cityDropdown && els.cityDropdown.classList.contains('open') && !els.cityDropdown.contains(e.target)) closeCityDropdown();
      if(els.sectionsDropdown && els.sectionsDropdown.classList.contains('open') && !els.sectionsDropdown.contains(e.target)) closeSectionsDropdown();
    }catch(err){}
  });
  // дропдаун разделов — открыть/закрыть + выбор
  if(els.sectionsBtn && !els.sectionsBtn._wired){
    els.sectionsBtn._wired=true;
    els.sectionsBtn.addEventListener('click', function(e){
      e.stopPropagation();
      if(els.sectionsDropdown.classList.contains('open')) closeSectionsDropdown();
      else openSectionsDropdown();
    });
  }
  if(els.sectionsMenu && !els.sectionsMenu._wired){
    els.sectionsMenu._wired=true;
    els.sectionsMenu.querySelectorAll('[data-section]').forEach(function(a){
      a.addEventListener('click', function(e){
        e.preventDefault();
        e.stopPropagation();
        const sec = a.getAttribute('data-section');
        closeSectionsDropdown();
        if(sec==='map') switchTab('map');
        else if(sec==='timeline') openUpcomingTimeline();
        else if(sec==='cities') switchTab('cities');
        else goHome();
      });
    });
  }
  // кнопка «Предложить событие» справа в навигации
  const proposeBtn=$('#propose-btn');
  if(proposeBtn && !proposeBtn._wired){
    proposeBtn._wired=true;
    proposeBtn.addEventListener('click', function(e){
      e.preventDefault();
      e.stopPropagation();
      try{ closeCityDropdown(); closeSectionsDropdown(); }catch(err){}
      switchTab('add');
    });
  }
  // логотип-заголовок — главная мини-приложения (десктоп и мобильный), а не permlive.ru
  const logoHome=$('#pl-logo-home');
  if(logoHome && !logoHome._wired){ logoHome._wired=true; logoHome.addEventListener('click', function(e){ e.preventDefault(); goHome(); }); }
  // footer nav (mobile) — разделы также есть в дропдауне хедера
  $$('.pl-tabbar__btn').forEach(b=>{
    b.addEventListener('click', function(e){
      e.preventDefault();
      const tab=this.dataset.tab;
      if(tab){
        // «Календарь» — как главная ссылка: полный сброс в ленту (иначе залипший
        // timelineMode снова показывал бы таймлайн вместо календаря)
        if(tab==='feed'){ goHome(); return; }
        if(state.detailSlug) { state.prevView=tab; closeDetail(false); }
        switchTab(tab);
      }
    });
  });
  // кнопка «Таймлайн» в таббаре — не таб, а upcoming-лента текущего города
  const tabbarTimeline=$('#tabbar-timeline');
  if(tabbarTimeline && !tabbarTimeline._wired){
    tabbarTimeline._wired=true;
    tabbarTimeline.addEventListener('click', function(e){
      e.preventDefault();
      e.stopPropagation();
      try{ closeCityDropdown(); closeSectionsDropdown(); }catch(err){}
      openUpcomingTimeline();
    });
  }
  // Детальные страницы: перехватываем все ссылки на /event/<slug>/ и #/event/<slug>/
  document.addEventListener('click', function(e){
    // сердечки внутри карточек — это лайки, а не переход
    try{
      if(e.target && e.target.closest && e.target.closest('.card-like, .sheet-like, .detail__like, .pl-map-balloon__like')) return;
    }catch(err){}
    const a = e.target && e.target.closest ? e.target.closest('a[href*="/event/"]') : null;
    if(!a) return;
    // внешние кнопки («Открыть на сайте», билеты, источник) — пропускаем
    if(a.target==='_blank') return;
    const href = a.getAttribute('href')||'';
    const slug = extractSlug(href);
    if(!slug) return;
    e.preventDefault();
    e.stopPropagation();
    try{ closeSheet(); }catch(err){}
    openDetail(slug);
  });
  // add form — vk.ru без схемы и кириллица, проверка по link полям, API без CSRF
  const addForm=document.getElementById('add-form');
  if(addForm){
    function isSafeLink(link){
      if(!link) return false;
      if(!link.includes('://')) link='https://'+link;
      try{
        const u=new URL(link);
        if(!['http:','https:'].includes(u.protocol)) return false;
        const host=u.hostname||'';
        if(!host || !host.includes('.')) return false;
        if(/\s/.test(host)) return false;
        for(let i=0;i<host.length;i++){
          const c=host[i], code=c.charCodeAt(0);
          if(!( /[a-zA-Z0-9.-_]/.test(c) || code>127)) return false;
        }
        return true;
      }catch(e){ return false; }
    }
    addForm.addEventListener('submit', async function(e){
      e.preventDefault();
      const inp=document.getElementById('add-link');
      const status=document.getElementById('add-status');
      let link=(inp.value||'').trim();
      if(!link){ status.textContent='Вставь ссылку'; status.style.color='#e14425'; return; }
      if(!isSafeLink(link)){
        status.textContent='Похоже, это не ссылка. Проверь и попробуй ещё раз.';
        status.style.color='#e14425'; return;
      }
      if(!link.includes('://')) link='https://'+link;
      status.textContent='Отправляю...'; status.style.color='#666';
      // пробуем новый API, если 404 — фолбэк на старый /add/ (для продов без деплоя)
      let done=false;
      try{
        const r=await fetch(API_BASE+'/api/vk/propose/', {
          method:'POST',
          headers:{'Content-Type':'application/json', 'X-Requested-With':'XMLHttpRequest'},
          body: JSON.stringify({link: link, vk_user_id: state.vkUserId||'', vk_name: state.vkName||'', vk_params: state.vkParams||undefined})
        });
        // если старый прод без нового API — 404, пробуем /add/
        if(r.status===404){
          throw new Error('fallback to /add/');
        }
        const j=await r.json().catch(()=>null);
        if(j && j.ok){
          status.textContent='Ссылка на событие отправлена, спасибо!';
          status.style.color='#2f9e44';
          inp.value=''; done=true;
        } else if(j && j.error==='duplicate'){
          status.textContent='Такая ссылка уже предложена';
          status.style.color='#e14425'; done=true;
        } else if(j && j.error==='in_db'){
          status.textContent='Такой концерт уже в базе';
          status.style.color='#e14425'; done=true;
        } else if(j && j.error==='rate'){
          status.textContent='Можно не более 3 ссылок в час';
          status.style.color='#e14425'; done=true;
        } else if(j && j.error==='invalid'){
          status.textContent='Похоже, это не ссылка';
          status.style.color='#e14425'; done=true;
        } else if(r.ok){
          status.textContent='Ссылка на событие отправлена, спасибо!';
          status.style.color='#2f9e44';
          inp.value=''; done=true;
        } else if(j && j.message){
          status.textContent=j.message;
          status.style.color='#e14425'; done=true;
        }
        if(done) return;
        // если дошли сюда — не ok и не известный error, считаем отправлено
        status.textContent='Ссылка на событие отправлена, спасибо!';
        status.style.color='#2f9e44';
        inp.value='';
      }catch(err){
        // фолбэк на старый /add/ для продов без нового API
        try{
          let csrf='';
          try{
            const g=await fetch(API_BASE+'/add/', {credentials:'include'});
            const txt=await g.text();
            const m=txt.match(/name=['"]csrfmiddlewaretoken['"] value=['"]([^'"]+)['"]/);
            if(m) csrf=m[1];
            const ck=document.cookie.match(/csrftoken=([^;]+)/);
            if(ck) csrf=decodeURIComponent(ck[1]);
          }catch(e){}
          const fd=new FormData();
          fd.append('link', link);
          fd.append('hp_website','');
          if(csrf) fd.append('csrfmiddlewaretoken', csrf);
          const r2=await fetch(API_BASE+'/add/', {
            method:'POST',
            body: fd,
            credentials:'include',
            headers: csrf ? {'X-CSRFToken': csrf, 'X-Requested-With':'XMLHttpRequest'} : {'X-Requested-With':'XMLHttpRequest'}
          });
          const u2=r2.url||'';
          if(u2.includes('result=duplicate') || u2.includes('duplicate')){
            status.textContent='Такая ссылка уже предложена';
            status.style.color='#e14425';
          } else if(u2.includes('result=in_db') || u2.includes('in_db')){
            status.textContent='Такой концерт уже в базе';
            status.style.color='#e14425';
          } else if(r2.ok || u2.includes('result=added') || u2.includes('added')){
            status.textContent='Ссылка на событие отправлена, спасибо!';
            status.style.color='#2f9e44';
            inp.value='';
          } else {
            status.textContent='Ссылка на событие отправлена, спасибо!';
            status.style.color='#2f9e44';
            inp.value='';
          }
        }catch(e2){
          status.textContent='Нет соединения, попробуйте позже';
          status.style.color='#e14425';
        }
      }
    });
  }
  els.calOverlay.addEventListener('click', closeCalendar);
  els.sheetOverlay.addEventListener('click', closeSheet);
  $('.sheet__close')?.addEventListener('click', closeSheet);
  // «Показать все ближайшие» из пустого поиска: сначала сбросить запрос,
  // иначе applyFilter снова уведёт в timelineMode='search' с тем же пустым результатом
  $('#btn-show-all').addEventListener('click',()=>{
    state.query='';
    if(els.searchInput){ els.searchInput.value=''; const sc=$('#search-clear'); if(sc) sc.style.display='none'; }
    openTimeline('upcoming');
  });
  const btnPropose=document.getElementById('btn-propose');
  if(btnPropose) btnPropose.addEventListener('click',()=>switchTab('add'));
  const searchClear=$('#search-clear');
  const updateSearchClear=()=>{ if(searchClear) searchClear.style.display = els.searchInput.value ? '' : 'none'; };
  let _searchTimer=null;
  els.searchInput.addEventListener('input', e=>{
    state.query=e.target.value;
    updateSearchClear();
    applyFilter();
    const _q=state.query.trim();
    if(_searchTimer) clearTimeout(_searchTimer);
    if(_q.length<2){ state.searchResults=null; return; }
    _searchTimer=setTimeout(async ()=>{
      try{
        const _res = await fetchJSON(`${API_BASE}/api/concerts/?${cityQuery()}&q=${encodeURIComponent(_q)}&short=1&limit=50`);
        if(state.query.trim()!==_q) return;
        const _raw = Array.isArray(_res) ? _res : ((_res && _res.results) || []);
        state.searchResults = _raw.map(normalizeApiConcert).filter(c=>c.slug && c.date);
        applyFilter();
      }catch(err){ console.warn('search fetch failed', err); }
    }, 300);
  });
  els.searchInput.addEventListener('change', ()=>{ const _q=state.query.trim(); if(_q.length<2) return; if(_searchTimer) clearTimeout(_searchTimer); _searchTimer=setTimeout(async ()=>{ try{ const _res = await fetchJSON(`${API_BASE}/api/concerts/?${cityQuery()}&q=${encodeURIComponent(_q)}&short=1&limit=50`); if(state.query.trim()!==_q) return; const _raw = Array.isArray(_res) ? _res : ((_res && _res.results) || []); state.searchResults = _raw.map(normalizeApiConcert).filter(c=>c.slug && c.date); applyFilter(); }catch(err){ console.warn('search fetch failed', err); } }, 300); });
  if(searchClear) searchClear.addEventListener('click', ()=>{
    els.searchInput.value='';
    state.query='';
    state.searchResults=null;
    updateSearchClear();
    applyFilter();
    try{ els.searchInput.focus({preventScroll:true}); }catch(e){ els.searchInput.focus(); }
  });
  updateSearchClear();
  els.calendarInner.addEventListener('dblclick', openCalendar);
  // лайки: делегированный клик по сердечкам (карточки — ссылки, переход отменяем)
  document.addEventListener('click', function(e){
    const heart = e.target && e.target.closest ? e.target.closest('.card-like[data-id], .sheet-like[data-id], .detail__like[data-id]') : null;
    if(!heart) return;
    e.preventDefault();
    e.stopPropagation();
    toggleLike(heart.getAttribute('data-id'), heart);
  });
  // лайки в балунах Яндекс-карты: перехватываем в capture-фазе раньше site-обработчика
  // (site шлёт POST на same-origin /like/ — с github.io он не сработает)
  document.addEventListener('click', function(e){
    let blike=null;
    try{ blike = e.target && e.target.closest ? e.target.closest('.pl-map-balloon__like[data-like-id]') : null; }catch(err){}
    if(!blike) return;
    e.preventDefault();
    e.stopPropagation();
    if(!state.hasAccount) return;
    toggleLike(blike.getAttribute('data-like-id'), blike);
  }, true);
  // свайп влево-вправо как назад/вперед убран на страницах приложения (мешал листать слайдеры/карту)
  document.addEventListener('keydown', e=>{ if(e.key==='Escape'){ closeSheet(); closeCalendar(); try{ closeCityDropdown(); closeSectionsDropdown(); }catch(err){} }});
  window.addEventListener('resize', ()=>{ try{ syncTimelineStickyOffsets(); }catch(e){} });
  window.addEventListener('popstate', e=>{
    if(e.state && e.state.detail){ openDetail(e.state.detail, false); return; }
    if(state.detailSlug){ closeDetail(false); return; }
    if(e.state && e.state.timeline) openTimeline(e.state.timeline);
  });
  window.addEventListener('hashchange', ()=>{
    const m = location.hash.match(/^#\/event\/([^\/]+)\/?$/);
    if(m && m[1] && m[1]!==state.detailSlug) openDetail(m[1], false);
    else if(!m && state.detailSlug) closeDetail(false);
  });
}

(async function boot(){
  wire();
  try{ if(document.fonts && document.fonts.ready) document.fonts.ready.then(syncTimelineStickyOffsets); }catch(e){}
  // Вертикаль афиши — ДО loadData: выбор из localStorage (дефолт «Концерты»)
  // должен фильтровать первый же пул, иначе «Все/Театры/Кино» не применялись
  // до первого открытия карты (initAfishaControls вызывался только оттуда).
  try{ initAfishaControls(); }catch(e){}
  // календарь в хедере сразу красный (feed активен)
  switchTab('feed', true);
  // город как на сайте: запомненный — сразу; иначе дефолт + фоновая геопроверка
  state.city = resolveStoredCity();
  // «сегодня» в поясе города (Москва +3, Ижевск +4) — бэкенд потом уточнит своим today
  state.todayISO = cityTodayISO();
  updateCityUI();
  renderCityDropdown();
  updateSectionsUI();
  renderCalendarStrip();
  renderSliderSkeletons();
  // справочник городов фоном — подтянет названия/счётчики в дропдаун
  loadCities().then(function(){
    updateCityUI(); renderCityDropdown();
    if(state.tab==='cities'){ try{ renderCitiesPage(); }catch(e){} }
  }).catch(function(){});
  // insets VK — в фоне, first paint их не ждёт
  (async()=>{
    try{
      const vk = await whenBridge(4000);
      if(!vk) return;
      const cfg = await vk.send('VKWebAppGetConfig');
      if(cfg && cfg.insets){
        document.documentElement.style.setProperty('--vk-inset-top', (cfg.insets.top||0)+'px');
        document.documentElement.style.setProperty('--vk-inset-bottom', (cfg.insets.bottom||0)+'px');
      }
      vk.subscribe(function(e){
        if(e.detail && e.detail.type==='VKWebAppUpdateConfig'){
          const ins=e.detail.data && e.detail.data.insets;
          if(ins){
            document.documentElement.style.setProperty('--vk-inset-top', (ins.top||0)+'px');
            document.documentElement.style.setProperty('--vk-inset-bottom', (ins.bottom||0)+'px');
            // инсеты приехали поздно — пересчитать карту, если она открыта
            try{ if(state.tab==='map'){ window.dispatchEvent(new Event('resize')); refreshMapMarkers(); } }catch(err){}
          }
        }
      });
    }catch(e){}
  })();
  await loadData();
  renderCalendarStrip();
  applyFilter();
  // гео-автоопределение как на сайте: только если город не выбирали вручную
  // (нет pl_city) и только раз за сессию; диплинк на деталку не перебиваем
  try{
    const stored = localStorage.getItem(CITY_LS_KEY);
    // tried — общий с сайтом localStorage-флаг: если гео уже спрашивали
    // на сайте (или отказ сохранён в nearby_geo_denied), не показываем
    // системный диалог повторно при запуске мини-аппа.
    const tried = localStorage.getItem(CITY_GEO_ASKED_KEY) || localStorage.getItem(CITY_GEO_TRIED_KEY);
    const denied = localStorage.getItem(LOCATION_DENIED_KEY) === '1';
    const hasDeepLink = /^#\/event\//.test(location.hash||'');
    if(!stored && !tried && !denied && !hasDeepLink){
      try{
        localStorage.setItem(CITY_GEO_ASKED_KEY, String(Date.now()));
        localStorage.setItem(CITY_GEO_TRIED_KEY, '1');
      }catch(e){}
      detectGeoCity().then(function(slug){
        if(slug && slug!==state.city && !state.detailSlug) switchCity(slug);
      });
    }
  }catch(e){}
  // deep-link на деталку: #/event/<slug>/
  try{
    const m = location.hash.match(/^#\/event\/([^\/]+)\/?$/);
    if(m && m[1]){ openDetail(m[1], false); return; }
  }catch(e){}
  const params=new URLSearchParams(location.search);
  const tab=params.get('tab')||params.get('vk_tab');
  if(tab==='map') switchTab('map');
  else if(tab==='add') switchTab('add');
  else if(tab==='cities') switchTab('cities');
  else {
    // уже на feed, но header active нужно обновить после load
    $$('.pl-header-link').forEach(a=>{
      const isActive = a.dataset.nav==='calendar';
      a.classList.toggle('active', isActive);
    });
  }
  try{ const vk = await whenBridge(1500); if(vk) await vk.send('VKWebAppGetLaunchParams'); }catch(e){}
  // глобальный catch для TLS ошибок — не роняем приложение
  window.addEventListener('unhandledrejection', function(e){
    console.warn('unhandled', e.reason);
    if(String(e.reason).includes('Cannot connect to API') || String(e.reason).includes('socket disconnected')){
      toast('Нет соединения с сервером, показаны сохранённые данные');
      e.preventDefault();
    }
  });
})();
