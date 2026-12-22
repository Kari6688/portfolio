"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { audio, canRecord } from "@/components/voice/audio";
import { SR as SAMPLE_RATE, join, samplePhrase } from "@/components/voice/synth";

/**
 * A recorder, without a face.
 *
 * Everything a recorder has to know and nothing about how it looks: the
 * phase it is in, what it is hearing right now, how long it has been
 * hearing it, and the take once it is done. The faces in ./faces.ts read
 * it sixty times a second through `live`, so a loud syllable never costs
 * a React render; React only hears about the phase changing.
 *
 * One pipeline whatever the voice is. The microphone, or the small
 * spelled-out voice from day 16 for anyone without one, goes into an
 * analyser (which every face reads) and a tap that keeps the samples
 * while recording and drops them while paused. Playing the take back
 * goes through the same analyser, so review moves for the same reasons
 * recording did.
 */

export type Phase = "idle" | "asking" | "recording" | "paused" | "review";
export type Source = "mic" | "sample";

/** A finished take: what tomorrow's voice note card is made from. */
export type Take = {
  samples: Float32Array;
  rate: number;
  /** Seconds. */
  duration: number;
  /** Loudness, 0–1, one per STEP ms: the waveform of the whole take. */
  levels: number[];
  source: Source;
};

/** How often the waveform takes a sample of loudness, in ms of recorded time. */
export const STEP = 50;
/** Long enough for a thought, short enough that nobody leaves it running. */
export const MAX_SECONDS = 300;

export type Live = {
  phase: Phase;
  /** How loud it is now, 0–1, smoothed: fast up, slower down. */
  level: number;
  /** Whether what it hears now is louder than the room it is in. */
  voiced: boolean;
  /** performance.now() of the last voiced frame. */
  lastVoice: number;
  /** When this take started, for "nothing is coming through". */
  startedAt: number;
  /** One per STEP of recorded time, and whether each was voiced. */
  history: number[];
  voicedHistory: boolean[];
  /** The latest few milliseconds as a wave, -1–1. */
  wave: Float32Array;
  /** The latest spectrum, 0–255. */
  bins: Uint8Array;
  /** Seconds kept so far. */
  elapsed: number;
  /** Seconds into the take of the first and the latest voiced frame; -1 before any. */
  voiceFrom: number;
  voiceTo: number;
  /** Seconds into the take, while reviewing. */
  playhead: number;
  playing: boolean;
  /** Seconds in the finished take. */
  duration: number;
  source: Source;
};

const fresh = (): Live => ({
  phase: "idle",
  level: 0,
  voiced: false,
  lastVoice: 0,
  startedAt: 0,
  history: [],
  voicedHistory: [],
  wave: new Float32Array(1024),
  bins: new Uint8Array(1024),
  elapsed: 0,
  voiceFrom: -1,
  voiceTo: -1,
  playhead: 0,
  playing: false,
  duration: 0,
  source: "mic",
});

/**
 * Loudness as a person hears it: decibels from -60 (a room) to -5 (a
 * shout), as 0–1, bent so ordinary speech lands in the middle and only
 * a raised voice reaches the top. Straight, everything above a murmur
 * looked equally loud.
 */
const toLevel = (rms: number) => Math.max(0, Math.min(1, (20 * Math.log10(rms + 1e-8) + 60) / 55)) ** 1.6;

export type Recorder = ReturnType<typeof useRecorder>;

export function useRecorder({ onTake }: { onTake?: (t: Take) => void } = {}) {
  const [phase, setPhaseState] = useState<Phase>("idle");
  const [denied, setDenied] = useState(false);
  const [take, setTake] = useState<Take | null>(null);
  const [playing, setPlaying] = useState(false);
  const live = useRef<Live>(fresh());

  const g = useRef<{
    analyser?: AnalyserNode;
    tap?: ScriptProcessorNode;
    mute?: GainNode;
    input?: AudioNode;
    stream?: MediaStream;
    sample?: { data: Float32Array; node?: AudioBufferSourceNode; at: number; offset: number };
    chunks: Float32Array[];
    count: number;
    rate: number;
    raf: number;
    stepMax: number;
    stepVoiced: boolean;
    floor: number;
    play?: AudioBufferSourceNode;
    playFrom: number;
  }>({ chunks: [], count: 0, rate: 48000, raf: 0, stepMax: 0, stepVoiced: false, floor: 0.004, playFrom: 0 });

  const onTakeRef = useRef(onTake);
  onTakeRef.current = onTake;

  const setPhase = useCallback((p: Phase) => {
    live.current.phase = p;
    setPhaseState(p);
  }, []);

  /* ---- the loop ---------------------------------------------------- */

  const tick = useCallback(() => {
    const s = g.current;
    const L = live.current;
    const now = performance.now();

    const an = s.analyser;
    let rms = 0;
    if (an && (L.phase === "recording" || L.playing)) {
      an.getFloatTimeDomainData(L.wave as Float32Array<ArrayBuffer>);
      an.getByteFrequencyData(L.bins as Uint8Array<ArrayBuffer>);
      let sum = 0;
      for (let i = 0; i < L.wave.length; i++) sum += L.wave[i] * L.wave[i];
      rms = Math.sqrt(sum / L.wave.length);
    } else {
      L.wave.fill(0);
      L.bins.fill(0);
    }

    /* The room is whatever it has been quietest at lately. It creeps up
       slowly, so a hum or a fan becomes the floor, and drops at once, so
       a pause in speech resets it. Voice is anything well clear of it. */
    if (L.phase === "recording") {
      s.floor = rms < s.floor ? rms : s.floor + (rms - s.floor) * 0.002;
      s.floor = Math.max(0.0015, s.floor);
    }
    const target = toLevel(rms);
    L.level += (target - L.level) * (target > L.level ? 0.5 : 0.12);
    L.voiced = (L.phase === "recording" || L.playing) && rms > Math.max(0.012, s.floor * 3);
    if (L.voiced) L.lastVoice = now;

    if (L.phase === "recording") {
      L.elapsed = s.count / s.rate;
      if (L.voiced) {
        if (L.voiceFrom < 0) L.voiceFrom = L.elapsed;
        L.voiceTo = L.elapsed;
      }
      s.stepMax = Math.max(s.stepMax, L.level);
      s.stepVoiced ||= L.voiced;
      /* Stepped by what has been kept, not by the clock, so a paused
         second or a slow frame never puts a bar in the wrong place. */
      while (L.history.length < Math.floor((L.elapsed * 1000) / STEP)) {
        L.history.push(s.stepMax);
        L.voicedHistory.push(s.stepVoiced);
        s.stepMax = L.level;
        s.stepVoiced = L.voiced;
      }
      if (L.elapsed >= MAX_SECONDS) stopRef.current();
    }

    if (L.playing && s.play) {
      const ac = audio();
      L.playhead = Math.min(L.duration, ac.currentTime - s.playFrom);
    }

    s.raf = requestAnimationFrame(tick);
  }, []);

  const loop = useCallback(() => {
    const s = g.current;
    if (!s.raf) {
      s.raf = requestAnimationFrame(tick);
    }
  }, [tick]);

  const halt = useCallback(() => {
    const s = g.current;
    if (s.raf) cancelAnimationFrame(s.raf);
    s.raf = 0;
  }, []);

  /* ---- the graph --------------------------------------------------- */

  const graph = useCallback(() => {
    const s = g.current;
    const ac = audio();
    if (s.analyser) return s;
    const an = ac.createAnalyser();
    an.fftSize = 2048;
    an.smoothingTimeConstant = 0.6;
    /* The tap keeps what the analyser hears while recording. Script
       processor, as on day 16: deprecated, but everywhere and fileless. */
    const tap = ac.createScriptProcessor(2048, 1, 1);
    const mute = ac.createGain();
    mute.gain.value = 0;
    an.connect(tap);
    tap.connect(mute);
    mute.connect(ac.destination);
    tap.onaudioprocess = (e) => {
      if (live.current.phase !== "recording") return;
      const x = new Float32Array(e.inputBuffer.getChannelData(0));
      s.chunks.push(x);
      s.count += x.length;
    };
    s.analyser = an;
    s.tap = tap;
    s.mute = mute;
    s.rate = ac.sampleRate;
    return s;
  }, []);

  const startSampleVoice = useCallback(() => {
    const s = g.current;
    const smp = s.sample;
    if (!smp || !s.analyser) return;
    const ac = audio();
    const b = ac.createBuffer(1, smp.data.length, SAMPLE_RATE);
    b.getChannelData(0).set(smp.data);
    const src = ac.createBufferSource();
    src.buffer = b;
    src.connect(s.analyser);
    src.connect(ac.destination);
    /* A breath of silence first, so the room gets measured before the voice. */
    const lead = smp.offset === 0 ? 0.6 : 0;
    src.start(ac.currentTime + lead, smp.offset);
    smp.at = ac.currentTime + lead - smp.offset;
    smp.node = src;
  }, []);

  const stopSampleVoice = useCallback(() => {
    const smp = g.current.sample;
    if (!smp?.node) return;
    const ac = audio();
    smp.offset = Math.max(0, Math.min(smp.data.length / SAMPLE_RATE, ac.currentTime - smp.at));
    smp.node.onended = null;
    try {
      smp.node.stop();
    } catch {
      /* not started yet */
    }
    smp.node.disconnect();
    smp.node = undefined;
  }, []);

  const release = useCallback(() => {
    const s = g.current;
    stopSampleVoice();
    s.sample = undefined;
    s.input?.disconnect();
    s.input = undefined;
    s.stream?.getTracks().forEach((t) => t.stop());
    s.stream = undefined;
  }, [stopSampleVoice]);

  /* ---- what you can do --------------------------------------------- */

  const stopPlayback = useCallback(() => {
    const s = g.current;
    if (s.play) {
      s.play.onended = null;
      try {
        s.play.stop();
      } catch {
        /* already */
      }
      s.play.disconnect();
      s.play = undefined;
    }
    live.current.playing = false;
    setPlaying(false);
  }, []);

  const begin = useCallback(() => {
    const s = g.current;
    const L = live.current;
    s.chunks = [];
    s.count = 0;
    s.stepMax = 0;
    s.stepVoiced = false;
    s.floor = 0.004;
    L.history = [];
    L.voicedHistory = [];
    L.elapsed = 0;
    L.voiceFrom = -1;
    L.voiceTo = -1;
    L.playhead = 0;
    L.duration = 0;
    L.lastVoice = 0;
    L.startedAt = performance.now();
    setTake(null);
    setPhase("recording");
    loop();
  }, [loop, setPhase]);

  const start = useCallback(
    async (source: Source = "mic") => {
      const L = live.current;
      if (L.phase === "recording" || L.phase === "asking") return;
      stopPlayback();
      release();
      audio();
      L.source = source;
      if (source === "sample") {
        const s = graph();
        s.sample = { data: join(samplePhrase()).data, at: 0, offset: 0 };
        startSampleVoice();
        setDenied(false);
        begin();
        return;
      }
      if (!canRecord()) {
        setDenied(true);
        return;
      }
      setPhase("asking");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        const s = graph();
        const src = audio().createMediaStreamSource(stream);
        src.connect(s.analyser!);
        s.input = src;
        s.stream = stream;
        setDenied(false);
        begin();
      } catch {
        setDenied(true);
        setPhase(take ? "review" : "idle");
      }
    },
    [begin, graph, release, setPhase, startSampleVoice, stopPlayback, take],
  );

  const pause = useCallback(() => {
    if (live.current.phase !== "recording") return;
    stopSampleVoice();
    live.current.level = 0;
    setPhase("paused");
  }, [setPhase, stopSampleVoice]);

  const resume = useCallback(() => {
    if (live.current.phase !== "paused") return;
    if (g.current.sample) startSampleVoice();
    setPhase("recording");
  }, [setPhase, startSampleVoice]);

  /**
   * Finish the take. `keep`, in seconds, cuts it down to just that
   * stretch: how the voice-activated recorder drops the wait before you
   * spoke and the silence it waited through after.
   */
  const stop = useCallback((keep?: [number, number]) => {
    const s = g.current;
    const L = live.current;
    if (L.phase !== "recording" && L.phase !== "paused") return;
    let samples = new Float32Array(s.count);
    let o = 0;
    for (const c of s.chunks) {
      samples.set(c, o);
      o += c.length;
    }
    s.chunks = [];
    release();
    if (keep) {
      const a = Math.max(0, Math.floor(keep[0] * s.rate));
      const b = Math.min(samples.length, Math.ceil(keep[1] * s.rate));
      if (b > a) {
        samples = samples.slice(a, b);
        L.history = L.history.slice(Math.floor((keep[0] * 1000) / STEP), Math.ceil((keep[1] * 1000) / STEP));
        L.voicedHistory = L.voicedHistory.slice(Math.floor((keep[0] * 1000) / STEP), Math.ceil((keep[1] * 1000) / STEP));
      }
    }
    const t: Take = {
      samples,
      rate: s.rate,
      duration: samples.length / s.rate,
      levels: L.history.slice(),
      source: L.source,
    };
    L.duration = t.duration;
    L.elapsed = t.duration;
    L.playhead = 0;
    L.level = 0;
    setTake(t);
    setPhase("review");
    onTakeRef.current?.(t);
  }, [release, setPhase]);
  const stopRef = useRef(stop);
  stopRef.current = stop;

  const play = useCallback(
    (from?: number) => {
      const s = g.current;
      const L = live.current;
      if (!take || !take.samples.length) return;
      stopPlayback();
      graph();
      const ac = audio();
      const b = ac.createBuffer(1, take.samples.length, take.rate);
      b.getChannelData(0).set(take.samples);
      const src = ac.createBufferSource();
      src.buffer = b;
      src.connect(s.analyser!);
      src.connect(ac.destination);
      let at = from ?? L.playhead;
      if (at >= take.duration - 0.05) at = 0;
      src.start(0, at);
      s.playFrom = ac.currentTime - at;
      L.playhead = at;
      src.onended = () => {
        if (s.play !== src) return;
        s.play = undefined;
        L.playing = false;
        L.playhead = take.duration;
        setPlaying(false);
      };
      s.play = src;
      L.playing = true;
      setPlaying(true);
      loop();
    },
    [graph, loop, stopPlayback, take],
  );

  /** Put the playhead somewhere, playing on from there if it was playing. */
  const seek = useCallback(
    (at: number) => {
      const L = live.current;
      const t = Math.max(0, Math.min(L.duration, at));
      if (L.playing) play(t);
      else L.playhead = t;
    },
    [play],
  );

  /** Throw the take away and go back to the start. */
  const reset = useCallback(() => {
    stopPlayback();
    release();
    const L = live.current;
    L.history = [];
    L.voicedHistory = [];
    L.elapsed = 0;
    L.duration = 0;
    L.playhead = 0;
    L.level = 0;
    setTake(null);
    setPhase("idle");
  }, [release, setPhase, stopPlayback]);

  /* The loop runs whenever something could move: always, from the first
     start, until the component goes. It costs one analyser read. */
  useEffect(
    () => () => {
      halt();
      stopPlayback();
      release();
      const s = g.current;
      s.tap?.disconnect();
      s.analyser?.disconnect();
      s.mute?.disconnect();
      s.analyser = undefined;
    },
    [halt, release, stopPlayback],
  );

  return {
    phase,
    denied,
    take,
    playing,
    live,
    start,
    pause,
    resume,
    stop,
    play,
    pausePlayback: useCallback(() => {
      const L = live.current;
      const at = L.playhead;
      stopPlayback();
      L.playhead = at;
    }, [stopPlayback]),
    seek,
    reset,
  };
}
