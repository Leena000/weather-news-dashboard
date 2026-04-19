
Built by Leena Patil— a full-stack project demonstrating REST API design and HTTP protocol knowledge.
# Weather and News Dashboard

A full-stack project that demonstrates practical understanding of JSON, REST APIs, and HTTP protocols. The backend is a Node.js Express server that aggregates data from two public APIs and exposes a clean REST interface to the frontend.

## What this project demonstrates

- REST API design following standard conventions (resource-based URLs, proper HTTP methods, correct status codes)
- Working with JSON as a request and response format
- HTTP protocol knowledge: status codes, headers, query parameters, URL parameters, CORS
- External API integration with two different providers
- Aggregator endpoint that combines multiple upstream calls in parallel for better performance
- Input validation and structured error handling
- Separation of concerns: routes, services, and the main server file each have a single responsibility
- Security basics: API keys kept on the server, HTML escaping on the client, environment variables through dotenv
![Dashboard Screenshot](./Capture.JPG)

## Architecture

```
Browser (frontend)
    |
    |  HTTP requests to /api/...
    v
Express backend (server.js)
    |
    |----> OpenWeatherMap API
    |
    |----> NewsAPI
```

The frontend never talks to the external APIs directly. It only calls our backend. This is an important pattern because:

1. API keys never leave the server
2. We can normalize data from multiple providers into a consistent shape
3. We can add caching, rate limiting, or authentication in one place
4. If we swap providers later, the frontend does not need to change

## Project structure

```
weather-news-dashboard/
|
|-- backend/
|   |-- server.js              Main Express app, middleware, and error handling
|   |-- routes/
|   |   |-- weather.js         GET /api/weather/:city
|   |   |-- news.js            GET /api/news, GET /api/news/search
|   |   |-- dashboard.js       GET /api/dashboard/:city (aggregator)
|   |-- services/
|   |   |-- weatherService.js  Handles OpenWeatherMap calls
|   |   |-- newsService.js     Handles NewsAPI calls
|   |-- package.json
|   |-- .env.example           Template for environment variables
|   |-- .gitignore
|
|-- frontend/
|   |-- index.html             Dashboard markup
|   |-- styles.css             Editorial dark theme
|   |-- app.js                 Fetches from the backend and renders the UI
|
|-- docs/
|   |-- LEARNING_GUIDE.md      Detailed walkthrough of every API concept used
|   |-- API_REFERENCE.md       Full endpoint documentation
```

## Running the project

### 1. Get API keys (free)

- OpenWeatherMap: sign up at https://openweathermap.org/api
- NewsAPI: sign up at https://newsapi.org

Both services have free tiers that are more than enough for development.

### 2. Configure the backend

```
cd backend
npm install
cp .env.example .env
```

Open `.env` in a text editor and paste your two API keys.

### 3. Start the backend

```
npm start
```

You should see:

```
Server running on http://localhost:3000
Available endpoints:
  GET  /api/health
  GET  /api/weather/:city
  GET  /api/news
  GET  /api/news/search?q=keyword
  GET  /api/dashboard/:city
```

### 4. Open the frontend

The simplest way is to open `frontend/index.html` directly in a browser. For a more realistic setup, serve the folder with any static server, for example:

```
cd frontend
npx serve
```

Then visit the URL it prints.

## API endpoints

| Method | Endpoint                    | Description                                 |
|--------|-----------------------------|---------------------------------------------|
| GET    | /api/health                 | Server health check                         |
| GET    | /api/weather/:city          | Current weather for a city                  |
| GET    | /api/news                   | Top headlines (query: country, pageSize)    |
| GET    | /api/news/search?q=keyword  | Search news by keyword                      |
| GET    | /api/dashboard/:city        | Weather + news in one response              |

See `docs/API_REFERENCE.md` for full request and response examples.

## Testing the API

You can test the backend without the frontend using any HTTP client:

```
curl http://localhost:3000/api/health
curl http://localhost:3000/api/weather/Calgary
curl http://localhost:3000/api/dashboard/Tokyo?country=us
```

Or import the endpoints into Postman or Insomnia.

## Deploying

The backend can be deployed to any Node.js host such as Render, Railway, or Fly.io. The frontend can be deployed to Firebase Hosting, Netlify, or Vercel. Remember to update `API_BASE` in `frontend/app.js` to the deployed backend URL.

## What I learned

See `docs/LEARNING_GUIDE.md` for a full walkthrough of every API and HTTP concept this project demonstrates.
