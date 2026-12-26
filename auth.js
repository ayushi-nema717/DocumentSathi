
// Get current page name
const currentPage = window.location.pathname.split("/").pop();

// Get login information
const loggedInUser = localStorage.getItem("loggedInUser");
const guestMode = localStorage.getItem("guestMode");

// Check valid login session
let userData = null;

try {
    userData = JSON.parse(loggedInUser);

    if (!userData || !userData.email || !userData.name) {
        userData = null;
    }
} catch (error) {
    userData = null;
}

// Protect all pages except login and registration
if (
    currentPage !== "login.html" &&
    currentPage !== "register.html" &&
    !userData &&
    guestMode !== "true"
) {
    localStorage.removeItem("loggedInUser");
    window.location.replace("login.html");
}

// Logout functionality
const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", function() {
        localStorage.removeItem("loggedInUser");
        localStorage.removeItem("guestMode");

        window.location.replace("login.html");
    });
}

// Display user information
const welcomeUser = document.getElementById("welcomeUser");
const profileName = document.getElementById("profileName");

if (welcomeUser) {
    welcomeUser.textContent = userData
        ? `Welcome, ${userData.name}! 👋`
        : "Welcome, Guest! 👋";
}

if (profileName) {
    profileName.textContent = userData
        ? userData.name
        : "Guest User";
}
