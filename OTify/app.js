// OTify Application Logic

// ==========================================
// 1. Data Store & Initialization
// ==========================================

const DEFAULT_PROJECTS = [
  {
    id: "p1",
    name: "Marina Heights",
    plotNumber: "MH-452",
    contractors: [
      { name: "Eng. Ahmed", phone: "971501234567" },
      { name: "Eng. Vikram", phone: "971509876543" }
    ]
  },
  {
    id: "p2",
    name: "Downtown Vista",
    plotNumber: "DV-112",
    contractors: [
      { name: "Eng. John", phone: "971507777777" }
    ]
  },
  {
    id: "p3",
    name: "Uptown Wharf",
    plotNumber: "UW-008",
    contractors: [
      { name: "Eng. Sarah", phone: "971508888888" }
    ]
  }
];

const DEFAULT_USERS = [
  {
    username: "admin",
    password: "admin123",
    name: "Administrator",
    role: "admin"
  },
  {
    username: "john_doe",
    password: "john123",
    name: "John Doe",
    role: "engineer",
    hourlyRate: 45.00
  },
  {
    username: "sarah_s",
    password: "sarah123",
    name: "Sarah Smith",
    role: "engineer",
    hourlyRate: 52.50
  }
];

const DEFAULT_RECORDS = [
  {
    id: "r1",
    username: "john_doe",
    projectName: "Marina Heights",
    plotNumber: "MH-452",
    startDate: "2026-05-25T18:30",
    endDate: "2026-05-25T21:30",
    totalHours: 3.0,
    stdHours: 0.0,
    otHours: 3.0,
    activities: ["Slab", "Concreting"],
    slabLevel: "Level 3",
    slabPour: "Pour 2A",
    pilesCount: "",
    comments: "Final inspection and concrete pouring supervision."
  },
  {
    id: "r2",
    username: "john_doe",
    projectName: "Marina Heights",
    plotNumber: "MH-452",
    startDate: "2026-05-27T17:30",
    endDate: "2026-05-27T20:30",
    totalHours: 3.0,
    stdHours: 1.0,
    otHours: 2.0,
    activities: ["Slab"],
    slabLevel: "Level 3",
    slabPour: "Pour 2B",
    pilesCount: "",
    comments: "Slab reinforcement verification checking."
  },
  {
    id: "r3",
    username: "sarah_s",
    projectName: "Downtown Vista",
    plotNumber: "DV-112",
    startDate: "2026-05-26T08:00",
    endDate: "2026-05-26T18:30",
    totalHours: 10.5,
    stdHours: 10.5,
    otHours: 0.0,
    isPublicHoliday: false,
    activities: ["Excavation"],
    slabLevel: "",
    slabPour: "",
    pilesCount: "",
    comments: "Early arrival for excavation markup checking."
  },
  {
    id: "r4",
    username: "sarah_s",
    projectName: "Uptown Wharf",
    plotNumber: "UW-008",
    startDate: "2026-05-30T08:30", // Saturday
    endDate: "2026-05-30T17:30",
    totalHours: 9.0,
    stdHours: 6.0, // Sat standard: 8:30 - 2:30 = 6 hours
    otHours: 3.0,
    activities: ["Piles"],
    slabLevel: "",
    slabPour: "",
    pilesCount: "4",
    comments: "Pile integrity testing and recording."
  }
];

const DEFAULT_FINANCIALS = [
  { username: "john_doe", month: "2026-05", status: "pending" },
  { username: "sarah_s", month: "2026-05", status: "received" }
];

// Load local database or seed default values
const db = {
  getProjects: () => JSON.parse(localStorage.getItem("otify_projects")) || DEFAULT_PROJECTS,
  setProjects: (data) => localStorage.setItem("otify_projects", JSON.stringify(data)),
  
  getUsers: () => JSON.parse(localStorage.getItem("otify_users")) || DEFAULT_USERS,
  setUsers: (data) => localStorage.setItem("otify_users", JSON.stringify(data)),
  
  getRecords: () => JSON.parse(localStorage.getItem("otify_records")) || DEFAULT_RECORDS,
  setRecords: (data) => localStorage.setItem("otify_records", JSON.stringify(data)),
  
  getFinancials: () => JSON.parse(localStorage.getItem("otify_financials")) || DEFAULT_FINANCIALS,
  setFinancials: (data) => localStorage.setItem("otify_financials", JSON.stringify(data))
};

// Seeding storage if empty
if (!localStorage.getItem("otify_projects")) db.setProjects(DEFAULT_PROJECTS);
if (!localStorage.getItem("otify_users")) db.setUsers(DEFAULT_USERS);
if (!localStorage.getItem("otify_records")) db.setRecords(DEFAULT_RECORDS);
if (!localStorage.getItem("otify_financials")) db.setFinancials(DEFAULT_FINANCIALS);

// Active Session state
let currentSession = JSON.parse(localStorage.getItem("otify_session")) || null;

// ==========================================
// 2. Overtime Calculations Logic
// ==========================================

function calculateHours(startDateStr, endDateStr, isStartHoliday = false, isEndHoliday = false) {
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
    return { total: 0, std: 0, ot: 0 };
  }
  
  const startDayStr = start.toDateString();
  const endDayStr = end.toDateString();
  
  let totalHours = 0;
  let stdHours = 0;
  
  // Loop calendar day by calendar day
  let current = new Date(start);
  while (current < end) {
    const dayStart = new Date(current.getFullYear(), current.getMonth(), current.getDate(), 0, 0, 0);
    const dayEnd = new Date(current.getFullYear(), current.getMonth(), current.getDate() + 1, 0, 0, 0);
    
    // Intersect the worked time segment with this calendar day
    const segStart = new Date(Math.max(start.getTime(), dayStart.getTime()));
    const segEnd = new Date(Math.min(end.getTime(), dayEnd.getTime()));
    
    if (segEnd > segStart) {
      const segDuration = (segEnd - segStart) / (1000 * 60 * 60);
      totalHours += segDuration;
      
      const dayOfWeek = segStart.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
      const currDayStr = segStart.toDateString();
      
      // Determine if this specific day segment is a holiday
      let isHolidayForThisDay = false;
      if (currDayStr === startDayStr && isStartHoliday) isHolidayForThisDay = true;
      if (currDayStr === endDayStr && isEndHoliday) isHolidayForThisDay = true;
      
      if (isHolidayForThisDay || dayOfWeek === 0) {
        // Full OT day (Sunday or holiday). No standard hours.
      } else {
        let stdStartHour = 8;
        let stdStartMin = 30;
        let stdEndHour = null;
        let stdEndMin = 30;
        
        if (dayOfWeek >= 1 && dayOfWeek <= 5) {
          // Mon-Fri: 8:30 AM - 6:30 PM (18.5)
          stdEndHour = 18.5;
        } else if (dayOfWeek === 6) {
          // Saturday: 8:30 AM - 2:30 PM (14.5)
          stdEndHour = 14.5;
        }
        
        if (stdEndHour !== null) {
          // Standard hours window on this specific day
          const stdStart = new Date(segStart.getFullYear(), segStart.getMonth(), segStart.getDate(), stdStartHour, stdStartMin, 0);
          const stdEnd = new Date(segStart.getFullYear(), segStart.getMonth(), segStart.getDate(), Math.floor(stdEndHour), (stdEndHour % 1) * 60, 0);
          
          // Intersection of segment with standard hours window
          const stdOverlapStart = new Date(Math.max(segStart.getTime(), stdStart.getTime()));
          const stdOverlapEnd = new Date(Math.min(segEnd.getTime(), stdEnd.getTime()));
          
          if (stdOverlapEnd > stdOverlapStart) {
            const stdOverlapDuration = (stdOverlapEnd - stdOverlapStart) / (1000 * 60 * 60);
            stdHours += stdOverlapDuration;
          }
        }
      }
    }
    
    current = dayEnd; // advance to next day
  }
  
  const otHours = Math.max(0, totalHours - stdHours);
  return {
    total: Math.round(totalHours * 100) / 100,
    std: Math.round(stdHours * 100) / 100,
    ot: Math.round(otHours * 100) / 100
  };
}

function checkOverlapWithStandardHours(startDateStr, endDateStr, isStartHoliday = false, isEndHoliday = false) {
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
    return { hasOverlap: false, message: "" };
  }
  
  const startDayStr = start.toDateString();
  const endDayStr = end.toDateString();
  
  let current = new Date(start);
  while (current < end) {
    const dayStart = new Date(current.getFullYear(), current.getMonth(), current.getDate(), 0, 0, 0);
    const dayEnd = new Date(current.getFullYear(), current.getMonth(), current.getDate() + 1, 0, 0, 0);
    
    const segStart = new Date(Math.max(start.getTime(), dayStart.getTime()));
    const segEnd = new Date(Math.min(end.getTime(), dayEnd.getTime()));
    
    if (segEnd > segStart) {
      const dayOfWeek = segStart.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
      const currDayStr = segStart.toDateString();
      
      let isHolidayForThisDay = false;
      if (currDayStr === startDayStr && isStartHoliday) isHolidayForThisDay = true;
      if (currDayStr === endDayStr && isEndHoliday) isHolidayForThisDay = true;
      
      if (isHolidayForThisDay || dayOfWeek === 0) {
        // Sunday / Holiday has no standard hours
      } else {
        let stdStartHour = 8;
        let stdStartMin = 30;
        let stdEndHour = null;
        let stdEndMin = 30;
        let hoursLabel = "";
        
        if (dayOfWeek >= 1 && dayOfWeek <= 5) {
          stdEndHour = 18;
          hoursLabel = "8:30 AM - 6:30 PM";
        } else if (dayOfWeek === 6) {
          stdEndHour = 14;
          hoursLabel = "8:30 AM - 2:30 PM";
        }
        
        if (stdEndHour !== null) {
          const stdStart = new Date(segStart.getFullYear(), segStart.getMonth(), segStart.getDate(), stdStartHour, stdStartMin, 0);
          const stdEnd = new Date(segStart.getFullYear(), segStart.getMonth(), segStart.getDate(), stdEndHour, stdEndMin, 0);
          
          const overlapStart = Math.max(segStart.getTime(), stdStart.getTime());
          const overlapEnd = Math.min(segEnd.getTime(), stdEnd.getTime());
          
          if (overlapEnd > overlapStart) {
            return {
              hasOverlap: true,
              message: `${segStart.toLocaleDateString('en-US', {weekday: 'short'})} ${hoursLabel}`
            };
          }
        }
      }
    }
    current = dayEnd;
  }
  
  return { hasOverlap: false, message: "" };
}

// ==========================================
// 3. UI Navigation & Helpers
// ==========================================

function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  const toastMsg = document.getElementById("toast-message");
  const toastIcon = document.getElementById("toast-icon");
  
  toastMsg.textContent = message;
  toast.className = `notification-toast active ${type}`;
  
  let iconName = "info";
  if (type === "success") iconName = "check-circle";
  if (type === "error") iconName = "alert-circle";
  
  toastIcon.setAttribute("data-lucide", iconName);
  lucide.createIcons();
  
  setTimeout(() => {
    toast.classList.remove("active");
  }, 3000);
}

function showView(viewId) {
  // Hide all views
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  
  // Deactivate all nav buttons
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  
  // Show active view
  const viewEl = document.getElementById(`view-${viewId}`);
  if (viewEl) {
    viewEl.classList.add("active");
  }
  
  // Activate corresponding tab in bottom nav
  const tabEl = document.getElementById(`tab-${viewId}`);
  if (tabEl) {
    tabEl.classList.add("active");
  }
  
  // Refresh views data
  if (viewId === "eng-dashboard") renderEngineerDashboard();
  if (viewId === "eng-log-ot") prepareOtForm();
  if (viewId === "eng-financials") renderEngineerFinancials();
  if (viewId === "admin-dashboard") renderAdminDashboard();
  if (viewId === "admin-projects") renderAdminProjects();
  if (viewId === "admin-engineers") renderAdminEngineers();
}

function updateAppLayout() {
  const loginView = document.getElementById("view-login");
  const appWorkspace = document.getElementById("app-workspace");
  
  if (currentSession) {
    loginView.classList.remove("active");
    appWorkspace.style.display = "flex";
    
    // Set user metadata
    document.getElementById("user-display-name").textContent = currentSession.name;
    const roleBadge = document.getElementById("user-role-badge");
    
    if (currentSession.role === "admin") {
      roleBadge.textContent = "Admin";
      roleBadge.className = "admin-badge";
      
      // Toggle bottom tabs visibility
      document.querySelectorAll(".eng-tab").forEach(t => t.style.display = "none");
      document.querySelectorAll(".admin-tab").forEach(t => t.style.display = "flex");
      
      showView("admin-dashboard");
    } else {
      roleBadge.textContent = "Engineer";
      roleBadge.className = "user-badge";
      
      // Toggle bottom tabs visibility
      document.querySelectorAll(".eng-tab").forEach(t => t.style.display = "flex");
      document.querySelectorAll(".admin-tab").forEach(t => t.style.display = "none");
      
      showView("eng-dashboard");
    }
  } else {
    loginView.classList.add("active");
    appWorkspace.style.display = "none";
    localStorage.removeItem("otify_session");
  }
  lucide.createIcons();
}

// Format Helper: date to Readable string
function formatReadableDate(dateTimeStr) {
  const d = new Date(dateTimeStr);
  return d.toLocaleDateString("en-US", { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
}

// Format Helper: date to time string
function formatReadableTime(dateTimeStr) {
  const d = new Date(dateTimeStr);
  return d.toLocaleTimeString("en-US", { hour: '2-digit', minute: '2-digit' });
}

// ==========================================
// 4. Authentication Views
// ==========================================

document.getElementById("login-form").addEventListener("submit", function(e) {
  e.preventDefault();
  const usernameInput = document.getElementById("login-username").value.trim().toLowerCase();
  const passwordInput = document.getElementById("login-password").value;
  
  const users = db.getUsers();
  const user = users.find(u => u.username === usernameInput && u.password === passwordInput);
  
  if (user) {
    currentSession = user;
    localStorage.setItem("otify_session", JSON.stringify(user));
    showToast(`Welcome back, ${user.name}!`);
    updateAppLayout();
    document.getElementById("login-form").reset();
  } else {
    showToast("Invalid username or password", "error");
  }
});

document.getElementById("btn-logout").addEventListener("click", function() {
  currentSession = null;
  localStorage.removeItem("otify_session");
  showToast("Logged out successfully");
  updateAppLayout();
});

// ==========================================
// 5. Engineer View Logics
// ==========================================

// Prepopulate project select and setup date defaults
function prepareOtForm() {
  const otProjectSelect = document.getElementById("ot-project");
  otProjectSelect.innerHTML = "";
  
  const projects = db.getProjects();
  
  projects.forEach((proj, idx) => {
    const opt = document.createElement("option");
    opt.value = proj.name;
    opt.dataset.plot = proj.plotNumber;
    opt.textContent = `${proj.name} (${proj.plotNumber})`;
    if (idx === 0) {
      document.getElementById("ot-plot").value = proj.plotNumber;
    }
    otProjectSelect.appendChild(opt);
  });
  
  // Set current datetime to form
  const now = new Date();
  // Round to nearest 30 mins
  now.setMinutes(now.getMinutes() >= 30 ? 30 : 0);
  const nowStr = now.toISOString().slice(0, 16);
  
  const later = new Date(now.getTime() + 2 * 60 * 60 * 1000); // +2 hours
  const laterStr = later.toISOString().slice(0, 16);
  
  document.getElementById("ot-start-date").value = nowStr;
  document.getElementById("ot-end-date").value = laterStr;
  
  // Reset form checks and values
  document.getElementById("ot-comments").value = "";
  document.getElementById("ot-holiday-start").checked = false;
  document.getElementById("ot-holiday-end").checked = false;
  document.getElementById("act-slab").checked = false;
  document.getElementById("act-piles").checked = false;
  document.getElementById("act-excavation").checked = false;
  document.getElementById("act-concreting").checked = false;
  document.getElementById("slab-level").value = "";
  document.getElementById("slab-pour").value = "";
  document.getElementById("piles-count").value = "";
  
  toggleConditionalFields();
  triggerCalculationPreview();
}

// Project Selection change updates Plot number input
document.getElementById("ot-project").addEventListener("change", function(e) {
  const selectedOpt = e.target.options[e.target.selectedIndex];
  document.getElementById("ot-plot").value = selectedOpt.dataset.plot;
});

// Conditional activity elements
function toggleConditionalFields() {
  const slabCheck = document.getElementById("act-slab").checked;
  const pilesCheck = document.getElementById("act-piles").checked;
  
  const slabFields = document.getElementById("slab-details");
  const pilesFields = document.getElementById("piles-details");
  
  if (slabCheck) slabFields.classList.add("active");
  else slabFields.classList.remove("active");
  
  if (pilesCheck) pilesFields.classList.add("active");
  else pilesFields.classList.remove("active");
}

document.getElementById("act-slab").addEventListener("change", toggleConditionalFields);
document.getElementById("act-piles").addEventListener("change", toggleConditionalFields);

// Handle Calculations Preview
  function triggerCalculationPreview() {
    const startVal = document.getElementById("ot-start-date").value;
    const endVal = document.getElementById("ot-end-date").value;
    const isStartHoliday = document.getElementById("ot-holiday-start").checked;
    const isEndHoliday = document.getElementById("ot-holiday-end").checked;
    
    const metrics = calculateHours(startVal, endVal, isStartHoliday, isEndHoliday);
    const overlap = checkOverlapWithStandardHours(startVal, endVal, isStartHoliday, isEndHoliday);
    
    document.getElementById("preview-total-time").textContent = `${metrics.total.toFixed(2)} hrs`;
    document.getElementById("preview-std-time").textContent = `${metrics.std.toFixed(2)} hrs`;
    document.getElementById("preview-ot-time").textContent = `${metrics.ot.toFixed(2)} hrs`;
    
    const previewDiv = document.getElementById("ot-calc-preview");
    const existingWarning = document.getElementById("preview-warning-row");
    if (existingWarning) existingWarning.remove();
    
    if (overlap.hasOverlap) {
      previewDiv.style.borderColor = "var(--danger)";
      previewDiv.style.background = "var(--danger-glow)";
      
      const warningRow = document.createElement("div");
      warningRow.id = "preview-warning-row";
      warningRow.style.color = "var(--danger)";
      warningRow.style.fontWeight = "600";
      warningRow.style.fontSize = "11px";
      warningRow.style.marginTop = "6px";
      warningRow.style.borderTop = "1px dashed rgba(239, 68, 68, 0.3)";
      warningRow.style.paddingTop = "6px";
      warningRow.innerHTML = `<span style="display:flex; align-items:center; gap:4px;"><i data-lucide="alert-triangle" style="width:12px; height:12px;"></i> Invalid entry: overlaps standard shift (${overlap.message})</span>`;
      previewDiv.appendChild(warningRow);
      lucide.createIcons();
    } else {
      previewDiv.style.borderColor = "rgba(99, 102, 241, 0.2)";
      previewDiv.style.background = "rgba(99, 102, 241, 0.05)";
    }
  }
  
  document.getElementById("ot-start-date").addEventListener("input", triggerCalculationPreview);
  document.getElementById("ot-end-date").addEventListener("input", triggerCalculationPreview);
  document.getElementById("ot-holiday-start").addEventListener("change", triggerCalculationPreview);
  document.getElementById("ot-holiday-end").addEventListener("change", triggerCalculationPreview);

// Submit Overtime Log
document.getElementById("ot-log-form").addEventListener("submit", function(e) {
  e.preventDefault();
  
  const projectName = document.getElementById("ot-project").value;
  const plotNumber = document.getElementById("ot-plot").value;
  const startDate = document.getElementById("ot-start-date").value;
  const endDate = document.getElementById("ot-end-date").value;
  const isStartHoliday = document.getElementById("ot-holiday-start").checked;
  const isEndHoliday = document.getElementById("ot-holiday-end").checked;
  const comments = document.getElementById("ot-comments").value;
  
  // Validation: Check overlap with standard hours
  const overlap = checkOverlapWithStandardHours(startDate, endDate, isStartHoliday, isEndHoliday);
  if (overlap.hasOverlap) {
    showToast(`Invalid Entry: Overtime logs cannot overlap standard hours (${overlap.message})`, "error");
    return;
  }
  
  const metrics = calculateHours(startDate, endDate, isStartHoliday, isEndHoliday);
  
  if (metrics.total <= 0) {
    showToast("Invalid start and end times", "error");
    return;
  }
  
  if (metrics.ot <= 0) {
    showToast("Invalid Entry: Shift yields 0 overtime hours. Recheck your timing.", "error");
    return;
  }
  
  // Activities list
  const activities = [];
  if (document.getElementById("act-slab").checked) activities.push("Slab");
  if (document.getElementById("act-piles").checked) activities.push("Piles");
  if (document.getElementById("act-excavation").checked) activities.push("Excavation");
  if (document.getElementById("act-concreting").checked) activities.push("Concreting");
  
  const slabLevel = document.getElementById("slab-level").value.trim();
  const slabPour = document.getElementById("slab-pour").value.trim();
  const pilesCount = document.getElementById("piles-count").value;
  
  // Create log entry
  const newRecord = {
    id: "r_" + Date.now(),
    username: currentSession.username,
    projectName,
    plotNumber,
    startDate,
    endDate,
    isStartHoliday,
    isEndHoliday,
    totalHours: metrics.total,
    stdHours: metrics.std,
    otHours: metrics.ot,
    activities,
    slabLevel,
    slabPour,
    pilesCount,
    comments
  };
  
  const records = db.getRecords();
  records.unshift(newRecord);
  db.setRecords(records);
  
  showToast("Overtime record saved successfully!");
  showView("eng-dashboard");
});

// Render Engineer Dashboard
function renderEngineerDashboard() {
  const recordsList = document.getElementById("eng-records-list");
  recordsList.innerHTML = "";
  
  const records = db.getRecords().filter(r => r.username === currentSession.username);
  
  // Current month string 'YYYY-MM'
  const now = new Date();
  const thisMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  
  // Set month label
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  document.getElementById("eng-ot-month-label").textContent = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
  
  // Calculate total monthly hours
  let monthlyOtHours = 0;
  records.forEach(r => {
    if (r.startDate.slice(0, 7) === thisMonthStr) {
      monthlyOtHours += r.otHours;
    }
  });
  
  document.getElementById("eng-total-ot-hours").textContent = `${monthlyOtHours.toFixed(1)} hrs`;
  
  // Display hourly rate
  const users = db.getUsers();
  const me = users.find(u => u.username === currentSession.username);
  const myRate = me.hourlyRate || 0.00;
  document.getElementById("eng-hourly-rate-display").textContent = `$${myRate.toFixed(2)}`;
  
  if (records.length === 0) {
    recordsList.innerHTML = `
      <div class="empty-state">
        <i data-lucide="history"></i>
        <p>No overtime logs found.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  records.forEach(rec => {
    const card = document.createElement("div");
    card.className = "record-card";
    
    // Construct activities badge list
    let badges = rec.activities.map(a => `<span class="activity-badge">${a}</span>`).join("");
    if (rec.isStartHoliday || rec.isPublicHoliday) {
      badges += `<span class="activity-badge" style="background:rgba(239,68,68,0.1); color:#fca5a5; border-color:rgba(239,68,68,0.2)">
        Start Holiday 🏛️
      </span>`;
    }
    if (rec.isEndHoliday) {
      badges += `<span class="activity-badge" style="background:rgba(239,68,68,0.1); color:#fca5a5; border-color:rgba(239,68,68,0.2)">
        End Holiday 🏛️
      </span>`;
    }
    if (rec.slabLevel || rec.slabPour) {
      badges += `<span class="activity-badge" style="background:rgba(168,85,247,0.1); color:#d8b4fe; border-color:rgba(168,85,247,0.2)">
        Slab Info: ${rec.slabLevel || '-'} / ${rec.slabPour || '-'}
      </span>`;
    }
    if (rec.pilesCount) {
      badges += `<span class="activity-badge" style="background:rgba(16,185,129,0.1); color:#a7f3d0; border-color:rgba(16,185,129,0.2)">
        Piles Worked: ${rec.pilesCount}
      </span>`;
    }
    
    card.innerHTML = `
      <div class="record-header">
        <div>
          <span class="record-project">${rec.projectName}</span>
          <span class="record-plot">${rec.plotNumber}</span>
        </div>
        <span class="record-ot">${rec.otHours.toFixed(1)}h OT</span>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span class="record-date">${formatReadableDate(rec.startDate)}</span>
        <span class="record-time">${formatReadableTime(rec.startDate)} - ${formatReadableTime(rec.endDate)} (${rec.totalHours.toFixed(1)} hrs)</span>
      </div>
      ${badges ? `<div class="record-activity-badges">${badges}</div>` : ''}
      ${rec.comments ? `<div class="record-comments">${rec.comments}</div>` : ''}
      
      <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:8px;">
        <button class="btn btn-whatsapp" onclick="openWhatsAppModal('${rec.id}')" style="padding: 6px 12px; font-size: 11px;">
          <i data-lucide="message-square" style="width: 12px; height: 12px;"></i> Notify Contractor
        </button>
        <button class="btn btn-secondary" onclick="deleteRecord('${rec.id}')" style="padding: 6px 12px; font-size: 11px; color: var(--danger); border-color: rgba(239,68,68,0.2);">
          <i data-lucide="trash-2" style="width: 12px; height: 12px;"></i> Delete
        </button>
      </div>
    `;
    recordsList.appendChild(card);
  });
  
  lucide.createIcons();
}

function deleteRecord(recordId) {
  if (confirm("Are you sure you want to delete this overtime log?")) {
    let records = db.getRecords();
    records = records.filter(r => r.id !== recordId);
    db.setRecords(records);
    showToast("Record deleted");
    renderEngineerDashboard();
  }
}

// Render Engineer Earnings / Private Financials
function renderEngineerFinancials() {
  const users = db.getUsers();
  const me = users.find(u => u.username === currentSession.username);
  const myRate = me.hourlyRate || 0.00;
  
  document.getElementById("eng-hourly-rate-sub").textContent = `Hourly rate: $${myRate.toFixed(2)} / hr`;
  
  const records = db.getRecords().filter(r => r.username === currentSession.username);
  const financials = db.getFinancials();
  
  // Aggregate OT hours by month
  const monthlyOTMap = {};
  records.forEach(r => {
    const month = r.startDate.slice(0, 7); // 'YYYY-MM'
    monthlyOTMap[month] = (monthlyOTMap[month] || 0) + r.otHours;
  });
  
  // Sort months in descending order
  const months = Object.keys(monthlyOTMap).sort((a, b) => b.localeCompare(a));
  
  const tableBody = document.getElementById("eng-financials-table-body");
  tableBody.innerHTML = "";
  
  let totalPendingAmount = 0;
  
  if (months.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align: center; color: var(--text-muted); padding: 20px;">
          No records logged to compute earnings.
        </td>
      </tr>
    `;
    document.getElementById("eng-pending-amount").textContent = "$0.00";
    return;
  }
  
  months.forEach(month => {
    const hours = monthlyOTMap[month];
    const amount = hours * myRate;
    
    // Find current status or set default to pending
    let fStatus = financials.find(f => f.username === currentSession.username && f.month === month);
    if (!fStatus) {
      fStatus = { username: currentSession.username, month, status: "pending" };
      financials.push(fStatus);
      db.setFinancials(financials);
    }
    
    if (fStatus.status === "pending") {
      totalPendingAmount += amount;
    }
    
    const row = document.createElement("tr");
    
    // Readable month title e.g. "May 2026"
    const [year, m] = month.split("-");
    const dDate = new Date(year, parseInt(m) - 1, 1);
    const monthTitle = dDate.toLocaleDateString("en-US", { month: 'long', year: 'numeric' });
    
    row.innerHTML = `
      <td style="font-weight: 500;">${monthTitle}</td>
      <td>${hours.toFixed(1)} hrs</td>
      <td style="font-weight: 600;">$${amount.toFixed(2)}</td>
      <td>
        <select class="status-select" onchange="updatePaymentStatus('${month}', this.value)">
          <option value="pending" ${fStatus.status === 'pending' ? 'selected' : ''}>Pending</option>
          <option value="received" ${fStatus.status === 'received' ? 'selected' : ''}>Received</option>
        </select>
      </td>
    `;
    tableBody.appendChild(row);
  });
  
  document.getElementById("eng-pending-amount").textContent = `$${totalPendingAmount.toFixed(2)}`;
}

function updatePaymentStatus(month, newStatus) {
  const financials = db.getFinancials();
  const fIndex = financials.findIndex(f => f.username === currentSession.username && f.month === month);
  
  if (fIndex !== -1) {
    financials[fIndex].status = newStatus;
  } else {
    financials.push({ username: currentSession.username, month, status: newStatus });
  }
  
  db.setFinancials(financials);
  showToast(`Payment status updated for ${month}`);
  renderEngineerFinancials();
}

// ==========================================
// 6. WhatsApp Integration
// ==========================================

let activeWaRecordId = null;

function openWhatsAppModal(recordId) {
  activeWaRecordId = recordId;
  const record = db.getRecords().find(r => r.id === recordId);
  if (!record) return;
  
  // Find project to get contractors
  const projects = db.getProjects();
  const proj = projects.find(p => p.name === record.projectName);
  
  const contractorSelect = document.getElementById("wa-contractor-select");
  contractorSelect.innerHTML = "";
  
  if (!proj || !proj.contractors || proj.contractors.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "No contractor assigned (Contact Admin)";
    contractorSelect.appendChild(opt);
    document.getElementById("btn-send-whatsapp-confirm").disabled = true;
  } else {
    proj.contractors.forEach((c, idx) => {
      const opt = document.createElement("option");
      opt.value = c.phone;
      opt.textContent = `${c.name} (${c.phone})`;
      contractorSelect.appendChild(opt);
    });
    document.getElementById("btn-send-whatsapp-confirm").disabled = false;
  }
  
  // Compile Pre-filled Message template
  const dateStr = formatReadableDate(record.startDate);
  const startTime = formatReadableTime(record.startDate);
  const endTime = formatReadableTime(record.endDate);
  
  let holidayLabel = "";
  if (record.isStartHoliday || record.isPublicHoliday) holidayLabel += " (Start Holiday)";
  if (record.isEndHoliday) holidayLabel += " (End Holiday)";
  
  const activitiesStr = record.activities.join(", ") || "Engineering Supervision";
  let detailStr = "";
  if (record.slabLevel || record.slabPour) {
    detailStr += `\n*Slab Detail:* Level ${record.slabLevel || "-"}, Pour ${record.slabPour || "-"}`;
  }
  if (record.pilesCount) {
    detailStr += `\n*Piles Count:* ${record.pilesCount} worked`;
  }
  
  const message = `*OTify Overtime Alert* 🔔
*Engineer:* ${currentSession.name}
*Project:* ${record.projectName} (Plot #${record.plotNumber})
*Date:* ${dateStr}${holidayLabel}
*Time:* ${startTime} - ${endTime} (${record.otHours.toFixed(1)} hrs Overtime)
*Activities:* ${activitiesStr}${detailStr}
*Comments:* ${record.comments || "Completed successfully."}`;
  
  document.getElementById("wa-msg-preview").textContent = message;
  
  // Show Modal
  document.getElementById("modal-whatsapp").classList.add("active");
  lucide.createIcons();
}

document.getElementById("btn-send-whatsapp-confirm").addEventListener("click", function() {
  const phone = document.getElementById("wa-contractor-select").value;
  const message = document.getElementById("wa-msg-preview").textContent;
  
  if (!phone) {
    showToast("Please choose a valid contractor phone", "error");
    return;
  }
  
  // Format API URL
  const cleanPhone = phone.replace(/\+/g, '').replace(/\s/g, '');
  const url = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;
  
  // Open URL in new window/tab
  window.open(url, "_blank");
  
  // Hide Modal
  document.getElementById("modal-whatsapp").classList.remove("active");
  showToast("Redirected to WhatsApp");
});

// ==========================================
// 7. Admin View Logics
// ==========================================

// Set up Admin Dashboard Filter Month and render stats
function renderAdminDashboard() {
  const filterMonthInput = document.getElementById("admin-filter-month");
  
  // Default to current month if empty
  if (!filterMonthInput.value) {
    const now = new Date();
    filterMonthInput.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }
  
  const activeMonth = filterMonthInput.value; // 'YYYY-MM'
  const records = db.getRecords();
  const users = db.getUsers();
  
  // Filter records by month
  const monthRecords = records.filter(r => r.startDate.slice(0, 7) === activeMonth);
  
  let totalHours = 0;
  let totalOtHours = 0;
  
  monthRecords.forEach(r => {
    totalHours += r.totalHours;
    totalOtHours += r.otHours;
  });
  
  document.getElementById("admin-total-hours").textContent = `${totalHours.toFixed(1)} hrs`;
  document.getElementById("admin-total-ot-hours").textContent = `${totalOtHours.toFixed(1)} hrs`;
  
  const recordsList = document.getElementById("admin-records-list");
  recordsList.innerHTML = "";
  
  if (monthRecords.length === 0) {
    recordsList.innerHTML = `
      <div class="empty-state">
        <i data-lucide="clipboard-list"></i>
        <p>No overtime records logged for this month.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  monthRecords.forEach(rec => {
    const card = document.createElement("div");
    card.className = "record-card";
    
    // Get engineer's real name
    const engUser = users.find(u => u.username === rec.username);
    const engName = engUser ? engUser.name : rec.username;
    
    let badges = rec.activities.map(a => `<span class="activity-badge">${a}</span>`).join("");
    if (rec.isStartHoliday || rec.isPublicHoliday) {
      badges += `<span class="activity-badge" style="background:rgba(239,68,68,0.1); color:#fca5a5; border-color:rgba(239,68,68,0.2)">
        Start Holiday 🏛️
      </span>`;
    }
    if (rec.isEndHoliday) {
      badges += `<span class="activity-badge" style="background:rgba(239,68,68,0.1); color:#fca5a5; border-color:rgba(239,68,68,0.2)">
        End Holiday 🏛️
      </span>`;
    }
    if (rec.slabLevel || rec.slabPour) {
      badges += `<span class="activity-badge" style="background:rgba(168,85,247,0.1); color:#d8b4fe; border-color:rgba(168,85,247,0.2)">
        Slab: ${rec.slabLevel || '-'} / ${rec.slabPour || '-'}
      </span>`;
    }
    if (rec.pilesCount) {
      badges += `<span class="activity-badge" style="background:rgba(16,185,129,0.1); color:#a7f3d0; border-color:rgba(16,185,129,0.2)">
        Piles: ${rec.pilesCount}
      </span>`;
    }
    
    card.innerHTML = `
      <div class="record-header">
        <div>
          <span class="record-project" style="color: var(--primary); font-size:13px; font-weight:700;">${engName}</span>
          <div style="font-weight: 600; margin-top:2px;">
            <span>${rec.projectName}</span>
            <span class="record-plot">${rec.plotNumber}</span>
          </div>
        </div>
        <span class="record-ot">${rec.otHours.toFixed(1)}h OT</span>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span class="record-date">${formatReadableDate(rec.startDate)}</span>
        <span class="record-time">${formatReadableTime(rec.startDate)} - ${formatReadableTime(rec.endDate)} (${rec.totalHours.toFixed(1)}h total)</span>
      </div>
      ${badges ? `<div class="record-activity-badges">${badges}</div>` : ''}
      ${rec.comments ? `<div class="record-comments">${rec.comments}</div>` : ''}
      
      <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:8px;">
        <button class="btn btn-secondary" onclick="deleteRecordAdmin('${rec.id}')" style="padding: 4px 8px; font-size: 11px; color: var(--danger); border-color: rgba(239,68,68,0.2);">
          <i data-lucide="trash-2" style="width: 10px; height: 10px;"></i> Remove Record
        </button>
      </div>
    `;
    recordsList.appendChild(card);
  });
  
  lucide.createIcons();
}

document.getElementById("admin-filter-month").addEventListener("change", renderAdminDashboard);

function deleteRecordAdmin(recordId) {
  if (confirm("Are you sure you want to delete this record from the system?")) {
    let records = db.getRecords();
    records = records.filter(r => r.id !== recordId);
    db.setRecords(records);
    showToast("Record removed");
    renderAdminDashboard();
  }
}

// Render Project List
function renderAdminProjects() {
  const pList = document.getElementById("admin-projects-list");
  pList.innerHTML = "";
  
  const projects = db.getProjects();
  
  if (projects.length === 0) {
    pList.innerHTML = `
      <div class="empty-state">
        <i data-lucide="folder-open"></i>
        <p>No projects registered. Click "Add Project" to add one.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  projects.forEach(proj => {
    const div = document.createElement("div");
    div.className = "list-item";
    
    // Format contractors text
    let contractorHtml = "";
    if (proj.contractors && proj.contractors.length > 0) {
      contractorHtml = proj.contractors.map(c => `
        <div style="font-size: 11px; margin-top: 4px; display:flex; align-items:center; gap:6px;">
          <span style="color:var(--text-secondary); font-weight:600;">${c.name}</span>
          <span style="color:var(--text-muted); font-family:monospace;">(${c.phone})</span>
        </div>
      `).join("");
    } else {
      contractorHtml = `<div style="color: var(--danger); font-size: 11px;">No contractor assigned</div>`;
    }
    
    div.innerHTML = `
      <div style="flex: 1;">
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="list-item-title">${proj.name}</span>
          <span class="record-plot">${proj.plotNumber}</span>
        </div>
        <div style="margin-top: 6px; border-top: 1px dashed rgba(255,255,255,0.05); padding-top: 6px;">
          <div style="font-size:10px; text-transform:uppercase; font-weight:600; color:var(--text-muted);">Contractors:</div>
          ${contractorHtml}
        </div>
      </div>
      <div>
        <button class="btn btn-secondary btn-icon" onclick="deleteProject('${proj.id}')" style="color:var(--danger); border-color:rgba(239,68,68,0.2);">
          <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
        </button>
      </div>
    `;
    pList.appendChild(div);
  });
  
  lucide.createIcons();
}

function deleteProject(projId) {
  if (confirm("Are you sure you want to delete this project? Overtime records linked to it will not be deleted, but the project will be removed from future selection options.")) {
    let projects = db.getProjects();
    projects = projects.filter(p => p.id !== projId);
    db.setProjects(projects);
    showToast("Project deleted");
    renderAdminProjects();
  }
}

// Render Engineer list and hourly rates controls
function renderAdminEngineers() {
  const eList = document.getElementById("admin-engineers-list");
  eList.innerHTML = "";
  
  const users = db.getUsers().filter(u => u.role === "engineer");
  
  if (users.length === 0) {
    eList.innerHTML = `
      <div class="empty-state">
        <i data-lucide="users"></i>
        <p>No staff engineers added yet.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  users.forEach(user => {
    const div = document.createElement("div");
    div.className = "list-item";
    
    div.innerHTML = `
      <div style="flex: 1;">
        <span class="list-item-title">${user.name}</span>
        <div class="list-item-sub">Username: <code>${user.username}</code></div>
      </div>
      <div style="display: flex; align-items: center; gap: 10px;">
        <div style="display: flex; align-items: center; gap: 6px;">
          <label style="margin: 0; font-size:10px;">Rate:</label>
          <input type="number" value="${user.hourlyRate}" min="0" step="0.5" 
                 style="width: 70px; padding: 6px 8px; font-size: 13px;"
                 onchange="updateEngineerRate('${user.username}', this.value)">
        </div>
        <button class="btn btn-secondary btn-icon" onclick="deleteEngineer('${user.username}')" style="color:var(--danger); border-color:rgba(239,68,68,0.2);">
          <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
        </button>
      </div>
    `;
    eList.appendChild(div);
  });
  
  lucide.createIcons();
}

function updateEngineerRate(username, newRate) {
  const users = db.getUsers();
  const uIdx = users.findIndex(u => u.username === username);
  if (uIdx !== -1) {
    users[uIdx].hourlyRate = parseFloat(newRate) || 0.00;
    db.setUsers(users);
    showToast(`Hourly rate updated for ${users[uIdx].name}`);
  }
}

function deleteEngineer(username) {
  if (confirm("Are you sure you want to remove this engineer from the system?")) {
    let users = db.getUsers();
    users = users.filter(u => u.username !== username);
    db.setUsers(users);
    showToast("Engineer deleted");
    renderAdminEngineers();
  }
}

// ==========================================
// 8. Excel Export via SheetJS
// ==========================================

document.getElementById("btn-export-excel").addEventListener("click", function() {
  const filterMonthVal = document.getElementById("admin-filter-month").value;
  if (!filterMonthVal) return;
  
  const records = db.getRecords();
  const users = db.getUsers();
  
  // Filter for month records
  const monthRecords = records.filter(r => r.startDate.slice(0, 7) === filterMonthVal);
  
  if (monthRecords.length === 0) {
    showToast("No records available to export for this month", "error");
    return;
  }
  
  // Map records to rows for Excel
  const excelData = monthRecords.map(r => {
    const engUser = users.find(u => u.username === r.username);
    const engName = engUser ? engUser.name : r.username;
    
    return {
      "Engineer Name": engName,
      "Project Name": r.projectName,
      "Plot Number": r.plotNumber,
      "Date": r.startDate.slice(0, 10),
      "Start Time": formatReadableTime(r.startDate),
      "End Time": formatReadableTime(r.endDate),
      "Start Day Holiday": (r.isStartHoliday || r.isPublicHoliday) ? "Yes" : "No",
      "End Day Holiday": r.isEndHoliday ? "Yes" : "No",
      "Total Shift Hours": r.totalHours,
      "Overtime Hours": r.otHours,
      "Activities": r.activities.join(", "),
      "Slab Level": r.slabLevel || "-",
      "Slab Pour": r.slabPour || "-",
      "Piles Count": r.pilesCount || "-",
      "Comments": r.comments || ""
    };
  });
  
  // Create XLSX workbook and sheet
  const worksheet = XLSX.utils.json_to_sheet(excelData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Overtime Logs");
  
  // Write and download file
  const filename = `OTify_Overtime_Logs_${filterMonthVal}.xlsx`;
  XLSX.writeFile(workbook, filename);
  showToast(`Excel downloaded: ${filename}`);
});

// ==========================================
// 9. Modals Open/Close Handlers
// ==========================================

document.querySelectorAll(".modal-close").forEach(btn => {
  btn.addEventListener("click", function() {
    document.querySelectorAll(".modal-overlay").forEach(m => m.classList.remove("active"));
  });
});

// Add Project Modal trigger & submission
document.getElementById("btn-add-project").addEventListener("click", function() {
  document.getElementById("modal-add-project").classList.add("active");
});

document.getElementById("project-form").addEventListener("submit", function(e) {
  e.preventDefault();
  
  const name = document.getElementById("proj-name").value.trim();
  const plotNumber = document.getElementById("proj-plot").value.trim();
  
  const contractors = [];
  const c1Name = document.getElementById("contractor-1-name").value.trim();
  const c1Phone = document.getElementById("contractor-1-phone").value.trim();
  
  if (c1Name && c1Phone) {
    contractors.push({ name: c1Name, phone: c1Phone });
  }
  
  const c2Name = document.getElementById("contractor-2-name").value.trim();
  const c2Phone = document.getElementById("contractor-2-phone").value.trim();
  
  if (c2Name && c2Phone) {
    contractors.push({ name: c2Name, phone: c2Phone });
  }
  
  const projects = db.getProjects();
  
  const newProj = {
    id: "p_" + Date.now(),
    name,
    plotNumber,
    contractors
  };
  
  projects.push(newProj);
  db.setProjects(projects);
  
  document.getElementById("modal-add-project").classList.remove("active");
  document.getElementById("project-form").reset();
  showToast(`Project ${name} created`);
  renderAdminProjects();
});

// Add Engineer Modal trigger & submission
document.getElementById("btn-add-engineer").addEventListener("click", function() {
  document.getElementById("modal-add-engineer").classList.add("active");
});

document.getElementById("engineer-form").addEventListener("submit", function(e) {
  e.preventDefault();
  
  const name = document.getElementById("eng-name").value.trim();
  const username = document.getElementById("eng-username").value.trim().toLowerCase();
  const password = document.getElementById("eng-password").value;
  const hourlyRate = parseFloat(document.getElementById("eng-rate").value) || 0.00;
  
  const users = db.getUsers();
  
  // Validation: unique username
  if (users.some(u => u.username === username)) {
    showToast("Username already exists", "error");
    return;
  }
  
  const newEng = {
    username,
    password,
    name,
    role: "engineer",
    hourlyRate
  };
  
  users.push(newEng);
  db.setUsers(users);
  
  document.getElementById("modal-add-engineer").classList.remove("active");
  document.getElementById("engineer-form").reset();
  showToast(`Engineer ${name} added successfully`);
  renderAdminEngineers();
});

// Close modal clicking outside
window.addEventListener("click", function(e) {
  document.querySelectorAll(".modal-overlay").forEach(m => {
    if (e.target === m) {
      m.classList.remove("active");
    }
  });
});

// ==========================================
// 10. Start Application
// ==========================================
updateAppLayout();
