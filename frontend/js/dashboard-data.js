// dashboard-data.js
// Sample data only. This file will be replaced by database data in a later task.
// All names, companies, and percentages are fictional and for demonstration only.

// ── Summary cards shown on the Overview section ────────────────────────────
const overviewSummary = {
  careerReadiness: 62,   // percentage
  skillsTracked: 8,
  coursesInProgress: 3,
  studyPlanCompletion: 45, // percentage
};

// ── Today's focus tasks shown on the Overview section ─────────────────────
const todayFocus = [
  "Complete the SQL practice set on W3Schools.",
  "Read Chapter 3 of Introduction to Data Structures.",
  "Watch the Git branching tutorial on freeCodeCamp.",
];

// ── Career recommendation cards ────────────────────────────────────────────
const careerSamples = [
  {
    id: 1,
    title: "Software Developer",
    match: 78,
    reason: "Your Python and DSA skills align well with this role.",
    skills: ["Python", "Data Structures", "Git"],
  },
  {
    id: 2,
    title: "Data Analyst",
    match: 71,
    reason: "Your SQL knowledge and logical thinking are strong starting points.",
    skills: ["SQL", "Python", "Excel"],
  },
  {
    id: 3,
    title: "Web Developer",
    match: 65,
    reason: "Your HTML/CSS and JavaScript basics make this a great pathway.",
    skills: ["HTML/CSS", "JavaScript", "Git"],
  },
  {
    id: 4,
    title: "Machine Learning Engineer",
    match: 48,
    reason: "A solid foundation exists; deeper ML study is recommended.",
    skills: ["Python", "ML Basics", "Linear Algebra"],
  },
];

// ── Weekly study plan (four weeks, two-three tasks each) ──────────────────
const studyPlanSample = [
  {
    week: 1,
    label: "Week 1 — Programming Foundations",
    tasks: [
      "Practice 10 Python problems on HackerRank.",
      "Study loops, functions, and list comprehensions.",
      "Set up your GitHub account and push a first project.",
    ],
  },
  {
    week: 2,
    label: "Week 2 — Data Structures",
    tasks: [
      "Learn arrays, linked lists, and stacks.",
      "Solve 5 DSA problems on LeetCode (easy level).",
      "Write notes summarising each data structure.",
    ],
  },
  {
    week: 3,
    label: "Week 3 — Databases and SQL",
    tasks: [
      "Complete the SQL basics module on W3Schools.",
      "Create a small SQLite database with sample tables.",
    ],
  },
  {
    week: 4,
    label: "Week 4 — Web Basics",
    tasks: [
      "Build a simple personal profile page with HTML and CSS.",
      "Add a basic JavaScript feature (e.g., a dark-mode toggle).",
      "Deploy the page using GitHub Pages.",
    ],
  },
];

// ── External learning website links ───────────────────────────────────────
const externalLinks = [
  {
    id: 1,
    name: "freeCodeCamp",
    description: "Free coding courses from web development to data science.",
    category: "Programming",
    url: "https://www.freecodecamp.org",
  },
  {
    id: 2,
    name: "Khan Academy",
    description: "In-depth lessons on maths, computing, and science.",
    category: "Mathematics",
    url: "https://www.khanacademy.org",
  },
  {
    id: 3,
    name: "W3Schools",
    description: "Quick references and tutorials for web technologies and SQL.",
    category: "Web",
    url: "https://www.w3schools.com",
  },
  {
    id: 4,
    name: "GeeksforGeeks",
    description: "Covers DSA, algorithms, and CS fundamentals in depth.",
    category: "Programming",
    url: "https://www.geeksforgeeks.org",
  },
  {
    id: 5,
    name: "Coursera",
    description: "University-backed courses on ML, data science, and more.",
    category: "Data",
    url: "https://www.coursera.org",
  },
  {
    id: 6,
    name: "LeetCode",
    description: "Coding practice problems for technical interview preparation.",
    category: "Programming",
    url: "https://www.leetcode.com",
  },
  {
    id: 7,
    name: "edX",
    description: "Free and paid courses from top universities worldwide.",
    category: "General",
    url: "https://www.edx.org",
  },
  {
    id: 8,
    name: "MDN Web Docs",
    description: "Official documentation and guides for HTML, CSS, and JavaScript.",
    category: "Web",
    url: "https://developer.mozilla.org",
  },
];

// ── Study materials list (disabled until database connection) ─────────────
const studyMaterials = [
  { id: 1, title: "Introduction to Python",         subject: "Programming",        type: "Notes"              },
  { id: 2, title: "Data Structures Cheat Sheet",    subject: "DSA",                type: "Notes"              },
  { id: 3, title: "SQL Query Practice Set",          subject: "Database",           type: "Practice Questions" },
  { id: 4, title: "HTML and CSS Slides - Sem 3",    subject: "Web Development",    type: "Slides"             },
  { id: 5, title: "Machine Learning Overview",       subject: "Machine Learning",   type: "Notes"              },
  { id: 6, title: "Sorting Algorithms Explained",   subject: "DSA",                type: "Slides"             },
  { id: 7, title: "Database Normalisation Guide",   subject: "Database",           type: "Notes"              },
  { id: 8, title: "JavaScript Basics Practice",     subject: "Web Development",    type: "Practice Questions" },
  { id: 9, title: "Linear Algebra for ML",          subject: "Machine Learning",   type: "Slides"             },
  { id:10, title: "Git and Version Control Guide",  subject: "Programming",        type: "Notes"              },
];

// ── Job and internship listings ────────────────────────────────────────────
// Company names are clearly fictional.
const jobSamples = [
  {
    id: 1,
    title: "Frontend Developer Intern",
    company: "Nexova Technologies Pvt. Ltd.",
    locationType: "Remote",
    jobType: "Internship",
    skills: ["HTML/CSS", "JavaScript", "Git"],
    matchPercent: 74,
  },
  {
    id: 2,
    title: "Data Analyst Intern",
    company: "Insightara Solutions",
    locationType: "Hybrid",
    jobType: "Internship",
    skills: ["Python", "SQL", "Excel"],
    matchPercent: 68,
  },
  {
    id: 3,
    title: "Junior Software Developer",
    company: "Cloudpeak Systems",
    locationType: "On-site",
    jobType: "Full-time",
    skills: ["Python", "Data Structures", "Git"],
    matchPercent: 61,
  },
  {
    id: 4,
    title: "Machine Learning Intern",
    company: "DataBridge Labs",
    locationType: "Remote",
    jobType: "Internship",
    skills: ["Python", "ML Basics", "NumPy"],
    matchPercent: 52,
  },
  {
    id: 5,
    title: "Backend Developer",
    company: "Orbitech Innovations",
    locationType: "Hybrid",
    jobType: "Full-time",
    skills: ["Python", "SQL", "REST APIs"],
    matchPercent: 58,
  },
  {
    id: 6,
    title: "Web Developer Intern",
    company: "Pixelcraft Studio",
    locationType: "Remote",
    jobType: "Internship",
    skills: ["HTML/CSS", "JavaScript", "Responsive Design"],
    matchPercent: 79,
  },
];

// ── Progress tracking — weekly progress entries ────────────────────────────
const progressSample = {
  overallPercent: 45, // overall study plan completion percentage
  weekly: [
    { label: "Week 1", percent: 100 },
    { label: "Week 2", percent: 80  },
    { label: "Week 3", percent: 40  },
    { label: "Week 4", percent: 0   },
  ],
};

// ── Skill gap analysis — one entry per target career ─────────────────────
// currentLevel and requiredLevel are on a scale of 0 to 10.
const skillGapSamples = {
  "Software Developer": [
    { skill: "Python",           currentLevel: 7, requiredLevel: 8 },
    { skill: "Data Structures",  currentLevel: 5, requiredLevel: 8 },
    { skill: "Algorithms",       currentLevel: 4, requiredLevel: 7 },
    { skill: "Git",              currentLevel: 6, requiredLevel: 7 },
    { skill: "REST APIs",        currentLevel: 3, requiredLevel: 7 },
    { skill: "Unit Testing",     currentLevel: 1, requiredLevel: 6 },
  ],
  "Data Analyst": [
    { skill: "Python",             currentLevel: 7, requiredLevel: 7 },
    { skill: "SQL",                currentLevel: 6, requiredLevel: 9 },
    { skill: "Excel",              currentLevel: 5, requiredLevel: 7 },
    { skill: "Data Visualisation", currentLevel: 3, requiredLevel: 8 },
    { skill: "Statistics",         currentLevel: 4, requiredLevel: 8 },
    { skill: "Machine Learning",   currentLevel: 2, requiredLevel: 5 },
  ],
  "Web Developer": [
    { skill: "HTML/CSS",          currentLevel: 7, requiredLevel: 8 },
    { skill: "JavaScript",        currentLevel: 5, requiredLevel: 9 },
    { skill: "Responsive Design", currentLevel: 6, requiredLevel: 8 },
    { skill: "Git",               currentLevel: 6, requiredLevel: 7 },
    { skill: "React Basics",      currentLevel: 1, requiredLevel: 6 },
  ],
};
