
const attendanceBody = document.getElementById("attendance-body");
const totalStudents = document.getElementById("total-students");

// Display attendance records
function displayAttendance() {

    if (!attendanceBody || !totalStudents) {
        console.error("Attendance table elements not found!");
        return;
    }

    const attendance =
        JSON.parse(localStorage.getItem("attendance")) || [];

    attendanceBody.innerHTML = "";

    // Get Philip students only
    const philipStudent = attendance.filter(student =>
        student.choices?.trim().toLowerCase() === "philip"
    );

    philipStudent.forEach(student => {

        const row = document.createElement("tr");

        const scanTime = new Date(student.time);

        const deadline = new Date(scanTime);
        deadline.setHours(7, 0, 0, 0);

        const status = scanTime <= deadline ? "Present" : "Late";

        const values = [
            student.name,
            student.choices,
            student.time,
            status
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value || "";
            row.appendChild(cell);
        });

        attendanceBody.appendChild(row);
    });

    totalStudents.textContent = "Total: " + philipStudent.length;
}

// Run the function
displayAttendance();

 // ===== AUTOMATIC MIDNIGHT RESET =====

function autoResetAttendance() {

    const today = new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Manila"
    });

    const lastReset = localStorage.getItem("philipLastReset");

    if (lastReset !== today) {

        let attendance =
            JSON.parse(localStorage.getItem("attendance")) || [];

        // Remove Philip attendance only
        attendance = attendance.filter(student =>
            student.choices?.trim().toLowerCase() !== "philip"
        );

        localStorage.setItem("attendance", JSON.stringify(attendance));

        // Save reset date
        localStorage.setItem("philipLastReset", today);

        console.log("Philip attendance automatically reset!");

        displayAttendance();
    }
}

// Check immediately
autoResetAttendance();

// Update when another page saves attendance
window.addEventListener("storage", function(event) {
    if (event.key === "attendance") {
        displayAttendance();
    }
});

// Refresh every 2 seconds
setInterval(displayAttendance, 2000);


// Download Philip attendance
function saveBtn() {

    const attendance =
        JSON.parse(localStorage.getItem("attendance")) || [];

    const philipStudent = attendance.filter(student =>
        student.choices?.trim().toLowerCase() === "philip"
    );

    if (philipStudent.length === 0) {
        alert("No Philip attendance records to download!");
        return;
    }

    let csv = "Name,Section,Time In,Status\n";

    philipStudent.forEach(student => {

        const scanTime = new Date(student.time);

        const deadline = new Date(scanTime);
        deadline.setHours(7, 0, 0, 0);

        const status = scanTime <= deadline ? "Present" : "Late";

        csv += `"${student.name}","${student.choices}","${student.time}","${status}"\n`;
    });

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    const today = new Date();

    const date = today.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
    });

    link.href = url;
    link.download = `Philip_Attendance_${date}.csv`;

    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    alert("Philip attendance downloaded successfully!");
}


// Reset Philip attendance
function resetBtn() {

    const confirmReset = confirm(
        "Are you sure you want to reset Philip attendance?"
    );

    if (!confirmReset) {
        return;
    }

    let attendance =
        JSON.parse(localStorage.getItem("attendance")) || [];

    // Keep other sections' attendance
    attendance = attendance.filter(student =>
        student.choices?.trim().toLowerCase() !== "philip"
    );

    localStorage.setItem("attendance", JSON.stringify(attendance));

    displayAttendance();

    alert("Philip attendance has been reset!");
}
