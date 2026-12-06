"use client";

import { useDialKit } from "dialkit";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import BackLink from "@/components/shell/BackLink";
import { cents, money, shareOf, split, summary, type Bill, type Dish } from "./split";
import styles from "./receipt.module.css";

/**
 * Split the receipt.
 *
 * Splitting a bill is usually a spreadsheet: rows of dishes, a column
 * per person, ticks. At the table it is nothing like that. The plates
 * are in front of whoever ordered them and the fries are in the
 * middle. So here the receipt is on one side, as an ordinary list you
 * type into, and the table is on the other, and a dish is a plate you
 * put in front of someone. Put one in the middle and tap who had some,
 * and it is split between them. Every seat says what that person owes
 * as it changes, tap it to see how it was worked out, and anything not
 * claimed sits on the pass beside the table until somebody owns up.
 */

const KEY = "receipt-split-v1";

const uid = () => Math.random().toString(36).slice(2, 9);

const SAMPLE: Bill = {
  people: [
    { id: "ana", name: "Ana" },
    { id: "ben", name: "Ben" },
    { id: "chloe", name: "Chloé" },
    { id: "dev", name: "Dev" },
  ],
  dishes: [
    { id: "d1", name: "Steak frites", price: 3400, eaters: ["ana"], shared: false },
    { id: "d2", name: "Moules", price: 2800, eaters: ["ben"], shared: false },
    { id: "d3", name: "Burger", price: 2200, eaters: ["chloe"], shared: false },
    { id: "d4", name: "Salade niçoise", price: 1900, eaters: ["dev"], shared: false },
    { id: "d5", name: "Fries", price: 900, eaters: ["ana", "ben", "dev"], shared: true },
    { id: "d6", name: "Bottle of red", price: 5200, eaters: ["ana", "ben", "chloe", "dev"], shared: true },
    { id: "d7", name: "Crème brûlée", price: 1100, eaters: [], shared: false },
  ],
  /* Quebec's GST + QST, and a tip on the food. */
  tax: 14.975,
  tip: 15,
};

/* Where a dish was on screen just before it moved, so it can fly from
   there to wherever it lands instead of jumping. */
const flights = new Map<string, DOMRect>();

type Zone = { kind: "seat"; id: string } | { kind: "middle" } | { kind: "pass" };
const zoneOf = (el: Element | null): Zone | null => {
  const z = el?.closest("[data-drop]")?.getAttribute("data-drop");
  if (!z) return null;
  if (z === "middle" || z === "pass") return { kind: z };
  return { kind: "seat", id: z.slice(5) };
};
const zoneKey = (z: Zone | null) => (z ? (z.kind === "seat" ? `seat:${z.id}` : z.kind) : "");

type Drag = { id: string; dx: number; dy: number; x: number; y: number; w: number; over: string; moved: boolean };

export default function ReceiptTable() {
  const d = useDialKit("Split the receipt", {
    cloth: { type: "color", default: "#e9e4d8" },
    table: { type: "color", default: "#c98f5a" },
    /* how long a plate takes to fly to its seat, ms */
    flight: [460, 120, 1200, 10],
    /* overshoot on landing: 1 lands dead, higher bounces */
    bounce: [1.3, 1, 1.8, 0.01],
  });

  const [bill, setBill] = useState<Bill>(SAMPLE);
  const [selected, setSelected] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [copied, setCopied] = useState(false);
  const loaded = useRef(false);

  /* Kept between visits, so a real bill survives a locked phone. */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setBill(JSON.parse(raw));
    } catch {}
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (loaded.current) localStorage.setItem(KEY, JSON.stringify(bill));
  }, [bill]);

  const s = useMemo(() => split(bill), [bill]);
  const byId = useMemo(() => new Map(s.shares.map((sh) => [sh.person.id, sh])), [s]);
  const ids = bill.people.map((p) => p.id);
  const live = (dish: Dish) => dish.eaters.filter((e) => ids.includes(e));
  const seatOf = (dish: Dish) => {
    const e = live(dish);
    return !dish.shared && e.length === 1 ? e[0] : null;
  };
  const sel = bill.dishes.find((x) => x.id === selected) ?? null;

  const note = (id: string, rect?: DOMRect) => {
    const r = rect ?? document.querySelector(`[data-dish="${id}"]`)?.getBoundingClientRect();
    if (r) flights.set(id, r);
  };
  const patch = (id: string, f: (x: Dish) => Partial<Dish>) =>
    setBill((b) => ({ ...b, dishes: b.dishes.map((x) => (x.id === id ? { ...x, ...f(x) } : x)) }));

  /* ── putting a dish somewhere ─────────────────────────────────── */
  const drop = (id: string, z: Zone, rect?: DOMRect) => {
    note(id, rect);
    if (z.kind === "seat") {
      patch(id, () => ({ eaters: [z.id], shared: false }));
      setSelected(null);
    } else if (z.kind === "pass") {
      patch(id, () => ({ eaters: [], shared: false }));
      setSelected(null);
    } else {
      patch(id, () => ({ shared: true }));
      /* In the middle, the next question is who had some. */
      setSelected(id);
    }
  };

  /* With a dish picked up, tapping a seat says they had some of it. */
  const toggle = (pid: string) => {
    if (!sel) return;
    note(sel.id);
    const had = live(sel);
    const eaters = had.includes(pid) ? had.filter((e) => e !== pid) : [...had, pid];
    const shared = eaters.length >= 2 || (sel.shared && eaters.length !== 1);
    patch(sel.id, () => ({ eaters, shared }));
  };

  /* ── dragging ─────────────────────────────────────────────────── */
  const dragRef = useRef<Drag | null>(null);
  const onDishDown = (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    const start: Drag = { id, dx: e.clientX - r.left, dy: e.clientY - r.top, x: r.left, y: r.top, w: r.width, over: "", moved: false };
    dragRef.current = start;
    const sx = e.clientX;
    const sy = e.clientY;
    const move = (ev: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      if (!cur.moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
      const over = zoneKey(zoneOf(document.elementFromPoint(ev.clientX, ev.clientY)));
      const next = { ...cur, x: ev.clientX - cur.dx, y: ev.clientY - cur.dy, over, moved: true };
      dragRef.current = next;
      setDrag(next);
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      const cur = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!cur) return;
      if (!cur.moved) {
        setOpen(null);
        setSelected((x) => (x === id ? null : id));
        return;
      }
      const z = ev.type === "pointerup" ? zoneOf(document.elementFromPoint(ev.clientX, ev.clientY)) : null;
      const ghost = document.querySelector("[data-ghost]")?.getBoundingClientRect();
      if (z) drop(id, z, ghost);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  /* ── seats round the table ────────────────────────────────────── */
  const n = bill.people.length;
  const seats = bill.people.map((p, i) => {
    const a = (-90 + (n % 2 ? 0 : 180 / n) + (360 * i) / n) * (Math.PI / 180);
    /* where round the table, as a direction; the CSS says how far out */
    const at = { "--c": Math.cos(a).toFixed(4), "--s": Math.sin(a).toFixed(4) } as CSSProperties;
    return { p, seat: at, plates: at };
  });

  const middle = bill.dishes.filter((x) => x.shared);
  const pass = bill.dishes.filter((x) => !x.shared && live(x).length !== 1);

  const plate = (dish: Dish) => (
    <Plate
      key={dish.id}
      dish={dish}
      who={dish.shared ? live(dish).map((e) => bill.people.find((p) => p.id === e)?.name ?? "") : null}
      picked={selected === dish.id}
      lifted={drag?.id === dish.id && drag.moved}
      flight={d.flight}
      bounce={d.bounce}
      onPointerDown={(e) => onDishDown(e, dish.id)}
      onSelect={() => {
        setOpen(null);
        setSelected((x) => (x === dish.id ? null : dish.id));
      }}
    />
  );

  /* ── editing the receipt ──────────────────────────────────────── */
  const addDish = () => {
    const id = uid();
    setBill((b) => ({ ...b, dishes: [...b.dishes, { id, name: "", price: 0, eaters: [], shared: false }] }));
    requestAnimationFrame(() => (document.querySelector(`[data-name="${id}"]`) as HTMLInputElement | null)?.focus());
  };
  const addPerson = () => {
    if (n >= 8) return;
    const id = uid();
    setBill((b) => ({ ...b, people: [...b.people, { id, name: "" }] }));
    requestAnimationFrame(() => (document.querySelector(`[data-person="${id}"]`) as HTMLInputElement | null)?.focus());
  };

  const copy = async () => {
    const text = summary(bill, s);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const close = useCallback(() => {
    setOpen(null);
    setSelected(null);
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [close]);

  const sheet = open ? byId.get(open) : null;
  const hover = drag?.moved ? drag.over : "";

  return (
    <main className={styles.page} style={{ "--cloth": d.cloth, "--wood": d.table } as CSSProperties}>
      <BackLink className={styles.back} />

      <section className={styles.room}>
        <header className={styles.head}>
          <h1 className={styles.title}>Split the receipt</h1>
          <p className={styles.hint} aria-live="polite">
            {sel ? (
              <>
                <b>{sel.name || "This dish"}</b>
                {sel.shared ? " — tap everyone who had some." : " — tap who had it. Tap a second name to share it."}
                <button className={styles.done} onClick={close}>
                  Done
                </button>
              </>
            ) : (
              <>
                <span className={styles.fine}>Drag a dish to whoever ordered it, or into the middle to share it.</span>
                <span className={styles.coarse}>Tap a dish, then tap who had it.</span> Tap a total to check it.
              </>
            )}
          </p>
        </header>

        <div className={styles.table} data-picking={sel ? "" : undefined}>
          <div className={styles.top} />
          <div
            className={styles.middle}
            data-drop="middle"
            data-over={hover === "middle" ? "" : undefined}
          >
            <span className={styles.label}>Shared</span>
            <div className={styles.cluster}>{middle.map(plate)}</div>
          </div>

          {seats.map(({ p, plates }) => (
            <div key={p.id} className={styles.plates} style={plates}>
              {bill.dishes.filter((x) => seatOf(x) === p.id).map(plate)}
            </div>
          ))}

          {seats.map(({ p, seat }) => {
            const sh = byId.get(p.id)!;
            const eats = sel ? live(sel).includes(p.id) : false;
            return (
              <button
                key={p.id}
                className={styles.seat}
                style={seat}
                data-drop={`seat:${p.id}`}
                data-over={hover === `seat:${p.id}` ? "" : undefined}
                data-eats={eats ? "" : undefined}
                data-open={open === p.id ? "" : undefined}
                aria-pressed={sel ? eats : undefined}
                aria-label={sel ? `${p.name || "Someone"} had ${sel.name}` : `${p.name || "Someone"} owes ${money(sh.total)}. Show how.`}
                onClick={() => (sel ? toggle(p.id) : setOpen(open === p.id ? null : p.id))}
              >
                <span className={styles.who}>{p.name || "Someone"}</span>
                <Total cents={sh.total} />
              </button>
            );
          })}
        </div>

        <div
          className={styles.pass}
          data-drop="pass"
          data-over={hover === "pass" ? "" : undefined}
          data-empty={pass.length ? undefined : ""}
        >
          <span className={styles.label}>
            {pass.length ? `Not claimed yet · ${money(s.unclaimed.food)}` : "Everything’s claimed"}
          </span>
          <div className={styles.cluster}>{pass.map(plate)}</div>
          {sel && !pass.includes(sel) && (
            <button className={styles.unclaim} onClick={() => drop(sel.id, { kind: "pass" })}>
              Nobody had it
            </button>
          )}
        </div>
      </section>

      <aside className={styles.receipt}>
        <h2 className={styles.rhead}>Receipt</h2>
        <ul className={styles.rows}>
          {bill.dishes.map((x) => {
            const e = live(x);
            return (
              <li key={x.id} className={styles.row} data-unclaimed={e.length ? undefined : ""}>
                <input
                  className={styles.name}
                  data-name={x.id}
                  value={x.name}
                  placeholder="Dish"
                  aria-label="Dish"
                  onChange={(ev) => patch(x.id, () => ({ name: ev.target.value }))}
                />
                <PriceInput value={x.price} onChange={(c) => patch(x.id, () => ({ price: c }))} />
                <button
                  className={styles.x}
                  aria-label={`Remove ${x.name || "dish"}`}
                  onClick={() => setBill((b) => ({ ...b, dishes: b.dishes.filter((y) => y.id !== x.id) }))}
                >
                  ×
                </button>
              </li>
            );
          })}
        </ul>
        <button className={styles.add} onClick={addDish}>
          + Add a dish
        </button>

        <h2 className={styles.rhead}>At the table</h2>
        <ul className={styles.people}>
          {bill.people.map((p) => (
            <li key={p.id} className={styles.person}>
              <input
                className={styles.pname}
                data-person={p.id}
                value={p.name}
                placeholder="Name"
                aria-label="Name"
                size={Math.max(3, p.name.length)}
                onChange={(ev) =>
                  setBill((b) => ({ ...b, people: b.people.map((q) => (q.id === p.id ? { ...q, name: ev.target.value } : q)) }))
                }
              />
              {n > 1 && (
                <button
                  className={styles.x}
                  aria-label={`Remove ${p.name || "person"}`}
                  onClick={() => {
                    setOpen(null);
                    setBill((b) => ({
                      ...b,
                      people: b.people.filter((q) => q.id !== p.id),
                      dishes: b.dishes.map((y) => ({ ...y, eaters: y.eaters.filter((e) => e !== p.id) })),
                    }));
                  }}
                >
                  ×
                </button>
              )}
            </li>
          ))}
          {n < 8 && (
            <li>
              <button className={styles.add} onClick={addPerson}>
                + Add
              </button>
            </li>
          )}
        </ul>

        <dl className={styles.sums}>
          <dt>Food</dt>
          <dd>{money(s.subtotal)}</dd>
          <dt>
            Tax <Percent value={bill.tax} onChange={(v) => setBill((b) => ({ ...b, tax: v }))} label="Tax" />
          </dt>
          <dd>{money(s.tax)}</dd>
          <dt>
            Tip <Percent value={bill.tip} onChange={(v) => setBill((b) => ({ ...b, tip: v }))} label="Tip" />
          </dt>
          <dd>{money(s.tip)}</dd>
          <dt className={styles.grand}>Total</dt>
          <dd className={styles.grand}>{money(s.total)}</dd>
        </dl>

        <div className={styles.actions}>
          <button className={`${styles.button} ${styles.primary}`} onClick={copy}>
            {copied ? "Copied ✓" : "Copy split"}
          </button>
          <button
            className={styles.button}
            onClick={() => {
              close();
              setBill(SAMPLE);
            }}
          >
            Start over
          </button>
        </div>
      </aside>

      {drag?.moved && (
        <div className={styles.ghost} data-ghost style={{ left: drag.x, top: drag.y, minWidth: drag.w }}>
          {bill.dishes.find((x) => x.id === drag.id)?.name || "Dish"}
        </div>
      )}

      {sheet && (
        <div className={styles.scrim} onClick={() => setOpen(null)}>
          <div className={styles.sheet} role="dialog" aria-label={`${sheet.person.name}’s share`} onClick={(e) => e.stopPropagation()}>
            <div className={styles.shead}>
              <h3>{sheet.person.name || "Someone"}</h3>
              <span className={styles.big}>{money(sheet.total)}</span>
            </div>
            {sheet.lines.length ? (
              <table className={styles.math}>
                <tbody>
                  {sheet.lines.map((l) => (
                    <tr key={l.dish.id}>
                      <td>
                        {l.dish.name || "Dish"}
                        {l.of > 1 && <small>{shareOf(l)}</small>}
                      </td>
                      <td>{money(l.cents)}</td>
                    </tr>
                  ))}
                  <tr className={styles.rule}>
                    <td>Their food</td>
                    <td>{money(sheet.food)}</td>
                  </tr>
                  <tr>
                    <td>
                      Tax
                      <small>
                        {pct(sheet.food, s.subtotal)} of the food, so {pct(sheet.food, s.subtotal)} of the {money(s.tax)} tax
                      </small>
                    </td>
                    <td>{money(sheet.tax)}</td>
                  </tr>
                  <tr>
                    <td>
                      Tip
                      <small>
                        same share of the {money(s.tip)} tip
                      </small>
                    </td>
                    <td>{money(sheet.tip)}</td>
                  </tr>
                  <tr className={styles.rule}>
                    <td>Owes</td>
                    <td>{money(sheet.total)}</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <p className={styles.empty}>Nothing in front of {sheet.person.name || "them"} yet.</p>
            )}
            <button className={styles.button} onClick={() => setOpen(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

const pct = (a: number, b: number) => `${b ? Math.round((a / b) * 1000) / 10 : 0}%`;

/* A plate on the table. It remembers where it was, and when it lands
   somewhere new it flies from there. */
function Plate({
  dish,
  who,
  picked,
  lifted,
  flight,
  bounce,
  onPointerDown,
  onSelect,
}: {
  dish: Dish;
  who: string[] | null;
  picked: boolean;
  lifted: boolean;
  flight: number;
  bounce: number;
  onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onSelect: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const from = flights.get(dish.id);
    if (!el || !from) return;
    flights.delete(dish.id);
    const to = el.getBoundingClientRect();
    const dx = from.left - to.left;
    const dy = from.top - to.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(1.06)` }, { transform: "none" }], {
      duration: flight,
      easing: `cubic-bezier(0.22, ${bounce}, 0.36, 1)`,
    });
  });
  return (
    <button
      ref={ref}
      className={styles.plate}
      data-dish={dish.id}
      data-picked={picked ? "" : undefined}
      data-lifted={lifted ? "" : undefined}
      data-nobody={who && who.length === 0 ? "" : undefined}
      onPointerDown={onPointerDown}
      onClick={(e) => e.detail === 0 && onSelect()}
      aria-pressed={picked}
    >
      <span className={styles.dname}>{dish.name || "Dish"}</span>
      <span className={styles.price}>{money(dish.price)}</span>
      {who && (
        <span className={styles.eaters}>
          {who.length ? who.map((w, i) => <i key={i}>{(w || "?").slice(0, 1)}</i>) : "who?"}
        </span>
      )}
    </button>
  );
}

/* A seat's total, which ticks when it changes so you see it move. */
function Total({ cents: c }: { cents: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(c);
  useEffect(() => {
    if (last.current === c) return;
    const up = c > last.current;
    last.current = c;
    ref.current?.animate(
      [{ transform: `translateY(${up ? 6 : -6}px)`, opacity: 0.2 }, { transform: "none", opacity: 1 }],
      { duration: 260, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
  }, [c]);
  return (
    <span ref={ref} className={styles.total}>
      {money(c)}
    </span>
  );
}

function PriceInput({ value, onChange }: { value: number; onChange: (c: number) => void }) {
  const [text, setText] = useState(money(value));
  const [focus, setFocus] = useState(false);
  useEffect(() => {
    if (!focus) setText(value ? money(value) : "");
  }, [value, focus]);
  return (
    <input
      className={styles.amount}
      inputMode="decimal"
      value={text}
      placeholder="0.00"
      aria-label="Price"
      onFocus={(e) => {
        setFocus(true);
        e.target.select();
      }}
      onBlur={() => setFocus(false)}
      onChange={(e) => {
        setText(e.target.value);
        const c = cents(e.target.value);
        onChange(c ?? 0);
      }}
    />
  );
}

function Percent({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  const [text, setText] = useState(String(value));
  const [focus, setFocus] = useState(false);
  useEffect(() => {
    if (!focus) setText(String(value));
  }, [value, focus]);
  return (
    <span className={styles.pct}>
      <input
        onFocus={() => setFocus(true)}
        inputMode="decimal"
        value={text}
        aria-label={`${label} percent`}
        size={Math.max(2, text.length)}
        onChange={(e) => {
          setText(e.target.value);
          const v = Number(e.target.value.replace(",", "."));
          if (Number.isFinite(v) && v >= 0) onChange(v);
        }}
        onBlur={() => setFocus(false)}
      />
      %
    </span>
  );
}
