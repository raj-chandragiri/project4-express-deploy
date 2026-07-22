# Personal Dashboard — Project 4: Express Integration & Cloud Deployment

## Overview

This is the Module 6 & 7 capstone. It turns the Project 2/3 dashboard's
localStorage + `setTimeout` "mock API" into a real Express.js back-end, and
deploys the full-stack app so it's reachable over the internet.

The dashboard has four cards:

- **Profile Card** — client-side form state (Project 1/2).
- **Bookmarked Links** — now backed by a real Express API (`GET`/`POST`/`DELETE /api/items`)
  instead of `localStorage`. This is the part rebuilt for this project.
- **Featured User** — fetches a user from JSONPlaceholder (external API, Practice 8).
- **Fetched Data** — fetches posts from JSONPlaceholder with search/expand/favorite (Project 3).

## Features

- **Express back-end** (`server.js`) with `express.json()`, a request-logging
  middleware, and a JSON file (`data/items.json`) standing in for a database.
- **`GET /api/items`** — returns all bookmarks as JSON.
- **`POST /api/items`** — validates `{ title, url, category }`, saves a new
  bookmark, returns it with a `201`.
- **`DELETE /api/items/:id`** — removes a bookmark (used by the Remove/Clear
  All/Import buttons so the UI never drifts from what the server has).
- **`GET /api/config`** — exposes `process.env.DASHBOARD_LABEL` so the page
  title can be changed per-deployment without a code change.
- **Front-end integration** — `app.js` calls these endpoints with `fetch()` +
  `async`/`await` instead of touching `localStorage`.
- **Environment variables** — `PORT` (deployment platform sets this) and
  `DASHBOARD_LABEL` (custom, see below) are both read via `process.env`.
- **UX**: a loading message while bookmarks are fetched, inline error
  banners if a request fails (with the form/buttons disabled while a request
  is in flight so nothing can be double-submitted), and a responsive layout
  that stacks the cards on narrow screens (`@media (max-width: 680px)`).

## Running locally

```bash
npm install
npm start
```

Then open `http://localhost:3000` (or whatever `PORT` is set to).

## Environment variable setup

| Variable          | Purpose                                              | Default                     |
|--------------------|-------------------------------------------------------|------------------------------|
| `PORT`             | Port the Express server listens on                    | `3000`                       |
| `DASHBOARD_LABEL`  | Text shown in the page `<h1>` and browser tab title    | `Raj's Personal Dashboard`   |

Copy `.env.example` for local reference. Node doesn't load `.env` files by
itself, so for local overrides either export the variables in your shell or
run with them inline, e.g.:

```bash
PORT=4000 DASHBOARD_LABEL="Raj's Dashboard (local)" npm start
```

## Deployment (Render)

1. Push this project (with `server.js`, `package.json`, `index.html`, etc.)
   to a GitHub repository.
2. In the [Render dashboard](https://dashboard.render.com), click **New +** →
   **Web Service**, and connect the repository.
3. Configure the service:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** Node
4. Under **Environment**, add an environment variable:
   - `DASHBOARD_LABEL` = a custom label, e.g. `Raj's Dashboard (Live)`
   (Render automatically injects `PORT` for you — the app already reads it via `process.env.PORT`.)
5. Click **Create Web Service**. Render builds and deploys automatically; the
   app is live at the generated `https://<service-name>.onrender.com` URL.
6. **To confirm the env var takes effect:** change `DASHBOARD_LABEL` in the
   Render dashboard's Environment tab, save (Render redeploys automatically),
   and refresh the live URL — the page title/heading updates to match.

## Special configuration notes

- `data/items.json` is created automatically on first run (seeded with 3
  sample bookmarks) and is `.gitignore`d, since it's local/instance state,
  not source code — each fresh deploy starts from the same seed data.
- The Express server serves the front-end statically (`express.static`), so
  the whole app — front-end and back-end — runs from a single deployed
  service; no separate static hosting is needed.

## Screenshots

**Live application** — [rajs-dashboard.onrender.com](https://rajs-dashboard.onrender.com),
heading reads "Raj's Dashboard (Live)" confirming `DASHBOARD_LABEL` is being
read from the environment on the deployed instance:

![Live dashboard](screenshots/live-app.webp)

**Deployment process** — Render build/deploy log showing `npm start` →
`node server.js` → "Your service is live" → requests hitting `/api/config`
and `/api/items`:

![Render deploy log](screenshots/render-deploy-log.webp)

## File structure

```
project4_express_deploy/
├── index.html
├── app.js                 # profile card + bookmarks (now API-backed)
├── fetch_practice.js       # featured user card
├── dashboard_project.js    # fetched posts card
├── server.js               # Express back-end
├── package.json
├── .env.example
├── .gitignore
├── data/
│   └── items.json          # created automatically at runtime
└── README.md
```
