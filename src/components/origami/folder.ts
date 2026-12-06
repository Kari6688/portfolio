import * as THREE from "three";
import { Paper, rotateAbout, side, type Facet, type Snapshot } from "./fold";
import type { Move, Recipe } from "./recipes";

const D = Math.PI / 180;

type Group = { facets: number[]; verts: number[]; a: THREE.Vector3; k: THREE.Vector3; angle: number };

type Prepared = {
  move: Move;
  /* Facets that move, their layers before and after. */
  moving: Set<number>;
  from: Map<number, number>;
  to: Map<number, number>;
  /* Where each moving vertex starts. */
  base: Map<number, THREE.Vector3>;
  groups: Group[];
  owner: Map<number, Group>;
  /* The dashed line and the arrow, for a fold. */
  guide: [THREE.Vector3, THREE.Vector3] | null;
  arrow: [THREE.Vector3, THREE.Vector3] | null;
  /* For a drag: the side distance a grabbed point starts at. */
  reach: number;
};

/**
 * Walks a recipe: one move at a time, each prepared (the paper cut along
 * its line, the moving flap found), shown part way while it is dragged,
 * and committed when it lands. Every committed move leaves a snapshot,
 * so a fold can be taken back.
 */
export class Folder {
  paper: Paper;
  step = 0;
  move = 0;
  prep: Prepared | null = null;
  private history: { snap: Snapshot; step: number; move: number }[] = [];
  private tmp = new THREE.Vector3();

  constructor(readonly recipe: Recipe) {
    this.paper = new Paper(1, recipe.whiteUp);
    this.paper.restack();
    this.prepare();
  }

  get done() {
    return this.step >= this.recipe.steps.length;
  }

  get current(): Move | null {
    return this.done ? null : this.recipe.steps[this.step].moves[this.move];
  }

  /** How many moves in, of how many, for the line under the step. */
  get count() {
    return this.done ? null : { at: this.move + 1, of: this.recipe.steps[this.step].moves.length };
  }

  get is3d() {
    return this.recipe.steps.slice(0, this.step).some((s) => s.moves.some((m) => m.kind === "lift"));
  }

  prepare() {
    this.prepareMove();
    this.own();
  }

  private prepareMove() {
    this.prep = null;
    const m = this.current;
    if (!m) return;
    const P = this.paper;
    if (m.kind === "fold") {
      P.split(m.line);
      const moving = P.moving(m.line, m.pick);
      if (m.pick) P.tear(moving, (q) => Math.abs(side(m.line, q.x, q.y)) < 1e-6);
      const st = (i: number) => P.facets[i].stack ?? 0;
      const all = P.facets.map((_, i) => st(i));
      const mv = moving.map(st);
      const top = Math.max(...all);
      const bottom = Math.min(...all);
      const mTop = Math.max(...mv, 0);
      const mBottom = Math.min(...mv, 0);
      const from = new Map<number, number>();
      const to = new Map<number, number>();
      for (const i of moving) {
        from.set(i, st(i));
        to.set(i, m.dir === "valley" ? top + 1 + (mTop - st(i)) : bottom - 1 - (st(i) - mBottom));
      }
      const verts = P.vertsOf(moving).filter((v) => side(m.line, P.verts[v].p.x, P.verts[v].p.y) > 1e-6);
      const base = new Map(verts.map((v) => [v, P.verts[v].p.clone()]));
      /* The crease, across the paper it cuts. */
      let lo = Infinity;
      let hi = -Infinity;
      P.facets.forEach((f) =>
        f.vs.forEach((v) => {
          const p = P.verts[v].p;
          if (Math.abs(side(m.line, p.x, p.y)) < 1e-6) {
            const t = (p.x - m.line.a.x) * m.line.d.x + (p.y - m.line.a.y) * m.line.d.y;
            lo = Math.min(lo, t);
            hi = Math.max(hi, t);
          }
        }),
      );
      const at = (t: number) => new THREE.Vector3(m.line.a.x + m.line.d.x * t, m.line.a.y + m.line.d.y * t, 0);
      const guide: [THREE.Vector3, THREE.Vector3] | null = lo < hi ? [at(lo), at(hi)] : null;
      /* The arrow: from the middle of the flap to where it lands. */
      const c = new THREE.Vector3();
      verts.forEach((v) => c.add(base.get(v)!));
      if (verts.length) c.divideScalar(verts.length);
      const s = side(m.line, c.x, c.y);
      const n = new THREE.Vector3(-m.line.d.y, m.line.d.x, 0);
      const land = c.clone().addScaledVector(n, -2 * s);
      this.prep = {
        move: m,
        moving: new Set(moving),
        from,
        to,
        base,
        groups: [
          {
            facets: moving,
            verts,
            a: new THREE.Vector3(m.line.a.x, m.line.a.y, 0),
            k: new THREE.Vector3(m.line.d.x, m.line.d.y, 0),
            angle: (m.dir === "valley" ? 1 : -1) * Math.PI,
          },
        ],
        guide,
        arrow: verts.length ? [c, land] : null,
        reach: Math.max(0.05, s),
        owner: new Map(),
      };
    } else if (m.kind === "turn") {
      this.prep = {
        move: m,
        moving: new Set(),
        from: new Map(),
        to: new Map(),
        base: new Map(),
        groups: [],
        guide: null,
        arrow: null,
        reach: 1,
        owner: new Map(),
      };
    } else {
      const picked = P.facets.map((f, i) => (m.pick(f) ? i : -1)).filter((i) => i >= 0);
      const groups: Group[] = [];
      for (const comp of components(P, picked)) {
        const h = P.hinge(comp);
        if (!h) continue;
        const k = h.b.clone().sub(h.a).normalize();
        P.tear(comp, (q) => q.clone().sub(h.a).cross(k).length() < 1e-4);
        const verts = P.vertsOf(comp);
        /* Which way round: test where the flap's middle goes. */
        const c = new THREE.Vector3();
        verts.forEach((v) => c.add(P.verts[v].p));
        c.divideScalar(verts.length);
        const plus = rotateAbout(c, h.a, k, 0.05, new THREE.Vector3()).z - c.z;
        const sign = (m.way === "up" ? plus > 0 : plus < 0) ? 1 : -1;
        groups.push({ facets: comp, verts, a: h.a, k, angle: sign * m.angle * D });
      }
      const base = new Map<number, THREE.Vector3>();
      groups.forEach((g) => g.verts.forEach((v) => base.set(v, P.verts[v].p.clone())));
      this.prep = {
        move: m,
        moving: new Set(groups.flatMap((g) => g.facets)),
        from: new Map(),
        to: new Map(),
        base,
        groups,
        guide: null,
        arrow: null,
        reach: 1,
        owner: new Map(),
      };
    }
  }

  private own() {
    if (!this.prep) return;
    for (const g of this.prep.groups) for (const v of g.verts) this.prep.owner.set(v, g);
  }

  /** Where a vertex is drawn with the current move `p` of the way done. */
  at(i: number, p: number): THREE.Vector3 {
    const pr = this.prep;
    if (pr && p !== 0) {
      const g = pr.owner.get(i);
      if (g) return rotateAbout(pr.base.get(i)!, g.a, g.k, g.angle * p, this.tmp);
    }
    return this.paper.verts[i].p;
  }

  layerAt(f: Facet, fi: number, p: number) {
    const pr = this.prep;
    if (pr && pr.from.has(fi)) return pr.from.get(fi)! + (pr.to.get(fi)! - pr.from.get(fi)!) * p;
    return f.stack ?? 0;
  }

  /** The move has landed: make it so, and get the next one ready. */
  commit() {
    const pr = this.prep;
    const m = this.current;
    if (!pr || !m) return;
    this.history.push({ snap: this.paper.snapshot(), step: this.step, move: this.move });
    const P = this.paper;
    if (m.kind === "fold" && !m.unfold) {
      for (const g of pr.groups)
        for (const v of g.verts) {
          const q = rotateAbout(pr.base.get(v)!, g.a, g.k, g.angle, new THREE.Vector3());
          P.verts[v].p.set(q.x, q.y, 0);
        }
      const all = P.layers();
      const mov = P.layers([...pr.moving]);
      for (const fi of pr.moving) {
        const l = P.facets[fi].layer;
        P.facets[fi].layer = m.dir === "valley" ? all.max + 1 + (mov.max - l) : all.min - 1 - (l - mov.min);
        P.facets[fi].tags.push(m.id);
      }
      P.restack();
    } else if (m.kind === "fold" && m.unfold) {
      /* Back where it was: only the crease stays. */
      for (const fi of pr.moving) P.facets[fi].tags.push(m.id);
    } else if (m.kind === "turn") {
      for (const v of P.verts) v.p.set(-v.p.x, v.p.y, -v.p.z);
      for (const f of P.facets) f.layer = -f.layer;
      P.restack();
    } else {
      for (const g of pr.groups)
        for (const v of g.verts) P.verts[v].p.copy(rotateAbout(pr.base.get(v)!, g.a, g.k, g.angle, new THREE.Vector3()));
      for (const fi of pr.moving) P.facets[fi].tags.push(m.id);
    }
    this.move++;
    if (this.move >= this.recipe.steps[this.step].moves.length) {
      this.step++;
      this.move = 0;
    }
    this.prepare();
  }

  /** Takes the last move back. */
  undo() {
    const h = this.history.pop();
    if (!h) return false;
    this.paper.restore(h.snap);
    this.step = h.step;
    this.move = h.move;
    this.prepare();
    return true;
  }

  get canUndo() {
    return this.history.length > 0;
  }

  /** Folds the whole recipe at once, for a flower in the vase. */
  static finished(recipe: Recipe) {
    const f = new Folder(recipe);
    let guard = 0;
    while (!f.done && guard++ < 500) f.commit();
    return f.paper;
  }
}

/** Facets that touch along an edge, grouped. */
function components(P: Paper, list: number[]) {
  const edgeOwner = new Map<string, number[]>();
  list.forEach((fi) => {
    const vs = P.facets[fi].vs;
    for (let k = 0; k < vs.length; k++) {
      const a = vs[k];
      const b = vs[(k + 1) % vs.length];
      const key = a < b ? `${a}:${b}` : `${b}:${a}`;
      const arr = edgeOwner.get(key) ?? [];
      arr.push(fi);
      edgeOwner.set(key, arr);
    }
  });
  const parent = new Map<number, number>(list.map((i) => [i, i]));
  const find = (i: number): number => (parent.get(i) === i ? i : find(parent.get(i)!));
  for (const owners of edgeOwner.values())
    for (let k = 1; k < owners.length; k++) parent.set(find(owners[k]), find(owners[0]));
  const out = new Map<number, number[]>();
  list.forEach((i) => {
    const r = find(i);
    out.set(r, [...(out.get(r) ?? []), i]);
  });
  return [...out.values()];
}
