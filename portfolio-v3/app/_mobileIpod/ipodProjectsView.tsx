"use client";

import { useState } from "react";
import {
  IPOD_BTN,
  IPOD_BTN_DARK,
  IPOD_CARD,
  IPOD_PILL,
  IpodSegmentedControl,
} from "./ipodUi";

interface ProjectPhoto {
  src: string;
  caption: string;
}

interface ProjectItem {
  id: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  date: string;
  highlight: string;
  summary: string;
  details: string[];
  stack: string[];
  links?: { label: string; href: string }[];
  photos: ProjectPhoto[];
}

const PROJECTS: readonly ProjectItem[] = [
  {
    id: "verifai",
    shortLabel: "VerifAI",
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
    photos: [
      { src: "/media/projects/verifai3.jpeg", caption: "The Bugged n' Loaded team at SpurHacks 2025" },
      { src: "/media/projects/verifai2.jpeg", caption: "Working hard on the VerifAI project" },
      { src: "/media/projects/verifai1.jpeg", caption: "Frontend development and demo setup (ft. Lots of caffeine)" },
    ],
  },
  {
    id: "homelab",
    shortLabel: "Home Lab",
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
    photos: [
      { src: "/media/projects/homelab1.jpg", caption: "Repurposed 15-year-old laptop running Fedora Linux 41 Server" },
      { src: "/media/projects/homelab2.png", caption: "Fedora Linux 41 Server Cockpit dashboard & health stats" },
    ],
  },
  {
    id: "home-lan",
    shortLabel: "Home LAN",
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
    photos: [
      { src: "/media/projects/LAN1.jpg", caption: "Managed switch & multi-device home LAN layout" },
      { src: "/media/projects/LAN2.jpg", caption: "My roomate (Corey Ferguson) working on the home LAN setup" },
    ],
  },
  {
    id: "finance-app",
    shortLabel: "Finance",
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
    photos: [
      { src: "/media/projects/finance1.png", caption: "Super Epic Money Budget Thing 9000 Landing Page" },
      { src: "/media/projects/finance2.png", caption: "Demo Accounts Page" },
      { src: "/media/projects/finance3.png", caption: "Demo Budgeting Page" },
    ],
  },
];

const PROJECT_SEGMENTS = PROJECTS.map((p) => ({
  value: p.id,
  label: p.shortLabel,
}));

export default function IpodProjectsView() {
  const [projectIndex, setProjectIndex] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);

  const activeProject = PROJECTS[projectIndex] ?? PROJECTS[0];
  const safePhotoIndex = Math.min(photoIndex, Math.max(0, activeProject.photos.length - 1));
  const activePhoto = activeProject.photos[safePhotoIndex] ?? activeProject.photos[0];

  const selectProjectByIndex = (nextIdx: number) => {
    const wrapped = (nextIdx + PROJECTS.length) % PROJECTS.length;
    setProjectIndex(wrapped);
    setPhotoIndex(0);
  };

  const stepPhoto = (delta: number) => {
    const len = activeProject.photos.length;
    setPhotoIndex((prev) => (prev + delta + len) % len);
  };

  return (
    <div className="bg-[#f4f4f5] text-[#18181b] min-h-full p-2.5 space-y-2.5">
      {/* Top Apple Segmented Switcher + Prev/Next */}
      <div className="space-y-1.5">
        <IpodSegmentedControl
          options={PROJECT_SEGMENTS}
          value={activeProject.id}
          onChange={(id) => {
            const idx = PROJECTS.findIndex((p) => p.id === id);
            if (idx >= 0) selectProjectByIndex(idx);
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => selectProjectByIndex(projectIndex - 1)}
            className={`${IPOD_BTN} px-2.5 py-1 text-[10.5px] font-semibold`}
          >
            ‹ Prev
          </button>
          <span className="text-[10.5px] font-semibold text-[#52525b] tabular-nums">
            {projectIndex + 1} / {PROJECTS.length}
          </span>
          <button
            type="button"
            onClick={() => selectProjectByIndex(projectIndex + 1)}
            className={`${IPOD_BTN} px-2.5 py-1 text-[10.5px] font-semibold`}
          >
            Next ›
          </button>
        </div>
      </div>

      {/* iPod Photos-style Viewer */}
      <div className={`${IPOD_CARD} overflow-hidden`}>
        <div className="relative aspect-[16/10] w-full bg-[#18181b]">
          <img
            src={activePhoto.src}
            alt={`${activeProject.title} — ${activePhoto.caption}`}
            className="w-full h-full object-cover"
          />
          {activeProject.photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => stepPhoto(-1)}
                aria-label="Previous project photo"
                className="absolute left-1.5 top-1/2 -translate-y-1/2 w-6 h-7 rounded-[5px] bg-white/85 hover:bg-white text-[#18181b] border border-black/25 flex items-center justify-center text-sm font-bold shadow cursor-pointer"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => stepPhoto(1)}
                aria-label="Next project photo"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-7 rounded-[5px] bg-white/85 hover:bg-white text-[#18181b] border border-black/25 flex items-center justify-center text-sm font-bold shadow cursor-pointer"
              >
                ›
              </button>
            </>
          )}
        </div>

        {/* Caption & Photo Counter */}
        <div className="px-2.5 py-1.5 bg-[#f4f4f5] border-t border-[#e4e4e7] flex items-center justify-between gap-2">
          <span className="text-[10.5px] text-[#3f3f46] truncate">
            {activePhoto.caption}
          </span>
          <span className="shrink-0 text-[9.5px] font-semibold text-[#71717a] tabular-nums">
            Photo {safePhotoIndex + 1}/{activeProject.photos.length}
          </span>
        </div>

        {/* Thumbnail Strip */}
        {activeProject.photos.length > 1 && (
          <div className="px-2 py-1.5 bg-white border-t border-[#e4e4e7] flex items-center gap-1.5 overflow-x-auto">
            {activeProject.photos.map((photo, idx) => {
              const isSelected = idx === safePhotoIndex;
              return (
                <button
                  key={photo.src}
                  type="button"
                  onClick={() => setPhotoIndex(idx)}
                  aria-label={`View photo ${idx + 1}: ${photo.caption}`}
                  className={`relative shrink-0 w-12 aspect-[16/10] rounded-[3px] overflow-hidden cursor-pointer border transition-all ${
                    isSelected
                      ? "border-[#18181b] ring-1 ring-[#18181b] opacity-100"
                      : "border-[#d4d4d8] opacity-60 hover:opacity-90"
                  }`}
                >
                  <img
                    src={photo.src}
                    alt={photo.caption}
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Project Details Card */}
      <div className={`${IPOD_CARD} p-3 space-y-2.5`}>
        <div className="space-y-1 border-b border-[#e4e4e7] pb-2">
          <h2 className="text-[14px] font-bold text-[#18181b] leading-tight">
            {activeProject.title}
          </h2>
          <p className="text-[11px] text-[#52525b]">{activeProject.subtitle}</p>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            <span className="rounded-full bg-[#27272a] text-white px-2 py-0.5 text-[9.5px] font-semibold">
              {activeProject.highlight}
            </span>
            <span className={IPOD_PILL}>{activeProject.date}</span>
          </div>
        </div>

        <p className="text-[11.5px] leading-relaxed text-[#27272a]">
          {activeProject.summary}
        </p>

        <ul className="space-y-1.5 border-t border-[#f4f4f5] pt-2">
          {activeProject.details.map((bullet, idx) => (
            <li
              key={idx}
              className="flex items-start gap-1.5 text-[11px] text-[#3f3f46] leading-snug"
            >
              <span className="text-[#71717a] mt-0.5">•</span>
              <span>{bullet}</span>
            </li>
          ))}
        </ul>

        <div className="space-y-1 border-t border-[#f4f4f5] pt-2">
          <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#71717a]">
            Tech Stack
          </div>
          <div className="flex flex-wrap gap-1">
            {activeProject.stack.map((tech) => (
              <span key={tech} className={IPOD_PILL}>
                {tech}
              </span>
            ))}
          </div>
        </div>

        {activeProject.links && activeProject.links.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-t border-[#f4f4f5] pt-2">
            {activeProject.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`${IPOD_BTN_DARK} px-3 py-1 text-[10.5px] font-semibold inline-flex items-center gap-1`}
              >
                <span>{link.label}</span>
                <span aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
