"use client";

import type { ReactNode } from "react";
import s from "./prototype.module.css";

/*
  The pieces every screen in the Rebates prototype is built from. The
  flow is drawn in Super.com's own product language rather than the
  portfolio's, so none of this reaches for the site tokens: it is a phone
  sitting on the page, not part of the page.
*/

export function StatusBar({ time = "9:41" }: { time?: string }) {
  return (
    <div className={s.status} aria-hidden="true">
      <span>{time}</span>
      <span className={s.statusIcons}>
        <svg width="18" height="11" viewBox="0 0 18 11">
          <rect x="0" y="7" width="3" height="4" rx="1" />
          <rect x="5" y="5" width="3" height="6" rx="1" />
          <rect x="10" y="2.5" width="3" height="8.5" rx="1" />
          <rect x="15" y="0" width="3" height="11" rx="1" />
        </svg>
        <svg width="16" height="11" viewBox="0 0 16 11">
          <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .4C5.2.4 2.7 1.5.8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4Zm0 3.5c1.3 0 2.5.5 3.5 1.3l1.2-1.3A7 7 0 0 0 8 3.9a7 7 0 0 0-4.7 1.8L4.5 7c1-.8 2.2-1.3 3.5-1.3ZM8 9.2l2.2-2.3a3.4 3.4 0 0 0-4.4 0L8 9.2Z" />
        </svg>
        <svg width="26" height="12" viewBox="0 0 26 12">
          <rect x="0.5" y="0.5" width="22" height="11" rx="3.5" fill="none" stroke="currentColor" opacity="0.4" />
          <rect x="2" y="2" width="19" height="8" rx="2" />
          <rect x="24" y="4" width="1.5" height="4" rx="0.75" opacity="0.4" />
        </svg>
      </span>
    </div>
  );
}

export function Button({
  children,
  onClick,
  disabled,
  variant = "primary",
  loading,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "text" | "rokt" | "roktGhost" | "outline";
  loading?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      className={`${s.btn} ${s[`btn_${variant}`]}`}
      onClick={onClick}
      disabled={disabled || loading}
      data-loading={loading || undefined}
    >
      {loading ? <span className={s.spinner} aria-label="Loading" /> : children}
    </button>
  );
}

export function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
  inputMode,
  maxLength,
  prefix,
  suffix,
  autoFocus,
  autoComplete,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  inputMode?: "text" | "numeric" | "tel" | "email" | "decimal";
  maxLength?: number;
  prefix?: ReactNode;
  suffix?: ReactNode;
  autoFocus?: boolean;
  autoComplete?: string;
}) {
  return (
    <label className={s.field}>
      <span className={s.fieldBox} data-labelled={label ? "" : undefined}>
        {label ? <span className={s.fieldLabel}>{label}</span> : null}
        {prefix}
        <input
          className={s.input}
          value={value}
          placeholder={placeholder ?? label}
          inputMode={inputMode}
          maxLength={maxLength}
          autoFocus={autoFocus}
          autoComplete={autoComplete ?? "off"}
          aria-label={label ?? placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
        {suffix}
      </span>
      {hint ? <span className={s.fieldHint}>{hint}</span> : null}
    </label>
  );
}

export function BackButton({ onClick, label = "Back" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" className={s.iconBtn} onClick={onClick} aria-label={label}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 12H5M11 18l-6-6 6-6" />
      </svg>
    </button>
  );
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className={s.iconBtn} onClick={onClick} aria-label="Close">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}

export function Chevron({ open }: { open?: boolean }) {
  return (
    <svg
      className={s.chevron}
      data-open={open || undefined}
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function Check({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function UploadIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3l6 6h-4v6h-4V9H6l6-6Zm-7 15h14v3H5v-3Z" />
    </svg>
  );
}

export function FileIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 2.8h8l4.2 4.2v14.2H6z" />
      <path d="M14 2.8V7h4.2M9 12h6M9 15.5h6" strokeLinecap="round" />
    </svg>
  );
}

export function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M4 6h16M9 6V4h6v2M6.5 6l1 14h9l1-14M10 10v6M14 10v6" />
    </svg>
  );
}

export function CalendarIcon() {
  return (
    <svg className={s.fieldIcon} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" strokeLinecap="round" />
    </svg>
  );
}

export function Flag() {
  return (
    <svg className={s.fieldIcon} width="22" height="15" viewBox="0 0 22 15" aria-hidden="true">
      <rect width="22" height="15" rx="2" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((y) => (
        <rect key={y} y={y * 1.07} width="22" height="1.15" fill="#d22f27" />
      ))}
      <rect width="10" height="8" fill="#1e50a0" />
    </svg>
  );
}

/* ---------------------------------------------------------------- brand */

export function SuperPlus({ size = 56 }: { size?: number }) {
  return (
    <span className={s.superPlus} style={{ fontSize: size }}>
      Super<span>+</span>
    </span>
  );
}

export function SuperDotCom() {
  return (
    <span className={s.superCom}>
      <svg width="10" height="14" viewBox="0 0 10 14" aria-hidden="true">
        <path d="M6.5 0L0 8h4l-1.5 6L10 5.5H5.8L6.5 0Z" fill="#E5007E" />
      </svg>
      <b>Super</b>.com
    </span>
  );
}

/* --------------------------------------------------------- illustration */

/** The scalloped check badge every success screen opens on. */
export function Badge() {
  const points = Array.from({ length: 24 }, (_, i) => {
    const r = i % 2 ? 22 : 26;
    const a = (i / 24) * Math.PI * 2;
    return `${40 + r * Math.cos(a)},${40 + r * Math.sin(a)}`;
  }).join(" ");
  return (
    <span className={s.badge} aria-hidden="true">
      <svg width="80" height="80" viewBox="0 0 80 80">
        <polygon points={points} fill="#1a1a1a" transform="translate(-2 2)" />
        <polygon points={points} fill="#E5007E" strokeLinejoin="round" />
        <path d="M29 40.5l7.5 7.5L52 32.5" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/** The phone-and-coins drawing on the location reward screens. */
export function CoinsArt() {
  return (
    <div className={s.coinsArt} aria-hidden="true">
      <svg viewBox="0 0 300 175" width="100%" height="100%">
        <g opacity="0.55" stroke="#fff" strokeWidth="18">
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <line key={i} x1="150" y1="88" x2={150 + 260 * Math.cos(a)} y2={88 + 260 * Math.sin(a)} />;
          })}
        </g>
        <path d="M206 132c18-8 44-6 70 8l24 35H180z" fill="#4F46E5" />
        <path d="M160 120c14-10 34-12 54-4l-6 30c-18 8-38 6-52-4z" fill="#A5673F" />
        <g transform="rotate(-24 130 90)">
          <rect x="98" y="30" width="62" height="112" rx="10" fill="#1a1a1a" />
          <rect x="103" y="36" width="52" height="100" rx="6" fill="#FFB8DD" />
          <circle cx="129" cy="80" r="16" fill="#F7B500" stroke="#E08A00" strokeWidth="3" />
          <text x="129" y="86" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff">$</text>
        </g>
        {[
          [70, 120, 15],
          [92, 62, 12],
          [176, 40, 13],
          [62, 150, 11],
        ].map(([x, y, r], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={r} fill="#F7B500" stroke="#E08A00" strokeWidth="2.5" />
            <text x={x} y={y + r * 0.38} textAnchor="middle" fontSize={r * 1.1} fontWeight="700" fill="#fff">$</text>
          </g>
        ))}
        <path d="M60 40l4 8 8 4-8 4-4 8-4-8-8-4 8-4z" fill="#4F46E5" />
        <path d="M222 70l6 2M216 56l6-4M212 86l7 4" stroke="#1a1a1a" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="50" cy="90" r="3" fill="#E5007E" />
        <rect x="240" y="96" width="12" height="4" rx="2" fill="#38BDF8" transform="rotate(30 246 98)" />
      </svg>
    </div>
  );
}

/** A stand-in for the app's welcome illustration — a pile of deals. */
export function DealsArt() {
  return (
    <div className={s.dealsArt} aria-hidden="true">
      <svg viewBox="0 0 300 200" width="100%" height="100%">
        <rect x="150" y="20" width="110" height="160" rx="10" fill="#fff" stroke="#E5007E" strokeWidth="4" />
        <rect x="160" y="34" width="90" height="56" rx="6" fill="#FFD6EC" />
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => (
            <rect key={`${r}${c}`} x={162 + c * 30} y={100 + r * 26} width="24" height="20" rx="4" fill={(r + c) % 2 ? "#F9A8D4" : "#E0E7FF"} />
          )),
        )}
        <rect x="40" y="96" width="70" height="90" rx="10" fill="#93C5FD" stroke="#1a1a1a" strokeWidth="3" />
        <path d="M58 96V82h34v14" fill="none" stroke="#1a1a1a" strokeWidth="3" />
        <path d="M52 120h46M52 140h46M52 160h46" stroke="#1a1a1a" strokeWidth="2" opacity="0.4" />
        <circle cx="105" cy="62" r="38" fill="#E5007E" stroke="#1a1a1a" strokeWidth="3" />
        <circle cx="94" cy="58" r="4" fill="#1a1a1a" />
        <circle cx="114" cy="58" r="4" fill="#1a1a1a" />
        <path d="M94 72c6 6 14 6 20 0" stroke="#1a1a1a" strokeWidth="3" fill="none" strokeLinecap="round" />
        {[
          [30, 50, -20, "SALE"],
          [128, 120, 18, "DEAL"],
          [250, 14, 12, "$"],
        ].map(([x, y, r, t]) => (
          <g key={String(t)} transform={`rotate(${r} ${x} ${y})`}>
            <rect x={Number(x) - 18} y={Number(y) - 9} width="36" height="18" rx="3" fill="#E5007E" />
            <text x={x} y={Number(y) + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">{t}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function AppIcon({ size = 96 }: { size?: number }) {
  return (
    <span className={s.appIcon} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="56%" height="56%">
        <path d="M15.5 1L4 14h7l-2.5 9L20 9.5h-7.3L15.5 1Z" fill="#fff" />
      </svg>
    </span>
  );
}
