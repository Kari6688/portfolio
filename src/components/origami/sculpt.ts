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

export type Finale = { base: [number, number][]; rings: Ring[] };

const D = Math.PI / 180;

export class Bloom {
  readonly mesh: THREE.Mesh;
  private geo = new THREE.BufferGeometry();
  private pos: Float32Array;
  private tris: number;

  constructor(
    readonly finale: Finale,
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
