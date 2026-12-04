
// Get existing attendance records
let attendance = JSON.parse(localStorage.getItem("attendance")) || [];


// ===== CUSTOM NOTIFICATION SYSTEM =====

// Create notification container
const notificationContainer = document.createElement("div");
notificationContainer.className = "notification-container";
document.body.appendChild(notificationContainer);

// Notification function
function showNotification(title, message, type = "success") {

    const notification = document.createElement("div");
    notification.className = `notification ${type}`;

    let icon = "✓";

    if (type === "error") icon = "✕";
    if (type === "warning") icon = "!";

    const iconElement = document.createElement("div");
    iconElement.className = "notif-icon";
    iconElement.textContent = icon;

    const content = document.createElement("div");
    content.className = "notification-content";

    const heading = document.createElement("strong");
    heading.textContent = title;

    const description = document.createElement("span");
    description.textContent = message;

    content.appendChild(heading);
    content.appendChild(description);

    notification.appendChild(iconElement);
    notification.appendChild(content);

    notificationContainer.appendChild(notification);

    // Automatically remove notification
    setTimeout(() => {
        notification.classList.add("hide");

        setTimeout(() => {
            notification.remove();
        }, 400);

    }, 3000);
}


// ===== QR SCANNER FUNCTION =====

function onScanSuccess(decodedText) {

    console.log("QR DETECTED:", decodedText);

    // Separate the QR data
    const [choices, name] = decodedText.split("|");

    // Validate QR data
    if (!choices || !name || !choices.trim() || !name.trim()) {
        showNotification(
            "Invalid QR Code",
            "This QR code contains incorrect information.",
            "error"
        );
        return;
    }

    // Prevent duplicate attendance
    const alreadyRecorded = attendance.some(
        student =>
            student.name.toLowerCase() === name.trim().toLowerCase() &&
            student.choices.toLowerCase() === choices.trim().toLowerCase()
    );

    if (alreadyRecorded) {
        showNotification(
            "Already Recorded",
            name + "'s attendance has already been recorded.",
            "warning"
        );
        return;
    }

    // Get current time
    const now = new Date();
    const time = now.toLocaleTimeString();

    // Determine attendance status
    const deadline = new Date();
    deadline.setHours(7, 0, 0, 0);

    const status = now <= deadline ? "Present" : "Late";

    // Save attendance
    attendance.push({
        choices: choices.trim(),
        name: name.trim(),
        time: time,
        status: status
    });

    // Store in localStorage
    localStorage.setItem("attendance", JSON.stringify(attendance));

    // Activate glowing scanner corners
    const reader = document.getElementById("reader");

    reader.classList.add("scanned");

    // Remove glow after 1.5 seconds
    setTimeout(() => {
        reader.classList.remove("scanned");
    }, 1500);

    // Success notification
    showNotification(
        "Attendance Recorded",
        name + " is " + status + ".",
        "success"
    );
}


// ===== SCANNER ERROR =====

function onScanError(errorMessage) {
    // Scanner continuously checks for QR codes.
    // No need to display every scanning error.
}


// Check scanner library
console.log("Scanner library:", typeof Html5QrcodeScanner);
console.log("Reader element:", document.getElementById("reader"));


// ===== INITIALIZE QR SCANNER =====

const html5QrScanner = new Html5QrcodeScanner(
    "reader",
    {
        fps: 15,
        qrbox: {
            width: 250,
            height: 250
        },
        aspectRatio: 1.0,
        rememberLastUsedCamera: true,

        // Camera scanning only
        supportedScanTypes: [
            Html5QrcodeScanType.SCAN_TYPE_CAMERA
        ]
    },
    false
);

// Render scanner
html5QrScanner.render(onScanSuccess, onScanError);

// ===== QR IMAGE UPLOAD =====

const qrImageFile = document.getElementById("qr-image-file");
const submitQrImage = document.getElementById("submit-qr-image");

submitQrImage.addEventListener("click", async function () {

    console.log("Submit button clicked!");

    const file = qrImageFile.files[0];

    if (!file) {
        showNotification(
            "No Image Selected",
            "Please select a QR code image.",
            "warning"
        );
        return;
    }

    console.log("Selected image:", file.name);

    const imageScanner = new Html5Qrcode("qr-image-reader");

    try {

        const decodedText = await imageScanner.scanFile(file, true);

        console.log("QR DATA:", decodedText);

        onScanSuccess(decodedText);

    } catch (error) {

        console.error("QR Image Error:", error);

        showNotification(
            "QR Code Not Found",
            "Unable to read the QR code from this image.",
            "error"
        );

    } finally {

        await imageScanner.clear().catch(error => {
            console.log("Scanner cleanup:", error);
        });

    }

});


// ===== SIDEBAR FUNCTIONS =====

const togglebutton = document.getElementById('toggle_btn');
const sidebar = document.getElementById('sidebar');

function toggleSidebar(){
    sidebar.classList.toggle('close');
    togglebutton.classList.toggle('rotate');

    Array.from(sidebar.getElementsByClassName("show")).forEach(ul=> {
        ul.classList.remove("show");
        ul.previousElementSibling.classList.remove("rotate");
    });
}

function toggleSection(button){
    button.nextElementSibling.classList.toggle("show");
    button.classList.toggle('rotate');

    if(sidebar.classList.contains("close")){
        sidebar.classList.toggle("close");
        togglebutton.classList.toggle("rotate");
    }
}


