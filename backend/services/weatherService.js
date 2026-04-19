// Weather service module.
// This file is responsible for talking to the OpenWeatherMap API.
// Separating the external API calls into a service file keeps our
// route handlers clean and makes the code easier to test and reuse.

const fetch = require('node-fetch');

const WEATHER_API_KEY = process.env.WEATHER_API_KEY;
const WEATHER_BASE_URL = 'https://api.openweathermap.org/data/2.5';

// Fetch current weather for a given city name.
// Returns a normalized object with only the fields we actually need,
// instead of passing the raw API response to the frontend.
// This is a common API design pattern: shape the data for your client.
async function getWeatherByCity(city) {
  // Build the URL with query parameters.
  // encodeURIComponent protects against special characters in city names.
  const url = `${WEATHER_BASE_URL}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${WEATHER_API_KEY}`;

  // Send the HTTP GET request to the external API.
  const response = await fetch(url);

  // The fetch API does not throw on HTTP error codes like 404 or 500.
  // We have to check response.ok ourselves and handle the error.
  if (!response.ok) {
    // Build a custom error with the status code so the route handler
    // can forward the right HTTP status back to the client.
    const error = new Error(`Weather API returned status ${response.status}`);
    error.statusCode = response.status;
    throw error;
  }

  // Parse the JSON body of the response.
  const data = await response.json();

  // Transform the raw API response into a clean shape for our frontend.
  // Our API now hides the structure of the external API from our clients,
  // which means we could swap weather providers later without breaking anything.
  return {
    city: data.name,
    country: data.sys.country,
    temperature: Math.round(data.main.temp),
    feelsLike: Math.round(data.main.feels_like),
    humidity: data.main.humidity,
    windSpeed: data.wind.speed,
    description: data.weather[0].description,
    icon: data.weather[0].icon,
    timestamp: new Date().toISOString()
  };
}

module.exports = {
  getWeatherByCity
};
