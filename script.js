
console.log("Welcome to DocumentSathi!");
console.log("Smart Document Scanner is ready!");

// =====================================
// 1. HTML ELEMENTS
// =====================================

const documentInput = document.getElementById("documentInput");
const pdfInput = document.getElementById("pdfInput");
const previewContainer = document.getElementById("previewContainer");
const removeImageBtn = document.getElementById("removeImageBtn");

const cameraBtn = document.getElementById("cameraBtn");
const cameraPreview = document.getElementById("cameraPreview");
const captureBtn = document.getElementById("captureBtn");

const scanBtn = document.getElementById("scanBtn");
const ocrResult = document.getElementById("ocrResult");

const documentTypeElement = document.getElementById("documentType");
const expiryMessage = document.getElementById("expiryMessage");

let imageURL = null;
let selectedImageFile = null;
let cameraStream = null;
let pendingDocument = null;


// =====================================
// 2. INDEXEDDB FILE STORAGE
// =====================================

function saveFileToDB(file) {

    return new Promise((resolve, reject) => {

        const db = window.documentSathiDB;

        if (!db) {
            reject(new Error("Database is not ready. Please try again."));
            return;
        }

        const fileData = {
            id: crypto.randomUUID(),
            name: file.name,
            type: file.type,
            blob: file
        };

        const transaction = db.transaction(
            ["documentFiles"],
            "readwrite"
        );

        const store = transaction.objectStore("documentFiles");

        store.add(fileData);

        transaction.oncomplete = () => resolve(fileData.id);

        transaction.onerror = () => reject(transaction.error);

        transaction.onabort = () => reject(transaction.error);

    });

}


// =====================================
// 3. SHOW DOCUMENT PREVIEW
// =====================================

function showPreview(file) {

    if (imageURL) {
        URL.revokeObjectURL(imageURL);
    }

    imageURL = URL.createObjectURL(file);

    previewContainer.innerHTML = `
        <img
            src="${imageURL}"
            alt="Document Preview"
            style="max-width:100%; height:auto;"
        >
    `;

    removeImageBtn.style.display = "inline-block";

}


// =====================================
// 4. IMAGE UPLOAD
// =====================================

documentInput.addEventListener("change", function () {

    const file = documentInput.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {

        alert("Please upload an image file.");

        documentInput.value = "";

        return;
    }

    selectedImageFile = file;
    pendingDocument = null;

    pdfInput.value = "";

    ocrResult.innerText = "Image uploaded. Click Scan Document.";

    showPreview(file);

});


// =====================================
// 5. REMOVE DOCUMENT
// =====================================

removeImageBtn.addEventListener("click", function () {

    if (imageURL) {

        URL.revokeObjectURL(imageURL);

        imageURL = null;
    }

    selectedImageFile = null;
    pendingDocument = null;

    documentInput.value = "";
    pdfInput.value = "";

    previewContainer.innerHTML = `
        <p>Your document preview will appear here.</p>
    `;

    removeImageBtn.style.display = "none";

    ocrResult.innerText = "Extracted text will appear here.";

    document.getElementById("holderName").value = "";
    document.getElementById("dob").value = "";
    document.getElementById("gender").value = "";

    document.getElementById("licenceNumber").value = "";
    document.getElementById("issueDate").value = "";
    document.getElementById("expiryDate").value = "";

    if (documentTypeElement) {
        documentTypeElement.innerText = "Not detected yet";
    }

    if (expiryMessage) {
        expiryMessage.innerText = "Expiry status will appear here.";
        expiryMessage.className = "";
    }

});


// =====================================
// 6. CAMERA ACCESS
// =====================================

cameraBtn.addEventListener("click", async function () {

    try {

        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: true
        });

        cameraPreview.srcObject = cameraStream;

        cameraPreview.style.display = "block";
        captureBtn.style.display = "inline-block";

    } catch (error) {

        console.error(error);

        alert("Camera access nahi mil paya. Please permission allow karo.");

    }

});


// =====================================
// 7. CAPTURE PHOTO
// =====================================

captureBtn.addEventListener("click", function () {

    if (!cameraPreview.videoWidth || !cameraPreview.videoHeight) {
        alert("Camera is not ready. Please try again.");
        return;
    }

    const canvas = document.createElement("canvas");

    canvas.width = cameraPreview.videoWidth;
    canvas.height = cameraPreview.videoHeight;

    const context = canvas.getContext("2d");

    context.drawImage(cameraPreview, 0, 0);

    canvas.toBlob(function (blob) {

        if (!blob) {
            alert("Photo capture failed.");
            return;
        }

        selectedImageFile = new File(
            [blob],
            "captured-document.jpg",
            { type: "image/jpeg" }
        );

        pendingDocument = null;

        documentInput.value = "";
        pdfInput.value = "";

        ocrResult.innerText = "Photo captured. Click Scan Document.";

        showPreview(selectedImageFile);

    }, "image/jpeg");

    if (cameraStream) {

        cameraStream.getTracks().forEach(track => track.stop());

        cameraStream = null;
    }

    cameraPreview.srcObject = null;
    cameraPreview.style.display = "none";
    captureBtn.style.display = "none";

});


// =====================================
// 8. PDF UPLOAD AND PREVIEW
// =====================================

pdfInput.addEventListener("change", function () {

    const file = pdfInput.files[0];

    if (!file) return;

    if (file.type !== "application/pdf") {

        alert("Please upload a PDF file.");

        pdfInput.value = "";

        return;
    }

    selectedImageFile = null;
    pendingDocument = null;

    documentInput.value = "";

    if (imageURL) {
        URL.revokeObjectURL(imageURL);
    }

    imageURL = URL.createObjectURL(file);

    previewContainer.innerHTML = `
        <iframe
            src="${imageURL}"
            width="100%"
            height="400px">
        </iframe>
    `;

    removeImageBtn.style.display = "inline-block";

    ocrResult.innerText =
        "PDF preview ready. PDF scanning is not supported yet. Please upload an image to scan.";

});


// =====================================
// 9. OCR SCANNING
// =====================================

scanBtn.addEventListener("click", async function () {

    const file = selectedImageFile;

    if (!file) {

        alert("Please upload or capture an image first!");

        return;
    }

    // Reset previous scan data
    pendingDocument = null;

    scanBtn.disabled = true;
    scanBtn.innerText = "Scanning...";

    ocrResult.innerText = "Reading document... Please wait.";

    try {

        const result = await Tesseract.recognize(
            file,
            "eng+hin",
            {
                logger: function (progress) {

                    if (progress.status === "recognizing text") {

                        ocrResult.innerText =
                            "Scanning progress: " +
                            Math.round(progress.progress * 100) + "%";

                    }

                }
            }
        );

        const extractedText = result.data.text || "";

        ocrResult.innerText =
            extractedText.trim() || "No text detected.";

        if (extractedText.trim()) {

            extractDetails(extractedText);

        } else {

            pendingDocument = null;

            alert("No text detected. Please upload a clearer image.");

        }

    } catch (error) {

        console.error("OCR Error:", error);

        pendingDocument = null;

        ocrResult.innerText =
            "OCR scanning failed. Please try again.";

    } finally {

        scanBtn.disabled = false;
        scanBtn.innerText = "Scan Document";

    }

});


// =====================================
// 10. DOCUMENT DETAILS EXTRACTION
// =====================================

function extractDetails(text) {

    const lowerText = text.toLowerCase();

    console.log("OCR TEXT:", text);

    // Document type detection

    let documentType = "Unknown Document";

    if (lowerText.includes("aadhaar") ||
        lowerText.includes("आधार")) {

        documentType = "Aadhaar Card";

    }

    else if (
        lowerText.includes("driving licence") ||
        lowerText.includes("driving license")
    ) {

        documentType = "Driving Licence";

    }

    else if (lowerText.includes("insurance")) {

        documentType = "Vehicle Insurance";

    }

    console.log("Detected Document:", documentType);

    if (documentTypeElement) {
        documentTypeElement.innerText = documentType;
    }


    // Name, DOB and Gender

    const dobMatch = text.match(
        /\b\d{2}[/-]\d{2}[/-]\d{4}\b/
    );

    const genderMatch = text.match(
        /\b(Female|Male)\b/i
    );

    const nameMatch = text.match(
        /\b([A-Z][a-z]+\s+[A-Z][a-z]+)\b/
    );

    const holderName = document.getElementById("holderName");
    const dob = document.getElementById("dob");
    const gender = document.getElementById("gender");

    holderName.value =
        nameMatch ? nameMatch[1].trim() : "";

    dob.value =
        dobMatch ? dobMatch[0] : "";

    gender.value =
        genderMatch ? genderMatch[0] : "";


    // Driving Licence extraction

    const licenceNumberMatch = text.match(
        /\b[A-Z]{2}\d{2}\s?\d{11}\b/
    );

    const issueDateMatch = text.match(
        /Issue Date\s*[:\-]?\s*(\d{2}[/-]\d{2}[/-]\d{4})/i
    );

    const expiryDateMatch = text.match(
        /Expiry Date\s*[:\-]?\s*(\d{2}[/-]\d{2}[/-]\d{4})/i
    );

    const licenceNumber = document.getElementById("licenceNumber");
    const issueDate = document.getElementById("issueDate");
    const expiryDate = document.getElementById("expiryDate");

    licenceNumber.value =
        licenceNumberMatch ? licenceNumberMatch[0] : "";

    issueDate.value =
        issueDateMatch ? issueDateMatch[1] : "";

    expiryDate.value =
        expiryDateMatch ? expiryDateMatch[1] : "";


    // =====================================
    // IMPORTANT FIX:
    // PENDING DOCUMENT IS ALWAYS CREATED
    // EVEN WITHOUT EXPIRY DATE.
    // =====================================

    const detectedExpiryDate =
        expiryDateMatch ? expiryDateMatch[1] : "";

    pendingDocument = {

        name: holderName.value,

        dob: dob.value,

        gender: gender.value,

        type: documentType,

        licenceNumber: licenceNumber.value,

        issueDate: issueDate.value,

        expiryDate: detectedExpiryDate

    };

    console.log("Document ready to save:", pendingDocument);


    // Expiry calculation only when expiry date exists

    if (detectedExpiryDate) {

        checkExpiry(detectedExpiryDate);

    } else if (expiryMessage) {

        expiryMessage.innerText =
            "No expiry date found for this document.";

        expiryMessage.className = "";

    }

}


// =====================================
// 11. EXPIRY REMINDER FUNCTION
// =====================================

function checkExpiry(expiryDate) {

    const parts = expiryDate.split(/[/-]/);

    const day = Number(parts[0]);
    const month = Number(parts[1]);
    const year = Number(parts[2]);

    const expiry = new Date(year, month - 1, day);

    if (
        expiry.getFullYear() !== year ||
        expiry.getMonth() !== month - 1 ||
        expiry.getDate() !== day
    ) {

        expiryMessage.innerText = "Invalid expiry date.";

        expiryMessage.className = "";

        return;

    }

    const today = new Date();

    const todayUTC = Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    const expiryUTC = Date.UTC(year, month - 1, day);

    const daysLeft = Math.ceil(
        (expiryUTC - todayUTC) / (1000 * 60 * 60 * 24)
    );


    if (daysLeft < 0) {

        expiryMessage.innerText = "Document Expired!";

        expiryMessage.className = "expired";

    }

    else if (daysLeft <= 30) {

        expiryMessage.innerText =
            "Warning! Document expires in " + daysLeft + " days.";

        expiryMessage.className = "expiring-soon";

    }

    else {

        expiryMessage.innerText =
            "Document is Valid. " + daysLeft + " days remaining.";

        expiryMessage.className = "valid";

    }

}


// =====================================
// 12. SAVE DOCUMENT WITH FILE
// =====================================

async function saveDocument() {

    try {

        // Check if document has been scanned

        if (!pendingDocument) {

            alert("Please scan a document first!");

            return;
        }


        // Get existing documents

        let documents = JSON.parse(
            localStorage.getItem("documents") || "[]"
        );

        if (!Array.isArray(documents)) {
            documents = [];
        }


        // Save uploaded image in IndexedDB

        let fileId = null;

        if (selectedImageFile) {

            fileId = await saveFileToDB(selectedImageFile);

        }


        // Create new document

        const newDocument = {

            ...pendingDocument,

            id: crypto.randomUUID(),

            fileId: fileId,

            fileName: selectedImageFile
                ? selectedImageFile.name
                : "",

            fileType: selectedImageFile
                ? selectedImageFile.type
                : ""

        };


        // Check duplicate document

        const existingIndex = documents.findIndex(doc =>

            doc.type === newDocument.type &&

            doc.expiryDate === newDocument.expiryDate &&

            doc.licenceNumber === newDocument.licenceNumber

        );


        if (existingIndex !== -1) {

            newDocument.id = documents[existingIndex].id;

            documents[existingIndex] = newDocument;

        } else {

            documents.push(newDocument);

        }


        // Save to LocalStorage

        localStorage.setItem(
            "documents",
            JSON.stringify(documents)
        );


        alert("Document and file saved successfully! 🎉");

        console.log("Saved documents:", documents);


        // Reset after successful save

        pendingDocument = null;

        selectedImageFile = null;

    } catch (error) {

        console.error("Document saving failed:", error);

        alert("Document could not be saved: " + error.message);

    }

}

console.log("DocumentSathi Scanner Loaded Successfully!");
