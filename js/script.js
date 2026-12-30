const names = [
  '',
  'Ясно',
  'Ясно',
  'Ясно',
  'Облачно',
  'Дождь',
  'Снег',
  'Гроза',
  'Туман',
];
let tab = 0,
  data;
const round = Math.round,
  deg = (x) => round(x) + '°',
  text = (id, v) => ($(id).textContent = v);
function icon(n, size = 28) {
  let shape =
    n === 3
      ? '<path d="M25 22A13 13 0 0 1 11 5a12 12 0 1 0 14 17" fill="white"/>'
      : n <= 2
        ? '<circle cx="16" cy="16" r="7" fill="#ffdb72"/>' +
          Array.from(
            { length: 8 },
            (_, i) =>
              '<path d="M16 2v4" stroke="#ffdb72" stroke-width="2" transform="rotate(' +
              45 * i +
              ' 16 16)"/>',
          ).join('')
        : '<path fill="white" d="M7 20a6 6 0 0 1 0-12 9 9 0 0 1 17 2 5 5 0 0 1 1 10Z"/>';
  if (n === 6)
    shape =
      '<path stroke="white" stroke-width="1.6" d="' +
      [
        'M16 1v30M3 8l26 16M3 24L29 8',
        'M12 5l4 4 4-4M12 27l4-4 4 4M4 13l6-1-2-6M24 26l-2-6 6-1M4 19l6 1-2 6M24 6l-2 6 6 1',
      ].join('') +
      '"/>';
  if (n === 5 || n === 8)
    shape +=
      '<path stroke="#74e1ff" stroke-width="2" d="' +
      (n === 5 ? 'M10 22l-3 6m11-6-4 8m11-8-3 6' : 'M5 24h22M8 28h17') +
      '"/>';
  if (n === 7)
    shape += '<path fill="#ffe071" d="M15 16h6l-5 7h5L10 32l4-7h-4Z"/>';
  return (
    '<svg viewBox="0 0 32 32" width="' +
    size +
    '" height="' +
    size +
    '">' +
    shape +
    '</svg>'
  );
}
function kind(c, day = 1) {
  return c < 2
    ? day
      ? 1
      : 3
    : c <= 3
      ? 4
      : c <= 48
        ? 8
        : c < 70
          ? 5
          : c < 80 || c === 85 || c === 86
            ? 6
            : c < 90
              ? 5
              : 7;
}
async function live(c) {
  const url =
    'https://api.open-meteo.com/v1/forecast?latitude=' +
    c.latitude +
    '&longitude=' +
    c.longitude +
    '&timezone=auto&wind_speed_unit=ms&forecast_days=10&current=temperature_2m,weather_code,is_day,apparent_temperature,wind_speed_10m,wind_direction_10m,wind_gusts_10m,relative_humidity_2m,dew_point_2m,pressure_msl,cloud_cover&hourly=temperature_2m,weather_code,is_day,precipitation_probability,wind_speed_10m,visibility,uv_index&daily=temperature_2m_min,temperature_2m_max,weather_code,precipitation_probability_max,sunrise,sunset,precipitation_sum';
  let res = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    cache: 'no-store',
  });
  if (!res.ok) throw Error();
  let j = await res.json(),
    x = j.current,
    y = j.hourly,
    d = j.daily,
    k = y.time.findIndex((v) => v.slice(0, 13) === x.time.slice(0, 13));
  if (
    k < 0 ||
    !Number.isFinite(x.temperature_2m) ||
    d.time.length < 10 ||
    y.time.length < k + 24
  )
    throw Error();
  let hours = y.time
    .slice(k, k + 24)
    .map((v, i) => [
      v.slice(11, 13),
      y.temperature_2m[k + i],
      kind(y.weather_code[k + i], y.is_day[k + i]),
      y.precipitation_probability[k + i],
      round(y.wind_speed_10m[k + i]),
    ]);
  let days = d.time.map((v, i) => [
    kind(d.weather_code[i]),
    d.temperature_2m_min[i],
    d.temperature_2m_max[i],
    d.precipitation_probability_max[i],
  ]);
  return {
    a: x.temperature_2m,
    n: kind(x.weather_code, x.is_day),
    night: !x.is_day,
    hours,
    days,
    date: d.time[0],
    clock: x.time.slice(11),
    feels: x.apparent_temperature,
    wind: round(x.wind_speed_10m),
    gust: round(x.wind_gusts_10m),
    dir: x.wind_direction_10m,
    rh: x.relative_humidity_2m,
    dew: x.dew_point_2m,
    pressure: round(x.pressure_msl * 0.75006),
    vis: Math.round(y.visibility[k] / 100) / 10,
    uv: round(y.uv_index[k]),
    water: d.precipitation_sum[0],
    rise: d.sunrise[0]?.slice(11) || '—',
    set: d.sunset[0]?.slice(11) || '—',
    cloud: x.cloud_cover,
  };
}
const thumb = document.createElement('canvas');
thumb.width = 300;
thumb.height = 180;
const ctx = thumb.getContext('2d');
ctx.globalAlpha = 0.4;
ctx.drawImage(clouds, 0, 0, 300, 180);
const cloudImage = thumb.toDataURL();
function hours() {
  $('#hours').innerHTML = data.hours
    .map(
      ([time, a, n, p, v], i) =>
        '<div class="hour">' +
        (i ? time : 'Сейчас') +
        icon(n, 23) +
        '<span class="blue">' +
        (p ? p + ' %' : ' ') +
        '</span><b>' +
        [deg(a), p + '%', v + ' м/с'][tab] +
        '</b></div>',
    )
    .join('');
  document
    .querySelectorAll('nav button')
    .forEach((b, i) => b.classList.toggle('active', i === tab));
}
function dial(angle, value, unit, compass) {
  let ticks = '';
  for (let i = 0; i < 72; i++)
    if (compass || i < 27 || i > 45)
      ticks +=
        '<path d="M50 2v' +
        (i % 6 ? 5 : 9) +
        '" stroke="white" opacity=".42" transform="rotate(' +
        i * 5 +
        ' 50 50)"/>';
  return (
    '<div class="dial"><svg viewBox="0 0 100 100">' +
    ticks +
    '<path d="M50 1v22" stroke="white" stroke-width="3" transform="rotate(' +
    angle +
    ' 50 50)"/>' +
    (compass
      ? '<g fill="white" font-size="10" text-anchor="middle"><text x="50" y="21">С</text><text x="50" y="86">Ю</text><text x="17" y="54">З</text><text x="83" y="54">В</text></g>'
      : '') +
    '</svg><b>' +
    value +
    '<br><small>' +
    unit +
    '</small></b></div>'
  );
}
function render() {
  let d = data;
  scene = d.n;
  night = d.night;
  const minutes = (time) =>
    Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  if (d.set && d.n === 1 && Math.abs(minutes(d.set) - minutes(d.clock)) < 40)
    scene = 2;
  draw();
  $('#hours').scrollLeft = 0;
  text('h1', activeCity.name);
  text('#temp', deg(d.a));
  $('#summary').innerHTML =
    names[d.n] +
    ' · Ощущается как ' +
    deg(d.feels) +
    '<br>Макс.: ' +
    deg(d.days[0][2]) +
    '  Мин.: ' +
    deg(d.days[0][1]);
  hours();
  let min = Math.min(...d.days.map((x) => x[1])),
    max = Math.max(...d.days.map((x) => x[2])),
    scale = 100 / (max - min || 1);
  $('#week').innerHTML =
    '<label>▦　Прогноз на 10 дней</label>' +
    d.days
      .map(
        ([n, l, h, p], i) =>
          '<div class="day"><span>' +
          (i
            ? ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][
                (new Date(d.date).getUTCDay() + i) % 7
              ]
            : 'Сегодня') +
          '</span><span class="blue">' +
          icon(n, 19) +
          (p ? p + '%' : '') +
          '</span><span class="low">' +
          deg(l) +
          '</span><i><em style="margin-left:' +
          (l - min) * scale +
          '%;width:' +
          Math.max(3, (h - l) * scale) +
          '%"></em></i>' +
          deg(h) +
          '</div>',
      )
      .join('');
  function card(id, label, body, foot = '') {
    $('#' + id).innerHTML =
      '<label>' +
      label +
      '</label>' +
      body +
      (foot ? '<p>' + foot + '</p>' : '');
  }
  const big = (x) => '<strong>' + x + '</strong>',
    bar = (v, bg) =>
      '<div class="line" style="background:' +
      bg +
      '"><i style="left:' +
      Math.min(96, v) +
      '%"></i></div>';
  card(
    'feel',
    '♨　Ощущ. как',
    big(deg(d.feels)) +
      '<b>Фактически: ' +
      deg(d.a) +
      '</b>' +
      bar(
        Math.max(0, 50 + (d.feels - d.a) * 4),
        'linear-gradient(90deg,#6bd3ff,#fde0af)',
      ),
    'Разница: ' + deg(Math.abs(d.a - d.feels)),
  );
  card(
    'wind',
    '≋　Ветер',
    dial(d.dir, d.wind, 'м/с', true),
    'Порывы: ' + d.gust + ' м/с',
  );
  card(
    'pressure',
    '◴　Давление',
    dial((d.pressure - 760) * 3, d.pressure, 'мм рт. ст.'),
  );
  card(
    'humidity',
    '◌　Влажность',
    big(d.rh + ' %'),
    'Точка росы: ' + deg(d.dew),
  );
  card(
    'water',
    '♧　Осадки',
    big(d.water + ' мм'),
    'За сегодня · вероятность ' + d.days[0][3] + '%',
  );
  card(
    'sight',
    '◉　Видимость',
    big(d.vis + ' км'),
    'Облачность: ' + d.cloud + '%',
  );
  card(
    'average',
    '↗　В среднем',
    big(deg(d.days.reduce((s, v) => s + v[2], 0) / 10)),
    'Средний максимум на 10 дней',
  );
  card(
    'uv',
    '☀　УФ-индекс',
    big(d.uv) +
      '<b>' +
      (d.uv < 3
        ? 'Низкий'
        : d.uv < 6
          ? 'Умеренный'
          : d.uv < 8
            ? 'Высокий'
            : 'Очень высокий') +
      '</b>' +
      bar(
        d.uv * 9,
        'linear-gradient(90deg,#66ed92,#fff449,orange,#ff4991,#b75aff)',
      ),
  );
  let phase =
    ((Date.parse(d.date + 'T12:00Z') - Date.parse('2000-01-06T18:14Z')) /
      86400000 /
      29.53059) %
    1;
  card(
    'moon',
    phase > 0.5 ? 'Убывающая луна' : 'Растущая луна',
    '<div class="moon"></div>',
    'Освещено ≈ ' + round(50 - 50 * Math.cos(phase * 6.283)) + ' %',
  );
  $('.moon').style.boxShadow =
    'inset ' +
    (phase > 0.5 ? -1 : 1) * round(65 * Math.abs(phase - 0.5) * 2) +
    'px 0 9px #16283ee0';
  card(
    'sun',
    '☼　Восход',
    big(d.rise || '—') +
      '<svg viewBox="0 0 150 56" style="height:38%;margin:auto"><path d="M0 39H150" stroke="#ffffff70"/><path d="M0 54Q75 -40 150 54" stroke="#ffde92" stroke-width="3" fill="none"/></svg>',
    'Закат: ' + (d.set || '—'),
  );
  let vals = d.hours.map((v) => v[1]),
    lo = Math.min(...vals),
    hi = Math.max(...vals),
    points = vals.map((v, i) => [
      i * 12 + 12,
      141 - (90 * (v - lo)) / (hi - lo || 1),
    ]);
  $('#chart').innerHTML =
    '<label>⌁　Температура · 24 часа</label>' +
    big(deg(lo) + ' … ' + deg(hi)) +
    '<svg viewBox="0 0 300 190"><defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="#65daff" stop-opacity=".5"/><stop offset="1" stop-color="#65daff" stop-opacity="0"/></linearGradient></defs><path d="M12 160L' +
    points.join(' ') +
    'L288 160Z" fill="url(#fill)"/><polyline points="' +
    points.join(' ') +
    '" fill="none" stroke="#87e5ff" stroke-width="3"/>' +
    points
      .map(([x, y], i) =>
        i % 5
          ? ''
          : '<circle cx="' +
            x +
            '" cy="' +
            y +
            '" r="4" fill="white"/><g text-anchor="middle" fill="white" font-size="14"><text x="' +
            x +
            '" y="' +
            (y - 14) +
            '">' +
            deg(vals[i]) +
            '</text><text x="' +
            x +
            '" y="185">' +
            d.hours[i][0] +
            ':00</text></g>',
      )
      .join('') +
    '</svg>';
  $('#note').innerHTML =
    'Прогноз на ' +
    d.date +
    ' · ' +
    d.clock +
    ' · <a href="https://open-meteo.com/">Open-Meteo</a>';
}

$('nav').onclick = (e) => {
  if (data && e.target.tagName === 'BUTTON') {
    tab = +e.target.dataset.tab;
    hours();
  }
};
$('#panel').onclick = () => document.body.classList.toggle('toggle');
const refreshButton = $('#refresh');
const title = $('h1');
const description = $('#summary');
const form = $('form');
const cityInput = $('#city');
function showCityForm() {
  if (activeCity) return;
  description.textContent = 'Введите город вручную';
  if (innerWidth <= 1000) document.body.classList.add('toggle');
}
function updateButton(city, d) {
  const row = cityButtons.children[cities.indexOf(city)];
  if (!row) return;
  const button = row.querySelector('.city');
  const colors = palette[d.night ? 3 : d.n];
  button.style.background =
    'linear-gradient(#14253a22,#10263c77),url(' +
    cloudImage +
    ') center / cover,linear-gradient(130deg,' +
    colors[0] +
    ',' +
    colors[1] +
    ')';
  button.innerHTML =
    '<strong>' +
    deg(d.a) +
    '</strong><b></b>' +
    d.clock +
    '<small>' +
    names[d.n] +
    '<span>↑ ' +
    deg(d.days[0][2]) +
    ' ↓ ' +
    deg(d.days[0][1]) +
    '</span></small>';
  button.querySelector('b').textContent = city.name;
}
async function loadWeather(city) {
  const id = ++weatherRequest;
  refreshButton.disabled = true;
  $('.grid').hidden = true;
  text('#temp', '');
  text('#note', '');
  description.textContent = 'Загружаем погоду…';
  try {
    const result = await live(city);
    if (id !== weatherRequest) return;
    data = result;
    updateButton(city, data);
    render();
    $('.grid').hidden = false;
  } catch (error) {
    if (id === weatherRequest)
      description.textContent =
        'Не удалось загрузить погоду. Нажмите «Обновить».';
  } finally {
    if (id === weatherRequest) refreshButton.disabled = false;
  }
}
async function loadOtherCities() {
  for (const city of cities) {
    if (city === activeCity) continue;
    try {
      const result = await live(city);
      if (city !== activeCity) updateButton(city, result);
    } catch (error) {
      console.warn('Прогноз недоступен', city.name);
    }
  }
}
const cityList = document.querySelector('#cities');
const cityError = document.querySelector('#city-error');
const cityButtons = document.querySelector('.city-buttons');
const cities = [];
let activeCity = null;
let weatherRequest = 0;
let places = [];
let timer;
let requestId = 0;

refreshButton.addEventListener('click', () => {
  if (activeCity) loadWeather(activeCity);
  loadOtherCities();
});

function selectCity(city) {
  activeCity = city;
  saveCities();
  title.textContent = city.name;
  for (let i = 0; i < cities.length; i++) {
    cityButtons.children[i].querySelector('.city').setAttribute('aria-pressed', cities[i] === city);
  }
  loadWeather(city);
  if (innerWidth <= 1000) document.body.classList.remove('toggle');
}

function addCity(city) {
  const existing = cities.find((item) => item.id === city.id);
  if (existing) {
    selectCity(existing);
    return;
  }

  createCityButton(city);
  if (city.id === 'gps' && activeCity) {
    loadOtherCities();
    saveCities();
  } else {
    selectCity(city);
  }
}

function createCityButton(city) {
  cities.push(city);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'city';
  button.textContent = city.name;
  button.title = fullName(city);
  button.addEventListener('click', () => selectCity(city));
  button.setAttribute('aria-pressed', false);
  const row = document.createElement('div');
  row.className = 'city-row';
  row.append(button);
  if (city.id !== 'gps') {
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove-city';
    remove.title = 'Удалить из избранного: ' + fullName(city);
    remove.setAttribute('aria-label', remove.title);
    remove.textContent = '×';
    remove.onclick = () => removeCity(city);
    row.append(remove);
  }
  cityButtons.append(row);
}

function removeCity(city) {
  const index = cities.indexOf(city);
  if (index < 0) return;
  cities.splice(index, 1);
  cityButtons.children[index].remove();

  if (city !== activeCity) {
    saveCities();
  } else if (cities.length) {
    selectCity(cities[index] || cities[index - 1]);
  } else {
    weatherRequest++;
    activeCity = null;
    saveCities();
    refreshButton.disabled = true;
    $('.grid').hidden = true;
    text('h1', 'Погода');
    text('#temp', '');
    text('#note', '');
    scene = 4;
    night = false;
    draw();
    showCityForm();
    cityInput.focus();
  }
}

function saveCities() {
  try {
    const data = { cities, activeId: activeCity?.id };
    localStorage.setItem('weatherCities', JSON.stringify(data));
  } catch (error) {
    console.warn('Не удалось сохранить города', error);
  }
}

function restoreCities() {
  try {
    const data = JSON.parse(localStorage.getItem('weatherCities'));
    if (!data || !Array.isArray(data.cities)) return;

    for (const city of data.cities) {
      if (!city || !city.name || !city.id) continue;
      if (!Number.isFinite(city.latitude) || !Number.isFinite(city.longitude))
        continue;
      if (!cities.some((item) => item.id === city.id)) createCityButton(city);
    }

    if (cities.length) {
      const selected = cities.find((city) => city.id === data.activeId);
      selectCity(selected || cities[0]);
    }
  } catch (error) {
    console.warn('Не удалось восстановить города', error);
  }
}

restoreCities();
loadOtherCities();

if (!activeCity && navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(
    (position) => {
      addCity({
        id: 'gps',
        name: 'Текущее местоположение',
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
    },
    showCityForm,
    { timeout: 10000 },
  );
} else if (!activeCity) {
  showCityForm();
}

function fullName(place) {
  return [place.name, place.admin1, place.country].filter(Boolean).join(', ');
}

async function searchCities(city) {
  const id = ++requestId;
  cityError.textContent = 'Ищем город…';
  try {
    const url =
      'https://geocoding-api.open-meteo.com/v1/search?name=' +
      encodeURIComponent(city) +
      '&count=10&language=ru';
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Ошибка поиска');

    const data = await response.json();
    if (id !== requestId) return;

    places = (data.results || []).filter((place) =>
      place.feature_code?.startsWith('PPL'),
    );
    cityList.innerHTML = '';
    for (const place of places) {
      const option = document.createElement('option');
      option.value = fullName(place);
      cityList.append(option);
    }

    cityError.textContent = places.length ? '' : 'Город не найден';
    return places;
  } catch (error) {
    if (id === requestId)
      cityError.textContent = 'Ошибка поиска. Попробуйте ещё раз';
  }
}

cityInput.addEventListener('input', () => {
  clearTimeout(timer);
  requestId++;
  cityError.textContent = '';
  const city = cityInput.value.trim();
  if (places.some((place) => fullName(place) === city)) return;

  places = [];
  cityList.innerHTML = '';
  if (city.length >= 2) {
    timer = setTimeout(() => searchCities(city), 300);
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearTimeout(timer);
  const city = cityInput.value.trim();
  if (city.length < 2) {
    cityError.textContent = 'Введите хотя бы две буквы';
    return;
  }

  if (!places.length && !(await searchCities(city))) return;
  if (!places.length) return;

  const matches = places.filter(
    (place) =>
      fullName(place) === city ||
      place.name.toLowerCase() === city.toLowerCase(),
  );
  if (matches.length !== 1) {
    cityError.textContent = 'Выберите город из списка';
    return;
  }

  addCity(matches[0]);
  cityInput.value = '';
  cityError.textContent = '';
  cityList.innerHTML = '';
  places = [];
});
