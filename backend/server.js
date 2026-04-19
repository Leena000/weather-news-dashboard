// Main server file for the Weather and News Dashboard backend.
// This file sets up an Express server that exposes a REST API.
// The backend acts as a middle layer between the frontend and two
// external public APIs: OpenWeatherMap and NewsAPI.

// Load environment variables from a .env file into process.env.
// This keeps API keys out of the source code.
require('dotenv').config();

const express = require('express');
const cors = require('cors');

// Import our custom route handlers. Splitting routes into separate
// files keeps the main server file small and easy to read.
const weatherRoutes = require('./routes/weather');
const newsRoutes = require('./routes/news');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware section.
// Middleware functions run in order before the route handlers.
// They can modify the request, the response, or end the request early.

// CORS allows the frontend (running on a different port or domain)
// to call this API from the browser. Without it, the browser blocks
// cross-origin requests for security reasons.
app.use(cors());

// This middleware parses incoming JSON request bodies and attaches
// the parsed data to request.body. Required for POST and PUT requests.
app.use(express.json());

// A simple request logger. Runs for every incoming request.
// Useful during development to see what the client is sending.
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.url}`);
  next();
});

// Health check endpoint. A common pattern in production APIs.
// Hosting providers and monitoring tools use endpoints like this
// to verify the server is alive.
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Mount the route modules. Any request to /api/weather/... goes to
// weatherRoutes, and so on. This is how we organize a REST API.
app.use('/api/weather', weatherRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Catch-all handler for routes that do not exist.
// Returns a proper 404 Not Found status code instead of letting
// the request hang or return a default HTML page.
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `The endpoint ${req.method} ${req.url} does not exist`
  });
});

// Global error handler. Express recognizes middleware with four
// arguments as an error handler. If any route calls next(error)
// or throws, this function runs and returns a clean JSON error.
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message || 'Something went wrong on the server'
  });
});

// Start the server and listen for incoming connections on the port.
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Available endpoints:');
  console.log('  GET  /api/health');
  console.log('  GET  /api/weather/:city');
  console.log('  GET  /api/news');
  console.log('  GET  /api/news/search?q=keyword');
  console.log('  GET  /api/dashboard/:city');
});
