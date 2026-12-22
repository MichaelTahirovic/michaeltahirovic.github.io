"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { HiArrowLeft, HiArrowUpRight, HiChevronLeft, HiChevronRight } from "react-icons/hi2";
import { stopRetroSpeakerImmediately } from "@/app/_computerScreen/utils/retroSpeakerAudio";

/* ============================================================================
 * CUSTOM IMAGE SUGGESTIONS (BEYOND PROJECT / EDUCATION / JOB PHOTOS)
 * Add these bespoke graphics under /public/media/ to elevate the editorial feel:
 *
 * 1. Wide Atmospheric Pixel Banner (1600x360 px)
 *    - e.g. /media/pixel-toronto-skyline.png or /media/pixel-desk-banner.png
 *    - Where: Replace the placeholder banner strip below the Hero section (#editorial-banner).
 *    - Style: Subtle dithered or 16-bit pixel art of the Toronto skyline / classic dual-CRT workstation
 *      in muted slate, cobalt, and warm paper tones so it bridges Y2K character with formal polish.
 *
 * 2. Custom Pixel Monogram / Digital Seal (128x128 px, transparent PNG or SVG)
 *    - e.g. /media/mt-pixel-seal.svg
 *    - Where: Footer signature block & top-right corner of the Overview dossier card.
 *    - Style: Crisp 1-bit or 2-color pixel stamp ("MT • 2027" or geometric monogram) replacing
 *      the generic geometric badge.
 *
 * 3. Permanent Desktop App Icon (128x128 px, crisp pixel-art PNG)
 *    - e.g. /media/professional-icon.png (replaces temporary /media/osScreen/michaelfacetmp.png in osScreen.tsx)
 *    - Where: Layer 1 desktop icon grid in osScreen.tsx ("Professional").
 *    - Style: Classic WinXP/early-2000s briefcase or silver-and-cobalt folio icon matching folderIcon.png.
 *
 * 4. 16-Bit Toolkit Category Micro-Sprites (32x32 px transparent PNGs)
 *    - e.g. /media/sprite-terminal.png, /media/sprite-data.png, /media/sprite-network.png, /media/sprite-briefcase.png
 *    - Where: Section 04 Technical Toolkit cards next to each category heading.
 *    - Style: Matching crisp pixel icons instead of geometric square bullets.
 *
 * 5. Speaking / Community Candids (800x500 px)
 *    - Where: Optional visual strip above the Footer showing hackathon judging, panel hosting,
 *      or presentations (separate from specific job/project/school cards).
 * ============================================================================ */

interface ExperienceEntry {
  id: string;
  year: string;
  period: string;
  category:
    | "Co-op"
    | "Finance & Tech"
    | "Leadership"
    | "Operations"
    | "Co-op / Sales"
    | "Aquatics & Safety";
  role: string;
  organization: string;
  metric: string;
  highlights: string[];
  tools: string[];
  photo: string;
  photoCaption: string;
  accentHex: string;
}

interface ProjectEntry {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  date: string;
  highlight: string;
  summary: string;
  details: string[];
  stack: string[];
  links?: { label: string; href: string }[];
  accentHex: string;
  photos: { src: string; caption: string }[];
}

type CourseCategoryKey = "cs" | "business" | "upcoming";

interface CourseGroup {
  key: CourseCategoryKey;
  label: string;
  courses: string[];
}

const PROFILE = {
  name: "Michael Tahirovic",
  degreeLine: "Honours BBA / Honours BSc in Computer Science",
  university: "Wilfrid Laurier University (2022 – 2027)",
  availability: "Available for full-time roles starting September 2027",
  headshot: "/media/socials/TDHeadshot.JPG",
  summary:
    "Fifth-year Honours BBA and BSc Computer Science double-degree student at Wilfrid Laurier University focused on solution engineering, networking, and software development — especially agentic infrastructure — combining systems engineering and automation with commercial and operational execution.",
  socials: [
    { label: "GitHub", handle: "@MichaelTahirovic", href: "https://github.com/MichaelTahirovic" },
    {
      label: "LinkedIn",
      handle: "in/michaeltahirovic",
      href: "https://www.linkedin.com/in/michaeltahirovic/",
    },
    {
      label: "Instagram",
      handle: "@sturdyphotos",
      href: "https://www.instagram.com/sturdyphotos",
    },
    {
      label: "Email",
      handle: "mtahirovic213@gmail.com",
      href: "mailto:mtahirovic213@gmail.com",
    },
  ],
  keyMetrics: [
    { value: "98%", label: "Export Pipeline Speedup", context: "City of Toronto (30 min → 30 sec)" },
    { value: "4h → 30s", label: "Warehouse Automation", context: "TTI Canada / Milwaukee Tool" },
    { value: "$90K+", label: "Pipelined B2B Revenue", context: "45 demos booked across 2,238 calls at Monologix" },
    { value: "16-Person", label: "Engineering Team Led", context: "Unity ED SDLC & Agile rollout" },
  ],
};

const EXPERIENCE: ExperienceEntry[] = [
  {
    id: "monologix",
    year: "2026",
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
    photo: "/media/employment/monologix.jpg",
    photoCaption: "Monologix — SmartRez B2B Demos & Outreach",
    accentHex: "#0891b2",
  },
  {
    id: "casehacks",
    year: "2025–Now",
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
    photo: "/media/employment/casehacks.JPG",
    photoCaption: "CaseHacks — 150-Attendee Event Operations",
    accentHex: "#6d28d9",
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
      "Troubleshot technical and Microsoft Office workflows for 10 peer co-op students to maintain operational throughput and accuracy.",
    ],
    tools: ["Oracle", "Power BI", "Excel VBA", "SOP Documentation"],
    photo: "/media/employment/milwaukee.jpg",
    photoCaption: "TTI Canada / Milwaukee Tool — Demand Planning",
    accentHex: "#b91c1c",
  },
  {
    id: "unity-ed",
    year: "2025–26",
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
    photo: "/media/employment/UnityEd.png",
    photoCaption: "Unity ED — 16-Person Game Dev & SDLC",
    accentHex: "#b45309",
  },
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
      "Delivered two IT presentations to 140+ staff (97% satisfaction rate) and improved budgeting for a $25M+ system via structured market analysis.",
    ],
    tools: ["Python", "Excel VBA", "SQL", "JSON", "QA Testing", "MS Access"],
    photo: "/media/employment/toronto.jpeg",
    photoCaption: "City of Toronto — IT Strategic & Emergency Planning",
    accentHex: "#0f4ec8",
  },
  {
    id: "amplifier",
    year: "2024",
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
    photo: "/media/employment/amplifier.JPG",
    photoCaption: "Amplifier Capital — Valuations & Python Scraper",
    accentHex: "#047857",
  },
  {
    id: "toronto-lifeguard",
    year: "2018–23",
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
    photo: "/media/employment/lifeguarding.jpg",
    photoCaption: "City of Toronto — Olympic Pool & Niagara 2022 High Diving",
    accentHex: "#0284c7",
  },
];

const EXPERIENCE_FILTERS: readonly ("All" | ExperienceEntry["category"])[] = [
  "All",
  "Co-op",
  "Finance & Tech",
  "Leadership",
  "Operations",
  "Co-op / Sales",
  "Aquatics & Safety",
];

const PROJECTS: ProjectEntry[] = [
  {
    id: "verifai",
    code: "PRJ-01",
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
    accentHex: "#5b21b6",
    photos: [
      { src: "/media/projects/verifai3.jpeg", caption: "The Bugged n' Loaded team at SpurHacks 2025" },
      { src: "/media/projects/verifai2.jpeg", caption: "Working hard on the VerifAI project" },
      { src: "/media/projects/verifai1.jpeg", caption: "Frontend development and demo setup (ft. Lots of caffeine)" },
    ],
  },
  {
    id: "homelab",
    code: "PRJ-02",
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
    accentHex: "#047857",
    photos: [
      { src: "/media/osScreen/pixel-background.png", caption: "Docker stack running Jellyfin & Minecraft server" },
      { src: "/media/osScreen/pixel-background.png", caption: "Tailscale VPN access & firewall rules configuration" },
      { src: "/media/osScreen/pixel-background.png", caption: "Bash automation scripts & server health stats" },
    ],
  },
  {
    id: "home-lan",
    code: "PRJ-03",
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
    accentHex: "#c2410c",
    photos: [
      { src: "/media/projects/LAN1.jpg", caption: "Managed switch & multi-device home LAN layout" },
      { src: "/media/projects/LAN2.jpg", caption: "My roommate (Corey Ferguson) working on the home LAN setup" },
    ],
  },
  {
    id: "finance-app",
    code: "PRJ-04",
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
    accentHex: "#15803d",
    photos: [
      { src: "/media/projects/finance1.png", caption: "Super Epic Money Budget Thing 9000 Landing Page" },
      { src: "/media/projects/finance2.png", caption: "Demo Accounts Page" },
      { src: "/media/projects/finance3.png", caption: "Demo Budgeting Page" },
    ],
  },
];

const EDUCATION = {
  institution: "Wilfrid Laurier University",
  location: "Ontario, Canada",
  years: "2022 – 2027",
  degree: "Honours BBA / Honours BSc in Computer Science",
  availability: "Available for full-time roles starting September 2027",
  photo: "/media/education/laurier-sign-spotlight.jpg",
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

const TOOLKIT_GROUPS = [
  {
    title: "Languages & Web",
    items: [
      "Python",
      "TypeScript",
      "React",
      "Next.js",
      "Node.js",
      "Express.js",
      "Gemini API",
      "C++",
      "Java",
      "SQL",
      "REST APIs",
    ],
  },
  {
    title: "Data, BI & Automation",
    items: ["Pandas", "BeautifulSoup", "Power BI", "Oracle", "Excel VBA", "MS Access", "JSON", "DCF & Comps"],
  },
  {
    title: "Infrastructure & Networking",
    items: ["Fedora Linux", "Docker", "Bash", "Tailscale VPN", "DHCP & Managed Switches", "Wireshark", "SFTP"],
  },
  {
    title: "Delivery & Commercial",
    items: ["Agile / Scrum", "Git / GitHub", "PR Code Reviews", "Jira", "QA Testing", "Internal CRM", "Agentic AI", "PIPEDA"],
  },
];

const NAV_SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "education", label: "Education" },
  { id: "contact", label: "Toolkit" },
] as const;

type NavSectionId = (typeof NAV_SECTIONS)[number]["id"];

function SectionIndex({ index, title }: { index: string; title: string }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <span className="os-font-eurostile text-[11px] tracking-[0.18em] uppercase px-2.5 py-1 bg-[#141820] text-[#f4f2ea]">
        {index}
      </span>
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#141820]">{title}</h2>
      <div className="flex-1 h-px bg-[#cfc9b8]" aria-hidden="true" />
      <span className="hidden sm:inline-block w-2 h-2 bg-[#0f4ec8]" aria-hidden="true" />
    </div>
  );
}

export default function ProfessionalPortfolio() {
  const [selectedCategory, setSelectedCategory] = useState<"All" | ExperienceEntry["category"]>("All");
  const [selectedProjectId, setSelectedProjectId] = useState<string>(PROJECTS[0].id);
  const [photoIndex, setPhotoIndex] = useState<number>(0);
  const [activeCourseKey, setActiveCourseKey] = useState<CourseCategoryKey>("cs");
  const [activeSection, setActiveSection] = useState<NavSectionId>("overview");
  const navRef = useRef<HTMLElement>(null);
  const navLinkRefs = useRef<Partial<Record<NavSectionId, HTMLAnchorElement | null>>>({});
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0, ready: false });
  const isProgrammaticScrollRef = useRef(false);
  const scrollEndTimerRef = useRef<number | null>(null);

  useEffect(() => {
    stopRetroSpeakerImmediately();
    document.querySelectorAll("audio").forEach((el) => {
      try {
        el.pause();
      } catch {
        // Ignore pause error
      }
    });
  }, []);

  useEffect(() => {
    let rafId = 0;

    const clearScrollTimer = () => {
      if (scrollEndTimerRef.current !== null) {
        window.clearTimeout(scrollEndTimerRef.current);
        scrollEndTimerRef.current = null;
      }
    };

    const updateActiveSection = () => {
      rafId = 0;
      if (isProgrammaticScrollRef.current) return;

      const nearBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 24;

      if (nearBottom) {
        setActiveSection("contact");
        return;
      }

      let current: NavSectionId = NAV_SECTIONS[0].id;
      for (const section of NAV_SECTIONS) {
        const el = document.getElementById(section.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= 120) {
          current = section.id;
        }
      }
      setActiveSection(current);
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateActiveSection);
    };

    const handleScroll = () => {
      if (isProgrammaticScrollRef.current) {
        clearScrollTimer();
        scrollEndTimerRef.current = window.setTimeout(() => {
          isProgrammaticScrollRef.current = false;
          scrollEndTimerRef.current = null;
        }, 140);
        return;
      }
      scheduleUpdate();
    };

    const handleScrollEnd = () => {
      clearScrollTimer();
      isProgrammaticScrollRef.current = false;
    };

    const handleManualInterrupt = () => {
      if (!isProgrammaticScrollRef.current) return;
      clearScrollTimer();
      isProgrammaticScrollRef.current = false;
      scheduleUpdate();
    };

    updateActiveSection();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("scrollend", handleScrollEnd);
    window.addEventListener("wheel", handleManualInterrupt, { passive: true });
    window.addEventListener("touchstart", handleManualInterrupt, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      clearScrollTimer();
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("scrollend", handleScrollEnd);
      window.removeEventListener("wheel", handleManualInterrupt);
      window.removeEventListener("touchstart", handleManualInterrupt);
    };
  }, []);

  useEffect(() => {
    const measureIndicator = () => {
      const link = navLinkRefs.current[activeSection];
      if (!link) return;
      setIndicatorStyle({
        left: link.offsetLeft,
        width: link.offsetWidth,
        ready: true,
      });
    };

    measureIndicator();

    const navEl = navRef.current;
    const observer =
      navEl && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measureIndicator)
        : null;
    if (navEl && observer) {
      observer.observe(navEl);
    }

    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) measureIndicator();
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [activeSection]);

  const visibleExperience =
    selectedCategory === "All"
      ? EXPERIENCE
      : EXPERIENCE.filter((entry) => entry.category === selectedCategory);

  const activeProject = PROJECTS.find((p) => p.id === selectedProjectId) ?? PROJECTS[0];
  const activePhoto = activeProject.photos[photoIndex] ?? activeProject.photos[0];
  const activeCourseGroup =
    COURSE_GROUPS.find((group) => group.key === activeCourseKey) ?? COURSE_GROUPS[0];

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setPhotoIndex(0);
  };

  const handlePrevPhoto = () => {
    setPhotoIndex(
      (prev) => (prev - 1 + activeProject.photos.length) % activeProject.photos.length
    );
  };

  const handleNextPhoto = () => {
    setPhotoIndex((prev) => (prev + 1) % activeProject.photos.length);
  };

  return (
    <div
      className="min-h-screen bg-[#f4f2ea] text-[#141820] selection:bg-[#0f4ec8] selection:text-white"
      style={{
        backgroundImage:
          "radial-gradient(rgba(20, 24, 32, 0.08) 1px, transparent 1px)",
        backgroundSize: "16px 16px",
      }}
    >
      {/* Signature 2px MTOS spectrum hairline */}
      <div
        className="h-[3px] w-full"
        style={{
          background: "linear-gradient(90deg, #30C8FF 0%, #DE09FF 50%, #DDA900 100%)",
        }}
      />

      {/* ================= STICKY EDITORIAL / Y2K TOP BAR ================= */}
      <header className="sticky top-0 z-40 bg-[#f4f2ea]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/media/osScreen/mtosLogo.svg"
              alt="MTOS"
              className="h-6 w-auto shrink-0 select-none"
            />
            <div className="h-5 w-px bg-[#b9b3a3] hidden sm:block" aria-hidden="true" />
            <span className="prof-heading font-bold text-sm sm:text-base tracking-tight truncate">
              {PROFILE.name}
            </span>
          </div>

          <nav
            ref={navRef}
            className="relative hidden md:flex items-center gap-5 h-full text-xs font-mono uppercase tracking-wider text-[#3b4252]"
          >
            {NAV_SECTIONS.map((section) => {
              const isActive = activeSection === section.id;
              return (
                <a
                  key={section.id}
                  ref={(el) => {
                    navLinkRefs.current[section.id] = el;
                  }}
                  href={`#${section.id}`}
                  aria-current={isActive ? "location" : undefined}
                  onClick={(e) => {
                    const target = document.getElementById(section.id);
                    if (!target) return;
                    e.preventDefault();
                    if (scrollEndTimerRef.current !== null) {
                      window.clearTimeout(scrollEndTimerRef.current);
                    }
                    isProgrammaticScrollRef.current = true;
                    scrollEndTimerRef.current = window.setTimeout(() => {
                      isProgrammaticScrollRef.current = false;
                      scrollEndTimerRef.current = null;
                    }, 900);
                    setActiveSection(section.id);
                    target.scrollIntoView({ behavior: "smooth" });
                    window.history.replaceState(null, "", `#${section.id}`);
                  }}
                  className={`inline-flex items-center h-full font-medium transition-colors ${
                    isActive ? "text-[#0f4ec8]" : "hover:text-[#0f4ec8]"
                  }`}
                >
                  {section.label}
                </a>
              );
            })}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-0 left-0 h-[2px] bg-[#0f4ec8] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                indicatorStyle.ready ? "opacity-100" : "opacity-0"
              }`}
              style={{
                width: `${indicatorStyle.width}px`,
                transform: `translate3d(${indicatorStyle.left}px, 0, 0)`,
              }}
            />
          </nav>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold bg-[#e8e4d8] hover:bg-white text-[#141820] transition-colors shrink-0"
          >
            <HiArrowLeft className="w-3.5 h-3.5" />
            <span>MTOS Desktop</span>
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-16">
        {/* ================= 00 // HERO DOSSIER ================= */}
        <section id="overview" className="scroll-mt-20">
          <div className="bg-white">
            {/* Mini Y2K system status strip */}
            <div className="bg-[#e8e4d8] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <span className="text-[#141820] font-semibold">
                PORTFOLIO_DOSSIER // {PROFILE.university.toUpperCase()}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#e6f0ff] text-[#0f4ec8] font-semibold">
                <span className="w-1.5 h-1.5 bg-[#0f4ec8] inline-block" aria-hidden="true" />
                {PROFILE.availability}
              </span>
            </div>

            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left: Positioning, Summary & Impact Metrics */}
              <div className="lg:col-span-8 space-y-6">
                <div className="space-y-3">
                  <p className="os-font-eurostile text-[11px] tracking-[0.16em] uppercase text-[#0f4ec8]">
                    {PROFILE.degreeLine}
                  </p>
                  <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.12] text-[#141820]">
                    MICHAEL TAHIROVIC
                  </h1>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#141820]">
                    Engineering, Strategy & Leadership | BBA / BSc CS (2027)
                  </h2>
                  <p className="text-base sm:text-[17px] leading-relaxed text-[#363d4a] max-w-2xl">
                    {PROFILE.summary}
                  </p>
                </div>

                {/* Action Links */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {PROFILE.socials.map((social) => {
                    const isMailto = social.href.startsWith("mailto:");
                    return (
                      <a
                        key={social.label}
                        href={social.href}
                        target={isMailto ? undefined : "_blank"}
                        rel={isMailto ? undefined : "noopener noreferrer"}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono font-semibold bg-[#f4f2ea] hover:bg-[#0f4ec8] hover:text-white text-[#141820] transition-colors"
                      >
                        <span>{social.label}</span>
                        <span className="opacity-70">{social.handle}</span>
                        <HiArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    );
                  })}
                </div>

                {/* Verified Impact Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  {PROFILE.keyMetrics.map((metric) => (
                    <div
                      key={metric.label}
                      className="bg-[#f9f8f3] p-3 flex flex-col justify-between gap-1"
                    >
                      <span className="font-mono text-lg sm:text-xl font-bold text-[#0f4ec8] tracking-tight">
                        {metric.value}
                      </span>
                      <span className="text-xs font-bold text-[#141820] leading-snug">
                        {metric.label}
                      </span>
                      <span className="prof-body text-[13px] text-[#525b6c] leading-snug">
                        {metric.context}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Formal Portrait Frame */}
              <div className="lg:col-span-4 flex flex-col items-center lg:items-end">
                <div className="w-full max-w-xs bg-[#e8e4d8] p-2">
                  <div className="flex items-center justify-between px-1.5 pb-1.5 text-[10px] font-mono text-[#3b4252]">
                    <span>IMG_01 // HEADSHOT.JPG</span>
                    <span>TORONTO, ON</span>
                  </div>
                  <div className="bg-white overflow-hidden aspect-[4/5]">
                    <img
                      src={PROFILE.headshot}
                      alt={PROFILE.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="mt-2 bg-white px-2.5 py-1.5 flex items-center justify-between text-[11px] font-mono">
                    <span className="font-semibold text-[#141820]">{PROFILE.name}</span>
                    <span className="text-[#0f4ec8]">BBA / BSc CS</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            id="editorial-banner"
            className="mt-5 bg-white p-1.5"
          >
            <div className="relative h-24 sm:h-32 w-full overflow-hidden bg-[#141820]">
              <img
                src="/media/socials/larpTdSpeech.jpg"
                alt="Michael Tahirovic speaking at an event"
                className="w-full h-full object-cover object-center opacity-70"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#141820]/85 via-[#141820]/50 to-[#141820]/15 flex items-center justify-between px-4 sm:px-6">
                <div className="space-y-0.5">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#30C8FF]">
                    ENGINEERING • STRATEGY • LEADERSHIP
                  </span>
                  <p className="text-sm sm:text-base font-medium text-[#f4f2ea]">
                    Bridging low-level engineering, quantitative analysis, and real-world product delivery.
                  </p>
                </div>
                <span className="hidden sm:inline-block font-mono text-[11px] px-2 py-1 text-[#f4f2ea] bg-black/35">
                  2022 – 2027
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 01 // EMPLOYMENT & EXPERIENCE ================= */}
        <section id="experience" className="scroll-mt-20">
          <SectionIndex index="01 // EXPERIENCE" title="Employment History (2018 – 2026)" />

          {/* Category Filter Strip */}
          <div className="flex flex-wrap items-center gap-1.5 mb-6 bg-white p-2">
            <span className="text-[11px] font-mono uppercase text-[#525b6c] px-2">Filter:</span>
            {EXPERIENCE_FILTERS.map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 py-1 text-xs font-mono transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#141820] text-white font-semibold"
                      : "bg-[#f4f2ea] hover:bg-[#e8e4d8] text-[#141820]"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="space-y-5">
            {visibleExperience.map((stop) => (
              <article
                key={stop.id}
                className="bg-white"
              >
                <div className="p-5 sm:p-6 space-y-4">
                  {/* Top Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-bold uppercase px-2 py-0.5 bg-[#f4f2ea] text-[#141820]">
                          {stop.category}
                        </span>
                        <span className="font-mono text-xs text-[#525b6c]">{stop.period}</span>
                      </div>
                      <h3 className="text-lg font-bold text-[#141820]">{stop.role}</h3>
                      <p className="text-[15px] font-medium text-[#3b4252]">{stop.organization}</p>
                    </div>

                    <div className="font-mono text-xs font-semibold px-3 py-1.5 bg-[#f4f2ea] text-[#141820]">
                      {stop.metric}
                    </div>
                  </div>

                  {/* Highlights + Role Image */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                    <ul className="md:col-span-8 space-y-2">
                      {stop.highlights.map((bullet, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-base leading-relaxed text-[#252b36]"
                        >
                          <span
                            className="w-1.5 h-1.5 mt-2 shrink-0 inline-block"
                            style={{ backgroundColor: stop.accentHex }}
                            aria-hidden="true"
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="md:col-span-4 bg-[#f4f2ea] p-1.5">
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[#141820]">
                        <img
                          src={stop.photo}
                          alt={stop.photoCaption}
                          className={`w-full h-full object-cover ${
                            stop.photo.includes("pixel-background")
                              ? "[image-rendering:pixelated]"
                              : ""
                          }`}
                        />
                      </div>
                      <p className="mt-1.5 px-1 text-xs text-[#434c5e] leading-tight">
                        {stop.photoCaption}
                      </p>
                    </div>
                  </div>

                  {/* Tool Chips */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {stop.tools.map((tool) => (
                      <span
                        key={tool}
                        className="px-2.5 py-0.5 text-[11px] font-mono bg-[#f4f2ea] text-[#252b36]"
                      >
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ================= 02 // SELECTED PROJECTS ================= */}
        <section id="projects" className="scroll-mt-20">
          <SectionIndex index="02 // PROJECTS" title="Selected Technical Builds" />

          {/* 4-Project Selector Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            {PROJECTS.map((project) => {
              const isSelected = project.id === activeProject.id;
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => handleSelectProject(project.id)}
                  className={`text-left p-3.5 transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-white text-[#141820]"
                      : "bg-[#e8e4d8] hover:bg-white text-[#3b4252]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono mb-1">
                    <span className="font-bold text-[#525b6c]">{project.code}</span>
                    <span className="text-[#525b6c]">{project.date}</span>
                  </div>
                  <div className="text-sm font-bold text-[#141820] leading-snug">
                    {project.title}
                  </div>
                  <div className="text-[11px] font-mono text-[#0f4ec8] mt-1">
                    {project.highlight}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Project Detail Sheet */}
          <div className="bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 mb-5">
              <div className="space-y-1">
                <span
                  className="inline-block font-mono text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 text-white"
                  style={{ backgroundColor: activeProject.accentHex }}
                >
                  {activeProject.code} • {activeProject.date}
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-[#141820]">
                  {activeProject.title}
                </h3>
                <p className="text-[15px] text-[#434c5e] font-medium">{activeProject.subtitle}</p>
              </div>
              <span className="font-mono text-xs font-semibold px-3 py-1.5 bg-[#f4f2ea]">
                {activeProject.highlight}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Multi-Photo Frame & Thumbnail Controls */}
              <div className="lg:col-span-7 space-y-2.5">
                <div className="bg-[#e8e4d8] p-2">
                  <div className="relative aspect-[16/10] w-full bg-[#141820] overflow-hidden">
                    <img
                      src={activePhoto.src}
                      alt={`${activeProject.title} — ${activePhoto.caption}`}
                      className={`w-full h-full object-cover ${
                        activePhoto.src.includes("pixel-background")
                          ? "[image-rendering:pixelated]"
                          : ""
                      }`}
                    />
                    <span className="absolute top-2.5 left-2.5 bg-[#141820]/85 text-[#f4f2ea] font-mono text-[11px] px-2 py-0.5">
                      FRAME {photoIndex + 1} / {activeProject.photos.length}
                    </span>

                    <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handlePrevPhoto}
                        aria-label="Previous project screenshot"
                        className="w-8 h-8 flex items-center justify-center bg-[#f4f2ea] hover:bg-white text-[#141820] cursor-pointer"
                      >
                        <HiChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextPhoto}
                        aria-label="Next project screenshot"
                        className="w-8 h-8 flex items-center justify-center bg-[#f4f2ea] hover:bg-white text-[#141820] cursor-pointer"
                      >
                        <HiChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 bg-white px-2.5 py-1.5 flex items-center justify-between gap-2">
                    <span className="prof-body text-sm truncate text-[#141820]">
                      {activePhoto.caption}
                    </span>
                    <span className="shrink-0 font-mono text-xs text-[#525b6c]">
                      {activePhoto.src}
                    </span>
                  </div>
                </div>

                {/* Thumbnail Strip */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {activeProject.photos.map((photo, idx) => {
                    const isCurrent = idx === photoIndex;
                    return (
                      <button
                        key={`${activeProject.id}-thumb-${idx}`}
                        type="button"
                        onClick={() => setPhotoIndex(idx)}
                        className={`relative shrink-0 w-24 aspect-[16/10] overflow-hidden cursor-pointer transition-opacity ${
                          isCurrent ? "opacity-100" : "opacity-50 hover:opacity-85"
                        }`}
                      >
                        <img
                          src={photo.src}
                          alt={photo.caption}
                          className={`w-full h-full object-cover ${
                            photo.src.includes("pixel-background")
                              ? "[image-rendering:pixelated]"
                              : ""
                          }`}
                        />
                        <span className="absolute bottom-0 right-0 bg-[#141820]/85 text-white font-mono text-[10px] px-1">
                          0{idx + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Summary, Architecture Notes & Stack */}
              <div className="lg:col-span-5 space-y-4">
                <p className="text-base sm:text-[17px] leading-relaxed text-[#252b36]">{activeProject.summary}</p>

                <ul className="space-y-2.5 pt-3">
                  {activeProject.details.map((detail, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-base leading-relaxed text-[#252b36]"
                    >
                      <span
                        className="w-1.5 h-1.5 mt-2 shrink-0 inline-block"
                        style={{ backgroundColor: activeProject.accentHex }}
                        aria-hidden="true"
                      />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>

                <div className="bg-[#f4f2ea] p-3.5 space-y-2">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#3b4252]">
                    Technology Stack
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeProject.stack.map((tech) => (
                      <span
                        key={tech}
                        className="px-2.5 py-0.5 text-[11px] font-mono bg-white text-[#141820]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {activeProject.links && activeProject.links.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {activeProject.links.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold bg-[#141820] hover:bg-[#0f4ec8] text-white transition-colors"
                      >
                        <span>{link.label}</span>
                        <HiArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ================= 03 // EDUCATION & CREDENTIALS ================= */}
        <section id="education" className="scroll-mt-20 space-y-5">
          <SectionIndex index="03 // EDUCATION" title={EDUCATION.institution} />

          {/* Degree Overview Card */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            <div className="md:col-span-7 bg-white p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5">
                <div>
                  <div className="font-mono text-xs text-[#3b1c7a] font-semibold uppercase tracking-wider">
                    Class of 2027 • {EDUCATION.years}
                  </div>
                  <h3 className="text-xl font-bold text-[#141820] mt-0.5">{EDUCATION.degree}</h3>
                  <p className="text-[15px] text-[#434c5e]">
                    {EDUCATION.institution} — {EDUCATION.location}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold px-3 py-1.5 bg-[#fef8e2] text-[#5e4200]">
                  {EDUCATION.availability}
                </span>
              </div>

              <p className="text-base sm:text-[17px] leading-relaxed text-[#252b36]">{EDUCATION.summary}</p>
            </div>

            <div className="md:col-span-5 bg-white p-2 flex items-center">
              <div className="aspect-[3/2] max-h-60 w-full overflow-hidden bg-[#141820]">
                <img
                  src={EDUCATION.photo}
                  alt="Wilfrid Laurier University campus sign"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Honors + Campus Leadership */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between pb-2">
                <h4 className="text-sm font-bold tracking-tight text-[#3b1c7a]">
                  Honors &amp; Certifications
                </h4>
                <span className="font-mono text-[10px] text-[#7a5200] bg-[#fef8e2] px-1.5 py-0.5">
                  VERIFIED
                </span>
              </div>
              <div className="space-y-2.5">
                {EDUCATION.honors.map((honor) => (
                  <div
                    key={honor.title}
                    className="bg-[#f9f8f3] p-3"
                  >
                    <div className="text-[15px] font-bold text-[#141820]">{honor.title}</div>
                    <div className="prof-body text-sm text-[#525b6c] mt-0.5">{honor.issuer}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 bg-white p-5 space-y-3.5">
              <h4 className="text-sm font-bold tracking-tight text-[#3b1c7a] pb-2">
                Campus Leadership &amp; Involvement
              </h4>
              <ul className="space-y-2">
                {EDUCATION.leadershipActivities.map((act) => (
                  <li
                    key={act.name}
                    className="flex flex-wrap items-baseline justify-between gap-2 text-[15px] pb-2"
                  >
                    <span className="font-bold text-[#141820]">{act.name}</span>
                    <span className="prof-body text-[15px] text-[#434c5e]">{act.role}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {EDUCATION.otherActivities.map((club) => (
                  <span
                    key={club}
                    className="px-2.5 py-0.5 text-[11px] font-mono bg-[#f4f2ea] text-[#252b36]"
                  >
                    {club}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Tabbed Relevant Coursework */}
          <div className="bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold tracking-tight text-[#141820]">
                Relevant Coursework Directory (48 Courses)
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {COURSE_GROUPS.map((group) => {
                  const isActive = group.key === activeCourseKey;
                  return (
                    <button
                      key={group.key}
                      type="button"
                      onClick={() => setActiveCourseKey(group.key)}
                      className={`px-3 py-1 text-xs font-mono transition-colors cursor-pointer ${
                        isActive
                          ? "bg-[#3b1c7a] text-white font-semibold"
                          : "bg-[#f4f2ea] hover:bg-[#e8e4d8] text-[#141820]"
                      }`}
                    >
                      {group.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 bg-[#f9f8f3] p-3.5">
              {activeCourseGroup.courses.map((course) => (
                <span
                  key={course}
                  className="px-2.5 py-1 text-xs font-mono bg-white text-[#141820]"
                >
                  {course}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ================= 04 // TECHNICAL TOOLKIT & CONTACT ================= */}
        <section id="contact" className="scroll-mt-20 space-y-6">
          <SectionIndex index="04 // TOOLKIT" title="Capabilities & Connect" />

          {/* CUSTOM IMAGE SUGGESTION #2: Swap the colored pixel squares next to each card title with 32x32 16-bit category sprites (/media/sprite-terminal.png, /media/sprite-data.png, /media/sprite-network.png, /media/sprite-briefcase.png) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TOOLKIT_GROUPS.map((group) => (
              <div
                key={group.title}
                className="bg-white p-4 space-y-3"
              >
                <div className="flex items-center gap-2 pb-2">
                  <span className="w-2.5 h-2.5 bg-[#0f4ec8] inline-block shrink-0" aria-hidden="true" />
                  <h4 className="text-sm font-bold tracking-tight text-[#141820]">
                    {group.title}
                  </h4>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((item) => (
                    <span
                      key={item}
                      className="px-2 py-0.5 text-[11px] font-mono bg-[#f4f2ea] text-[#252b36]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Formal Footer / Direct Return Strip */}
          {/* CUSTOM IMAGE SUGGESTION #3: Add a custom pixel monogram seal (/media/mt-pixel-seal.svg) beside the copyright/tagline below */}
          <footer className="bg-[#141820] text-[#f4f2ea] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="os-font-eurostile text-[11px] tracking-[0.16em] uppercase text-[#30C8FF]">
                {PROFILE.name} • {PROFILE.university}
              </div>
              <p className="text-[15px] text-[#d6d9e0]">
                {PROFILE.availability}. Explore the interactive CRT workstation or connect directly.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {PROFILE.socials.map((social) => {
                const isMailto = social.href.startsWith("mailto:");
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target={isMailto ? undefined : "_blank"}
                    rel={isMailto ? undefined : "noopener noreferrer"}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-mono bg-[#232936] hover:bg-[#0f4ec8] text-white transition-colors"
                  >
                    <span>{social.label}</span>
                    <HiArrowUpRight className="w-3 h-3" />
                  </a>
                );
              })}
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold bg-[#f4f2ea] hover:bg-white text-[#141820] transition-colors"
              >
                <HiArrowLeft className="w-3.5 h-3.5" />
                <span>MTOS Desktop</span>
              </Link>
            </div>
          </footer>
        </section>
      </main>
    </div>
  );
}
