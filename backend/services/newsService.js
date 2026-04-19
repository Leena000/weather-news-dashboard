// News service module.
// Handles all communication with the NewsAPI service.
// Like the weather service, this file keeps external API details
// in one place so the route handlers stay focused on routing logic.

const fetch = require('node-fetch');

const NEWS_API_KEY = process.env.NEWS_API_KEY;
const NEWS_BASE_URL = 'https://newsapi.org/v2';

// Fetch the top headlines for a country.
// Demonstrates using query parameters to filter API results.
async function getTopHeadlines(country = 'us', pageSize = 10) {
  const url = `${NEWS_BASE_URL}/top-headlines?country=${country}&pageSize=${pageSize}&apiKey=${NEWS_API_KEY}`;

  const response = await fetch(url);

  if (!response.ok) {
    const error = new Error(`News API returned status ${response.status}`);
    error.statusCode = response.status;
    throw error;
  }

  const data = await response.json();

  // Map the raw article array into a cleaner shape.
  // The Array.map method is a clean way to transform each item in a list.
  return {
    totalResults: data.totalResults,
    articles: data.articles.map(article => ({
      title: article.title,
      description: article.description,
      source: article.source.name,
      url: article.url,
      image: article.urlToImage,
      publishedAt: article.publishedAt
    }))
  };
}

// Search for news articles by keyword.
// Demonstrates a second endpoint that shares helper logic with the first.
async function searchNews(query, pageSize = 10) {
  const url = `${NEWS_BASE_URL}/everything?q=${encodeURIComponent(query)}&pageSize=${pageSize}&sortBy=publishedAt&apiKey=${NEWS_API_KEY}`;

  const response = await fetch(url);

  if (!response.ok) {
    const error = new Error(`News API returned status ${response.status}`);
    error.statusCode = response.status;
    throw error;
  }

  const data = await response.json();

  return {
    query,
    totalResults: data.totalResults,
    articles: data.articles.map(article => ({
      title: article.title,
      description: article.description,
      source: article.source.name,
      url: article.url,
      image: article.urlToImage,
      publishedAt: article.publishedAt
    }))
  };
}

module.exports = {
  getTopHeadlines,
  searchNews
};
