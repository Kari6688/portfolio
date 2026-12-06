import * as THREE from "three";
import type { Model, Move, Sheet } from "./models";

/**
 * A folded flower, as a mesh.
 *
 * The paper is laid out flat, in the shape it was cut, and every vertex
 * remembers where it was on the flat sheet: which point of which sheet
 * it is on, how far out along that point, and how far to one side of
 * its middle. Folding is a function from those to a place in the room,
 * so any pose of the three folds can be drawn from scratch each frame
 * and the paper never stretches, drifts or tears at the hinge.
 *
 * Each point's middle is its own row of vertices, twice — once for each
 * half — so the crease down it is a real crease in the shading and not
 * a soft bend.
 */

const D = Math.PI / 180;
const ACROSS = 10;
const IN = 2;
const OUT = 26;
const SAMPLES = 64;

export type Pose = { lift: number; crease: number; curl: number }[];

/** How far it is from the middle of a sheet to its edge, at an angle. */
export function reach(s: Sheet, phi: number) {
  const a = phi - s.rot * D;
  if (s.paper === "hex") {
    const apothem = s.scale * Math.cos(30 * D);
    let rel = (a - 30 * D) % (60 * D);
    if (rel < 0) rel += 60 * D;
    return apothem / Math.cos(rel - 30 * D);
  }
  return s.scale / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
}

const centre = (s: Sheet, i: number) => (s.rot + s.phase) * D + (i * 2 * Math.PI) / s.points;

/** A paper grain, for the light to catch. */
export function grainTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const img = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = 128 + (Math.random() - 0.5) * 70;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  /* Fibres: long faint strokes, the way washi has them. */
  g.globalAlpha = 0.09;
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = Math.random() > 0.5 ? "#fff" : "#000";
    g.lineWidth = 0.6 + Math.random();
    const x = Math.random() * size;
    const y = Math.random() * size;
    const a = Math.random() * Math.PI;
    const l = 6 + Math.random() * 22;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 3, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
}

/** Paper that is one colour on the front and another on the back. */
export function paperMaterial(front: string, back: string, grain: THREE.Texture | null, bump = 0.6) {
  const m = new THREE.MeshStandardMaterial({
    color: front,
    roughness: 0.82,
    metalness: 0,
    side: THREE.DoubleSide,
    bumpMap: grain,
    bumpScale: bump,
  });
  const backColor = new THREE.Color(back);
  m.onBeforeCompile = (shader) => {
    shader.uniforms.backColor = { value: backColor };
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform vec3 backColor;\nvoid main() {")
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n\tif (!gl_FrontFacing) diffuseColor.rgb = backColor;",
      );
  };
  m.userData.backColor = backColor;
  return m;
}

/** The pale side of a sheet of coloured paper. */
export function backOf(hex: string) {
  return "#" + new THREE.Color(hex).lerp(new THREE.Color("#f6f0e4"), 0.3).getHexString();
}

type Petal = { sheet: number; phi: number; hinge: number; length: number; profile: Float32Array };

export class PaperFlower {
  readonly group = new THREE.Group();
  readonly mesh: THREE.Mesh;
  readonly hint: THREE.LineSegments;
  readonly material: THREE.MeshStandardMaterial;
  private readonly model: Model;
  private readonly petals: Petal[] = [];
  /* Per vertex: which petal, how far along it, how far across it. */
  private readonly vPetal: Uint16Array;
  private readonly vAlong: Float32Array;
  private readonly vLat: Float32Array;
  private readonly pos: Float32Array;
  private readonly geo: THREE.BufferGeometry;
  private hintFlat: { petal: number; along: number; lat: number }[] = [];
  private readonly hintGeo = new THREE.BufferGeometry();
  private readonly v = new THREE.Vector3();

  constructor(model: Model, front: string, back: string, grain: THREE.Texture | null) {
    this.model = model;
    model.sheets.forEach((s, si) => {
      for (let i = 0; i < s.points; i++) {
        const phi = centre(s, i);
        const hinge = s.hinge * s.scale;
        this.petals.push({
          sheet: si,
          phi,
          hinge,
          length: reach(s, phi) - hinge,
          profile: new Float32Array(SAMPLES * 3),
        });
      }
    });

    const halves = this.petals.length * 2;
    const cols = ACROSS + 1;
    const rows = IN + OUT + 1;
    const count = halves * cols * rows;
    this.vPetal = new Uint16Array(count);
    this.vAlong = new Float32Array(count);
    this.vLat = new Float32Array(count);
    this.pos = new Float32Array(count * 3);
    const uv = new Float32Array(count * 2);
    const index: number[] = [];

    let n = 0;
    this.petals.forEach((p, pi) => {
      const s = model.sheets[p.sheet];
      const half = Math.PI / s.points;
      for (const side of [-1, 1]) {
        const start = n;
        for (let c = 0; c < cols; c++) {
          const off = side * (c / ACROSS) * half;
          const phi = p.phi + off;
          const edge = reach(s, phi);
          const atHinge = Math.min(edge * 0.98, p.hinge / Math.cos(off));
          for (let r = 0; r < rows; r++) {
            const R = r <= IN ? (r / IN) * atHinge : atHinge + ((r - IN) / OUT) * (edge - atHinge);
            const x = R * Math.cos(phi);
            const z = R * Math.sin(phi);
            this.vPetal[n] = pi;
            this.vAlong[n] = R * Math.cos(off);
            this.vLat[n] = R * Math.sin(off);
            uv[n * 2] = x * 0.5 + 0.5;
            uv[n * 2 + 1] = z * 0.5 + 0.5;
            n++;
          }
        }
        for (let c = 0; c < ACROSS; c++) {
          for (let r = 0; r < rows - 1; r++) {
            const a = start + c * rows + r;
            const b = a + rows;
            /* Wound so the front of the paper faces up when it is flat,
               whichever half this is. */
            if (side > 0) index.push(a, b, a + 1, b, b + 1, a + 1);
            else index.push(a, a + 1, b, b, a + 1, b + 1);
          }
        }
      }
    });

    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    this.geo.setIndex(index);

    this.material = paperMaterial(front, back, grain);
    this.mesh = new THREE.Mesh(this.geo, this.material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.group.add(this.mesh);

    this.hint = new THREE.LineSegments(
      this.hintGeo,
      new THREE.LineBasicMaterial({ color: "#fff8ec", transparent: true, opacity: 0, depthWrite: false }),
    );
    this.hint.renderOrder = 2;
    this.group.add(this.hint);
  }

  setColour(front: string, back: string) {
    this.material.color.set(front);
    (this.material.userData.backColor as THREE.Color).set(back);
  }

  /** Puts every vertex where this pose puts it. */
  pose(pose: Pose) {
    for (const p of this.petals) {
      const s = this.model.sheets[p.sheet];
      const { lift, curl } = pose[p.sheet];
      let rho = 0;
      let h = 0;
      const ds = p.length / (SAMPLES - 1);
      for (let j = 0; j < SAMPLES; j++) {
        const x = j / (SAMPLES - 1);
        const g = x <= s.curlAt ? 0 : Math.pow((x - s.curlAt) / (1 - s.curlAt), 1.4);
        const th = lift + curl * g;
        p.profile[j * 3] = rho;
        p.profile[j * 3 + 1] = h;
        p.profile[j * 3 + 2] = th;
        /* Midpoint step, so a long curl does not drift. */
        const gm = x + 0.5 / (SAMPLES - 1) <= s.curlAt
          ? 0
          : Math.pow(Math.max(0, x + 0.5 / (SAMPLES - 1) - s.curlAt) / (1 - s.curlAt), 1.4);
        const tm = lift + curl * gm;
        rho += Math.cos(tm) * ds;
        h += Math.sin(tm) * ds;
      }
    }
    const v = this.v;
    for (let i = 0; i < this.vPetal.length; i++) {
      this.place(this.vPetal[i], this.vAlong[i], this.vLat[i], pose, 0, v);
      this.pos[i * 3] = v.x;
      this.pos[i * 3 + 1] = v.y;
      this.pos[i * 3 + 2] = v.z;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.computeVertexNormals();
    this.geo.computeBoundingSphere();

    if (this.hintFlat.length) {
      const arr = this.hintGeo.attributes.position.array as Float32Array;
      this.hintFlat.forEach((f, i) => {
        this.place(f.petal, f.along, f.lat, pose, 0.008, v);
        arr[i * 3] = v.x;
        arr[i * 3 + 1] = v.y;
        arr[i * 3 + 2] = v.z;
      });
      this.hintGeo.attributes.position.needsUpdate = true;
      this.hintGeo.computeBoundingSphere();
    }
  }

  /** Where a point on the flat paper is, in this pose. */
  private place(pi: number, along: number, lat: number, pose: Pose, lift: number, out: THREE.Vector3) {
    const p = this.petals[pi];
    const { crease } = pose[p.sheet];
    const ex = Math.cos(p.phi);
    const ez = Math.sin(p.phi);
    /* Sheets lie one on another: each a hair above the one before. */
    const layer = p.sheet * 0.012;
    const s = along - p.hinge;
    if (s <= 0) {
      out.set(ex * along - ez * lat, layer + lift, ez * along + ex * lat);
      return;
    }
    const f = Math.min(SAMPLES - 1.001, (s / p.length) * (SAMPLES - 1));
    const j = Math.floor(f);
    const t = f - j;
    const pr = p.profile;
    const rho = pr[j * 3] + (pr[j * 3 + 3] - pr[j * 3]) * t;
    const h = pr[j * 3 + 1] + (pr[j * 3 + 4] - pr[j * 3 + 1]) * t;
    const th = pr[j * 3 + 2] + (pr[j * 3 + 5] - pr[j * 3 + 2]) * t;
    /* The crease comes in over the first stretch past the hinge, so the
       point does not tear away from the flat middle. */
    const k = Math.min(1, s / (p.length * 0.14));
    const c = crease * k * k * (3 - 2 * k);
    const nU = Math.cos(th);
    const nE = -Math.sin(th);
    const across = lat * Math.cos(c);
    const up = Math.abs(lat) * Math.sin(c) + lift;
    const radial = p.hinge + rho + nE * up;
    out.set(ex * radial - ez * across, layer + h + nU * up, ez * radial + ex * across);
  }

  /** Dashed lines on the paper where the next fold goes, or none. */
  showHint(moves: [number, Move][] | null) {
    this.hintFlat = [];
    if (moves) {
      const dash = 0.045;
      const gap = 0.035;
      const line = (pi: number, a0: number, l0: number, a1: number, l1: number) => {
        const len = Math.hypot(a1 - a0, l1 - l0);
        for (let d = 0; d < len; d += dash + gap) {
          const u0 = d / len;
          const u1 = Math.min(len, d + dash) / len;
          this.hintFlat.push(
            { petal: pi, along: a0 + (a1 - a0) * u0, lat: l0 + (l1 - l0) * u0 },
            { petal: pi, along: a0 + (a1 - a0) * u1, lat: l0 + (l1 - l0) * u1 },
          );
        }
      };
      this.petals.forEach((p, pi) => {
        const s = this.model.sheets[p.sheet];
        const tan = Math.tan(Math.PI / s.points) * 0.96;
        for (const [si, move] of moves) {
          if (si !== p.sheet) continue;
          if (move === "crease") line(pi, p.hinge + 0.02, 0, p.hinge + p.length * 0.94, 0);
          if (move === "lift") line(pi, p.hinge + 0.004, -p.hinge * tan, p.hinge + 0.004, p.hinge * tan);
          if (move === "curl") {
            const a = p.hinge + p.length * s.curlAt;
            /* As wide as the paper is there, which a square's corner
               point is less than its sector. */
            let w = a * tan;
            const edge = (lat: number) => Math.hypot(a, lat) <= reach(s, p.phi + Math.atan2(lat, a)) * 0.99;
            while (w > 0 && !edge(w)) w -= 0.01;
            if (w > 0) line(pi, a, -w, a, w);
          }
        }
      });
    }
    this.hintGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(this.hintFlat.length * 3), 3));
    this.hint.visible = this.hintFlat.length > 0;
  }

  dispose() {
    this.geo.dispose();
    this.hintGeo.dispose();
    this.material.dispose();
    (this.hint.material as THREE.Material).dispose();
  }
}

/** Every fold of a model, all the way. */
export function finished(model: Model): Pose {
  return model.sheets.map((s) => ({ lift: s.lift * D, crease: s.crease * D, curl: s.curl * D }));
}

/* ------------------------------------------------------------ bouquet */

const STEM = "#5d7448";
const LEAF = "#7f9a5c";

/** A folded leaf: a long diamond with a crease down it. */
export function leaf(length: number, width: number, grain: THREE.Texture | null) {
  const g = new THREE.BufferGeometry();
  const fold = 0.35;
  const p = [
    [0, 0, 0],
    [width, length * 0.42, width * Math.sin(fold)],
    [0, length, 0],
    [-width, length * 0.42, width * Math.sin(fold)],
  ];
  const pos = new Float32Array([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]]);
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(pos.length / 3 * 2).map((_, i) => pos[Math.floor(i / 2) * 3 + (i % 2)] + 0.5), 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, paperMaterial(LEAF, backOf(LEAF), grain, 0.4));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function stem(points: THREE.Vector3[]) {
  const curve = new THREE.CatmullRomCurve3(points);
  const g = new THREE.TubeGeometry(curve, 24, 0.016, 6, false);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: STEM, roughness: 0.7 }));
  m.castShadow = true;
  return m;
}

/** A plain stoneware vase, turned on a wheel. */
export function vase() {
  const pts = [
    [0, 0],
    [0.27, 0],
    [0.31, 0.04],
    [0.36, 0.3],
    [0.35, 0.58],
    [0.27, 0.86],
    [0.2, 0.98],
    [0.2, 1.06],
    [0.225, 1.1],
    [0.205, 1.11],
    [0.18, 1.05],
    [0.18, 0.4],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 64);
  const m = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({ color: "#d9d2c6", roughness: 0.55, metalness: 0, side: THREE.DoubleSide }),
  );
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * Where each flower goes in a bunch of n: round the middle in a sunflower
 * spiral, the outer ones lower and leaning out, so none hides another.
 */
export function arrange(n: number) {
  const out: { x: number; y: number; z: number; lean: number; turn: number; spin: number }[] = [];
  for (let i = 0; i < n; i++) {
    const r = n === 1 ? 0 : 0.78 * Math.sqrt((i + 0.4) / n);
    const a = i * 2.39996 + 0.6;
    out.push({
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      y: 2.05 - r * 0.6 + ((i * 37) % 7) * 0.025,
      lean: r * 0.95,
      turn: a,
      spin: (i * 1.3) % (Math.PI * 2),
    });
  }
  return out;
}
