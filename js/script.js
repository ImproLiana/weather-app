const refreshButton = document.querySelector('#refresh');
const temperature = document.querySelector('.temperature');
const description = document.querySelector('.description');
const days = document.querySelector('.days');
const hours = document.querySelector('.hours');

const form = document.querySelector('form');
const cityInput = document.querySelector('#city');
const title = document.querySelector('.weather h2');
const details = document.querySelector('.details');
const forecast = document.querySelector('.forecast');

function getWeatherInfo(code) {
  if (code === 0) return ['☀️', 'Ясно'];
  if (code === 1 || code === 2) return ['🌤️', 'Малооблачно'];
  if (code === 3) return ['☁️', 'Пасмурно'];
  if (code === 45 || code === 48) return ['🌫️', 'Туман'];
  if (code >= 51 && code <= 57) return ['🌧️', 'Морось'];
  if (code >= 61 && code <= 67) return ['🌧️', 'Дождь'];
  if (code >= 80 && code <= 82) return ['🌧️', 'Ливень'];
  if ([71, 73, 75, 77, 85, 86].includes(code)) return ['🌨️', 'Снег'];
  if (code >= 95) return ['⛈️', 'Гроза'];
  return ['—', 'Нет данных'];
}

function showDetails(current, daily) {
  function show(id, value, unit) {
    document.getElementById(id).textContent = Number.isFinite(value) ? value + unit : '—';
  }

  show('feels', current.apparent_temperature, ' °C');
  show('wind', current.wind_speed_10m, ' м/с');
  show('gusts', current.wind_gusts_10m, ' м/с');
  show('humidity', current.relative_humidity_2m, ' %');
  show('clouds', current.cloud_cover, ' %');
  show('uv', current.uv_index, '');
  show('dew', current.dew_point_2m, ' °C');
  show('precipitation', daily.precipitation_sum?.[0], ' мм');

  const pressure = current.pressure_msl;
  const visibility = current.visibility;
  show('pressure', pressure == null ? null : Math.round(pressure * 0.75006), ' мм рт. ст.');
  show('visibility', visibility == null ? null : Math.round(visibility / 100) / 10, ' км');

  document.getElementById('sunrise').textContent = daily.sunrise?.[0]?.slice(11, 16) || '—';
  document.getElementById('sunset').textContent = daily.sunset?.[0]?.slice(11, 16) || '—';
  details.hidden = false;
}

function chance(value) {
  return Number.isFinite(value) ? value + '%' : '—';
}

function showHours(hourly, time) {
  const start = hourly.time.indexOf(time.slice(0, 13) + ':00');
  if (start < 0 || start + 24 > hourly.time.length) throw new Error('Нет прогноза на сутки');

  hours.innerHTML = '';
  for (let i = start; i < start + 24; i++) {
    const [icon, text] = getWeatherInfo(hourly.weather_code[i]);
    const night = !hourly.is_day[i] && hourly.weather_code[i] <= 1;
    const temp = hourly.temperature_2m[i];
    const hour = document.createElement('div');
    hour.className = 'hour';
    hour.innerHTML = `
      <b>${hourly.time[i].slice(11, 16)}</b>
      <span role="img" aria-label="${text}" title="${text}">${night ? '🌙' : icon}</span>
      <small>Осадки ${chance(hourly.precipitation_probability[i])}</small>
      <strong>${Number.isFinite(temp) ? Math.round(temp) + ' °C' : '—'}</strong>`;
    hours.append(hour);
  }
  hours.scrollLeft = 0;
}

function showDays(daily) {
  days.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const max = daily.temperature_2m_max[i];
    const min = daily.temperature_2m_min[i];
    if (!Number.isFinite(max) || !Number.isFinite(min)) throw new Error('Неполный прогноз');

    const date = new Date(daily.time[i] + 'T12:00');
    const label = date.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' });
    const [icon, text] = getWeatherInfo(daily.weather_code[i]);
    const day = document.createElement('article');
    day.className = 'day';
    day.innerHTML = `
      <h3>${i === 0 ? 'Сегодня' : i === 1 ? 'Завтра' : label}</h3>
      <p class="icon" aria-hidden="true">${icon}</p>
      <p>${text}</p>
      <small>Осадки ${chance(daily.precipitation_probability_max[i])}</small>
      <p class="degrees"><strong>${Math.round(max)} °C</strong> / ${Math.round(min)} °C</p>`;
    days.append(day);
  }
}

async function loadWeather(latitude, longitude) {
  const id = ++weatherRequest;
  refreshButton.disabled = true;
  description.textContent = 'Загружаем погоду…';
  forecast.hidden = true;
  details.hidden = true;
  temperature.textContent = '— °C';
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}`
    + '&current=temperature_2m,weather_code'
    + ',apparent_temperature,wind_speed_10m,wind_gusts_10m,relative_humidity_2m'
    + ',pressure_msl,cloud_cover,visibility,uv_index,dew_point_2m,is_day,wind_direction_10m'
    + '&wind_speed_unit=ms'
    + '&daily=sunrise,sunset,precipitation_sum,weather_code,temperature_2m_max,temperature_2m_min'
    + ',precipitation_probability_max'
    + '&hourly=temperature_2m,weather_code,precipitation_probability,is_day'
    + '&timezone=auto&forecast_days=10';

  try {
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Ошибка запроса');

    const data = await response.json();
    if (id !== weatherRequest) return;
    const current = data.current;
    const daily = data.daily;

    if (!Number.isFinite(current.temperature_2m)) throw new Error('Нет температуры');

    temperature.textContent = Math.round(current.temperature_2m) + ' °C';
    description.textContent = getWeatherInfo(current.weather_code)[1];

    showHours(data.hourly, current.time);
    showDays(daily);
    showDetails(current, daily);
    forecast.hidden = false;
  } catch (error) {
    if (id !== weatherRequest) return;
    temperature.textContent = '— °C';
    description.textContent = 'Не удалось загрузить погоду. Нажмите «Обновить», чтобы попробовать ещё раз.';
  } finally {
    if (id === weatherRequest) refreshButton.disabled = false;
  }
}

function showCityForm() {
  if (activeCity) return;
  description.textContent = 'Введите город вручную';
  title.textContent = 'Выберите город';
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
  if (activeCity) loadWeather(activeCity.latitude, activeCity.longitude);
});

function selectCity(city) {
  activeCity = city;
  saveCities();
  title.textContent = city.name;
  for (let i = 0; i < cities.length; i++) {
    cityButtons.children[i].setAttribute('aria-pressed', cities[i] === city);
  }
  loadWeather(city.latitude, city.longitude);
}

function addCity(city) {
  const existing = cities.find(item => item.id === city.id);
  if (existing) {
    selectCity(existing);
    return;
  }

  createCityButton(city);
  if (city.id === 'gps' && activeCity) {
    saveCities();
  } else {
    selectCity(city);
  }
}

function createCityButton(city) {
  cities.push(city);
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = city.name;
  button.title = fullName(city);
  button.addEventListener('click', () => selectCity(city));
  button.setAttribute('aria-pressed', false);
  cityButtons.append(button);
}

function saveCities() {
  try {
    const data = { cities, activeId: activeCity.id };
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
      if (!Number.isFinite(city.latitude) || !Number.isFinite(city.longitude)) continue;
      if (!cities.some(item => item.id === city.id)) createCityButton(city);
    }

    if (cities.length) {
      const selected = cities.find(city => city.id === data.activeId);
      selectCity(selected || cities[0]);
    }
  } catch (error) {
    console.warn('Не удалось восстановить города', error);
  }
}

restoreCities();

if (!activeCity && navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(position => {
    addCity({
      id: 'gps',
      name: 'Текущее местоположение',
      latitude: position.coords.latitude,
      longitude: position.coords.longitude
    });
  }, showCityForm, { timeout: 10000 });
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
    const url = 'https://geocoding-api.open-meteo.com/v1/search?name='
      + encodeURIComponent(city) + '&count=10&language=ru';
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Ошибка поиска');

    const data = await response.json();
    if (id !== requestId) return;

    places = (data.results || []).filter(place => place.feature_code.startsWith('PPL'));
    cityList.innerHTML = '';
    for (const place of places) {
      const option = document.createElement('option');
      option.value = fullName(place);
      cityList.append(option);
    }

    cityError.textContent = places.length ? '' : 'Город не найден';
    return places;
  } catch (error) {
    if (id === requestId) cityError.textContent = 'Ошибка поиска. Попробуйте ещё раз';
  }
}

cityInput.addEventListener('input', () => {
  clearTimeout(timer);
  requestId++;
  cityError.textContent = '';
  const city = cityInput.value.trim();
  if (places.some(place => fullName(place) === city)) return;

  places = [];
  cityList.innerHTML = '';
  if (city.length >= 2) {
    timer = setTimeout(() => searchCities(city), 300);
  }
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  clearTimeout(timer);
  const city = cityInput.value.trim();
  if (city.length < 2) {
    cityError.textContent = 'Введите хотя бы две буквы';
    return;
  }

  if (!places.length && !await searchCities(city)) return;
  if (!places.length) return;

  const matches = places.filter(place =>
    fullName(place) === city || place.name.toLowerCase() === city.toLowerCase()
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
