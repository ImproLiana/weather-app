const temperature = document.querySelector('.temperature');
const description = document.querySelector('.description');
const days = document.querySelectorAll('.day');

const form = document.querySelector('form');
const cityInput = document.querySelector('#city');
const title = document.querySelector('.weather h2');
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

async function loadWeather(latitude, longitude) {
  description.textContent = 'Загружаем погоду…';
  forecast.hidden = true;
  temperature.textContent = '— °C';
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}`
    + '&current=temperature_2m,weather_code'
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min'
    + '&timezone=auto&forecast_days=3';

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Ошибка запроса');

    const data = await response.json();
    const current = data.current;
    const daily = data.daily;

    temperature.textContent = Math.round(current.temperature_2m) + ' °C';
    description.textContent = getWeatherInfo(current.weather_code)[1];

    for (let i = 0; i < days.length; i++) {
      const [icon, text] = getWeatherInfo(daily.weather_code[i]);
      const max = Math.round(daily.temperature_2m_max[i]);
      const min = Math.round(daily.temperature_2m_min[i]);

      days[i].querySelector('.icon').textContent = icon;
      days[i].querySelector('.condition').textContent = text;
      days[i].querySelector('.degrees').innerHTML = `<strong>${max} °C</strong> / ${min} °C`;
    }
    forecast.hidden = false;
  } catch (error) {
    description.textContent = 'Не удалось загрузить погоду';
  }
}

function showCityForm() {
  form.hidden = false;
  title.textContent = 'Выберите город';
  description.textContent = 'Не удалось определить местоположение';
}

if (navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(position => {
    loadWeather(position.coords.latitude, position.coords.longitude);
  }, showCityForm, { timeout: 10000 });
} else {
  showCityForm();
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;

  const button = form.querySelector('button');
  button.disabled = true;
  description.textContent = 'Ищем город…';
  forecast.hidden = true;
  temperature.textContent = '— °C';
  title.textContent = 'Выберите город';

  try {
    const url = 'https://geocoding-api.open-meteo.com/v1/search?name='
      + encodeURIComponent(city) + '&count=1&language=ru';
    const response = await fetch(url);
    if (!response.ok) throw new Error('Ошибка поиска');

    const data = await response.json();
    if (!data.results || !data.results.length) {
      description.textContent = 'Город не найден';
      return;
    }

    const place = data.results[0];
    title.textContent = place.name;
    await loadWeather(place.latitude, place.longitude);
  } catch (error) {
    description.textContent = 'Не удалось найти город. Попробуйте ещё раз';
  } finally {
    button.disabled = false;
  }
});
