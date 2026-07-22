// dashboard_project.js — Project 3: Simulating API Interaction in Your
// Personal Dashboard
//
// Adds a "Fetched Data" section to the dashboard that:
//   - Fetches posts from a public API using fetch() + async/await
//   - Shows loading / error / "no results found" states via try/catch
//   - Lets the user expand a post for details (See Details / Hide Details)
//   - Lets the user filter the fetched posts by title
//   - Lets the user "favorite" a post, simulating a save to a backend API
//     (a real endpoint will replace this once Express.js is introduced)

(function () {
    "use strict";

    var POSTS_API_URL = "https://jsonplaceholder.typicode.com/posts?_limit=12";
    var FAVORITES_KEY = "dashboard_favorite_posts";

    var loadBtn = document.getElementById("load-posts-btn");
    var clearBtn = document.getElementById("clear-posts-btn");
    var searchInput = document.getElementById("post-search");
    var statusEl = document.getElementById("fetch-status");
    var listEl = document.getElementById("post-list");

    var posts = [];          // the most recently fetched batch of posts
    var expandedIds = {};    // postId -> true while that card is expanded
    var favoriteIds = loadFavorites();

    /* ------------------------------------------------------------------ */
    /* Favorites: simulated persistence + simulated API save               */
    /* ------------------------------------------------------------------ */

    function loadFavorites() {
        try {
            var saved = JSON.parse(localStorage.getItem(FAVORITES_KEY));
            return Array.isArray(saved)
                ? saved.reduce(function (set, id) { set[id] = true; return set; }, {})
                : {};
        } catch (err) {
            return {};
        }
    }

    function persistFavorites() {
        var ids = Object.keys(favoriteIds).map(Number);
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
    }

    // Stands in for a real "POST /favorites" call to a backend. There is no
    // server yet, so this just resolves after a short delay to mimic real
    // network latency and give the loading UI something to show.
    function simulateSaveFavorite(postId, isFavorite) {
        return new Promise(function (resolve) {
            setTimeout(function () {
                resolve({ id: postId, favorite: isFavorite });
            }, 400);
        });
    }

    /* ------------------------------------------------------------------ */
    /* Status messages (loading / error / empty)                           */
    /* ------------------------------------------------------------------ */

    function setStatus(message, type) {
        statusEl.textContent = message;
        statusEl.className = "fetch-status" + (type ? " " + type : "");
    }

    function clearStatus() {
        setStatus("", "");
    }

    /* ------------------------------------------------------------------ */
    /* Rendering                                                            */
    /* ------------------------------------------------------------------ */

    // Escapes API text before inserting it via innerHTML.
    function escapeHtml(value) {
        var chars = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
        return String(value).replace(/[&<>"']/g, function (ch) { return chars[ch]; });
    }

    function renderPosts(visiblePosts) {
        if (visiblePosts.length === 0) {
            listEl.innerHTML = "";
            setStatus("No results found.", "empty");
            return;
        }

        clearStatus();

        listEl.innerHTML = visiblePosts.map(function (post) {
            var isExpanded = !!expandedIds[post.id];
            var isFavorited = !!favoriteIds[post.id];
            var preview = post.body.length > 80 ? post.body.slice(0, 80) + "..." : post.body;

            return (
                '<li class="post-card" data-id="' + post.id + '">' +
                    "<h3>" + escapeHtml(post.title) + "</h3>" +
                    "<p>" + escapeHtml(preview) + "</p>" +
                    (isExpanded
                        ? '<div class="post-details"><strong>Full post:</strong><br>' +
                          escapeHtml(post.body) + "<br><br><strong>User ID:</strong> " + post.userId +
                          "</div>"
                        : "") +
                    '<div class="post-card-actions">' +
                        '<button type="button" class="btn-secondary details-btn" data-toggle="' + post.id + '">' +
                            (isExpanded ? "Hide Details" : "See Details") +
                        "</button>" +
                        '<button type="button" class="favorite-btn' + (isFavorited ? " is-favorited" : "") +
                            '" data-favorite="' + post.id + '" title="' +
                            (isFavorited ? "Remove from favorites" : "Save as favorite") + '">' +
                            (isFavorited ? "★" : "☆") +
                        "</button>" +
                    "</div>" +
                "</li>"
            );
        }).join("");
    }

    // Applies the search box's title filter to the currently loaded posts.
    function getFilteredPosts() {
        var query = searchInput.value.trim().toLowerCase();
        if (!query) {
            return posts;
        }
        return posts.filter(function (post) {
            return post.title.toLowerCase().indexOf(query) !== -1;
        });
    }

    function renderVisible() {
        renderPosts(getFilteredPosts());
    }

    /* ------------------------------------------------------------------ */
    /* Fetching posts (async/await + try/catch)                            */
    /* ------------------------------------------------------------------ */

    async function loadPosts() {
        loadBtn.disabled = true;
        searchInput.disabled = true;
        listEl.innerHTML = "";
        setStatus("Loading data...", "loading");

        try {
            const response = await fetch(POSTS_API_URL);

            // fetch() only rejects on a network failure — a 404/500 still
            // resolves, so the ok flag has to be checked explicitly.
            if (!response.ok) {
                throw new Error("Request failed with status " + response.status);
            }

            const data = await response.json();
            posts = Array.isArray(data) ? data : [];

            searchInput.disabled = posts.length === 0;
            renderVisible();
        } catch (error) {
            console.error("Error fetching posts:", error);
            posts = [];
            setStatus("Something went wrong loading the data. Please try again.", "error");
        } finally {
            loadBtn.disabled = false;
        }
    }

    function clearPosts() {
        posts = [];
        expandedIds = {};
        searchInput.value = "";
        searchInput.disabled = true;
        listEl.innerHTML = "";
        clearStatus();
    }

    /* ------------------------------------------------------------------ */
    /* Event handlers                                                       */
    /* ------------------------------------------------------------------ */

    loadBtn.addEventListener("click", loadPosts);
    clearBtn.addEventListener("click", clearPosts);
    searchInput.addEventListener("input", renderVisible);

    // Event delegation: one listener handles every card's "See Details" and
    // favorite-star clicks, since the whole list is re-rendered on updates.
    listEl.addEventListener("click", async function (event) {
        var toggleId = event.target.getAttribute("data-toggle");
        var favoriteId = event.target.getAttribute("data-favorite");

        if (toggleId) {
            expandedIds[toggleId] = !expandedIds[toggleId];
            renderVisible();
            return;
        }

        if (favoriteId) {
            var id = Number(favoriteId);
            var card = event.target.closest(".post-card");
            var willFavorite = !favoriteIds[id];

            event.target.disabled = true;
            if (card) {
                card.classList.add("saving");
            }

            try {
                // Simulated network round-trip — same shape a real
                // fetch(url, { method: "POST" }) call to Express would take.
                await simulateSaveFavorite(id, willFavorite);

                if (willFavorite) {
                    favoriteIds[id] = true;
                } else {
                    delete favoriteIds[id];
                }
                persistFavorites();
            } catch (error) {
                console.error("Error saving favorite:", error);
            } finally {
                renderVisible();
            }
        }
    });
})();
