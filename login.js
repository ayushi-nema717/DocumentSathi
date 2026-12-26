
const loginForm = document.getElementById("loginForm");
const guestBtn = document.getElementById("guestBtn");

// Login functionality
loginForm.addEventListener("submit", function(e) {
    e.preventDefault();

    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;

    const users = JSON.parse(localStorage.getItem("users")) || [];

    const user = users.find(function(u) {
        return u.email.toLowerCase() === email && u.password === password;
    });

    if (user) {
        localStorage.removeItem("guestMode");
        localStorage.setItem("loggedInUser", JSON.stringify(user));

        alert("Login successful!");
        window.location.href = "index.html";
    } else {
        alert("Invalid email or password. Please register first.");
    }
});

// Guest functionality
guestBtn.addEventListener("click", function() {
    localStorage.removeItem("loggedInUser");
    localStorage.setItem("guestMode", "true");

    window.location.href = "index.html";
});
