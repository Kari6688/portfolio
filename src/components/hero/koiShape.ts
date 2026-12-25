/**
 * The shape of Karima's koi: a spine of points, head to tail, with a tail
 * beat running down it. Shared by the hero and the footer, so it is the
 * same fish in both; how they swim is each one's own.
 */

export const SEG = 14; // spine points, head to tail

export type Pt = { x: number; y: number };

export type KoiPose = {
  spine: Pt[];
  phase: number; // tail-beat phase
  dart: number; // 0..1 after a fright
};

/* Half-width of the body at t (0 head .. 1 tail root), as a share of length:
   a rounded head, widest a quarter of the way back, narrowing to the tail. */
const halfWidth = (t: number) => {
  if (t < 0.1) return 0.07 + (t / 0.1) * 0.04;
  if (t < 0.3) return 0.11;
  return 0.11 * Math.pow(1 - (t - 0.3) / 0.7, 1.15) + 0.014;
};

/* The spine with the tail beat added: a sideways wave that grows toward the tail. */
const bodyPoints = (f: KoiPose, size: number) =>
  f.spine.map((p, i) => {
    const u = i / (SEG - 1);
    const n = f.spine[Math.min(SEG - 1, i + 1)];
    const m = f.spine[Math.max(0, i - 1)];
    const ang = Math.atan2(m.y - n.y, m.x - n.x);
    const sway = Math.sin(f.phase - u * 4) * size * 0.05 * u * u * (1 + f.dart);
    return { x: p.x - Math.sin(ang) * sway, y: p.y + Math.cos(ang) * sway, ang };
  });

/**
 * One koi, drawn from above as soft white shapes. `markings` paints the
 * patches afterwards, clipped to the body, in whatever colour it sets.
 */
export function drawKoi(
  ctx: CanvasRenderingContext2D,
  f: KoiPose,
  s: number,
  markings?: (ctx: CanvasRenderingContext2D, pts: Pt[]) => void,
) {
  const pts = bodyPoints(f, s);

  // pectoral fins, just behind the head, flapping a little
  const fin = pts[3];
  const flap = Math.sin(f.phase * 0.7) * 0.25;
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  for (const side of [1, -1]) {
    const a = fin.ang + side * (Math.PI / 2 + 0.5 + flap * side);
    ctx.beginPath();
    ctx.ellipse(
      fin.x + Math.cos(a) * s * 0.12,
      fin.y + Math.sin(a) * s * 0.12,
      s * 0.12,
      s * 0.045,
      a,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // body: an outline down one side and back up the other
  ctx.fillStyle = "rgba(255,255,255,1)";
  ctx.beginPath();
  const L = pts.length;
  for (let i = 0; i < L; i++) {
    const w = halfWidth(i / (L - 1)) * s;
    const p = pts[i];
    const x = p.x + Math.cos(p.ang + Math.PI / 2) * w;
    const y = p.y + Math.sin(p.ang + Math.PI / 2) * w;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let i = L - 1; i >= 0; i--) {
    const w = halfWidth(i / (L - 1)) * s;
    const p = pts[i];
    ctx.lineTo(p.x - Math.cos(p.ang + Math.PI / 2) * w, p.y - Math.sin(p.ang + Math.PI / 2) * w);
  }
  ctx.closePath();
  ctx.fill();
  if (markings) {
    ctx.save();
    ctx.clip();
    markings(ctx, pts);
    ctx.restore();
  }
  // rounded head
  ctx.beginPath();
  ctx.arc(pts[0].x, pts[0].y, s * 0.075, 0, Math.PI * 2);
  ctx.fill();

  // tail: a soft fan off the last point, swinging with the beat
  const tail = pts[L - 1];
  const back = tail.ang + Math.PI + Math.sin(f.phase - 4) * 0.35;
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  for (const side of [-1, 1]) {
    const a = back + side * 0.55;
    ctx.quadraticCurveTo(
      tail.x + Math.cos(back) * s * 0.12,
      tail.y + Math.sin(back) * s * 0.12,
      tail.x + Math.cos(a) * s * 0.3,
      tail.y + Math.sin(a) * s * 0.3
    );
    if (side === -1) ctx.lineTo(tail.x + Math.cos(back) * s * 0.17, tail.y + Math.sin(back) * s * 0.17);
  }
  ctx.closePath();
  ctx.fill();
}
