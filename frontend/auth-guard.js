
/* ==========================================
   NEUROVISION AI - AUTHENTICATION GUARD
========================================== */

const AUTH_API = "https://neurovision-ai-backend-bwz8.onrender.com";

// Hide the entire page until authentication is verified
document.documentElement.style.visibility = "hidden";

const authToken = localStorage.getItem("neurovision_token");

if (!authToken) {
    window.location.replace("login.html");
} else {

    fetch(`${AUTH_API}/auth/me`, {
        method: "GET",
        headers: {
            "Authorization": `Bearer ${authToken}`
        }
    })
    .then(async response => {

        if (!response.ok) {
            throw new Error("Invalid or expired token");
        }

        return response.json();

    })
    .then(user => {

        localStorage.setItem(
            "neurovision_user",
            JSON.stringify(user)
        );

        // Reveal dashboard only after successful verification
        document.documentElement.style.visibility = "visible";

    })
    .catch(() => {

        localStorage.removeItem("neurovision_token");
        localStorage.removeItem("neurovision_user");

        window.location.replace("login.html");

    });

}

