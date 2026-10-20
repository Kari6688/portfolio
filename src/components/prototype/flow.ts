/*
  The Rebates 2.0 post-onboarding flow, Figma node 426:2656 in the 2026
  portfolio file. One partner offer, a three-screen signup, then four
  rewards that add up to the $25 welcome offer — each earned on its own
  task and each landing back on the same progress screen.
*/

export type ScreenId =
  | "offer"
  | "declined"
  | "landing"
  | "account"
  | "otp"
  | "card"
  | "success"
  | "store"
  | "appWelcome"
  | "appPhone"
  | "appInterests"
  | "locIntro"
  | "locPush"
  | "locWhileUsing"
  | "locAlways"
  | "locDone"
  | "receipt"
  | "end";

export type Task = "signup" | "app" | "location" | "receipt";

export const tasks: {
  id: Task;
  reward: number;
  todo: string;
  done: string;
  cta: string;
  start: ScreenId;
}[] = [
  { id: "signup", reward: 5, todo: "Sign up for Super+", done: "Signed up for Super+", cta: "Sign up", start: "landing" },
  { id: "app", reward: 5, todo: "Download the Super.com app", done: "Downloaded the Super.com app", cta: "Get the Super.com app", start: "store" },
  { id: "location", reward: 5, todo: "Turn on location rewards", done: "Turned on location rewards", cta: "Turn on location rewards", start: "locIntro" },
  { id: "receipt", reward: 10, todo: "Upload a receipt", done: "Uploaded a receipt", cta: "Upload a receipt", start: "receipt" },
];

export type ReceiptError = "unrecognized" | "unsupported" | "size";

export type Form = {
  firstName: string;
  lastName: string;
  phone: string;
  otp: string;
  email: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
  zip: string;
  appPhone: string;
  interests: string[];
  merchant: string;
  date: string;
  amount: string;
  file: { name: string; size: number } | null;
  fileError: ReceiptError | null;
};

export const emptyForm: Form = {
  firstName: "",
  lastName: "",
  phone: "",
  otp: "",
  email: "",
  cardNumber: "",
  expiry: "",
  cvv: "",
  zip: "",
  appPhone: "",
  interests: [],
  merchant: "",
  date: "",
  amount: "",
  file: null,
  fileError: null,
};

/** What "Fill for me" puts into each form screen. */
export const demoFill: Partial<Record<ScreenId, Partial<Form>>> = {
  account: { firstName: "Jenny", lastName: "Doe", phone: "(555) 555-1234" },
  otp: { otp: "482913" },
  card: {
    email: "jenny.doe@email.com",
    cardNumber: "4242 4242 4242 4242",
    expiry: "08/29",
    cvv: "123",
    zip: "10001",
  },
  appPhone: { appPhone: "(555) 555-1234" },
  receipt: {
    merchant: "Target",
    date: "10/18/2026",
    amount: "$50.00",
    file: { name: "10902.jpg", size: 1_840_000 },
    fileError: null,
  },
};

/** One line under the phone, so nobody is left guessing what a field wants. */
export const hints: Partial<Record<ScreenId, string>> = {
  offer: "A post-checkout offer on a partner's confirmation page.",
  landing: "Scroll the page — the benefits and FAQs open and close.",
  account: "Any name and a 10-digit number will do.",
  otp: "Any six digits work.",
  card: "Nothing is charged. Any 16-digit number passes.",
  store: "The existing App Store download, before the app's own onboarding.",
  appInterests: "Pick up to three.",
  locPush: "Flip the switch, then continue.",
  locWhileUsing: "Tap “Allow While Using App”.",
  locAlways: "Tap “Always”.",
  receipt: "Upload any image or PDF, or use “Fill for me”.",
};

export const digits = (v: string) => v.replace(/\D/g, "");

export function formatPhone(v: string) {
  const d = digits(v).slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

export function formatCard(v: string) {
  return digits(v).slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function formatExpiry(v: string) {
  const d = digits(v).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

export function formatDate(v: string) {
  const d = digits(v).slice(0, 8);
  if (d.length > 4) return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
  if (d.length > 2) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return d;
}

export function formatAmount(v: string) {
  const clean = v.replace(/[^\d.]/g, "");
  return clean ? `$${clean}` : "";
}
