// fetch_practice.js — Practice 8: Fetching External Data &
// Displaying It in the Dashboard
//
// Adds a "Featured User" card to the dashboard. Uses fetch() with
// async/await to retrieve a user from the JSONPlaceholder API,
// parses the JSON response, and renders it into the DOM. Includes
// a "Load User" button, a loading state, and error handling.

(function () {
    "use strict";

    var API_URL = "https://jsonplaceholder.typicode.com/users/1";

    var loadUserBtn = document.getElementById("load-user-btn");
    var userDisplay = document.getElementById("user-display");

    // Escapes API text before inserting it via innerHTML, so nothing in
    // the response can be interpreted as markup.
    function escapeHtml(value) {
        var chars = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
        return String(value).replace(/[&<>"']/g, function (ch) { return chars[ch]; });
    }

    // ------------------------------------------------------------------
    // Fetch + Display (async/await)
    // ------------------------------------------------------------------
    // async/await lets this function read top-to-bottom like synchronous
    // code, even though fetch() and response.json() are both asynchronous
    // under the hood (each returns a Promise).
    async function getUser() {
        // Show a loading state immediately, before the network request settles.
        userDisplay.innerHTML = '<p class="loading">Loading user...</p>';

        try {
            const response = await fetch(API_URL);

            // fetch() only rejects on a network failure — a 404/500 still
            // resolves successfully, so the "ok" flag must be checked by hand.
            if (!response.ok) {
                throw new Error("Request failed with status " + response.status);
            }

            const user = await response.json();

            userDisplay.innerHTML =
                "<p><strong>Name:</strong> " + escapeHtml(user.name) + "</p>" +
                "<p><strong>Email:</strong> " + escapeHtml(user.email) + "</p>" +
                "<p><strong>City:</strong> " + escapeHtml(user.address.city) + "</p>";
        } catch (error) {
            // Handles network errors, bad responses, and JSON parsing errors.
            console.error("Error fetching user:", error);
            userDisplay.textContent = "Unable to load user data.";
        }
    }

    // ------------------------------------------------------------------
    // Wiring
    // ------------------------------------------------------------------

    loadUserBtn.addEventListener("click", getUser);

    // Load a featured user automatically when the dashboard first opens.
    getUser();
})();
