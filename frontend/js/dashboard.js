// dashboard.js
// Main logic for the SkillMirror Student Dashboard.
// Depends on: api.js (loaded first) and dashboard-data.js (loaded second).

// ============================================================
// SECTION 1 — CONSTANTS AND STATE
// ============================================================

// Track which section is currently visible.
let currentSection = "overview";

// Store the checkbox states for the study plan (not persisted).
// Key: "week-{w}-task-{t}", Value: true/false
const studyPlanChecks = {};

// ============================================================
// SECTION 2 — ROUTE GUARD
// Redirect to auth.html if no token; handle 401 vs other errors.
// ============================================================

/** Check authentication, load profile, then render the dashboard. */
async function initDashboard() {
  const token = getToken();

  // No token at all — redirect immediately.
  if (!token) {
    window.location.href = "auth.html";
    return;
  }

  // Show loading state in the profile card.
  setProfileLoading(true);

  try {
    const user = await apiGet("/api/auth/me");

    // Save name for any other part of the UI.
    localStorage.setItem("skillmirror_name", user.name || "Student");

    // After /api/auth/me succeeds, check profile status.
    try {
      const statusRes = await apiGet("/api/profile/status");
      if (statusRes && statusRes.profile_completed === false) {
        window.location.href = "profile-setup.html";
        return;
      }
    } catch (statusErr) {
      if (statusErr.status === 401) {
        clearToken();
        localStorage.removeItem("skillmirror_name");
        window.location.href = "auth.html";
        return;
      }
      // For any other error, keep the dashboard usable and show a friendly message.
      renderProfileError();
    }

    // Load full profile details.
    try {
      const profileRes = await apiGet("/api/profile");
      renderProfile(user, profileRes ? profileRes.profile : null);
    } catch (profErr) {
      if (profErr.status === 401) {
        clearToken();
        localStorage.removeItem("skillmirror_name");
        window.location.href = "auth.html";
        return;
      }
      renderProfileError();
    }

  } catch (err) {
    if (err.status === 401) {
      // Invalid or expired token — clear it and redirect to login.
      clearToken();
      localStorage.removeItem("skillmirror_name");
      window.location.href = "auth.html";
      return;
    }

    // Any other error (server down, network issue, etc.) —
    // keep the token and show a friendly message.
    renderProfileError();
  }

  // Render all sample-data sections regardless of profile load status.
  renderOverviewStats();
  renderTodayFocus();
  renderCareerCards();
  renderStudyPlan();
  renderExternalLinks();
  renderStudyMaterials();
  renderJobs();
  renderProgress();
  renderSkillGap();

  // Show the default Overview section.
  showSection("overview");
}

// ============================================================
// SECTION 3 — PROFILE RENDERING
// ============================================================

/** Show or hide the profile loading spinner. */
function setProfileLoading(isLoading) {
  const loadEl = document.getElementById("profile-loading");
  const dataEl  = document.getElementById("profile-data");
  if (loadEl) loadEl.classList.toggle("hidden", !isLoading);
  if (dataEl)  dataEl.classList.toggle("hidden",  isLoading);
}

/** Fill the profile card with real data from the server. */
function renderProfile(user, profile) {
  setProfileLoading(false);

  // User account details
  document.getElementById("profile-name").textContent      = user.name       || "—";
  document.getElementById("profile-email").textContent     = user.email      || "—";
  document.getElementById("profile-dept").textContent      = user.department || "—";
  document.getElementById("profile-semester").textContent  = user.semester   ? "Semester " + user.semester : "—";

  // Welcome heading and topbar name
  const welcomeEl = document.getElementById("welcome-name");
  if (welcomeEl) welcomeEl.textContent = user.name || "Student";
  const topbarName = document.getElementById("topbar-student-name");
  if (topbarName) topbarName.textContent = user.name || "Student";

  // Academic and study planning details from profile
  const cgpaEl = document.getElementById("profile-cgpa");
  if (cgpaEl) {
    cgpaEl.textContent = (profile && profile.cgpa !== null && profile.cgpa !== undefined) ? String(profile.cgpa) : "—";
  }

  const domainEl = document.getElementById("profile-domain");
  if (domainEl) {
    domainEl.textContent = (profile && profile.preferred_domain && profile.preferred_domain.name)
      ? profile.preferred_domain.name
      : "—";
  }

  const careerEl = document.getElementById("profile-career");
  if (careerEl) {
    careerEl.textContent = (profile && profile.target_career && profile.target_career.title)
      ? profile.target_career.title
      : "Not sure yet";
  }

  const studyEl = document.getElementById("profile-study-time");
  if (studyEl) {
    let scheduleText = "—";
    if (profile && profile.study_hours_per_week) {
      scheduleText = profile.study_hours_per_week + " hrs/week";
      if (profile.target_month) {
        scheduleText += " (Target: " + profile.target_month + ")";
      }
    }
    studyEl.textContent = scheduleText;
  }

  // Interests as small chips (built using textContent)
  const interestsContainer = document.getElementById("profile-interests");
  if (interestsContainer) {
    interestsContainer.innerHTML = "";
    if (profile && profile.interests && profile.interests.length > 0) {
      profile.interests.forEach(function (interest) {
        const chip = document.createElement("span");
        chip.className = "px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold border border-blue-100";
        chip.textContent = interest.name;
        interestsContainer.appendChild(chip);
      });
    } else {
      const noneSpan = document.createElement("span");
      noneSpan.className = "text-xs text-gray-400 italic";
      noneSpan.textContent = "None selected";
      interestsContainer.appendChild(noneSpan);
    }
  }

  // Skills with levels as small chips (built using textContent)
  const skillsContainer = document.getElementById("profile-skills");
  if (skillsContainer) {
    skillsContainer.innerHTML = "";
    if (profile && profile.skills && profile.skills.length > 0) {
      profile.skills.forEach(function (skill) {
        const chip = document.createElement("span");
        chip.className = "px-2.5 py-1 bg-teal-50 text-teal-800 rounded-full text-xs font-medium border border-teal-100";
        chip.textContent = skill.name + " (" + skill.level + ")";
        skillsContainer.appendChild(chip);
      });
    } else {
      const noneSpan = document.createElement("span");
      noneSpan.className = "text-xs text-gray-400 italic";
      noneSpan.textContent = "None selected";
      skillsContainer.appendChild(noneSpan);
    }
  }

  // Links as a list (LinkedIn, GitHub, projects, other)
  const linksContainer = document.getElementById("profile-links");
  if (linksContainer) {
    linksContainer.innerHTML = "";
    const allLinks = [];
    if (profile) {
      if (profile.linkedin_url) {
        allLinks.push({ url: profile.linkedin_url, label: "LinkedIn" });
      }
      if (profile.github_url) {
        allLinks.push({ url: profile.github_url, label: "GitHub" });
      }
      if (Array.isArray(profile.project_links)) {
        profile.project_links.forEach(function (l) {
          if (l && l.url) allLinks.push({ url: l.url, label: l.label });
        });
      }
      if (Array.isArray(profile.other_links)) {
        profile.other_links.forEach(function (l) {
          if (l && l.url) allLinks.push({ url: l.url, label: l.label });
        });
      }
    }

    if (allLinks.length > 0) {
      allLinks.forEach(function (linkItem) {
        const a = document.createElement("a");
        a.href = linkItem.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = linkItem.label || linkItem.url;
        a.className = "inline-flex items-center gap-1 px-2.5 py-1 bg-gray-50 text-brand-700 hover:text-teal-600 hover:bg-gray-100 border border-gray-200 rounded-lg text-xs font-medium transition underline break-all";
        linksContainer.appendChild(a);
      });
    } else {
      const noneSpan = document.createElement("span");
      noneSpan.className = "text-xs text-gray-400 italic";
      noneSpan.textContent = "None provided";
      linksContainer.appendChild(noneSpan);
    }
  }

  // Show action buttons
  const actionsEl = document.getElementById("profile-actions");
  if (actionsEl) actionsEl.classList.remove("hidden");
}

/** Show a friendly error inside the profile card. */
function renderProfileError() {
  setProfileLoading(false);
  const errEl = document.getElementById("profile-error");
  if (errEl) errEl.classList.remove("hidden");

  // Still set the topbar name from localStorage if available.
  const savedName = localStorage.getItem("skillmirror_name");
  const topbarName = document.getElementById("topbar-student-name");
  if (topbarName && savedName) topbarName.textContent = savedName;

  const welcomeEl = document.getElementById("welcome-name");
  if (welcomeEl && savedName) welcomeEl.textContent = savedName;
}

// ============================================================
// SECTION 4 — OVERVIEW SECTION
// ============================================================

/** Render the four summary stat cards. */
function renderOverviewStats() {
  document.getElementById("stat-readiness").textContent    = overviewSummary.careerReadiness + "%";
  document.getElementById("stat-skills").textContent       = overviewSummary.skillsTracked;
  document.getElementById("stat-courses").textContent      = overviewSummary.coursesInProgress;
  document.getElementById("stat-plan").textContent         = overviewSummary.studyPlanCompletion + "%";
}

/** Render the "Today's Focus" task list. */
function renderTodayFocus() {
  const list = document.getElementById("today-focus-list");
  if (!list) return;

  list.innerHTML = "";
  todayFocus.forEach(function (task) {
    const li = document.createElement("li");
    li.className = "flex items-start gap-2 text-sm text-gray-700";
    li.innerHTML =
      '<span class="mt-1 w-2 h-2 rounded-full bg-teal-500 shrink-0"></span>' +
      '<span>' + escapeHtml(task) + '</span>';
    list.appendChild(li);
  });
}

// ============================================================
// SECTION 5 — CAREER RECOMMENDATIONS
// ============================================================

/** Render the career recommendation cards from sample data. */
function renderCareerCards() {
  const container = document.getElementById("career-cards");
  if (!container) return;

  container.innerHTML = "";
  careerSamples.forEach(function (career) {
    // Colour the match badge based on percentage.
    const badgeColor = career.match >= 70
      ? "bg-green-100 text-green-700"
      : career.match >= 50
        ? "bg-yellow-100 text-yellow-700"
        : "bg-red-100 text-red-700";

    const skillTags = career.skills.map(function (s) {
      return '<span class="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">' + escapeHtml(s) + '</span>';
    }).join("");

    const card = document.createElement("div");
    card.className = "bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow";
    card.innerHTML =
      '<div class="flex justify-between items-start mb-2">' +
        '<h3 class="font-bold text-gray-800 text-base">' + escapeHtml(career.title) + '</h3>' +
        '<span class="px-2 py-1 rounded-full text-xs font-bold ' + badgeColor + '">' + career.match + '% match</span>' +
      '</div>' +
      '<p class="text-sm text-gray-500 mb-3">' + escapeHtml(career.reason) + '</p>' +
      '<div class="flex flex-wrap gap-1">' + skillTags + '</div>';
    container.appendChild(card);
  });
}

// ============================================================
// SECTION 6 — STUDY PLAN
// ============================================================

/** Render the four-week study plan with checkboxes and a progress bar. */
function renderStudyPlan() {
  const container = document.getElementById("study-plan-container");
  if (!container) return;

  container.innerHTML = "";
  studyPlanSample.forEach(function (weekData) {
    const weekBlock = document.createElement("div");
    weekBlock.className = "bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-4";

    // Build the task checkboxes HTML.
    const tasksHtml = weekData.tasks.map(function (task, taskIdx) {
      const checkId = "week-" + weekData.week + "-task-" + taskIdx;
      return (
        '<li class="flex items-start gap-3 py-1">' +
          '<input type="checkbox" id="' + checkId + '" ' +
            'class="mt-0.5 w-4 h-4 accent-blue-600 cursor-pointer shrink-0" ' +
            'onchange="onPlanCheck(this)">' +
          '<label for="' + checkId + '" class="text-sm text-gray-700 cursor-pointer select-none">' + escapeHtml(task) + '</label>' +
        '</li>'
      );
    }).join("");

    weekBlock.innerHTML =
      '<h3 class="font-semibold text-gray-800 mb-3">' + escapeHtml(weekData.label) + '</h3>' +
      '<ul class="space-y-1 mb-4">' + tasksHtml + '</ul>' +
      '<div class="flex items-center gap-3">' +
        '<div class="flex-1 bg-gray-100 rounded-full h-2">' +
          '<div id="week-bar-' + weekData.week + '" class="bg-teal-500 h-2 rounded-full transition-all" style="width:0%"></div>' +
        '</div>' +
        '<span id="week-label-' + weekData.week + '" class="text-xs text-gray-500 w-8 text-right">0%</span>' +
      '</div>';

    container.appendChild(weekBlock);
  });
}

/** Update the completion bar when a study plan checkbox is ticked. */
function onPlanCheck(checkbox) {
  // Parse the week number from the checkbox id (format: week-{w}-task-{t}).
  const parts   = checkbox.id.split("-");
  const weekNum  = parseInt(parts[1], 10);

  // Store the tick state.
  studyPlanChecks[checkbox.id] = checkbox.checked;

  // Count how many tasks in this week are ticked.
  const weekData  = studyPlanSample.find(function (w) { return w.week === weekNum; });
  const total     = weekData ? weekData.tasks.length : 0;
  let done        = 0;
  for (let t = 0; t < total; t++) {
    const key = "week-" + weekNum + "-task-" + t;
    if (studyPlanChecks[key]) done++;
  }

  const pct      = total > 0 ? Math.round((done / total) * 100) : 0;
  const barEl    = document.getElementById("week-bar-" + weekNum);
  const labelEl  = document.getElementById("week-label-" + weekNum);
  if (barEl)   barEl.style.width = pct + "%";
  if (labelEl) labelEl.textContent = pct + "%";
}

// ============================================================
// SECTION 7 — COURSES (two tabs: External Links & Study Materials)
// ============================================================

/** Render the external learning website grid. */
function renderExternalLinks() {
  const container = document.getElementById("external-links-grid");
  if (!container) return;

  container.innerHTML = "";

  // Category label colours.
  const catColors = {
    "Programming": "bg-blue-100 text-blue-700",
    "Web":         "bg-purple-100 text-purple-700",
    "Data":        "bg-orange-100 text-orange-700",
    "Mathematics": "bg-green-100 text-green-700",
    "General":     "bg-gray-100 text-gray-700",
  };

  externalLinks.forEach(function (link) {
    const colorClass = catColors[link.category] || "bg-gray-100 text-gray-700";
    const card = document.createElement("div");
    card.className = "bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex flex-col gap-3 hover:shadow-md transition-shadow";
    card.innerHTML =
      '<div class="flex justify-between items-start">' +
        '<h3 class="font-bold text-gray-800">' + escapeHtml(link.name) + '</h3>' +
        '<span class="px-2 py-0.5 rounded-full text-xs font-semibold ' + colorClass + '">' + escapeHtml(link.category) + '</span>' +
      '</div>' +
      '<p class="text-sm text-gray-500 flex-1">' + escapeHtml(link.description) + '</p>' +
      '<a href="' + link.url + '" target="_blank" rel="noopener noreferrer" ' +
        'class="inline-block text-center bg-gradient-to-r from-blue-700 to-teal-500 text-white text-sm font-semibold ' +
        'px-4 py-2 rounded-lg hover:opacity-90 transition">' +
        'Open' +
      '</a>';
    container.appendChild(card);
  });
}

/** Render the study materials list (filtered by subject). */
function renderStudyMaterials(filterSubject) {
  const container = document.getElementById("study-materials-list");
  if (!container) return;

  // Filter by subject if provided and not "All".
  const filtered = (!filterSubject || filterSubject === "All")
    ? studyMaterials
    : studyMaterials.filter(function (m) { return m.subject === filterSubject; });

  if (filtered.length === 0) {
    container.innerHTML =
      '<p class="text-gray-400 text-sm text-center py-8">No materials found for this subject.</p>';
    return;
  }

  // Type badge colours.
  const typeColors = {
    "Notes":              "bg-blue-100 text-blue-700",
    "Slides":             "bg-green-100 text-green-700",
    "Practice Questions": "bg-yellow-100 text-yellow-700",
  };

  container.innerHTML = "";
  filtered.forEach(function (mat) {
    const colorClass = typeColors[mat.type] || "bg-gray-100 text-gray-700";
    const item = document.createElement("div");
    item.className = "bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3";
    item.innerHTML =
      '<div class="flex-1">' +
        '<p class="font-semibold text-gray-800 text-sm">' + escapeHtml(mat.title) + '</p>' +
        '<div class="flex flex-wrap gap-2 mt-1">' +
          '<span class="text-xs text-gray-500">' + escapeHtml(mat.subject) + '</span>' +
          '<span class="px-2 py-0.5 rounded-full text-xs font-semibold ' + colorClass + '">' + escapeHtml(mat.type) + '</span>' +
        '</div>' +
      '</div>' +
      '<button disabled ' +
        'class="text-xs font-semibold px-4 py-2 rounded-lg bg-gray-100 text-gray-400 cursor-not-allowed" ' +
        'title="Available after database connection">' +
        'Available after database connection' +
      '</button>';
    container.appendChild(item);
  });
}

/** Handle the subject filter dropdown change. */
function onMaterialFilterChange(selectEl) {
  renderStudyMaterials(selectEl.value);
}

// ============================================================
// SECTION 8 — JOBS
// ============================================================

/** Render job cards, optionally filtered. */
function renderJobs(typeFilter, locationFilter) {
  const container = document.getElementById("jobs-list");
  if (!container) return;

  // Apply filters.
  let filtered = jobSamples;
  if (typeFilter && typeFilter !== "All") {
    filtered = filtered.filter(function (j) { return j.jobType === typeFilter; });
  }
  if (locationFilter && locationFilter !== "All") {
    filtered = filtered.filter(function (j) { return j.locationType === locationFilter; });
  }

  if (filtered.length === 0) {
    container.innerHTML =
      '<p class="text-gray-400 text-sm text-center py-10">No listings match the selected filters.</p>';
    return;
  }

  // Location and type badge colours.
  const locColors = {
    "Remote":  "bg-green-100 text-green-700",
    "Hybrid":  "bg-yellow-100 text-yellow-700",
    "On-site": "bg-blue-100 text-blue-700",
  };
  const typeColors = {
    "Internship": "bg-purple-100 text-purple-700",
    "Full-time":  "bg-teal-100 text-teal-700",
  };

  container.innerHTML = "";
  filtered.forEach(function (job) {
    const locColor  = locColors[job.locationType]  || "bg-gray-100 text-gray-700";
    const typeColor = typeColors[job.jobType]       || "bg-gray-100 text-gray-700";

    const skillTags = job.skills.map(function (s) {
      return '<span class="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">' + escapeHtml(s) + '</span>';
    }).join("");

    const matchColor = job.matchPercent >= 70
      ? "text-green-600"
      : job.matchPercent >= 50
        ? "text-yellow-600"
        : "text-red-500";

    const card = document.createElement("div");
    card.className = "bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow";
    card.innerHTML =
      '<div class="flex flex-wrap justify-between items-start gap-2 mb-2">' +
        '<h3 class="font-bold text-gray-800">' + escapeHtml(job.title) + '</h3>' +
        '<div class="flex gap-1 flex-wrap">' +
          '<span class="px-2 py-0.5 rounded-full text-xs font-semibold ' + typeColor + '">' + escapeHtml(job.jobType) + '</span>' +
          '<span class="px-2 py-0.5 rounded-full text-xs font-semibold ' + locColor + '">' + escapeHtml(job.locationType) + '</span>' +
        '</div>' +
      '</div>' +
      '<p class="text-sm text-gray-500 mb-3">' + escapeHtml(job.company) + '</p>' +
      '<div class="flex flex-wrap gap-1 mb-3">' + skillTags + '</div>' +
      '<p class="text-sm font-semibold ' + matchColor + '">Skill match: ' + job.matchPercent + '%</p>';
    container.appendChild(card);
  });
}

/** Read both filter values and re-render the jobs list. */
function applyJobFilters() {
  const typeVal = document.getElementById("job-filter-type").value;
  const locVal  = document.getElementById("job-filter-location").value;
  renderJobs(typeVal, locVal);
}

// ============================================================
// SECTION 9 — PROGRESS TRACKING (two tabs)
// ============================================================

/** Render the overall progress ring and weekly bars. */
function renderProgress() {
  // Progress ring (SVG circle technique).
  const pct = progressSample.overallPercent;
  const ringEl = document.getElementById("progress-ring-fill");
  if (ringEl) {
    // Circle radius = 54, circumference = 2 * PI * 54 ≈ 339.3
    const circumference = 339.3;
    const offset = circumference - (pct / 100) * circumference;
    ringEl.style.strokeDasharray  = circumference + " " + circumference;
    ringEl.style.strokeDashoffset = offset;
  }
  const ringLabel = document.getElementById("progress-ring-label");
  if (ringLabel) ringLabel.textContent = pct + "%";

  // Weekly progress bars.
  const weeklyContainer = document.getElementById("weekly-progress-list");
  if (!weeklyContainer) return;

  weeklyContainer.innerHTML = "";
  progressSample.weekly.forEach(function (w) {
    const row = document.createElement("div");
    row.className = "mb-3";
    row.innerHTML =
      '<div class="flex justify-between text-sm text-gray-600 mb-1">' +
        '<span>' + escapeHtml(w.label) + '</span>' +
        '<span>' + w.percent + '%</span>' +
      '</div>' +
      '<div class="bg-gray-100 rounded-full h-2.5">' +
        '<div class="bg-gradient-to-r from-blue-600 to-teal-500 h-2.5 rounded-full transition-all" style="width:' + w.percent + '%"></div>' +
      '</div>';
    weeklyContainer.appendChild(row);
  });
}

/** Render the skill gap analysis for the selected career. */
function renderSkillGap(career) {
  // Default to the first career if none is specified.
  const target = career || Object.keys(skillGapSamples)[0];
  const skills = skillGapSamples[target];

  const container = document.getElementById("skill-gap-container");
  if (!container || !skills) return;

  // Count how many skills meet or exceed the required level.
  let metCount = 0;
  skills.forEach(function (s) {
    if (s.currentLevel >= s.requiredLevel) metCount++;
  });

  // Update the summary line.
  const summaryEl = document.getElementById("skill-gap-summary");
  if (summaryEl) {
    summaryEl.textContent =
      "You meet " + metCount + " of " + skills.length + " required skills for " + target + ".";
  }

  container.innerHTML = "";
  skills.forEach(function (s) {
    // Determine status label and colour.
    let statusLabel, statusClass;
    if (s.currentLevel === 0) {
      statusLabel = "Missing";
      statusClass = "text-red-600 bg-red-50 border-red-200";
    } else if (s.currentLevel >= s.requiredLevel) {
      statusLabel = "Strong";
      statusClass = "text-green-600 bg-green-50 border-green-200";
    } else {
      statusLabel = "Needs work";
      statusClass = "text-yellow-700 bg-yellow-50 border-yellow-200";
    }

    const currentPct  = Math.round((s.currentLevel  / 10) * 100);
    const requiredPct = Math.round((s.requiredLevel  / 10) * 100);

    const row = document.createElement("div");
    row.className = "bg-white rounded-xl border border-gray-100 shadow-sm p-4 mb-3";
    row.innerHTML =
      '<div class="flex justify-between items-center mb-2">' +
        '<span class="font-semibold text-gray-800 text-sm">' + escapeHtml(s.skill) + '</span>' +
        '<span class="text-xs font-bold px-2 py-0.5 rounded-full border ' + statusClass + '">' + statusLabel + '</span>' +
      '</div>' +
      '<div class="mb-1">' +
        '<div class="flex justify-between text-xs text-gray-500 mb-0.5">' +
          '<span>Your level (' + s.currentLevel + '/10)</span>' +
        '</div>' +
        '<div class="bg-gray-100 rounded-full h-2">' +
          '<div class="bg-teal-500 h-2 rounded-full" style="width:' + currentPct + '%"></div>' +
        '</div>' +
      '</div>' +
      '<div>' +
        '<div class="flex justify-between text-xs text-gray-500 mb-0.5">' +
          '<span>Required level (' + s.requiredLevel + '/10)</span>' +
        '</div>' +
        '<div class="bg-gray-100 rounded-full h-2">' +
          '<div class="bg-blue-400 h-2 rounded-full" style="width:' + requiredPct + '%"></div>' +
        '</div>' +
      '</div>';
    container.appendChild(row);
  });
}

/** Handle the skill gap career dropdown change. */
function onSkillGapCareerChange(selectEl) {
  renderSkillGap(selectEl.value);
}

// ============================================================
// SECTION 10 — SIDEBAR NAVIGATION
// ============================================================

/** Show one section and hide all others; highlight the active sidebar item. */
function showSection(sectionId) {
  currentSection = sectionId;

  // All section IDs in the dashboard.
  const allSections = [
    "overview", "career", "study-plan",
    "courses", "jobs", "progress", "ai-assistant"
  ];

  allSections.forEach(function (id) {
    const el = document.getElementById("section-" + id);
    if (el) el.classList.toggle("hidden", id !== sectionId);
  });

  // Highlight the active sidebar link.
  document.querySelectorAll(".sidebar-link").forEach(function (link) {
    const isActive = link.dataset.section === sectionId;
    link.classList.toggle("bg-white/20", isActive);
    link.classList.toggle("font-semibold", isActive);
  });

  // Close the mobile sidebar after navigation.
  closeMobileSidebar();
}

// ============================================================
// SECTION 11 — TABS (Courses and Progress)
// ============================================================

/** Switch between the two tabs in a tab group. */
function switchTab(tabGroupId, tabId) {
  // Hide all tab panels in this group.
  document.querySelectorAll('[data-tab-group="' + tabGroupId + '"]').forEach(function (panel) {
    panel.classList.add("hidden");
  });
  // Show the selected panel.
  const target = document.getElementById(tabId);
  if (target) target.classList.remove("hidden");

  // Update tab button styles.
  document.querySelectorAll('[data-tab-btn-group="' + tabGroupId + '"]').forEach(function (btn) {
    const isActive = btn.dataset.tabTarget === tabId;
    btn.classList.toggle("border-blue-600",  isActive);
    btn.classList.toggle("text-blue-700",    isActive);
    btn.classList.toggle("border-transparent", !isActive);
    btn.classList.toggle("text-gray-500",    !isActive);
  });
}

// ============================================================
// SECTION 12 — MOBILE SIDEBAR
// ============================================================

/** Open the mobile slide-in sidebar. */
function openMobileSidebar() {
  const sidebar  = document.getElementById("mobile-sidebar");
  const overlay  = document.getElementById("sidebar-overlay");
  if (sidebar)  sidebar.classList.remove("-translate-x-full");
  if (overlay)  overlay.classList.remove("hidden");
}

/** Close the mobile slide-in sidebar. */
function closeMobileSidebar() {
  const sidebar  = document.getElementById("mobile-sidebar");
  const overlay  = document.getElementById("sidebar-overlay");
  if (sidebar)  sidebar.classList.add("-translate-x-full");
  if (overlay)  overlay.classList.add("hidden");
}

// ============================================================
// SECTION 13 — LOGOUT
// ============================================================

/** Clear tokens and redirect to the login page. */
function handleLogout() {
  clearToken();
  localStorage.removeItem("skillmirror_name");
  window.location.href = "auth.html";
}

// ============================================================
// SECTION 14 — UTILITY
// ============================================================

/** Escape special HTML characters to prevent XSS. */
function escapeHtml(str) {
  if (typeof str !== "string") return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ============================================================
// SECTION 15 — BOOT
// ============================================================

// Run after the DOM is fully loaded.
document.addEventListener("DOMContentLoaded", function () {
  // Start the auth check and dashboard render.
  initDashboard();

  // Logout buttons (topbar and sidebar).
  document.querySelectorAll(".logout-btn").forEach(function (btn) {
    btn.addEventListener("click", handleLogout);
  });

  // Mobile menu open button.
  const menuBtn = document.getElementById("menu-btn");
  if (menuBtn) menuBtn.addEventListener("click", openMobileSidebar);

  // Sidebar overlay (click outside to close).
  const overlay = document.getElementById("sidebar-overlay");
  if (overlay) overlay.addEventListener("click", closeMobileSidebar);

  // Sidebar navigation links.
  document.querySelectorAll(".sidebar-link").forEach(function (link) {
    link.addEventListener("click", function (e) {
      e.preventDefault();
      showSection(link.dataset.section);
    });
  });

  // Job filter dropdowns.
  const jobTypeFilter = document.getElementById("job-filter-type");
  const jobLocFilter  = document.getElementById("job-filter-location");
  if (jobTypeFilter) jobTypeFilter.addEventListener("change", applyJobFilters);
  if (jobLocFilter)  jobLocFilter.addEventListener("change", applyJobFilters);

  // Study materials subject filter.
  const matFilter = document.getElementById("material-filter");
  if (matFilter) matFilter.addEventListener("change", function () {
    renderStudyMaterials(matFilter.value);
  });

  // Skill gap career dropdown.
  const gapSelect = document.getElementById("skill-gap-career");
  if (gapSelect) gapSelect.addEventListener("change", function () {
    renderSkillGap(gapSelect.value);
  });

  // Populate the skill-gap career dropdown options from sample data.
  if (gapSelect) {
    Object.keys(skillGapSamples).forEach(function (career) {
      const opt = document.createElement("option");
      opt.value       = career;
      opt.textContent = career;
      gapSelect.appendChild(opt);
    });
    // Trigger initial render with the first option.
    renderSkillGap(gapSelect.value);
  }

  // Courses tab group — default to first tab.
  switchTab("courses", "tab-external-links");

  // Progress tab group — default to first tab.
  switchTab("progress", "tab-overall-progress");

  // Delete profile button listener
  const deleteBtn = document.getElementById("delete-profile-btn");
  if (deleteBtn) {
    deleteBtn.addEventListener("click", async function () {
      const confirmed = window.confirm("Delete your profile data? Your account will stay.");
      if (confirmed) {
        try {
          await apiDelete("/api/profile");
          window.location.href = "profile-setup.html";
        } catch (err) {
          alert(err.message || "Failed to delete profile data. Please try again.");
        }
      }
    });
  }
});
