import { ALLOWED_UNITY_GAME_IDS } from "@/app/_computerScreen/utils/gamesCatalog";

const AUDIO_CONTROL_SCRIPT = `
    (function () {
      const initialParams = new URLSearchParams(window.location.search);
      window.__mtosMuted = initialParams.get('muted') === '1';
      window.__mtosAudioList = [];
      const destGainMap = new WeakMap();
      const originalConnect = AudioNode.prototype.connect;
      window.audioStream = [];

      function applyMediaMute(muted) {
        try {
          document.querySelectorAll('audio, video').forEach((el) => {
            el.muted = muted;
          });
        } catch (e) {}
      }

      window.__mtosResumeAudio = function () {
        if (window.__mtosMuted) return;
        for (const entry of window.__mtosAudioList) {
          if (entry.ac && entry.ac.state === 'suspended') {
            entry.ac.resume().catch(() => {});
          }
        }
      };

      window.__mtosApplyMute = function (muted) {
        window.__mtosMuted = Boolean(muted);
        for (const entry of window.__mtosAudioList) {
          if (entry.gain && entry.gain.gain) {
            entry.gain.gain.value = window.__mtosMuted ? 0 : 1;
          }
        }
        applyMediaMute(window.__mtosMuted);
        if (!window.__mtosMuted) {
          window.__mtosResumeAudio();
        }
      };

      AudioNode.prototype.connect = function (destination, ...args) {
        const mappedGain =
          destination && typeof destination === 'object'
            ? destGainMap.get(destination)
            : undefined;
        if (mappedGain) {
          return originalConnect.call(this, mappedGain, ...args);
        }
        return originalConnect.call(this, destination, ...args);
      };

      const NativeAudioContext = window.AudioContext || window.webkitAudioContext;
      window.AudioContextOrigin = NativeAudioContext;

      if (NativeAudioContext) {
        const WrappedAudioContext = function (...args) {
          const ac = new NativeAudioContext(...args);
          const masterGain = ac.createGain();
          masterGain.gain.value = window.__mtosMuted ? 0 : 1;
          originalConnect.call(masterGain, ac.destination);
          destGainMap.set(ac.destination, masterGain);
          window.__mtosAudioList.push({ ac, gain: masterGain });
          window.globalGain = masterGain;
          return ac;
        };
        WrappedAudioContext.prototype = NativeAudioContext.prototype;
        window.AudioContext = WrappedAudioContext;
        if ('webkitAudioContext' in window) {
          window.webkitAudioContext = WrappedAudioContext;
        }
      }

      window.addEventListener('message', ({ data, origin }) => {
        if (origin !== window.location.origin || !data || typeof data !== 'object') {
          return;
        }
        switch (data.event) {
          case 'mute.enable':
            window.__mtosApplyMute(true);
            break;
          case 'mute.disable':
            window.__mtosApplyMute(false);
            break;
          case 'audio.resume':
            window.__mtosResumeAudio();
            break;
        }
      });

      const unlockEvents = ['pointerdown', 'keydown', 'touchstart', 'click'];
      for (const evt of unlockEvents) {
        window.addEventListener(evt, () => window.__mtosResumeAudio(), {
          capture: true,
          passive: true,
        });
      }
    })();
`;

const UNITY_AUDIO_OVERRIDE_RE =
  /window\.audioStream\s*=\s*\[\];[\s\S]*?return ac;\s*\};/;

export async function GET(
  _request: Request,
  context: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await context.params;

  if (!ALLOWED_UNITY_GAME_IDS.has(gameId)) {
    return new Response("Game not found.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const upstreamUrl = `https://play.unity.com/api/v1/games/game/${encodeURIComponent(
    gameId
  )}/build/latest/frame`;

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      cache: "no-store",
      redirect: "follow",
    });

    if (!upstreamRes.ok) {
      throw new Error(`Upstream returned ${upstreamRes.status}`);
    }

    let html = await upstreamRes.text();

    if (UNITY_AUDIO_OVERRIDE_RE.test(html)) {
      html = html.replace(UNITY_AUDIO_OVERRIDE_RE, () => AUDIO_CONTROL_SCRIPT);
    } else if (html.includes("</head>")) {
      html = html.replace(
        "</head>",
        () => `<script>${AUDIO_CONTROL_SCRIPT}</script>\n</head>`
      );
    } else {
      html = `<script>${AUDIO_CONTROL_SCRIPT}</script>\n${html}`;
    }

    html = html.replace(
      "origin !== 'https://play.unity.com'",
      "origin !== window.location.origin"
    );

    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    const fallbackHtml = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Game Unavailable</title></head>
<body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#000;color:#e5e7eb;font-family:Tahoma,sans-serif;text-align:center;padding:16px;">
  <div>
    <p style="margin:0 0 8px;font-weight:bold;">Could not load game right now.</p>
    <p style="margin:0;font-size:12px;color:#9ca3af;">Try clicking Reload or Open ↗ to play in a new tab.</p>
  </div>
</body>
</html>`;
    return new Response(fallbackHtml, {
      status: 502,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }
}
