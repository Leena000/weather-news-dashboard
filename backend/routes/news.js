// News routes.
// Defines REST endpoints under /api/news.

const express = require('express');
const router = express.Router();
const newsService = require('../services/newsService');

// GET /api/news
// Returns top headlines. Query parameters can customize the result.
// Example: /api/news?country=gb&pageSize=5
router.get('/', async (req, res, next) => {
  // Query parameters come in through req.query.
  // We set sensible defaults so the endpoint works with no parameters.
  const country = req.query.country || 'us';
  const pageSize = parseInt(req.query.pageSize) || 10;

  // Validate pageSize to keep requests reasonable.
  // Returning 400 for bad input is a REST best practice.
  if (pageSize < 1 || pageSize > 50) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'pageSize must be between 1 and 50'
    });
  }

  try {
    const news = await newsService.getTopHeadlines(country, pageSize);
    res.status(200).json({
      success: true,
      data: news
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/news/search?q=keyword
// Search endpoint demonstrating required query parameters.
router.get('/search', async (req, res, next) => {
  const query = req.query.q;
  const pageSize = parseInt(req.query.pageSize) || 10;

  if (!query || query.trim().length === 0) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Query parameter "q" is required'
    });
  }

  try {
    const results = await newsService.searchNews(query, pageSize);
    res.status(200).json({
      success: true,
      data: results
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
