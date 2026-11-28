
const API_BASE_URL = "https://neurovision-ai-backend-bwz8.onrender.com";

// DOM elements
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const showRegisterBtn = document.getElementById("showRegister");
const showLoginBtn = document.getElementById("showLogin");

const formTitle = document.getElementById("formTitle");
const formSubtitle = document.getElementById("formSubtitle");
const messageBox = document.getElementById("message");

let currentForm = "login";

// ========================================
// MESSAGE DISPLAY
// ========================================

function showMessage(message, type = "error") {
    messageBox.textContent = message;
    messageBox.className = `message ${type}`;
}

function clearMessage() {
    messageBox.textContent = "";
    messageBox.className = "message";
}

// ========================================
// FORM SWITCHING
// ========================================

function switchToRegister() {
    currentForm = "register";

    loginForm.style.display = "none";
    registerForm.style.display = "block";

    formTitle.textContent = "Create your account";
    formSubtitle.textContent =
        "Join NeuroVision AI and access the research analysis dashboard.";

    clearMessage();
}

function switchToLogin() {
    currentForm = "login";

    registerForm.style.display = "none";
    loginForm.style.display = "block";

    formTitle.textContent = "Welcome back";
    formSubtitle.textContent =
        "Sign in to access your NeuroVision AI dashboard.";

    clearMessage();
}

showRegisterBtn?.addEventListener("click", switchToRegister);
showLoginBtn?.addEventListener("click", switchToLogin);

// ========================================
// PASSWORD VISIBILITY
// ========================================

document.querySelectorAll(".toggle-password").forEach(button => {
    button.addEventListener("click", () => {
        const targetId = button.dataset.target;
        const passwordInput = document.getElementById(targetId);

        if (!passwordInput) return;

        if (passwordInput.type === "password") {
            passwordInput.type = "text";
            button.textContent = "Hide";
        } else {
            passwordInput.type = "password";
            button.textContent = "Show";
        }
    });
});

// ========================================
// REGISTER
// ========================================

registerForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    clearMessage();

    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;

    if (!name || !email || !password) {
        showMessage("Please fill in all required fields.");
        return;
    }

    if (password.length < 8) {
        showMessage("Password must contain at least 8 characters.");
        return;
    }

    const submitButton = registerForm.querySelector(".submit-button");

    submitButton.disabled = true;
    submitButton.textContent = "Creating account...";

    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: name,
                email: email,
                password: password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            const errorMessage =
                typeof data.detail === "string"
                    ? data.detail
                    : "Registration failed. Please check your details.";

            throw new Error(errorMessage);
        }

        showMessage(
            "Account created successfully! Please sign in.",
            "success"
        );

        registerForm.reset();

        setTimeout(() => {
            switchToLogin();

            const loginEmail = document.getElementById("loginEmail");

            if (loginEmail) {
                loginEmail.value = email;
            }
        }, 1200);

    } catch (error) {
        showMessage(error.message || "Unable to register.");

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Create Account";
    }
});

// ========================================
// LOGIN
// ========================================

loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    clearMessage();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    if (!email || !password) {
        showMessage("Please enter your email and password.");
        return;
    }

    const submitButton = loginForm.querySelector(".submit-button");

    submitButton.disabled = true;
    submitButton.textContent = "Signing in...";

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            const errorMessage =
                typeof data.detail === "string"
                    ? data.detail
                    : "Invalid email or password.";

            throw new Error(errorMessage);
        }

        // Store token and user information
        localStorage.setItem("neurovision_token", data.access_token);

        if (data.user) {
            localStorage.setItem(
                "neurovision_user",
                JSON.stringify(data.user)
            );
        }

        showMessage("Login successful! Opening dashboard...", "success");

        setTimeout(() => {
            window.location.href = "index.html";
        }, 800);

    } catch (error) {
        showMessage(error.message || "Login failed.");

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Sign In";
    }
});

