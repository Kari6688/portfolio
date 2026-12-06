"use client";

import { useEffect, useRef } from "react";
type Cubes = typeof import("three/examples/jsm/objects/MarchingCubes.js").MarchingCubes;

type Three = typeof import("three");

/* ══ Glass knot ═══════════════════════════════════════════
   Karima's cast-glass knot: three looping bands, one lying on the
   table, two standing up, smoky blue-grey and frosted, sat on her
   linocut. Drag to walk round it, scroll or pinch to lean in.

   ── THE BAND IS A TREFOIL ───────────────────────────────
   The path is a trefoil knot pushed out of its plane (DEPTH) until
   its three lobes stand at right angles to each other, then turned
   so one lobe lies flat on the print. A trefoil turned that way is
   the sculpture's shape: a ring on the table, a ring standing up on
   the left, another tipped towards you on the right.

   ── SWEPT FLAT, LIKE A WASHER ───────────────────────────
   A round tube reads as rope. The glass bands are flat: wide in the
   plane of their loop and thin across it, with soft rounded edges,
   so every lobe is a washer with a hole through it. The section is a
   superellipse whose wide axis follows the path's curvature (towards
   the middle of the loop it is on), smoothed along the path so it
   twists gently through the crossings. It is widest round each lobe
   and narrows where bands pass each other, so they never touch.

   ── FROSTED GLASS ───────────────────────────────────────
   Physical transmission with roughness: the print shows through,
   blurred, and the colour comes from absorption (attenuation), so
   thick parts go darker and smokier than the thin rims, as cast
   glass does. A thin clearcoat gives the glossy streaks the
   photos catch along the rims. */

/* samples along the path and round the section */
const ALONG = 520;
/* the knot is squatter than a true trefoil: its height, as a share */
const SQUAT = 0.78;
/* voxels across the block the glass is poured into */
const RES = 120;
/* superellipse power of the band's section: 2 is an ellipse */
const E = 2.6;
/* how wide the fillet is where two bands fuse, in scene units */
const FUSE = 0.045;

/* the print, rendered in the photo's colours: its carved lines in
   the paper's tan, the inked ground a soft grey-green */
const TAN = [214, 192, 150];
const INK = [128, 128, 112];

export type KnotLook = {
  color: string;
  frost: number;
  clarity: number;
  width: number;
  thickness: number;
  lift: number;
  reach: number;
  turn: number;
  spin: boolean;
};

/* the path: a trefoil, lobes at t = π/3, π, 5π/3 */
/* `lift` is how far the knot is pushed out of its plane (2 stands
   the lobes at right angles to each other), `reach` how far the
   lobes stretch out past the middle */
let LIFT = 1.6, REACH = 1.8;
function trefoil(THREE: Three, t: number) {
  return new THREE.Vector3(
    Math.sin(t) + REACH * Math.sin(2 * t),
    Math.cos(t) - REACH * Math.cos(2 * t),
    -LIFT * Math.sin(3 * t),
  );
}

/* the knot as one closed, flattened band */
function knotGeometry(THREE: Three, width: number, thickness: number, lift: number, reach: number, spin: number, MarchingCubes: Cubes) {
  LIFT = lift; REACH = reach;
  const V = THREE.Vector3;
  /* rest it as it would rest on a table: of every way up, the one
     that leaves it lowest. Then turn it round so the lobe that lies
     flat is at the back, as in the photos */
  const raw: InstanceType<Three["Vector3"]>[] = [];
  const centre = new V();
  for (let i = 0; i < ALONG; i++) raw.push(trefoil(THREE, (i / ALONG) * Math.PI * 2));
  raw.forEach((p) => centre.add(p));
  centre.divideScalar(ALONG);
  raw.forEach((p) => p.sub(centre));
  let up = new V(0, 0, 1), low = Infinity;
  const ups = 1500;
  for (let k = 0; k < ups; k++) {
    /* points spread evenly over the sphere (golden spiral) */
    const z = 1 - (2 * (k + 0.5)) / ups, r = Math.sqrt(1 - z * z), a = k * 2.399963;
    const u = new V(r * Math.cos(a), r * Math.sin(a), z);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < ALONG; i += 4) { const h = raw[i].dot(u); if (h < lo) lo = h; if (h > hi) hi = h; }
    if (hi - lo < low) { low = hi - lo; up = u; }
  }
  const lay = new THREE.Quaternion().setFromUnitVectors(up, new V(0, 1, 0));
  const turn = new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), spin);
  const q = turn.multiply(lay);

  const S = 0.3; /* path units to scene units */
  const P: InstanceType<Three["Vector3"]>[] = [];
  for (let i = 0; i < ALONG; i++) P.push(raw[i].clone().applyQuaternion(q).multiplyScalar(S).multiply(new V(1, SQUAT, 1)));

  /* tangents, and the curvature normal: which way the loop bends */
  const T: InstanceType<Three["Vector3"]>[] = [];
  const K: InstanceType<Three["Vector3"]>[] = [];
  for (let i = 0; i < ALONG; i++) {
    const a = P[(i - 1 + ALONG) % ALONG], b = P[(i + 1) % ALONG], p = P[i];
    T.push(b.clone().sub(a).normalize());
    K.push(a.clone().add(b).sub(p.clone().multiplyScalar(2)));
  }
  /* the wide axis. A frame is carried along the path without
     twisting (rotation-minimising, by double reflection), and in it
     the axis is an angle: the angle of the curvature normal, weighted
     by how hard the path bends, smoothed round the loop. The section
     looks the same turned half over, so angles are averaged doubled
     (mod π), which lets the axis roll smoothly through the crossings
     where the bend fades, instead of snapping. */
  const R: InstanceType<Three["Vector3"]>[] = [];
  {
    const r0 = new V(0, 1, 0);
    r0.sub(T[0].clone().multiplyScalar(r0.dot(T[0]))).normalize();
    R.push(r0);
    for (let i = 0; i < ALONG; i++) {
      const j = (i + 1) % ALONG;
      const v1 = P[j].clone().sub(P[i]);
      const c1 = v1.dot(v1);
      const rL = R[i].clone().sub(v1.clone().multiplyScalar((2 / c1) * v1.dot(R[i])));
      const tL = T[i].clone().sub(v1.clone().multiplyScalar((2 / c1) * v1.dot(T[i])));
      const v2 = T[j].clone().sub(tL);
      const c2 = v2.dot(v2);
      const r = c2 < 1e-12 ? rL : rL.sub(v2.clone().multiplyScalar((2 / c2) * v2.dot(rL)));
      R.push(r.normalize());
    }
  }
  const side = (i: number) => T[i % ALONG].clone().cross(R[i]);
  /* doubled angle of the bend in each frame, weighted by the bend */
  let C2 = K.map((k, i) => {
    const th = Math.atan2(k.dot(side(i)), k.dot(R[i]));
    const m = k.length();
    return [m * Math.cos(2 * th), m * Math.sin(2 * th)];
  });
  for (let pass = 0; pass < 40; pass++) {
    C2 = C2.map((_, i) => {
      let x = 0, y = 0;
      for (let j = -4; j <= 4; j++) { const o = C2[(i + j + ALONG) % ALONG]; x += o[0]; y += o[1]; }
      return [x / 9, y / 9];
    });
  }
  const TH = C2.map((c) => Math.atan2(c[1], c[0]) / 2);
  for (let i = 1; i < ALONG; i++) {
    while (TH[i] - TH[i - 1] > Math.PI / 2) TH[i] -= Math.PI;
    while (TH[i] - TH[i - 1] < -Math.PI / 2) TH[i] += Math.PI;
  }
  /* the carried frame comes home turned by some angle; spread the
     difference (to the nearest half turn) along the loop */
  const alpha = Math.atan2(R[ALONG].dot(side(0)), R[ALONG].dot(R[0]));
  let miss = TH[0] - (TH[ALONG - 1] + (TH[ALONG - 1] - TH[ALONG - 2])) - alpha;
  miss = miss - Math.PI * Math.round(miss / Math.PI);
  const D = TH.map((th0, i) => {
    const th = th0 + (miss * i) / ALONG;
    return R[i].clone().multiplyScalar(Math.cos(th)).addScaledVector(side(i), Math.sin(th));
  });

  const B = D.map((d, i) => T[i].clone().cross(d).normalize());

  /* ── the glass, poured ──────────────────────────────────
     The band is not stitched as a tube: it is a distance field
     (a flattened, dished superellipse round every point of the path)
     melted into a block of voxels and skinned by marching cubes.
     Where two bands come close they fuse with a soft fillet, as the
     cast glass does, instead of cutting through each other. */
  const box = new THREE.Box3().setFromPoints(P);
  const mid = box.getCenter(new V());
  const size = box.getSize(new V());
  const half = Math.max(size.x, size.y, size.z) / 2 + width * 0.75;
  const N = RES, cell = (2 * half) / N;
  const field = new Float32Array(N * N * N).fill(-1);
  const owner = new Int32Array(N * N * N).fill(-1);
  const other = new Float32Array(N * N * N).fill(-1);
  const a0 = width / 2, b0 = thickness / 2;
  const span = Math.ceil((a0 * 1.15 + FUSE) / cell) + 1;
  const near = ALONG / 10;
  for (let i = 0; i < ALONG; i++) {
    const t = (i / ALONG) * Math.PI * 2;
    /* a touch wider round each lobe */
    const a = a0 * (0.85 + 0.15 * (0.5 - 0.5 * Math.cos(3 * t)));
    const p = P[i], d = D[i], b = B[i], tg = T[i];
    const seg = P[(i + 1) % ALONG].distanceTo(p);
    const cx = Math.round((p.x - mid.x + half) / cell);
    const cy = Math.round((p.y - mid.y + half) / cell);
    const cz = Math.round((p.z - mid.z + half) / cell);
    for (let z = Math.max(1, cz - span); z <= Math.min(N - 2, cz + span); z++) {
      const wz = mid.z - half + z * cell - p.z;
      for (let y = Math.max(1, cy - span); y <= Math.min(N - 2, cy + span); y++) {
        const wy = mid.y - half + y * cell - p.y;
        for (let x = Math.max(1, cx - span); x <= Math.min(N - 2, cx + span); x++) {
          const wx = mid.x - half + x * cell - p.x;
          const u = wx * d.x + wy * d.y + wz * d.z;
          const v = wx * b.x + wy * b.y + wz * b.z;
          let w = wx * tg.x + wy * tg.y + wz * tg.z;
          w = w < 0 ? -w : w > seg ? w - seg : 0;
          const ua = Math.min(1, (u / a) ** 2);
          /* both faces a little dished, as the cast ones are */
          const bb = b0 * (1 - 0.2 * (1 - ua));
          const f = Math.pow(Math.pow(Math.abs(u) / a, E) + Math.pow(Math.abs(v) / bb, E) + Math.pow(w / bb, E), 1 / E);
          /* inside is positive; roughly in scene units */
          const val = (1 - f) * bb;
          /* each voxel keeps the nearest stretch of band (and
             whose it is) and, apart, the nearest other stretch */
          const q = x + y * N + z * N * N;
          const o = owner[q];
          const k = o < 0 ? 0 : Math.min(Math.abs(o - i), ALONG - Math.abs(o - i));
          if (o < 0 || k < near) {
            if (val > field[q]) { field[q] = val; owner[q] = i; }
          } else if (val > field[q]) {
            other[q] = field[q]; field[q] = val; owner[q] = i;
          } else if (val > other[q]) other[q] = val;
        }
      }
    }
  }
  /* where two stretches meet, a smooth maximum: the fillet */
  for (let q = 0; q < field.length; q++) {
    const h = Math.max(FUSE - Math.abs(field[q] - other[q]), 0) / FUSE;
    field[q] += (h * h * FUSE) / 4;
  }
  const mc = new MarchingCubes(N, new THREE.MeshBasicMaterial(), false, false, 400000);
  mc.field.set(field);
  mc.isolation = 0;
  mc.update();
  const count = (mc as unknown as { count: number }).count;
  const src = mc.geometry;
  const geo = new THREE.BufferGeometry();
  const pos = (src.getAttribute("position").array as Float32Array).slice(0, count * 3);
  const nor = (src.getAttribute("normal").array as Float32Array).slice(0, count * 3);
  for (let i = 0; i < count * 3; i += 3) {
    pos[i] = mid.x + pos[i] * half;
    pos[i + 1] = mid.y + pos[i + 1] * half;
    pos[i + 2] = mid.z + pos[i + 2] * half;
  }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  src.dispose();
  (mc.material as InstanceType<Three["Material"]>).dispose();
  /* sit it on the table */
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox!.min.y, 0);
  return geo;
}

/* the print, recoloured to the photo's tan and grey-green */
function printTexture(THREE: Three, img: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = Math.min(1, Math.max(0, (d.data[i] - 40) / 170));
    for (let k = 0; k < 3; k++) d.data[i + k] = TAN[k] * (1 - v) + INK[k] * v;
  }
  g.putImageData(d, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/* a soft room for the glass to reflect: a pale ceiling, a window */
function studio(THREE: Three, pmrem: InstanceType<Three["PMREMGenerator"]>) {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40),
    new THREE.MeshBasicMaterial({ color: 0x6a6e70, side: THREE.BackSide })));
  const panel = (w: number, h: number, x: number, y: number, z: number, glow: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(glow), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(18, 18, 0, 16, 0, 2.2);
  panel(8, 12, -14, 5, 6, 3.0);
  panel(4, 14, 13, 3, -4, 1.6);
  panel(20, 6, 0, 2, 16, 0.9);
  return pmrem.fromScene(room, 0.04).texture;
}

export function GlassKnot({ look }: { look: KnotLook }) {
  const host = useRef<HTMLDivElement | null>(null);
  const live = useRef(look);
  live.current = look;
  const poke = useRef(() => {});
  useEffect(() => { poke.current(); }, [look]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let undo = () => {};
    let gone = false;
    Promise.all([
      import("three"),
      import("three/examples/jsm/controls/OrbitControls.js"),
      import("three/examples/jsm/objects/MarchingCubes.js"),
    ]).then(([THREE, { OrbitControls }, { MarchingCubes }]) => {
      if (gone) return;
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.domElement.className = "gknot-gl";
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const bg = new THREE.Color(`rgb(${INK.join(",")})`);
      scene.background = bg;
      scene.fog = new THREE.Fog(bg, 9, 22);
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = studio(THREE, pmrem);
      scene.environmentIntensity = 0.9;

      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(0, 3.6, 4.4);

      /* the table: the print, laid flat and repeated (mirrored, so
         no seams) out to the fog */
      const floorMat = new THREE.MeshStandardMaterial({ color: 0xa8a8a8, roughness: 0.95 });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);
      const img = new Image();
      img.onload = () => {
        if (gone) return;
        const tex = printTexture(THREE, img);
        /* one print is ~5.6 wide in the scene, the knot ~2.6 */
        tex.repeat.set(40 / 5.6, 40 / (5.6 * img.naturalHeight / img.naturalWidth));
        floorMat.map = tex;
        floorMat.needsUpdate = true;
        wake();
      };
      img.src = "/img/bill/linocut.jpg";

      /* light: the room above, and a sun for the shadow on the print */
      const sun = new THREE.DirectionalLight(0xffffff, 1.6);
      sun.position.set(-3, 7, 3);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.radius = 6;
      sun.shadow.blurSamples = 16;
      sun.shadow.intensity = 0.7;
      sun.shadow.bias = -0.0004;
      Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 20 });
      scene.add(sun);
      scene.add(new THREE.HemisphereLight(0xf2f0ea, 0x6a6a5c, 0.9));

      /* a soft dark pool right under the glass, where it touches */
      const pool = (() => {
        const c = document.createElement("canvas");
        c.width = c.height = 128;
        const g = c.getContext("2d")!;
        const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        r.addColorStop(0, "rgba(20,24,30,0.55)");
        r.addColorStop(0.5, "rgba(20,24,30,0.25)");
        r.addColorStop(1, "rgba(20,24,30,0)");
        g.fillStyle = r; g.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
      })();
      const poolMat = new THREE.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false });
      const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), poolMat);
      contact.rotation.x = -Math.PI / 2;
      contact.position.y = 0.002;
      scene.add(contact);

      const glass = new THREE.MeshPhysicalMaterial({
        transmission: 0.7,
        roughness: 0.45,
        ior: 1.5,
        thickness: 0.5,
        attenuationDistance: 0.6,
        clearcoat: 0.35,
        clearcoatRoughness: 0.15,
        specularIntensity: 0.8,
      });
      const knot = new THREE.Mesh(new THREE.BufferGeometry(), glass);
      knot.castShadow = true;
      scene.add(knot);

      let shape = "";
      const apply = () => {
        const L = live.current;
        const key = `${L.width}|${L.thickness}|${L.lift}|${L.reach}|${L.turn}`;
        if (key !== shape) {
          shape = key;
          knot.geometry.dispose();
          knot.geometry = knotGeometry(THREE, L.width, L.thickness, L.lift, L.reach, L.turn, MarchingCubes);
          knot.geometry.computeBoundingBox();
          const c = knot.geometry.boundingBox!.getCenter(new THREE.Vector3());
          knot.position.set(-c.x, 0, -c.z);
          const sz = knot.geometry.boundingBox!.getSize(new THREE.Vector3());
          contact.scale.set(sz.x * 1.25, sz.z * 1.25, 1);
          controls.target.set(0, c.y * 0.8, 0);
        }
        const tint = new THREE.Color(L.color);
        glass.color.set(0xffffff).lerp(tint, 0.45);
        glass.attenuationColor.copy(tint);
        glass.roughness = L.frost / 100;
        glass.transmission = L.clarity / 100;
        controls.autoRotate = L.spin;
      };

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.enablePan = false;
      controls.minDistance = 3;
      controls.maxDistance = 11;
      controls.maxPolarAngle = Math.PI * 0.46;
      controls.autoRotateSpeed = 0.7;
      apply();
      controls.update();

      const fit = () => {
        const w = el.clientWidth, h = el.clientHeight;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        /* a phone is tall: zoom out so the knot fits across */
        camera.zoom = Math.min(1, w / h / 0.75);
        camera.updateProjectionMatrix();
        wake();
      };
      const ro = new ResizeObserver(fit);

      /* runs while anything moves; sleeps when still and not spinning */
      let running = false, still = 0;
      const frame = () => {
        if (gone) { running = false; return; }
        const moved = controls.update();
        renderer.render(scene, camera);
        still = moved || controls.autoRotate ? 0 : still + 1;
        if (still > 30) { running = false; return; }
        requestAnimationFrame(frame);
      };
      const wake = () => {
        still = 0;
        if (running || gone) return;
        running = true;
        requestAnimationFrame(frame);
      };
      /* a hand on it stops the spin until the Spin dial is turned again */
      controls.addEventListener("start", () => { controls.autoRotate = false; wake(); });
      controls.addEventListener("change", wake);
      poke.current = () => { apply(); wake(); };
      /* a handle for poking at it from the console in development */
      if (process.env.NODE_ENV !== "production") (window as unknown as { __knot: unknown }).__knot = { camera, controls, wake, THREE, set: (o: Partial<KnotLook>) => { live.current = { ...live.current, ...o }; apply(); wake(); } };
      ro.observe(el);
      fit();

      undo = () => {
        ro.disconnect();
        controls.dispose();
        knot.geometry.dispose(); glass.dispose(); floor.geometry.dispose(); floorMat.map?.dispose(); floorMat.dispose(); pool.dispose(); poolMat.dispose(); contact.geometry.dispose();
        scene.environment?.dispose(); pmrem.dispose(); renderer.dispose();
        renderer.domElement.remove();
      };
    });
    return () => { gone = true; undo(); };
  }, []);

  return <div ref={host} className="gknot" aria-label="Glass knot: drag to turn it, scroll or pinch to lean in" role="img" />;
}
