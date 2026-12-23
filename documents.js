
console.log("DocumentSathi Documents Page Loaded!");

// =============================================
// DAY 20 - DOCUMENT MANAGEMENT SYSTEM
// =============================================

// 1. GET HTML ELEMENTS

const documentsList = document.getElementById("documentsList");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const statusFilter = document.getElementById("statusFilter");

const editModal = document.getElementById("editModal");
const editForm = document.getElementById("editDocumentForm");
const editType = document.getElementById("editType");
const editName = document.getElementById("editName");
const editLicence = document.getElementById("editLicence");
const editIssueDate = document.getElementById("editIssueDate");
const editExpiryDate = document.getElementById("editExpiryDate");
const editDocumentFile = document.getElementById("editDocumentFile");
const editFileMessage = document.getElementById("editFileMessage");
const cancelEditBtn = document.getElementById("cancelEditBtn");

const viewModal = document.getElementById("viewModal");
const closeViewModalBtn = document.getElementById("closeViewModalBtn");
const closeViewModalBottom = document.getElementById("closeViewModalBottom");
const documentPreview = document.getElementById("documentPreview");

let documents = [];
let editingIndex = null;
let currentPreviewURL = null;
let currentViewingDocument = null;


// =============================================
// 2. INDEXEDDB CONNECTION
// =============================================

function openDocumentDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open("DocumentSathiDB", 1);

        request.onupgradeneeded = function(event) {
            const db = event.target.result;

            if (!db.objectStoreNames.contains("documentFiles")) {
                db.createObjectStore("documentFiles", {
                    keyPath: "id"
                });
            }
        };

        request.onsuccess = function(event) {
            window.documentSathiDB = event.target.result;
            resolve(event.target.result);
        };

        request.onerror = function(event) {
            reject(event.target.error);
        };
    });
}

let databaseReady = openDocumentDatabase()
    .then(() => {
        console.log("DocumentSathi file database ready on Documents page!");
    })
    .catch(error => {
        console.error("IndexedDB Error:", error);
        throw error;
    });


// =============================================
// 3. GET FILE FROM INDEXEDDB
// =============================================

async function getFileFromDB(fileId) {
    await databaseReady;

    const db = window.documentSathiDB;

    if (!db) {
        throw new Error("Database is not available.");
    }

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            ["documentFiles"],
            "readonly"
        );

        const store = transaction.objectStore("documentFiles");
        const request = store.get(fileId);

        request.onsuccess = function() {
            resolve(request.result || null);
        };

        request.onerror = function() {
            reject(request.error);
        };
    });
}


// =============================================
// 4. DELETE FILE FROM INDEXEDDB
// =============================================

async function deleteFileFromDB(fileId) {
    if (!fileId) return;

    await databaseReady;

    const db = window.documentSathiDB;

    if (!db) return;

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            ["documentFiles"],
            "readwrite"
        );

        const store = transaction.objectStore("documentFiles");
        const request = store.delete(fileId);

        request.onsuccess = () => resolve(true);
        request.onerror = () => reject(request.error);
    });
}

// =============================================
// DAY 21 - CLEANUP ORPHANED FILES
// =============================================

async function cleanupOrphanedFiles() {
    await databaseReady;

    const db = window.documentSathiDB;

    if (!db) {
        throw new Error("Database is not available.");
    }

    // Collect file IDs used by saved documents
    const usedFileIds = new Set(
        documents
            .map(doc => doc.fileId)
            .filter(Boolean)
    );

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            ["documentFiles"],
            "readwrite"
        );

        const store = transaction.objectStore("documentFiles");
        const request = store.getAll();

        let deletedCount = 0;

        request.onsuccess = function () {
            const storedFiles = request.result || [];

            storedFiles.forEach(file => {
                if (!usedFileIds.has(file.id)) {
                    store.delete(file.id);
                    deletedCount++;
                }
            });
        };

        request.onerror = function () {
            reject(request.error);
        };

        transaction.oncomplete = function () {
            console.log(
                "Storage cleanup completed. Orphan files deleted:",
                deletedCount
            );
            resolve(deletedCount);
        };

        transaction.onerror = function () {
            reject(transaction.error);
        };

        transaction.onabort = function () {
            reject(transaction.error);
        };
    });
}
updateSummary();
displayDocuments();

// DAY 21 - Cleanup unused files
cleanupOrphanedFiles().catch(error => {
    console.error("Storage Cleanup Error:", error);
});

// =============================================
// DAY 20 - SAVE REPLACEMENT FILE IN INDEXEDDB
// =============================================

async function saveReplacementFile(file) {
    await databaseReady;

    const db = window.documentSathiDB;

    if (!db) {
        throw new Error("Document database is not available.");
    }

    const fileData = {
        id: crypto.randomUUID(),
        name: file.name,
        type: file.type,
        blob: file
    };

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            ["documentFiles"],
            "readwrite"
        );

        const store = transaction.objectStore("documentFiles");
        store.add(fileData);

        transaction.oncomplete = () => resolve(fileData);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
    });
}


// =============================================
// 5. LOAD DOCUMENTS
// =============================================

function loadDocuments() {
    try {
        documents = JSON.parse(
            localStorage.getItem("documents") || "[]"
        );

        if (!Array.isArray(documents)) {
            documents = [];
        }

    } catch (error) {
        console.error("Unable to load documents:", error);
        documents = [];
    }

    updateSummary();
    displayDocuments();
}


// =============================================
// 6. SAVE DOCUMENTS
// =============================================

function saveDocuments() {
    try {
        localStorage.setItem(
            "documents",
            JSON.stringify(documents)
        );

        return true;

    } catch (error) {
        console.error("Unable to save documents:", error);
        alert("Unable to save changes. Please try again.");
        return false;
    }
}


// =============================================
// 7. GET DOCUMENT CATEGORY
// =============================================

function getCategory(type) {
    const categories = {
        "Aadhaar Card": "Identity",
        "PAN Card": "Identity",
        "Passport": "Identity",
        "Voter ID": "Identity",
        "Driving Licence": "Vehicle",
        "Vehicle Insurance": "Insurance",
        "RC": "Vehicle",
        "Marksheet": "Education",
        "Degree Certificate": "Education",
        "Medical Certificate": "Medical"
    };

    return categories[type] || "Other";
}


// =============================================
// 8. PARSE EXPIRY DATE
// =============================================

function parseExpiryDate(expiryDate) {
    if (!expiryDate) return null;

    let day, month, year;

    if (/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) {
        const parts = expiryDate.split("-");

        year = Number(parts[0]);
        month = Number(parts[1]);
        day = Number(parts[2]);

    } else if (/^\d{2}[/-]\d{2}[/-]\d{4}$/.test(expiryDate)) {
        const parts = expiryDate.split(/[/-]/);

        day = Number(parts[0]);
        month = Number(parts[1]);
        year = Number(parts[2]);

    } else {
        return null;
    }

    const date = new Date(year, month - 1, day);

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return null;
    }

    date.setHours(0, 0, 0, 0);
    return date;
}


// =============================================
// 9. GET DOCUMENT STATUS
// =============================================

function getDocumentStatus(expiryDate) {
    if (!expiryDate) return "Valid";

    const expiry = parseExpiryDate(expiryDate);

    if (!expiry) return "Unknown";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const daysLeft = Math.round(
        (expiry - today) / (1000 * 60 * 60 * 24)
    );

    if (daysLeft < 0) return "Expired";
    if (daysLeft <= 7) return "Urgent";
    if (daysLeft <= 30) return "Upcoming";

    return "Valid";
}


// =============================================
// 10. UPDATE SUMMARY CARDS
// =============================================

function updateSummary() {
    let valid = 0;
    let upcoming = 0;
    let expired = 0;

    documents.forEach(doc => {
        const status = getDocumentStatus(doc.expiryDate);

        if (status === "Valid") valid++;

        if (status === "Upcoming" || status === "Urgent") {
            upcoming++;
        }

        if (status === "Expired") expired++;
    });

    document.getElementById("totalDocs").innerText =
        documents.length;

    document.getElementById("validDocs").innerText = valid;
    document.getElementById("upcomingDocs").innerText = upcoming;
    document.getElementById("expiredDocs").innerText = expired;
}


// =============================================
// 11. DISPLAY DOCUMENTS
// =============================================

function displayDocuments() {
    documentsList.innerHTML = "";

    const searchValue = searchInput.value.trim().toLowerCase();
    const selectedCategory = categoryFilter.value;
    const selectedStatus = statusFilter.value;

    const filteredDocuments = documents
        .map((doc, index) => ({ doc, index }))
        .filter(({ doc }) => {
            const category = getCategory(doc.type);
            const status = getDocumentStatus(doc.expiryDate);

            const matchesSearch =
                (doc.type || "").toLowerCase().includes(searchValue) ||
                (doc.name || "").toLowerCase().includes(searchValue) ||
                (doc.licenceNumber || "").toLowerCase().includes(searchValue);

            const matchesCategory =
                selectedCategory === "" ||
                category === selectedCategory;

            const matchesStatus =
                selectedStatus === "" ||
                status === selectedStatus;

            return matchesSearch && matchesCategory && matchesStatus;
        });

    if (filteredDocuments.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.textContent = "No documents found.";

        row.appendChild(cell);
        documentsList.appendChild(row);

        document.getElementById("tableNote").textContent =
            "Showing 0 documents";

        return;
    }

    filteredDocuments.forEach(({ doc, index }) => {
        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        const info = document.createElement("div");
        info.className = "document-info";

        const icon = document.createElement("span");
        icon.className = "file-icon purple";
        icon.textContent = (doc.type || "DOC")
            .substring(0, 2)
            .toUpperCase();

        const details = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = doc.type || "Unknown Document";

        const small = document.createElement("small");
        small.textContent = "Document ID: " + (index + 1);

        details.appendChild(title);
        details.appendChild(small);

        info.appendChild(icon);
        info.appendChild(details);
        nameCell.appendChild(info);

        const categoryCell = document.createElement("td");
        categoryCell.textContent = getCategory(doc.type);

        const ownerCell = document.createElement("td");
        ownerCell.textContent = doc.name || "Not identified";

        const expiryCell = document.createElement("td");
        expiryCell.textContent = doc.expiryDate || "Permanent";

        const statusCell = document.createElement("td");
        const status = getDocumentStatus(doc.expiryDate);

        const badge = document.createElement("span");
        badge.className = "status " + status.toLowerCase();
        badge.textContent = status;

        statusCell.appendChild(badge);

        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");
        viewButton.type = "button";
        viewButton.className = "view-btn";
        viewButton.textContent = "View";
        viewButton.addEventListener("click", () => {
            viewDocument(index);
        });

        actionCell.appendChild(viewButton);

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "edit-btn";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => {
            editDocument(index);
        });

        actionCell.appendChild(editButton);

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => {
            deleteDocument(index);
        });

        actionCell.appendChild(deleteButton);

        row.appendChild(nameCell);
        row.appendChild(categoryCell);
        row.appendChild(ownerCell);
        row.appendChild(expiryCell);
        row.appendChild(statusCell);
        row.appendChild(actionCell);

        documentsList.appendChild(row);
    });

    document.getElementById("tableNote").textContent =
        "Showing " + filteredDocuments.length +
        " of " + documents.length + " documents";
}


// =============================================
// 12. VIEW DOCUMENT DETAILS + PREVIEW
// =============================================

async function viewDocument(index) {
    const doc = documents[index];
    currentViewingDocument = doc;

    if (!doc) return;

    document.getElementById("viewType").textContent =
        doc.type || "Not available";

    document.getElementById("viewName").textContent =
        doc.name || "Not available";

    document.getElementById("viewLicence").textContent =
        doc.licenceNumber || "Not available";

    document.getElementById("viewIssueDate").textContent =
        doc.issueDate || "Not available";

    document.getElementById("viewExpiryDate").textContent =
        doc.expiryDate || "Permanent";

    document.getElementById("viewStatus").textContent =
        getDocumentStatus(doc.expiryDate);

    document.getElementById("viewCategory").textContent =
        getCategory(doc.type);

    if (currentPreviewURL) {
        URL.revokeObjectURL(currentPreviewURL);
        currentPreviewURL = null;
    }

    documentPreview.innerHTML = "";

    const loadingMessage = document.createElement("p");
    loadingMessage.textContent = "Loading document preview...";
    documentPreview.appendChild(loadingMessage);

    viewModal.style.display = "flex";

    if (!doc.fileId) {
        documentPreview.innerHTML =
            "<p>No document file uploaded for this record.</p>";
        return;
    }

    try {
        const fileData = await getFileFromDB(doc.fileId);

        if (!fileData || !fileData.blob) {
            documentPreview.innerHTML =
                "<p>Document file not found in storage.</p>";
            return;
        }

        currentPreviewURL = URL.createObjectURL(fileData.blob);
        documentPreview.innerHTML = "";

        const mimeType = fileData.type || doc.fileType || "";

        if (mimeType.startsWith("image/")) {
            const image = document.createElement("img");

            image.src = currentPreviewURL;
            image.alt = fileData.name || "Uploaded Document";
            image.style.maxWidth = "100%";
            image.style.maxHeight = "400px";
            image.style.objectFit = "contain";
            image.style.display = "block";
            image.style.margin = "0 auto";

            documentPreview.appendChild(image);

        } else if (mimeType === "application/pdf") {
            const frame = document.createElement("iframe");

            frame.src = currentPreviewURL;
            frame.title = "PDF Document Preview";
            frame.width = "100%";
            frame.height = "400";
            frame.style.border = "0";

            documentPreview.appendChild(frame);

        } else {
            documentPreview.textContent =
                "Preview is not supported for this file type.";
        }

    } catch (error) {
        console.error("Document preview error:", error);

        documentPreview.innerHTML =
            "<p>Unable to load document preview. Please refresh and try again.</p>";
    }
}


// =============================================
// 13. CLOSE VIEW MODAL
// =============================================

function closeViewModal() {
    viewModal.style.display = "none";

    if (currentPreviewURL) {
        URL.revokeObjectURL(currentPreviewURL);
        currentPreviewURL = null;
    }

    documentPreview.innerHTML = "";
}

closeViewModalBtn.addEventListener("click", closeViewModal);
closeViewModalBottom.addEventListener("click", closeViewModal);

viewModal.addEventListener("click", function(event) {
    if (event.target === viewModal) {
        closeViewModal();
    }
});

// =============================================
// 14. EDIT DOCUMENT
// =============================================

function editDocument(index) {
    const doc = documents[index];

    if (!doc) return;

    editingIndex = index;

    editType.value = doc.type || "";
    editName.value = doc.name || "";
    editLicence.value = doc.licenceNumber || "";
    editIssueDate.value = doc.issueDate || "";
    editExpiryDate.value = doc.expiryDate || "";

    // Reset replacement file input
    if (editDocumentFile) {
        editDocumentFile.value = "";
    }

    if (editFileMessage) {
        editFileMessage.textContent =
            "Choose a new image or PDF to replace the existing file.";
    }

    editModal.style.display = "flex";
    editType.focus();
}


// =============================================
// 15. UPDATE DOCUMENT + REPLACE FILE
// =============================================

async function updateDocument() {
    if (editingIndex === null) return;

    const type = editType.value.trim();
    const name = editName.value.trim();
    const licenceNumber = editLicence.value.trim();
    const issueDate = editIssueDate.value.trim();
    const expiryDate = editExpiryDate.value.trim();

    // REQUIRED FIELD VALIDATION

    if (!type || !name) {
        alert("Please fill all required fields.");
        return;
    }

    // EXPIRY DATE VALIDATION

    if (expiryDate && !parseExpiryDate(expiryDate)) {
        alert("Please enter a valid expiry date.");
        editExpiryDate.focus();
        return;
    }

    const oldDocument = { ...documents[editingIndex] };
    const selectedFile = editDocumentFile
        ? editDocumentFile.files[0]
        : null;

    let newFileData = null;

    try {
        // Validate replacement file if selected

        if (selectedFile) {
            const isImage = selectedFile.type.startsWith("image/");
            const isPDF = selectedFile.type === "application/pdf";

            if (!isImage && !isPDF) {
                alert("Please select an image or PDF file.");
                return;
            }

            // Save new file first
            newFileData = await saveReplacementFile(selectedFile);
        }

        // Update document details

        documents[editingIndex] = {
            ...oldDocument,
            type,
            name,
            licenceNumber,
            issueDate,
            expiryDate
        };

        // Update file information only if a new file was selected

        if (newFileData) {
            documents[editingIndex].fileId = newFileData.id;
            documents[editingIndex].fileName = newFileData.name;
            documents[editingIndex].fileType = newFileData.type;
        }

        // Save updated document information

        if (!saveDocuments()) {
            documents[editingIndex] = oldDocument;

            if (newFileData) {
                await deleteFileFromDB(newFileData.id);
            }

            return;
        }

        // Delete old file only after successful save

        if (newFileData && oldDocument.fileId) {
            await deleteFileFromDB(oldDocument.fileId);
        }

        closeEditModal();
        updateSummary();
        displayDocuments();

        alert(
            newFileData
                ? "Document and uploaded file replaced successfully! 🎉"
                : "Document updated successfully! 🎉"
        );

    } catch (error) {
        console.error("Update Document Error:", error);

        // Remove newly saved file if update failed

        if (newFileData) {
            try {
                await deleteFileFromDB(newFileData.id);
            } catch (deleteError) {
                console.error("Replacement cleanup error:", deleteError);
            }
        }

        documents[editingIndex] = oldDocument;

        alert("Unable to update document. Please try again.");
    }
}


// =============================================
// 16. CLOSE EDIT MODAL
// =============================================

function closeEditModal() {
    editModal.style.display = "none";

    editForm.reset();

    if (editFileMessage) {
        editFileMessage.textContent =
            "Choose a new image or PDF to replace the existing file.";
    }

    editingIndex = null;
}


// =============================================
// 17. DELETE DOCUMENT
// =============================================

async function deleteDocument(index) {
    const doc = documents[index];

    if (!doc) return;

    const confirmDelete = confirm(
        "Are you sure you want to delete this document?"
    );

    if (!confirmDelete) return;

    documents.splice(index, 1);

    if (!saveDocuments()) {
        documents.splice(index, 0, doc);
        return;
    }

    // DELETE LINKED FILE FROM INDEXEDDB

    if (doc.fileId) {
        try {
            await deleteFileFromDB(doc.fileId);
        } catch (error) {
            console.error("Could not delete stored file:", error);
        }
    }

    updateSummary();
    displayDocuments();

    alert("Document deleted successfully!");
}


// =============================================
// 18. SEARCH AND FILTER EVENTS
// =============================================

searchInput.addEventListener("input", displayDocuments);

categoryFilter.addEventListener("change", displayDocuments);

statusFilter.addEventListener("change", displayDocuments);


// =============================================
// 19. EDIT FORM SUBMIT
// =============================================

editForm.addEventListener("submit", function(event) {
    event.preventDefault();
    updateDocument();
});


// =============================================
// 20. CANCEL EDIT
// =============================================

cancelEditBtn.addEventListener("click", function() {
    closeEditModal();
});


// CLOSE EDIT MODAL OUTSIDE CLICK

editModal.addEventListener("click", function(event) {
    if (event.target === editModal) {
        closeEditModal();
    }
});


// =============================================
// 21. ESCAPE KEY
// =============================================

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        if (viewModal.style.display === "flex") {
            closeViewModal();
        }

        if (editModal.style.display === "flex") {
            closeEditModal();
        }
    }
});


// =============================================
// 22. INITIALIZE DOCUMENTS PAGE
// =============================================

loadDocuments();

console.log(
    "DocumentSathi Documents Page Initialized Successfully!"
);


// =============================================
// DAY 20 - REPLACEMENT FILE SELECTION MESSAGE
// =============================================

if (editDocumentFile) {
    editDocumentFile.addEventListener("change", function() {
        const file = this.files[0];

        if (file && editFileMessage) {
            editFileMessage.textContent =
                "Selected file: " + file.name;
        } else if (editFileMessage) {
            editFileMessage.textContent =
                "Choose a new image or PDF to replace the existing file.";
        }
    });
}


// =============================================
// DAY 19 - DOWNLOAD DOCUMENT
// =============================================

async function downloadCurrentDocument() {
    try {
        if (!currentViewingDocument) {
            alert("Please open a document first.");
            return;
        }

        const doc = currentViewingDocument;

        if (!doc.fileId) {
            alert("No uploaded file available for download.");
            return;
        }

        const fileData = await getFileFromDB(doc.fileId);

        if (!fileData || !fileData.blob) {
            alert("Document file not found!");
            return;
        }

        const url = URL.createObjectURL(fileData.blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = fileData.name || doc.fileName || "document";

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 1000);

        console.log("Document downloaded successfully!");

    } catch (error) {
        console.error("Download Error:", error);
        alert("Unable to download document.");
    }
}


// =============================================
// DOWNLOAD BUTTON EVENT
// =============================================

const downloadDocumentBtn =
    document.getElementById("downloadDocumentBtn");

if (downloadDocumentBtn) {
    downloadDocumentBtn.addEventListener(
        "click",
        downloadCurrentDocument
    );
}

console.log("DocumentSathi Day 20 Features Loaded!");
