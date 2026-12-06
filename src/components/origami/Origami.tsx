"use client";

import { useDialKit } from "dialkit";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import BackLink from "@/components/shell/BackLink";
import { modelFor, models, paperFor, papers, type Model } from "./models";
import {
  arrange,
  backOf,
  finished,
  grainTexture,
  leaf,
  PaperFlower,
  stem,
  vase,
  type Pose,
} from "./paper";
import { crease, crinkle, rustle, setLevel, wake } from "./sound";
import styles from "./origami.module.css";

type Bloom = { model: string; paper: string };
type View = "fold" | "bouquet";

const SOUND_KEY = "origami:sound";
const BUNCH_KEY = "origami:bouquet";
const MAX = 9;
const D = Math.PI / 180;

/**
 * Day 5 — digital origami.
 *
 * A sheet of paper on a table. Drag up and it folds, one step at a time,
 * along the dashed line it shows you: a crease down every point, the
 * points lifted, the tips curled, until it stands up as a flower. Fold a
 * lily, a tulip, a lotus or a bellflower in whatever paper you like, put
 * each one in the vase, and the bouquet is what you made.
 */
export default function Origami() {
  const d = useDialKit("Origami", {
    fold: {
      /* How hard a released fold springs to where it is going. */
      stiffness: [140, 20, 400, 1],
      damping: [17, 4, 40, 0.5],
      /* How far up a drag goes for a whole fold, as a share of the height. */
      drag: [0.3, 0.1, 0.8, 0.01],
      /* Past this, letting go finishes the fold rather than undoing it. */
      commit: [0.42, 0.1, 0.9, 0.01],
      /* ms for a fold made by a tap. */
      tap: [900, 200, 2500, 10],
    },
    paper: {
      /* Scales on each kind of fold, against the model's own. */
      creaseDepth: [1, 0, 1.6, 0.01],
      liftHeight: [1, 0.5, 1.3, 0.01],
      curlAmount: [1, 0, 1.6, 0.01],
      grain: [0.6, 0, 2, 0.01],
    },
    light: {
      key: [46, 0, 120, 1],
      fill: [0.55, 0, 2, 0.01],
      rim: [1.2, 0, 4, 0.01],
      softness: [6, 1, 20, 0.5],
      exposure: [1, 0.4, 2, 0.01],
    },
    view: {
      /* Degrees above the table the camera looks down from. */
      height: [46, 10, 85, 1],
      /* Turns a minute, once a flower is folded. */
      turntable: [2.2, 0, 10, 0.1],
    },
    sound: {
      level: [0.8, 0, 1, 0.01],
    },
  });

  const [view, setView] = useState<View>("fold");
  const [modelId, setModelId] = useState(models[0].id);
  const [paperId, setPaperId] = useState(papers[0].id);
  const [step, setStep] = useState(0);
  const [started, setStarted] = useState(false);
  const [bunch, setBunch] = useState<Bloom[]>([]);
  const [sound, setSound] = useState(true);
  const [noGl, setNoGl] = useState(false);
  const reduce = useReducedMotion();

  const model = modelFor(modelId);
  const paper = paperFor(paperId);
  const done = step >= model.steps.length;

  const stage = useRef<HTMLDivElement>(null);
  /* Everything the frame loop and the handlers share. */
  const live = useRef({
    d,
    reduce: false,
    sound: true,
    view: "fold" as View,
    model: model as Model,
    step: 0,
    /* The fold in hand, 0 to 1, with a velocity, and where it is going. */
    prog: 0,
    vel: 0,
    target: 0,
    auto: null as null | { from: number; at: number },
    drag: null as null | { y: number; x: number; from: number; t: number; id: number; moved: boolean },
    unfold: 1,
    unfolding: false,
    yaw: 0,
    yawVel: 0,
    bunchYaw: 0,
    lastCrinkle: 0,
    onStep: (() => {}) as (n: number) => void,
    rebuild: (() => {}) as (b: Bloom[], fresh: boolean) => void,
    setPaper: (() => {}) as (front: string) => void,
    reset: () => {},
  });
  live.current.d = d;
  live.current.reduce = !!reduce;
  live.current.sound = sound;
  live.current.view = view;
  live.current.model = model;
  live.current.onStep = (n: number) => {
    setStep(n);
    if (n > 0) setStarted(true);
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

    const BG = new THREE.Color("#0a0908");
    const scene = new THREE.Scene();
    scene.background = BG;
    scene.fog = new THREE.Fog(BG, 7, 16);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

    const hemi = new THREE.HemisphereLight("#fff4e6", "#1a1512", 0.55);
    scene.add(hemi);
    const key = new THREE.SpotLight("#ffe9cf", 46, 0, 0.55, 0.85, 2);
    key.position.set(-2.2, 5.2, 2.4);
    key.target.position.set(0, 0.6, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0015;
    key.shadow.normalBias = 0.045;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 14;
    scene.add(key, key.target);
    const rim = new THREE.DirectionalLight("#c9d6ff", 1.2);
    rim.position.set(2.5, 2.2, -3.5);
    scene.add(rim);

    const table = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: "#1b1715", roughness: 0.96 }),
    );
    table.rotation.x = -Math.PI / 2;
    /* A hair under the paper, so the two never fight over a pixel. */
    table.position.y = -0.012;
    table.receiveShadow = true;
    scene.add(table);

    const grain = grainTexture();

    /* The sheet being folded. */
    const foldRoot = new THREE.Group();
    scene.add(foldRoot);
    let flower: PaperFlower | null = null;
    let flowerModel: Model | null = null;
    const ensureFlower = (m: Model, front: string) => {
      if (flower && flowerModel === m) return;
      if (flower) {
        foldRoot.remove(flower.group);
        flower.dispose();
      }
      flower = new PaperFlower(m, front, backOf(front), grain);
      flowerModel = m;
      flower.showHint(m.steps[0].moves);
      foldRoot.add(flower.group);
    };
    live.current.setPaper = (front: string) => flower?.setColour(front, backOf(front));

    /* The bouquet. */
    const bunchRoot = new THREE.Group();
    scene.add(bunchRoot);
    const pot = vase();
    bunchRoot.add(pot);
    let bunchParts: { dispose: () => void }[] = [];
    let entering: { group: THREE.Group; at: number } | null = null;
    live.current.rebuild = (list: Bloom[], fresh: boolean) => {
      bunchParts.forEach((p) => p.dispose());
      bunchParts = [];
      while (bunchRoot.children.length > 1) bunchRoot.remove(bunchRoot.children[1]);
      const spots = arrange(list.length);
      const mouth = new THREE.Vector3(0, 1.02, 0);
      list.forEach((b, i) => {
        const m = modelFor(b.model);
        const hex = paperFor(b.paper).hex;
        const f = new PaperFlower(m, hex, backOf(hex), grain);
        f.showHint(null);
        f.pose(finished(m));
        const s = spots[i];
        const holder = new THREE.Group();
        holder.position.set(s.x, s.y, s.z);
        /* Lean out from the middle, and turn on its own stem. */
        const out = new THREE.Vector3(s.x, 0, s.z).normalize();
        const axis = new THREE.Vector3(0, 1, 0).cross(out).normalize();
        if (axis.lengthSq() > 0) holder.quaternion.setFromAxisAngle(axis, s.lean);
        f.group.rotation.y = s.spin;
        f.group.scale.setScalar(0.62);
        holder.add(f.group);
        bunchRoot.add(holder);
        const tip = new THREE.Vector3(s.x, s.y, s.z);
        const bend = tip.clone().lerp(mouth, 0.55).add(new THREE.Vector3(s.x * 0.15, 0, s.z * 0.15));
        const st = stem([tip, bend, mouth, new THREE.Vector3(s.x * 0.1, 0.35, s.z * 0.1)]);
        bunchRoot.add(st);
        bunchParts.push(f, { dispose: () => { st.geometry.dispose(); (st.material as THREE.Material).dispose(); } });
        if (fresh && i === list.length - 1) entering = { group: holder, at: performance.now() };
      });
      /* Three leaves at the mouth of the vase, once there is a bunch. */
      if (list.length) {
        [0.4, 2.5, 4.4].forEach((a, i) => {
          const l = leaf(0.62 - i * 0.06, 0.13, grain);
          l.position.set(Math.cos(a) * 0.12, 1.0, Math.sin(a) * 0.12);
          l.rotation.set(0, -a + Math.PI / 2, 0);
          l.rotateX(-0.75);
          bunchRoot.add(l);
          bunchParts.push({ dispose: () => { l.geometry.dispose(); (l.material as THREE.Material).dispose(); } });
        });
      }
    };

    live.current.reset = () => {
      const L = live.current;
      L.step = 0;
      L.prog = 0;
      L.vel = 0;
      L.target = 0;
      L.auto = null;
      L.unfold = 1;
      L.unfolding = false;
      L.yaw = 0;
      L.yawVel = 0;
      foldRoot.rotation.y = 0;
      flower?.showHint(L.model.steps[0].moves);
      L.onStep(0);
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

    /* The camera eases between the table and the vase. */
    const cam = { target: new THREE.Vector3(0, 0.3, 0), dist: 5, elev: 46 * D };
    const want = { target: new THREE.Vector3(), dist: 5, elev: 46 * D };

    let raf = 0;
    let prev = performance.now();
    const pose: Pose = [];

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const now = performance.now();
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const L = live.current;
      const { fold, paper: pp, light, view: vw } = L.d;
      const m = L.model;
      ensureFlower(m, flower ? `#${flower.material.color.getHexString()}` : papers[0].hex);
      const f = flower!;

      /* ---- the fold in hand */
      if (L.auto) {
        const k = Math.min(1, (now - L.auto.at) / (L.reduce ? 250 : fold.tap));
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        const before = L.prog;
        L.prog = L.auto.from + (1 - L.auto.from) * e;
        if (L.sound && Math.abs(L.prog - L.lastCrinkle) > 0.07) {
          crinkle(Math.abs(L.prog - before) / dt / 2);
          L.lastCrinkle = L.prog;
        }
        if (k >= 1) {
          L.auto = null;
          L.target = 1;
          L.vel = 0;
        }
      } else if (!L.drag) {
        const a = fold.stiffness * (L.target - L.prog) - fold.damping * L.vel;
        L.vel += a * dt;
        L.prog += L.vel * dt;
        if (L.target === 0 && L.prog < 0) {
          L.prog = 0;
          L.vel = 0;
        }
      }
      if (L.step < m.steps.length && !L.drag && !L.auto && L.target === 1 && L.prog > 0.985 && Math.abs(L.vel) < 1.2) {
        L.step += 1;
        L.prog = 0;
        L.vel = 0;
        L.target = 0;
        if (L.sound) crease();
        f.showHint(L.step < m.steps.length ? m.steps[L.step].moves : null);
        L.onStep(L.step);
      }

      if (L.unfolding) {
        L.unfold = Math.max(0, L.unfold - dt / (L.reduce ? 0.2 : 0.7));
        if (L.unfold === 0) L.reset();
      }

      /* ---- pose: each fold as far as its step has gone */
      const scaleOf = { lift: pp.liftHeight, crease: pp.creaseDepth, curl: pp.curlAmount };
      m.sheets.forEach((s, si) => {
        pose[si] = { lift: 0, crease: 0, curl: 0 };
        m.steps.forEach((st, k) => {
          const amt = k < L.step ? 1 : k === L.step ? Math.max(-0.05, Math.min(1.08, L.prog)) : 0;
          for (const [sheet, move] of st.moves) {
            if (sheet !== si) continue;
            pose[si][move] = s[move] * D * amt * scaleOf[move] * L.unfold;
          }
        });
      });
      f.pose(pose);
      const hm = f.hint.material as THREE.LineBasicMaterial;
      const hintOn = L.view === "fold" && L.step < m.steps.length && !L.unfolding;
      hm.opacity += ((hintOn ? 0.55 + 0.25 * Math.sin(now / 420) : 0) * (1 - Math.min(1, L.prog * 3)) - hm.opacity) * Math.min(1, dt * 10);

      /* ---- turning */
      const isDone = L.step >= m.steps.length;
      if (L.view === "fold") {
        if (isDone && !L.drag) L.yawVel += ((L.reduce ? 0 : vw.turntable * 0.105) - L.yawVel) * Math.min(1, dt * 1.5);
        else if (!L.drag) L.yawVel *= Math.pow(0.05, dt);
        L.yaw += L.yawVel * dt;
        foldRoot.rotation.y = L.yaw;
      } else {
        if (!L.drag) L.yawVel += ((L.reduce ? 0 : vw.turntable * 0.06) - L.yawVel) * Math.min(1, dt * 1.2);
        L.bunchYaw += L.yawVel * dt;
        bunchRoot.rotation.y = L.bunchYaw;
      }

      if (entering) {
        const k = Math.min(1, (now - entering.at) / 900);
        const e = 1 - Math.pow(1 - k, 3);
        entering.group.scale.setScalar(0.2 + 0.8 * e);
        entering.group.position.y += 0;
        if (k >= 1) entering = null;
      }

      foldRoot.visible = L.view === "fold";
      bunchRoot.visible = L.view === "bouquet";
      const enough = bunchRoot.children.length > 1;
      pot.visible = enough;

      /* ---- light */
      key.intensity = light.key;
      key.shadow.radius = light.softness;
      hemi.intensity = light.fill;
      rim.intensity = light.rim;
      renderer.toneMappingExposure = light.exposure;
      f.material.bumpScale = pp.grain;

      /* ---- camera: fit what is on the table to the window */
      const aspect = W / H;
      const vfov = (camera.fov * D) / 2;
      const hfov = Math.atan(Math.tan(vfov) * aspect);
      if (L.view === "fold") {
        /* Aimed below the paper, so it sits above the controls. */
        want.target.set(0, isDone ? 0.15 : -0.2, isDone ? 0 : 0.25);
        const half = isDone ? 1.15 : 1.45;
        want.dist = Math.max(half / Math.tan(hfov), (half * 1.35) / Math.tan(vfov)) + 0.9;
        want.elev = (isDone ? Math.max(18, vw.height - 18) : vw.height) * D;
      } else {
        want.target.set(0, 1.15, 0);
        want.dist = Math.max(1.4 / Math.tan(hfov), 1.9 / Math.tan(vfov)) + 0.8;
        want.elev = 16 * D;
      }
      const ease = 1 - Math.exp(-dt * 3.2);
      cam.target.lerp(want.target, ease);
      cam.dist += (want.dist - cam.dist) * ease;
      cam.elev += (want.elev - cam.elev) * ease;
      camera.position.set(
        cam.target.x,
        cam.target.y + Math.sin(cam.elev) * cam.dist,
        cam.target.z + Math.cos(cam.elev) * cam.dist,
      );
      camera.lookAt(cam.target);

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      flower?.dispose();
      bunchParts.forEach((p) => p.dispose());
      grain.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  /* A new model or paper is a new sheet. */
  useEffect(() => {
    live.current.setPaper(paper.hex);
  }, [paper.hex]);
  useEffect(() => {
    live.current.reset();
    setStarted(false);
    /* The flower is rebuilt on the next frame; give it its colour then. */
    const id = requestAnimationFrame(() => live.current.setPaper(paperFor(paperId).hex));
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelId]);
  useEffect(() => {
    live.current.rebuild(bunch, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ------------------------------------------------------------- input */

  const foldOnce = () => {
    const L = live.current;
    if (L.view !== "fold" || L.step >= L.model.steps.length || L.unfolding) return;
    if (L.sound) wake();
    L.auto = { from: Math.max(0, L.prog), at: performance.now() };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const L = live.current;
    if (L.sound) wake();
    L.auto = null;
    L.drag = { x: e.clientX, y: e.clientY, from: L.prog, t: performance.now(), id: e.pointerId, moved: false };
    L.yawVel = 0;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const L = live.current;
    const g = L.drag;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (Math.hypot(dx, dy) > 6) g.moved = true;
    const folding = L.view === "fold" && L.step < L.model.steps.length;
    if (folding) {
      const h = (stage.current?.clientHeight ?? 800) * L.d.fold.drag;
      const before = L.prog;
      L.prog = Math.max(-0.05, Math.min(1.06, g.from - dy / h));
      L.vel = 0;
      if (L.sound && Math.abs(L.prog - L.lastCrinkle) > 0.06) {
        crinkle(Math.min(1, Math.abs(L.prog - before) * 12));
        L.lastCrinkle = L.prog;
      }
    } else {
      /* Turning the flower, or the vase. */
      const turn = (e.movementX || 0) * 0.008;
      if (L.view === "fold") L.yaw += turn;
      else L.bunchYaw += turn;
      L.yawVel = turn / 0.016;
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const L = live.current;
    const g = L.drag;
    if (!g || g.id !== e.pointerId) return;
    L.drag = null;
    const folding = L.view === "fold" && L.step < L.model.steps.length;
    if (!folding) return;
    if (!g.moved && performance.now() - g.t < 350) {
      foldOnce();
      return;
    }
    L.target = L.prog > L.d.fold.commit ? 1 : 0;
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === " " || e.key === "Enter" || e.key === "ArrowUp") {
      e.preventDefault();
      foldOnce();
    }
  };

  const unfold = () => {
    if (live.current.sound) wake();
    live.current.unfolding = true;
    setStarted(false);
  };

  const addToBouquet = () => {
    if (live.current.sound) {
      wake();
      rustle();
    }
    const next = [...bunch, { model: modelId, paper: paperId }].slice(-MAX);
    saveBunch(next);
    live.current.rebuild(next, true);
    live.current.yawVel = 0;
    setView("bouquet");
  };

  const foldAnother = () => {
    setView("fold");
    live.current.reset();
    setStarted(false);
    /* A different paper next time, so a bunch comes out mixed. */
    const i = papers.findIndex((p) => p.id === paperId);
    setPaperId(papers[(i + 1) % papers.length].id);
  };

  const clearBouquet = () => {
    saveBunch([]);
    live.current.rebuild([], false);
    foldAnother();
  };

  const count = bunch.length;
  const picking = view === "fold" && step === 0 && !started;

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
            : done
              ? `A folded paper ${model.name.toLowerCase()}. Drag to turn it.`
              : `A sheet of paper. Step ${step + 1} of ${model.steps.length}: ${model.steps[step].say}. Drag up, tap, or press Space to fold.`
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
        {view === "fold" && !done && (
          <p className={styles.say} aria-live="polite">
            <span className={`${styles.count} bit`}>
              {step + 1} / {model.steps.length}
            </span>
            <span key={`${modelId}${step}`} className={styles.line}>
              {model.steps[step].say}
            </span>
          </p>
        )}
        {view === "fold" && done && (
          <p className={styles.say} aria-live="polite">
            <span className={styles.line}>A {model.name.toLowerCase()}, folded.</span>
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

        {picking && (
          <div className={styles.pick}>
            <div className={styles.chips} role="radiogroup" aria-label="Flower">
              {models.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={m.id === modelId}
                  className={`${styles.chip} bit`}
                  onClick={() => setModelId(m.id)}
                >
                  {m.name}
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

        {view === "fold" && !done && (
          <p className={`${styles.hint} bit`} data-calm={started ? "" : undefined}>
            Drag up to fold, or tap
          </p>
        )}

        {view === "fold" && done && (
          <div className={styles.actions}>
            <button type="button" className={`${styles.button} ${styles.primary} bit`} onClick={addToBouquet}>
              Put it in the vase
            </button>
            <button type="button" className={`${styles.button} bit`} onClick={unfold}>
              Unfold
            </button>
          </div>
        )}

        {view === "fold" && !done && count > 0 && (
          <button type="button" className={`${styles.link} bit`} onClick={() => setView("bouquet")}>
            See the vase ({count})
          </button>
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
