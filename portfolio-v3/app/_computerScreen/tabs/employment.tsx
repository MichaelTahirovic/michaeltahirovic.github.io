"use client";

import { useState } from "react";

interface StopAccent {
  waypointGradient: string;
  cardBorderTop: string;
  titleColor: string;
  metricClass: string;
  bulletColor: string;
  photoBorder: string;
}

interface RoadmapStop {
  id: string;
  year: string;
  shortLabel: string;
  period: string;
  category: "Finance & Tech" | "Co-op" | "Leadership" | "Operations" | "Co-op / Sales";
  role: string;
  organization: string;
  metric: string;
  highlights: string[];
  tools: string[];
  photo: string;
  photoCaption: string;
  accent: StopAccent;
}

// ============================================================================
// VERIFIED EMPLOYMENT ROADMAP — All 6 roles from candidate-profile.md (2024–2026)
// Swap /media/pixel-background.png with real photos whenever ready
// ============================================================================
const ROADMAP_STOPS: RoadmapStop[] = [
  {
    id: "amplifier",
    year: "2024",
    shortLabel: "Amplifier Capital",
    period: "May 2024 – Aug 2024",
    category: "Finance & Tech",
    role: "Investment Analyst",
    organization: "Amplifier Capital",
    metric: "2× Investor Engagement • 2+ hrs/day Saved",
    highlights: [
      "Built startup investment decks using Discounted Cash Flow (DCF) and comparable-company analysis, doubling investor engagement.",
      "Saved 2+ hours per day by building a custom Python bot (BeautifulSoup & Pandas) to automate newsletter data scraping and aggregation.",
      "Conducted valuations on two multi-million-dollar organizations using public financial records with 100% accuracy.",
    ],
    tools: ["Python", "BeautifulSoup", "Pandas", "DCF Valuation", "Comps Analysis"],
    photo: "/media/pixel-background.png",
    photoCaption: "Amplifier Capital — Valuations & Python Scraper",
    accent: {
      waypointGradient: "linear-gradient(180deg, #10b981 0%, #059669 60%, #047857 100%)",
      cardBorderTop: "border-t-4 border-t-[#059669]",
      titleColor: "text-[#065f46]",
      metricClass: "bg-[#d1fae5] border-[#34d399] text-[#065f46]",
      bulletColor: "text-[#059669]",
      photoBorder: "border-2 border-[#10b981]",
    },
  },
  {
    id: "toronto",
    year: "2025",
    shortLabel: "City of Toronto",
    period: "Jan 2025 – Apr 2025",
    category: "Co-op",
    role: "Technical Trainee",
    organization: "City of Toronto — IT Strategic & Emergency Planning",
    metric: "98% Faster Pipeline (30 min → 30 sec)",
    highlights: [
      "Accelerated an MS Access-to-JSON export pipeline by 98%, cutting runtime from 30 minutes to 30 seconds across a 3,000+ record database.",
      "Engineered a Python and Excel VBA auditing tool for automated report validation and supported QA testing across ~60 test cases on a 70,000+ record system.",
      "Delivered two IT presentations to 140+ staff (97% satisfaction rate) and improved budgeting for a $25M+ system via structured market analysis.",
    ],
    tools: ["Python", "Excel VBA", "SQL", "JSON", "QA Testing", "MS Access"],
    photo: "/media/pixel-background.png",
    photoCaption: "City of Toronto — IT Strategic & Emergency Planning",
    accent: {
      waypointGradient: "linear-gradient(180deg, #3c8cf8 0%, #0055e5 60%, #0041b8 100%)",
      cardBorderTop: "border-t-4 border-t-[#0055e5]",
      titleColor: "text-[#0a246a]",
      metricClass: "bg-[#dbeafe] border-[#60a5fa] text-[#1e3a8a]",
      bulletColor: "text-[#0054e3]",
      photoBorder: "border-2 border-[#3c8cf8]",
    },
  },
  {
    id: "unity-ed",
    year: "2025–26",
    shortLabel: "Unity ED",
    period: "Feb 2025 – Mar 2026",
    category: "Leadership",
    role: "Co-Executive Enterprise Manager",
    organization: "Unity ED, Enactus Laurier",
    metric: "16-Person Team • 100+ Hrs Research",
    highlights: [
      "Restructured organizational delivery across a 16-person team, restarting educational game development via Agile sprints, PR code reviews, and issue templates.",
      "Authored a 10-page Software Design Overview backed by 100+ hours of research and a tracker aligning technical and non-technical contributors.",
      "Designed a custom software-development lifecycle modeled after IBM subsidiary practices while upholding PIPEDA data security.",
    ],
    tools: ["Agile/Scrum", "Git/GitHub", "PR Code Reviews", "Jira", "PIPEDA"],
    photo: "/media/pixel-background.png",
    photoCaption: "Unity ED — 16-Person Game Dev & SDLC",
    accent: {
      waypointGradient: "linear-gradient(180deg, #f59e0b 0%, #d97706 60%, #b45309 100%)",
      cardBorderTop: "border-t-4 border-t-[#d97706]",
      titleColor: "text-[#78350f]",
      metricClass: "bg-[#fef3c7] border-[#fbbf24] text-[#78350f]",
      bulletColor: "text-[#d97706]",
      photoBorder: "border-2 border-[#f59e0b]",
    },
  },
  {
    id: "tti",
    year: "2025",
    shortLabel: "TTI / Milwaukee",
    period: "Sep 2025 – Dec 2025",
    category: "Co-op",
    role: "Demand Planner",
    organization: "TTI Canada / Milwaukee Tool",
    metric: "4 hrs → 30 sec Automation • 300+ SKUs",
    highlights: [
      "Reduced warehouse data-gathering runtime from up to 4 hours to 30 seconds per warehouse by engineering an Excel VBA tool and Oracle/VBA SOP.",
      "Forecasted demand across 300+ SKUs daily in Oracle and Power BI while processing thousands of product records with Sales and Marketing.",
      "Troubleshot technical and Microsoft Office workflows for 10 peer co-op students to maintain operational throughput and accuracy.",
    ],
    tools: ["Oracle", "Power BI", "Excel VBA", "SOP Documentation"],
    photo: "/media/pixel-background.png",
    photoCaption: "TTI Canada / Milwaukee Tool — Demand Planning",
    accent: {
      waypointGradient: "linear-gradient(180deg, #ef4444 0%, #dc2626 60%, #991b1b 100%)",
      cardBorderTop: "border-t-4 border-t-[#dc2626]",
      titleColor: "text-[#7f1d1d]",
      metricClass: "bg-[#fee2e2] border-[#f87171] text-[#7f1d1d]",
      bulletColor: "text-[#dc2626]",
      photoBorder: "border-2 border-[#ef4444]",
    },
  },
  {
    id: "casehacks",
    year: "2025–Now",
    shortLabel: "CaseHacks",
    period: "Nov 2025 – Present",
    category: "Operations",
    role: "VP of Operations",
    organization: "CaseHacks",
    metric: "~150 Attendees • Scotiabank VIP Host",
    highlights: [
      "Directed end-to-end event operations for ~150 attendees, coordinating room bookings, safety protocols, AV production, photography, and bulk catering with dietary accommodations.",
      "Personally hosted VIP panelists (including senior leaders from Scotiabank) and served as event host.",
      "Stepped in with calm, decisive leadership during live operational issues to de-escalate stressed VPs and keep cross-functional execution on track.",
    ],
    tools: ["Event Operations", "VIP Hosting", "AV & Logistics", "Crisis Leadership"],
    photo: "/media/pixel-background.png",
    photoCaption: "CaseHacks — 150-Attendee Event Operations",
    accent: {
      waypointGradient: "linear-gradient(180deg, #8b5cf6 0%, #6d28d9 60%, #4c1d95 100%)",
      cardBorderTop: "border-t-4 border-t-[#6d28d9]",
      titleColor: "text-[#4c1d95]",
      metricClass: "bg-[#ede9fe] border-[#a78bfa] text-[#4c1d95]",
      bulletColor: "text-[#6d28d9]",
      photoBorder: "border-2 border-[#8b5cf6]",
    },
  },
  {
    id: "monologix",
    year: "2026",
    shortLabel: "Monologix",
    period: "Sep 2026 – Present",
    category: "Co-op / Sales",
    role: "Business Development Representative (BDR)",
    organization: "Monologix",
    metric: "~$85K Projected Rev • 40+ Demos Booked",
    highlights: [
      "Generated ~$85,000 in projected revenue across 4+ closed accounts (Island Honey Wine Co., Shangri-La, Planet Bee, Riptide Watersports, plus Toronto Breeze Yachts onboarding) via outbound cold calling and email outreach.",
      "Booked 40+ product demos (averaging 0.77 demos/day over the first 44 days, peaking at 4 demos/day, fastest booking in 1:16).",
      "Built an AI email outreach skill, ran TAM market research across Canadian marinas/watersports/agri-tourism, led solo product demos, spotted website FAQ bugs for QA, and assisted the dev team with client onboarding.",
    ],
    tools: ["Salesforce CRM", "AI Email Skill", "TAM Research", "Product Demos", "Client Onboarding"],
    photo: "/media/pixel-background.png",
    photoCaption: "Monologix — B2B Demos & AI Outreach",
    accent: {
      waypointGradient: "linear-gradient(180deg, #06b6d4 0%, #0891b2 60%, #0e7490 100%)",
      cardBorderTop: "border-t-4 border-t-[#0891b2]",
      titleColor: "text-[#155e75]",
      metricClass: "bg-[#cffafe] border-[#22d3ee] text-[#155e75]",
      bulletColor: "text-[#0891b2]",
      photoBorder: "border-2 border-[#06b6d4]",
    },
  },
];

const CATEGORY_STYLES: Record<RoadmapStop["category"], string> = {
  "Finance & Tech": "bg-[#d1fae5] text-[#065f46] border-[#6ee7b7]",
  "Co-op": "bg-[#dbeafe] text-[#1e3a8a] border-[#93c5fd]",
  Leadership: "bg-[#fef3c7] text-[#78350f] border-[#fcd34d]",
  Operations: "bg-[#ede9fe] text-[#4c1d95] border-[#c4b5fd]",
  "Co-op / Sales": "bg-[#cffafe] text-[#155e75] border-[#67e8f9]",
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
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-[3px] text-white border border-[#003c74]"
        style={{
          background:
            "linear-gradient(90deg, #065f46 0%, #0054e3 45%, #6d28d9 100%)",
        }}
      >
        <div>
          <h1 className="text-sm @sm:text-base font-bold tracking-tight [text-shadow:1px_1px_1px_rgba(0,0,0,0.55)]">
            Employment Roadmap (2024 – 2026)
          </h1>
          <p className="text-[11px] text-blue-100">
            Finance, IT &amp; Automation, Engineering Leadership, Operations &amp; B2B Tech Sales
          </p>
        </div>

        <span className="text-[11px] bg-black/30 border border-white/35 px-2 py-0.5 rounded-[2px] text-white">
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
              {stop.year} • {stop.shortLabel}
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
                    className="win98-bevel w-full py-1 px-1 text-center text-[11px] font-bold text-white rounded-[3px] border border-black/30 [text-shadow:1px_1px_1px_rgba(0,0,0,0.45)]"
                    style={{ background: stop.accent.waypointGradient }}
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
                <div
                  className={`flex-1 win98-bevel bg-[#ece9d8] p-2.5 space-y-2 mb-1 ${stop.accent.cardBorderTop}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#d0ccc0] pb-1.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className={`text-xs @sm:text-sm font-bold ${stop.accent.titleColor}`}>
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
                      <span
                        className={`text-[11px] font-bold border px-1.5 py-0.5 rounded-[2px] ${stop.accent.metricClass}`}
                      >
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
                          <span className={`${stop.accent.bulletColor} font-bold mt-0.5`}>
                            ▸
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Job Photo Area */}
                    <div className="w-full @md:w-44 shrink-0 win98-bevel bg-[#d4d0c8] p-1.5 flex flex-col gap-1">
                      <div
                        className={`win98-inset aspect-[4/3] w-full bg-zinc-900 overflow-hidden ${stop.accent.photoBorder}`}
                      >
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
      <div className="win98-inset bg-[#ece9d8] px-2.5 py-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-700">
        <span>
          Showing {visibleStops.length} of {ROADMAP_STOPS.length} roles (2024–2026)
        </span>
        <span>Software, BI, Operations &amp; B2B Sales • Ready</span>
      </div>
    </div>
  );
}
