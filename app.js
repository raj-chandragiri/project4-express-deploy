// app.js — Project 2: Smarter Interactions
//
// Builds on the Project 1 profile card and adds:
//   - Closures that keep form/app state out of the global scope
//   - Reusable input validation with friendly inline error messages
//   - A "Bookmarked Links" feature backed by an array of objects
//   - Array method usage: filter, sort, map, reduce
//   - JSON <-> data conversion to simulate saving to/loading from external storage

(function () {
    "use strict";

    /* ------------------------------------------------------------------ */
    /* Shared helpers                                                       */
    /* ------------------------------------------------------------------ */

    function showFieldError(el, message) {
        el.textContent = message;
    }

    function clearFieldError(el) {
        el.textContent = "";
    }

    // Escapes user-entered text before it is inserted via innerHTML,
    // so a title like "<img src=x onerror=...>" renders as plain text.
    function escapeHtml(value) {
        var chars = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
        return String(value).replace(/[&<>"']/g, function (ch) { return chars[ch]; });
    }

    /* ------------------------------------------------------------------ */
    /* Validation (Module 2) — a factory that returns a reusable validate()*/
    /* function scoped to its own rule list via closure, no globals needed */
    /* ------------------------------------------------------------------ */

    function createValidator(rules) {
        return function validate(value) {
            for (var i = 0; i < rules.length; i++) {
                if (!rules[i].test(value)) {
                    return { valid: false, message: rules[i].message };
                }
            }
            return { valid: true, message: "" };
        };
    }

    var validateName = createValidator([
        { test: function (v) { return v.trim().length > 0; }, message: "Name is required." }
    ]);

    var validateEmail = createValidator([
        { test: function (v) { return v.trim().length > 0; }, message: "Email is required." },
        { test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()); }, message: "Enter a valid email address (e.g. name@example.com)." }
    ]);

    var validateTitle = createValidator([
        { test: function (v) { return v.trim().length > 0; }, message: "Title is required." }
    ]);

    var validateUrl = createValidator([
        { test: function (v) { return v.trim().length > 0; }, message: "URL is required." },
        {
            test: function (v) {
                var value = v.trim();
                var candidate = /^https?:\/\//i.test(value) ? value : "https://" + value;
                try {
                    new URL(candidate);
                    return true;
                } catch (err) {
                    return false;
                }
            },
            message: "Enter a valid URL (e.g. example.com or https://example.com)."
        }
    ]);

    /* ------------------------------------------------------------------ */
    /* Profile manager — closure keeps profile data out of global scope    */
    /* ------------------------------------------------------------------ */

    function createProfileManager() {
        var profile = { name: "", email: "", color: "#b30000" };

        return {
            update: function (fields) {
                profile = Object.assign({}, profile, fields);
                return profile;
            },
            get: function () {
                return Object.assign({}, profile);
            }
        };
    }

    var profileManager = createProfileManager();

    /* ------------------------------------------------------------------ */
    /* Profile card wiring                                                 */
    /* ------------------------------------------------------------------ */

    var profileForm = document.getElementById("profile-form");
    var nameInput = document.getElementById("name-input");
    var emailInput = document.getElementById("email-input");
    var colorInput = document.getElementById("color-input");
    var nameError = document.getElementById("name-error");
    var emailError = document.getElementById("email-error");
    var displayName = document.getElementById("display-name");
    var displayEmail = document.getElementById("display-email");
    var displayColor = document.getElementById("display-color");
    var colorSwatch = document.getElementById("color-swatch");

    profileForm.addEventListener("submit", function (event) {
        event.preventDefault();

        var name = nameInput.value;
        var email = emailInput.value;
        var color = colorInput.value;

        var nameResult = validateName(name);
        var emailResult = validateEmail(email);

        showFieldError(nameError, nameResult.valid ? "" : nameResult.message);
        showFieldError(emailError, emailResult.valid ? "" : emailResult.message);

        if (!nameResult.valid || !emailResult.valid) {
            return;
        }

        var profile = profileManager.update({ name: name.trim(), email: email.trim(), color: color });

        displayName.textContent = profile.name;
        displayEmail.textContent = profile.email;
        displayColor.textContent = profile.color;
        colorSwatch.style.backgroundColor = profile.color;
    });

    // Clear an inline error as soon as the user starts fixing that field
    nameInput.addEventListener("input", function () { clearFieldError(nameError); });
    emailInput.addEventListener("input", function () { clearFieldError(emailError); });

    /* ------------------------------------------------------------------ */
    /* Bookmark store (Project 4) — backed by the real Express API         */
    /* (GET/POST/DELETE /api/items) instead of localStorage                */
    /* ------------------------------------------------------------------ */

    var ITEMS_API_URL = "/api/items";

    function createBookmarkStore() {
        var bookmarks = []; // local cache of the server's current item list

        return {
            fetchAll: async function () {
                var response = await fetch(ITEMS_API_URL);
                if (!response.ok) {
                    throw new Error("Request failed with status " + response.status);
                }
                var data = await response.json();
                bookmarks = Array.isArray(data) ? data : [];
                return bookmarks;
            },
            add: async function (bookmark) {
                var response = await fetch(ITEMS_API_URL, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(bookmark)
                });
                if (!response.ok) {
                    var errBody = await response.json().catch(function () { return {}; });
                    throw new Error(errBody.error || "Request failed with status " + response.status);
                }
                var created = await response.json();
                bookmarks.push(created);
                return created;
            },
            remove: async function (id) {
                var response = await fetch(ITEMS_API_URL + "/" + id, { method: "DELETE" });
                if (!response.ok && response.status !== 404) {
                    throw new Error("Request failed with status " + response.status);
                }
                bookmarks = bookmarks.filter(function (b) { return b.id !== id; });
            },
            clear: async function () {
                var ids = bookmarks.map(function (b) { return b.id; });
                for (var i = 0; i < ids.length; i++) {
                    await this.remove(ids[i]);
                }
            },
            getAll: function () {
                return bookmarks.slice();
            },
            replaceAll: async function (newList) {
                await this.clear();
                for (var i = 0; i < newList.length; i++) {
                    await this.add(newList[i]);
                }
            },
            toJSON: function () {
                return JSON.stringify(bookmarks, null, 2);
            }
        };
    }

    var bookmarkStore = createBookmarkStore();

    /* ------------------------------------------------------------------ */
    /* Bookmarks card wiring                                               */
    /* ------------------------------------------------------------------ */

    var bookmarkForm = document.getElementById("bookmark-form");
    var titleInput = document.getElementById("bookmark-title");
    var urlInput = document.getElementById("bookmark-url");
    var categorySelect = document.getElementById("bookmark-category");
    var titleError = document.getElementById("bookmark-title-error");
    var urlError = document.getElementById("bookmark-url-error");

    var searchInput = document.getElementById("bookmark-search");
    var filterSelect = document.getElementById("bookmark-filter");
    var sortSelect = document.getElementById("bookmark-sort");
    var clearAllBtn = document.getElementById("clear-bookmarks-btn");

    var listEl = document.getElementById("bookmark-list");
    var summaryEl = document.getElementById("category-summary");
    var bookmarkStatusEl = document.getElementById("bookmark-status");
    var dashboardTitleEl = document.getElementById("dashboard-title");

    var toggleJsonBtn = document.getElementById("toggle-json-btn");
    var jsonPanel = document.getElementById("json-panel");
    var jsonOutput = document.getElementById("json-output");
    var jsonInput = document.getElementById("json-input");
    var jsonImportError = document.getElementById("json-import-error");
    var importJsonBtn = document.getElementById("import-json-btn");

    /* ---- Status messages (loading / error), same pattern as Project 3 ---- */

    function setBookmarkStatus(message, type) {
        bookmarkStatusEl.textContent = message;
        bookmarkStatusEl.className = "fetch-status" + (type ? " " + type : "");
    }

    function clearBookmarkStatus() {
        setBookmarkStatus("", "");
    }

    /* ---- Rendering: filter, sort, map and reduce drive the UI ---- */

    function getVisibleBookmarks() {
        var all = bookmarkStore.getAll();
        var query = searchInput.value.trim().toLowerCase();
        var category = filterSelect.value;
        var sortBy = sortSelect.value;

        // filter(): narrow the list down by category and search text
        var visible = all.filter(function (b) {
            var matchesCategory = category === "All" || b.category === category;
            var matchesQuery = !query || b.title.toLowerCase().indexOf(query) !== -1;
            return matchesCategory && matchesQuery;
        });

        // sort(): order the filtered results by the chosen field
        visible.sort(function (a, b) {
            if (sortBy === "title") {
                return a.title.localeCompare(b.title);
            }
            if (sortBy === "category") {
                return a.category.localeCompare(b.category);
            }
            return new Date(b.dateAdded) - new Date(a.dateAdded); // newest first
        });

        return visible;
    }

    function renderSummary() {
        // reduce(): tally how many bookmarks fall into each category
        var counts = bookmarkStore.getAll().reduce(function (tally, b) {
            tally[b.category] = (tally[b.category] || 0) + 1;
            return tally;
        }, {});

        var tags = Object.keys(counts).map(function (category) {
            return '<span class="tag">' + escapeHtml(category) + " (" + counts[category] + ")</span>";
        });

        summaryEl.innerHTML = tags.join("") || '<span class="tag">No bookmarks yet</span>';
    }

    function renderList() {
        var visible = getVisibleBookmarks();

        if (visible.length === 0) {
            listEl.innerHTML = '<li class="empty-state">No bookmarks match your search/filter.</li>';
            return;
        }

        // map(): turn each bookmark object into a markup string
        listEl.innerHTML = visible.map(function (b) {
            return (
                '<li class="bookmark-item" data-id="' + b.id + '">' +
                    '<div>' +
                        '<a href="' + escapeHtml(b.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(b.title) + '</a>' +
                        '<div class="bookmark-meta">' + escapeHtml(b.category) + ' &middot; added ' + escapeHtml(b.dateAdded) + '</div>' +
                    '</div>' +
                    '<button type="button" class="btn-danger" data-remove="' + b.id + '" title="Remove this bookmark">Remove</button>' +
                '</li>'
            );
        }).join("");
    }

    function renderJson() {
        jsonOutput.value = bookmarkStore.toJSON();
    }

    function renderAll() {
        clearBookmarkStatus();
        renderSummary();
        renderList();
        renderJson();
    }

    /* ---- Event handlers ---- */

    bookmarkForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        var title = titleInput.value;
        var url = urlInput.value;

        var titleResult = validateTitle(title);
        var urlResult = validateUrl(url);

        showFieldError(titleError, titleResult.valid ? "" : titleResult.message);
        showFieldError(urlError, urlResult.valid ? "" : urlResult.message);

        if (!titleResult.valid || !urlResult.valid) {
            return;
        }

        var trimmedUrl = url.trim();
        var normalizedUrl = /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : "https://" + trimmedUrl;
        var submitBtn = bookmarkForm.querySelector("button[type='submit']");

        submitBtn.disabled = true;
        clearBookmarkStatus();

        try {
            await bookmarkStore.add({
                title: title.trim(),
                url: normalizedUrl,
                category: categorySelect.value
            });

            bookmarkForm.reset();
            renderAll();
        } catch (error) {
            console.error("Error saving bookmark:", error);
            setBookmarkStatus("Couldn't save that bookmark. Please try again.", "error");
        } finally {
            submitBtn.disabled = false;
        }
    });

    titleInput.addEventListener("input", function () { clearFieldError(titleError); });
    urlInput.addEventListener("input", function () { clearFieldError(urlError); });

    // Event delegation: one listener handles "Remove" clicks for every bookmark
    listEl.addEventListener("click", async function (event) {
        var id = event.target.getAttribute("data-remove");
        if (!id) {
            return;
        }

        event.target.disabled = true;
        try {
            await bookmarkStore.remove(Number(id));
            renderAll();
        } catch (error) {
            console.error("Error removing bookmark:", error);
            setBookmarkStatus("Couldn't remove that bookmark. Please try again.", "error");
            event.target.disabled = false;
        }
    });

    searchInput.addEventListener("input", renderList);
    filterSelect.addEventListener("change", renderList);
    sortSelect.addEventListener("change", renderList);

    clearAllBtn.addEventListener("click", async function () {
        if (!confirm("Remove all bookmarks? This cannot be undone.")) {
            return;
        }

        clearAllBtn.disabled = true;
        setBookmarkStatus("Clearing bookmarks...", "loading");
        try {
            await bookmarkStore.clear();
            renderAll();
        } catch (error) {
            console.error("Error clearing bookmarks:", error);
            setBookmarkStatus("Couldn't clear all bookmarks. Please try again.", "error");
        } finally {
            clearAllBtn.disabled = false;
        }
    });

    toggleJsonBtn.addEventListener("click", function () {
        var isHidden = jsonPanel.hasAttribute("hidden");
        if (isHidden) {
            jsonPanel.removeAttribute("hidden");
            renderJson();
            toggleJsonBtn.textContent = "Hide JSON Data";
        } else {
            jsonPanel.setAttribute("hidden", "");
            toggleJsonBtn.textContent = "Show JSON Data";
        }
    });

    importJsonBtn.addEventListener("click", async function () {
        clearFieldError(jsonImportError);

        var parsed;
        try {
            parsed = JSON.parse(jsonInput.value);
            if (!Array.isArray(parsed)) {
                throw new Error("JSON must be an array of bookmark objects.");
            }
        } catch (err) {
            showFieldError(jsonImportError, "Import failed: " + err.message);
            return;
        }

        importJsonBtn.disabled = true;
        setBookmarkStatus("Importing bookmarks...", "loading");
        try {
            await bookmarkStore.replaceAll(parsed);
            jsonInput.value = "";
            renderAll();
        } catch (err) {
            console.error("Error importing bookmarks:", err);
            setBookmarkStatus("Import failed: " + err.message, "error");
        } finally {
            importJsonBtn.disabled = false;
        }
    });

    /* ------------------------------------------------------------------ */
    /* Init — load the env-configured page label, then the bookmark list   */
    /* from the Express API (GET /api/items)                               */
    /* ------------------------------------------------------------------ */

    async function loadDashboardConfig() {
        try {
            var response = await fetch("/api/config");
            if (!response.ok) {
                return;
            }
            var config = await response.json();
            if (config.dashboardLabel) {
                dashboardTitleEl.textContent = config.dashboardLabel;
                document.title = config.dashboardLabel;
            }
        } catch (error) {
            // Non-critical: fall back to the static title already in the HTML.
            console.error("Error loading dashboard config:", error);
        }
    }

    async function init() {
        loadDashboardConfig();

        setBookmarkStatus("Loading bookmarks...", "loading");
        try {
            await bookmarkStore.fetchAll();
            renderAll();
        } catch (error) {
            console.error("Error loading bookmarks:", error);
            summaryEl.innerHTML = "";
            listEl.innerHTML = "";
            setBookmarkStatus("Couldn't load bookmarks from the server. Please refresh to try again.", "error");
        }
    }

    init();
})();
