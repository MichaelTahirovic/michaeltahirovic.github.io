// ============================================================================
// VERIFIED EDUCATION — Moved from employment.tsx
// ============================================================================
const EDUCATION = {
  institution: "Wilfrid Laurier University",
  years: "2022 – 2027",
  degree: "Honours BBA / Honours BSc in Computer Science",
  summary:
    "Double-degree program combining Honours Business Administration with Honours Computer Science, bridging systems engineering fundamentals with product and operations strategy.",
  honors: [
    "Google GEAR Agentic Certification",
    "D. Timothy Sanderson Scholarship",
  ],
  activities: [
    { name: "CaseHacks", role: "VP of Operations, HackDay Judge" },
    { name: "WLU AI/ML Club", role: "Marketing Director" },
    { name: "Enactus Laurier", role: "Member & Enterprise Leadership" },
    { name: "Game Dev Laurier", role: "Member" },
  ],
  courses: [
    "Data Structures I & II",
    "Algorithm Design & Analysis I",
    "Software Engineering",
    "Operating Systems",
    "Database Systems",
    "Computer Networks",
  ],
};

export default function EducationTab() {
  return (
    <div className="@container w-full bg-[#ece9d8] text-black win98-bevel p-2 space-y-2.5">
      {/* ================= XP EDUCATION HEADER ================= */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[3px] text-white border border-[#003c74]"
        style={{
          background: "linear-gradient(90deg, #0a246a 0%, #1c59b8 60%, #4b8fe2 100%)",
        }}
      >
        <div>
          <h1 className="text-sm @sm:text-base font-bold tracking-tight [text-shadow:1px_1px_1px_#001644]">
            Education
          </h1>
          <p className="text-[11px] text-blue-100">
            {EDUCATION.institution} • Dual Business &amp; Computer Science Track
          </p>
        </div>

        <span className="text-[11px] bg-[#002d73] border border-white/35 px-2 py-0.5 rounded-[2px] text-blue-100">
          {EDUCATION.years}
        </span>
      </div>

      {/* ================= DEGREE OVERVIEW CARD ================= */}
      <div className="bg-white win98-inset p-3 space-y-1.5">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#d6d2c2] pb-2">
          <div>
            <h2 className="text-sm @sm:text-base font-bold text-[#0a246a]">
              {EDUCATION.degree}
            </h2>
            <p className="text-xs font-semibold text-zinc-700">
              {EDUCATION.institution}
            </p>
          </div>
          <span className="win98-bevel bg-[#ece9d8] px-2 py-0.5 text-[11px] font-bold text-[#003c74]">
            Class of 2027
          </span>
        </div>

        <p className="text-xs @sm:text-[13px] leading-relaxed text-zinc-800 pt-1">
          {EDUCATION.summary}
        </p>
      </div>

      {/* ================= HONORS & CAMPUS ACTIVITIES ================= */}
      <div className="grid grid-cols-1 @sm:grid-cols-2 gap-2.5">
        {/* Honors & Certifications */}
        <div className="win98-bevel bg-[#d4d0c8] p-2 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#003c74] border-b border-[#b0aca0] pb-1">
            Honors &amp; Certifications
          </div>
          <ul className="bg-white win98-inset p-2 space-y-1.5">
            {EDUCATION.honors.map((honor) => (
              <li key={honor} className="flex items-start gap-1.5 text-xs text-zinc-900">
                <span className="text-[#0054e3] font-bold">★</span>
                <span className="font-medium">{honor}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Campus Activities */}
        <div className="win98-bevel bg-[#d4d0c8] p-2 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#003c74] border-b border-[#b0aca0] pb-1">
            Campus Activities &amp; Leadership
          </div>
          <ul className="bg-white win98-inset p-2 space-y-1">
            {EDUCATION.activities.map((act) => (
              <li
                key={act.name}
                className="flex flex-wrap items-baseline justify-between gap-1 text-xs border-b border-[#f0ede4] last:border-b-0 pb-1 last:pb-0"
              >
                <span className="font-bold text-[#0a246a]">{act.name}</span>
                <span className="text-[11px] text-zinc-700">{act.role}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ================= RELEVANT COURSEWORK ================= */}
      <div className="win98-bevel bg-[#d4d0c8] p-2 space-y-1.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#003c74]">
          Relevant Coursework
        </div>
        <div className="bg-white win98-inset p-2 flex flex-wrap gap-1.5">
          {EDUCATION.courses.map((course) => (
            <span
              key={course}
              className="win98-bevel bg-[#ece9d8] px-2.5 py-0.5 text-xs font-medium text-black"
            >
              {course}
            </span>
          ))}
        </div>
      </div>

      {/* ================= CLASSIC XP STATUS BAR ================= */}
      <div className="win98-inset bg-[#ece9d8] px-2.5 py-1 flex items-center justify-between text-[11px] text-zinc-700">
        <span>{EDUCATION.institution} • BBA / BSc CS</span>
        <span>{EDUCATION.courses.length} Core CS Courses • Ready</span>
      </div>
    </div>
  );
}
