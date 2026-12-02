"use client";

import { useState } from "react";
import { HiChevronDoubleLeft, HiChevronDoubleRight } from "react-icons/hi2";
import { Carousel, useCarousel } from "@/app/_computerScreen/components/carousel-base";

interface ProjectPhoto {
  src: string;
  caption: string;
}

interface ProjectItem {
  id: string;
  tabLabel: string;
  title: string;
  subtitle: string;
  date: string;
  highlight: string;
  summary: string;
  details: string[];
  stack: string[];
  photos: ProjectPhoto[];
}

// ============================================================================
// VERIFIED PROJECTS — Edit captions or swap /media/pixel-background.png later
// ============================================================================
const PROJECTS: ProjectItem[] = [
  {
    id: "verifai",
    tabLabel: "1. VerifAI",
    title: "VerifAI — SpurHacks 2025",
    subtitle: "Full-Stack AI Video Legitimacy Analyzer",
    date: "June 2025",
    highlight: "36-Hr Build • 900+ Hackers",
    summary:
      "Shipped a full-stack AI video analyzer in 36 hours at SpurHacks 2025 to verify online video legitimacy using Google's Gemini API.",
    details: [
      "Integrated Google Gemini API video analysis with a Node.js backend and React frontend.",
      "Designed a streamlined submission and credibility breakdown flow under a 36-hour hackathon deadline.",
    ],
    stack: ["React", "Node.js", "Gemini API", "REST APIs", "Cursor"],
    photos: [
      { src: "/media/pixel-background.png", caption: "Main upload & video verification dashboard" },
      { src: "/media/pixel-background.png", caption: "Gemini API legitimacy breakdown & confidence view" },
      { src: "/media/pixel-background.png", caption: "SpurHacks 2025 live demo & pipeline architecture" },
    ],
  },
  {
    id: "homelab",
    tabLabel: "2. Home Lab Server",
    title: "Home Lab Media & Game Server",
    subtitle: "Containerized Linux Infrastructure on Repurposed Hardware",
    date: "January 2025",
    highlight: "10+ Concurrent Users",
    summary:
      "Containerized a Linux home server supporting 10+ concurrent Minecraft and Jellyfin users on a 15-year-old laptop.",
    details: [
      "Automated Docker & Docker Compose container lifecycle and maintenance with Bash scripts.",
      "Configured Tailscale VPN mesh access and host firewall rules for secure remote play and streaming.",
    ],
    stack: ["Linux", "Fedora", "Docker", "Docker Compose", "Bash", "Tailscale VPN"],
    photos: [
      { src: "/media/pixel-background.png", caption: "Docker Compose stack running Jellyfin & Minecraft" },
      { src: "/media/pixel-background.png", caption: "Tailscale VPN topology & firewall routing setup" },
      { src: "/media/pixel-background.png", caption: "Bash automation scripts & resource monitor" },
    ],
  },
  {
    id: "finance-app",
    tabLabel: "3. Finance App",
    title: "Personal Finance App",
    subtitle: "Automated Expense Tracking & Budget Management",
    date: "2025",
    highlight: "Daily-Use Tracker",
    summary:
      "Built a daily-use personal finance application to automate personal expense categorization and monthly budget tracking.",
    details: [
      "Streamlined quick daily expense logging and recurring budget summaries.",
      "Accelerated feature iteration and edge-case testing with GitHub Copilot.",
    ],
    stack: ["TypeScript", "React", "GitHub Copilot"],
    photos: [
      { src: "/media/pixel-background.png", caption: "Monthly expense summary & category breakdown" },
      { src: "/media/pixel-background.png", caption: "Quick-entry ledger & budget target view" },
    ],
  },
];

function PhotoStatusStrip({ photos }: { photos: ProjectPhoto[] }) {
  const { selectedIndex } = useCarousel();
  const current = photos[selectedIndex] ?? photos[0];

  return (
    <div className="win98-inset bg-[#d4d0c8] px-2 py-1 flex items-center justify-between gap-2 text-[11px]">
      <span className="text-black font-bold truncate">
        {current?.caption ?? "Project screenshot"}
      </span>
      <span className="shrink-0 font-semibold text-[#003c74] bg-white win98-inset px-1.5 py-0.5 text-[10px]">
        Photo {selectedIndex + 1} / {photos.length}
      </span>
    </div>
  );
}

export default function ProjectsPage() {
  const [projectIndex, setProjectIndex] = useState(0);
  const activeProject = PROJECTS[projectIndex];

  const prevProject = () => {
    setProjectIndex((prev) => (prev - 1 + PROJECTS.length) % PROJECTS.length);
  };

  const nextProject = () => {
    setProjectIndex((prev) => (prev + 1) % PROJECTS.length);
  };

  return (
    <div className="@container w-full bg-[#ece9d8] text-black win98-bevel p-2 space-y-2.5">
      {/* ================= XP EXPLORER HEADER BAR ================= */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[3px] text-white border border-[#003c74]"
        style={{
          background: "linear-gradient(90deg, #0a246a 0%, #1c59b8 60%, #4b8fe2 100%)",
        }}
      >
        <div className="min-w-0">
          <h1 className="text-sm @sm:text-base font-bold tracking-tight [text-shadow:1px_1px_1px_#001644]">
            Projects Showcase
          </h1>
          <p className="text-[11px] text-blue-100">
            Selected software, infrastructure &amp; hackathon builds
          </p>
        </div>

        {/* Project Carousel Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] bg-[#002d73] border border-white/35 px-2 py-0.5 rounded-[2px] text-blue-100">
            Project {projectIndex + 1} of {PROJECTS.length}
          </span>
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={prevProject}
            className="win98-bevel bg-[#ece9d8] hover:bg-[#f6f4ea] text-black px-2.5 py-1 text-xs font-bold cursor-pointer"
          >
            &lt; Prev
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={nextProject}
            className="win98-bevel bg-[#ece9d8] hover:bg-[#f6f4ea] text-black px-2.5 py-1 text-xs font-bold cursor-pointer"
          >
            Next &gt;
          </button>
        </div>
      </div>

      {/* ================= CLASSIC XP FOLDER TAB STRIP ================= */}
      <div className="flex flex-wrap items-end gap-1 border-b-2 border-[#808080] px-1 pt-0.5">
        {PROJECTS.map((project, idx) => {
          const isActive = idx === projectIndex;
          return (
            <button
              key={project.id}
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => setProjectIndex(idx)}
              className={`px-3 py-1 text-xs rounded-t-[4px] border-t border-x cursor-pointer transition-colors ${
                isActive
                  ? "bg-white text-[#0a246a] font-bold border-[#808080] -mb-[2px] pb-1.5 shadow-[inset_0_2px_0_#e68b2c]"
                  : "bg-[#d8d4c4] hover:bg-[#e7e4d7] text-zinc-700 border-[#a5a194]"
              }`}
            >
              {project.tabLabel}
            </button>
          );
        })}
      </div>

      {/* ================= ACTIVE PROJECT CONTENT ================= */}
      <div className="bg-white win98-inset p-3 space-y-3">
        {/* Title & Metadata Row */}
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#d6d2c2] pb-2">
          <div className="space-y-0.5">
            <h2 className="text-base @sm:text-lg font-bold text-[#0a246a]">
              {activeProject.title}
            </h2>
            <p className="text-xs text-zinc-600 font-medium">{activeProject.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="win98-bevel bg-[#ece9d8] px-2 py-0.5 text-[11px] font-bold text-[#003c74]">
              {activeProject.highlight}
            </span>
            <span className="win98-inset bg-[#f7f6f0] px-2 py-0.5 text-[11px] text-zinc-700">
              {activeProject.date}
            </span>
          </div>
        </div>

        {/* Multi-Photo Carousel + Project Summary */}
        <div className="grid grid-cols-1 @lg:grid-cols-12 gap-3 items-start">
          {/* Left: Multi-Photo Gallery */}
          <div className="@lg:col-span-7 win98-bevel bg-[#d4d0c8] p-2 space-y-2">
            <Carousel.Root
              key={activeProject.id}
              opts={{ loop: true, watchDrag: false }}
              className="space-y-2"
            >
              <div className="relative win98-inset bg-black overflow-hidden">
                <Carousel.Content>
                  {activeProject.photos.map((photo, idx) => (
                    <Carousel.Item key={`${activeProject.id}-slide-${idx}`}>
                      <div className="relative aspect-[16/10] w-full bg-zinc-900">
                        <img
                          src={photo.src}
                          alt={`${activeProject.title} — ${photo.caption}`}
                          className="w-full h-full object-cover [image-rendering:pixelated]"
                        />
                        <span className="absolute top-2 left-2 bg-black/75 text-white text-[10px] px-1.5 py-0.5 border border-white/30">
                          Screenshot #{idx + 1}
                        </span>
                      </div>
                    </Carousel.Item>
                  ))}
                </Carousel.Content>

                <Carousel.PrevTrigger>
                  {({ isDisabled, onClick }) => (
                    <button
                      type="button"
                      disabled={isDisabled}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={onClick}
                      aria-label="Previous slide"
                      className="win98-bevel absolute left-1.5 top-1/2 -translate-y-1/2 z-10 w-7 h-8 flex items-center justify-center bg-[#ece9d8]/95 hover:bg-white text-black cursor-pointer disabled:opacity-40"
                    >
                      <HiChevronDoubleLeft className="w-3.5 h-3.5" />
                    </button>
                  )}
                </Carousel.PrevTrigger>

                <Carousel.NextTrigger>
                  {({ isDisabled, onClick }) => (
                    <button
                      type="button"
                      disabled={isDisabled}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={onClick}
                      aria-label="Next slide"
                      className="win98-bevel absolute right-1.5 top-1/2 -translate-y-1/2 z-10 w-7 h-8 flex items-center justify-center bg-[#ece9d8]/95 hover:bg-white text-black cursor-pointer disabled:opacity-40"
                    >
                      <HiChevronDoubleRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </Carousel.NextTrigger>
              </div>

              <PhotoStatusStrip photos={activeProject.photos} />

              {/* Clickable Multi-Photo Thumbnail Strip */}
              <Carousel.IndicatorGroup className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {activeProject.photos.map((photo, idx) => (
                  <Carousel.Indicator key={`${activeProject.id}-thumb-${idx}`} index={idx}>
                    {({ isSelected, onClick }) => (
                      <button
                        type="button"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={onClick}
                        title={photo.caption}
                        className={`relative shrink-0 w-16 aspect-[16/10] overflow-hidden cursor-pointer transition-all ${
                          isSelected
                            ? "ring-2 ring-[#0054e3] border border-white"
                            : "win98-inset opacity-75 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={photo.src}
                          alt={photo.caption}
                          className="w-full h-full object-cover [image-rendering:pixelated]"
                        />
                        <span className="absolute bottom-0 right-0 bg-black/75 text-white text-[9px] px-1 leading-tight">
                          {idx + 1}
                        </span>
                      </button>
                    )}
                  </Carousel.Indicator>
                ))}
              </Carousel.IndicatorGroup>
            </Carousel.Root>
          </div>

          {/* Right: Description & Stack */}
          <div className="@lg:col-span-5 flex flex-col justify-between gap-3">
            <div className="win98-inset bg-[#fbfaf6] p-2.5 space-y-2">
              <p className="text-xs @sm:text-[13px] leading-relaxed text-black">
                {activeProject.summary}
              </p>

              <ul className="space-y-1.5 border-t border-[#e3dfd0] pt-2">
                {activeProject.details.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 text-xs text-zinc-800 leading-snug">
                    <span className="text-[#0a246a] font-bold mt-0.5">▪</span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="win98-bevel bg-[#ece9d8] p-2 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#003c74]">
                Tech Stack
              </div>
              <div className="flex flex-wrap gap-1">
                {activeProject.stack.map((tech) => (
                  <span
                    key={tech}
                    className="win98-bevel bg-white px-2 py-0.5 text-[11px] font-medium text-black"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= CLASSIC XP STATUS BAR ================= */}
      <div className="win98-inset bg-[#ece9d8] px-2.5 py-1 flex items-center justify-between text-[11px] text-zinc-700">
        <span>Viewing: {activeProject.title}</span>
        <span>{activeProject.photos.length} photos loaded • Ready</span>
      </div>
    </div>
  );
}
