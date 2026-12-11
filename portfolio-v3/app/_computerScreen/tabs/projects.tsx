"use client";

import { useState } from "react";
import { HiChevronDoubleLeft, HiChevronDoubleRight } from "react-icons/hi2";
import { Carousel, useCarousel } from "@/app/_computerScreen/components/carousel-base";

interface ProjectPhoto {
  src: string;
  caption: string;
}

interface ProjectAccent {
  headerColor: string;
  tabHighlight: string;
  titleColor: string;
  highlightClass: string;
  bulletColor: string;
  thumbRing: string;
  stackChipClass: string;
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
  links?: { label: string; href: string }[];
  accent: ProjectAccent;
  photos: ProjectPhoto[];
}

// ============================================================================
// VERIFIED PROJECTS — All 4 projects from candidate-profile.md
// ============================================================================
const PROJECTS: ProjectItem[] = [
  {
    id: "verifai",
    tabLabel: "1. VerifAI",
    title: "VerifAI — SpurHacks 2025",
    subtitle: "AI Deepfake & Video Misinformation Verifier",
    date: "June 2025",
    highlight: "36-Hr Build • 900+ Hackers",
    summary:
      "Built with a 4-person team (Bugged n' Loaded) at SpurHacks 2025 to combat deepfakes and AI-generated video misinformation. VerifAI analyzes local video uploads and YouTube links, cross-referencing their content against real news coverage to flag likely AI-generated clips or surface verifiable sources.",
    details: [
      "Used Google Gemini API Video Understanding to extract key topics and keywords from uploaded local videos and YouTube links.",
      "Queried TheNewsAPI through a Node.js & Express.js backend to retrieve relevant web news coverage and return corroborating source links.",
      "Designed a criteria-based Gemini scoring rubric to measure closeness between video claims and retrieved news articles, flagging unsupported clips as likely AI-generated.",
      "Prototyped the UI in Figma and shipped the full React + Express pipeline with Cursor in 36 hours across a 4-person team.",
    ],
    stack: [
      "React",
      "Node.js",
      "Express.js",
      "Gemini API",
      "TheNewsAPI",
      "YouTube",
      "JavaScript",
      "Figma",
      "Cursor",
    ],
    links: [
      { label: "Devpost", href: "https://devpost.com/software/verifai-prsv3e" },
      { label: "GitHub", href: "https://github.com/MichaelTahirovic/SpurHacks2025" },
    ],
    accent: {
      headerColor: "#5b21b6",
      tabHighlight: "shadow-[inset_0_3px_0_#7c3aed]",
      titleColor: "text-[#3b0764]",
      highlightClass: "bg-[#f3e8ff] border-[#a855f7] text-[#581c87]",
      bulletColor: "text-[#7c3aed]",
      thumbRing: "ring-2 ring-[#7c3aed] border border-white",
      stackChipClass: "bg-[#f6f0ff] border-[#c4b5fd] text-[#4c1d95]",
    },
    photos: [
      { src: "/media/verifai3.jpeg", caption: "The Bugged n' Loaded team at SpurHacks 2025" },
      { src: "/media/verifai2.jpeg", caption: "Working hard on the VerifAI project" },
      { src: "/media/verifai1.jpeg", caption: "Frontend development and demo setup (ft. Lots of caffeine)" },
    ],
  },
  {
    id: "homelab",
    tabLabel: "2. Home Lab Server",
    title: "Home Lab Media & Game Server",
    subtitle: "Containerized Linux Infrastructure on a 15-Year-Old Laptop",
    date: "January 2025",
    highlight: "10+ Concurrent Users",
    summary:
      "Repurposed a 15-year-old laptop into a Fedora Linux & Docker home server hosting a Minecraft server (10+ concurrent users) and a Jellyfin media server.",
    details: [
      "Configured Tailscale VPN for secure remote access from anywhere, along with port forwarding and custom firewall rules.",
      "Wrote custom Bash scripts to automate Docker container management, updates, and server operations, plus FileZilla SFTP transfers.",
    ],
    stack: ["Fedora", "Linux", "Docker", "Bash", "Jellyfin", "Tailscale VPN", "FileZilla"],
    accent: {
      headerColor: "#047857",
      tabHighlight: "shadow-[inset_0_3px_0_#059669]",
      titleColor: "text-[#064e3b]",
      highlightClass: "bg-[#d1fae5] border-[#34d399] text-[#065f46]",
      bulletColor: "text-[#059669]",
      thumbRing: "ring-2 ring-[#059669] border border-white",
      stackChipClass: "bg-[#ecfdf5] border-[#6ee7b7] text-[#065f46]",
    },
    photos: [
      { src: "/media/pixel-background.png", caption: "Docker stack running Jellyfin & Minecraft server" },
      { src: "/media/pixel-background.png", caption: "Tailscale VPN access & firewall rules configuration" },
      { src: "/media/pixel-background.png", caption: "Bash automation scripts & server health stats" },
    ],
  },
  {
    id: "home-lan",
    tabLabel: "3. Home LAN",
    title: "Home LAN Network",
    subtitle: "Multi-Device LAN Reconfiguration & Traffic Analysis",
    date: "Networking",
    highlight: "~1000% Avg Speed Gain",
    summary:
      "Reconfigured a home network to support multiple devices on a local area network using a managed switch, DHCP, and Wireshark packet inspection.",
    details: [
      "Eliminated local bottlenecks across wired home devices using managed switch configuration and DHCP tuning.",
      "Analyzed network traffic with Wireshark and achieved an average 1000% improvement in download speeds across the home LAN.",
    ],
    stack: ["LAN", "DHCP", "Managed Switch", "Wireshark"],
    accent: {
      headerColor: "#c2410c",
      tabHighlight: "shadow-[inset_0_3px_0_#ea580c]",
      titleColor: "text-[#7c2d12]",
      highlightClass: "bg-[#ffedd5] border-[#fb923c] text-[#9a3412]",
      bulletColor: "text-[#ea580c]",
      thumbRing: "ring-2 ring-[#ea580c] border border-white",
      stackChipClass: "bg-[#fff7ed] border-[#fdba74] text-[#9a3412]",
    },
    photos: [
      { src: "/media/pixel-background.png", caption: "Managed switch & multi-device home LAN layout" },
      { src: "/media/pixel-background.png", caption: "Wireshark packet inspection & speed benchmark" },
    ],
  },
  {
    id: "finance-app",
    tabLabel: "4. Finance App",
    title: "Personal Finance App",
    subtitle: "Daily-Use Expense Tracking & Budget Management",
    date: "Ongoing",
    highlight: "Used Daily",
    summary:
      "Built a personal finance application using GitHub Copilot and use it daily to track spending, categorize expenses, and manage personal budgets.",
    details: [
      "Designed for fast daily entry and clear visibility into recurring expenses and savings targets.",
      "Built and iterated quickly with GitHub Copilot to streamline personal financial workflows.",
    ],
    stack: ["GitHub Copilot", "TypeScript", "React"],
    accent: {
      headerColor: "#15803d",
      tabHighlight: "shadow-[inset_0_3px_0_#16a34a]",
      titleColor: "text-[#14532d]",
      highlightClass: "bg-[#ecfccb] border-[#84cc16] text-[#365314]",
      bulletColor: "text-[#16a34a]",
      thumbRing: "ring-2 ring-[#16a34a] border border-white",
      stackChipClass: "bg-[#f0fdf4] border-[#86efac] text-[#166534]",
    },
    photos: [
      { src: "/media/pixel-background.png", caption: "Monthly expense summary & category breakdown" },
      { src: "/media/pixel-background.png", caption: "Quick-entry ledger & daily budget tracker" },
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
  const { accent } = activeProject;

  const prevProject = () => {
    setProjectIndex((prev) => (prev - 1 + PROJECTS.length) % PROJECTS.length);
  };

  const nextProject = () => {
    setProjectIndex((prev) => (prev + 1) % PROJECTS.length);
  };

  return (
    <div className="@container w-full bg-[#ece9d8] text-black win98-bevel p-2 space-y-2.5">
      {/* ================= COLORFUL XP EXPLORER HEADER BAR ================= */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[3px] text-white border border-black/35 transition-all"
        style={{ backgroundColor: accent.headerColor }}
      >
        <div className="min-w-0">
          <h1 className="text-sm @sm:text-base font-bold tracking-tight [text-shadow:1px_1px_1px_rgba(0,0,0,0.55)]">
            Projects Showcase
          </h1>
          <p className="text-[11px] text-white/85">
            Software, Linux infrastructure, networking &amp; hackathon builds
          </p>
        </div>

        {/* Project Carousel Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] bg-black/30 border border-white/35 px-2 py-0.5 rounded-[2px] text-white">
            Project {projectIndex + 1} of {PROJECTS.length}
          </span>
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={prevProject}
            className="win98-bevel bg-[#ece9d8] hover:bg-white text-black px-2.5 py-1 text-xs font-bold cursor-pointer"
          >
            &lt; Prev
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={nextProject}
            className="win98-bevel bg-[#ece9d8] hover:bg-white text-black px-2.5 py-1 text-xs font-bold cursor-pointer"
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
                  ? `bg-white ${project.accent.titleColor} font-bold border-[#808080] -mb-[2px] pb-1.5 ${project.accent.tabHighlight}`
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
            <h2 className={`text-base @sm:text-lg font-bold ${accent.titleColor}`}>
              {activeProject.title}
            </h2>
            <p className="text-xs text-zinc-600 font-medium">{activeProject.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`px-2 py-0.5 text-[11px] font-bold border rounded-[2px] ${accent.highlightClass}`}
            >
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
                            ? accent.thumbRing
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
                    <span className={`${accent.bulletColor} font-bold mt-0.5`}>▪</span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="win98-bevel bg-[#ece9d8] p-2 space-y-1.5">
              <div className={`text-[10px] font-bold uppercase tracking-wider ${accent.titleColor}`}>
                Tech Stack
              </div>
              <div className="flex flex-wrap gap-1">
                {activeProject.stack.map((tech) => (
                  <span
                    key={tech}
                    className={`px-2 py-0.5 text-[11px] font-semibold border rounded-[2px] ${accent.stackChipClass}`}
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {activeProject.links && activeProject.links.length > 0 && (
              <div className="win98-bevel bg-[#ece9d8] p-2 space-y-1.5">
                <div className={`text-[10px] font-bold uppercase tracking-wider ${accent.titleColor}`}>
                  Links
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeProject.links.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onMouseDown={(e) => e.stopPropagation()}
                      className="win98-bevel bg-[#d4d0c8] hover:bg-white text-black px-2.5 py-0.5 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{link.label}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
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
