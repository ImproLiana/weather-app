const temperature = document.querySelector('.temperature');
const description = document.querySelector('.description');
const days = document.querySelectorAll('.day');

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
  } catch (error) {
    description.textContent = 'Не удалось загрузить погоду';
  }
}

loadWeather(59.94, 30.31);
