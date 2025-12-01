// Ganti dengan API key Anda
const API_KEY = '3eeb8c060f4abb7e934f20b68feb5567';

let favorites = JSON.parse(localStorage.getItem('weatherFavorites')) || [];
let currentUnit = 'metric'; // 'metric' = Celsius, 'imperial' = Fahrenheit
let autoUpdateInterval;
let currentActiveCity = 'Bandung'; // default city

// DOM Elements
const cityInput = document.getElementById('city-input');
const suggestionsList = document.getElementById('suggestions');
const searchBtn = document.getElementById('search-btn');
const favoritesDiv = document.getElementById('favorites');
const loadingDiv = document.getElementById('loading');
const currentWeatherDiv = document.getElementById('current-weather');
const forecastDiv = document.getElementById('forecast');
const themeToggle = document.getElementById('theme-toggle');
const unitToggle = document.getElementById('unit-toggle');
const refreshBtn = document.getElementById('refresh-btn');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadFavorites();
  renderFavorites();
  if (favorites.length > 0) {
    fetchWeather(favorites[0]);
  } else {
    fetchWeather('Bandung');
  }
  setupEventListeners();
  startAutoUpdate();
});

function setupEventListeners() {
  cityInput.addEventListener('input', debounce(handleInput, 300));
  searchBtn.addEventListener('click', () => fetchWeather(cityInput.value.trim()));
  themeToggle.addEventListener('click', toggleTheme);
  unitToggle.addEventListener('click', toggleUnit);
  refreshBtn.addEventListener('click', () => {
    if (currentActiveCity) fetchWeather(currentActiveCity);
  });
}

function debounce(func, delay) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func.apply(null, args), delay);
  };
}

async function handleInput() {
  const query = cityInput.value.trim();
  if (query.length < 2) {
    suggestionsList.innerHTML = '';
    return;
  }

  try {
    const res = await fetch(
      `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=5&appid=${API_KEY}`
    );
    const data = await res.json();
    displaySuggestions(data);
  } catch (err) {
    console.error('Error fetching locations:', err);
  }
}

function displaySuggestions(locations) {
  suggestionsList.innerHTML = '';
  locations.forEach(loc => {
    const li = document.createElement('li');
    li.textContent = `${loc.name}, ${loc.country}`;
    li.addEventListener('click', () => {
      cityInput.value = loc.name;
      suggestionsList.innerHTML = '';
      fetchWeather(loc.name);
    });
    suggestionsList.appendChild(li);
  });
}

async function fetchWeather(city) {
  if (!city) return;

  showLoading();
  try {
    const geoRes = await fetch(
      `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${API_KEY}`
    );
    const geoData = await geoRes.json();
    if (geoData.length === 0) throw new Error('City not found');

    const { lat, lon, name } = geoData[0];

    const weatherRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=${currentUnit}&appid=${API_KEY}`
    );
    const weatherData = await weatherRes.json();

    const forecastRes = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=${currentUnit}&appid=${API_KEY}`
    );
    const forecastData = await forecastRes.json();

    renderCurrentWeather(weatherData, name);
    renderForecast(forecastData);
    addToFavorites(name);
    currentActiveCity = name; // simpan kota aktif untuk auto-update
  } catch (err) {
    alert('Failed to fetch weather data. Please try again.');
    console.error(err);
  } finally {
    hideLoading();
  }
}

function renderCurrentWeather(data, cityName) {
  const temp = Math.round(data.main.temp);
  const humidity = data.main.humidity;
  const windSpeed = currentUnit === 'metric' ? Math.round(data.wind.speed * 3.6) : Math.round(data.wind.speed);
  const icon = `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;
  const desc = data.weather[0].description.charAt(0).toUpperCase() + data.weather[0].description.slice(1);
  const now = new Date();

  document.getElementById('location').textContent = cityName;
  document.getElementById('timestamp').textContent = now.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  document.getElementById('temperature').textContent = temp;
  document.getElementById('weather-icon').src = icon;
  document.getElementById('weather-desc').textContent = desc;
  document.getElementById('humidity').textContent = humidity;
  document.getElementById('wind-speed').textContent = windSpeed;
  document.getElementById('unit').textContent = currentUnit === 'metric' ? 'C' : 'F';

  updateLastUpdated();

  currentWeatherDiv.classList.remove('hidden');
  forecastDiv.classList.remove('hidden');
}

function updateLastUpdated() {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  document.getElementById('last-updated').textContent = `Last updated: ${timeStr}`;
}

function renderForecast(data) {
  const forecastCards = document.getElementById('forecast-cards');
  forecastCards.innerHTML = '';

  const dailyData = {};
  data.list.forEach(item => {
    const date = new Date(item.dt * 1000).toLocaleDateString();
    if (!dailyData[date]) {
      dailyData[date] = {
        temps: [],
        icon: item.weather[0].icon,
        desc: item.weather[0].description
      };
    }
    dailyData[date].temps.push(item.main.temp);
  });

  const dailyArray = Object.entries(dailyData).slice(0, 5);
  dailyArray.forEach(([date, info]) => {
    const min = Math.round(Math.min(...info.temps));
    const max = Math.round(Math.max(...info.temps));
    const card = document.createElement('div');
    card.className = 'forecast-card';
    card.innerHTML = `
      <div class="forecast-date">${new Date(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</div>
      <img src="https://openweathermap.org/img/wn/${info.icon}.png" alt="weather icon" />
      <div class="forecast-temp">${min}° / ${max}°</div>
      <div>${info.desc.charAt(0).toUpperCase() + info.desc.slice(1)}</div>
    `;
    forecastCards.appendChild(card);
  });
}

function showLoading() {
  loadingDiv.classList.remove('hidden');
  currentWeatherDiv.classList.add('hidden');
  forecastDiv.classList.add('hidden');
}

function hideLoading() {
  loadingDiv.classList.add('hidden');
}

function toggleTheme() {
  document.body.classList.toggle('light-theme');
  document.body.classList.toggle('dark-theme');
  const isDark = document.body.classList.contains('dark-theme');
  localStorage.setItem('weatherTheme', isDark ? 'dark' : 'light');
  themeToggle.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
}

function toggleUnit() {
  currentUnit = currentUnit === 'metric' ? 'imperial' : 'metric';
  unitToggle.textContent = currentUnit === 'metric' ? '°C / °F' : '°F / °C';
  if (currentActiveCity) fetchWeather(currentActiveCity);
}

function addToFavorites(city) {
  if (!favorites.includes(city)) {
    favorites.unshift(city);
    if (favorites.length > 5) favorites.pop();
    localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
    renderFavorites();
  }
}

function renderFavorites() {
  favoritesDiv.innerHTML = '';
  favorites.forEach(city => {
    const tag = document.createElement('div');
    tag.className = 'fav-tag';
    tag.textContent = city;
    tag.addEventListener('click', () => fetchWeather(city));
    favoritesDiv.appendChild(tag);
  });
}

function loadFavorites() {
  const saved = localStorage.getItem('weatherTheme');
  if (saved === 'dark') {
    document.body.classList.add('dark-theme');
    document.body.classList.remove('light-theme');
    themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
  }
}

function startAutoUpdate() {
  if (autoUpdateInterval) clearInterval(autoUpdateInterval);

  autoUpdateInterval = setInterval(() => {
    if (currentActiveCity) {
      console.log('Auto-updating weather for:', currentActiveCity);
      fetchWeather(currentActiveCity);
    }
  }, 5 * 60 * 1000); // 5 menit
}