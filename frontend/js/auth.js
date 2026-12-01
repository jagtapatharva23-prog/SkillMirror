// auth.js
// Handles all interactivity for the Login and Register page (auth.html).

// ── Redirect if already logged in ────────────────────────────────────────────
// If a valid token is already stored, check it against the server.
(async function redirectIfLoggedIn() {
    const token = getToken();
    if (!token) return;

    try {
        await apiGet("/api/auth/me");
        // Token is valid — check if profile is completed.
        try {
            const status = await apiGet("/api/profile/status");
            if (status && status.profile_completed === false) {
                window.location.href = "profile-setup.html";
                return;
            }
            window.location.href = "dashboard.html";
        } catch {
            // If the status call fails for any reason, go to dashboard.html.
            window.location.href = "dashboard.html";
        }
    } catch (err) {
        // Clear the token ONLY when the server explicitly rejects it (401).
        // For any other error (e.g. server is down), keep the token and stay
        // on the login page so the student is not unexpectedly logged out.
        if (err.status === 401) {
            clearToken();
        }
    }
})();

// ── DOM references ────────────────────────────────────────────────────────────

const loginSection    = document.getElementById("login-section");
const registerSection = document.getElementById("register-section");
const toRegisterLink  = document.getElementById("to-register-link");
const toLoginLink     = document.getElementById("to-login-link");

// Login form elements
const loginForm        = document.getElementById("login-form");
const loginEmail       = document.getElementById("login-email");
const loginPassword    = document.getElementById("login-password");
const showLoginPwd     = document.getElementById("show-login-password");
const loginBtn         = document.getElementById("login-btn");
const loginMessage     = document.getElementById("login-message");

// Register form elements
const registerForm     = document.getElementById("register-form");
const regName          = document.getElementById("reg-name");
const regEmail         = document.getElementById("reg-email");
const regDepartment    = document.getElementById("reg-department");
const regSemester      = document.getElementById("reg-semester");
const regPassword      = document.getElementById("reg-password");
const regConfirm       = document.getElementById("reg-confirm");
const showRegPwd       = document.getElementById("show-reg-password");
const regConsent       = document.getElementById("reg-consent");
const registerBtn      = document.getElementById("register-btn");
const registerMessage  = document.getElementById("register-message");

// ── Toggle between Login and Register ─────────────────────────────────────────

/** Switch the visible form to the Register form. */
function showRegister() {
    loginSection.classList.add("hidden");
    registerSection.classList.remove("hidden");
    clearMessages();
}

/** Switch the visible form to the Login form. */
function showLogin() {
    registerSection.classList.add("hidden");
    loginSection.classList.remove("hidden");
    clearMessages();
}

toRegisterLink.addEventListener("click", function (event) {
    event.preventDefault();
    showRegister();
});

toLoginLink.addEventListener("click", function (event) {
    event.preventDefault();
    showLogin();
});

// ── Show / hide password toggles ──────────────────────────────────────────────

/** Toggle the input type between "password" and "text". */
function togglePasswordVisibility(inputEl) {
    inputEl.type = inputEl.type === "password" ? "text" : "password";
}

showLoginPwd.addEventListener("change", function () {
    togglePasswordVisibility(loginPassword);
});

showRegPwd.addEventListener("change", function () {
    togglePasswordVisibility(regPassword);
    togglePasswordVisibility(regConfirm);
});

// ── Message helpers ───────────────────────────────────────────────────────────

/** Clear all status messages and reset button states. */
function clearMessages() {
    setMessage(loginMessage, "", "");
    setMessage(registerMessage, "", "");
}

/**
 * Display a message inside a message container.
 * type: "error" | "success" | ""
 */
function setMessage(el, text, type) {
    el.textContent = text;
    el.className = "message-box";  // reset classes

    if (type === "error") {
        el.classList.add("message-error");
    } else if (type === "success") {
        el.classList.add("message-success");
    }

    el.style.display = text ? "block" : "none";
}

/** Disable a button and show a loading label. */
function setLoading(btn, loading, defaultLabel) {
    btn.disabled = loading;
    btn.textContent = loading ? "Please wait…" : defaultLabel;
}

// ── Frontend validation helpers ───────────────────────────────────────────────

/** Return true when the email matches a basic email pattern. */
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Return true when the password meets the strength rules.
 * Rules: 8–72 characters, at least one letter, at least one number.
 * The 72-character limit matches the bcrypt maximum.
 */
function isStrongPassword(pwd) {
    if (pwd.length < 8)  return false;
    if (pwd.length > 72) return false;
    if (!/[A-Za-z]/.test(pwd)) return false;
    if (!/\d/.test(pwd))       return false;
    return true;
}

// ── Login form submission ─────────────────────────────────────────────────────

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    setMessage(loginMessage, "", "");

    const email    = loginEmail.value.trim();
    const password = loginPassword.value;

    // ── Client-side validation ──────────────────────────────────────────────

    if (!email || !password) {
        setMessage(loginMessage, "Please fill in all fields.", "error");
        return;
    }

    if (!isValidEmail(email)) {
        setMessage(loginMessage, "Please enter a valid email address.", "error");
        return;
    }

    // ── Call API ────────────────────────────────────────────────────────────

    setLoading(loginBtn, true, "Log In");

    try {
        const result = await apiPost("/api/auth/login", { email, password });

        // Save the token and the student name for use on other pages.
        saveToken(result.token);
        localStorage.setItem("skillmirror_name", result.name);

        setMessage(loginMessage, "Login successful! Redirecting…", "success");

        // Check profile status to determine destination.
        let targetPage = "dashboard.html";
        try {
            const status = await apiGet("/api/profile/status");
            if (status && status.profile_completed === false) {
                targetPage = "profile-setup.html";
            }
        } catch {
            // If the status call fails for any reason, default to dashboard.html.
            targetPage = "dashboard.html";
        }

        // Brief pause so the student sees the success message.
        setTimeout(function () {
            window.location.href = targetPage;
        }, 800);

    } catch (err) {
        setMessage(loginMessage, err.message, "error");
    } finally {
        setLoading(loginBtn, false, "Log In");
    }
});

// ── Register form submission ──────────────────────────────────────────────────

registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    setMessage(registerMessage, "", "");

    const name       = regName.value.trim();
    const email      = regEmail.value.trim();
    const department = regDepartment.value;
    const semester   = parseInt(regSemester.value, 10);
    const password   = regPassword.value;
    const confirm    = regConfirm.value;
    const consent    = regConsent.checked;

    // ── Client-side validation ──────────────────────────────────────────────

    if (!name) {
        setMessage(registerMessage, "Please enter your full name.", "error");
        return;
    }

    if (!isValidEmail(email)) {
        setMessage(registerMessage, "Please enter a valid email address.", "error");
        return;
    }

    if (!department) {
        setMessage(registerMessage, "Please select your department.", "error");
        return;
    }

    if (!semester || semester < 1 || semester > 8) {
        setMessage(registerMessage, "Please select your current semester.", "error");
        return;
    }

    if (!isStrongPassword(password)) {
        setMessage(
            registerMessage,
            "Password must be at least 8 characters and include at least one letter and one number.",
            "error"
        );
        return;
    }

    if (password !== confirm) {
        setMessage(registerMessage, "Passwords do not match.", "error");
        return;
    }

    if (!consent) {
        setMessage(registerMessage, "Please tick the consent box to create your account.", "error");
        return;
    }

    // ── Call API ────────────────────────────────────────────────────────────

    setLoading(registerBtn, true, "Create Account");

    try {
        const result = await apiPost("/api/auth/register", {
            name,
            email,
            department,
            semester,
            password,
            consent,
        });

        setMessage(registerMessage, result.message, "success");

        // Pre-fill the login email for convenience, then switch to login form.
        setTimeout(function () {
            loginEmail.value = email;
            showLogin();
            setMessage(
                loginMessage,
                "Account created! Please log in with your new credentials.",
                "success"
            );
        }, 1500);

    } catch (err) {
        setMessage(registerMessage, err.message, "error");
    } finally {
        setLoading(registerBtn, false, "Create Account");
    }
});
