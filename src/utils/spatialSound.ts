export type SpatialSoundKind = 'click' | 'pop' | 'tab' | 'toggle' | 'close';

export interface SpatialSoundOptions {
  /** Horizontal pointer or element-center X coordinate in viewport pixels */
  clientX?: number;
  /** Current viewport width in CSS pixels */
  viewportWidth?: number;
  /** Subtle directional pitch shift for toggles (true = slightly brighter/higher, false = warmer/lower) */
  positive?: boolean;
}

export interface SpatialSoundRecipe {
  kind: SpatialSoundKind;
  pan: number;
  masterGain: number;
  primaryFreqStart: number;
  primaryFreqEnd: number;
  primaryDurationSec: number;
  harmonicFreq?: number;
  harmonicGain?: number;
  harmonicDurationSec?: number;
  transientFilterHz?: number;
  transientGain?: number;
  transientDurationSec?: number;
}

export interface SoundElementMeta {
  dataSound?: string | null;
  role?: string | null;
  hasAriaPressed?: boolean;
  isFab?: boolean;
}

const MAX_SPATIAL_PAN = 0.55;
const MIN_PLAY_INTERVAL_MS = 22;

let sharedAudioCtx: AudioContext | null = null;
let sharedNoiseBuffer: AudioBuffer | null = null;
let soundEnabledState = true;
let lastPlayedAtMs = 0;

/**
 * Compute subtle Apple visionOS-style stereo pan in [-0.55, +0.55]
 * from a horizontal viewport coordinate.
 */
export function computeSpatialPan(clientX?: number, viewportWidth?: number): number {
  if (
    typeof clientX !== 'number' ||
    typeof viewportWidth !== 'number' ||
    !Number.isFinite(clientX) ||
    !Number.isFinite(viewportWidth) ||
    viewportWidth <= 0
  ) {
    return 0;
  }

  const normalized = (clientX / viewportWidth) * 2 - 1; // -1 (left) to +1 (right)
  const clamped = Math.max(-1, Math.min(1, normalized));
  return Math.round(clamped * MAX_SPATIAL_PAN * 1000) / 1000;
}

/**
 * Resolve which Apple spatial sound profile should play for a given UI control.
 * Returns null if sound is explicitly disabled on the element (`data-sound="none"`).
 */
export function resolveElementSoundKind(meta: SoundElementMeta): SpatialSoundKind | null {
  if (meta.dataSound === 'none') return null;
  if (
    meta.dataSound === 'click' ||
    meta.dataSound === 'pop' ||
    meta.dataSound === 'tab' ||
    meta.dataSound === 'toggle' ||
    meta.dataSound === 'close'
  ) {
    return meta.dataSound;
  }
  if (meta.isFab) return 'pop';
  if (meta.role === 'tab') return 'tab';
  if (meta.hasAriaPressed) return 'toggle';
  return 'click';
}

/**
 * Deterministic acoustic recipe for each Apple-inspired Liquid Glass UI sound.
 * Volumes are intentionally delicate (<= 0.24) so feedback feels refined and tactile.
 */
export function buildSoundRecipe(
  kind: SpatialSoundKind,
  options: SpatialSoundOptions = {},
): SpatialSoundRecipe {
  const pan = computeSpatialPan(options.clientX, options.viewportWidth);
  const pitchFactor = options.positive === false ? 0.91 : 1;

  switch (kind) {
    case 'pop':
      // Liquid glass upward bubble pop (FAB, open modal/VietQR, save confirmation)
      return {
        kind,
        pan,
        masterGain: 0.19,
        primaryFreqStart: Math.round(430 * pitchFactor),
        primaryFreqEnd: Math.round(790 * pitchFactor),
        primaryDurationSec: 0.052,
        harmonicFreq: Math.round(1380 * pitchFactor),
        harmonicGain: 0.06,
        harmonicDurationSec: 0.036,
        transientFilterHz: 2600,
        transientGain: 0.045,
        transientDurationSec: 0.014,
      };

    case 'tab':
      // Dual-layer Apple segmented/tab spatial click-pop: subtle warm body + crystalline glass tick
      return {
        kind,
        pan,
        masterGain: 0.18,
        primaryFreqStart: Math.round(310 * pitchFactor),
        primaryFreqEnd: Math.round(520 * pitchFactor),
        primaryDurationSec: 0.038,
        harmonicFreq: Math.round(1680 * pitchFactor),
        harmonicGain: 0.075,
        harmonicDurationSec: 0.022,
        transientFilterHz: 3200,
        transientGain: 0.055,
        transientDurationSec: 0.011,
      };

    case 'toggle':
      // Crisp Taptic switch tick (Dark/Light glass, trial switch, filter toggle)
      return {
        kind,
        pan,
        masterGain: 0.17,
        primaryFreqStart: Math.round((options.positive === false ? 1280 : 1540)),
        primaryFreqEnd: Math.round((options.positive === false ? 820 : 1120)),
        primaryDurationSec: 0.026,
        harmonicFreq: Math.round((options.positive === false ? 560 : 720)),
        harmonicGain: 0.065,
        harmonicDurationSec: 0.028,
        transientFilterHz: 3800,
        transientGain: 0.05,
        transientDurationSec: 0.009,
      };

    case 'close':
      // Soft descending glass release pop (dismiss sheet/modal, delete)
      return {
        kind,
        pan,
        masterGain: 0.16,
        primaryFreqStart: 540,
        primaryFreqEnd: 290,
        primaryDurationSec: 0.044,
        harmonicFreq: 980,
        harmonicGain: 0.04,
        harmonicDurationSec: 0.024,
        transientFilterHz: 1900,
        transientGain: 0.035,
        transientDurationSec: 0.01,
      };

    case 'click':
    default:
      // Ultra-refined micro glass click for standard buttons and cards
      return {
        kind: 'click',
        pan,
        masterGain: 0.15,
        primaryFreqStart: Math.round(1860 * pitchFactor),
        primaryFreqEnd: Math.round(1120 * pitchFactor),
        primaryDurationSec: 0.02,
        harmonicFreq: Math.round(620 * pitchFactor),
        harmonicGain: 0.05,
        harmonicDurationSec: 0.022,
        transientFilterHz: 3600,
        transientGain: 0.05,
        transientDurationSec: 0.009,
      };
  }
}

export function setSpatialSoundEnabled(enabled: boolean): void {
  soundEnabledState = enabled;
}

export function isSpatialSoundEnabled(): boolean {
  return soundEnabledState;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new AudioCtx({ latencyHint: 'interactive' });
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

function getImpulseNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return sharedNoiseBuffer;
  }
  // 20ms decaying white-noise micro-impulse for crisp tactile glass transient
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.02));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const decay = Math.exp(-i / (length * 0.24));
    channel[i] = (Math.random() * 2 - 1) * decay;
  }
  sharedNoiseBuffer = buffer;
  return buffer;
}

function renderRecipeOnContext(ctx: AudioContext, recipe: SpatialSoundRecipe): void {
  const now = ctx.currentTime + 0.001;

  // Spatial bus: masterGain -> StereoPanner (if available) -> destination
  const master = ctx.createGain();
  master.gain.setValueAtTime(recipe.masterGain, now);

  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(recipe.pan, now);
    master.connect(panner);
    panner.connect(ctx.destination);
  } else {
    master.connect(ctx.destination);
  }

  // 1. Primary resonant glass oscillator with smooth exponential pitch envelope
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(Math.max(40, recipe.primaryFreqStart), now);
  osc.frequency.exponentialRampToValueAtTime(
    Math.max(40, recipe.primaryFreqEnd),
    now + recipe.primaryDurationSec,
  );

  oscGain.gain.setValueAtTime(0.0001, now);
  oscGain.gain.linearRampToValueAtTime(0.85, now + 0.003);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, now + recipe.primaryDurationSec);

  osc.connect(oscGain);
  oscGain.connect(master);
  osc.start(now);
  osc.stop(now + recipe.primaryDurationSec + 0.006);

  // 2. Subtle crystalline harmonic overtone
  if (recipe.harmonicFreq && recipe.harmonicGain && recipe.harmonicDurationSec) {
    const harmOsc = ctx.createOscillator();
    const harmGain = ctx.createGain();
    harmOsc.type = 'triangle';
    harmOsc.frequency.setValueAtTime(recipe.harmonicFreq, now);
    harmOsc.frequency.exponentialRampToValueAtTime(
      Math.max(80, recipe.harmonicFreq * 0.78),
      now + recipe.harmonicDurationSec,
    );

    harmGain.gain.setValueAtTime(0.0001, now);
    harmGain.gain.linearRampToValueAtTime(recipe.harmonicGain / recipe.masterGain, now + 0.002);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, now + recipe.harmonicDurationSec);

    harmOsc.connect(harmGain);
    harmGain.connect(master);
    harmOsc.start(now);
    harmOsc.stop(now + recipe.harmonicDurationSec + 0.005);
  }

  // 3. Bandpass-filtered micro-transient for Apple Taptic crispness
  if (recipe.transientFilterHz && recipe.transientGain && recipe.transientDurationSec) {
    const noise = ctx.createBufferSource();
    noise.buffer = getImpulseNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(recipe.transientFilterHz, now);
    filter.Q.setValueAtTime(2.6, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(recipe.transientGain / recipe.masterGain, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + recipe.transientDurationSec);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(master);
    noise.start(now);
    noise.stop(now + recipe.transientDurationSec + 0.004);
  }
}

/**
 * Play a delicate Apple-style spatial click/pop sound.
 * Safe across SSR, headless browsers, and autoplay restrictions.
 */
export function playSpatialSound(
  kind: SpatialSoundKind,
  options: SpatialSoundOptions = {},
  forcePlay = false,
): SpatialSoundRecipe | null {
  if (!forcePlay && !soundEnabledState) return null;

  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (!forcePlay && nowMs - lastPlayedAtMs < MIN_PLAY_INTERVAL_MS) {
    return null;
  }
  lastPlayedAtMs = nowMs;

  const viewportWidth =
    options.viewportWidth ?? (typeof window !== 'undefined' ? window.innerWidth : undefined);
  const recipe = buildSoundRecipe(kind, { ...options, viewportWidth });

  const ctx = getAudioContext();
  if (!ctx) return recipe;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        renderRecipeOnContext(ctx, recipe);
      });
    } else {
      renderRecipeOnContext(ctx, recipe);
    }
  } catch {
    // Never interrupt UI interaction if audio hardware is unavailable
  }

  return recipe;
}
