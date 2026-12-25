// Get the HTML elements
const attendanceBody = document.getElementById("attendance-body");
const totalStudents = document.getElementById("total-students");
const selectedDateLabel = document.getElementById("selected-date-label");
const calendarMonthYear = document.getElementById("calendar-month-year");
const calendarDays = document.getElementById("calendar-days");
const prevMonthBtn = document.getElementById("prev-month");
const nextMonthBtn = document.getElementById("next-month");

const SECTION_KEY = "hebrews";
const HISTORY_KEY = "hebrewsHistory";
const LAST_RESET_KEY = "hebrewsLastReset";

function getManilaDateString(dateObj = new Date()) {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Manila",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(dateObj);
}

let selectedDate = getManilaDateString();
const nowForInit = new Date();
let viewYear = nowForInit.getFullYear();
let viewMonth = nowForInit.getMonth();

function normalizeName(name = "") {
    return name.trim().replace(/\s+/g, " ").toLowerCase();
}

function dedupeDayRecords(records = []) {
    const seen = new Map();

    records.forEach(student => {
        const key = normalizeName(student.name);
        if (!key) return;

        if (!seen.has(key)) {
            seen.set(key, {
                ...student,
                name: student.name.trim().replace(/\s+/g, " ")
            });
        }
    });

    return Array.from(seen.values());
}

function getHistory() {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || {};
}

function saveHistory(history) {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function parseTimeToDeadlineCheck(timeStr = "") {
    const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
    if (!match) return null;

    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const seconds = Number(match[3] || 0);
    const meridiem = match[4]?.toUpperCase();

    if (meridiem === "PM" && hours < 12) hours += 12;
    if (meridiem === "AM" && hours === 12) hours = 0;

    const totalSeconds = hours * 3600 + minutes * 60 + seconds;
    const deadlineSeconds = 7 * 3600; // 7:00:00 AM
    return totalSeconds <= deadlineSeconds ? "Present" : "Late";
}

function getStudentStatus(student) {
    if (student.status === "Present" || student.status === "Late") {
        return student.status;
    }
    const parsedFromTime = parseTimeToDeadlineCheck(student.time);
    if (parsedFromTime) return parsedFromTime;

    const scanTime = new Date(student.time);
    if (!isNaN(scanTime.getTime())) {
        const deadline = new Date(scanTime);
        deadline.setHours(7, 0, 0, 0);
        return scanTime <= deadline ? "Present" : "Late";
    }
    return "Present";
}

// Sync live Hebrews attendance into hebrewsHistory[date]
function syncLiveAttendanceToHistory() {
    const attendance = JSON.parse(localStorage.getItem("attendance")) || [];
    const hebrewsLive = attendance.filter(student =>
        student.choices?.trim().toLowerCase() === SECTION_KEY
    );

    if (hebrewsLive.length === 0) return;

    const history = getHistory();
    const today = getManilaDateString();

    hebrewsLive.forEach(student => {
        const recordDate = student.date || today;
        if (!history[recordDate]) {
            history[recordDate] = [];
        }

        history[recordDate].push({
            name: student.name.trim().replace(/\s+/g, " "),
            choices: student.choices.trim(),
            date: recordDate,
            time: student.time || "",
            status: getStudentStatus(student)
        });

        history[recordDate] = dedupeDayRecords(history[recordDate]);
    });

    saveHistory(history);
}

// ===== AUTOMATIC MIDNIGHT ARCHIVE & RESET =====
function autoResetAttendance() {
    syncLiveAttendanceToHistory();

    const today = getManilaDateString();
    const lastReset = localStorage.getItem(LAST_RESET_KEY);

    if (lastReset !== today) {
        let attendance = JSON.parse(localStorage.getItem("attendance")) || [];

        // Keep other sections' live attendance; clear Hebrews live list for the new day
        attendance = attendance.filter(student =>
            student.choices?.trim().toLowerCase() !== SECTION_KEY
        );

        localStorage.setItem("attendance", JSON.stringify(attendance));
        localStorage.setItem(LAST_RESET_KEY, today);

        selectedDate = today;
        const d = new Date();
        viewYear = d.getFullYear();
        viewMonth = d.getMonth();

        console.log("Hebrews attendance archived and automatically reset!");
    }
}

function formatReadableDate(dateStr) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
    });
}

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

    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    for (let i = 0; i < firstDayOfMonth; i++) {
        const emptyCell = document.createElement("div");
        emptyCell.className = "cal-day empty";
        calendarDays.appendChild(emptyCell);
    }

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

// Display attendance records for the selected date
function displayAttendance() {
    if (!attendanceBody || !totalStudents) {
        console.error("Attendance table elements not found!");
        return;
    }

    syncLiveAttendanceToHistory();

    const history = getHistory();
    const records = dedupeDayRecords(history[selectedDate] || []);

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

// Update when another page saves attendance
window.addEventListener("storage", function (event) {
    if (event.key === "attendance" || event.key === HISTORY_KEY) {
        syncLiveAttendanceToHistory();
        renderCalendar();
        displayAttendance();
    }
});

// Check every 2 seconds (also catches midnight rollover)
setInterval(() => {
    autoResetAttendance();
    renderCalendar();
    displayAttendance();
}, 2000);

// ===== SAVE & RESET =====

// Download selected DAY Hebrews attendance
function saveBtn() {
    syncLiveAttendanceToHistory();
    const history = getHistory();
    const records = dedupeDayRecords(history[selectedDate] || []);

    if (records.length === 0) {
        alert(`No Hebrews attendance records for ${formatReadableDate(selectedDate)}!`);
        return;
    }

    let csv = "Name,Section,Date,Time In,Status\n";

    records.forEach(student => {
        const status = getStudentStatus(student);
        csv += `"${student.name}","${student.choices}","${student.date || selectedDate}","${student.time}","${status}"\n`;
    });

    downloadCSV(csv, `Hebrews_Attendance_${selectedDate}.csv`);
    alert("Attendance downloaded successfully!");
}

// Download MONTHLY checklist report (Excel-ready CSV: ✓ if present/late, ☐ if not present)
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

    const studentsByKey = new Map();
    const recordsByDay = new Map();

    for (let day = 1; day <= daysInMonth; day++) {
        const dd = String(day).padStart(2, "0");
        const dateKey = `${monthPrefix}${dd}`;
        const deduped = dedupeDayRecords(history[dateKey] || []);
        recordsByDay.set(day, deduped);

        deduped.forEach(r => {
            const key = normalizeName(r.name);
            if (key && !studentsByKey.has(key)) {
                studentsByKey.set(key, r.name.trim().replace(/\s+/g, " "));
            }
        });
    }

    if (studentsByKey.size === 0) {
        alert(`No Hebrews attendance records found for ${monthNames[viewMonth]} ${viewYear}!`);
        return;
    }

    const studentEntries = Array.from(studentsByKey.entries())
        .sort((a, b) => a[1].localeCompare(b[1]));

    const headers = ["Name"];
    for (let day = 1; day <= daysInMonth; day++) {
        headers.push(`${day}`);
    }

    let csv = "\uFEFF" + headers.join(",") + "\n";

    studentEntries.forEach(([key, displayName]) => {
        const row = [`"${displayName.replace(/"/g, '""')}"`];

        for (let day = 1; day <= daysInMonth; day++) {
            const records = recordsByDay.get(day) || [];
            const attended = records.some(r => normalizeName(r.name) === key);
            row.push(attended ? "✓" : "☐");
        }

        csv += row.join(",") + "\n";
    });

    downloadCSV(csv, `Hebrews_Monthly_Checklist_${monthLabel}.csv`);
    alert(`Monthly checklist for ${monthNames[viewMonth]} ${viewYear} downloaded!`);
}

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

// Reset selected DAY Hebrews attendance
function resetBtn() {
    const confirmReset = confirm(
        `Are you sure you want to reset Hebrews attendance for ${formatReadableDate(selectedDate)}?`
    );

    if (!confirmReset) return;

    const history = getHistory();
    delete history[selectedDate];
    saveHistory(history);

    if (selectedDate === getManilaDateString()) {
        let attendance = JSON.parse(localStorage.getItem("attendance")) || [];
        attendance = attendance.filter(student =>
            student.choices?.trim().toLowerCase() !== SECTION_KEY
        );
        localStorage.setItem("attendance", JSON.stringify(attendance));
    }

    renderCalendar();
    displayAttendance();

    alert("Hebrews attendance has been reset!");
}
