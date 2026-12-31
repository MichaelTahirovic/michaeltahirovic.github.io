/**
 * MTOS & iPod Embedded Bridge for CatRunner (Whiskers Rush)
 * Provides:
 *  - Desktop GameEmbed audio/mute synchronization (?muted=1, postMessage, __mtosApplyMute/__mtosResumeAudio)
 *  - iPod embedded compact layout (?ipod=1) + Click Wheel input bridge (__mtosIpodAction / ipod.action)
 */
(function () {
  const params = new URLSearchParams(window.location.search);
  const isIpodEmbedded = params.get('ipod') === '1';
  const startMuted = params.get('muted') === '1';

  function reportAudioState() {
    try {
      const ctx = window.soundManager && window.soundManager.ctx;
      const state = ctx ? ctx.state : 'none';
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ event: 'mtos.audioState', state }, '*');
      }
    } catch {
      // Ignore cross-origin errors
    }
  }

  function applyMute(muted) {
    const sm = window.soundManager;
    const isMuted = Boolean(muted);
    if (sm) {
      sm.muted = isMuted;
      try {
        if (sm.masterGain && sm.ctx) {
          sm.masterGain.gain.setValueAtTime(isMuted ? 0 : 1, sm.ctx.currentTime);
        }
      } catch {
        // Ignore gain scheduling errors
      }
    }
    const btnSound = document.getElementById('btn-sound');
    if (btnSound) {
      btnSound.textContent = isMuted ? '🔇' : '🔊';
    }
    reportAudioState();
  }

  function resumeAudio() {
    const sm = window.soundManager;
    if (!sm) return;
    try {
      if (typeof sm.ensureContext === 'function') {
        sm.ensureContext();
      } else if (sm.ctx && sm.ctx.state === 'suspended') {
        sm.ctx.resume().catch(function () {});
      }
    } catch {
      // Ignore autoplay errors
    }
    setTimeout(reportAudioState, 60);
  }

  function cycleSkin(delta) {
    const btns = Array.from(document.querySelectorAll('.skin-btn'));
    if (!btns.length) return;
    const curIdx = btns.findIndex(function (b) {
      return b.classList.contains('active');
    });
    const nextIdx = ((curIdx < 0 ? 0 : curIdx) + delta + btns.length) % btns.length;
    btns[nextIdx].click();
  }

  function handleIpodAction(action) {
    const game = window.gameInstance;
    if (!game) return;

    resumeAudio();

    if (action === 'left') {
      if (game.state === 'playing') {
        game.input.handleLeft();
      } else if (game.state === 'start') {
        cycleSkin(-1);
      }
      return;
    }

    if (action === 'right') {
      if (game.state === 'playing') {
        game.input.handleRight();
      } else if (game.state === 'start') {
        cycleSkin(1);
      }
      return;
    }

    if (action === 'up') {
      if (game.state === 'playing') {
        game.input.handleJump();
      } else if (game.state === 'start' || game.state === 'gameover') {
        game.startGame();
      }
      return;
    }

    if (action === 'down') {
      if (game.state === 'playing') {
        game.input.handleSlide();
      } else if (game.state === 'paused') {
        const restartBtn = document.getElementById('btn-restart-pause');
        if (restartBtn) restartBtn.click();
      }
      return;
    }

    if (action === 'select') {
      if (game.state === 'start' || game.state === 'gameover') {
        game.startGame();
      } else if (game.state === 'paused') {
        game.togglePause();
      } else if (game.state === 'playing') {
        game.input.handleJump();
      }
      return;
    }

    if (action === 'pause') {
      if (game.state === 'playing' || game.state === 'paused') {
        game.togglePause();
      }
    }
  }

  window.__mtosApplyMute = applyMute;
  window.__mtosResumeAudio = resumeAudio;
  window.__mtosIpodAction = handleIpodAction;

  window.addEventListener('message', function (event) {
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.event === 'mute.enable') applyMute(true);
    else if (data.event === 'mute.disable') applyMute(false);
    else if (data.event === 'audio.resume') resumeAudio();
    else if (data.event === 'audio.query') reportAudioState();
    else if (data.event === 'ipod.action' && typeof data.action === 'string') {
      handleIpodAction(data.action);
    }
  });

  if (isIpodEmbedded) {
    const style = document.createElement('style');
    style.textContent = [
      'body.ipod-embedded .overlay-screen { padding: 8px !important; }',
      'body.ipod-embedded .menu-card { width: 100% !important; max-width: 310px !important; max-height: 100% !important; padding: 12px 12px 10px !important; border-radius: 14px !important; gap: 6px !important; overflow-y: auto !important; }',
      'body.ipod-embedded .brand-badge { font-size: 9px !important; padding: 2px 8px !important; margin-bottom: 2px !important; }',
      'body.ipod-embedded .game-title { font-size: 28px !important; line-height: 0.96 !important; margin: 0 !important; }',
      'body.ipod-embedded .tagline { font-size: 11px !important; margin: 0 0 2px !important; }',
      'body.ipod-embedded .high-score-banner { padding: 5px 10px !important; margin: 0 !important; }',
      'body.ipod-embedded .high-score-banner .crown-icon { font-size: 16px !important; }',
      'body.ipod-embedded .high-score-text .sub { font-size: 8px !important; }',
      'body.ipod-embedded .high-score-text .val { font-size: 15px !important; }',
      'body.ipod-embedded .skin-selector { margin: 2px 0 !important; }',
      'body.ipod-embedded .selector-label { font-size: 9px !important; margin-bottom: 4px !important; }',
      'body.ipod-embedded .skin-options { gap: 5px !important; }',
      'body.ipod-embedded .skin-btn { padding: 5px 4px !important; border-radius: 8px !important; }',
      'body.ipod-embedded .cat-preview { width: 22px !important; height: 22px !important; }',
      'body.ipod-embedded .skin-name { font-size: 9px !important; }',
      'body.ipod-embedded .btn-primary { padding: 9px 14px !important; border-radius: 12px !important; }',
      'body.ipod-embedded .btn-primary .btn-text { font-size: 14px !important; }',
      'body.ipod-embedded .btn-primary .btn-subtext { font-size: 9px !important; }',
      'body.ipod-embedded .btn-secondary, body.ipod-embedded .btn-tertiary { padding: 7px 12px !important; font-size: 11px !important; }',
      'body.ipod-embedded .instructions-pill { font-size: 9px !important; padding: 6px 8px !important; gap: 2px !important; }',
      'body.ipod-embedded .menu-footer, body.ipod-embedded #virtual-controls { display: none !important; }',
      'body.ipod-embedded .hud-top { padding: 8px 8px 0 !important; gap: 6px !important; }',
      'body.ipod-embedded .stat-pill { padding: 4px 8px !important; gap: 4px !important; }',
      'body.ipod-embedded .stat-icon { font-size: 14px !important; }',
      'body.ipod-embedded .stat-label { font-size: 7.5px !important; }',
      'body.ipod-embedded .stat-number { font-size: 13px !important; }',
      'body.ipod-embedded .icon-btn { width: 32px !important; height: 32px !important; font-size: 14px !important; }',
      'body.ipod-embedded .hud-bottom { padding: 0 10px 8px !important; }',
      'body.ipod-embedded .gameover-cat-reaction { font-size: 32px !important; }',
      'body.ipod-embedded .menu-heading { font-size: 20px !important; margin: 0 !important; }',
      'body.ipod-embedded .stats-grid { gap: 6px !important; }',
      'body.ipod-embedded .grid-stat { padding: 6px !important; }',
      'body.ipod-embedded .grid-stat .label { font-size: 8px !important; }',
      'body.ipod-embedded .grid-stat .value { font-size: 14px !important; }',
    ].join('\n');
    document.head.appendChild(style);
    document.body.classList.add('ipod-embedded');

    const subtext = document.querySelector('#btn-start .btn-subtext');
    if (subtext) {
      subtext.textContent = 'Use iPod Click Wheel';
    }
    const inst = document.querySelector('.instructions-pill');
    if (inst) {
      inst.innerHTML =
        '<div class="instruction-item"><span>◀ ▶</span> Switch Lanes (Wheel Left / Right)</div>' +
        '<div class="instruction-item"><span>▲ / ●</span> Jump Obstacles (Wheel Top / Center)</div>' +
        '<div class="instruction-item"><span>▼</span> Slide Under Tables (Wheel Bottom)</div>';
    }
  }

  if (startMuted) {
    applyMute(true);
  } else {
    // Sync button icon and report initial audio state
    setTimeout(reportAudioState, 120);
  }
})();
