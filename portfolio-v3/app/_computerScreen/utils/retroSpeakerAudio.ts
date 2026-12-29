"use client";

interface RetroSpeakerGraph {
  ctx: AudioContext;
  inputBus: GainNode;
  damageGain: GainNode;
  dryGain: GainNode;
  wetGain: GainNode;
  deskVolumeGain: GainNode;
  hissGain: GainNode;
  highpass: BiquadFilterNode;
  midPeak: BiquadFilterNode;
  lowpassPre: BiquadFilterNode;
  lowpassPost: BiquadFilterNode;
  grainShaper: WaveShaperNode;
}

const ZOOM_OUT_RAMP_SECONDS = 0.55;
const ZOOM_IN_DELAY_SECONDS = 0.85;
const ZOOM_IN_RAMP_SECONDS = 0.8;
const HISS_TOGGLE_RAMP_SECONDS = 0.2;
const HISS_LEVEL = 0.012;
const WET_LEVEL = 0.62;

type SpeakerDamageLevel = 0 | 1 | 2 | 3 | 4;

const DAMAGE_PRESETS: Record<
  SpeakerDamageLevel,
  {
    gain: number;
    highpassHz: number;
    lowpassPreHz: number;
    lowpassPostHz: number;
    drive: number;
    hissMult: number;
  }
> = {
  0: {
    gain: 1.0,
    highpassHz: 340,
    lowpassPreHz: 3800,
    lowpassPostHz: 4400,
    drive: 2.4,
    hissMult: 1.0,
  },
  1: {
    gain: 0.85,
    highpassHz: 480,
    lowpassPreHz: 2800,
    lowpassPostHz: 3200,
    drive: 4.5,
    hissMult: 2.2,
  },
  2: {
    gain: 0.62,
    highpassHz: 680,
    lowpassPreHz: 1900,
    lowpassPostHz: 2200,
    drive: 9.0,
    hissMult: 4.0,
  },
  3: {
    gain: 0.34,
    highpassHz: 860,
    lowpassPreHz: 1300,
    lowpassPostHz: 1500,
    drive: 18.0,
    hissMult: 5.8,
  },
  4: {
    gain: 0.0,
    highpassHz: 1000,
    lowpassPreHz: 900,
    lowpassPostHz: 900,
    drive: 24.0,
    hissMult: 0.0,
  },
};

let graph: RetroSpeakerGraph | null = null;
let lastEnabled = false;
let lastAudioActive = false;
let lastSpeakerDamageLevel: SpeakerDamageLevel = 0;
let lastDeskGrain = 0;
let lastDeskVolume = 0.5;
const connectedSources = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>();
const attachedElements = new Set<HTMLAudioElement>();
const rawSfxBuffers = new Map<string, Promise<ArrayBuffer | null>>();
const decodedSfxBuffers = new Map<string, AudioBuffer>();
const decodingSfxPromises = new Map<string, Promise<AudioBuffer | null>>();

const getAudioContextConstructor = (): typeof AudioContext | null => {
  if (typeof window === "undefined") return null;
  const win = window as typeof globalThis & { webkitAudioContext?: typeof AudioContext };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
};

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

const deskVolumeToGain = (v: number): number => {
  const c = clamp01(v);
  if (c <= 0) return 0;
  if (c <= 0.5) return Math.pow(c / 0.5, 1.6);
  return 1 + ((c - 0.5) / 0.5) * 1.4;
};

const getDeskHissTarget = (enabled: boolean, audioActive: boolean): number => {
  if (!enabled || !audioActive || lastSpeakerDamageLevel >= 4) return 0;
  const preset = DAMAGE_PRESETS[lastSpeakerDamageLevel];
  return HISS_LEVEL * (preset.hissMult + lastDeskGrain * 3.8);
};

const buildSpeakerGrainCurve = (
  samples = 2048,
  drive = 2.4,
  grainAmount = 0
): Float32Array<ArrayBuffer> => {
  const g = clamp01(grainAmount);
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const baseLevels = drive >= 12 ? 8 : drive >= 6 ? 16 : 32;

  if (g === 0) {
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      // Soft small-cone overdrive mixed with 5-bit-like quantization grain
      const driven = Math.tanh(x * drive);
      const quantized = Math.round(driven * baseLevels) / baseLevels;
      curve[i] = driven * 0.55 + quantized * 0.45;
    }
    return curve;
  }

  const effectiveDrive = drive * Math.pow(7.5, g);
  const levels = Math.max(4, Math.round(baseLevels * Math.pow(0.14, g)));
  const quantWeight = 0.45 + g * 0.4;
  const drivenWeight = 1 - quantWeight;
  const makeup = 1 / (1 + g * 0.22);

  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    const shaped = Math.tanh((x + g * 0.08 * Math.sin(x * 18)) * effectiveDrive);
    const quantized = Math.round(shaped * levels) / levels;
    curve[i] = (shaped * drivenWeight + quantized * quantWeight) * makeup;
  }

  return curve;
};

const createAmpHissSource = (ctx: AudioContext): AudioBufferSourceNode => {
  const durationSeconds = 2;
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSeconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const channel = buffer.getChannelData(0);

  // Simple 1-pole pink-weighted noise plus sparse tiny dust crackles
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.08 * white) / 1.08;
    let sample = last * 1.9 + white * 0.12;
    if (Math.random() < 0.00045) {
      sample += (Math.random() * 2 - 1) * 0.45;
    }
    channel[i] = Math.max(-1, Math.min(1, sample));
  }

  const noiseSource = ctx.createBufferSource();
  noiseSource.buffer = buffer;
  noiseSource.loop = true;
  return noiseSource;
};

const ensureGraph = (): RetroSpeakerGraph | null => {
  if (graph) return graph;

  const AudioCtx = getAudioContextConstructor();
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const inputBus = ctx.createGain();
  inputBus.gain.value = 1;

  const preset = DAMAGE_PRESETS[lastSpeakerDamageLevel];
  const damageGain = ctx.createGain();
  damageGain.gain.value = preset.gain;
  inputBus.connect(damageGain);

  // Path 1: Clean direct stereo path
  const dryGain = ctx.createGain();
  dryGain.gain.value = lastEnabled ? 0 : 1;
  damageGain.connect(dryGain);
  dryGain.connect(ctx.destination);

  // Path 2: Early-2000s cheap beige plastic PC speaker chain (mono center-forward, quieter)
  const monoSum = ctx.createGain();
  monoSum.channelCount = 1;
  monoSum.channelCountMode = "explicit";
  monoSum.channelInterpretation = "speakers";

  const highpass = ctx.createBiquadFilter();
  highpass.type = "highpass";
  highpass.frequency.value = preset.highpassHz;
  highpass.Q.value = 0.85;

  const midPeak = ctx.createBiquadFilter();
  midPeak.type = "peaking";
  midPeak.frequency.value = 1450;
  midPeak.Q.value = 1.6;
  midPeak.gain.value = 6.5;

  const lowpassPre = ctx.createBiquadFilter();
  lowpassPre.type = "lowpass";
  lowpassPre.frequency.value = preset.lowpassPreHz;
  lowpassPre.Q.value = 1.1;

  const grainShaper = ctx.createWaveShaper();
  grainShaper.curve = buildSpeakerGrainCurve(2048, preset.drive);
  grainShaper.oversample = "2x";

  const lowpassPost = ctx.createBiquadFilter();
  lowpassPost.type = "lowpass";
  lowpassPost.frequency.value = preset.lowpassPostHz;
  lowpassPost.Q.value = 0.7;

  const wetGain = ctx.createGain();
  wetGain.gain.value = lastEnabled ? WET_LEVEL : 0;

  // Dedicated desk-only master volume gain (does NOT affect dry zoomed-in path)
  const deskVolumeGain = ctx.createGain();
  deskVolumeGain.gain.value = deskVolumeToGain(lastDeskVolume);

  // Center-forward spatial panner sitting directly in front of the listener on the desk
  const forwardPanner = ctx.createPanner();
  forwardPanner.panningModel = "HRTF";
  forwardPanner.distanceModel = "inverse";
  forwardPanner.refDistance = 1;
  forwardPanner.rolloffFactor = 1;
  forwardPanner.coneInnerAngle = 65;
  forwardPanner.coneOuterAngle = 140;
  forwardPanner.coneOuterGain = 0.4;

  if (forwardPanner.positionX) {
    forwardPanner.positionX.value = 0;
    forwardPanner.positionY.value = 0;
    forwardPanner.positionZ.value = -1.6;
    forwardPanner.orientationX.value = 0;
    forwardPanner.orientationY.value = 0;
    forwardPanner.orientationZ.value = 1;
  } else {
    forwardPanner.setPosition(0, 0, -1.6);
    forwardPanner.setOrientation(0, 0, 1);
  }
  deskVolumeGain.connect(forwardPanner);
  forwardPanner.connect(ctx.destination);

  damageGain.connect(monoSum);
  monoSum.connect(highpass);
  highpass.connect(midPeak);
  midPeak.connect(lowpassPre);
  lowpassPre.connect(grainShaper);
  grainShaper.connect(lowpassPost);
  lowpassPost.connect(wetGain);
  wetGain.connect(deskVolumeGain);

  // Path 3: Subtle desktop amp hiss & dust crackle while active & zoomed out
  const hissSource = createAmpHissSource(ctx);
  const hissBandpass = ctx.createBiquadFilter();
  hissBandpass.type = "bandpass";
  hissBandpass.frequency.value = 2200;
  hissBandpass.Q.value = 0.85;

  const hissGain = ctx.createGain();
  hissGain.gain.value = 0;

  hissSource.connect(hissBandpass);
  hissBandpass.connect(hissGain);
  hissGain.connect(deskVolumeGain);
  hissSource.start();

  graph = {
    ctx,
    inputBus,
    damageGain,
    dryGain,
    wetGain,
    deskVolumeGain,
    hissGain,
    highpass,
    midPeak,
    lowpassPre,
    lowpassPost,
    grainShaper,
  };
  applyDeskToneAndVolume(graph, 0);
  return graph;
};

const applyDeskToneAndVolume = (
  g: RetroSpeakerGraph,
  rampSeconds: number
): void => {
  const preset = DAMAGE_PRESETS[lastSpeakerDamageLevel];
  const now = g.ctx.currentTime;
  const highpassTarget = preset.highpassHz + lastDeskGrain * 340;
  const midPeakGainTarget = 6.5 + lastDeskGrain * 4.5;
  const lowpassPreTarget =
    lastDeskGrain === 0
      ? preset.lowpassPreHz
      : Math.min(5400, preset.lowpassPreHz + lastDeskGrain * 1200);
  const lowpassPostTarget =
    lastDeskGrain === 0
      ? preset.lowpassPostHz
      : Math.max(1200, preset.lowpassPostHz - lastDeskGrain * 1400);
  const hissTarget = getDeskHissTarget(lastEnabled, lastAudioActive);
  const volTarget = deskVolumeToGain(lastDeskVolume);

  if (rampSeconds <= 0) {
    g.highpass.frequency.setValueAtTime(highpassTarget, now);
    g.midPeak.gain.setValueAtTime(midPeakGainTarget, now);
    g.lowpassPre.frequency.setValueAtTime(lowpassPreTarget, now);
    g.lowpassPost.frequency.setValueAtTime(lowpassPostTarget, now);
    g.hissGain.gain.setValueAtTime(hissTarget, now);
    g.deskVolumeGain.gain.setValueAtTime(volTarget, now);
  } else {
    rampParam(g.highpass.frequency, highpassTarget, now, rampSeconds);
    rampParam(g.midPeak.gain, midPeakGainTarget, now, rampSeconds);
    rampParam(g.lowpassPre.frequency, lowpassPreTarget, now, rampSeconds);
    rampParam(g.lowpassPost.frequency, lowpassPostTarget, now, rampSeconds);
    rampParam(g.hissGain.gain, hissTarget, now, rampSeconds);
    rampParam(g.deskVolumeGain.gain, volTarget, now, rampSeconds);
  }

  g.grainShaper.curve = buildSpeakerGrainCurve(
    2048,
    preset.drive,
    lastDeskGrain
  );
};

const rampParam = (
  param: AudioParam,
  targetValue: number,
  now: number,
  rampSeconds: number,
  delaySeconds = 0
) => {
  const currentValue = param.value;
  param.cancelScheduledValues(now);
  param.setValueAtTime(currentValue, now);
  if (delaySeconds > 0) {
    param.setValueAtTime(currentValue, now + delaySeconds);
  }
  param.linearRampToValueAtTime(targetValue, now + delaySeconds + rampSeconds);
};

export const resumeRetroSpeakerContext = (): void => {
  if (!graph) return;
  if (graph.ctx.state === "suspended") {
    void graph.ctx.resume().catch(() => {});
  }
};

export const attachAudioToRetroSpeaker = (audioEl: HTMLAudioElement): void => {
  const g = ensureGraph();
  if (!g) return;

  attachedElements.add(audioEl);

  if (!connectedSources.has(audioEl)) {
    try {
      const source = g.ctx.createMediaElementSource(audioEl);
      source.connect(g.inputBus);
      connectedSources.set(audioEl, source);
    } catch {
      // Ignore if element cannot be re-attached
    }
  }

  resumeRetroSpeakerContext();
};

export const detachAudioFromRetroSpeaker = (audioEl: HTMLAudioElement): void => {
  attachedElements.delete(audioEl);
};

export const stopRetroSpeakerImmediately = (): void => {
  lastEnabled = false;

  attachedElements.forEach((el) => {
    try {
      el.pause();
    } catch {
      // Ignore pause errors on detached elements
    }
  });

  if (!graph) return;

  const now = graph.ctx.currentTime;
  graph.dryGain.gain.cancelScheduledValues(now);
  graph.dryGain.gain.setValueAtTime(1, now);
  graph.wetGain.gain.cancelScheduledValues(now);
  graph.wetGain.gain.setValueAtTime(0, now);
  graph.hissGain.gain.cancelScheduledValues(now);
  graph.hissGain.gain.setValueAtTime(0, now);

  if (graph.ctx.state === "running") {
    void graph.ctx.suspend().catch(() => {});
  }
};

export const setSpeakerDamageLevel = (level: SpeakerDamageLevel): void => {
  lastSpeakerDamageLevel = level;
  if (!graph) return;

  const preset = DAMAGE_PRESETS[level];
  const now = graph.ctx.currentTime;

  rampParam(graph.damageGain.gain, preset.gain, now, 0.14);
  applyDeskToneAndVolume(graph, 0.14);
};

export const setDeskSpeakerGrain = (grain: number): void => {
  lastDeskGrain = clamp01(grain);
  if (!graph) return;
  applyDeskToneAndVolume(graph, 0.04);
};

export const setDeskSpeakerVolume = (volume: number): void => {
  lastDeskVolume = clamp01(volume);
  if (!graph) return;
  const now = graph.ctx.currentTime;
  rampParam(graph.deskVolumeGain.gain, deskVolumeToGain(lastDeskVolume), now, 0.04);
};

export const getDeskSpeakerControls = (): { grain: number; volume: number } => ({
  grain: lastDeskGrain,
  volume: lastDeskVolume,
});

export const setRetroSpeakerState = ({
  enabled,
  audioActive,
}: {
  enabled: boolean;
  audioActive: boolean;
}): void => {
  lastAudioActive = audioActive;
  if (!graph) {
    lastEnabled = enabled;
    return;
  }

  if (enabled || audioActive) {
    resumeRetroSpeakerContext();
  }

  const now = graph.ctx.currentTime;
  const hissTarget = getDeskHissTarget(enabled, audioActive);

  if (enabled !== lastEnabled) {
    lastEnabled = enabled;
    const delay = enabled ? 0 : ZOOM_IN_DELAY_SECONDS;
    const ramp = enabled ? ZOOM_OUT_RAMP_SECONDS : ZOOM_IN_RAMP_SECONDS;

    rampParam(graph.dryGain.gain, enabled ? 0 : 1, now, ramp, delay);
    rampParam(graph.wetGain.gain, enabled ? WET_LEVEL : 0, now, ramp, delay);
    rampParam(
      graph.hissGain.gain,
      hissTarget,
      now,
      !audioActive ? HISS_TOGGLE_RAMP_SECONDS : ramp,
      !audioActive ? 0 : delay
    );
    return;
  }

  // Only audioActive changed: leave any active zoom-in/out crossfade untouched
  rampParam(graph.hissGain.gain, hissTarget, now, HISS_TOGGLE_RAMP_SECONDS, 0);
};

const fetchRawSfxBuffer = (src: string): Promise<ArrayBuffer | null> => {
  const existing = rawSfxBuffers.get(src);
  if (existing) return existing;

  const promise =
    typeof window === "undefined"
      ? Promise.resolve(null)
      : fetch(src)
          .then((res) => (res.ok ? res.arrayBuffer() : null))
          .catch(() => null);

  rawSfxBuffers.set(src, promise);
  return promise;
};

export const preloadRetroUiSound = (src: string): void => {
  void fetchRawSfxBuffer(src);
};

const triggerUiSoundBuffer = (
  g: RetroSpeakerGraph,
  buffer: AudioBuffer,
  volume: number
) => {
  if (g.ctx.state === "suspended") {
    void g.ctx.resume().catch(() => {});
  }
  const source = g.ctx.createBufferSource();
  source.buffer = buffer;

  const gain = g.ctx.createGain();
  gain.gain.value = Math.min(1, Math.max(0, volume));

  source.connect(gain);
  gain.connect(g.inputBus);
  source.start(0);
};

export const playRetroUiSound = (src: string, volume = 0.45): void => {
  const g = ensureGraph();
  if (!g) return;

  resumeRetroSpeakerContext();

  const cached = decodedSfxBuffers.get(src);
  if (cached) {
    triggerUiSoundBuffer(g, cached, volume);
    return;
  }

  let decoding = decodingSfxPromises.get(src);
  if (!decoding) {
    decoding = (async () => {
      try {
        const raw = await fetchRawSfxBuffer(src);
        if (!raw) return null;
        const decoded = await g.ctx.decodeAudioData(raw.slice(0));
        decodedSfxBuffers.set(src, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        decodingSfxPromises.delete(src);
      }
    })();
    decodingSfxPromises.set(src, decoding);
  }

  void decoding.then((decoded) => {
    if (decoded) {
      triggerUiSoundBuffer(g, decoded, volume);
    }
  });
};
