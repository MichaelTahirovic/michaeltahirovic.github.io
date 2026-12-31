"use client";

import { useState } from "react";
import {
  IPOD_CARD,
  IPOD_PILL,
  IPOD_SECTION_HEADER,
  IpodSegmentedControl,
} from "./ipodUi";

type CourseCategoryKey = "cs" | "business" | "upcoming";

interface CourseGroup {
  key: CourseCategoryKey;
  label: string;
  courses: string[];
}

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

const COURSE_GROUPS: readonly CourseGroup[] = [
  {
    key: "cs",
    label: "CS (19)",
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
    label: "Business (20)",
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
    label: "2027 (9)",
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

const COURSE_SEGMENTS = COURSE_GROUPS.map((g) => ({
  value: g.key,
  label: g.label,
}));

export default function IpodEducationView() {
  const [activeKey, setActiveKey] = useState<CourseCategoryKey>("cs");
  const activeGroup = COURSE_GROUPS.find((g) => g.key === activeKey) ?? COURSE_GROUPS[0];

  return (
    <div className="bg-[#f4f4f5] text-[#18181b] min-h-full pb-3">
      {/* Header & Campus Photo */}
      <div className="p-2.5 space-y-2.5">
        <div className={`${IPOD_CARD} overflow-hidden`}>
          <div className="aspect-[16/9] w-full bg-[#18181b] overflow-hidden">
            <img
              src="/media/education/laurier-sign-spotlight.jpg"
              alt="Wilfrid Laurier University campus sign"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-3 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-[14px] font-bold text-[#18181b] leading-tight">
                  {EDUCATION.institution}
                </h2>
                <p className="text-[11px] font-medium text-[#52525b]">
                  {EDUCATION.degree}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#27272a] text-white px-2 py-0.5 text-[9.5px] font-semibold">
                {EDUCATION.years}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#3f3f46]">
              {EDUCATION.summary}
            </p>
            <div className="pt-0.5">
              <span className={IPOD_PILL}>{EDUCATION.availability}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Honors & Certifications */}
      <div className={IPOD_SECTION_HEADER}>Honors &amp; Certifications</div>
      <div className="bg-white border-b border-[#d4d4d8] divide-y divide-[#e4e4e7]">
        {EDUCATION.honors.map((honor) => (
          <div key={honor.title} className="px-3 py-2 space-y-0.5">
            <div className="text-[11.5px] font-semibold text-[#18181b] leading-snug">
              {honor.title}
            </div>
            <div className="text-[10px] text-[#71717a]">{honor.issuer}</div>
          </div>
        ))}
      </div>

      {/* Campus Leadership */}
      <div className={IPOD_SECTION_HEADER}>Campus Leadership</div>
      <div className="bg-white border-b border-[#d4d4d8] divide-y divide-[#e4e4e7]">
        {EDUCATION.leadershipActivities.map((act) => (
          <div key={act.name} className="px-3 py-2 space-y-0.5">
            <div className="text-[11.5px] font-semibold text-[#18181b]">
              {act.name}
            </div>
            <div className="text-[10.5px] text-[#52525b] leading-snug">
              {act.role}
            </div>
          </div>
        ))}
        <div className="px-3 py-2 flex flex-wrap gap-1">
          {EDUCATION.otherActivities.map((club) => (
            <span key={club} className={IPOD_PILL}>
              {club}
            </span>
          ))}
        </div>
      </div>

      {/* Relevant Coursework */}
      <div className={IPOD_SECTION_HEADER}>Relevant Coursework (48)</div>
      <div className="p-2.5 space-y-2">
        <IpodSegmentedControl
          options={COURSE_SEGMENTS}
          value={activeKey}
          onChange={setActiveKey}
        />
        <div className={`${IPOD_CARD} p-2.5 flex flex-wrap gap-1.5`}>
          {activeGroup.courses.map((course) => (
            <span key={course} className={IPOD_PILL}>
              {course}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
