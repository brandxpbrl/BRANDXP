"use client";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";

export type MonitorSection = { start: number; label: string };
export type TrackMonitorData = {
  bpm: number | null;
  key?: string;
  channels: number;
  wave: number[];
  sections: MonitorSection[];
};

type AudioEngine = {
  ctx: AudioContext;
  analyser: AnalyserNode;
  freqData: Uint8Array<ArrayBuffer>;
};

type Bands = { sub: number; mid: number; high: number; rms: number };

type TorusNode = {
  angle: number;
  speed: number;
  rFactor: number;
  phase: number;
  wobbleAmp: number;
  wobbleFreq: number;
  ecc: number;
  trail: { x: number; y: number; v: number }[];
};

const audioEngines = new WeakMap<HTMLAudioElement, AudioEngine>();

// Exact radial-velocity palette from FaseOS SensorField (experiment visual_config.json)
const SPECTRUM_STOPS: [number, number, number, number][] = [
  [0.0, 12, 62, 168],
  [0.28, 0, 204, 218],
  [0.54, 34, 224, 122],
  [0.78, 255, 214, 38],
  [1.0, 255, 52, 26],
];

function sampleSpectrum(v: number, alpha: number): string {
  const clamped = v < 0 ? 0 : v > 1 ? 1 : v;
  let i = 0;
  while (i < SPECTRUM_STOPS.length - 2 && clamped > SPECTRUM_STOPS[i + 1][0]) i++;
  const [t0, r0, g0, b0] = SPECTRUM_STOPS[i];
  const [t1, r1, g1, b1] = SPECTRUM_STOPS[i + 1];
  const f = t1 === t0 ? 0 : (clamped - t0) / (t1 - t0);
  const r = Math.round(r0 + (r1 - r0) * f);
  const g = Math.round(g0 + (g1 - g0) * f);
  const b = Math.round(b0 + (b1 - b0) * f);
  return `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

export function ensureAudioAnalyser(audioEl: HTMLAudioElement | null): AudioEngine | null {
  if (!audioEl || typeof window === "undefined") return null;
  const existing = audioEngines.get(audioEl);
  if (existing) {
    if (existing.ctx.state === "suspended") existing.ctx.resume().catch(() => {});
    return existing;
  }
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    const ctx = new AudioCtx();
    const source = ctx.createMediaElementSource(audioEl);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.78;
    source.connect(analyser);
    analyser.connect(ctx.destination);
    const engine: AudioEngine = { ctx, analyser, freqData: new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount)) };
    audioEngines.set(audioEl, engine);
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return engine;
  } catch {
    return null;
  }
}

function readAudioBands(
  audioEl: HTMLAudioElement | null,
  playing: boolean,
  wave: number[],
  progress: number,
  out: Bands
): void {
  if (!playing) {
    out.sub *= 0.86;
    out.mid *= 0.86;
    out.high *= 0.86;
    out.rms *= 0.84;
    return;
  }
  const engine = audioEl ? audioEngines.get(audioEl) : undefined;
  if (engine && engine.ctx.state === "running") {
    engine.analyser.getByteFrequencyData(engine.freqData);
    const d = engine.freqData;
    let s = 0, m = 0, h = 0;
    for (let i = 1; i <= 5; i++) s += d[i];
    for (let i = 6; i <= 28; i++) m += d[i];
    for (let i = 29; i <= 72; i++) h += d[i];
    const sub = s / (5 * 255);
    const mid = m / (23 * 255);
    const high = h / (44 * 255);
    const rms = sub * 0.45 + mid * 0.35 + high * 0.2;
    out.sub = out.sub * 0.42 + sub * 0.58;
    out.mid = out.mid * 0.48 + mid * 0.52;
    out.high = out.high * 0.45 + high * 0.55;
    out.rms = out.rms * 0.45 + rms * 0.55;
    return;
  }
  // Fallback driven strictly by real precomputed monitor.wave at currentTime (never fake random playback)
  const idx = wave.length ? Math.min(wave.length - 1, Math.max(0, Math.floor(progress * wave.length))) : 0;
  const amp = wave[idx] ?? 0;
  out.sub = out.sub * 0.6 + amp * 0.4;
  out.mid = out.mid * 0.65 + amp * 0.35;
  out.high = out.high * 0.7 + Math.max(0, amp - 0.35) * 0.45;
  out.rms = amp;
}

function createPrewarmedNodes(count: number, trailLen: number, seedOffset: number): TorusNode[] {
  const nodes: TorusNode[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const h1 = Math.sin((i + 1 + seedOffset) * 12.9898) * 43758.5453;
    const rand1 = h1 - Math.floor(h1);
    const h2 = Math.sin((i + 7 + seedOffset) * 78.233) * 19341.123;
    const rand2 = h2 - Math.floor(h2);
    const angle = t * Math.PI * 2 + (rand1 - 0.5) * 0.28;
    const speed = (0.34 + rand2 * 0.42) * (i % 7 === 0 ? 1.18 : 1);
    const rFactor = 0.56 + rand1 * 0.36;
    const phase = rand2 * Math.PI * 2;
    const wobbleAmp = 0.06 + rand1 * 0.1;
    const wobbleFreq = 1.6 + rand2 * 2.2;
    const ecc = 0.86 + rand2 * 0.22;
    const trail: { x: number; y: number; v: number }[] = [];
    // Pre-warm curved orbital trails immediately so frame 0 is already formed (no 1-2s empty buildup)
    for (let k = trailLen - 1; k >= 0; k--) {
      const dt = -k * 0.055;
      const a = angle + speed * dt;
      const lobe = 1 + 0.16 * Math.cos(a - 0.35);
      const r = rFactor * lobe + wobbleAmp * Math.sin(phase + a * wobbleFreq);
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r * ecc;
      const crest = 0.5 + 0.5 * Math.cos(a + 2.15);
      const v = Math.min(1, Math.max(0.05, 0.24 + crest * 0.58 + (r - 0.65) * 0.4));
      trail.push({ x, y, v });
    }
    nodes.push({ angle, speed, rFactor, phase, wobbleAmp, wobbleFreq, ecc, trail });
  }
  return nodes;
}

function drawToroidalField(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nodes: TorusNode[],
  bands: Bands,
  playing: boolean,
  time: number,
  compact: boolean
): void {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#020511");
  bg.addColorStop(1, "#0c0517");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const scale = Math.min(w, h) * (compact ? 0.43 : 0.42);
  const energy = playing ? Math.min(1.25, bands.rms * 1.35) : 0;
  const radialBreath = 1 + (playing ? bands.sub * 0.18 : 0);
  const dt = playing ? 0.015 + bands.mid * 0.024 : 0.0022;
  const trailLen = compact ? 14 : 32;
  const maxDist = scale * (compact ? 0.48 : 0.41 + bands.mid * 0.1);
  const maxDistSq = maxDist * maxDist;

  // Step orbital positions (slow resting drift when paused, kinetic field when playing)
  const pts: { px: number; py: number; v: number }[] = new Array(nodes.length);
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    n.angle += n.speed * dt;
    const lobe = 1 + (0.17 + bands.mid * 0.12) * Math.cos(n.angle - 0.35 + Math.sin(time * 0.3) * 0.25);
    const harmonic = (n.wobbleAmp + bands.high * 0.09) * Math.sin(n.phase + n.angle * n.wobbleFreq + time * (playing ? 1.8 : 0.25));
    const r = Math.max(0.42, (n.rFactor * lobe + harmonic) * radialBreath);
    const nx = Math.cos(n.angle) * r;
    const ny = Math.sin(n.angle) * r * n.ecc;
    // Radial velocity + directional thermal crest (cyan/emerald on calm arc, gold/vermilion on energetic crest)
    const crest = 0.5 + 0.5 * Math.cos(n.angle + 2.2 - time * 0.18);
    const prev = n.trail[n.trail.length - 1];
    const radialVel = prev ? Math.abs(Math.hypot(nx, ny) - Math.hypot(prev.x, prev.y)) * 18 : 0;
    const rawV = playing
      ? 0.14 + crest * (0.55 + bands.high * 0.42) + radialVel * 0.65 + bands.sub * 0.2
      : 0.16 + crest * 0.24;
    const v = rawV > 1 ? 1 : rawV < 0.04 ? 0.04 : rawV;

    n.trail.push({ x: nx, y: ny, v });
    if (n.trail.length > trailLen) n.trail.shift();
    pts[i] = { px: cx + nx * scale, py: cy + ny * scale, v };
  }

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  // 1. Curved orbital trails (thin luminous arcs like experiment.mp4)
  ctx.lineWidth = compact ? 0.85 : 1.05;
  for (let i = 0; i < nodes.length; i++) {
    const tr = nodes[i].trail;
    if (tr.length < 2) continue;
    const baseAlpha = playing ? 0.48 + energy * 0.24 : 0.22;
    for (let k = 1; k < tr.length; k++) {
      const f = k / tr.length;
      const p0 = tr[k - 1];
      const p1 = tr[k];
      ctx.beginPath();
      ctx.moveTo(cx + p0.x * scale, cy + p0.y * scale);
      ctx.lineTo(cx + p1.x * scale, cy + p1.y * scale);
      ctx.strokeStyle = sampleSpectrum(p1.v, f * f * baseAlpha);
      ctx.stroke();
    }
  }

  // 2. Triangulated proximity filament mesh
  ctx.lineWidth = compact ? 0.65 : 0.8;
  const maxNeighbors = compact ? 4 : 7;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    let links = 0;
    for (let j = i + 1; j < pts.length && links < maxNeighbors; j++) {
      const b = pts[j];
      const dx = a.px - b.px;
      const dy = a.py - b.py;
      const dSq = dx * dx + dy * dy;
      if (dSq < maxDistSq) {
        const proximity = 1 - Math.sqrt(dSq) / maxDist;
        const alpha = proximity * (playing ? 0.36 + bands.mid * 0.34 : 0.16);
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.strokeStyle = sampleSpectrum((a.v + b.v) * 0.5, Math.min(0.82, alpha));
        ctx.stroke();
        links++;
      }
    }
  }

  // 3. Subtle hollow central cavity vignette to preserve the dark eye
  ctx.globalCompositeOperation = "source-over";
  const cavity = ctx.createRadialGradient(cx, cy, scale * 0.08, cx, cy, scale * 0.52);
  cavity.addColorStop(0, "rgba(2, 5, 17, 0.92)");
  cavity.addColorStop(0.62, "rgba(2, 5, 17, 0.38)");
  cavity.addColorStop(1, "rgba(2, 5, 17, 0)");
  ctx.fillStyle = cavity;
  ctx.beginPath();
  ctx.arc(cx, cy, scale * 0.52, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawElongatedFilamentWave(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  wave: number[],
  sections: MonitorSection[],
  duration: number,
  position: number,
  hoverFrac: number | null,
  bands: Bands,
  playing: boolean,
  time: number
): void {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#020511");
  bg.addColorStop(1, "#0b0616");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const midY = h * 0.5;
  const progress = duration > 0 ? Math.min(1, Math.max(0, position / duration)) : 0;
  const playX = progress * w;

  // Horizon axis
  ctx.strokeStyle = "rgba(96, 178, 214, 0.14)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, midY);
  ctx.lineTo(w, midY);
  ctx.stroke();

  // Section markers (Inicio, Subida posible, Drop posible)
  if (duration > 0 && sections.length > 1) {
    ctx.save();
    ctx.setLineDash([2, 3]);
    ctx.lineWidth = 1;
    for (let i = 1; i < sections.length; i++) {
      const sx = (sections[i].start / duration) * w;
      if (sx <= 4 || sx >= w - 4) continue;
      ctx.strokeStyle = sx <= playX ? "rgba(112, 227, 218, 0.35)" : "rgba(110, 150, 190, 0.22)";
      ctx.beginPath();
      ctx.moveTo(sx, 4);
      ctx.lineTo(sx, h - 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  const samples = wave.length > 1 ? wave : [0.25, 0.4, 0.55, 0.45, 0.3];
  const n = samples.length;
  const maxAmp = h * 0.42;

  // Compute nodal coordinates along the elongated ribbon (upper, lower, and braided inner filaments)
  const topPts: { x: number; y: number; amp: number; v: number }[] = new Array(n);
  const botPts: { x: number; y: number; amp: number; v: number }[] = new Array(n);
  const coreA: { x: number; y: number }[] = new Array(n);
  const coreB: { x: number; y: number }[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const frac = i / (n - 1);
    const x = frac * w;
    const baseAmp = Math.max(0.06, Math.min(1, samples[i]));
    const distFromHead = Math.abs(x - playX);
    const headInfluence = playing ? Math.exp(-(distFromHead * distFromHead) / (w * w * 0.0045)) : 0;
    const liveRipple = headInfluence * (bands.sub * 0.22 + bands.mid * 0.16 * Math.sin(i * 0.85 - time * 11));
    const amp = Math.min(1, baseAmp + liveRipple);
    const ySpan = amp * maxAmp;
    const skew = Math.sin(i * 0.48 + (playing ? time * 1.4 : 0)) * (2.2 + headInfluence * bands.high * 5);

    // Velocity color maps energy + local slope + live high-band accent near playhead
    const prevAmp = samples[Math.max(0, i - 1)];
    const slope = Math.abs(baseAmp - prevAmp) * 2.2;
    const v = Math.min(1, Math.max(0.08, baseAmp * 0.62 + slope * 0.42 + headInfluence * (bands.high * 0.45 + bands.sub * 0.2)));

    topPts[i] = { x, y: midY - ySpan + skew * 0.35, amp, v };
    botPts[i] = { x, y: midY + ySpan + skew * 0.35, amp, v };
    coreA[i] = { x, y: midY + Math.sin(i * 0.55 - (playing ? time * 3.2 : 0)) * ySpan * 0.58 };
    coreB[i] = { x, y: midY + Math.cos(i * 0.37 + (playing ? time * 2.4 : 0)) * ySpan * 0.42 };
  }

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  // 1. Triangulated diagonal filament lattice (signature SensorField texture stretched along the track)
  ctx.lineWidth = 0.75;
  for (let i = 0; i < n - 1; i++) {
    const heard = topPts[i].x <= playX;
    const v = (topPts[i].v + topPts[i + 1].v) * 0.5;
    const stroke = heard
      ? sampleSpectrum(v, 0.26 + topPts[i].amp * 0.34)
      : `rgba(74, 128, 174, ${(0.12 + topPts[i].amp * 0.18).toFixed(3)})`;

    ctx.strokeStyle = stroke;
    ctx.beginPath();
    // Vertical + criss-cross triangulation between upper, core, and lower ribbon nodes
    ctx.moveTo(topPts[i].x, topPts[i].y);
    ctx.lineTo(botPts[i + 1].x, botPts[i + 1].y);
    ctx.moveTo(botPts[i].x, botPts[i].y);
    ctx.lineTo(coreA[i + 1].x, coreA[i + 1].y);
    if (i % 2 === 0 && i + 2 < n) {
      ctx.moveTo(topPts[i].x, topPts[i].y);
      ctx.lineTo(coreB[i + 2].x, coreB[i + 2].y);
    }
    ctx.stroke();
  }

  // 2. Smooth luminous orbital boundary filaments (top ridge, bottom ridge, braided cores)
  const drawStrand = (pts: { x: number; y: number }[], width: number, alphaScale: number) => {
    ctx.lineWidth = width;
    for (let i = 0; i < pts.length - 1; i++) {
      const heard = pts[i].x <= playX;
      ctx.beginPath();
      ctx.moveTo(pts[i].x, pts[i].y);
      ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
      ctx.strokeStyle = heard
        ? sampleSpectrum(topPts[i].v, Math.min(0.95, (0.55 + topPts[i].amp * 0.4) * alphaScale))
        : `rgba(104, 162, 206, ${(0.28 * alphaScale).toFixed(3)})`;
      ctx.stroke();
    }
  };

  drawStrand(topPts, 1.25, 1.0);
  drawStrand(botPts, 1.1, 0.82);
  drawStrand(coreA, 0.9, 0.72);
  drawStrand(coreB, 0.8, 0.56);

  // 3. Playhead filament needle + resonant halo
  if (playX > 0 && playX <= w) {
    const headColor = playing ? sampleSpectrum(Math.min(1, 0.35 + bands.high * 0.65 + bands.sub * 0.25), 0.92) : "rgba(112, 227, 218, 0.75)";
    const halo = ctx.createRadialGradient(playX, midY, 1, playX, midY, 22 + bands.sub * 18);
    halo.addColorStop(0, playing ? sampleSpectrum(0.5 + bands.high * 0.5, 0.42) : "rgba(112, 227, 218, 0.18)");
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(playX - 42, 0, 84, h);

    ctx.strokeStyle = headColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(playX, 2);
    ctx.lineTo(playX, h - 2);
    ctx.stroke();
  }

  // 4. Hover scrub preview cursor
  if (hoverFrac !== null) {
    const hx = hoverFrac * w;
    ctx.strokeStyle = "rgba(220, 245, 255, 0.48)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hx, 0);
    ctx.lineTo(hx, h);
    ctx.stroke();
  }

  ctx.restore();
}

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function RieToroidalOrb({
  audioRef,
  wave,
  progress,
  playing,
  trackKey,
  compact = true,
  onClick,
  ariaLabel,
}: {
  audioRef: RefObject<HTMLAudioElement | null>;
  wave: number[];
  progress: number;
  playing: boolean;
  trackKey: string;
  compact?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ playing, progress, wave });
  stateRef.current = { playing, progress, wave };

  const seed = [...trackKey].reduce((acc, ch) => acc + ch.charCodeAt(0) * 13, 0);
  const nodesRef = useRef<TorusNode[]>(createPrewarmedNodes(compact ? 38 : 82, compact ? 14 : 32, seed));
  const lastSeedRef = useRef(seed);

  useEffect(() => {
    if (lastSeedRef.current !== seed) {
      lastSeedRef.current = seed;
      nodesRef.current = createPrewarmedNodes(compact ? 38 : 82, compact ? 14 : 32, seed);
    }
  }, [seed, compact]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let width = compact ? 68 : 420;
    let height = compact ? 68 : 420;
    const bands: Bands = { sub: 0, mid: 0, high: 0, rms: 0 };
    const start = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        width = rect.width;
        height = rect.height;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let lastIdleFrame = 0;
    const loop = (now: number) => {
      const { playing: isPlaying, progress: prog, wave: wv } = stateRef.current;
      // Throttle calmly to ~12fps while paused/resting to keep GPU usage near zero, 60fps while playing
      if (isPlaying || now - lastIdleFrame > 80) {
        lastIdleFrame = now;
        readAudioBands(audioRef.current, isPlaying, wv, prog, bands);
        drawToroidalField(ctx, width, height, nodesRef.current, bands, isPlaying, (now - start) / 1000, compact);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [audioRef, compact]);

  if (onClick) {
    return (
      <button
        type="button"
        className={compact ? "rie-orb-btn" : "rie-orb-stage"}
        onClick={onClick}
        title={ariaLabel || "Expandir campo SensorField"}
        aria-label={ariaLabel || "Expandir campo SensorField"}
      >
        <canvas ref={canvasRef} className="rie-orb-canvas" />
      </button>
    );
  }
  return <canvas ref={canvasRef} className={compact ? "rie-orb-canvas" : "rie-orb-canvas-lg"} />;
}

export function RieElongatedWave({
  audioRef,
  monitor,
  duration,
  position,
  playing,
  onSeek,
}: {
  audioRef: RefObject<HTMLAudioElement | null>;
  monitor: TrackMonitorData;
  duration: number;
  position: number;
  playing: boolean;
  onSeek: (seconds: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef(false);
  const [hoverFrac, setHoverFrac] = useState<number | null>(null);
  const stateRef = useRef({ monitor, duration, position, playing, hoverFrac });
  stateRef.current = { monitor, duration, position, playing, hoverFrac };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let width = 640;
    let height = 52;
    const bands: Bands = { sub: 0, mid: 0, high: 0, rms: 0 };
    const start = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        width = rect.width;
        height = rect.height;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let lastIdleFrame = 0;
    const loop = (now: number) => {
      const s = stateRef.current;
      const prog = s.duration > 0 ? s.position / s.duration : 0;
      if (s.playing || s.hoverFrac !== null || now - lastIdleFrame > 90) {
        lastIdleFrame = now;
        readAudioBands(audioRef.current, s.playing, s.monitor.wave, prog, bands);
        drawElongatedFilamentWave(
          ctx,
          width,
          height,
          s.monitor.wave,
          s.monitor.sections,
          s.duration,
          s.position,
          s.hoverFrac,
          bands,
          s.playing,
          (now - start) / 1000
        );
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [audioRef]);

  function fracFromEvent(e: ReactPointerEvent<HTMLDivElement>): number {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  }

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    const f = fracFromEvent(e);
    setHoverFrac(f);
    onSeek(f * duration);
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const f = fracFromEvent(e);
    setHoverFrac(f);
    if (draggingRef.current) onSeek(f * duration);
  }

  function handlePointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    if (draggingRef.current) {
      draggingRef.current = false;
      try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
    }
  }

  const hoverTime = hoverFrac !== null ? fmtTime(hoverFrac * duration) : null;
  const hoverSection =
    hoverFrac !== null
      ? monitor.sections.filter((s) => s.start <= hoverFrac * duration).at(-1)?.label
      : null;

  return (
    <div
      className="rie-wave-field"
      role="slider"
      tabIndex={0}
      aria-label="Línea de tiempo del monitor R.I.E."
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(position)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={() => { if (!draggingRef.current) setHoverFrac(null); }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); onSeek(Math.min(duration, position + 5)); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); onSeek(Math.max(0, position - 5)); }
      }}
    >
      <canvas ref={canvasRef} className="rie-wave-canvas" />
      {hoverFrac !== null && hoverTime && (
        <span className="rie-wave-tip" style={{ left: `${Math.min(92, Math.max(8, hoverFrac * 100))}%` }}>
          {hoverTime}{hoverSection ? ` · ${hoverSection}` : ""}
        </span>
      )}
    </div>
  );
}
