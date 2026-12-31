"use client";

import { useEffect, useState } from "react";
import type { IpodSocialPlatform } from "./ipodAboutView";
import {
  IPOD_BTN,
  IPOD_BTN_DARK,
  IPOD_CARD,
  IPOD_PILL,
  IPOD_SECTION_HEADER,
} from "./ipodUi";

interface SocialConfig {
  label: string;
  handle: string;
  url: string;
  icon: string;
  isRoundBadge?: boolean;
}

const SOCIAL_CONFIG: Record<IpodSocialPlatform, SocialConfig> = {
  instagram: {
    label: "Instagram",
    handle: "@sturdyphotos",
    url: "https://www.instagram.com/sturdyphotos",
    icon: "/media/osScreen/instagramLogo.png",
  },
  linkedin: {
    label: "LinkedIn",
    handle: "in/michaeltahirovic",
    url: "https://www.linkedin.com/in/michaeltahirovic/",
    icon: "/media/osScreen/linkedinLogo.png",
  },
  github: {
    label: "GitHub",
    handle: "@MichaelTahirovic",
    url: "https://github.com/MichaelTahirovic",
    icon: "/media/osScreen/githubLogo.png",
    isRoundBadge: true,
  },
};

const LINKEDIN_PROFILE = {
  name: "Michael Tahirovic",
  headline:
    "Honours BBA & BSc Computer Science @ Wilfrid Laurier University | BDR @ Monologix | VP of Operations @ CaseHacks",
  location: "Ontario, Canada",
  photo: "/media/socials/TDHeadshot.JPG",
  banner: "/media/socials/larpTdSpeech.jpg",
  currentCompany: "Monologix",
  school: "Wilfrid Laurier University",
  availability: "Available for full-time roles starting September 2027",
  about:
    "Dual-degree Honours BBA and BSc Computer Science student at Wilfrid Laurier University combining software & systems engineering (Python, TypeScript, React, SQL, Linux, Docker, Excel VBA) with financial analysis, operations leadership, and B2B tech sales.",
  experience: [
    {
      role: "Business Development Representative (BDR)",
      company: "Monologix",
      period: "Sep 2026 – Present",
      highlight: "$90K+ pipelined revenue • 45 demos booked • 7+ live demos led",
    },
    {
      role: "VP of Operations",
      company: "CaseHacks",
      period: "Nov 2025 – Present",
      highlight: "End-to-end operations for ~150 attendees & VIP panelists",
    },
    {
      role: "Co-Executive Enterprise Manager",
      company: "Unity ED, Enactus Laurier",
      period: "Feb 2025 – Mar 2026",
      highlight: "Led 16-person Agile team & 10-page Software Design Overview",
    },
    {
      role: "Demand Planner (Co-op)",
      company: "TTI Canada / Milwaukee Tool",
      period: "Sep 2025 – Dec 2025",
      highlight: "Automated 4 hr workflow → 30 sec via Excel VBA • 300+ SKUs",
    },
    {
      role: "Technical Trainee (Co-op)",
      company: "City of Toronto — IT Strategic & Emergency Planning",
      period: "Jan 2025 – Apr 2025",
      highlight: "98% faster MS Access-to-JSON pipeline (30 min → 30 sec)",
    },
    {
      role: "Investment Analyst",
      company: "Amplifier Capital",
      period: "May 2024 – Aug 2024",
      highlight: "2× investor engagement • Python scraping bot saved 2+ hrs/day",
    },
  ],
  education: {
    school: "Wilfrid Laurier University",
    degree: "Honours BBA / Honours BSc in Computer Science",
    years: "2022 – 2027",
  },
  certifications: [
    { title: "Google GEAR Agentic Certification", issuer: "Google Skills" },
    { title: "D. Timothy Sanderson Canada Academic Scholarship", issuer: "Sigma Chi" },
  ],
  skills: [
    "Python",
    "TypeScript",
    "React / Next.js",
    "SQL",
    "Excel VBA",
    "Power BI",
    "Oracle",
    "Linux & Docker",
    "Salesforce CRM",
    "Agile / Scrum",
  ],
};

interface GitHubProfile {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  location: string | null;
  public_repos: number;
  followers: number;
  following: number;
}

interface GitHubRepo {
  id: number;
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  fork: boolean;
}

const LANGUAGE_DOT_SHADES: Record<string, string> = {
  TypeScript: "#3f3f46",
  JavaScript: "#71717a",
  Python: "#27272a",
  Java: "#52525b",
  C: "#18181b",
  "C++": "#52525b",
  "C#": "#3f3f46",
  HTML: "#71717a",
  CSS: "#a1a1aa",
  Shell: "#52525b",
};

function InstagramIpodView({ refreshKey }: { refreshKey: number }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="relative flex-1 w-full h-full bg-white overflow-hidden">
      {!loaded && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#f4f4f5] text-[#52525b] text-[11px] px-4 text-center">
          <div className="w-5 h-5 border-2 border-[#3f3f46] border-t-transparent rounded-full animate-spin" />
          <span>Loading Instagram (@sturdyphotos)…</span>
          <a
            href={SOCIAL_CONFIG.instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${IPOD_BTN} px-3 py-1 text-[10.5px] font-semibold mt-1`}
          >
            Open on Instagram ↗
          </a>
        </div>
      )}
      <iframe
        key={refreshKey}
        src="https://www.instagram.com/sturdyphotos/embed/"
        title="Instagram — @sturdyphotos"
        onLoad={() => setLoaded(true)}
        loading="lazy"
        className="w-full h-full border-0 bg-white"
      />
    </div>
  );
}

function LinkedInIpodView() {
  return (
    <div className="flex-1 w-full h-full overflow-y-auto bg-[#f4f4f5] text-[#18181b] pb-3">
      {/* Banner + Avatar Header */}
      <div className="bg-white border-b border-[#d4d4d8] overflow-hidden">
        <div className="relative h-20 w-full bg-[#27272a]">
          <img
            src={LINKEDIN_PROFILE.banner}
            alt=""
            className="w-full h-full object-cover"
          />
        </div>

        <div className="px-3 pb-3">
          <div className="flex items-end justify-between gap-2 -mt-8 mb-2 relative z-10">
            <img
              src={LINKEDIN_PROFILE.photo}
              alt={LINKEDIN_PROFILE.name}
              className="w-16 h-16 rounded-full object-cover border-[3px] border-white shadow bg-[#e4e4e7]"
            />
            <a
              href={SOCIAL_CONFIG.linkedin.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${IPOD_BTN_DARK} px-3 py-1 text-[10.5px] font-semibold`}
            >
              Connect ↗
            </a>
          </div>
          <h2 className="text-[14px] font-bold leading-tight text-[#18181b]">
            {LINKEDIN_PROFILE.name}
          </h2>
          <p className="text-[10.5px] text-[#3f3f46] leading-snug mt-0.5">
            {LINKEDIN_PROFILE.headline}
          </p>
          <p className="text-[10px] text-[#71717a] mt-1">
            {LINKEDIN_PROFILE.location} • {LINKEDIN_PROFILE.currentCompany} •{" "}
            {LINKEDIN_PROFILE.school}
          </p>
          <span className="inline-block mt-1.5 rounded-full bg-[#f4f4f5] border border-[#d4d4d8] px-2 py-0.5 text-[9.5px] font-medium text-[#3f3f46]">
            {LINKEDIN_PROFILE.availability}
          </span>
        </div>
      </div>

      <div className={IPOD_SECTION_HEADER}>About</div>
      <div className="bg-white border-b border-[#d4d4d8] px-3 py-2.5 text-[11px] leading-relaxed text-[#27272a]">
        {LINKEDIN_PROFILE.about}
      </div>

      <div className={IPOD_SECTION_HEADER}>Experience</div>
      <div className="bg-white border-b border-[#d4d4d8] divide-y divide-[#e4e4e7]">
        {LINKEDIN_PROFILE.experience.map((item) => (
          <div key={`${item.company}-${item.role}`} className="px-3 py-2 space-y-0.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11.5px] font-bold text-[#18181b] leading-snug">
                {item.role}
              </span>
              <span className="shrink-0 text-[9.5px] text-[#71717a] tabular-nums">
                {item.period}
              </span>
            </div>
            <div className="text-[10.5px] font-medium text-[#3f3f46]">
              {item.company}
            </div>
            <div className="text-[10px] text-[#52525b]">{item.highlight}</div>
          </div>
        ))}
      </div>

      <div className={IPOD_SECTION_HEADER}>Education</div>
      <div className="bg-white border-b border-[#d4d4d8] px-3 py-2 space-y-0.5">
        <div className="text-[11.5px] font-bold text-[#18181b]">
          {LINKEDIN_PROFILE.education.school}
        </div>
        <div className="text-[10.5px] text-[#3f3f46]">
          {LINKEDIN_PROFILE.education.degree}
        </div>
        <div className="text-[10px] text-[#71717a]">
          {LINKEDIN_PROFILE.education.years}
        </div>
      </div>

      <div className={IPOD_SECTION_HEADER}>Certifications</div>
      <div className="bg-white border-b border-[#d4d4d8] divide-y divide-[#e4e4e7]">
        {LINKEDIN_PROFILE.certifications.map((cert) => (
          <div key={cert.title} className="px-3 py-2">
            <div className="text-[11px] font-semibold text-[#18181b]">
              {cert.title}
            </div>
            <div className="text-[10px] text-[#71717a]">{cert.issuer}</div>
          </div>
        ))}
      </div>

      <div className={IPOD_SECTION_HEADER}>Top Skills</div>
      <div className="bg-white border-b border-[#d4d4d8] px-3 py-2 flex flex-wrap gap-1.5">
        {LINKEDIN_PROFILE.skills.map((skill) => (
          <span key={skill} className={IPOD_PILL}>
            {skill}
          </span>
        ))}
      </div>
    </div>
  );
}

function GitHubIpodView({ refreshKey }: { refreshKey: number }) {
  const [profile, setProfile] = useState<GitHubProfile | null>(null);
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const [userRes, reposRes] = await Promise.all([
          fetch("https://api.github.com/users/MichaelTahirovic", {
            signal: controller.signal,
            headers: { Accept: "application/vnd.github+json" },
          }),
          fetch(
            "https://api.github.com/users/MichaelTahirovic/repos?sort=updated&per_page=8",
            {
              signal: controller.signal,
              headers: { Accept: "application/vnd.github+json" },
            }
          ),
        ]);

        if (!userRes.ok) {
          throw new Error(`HTTP ${userRes.status}`);
        }
        const userData = (await userRes.json()) as GitHubProfile;
        const repoData = reposRes.ok
          ? ((await reposRes.json()) as GitHubRepo[])
          : [];
        if (controller.signal.aborted) return;
        setProfile(userData);
        setRepos(repoData);
        setStatus("ready");
      } catch (err) {
        if (controller.signal.aborted) return;
        setErrorMsg(
          err instanceof Error ? err.message : "Unable to load GitHub profile"
        );
        setStatus("error");
      }
    }

    void load();
    return () => controller.abort();
  }, [refreshKey]);

  return (
    <div className="flex-1 w-full h-full overflow-y-auto bg-[#f4f4f5] text-[#18181b] pb-3">
      {status === "loading" && (
        <div className="flex flex-col items-center justify-center py-12 gap-2 text-[11px] text-[#52525b]">
          <div className="w-5 h-5 border-2 border-[#3f3f46] border-t-transparent rounded-full animate-spin" />
          <span>Fetching GitHub profile…</span>
        </div>
      )}

      {status === "error" && (
        <div className="p-3">
          <div className={`${IPOD_CARD} p-4 text-center space-y-2`}>
            <p className="text-[12px] font-semibold text-[#18181b]">
              Couldn&apos;t load live GitHub data ({errorMsg})
            </p>
            <a
              href={SOCIAL_CONFIG.github.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${IPOD_BTN_DARK} inline-block px-3 py-1.5 text-[11px] font-semibold`}
            >
              Open github.com/MichaelTahirovic ↗
            </a>
          </div>
        </div>
      )}

      {status === "ready" && profile && (
        <>
          <div className="bg-white border-b border-[#d4d4d8] px-3 py-3 flex items-center gap-3">
            <img
              src={profile.avatar_url}
              alt={profile.name ?? profile.login}
              className="w-14 h-14 rounded-full border border-[#d4d4d8] shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="text-[14px] font-bold text-[#18181b] leading-tight truncate">
                {profile.name ?? profile.login}
              </div>
              <div className="text-[10.5px] text-[#71717a]">@{profile.login}</div>
              {profile.bio && (
                <p className="text-[10.5px] text-[#3f3f46] leading-snug pt-0.5">
                  {profile.bio}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2.5 text-[10px] text-[#52525b] pt-0.5 tabular-nums">
                <span>
                  <strong className="text-[#18181b]">{profile.public_repos}</strong> repos
                </span>
                <span>
                  <strong className="text-[#18181b]">{profile.followers}</strong> followers
                </span>
                <span>
                  <strong className="text-[#18181b]">{profile.following}</strong> following
                </span>
              </div>
            </div>
          </div>

          <div className={IPOD_SECTION_HEADER}>Recent Repositories</div>
          <div className="bg-white border-b border-[#d4d4d8] divide-y divide-[#e4e4e7]">
            {repos.map((repo) => (
              <a
                key={repo.id}
                href={repo.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-[#f4f4f5] active:bg-[#e4e4e7]"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12px] font-semibold text-[#18181b] truncate">
                      {repo.name}
                    </span>
                    {repo.fork && (
                      <span className="rounded-full bg-[#f4f4f5] border border-[#d4d4d8] px-1.5 text-[8.5px] text-[#71717a]">
                        Fork
                      </span>
                    )}
                  </div>
                  {repo.description && (
                    <p className="text-[10px] text-[#52525b] line-clamp-2 leading-snug">
                      {repo.description}
                    </p>
                  )}
                  <div className="flex items-center gap-2.5 text-[9.5px] text-[#71717a] tabular-nums">
                    {repo.language && (
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{
                            backgroundColor:
                              LANGUAGE_DOT_SHADES[repo.language] ?? "#71717a",
                          }}
                        />
                        {repo.language}
                      </span>
                    )}
                    <span>★ {repo.stargazers_count}</span>
                    {repo.forks_count > 0 && <span>⑂ {repo.forks_count}</span>}
                  </div>
                </div>
                <span className="text-sm font-bold text-[#a1a1aa] shrink-0">›</span>
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function IpodSocialsView({
  platform,
}: {
  platform: IpodSocialPlatform;
}) {
  const [refreshKey, setRefreshKey] = useState(0);
  const config = SOCIAL_CONFIG[platform];

  return (
    <div className="flex flex-col w-full h-full bg-[#f4f4f5] overflow-hidden">
      {/* Slim Apple Brushed-Grey Social Sub-Header */}
      <div
        className="shrink-0 px-2.5 py-1.5 border-b border-[#d4d4d8] flex items-center justify-between gap-2"
        style={{
          background:
            "linear-gradient(180deg, #fafafa 0%, #efeff2 50%, #e4e4e7 100%)",
        }}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <img
            src={config.icon}
            alt=""
            className={`w-4 h-4 object-contain shrink-0 ${
              config.isRoundBadge ? "rounded-full" : ""
            }`}
          />
          <span className="text-[11px] font-semibold text-[#27272a] truncate">
            {config.handle}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setRefreshKey((prev) => prev + 1)}
            aria-label={`Refresh ${config.label}`}
            className={`${IPOD_BTN} px-2 py-0.5 text-[10.5px] font-bold`}
          >
            ↻
          </button>
          <a
            href={config.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${IPOD_BTN_DARK} px-2.5 py-0.5 text-[10px] font-semibold`}
          >
            Open ↗
          </a>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {platform === "instagram" && (
          <InstagramIpodView key={refreshKey} refreshKey={refreshKey} />
        )}
        {platform === "linkedin" && <LinkedInIpodView key={refreshKey} />}
        {platform === "github" && (
          <GitHubIpodView key={refreshKey} refreshKey={refreshKey} />
        )}
      </div>
    </div>
  );
}
