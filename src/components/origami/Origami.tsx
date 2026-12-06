"use client";

import { useDialKit } from "dialkit";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import BackLink from "@/components/shell/BackLink";
import { PaperMesh, side } from "./fold";
import { Folder } from "./folder";
import { sculpt, stages, type Sculpture } from "./sculpt";
import { arrange, backOf, grainTexture, leaf, paperFor, paperMaterial, papers, stem, vase } from "./paper";
import { recipeFor, recipes, type Recipe } from "./recipes";
import { crease, crinkle, rustle, setLevel, wake } from "./sound";
import styles from "./origami.module.css";

type Bloom = { model: string; paper: string };
type View = "fold" | "bouquet";

const SOUND_KEY = "origami:sound";
const BUNCH_KEY = "origami:bouquet:v2";
const MAX = 9;
const D = Math.PI / 180;

/* What the step bar says, from the moves the folder hands it. */
type Status = {
  step: number;
  of: number;
  n: string;
  say: string;
  at: number;
  moves: number;
  kind: "fold" | "turn" | "lift" | null;
  canUndo: boolean;
  done: boolean;
};

/**
 * Day 5 — digital origami.
 *
 * A square of paper facing you. Each step of a real diagram is on it as
 * a dashed line and an arrow; take hold of the flap and drag it over
 * the line, and the paper folds where your finger is — let go past
 * half way and it creases flat, short of it and it opens back up. The
 * last steps pull the folded paper up off the page, and the flat square
 * tips back and stands up as a flower. Put it in the vase; fold another.
 */
export default function Origami() {
  const d = useDialKit("Origami", {
    fold: {
      stiffness: [160, 20, 400, 1],
      damping: [18, 4, 40, 0.5],
      /* Past this share of the way, letting go finishes the fold. */
      commit: [0.5, 0.15, 0.85, 0.01],
      /* ms for a fold made with a tap. */
      tap: [800, 200, 2500, 10],
      /* Paper thickness, as the gap drawn between layers. */
      thickness: [0.0025, 0.0005, 0.01, 0.0001],
    },
    guide: {
      line: [0.75, 0, 1, 0.01],
      arrow: [0.6, 0, 1, 0.01],
      creases: [0.2, 0, 0.6, 0.01],
    },
    light: {
      key: [40, 0, 120, 1],
      fill: [0.7, 0, 2, 0.01],
      rim: [0.9, 0, 4, 0.01],
      softness: [5, 1, 20, 0.5],
      exposure: [1, 0.4, 2, 0.01],
      grain: [0.5, 0, 2, 0.01],
    },
    view: {
      /* Turns a minute, once a flower is folded. */
      turntable: [2.5, 0, 10, 0.1],
    },
    sound: {
      level: [0.8, 0, 1, 0.01],
    },
  });

  const [view, setView] = useState<View>("fold");
  const [recipeId, setRecipeId] = useState(recipes[0].id);
  const [paperId, setPaperId] = useState(papers[0].id);
  const [status, setStatus] = useState<Status | null>(null);
  const [bunch, setBunch] = useState<Bloom[]>([]);
  const [sound, setSound] = useState(true);
  const [noGl, setNoGl] = useState(false);
  const reduce = useReducedMotion();

  const recipe = recipeFor(recipeId);
  const paper = paperFor(paperId);

  const stage = useRef<HTMLDivElement>(null);
  const live = useRef({
    d,
    reduce: false,
    sound: true,
    view: "fold" as View,
    folder: null as Folder | null,
    /* The move in hand: 0 to 1, a velocity, and where it is headed. */
    p: 0,
    vel: 0,
    target: 0,
    auto: null as null | { from: number; at: number },
    unfolding: false,
    drag: null as null | {
      id: number;
      x: number;
      y: number;
      t: number;
      moved: boolean;
      s0: number;
      from: number;
    },
    yaw: 0,
    yawVel: 0,
    bunchYaw: 0,
    lastCrinkle: 0,
    /* Set by the scene. */
    hit: (() => null) as (x: number, y: number) => THREE.Vector3 | null,
    rebuild: (() => {}) as (b: Bloom[], fresh: boolean) => void,
    colour: (() => {}) as (hex: string) => void,
    report: () => {},
  });
  live.current.d = d;
  live.current.reduce = !!reduce;
  live.current.sound = sound;
  live.current.view = view;

  const report = () => {
    const f = live.current.folder;
    if (!f) return;
    const s = f.recipe.steps[Math.min(f.step, f.recipe.steps.length - 1)];
    setStatus({
      step: f.step,
      of: f.recipe.steps.length,
      n: s.n,
      say: s.say,
      at: f.move + 1,
      moves: s.moves.length,
      kind: f.current?.kind ?? null,
      canUndo: f.canUndo,
      done: f.done,
    });
  };
  live.current.report = report;

  const begin = (r: Recipe) => {
    const L = live.current;
    L.folder = new Folder(r);
    L.p = 0;
    L.vel = 0;
    L.target = 0;
    L.auto = null;
    L.unfolding = false;
    L.yaw = 0;
    L.yawVel = 0;
    report();
  };

  /* Read after mount: the server has no storage. */
  useEffect(() => {
    try {
      if (localStorage.getItem(SOUND_KEY) === "off") setSound(false);
      const saved = JSON.parse(localStorage.getItem(BUNCH_KEY) || "[]");
      if (Array.isArray(saved)) setBunch(saved.filter((b) => b && b.model && b.paper).slice(0, MAX));
    } catch {}
  }, []);
  useEffect(() => setLevel(sound ? d.sound.level : 0), [sound, d.sound.level]);

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    if (next) wake();
    try {
      localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {}
  };

  const saveBunch = (b: Bloom[]) => {
    setBunch(b);
    try {
      localStorage.setItem(BUNCH_KEY, JSON.stringify(b));
    } catch {}
  };

  /* -------------------------------------------------------------- scene */

  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      setNoGl(true);
      return;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);
    renderer.domElement.className = styles.canvas;

    const BG = new THREE.Color("#0b0a09");
    const scene = new THREE.Scene();
    scene.background = BG;
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);

    const hemi = new THREE.HemisphereLight("#fff6ea", "#1c1714", 0.7);
    const key = new THREE.SpotLight("#ffeedd", 40, 0, 0.6, 0.9, 2);
    key.position.set(-2.4, 3.2, 5.2);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.01;
    const rim = new THREE.DirectionalLight("#cdd8ff", 0.9);
    rim.position.set(3, 3, -2);
    scene.add(hemi, key, key.target, rim);

    /* A wall behind the paper, close enough to take its shadow, so a
       flap lifting off it reads as lifting. */
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({ color: "#1a1613", roughness: 1 }),
    );
    wall.position.z = -0.9;
    wall.receiveShadow = true;
    scene.add(wall);

    const grain = grainTexture();
    const material = paperMaterial(papers[0].hex, backOf(papers[0].hex), grain, 0.5);

    /* pivot tips the flower back once it is 3D; spin turns it on its
       own axis; flip is the turn-over. */
    const pivot = new THREE.Group();
    const spin = new THREE.Group();
    const flip = new THREE.Group();
    pivot.add(spin);
    spin.add(flip);
    scene.add(pivot);
    const sheet = new PaperMesh(material);
    flip.add(sheet.group);
    /* The petals that take over from the flat sheet at the end. */
    let bloom: Sculpture | null = null;
    let bloomFor: unknown = null;

    /* The dashed crease to fold on, and the arrow for which way. */
    const guideMat = new THREE.LineDashedMaterial({
      color: "#fffaf0",
      dashSize: 0.05,
      gapSize: 0.035,
      transparent: true,
      depthTest: false,
    });
    const guide = new THREE.Line(new THREE.BufferGeometry(), guideMat);
    guide.renderOrder = 5;
    const arrowMat = new THREE.LineBasicMaterial({ color: "#fffaf0", transparent: true, depthTest: false });
    const arrow = new THREE.Line(new THREE.BufferGeometry(), arrowMat);
    arrow.renderOrder = 5;
    const headGeo = new THREE.BufferGeometry();
    const head = new THREE.Line(headGeo, arrowMat);
    head.renderOrder = 5;
    flip.add(guide, arrow, head);
    let guideFor: unknown = null;

    /* The petals show colour on both faces: by the time the paper is
       pulled inside out, the white is folded away inside the layers. */
    const petalShade = (hex: string) => "#" + new THREE.Color(hex).lerp(new THREE.Color("#fff6ee"), 0.22).getHexString();
    const petalMat = paperMaterial(papers[0].hex, petalShade(papers[0].hex), grain, 0.5);
    live.current.colour = (hex: string) => {
      material.color.set(hex);
      (material.userData.backColor as THREE.Color).set(backOf(hex));
      petalMat.color.set(hex);
      (petalMat.userData.backColor as THREE.Color).set(petalShade(hex));
    };

    /* Pointer to paper: where a ray from the camera meets the sheet's
       plane, in the sheet's own coordinates. */
    const ray = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    live.current.hit = (x: number, y: number) => {
      const r = host.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
      const inv = flip.matrixWorld.clone().invert();
      const local = ray.ray.clone().applyMatrix4(inv);
      return local.intersectPlane(plane, new THREE.Vector3());
    };

    /* The bouquet. */
    const bunchRoot = new THREE.Group();
    scene.add(bunchRoot);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({ color: "#1a1613", roughness: 1 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    const pot = vase();
    bunchRoot.add(floor, pot);
    let parts: { dispose: () => void }[] = [];
    let entering: { group: THREE.Group; at: number } | null = null;
    const finishedCache = new Map<string, Folder>();
    live.current.rebuild = (list: Bloom[], fresh: boolean) => {
      parts.forEach((p) => p.dispose());
      parts = [];
      while (bunchRoot.children.length > 2) bunchRoot.remove(bunchRoot.children[2]);
      const spots = arrange(list.length);
      const mouth = new THREE.Vector3(0, 1.02, 0);
      list.forEach((b, i) => {
        const r = recipeFor(b.model);
        let folded = finishedCache.get(r.id);
        if (!folded) {
          folded = Folder.finished(r);
          finishedCache.set(r.id, folded);
        }
        const hex = paperFor(b.paper).hex;
        const mat = paperMaterial(hex, backOf(hex), grain, 0.5);
        const m = new PaperMesh(mat, "#000", 0.12);
        const fp = folded.paper;
        if (r.finale) {
          mat.dispose();
          const pm = paperMaterial(hex, "#" + new THREE.Color(hex).lerp(new THREE.Color("#fff6ee"), 0.22).getHexString(), grain, 0.5);
          parts.push({ dispose: () => pm.dispose() });
          const bl = sculpt(r.finale, pm);
          bl.pose(Array.from({ length: stages(r.finale) }, () => 1));
          m.group.add(bl.mesh);
          parts.push({ dispose: () => bl.dispose() });
        } else m.draw(fp, (vi) => fp.verts[vi].p, (f) => f.stack ?? 0, 0.0025);
        const s = spots[i];
        const holder = new THREE.Group();
        holder.position.set(s.x, s.y, s.z);
        const out = new THREE.Vector3(s.x, 0, s.z);
        if (out.lengthSq() > 0) {
          out.normalize();
          holder.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0).cross(out).normalize(), s.lean);
        }
        /* The flower's own axis is the paper's normal: stand it up. */
        const stand = new THREE.Group();
        /* A trumpet already stands along its own up. */
        if (r.finale?.kind === "trumpet") stand.rotation.set(0, s.spin, 0);
        else stand.rotation.set(-Math.PI / 2, 0, s.spin);
        stand.scale.setScalar(0.42);
        stand.add(m.group);
        holder.add(stand);
        bunchRoot.add(holder);
        const tip = new THREE.Vector3(s.x, s.y, s.z);
        const bend = tip.clone().lerp(mouth, 0.55).add(new THREE.Vector3(s.x * 0.15, 0, s.z * 0.15));
        const st = stem([tip, bend, mouth, new THREE.Vector3(s.x * 0.1, 0.35, s.z * 0.1)]);
        bunchRoot.add(st);
        parts.push(
          { dispose: () => (m.dispose(), mat.dispose()) },
          { dispose: () => (st.geometry.dispose(), (st.material as THREE.Material).dispose()) },
        );
        if (fresh && i === list.length - 1) entering = { group: holder, at: performance.now() };
      });
      if (list.length) {
        [0.4, 2.5, 4.4].forEach((a, i) => {
          const l = leaf(0.62 - i * 0.06, 0.13, grain);
          l.position.set(Math.cos(a) * 0.12, 1.0, Math.sin(a) * 0.12);
          l.rotation.set(0, -a + Math.PI / 2, 0);
          l.rotateX(-0.75);
          bunchRoot.add(l);
          parts.push({ dispose: () => (l.geometry.dispose(), (l.material as THREE.Material).dispose()) });
        });
      }
    };

    let W = 0;
    let H = 0;
    const size = () => {
      const r = host.getBoundingClientRect();
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(host);

    const cam = { pos: new THREE.Vector3(0, 0, 7), target: new THREE.Vector3() };
    const want = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
    let tilt = 0;
    /* How big the paper is now: it gets smaller as it is folded. */
    let extent = 1.2;
    let raf = 0;
    let prev = performance.now();

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const now = performance.now();
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const L = live.current;
      const F = L.folder;
      if (!F) return;
      const { fold, guide: gd, light, view: vw } = L.d;

      /* ---- the move in hand */
      if (L.auto) {
        const k = Math.max(0, Math.min(1, (now - L.auto.at) / (L.reduce ? 200 : fold.tap)));
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        const before = L.p;
        const goal = L.unfolding ? 0 : 1;
        L.p = L.auto.from + (goal - L.auto.from) * e;
        if (L.sound && F.current?.kind !== "turn" && Math.abs(L.p - L.lastCrinkle) > 0.08) {
          crinkle(Math.min(1, (Math.abs(L.p - before) / dt) * 0.6));
          L.lastCrinkle = L.p;
        }
        if (k >= 1) {
          L.auto = null;
          L.target = goal;
          L.vel = 0;
        }
      } else if (!L.drag) {
        const a = fold.stiffness * (L.target - L.p) - fold.damping * L.vel;
        L.vel += a * dt;
        L.p += L.vel * dt;
        if (L.target === 0 && L.p < 0) {
          L.p = 0;
          L.vel = 0;
        }
      }
      const m = F.current;
      if (m && !L.drag && !L.auto) {
        const landed = L.target === 1 && L.p > 0.985 && Math.abs(L.vel) < 1.5;
        if (landed && m.kind === "fold" && m.unfold && !L.unfolding) {
          /* A crease: pressed flat, then opened again. */
          if (L.sound) crease();
          L.unfolding = true;
          L.auto = { from: L.p, at: now + 150 };
        } else if (landed && !(m.kind === "fold" && m.unfold)) {
          F.commit();
          L.p = 0;
          L.vel = 0;
          L.target = 0;
          if (L.sound) {
            if (m.kind === "lift") crinkle(0.8);
            else crease();
          }
          L.report();
        }
      }
      if (L.unfolding && !L.auto && L.p <= 0.001) {
        L.unfolding = false;
        F.commit();
        L.p = 0;
        L.target = 0;
        L.report();
      }

      /* ---- the paper */
      const cur = F.current;
      const p = cur?.kind === "turn" ? 0 : Math.max(-0.02, Math.min(1.02, L.p));
      flip.rotation.y = cur?.kind === "turn" ? Math.max(0, Math.min(1, L.p)) * Math.PI : 0;
      const blooming = F.blooming && !!F.recipe.finale;
      if (blooming && bloomFor !== F) {
        bloom?.mesh.removeFromParent();
        bloom?.dispose();
        bloom = sculpt(F.recipe.finale!, petalMat);
        flip.add(bloom.mesh);
        bloomFor = F;
      }
      if (bloom) bloom.mesh.visible = blooming;
      sheet.group.visible = !blooming;
      if (blooming && bloom) {
        const ringNow = cur?.kind === "lift" ? cur.ring : -1;
        bloom.pose(
          Array.from({ length: stages(F.recipe.finale!) }, (_, i) =>
            i === ringNow ? Math.max(0, L.p) : (F.open[i] ?? 0),
          ),
        );
      }
      if (!blooming) sheet.draw(
        F.paper,
        (i) => F.at(i, p),
        (f, fi) => F.layerAt(f, fi, p),
        fold.thickness,
      );
      (sheet.edges.material as THREE.LineBasicMaterial).opacity = gd.creases;
      material.bumpScale = light.grain;

      /* ---- the guide, for a fold */
      const pr = F.prep;
      if (pr && pr !== guideFor) {
        guideFor = pr;
        if (pr.guide) {
          guide.geometry.dispose();
          guide.geometry = new THREE.BufferGeometry().setFromPoints(pr.guide);
          guide.computeLineDistances();
        }
        if (pr.arrow) {
          const [a, b] = pr.arrow;
          const mid = a.clone().lerp(b, 0.5);
          mid.z += a.distanceTo(b) * 0.45;
          const curve = new THREE.QuadraticBezierCurve3(a, mid, b.clone().lerp(a, 0.12));
          const pts = curve.getPoints(32);
          arrow.geometry.dispose();
          arrow.geometry = new THREE.BufferGeometry().setFromPoints(pts);
          const end = pts[pts.length - 1];
          const dir = end.clone().sub(pts[pts.length - 4]).normalize();
          const sideV = new THREE.Vector3(-dir.y, dir.x, 0).normalize().multiplyScalar(0.06);
          const back = end.clone().addScaledVector(dir, -0.1);
          headGeo.setFromPoints([back.clone().add(sideV), end, back.clone().sub(sideV)]);
        }
      }
      const top = Math.max(0, ...F.paper.facets.map((f) => f.stack ?? 0)) * fold.thickness + 0.01;
      guide.position.z = arrow.position.z = head.position.z = top;
      const showGuide = L.view === "fold" && cur?.kind === "fold" && !L.unfolding;
      const fade = 1 - Math.min(1, Math.max(0, L.p) * 2.5);
      const pulse = 0.75 + 0.25 * Math.sin(now / 380);
      guideMat.opacity = showGuide && pr?.guide ? gd.line * Math.max(fade, 0.25) : 0;
      arrowMat.opacity = showGuide && pr?.arrow ? gd.arrow * fade * pulse : 0;
      guide.visible = guideMat.opacity > 0.01;
      arrow.visible = head.visible = arrowMat.opacity > 0.01;

      /* ---- standing up: the first pull tips it back, and it stays */
      const lifting = cur?.kind === "lift";
      const wantTilt = F.open.some((o) => o > 0) || F.done ? 1 : lifting ? Math.min(1, Math.max(0, L.p) * 1.5) : 0;
      tilt += (wantTilt - tilt) * (1 - Math.exp(-dt * 4));
      pivot.rotation.x = -F.recipe.tilt * D * tilt;
      pivot.position.y = 0;

      if (F.done && L.view === "fold" && !L.drag) {
        L.yawVel += ((L.reduce ? 0 : vw.turntable * 0.105) - L.yawVel) * Math.min(1, dt * 1.5);
      } else if (!L.drag) L.yawVel *= Math.pow(0.05, dt);
      if (L.view === "fold") {
        if (F.done) L.yaw += L.yawVel * dt;
        else L.yaw *= Math.pow(0.02, dt);
        /* A flower that stands up turns about its stem; one that faces
           you, about the middle of its face. */
        const upright = F.recipe.finale?.kind === "trumpet";
        spin.rotation.z = upright ? 0 : L.yaw;
        spin.rotation.y = upright ? L.yaw : 0;
      } else {
        if (!L.drag) L.yawVel += ((L.reduce ? 0 : vw.turntable * 0.06) - L.yawVel) * Math.min(1, dt * 1.2);
        L.bunchYaw += L.yawVel * dt;
        bunchRoot.rotation.y = L.bunchYaw;
      }

      if (entering) {
        const k = Math.min(1, (now - entering.at) / 900);
        entering.group.scale.setScalar(0.2 + 0.8 * (1 - Math.pow(1 - k, 3)));
        if (k >= 1) entering = null;
      }

      pivot.visible = L.view === "fold";
      wall.visible = L.view === "fold";
      bunchRoot.visible = L.view === "bouquet";
      pot.visible = bunchRoot.children.length > 2;

      key.intensity = light.key;
      key.shadow.radius = light.softness;
      hemi.intensity = light.fill;
      rim.intensity = light.rim;
      renderer.toneMappingExposure = light.exposure;

      /* ---- camera: the square fills the middle, above the controls */
      const vfov = (camera.fov * D) / 2;
      const hfov = Math.atan(Math.tan(vfov) * (W / H));
      if (L.view === "fold") {
        let r = 0.3;
        for (const v of F.paper.verts) r = Math.max(r, Math.hypot(v.p.x, v.p.y), Math.abs(v.p.z));
        /* Once it opens, the flower is bigger than the folded paper. */
        const fin = F.recipe.finale;
        if (fin && F.blooming) r = Math.max(r, fin.kind === "fan" ? fin.length * 1.05 : fin.kind === "trumpet" ? fin.length * 0.75 : 0);
        extent += (r * 1.08 - extent) * (1 - Math.exp(-dt * 2.5));
        const half = extent;
        const dist = Math.max(half / Math.tan(hfov), (half * 1.5) / Math.tan(vfov));
        /* Aimed below the paper so it sits above the step bar. */
        const lift = half * 0.36;
        want.target.set(0, -lift, 0);
        want.pos.set(0, -lift + tilt * dist * 0.18, dist);
        key.target.position.set(0, 0, 0);
      } else {
        const dist = Math.max(1.4 / Math.tan(hfov), 1.9 / Math.tan(vfov)) + 0.8;
        want.target.set(0, 1.15, 0);
        want.pos.set(0, 1.15 + Math.sin(16 * D) * dist, Math.cos(16 * D) * dist);
        key.target.position.set(0, 1, 0);
      }
      const ease = 1 - Math.exp(-dt * 3.5);
      cam.pos.lerp(want.pos, ease);
      cam.target.lerp(want.target, ease);
      camera.position.copy(cam.pos);
      camera.lookAt(cam.target);
      if (L.view === "bouquet") key.position.set(-2.6, 5, 3);
      else key.position.set(-2.4, 3.2, 5.2);

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      sheet.dispose();
      parts.forEach((p) => p.dispose());
      material.dispose();
      grain.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    begin(recipe);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipeId]);
  useEffect(() => {
    live.current.colour(paper.hex);
  }, [paper.hex]);
  useEffect(() => {
    live.current.rebuild(bunch, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ------------------------------------------------------------- input */

  const auto = () => {
    const L = live.current;
    const F = L.folder;
    if (L.view !== "fold" || !F || F.done || L.unfolding) return;
    if (L.sound) wake();
    L.auto = { from: Math.max(0, L.p), at: performance.now() };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const L = live.current;
    const F = L.folder;
    if (L.sound) wake();
    if (L.unfolding) return;
    L.auto = null;
    let s0 = 0;
    const m = F?.current;
    if (m?.kind === "fold" && F?.prep) {
      const q = L.hit(e.clientX, e.clientY);
      if (q) s0 = side(m.line, q.x, q.y);
    }
    L.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, s0, from: L.p };
    L.yawVel = 0;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const L = live.current;
    const g = L.drag;
    const F = L.folder;
    if (!g || g.id !== e.pointerId || !F) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (Math.hypot(dx, dy) > 6) g.moved = true;
    if (!g.moved) return;
    const m = F.current;
    const H = stage.current?.clientHeight ?? 800;
    const W = stage.current?.clientWidth ?? 800;
    const before = L.p;
    if (L.view === "fold" && m?.kind === "fold" && F.prep) {
      /* The point you took hold of follows your finger across the
         crease: at its own distance from the line it is flat, over the
         line it stands straight up, past it it lies over. */
      const q = L.hit(e.clientX, e.clientY);
      if (q) {
        const sNow = side(m.line, q.x, q.y);
        /* Held off the flap: count the drag as if it had been on it. */
        const held = g.s0 > 0.04;
        const d0 = held ? g.s0 : F.prep.reach;
        const s = held ? sNow : d0 + (sNow - g.s0);
        const ratio = Math.max(-1, Math.min(1, s / d0));
        L.p = Math.acos(ratio) / Math.PI;
      }
    } else if (L.view === "fold" && m?.kind === "turn") {
      L.p = Math.max(0, Math.min(1, g.from + Math.abs(dx) / (W * 0.4)));
    } else if (L.view === "fold" && m?.kind === "lift") {
      L.p = Math.max(0, Math.min(1.02, g.from - dy / (H * 0.35)));
    } else {
      /* Turning the flower, or the vase. */
      const turn = (e.movementX || 0) * 0.008;
      if (L.view === "fold") L.yaw += turn;
      else L.bunchYaw += turn;
      L.yawVel = turn / 0.016;
      return;
    }
    L.vel = 0;
    if (L.sound && m?.kind !== "turn" && Math.abs(L.p - L.lastCrinkle) > 0.06) {
      crinkle(Math.min(1, Math.abs(L.p - before) * 14));
      L.lastCrinkle = L.p;
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const L = live.current;
    const g = L.drag;
    if (!g || g.id !== e.pointerId) return;
    L.drag = null;
    const F = L.folder;
    if (L.view !== "fold" || !F || F.done) return;
    if (!g.moved && performance.now() - g.t < 350) {
      auto();
      return;
    }
    L.target = L.p > L.d.fold.commit ? 1 : 0;
  };

  const undo = () => {
    const L = live.current;
    if (!L.folder || L.unfolding) return;
    L.auto = null;
    L.p = 0;
    L.target = 0;
    L.vel = 0;
    if (L.folder.undo()) {
      if (L.sound) {
        wake();
        crinkle(0.5);
      }
      report();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") {
      e.preventDefault();
      auto();
    } else if ((e.key === "z" && (e.metaKey || e.ctrlKey)) || e.key === "Backspace" || e.key === "ArrowLeft") {
      e.preventDefault();
      undo();
    }
  };

  const startOver = () => {
    if (live.current.sound) wake();
    begin(recipe);
  };

  const addToBouquet = () => {
    if (live.current.sound) {
      wake();
      rustle();
    }
    const next = [...bunch, { model: recipeId, paper: paperId }].slice(-MAX);
    saveBunch(next);
    live.current.rebuild(next, true);
    live.current.yawVel = 0;
    setView("bouquet");
  };

  const foldAnother = () => {
    setView("fold");
    begin(recipe);
    const i = papers.findIndex((p) => p.id === paperId);
    setPaperId(papers[(i + 1) % papers.length].id);
  };

  const clearBouquet = () => {
    saveBunch([]);
    live.current.rebuild([], false);
    foldAnother();
  };

  const count = bunch.length;
  const st = status;
  const fresh = !!st && st.step === 0 && st.at === 1 && !st.canUndo;
  const hint =
    st?.kind === "fold"
      ? "Drag the flap over the dashed line, or tap"
      : st?.kind === "turn"
        ? "Drag sideways to turn it over, or tap"
        : st?.kind === "lift"
          ? "Drag up to pull, or tap"
          : "";

  return (
    <div className={styles.page}>
      <div
        ref={stage}
        className={styles.stage}
        role="application"
        tabIndex={0}
        aria-label={
          view === "bouquet"
            ? `A vase with ${count} paper flower${count === 1 ? "" : "s"}. Drag to turn it.`
            : st?.done
              ? `A folded paper ${recipe.name.toLowerCase()}. Drag to turn it.`
              : st
                ? `Step ${st.n} of ${st.of}: ${st.say}. Drag, tap, or press Space to fold; Left arrow to undo.`
                : "A sheet of paper"
        }
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        onContextMenu={(e) => e.preventDefault()}
      >
        {noGl && <p className={styles.noGl}>This needs WebGL, which this browser has turned off.</p>}
      </div>

      <header className={styles.head}>
        <BackLink href="/31/5" />
      </header>

      <button type="button" className={`${styles.sound} bit`} aria-pressed={sound} onClick={toggleSound}>
        <svg viewBox="0 0 20 16" aria-hidden="true">
          <path d="M2 5.5h3.2L9.5 2v12L5.2 10.5H2z" fill="currentColor" />
          {sound ? (
            <>
              <path d="M12.5 5.2a4 4 0 0 1 0 5.6" />
              <path d="M15 3a7 7 0 0 1 0 10" />
            </>
          ) : (
            <path d="M12.5 5.5l5 5m0-5l-5 5" />
          )}
        </svg>
        <span>{sound ? "Sound on" : "Sound off"}</span>
      </button>

      <div className={styles.foot}>
        {view === "fold" && st && !st.done && (
          <p className={styles.say} aria-live="polite">
            <span className={`${styles.count} bit`}>
              Step {st.n} of {st.of}
              {st.moves > 1 ? ` · ${st.at} of ${st.moves}` : ""}
            </span>
            <span key={`${recipeId}${st.step}`} className={styles.line}>
              {st.say}
            </span>
          </p>
        )}
        {view === "fold" && st?.done && (
          <p className={styles.say} aria-live="polite">
            <span className={styles.line}>A {recipe.name.toLowerCase()}, folded.</span>
          </p>
        )}
        {view === "bouquet" && (
          <p className={styles.say} aria-live="polite">
            <span className={`${styles.count} bit`}>Your bouquet</span>
            <span className={styles.line}>
              {count} flower{count === 1 ? "" : "s"}
            </span>
          </p>
        )}

        {view === "fold" && fresh && (
          <div className={styles.pick}>
            <div className={styles.chips} role="radiogroup" aria-label="Flower">
              {recipes.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={r.id === recipeId}
                  className={`${styles.chip} bit`}
                  onClick={() => setRecipeId(r.id)}
                >
                  {r.name}
                </button>
              ))}
            </div>
            <div className={styles.swatches} role="radiogroup" aria-label="Paper">
              {papers.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={p.id === paperId}
                  aria-label={p.name}
                  title={p.name}
                  className={styles.swatch}
                  style={{ "--paper": p.hex } as React.CSSProperties}
                  onClick={() => setPaperId(p.id)}
                />
              ))}
            </div>
          </div>
        )}

        {view === "fold" && st && !st.done && (
          <p className={`${styles.hint} bit`} data-calm={!fresh ? "" : undefined}>
            {hint}
          </p>
        )}

        {view === "fold" && st && !st.done && st.canUndo && (
          <div className={styles.actions}>
            <button type="button" className={`${styles.link} bit`} onClick={undo}>
              Undo
            </button>
            <button type="button" className={`${styles.link} bit`} onClick={startOver}>
              Start again
            </button>
            {count > 0 && (
              <button type="button" className={`${styles.link} bit`} onClick={() => setView("bouquet")}>
                See the vase ({count})
              </button>
            )}
          </div>
        )}

        {view === "fold" && st?.done && (
          <div className={styles.actions}>
            <button type="button" className={`${styles.button} ${styles.primary} bit`} onClick={addToBouquet}>
              Put it in the vase
            </button>
            <button type="button" className={`${styles.button} bit`} onClick={startOver}>
              Unfold
            </button>
          </div>
        )}

        {view === "bouquet" && (
          <div className={styles.actions}>
            <button
              type="button"
              className={`${styles.button} ${styles.primary} bit`}
              onClick={foldAnother}
              disabled={count >= MAX}
            >
              {count >= MAX ? "The vase is full" : "Fold another"}
            </button>
            <button type="button" className={`${styles.button} bit`} onClick={clearBouquet}>
              Empty the vase
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
