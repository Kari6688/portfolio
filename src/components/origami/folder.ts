import * as THREE from "three";
import { Paper, rotateAbout, side, type Facet, type Line, type Snapshot } from "./fold";
import type { Fold, Move, Part, Recipe } from "./recipes";


/* One turn of a fold: about the line through `a` along `k`. */
type Axis = { a: THREE.Vector3; k: THREE.Vector3; angle: number };

type Prepared = {
  move: Move;
  /* Facets that move, their drawn heights before and after. */
  moving: Set<number>;
  from: Map<number, number>;
  to: Map<number, number>;
  /* Each moving vertex: where it starts, and the turns it makes, in order. */
  base: Map<number, THREE.Vector3>;
  chain: Map<number, number[]>;
  axes: Axis[];
  /* Where it all lands. */
  final: Map<number, THREE.Vector3>;
  layer: Map<number, number>;
  /* The dashed line and the arrow, for a fold. */
  guide: [THREE.Vector3, THREE.Vector3] | null;
  arrow: [THREE.Vector3, THREE.Vector3] | null;
  /* For a drag: the side distance a grabbed point starts at. */
  reach: number;
};

const still = (move: Move): Prepared => ({
  move,
  moving: new Set(),
  from: new Map(),
  to: new Map(),
  base: new Map(),
  chain: new Map(),
  axes: [],
  final: new Map(),
  layer: new Map(),
  guide: null,
  arrow: null,
  reach: 1,
});

const reflect = (l: Line, p: THREE.Vector3) => {
  const s = side(l, p.x, p.y);
  p.x += 2 * s * l.d.y;
  p.y -= 2 * s * l.d.x;
  return p;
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
  /* How far each ring of the finale is open. */
  open: number[] = [];
  private history: { snap: Snapshot; step: number; move: number; open: number[] }[] = [];
  private tmp = new THREE.Vector3();

  constructor(readonly recipe: Recipe) {
    this.paper = new Paper(1, recipe.whiteUp, recipe.diamond);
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

  /** Past the flat folding, into the petals. */
  get blooming() {
    return this.done ? !!this.recipe.finale : this.current?.kind === "lift" || this.open.some((o) => o > 0);
  }

  prepare() {
    this.prep = null;
    const m = this.current;
    if (!m) return;
    this.prep = m.kind === "fold" ? this.prepareFold(m) : still(m);
  }

  /**
   * A fold, worked out to the end before it is shown: each of its parts
   * in turn (a squash is a flap folded up and another swung across) cuts
   * the paper on its line and turns its flap over. Then everything is
   * put back, remembering for each corner where it started and which
   * turns take it where it lands, so it can be drawn at any point on
   * the way.
   */
  private prepareFold(m: Fold & { id: string }): Prepared {
    const P = this.paper;
    const parts: Part[] = [m, ...(m.then ?? [])];
    for (const f of P.facets) f.tags.push(`=${f.layer}`);
    const axes: Axis[] = [];
    const moved = new Set<Facet>();
    let guide: [THREE.Vector3, THREE.Vector3] | null = null;
    let arrow: [THREE.Vector3, THREE.Vector3] | null = null;
    let reach = 0.05;
    parts.forEach((part, k) => {
      const l = part.line;
      P.split(l);
      const list = part.grab ? P.flap(l, part.grab, part.under ?? 0, part.pick) : P.moving(l, part.pick);
      if (part.pick || part.grab || k > 0) P.tear(list, (q) => Math.abs(side(l, q.x, q.y)) < 1e-6);
      if (k === 0) {
        /* The crease, across the paper it cuts, and the arrow from the
           middle of the flap to where it lands. */
        let lo = Infinity;
        let hi = -Infinity;
        P.facets.forEach((f) =>
          f.vs.forEach((v) => {
            const q = P.verts[v].p;
            if (Math.abs(side(l, q.x, q.y)) < 1e-6) {
              const t = (q.x - l.a.x) * l.d.x + (q.y - l.a.y) * l.d.y;
              lo = Math.min(lo, t);
              hi = Math.max(hi, t);
            }
          }),
        );
        const at = (t: number) => new THREE.Vector3(l.a.x + l.d.x * t, l.a.y + l.d.y * t, 0);
        if (lo < hi) guide = [at(lo), at(hi)];
        const vs = P.vertsOf(list).filter((v) => side(l, P.verts[v].p.x, P.verts[v].p.y) > 1e-6);
        const c = new THREE.Vector3();
        vs.forEach((v) => c.add(P.verts[v].p));
        if (vs.length) {
          c.divideScalar(vs.length);
          const s = side(l, c.x, c.y);
          arrow = [c, reflect(l, c.clone())];
          reach = Math.max(0.05, s);
        }
      }
      /* Stacked as paper stacks: over the top (valley) or under the
         bottom (mountain), its own layers in reverse. */
      const all = P.layers();
      const mov = P.layers(list);
      for (const i of list) {
        const f = P.facets[i];
        const up = part.keep ? f.layer - mov.min : mov.max - f.layer;
        const down = part.keep ? mov.max - f.layer : f.layer - mov.min;
        f.layer = part.dir === "valley" ? all.max + 1 + up : all.min - 1 - down;
        f.tags.push(`~${k}`);
        moved.add(f);
      }
      for (const v of P.vertsOf(list)) reflect(l, P.verts[v].p);
      axes.push({
        a: new THREE.Vector3(l.a.x, l.a.y, 0),
        k: new THREE.Vector3(l.d.x, l.d.y, 0),
        angle: (part.dir === "valley" ? 1 : -1) * Math.PI,
      });
    });
    /* Facets made by a later cut inherit their parent's place. */
    const chainOf = (f: Facet) => f.tags.filter((t) => t.startsWith("~")).map((t) => +t.slice(1));
    const final = new Map<number, THREE.Vector3>();
    const base = new Map<number, THREE.Vector3>();
    const chain = new Map<number, number[]>();
    P.facets.forEach((f) => {
      const c = chainOf(f);
      if (!c.length) return;
      for (const v of f.vs) {
        if (chain.has(v)) continue;
        chain.set(v, c);
        final.set(v, P.verts[v].p.clone());
        const q = P.verts[v].p.clone();
        for (let j = c.length - 1; j >= 0; j--) reflect(parts[c[j]].line, q);
        base.set(v, q);
      }
    });
    const layer = new Map<number, number>();
    const moving = new Set<number>();
    P.facets.forEach((f, i) => {
      if (moved.has(f)) {
        moving.add(i);
        layer.set(i, f.layer);
      }
    });
    /* How high each facet will sit, then everything back as it was. */
    const stack0 = new Map(P.facets.map((f) => [f, f.stack ?? 0]));
    P.restack();
    const from = new Map<number, number>();
    const to = new Map<number, number>();
    P.facets.forEach((f, i) => {
      if (moved.has(f)) {
        from.set(i, stack0.get(f)!);
        to.set(i, f.stack ?? 0);
      }
      const was = f.tags.find((t) => t.startsWith("="));
      if (was) f.layer = +was.slice(1);
      f.tags = f.tags.filter((t) => !t.startsWith("~") && !t.startsWith("="));
      f.stack = stack0.get(f);
    });
    for (const [v, q] of base) P.verts[v].p.copy(q);
    return {
      move: m,
      moving,
      from,
      to,
      base,
      chain,
      axes,
      final,
      layer,
      guide,
      arrow,
      reach,
    };
  }

  /** Where a vertex is drawn with the current move `p` of the way done. */
  at(i: number, p: number): THREE.Vector3 {
    const pr = this.prep;
    if (pr && p !== 0) {
      const c = pr.chain.get(i);
      if (c) {
        this.tmp.copy(pr.base.get(i)!);
        for (const j of c) {
          const x = pr.axes[j];
          rotateAbout(this.tmp, x.a, x.k, x.angle * p, this.tmp);
        }
        return this.tmp;
      }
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
    this.history.push({ snap: this.paper.snapshot(), step: this.step, move: this.move, open: [...this.open] });
    const P = this.paper;
    if (m.kind === "fold" && !m.unfold) {
      for (const [v, q] of pr.final) P.verts[v].p.set(q.x, q.y, 0);
      for (const fi of pr.moving) {
        P.facets[fi].layer = pr.layer.get(fi)!;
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
    } else if (m.kind === "lift") {
      this.open[m.ring] = 1;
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
    this.open = h.open;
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
    return f;
  }
}
