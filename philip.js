const attendanceBody = document.getElementById("attendance-body");
const totalStudents = document.getElementById("total-students");
const selectedDateLabel = document.getElementById("selected-date-label");
const calendarMonthYear = document.getElementById("calendar-month-year");
const calendarDays = document.getElementById("calendar-days");
const prevMonthBtn = document.getElementById("prev-month");
const nextMonthBtn = document.getElementById("next-month");

const SECTION_KEY = "philip";
const HISTORY_KEY = "philipHistory";
const LAST_RESET_KEY = "philipLastReset";

// Helper: Get today's date string in YYYY-MM-DD (Manila time)
function getManilaDateString(dateObj = new Date()) {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Manila",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(dateObj);
}

// Track currently selected date and calendar view month
let selectedDate = getManilaDateString();
const nowForInit = new Date();
let viewYear = nowForInit.getFullYear();
let viewMonth = nowForInit.getMonth(); // 0-indexed (0 = Jan, 11 = Dec)

// Helper: Load and save history object { "YYYY-MM-DD": [ ...students ] }
function getHistory() {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || {};
}

function saveHistory(history) {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

// Helper: Compute status safely using record.status or falling back to time parsing
function getStudentStatus(student) {
    if (student.status === "Present" || student.status === "Late") {
        return student.status;
    }
    const scanTime = new Date(student.time);
    if (!isNaN(scanTime.getTime())) {
        const deadline = new Date(scanTime);
        deadline.setHours(7, 0, 0, 0);
        return scanTime <= deadline ? "Present" : "Late";
    }
    return "Present";
}

// Sync today's live scanned records from "attendance" into "philipHistory[date]"
function syncLiveAttendanceToHistory() {
    const attendance = JSON.parse(localStorage.getItem("attendance")) || [];
    const philipLive = attendance.filter(student =>
        student.choices?.trim().toLowerCase() === SECTION_KEY
    );

    if (philipLive.length === 0) return;

    const history = getHistory();
    const today = getManilaDateString();

    philipLive.forEach(student => {
        const recordDate = student.date || today;
        if (!history[recordDate]) {
            history[recordDate] = [];
        }

        // Prevent duplicate entries for the same student on the same day
        const exists = history[recordDate].some(item =>
            item.name?.trim().toLowerCase() === student.name?.trim().toLowerCase()
        );

        if (!exists) {
            history[recordDate].push({
                name: student.name.trim(),
                choices: student.choices.trim(),
                date: recordDate,
                time: student.time || "",
                status: getStudentStatus(student)
            });
        }
    });

    saveHistory(history);
}

// Automatic midnight archive & reset of live list
function autoResetAttendance() {
    // Always archive any existing live records first before clearing!
    syncLiveAttendanceToHistory();

    const today = getManilaDateString();
    const lastReset = localStorage.getItem(LAST_RESET_KEY);

    if (lastReset !== today) {
        let attendance = JSON.parse(localStorage.getItem("attendance")) || [];

        // Keep other sections' live attendance; clear Philip's live list for the new day
        attendance = attendance.filter(student =>
            student.choices?.trim().toLowerCase() !== SECTION_KEY
        );

        localStorage.setItem("attendance", JSON.stringify(attendance));
        localStorage.setItem(LAST_RESET_KEY, today);

        // Move selected date to the new day
        selectedDate = today;
        const d = new Date();
        viewYear = d.getFullYear();
        viewMonth = d.getMonth();

        console.log("Philip attendance archived and reset for new day:", today);
    }
}

// Format YYYY-MM-DD nicely for display header
function formatReadableDate(dateStr) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
    });
}

// Render Calendar Grid
function renderCalendar() {
    if (!calendarDays || !calendarMonthYear) return;

    const history = getHistory();
    const todayStr = getManilaDateString();

    const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];

    calendarMonthYear.textContent = `${monthNames[viewMonth]} ${viewYear}`;
    calendarDays.innerHTML = "";

    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay(); // 0 (Sun) - 6 (Sat)
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    // Blank padding cells before the 1st of the month
    for (let i = 0; i < firstDayOfMonth; i++) {
        const emptyCell = document.createElement("div");
        emptyCell.className = "cal-day empty";
        calendarDays.appendChild(emptyCell);
    }

    // Actual day buttons
    for (let day = 1; day <= daysInMonth; day++) {
        const mm = String(viewMonth + 1).padStart(2, "0");
        const dd = String(day).padStart(2, "0");
        const dateKey = `${viewYear}-${mm}-${dd}`;

        const dayBtn = document.createElement("button");
        dayBtn.type = "button";
        dayBtn.className = "cal-day";
        dayBtn.textContent = day;

        if (dateKey === todayStr) dayBtn.classList.add("today");
        if (dateKey === selectedDate) dayBtn.classList.add("selected");
        if (history[dateKey] && history[dateKey].length > 0) {
            dayBtn.classList.add("has-data");
        }

        dayBtn.addEventListener("click", () => {
            selectedDate = dateKey;
            renderCalendar();
            displayAttendance();
        });

        calendarDays.appendChild(dayBtn);
    }
}

// Display attendance records for the currently selected date
function displayAttendance() {
    if (!attendanceBody || !totalStudents) return;

    syncLiveAttendanceToHistory();

    const history = getHistory();
    const records = history[selectedDate] || [];

    attendanceBody.innerHTML = "";

    if (selectedDateLabel) {
        const isToday = selectedDate === getManilaDateString();
        selectedDateLabel.textContent = isToday
            ? `Today (${formatReadableDate(selectedDate)})`
            : `Records for ${formatReadableDate(selectedDate)}`;
    }

    if (records.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 4;
        cell.style.textAlign = "center";
        cell.style.color = "#888";
        cell.textContent = "No attendance records for this date.";
        row.appendChild(cell);
        attendanceBody.appendChild(row);
    } else {
        records.forEach(student => {
            const row = document.createElement("tr");
            const status = getStudentStatus(student);

            const values = [
                student.name,
                student.choices,
                student.time,
                status
            ];

            values.forEach((value, idx) => {
                const cell = document.createElement("td");
                if (idx === 3) {
                    const badge = document.createElement("span");
                    badge.className = `status ${status.toLowerCase()}`;
                    badge.textContent = status;
                    cell.appendChild(badge);
                } else {
                    cell.textContent = value || "";
                }
                row.appendChild(cell);
            });

            attendanceBody.appendChild(row);
        });
    }

    totalStudents.textContent = "Total: " + records.length;
}

// Month navigation buttons
if (prevMonthBtn) {
    prevMonthBtn.addEventListener("click", () => {
        viewMonth--;
        if (viewMonth < 0) {
            viewMonth = 11;
            viewYear--;
        }
        renderCalendar();
    });
}

if (nextMonthBtn) {
    nextMonthBtn.addEventListener("click", () => {
        viewMonth++;
        if (viewMonth > 11) {
            viewMonth = 0;
            viewYear++;
        }
        renderCalendar();
    });
}

// Initial run
autoResetAttendance();
renderCalendar();
displayAttendance();

// Update when another tab/page saves attendance
window.addEventListener("storage", function (event) {
    if (event.key === "attendance" || event.key === HISTORY_KEY) {
        syncLiveAttendanceToHistory();
        renderCalendar();
        displayAttendance();
    }
});

// Refresh every 2 seconds (also catches midnight rollover automatically)
setInterval(() => {
    autoResetAttendance();
    renderCalendar();
    displayAttendance();
}, 2000);

// Download currently selected DAY attendance
function saveBtn() {
    syncLiveAttendanceToHistory();
    const history = getHistory();
    const records = history[selectedDate] || [];

    if (records.length === 0) {
        alert(`No Philip attendance records for ${formatReadableDate(selectedDate)}!`);
        return;
    }

    let csv = "Name,Section,Date,Time In,Status\n";

    records.forEach(student => {
        const status = getStudentStatus(student);
        csv += `"${student.name}","${student.choices}","${student.date || selectedDate}","${student.time}","${status}"\n`;
    });

    downloadCSV(csv, `Philip_Attendance_${selectedDate}.csv`);
    alert("Day attendance downloaded successfully!");
}

// Download MONTHLY attendance grid (Excel-ready CSV with Name & every date of the month)
function downloadMonthBtn() {
    syncLiveAttendanceToHistory();
    const history = getHistory();

    const mm = String(viewMonth + 1).padStart(2, "0");
    const monthPrefix = `${viewYear}-${mm}-`;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];
    const monthLabel = `${monthNames[viewMonth]}_${viewYear}`;

    // Collect all unique student names who attended during this month
    const studentSet = new Set();
    for (let day = 1; day <= daysInMonth; day++) {
        const dd = String(day).padStart(2, "0");
        const dateKey = `${monthPrefix}${dd}`;
        const records = history[dateKey] || [];
        records.forEach(r => {
            if (r.name) studentSet.add(r.name.trim());
        });
    }

    if (studentSet.size === 0) {
        alert(`No Philip attendance records found for ${monthNames[viewMonth]} ${viewYear}!`);
        return;
    }

    const studentNames = Array.from(studentSet).sort((a, b) => a.localeCompare(b));

    // Build Header: Name, 1, 2, ..., daysInMonth, Total Present
    let headers = ["Name"];
    for (let day = 1; day <= daysInMonth; day++) {
        headers.push(`${day}`);
    }
    headers.push("Total Present");

    // Prefix with UTF-8 BOM so Excel renders the checkmark (✓) cleanly
    let csv = "\uFEFF" + headers.join(",") + "\n";

    // Build Rows
    studentNames.forEach(name => {
        let row = [`"${name.replace(/"/g, '""')}"`];
        let totalPresent = 0;

        for (let day = 1; day <= daysInMonth; day++) {
            const dd = String(day).padStart(2, "0");
            const dateKey = `${monthPrefix}${dd}`;
            const records = history[dateKey] || [];

            // Check if student attended on that day (both Present and Late count as present)
            const attended = records.some(
                r => r.name?.trim().toLowerCase() === name.toLowerCase()
            );

            if (attended) {
                row.push("✓");
                totalPresent++;
            } else {
                row.push("");
            }
        }

        row.push(totalPresent);
        csv += row.join(",") + "\n";
    });

    downloadCSV(csv, `Philip_Monthly_Attendance_${monthLabel}.csv`);
    alert(`Monthly attendance for ${monthNames[viewMonth]} ${viewYear} downloaded!`);
}

// Helper: Trigger CSV file download
function downloadCSV(csvContent, fileName) {
    const blob = new Blob([csvContent], {
        type: "text/csv;charset=utf-8;"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// Reset currently selected DAY attendance
function resetBtn() {
    const confirmReset = confirm(
        `Are you sure you want to reset Philip attendance for ${formatReadableDate(selectedDate)}?`
    );
    if (!confirmReset) return;

    // Remove from history for selected date
    const history = getHistory();
    delete history[selectedDate];
    saveHistory(history);

    // If resetting today, also clear today's live Philip entries from "attendance"
    if (selectedDate === getManilaDateString()) {
        let attendance = JSON.parse(localStorage.getItem("attendance")) || [];
        attendance = attendance.filter(student =>
            student.choices?.trim().toLowerCase() !== SECTION_KEY
        );
        localStorage.setItem("attendance", JSON.stringify(attendance));
    }

    renderCalendar();
    displayAttendance();

    alert(`Philip attendance for ${formatReadableDate(selectedDate)} has been reset!`);
}
