"use client";

import { useEffect, useState } from "react";
import {
  HiChevronDoubleLeft,
  HiChevronDoubleRight,
  HiMagnifyingGlassPlus,
  HiXMark,
} from "react-icons/hi2";

interface StopAccent {
  waypointColor: string;
  cardBorderTop: string;
  titleColor: string;
  metricClass: string;
  bulletColor: string;
  photoBorder: string;
}

interface StopPhoto {
  src: string;
  caption: string;
}

interface RoadmapStop {
  id: string;
  year: string;
  shortLabel: string;
  period: string;
  category:
    | "Finance & Tech"
    | "Co-op"
    | "Leadership"
    | "Operations"
    | "Co-op / Sales"
    | "Aquatics & Safety";
  role: string;
  organization: string;
  metric: string;
  highlights: string[];
  tools: string[];
  photos: StopPhoto[];
  accent: StopAccent;
}

// ============================================================================
// VERIFIED EMPLOYMENT ROADMAP — 7 roles (2018–2026)
// Swap /media/osScreen/pixel-background.png with real photos whenever ready
// ============================================================================
const ROADMAP_STOPS: RoadmapStop[] = [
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
    photos: [
      {
        src: "/media/employment/monologix.jpg",
        caption: "Monologix — SmartRez B2B Demos & Outreach",
      },
    ],
    accent: {
      waypointColor: "#0891b2",
      cardBorderTop: "border-t-4 border-t-[#0891b2]",
      titleColor: "text-[#155e75]",
      metricClass: "bg-[#cffafe] border-[#22d3ee] text-[#155e75]",
      bulletColor: "text-[#0891b2]",
      photoBorder: "border-2 border-[#06b6d4]",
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
    photos: [
      {
        src: "/media/employment/casehacks.JPG",
        caption: "CaseHacks — 150-Attendee Event Operations",
      },
    ],
    accent: {
      waypointColor: "#6d28d9",
      cardBorderTop: "border-t-4 border-t-[#6d28d9]",
      titleColor: "text-[#4c1d95]",
      metricClass: "bg-[#ede9fe] border-[#a78bfa] text-[#4c1d95]",
      bulletColor: "text-[#6d28d9]",
      photoBorder: "border-2 border-[#8b5cf6]",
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
    photos: [
      {
        src: "/media/employment/milwaukee.jpg",
        caption: "TTI Canada / Milwaukee Tool — Demand Planning",
      },
    ],
    accent: {
      waypointColor: "#dc2626",
      cardBorderTop: "border-t-4 border-t-[#dc2626]",
      titleColor: "text-[#7f1d1d]",
      metricClass: "bg-[#fee2e2] border-[#f87171] text-[#7f1d1d]",
      bulletColor: "text-[#dc2626]",
      photoBorder: "border-2 border-[#ef4444]",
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
    photos: [
      {
        src: "/media/employment/UnityEd.png",
        caption: "Unity ED — 16-Person Game Dev & SDLC",
      },
    ],
    accent: {
      waypointColor: "#d97706",
      cardBorderTop: "border-t-4 border-t-[#d97706]",
      titleColor: "text-[#78350f]",
      metricClass: "bg-[#fef3c7] border-[#fbbf24] text-[#78350f]",
      bulletColor: "text-[#d97706]",
      photoBorder: "border-2 border-[#f59e0b]",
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
    photos: [
      {
        src: "/media/employment/toronto.jpeg",
        caption: "City of Toronto — IT Strategic & Emergency Planning",
      },
    ],
    accent: {
      waypointColor: "#0055e5",
      cardBorderTop: "border-t-4 border-t-[#0055e5]",
      titleColor: "text-[#0a246a]",
      metricClass: "bg-[#dbeafe] border-[#60a5fa] text-[#1e3a8a]",
      bulletColor: "text-[#0054e3]",
      photoBorder: "border-2 border-[#3c8cf8]",
    },
  },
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
    photos: [
      {
        src: "/media/employment/amplifier.JPG",
        caption: "Amplifier Capital — Valuations & Python Scraper",
      },
    ],
    accent: {
      waypointColor: "#059669",
      cardBorderTop: "border-t-4 border-t-[#059669]",
      titleColor: "text-[#065f46]",
      metricClass: "bg-[#d1fae5] border-[#34d399] text-[#065f46]",
      bulletColor: "text-[#059669]",
      photoBorder: "border-2 border-[#10b981]",
    },
  },
  {
    id: "toronto-lifeguard",
    year: "2018–23",
    shortLabel: "Lifeguarding",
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
    photos: [
      {
        src: "/media/employment/lifeguarding.jpg",
        caption: "City of Toronto — Olympic Pool & Niagara 2022 High Diving",
      },
    ],
    accent: {
      waypointColor: "#0284c7",
      cardBorderTop: "border-t-4 border-t-[#0284c7]",
      titleColor: "text-[#0c4a6e]",
      metricClass: "bg-[#e0f2fe] border-[#38bdf8] text-[#0c4a6e]",
      bulletColor: "text-[#0284c7]",
      photoBorder: "border-2 border-[#0ea5e9]",
    },
  },
];

const CATEGORY_STYLES: Record<RoadmapStop["category"], string> = {
  "Finance & Tech": "bg-[#d1fae5] text-[#065f46] border-[#6ee7b7]",
  "Co-op": "bg-[#dbeafe] text-[#1e3a8a] border-[#93c5fd]",
  Leadership: "bg-[#fef3c7] text-[#78350f] border-[#fcd34d]",
  Operations: "bg-[#ede9fe] text-[#4c1d95] border-[#c4b5fd]",
  "Co-op / Sales": "bg-[#cffafe] text-[#155e75] border-[#67e8f9]",
  "Aquatics & Safety": "bg-[#e0f2fe] text-[#0369a1] border-[#7dd3fc]",
};

interface GalleryPhotoItem {
  stopId: string;
  photoIndex: number;
  role: string;
  organization: string;
  period: string;
  src: string;
  caption: string;
  photoBorder: string;
}

const ALL_GALLERY_ITEMS: GalleryPhotoItem[] = ROADMAP_STOPS.flatMap((stop) =>
  stop.photos.map((photo, photoIndex) => ({
    stopId: stop.id,
    photoIndex,
    role: stop.role,
    organization: stop.organization,
    period: stop.period,
    src: photo.src,
    caption: photo.caption,
    photoBorder: stop.accent.photoBorder,
  }))
);

export default function EmploymentPage() {
  const [selectedStopId, setSelectedStopId] = useState<string>("all");
  const [lightbox, setLightbox] = useState<{
    stopId: string;
    scope: "role" | "all";
    index: number;
  } | null>(null);

  const visibleStops =
    selectedStopId === "all"
      ? ROADMAP_STOPS
      : ROADMAP_STOPS.filter((stop) => stop.id === selectedStopId);

  const activeItems: GalleryPhotoItem[] = lightbox
    ? lightbox.scope === "role"
      ? ALL_GALLERY_ITEMS.filter((item) => item.stopId === lightbox.stopId)
      : ALL_GALLERY_ITEMS
    : [];

  const activeIndex =
    lightbox && activeItems.length > 0
      ? ((lightbox.index % activeItems.length) + activeItems.length) % activeItems.length
      : 0;
  const activeItem = activeItems[activeIndex];
  const activeStopRoleCount = lightbox
    ? ROADMAP_STOPS.find((s) => s.id === lightbox.stopId)?.photos.length ?? 0
    : 0;

  const openPhotoViewer = (stop: RoadmapStop) => {
    if (stop.photos.length > 1) {
      setLightbox({ stopId: stop.id, scope: "role", index: 0 });
      return;
    }
    const allIdx = ALL_GALLERY_ITEMS.findIndex((item) => item.stopId === stop.id);
    setLightbox({
      stopId: stop.id,
      scope: "all",
      index: allIdx >= 0 ? allIdx : 0,
    });
  };

  const stepLightbox = (delta: number) => {
    setLightbox((prev) => {
      if (!prev) return prev;
      const items =
        prev.scope === "role"
          ? ALL_GALLERY_ITEMS.filter((item) => item.stopId === prev.stopId)
          : ALL_GALLERY_ITEMS;
      if (items.length <= 1) return prev;
      const nextIndex = (prev.index + delta + items.length) % items.length;
      return {
        ...prev,
        stopId: items[nextIndex].stopId,
        index: nextIndex,
      };
    });
  };

  const switchScope = (nextScope: "role" | "all") => {
    setLightbox((prev) => {
      if (!prev || prev.scope === nextScope || !activeItem) return prev;
      if (nextScope === "all") {
        const allIdx = ALL_GALLERY_ITEMS.findIndex(
          (item) =>
            item.stopId === activeItem.stopId &&
            item.photoIndex === activeItem.photoIndex
        );
        return {
          stopId: activeItem.stopId,
          scope: "all",
          index: allIdx >= 0 ? allIdx : 0,
        };
      }
      return {
        stopId: activeItem.stopId,
        scope: "role",
        index: activeItem.photoIndex,
      };
    });
  };

  useEffect(() => {
    if (!lightbox) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightbox(null);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepLightbox(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepLightbox(1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightbox]);

  return (
    <div className="@container relative w-full bg-[#ece9d8] text-black win98-bevel p-2 space-y-2.5">
      {/* ================= XP ROADMAP HEADER ================= */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-[3px] text-white border border-[#003c74]"
        style={{ backgroundColor: "#0054e3" }}
      >
        <div>
          <h1 className="text-sm @sm:text-base font-bold tracking-tight [text-shadow:1px_1px_1px_rgba(0,0,0,0.55)]">
            Employment Roadmap (2018 – 2026)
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
                    style={{ backgroundColor: stop.accent.waypointColor }}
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
                    {(() => {
                      const leadPhoto = stop.photos[0];
                      const isPixelPlaceholder = leadPhoto.src.includes("pixel-background");
                      return (
                        <button
                          type="button"
                          onClick={() => openPhotoViewer(stop)}
                          onMouseDown={(e) => e.stopPropagation()}
                          aria-label={`Expand photo for ${stop.organization}: ${leadPhoto.caption}`}
                          className="group cursor-pointer text-left w-full @md:w-64 @lg:w-72 shrink-0 win98-bevel bg-[#d4d0c8] hover:bg-[#dedad2] p-1.5 flex flex-col gap-1.5 transition-colors"
                        >
                          <div
                            className={`relative win98-inset aspect-[4/3] w-full bg-zinc-900 overflow-hidden ${stop.accent.photoBorder}`}
                          >
                            <img
                              src={leadPhoto.src}
                              alt={leadPhoto.caption}
                              className={`w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03] ${
                                isPixelPlaceholder ? "[image-rendering:pixelated]" : ""
                              }`}
                            />
                            <span className="pointer-events-none absolute top-1.5 right-1.5 inline-flex items-center gap-1 bg-black/75 text-white px-1.5 py-0.5 text-[10px] font-semibold opacity-85 group-hover:opacity-100 transition-opacity">
                              <HiMagnifyingGlassPlus className="w-3 h-3" />
                              Expand
                            </span>
                            {stop.photos.length > 1 && (
                              <span className="pointer-events-none absolute bottom-1.5 right-1.5 bg-[#0a246a]/90 text-white border border-white/40 px-1.5 py-0.5 text-[10px] font-bold">
                                +{stop.photos.length - 1} more ({stop.photos.length})
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-center text-zinc-800 font-medium leading-tight">
                            {leadPhoto.caption}
                          </span>
                        </button>
                      );
                    })()}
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
          Showing {visibleStops.length} of {ROADMAP_STOPS.length} roles (2018–2026)
        </span>
        <span>Software, BI, Operations &amp; B2B Sales • Ready</span>
      </div>

      {/* ================= EXPANDED PHOTO CAROUSEL MODAL ================= */}
      {lightbox && activeItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${activeItem.organization} photo viewer`}
          onClick={() => setLightbox(null)}
          onMouseDown={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 @sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full max-w-2xl win98-bevel bg-[#ece9d8] text-black flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Modal Title Bar */}
            <div className="bg-[#0a246a] text-white px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold truncate">
                  {activeItem.organization} — {activeItem.role}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => switchScope("role")}
                  onMouseDown={(e) => e.stopPropagation()}
                  className={`cursor-pointer px-2 py-0.5 text-[10px] font-bold win98-bevel ${
                    lightbox.scope === "role"
                      ? "bg-[#ece9d8] text-black"
                      : "bg-[#d4d0c8] text-zinc-700 hover:bg-[#e4e1d8]"
                  }`}
                >
                  This Role ({activeStopRoleCount})
                </button>
                <button
                  type="button"
                  onClick={() => switchScope("all")}
                  onMouseDown={(e) => e.stopPropagation()}
                  className={`cursor-pointer px-2 py-0.5 text-[10px] font-bold win98-bevel ${
                    lightbox.scope === "all"
                      ? "bg-[#ece9d8] text-black"
                      : "bg-[#d4d0c8] text-zinc-700 hover:bg-[#e4e1d8]"
                  }`}
                >
                  All Roles ({ALL_GALLERY_ITEMS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  onMouseDown={(e) => e.stopPropagation()}
                  aria-label="Close photo viewer"
                  className="cursor-pointer ml-1 w-5 h-5 win98-bevel bg-[#d4d0c8] hover:bg-[#e5534b] hover:text-white text-black flex items-center justify-center"
                >
                  <HiXMark className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Main Image Stage */}
            <div className="p-2 space-y-2 bg-[#d4d0c8]">
              <div
                className={`relative win98-inset bg-zinc-950 flex items-center justify-center overflow-hidden ${activeItem.photoBorder}`}
              >
                <img
                  src={activeItem.src}
                  alt={activeItem.caption}
                  className={`max-h-[55vh] w-full object-contain ${
                    activeItem.src.includes("pixel-background")
                      ? "[image-rendering:pixelated]"
                      : ""
                  }`}
                />

                {activeItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => stepLightbox(-1)}
                      onMouseDown={(e) => e.stopPropagation()}
                      aria-label="Previous photo"
                      className="cursor-pointer absolute left-2 top-1/2 -translate-y-1/2 win98-bevel bg-[#ece9d8]/90 hover:bg-white text-black px-2 py-1.5 text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <HiChevronDoubleLeft className="w-3.5 h-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => stepLightbox(1)}
                      onMouseDown={(e) => e.stopPropagation()}
                      aria-label="Next photo"
                      className="cursor-pointer absolute right-2 top-1/2 -translate-y-1/2 win98-bevel bg-[#ece9d8]/90 hover:bg-white text-black px-2 py-1.5 text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      Next
                      <HiChevronDoubleRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>

              {/* Caption & Period Bar */}
              <div className="win98-inset bg-[#f9f8f4] px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-zinc-900">
                  {activeItem.caption}
                </span>
                <span className="text-zinc-600 font-medium">
                  {activeItem.period} • {activeIndex + 1} / {activeItems.length}
                </span>
              </div>

              {/* Thumbnail Strip */}
              {activeItems.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {activeItems.map((item, idx) => {
                    const isCurrent = idx === activeIndex;
                    return (
                      <button
                        key={`${item.stopId}-${item.photoIndex}`}
                        type="button"
                        onClick={() =>
                          setLightbox((prev) =>
                            prev
                              ? { ...prev, stopId: item.stopId, index: idx }
                              : prev
                          )
                        }
                        onMouseDown={(e) => e.stopPropagation()}
                        title={`${item.organization}: ${item.caption}`}
                        className={`cursor-pointer shrink-0 w-16 h-12 p-0.5 win98-bevel transition-all ${
                          isCurrent
                            ? "bg-[#0a246a] ring-2 ring-[#0a246a]"
                            : "bg-[#ece9d8] opacity-75 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={item.src}
                          alt={item.caption}
                          className={`w-full h-full object-cover ${
                            item.src.includes("pixel-background")
                              ? "[image-rendering:pixelated]"
                              : ""
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
