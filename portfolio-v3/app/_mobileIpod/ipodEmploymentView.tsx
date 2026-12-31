"use client";

import { useState } from "react";
import { IPOD_BTN, IPOD_CARD, IPOD_PILL } from "./ipodUi";

interface RoadmapStop {
  id: string;
  year: string;
  shortLabel: string;
  period: string;
  category: string;
  role: string;
  organization: string;
  metric: string;
  highlights: string[];
  tools: string[];
  photo: { src: string; caption: string };
}

const ROADMAP_STOPS: readonly RoadmapStop[] = [
  {
    id: "monologix",
    year: "2026",
    shortLabel: "Monologix",
    period: "Sep 2026 – Present",
    category: "Co-op / Sales",
    role: "Business Development Representative (BDR)",
    organization: "Monologix",
    metric: "$90K+ Pipelined Rev • 45 Demos Booked",
    highlights: [
      "Pipelined 6 new accounts representing an estimated $90,000+ in future revenue for SmartRez Booking, including a full start-to-finish client sale from initial cold call through solo demo and onboarding.",
      "Placed 2,238 outbound calls with 868 connects (39% rate), booking 45 product demos (5.18% conversion), independently leading 7+ live demos, and running 3 customer onboardings.",
      "Authored an AI-assisted Marina & Service Industry TAM report pitched to the CEO that helped launch a new marina servicing line in SmartRez, while advising the dev team on internal CRM improvements and agentic enterprise workflows.",
    ],
    tools: ["SmartRez Booking", "Internal CRM", "TAM Research", "Live Demos", "Client Onboarding"],
    photo: {
      src: "/media/employment/monologix.png",
      caption: "Monologix — SmartRez B2B Demos & Outreach",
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
    photo: {
      src: "/media/employment/casehacks.JPG",
      caption: "CaseHacks — 150-Attendee Event Operations",
    },
  },
  {
    id: "tti",
    year: "2025",
    shortLabel: "TTI",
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
    photo: {
      src: "/media/employment/milwaukee.jpg",
      caption: "TTI Canada / Milwaukee Tool — Demand Planning",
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
    photo: {
      src: "/media/employment/UnityEd.png",
      caption: "Unity ED — 16-Person Game Dev & SDLC",
    },
  },
  {
    id: "toronto",
    year: "2025",
    shortLabel: "Toronto",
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
    photo: {
      src: "/media/employment/toronto.jpeg",
      caption: "City of Toronto — IT Strategic & Emergency Planning",
    },
  },
  {
    id: "amplifier",
    year: "2024",
    shortLabel: "Amplifier",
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
    photo: {
      src: "/media/employment/amplifier.JPG",
      caption: "Amplifier Capital — Valuations & Python Scraper",
    },
  },
  {
    id: "toronto-lifeguard",
    year: "2018–23",
    shortLabel: "Lifeguard",
    period: "2018 – 2023",
    category: "Aquatics & Safety",
    role: "Lifeguard & Assistant Swim Instructor",
    organization: "City of Toronto — Aquatics",
    metric: "Niagara 2022 High Diving • 6m Depth / 10m Platform",
    highlights: [
      "Guarded an Olympic-sized pool requiring specialized training for 6m depth rescues and a 10m high diving platform, including guarding the Niagara 2022 Games high diving competition.",
      "Held National Lifeguard (NLS) and Standard First Aid / CPR-C certifications while assisting with swim instruction, supporting unhappy parents and concerned patrons with calm customer service, and fostering a positive environment for attendees.",
      "Improved staff morale by cleaning the entire staff room, setting up a refurbished toaster oven, and starting a communal snack tradition for the team.",
    ],
    tools: [
      "NLS Certified",
      "Standard First Aid / CPR-C",
      "6m Deep-Water & 10m Platform",
      "Customer Service",
      "Swim Instruction",
    ],
    photo: {
      src: "/media/employment/lifeguarding.jpg",
      caption: "City of Toronto — Olympic Pool & Niagara 2022 High Diving",
    },
  },
];

export default function IpodEmploymentView() {
  const [selectedStopId, setSelectedStopId] = useState<string>("all");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visibleStops =
    selectedStopId === "all"
      ? ROADMAP_STOPS
      : ROADMAP_STOPS.filter((stop) => stop.id === selectedStopId);

  const activeLightboxStop =
    lightboxIndex !== null ? ROADMAP_STOPS[lightboxIndex] ?? null : null;

  const stepLightbox = (delta: number) => {
    setLightboxIndex((prev) => {
      if (prev === null) return null;
      return (prev + delta + ROADMAP_STOPS.length) % ROADMAP_STOPS.length;
    });
  };

  return (
    <div className="relative bg-[#f4f4f5] text-[#18181b] min-h-full pb-3">
      {/* Horizontal Scrollable Filter Pills */}
      <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-[#d4d4d8] px-2.5 py-2 flex items-center gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => setSelectedStopId("all")}
          className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-semibold border cursor-pointer transition-colors ${
            selectedStopId === "all"
              ? "bg-gradient-to-b from-[#52525b] to-[#27272a] text-white border-[#18181b]"
              : "bg-gradient-to-b from-white to-[#e4e4e7] text-[#27272a] border-[#a1a1aa]"
          }`}
        >
          All ({ROADMAP_STOPS.length})
        </button>
        {ROADMAP_STOPS.map((stop) => {
          const isActive = selectedStopId === stop.id;
          return (
            <button
              key={stop.id}
              type="button"
              onClick={() => setSelectedStopId(stop.id)}
              className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-semibold border cursor-pointer transition-colors ${
                isActive
                  ? "bg-gradient-to-b from-[#52525b] to-[#27272a] text-white border-[#18181b]"
                  : "bg-gradient-to-b from-white to-[#e4e4e7] text-[#27272a] border-[#a1a1aa]"
              }`}
            >
              {stop.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Role Cards */}
      <div className="p-2.5 space-y-2.5">
        {visibleStops.map((stop) => {
          const allIndex = ROADMAP_STOPS.findIndex((s) => s.id === stop.id);
          return (
            <div key={stop.id} className={`${IPOD_CARD} p-3 space-y-2`}>
              <div className="flex items-start justify-between gap-2 border-b border-[#e4e4e7] pb-2">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#27272a] text-white px-2 py-0.5 text-[9.5px] font-semibold tabular-nums">
                      {stop.year}
                    </span>
                    <span className={IPOD_PILL}>{stop.category}</span>
                  </div>
                  <h2 className="text-[13px] font-bold text-[#18181b] leading-snug pt-0.5">
                    {stop.role}
                  </h2>
                  <p className="text-[11px] font-medium text-[#52525b]">
                    {stop.organization}
                  </p>
                  <p className="text-[10px] text-[#71717a]">{stop.period}</p>
                </div>
              </div>

              <div className="rounded-[5px] bg-[#f4f4f5] border border-[#e4e4e7] px-2 py-1 text-[10.5px] font-semibold text-[#18181b]">
                {stop.metric}
              </div>

              <ul className="space-y-1.5">
                {stop.highlights.map((bullet, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-1.5 text-[11px] text-[#3f3f46] leading-snug"
                  >
                    <span className="text-[#71717a] mt-0.5">•</span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => setLightboxIndex(allIndex)}
                className="w-full text-left rounded-[6px] overflow-hidden border border-[#d4d4d8] bg-[#f4f4f5] hover:border-[#71717a] transition-colors cursor-pointer"
              >
                <div className="relative aspect-[16/10] w-full bg-[#18181b]">
                  <img
                    src={stop.photo.src}
                    alt={stop.photo.caption}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1.5 right-1.5 rounded-full bg-white/90 text-[#18181b] border border-black/20 px-2 py-0.5 text-[9.5px] font-semibold shadow-sm">
                    Tap to expand
                  </span>
                </div>
                <div className="px-2 py-1 text-[10px] text-[#52525b] truncate">
                  {stop.photo.caption}
                </div>
              </button>

              <div className="flex flex-wrap gap-1 pt-0.5">
                {stop.tools.map((tool) => (
                  <span key={tool} className={IPOD_PILL}>
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* In-LCD White/Grey Photo Modal */}
      {activeLightboxStop && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${activeLightboxStop.organization} photo`}
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-[9500] bg-black/75 backdrop-blur-[1px] flex items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] rounded-[10px] overflow-hidden border border-[#a1a1aa] bg-white shadow-2xl"
          >
            <div
              className="px-3 py-1.5 border-b border-[#d4d4d8] flex items-center justify-between gap-2"
              style={{
                background:
                  "linear-gradient(180deg, #fafafa 0%, #ececef 50%, #e1e1e5 51%, #ededf0 100%)",
              }}
            >
              <span className="text-[11px] font-bold text-[#18181b] truncate">
                {activeLightboxStop.organization}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className={`${IPOD_BTN} px-2.5 py-0.5 text-[10px] font-semibold shrink-0`}
              >
                Done
              </button>
            </div>

            <div className="relative bg-[#18181b] flex items-center justify-center">
              <img
                src={activeLightboxStop.photo.src}
                alt={activeLightboxStop.photo.caption}
                className="w-full max-h-[55vh] object-contain"
              />
            </div>

            <div className="p-2.5 space-y-2 bg-[#f4f4f5] border-t border-[#d4d4d8]">
              <p className="text-[11px] font-medium text-[#27272a] leading-snug">
                {activeLightboxStop.photo.caption}
              </p>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => stepLightbox(-1)}
                  className={`${IPOD_BTN} px-3 py-1 text-[10.5px] font-semibold`}
                >
                  ‹ Prev
                </button>
                <span className="text-[10px] font-semibold text-[#71717a] tabular-nums">
                  {lightboxIndex + 1} / {ROADMAP_STOPS.length}
                </span>
                <button
                  type="button"
                  onClick={() => stepLightbox(1)}
                  className={`${IPOD_BTN} px-3 py-1 text-[10.5px] font-semibold`}
                >
                  Next ›
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
