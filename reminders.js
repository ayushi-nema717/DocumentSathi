console.log("DocumentSathi Reminders loaded!");

// =====================================
// 1. GET SAVED DOCUMENTS
// =====================================

let documents = [];

try {
    documents = JSON.parse(
        localStorage.getItem("documents") || "[]"
    );

    if (!Array.isArray(documents)) {
        documents = [];
    }
} catch (error) {
    console.error("Error loading documents:", error);
}

const reminderList = document.getElementById("reminderList");
const statusFilter = document.getElementById("statusFilter");

const enableNotificationsBtn = document.getElementById(
    "enableNotificationsBtn"
);

// =====================================
// 2. PARSE EXPIRY DATE
// =====================================

function parseExpiryDate(expiryDate) {

    if (!expiryDate) return null;

    let day, month, year;

    // YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) {

        const parts = expiryDate.split("-");

        year = Number(parts[0]);
        month = Number(parts[1]);
        day = Number(parts[2]);
    }

    // DD/MM/YYYY or DD-MM-YYYY
    else if (/^\d{2}[/-]\d{2}[/-]\d{4}$/.test(expiryDate)) {

        const parts = expiryDate.split(/[/-]/);

        day = Number(parts[0]);
        month = Number(parts[1]);
        year = Number(parts[2]);
    }

    else {
        return null;
    }

    const date = new Date(Date.UTC(year, month - 1, day));

    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return null;
    }

    return date;
}

// =====================================
// 3. CALCULATE DAYS LEFT
// =====================================

function getDaysLeft(expiryDate) {

    const expiry = parseExpiryDate(expiryDate);

    if (!expiry) return null;

    const today = new Date();

    const todayUTC = Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    return Math.round(
        (expiry.getTime() - todayUTC) /
        (1000 * 60 * 60 * 24)
    );
}

// =====================================
// 4. GET DOCUMENT STATUS
// =====================================

function getStatus(daysLeft) {

    if (daysLeft === null) return "unknown";

    if (daysLeft < 0) return "expired";

    if (daysLeft <= 7) return "urgent";

    if (daysLeft <= 30) return "upcoming";

    return "valid";
}

// =====================================
// 5. GET DOCUMENTS WITH VALID DATES
// =====================================

function getReminderDocuments() {

    return documents
        .filter(doc => doc.expiryDate)
        .map(doc => {

            const daysLeft = getDaysLeft(doc.expiryDate);

            return {
                ...doc,
                daysLeft,
                status: getStatus(daysLeft)
            };
        })
        .filter(doc => doc.status !== "unknown");
}

// =====================================
// DAY 23 - 6. SHOW EXPIRY NOTIFICATIONS
// =====================================

function showExpiryNotifications() {

    if (!("Notification" in window)) {
        console.log("Browser notifications are not supported.");
        return;
    }

    if (Notification.permission !== "granted") {
        console.log("Notification permission not granted.");
        return;
    }

    const reminders = getReminderDocuments();

    const selectedDays = Number(
        localStorage.getItem("reminderDays") || 30
    );

    const alertDocuments = reminders.filter(doc =>
        doc.status === "expired" ||
        (
            doc.daysLeft >= 0 &&
            doc.daysLeft <= selectedDays
        )
    );

    if (alertDocuments.length === 0) {
        alert("No upcoming, urgent or expired documents to notify about.");
        return;
    }

    // Get local date
    const now = new Date();

    const today =
        now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0") + "-" +
        String(now.getDate()).padStart(2, "0");

    alertDocuments.forEach(doc => {

        const documentKey = [
            doc.id || doc.type || "document",
            doc.name || "owner",
            doc.expiryDate
        ].join("_");

        const notificationKey =
            "documentSathiNotification_" +
            documentKey + "_" + today;

        // Prevent duplicate notifications
        if (localStorage.getItem(notificationKey)) {
            return;
        }

        let message = "";

        if (doc.status === "expired") {

            message =
                "Expired " +
                Math.abs(doc.daysLeft) +
                " days ago.";
        }

        else if (doc.daysLeft === 0) {

            message = "This document expires today!";
        }

        else if (doc.status === "urgent") {

            message =
                "Only " +
                doc.daysLeft +
                " days left before expiry.";
        }

        else {

            message =
                "Your document expires in " +
                doc.daysLeft +
                " days.";
        }

        try {

            const notification = new Notification(
                "DocumentSathi Reminder 🔔",
                {
                    body:
                        (doc.type || "Document") +
                        " - " +
                        message,

                    tag: notificationKey
                }
            );

            // Save notification history
            const history =
                JSON.parse(
                    localStorage.getItem("notificationHistory")
                ) || [];

            history.unshift({
                documentType: doc.type || "Document",
                documentName: doc.name || "Unnamed Document",
                message: message,
                status: doc.status,
                expiryDate: doc.expiryDate || "Not available",
                notifiedAt: new Date().toLocaleString()
            });

            localStorage.setItem(
                "notificationHistory",
                JSON.stringify(history)
            );

            // Prevent duplicate notifications
            localStorage.setItem(notificationKey, "shown");

            notification.onclick = function () {
                window.focus();
                notification.close();
            };

        } catch (error) {

            console.error("Notification Error:", error);
        }

    });
}

// =====================================
// 7. UPDATE SUMMARY COUNTS
// =====================================

function updateSummary() {

    const reminders = getReminderDocuments();

    const upcoming = reminders.filter(
        doc => doc.status === "upcoming"
    ).length;

    const urgent = reminders.filter(
        doc => doc.status === "urgent"
    ).length;

    const expired = reminders.filter(
        doc => doc.status === "expired"
    ).length;

const allDocuments = JSON.parse(
    localStorage.getItem("documents") || "[]"
);

document.getElementById("totalReminders").innerText =
    reminders.length;

console.log("Total Saved Documents:", allDocuments.length);
    document.getElementById("upcomingCount").innerText =
        upcoming;

    document.getElementById("urgentCount").innerText =
        urgent;

    document.getElementById("expiredCount").innerText =
        expired;
}

// =====================================
// 8. GET REMINDER ICON
// =====================================

function getReminderIcon(type) {

    if (type === "Driving Licence") return "🪪";

    if (type === "Vehicle Insurance") return "🚗";

    if (type === "Aadhaar Card") return "📄";

    if (type === "Passport") return "🌍";

    return "📁";
}

// =====================================
// 9. DISPLAY REMINDER CARDS
// =====================================

function displayReminders(filter = "all") {

    if (!reminderList) return;

    reminderList.innerHTML = "";

    const reminders = getReminderDocuments();

    const filteredDocuments = reminders.filter(doc => {

        return filter === "all" || filter === doc.status;

    });

    if (filteredDocuments.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.innerText =
            filter === "all"
                ? "No reminders available yet."
                : "No " + filter + " reminders found.";

        reminderList.appendChild(emptyMessage);

        return;
    }

    filteredDocuments.forEach(doc => {

        const card = document.createElement("div");
        card.className = "reminder-card";

        // Icon
        const icon = document.createElement("div");
        icon.className = "reminder-icon";
        icon.innerText = getReminderIcon(doc.type);

        // Details
        const details = document.createElement("div");
        details.className = "reminder-details";

        const title = document.createElement("h3");
        title.innerText = doc.type || "Unknown Document";

        const owner = document.createElement("p");
        owner.innerText =
            "Owner: " + (doc.name || "Not identified");

        const expiry = document.createElement("p");
        expiry.innerText =
            "Expiry Date: " + doc.expiryDate;

        const daysMessage = document.createElement("p");

        if (doc.status === "expired") {

            daysMessage.innerText =
                "Expired " +
                Math.abs(doc.daysLeft) +
                " days ago";
        }

        else if (doc.daysLeft === 0) {

            daysMessage.innerText = "Expires today!";
        }

        else {

            daysMessage.innerText =
                doc.daysLeft + " days remaining";
        }

        details.appendChild(title);
        details.appendChild(owner);
        details.appendChild(expiry);
        details.appendChild(daysMessage);

        // Status Badge
        const statusBadge = document.createElement("span");

        statusBadge.className =
            "status " + doc.status;

        const statusLabels = {
            expired: "Expired",
            urgent: "Urgent",
            upcoming: "Upcoming",
            valid: "Valid"
        };

        statusBadge.innerText =
            statusLabels[doc.status];

        card.appendChild(icon);
        card.appendChild(details);
        card.appendChild(statusBadge);

        reminderList.appendChild(card);

    });
}

// =====================================
// 10. STATUS FILTER
// =====================================

if (statusFilter) {

    statusFilter.addEventListener("change", function () {

        displayReminders(statusFilter.value);

    });
}

// =====================================
// DAY 23 - 11. ENABLE NOTIFICATIONS
// =====================================

if (enableNotificationsBtn) {

    enableNotificationsBtn.addEventListener(
        "click",
        async function () {

            if (!("Notification" in window)) {

                alert("Your browser does not support notifications.");
                return;
            }

            try {

                const permission =
                    await Notification.requestPermission();

                if (permission === "granted") {

                    alert("Notifications enabled successfully!");

                    showExpiryNotifications();
                }

                else if (permission === "denied") {

                    alert(
                        "Notifications blocked. Please enable them in browser settings."
                    );
                }

                else {

                    alert("Notification permission was not granted.");
                }

            } catch (error) {

                console.error("Notification Permission Error:", error);
            }
        }
    );
}

// =====================================
// DAY 24 - CUSTOM REMINDER SETTINGS
// =====================================

const reminderDaysSelect =
    document.getElementById("reminderDays");

const saveReminderSettingsBtn =
    document.getElementById("saveReminderSettings");

const settingsMessage =
    document.getElementById("settingsMessage");

// Load saved setting
const savedReminderDays =
    localStorage.getItem("reminderDays") || "30";

if (reminderDaysSelect) {
    reminderDaysSelect.value = savedReminderDays;
}

// Save selected setting
if (saveReminderSettingsBtn) {

    saveReminderSettingsBtn.addEventListener("click", function () {

        const selectedDays = reminderDaysSelect.value;

        localStorage.setItem("reminderDays", selectedDays);

        if (settingsMessage) {
            settingsMessage.innerText =
                "Reminder settings saved successfully!";
        }

        console.log("Reminder days saved:", selectedDays);

    });
}

// =====================================
// 12. INITIALIZE REMINDERS PAGE
// =====================================

updateSummary();

displayReminders();

// Automatically check if permission was already granted
if (
    "Notification" in window &&
    Notification.permission === "granted"
) {

    showExpiryNotifications();
}

console.log("DocumentSathi Reminder System Initialized!");


// =====================================
// DAY 25 - DISPLAY NOTIFICATION HISTORY
// =====================================

function displayNotificationHistory() {

    const historyContainer =
        document.getElementById("notificationHistory");

    if (!historyContainer) return;

    const history =
        JSON.parse(
            localStorage.getItem("notificationHistory")
        ) || [];

    const historySearch =
        document.getElementById("historySearch");

    const searchText = historySearch
        ? historySearch.value.toLowerCase().trim()
        : "";

    const filteredHistory = history.filter(item =>
        (item.documentName || "").toLowerCase().includes(searchText) ||
        (item.documentType || "").toLowerCase().includes(searchText)
    );

    historyContainer.innerHTML = "";
    const notificationCount =
    document.getElementById("notificationCount");

if (notificationCount) {
    notificationCount.innerText =
        history.length + " Notifications";
}

    if (filteredHistory.length === 0) {

        historyContainer.innerHTML = searchText
            ? "<p>No matching notification history found.</p>"
            : "<p>No notification history available yet.</p>";

        return;
    }

    filteredHistory.forEach(item => {

        const card = document.createElement("div");
        card.className = "history-card";

        const title = document.createElement("h3");
        title.innerText =
            "🔔 " + (item.documentType || "Document");

        const badge = document.createElement("span");

        badge.className =
            "history-status " + (item.status || "upcoming");

        badge.innerText =
            (item.status || "upcoming")
                .charAt(0).toUpperCase() +
            (item.status || "upcoming").slice(1);

        const details = document.createElement("div");

        const documentName = document.createElement("p");
        documentName.innerHTML = "<strong>Document:</strong> ";
        documentName.append(
            document.createTextNode(
                item.documentName || "Unnamed Document"
            )
        );

        const message = document.createElement("p");
        message.innerHTML = "<strong>Message:</strong> ";
        message.append(
            document.createTextNode(
                item.message || "No message available"
            )
        );

        const expiryDate = document.createElement("p");
        expiryDate.innerHTML = "<strong>Expiry Date:</strong> ";
        expiryDate.append(
            document.createTextNode(
                item.expiryDate || "Not available"
            )
        );

        const notifiedAt = document.createElement("p");
        notifiedAt.innerHTML = "<strong>Notification Date:</strong> ";
        notifiedAt.append(
            document.createTextNode(
                item.notifiedAt || "Not available"
            )
        );

        details.append(
            documentName,
            message,
            expiryDate,
            notifiedAt
        );

        // Delete Button
const deleteBtn = document.createElement("button");

deleteBtn.innerText = "Delete";
deleteBtn.className = "delete-history-btn";

deleteBtn.addEventListener("click", function () {

    const confirmDelete = confirm(
        "Are you sure you want to delete this notification?"
    );

    if (!confirmDelete) return;

    const updatedHistory = history.filter(
        notification => notification !== item
    );

    localStorage.setItem(
        "notificationHistory",
        JSON.stringify(updatedHistory)
    );

    displayNotificationHistory();
});

card.appendChild(title);
card.appendChild(badge);
card.appendChild(details);
card.appendChild(deleteBtn);

historyContainer.appendChild(card);
    });
}

// Display notification history
displayNotificationHistory();

// Search notification history as the user types
const historySearchInput =
    document.getElementById("historySearch");

if (historySearchInput) {

    historySearchInput.addEventListener(
        "input",
        displayNotificationHistory
    );
}

// =====================================
// DAY 25 - CLEAR NOTIFICATION HISTORY
// =====================================

const clearHistoryBtn =
    document.getElementById("clearHistoryBtn");

if (clearHistoryBtn) {

    clearHistoryBtn.addEventListener("click", function () {

        const confirmClear = confirm(
            "Are you sure you want to clear notification history?"
        );

        if (confirmClear) {

            localStorage.removeItem("notificationHistory");

            displayNotificationHistory();

            alert("Notification history cleared successfully!");

        }

    });
}