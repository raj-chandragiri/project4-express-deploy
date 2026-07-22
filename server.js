// server.js — Project 4: Express Integration & Cloud Deployment
//
// Real Express.js back-end for the Personal Dashboard. Replaces the
// Project 2/3 localStorage + setTimeout "mock API" for bookmarks with
// actual RESTful endpoints backed by a JSON file on disk.

"use strict";

const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();

const PORT = process.env.PORT || 3000;
// process.env usage (Module 7 requirement): the dashboard's header label
// is read from the environment so it can be changed per-deployment
// (e.g. `eb setenv DASHBOARD_LABEL="..."` or a Render/Vercel env var)
// without touching any code.
const DASHBOARD_LABEL = process.env.DASHBOARD_LABEL || "Raj's Personal Dashboard";

const DATA_FILE = path.join(__dirname, "data", "items.json");

const SEED_ITEMS = [
    { id: 1, title: "MDN Web Docs", url: "https://developer.mozilla.org", category: "Learning", dateAdded: "2026-01-15" },
    { id: 2, title: "GitHub", url: "https://github.com", category: "Work", dateAdded: "2026-02-02" },
    { id: 3, title: "freeCodeCamp", url: "https://www.freecodecamp.org", category: "Learning", dateAdded: "2026-03-10" }
];

/* ------------------------------------------------------------------ */
/* Storage: a JSON file stands in for a database                       */
/* ------------------------------------------------------------------ */

function readItems() {
    try {
        const raw = fs.readFileSync(DATA_FILE, "utf8");
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : SEED_ITEMS;
    } catch (err) {
        return SEED_ITEMS;
    }
}

function writeItems(items) {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2));
}

if (!fs.existsSync(DATA_FILE)) {
    writeItems(SEED_ITEMS);
}

/* ------------------------------------------------------------------ */
/* Middleware                                                           */
/* ------------------------------------------------------------------ */

app.use(express.json());

// Simple request-logging middleware
app.use(function (req, res, next) {
    console.log(new Date().toISOString() + " " + req.method + " " + req.originalUrl);
    next();
});

/* ------------------------------------------------------------------ */
/* API routes                                                           */
/* ------------------------------------------------------------------ */

// Exposes the env-configured dashboard label to the front-end.
app.get("/api/config", function (req, res) {
    res.json({ dashboardLabel: DASHBOARD_LABEL });
});

app.get("/api/items", function (req, res) {
    res.json(readItems());
});

app.post("/api/items", function (req, res) {
    const body = req.body || {};
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const url = typeof body.url === "string" ? body.url.trim() : "";
    const category = typeof body.category === "string" && body.category.trim() ? body.category.trim() : "Other";

    if (!title || !url) {
        return res.status(400).json({ error: "Both title and url are required." });
    }

    const items = readItems();
    const nextId = items.reduce(function (max, item) { return Math.max(max, item.id); }, 0) + 1;

    const newItem = {
        id: nextId,
        title: title,
        url: url,
        category: category,
        dateAdded: new Date().toISOString().slice(0, 10)
    };

    items.push(newItem);
    writeItems(items);

    res.status(201).json(newItem);
});

app.delete("/api/items/:id", function (req, res) {
    const id = Number(req.params.id);
    const items = readItems();
    const remaining = items.filter(function (item) { return item.id !== id; });

    if (remaining.length === items.length) {
        return res.status(404).json({ error: "Item not found." });
    }

    writeItems(remaining);
    res.status(204).end();
});

/* ------------------------------------------------------------------ */
/* Static front-end                                                     */
/* ------------------------------------------------------------------ */

app.use(express.static(__dirname));

app.listen(PORT, function () {
    console.log("Dashboard server running on http://localhost:" + PORT);
});
