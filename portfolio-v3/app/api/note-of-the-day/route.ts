import { NextResponse } from "next/server";

interface ThreadsApiPost {
  id?: string;
  text?: string;
  timestamp?: string;
  permalink?: string;
  media_type?: string;
  media_url?: string;
  is_quote_post?: boolean;
}

interface ThreadsApiResponse {
  data?: ThreadsApiPost[];
}

const PROFILE_URL = "https://www.threads.net/@sturdymikee";

export async function GET() {
  const accessToken = process.env.THREADS_ACCESS_TOKEN?.trim();
  const userId = process.env.THREADS_USER_ID?.trim() || "me";

  if (!accessToken) {
    return NextResponse.json(
      {
        configured: false,
        note: null,
        profileUrl: PROFILE_URL,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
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
    const res = await fetch(endpoint, {
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      return NextResponse.json(
        {
          configured: true,
          note: null,
          error: "Could not load today's note.",
          profileUrl: PROFILE_URL,
        },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const payload = (await res.json()) as ThreadsApiResponse;
    const posts = Array.isArray(payload.data) ? payload.data : [];
    const latest =
      posts.find((post) => Boolean(post.text && post.text.trim().length > 0)) ??
      posts[0];

    const imageUrl =
      latest?.media_type === "IMAGE" && latest.media_url
        ? latest.media_url
        : undefined;

    return NextResponse.json(
      {
        configured: true,
        note: latest
          ? {
              text: latest.text?.trim() ?? "",
              timestamp: latest.timestamp ?? "",
              viewMoreUrl: latest.permalink || PROFILE_URL,
              ...(imageUrl ? { imageUrl } : {}),
            }
          : null,
        profileUrl: PROFILE_URL,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch {
    return NextResponse.json(
      {
        configured: true,
        note: null,
        error: "Could not load today's note.",
        profileUrl: PROFILE_URL,
      },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
