# Learning Guide: What This Project Teaches You

This document walks through every major concept used in the project. Read it alongside the code to connect the theory to the actual implementation.

---

## 1. What is an API?

An API (Application Programming Interface) is a contract that lets one piece of software talk to another. A web API specifically uses HTTP, the same protocol that browsers use to load websites.

In this project, three APIs are in play:

- **OpenWeatherMap API** and **NewsAPI**: external APIs we consume
- **Our own Express API**: an API we build for the frontend to consume

Understanding both sides (consuming and building) is what a real API role requires.

---

## 2. HTTP Protocol Basics

HTTP is a request and response protocol. The client sends a request, and the server sends back a response. Every request has:

- A **method** (GET, POST, PUT, DELETE, PATCH)
- A **URL** (the resource being acted on)
- **Headers** (metadata like Content-Type, Authorization)
- An optional **body** (used with POST, PUT, PATCH)

Every response has:

- A **status code** (a three-digit number indicating the outcome)
- **Headers** (metadata about the response)
- A **body** (the actual data, usually JSON for APIs)

### HTTP methods and when to use them

| Method | Purpose                            | Example in this project             |
|--------|------------------------------------|-------------------------------------|
| GET    | Read a resource                    | `GET /api/weather/Calgary`          |
| POST   | Create a new resource              | Would be used for saving favorites  |
| PUT    | Replace a resource completely      | Update a saved city                 |
| PATCH  | Update part of a resource          | Change only one field               |
| DELETE | Remove a resource                  | Remove a saved city                 |

This project uses GET everywhere because it only reads data. In a fuller app with user accounts and saved preferences, you would use POST, PUT, and DELETE too.

### HTTP status codes

Status codes tell the client what happened. Grouped by category:

- **2xx Success**: 200 OK, 201 Created, 204 No Content
- **3xx Redirection**: 301 Moved Permanently, 304 Not Modified
- **4xx Client Error**: 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found
- **5xx Server Error**: 500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable

Look at `backend/routes/weather.js` to see how this project returns 400 for bad input, 404 for missing cities, and 500 for server-side failures. Returning the right status code is a hallmark of a well-designed REST API.

---

## 3. REST Principles

REST (Representational State Transfer) is a set of conventions for designing web APIs. The key ideas:

1. **Resources are identified by URLs**. A URL like `/api/weather/Calgary` identifies one specific resource: the weather in Calgary.
2. **Use the HTTP method to describe the action**. `GET /users` reads users. `POST /users` creates one. You do not need verbs in your URLs like `/getUsers` or `/createUser`.
3. **Responses should be self-describing**. Use proper status codes and include data in a consistent format (JSON).
4. **Statelessness**. Each request contains all the information needed. The server does not remember previous requests.

Examples from this project:

- `GET /api/weather/:city` – read weather for a city
- `GET /api/news?country=ca` – read news (filtered with query parameters)
- `GET /api/news/search?q=technology` – a sub-resource for searching

### URL parameters versus query parameters

- **URL parameters** identify a specific resource: `/api/weather/Calgary` – "Calgary" is part of the resource path.
- **Query parameters** filter or modify the result: `/api/news?country=ca&pageSize=5` – country and pageSize are filters, not identifiers.

In Express, URL parameters come from `req.params` and query parameters come from `req.query`.

---

## 4. JSON (JavaScript Object Notation)

JSON is the standard format for exchanging data over web APIs. It looks like this:

```json
{
  "success": true,
  "data": {
    "city": "Calgary",
    "temperature": 8,
    "description": "partly cloudy"
  }
}
```

Key things to know:

- Keys are always strings in double quotes
- Values can be strings, numbers, booleans, null, arrays, or nested objects
- No trailing commas
- No comments

In JavaScript, you parse JSON with `JSON.parse()` and convert an object to JSON with `JSON.stringify()`. The fetch API does the parsing for you through `response.json()`, and Express parses JSON request bodies through the `express.json()` middleware.

### Shaping JSON responses

Notice in `weatherService.js` that we do not return the raw OpenWeatherMap response. We build a clean object with only the fields we need:

```javascript
return {
  city: data.name,
  country: data.sys.country,
  temperature: Math.round(data.main.temp),
  // ...
};
```

This is called **response shaping** or **DTO (Data Transfer Object) design**. Benefits:

- Frontend code is simpler because the response is already in the shape it needs
- We hide the upstream API structure, so we could swap providers later
- We can combine multiple data sources into one consistent format

---

## 5. Async/Await and Promises

API calls are slow compared to other code. Making an HTTP call takes milliseconds to seconds, during which the code cannot just freeze. JavaScript uses **Promises** to represent future values, and **async/await** to work with them cleanly.

```javascript
// The old way with callbacks or .then():
fetch(url).then(res => res.json()).then(data => console.log(data));

// The modern async/await way:
async function load() {
  const res = await fetch(url);
  const data = await res.json();
  console.log(data);
}
```

An `async` function always returns a Promise, and `await` pauses execution until a Promise resolves. This makes asynchronous code look almost like synchronous code, which is much easier to read and debug.

### Running calls in parallel

The dashboard endpoint in `routes/dashboard.js` uses `Promise.all`:

```javascript
const [weather, news] = await Promise.all([
  weatherService.getWeatherByCity(city),
  newsService.getTopHeadlines(country, 5)
]);
```

Without Promise.all, the two calls would run one after another, adding their latencies. With Promise.all, they run at the same time, so the total wait is just the slower of the two. This is a great example to discuss in an interview.

---

## 6. Error Handling

Robust APIs never crash and never leak internal details. Look at three layers of error handling in this project:

### Service layer

In `services/weatherService.js`, if the upstream API returns a non-2xx status, we throw a custom error with the status code attached:

```javascript
if (!response.ok) {
  const error = new Error(`Weather API returned status ${response.status}`);
  error.statusCode = response.status;
  throw error;
}
```

### Route layer

In `routes/weather.js`, the route handler uses try/catch and translates service errors into appropriate client responses:

```javascript
try {
  const weather = await weatherService.getWeatherByCity(city);
  res.status(200).json({ success: true, data: weather });
} catch (err) {
  if (err.statusCode === 404) {
    return res.status(404).json({ error: 'Not Found', message: '...' });
  }
  next(err);
}
```

### Global layer

In `server.js`, any error passed to `next(err)` reaches the global error handler, which returns a safe generic 500 response. This guarantees the server never crashes on unexpected errors.

---

## 7. Middleware

Express middleware is a function that runs between receiving a request and sending a response. Middleware can:

- Modify the request or response
- Log, authenticate, validate, or transform data
- End the request early (for example, return a 401 Unauthorized)
- Pass control to the next middleware with `next()`

Middleware used in this project:

- `cors()` – allows cross-origin requests from the frontend
- `express.json()` – parses JSON request bodies
- A custom logger that prints every request
- A catch-all 404 handler
- A global error handler (recognized by having four arguments)

The order matters. Middleware runs in the order it is registered.

---

## 8. Environment Variables and Security

API keys must never be in source code. If you commit them to git, anyone with access to the repo can use your quota, or worse, run up charges on your account.

This project uses the `dotenv` package to load variables from a `.env` file into `process.env`. The `.env` file is listed in `.gitignore` so it never gets committed. A `.env.example` file shows the required variables without exposing real values.

Another security practice demonstrated: the **frontend never sees the API keys**. The keys live only on the backend. The frontend calls our backend, and the backend uses its keys to call the upstream APIs. This means even if someone inspects the frontend JavaScript, the keys are safe.

On the client side, `app.js` escapes untrusted strings before inserting them into HTML, using the `escapeHtml` helper. This prevents XSS attacks if an external API ever returns malicious content.

---

## 9. CORS (Cross-Origin Resource Sharing)

Browsers block JavaScript from making requests to a different origin (different domain, port, or protocol) by default. This is a security feature to prevent malicious sites from reading data from sites you are logged into.

When you serve the frontend on `http://localhost:8080` and the backend on `http://localhost:3000`, those are different origins. Without CORS, the browser blocks the request.

The `cors()` middleware in `server.js` adds the correct response headers that tell the browser "I am fine with requests from other origins." In production, you would restrict CORS to only your real frontend domain instead of allowing everything.

---

## 10. Concepts to Talk About in an Interview

If you are asked about this project, here are strong talking points:

- **"I used a backend-for-frontend pattern"**: the dashboard endpoint aggregates two APIs into one response. Shows architectural thinking.
- **"I used Promise.all to run the two external calls in parallel"**: shows performance awareness.
- **"I kept the API keys on the server"**: shows security awareness.
- **"I normalized the external API responses into a shape optimized for my client"**: shows API design skill.
- **"I returned proper HTTP status codes (400 for bad input, 404 for missing data, 500 for server errors)"**: shows REST fluency.
- **"I separated routes, services, and middleware into different files"**: shows code organization skill.
- **"I used a global error handler so one bug cannot crash the server"**: shows reliability thinking.

---

## 11. Where to Go Next

Ideas to extend this project and learn more:

1. **Add Firestore** to save favorite cities per user. That introduces authentication, POST, PUT, DELETE, and database design.
2. **Add caching** with a simple in-memory map or Redis, so repeated requests for the same city do not hit the upstream API every time.
3. **Add rate limiting** to prevent abuse of your endpoints.
4. **Write automated tests** with Jest or Supertest. Testing an API is a great way to deepen your understanding of HTTP.
5. **Add OpenAPI/Swagger documentation** so your API has an interactive spec.
6. **Deploy it** to Render (backend) and Firebase Hosting (frontend).

Each of these additions is worth a resume bullet on its own.
