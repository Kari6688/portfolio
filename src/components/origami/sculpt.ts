import * as THREE from "three";

/**
 * The last steps of a flower: its petals, opening.
 *
 * Pulling a flap "inside out" is not a fold along a straight line — the
 * paper rolls round an edge and the layers part — so the flat sheet
 * hands over here once its folding is done. What takes over is the same
 * shape the folded paper is at that moment: a base, and rings of
 * triangular flaps lying on it, tips at the middle. Each ring then
 * swings up off its edge into a petal, with a crease down its middle,
 * as far as the finished model in the diagram.
 */

export type Ring = {
  /** Each petal's hinge, as two corners, in the paper's plane. */
  hinges: [number, number, number, number][];
  /**
   * Where it lies before and after, as the angle up from lying flat
   * pointing outward: 180 is folded in on the front, -180 folded in
   * behind (it comes out round the edge), 90 standing straight up.
   */
  from: number;
  to: number;
  /** The valley down each petal's middle, in degrees, once open. */
  crease: number;
  /** How far in toward the middle each petal reaches, against the hinge. */
  reach?: number;
};

/** Rings of flat petals on a base, like the water lily. */
export type Rings = { kind?: "rings"; base: [number, number][]; rings: Ring[] };

/**
 * A trumpet lily: the narrow folded model, stem end down, opens into a
 * four sided trumpet whose petals curl out (ring 0), with the four
 * inner points standing up inside it (ring 1).
 */
export type Trumpet = { kind: "trumpet"; length: number; width: number; curl: number };

/**
 * A fan: the folded unit's layers spread round the middle like the
 * pages of a book opened all the way, into `petals` petals.
 */
export type Fan = { kind: "fan"; petals: number; length: number; width: number };

export type Finale = Rings | Trumpet | Fan;

/** How many stages of opening a finale has. */
export const stages = (f: Finale) => (f.kind === "trumpet" ? 2 : f.kind === "fan" ? 1 : f.rings.length);

export type Sculpture = { mesh: THREE.Mesh; pose(open: number[]): void; dispose(): void };

export function sculpt(f: Finale, material: THREE.Material): Sculpture {
  if (f.kind === "trumpet") return new TrumpetShape(f, material);
  if (f.kind === "fan") return new FanShape(f, material);
  return new Bloom(f, material);
}

const ease = (p: number) => {
  const q = Math.max(0, Math.min(1, p));
  return q * q * (3 - 2 * q);
};

const D = Math.PI / 180;

export class Bloom {
  readonly mesh: THREE.Mesh;
  private geo = new THREE.BufferGeometry();
  private pos: Float32Array;
  private tris: number;

  constructor(
    readonly finale: Rings,
    material: THREE.Material,
  ) {
    /* Base as a fan, and each petal as two triangles, one per half. */
    const petals = finale.rings.reduce((n, r) => n + r.hinges.length, 0);
    this.tris = finale.base.length - 2 + petals * 2;
    this.pos = new Float32Array(this.tris * 9);
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(this.tris * 6), 2));
    this.mesh = new THREE.Mesh(this.geo, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
  }

  /** Draws it with each ring `open[i]` of the way up, 0 to 1. */
  pose(open: number[]) {
    let t = 0;
    const put = (v: THREE.Vector3) => {
      this.pos[t * 3] = v.x;
      this.pos[t * 3 + 1] = v.y;
      this.pos[t * 3 + 2] = v.z;
      t++;
    };
    const B = this.finale.base.map(([x, y]) => new THREE.Vector3(x, y, 0));
    for (let k = 1; k < B.length - 1; k++) {
      put(B[0]);
      put(B[k]);
      put(B[k + 1]);
    }
    const z = new THREE.Vector3(0, 0, 1);
    this.finale.rings.forEach((ring, ri) => {
      const p = Math.max(0, Math.min(1, open[ri] ?? 0));
      /* Eased, so a petal leaves slowly, swings, and settles. */
      const e = p * p * (3 - 2 * p);
      const phi = (ring.from + (ring.to - ring.from) * e) * D;
      const c = ring.crease * D * e;
      /* Rings stack: each a hair nearer you than the last, or further
         if it starts behind. */
      const lift = (ring.from < 0 ? -1 : 1) * (ri + 1) * 0.004 * (1 - e);
      for (const [x0, y0, x1, y1] of ring.hinges) {
        const A = new THREE.Vector3(x0, y0, lift);
        const Bh = new THREE.Vector3(x1, y1, lift);
        const M = A.clone().add(Bh).multiplyScalar(0.5);
        const e1 = Bh.clone().sub(A);
        const half = e1.length() / 2;
        e1.normalize();
        /* Outward: away from the middle of the flower. */
        const o = new THREE.Vector3(M.x, M.y, 0).normalize();
        const r = M.length() * (ring.reach ?? 1);
        const dir = o.clone().multiplyScalar(Math.cos(phi)).addScaledVector(z, Math.sin(phi));
        const inward = o.clone().multiplyScalar(-Math.sin(phi)).addScaledVector(z, Math.cos(phi));
        const tip = M.clone().addScaledVector(dir, r);
        /* Each half folds toward the inside of the cup about the middle. */
        const edge = (s: number) =>
          M.clone()
            .addScaledVector(e1, s * Math.cos(c))
            .addScaledVector(inward, Math.abs(s) * Math.sin(c));
        const a = edge(-half);
        const b = edge(half);
        put(a);
        put(M);
        put(tip);
        put(M);
        put(b);
        put(tip);
      }
    });
    this.geo.setDrawRange(0, t);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.computeVertexNormals();
    this.geo.computeBoundingSphere();
  }

  dispose() {
    this.geo.dispose();
  }
}

/**
 * Curved paper, as patches of a grid that share their corners, so the
 * light runs smoothly over a curl. `at(patch, s, w, out)` places each
 * point: s runs 0 to 1 along a petal, w -1 to 1 across it.
 */
class Patches {
  readonly mesh: THREE.Mesh;
  private geo = new THREE.BufferGeometry();
  private pos: Float32Array;
  private p = new THREE.Vector3();

  constructor(
    private count: number,
    private ns: number,
    private nw: number,
    material: THREE.Material,
  ) {
    const per = (ns + 1) * (nw + 1);
    this.pos = new Float32Array(count * per * 3);
    const uv = new Float32Array(count * per * 2);
    const index: number[] = [];
    for (let k = 0; k < count; k++)
      for (let i = 0; i <= ns; i++)
        for (let j = 0; j <= nw; j++) {
          const n = k * per + i * (nw + 1) + j;
          uv[n * 2] = j / nw;
          uv[n * 2 + 1] = i / ns;
          if (i < ns && j < nw) {
            const a = n;
            const b = n + 1;
            const c = n + nw + 1;
            const d = c + 1;
            index.push(a, b, d, a, d, c);
          }
        }
    this.geo.setIndex(index);
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    this.mesh = new THREE.Mesh(this.geo, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
  }

  fill(at: (k: number, s: number, w: number, out: THREE.Vector3) => void) {
    let n = 0;
    for (let k = 0; k < this.count; k++)
      for (let i = 0; i <= this.ns; i++)
        for (let j = 0; j <= this.nw; j++) {
          at(k, i / this.ns, (j / this.nw) * 2 - 1, this.p);
          this.pos[n++] = this.p.x;
          this.pos[n++] = this.p.y;
          this.pos[n++] = this.p.z;
        }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.computeVertexNormals();
    this.geo.computeBoundingSphere();
  }

  dispose() {
    this.geo.dispose();
  }
}

const Y = new THREE.Vector3(0, 1, 0);
const X = new THREE.Vector3(1, 0, 0);

class TrumpetShape implements Sculpture {
  private petals: Patches;
  private points: Patches;
  readonly mesh: THREE.Mesh;

  constructor(
    readonly f: Trumpet,
    material: THREE.Material,
  ) {
    this.petals = new Patches(4, 28, 8, material);
    this.points = new Patches(4, 10, 4, material);
    this.mesh = this.petals.mesh;
    this.mesh.add(this.points.mesh);
  }

  pose(open: number[]) {
    const e = ease(open[0] ?? 0);
    const e2 = ease(open[1] ?? 0);
    const { length: L, width: W, curl } = this.f;
    const radial = new THREE.Vector3();
    const cross = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    /* A petal's middle line, out from the stem: it leans out a little
       all the way up, and curls over at the end. */
    const spine = (s: number, lean: number, c: number, out: THREE.Vector3) => {
      out.set(0, 0, 0);
      const steps = 24;
      for (let i = 0; i < steps; i++) {
        const t = ((i + 0.5) / steps) * s;
        const a = lean + c * Math.pow(Math.max(0, t - 0.45) / 0.55, 2);
        out.addScaledVector(radial, Math.sin(a) * (L * s) / steps).addScaledVector(Y, Math.cos(a) * (L * s) / steps);
      }
      return out;
    };
    const frame = (k: number, turn: number, open: number) => {
      const phi = (Math.PI / 2) * k + turn;
      radial.set(Math.sin(phi), 0, Math.cos(phi));
      cross.set(Math.cos(phi), 0, -Math.sin(phi));
      /* Folded flat, every petal lies across the screen. */
      tmp.copy(X).multiplyScalar(k === 2 ? -1 : 1);
      cross.lerp(tmp, 1 - open).normalize();
      radial.multiplyScalar(open);
    };
    this.petals.fill((k, s, w, out) => {
      frame(k, 0, e);
      spine(s, 0.2 * e, curl * e, out);
      /* Narrow at the stem, widest past the middle, to a point. */
      const half = W * Math.pow(Math.sin(Math.PI * Math.min(1, s * 0.92 + 0.04)), 0.9) * (0.35 + 0.65 * s);
      const valley = 0.55 * e;
      out.addScaledVector(cross, w * half * Math.cos(valley));
      out.addScaledVector(radial, -Math.abs(w) * half * Math.sin(valley));
      /* A hair apart when flat, so the stack does not flicker. */
      out.z += (k - 1.5) * 0.004 * (1 - e);
    });
    this.points.fill((k, s, w, out) => {
      frame(k, Math.PI / 4, e2);
      spine(s * 0.86, 0.12 * e2, 0.35 * e2, out);
      const half = W * 0.32 * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.05)) * (1 - s * 0.6);
      out.addScaledVector(cross, w * half);
      out.z += 0.01 * (1 - e2) + (k - 1.5) * 0.002;
    });
  }

  dispose() {
    this.petals.dispose();
    this.points.dispose();
  }
}

class FanShape implements Sculpture {
  private sheet: Patches;
  readonly mesh: THREE.Mesh;

  constructor(
    readonly f: Fan,
    material: THREE.Material,
  ) {
    this.sheet = new Patches(f.petals, 14, 6, material);
    this.mesh = this.sheet.mesh;
  }

  pose(open: number[]) {
    const e = ease(open[0] ?? 0);
    const { petals: n, length: L, width: W } = this.f;
    const dir = new THREE.Vector3();
    const cross = new THREE.Vector3();
    this.sheet.fill((k, s, w, out) => {
      /* Stacked like the pages of the folded unit, then spread all the
         way round. */
      const a = (k - (n - 1) / 2) * ((2 * Math.PI) / n) * e;
      dir.set(Math.sin(a), Math.cos(a), 0);
      cross.set(Math.cos(a), -Math.sin(a), 0);
      /* Rounded at the tip, and a little wide at the middle so the
         petals meet there. */
      const half = W * (0.25 + 0.75 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 0.8 + 0.12)), 0.5)) * Math.min(1, 0.3 + s * 2);
      out.set(0, 0, 0).addScaledVector(dir, s * L).addScaledVector(cross, w * half);
      /* Each petal creased down its middle and cupped up at the tip. */
      out.z = (Math.abs(w) * half * 0.55 + s * s * 0.18) * e + (k - n / 2) * 0.004 * (1 - e) + k * 0.0015 * e;
    });
  }

  dispose() {
    this.sheet.dispose();
  }
}
