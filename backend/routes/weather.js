// Weather routes.
// This file defines the REST endpoints under /api/weather.
// Using express.Router lets us group related routes together.

const express = require('express');
const router = express.Router();
const weatherService = require('../services/weatherService');

// GET /api/weather/:city
// The :city part is a URL parameter, accessible through req.params.city.
// This is the standard REST pattern for fetching a resource by identifier.
router.get('/:city', async (req, res, next) => {
  const { city } = req.params;

  // Input validation. Return a 400 Bad Request if the input is missing.
  // Good APIs fail early with clear messages.
  if (!city || city.trim().length === 0) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'City name is required'
    });
  }

  try {
    const weather = await weatherService.getWeatherByCity(city);

    // 200 OK with the JSON payload.
    // Setting the status explicitly makes the intent clear.
    res.status(200).json({
      success: true,
      data: weather
    });
  } catch (err) {
    // If the weather service threw a custom error with a statusCode,
    // translate common codes into meaningful client responses.
    if (err.statusCode === 404) {
      return res.status(404).json({
        error: 'Not Found',
        message: `Weather data not found for city: ${city}`
      });
    }

    if (err.statusCode === 401) {
      return res.status(500).json({
        error: 'Server Configuration Error',
        message: 'Weather API key is invalid or missing'
      });
    }

    // For any other error, pass it to the global error handler.
    next(err);
  }
});

module.exports = router;
