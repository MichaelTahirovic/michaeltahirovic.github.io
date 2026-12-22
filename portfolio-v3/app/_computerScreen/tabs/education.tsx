"use client";

import { useState } from "react";

type CourseCategoryKey = "cs" | "business" | "upcoming";

interface CourseGroup {
  key: CourseCategoryKey;
  label: string;
  chipClass: string;
  accentBar: string;
  courses: string[];
}

// ============================================================================
// VERIFIED EDUCATION — Wilfrid Laurier University (2022 – 2027)
// ============================================================================
const EDUCATION = {
  institution: "Wilfrid Laurier University",
  years: "2022 – 2027",
  degree: "Honours BBA / Honours BSc in Computer Science",
  availability: "Available for full-time roles starting September 2027",
  summary:
    "Dual-discipline Business Administration and Computer Science program combining systems engineering (Python, C++, Java, TypeScript, SQL, Linux, networking, cryptography) with commercial, financial, and operational strategy.",
  honors: [
    {
      title: "D. Timothy Sanderson Canada Academic Scholarship",
      issuer: "Sigma Chi",
    },
    {
      title: "Google GEAR Agentic Certification",
      issuer: "Google Skills",
    },
  ],
  leadershipActivities: [
    { name: "CaseHacks", role: "VP of Operations (2025–Present), HackDay Judge (2026)" },
    { name: "WLU AI/ML Club", role: "Marketing Director (2026–Present)" },
    { name: "Sigma Chi", role: "Wellness Chair (2024), Magister (2026), Risk Manager (2026–Present)" },
  ],
  otherActivities: [
    "Enactus Laurier",
    "Game Development Laurier",
    "Filmmakers of Laurier",
    "Icebreaker",
    "1st-Year House Council",
    "Business Case Competitions",
    "Intramural Sports",
  ],
};

const COURSE_GROUPS: CourseGroup[] = [
  {
    key: "cs",
    label: "CS & Technical (19)",
    chipClass: "bg-[#e7efff] border-[#8daef0] text-[#0b2a6f]",
    accentBar: "shadow-[inset_0_2px_0_#2563eb]",
    courses: [
      "Intro to Programming",
      "Data Structures I",
      "Data Structures II",
      "Algorithm Design and Analysis I",
      "Discrete Structures",
      "Object-Oriented Programming",
      "Windows App. Programming",
      "Digital Electronics (Circuitry)",
      "Intro to Microprocessors",
      "Software Engineering",
      "Internet Computing",
      "Operating Systems",
      "Applied Cryptography",
      "Database I / Database Systems",
      "Computer Networks",
      "Quantum Computing",
      "Intro to System Programming",
      "Calculus I",
      "Intro-Linear Algebra",
    ],
  },
  {
    key: "business",
    label: "Business & Analytics (20)",
    chipClass: "bg-[#fff6da] border-[#e2b94b] text-[#6d4500]",
    accentBar: "shadow-[inset_0_2px_0_#d97706]",
    courses: [
      "Understanding Business Environment",
      "Functional Areas",
      "Intro to Financial Accounting",
      "Managerial Accounting",
      "Managerial Statistics",
      "Business Decision Models",
      "Financial Management I",
      "Financial Management II",
      "Organizational Behaviour I",
      "Organizational Behaviour II",
      "Business Law",
      "Intro to Marketing Management",
      "Applied Marketing",
      "Human Resources Management",
      "Operations Management",
      "Intro to Management Information Systems (MIS)",
      "Strategic Management I",
      "Intro to Microeconomics",
      "Intro to Macroeconomics",
      "Macroeconomic Analysis",
    ],
  },
  {
    key: "upcoming",
    label: "Upcoming 2027 (9)",
    chipClass: "bg-[#f1e9ff] border-[#a884e6] text-[#3c1375]",
    accentBar: "shadow-[inset_0_2px_0_#7c3aed]",
    courses: [
      "Quantum Software Development",
      "Physical Computing",
      "Ethics & Professional Practice",
      "Global Marketing Management",
      "Intro to Risk Management & Insurance",
      "Management Consulting Practicum",
      "Marketing Strategy",
      "Leadership",
      "Strategic Management II",
    ],
  },
];

export default function EducationTab() {
  const [activeCourseKey, setActiveCourseKey] = useState<CourseCategoryKey>("cs");
  const activeGroup = COURSE_GROUPS.find((g) => g.key === activeCourseKey) ?? COURSE_GROUPS[0];

  return (
    <div className="@container w-full bg-[#ece9d8] text-black win98-bevel p-2 space-y-2.5">
      {/* ================= WLU PURPLE & GOLD XP HEADER ================= */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-[3px] text-white border border-[#240052]"
        style={{ backgroundColor: "#330072" }}
      >
        <div>
          <h1 className="text-sm @sm:text-base font-bold tracking-tight [text-shadow:1px_1px_1px_#1a003d]">
            Education — {EDUCATION.institution}
          </h1>
          <p className="text-[11px] text-[#fde68a]">
            Dual Business &amp; Computer Science Track • {EDUCATION.years}
          </p>
        </div>

        <span className="text-[11px] font-bold bg-[#f2a900] text-[#240052] border border-[#fde68a] px-2.5 py-0.5 rounded-[2px] shadow-[1px_1px_0_#1a003d]">
          Class of 2027
        </span>
      </div>

      {/* ================= DEGREE OVERVIEW & PHOTO ================= */}
      <div className="grid grid-cols-1 @md:grid-cols-2 gap-2.5 items-stretch">
        <div className="min-w-0 bg-white win98-inset p-3 border-t-4 border-t-[#5b2c91] space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#e5dfd1] pb-2">
            <div>
              <h2 className="text-sm @sm:text-base font-bold text-[#330072]">
                {EDUCATION.degree}
              </h2>
              <p className="text-xs font-semibold text-zinc-700">
                {EDUCATION.institution} • Ontario, Canada
              </p>
            </div>
            <span className="win98-bevel bg-[#fef5d6] border border-[#e5b84b] px-2.5 py-0.5 text-[11px] font-bold text-[#6e4700]">
              {EDUCATION.availability}
            </span>
          </div>

          <p className="text-xs @sm:text-[13px] leading-relaxed text-zinc-800">
            {EDUCATION.summary}
          </p>
        </div>

        <div className="min-w-0 win98-bevel bg-[#e3def0] p-1.5 flex">
          <div className="win98-inset aspect-[3/2] max-h-56 w-full bg-zinc-900 overflow-hidden border-2 border-[#5b2c91]">
            <img
              src="/media/education/laurier-sign-spotlight.jpg"
              alt="Wilfrid Laurier University campus sign"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* ================= HONORS & CAMPUS LEADERSHIP ================= */}
      <div className="grid grid-cols-1 @lg:grid-cols-12 gap-2.5">
        {/* Honors & Certifications */}
        <div className="@lg:col-span-5 win98-bevel bg-[#e3def0] p-2 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#330072] border-b border-[#c4b8df] pb-1 flex items-center justify-between">
            <span>Honors &amp; Certifications</span>
            <span className="text-[#9a6700]">★ Verified</span>
          </div>
          <div className="bg-white win98-inset p-2 space-y-2">
            {EDUCATION.honors.map((honor) => (
              <div
                key={honor.title}
                className="win98-bevel bg-[#fff9e6] p-2 border-l-4 border-l-[#f2a900]"
              >
                <div className="text-xs font-bold text-[#330072]">{honor.title}</div>
                <div className="text-[11px] text-[#7a5200] font-semibold">{honor.issuer}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Campus Leadership & Activities */}
        <div className="@lg:col-span-7 win98-bevel bg-[#d4d0c8] p-2 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#330072] border-b border-[#b0aca0] pb-1">
            Campus Leadership &amp; Involvement
          </div>
          <div className="bg-white win98-inset p-2 space-y-2">
            <ul className="space-y-1.5">
              {EDUCATION.leadershipActivities.map((act) => (
                <li
                  key={act.name}
                  className="flex flex-wrap items-baseline justify-between gap-1 text-xs border-b border-[#f0ede4] pb-1"
                >
                  <span className="font-bold text-[#330072]">{act.name}</span>
                  <span className="text-[11px] text-zinc-700 font-medium">{act.role}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-1 pt-0.5">
              {EDUCATION.otherActivities.map((club) => (
                <span
                  key={club}
                  className="win98-bevel bg-[#f5f2fb] px-2 py-0.5 text-[10px] font-semibold text-[#3d1f6d]"
                >
                  {club}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ================= TABBED RELEVANT COURSEWORK ================= */}
      <div className="win98-bevel bg-[#d4d0c8] p-2 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#330072]">
            Relevant Coursework
          </span>
          <span className="text-[10px] text-zinc-700">
            48 total verified courses across CS, Business &amp; 2027 track
          </span>
        </div>

        {/* XP Folder Tabs */}
        <div className="flex flex-wrap items-end gap-1 border-b-2 border-[#808080] px-1 pt-0.5">
          {COURSE_GROUPS.map((group) => {
            const isActive = group.key === activeCourseKey;
            return (
              <button
                key={group.key}
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => setActiveCourseKey(group.key)}
                className={`px-2.5 py-1 text-[11px] rounded-t-[4px] border-t border-x cursor-pointer transition-colors ${
                  isActive
                    ? `bg-white text-[#330072] font-bold border-[#808080] -mb-[2px] pb-1.5 ${group.accentBar}`
                    : "bg-[#e2dfd3] hover:bg-[#efece2] text-zinc-700 border-[#a5a194]"
                }`}
              >
                {group.label}
              </button>
            );
          })}
        </div>

        {/* Active Course Chips */}
        <div className="bg-white win98-inset p-2.5 flex flex-wrap gap-1.5">
          {activeGroup.courses.map((course) => (
            <span
              key={course}
              className={`px-2 py-0.5 text-[11px] font-semibold border rounded-[2px] ${activeGroup.chipClass}`}
            >
              {course}
            </span>
          ))}
        </div>
      </div>

      {/* ================= CLASSIC XP STATUS BAR ================= */}
      <div className="win98-inset bg-[#ece9d8] px-2.5 py-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-700">
        <span>{EDUCATION.institution} • Honours BBA / Honours BSc CS</span>
        <span>{activeGroup.label} • Ready</span>
      </div>
    </div>
  );
}
