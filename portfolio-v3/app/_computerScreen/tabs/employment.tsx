"use client";

import { useState } from "react";

interface RoadmapStop {
  id: string;
  year: string;
  period: string;
  category: "Co-op" | "Leadership";
  role: string;
  organization: string;
  metric: string;
  highlights: string[];
  tools: string[];
  photo: string;
  photoCaption: string;
}

// ============================================================================
// VERIFIED EMPLOYMENT ROADMAP — Swap photo paths when ready
// ============================================================================
const ROADMAP_STOPS: RoadmapStop[] = [
  {
    id: "toronto",
    year: "2025",
    period: "Jan 2025 – Apr 2025",
    category: "Co-op",
    role: "Technical Trainee",
    organization: "City of Toronto — IT Strategic & Emergency Planning",
    metric: "98% Faster Pipeline (30 min → 30 sec)",
    highlights: [
      "Accelerated an MS Access-to-JSON export pipeline by 98%, cutting runtime from 30 minutes to 30 seconds across a 3,000+ record database.",
      "Engineered a Python and Excel VBA auditing tool for automated report validation and supported QA testing across ~60 test cases on a 70,000+ record system.",
      "Delivered two IT presentations to 140+ staff (97% satisfaction rate) and improved budgeting for a $25M+ system via market analysis.",
    ],
    tools: ["Python", "Excel VBA", "SQL", "JSON", "QA Testing", "MS Access"],
    photo: "/media/pixel-background.png",
    photoCaption: "City of Toronto — IT Strategic & Emergency Planning",
  },
  {
    id: "tti",
    year: "2025",
    period: "Sep 2025 – Dec 2025",
    category: "Co-op",
    role: "Demand Planner",
    organization: "TTI Canada / Milwaukee Tool",
    metric: "4 hrs → 30 sec Automation • 300+ SKUs",
    highlights: [
      "Reduced warehouse data-gathering runtime from up to 4 hours to 30 seconds per warehouse by engineering an Excel VBA tool and Oracle/VBA SOP.",
      "Forecasted demand across 300+ SKUs daily in Oracle and Power BI while processing thousands of product records with Sales and Marketing.",
      "Troubleshot technical and Microsoft Office workflows for 10 peer co-op students to keep operational data accurate.",
    ],
    tools: ["Oracle", "Power BI", "Excel VBA", "Data Modeling"],
    photo: "/media/pixel-background.png",
    photoCaption: "TTI Canada / Milwaukee Tool — Demand Planning",
  },
  {
    id: "unity-ed",
    year: "2025–26",
    period: "Feb 2025 – Mar 2026",
    category: "Leadership",
    role: "Co-Executive Enterprise Manager",
    organization: "Unity ED, Enactus Laurier",
    metric: "16-Person Team • Custom SDLC",
    highlights: [
      "Restructured software delivery across a 16-person team, restarting educational game development via Agile sprints, PR code reviews, and issue templates.",
      "Authored a 10-page Software Design Overview backed by 100+ hours of research aligning technical and non-technical contributors.",
      "Designed a custom software-development lifecycle modeled after IBM subsidiary practices while upholding PIPEDA data security.",
    ],
    tools: ["Agile/Scrum", "Git/GitHub", "PR Code Reviews", "Jira", "PIPEDA"],
    photo: "/media/pixel-background.png",
    photoCaption: "Unity ED — 16-Person Game Dev & SDLC",
  },
];

const CATEGORY_STYLES: Record<RoadmapStop["category"], string> = {
  "Co-op": "bg-[#dff3dc] text-[#175b1b] border-[#76b879]",
  Leadership: "bg-[#fef2cf] text-[#784900] border-[#d8b154]",
};

export default function EmploymentPage() {
  const [selectedStopId, setSelectedStopId] = useState<string>("all");

  const visibleStops =
    selectedStopId === "all"
      ? ROADMAP_STOPS
      : ROADMAP_STOPS.filter((stop) => stop.id === selectedStopId);

  return (
    <div className="@container w-full bg-[#ece9d8] text-black win98-bevel p-2 space-y-2.5">
      {/* ================= XP ROADMAP HEADER ================= */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[3px] text-white border border-[#003c74]"
        style={{
          background: "linear-gradient(90deg, #0a246a 0%, #1c59b8 60%, #4b8fe2 100%)",
        }}
      >
        <div>
          <h1 className="text-sm @sm:text-base font-bold tracking-tight [text-shadow:1px_1px_1px_#001644]">
            Employment Roadmap (2025 – 2026)
          </h1>
          <p className="text-[11px] text-blue-100">
            Co-op &amp; Technical Leadership Timeline
          </p>
        </div>

        <span className="text-[11px] bg-[#002d73] border border-white/35 px-2 py-0.5 rounded-[2px] text-blue-100">
          {ROADMAP_STOPS.length} Roles
        </span>
      </div>

      {/* ================= MILESTONE FILTER BAR ================= */}
      <div className="win98-inset bg-[#f7f6f0] px-2 py-1.5 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold text-[#003c74] mr-1">Jump to:</span>
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setSelectedStopId("all")}
          className={`px-2 py-0.5 text-[11px] cursor-pointer ${
            selectedStopId === "all"
              ? "bg-[#0054e3] text-white font-bold border border-[#003c74]"
              : "win98-bevel bg-[#ece9d8] hover:bg-white text-black"
          }`}
        >
          All Milestones
        </button>
        {ROADMAP_STOPS.map((stop) => {
          const isActive = selectedStopId === stop.id;
          return (
            <button
              key={stop.id}
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => setSelectedStopId(stop.id)}
              className={`px-2 py-0.5 text-[11px] cursor-pointer ${
                isActive
                  ? "bg-[#0054e3] text-white font-bold border border-[#003c74]"
                  : "win98-bevel bg-[#ece9d8] hover:bg-white text-black"
              }`}
            >
              {stop.year} • {stop.organization.split("—")[0].split(",")[0].trim()}
            </button>
          );
        })}
      </div>

      {/* ================= VERTICAL ROADMAP TRACK ================= */}
      <div className="bg-white win98-inset p-3">
        <div className="relative space-y-3">
          {visibleStops.map((stop, idx) => {
            const isLast = idx === visibleStops.length - 1;
            return (
              <div key={stop.id} className="relative flex items-stretch gap-3">
                {/* Left Year Waypoint & Connecting Road */}
                <div className="flex flex-col items-center shrink-0 w-16 @sm:w-20">
                  <div
                    className="win98-bevel w-full py-1 px-1 text-center text-[11px] font-bold text-white rounded-[3px] border border-[#003c74]"
                    style={{
                      background:
                        "linear-gradient(180deg, #3c8cf8 0%, #0055e5 55%, #0041b8 100%)",
                    }}
                  >
                    {stop.year}
                  </div>
                  {!isLast && (
                    <div className="w-2 flex-1 min-h-4 my-1 win98-inset bg-[#d4d0c8] flex justify-center">
                      <div className="w-0.5 h-full border-l border-dashed border-[#0054e3]" />
                    </div>
                  )}
                </div>

                {/* Right Milestone Card */}
                <div className="flex-1 win98-bevel bg-[#ece9d8] p-2.5 space-y-2 mb-1">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#d0ccc0] pb-1.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="text-xs @sm:text-sm font-bold text-[#0a246a]">
                          {stop.role}
                        </h2>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.2 border rounded-[2px] ${
                            CATEGORY_STYLES[stop.category]
                          }`}
                        >
                          {stop.category}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-zinc-700">
                        {stop.organization}
                      </p>
                    </div>

                    <div className="flex flex-col items-start @sm:items-end gap-1">
                      <span className="win98-inset bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-800">
                        {stop.period}
                      </span>
                      <span className="text-[11px] font-bold text-[#175b1b] bg-[#e9f7e6] border border-[#9fd39c] px-1.5 py-0.5">
                        {stop.metric}
                      </span>
                    </div>
                  </div>

                  {/* Highlights + Framed Picture Side-by-Side */}
                  <div className="flex flex-col @md:flex-row gap-2.5 items-stretch">
                    <ul className="flex-1 space-y-1 bg-white win98-inset p-2">
                      {stop.highlights.map((item, bIdx) => (
                        <li
                          key={bIdx}
                          className="flex items-start gap-1.5 text-xs text-zinc-900 leading-snug"
                        >
                          <span className="text-[#0054e3] font-bold mt-0.5">▸</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Job Photo Area */}
                    <div className="w-full @md:w-44 shrink-0 win98-bevel bg-[#d4d0c8] p-1.5 flex flex-col gap-1">
                      <div className="win98-inset aspect-[4/3] w-full bg-zinc-900 overflow-hidden">
                        <img
                          src={stop.photo}
                          alt={stop.photoCaption}
                          className="w-full h-full object-cover [image-rendering:pixelated]"
                        />
                      </div>
                      <span className="text-[10px] text-center text-zinc-800 font-medium leading-tight">
                        {stop.photoCaption}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {stop.tools.map((tool) => (
                      <span
                        key={tool}
                        className="win98-bevel bg-[#f9f8f4] px-2 py-0.5 text-[10px] font-semibold text-zinc-800"
                      >
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ================= CLASSIC XP STATUS BAR ================= */}
      <div className="win98-inset bg-[#ece9d8] px-2.5 py-1 flex items-center justify-between text-[11px] text-zinc-700">
        <span>
          Showing {visibleStops.length} of {ROADMAP_STOPS.length} jobs (2025–2026)
        </span>
        <span>Software, Data &amp; Systems Experience • Ready</span>
      </div>
    </div>
  );
}
