"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { demoFill, emptyForm, hints, tasks, type Form, type ScreenId, type Task } from "./flow";
import * as screens from "./screens";
import type { Proto } from "./screens";
import s from "./prototype.module.css";

const registry: Record<ScreenId, ComponentType<{ p: Proto }>> = {
  offer: screens.Offer,
  declined: screens.Declined,
  landing: screens.Landing,
  account: screens.Account,
  otp: screens.Otp,
  card: screens.Card,
  success: screens.Success,
  store: screens.Store,
  appWelcome: screens.AppWelcome,
  appPhone: screens.AppPhone,
  appInterests: screens.AppInterests,
  locIntro: screens.LocIntro,
  locPush: screens.LocPush,
  locWhileUsing: screens.LocWhileUsing,
  locAlways: screens.LocAlways,
  locDone: screens.LocDone,
  receipt: screens.Receipt,
  end: screens.End,
};

/*
  The map in the side panel, grouped the way the Figma lays the flow out.
  Jumping into a reward task assumes the signup before it is done, so the
  progress screen it lands back on reads true.
*/
const map: { title: string; reward?: string; task?: Task; screens: { id: ScreenId; label: string }[] }[] = [
  {
    title: "Onboarding",
    reward: "$5",
    task: "signup",
    screens: [
      { id: "offer", label: "Partner offer" },
      { id: "landing", label: "Landing page" },
      { id: "account", label: "Create account" },
      { id: "otp", label: "Verify phone" },
      { id: "card", label: "Start free trial" },
    ],
  },
  {
    title: "Download the app",
    reward: "$5",
    task: "app",
    screens: [
      { id: "store", label: "App Store" },
      { id: "appWelcome", label: "Welcome" },
      { id: "appPhone", label: "Phone sign-in" },
      { id: "appInterests", label: "Interests" },
    ],
  },
  {
    title: "Location rewards",
    reward: "$5",
    task: "location",
    screens: [
      { id: "locIntro", label: "Intro" },
      { id: "locPush", label: "1 · Notifications" },
      { id: "locWhileUsing", label: "2 · While using" },
      { id: "locAlways", label: "3 · Always" },
      { id: "locDone", label: "All set" },
    ],
  },
  {
    title: "Receipt upload",
    reward: "$10",
    task: "receipt",
    screens: [{ id: "receipt", label: "Upload receipt" }],
  },
  {
    title: "Progress",
    screens: [{ id: "success", label: "Reward progress" }],
  },
];

const onboarding: ScreenId[] = ["offer", "declined", "landing", "account", "otp", "card"];

export default function RebatesPrototype() {
  const [stack, setStack] = useState<ScreenId[]>(["offer"]);
  const [dir, setDir] = useState(1);
  const [form, setForm] = useState<Form>(emptyForm);
  const [done, setDone] = useState<Set<Task>>(() => new Set());
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const [failNextReceipt, setFailNextReceipt] = useState(false);
  const [run, setRun] = useState(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reduce = useReducedMotion();

  const current = stack[stack.length - 1];

  const go = useCallback((id: ScreenId) => {
    setDir(1);
    // The progress screen is a hub, not a step: arriving on it clears the
    // trail, so back from there never walks into a finished task.
    setStack((st) => (id === "success" || id === "offer" ? [id] : [...st, id]));
  }, []);

  const back = useCallback(() => {
    setDir(-1);
    setStack((st) => (st.length > 1 ? st.slice(0, -1) : st));
  }, []);

  const showToast = useCallback((message: string) => {
    clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message });
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const reset = useCallback(() => {
    setDir(-1);
    setStack(["offer"]);
    setForm(emptyForm);
    setDone(new Set());
    setFailNextReceipt(false);
    setToast(null);
    setRun((r) => r + 1);
  }, []);

  const jump = (id: ScreenId) => {
    if (id === current) return;
    if (!onboarding.includes(id)) setDone((d) => new Set(d).add("signup"));
    else setDone(new Set());
    setDir(1);
    setStack(id === "success" || id === "offer" ? [id] : ["success", id]);
  };

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const p: Proto = useMemo(
    () => ({
      go,
      back,
      form,
      set: (patch) => setForm((f) => ({ ...f, ...patch })),
      done,
      complete: (task) => setDone((d) => new Set(d).add(task)),
      toast: showToast,
      failNextReceipt,
      clearFailNextReceipt: () => setFailNextReceipt(false),
      reset,
    }),
    [go, back, form, done, showToast, failNextReceipt, reset],
  );

  const Current = registry[current];
  const fill = demoFill[current];
  const earned = tasks.reduce((sum, t) => sum + (done.has(t.id) ? t.reward : 0), 0);
  const offset = reduce ? 0 : 60;

  return (
    <div className={s.page}>
      <aside className={s.panel}>
        <Link href="/work/rebates" className={s.panelBack}>
          ← Rebates case study
        </Link>
        <h1 className={s.panelTitle}>Rebates 2.0 — post onboarding</h1>
        <p className={s.panelLead}>
          An interactive prototype of the Figma flow: a partner offer, a three-screen signup,
          then four tasks that add up to the $25 welcome offer.
        </p>

        <div className={s.meter} aria-label={`$${earned} of $25 earned`}>
          <div className={s.meterHead}>
            <span>Earned</span>
            <b>${earned} / $25</b>
          </div>
          <div className={s.meterTrack}>
            <motion.span
              className={s.meterFill}
              initial={false}
              animate={{ width: `${(earned / 25) * 100}%` }}
              transition={{ type: "spring", stiffness: 160, damping: 24 }}
            />
          </div>
        </div>

        <nav className={s.map} aria-label="Screens">
          {map.map((group) => (
            <div key={group.title} className={s.mapGroup}>
              <div className={s.mapHead}>
                <span>{group.title}</span>
                {group.reward ? (
                  <span className={s.mapReward} data-done={(group.task && done.has(group.task)) || undefined}>
                    {group.task && done.has(group.task) ? "✓ " : ""}
                    {group.reward}
                  </span>
                ) : null}
              </div>
              <ul>
                {group.screens.map((sc) => (
                  <li key={sc.id}>
                    <button
                      type="button"
                      className={s.mapItem}
                      aria-current={sc.id === current ? "step" : undefined}
                      onClick={() => jump(sc.id)}
                    >
                      {sc.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <button type="button" className={s.restart} onClick={reset}>
          Restart from the beginning
        </button>
      </aside>

      <main className={s.stage}>
        <div className={s.device}>
          <div className={s.notch} aria-hidden="true" />
          <AnimatePresence initial={false} custom={dir} mode="popLayout">
            <motion.div
              key={`${run}-${stack.length}-${current}`}
              className={s.slide}
              custom={dir}
              variants={{
                enter: (d: number) => ({ x: d * offset, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (d: number) => ({ x: d * -offset, opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: reduce ? 0.12 : 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              <Current p={p} />
            </motion.div>
          </AnimatePresence>

          <AnimatePresence>
            {toast ? (
              <motion.div
                key={toast.id}
                className={s.toast}
                role="status"
                initial={{ y: -24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -24, opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                {toast.message}
                <button type="button" aria-label="Dismiss" onClick={() => setToast(null)}>
                  ×
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
          <div className={s.homeBar} aria-hidden="true" />
        </div>

        <div className={s.helper}>
          {hints[current] ? <p>{hints[current]}</p> : null}
          <div className={s.helperActions}>
            {stack.length > 1 ? (
              <button type="button" onClick={back}>
                ← Back
              </button>
            ) : null}
            {fill ? (
              <button type="button" onClick={() => p.set(fill)}>
                Fill for me
              </button>
            ) : null}
            {current === "receipt" ? (
              <label className={s.helperCheck}>
                <input
                  type="checkbox"
                  checked={failNextReceipt}
                  onChange={(e) => setFailNextReceipt(e.target.checked)}
                />
                Reject the next submission
              </label>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
