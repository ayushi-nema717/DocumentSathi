
console.log("DocumentSathi Dashboard loaded!");

// =====================================
// DAY 15 - IMPROVED DASHBOARD JAVASCRIPT
// =====================================

// 1. GET DOCUMENTS FROM LOCAL STORAGE

let documents = [];

try {
    documents = JSON.parse(localStorage.getItem("documents")) || [];

    if (!Array.isArray(documents)) {
        documents = [];
    }
} catch (error) {
    console.error("Error loading documents:", error);
    documents = [];
}


// 2. COMMON DATE PARSING FUNCTION

function parseExpiryDate(dateString) {

    if (!dateString) return null;

    const parts = dateString.split(/[/-]/);

    if (parts.length !== 3) return null;

    const day = Number(parts[0]);
    const month = Number(parts[1]);
    const year = Number(parts[2]);

    if (!day || !month || !year) return null;

    const date = new Date(year, month - 1, day);

    // Validate actual calendar date
    if (
        date.getDate() !== day ||
        date.getMonth() !== month - 1 ||
        date.getFullYear() !== year
    ) {
        return null;
    }

    date.setHours(0, 0, 0, 0);

    return date;
}


// 3. CALCULATE DAYS LEFT

function getDaysLeft(expiryDate) {

    const date = parseExpiryDate(expiryDate);

    if (!date) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return Math.round(
        (date - today) / (1000 * 60 * 60 * 24)
    );
}


// 4. GET DOCUMENT STATUS

function getDocumentStatus(daysLeft) {

    if (daysLeft === null) return "Unknown";

    if (daysLeft < 0) return "Expired";

    if (daysLeft <= 7) return "Urgent";

    if (daysLeft <= 30) return "Upcoming";

    return "Valid";
}


// 5. DASHBOARD SUMMARY

function updateDashboardSummary() {

    let expired = 0;
    let upcoming = 0;
    let active = 0;

    documents.forEach(doc => {

        const daysLeft = getDaysLeft(doc.expiryDate);

        if (daysLeft === null) return;

        if (daysLeft < 0) {
            expired++;
        } else if (daysLeft <= 30) {
            upcoming++;
        } else {
            active++;
        }
    });

    const totalElement = document.getElementById("dashboardTotal");
    const activeElement = document.getElementById("dashboardActive");
    const upcomingElement = document.getElementById("dashboardUpcoming");
    const expiredElement = document.getElementById("dashboardExpired");

    if (totalElement) totalElement.innerText = documents.length;
    if (activeElement) activeElement.innerText = active;
    if (upcomingElement) upcomingElement.innerText = upcoming;
    if (expiredElement) expiredElement.innerText = expired;
}


// 6. RECENT DOCUMENTS TABLE

function displayRecentDocuments() {

    const recentDocuments = document.getElementById("recentDocuments");

    if (!recentDocuments) return;

    recentDocuments.innerHTML = "";

    if (documents.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 4;
        cell.textContent = "No documents added yet.";

        row.appendChild(cell);
        recentDocuments.appendChild(row);

        return;
    }

    const recent = [...documents].reverse().slice(0, 4);

    recent.forEach(doc => {

        const daysLeft = getDaysLeft(doc.expiryDate);
        const status = getDocumentStatus(daysLeft);

        const row = document.createElement("tr");

        const typeCell = document.createElement("td");
        const nameCell = document.createElement("td");
        const expiryCell = document.createElement("td");
        const statusCell = document.createElement("td");

        const statusSpan = document.createElement("span");

        typeCell.innerHTML = "";
        typeCell.textContent = doc.type || "Document";

        nameCell.textContent = doc.name || "Not identified";

        expiryCell.textContent = doc.expiryDate || "Not available";

        statusSpan.className =
            "status " + status.toLowerCase();

        statusSpan.textContent = status;

        statusCell.appendChild(statusSpan);

        row.appendChild(typeCell);
        row.appendChild(nameCell);
        row.appendChild(expiryCell);
        row.appendChild(statusCell);

        recentDocuments.appendChild(row);
    });
}


// 7. DASHBOARD UPCOMING REMINDERS

function displayDashboardReminders() {

    const dashboardReminderList =
        document.getElementById("dashboardReminderList");

    const dashboardReminderCount =
        document.getElementById("dashboardReminderCount");

    if (!dashboardReminderList) return;

    dashboardReminderList.innerHTML = "";

    const upcomingDocuments = documents

        .map(doc => {

            const expiryDate = parseExpiryDate(doc.expiryDate);

            if (!expiryDate) return null;

            const daysLeft = getDaysLeft(doc.expiryDate);

            return {
                ...doc,
                expiryDate,
                daysLeft
            };
        })

        .filter(doc =>
            doc !== null &&
            doc.daysLeft >= 0 &&
            doc.daysLeft <= 30
        )

        .sort((a, b) => a.daysLeft - b.daysLeft);


    // Update reminder count

    if (dashboardReminderCount) {
        dashboardReminderCount.innerText =
            upcomingDocuments.length;
    }


    // No reminders available

    if (upcomingDocuments.length === 0) {

        const message = document.createElement("p");

        message.textContent = "No upcoming reminders yet.";

        dashboardReminderList.appendChild(message);

        return;
    }


    // Display reminder cards

    upcomingDocuments.forEach(doc => {

        const reminderItem = document.createElement("div");
        reminderItem.className = "reminder-item";

        const reminderDate = document.createElement("div");
        reminderDate.className = "reminder-date";

        const day = document.createElement("strong");

        day.textContent = String(
            doc.expiryDate.getDate()
        ).padStart(2, "0");

        const month = document.createElement("span");

        month.textContent = doc.expiryDate
            .toLocaleString("en", { month: "short" })
            .toUpperCase();

        reminderDate.appendChild(day);
        reminderDate.appendChild(month);


        const details = document.createElement("div");
        details.className = "reminder-details";

        const title = document.createElement("h4");

        title.textContent = doc.type || "Document";

        const description = document.createElement("p");

        description.textContent =
            (doc.name || "Not identified") +
            " · " +
            (
                doc.daysLeft === 0
                    ? "Expires today"
                    : doc.daysLeft + " days left"
            );

        details.appendChild(title);
        details.appendChild(description);

        reminderItem.appendChild(reminderDate);
        reminderItem.appendChild(details);

        dashboardReminderList.appendChild(reminderItem);
    });
}


// 8. INITIALIZE DASHBOARD

function initializeDashboard() {

    updateDashboardSummary();

    displayRecentDocuments();

    displayDashboardReminders();

}


// RUN DASHBOARD

initializeDashboard();

console.log("DocumentSathi Dashboard initialized successfully!");
