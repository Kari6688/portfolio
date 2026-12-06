import * as THREE from "three";

/**
 * A sheet of paper that can actually be folded.
 *
 * The paper is a set of flat polygons (facets) that share corners, laid
 * out on the plane facing you. Every vertex keeps where it was on the
 * unfolded square, so a crease can be drawn where it really is, and
 * where it is now.
 *
 * A fold is a line and a side. Every facet the line crosses is cut in
 * two along it — so a crease is always a real edge, never a bend through
 * the middle of a facet — and then everything on the moving side turns
 * about the line, as one rigid flap. Turned all the way, it is reflected
 * flat onto the other side and stacked on top (a valley fold) or
 * underneath (a mountain fold), which is what paper does.
 *
 * Each facet remembers which folds moved it. That is how a later step
 * can pick up "the flaps from step five" again and pull them up into a
 * petal: the facets carrying that tag turn about the edge they share
 * with the rest of the paper.
 */

export type Vtx = { u: number; v: number; p: THREE.Vector3 };
export type Facet = {
  vs: number[];
  /** Order in the stack: higher is nearer the viewer. */
  layer: number;
  /** How many sheets actually lie under it, which is what is drawn. */
  stack?: number;
  tags: string[];
};

const EPS = 1e-7;

export type Line = { a: THREE.Vector2; d: THREE.Vector2 };

/** Which facets a fold takes, when it is not all of them on its side. */
export type Pick = (f: Facet, paper: Paper) => boolean;

/** A line through two points, in the plane of the paper. */
export const through = (x0: number, y0: number, x1: number, y1: number): Line => ({
  a: new THREE.Vector2(x0, y0),
  d: new THREE.Vector2(x1 - x0, y1 - y0).normalize(),
});

/** Which side of a line a point is, and how far: positive is the left. */
export const side = (l: Line, x: number, y: number) => l.d.x * (y - l.a.y) - l.d.y * (x - l.a.x);

/** The paper at rest at some step, so a fold can be undone or redone. */
export type Snapshot = { verts: { u: number; v: number; p: [number, number, number] }[]; facets: Facet[] };

export class Paper {
  verts: Vtx[] = [];
  facets: Facet[] = [];

  constructor(size = 1, whiteUp = false, diamond = false) {
    const s = size;
    /* A diamond is the same square turned a quarter of the way round,
       corners up and down, as most diagrams that start with a square
       base draw it. */
    const corners = diamond
      ? [
          [0, -s],
          [s, 0],
          [0, s],
          [-s, 0],
        ]
      : [
          [-s, -s],
          [s, -s],
          [s, s],
          [-s, s],
        ];
    corners.forEach(([u, v]) => this.verts.push({ u, v, p: new THREE.Vector3(whiteUp ? -u : u, v, 0) }));
    /* White side up is the same square seen from behind: mirrored, so
       its winding faces away. */
    this.facets.push({ vs: [0, 1, 2, 3], layer: 0, tags: [] });
  }

  snapshot(): Snapshot {
    return {
      verts: this.verts.map((v) => ({ u: v.u, v: v.v, p: [v.p.x, v.p.y, v.p.z] })),
      facets: this.facets.map((f) => ({ vs: [...f.vs], layer: f.layer, stack: f.stack, tags: [...f.tags] })),
    };
  }

  restore(s: Snapshot) {
    this.verts = s.verts.map((v) => ({ u: v.u, v: v.v, p: new THREE.Vector3(...v.p) }));
    this.facets = s.facets.map((f) => ({ vs: [...f.vs], layer: f.layer, stack: f.stack, tags: [...f.tags] }));
  }

  /** Cuts every facet the line crosses into two along it. */
  split(l: Line) {
    const cache = new Map<string, number>();
    const cut = (i: number, j: number, si: number, sj: number) => {
      const key = i < j ? `${i}:${j}` : `${j}:${i}`;
      const have = cache.get(key);
      if (have !== undefined) return have;
      const t = si / (si - sj);
      const A = this.verts[i];
      const B = this.verts[j];
      this.verts.push({
        u: A.u + (B.u - A.u) * t,
        v: A.v + (B.v - A.v) * t,
        p: A.p.clone().lerp(B.p, t),
      });
      cache.set(key, this.verts.length - 1);
      return this.verts.length - 1;
    };
    const out: Facet[] = [];
    for (const f of this.facets) {
      const s = f.vs.map((i) => side(l, this.verts[i].p.x, this.verts[i].p.y));
      const pos = s.some((x) => x > EPS);
      const neg = s.some((x) => x < -EPS);
      if (!pos || !neg) {
        out.push(f);
        continue;
      }
      const left: number[] = [];
      const right: number[] = [];
      for (let k = 0; k < f.vs.length; k++) {
        const i = f.vs[k];
        const j = f.vs[(k + 1) % f.vs.length];
        const si = s[k];
        const sj = s[(k + 1) % f.vs.length];
        if (si >= -EPS) left.push(i);
        if (si <= EPS) right.push(i);
        if ((si > EPS && sj < -EPS) || (si < -EPS && sj > EPS)) {
          const n = cut(i, j, si, sj);
          left.push(n);
          right.push(n);
        }
      }
      if (left.length >= 3) out.push({ vs: left, layer: f.layer, stack: f.stack, tags: [...f.tags] });
      if (right.length >= 3) out.push({ vs: right, layer: f.layer, stack: f.stack, tags: [...f.tags] });
    }
    this.facets = out;
  }

  centroid(f: Facet, out = new THREE.Vector3()) {
    out.set(0, 0, 0);
    for (const i of f.vs) out.add(this.verts[i].p);
    return out.divideScalar(f.vs.length);
  }

  /** The facets on the left of a line, that pass a test if there is one. */
  moving(l: Line, pick?: Pick) {
    const c = new THREE.Vector3();
    const list: number[] = [];
    this.facets.forEach((f, i) => {
      this.centroid(f, c);
      if (side(l, c.x, c.y) > 1e-5 && (!pick || pick(f, this))) list.push(i);
    });
    return list;
  }

  /** Where a facet was on the square before any folding. */
  origin(f: Facet) {
    let u = 0;
    let v = 0;
    for (const i of f.vs) {
      u += this.verts[i].u;
      v += this.verts[i].v;
    }
    return [u / f.vs.length, v / f.vs.length] as const;
  }

  /**
   * The flap you get hold of at a point: the top layer there (or the
   * one `under` it), and all the paper joined to it on that side of the
   * line, since paper that is joined comes with it.
   */
  flap(l: Line, at: [number, number], under = 0, pick?: Pick) {
    const c = new THREE.Vector3();
    const left = this.facets.map((f) => side(l, this.centroid(f, c).x, c.y) > 1e-5 && (!pick || pick(f, this)));
    const here = this.facets
      .map((f, i) => i)
      .filter((i) => left[i] && inside(this.facets[i].vs.map((v) => this.verts[v].p), at[0], at[1]))
      .sort((a, b) => this.facets[b].layer - this.facets[a].layer);
    const seed = here[Math.min(under, here.length - 1)];
    if (seed === undefined) return [];
    const onLine = (v: number) => Math.abs(side(l, this.verts[v].p.x, this.verts[v].p.y)) < 1e-6;
    const byEdge = new Map<string, number[]>();
    const key = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`);
    this.facets.forEach((f, i) =>
      f.vs.forEach((a, k) => {
        const b = f.vs[(k + 1) % f.vs.length];
        if (onLine(a) && onLine(b)) return;
        const kk = key(a, b);
        if (!byEdge.has(kk)) byEdge.set(kk, []);
        byEdge.get(kk)!.push(i);
      }),
    );
    const seen = new Set([seed]);
    const todo = [seed];
    while (todo.length) {
      const i = todo.pop()!;
      const f = this.facets[i];
      f.vs.forEach((a, k) => {
        for (const j of byEdge.get(key(a, f.vs[(k + 1) % f.vs.length])) ?? [])
          if (!seen.has(j) && left[j]) {
            seen.add(j);
            todo.push(j);
          }
      });
    }
    return [...seen];
  }

  /** Every vertex that belongs to one of these facets. */
  vertsOf(list: number[]) {
    const set = new Set<number>();
    for (const i of list) for (const v of this.facets[i].vs) set.add(v);
    return [...set];
  }

  layers(list?: number[]) {
    const ls = (list ?? this.facets.map((_, i) => i)).map((i) => this.facets[i].layer);
    return { min: Math.min(...ls), max: Math.max(...ls) };
  }

  /**
   * How high each facet sits: one above the highest facet under it that
   * it overlaps. Layer numbers only say what is above what; this keeps a
   * stack as thin as the paper in it, wherever it is.
   */
  restack() {
    const poly = this.facets.map((f) => f.vs.map((i) => this.verts[i].p));
    const order = this.facets.map((_, i) => i).sort((a, b) => this.facets[a].layer - this.facets[b].layer);
    const h = new Map<number, number>();
    for (let k = 0; k < order.length; k++) {
      const i = order[k];
      let top = -1;
      for (let j = 0; j < k; j++) {
        const o = order[j];
        if ((h.get(o) ?? 0) > top && overlap(poly[i], poly[o])) top = h.get(o)!;
      }
      h.set(i, top + 1);
    }
    this.facets.forEach((f, i) => (f.stack = h.get(i)));
  }

  /** The vertices a set of facets shares with the rest: its hinge. */
  hinge(list: number[]) {
    const inSet = new Set(list);
    const mine = new Set<number>();
    const theirs = new Set<number>();
    this.facets.forEach((f, i) => f.vs.forEach((v) => (inSet.has(i) ? mine : theirs).add(v)));
    const shared = [...mine].filter((v) => theirs.has(v));
    if (shared.length < 2) return null;
    /* The line through the most of them is the hinge: a stray corner
       touching some other flap does not get to tilt it. */
    const P = shared.map((v) => this.verts[v].p);
    let best: [THREE.Vector3, THREE.Vector3] = [P[0], P[1]];
    let score = -1;
    const ab = new THREE.Vector3();
    const ap = new THREE.Vector3();
    for (let i = 0; i < P.length; i++)
      for (let j = i + 1; j < P.length; j++) {
        ab.subVectors(P[j], P[i]);
        const len = ab.length();
        if (len < 1e-4) continue;
        ab.divideScalar(len);
        let n = 0;
        let lo = 0;
        let hi = len;
        for (const q of P) {
          ap.subVectors(q, P[i]);
          const t = ap.dot(ab);
          if (ap.addScaledVector(ab, -t).length() < 1e-4) {
            n++;
            lo = Math.min(lo, t);
            hi = Math.max(hi, t);
          }
        }
        const sc = n * 1000 + (hi - lo);
        if (sc > score) {
          score = sc;
          const dir = ab.clone();
          best = [P[i].clone().addScaledVector(dir, lo), P[i].clone().addScaledVector(dir, hi)];
        }
      }
    return { a: best[0], b: best[1] };
  }

  /**
   * Lets a flap come away from the paper it is not folded with: any
   * corner it shares with a facet that is staying put, off the line it
   * turns on, becomes two corners, one for each.
   */
  tear(list: number[], onAxis: (p: THREE.Vector3) => boolean) {
    const inSet = new Set(list);
    const theirs = new Set<number>();
    this.facets.forEach((f, i) => {
      if (!inSet.has(i)) f.vs.forEach((v) => theirs.add(v));
    });
    const copy = new Map<number, number>();
    for (const i of list) {
      const f = this.facets[i];
      f.vs = f.vs.map((v) => {
        if (!theirs.has(v) || onAxis(this.verts[v].p)) return v;
        let c = copy.get(v);
        if (c === undefined) {
          const o = this.verts[v];
          this.verts.push({ u: o.u, v: o.v, p: o.p.clone() });
          c = this.verts.length - 1;
          copy.set(v, c);
        }
        return c;
      });
    }
  }
}

/* A point inside a convex polygon, either winding. */
function inside(P: THREE.Vector3[], x: number, y: number) {
  let pos = false;
  let neg = false;
  for (let k = 0; k < P.length; k++) {
    const p = P[k];
    const q = P[(k + 1) % P.length];
    const c = (q.x - p.x) * (y - p.y) - (q.y - p.y) * (x - p.x);
    if (c > 1e-9) pos = true;
    if (c < -1e-9) neg = true;
  }
  return !(pos && neg);
}

/* Two convex polygons overlap (more than touching), by separating axes. */
function overlap(a: THREE.Vector3[], b: THREE.Vector3[]) {
  for (const P of [a, b])
    for (let k = 0; k < P.length; k++) {
      const p = P[k];
      const q = P[(k + 1) % P.length];
      const nx = -(q.y - p.y);
      const ny = q.x - p.x;
      const len = Math.hypot(nx, ny);
      if (len < 1e-9) continue;
      let amin = Infinity;
      let amax = -Infinity;
      let bmin = Infinity;
      let bmax = -Infinity;
      for (const v of a) {
        const t = (v.x * nx + v.y * ny) / len;
        amin = Math.min(amin, t);
        amax = Math.max(amax, t);
      }
      for (const v of b) {
        const t = (v.x * nx + v.y * ny) / len;
        bmin = Math.min(bmin, t);
        bmax = Math.max(bmax, t);
      }
      if (amax <= bmin + 1e-4 || bmax <= amin + 1e-4) return false;
    }
  return true;
}

/** Turns points about an axis through `a` along `k` (a unit vector). */
export function rotateAbout(p: THREE.Vector3, a: THREE.Vector3, k: THREE.Vector3, angle: number, out: THREE.Vector3) {
  out.copy(p).sub(a).applyAxisAngle(k, angle).add(a);
  return out;
}

/* ------------------------------------------------------------ drawing */

/**
 * The mesh for a sheet: each facet as its own triangles, nudged off the
 * paper by its layer so a stack shows the top sheet, plus its edges as
 * thin lines — the creases, which is what a folded sheet looks like.
 */
export class PaperMesh {
  readonly group = new THREE.Group();
  readonly mesh: THREE.Mesh;
  readonly edges: THREE.LineSegments;
  private geo = new THREE.BufferGeometry();
  private edgeGeo = new THREE.BufferGeometry();
  private pos = new Float32Array(0);
  private nor = new Float32Array(0);
  private uv = new Float32Array(0);
  private epos = new Float32Array(0);

  constructor(material: THREE.Material, edgeColour = "#000000", edgeOpacity = 0.22) {
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.mesh = new THREE.Mesh(this.geo, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.edges = new THREE.LineSegments(
      this.edgeGeo,
      new THREE.LineBasicMaterial({ color: edgeColour, transparent: true, opacity: edgeOpacity, depthWrite: false }),
    );
    this.group.add(this.mesh, this.edges);
  }

  /**
   * Draws the paper. `at` gives each vertex's position (so a fold in
   * progress can be drawn without being applied) and `layerOf` each
   * facet's layer, which may be part way between two.
   */
  draw(
    paper: Paper,
    at: (i: number) => THREE.Vector3,
    layerOf: (f: Facet, i: number) => number,
    thickness: number,
  ) {
    let tris = 0;
    let segs = 0;
    for (const f of paper.facets) {
      tris += f.vs.length - 2;
      segs += f.vs.length;
    }
    if (this.pos.length !== tris * 9) {
      this.pos = new Float32Array(tris * 9);
      this.nor = new Float32Array(tris * 9);
      this.uv = new Float32Array(tris * 6);
      this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
      this.geo.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3));
      this.geo.setAttribute("uv", new THREE.BufferAttribute(this.uv, 2));
    }
    if (this.epos.length !== segs * 6) {
      this.epos = new Float32Array(segs * 6);
      this.edgeGeo.setAttribute("position", new THREE.BufferAttribute(this.epos, 3));
    }
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const n = new THREE.Vector3();
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();
    let t = 0;
    let s = 0;
    paper.facets.forEach((f, fi) => {
      const lift = layerOf(f, fi) * thickness;
      const P = f.vs.map((i) => at(i));
      /* The facet's normal, from its widest corner, for the nudge. */
      n.set(0, 0, 0);
      for (let k = 1; k < P.length - 1; k++) {
        e1.subVectors(P[k], P[0]);
        e2.subVectors(P[k + 1], P[0]);
        n.add(e1.cross(e2));
      }
      if (n.lengthSq() < 1e-12) n.set(0, 0, 1);
      n.normalize();
      /* The nudge is always toward the viewer's side of the stack, the
         way layers were counted. */
      const off = new THREE.Vector3(0, 0, lift);
      for (let k = 1; k < P.length - 1; k++) {
        a.copy(P[0]).add(off);
        b.copy(P[k]).add(off);
        c.copy(P[k + 1]).add(off);
        for (const [q, vi] of [
          [a, 0],
          [b, k],
          [c, k + 1],
        ] as [THREE.Vector3, number][]) {
          this.pos[t * 3] = q.x;
          this.pos[t * 3 + 1] = q.y;
          this.pos[t * 3 + 2] = q.z;
          this.nor[t * 3] = n.x;
          this.nor[t * 3 + 1] = n.y;
          this.nor[t * 3 + 2] = n.z;
          const v = paper.verts[f.vs[vi]];
          this.uv[t * 2] = v.u * 0.5 + 0.5;
          this.uv[t * 2 + 1] = v.v * 0.5 + 0.5;
          t++;
        }
      }
      for (let k = 0; k < P.length; k++) {
        const p = P[k];
        const q = P[(k + 1) % P.length];
        const o = 0.0015;
        this.epos[s * 6] = p.x + off.x + n.x * o;
        this.epos[s * 6 + 1] = p.y + off.y + n.y * o;
        this.epos[s * 6 + 2] = p.z + off.z + n.z * o;
        this.epos[s * 6 + 3] = q.x + off.x + n.x * o;
        this.epos[s * 6 + 4] = q.y + off.y + n.y * o;
        this.epos[s * 6 + 5] = q.z + off.z + n.z * o;
        s++;
      }
    });
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
    this.geo.attributes.uv.needsUpdate = true;
    this.geo.setDrawRange(0, t);
    this.geo.computeBoundingSphere();
    this.edgeGeo.attributes.position.needsUpdate = true;
    this.edgeGeo.setDrawRange(0, s * 2);
    this.edgeGeo.computeBoundingSphere();
  }

  dispose() {
    this.geo.dispose();
    this.edgeGeo.dispose();
    (this.edges.material as THREE.Material).dispose();
  }
}
