import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const PROFILE_URL = "https://www.threads.net/@sturdymikee";
const OUTPUT_PATH = path.join(process.cwd(), "public", "note-of-the-day.json");

async function writeSnapshot(payload) {
  await mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
}

async function main() {
  const accessToken = process.env.THREADS_ACCESS_TOKEN?.trim();
  const userId = process.env.THREADS_USER_ID?.trim() || "me";

  if (!accessToken) {
    console.warn("THREADS_ACCESS_TOKEN is not set; writing empty note-of-the-day snapshot.");
    await writeSnapshot({
      configured: false,
      note: null,
      profileUrl: PROFILE_URL,
    });
    return;
  }

  const params = new URLSearchParams({
    fields: "id,text,timestamp,permalink,media_type,media_url,is_quote_post",
    limit: "10",
    access_token: accessToken,
  });

  const endpoint = `https://graph.threads.net/v1.0/${encodeURIComponent(
    userId
  )}/threads?${params.toString()}`;

  try {
    const res = await fetch(endpoint, { cache: "no-store" });
    if (!res.ok) {
      console.warn(`Threads API returned HTTP ${res.status}; writing empty snapshot.`);
      await writeSnapshot({
        configured: false,
        note: null,
        profileUrl: PROFILE_URL,
      });
      return;
    }

    const payload = await res.json();
    const posts = Array.isArray(payload?.data) ? payload.data : [];
    const latest =
      posts.find((post) => Boolean(post?.text && String(post.text).trim().length > 0)) ??
      posts[0];

    const imageUrl =
      latest?.media_type === "IMAGE" && latest.media_url
        ? String(latest.media_url)
        : undefined;

    await writeSnapshot({
      configured: true,
      note: latest
        ? {
            text: String(latest.text ?? "").trim(),
            timestamp: String(latest.timestamp ?? ""),
            viewMoreUrl: String(latest.permalink || PROFILE_URL),
            ...(imageUrl ? { imageUrl } : {}),
          }
        : null,
      profileUrl: PROFILE_URL,
    });
    console.log("Wrote public/note-of-the-day.json snapshot.");
  } catch (err) {
    console.warn(
      `Failed to fetch Threads note (${err instanceof Error ? err.message : "unknown error"}); writing empty snapshot.`
    );
    await writeSnapshot({
      configured: false,
      note: null,
      profileUrl: PROFILE_URL,
    });
  }
}

await main();
