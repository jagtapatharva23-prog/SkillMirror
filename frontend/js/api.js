 // api.js
// Central place for the API base URL and shared fetch helpers.
// Import this file in every page before any page-specific JS.

// ── Base URL ────────────────────────────────────────────────────────────────
// Change this one constant to point to your server. Never repeat the URL elsewhere.
const API_BASE_URL = "http://127.0.0.1:8000";

// ── Token helpers ────────────────────────────────────────────────────────────

/** Save the JWT token to localStorage. */
function saveToken(token) {
    localStorage.setItem("skillmirror_token", token);
}

/** Read the JWT token from localStorage. Returns null if not found. */
function getToken() {
    return localStorage.getItem("skillmirror_token");
}

/** Remove the JWT token (used on logout). */
function clearToken() {
    localStorage.removeItem("skillmirror_token");
}

// ── Fetch helpers ─────────────────────────────────────────────────────────────

/**
 * Send a POST request with a JSON body.
 * Returns the parsed JSON response or throws an Error.
 * The thrown error includes a `status` property set to the HTTP status code,
 * so callers can tell apart a 401 (bad token) from a network failure.
 */
async function apiPost(path, body) {
    const response = await fetch(API_BASE_URL + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
        // Use the server's detail message when available.
        const err = new Error(data.detail || "Something went wrong. Please try again.");
        // Attach the HTTP status code so callers can inspect it.
        err.status = response.status;
        throw err;
    }

    return data;
}

/**
 * Send a GET request with the stored JWT token in the Authorization header.
 * Returns the parsed JSON response or throws an Error.
 * The thrown error includes a `status` property set to the HTTP status code,
 * so callers can tell apart a 401 (bad token) from a network failure.
 */
async function apiGet(path) {
    const token = getToken();

    const response = await fetch(API_BASE_URL + path, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    });

    const data = await response.json();

    if (!response.ok) {
        const err = new Error(data.detail || "Something went wrong. Please try again.");
        // Attach the HTTP status code so callers can inspect it.
        err.status = response.status;
        throw err;
    }

    return data;
}

/**
 * Send a PUT request with a JSON body and the stored JWT token.
 * Formats validation errors when detail is a list of error objects.
 */
async function apiPut(path, body) {
    const token = getToken();

    const response = await fetch(API_BASE_URL + path, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
        let message = "Something went wrong. Please try again.";
        if (Array.isArray(data.detail)) {
            message = data.detail
                .map(function (item) {
                    const msg = (item && item.msg) ? String(item.msg) : "";
                    return msg.replace(/^Value error,\s*/, "");
                })
                .filter(Boolean)
                .join(" ");
        } else if (typeof data.detail === "string") {
            message = data.detail;
        }
        const err = new Error(message || "Something went wrong. Please try again.");
        err.status = response.status;
        throw err;
    }

    return data;
}

/**
 * Send a DELETE request with the stored JWT token.
 * Formats validation errors when detail is a list of error objects.
 */
async function apiDelete(path) {
    const token = getToken();

    const response = await fetch(API_BASE_URL + path, {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    });

    const data = await response.json();

    if (!response.ok) {
        let message = "Something went wrong. Please try again.";
        if (Array.isArray(data.detail)) {
            message = data.detail
                .map(function (item) {
                    const msg = (item && item.msg) ? String(item.msg) : "";
                    return msg.replace(/^Value error,\s*/, "");
                })
                .filter(Boolean)
                .join(" ");
        } else if (typeof data.detail === "string") {
            message = data.detail;
        }
        const err = new Error(message || "Something went wrong. Please try again.");
        err.status = response.status;
        throw err;
    }

    return data;
}

/**
 * Send a PUT request with a JSON body and the stored JWT token.
 * Formats validation errors when detail is a list of error objects.
 */
async function apiPut(path, body) {
    const token = getToken();

    const response = await fetch(API_BASE_URL + path, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
        let message = "Something went wrong. Please try again.";
        if (Array.isArray(data.detail)) {
            message = data.detail
                .map(function (item) {
                    const msg = (item && item.msg) ? String(item.msg) : "";
                    return msg.replace(/^Value error,\s*/, "");
                })
                .filter(Boolean)
                .join(" ");
        } else if (typeof data.detail === "string") {
            message = data.detail;
        }
        const err = new Error(message || "Something went wrong. Please try again.");
        err.status = response.status;
        throw err;
    }

    return data;
}

/**
 * Send a DELETE request with the stored JWT token.
 * Formats validation errors when detail is a list of error objects.
 */
async function apiDelete(path) {
    const token = getToken();

    const response = await fetch(API_BASE_URL + path, {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    });

    const data = await response.json();

    if (!response.ok) {
        let message = "Something went wrong. Please try again.";
        if (Array.isArray(data.detail)) {
            message = data.detail
                .map(function (item) {
                    const msg = (item && item.msg) ? String(item.msg) : "";
                    return msg.replace(/^Value error,\s*/, "");
                })
                .filter(Boolean)
                .join(" ");
        } else if (typeof data.detail === "string") {
            message = data.detail;
        }
        const err = new Error(message || "Something went wrong. Please try again.");
        err.status = response.status;
        throw err;
    }

    return data;
}
