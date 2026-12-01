// profile-setup.js
// Handles client-side interactivity, multi-step flow, validations,
// and API integration for "Tell us about yourself" (profile-setup.html).

// ── State variables ──────────────────────────────────────────────────────────
let profileOptions = null;
let existingProfileData = null;
let isEditMode = false;

// ── DOM element references ───────────────────────────────────────────────────
const pageLoading         = document.getElementById("page-loading");
const pageError           = document.getElementById("page-error");
const pageErrorText       = document.getElementById("page-error-text");
const formWrapper         = document.getElementById("form-wrapper");

// Header and Progress
const stepLabel           = document.getElementById("step-label");
const stepProgressText    = document.getElementById("step-progress-text");
const progressBarFill     = document.getElementById("progress-bar-fill");

// Account Info Box
const accountName         = document.getElementById("account-name");
const accountDept         = document.getElementById("account-dept");
const accountSem          = document.getElementById("account-sem");

// Form & Panels
const profileForm         = document.getElementById("profile-form");
const step1Panel          = document.getElementById("step-1-panel");
const step2Panel          = document.getElementById("step-2-panel");
const step1Message        = document.getElementById("step-1-message");
const step2Message        = document.getElementById("step-2-message");

// Step 1 Inputs
const inputCgpa           = document.getElementById("input-cgpa");
const selectDomain        = document.getElementById("select-preferred-domain");
const selectCareer        = document.getElementById("select-target-career");
const interestsGrid       = document.getElementById("interests-grid");
const interestsCounter    = document.getElementById("interests-counter");
const skillsContainer     = document.getElementById("skills-categories-container");
const skillsCounter       = document.getElementById("skills-counter");
const btnNextStep         = document.getElementById("btn-next-step");

// Step 2 Inputs
const inputStudyHours     = document.getElementById("input-study-hours");
const inputTargetMonth    = document.getElementById("input-target-month");
const inputLinkedin       = document.getElementById("input-linkedin");
const inputGithub         = document.getElementById("input-github");
const consentCheckbox     = document.getElementById("consent-checkbox");
const btnBackStep         = document.getElementById("btn-back-step");
const btnSubmitProfile    = document.getElementById("btn-submit-profile");


// ── Helper: Message Display ──────────────────────────────────────────────────

/**
 * Display a message inside a message container.
 * type: "error" | "success" | ""
 */
function setMessage(el, text, type) {
    if (!el) return;
    el.textContent = text;
    el.className = "message-box";

    if (type === "error") {
        el.classList.add("message-error");
    } else if (type === "success") {
        el.classList.add("message-success");
    }

    el.style.display = text ? "block" : "none";
}

/** Set button loading state */
function setLoading(btn, isLoading, defaultLabel) {
    if (!btn) return;
    btn.disabled = isLoading;
    btn.textContent = isLoading ? "Saving…" : defaultLabel;
}


// ── Helper: URL Validation ───────────────────────────────────────────────────

/**
 * Validates a web URL string without fetching or opening it.
 * Enforces http/https, no spaces, length <= 300, and domain checks when specified.
 */
function validateUrl(urlStr, requiredHost) {
    if (!urlStr) return { valid: true, value: null };
    const trimmed = urlStr.trim();
    if (!trimmed) return { valid: true, value: null };

    if (trimmed.length > 300) {
        return { valid: false, message: "Link URL must be 300 characters or less." };
    }
    if (/\s/.test(trimmed)) {
        return { valid: false, message: "Link URL must not contain spaces." };
    }

    let parsed;
    try {
        parsed = new URL(trimmed);
    } catch {
        return { valid: false, message: "Link URL must start with http:// or https://." };
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return { valid: false, message: "Link URL must start with http:// or https://." };
    }
    if (!parsed.hostname) {
        return { valid: false, message: "Link URL must include a valid host name." };
    }

    if (requiredHost) {
        const host = parsed.hostname.toLowerCase();
        if (host !== requiredHost && !host.endsWith("." + requiredHost)) {
            return {
                valid: false,
                message: requiredHost === "linkedin.com"
                    ? "LinkedIn URL must belong to linkedin.com."
                    : "GitHub URL must belong to github.com."
            };
        }
    }

    return { valid: true, value: trimmed };
}


// ── Counters Update ──────────────────────────────────────────────────────────

/** Refresh the count of selected interest areas */
function updateInterestsCount() {
    const checked = interestsGrid.querySelectorAll("input[type='checkbox']:checked").length;
    interestsCounter.textContent = checked + " of 5 selected";
}

/** Refresh the count of selected skills */
function updateSkillsCount() {
    const checked = skillsContainer.querySelectorAll("input[type='checkbox']:checked").length;
    skillsCounter.textContent = checked + " of 10 selected";
}


// ── Populate Options in UI ───────────────────────────────────────────────────

/** Populate dropdowns and checkboxes from GET /api/profile/options */
function populateOptions(options) {
    // 1. Preferred Domain Dropdown
    selectDomain.innerHTML = "";
    const defaultDomainOpt = document.createElement("option");
    defaultDomainOpt.value = "";
    defaultDomainOpt.textContent = "Select your preferred domain";
    selectDomain.appendChild(defaultDomainOpt);

    if (Array.isArray(options.interest_areas)) {
        options.interest_areas.forEach(function (ia) {
            const opt = document.createElement("option");
            opt.value = ia.id;
            opt.textContent = ia.name;
            selectDomain.appendChild(opt);
        });
    }

    // 2. Target Career Dropdown
    selectCareer.innerHTML = "";
    const defaultCareerOpt = document.createElement("option");
    defaultCareerOpt.value = "";
    defaultCareerOpt.textContent = "Not sure yet";
    selectCareer.appendChild(defaultCareerOpt);

    if (Array.isArray(options.careers)) {
        options.careers.forEach(function (c) {
            const opt = document.createElement("option");
            opt.value = c.id;
            opt.textContent = c.title;
            selectCareer.appendChild(opt);
        });
    }

    // 3. Interest Areas Checkboxes
    interestsGrid.innerHTML = "";
    if (Array.isArray(options.interest_areas)) {
        options.interest_areas.forEach(function (ia) {
            const label = document.createElement("label");
            label.className = "flex items-center gap-2 p-2.5 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 cursor-pointer select-none text-xs sm:text-sm text-gray-700 transition";

            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.value = ia.id;
            cb.className = "w-4 h-4 accent-brand-600 rounded cursor-pointer shrink-0";

            cb.addEventListener("change", function () {
                const checkedCount = interestsGrid.querySelectorAll("input[type='checkbox']:checked").length;
                if (checkedCount > 5) {
                    cb.checked = false;
                    setMessage(step1Message, "You can select at most 5 interest areas.", "error");
                } else {
                    setMessage(step1Message, "", "");
                }
                updateInterestsCount();
            });

            const span = document.createElement("span");
            span.textContent = ia.name;

            label.appendChild(cb);
            label.appendChild(span);
            interestsGrid.appendChild(label);
        });
    }
    updateInterestsCount();

    // 4. Skills Categorized Checkboxes + Level Selects
    skillsContainer.innerHTML = "";
    if (Array.isArray(options.skills)) {
        // Group skills by category
        const groups = {};
        options.skills.forEach(function (s) {
            if (!groups[s.category]) groups[s.category] = [];
            groups[s.category].push(s);
        });

        Object.keys(groups).forEach(function (categoryName) {
            const groupCard = document.createElement("div");
            groupCard.className = "border border-gray-200 rounded-xl p-3 bg-gray-50/50";

            const catHeading = document.createElement("h3");
            catHeading.className = "text-xs font-bold text-gray-500 uppercase tracking-wider mb-2.5";
            catHeading.textContent = categoryName;
            groupCard.appendChild(catHeading);

            const grid = document.createElement("div");
            grid.className = "grid grid-cols-1 sm:grid-cols-2 gap-2";

            groups[categoryName].forEach(function (skill) {
                const itemDiv = document.createElement("div");
                itemDiv.className = "flex items-center justify-between gap-2 p-2 bg-white border border-gray-200 rounded-lg text-xs sm:text-sm";

                const leftLabel = document.createElement("label");
                leftLabel.className = "flex items-center gap-2 cursor-pointer flex-1 select-none min-w-0";

                const cb = document.createElement("input");
                cb.type = "checkbox";
                cb.value = skill.id;
                cb.className = "w-4 h-4 accent-brand-600 rounded cursor-pointer shrink-0";

                const skillNameSpan = document.createElement("span");
                skillNameSpan.className = "truncate text-gray-800 font-medium";
                skillNameSpan.textContent = skill.name;

                leftLabel.appendChild(cb);
                leftLabel.appendChild(skillNameSpan);

                // Proficiency level select (hidden until checked)
                const levelSelect = document.createElement("select");
                levelSelect.className = "hidden text-xs py-1 px-1.5 border border-teal-300 rounded bg-teal-50 text-teal-800 font-medium focus:outline-none focus:ring-1 focus:ring-teal-500 shrink-0";
                levelSelect.setAttribute("aria-label", "Proficiency level for " + skill.name);

                ["Beginner", "Intermediate", "Advanced"].forEach(function (lvl) {
                    const lOpt = document.createElement("option");
                    lOpt.value = lvl;
                    lOpt.textContent = lvl;
                    levelSelect.appendChild(lOpt);
                });

                cb.addEventListener("change", function () {
                    const totalChecked = skillsContainer.querySelectorAll("input[type='checkbox']:checked").length;
                    if (cb.checked) {
                        if (totalChecked > 10) {
                            cb.checked = false;
                            setMessage(step1Message, "You can select at most 10 skills.", "error");
                            return;
                        }
                        setMessage(step1Message, "", "");
                        levelSelect.classList.remove("hidden");
                    } else {
                        levelSelect.classList.add("hidden");
                    }
                    updateSkillsCount();
                });

                itemDiv.appendChild(leftLabel);
                itemDiv.appendChild(levelSelect);
                grid.appendChild(itemDiv);
            });

            groupCard.appendChild(grid);
            skillsContainer.appendChild(groupCard);
        });
    }
    updateSkillsCount();
}


// ── Pre-fill Form for Edit Mode ──────────────────────────────────────────────

/** Fill existing profile values into form inputs when editing */
function prefillProfile(profile) {
    if (!profile) return;

    // CGPA
    if (profile.cgpa !== null && profile.cgpa !== undefined) {
        inputCgpa.value = profile.cgpa;
    }

    // Preferred domain
    if (profile.preferred_domain && profile.preferred_domain.id) {
        selectDomain.value = String(profile.preferred_domain.id);
    }

    // Target career
    if (profile.target_career && profile.target_career.id) {
        selectCareer.value = String(profile.target_career.id);
    } else {
        selectCareer.value = "";
    }

    // Interests
    if (Array.isArray(profile.interests)) {
        const idSet = new Set(profile.interests.map(function (i) { return String(i.id); }));
        interestsGrid.querySelectorAll("input[type='checkbox']").forEach(function (cb) {
            if (idSet.has(cb.value)) {
                cb.checked = true;
            }
        });
        updateInterestsCount();
    }

    // Skills
    if (Array.isArray(profile.skills)) {
        const skillMap = {};
        profile.skills.forEach(function (s) {
            skillMap[String(s.skill_id)] = s.level || "Beginner";
        });

        skillsContainer.querySelectorAll("input[type='checkbox']").forEach(function (cb) {
            if (skillMap[cb.value]) {
                cb.checked = true;
                const levelSelect = cb.closest("div").querySelector("select");
                if (levelSelect) {
                    levelSelect.classList.remove("hidden");
                    levelSelect.value = skillMap[cb.value];
                }
            }
        });
        updateSkillsCount();
    }

    // Study Hours
    if (profile.study_hours_per_week) {
        inputStudyHours.value = profile.study_hours_per_week;
    }

    // Target Month
    if (profile.target_month) {
        inputTargetMonth.value = profile.target_month;
    }

    // Social Links
    if (profile.linkedin_url) {
        inputLinkedin.value = profile.linkedin_url;
    }
    if (profile.github_url) {
        inputGithub.value = profile.github_url;
    }

    // Project links (up to 3)
    if (Array.isArray(profile.project_links)) {
        profile.project_links.forEach(function (item, index) {
            if (index < 3) {
                const labelEl = document.getElementById("proj-label-" + index);
                const urlEl   = document.getElementById("proj-url-" + index);
                if (labelEl && item.label) labelEl.value = item.label;
                if (urlEl && item.url) urlEl.value = item.url;
            }
        });
    }

    // Other links (up to 3)
    if (Array.isArray(profile.other_links)) {
        profile.other_links.forEach(function (item, index) {
            if (index < 3) {
                const labelEl = document.getElementById("other-label-" + index);
                const urlEl   = document.getElementById("other-url-" + index);
                if (labelEl && item.label) labelEl.value = item.label;
                if (urlEl && item.url) urlEl.value = item.url;
            }
        });
    }

    // Consent
    if (profile.consent_given) {
        consentCheckbox.checked = true;
    }
}


// ── Step Navigation ──────────────────────────────────────────────────────────

/** Switch to Step 2 */
function goToStep2() {
    step1Panel.classList.add("hidden");
    step2Panel.classList.remove("hidden");
    stepLabel.textContent = "Step 2 of 2: Goals and links";
    stepProgressText.textContent = "100%";
    progressBarFill.style.width = "100%";
    window.scrollTo({ top: 0, behavior: "smooth" });
}

/** Switch back to Step 1 */
function goToStep1() {
    step2Panel.classList.add("hidden");
    step1Panel.classList.remove("hidden");
    stepLabel.textContent = "Step 1 of 2: Your profile";
    stepProgressText.textContent = "50%";
    progressBarFill.style.width = "50%";
    window.scrollTo({ top: 0, behavior: "smooth" });
}


// ── Step 1 Validation ────────────────────────────────────────────────────────

btnNextStep.addEventListener("click", function () {
    setMessage(step1Message, "", "");

    // 1. CGPA check
    const cgpaVal = inputCgpa.value.trim();
    if (!cgpaVal) {
        setMessage(step1Message, "Please enter your current CGPA.", "error");
        inputCgpa.focus();
        return;
    }
    const cgpaNum = parseFloat(cgpaVal);
    if (isNaN(cgpaNum) || cgpaNum < 0 || cgpaNum > 10) {
        setMessage(step1Message, "CGPA must be between 0 and 10.", "error");
        inputCgpa.focus();
        return;
    }

    // 2. Preferred domain check
    if (!selectDomain.value) {
        setMessage(step1Message, "Please select your preferred domain.", "error");
        selectDomain.focus();
        return;
    }

    // 3. Interest areas check (1 to 5)
    const checkedInterests = interestsGrid.querySelectorAll("input[type='checkbox']:checked");
    if (checkedInterests.length < 1) {
        setMessage(step1Message, "Please select at least 1 interest area.", "error");
        return;
    }
    if (checkedInterests.length > 5) {
        setMessage(step1Message, "Please select between 1 and 5 interest areas.", "error");
        return;
    }

    // 4. Skills check (max 10)
    const checkedSkills = skillsContainer.querySelectorAll("input[type='checkbox']:checked");
    if (checkedSkills.length > 10) {
        setMessage(step1Message, "You can select at most 10 skills.", "error");
        return;
    }

    // All Step 1 checks pass
    goToStep2();
});

btnBackStep.addEventListener("click", function () {
    goToStep1();
});


// ── Step 2 Form Submission ───────────────────────────────────────────────────

profileForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    setMessage(step2Message, "", "");

    // 1. Study hours per week check (1 to 60)
    const hoursVal = inputStudyHours.value.trim();
    if (!hoursVal) {
        setMessage(step2Message, "Please enter your weekly study hours.", "error");
        inputStudyHours.focus();
        return;
    }
    const hoursNum = parseInt(hoursVal, 10);
    if (isNaN(hoursNum) || hoursNum < 1 || hoursNum > 60 || !/^\d+$/.test(hoursVal)) {
        setMessage(step2Message, "Study hours per week must be between 1 and 60.", "error");
        inputStudyHours.focus();
        return;
    }

    // 2. Target month check
    const targetMonthVal = inputTargetMonth.value.trim();
    if (targetMonthVal && !/^\d{4}-\d{2}$/.test(targetMonthVal)) {
        setMessage(step2Message, "Target month must be in YYYY-MM format.", "error");
        inputTargetMonth.focus();
        return;
    }

    // 3. LinkedIn URL check
    const linkedinVal = inputLinkedin.value.trim();
    if (linkedinVal) {
        const check = validateUrl(linkedinVal, "linkedin.com");
        if (!check.valid) {
            setMessage(step2Message, check.message, "error");
            inputLinkedin.focus();
            return;
        }
    }

    // 4. GitHub URL check
    const githubVal = inputGithub.value.trim();
    if (githubVal) {
        const check = validateUrl(githubVal, "github.com");
        if (!check.valid) {
            setMessage(step2Message, check.message, "error");
            inputGithub.focus();
            return;
        }
    }

    // 5. Project links (up to 3)
    const projectLinks = [];
    for (let i = 0; i < 3; i++) {
        const labelEl = document.getElementById("proj-label-" + i);
        const urlEl   = document.getElementById("proj-url-" + i);
        const lVal = labelEl ? labelEl.value.trim() : "";
        const uVal = urlEl ? urlEl.value.trim() : "";

        if (lVal || uVal) {
            if (!uVal) {
                setMessage(step2Message, "Please enter a URL for project link " + (i + 1) + ".", "error");
                if (urlEl) urlEl.focus();
                return;
            }
            const check = validateUrl(uVal);
            if (!check.valid) {
                setMessage(step2Message, check.message, "error");
                if (urlEl) urlEl.focus();
                return;
            }
            if (lVal.length > 40) {
                setMessage(step2Message, "Link label must be 40 characters or less.", "error");
                if (labelEl) labelEl.focus();
                return;
            }
            projectLinks.push({ url: check.value, label: lVal || null });
        }
    }

    // 6. Other links (up to 3)
    const otherLinks = [];
    for (let i = 0; i < 3; i++) {
        const labelEl = document.getElementById("other-label-" + i);
        const urlEl   = document.getElementById("other-url-" + i);
        const lVal = labelEl ? labelEl.value.trim() : "";
        const uVal = urlEl ? urlEl.value.trim() : "";

        if (lVal || uVal) {
            if (!uVal) {
                setMessage(step2Message, "Please enter a URL for other link " + (i + 1) + ".", "error");
                if (urlEl) urlEl.focus();
                return;
            }
            const check = validateUrl(uVal);
            if (!check.valid) {
                setMessage(step2Message, check.message, "error");
                if (urlEl) urlEl.focus();
                return;
            }
            if (lVal.length > 40) {
                setMessage(step2Message, "Link label must be 40 characters or less.", "error");
                if (labelEl) labelEl.focus();
                return;
            }
            otherLinks.push({ url: check.value, label: lVal || null });
        }
    }

    // 7. Consent checkbox check
    if (!consentCheckbox.checked) {
        setMessage(step2Message, "Please tick the consent box to continue.", "error");
        consentCheckbox.focus();
        return;
    }

    // 8. Gather Step 1 data
    const interestIds = [];
    interestsGrid.querySelectorAll("input[type='checkbox']:checked").forEach(function (cb) {
        interestIds.push(parseInt(cb.value, 10));
    });

    const skills = [];
    skillsContainer.querySelectorAll("input[type='checkbox']:checked").forEach(function (cb) {
        const levelSelect = cb.closest("div").querySelector("select");
        const level = levelSelect ? levelSelect.value : "Beginner";
        skills.push({
            skill_id: parseInt(cb.value, 10),
            level: level,
        });
    });

    const targetCareerVal = selectCareer.value ? parseInt(selectCareer.value, 10) : null;

    // Build payload matching PUT /api/profile specification
    const payload = {
        cgpa: parseFloat(inputCgpa.value),
        preferred_domain_id: parseInt(selectDomain.value, 10),
        target_career_id: targetCareerVal,
        interest_ids: interestIds,
        skills: skills,
        study_hours_per_week: hoursNum,
        target_month: targetMonthVal || null,
        linkedin_url: linkedinVal || null,
        github_url: githubVal || null,
        project_links: projectLinks,
        other_links: otherLinks,
        consent: true,
    };

    // 9. Call PUT /api/profile
    const submitLabel = isEditMode ? "Save changes" : "Save and continue";
    setLoading(btnSubmitProfile, true, submitLabel);

    try {
        await apiPut("/api/profile", payload);
        setMessage(step2Message, "Profile saved successfully! Redirecting to dashboard…", "success");

        // Wait ~1 second before redirecting
        setTimeout(function () {
            window.location.href = "dashboard.html";
        }, 1000);
    } catch (err) {
        setMessage(step2Message, err.message, "error");
        setLoading(btnSubmitProfile, false, submitLabel);
    }
});


// ── Page Initialization ──────────────────────────────────────────────────────

async function initProfileSetup() {
    const token = getToken();

    // Route guard: no token -> redirect to auth.html
    if (!token) {
        window.location.href = "auth.html";
        return;
    }

    // Check query params for edit mode
    const params = new URLSearchParams(window.location.search);
    isEditMode = params.get("mode") === "edit";

    if (isEditMode) {
        btnSubmitProfile.textContent = "Save changes";
    }

    try {
        // 1. Authenticate user details from /api/auth/me
        let user;
        try {
            user = await apiGet("/api/auth/me");
            accountName.textContent = user.name || "—";
            accountDept.textContent = user.department || "—";
            accountSem.textContent  = user.semester ? "Semester " + user.semester : "—";
        } catch (authErr) {
            if (authErr.status === 401) {
                clearToken();
                window.location.href = "auth.html";
                return;
            }
            throw authErr;
        }

        // 2. Fetch options and profile details concurrently
        const [options, profileRes] = await Promise.all([
            apiGet("/api/profile/options"),
            apiGet("/api/profile"),
        ]);

        profileOptions = options;
        existingProfileData = profileRes ? profileRes.profile : null;

        // Route guard: If profile is already completed and NOT in edit mode -> go to dashboard
        if (profileRes && profileRes.profile_completed && !isEditMode) {
            window.location.href = "dashboard.html";
            return;
        }

        // 3. Populate form elements
        populateOptions(options);

        // If editing, pre-fill with saved profile data
        if (isEditMode && existingProfileData) {
            prefillProfile(existingProfileData);
        }

        // Show the form card
        pageLoading.classList.add("hidden");
        formWrapper.classList.remove("hidden");

    } catch (err) {
        pageLoading.classList.add("hidden");
        pageError.classList.remove("hidden");
        pageErrorText.textContent = "We could not load the profile options. Please check that the server is running.";
    }
}

// Start setup when DOM is ready
document.addEventListener("DOMContentLoaded", initProfileSetup);
