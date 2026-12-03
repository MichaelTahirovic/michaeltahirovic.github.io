"use client";

import { useEffect, useState } from "react";

export type SocialPlatform = "instagram" | "linkedin" | "github";

interface SocialConfig {
  label: string;
  handle: string;
  url: string;
  icon: string;
  isRoundBadge?: boolean;
  accentGradient: string;
}

const SOCIAL_CONFIG: Record<SocialPlatform, SocialConfig> = {
  instagram: {
    label: "Instagram",
    handle: "@sturdyphotos",
    url: "https://www.instagram.com/sturdyphotos",
    icon: "/media/instagramLogo.png",
    accentGradient: "linear-gradient(90deg, #833ab4 0%, #fd1d1d 50%, #fcb045 100%)",
  },
  linkedin: {
    label: "LinkedIn",
    handle: "in/michaeltahirovic",
    url: "https://www.linkedin.com/in/michaeltahirovic/",
    icon: "/media/linkedinLogo.png",
    accentGradient: "linear-gradient(90deg, #004182 0%, #0a66c2 60%, #378fe9 100%)",
  },
  github: {
    label: "GitHub",
    handle: "@MichaelTahirovic",
    url: "https://github.com/MichaelTahirovic",
    icon: "/media/githubLogo.png",
    isRoundBadge: true,
    accentGradient: "linear-gradient(90deg, #161b22 0%, #24292f 65%, #424a53 100%)",
  },
};

function InstagramEmbedView({
  refreshKey,
  isInteracting,
}: {
  refreshKey: number;
  isInteracting: boolean;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="relative flex-1 w-full h-full bg-white overflow-hidden">
      {!loaded && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#f7f6f0] text-zinc-700 text-xs">
          <div className="w-6 h-6 border-2 border-[#0054e3] border-t-transparent rounded-full animate-spin" />
          <span>Loading Instagram embed (@sturdyphotos)...</span>
        </div>
      )}
      <iframe
        key={refreshKey}
        src="https://www.instagram.com/sturdyphotos/embed/"
        title="Instagram — @sturdyphotos"
        onLoad={() => setLoaded(true)}
        loading="lazy"
        className={`w-full h-full border-0 bg-white ${
          isInteracting ? "pointer-events-none" : ""
        }`}
      />
    </div>
  );
}

const LINKEDIN_PROFILE = {
  name: "Michael Tahirovic",
  headline:
    "Honours BBA & BSc Computer Science @ Wilfrid Laurier University | BDR @ Monologix | VP of Operations @ CaseHacks",
  location: "Ontario, Canada",
  photo: "/media/TDHeadshot.JPG",
  banner: "/media/larpTdSpeech.jpg",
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
      highlight: "~$85K projected revenue • 40+ product demos booked",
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

function LinkedInEmbedView() {
  return (
    <div className="@container flex-1 w-full h-full overflow-auto bg-[#f4f2ee] text-[#191919] scrollbar-retro">
      {/* LinkedIn Top Navbar */}
      <div className="sticky top-0 z-10 bg-white border-b border-zinc-200 px-3 py-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="/media/linkedinLogo.png"
            alt="LinkedIn"
            className="w-6 h-6 object-contain shrink-0"
          />
          <div className="hidden @sm:flex items-center bg-[#edf3f8] rounded px-2.5 py-1 text-[11px] text-zinc-600 min-w-[140px]">
            in/michaeltahirovic
          </div>
        </div>
        <a
          href={SOCIAL_CONFIG.linkedin.url}
          target="_blank"
          rel="noopener noreferrer"
          onMouseDown={(e) => e.stopPropagation()}
          className="shrink-0 px-3 py-1 rounded-full bg-[#0a66c2] hover:bg-[#004182] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          Open on LinkedIn ↗
        </a>
      </div>

      <div className="p-3 space-y-2.5 max-w-2xl mx-auto">
        {/* Hero Profile Card */}
        <div className="bg-white border border-zinc-300/80 rounded-lg overflow-hidden shadow-xs">
          {/* Cover Banner */}
          <div
            className="h-20 @sm:h-24 w-full relative"
            style={{ background: SOCIAL_CONFIG.linkedin.accentGradient }}
          >
            <img src={LINKEDIN_PROFILE.banner} alt="" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute right-3 bottom-2 text-[10px] font-semibold text-white/85 bg-black/20 px-2 py-0.5 rounded-full">
              {LINKEDIN_PROFILE.availability}
            </div>
          </div>

          {/* Avatar + Identity */}
          <div className="px-4 pb-4 z-1 relative">
            <div className="flex flex-wrap items-end justify-between gap-2 -mt-10 mb-2">
              <img
                src={LINKEDIN_PROFILE.photo}
                alt={LINKEDIN_PROFILE.name}
                className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-sm bg-zinc-200 shrink-0"
              />
              <div className="flex flex-wrap items-center gap-1.5 pt-11 @sm:pt-0">
                <a
                  href={SOCIAL_CONFIG.linkedin.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onMouseDown={(e) => e.stopPropagation()}
                  className="px-3.5 py-1 rounded-full bg-[#0a66c2] hover:bg-[#004182] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Connect ↗
                </a>
                <a
                  href={SOCIAL_CONFIG.linkedin.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onMouseDown={(e) => e.stopPropagation()}
                  className="px-3 py-1 rounded-full border border-[#0a66c2] text-[#0a66c2] hover:bg-[#ebf4fd] text-xs font-semibold transition-colors cursor-pointer"
                >
                  Message
                </a>
              </div>
            </div>

            <div className="space-y-1">
              <h2 className="text-lg font-bold leading-tight text-[#191919]">
                {LINKEDIN_PROFILE.name}
              </h2>
              <p className="text-xs @sm:text-[13px] text-[#191919] leading-snug">
                {LINKEDIN_PROFILE.headline}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-600 pt-0.5">
                <span>{LINKEDIN_PROFILE.location}</span>
                <span>•</span>
                <span className="font-semibold text-zinc-700">
                  {LINKEDIN_PROFILE.currentCompany}
                </span>
                <span>•</span>
                <span className="font-semibold text-zinc-700">{LINKEDIN_PROFILE.school}</span>
              </div>
            </div>
          </div>
        </div>

        {/* About Card */}
        <div className="bg-white border border-zinc-300/80 rounded-lg p-3.5 space-y-1.5 shadow-xs">
          <h3 className="text-sm font-bold text-[#191919]">About</h3>
          <p className="text-xs leading-relaxed text-zinc-800">{LINKEDIN_PROFILE.about}</p>
        </div>

        {/* Experience Card */}
        <div className="bg-white border border-zinc-300/80 rounded-lg p-3.5 space-y-2.5 shadow-xs">
          <h3 className="text-sm font-bold text-[#191919]">Experience</h3>
          <div className="divide-y divide-zinc-200">
            {LINKEDIN_PROFILE.experience.map((item) => (
              <div key={`${item.company}-${item.role}`} className="py-2 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <span className="text-xs font-bold text-[#191919]">{item.role}</span>
                  <span className="text-[10px] text-zinc-500 font-medium">{item.period}</span>
                </div>
                <div className="text-[11px] font-semibold text-zinc-700">{item.company}</div>
                <div className="text-[11px] text-zinc-600 mt-0.5">{item.highlight}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Education & Certifications */}
        <div className="grid grid-cols-1 @md:grid-cols-2 gap-2.5">
          <div className="bg-white border border-zinc-300/80 rounded-lg p-3.5 space-y-1 shadow-xs">
            <h3 className="text-sm font-bold text-[#191919]">Education</h3>
            <div className="text-xs font-bold text-[#191919]">
              {LINKEDIN_PROFILE.education.school}
            </div>
            <div className="text-[11px] text-zinc-700">{LINKEDIN_PROFILE.education.degree}</div>
            <div className="text-[10px] text-zinc-500">{LINKEDIN_PROFILE.education.years}</div>
          </div>

          <div className="bg-white border border-zinc-300/80 rounded-lg p-3.5 space-y-1.5 shadow-xs">
            <h3 className="text-sm font-bold text-[#191919]">Honors &amp; Certifications</h3>
            {LINKEDIN_PROFILE.certifications.map((cert) => (
              <div key={cert.title}>
                <div className="text-xs font-bold text-[#191919] leading-snug">{cert.title}</div>
                <div className="text-[10px] text-zinc-500">{cert.issuer}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Skills Card */}
        <div className="bg-white border border-zinc-300/80 rounded-lg p-3.5 space-y-2 shadow-xs">
          <h3 className="text-sm font-bold text-[#191919]">Top Skills</h3>
          <div className="flex flex-wrap gap-1.5">
            {LINKEDIN_PROFILE.skills.map((skill) => (
              <span
                key={skill}
                className="px-2.5 py-0.5 rounded-full bg-[#edf3f8] border border-[#c3d9ee] text-[11px] font-semibold text-[#004182]"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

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
  updated_at: string;
  fork: boolean;
}

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  Java: "#b07219",
  C: "#555555",
  "C++": "#f34b7d",
  "C#": "#178600",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Shell: "#89e051",
};

function GitHubEmbedView({ refreshKey }: { refreshKey: number }) {
  const [profile, setProfile] = useState<GitHubProfile | null>(null);
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadGitHub() {
      setLoading(true);
      setError(null);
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
          throw new Error(`GitHub API returned ${userRes.status}`);
        }

        const userData = (await userRes.json()) as GitHubProfile;
        const repoData = reposRes.ok ? ((await reposRes.json()) as GitHubRepo[]) : [];

        setProfile(userData);
        setRepos(repoData);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Unable to load GitHub profile");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadGitHub();
    return () => controller.abort();
  }, [refreshKey]);

  return (
    <div className="@container flex-1 w-full h-full overflow-auto bg-[#f6f8fa] text-[#1f2328] scrollbar-retro">
      {/* GitHub Header */}
      <div className="bg-[#24292f] text-white px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="/media/githubLogo.png"
            alt=""
            className="w-6 h-6 rounded-full bg-white p-[1px] shrink-0"
          />
          <span className="text-sm font-bold truncate">MichaelTahirovic</span>
        </div>
        <a
          href={SOCIAL_CONFIG.github.url}
          target="_blank"
          rel="noopener noreferrer"
          onMouseDown={(e) => e.stopPropagation()}
          className="shrink-0 px-2.5 py-1 rounded-md bg-[#2da44e] hover:bg-[#2c974b] text-white text-xs font-semibold cursor-pointer"
        >
          Follow on GitHub ↗
        </a>
      </div>

      <div className="p-3 space-y-3">
        {loading && (
          <div className="flex flex-col items-center justify-center py-10 gap-2 text-xs text-zinc-600">
            <div className="w-6 h-6 border-2 border-[#24292f] border-t-transparent rounded-full animate-spin" />
            <span>Fetching live GitHub profile &amp; repositories...</span>
          </div>
        )}

        {!loading && error && (
          <div className="bg-white border border-[#d0d7de] rounded-md p-4 text-center space-y-2">
            <p className="text-xs font-semibold text-zinc-800">
              Could not load live GitHub data ({error})
            </p>
            <p className="text-[11px] text-zinc-600">
              GitHub blocks direct page framing, so live profile data is fetched via the GitHub API.
            </p>
            <a
              href={SOCIAL_CONFIG.github.url}
              target="_blank"
              rel="noopener noreferrer"
              onMouseDown={(e) => e.stopPropagation()}
              className="inline-block px-3 py-1.5 rounded-md bg-[#24292f] hover:bg-[#32383f] text-white text-xs font-semibold cursor-pointer"
            >
              Open github.com/MichaelTahirovic ↗
            </a>
          </div>
        )}

        {!loading && !error && profile && (
          <>
            {/* Profile Summary Card */}
            <div className="bg-white border border-[#d0d7de] rounded-md p-3 flex flex-wrap items-center gap-3">
              <img
                src={profile.avatar_url}
                alt={profile.name ?? profile.login}
                className="w-16 h-16 rounded-full border border-[#d0d7de] shrink-0"
              />
              <div className="flex-1 min-w-[180px] space-y-1">
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <h2 className="text-base font-bold text-[#1f2328]">
                    {profile.name ?? profile.login}
                  </h2>
                  <span className="text-xs text-[#656d76]">@{profile.login}</span>
                </div>
                {profile.bio && (
                  <p className="text-xs text-[#1f2328] leading-snug">{profile.bio}</p>
                )}
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#656d76] pt-0.5">
                  <span>
                    <strong className="text-[#1f2328]">{profile.public_repos}</strong> repos
                  </span>
                  <span>
                    <strong className="text-[#1f2328]">{profile.followers}</strong> followers
                  </span>
                  <span>
                    <strong className="text-[#1f2328]">{profile.following}</strong> following
                  </span>
                  {profile.location && <span>📍 {profile.location}</span>}
                </div>
              </div>
            </div>

            {/* Recent Repositories Grid */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <h3 className="text-xs font-bold text-[#1f2328]">Recent Repositories</h3>
                <a
                  href={`${SOCIAL_CONFIG.github.url}?tab=repositories`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onMouseDown={(e) => e.stopPropagation()}
                  className="text-[11px] text-[#0969da] hover:underline cursor-pointer"
                >
                  View all ↗
                </a>
              </div>

              <div className="grid grid-cols-1 @md:grid-cols-2 gap-2">
                {repos.map((repo) => (
                  <a
                    key={repo.id}
                    href={repo.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseDown={(e) => e.stopPropagation()}
                    className="block bg-white border border-[#d0d7de] hover:border-[#0969da] rounded-md p-2.5 transition-colors space-y-1.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-[#0969da] truncate">
                        {repo.name}
                      </span>
                      {repo.fork && (
                        <span className="shrink-0 text-[10px] px-1.5 py-0.2 rounded-full border border-[#d0d7de] text-[#656d76]">
                          Fork
                        </span>
                      )}
                    </div>
                    {repo.description && (
                      <p className="text-[11px] text-[#656d76] line-clamp-2 leading-snug">
                        {repo.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-[10px] text-[#656d76]">
                      {repo.language && (
                        <span className="flex items-center gap-1">
                          <span
                            className="w-2.5 h-2.5 rounded-full inline-block"
                            style={{
                              backgroundColor: LANGUAGE_COLORS[repo.language] ?? "#6e7781",
                            }}
                          />
                          {repo.language}
                        </span>
                      )}
                      <span>★ {repo.stargazers_count}</span>
                      {repo.forks_count > 0 && <span>⑂ {repo.forks_count}</span>}
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function SocialEmbed({
  platform,
  isInteracting = false,
}: {
  platform: SocialPlatform;
  isInteracting?: boolean;
}) {
  const [refreshKey, setRefreshKey] = useState(0);
  const config = SOCIAL_CONFIG[platform];

  return (
    <div className="flex flex-col w-full h-full bg-[#ece9d8] text-black overflow-hidden">
      {/* Classic XP Internet Explorer Address Bar */}
      <div className="flex items-center gap-1.5 px-2 py-1.5 bg-[#ece9d8] border-b border-[#aca899] shrink-0">
        <span className="text-[11px] text-zinc-700 font-semibold select-none shrink-0">
          Address
        </span>
        <div className="flex-1 flex items-center gap-1.5 min-w-0 bg-white win98-inset px-2 py-0.5">
          <img
            src={config.icon}
            alt=""
            className={`w-3.5 h-3.5 object-contain shrink-0 pointer-events-none select-none ${
              config.isRoundBadge ? "rounded-full" : ""
            }`}
          />
          <span className="text-[11px] text-black truncate select-text">{config.url}</span>
        </div>
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setRefreshKey((prev) => prev + 1)}
          title={`Refresh ${config.label}`}
          className="win98-bevel bg-[#ece9d8] hover:bg-white px-2 py-0.5 text-[11px] font-bold text-black cursor-pointer shrink-0"
        >
          ↻
        </button>
        <a
          href={config.url}
          target="_blank"
          rel="noopener noreferrer"
          onMouseDown={(e) => e.stopPropagation()}
          title={`Open ${config.label} in a new browser tab`}
          className="win98-bevel bg-[#ece9d8] hover:bg-white px-2 py-0.5 text-[11px] font-bold text-[#003c74] cursor-pointer shrink-0"
        >
          Open ↗
        </a>
      </div>

      {/* Embedded Social Content */}
      <div className="flex-1 min-h-0 flex flex-col win98-inset m-1 overflow-hidden">
        {platform === "instagram" && (
          <InstagramEmbedView
            key={refreshKey}
            refreshKey={refreshKey}
            isInteracting={isInteracting}
          />
        )}
        {platform === "linkedin" && <LinkedInEmbedView key={refreshKey} />}
        {platform === "github" && <GitHubEmbedView refreshKey={refreshKey} />}
      </div>

      {/* Classic XP Status Bar */}
      <div className="win98-inset bg-[#ece9d8] px-2 py-0.5 flex items-center justify-between gap-2 text-[10px] text-zinc-700 shrink-0">
        <span className="truncate">
          {config.label} ({config.handle})
        </span>
        <span className="shrink-0">Internet • Embedded</span>
      </div>
    </div>
  );
}
