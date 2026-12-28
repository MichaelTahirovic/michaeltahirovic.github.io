import { ALLOWED_UNITY_GAME_IDS } from "@/app/_computerScreen/utils/gamesCatalog";

const AUDIO_CONTROL_SCRIPT = `
    (function () {
      const initialParams = new URLSearchParams(window.location.search);
      window.__mtosMuted = initialParams.get('muted') === '1';
      window.__mtosAudioList = [];
      window.__mtosMediaElements = new Set();
      window.__mtosBlockedMedia = new Set();
      const destGainMap = new WeakMap();
      const originalConnect = AudioNode.prototype.connect;
      window.audioStream = [];

      function getAggregateAudioState() {
        let hasSuspended = false;
        for (const entry of window.__mtosAudioList) {
          const st = entry && entry.ac ? entry.ac.state : '';
          if (st === 'running') return 'running';
          if (st === 'suspended') hasSuspended = true;
        }
        return hasSuspended ? 'suspended' : 'none';
      }

      function reportAudioState() {
        try {
          if (window.parent && window.parent !== window) {
            window.parent.postMessage(
              {
                event: 'mtos.audioState',
                state: getAggregateAudioState(),
                muted: window.__mtosMuted,
              },
              '*'
            );
          }
        } catch (e) {}
      }

      function applyMediaMute(muted) {
        try {
          window.__mtosMediaElements.forEach((el) => {
            try {
              el.muted = muted;
            } catch (e) {}
          });
          document.querySelectorAll('audio, video').forEach((el) => {
            window.__mtosMediaElements.add(el);
            el.muted = muted;
          });
        } catch (e) {}
      }

      // Track detached HTMLMediaElements (e.g. Unity compressed Audio clips)
      const originalMediaPlay = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (...args) {
        window.__mtosMediaElements.add(this);
        try {
          this.muted = window.__mtosMuted;
        } catch (e) {}
        const result = originalMediaPlay.apply(this, args);
        if (result && typeof result.then === 'function') {
          result.then(
            () => {
              window.__mtosBlockedMedia.delete(this);
            },
            (err) => {
              if (err && err.name === 'NotAllowedError') {
                window.__mtosBlockedMedia.add(this);
              }
            }
          );
        }
        return result;
      };

      const NativeAudio = window.Audio;
      if (typeof NativeAudio === 'function') {
        const WrappedAudio = function (...args) {
          const el = new NativeAudio(...args);
          window.__mtosMediaElements.add(el);
          try {
            el.muted = window.__mtosMuted;
          } catch (e) {}
          return el;
        };
        WrappedAudio.prototype = NativeAudio.prototype;
        window.Audio = WrappedAudio;
      }

      window.__mtosResumeAudio = function () {
        if (window.__mtosMuted) {
          reportAudioState();
          return;
        }
        for (const entry of window.__mtosAudioList) {
          if (entry.ac && entry.ac.state === 'suspended') {
            try {
              entry.ac.resume().then(reportAudioState).catch(() => {});
            } catch (e) {}
          }
        }
        if (window.__mtosBlockedMedia.size > 0) {
          const pending = Array.from(window.__mtosBlockedMedia);
          window.__mtosBlockedMedia.clear();
          for (const el of pending) {
            try {
              el.muted = false;
              const p = originalMediaPlay.call(el);
              if (p && typeof p.catch === 'function') {
                p.catch((err) => {
                  if (err && err.name === 'NotAllowedError') {
                    window.__mtosBlockedMedia.add(el);
                  }
                });
              }
            } catch (e) {}
          }
        }
        reportAudioState();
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
        } else {
          reportAudioState();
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

      function createTrackedEntry(args) {
        const ac = args.length > 0 ? new NativeAudioContext(...args) : new NativeAudioContext();
        const masterGain = ac.createGain();
        masterGain.gain.value = window.__mtosMuted ? 0 : 1;
        originalConnect.call(masterGain, ac.destination);
        destGainMap.set(ac.destination, masterGain);
        const entry = { ac, gain: masterGain };
        window.__mtosAudioList.push(entry);
        window.globalGain = masterGain;
        try {
          ac.addEventListener('statechange', reportAudioState);
        } catch (e) {}
        return entry;
      }

      let prewarmedEntry = null;
      if (NativeAudioContext) {
        try {
          prewarmedEntry = createTrackedEntry([]);
        } catch (e) {
          prewarmedEntry = null;
        }

        const WrappedAudioContext = function (...args) {
          if (
            args.length === 0 &&
            prewarmedEntry &&
            prewarmedEntry.ac &&
            prewarmedEntry.ac.state !== 'closed'
          ) {
            const ac = prewarmedEntry.ac;
            window.globalGain = prewarmedEntry.gain;
            prewarmedEntry = null;
            reportAudioState();
            return ac;
          }
          const entry = createTrackedEntry(args);
          reportAudioState();
          return entry.ac;
        };
        WrappedAudioContext.prototype = NativeAudioContext.prototype;
        window.AudioContext = WrappedAudioContext;
        if ('webkitAudioContext' in window) {
          window.webkitAudioContext = WrappedAudioContext;
        }
      }

      window.addEventListener('message', ({ data, source }) => {
        if (source !== window.parent || !data || typeof data !== 'object') {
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
          case 'audio.query':
            reportAudioState();
            break;
        }
      });

      const unlockEvents = [
        'pointerdown',
        'mousedown',
        'mouseup',
        'keydown',
        'touchstart',
        'touchend',
        'click',
      ];
      for (const evt of unlockEvents) {
        window.addEventListener(evt, () => window.__mtosResumeAudio(), {
          capture: true,
          passive: true,
        });
      }

      reportAudioState();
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
