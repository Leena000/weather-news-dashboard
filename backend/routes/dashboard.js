// Dashboard routes.
// This route is the centerpiece of our API design. It combines data
// from two external APIs into a single response. From the frontend's
// point of view, it is one clean call that returns everything needed
// to render the dashboard. This pattern is often called an "aggregator"
// or "backend for frontend" (BFF) endpoint.

const express = require('express');
const router = express.Router();
const weatherService = require('../services/weatherService');
const newsService = require('../services/newsService');

// GET /api/dashboard/:city
// Returns weather for the given city plus top news headlines,
// fetched in parallel for better performance.
router.get('/:city', async (req, res, next) => {
  const { city } = req.params;
  const country = req.query.country || 'us';

  if (!city || city.trim().length === 0) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'City name is required'
    });
  }

  try {
    // Promise.all runs both API calls at the same time instead of
    // one after the other. If each call takes one second, doing them
    // in parallel saves about one second of total response time.
    // This is a great opportunity to demonstrate async performance thinking.
    const [weather, news] = await Promise.all([
      weatherService.getWeatherByCity(city),
      newsService.getTopHeadlines(country, 5)
    ]);

    res.status(200).json({
      success: true,
      data: {
        weather,
        news,
        generatedAt: new Date().toISOString()
      }
    });
  } catch (err) {
    if (err.statusCode === 404) {
      return res.status(404).json({
        error: 'Not Found',
        message: `Could not find weather data for: ${city}`
      });
    }
    next(err);
  }
});

module.exports = router;
