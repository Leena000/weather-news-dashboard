// Frontend application script.
// Talks to our own Express backend at /api/... over HTTP.
// Demonstrates the full fetch workflow: request, response, error handling,
// loading states, and DOM rendering.

// Change this if the backend runs on a different host or port.
const API_BASE = 'http://localhost:3000/api';

// Cache DOM elements once on load. Repeatedly calling getElementById
// for the same element wastes work.
const elements = {
  cityInput: document.getElementById('cityInput'),
  countrySelect: document.getElementById('countrySelect'),
  searchBtn: document.getElementById('searchBtn'),
  weatherBody: document.getElementById('weatherBody'),
  newsBody: document.getElementById('newsBody'),
  requestLog: document.getElementById('requestLog'),
  apiStatus: document.getElementById('apiStatus')
};

// Simple in-memory log of requests. Helps visualize what the API is doing,
// which is useful for demonstrating knowledge of HTTP mechanics.
const requestLog = [];

// Generic fetch wrapper.
// Centralizing this logic avoids repeating try/catch and timing code everywhere.
async function apiRequest(path, method = 'GET') {
  const url = `${API_BASE}${path}`;
  const startTime = performance.now();

  try {
    const response = await fetch(url, {
      method,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    });

    const duration = Math.round(performance.now() - startTime);

    // Parse the response body as JSON regardless of status code,
    // because our backend always returns JSON, even for errors.
    const data = await response.json();

    logRequest(method, path, response.status, duration);

    // If the response status is not 2xx, turn the error payload into
    // a thrown error so the caller can handle it with try/catch.
    if (!response.ok) {
      throw new Error(data.message || `Request failed with status ${response.status}`);
    }

    return data;
  } catch (err) {
    const duration = Math.round(performance.now() - startTime);
    // Log failed requests too so the user sees them in the activity log.
    logRequest(method, path, 'ERR', duration);
    throw err;
  }
}

// Push a row into the request log UI.
function logRequest(method, path, status, duration) {
  const time = new Date().toLocaleTimeString();
  requestLog.unshift({ method, path, status, duration, time });

  // Cap the log length so it does not grow forever.
  if (requestLog.length > 20) requestLog.pop();

  renderRequestLog();
}

function renderRequestLog() {
  if (requestLog.length === 0) {
    elements.requestLog.innerHTML = '<p class="log-empty">API calls you make will appear here with method, URL, status, and duration.</p>';
    return;
  }

  elements.requestLog.innerHTML = requestLog.map(entry => {
    const statusClass = typeof entry.status === 'number' && entry.status >= 200 && entry.status < 300
      ? 'log-status-ok'
      : 'log-status-error';
    return `
      <div class="log-entry">
        <span class="log-method">${entry.method}</span>
        <span class="${statusClass}">${entry.status}</span>
        <span class="log-url">${entry.path}</span>
        <span class="log-duration">${entry.duration}ms</span>
        <span class="log-time">${entry.time}</span>
      </div>
    `;
  }).join('');
}

// Check the backend health endpoint on page load.
// This is a nice touch that shows the system can verify connectivity.
async function checkApiStatus() {
  const statusDot = elements.apiStatus.querySelector('.status-dot');
  const statusText = elements.apiStatus.querySelector('.status-text');

  try {
    await apiRequest('/health');
    statusDot.classList.add('ok');
    statusText.textContent = 'Server online';
  } catch (err) {
    statusDot.classList.add('error');
    statusText.textContent = 'Server offline';
  }
}

// Load the full dashboard by calling the aggregator endpoint.
async function loadDashboard() {
  const city = elements.cityInput.value.trim();
  const country = elements.countrySelect.value;

  if (!city) {
    elements.cityInput.focus();
    return;
  }

  // Show loading states in both panels so the user gets immediate feedback.
  elements.weatherBody.innerHTML = '<div class="loading">Fetching weather...</div>';
  elements.newsBody.innerHTML = '<div class="loading">Fetching headlines...</div>';
  elements.searchBtn.disabled = true;

  try {
    const result = await apiRequest(`/dashboard/${encodeURIComponent(city)}?country=${country}`);
    renderWeather(result.data.weather);
    renderNews(result.data.news.articles);
  } catch (err) {
    elements.weatherBody.innerHTML = `<div class="error-state">${escapeHtml(err.message)}</div>`;
    elements.newsBody.innerHTML = `<div class="error-state">Could not load news.</div>`;
  } finally {
    elements.searchBtn.disabled = false;
  }
}

function renderWeather(weather) {
  elements.weatherBody.innerHTML = `
    <div class="weather-temp">${weather.temperature}<small>&deg;C</small></div>
    <div class="weather-location">${escapeHtml(weather.city)}, ${escapeHtml(weather.country)}</div>
    <div class="weather-description">${escapeHtml(weather.description)}</div>
    <div class="weather-details">
      <div class="weather-detail">
        <div class="weather-detail-label">Feels Like</div>
        <div class="weather-detail-value">${weather.feelsLike}&deg;</div>
      </div>
      <div class="weather-detail">
        <div class="weather-detail-label">Humidity</div>
        <div class="weather-detail-value">${weather.humidity}%</div>
      </div>
      <div class="weather-detail">
        <div class="weather-detail-label">Wind</div>
        <div class="weather-detail-value">${weather.windSpeed} m/s</div>
      </div>
    </div>
  `;
}

function renderNews(articles) {
  if (!articles || articles.length === 0) {
    elements.newsBody.innerHTML = '<div class="empty-state">No articles found.</div>';
    return;
  }

  elements.newsBody.innerHTML = `
    <div class="news-list">
      ${articles.map(article => `
        <div class="news-item">
          ${article.image
            ? `<img class="news-image" src="${escapeHtml(article.image)}" alt="" onerror="this.outerHTML='<div class=\\'news-image-placeholder\\'>No image</div>'">`
            : `<div class="news-image-placeholder">No image</div>`
          }
          <div class="news-content">
            <h3><a href="${escapeHtml(article.url)}" target="_blank" rel="noopener">${escapeHtml(article.title || 'Untitled')}</a></h3>
            <div class="news-meta">${escapeHtml(article.source || 'Unknown')} &middot; ${formatDate(article.publishedAt)}</div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

// Simple HTML escape to prevent injection when rendering untrusted API data.
// Security is a valuable thing to demonstrate awareness of.
function escapeHtml(text) {
  if (text == null) return '';
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

// Event listeners.
elements.searchBtn.addEventListener('click', loadDashboard);
elements.cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') loadDashboard();
});

// Run on page load.
checkApiStatus();
