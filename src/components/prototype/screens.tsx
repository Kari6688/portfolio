"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AppIcon,
  BackButton,
  Badge,
  Button,
  CalendarIcon,
  Check,
  Chevron,
  CloseButton,
  CoinsArt,
  DealsArt,
  Field,
  FileIcon,
  Flag,
  StatusBar,
  SuperDotCom,
  SuperPlus,
  TrashIcon,
  UploadIcon,
} from "./kit";
import {
  digits,
  formatAmount,
  formatCard,
  formatDate,
  formatExpiry,
  formatPhone,
  tasks,
  type Form,
  type ScreenId,
  type Task,
} from "./flow";
import s from "./prototype.module.css";

export type Proto = {
  go: (id: ScreenId) => void;
  back: () => void;
  form: Form;
  set: (patch: Partial<Form>) => void;
  done: ReadonlySet<Task>;
  complete: (task: Task) => void;
  toast: (message: string) => void;
  failNextReceipt: boolean;
  clearFailNextReceipt: () => void;
  reset: () => void;
};

type ScreenProps = { p: Proto };

/* -------------------------------------------------------------- layout */

function Screen({
  children,
  footer,
  header,
  tone,
  time,
}: {
  children: ReactNode;
  footer?: ReactNode;
  header?: ReactNode;
  tone?: "grey";
  time?: string;
}) {
  return (
    <div className={s.screen} data-tone={tone}>
      <StatusBar time={time} />
      {header}
      <div className={s.body}>{children}</div>
      {footer ? <div className={s.footer}>{footer}</div> : null}
    </div>
  );
}

function BrandHeader() {
  return (
    <div className={s.brandHeader}>
      <SuperDotCom />
    </div>
  );
}

function NavRow({ children }: { children: ReactNode }) {
  return <div className={s.navRow}>{children}</div>;
}

/* ------------------------------------------------------- partner offer */

export function Offer({ p }: ScreenProps) {
  return (
    <Screen tone="grey">
      <div className={s.rokt}>
        <h2 className={s.roktTitle}>Thanks for your order, Jenny!</h2>
        <div className={s.roktLogo}>
          <SuperPlus size={44} />
        </div>
        <p className={s.roktLead}>You’ve unlocked a $25 welcome offer with Super+</p>
        <p className={s.roktBody}>
          Start a free 5-day trial and make everyday spending feel more rewarding. Save on
          groceries, subscriptions, and more.
        </p>
        <div className={s.stack8}>
          <Button variant="rokt" onClick={() => p.go("landing")}>
            Start free trial
          </Button>
          <Button variant="roktGhost" onClick={() => p.go("declined")}>
            No thanks
          </Button>
        </div>
        <p className={s.roktFine}>Free for 5 days, then $15/month. Cancel anytime.</p>
      </div>
    </Screen>
  );
}

export function Declined({ p }: ScreenProps) {
  return (
    <Screen tone="grey">
      <div className={s.rokt}>
        <h2 className={s.roktTitle}>Thanks for your order, Jenny!</h2>
        <p className={s.roktBody}>
          Your order #10482 is confirmed. We’ll email you when it ships.
        </p>
        <p className={s.roktFine}>The Super+ offer was dismissed.</p>
        <Button variant="roktGhost" onClick={() => p.go("offer")}>
          See the offer again
        </Button>
      </div>
    </Screen>
  );
}

/* ------------------------------------------------------------- landing */

const steps: { reward: string; title: string; body: string }[] = [
  { reward: "$5", title: "Sign up for Super+", body: "Discover ways to get paid, save, and more." },
  { reward: "$5", title: "Download the Super.com app", body: "Access your Super+ benefits in one place." },
  {
    reward: "$5",
    title: "Set up location rewards",
    body: "Turn on location rewards and get paid an extra $0.10 when you’re near a partner store. Keep this active for 14 days to get your reward.",
  },
  { reward: "$10", title: "Upload a receipt", body: "Submit a receipt from your last purchase. We’ll review it within 14 days." },
];

const benefits = [
  { icon: "💸", title: "Get an advance¹", body: "Up to $100 with no interest" },
  { icon: "🛍️", title: "Save more", body: "Up to 10% cashback at 1,000+ stores" },
  { icon: "💰", title: "Save on streaming²", body: "Get $5/month back on streaming services" },
  { icon: "📈", title: "Credit building³", body: "Report to 3 major credit bureaus" },
];

const moreBenefits = [
  { icon: "🏨", title: "Hotels", body: "30–50% off bookings." },
  { icon: "⛽", title: "Gas", body: "Save 30c/gal at local gas stations." },
  { icon: "💊", title: "Pharmacy", body: "Save up to 90% on prescriptions." },
  { icon: "📦", title: "Shipment protection", body: "Protect lost, damaged, or stolen packages." },
];

const faqs: { q: string; a: ReactNode }[] = [
  {
    q: "How do I spend my $25 welcome offer?",
    a: (
      <>
        You can use your $25 welcome offer two ways:
        <ol>
          <li>
            <b>Spend it anywhere:</b> Add it to your Super.com Deposit Account and use the
            Super.com Card.
          </li>
          <li>
            <b>Use it for travel:</b> Apply it as travel credits toward hotel bookings.
          </li>
        </ol>
      </>
    ),
  },
  {
    q: "What is the Super.com Card?",
    a: "The Super.com Card is a secured credit card. Use it to spend your money anywhere Mastercard is accepted, online or in store. You’ll also earn 1% cashback on everyday purchases.⁴",
  },
  {
    q: "How much is Super+?",
    a: "Try Super+ free for 5 days. After your trial, you’ll be charged $15/month. Cancel anytime in Manage Membership.",
  },
];

function Accordion({
  title,
  children,
  tone = "default",
}: {
  title: string;
  children: ReactNode;
  tone?: "default" | "pink";
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className={s.accordion} data-tone={tone}>
      <button type="button" className={s.accordionHead} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{title}</span>
        <Chevron open={open} />
      </button>
      <div className={s.accordionPanel} data-open={open || undefined}>
        <div>
          <div className={s.accordionBody}>{children}</div>
        </div>
      </div>
    </div>
  );
}

export function Landing({ p }: ScreenProps) {
  const start = () => p.go("account");
  return (
    <Screen>
      <section className={s.hero}>
        <h1 className={s.heroTitle}>Try Super+ free for 5 days and get $25</h1>
        <p className={s.heroBody}>
          Unlock exclusive rewards and savings on groceries, subscriptions, and more.
        </p>
        <div className={s.heroMoney} aria-hidden="true">
          <span className={s.heroDollar}>$</span>25
        </div>
        <Button onClick={start}>Start Super+ trial</Button>
        <p className={s.fine}>
          Free for 5 days, then $15/month. Cancel anytime in Manage Membership. See{" "}
          <u>terms and conditions.</u>
        </p>
      </section>

      <section className={s.featured}>
        <h2 className={s.h3}>Featured in</h2>
        <div className={s.press}>
          <span style={{ fontFamily: "Georgia, serif", fontWeight: 700 }}>CNBC</span>
          <span style={{ fontFamily: "Georgia, serif", fontWeight: 700, fontSize: 20 }}>Forbes</span>
          <span style={{ fontSize: 10, letterSpacing: 1, lineHeight: 1.1, textAlign: "center" }}>
            BUSINESS
            <br />
            INSIDER
          </span>
          <span style={{ fontFamily: "'Old English Text MT', Georgia, serif", fontSize: 15 }}>
            The New York Times
          </span>
          <span className={s.usaToday}>USA TODAY</span>
        </div>
      </section>

      <section className={s.section}>
        <h2 className={s.h2}>Get your $25 welcome offer</h2>
        <p className={s.muted}>Complete all these steps within 7 days to earn your full $25.</p>
        <div className={s.stepCard}>
          {steps.map((step) => (
            <div key={step.title} className={s.stepRow}>
              <span className={s.reward}>{step.reward}</span>
              <div>
                <b>{step.title}</b>
                <p>{step.body}</p>
              </div>
            </div>
          ))}
          <div className={s.stepTotal}>$25 total</div>
        </div>
      </section>

      <section className={s.benefitsBlock}>
        <h2 className={s.benefitsTitle}>Your Super+ benefits</h2>
        <p className={s.benefitsLead}>Your all-in-one membership for exclusive rewards, savings, and more.</p>
        <div className={s.benefitGrid}>
          {benefits.map((b) => (
            <div key={b.title} className={s.benefit}>
              <span className={s.benefitIcon} aria-hidden="true">{b.icon}</span>
              <b>{b.title}</b>
              <p>{b.body}</p>
            </div>
          ))}
        </div>
        <Accordion title="See more benefits" tone="pink">
          <ul className={s.moreList}>
            {moreBenefits.map((b) => (
              <li key={b.title}>
                <span className={s.moreIcon} aria-hidden="true">{b.icon}</span>
                <div>
                  <b>{b.title}</b>
                  <p>{b.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </Accordion>
        <div className={s.timeline}>
          <div className={s.timelineTrack}>
            <span className={s.timelineDot}>🔒</span>
            <span className={s.timelineDot}>★</span>
          </div>
          <div className={s.timelineLabels}>
            <div>
              <span>First 5 days</span>
              <b>Free</b>
            </div>
            <div>
              <span>Day 6</span>
              <b>
                $15<small>/month</small>
              </b>
            </div>
          </div>
        </div>
        <Button onClick={start}>Start Super+ trial</Button>
        <p className={s.fine} style={{ color: "#fff" }}>
          Free for 5 days, then $15/month. Cancel anytime in Manage Membership. See{" "}
          <u>terms and conditions.</u>
        </p>
      </section>

      <section className={s.section}>
        <h2 className={s.h2}>FAQs</h2>
        <div className={s.stack8}>
          {faqs.map((f) => (
            <Accordion key={f.q} title={f.q}>
              {f.a}
            </Accordion>
          ))}
        </div>
        <div className={s.disclaimer}>
          <p>
            ¹ The Super.com Cash program is subject to eligibility requirements, and not all
            Super+ members will qualify. Offers for Super.com Cash range from $20–$100 for
            first time offers.
          </p>
          <p>² Not all streaming services may qualify, and not all users may be eligible.</p>
          <p>
            ³ Credit building features are only available to Super+ Members. You must pay the
            $15/month membership fee.
          </p>
          <p>⁴ Rewards can be redeemed by active Super+ members as travel credits, or as cash with the Super.com Card.</p>
        </div>
      </section>
    </Screen>
  );
}

/* ------------------------------------------------------------- sign up */

export function Account({ p }: ScreenProps) {
  const { form, set } = p;
  const ready = form.firstName.trim() && form.lastName.trim() && digits(form.phone).length === 10;
  return (
    <Screen
      header={<BrandHeader />}
      footer={
        <>
          <Button disabled={!ready} onClick={() => p.go("otp")}>
            Verify my phone number
          </Button>
          <p className={s.legal}>
            By requesting a code, you consent to receive non-marketing messages about your
            account and agree to our <a>Terms</a> and <a>Privacy Policy</a>. Msg &amp; data rates
            may apply.
          </p>
        </>
      }
    >
      <NavRow>
        <BackButton onClick={p.back} />
      </NavRow>
      <h1 className={s.h1}>Let’s create your Super+ account</h1>
      <div className={s.row2}>
        <Field placeholder="First name" value={form.firstName} onChange={(v) => set({ firstName: v })} autoComplete="given-name" />
        <Field placeholder="Last name" value={form.lastName} onChange={(v) => set({ lastName: v })} autoComplete="family-name" />
      </div>
      <div className={s.phoneField}>
        <Field
          label="Phone number"
          placeholder="000 000 0000"
          value={form.phone}
          inputMode="tel"
          prefix={<Flag />}
          onChange={(v) => set({ phone: formatPhone(v) })}
          hint="We will send you a 6 digit code next"
        />
      </div>
    </Screen>
  );
}

export function Otp({ p }: ScreenProps) {
  const { form, set } = p;
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const code = form.otp.padEnd(6, " ").slice(0, 6).split("");

  useEffect(() => {
    p.toast("Verification code sent successfully");
    refs.current[Math.min(form.otp.length, 5)]?.focus();
    // Only on arrival: the toast is the code being sent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (form.otp.length !== 6) return;
    const t = setTimeout(() => p.go("card"), 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.otp]);

  const write = (i: number, raw: string) => {
    const typed = digits(raw);
    if (!typed) return;
    const next = (form.otp.slice(0, i) + typed).slice(0, 6);
    set({ otp: next });
    refs.current[Math.min(next.length, 5)]?.focus();
  };

  return (
    <Screen header={<BrandHeader />}>
      <NavRow>
        <BackButton onClick={p.back} />
      </NavRow>
      <h1 className={`${s.h1} ${s.center}`}>Let’s make sure it’s you</h1>
      <p className={`${s.muted} ${s.center}`}>
        Enter the code we sent to +1 {form.phone || "(555) 555-1234"}
      </p>
      <div className={s.otp} data-complete={form.otp.length === 6 || undefined}>
        {code.map((c, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className={s.otpCell}
            value={c.trim()}
            inputMode="numeric"
            aria-label={`Digit ${i + 1}`}
            onChange={(e) => write(i, e.target.value.slice(-6))}
            onKeyDown={(e) => {
              if (e.key === "Backspace") {
                e.preventDefault();
                const cut = form.otp.slice(0, Math.max(0, Math.min(i + 1, form.otp.length) - 1));
                set({ otp: cut });
                refs.current[Math.max(cut.length, 0)]?.focus();
              }
            }}
            onFocus={(e) => e.target.select()}
          />
        ))}
      </div>
      <div className={s.linkStack}>
        <button type="button" className={s.link} onClick={() => { set({ otp: "" }); p.toast("Verification code sent successfully"); }}>
          Resend code
        </button>
        <button type="button" className={s.link} onClick={() => p.toast("Calling +1 " + (form.phone || "(555) 555-1234") + "…")}>
          Receive via phone call
        </button>
      </div>
    </Screen>
  );
}

export function Card({ p }: ScreenProps) {
  const { form, set } = p;
  const ready =
    /\S+@\S+\.\S+/.test(form.email) &&
    digits(form.cardNumber).length === 16 &&
    digits(form.expiry).length === 4 &&
    digits(form.cvv).length >= 3 &&
    digits(form.zip).length === 5;
  const [submitting, setSubmitting] = useState(false);

  const submit = () => {
    setSubmitting(true);
    setTimeout(() => {
      p.complete("signup");
      p.go("success");
    }, 1100);
  };

  return (
    <Screen
      footer={
        <>
          <p className={s.legal}>
            <u>*Super+ Membership Service Terms</u> – When you click the button below you will be
            enrolled in a 5-day free trial, then only $15 USD/month after, until you cancel.
            Cancel at any time by visiting the Manage Membership page.
          </p>
          <Button disabled={!ready} loading={submitting} onClick={submit}>
            Start free trial
          </Button>
        </>
      }
    >
      <NavRow>
        <BackButton onClick={p.back} />
      </NavRow>
      <h1 className={s.h1}>Start a free Super+ trial</h1>
      <p className={s.muted}>
        You won’t be charged today. After 5 days, your membership will renew at $15 a month
        unless canceled.
      </p>
      <div className={s.secure}>
        <span className={s.infoDot}>i</span>
        We use secure transmission and protect your personal information
      </div>
      <div className={s.stack12}>
        <Field placeholder="Email" value={form.email} inputMode="email" onChange={(v) => set({ email: v })} autoComplete="email" />
        <Field
          placeholder="Card Number"
          value={form.cardNumber}
          inputMode="numeric"
          onChange={(v) => set({ cardNumber: formatCard(v) })}
          suffix={
            <span className={s.cardBrands} aria-hidden="true">
              <i>VISA</i>
              <i className={s.mc} />
            </span>
          }
        />
        <div className={s.row2}>
          <Field placeholder="Expiry Date" hint="MM/YY" value={form.expiry} inputMode="numeric" onChange={(v) => set({ expiry: formatExpiry(v) })} />
          <Field
            placeholder="CVV/CVC"
            hint="ex. 123"
            value={form.cvv}
            inputMode="numeric"
            maxLength={4}
            onChange={(v) => set({ cvv: digits(v) })}
            suffix={<span className={s.help} aria-hidden="true">?</span>}
          />
        </div>
        <div className={s.half}>
          <Field placeholder="Zip code" value={form.zip} inputMode="numeric" maxLength={5} onChange={(v) => set({ zip: digits(v) })} />
        </div>
      </div>
    </Screen>
  );
}

/* --------------------------------------------------- reward progress */

export function Success({ p }: ScreenProps) {
  const earned = tasks.reduce((sum, t) => sum + (p.done.has(t.id) ? t.reward : 0), 0);
  const next = tasks.find((t) => !p.done.has(t.id));
  const first = p.done.size === 1 && p.done.has("signup");
  const left = tasks.length - p.done.size;

  return (
    <Screen
      footer={
        next ? (
          <>
            <Button onClick={() => p.go(next.start)}>{next.cta}</Button>
            <Button variant="text" onClick={() => p.toast("No rush — finish anytime from your Super+ Hub.")}>
              Not now
            </Button>
          </>
        ) : (
          <Button onClick={() => p.go("end")}>Keep earning</Button>
        )
      }
    >
      <div className={s.successTop}>
        <Badge />
        <h1 className={s.successTitle}>
          {first ? (
            <>
              Congratulations!
              <br />
              You just earned $5
            </>
          ) : (
            <>You earned ${earned}!</>
          )}
        </h1>
        <p className={`${s.muted} ${s.center}`}>
          {first
            ? `You’re ${left} steps away from unlocking your $25 welcome offer.`
            : next
              ? "More rewards are waiting for you."
              : "As a Super+ member, you can keep earning more rewards every month."}
        </p>
      </div>
      <ul className={s.checklist}>
        {tasks.map((t) => {
          const isDone = p.done.has(t.id);
          return (
            <li key={t.id}>
              <button
                type="button"
                className={s.checkRow}
                data-done={isDone || undefined}
                disabled={isDone}
                onClick={() => p.go(t.start)}
              >
                {isDone ? (
                  <span className={s.checkDone}>
                    <Check size={12} />
                  </span>
                ) : (
                  <span className={s.reward}>${t.reward}</span>
                )}
                {isDone ? t.done : t.todo}
              </button>
            </li>
          );
        })}
      </ul>
    </Screen>
  );
}

export function End({ p }: ScreenProps) {
  return (
    <Screen>
      <div className={s.endWrap}>
        <SuperPlus size={40} />
        <h1 className={`${s.h1} ${s.center}`}>$25 added to your Super+ Hub</h1>
        <p className={`${s.muted} ${s.center}`}>
          That’s the end of the welcome offer flow. Every reward was earned on its own task and
          brought you back to the same progress screen.
        </p>
        <Button onClick={p.reset}>Replay the prototype</Button>
      </div>
    </Screen>
  );
}

/* ------------------------------------------------------- download app */

export function Store({ p }: ScreenProps) {
  const [state, setState] = useState<"get" | "loading" | "open">("get");
  const get = () => {
    setState("loading");
    setTimeout(() => setState("open"), 1400);
  };
  return (
    <Screen time="11:01">
      <NavRow>
        <BackButton onClick={p.back} />
      </NavRow>
      <div className={s.storeHead}>
        <AppIcon size={96} />
        <div>
          <b className={s.storeName}>Super.com - Hotel Deals</b>
          <span className={s.storeDev}>SnapTravel</span>
          <div className={s.storeAction}>
            {state === "get" ? (
              <button type="button" className={s.getBtn} onClick={get}>
                Get
              </button>
            ) : state === "loading" ? (
              <span className={s.ring} aria-label="Downloading" />
            ) : (
              <button type="button" className={s.getBtn} onClick={() => p.go("appWelcome")}>
                Open
              </button>
            )}
          </div>
        </div>
      </div>
      <div className={s.storeStats}>
        {[
          ["1.5K RATINGS", "4.6", "★★★★★"],
          ["AGES", "4+", "Years"],
          ["CHART", "#182", "Finance"],
        ].map(([k, v, sub]) => (
          <div key={k}>
            <span>{k}</span>
            <b>{v}</b>
            <span>{sub}</span>
          </div>
        ))}
      </div>
      <h2 className={s.h3}>What’s New</h2>
      <p className={s.muted}>
        We update the app regularly so that we can make it better for you. Get the latest
        version for all of the available Super features.
      </p>
      <h2 className={s.h3}>Preview</h2>
      <div className={s.preview}>
        <div>
          <SuperDotCom />
          <b>Save up to 50% on hotels worldwide</b>
        </div>
        <div>
          <b>Download for free</b>
        </div>
      </div>
    </Screen>
  );
}

export function AppWelcome({ p }: ScreenProps) {
  return (
    <Screen
      time="10:23"
      header={<BrandHeader />}
      footer={<Button onClick={() => p.go("appPhone")}>Get Started</Button>}
    >
      <DealsArt />
      <h1 className={`${s.h1} ${s.center}`}>Endless ways to get paid and find deals</h1>
      <ul className={s.ticks}>
        <li>
          <Check size={12} /> Get access to up to $100 advances with Super.com Cash¹
        </li>
        <li>
          <Check size={12} /> Get paid $280/month to play games²
        </li>
        <li>
          <Check size={12} /> Save up to 50% on every hotel stay
        </li>
      </ul>
    </Screen>
  );
}

export function AppPhone({ p }: ScreenProps) {
  const { form, set } = p;
  const ready = digits(form.appPhone).length === 10;
  return (
    <Screen
      time="10:23"
      footer={
        <p className={s.legal}>
          By clicking “Send Code” you agree to <u>Super.com’s Terms of Use</u> and to receive
          marketing messages. Message and data rates may apply.
        </p>
      }
    >
      <NavRow>
        <BackButton onClick={p.back} />
      </NavRow>
      <div className={s.spacer} />
      <h1 className={`${s.h1} ${s.center}`}>Enter your phone number</h1>
      <p className={`${s.muted} ${s.center}`}>
        Log in or sign up with your phone number — no password needed!
      </p>
      <Field
        label="Phone number"
        placeholder="+1"
        value={form.appPhone}
        inputMode="tel"
        prefix={<Flag />}
        onChange={(v) => set({ appPhone: formatPhone(v) })}
        hint="We will send you a 6 digit code"
      />
      <Button
        disabled={!ready}
        onClick={() => {
          p.toast("Signed in to the Super.com app");
          p.go("appInterests");
        }}
      >
        Send code
      </Button>
    </Screen>
  );
}

const interests = [
  { id: "cash", icon: "💸", title: "Get cash now", body: "Get a decision in seconds for an advance up to $100." },
  { id: "earn", icon: "💲", title: "Make extra money", body: "Get paid $280/month to play games, take surveys, and more." },
  { id: "travel", icon: "🧳", title: "Book a hotel or flight", body: "Save up to 50% on hotels, $50 on flights, and get discounts on attractions." },
  { id: "credit", icon: "💳", title: "Build and monitor credit", body: "Build your credit with the Super.com Card, and earn unlimited 1% cashback." },
  { id: "save", icon: "🛍️", title: "Save on everyday purchases", body: "Get cashback on online purchases, save 5c/gallon on gas, and get 90% off prescriptions." },
];

export function AppInterests({ p }: ScreenProps) {
  const { form, set } = p;
  const toggle = (id: string) => {
    if (form.interests.includes(id)) set({ interests: form.interests.filter((i) => i !== id) });
    else if (form.interests.length < 3) set({ interests: [...form.interests, id] });
    else p.toast("You can pick up to 3 options");
  };
  return (
    <Screen
      time="10:25"
      footer={
        <Button
          disabled={!form.interests.length}
          onClick={() => {
            p.complete("app");
            p.go("success");
          }}
        >
          Personalize my experience
        </Button>
      }
    >
      <div className={s.spacer} />
      <h1 className={s.h1}>What are you interested in?</h1>
      <p className={s.muted}>Let’s personalize your experience. Pick up to 3 options.</p>
      <ul className={s.interests}>
        {interests.map((it) => {
          const on = form.interests.includes(it.id);
          return (
            <li key={it.id}>
              <button type="button" className={s.interest} aria-pressed={on} onClick={() => toggle(it.id)}>
                <span className={s.box} data-on={on || undefined}>
                  {on ? <Check size={12} /> : null}
                </span>
                <span>
                  <b>{it.title}</b>
                  <small>{it.body}</small>
                </span>
                <span className={s.interestIcon} aria-hidden="true">{it.icon}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Screen>
  );
}

/* --------------------------------------------------- location rewards */

function Toggle({ on }: { on: boolean }) {
  return <span className={s.toggle} data-on={on || undefined} aria-hidden="true" />;
}

export function LocIntro({ p }: ScreenProps) {
  return (
    <Screen
      footer={
        <>
          <Button onClick={() => p.go("locPush")}>Continue</Button>
          <Button variant="text" onClick={p.back}>
            Not now
          </Button>
        </>
      }
    >
      <CoinsArt />
      <h1 className={s.h1}>Get paid $0.10 per view with Location Rewards</h1>
      <p className={s.muted}>Turn on Location Rewards and get paid when you’re on the go.</p>
      <ul className={s.howList}>
        <li>
          <span aria-hidden="true">⊂⊃</span>
          <p>
            <b>Turn on your location.</b>
          </p>
        </li>
        <li>
          <span aria-hidden="true">🔔</span>
          <p>
            <b>Receive push notifications</b> when you’re near a partner store.
          </p>
        </li>
        <li>
          <span aria-hidden="true">💲</span>
          <p>
            <b>Tap the notification,</b> view the page, and instantly get paid.
          </p>
        </li>
      </ul>
    </Screen>
  );
}

export function LocPush({ p }: ScreenProps) {
  const [on, setOn] = useState(false);
  return (
    <Screen
      time="3:15"
      footer={
        <Button
          onClick={() => {
            if (!on) {
              setOn(true);
              setTimeout(() => p.go("locWhileUsing"), 600);
            } else p.go("locWhileUsing");
          }}
        >
          Allow push notifications
        </Button>
      }
    >
      <NavRow>
        <span />
        <CloseButton onClick={() => p.go("success")} />
      </NavRow>
      <h1 className={`${s.h2} ${s.center}`}>Step 1: Allow push notifications</h1>
      <p className={`${s.small} ${s.center}`}>
        Super.com will send you opportunities to get paid directly to your phone.
      </p>
      <div className={s.mini}>
        <div className={s.miniBar}>
          <span>‹ Notifications</span>
          <b>Super.com</b>
          <span />
        </div>
        <button type="button" className={s.miniRow} data-focus="" onClick={() => setOn(!on)}>
          Allow Notifications <Toggle on={on} />
        </button>
      </div>
    </Screen>
  );
}

export function LocWhileUsing({ p }: ScreenProps) {
  return (
    <Screen time="3:16" footer={<Button onClick={() => p.go("locAlways")}>Allow location access</Button>}>
      <NavRow>
        <span />
        <CloseButton onClick={() => p.go("success")} />
      </NavRow>
      <h1 className={`${s.h2} ${s.center}`}>Step 2: Allow Location “While using App”</h1>
      <p className={`${s.small} ${s.center}`}>When prompted, tap “Allow While Using App.”</p>
      <div className={s.alert}>
        <b>Allow “Super.com” to use your location?</b>
        <p>
          Super.com uses your location to find nearby offers and make you earn money without
          even using the app.
        </p>
        <div className={s.locMap}>
          <span className={s.precise}>➤ Precise: On</span>
          <span className={s.mapDot} />
        </div>
        <button type="button" className={s.alertBtn} onClick={() => p.toast("Pick “Allow While Using App” to continue")}>
          Allow Once
        </button>
        <button type="button" className={s.alertBtn} data-focus="" onClick={() => p.go("locAlways")}>
          Allow While Using App
        </button>
        <button type="button" className={s.alertBtn} onClick={() => p.toast("Location is needed for this reward")}>
          Don’t Allow
        </button>
      </div>
    </Screen>
  );
}

export function LocAlways({ p }: ScreenProps) {
  const [choice, setChoice] = useState("While Using the App");
  const pick = (c: string) => {
    setChoice(c);
    if (c === "Always") setTimeout(() => p.go("locDone"), 500);
  };
  return (
    <Screen
      time="3:17"
      footer={
        <Button onClick={() => (choice === "Always" ? p.go("locDone") : p.toast("Tap “Always” in the settings above"))}>
          Allow location access
        </Button>
      }
    >
      <NavRow>
        <span />
        <CloseButton onClick={() => p.go("success")} />
      </NavRow>
      <h1 className={`${s.h2} ${s.center}`}>Step 3: Go to location settings and tap “Always”</h1>
      <p className={`${s.small} ${s.center}`}>
        This is required so we can send you opportunities to get paid while you’re on the go.
      </p>
      <div className={s.mini}>
        <div className={s.miniBar}>
          <span>‹ Back</span>
          <b>Super.com</b>
          <span />
        </div>
        <span className={s.miniLabel}>ALLOW LOCATION ACCESS</span>
        {["Never", "Ask Next Time Or When I Share", "While Using the App", "Always"].map((c) => (
          <button
            key={c}
            type="button"
            className={s.miniRow}
            data-focus={c === "Always" ? "" : undefined}
            onClick={() => pick(c)}
          >
            {c}
            {choice === c ? <span className={s.tick}>✓</span> : null}
          </button>
        ))}
      </div>
    </Screen>
  );
}

export function LocDone({ p }: ScreenProps) {
  return (
    <Screen
      footer={
        <Button
          onClick={() => {
            p.complete("location");
            p.go("success");
          }}
        >
          Done
        </Button>
      }
    >
      <NavRow>
        <span />
        <CloseButton
          onClick={() => {
            p.complete("location");
            p.go("success");
          }}
        />
      </NavRow>
      <CoinsArt />
      <h1 className={s.h1}>All set! Keep location permissions on always.</h1>
      <p className={s.muted}>
        Receive notifications at partner stores and boost your chances for great offers while
        shopping!
      </p>
    </Screen>
  );
}

/* ----------------------------------------------------- receipt upload */

const accepted = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/heic", "image/heif", "application/pdf"];

const errorCopy = {
  unrecognized: "We don’t recognize your image. Upload a clear image of your receipt and try again.",
  unsupported: "Unsupported file format. Please use PNG, JPEG, JPG, webp, HEIF and PDF.",
  size: "That file is over 10 MB. Upload a smaller image of your receipt.",
} as const;

export function Receipt({ p }: ScreenProps) {
  const { form, set } = p;
  const input = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const ready =
    form.merchant.trim() && digits(form.date).length === 8 && digits(form.amount).length > 0 && form.file && !loading;

  const pick = (file: File | undefined) => {
    if (!file) return;
    const okType = accepted.includes(file.type) || /\.(heic|heif)$/i.test(file.name);
    if (!okType) return set({ file: null, fileError: "unsupported" });
    if (file.size > 10 * 1024 * 1024) return set({ file: null, fileError: "size" });
    set({ file: { name: file.name, size: file.size }, fileError: null });
  };

  const submit = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (p.failNextReceipt) {
        p.clearFailNextReceipt();
        set({ file: null, fileError: "unrecognized" });
        return;
      }
      p.complete("receipt");
      p.go("success");
    }, 2000);
  };

  return (
    <Screen
      footer={
        <>
          {loading ? <p className={`${s.small} ${s.center}`}>We’re verifying your submission…</p> : null}
          <Button disabled={!ready && !loading} loading={loading} onClick={submit}>
            Submit form
          </Button>
        </>
      }
    >
      <NavRow>
        <BackButton onClick={p.back} />
      </NavRow>
      <h1 className={s.h1}>Upload your receipt</h1>
      <p className={s.muted}>
        Upload a clear image of your receipt. Files that aren’t valid receipts won’t be approved.
      </p>
      <div className={s.stack12}>
        <Field placeholder="Merchant Name" value={form.merchant} onChange={(v) => set({ merchant: v })} />
        <Field
          label="Purchase date"
          placeholder="MM/DD/YYYY"
          value={form.date}
          inputMode="numeric"
          prefix={<CalendarIcon />}
          onChange={(v) => set({ date: formatDate(v) })}
          hint="The date must be within the last 30 days"
        />
        <Field
          label="Purchase amount"
          placeholder="$"
          value={form.amount}
          inputMode="decimal"
          onChange={(v) => set({ amount: formatAmount(v) })}
        />
        <input
          ref={input}
          type="file"
          hidden
          accept=".png,.jpg,.jpeg,.webp,.heic,.heif,.pdf,image/*,application/pdf"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {form.file ? (
          <div className={s.upload}>
            <FileIcon />
            <b className={s.fileName}>{form.file.name}</b>
            <button
              type="button"
              className={s.iconBtn}
              aria-label="Remove file"
              disabled={loading}
              onClick={() => set({ file: null })}
            >
              <TrashIcon />
            </button>
          </div>
        ) : (
          <div className={s.upload} data-error={form.fileError || undefined}>
            {form.fileError ? <span className={s.errorDot}>!</span> : null}
            <p>
              {form.fileError ? (
                errorCopy[form.fileError]
              ) : (
                <>
                  Upload 1 file maximum.
                  <br />
                  File cannot exceed 10 MB.
                </>
              )}
            </p>
            <button type="button" className={s.uploadBtn} onClick={() => input.current?.click()}>
              <UploadIcon /> Upload
            </button>
          </div>
        )}
      </div>
    </Screen>
  );
}
