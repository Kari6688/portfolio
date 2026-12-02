/**
 * Hearing a breath.
 *
 * Blowing at a microphone is not a sound so much as wind on the
 * capsule: a loud, shapeless rumble down at the bottom of the spectrum,
 * far below where a voice puts most of itself. So the listener reads
 * only that low band, and only above a floor it learns from the room —
 * talking near the phone, or a fan, should not put the candle out.
 *
 * The browser's own voice processing is switched off. Noise
 * suppression's whole job is to remove exactly this sound.
 */

export type Ear = {
  /** 0 to 1: how hard someone is blowing, this frame. */
  read: (opts: { threshold: number; range: number; cutoff: number }, dt: number) => number;
  /** The last low-band level in dB, for tuning. */
  db: () => number;
  close: () => void;
};

export async function listen(ctx: AudioContext): Promise<Ear> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  });
  const src = ctx.createMediaStreamSource(stream);
  const an = ctx.createAnalyser();
  an.fftSize = 2048;
  an.smoothingTimeConstant = 0.3;
  src.connect(an);

  const bins = new Float32Array(an.frequencyBinCount);
  const hz = ctx.sampleRate / an.fftSize;
  let last = -100;
  /* The room's own low hum, followed slowly: down at once, up gently. */
  let floor = -80;

  return {
    read({ threshold, range, cutoff }, dt) {
      an.getFloatFrequencyData(bins);
      const top = Math.max(2, Math.round(cutoff / hz));
      let power = 0;
      for (let i = 1; i <= top; i++) power += Math.pow(10, bins[i] / 10);
      const db = 10 * Math.log10(power / top + 1e-12);
      last = db;
      if (db < floor) floor = db;
      else floor += (db - floor) * Math.min(1, dt * 0.08);
      const from = Math.max(threshold, floor + 10);
      return Math.min(1, Math.max(0, (db - from) / range));
    },
    db: () => last,
    close() {
      stream.getTracks().forEach((t) => t.stop());
      src.disconnect();
    },
  };
}
