export interface ShareEnvelopePayload {
  name: string;
  location: string;
  custom: string;
}

export interface FormattedEnvelopeMessage {
  greeting: string;
  body: string;
  signoff: string | null;
  ps: string | null;
}

export function buildShareLink(
  origin: string,
  payload: ShareEnvelopePayload
): string {
  const params = new URLSearchParams();
  const cleanName = payload.name.trim();
  const cleanLocation = payload.location.trim();
  const cleanCustom = payload.custom.trim();

  if (cleanName) {
    params.set("name", cleanName);
  }
  if (cleanCustom) {
    params.set("custom", cleanCustom);
  } else if (cleanLocation) {
    params.set("location", cleanLocation);
  }

  const query = params.toString();
  const cleanOrigin = origin.replace(/\/+$/, "");
  return query ? `${cleanOrigin}/?${query}` : `${cleanOrigin}/`;
}

export function parseShareEnvelopeFromSearch(
  search: string
): ShareEnvelopePayload | null {
  const params = new URLSearchParams(search);
  const name = (params.get("name") ?? "").trim();
  const location = (params.get("location") ?? "").trim();
  const custom = (params.get("custom") ?? "").trim();

  if (!name && !location && !custom) {
    return null;
  }

  return { name, location, custom };
}

export function formatShareEnvelopeMessage(
  payload: ShareEnvelopePayload
): FormattedEnvelopeMessage {
  const cleanName = payload.name.trim();
  const cleanLocation = payload.location.trim();
  const cleanCustom = payload.custom.trim();

  const greeting = `Hey ${cleanName || "there"},`;

  if (cleanCustom) {
    return {
      greeting,
      body: cleanCustom,
      signoff: null,
      ps: null,
    };
  }

  return {
    greeting,
    body: `It was a pleasure meeting you at ${cleanLocation || "our recent chat"}! Here's my portfolio site I mentioned during our chat. Hope you enjoy!`,
    signoff: "From, Michael Tahirovic",
    ps: "P.S. Click professional site for a more formal website.",
  };
}

export const SHARE_COMMAND_USAGE_LINES: string[] = [
  "Usage: share [Name] [Location]",
  "   or: share [Name] [Location] [Custom message]",
  "   or: share [Name] [] [Custom message]",
  "Example: share [Alex] [SpurHacks]",
];

export function parseConsoleShareArgs(
  rawRest: string
):
  | { ok: true; payload: ShareEnvelopePayload }
  | { ok: false; errorLines: string[] } {
  const matches = Array.from(rawRest.matchAll(/\[([^\]]*)\]/g));

  if (matches.length < 2 || matches.length > 3) {
    return {
      ok: false,
      errorLines: [
        "Please wrap each variable in square brackets.",
        ...SHARE_COMMAND_USAGE_LINES,
      ],
    };
  }

  const name = (matches[0]?.[1] ?? "").trim();
  const location = (matches[1]?.[1] ?? "").trim();
  const custom = (matches[2]?.[1] ?? "").trim();

  if (!name) {
    return {
      ok: false,
      errorLines: ["Name cannot be empty.", ...SHARE_COMMAND_USAGE_LINES],
    };
  }

  if (!location && !custom) {
    return {
      ok: false,
      errorLines: [
        "Provide a location or a custom message.",
        ...SHARE_COMMAND_USAGE_LINES,
      ],
    };
  }

  return {
    ok: true,
    payload: { name, location, custom },
  };
}
