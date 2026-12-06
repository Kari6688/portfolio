import * as THREE from "three";

/**
 * Paper, stems and a vase: the materials, and the pieces the bouquet is
 * made of. The folding itself is in ./fold.ts.
 */

/** Origami paper: coloured on one side, white on the other. */
export const papers = [
  { id: "rose", name: "Rose", hex: "#ee8ea2" },
  { id: "butter", name: "Butter", hex: "#f1c95c" },
  { id: "tangerine", name: "Tangerine", hex: "#f2843a" },
  { id: "lilac", name: "Lilac", hex: "#b7a0e4" },
  { id: "sky", name: "Sky", hex: "#8db5e6" },
  { id: "sage", name: "Sage", hex: "#9fbf8f" },
];

export const paperFor = (id: string) => papers.find((p) => p.id === id) ?? papers[0];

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

/** The white side of a sheet of origami paper, a touch of the colour in it. */
export function backOf(hex: string) {
  return "#" + new THREE.Color(hex).lerp(new THREE.Color("#f7f2e8"), 0.88).getHexString();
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
