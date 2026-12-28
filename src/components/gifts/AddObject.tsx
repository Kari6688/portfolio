"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { GeistSans } from "geist/font/sans";
import { ArrowLeft, Link2, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/playground/ui/button";
import { Input } from "@/components/playground/ui/input";
import { categories, type Category, type Gift } from "@/data/gifts";
import { Picture } from "./GiftGuide";
import "./gifts-ui.css";

type List = "objects" | "wishlist";
type Draft = {
  href: string;
  name: string;
  maker: string;
  image: string;
  /** the cut-out of `image`, when its background came away */
  cutout: string;
  price: string;
  category: Category;
  list: List;
};

const field =
  "h-10 rounded-lg border-transparent bg-muted text-[15px] shadow-none focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-foreground/10";

/**
 * Add a thing from a link. Paste a shop's product page and it is read
 * (name, brand, photo, price) into a card you can correct, give a
 * category and a list, and save. Behind a passcode; see
 * src/lib/objects/auth.ts.
 */
export default function AddObject({
  signedIn,
  ready,
  list: startList,
}: {
  signedIn: boolean;
  /** passcode and store both set up in Vercel */
  ready: { auth: boolean; store: boolean };
  list: List;
}) {
  const router = useRouter();
  const [authed, setAuthed] = useState(signedIn);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"" | "auth" | "read" | "save">("");
  /* the photo being cut out, if any; the form stays usable meanwhile */
  const [cutting, setCutting] = useState("");
  /* keep the shop's photo as it is instead of the cut-out */
  const [original, setOriginal] = useState(false);
  const [cutNote, setCutNote] = useState("");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [url, setUrl] = useState("");
  const linkRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (authed) linkRef.current?.focus();
  }, [authed]);

  const blank = (href = ""): Draft => ({
    href,
    name: "",
    maker: "",
    image: "",
    cutout: "",
    price: "",
    category: "Everyday",
    list: startList,
  });

  async function signIn(e: FormEvent) {
    e.preventDefault();
    setBusy("auth");
    setError("");
    const res = await fetch("/api/objects/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ passcode: code }),
    });
    setBusy("");
    if (res.ok) setAuthed(true);
    else
      setError(
        ((await res.json().catch(() => ({}))) as { error?: string }).error ??
          "That didn't work.",
      );
  }

  /** Take the photo's background away, in the background. */
  async function cut(image: string) {
    setCutNote("");
    setOriginal(false);
    setDraft((d) => (d ? { ...d, cutout: "" } : d));
    if (!image) return;
    setCutting(image);
    try {
      const res = await fetch("/api/objects/cutout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: image }),
      });
      const out = (await res.json()) as { image?: string; error?: string };
      setDraft((d) =>
        d && d.image === image ? { ...d, cutout: out.image ?? "" } : d,
      );
      if (!out.image) setCutNote(out.error ?? "");
    } catch {
      setCutNote("Couldn't cut the photo out.");
    }
    setCutting((c) => (c === image ? "" : c));
  }

  async function read(link: string) {
    const href = link.trim();
    if (!href) return;
    setBusy("read");
    setError("");
    try {
      const res = await fetch(
        `/api/objects/unfurl?url=${encodeURIComponent(href)}`,
      );
      const p = (await res.json()) as {
        error?: string;
        name?: string;
        brand?: string;
        image?: string;
        price?: number;
        url?: string;
      };
      if (p.error) setError(p.error);
      setDraft({
        ...blank(href),
        ...(draft ? { category: draft.category, list: draft.list } : {}),
        href: p.url ?? href,
        name: p.name ?? "",
        maker: p.brand ?? "",
        image: p.image ?? "",
        cutout: "",
        price: p.price ? String(p.price) : "",
      });
      void cut(p.image ?? "");
    } catch {
      setError("Couldn't reach the page. Fill it in by hand.");
      setDraft(blank(href));
    }
    setBusy("");
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy("save");
    setError("");
    const price = Number(draft.price.replace(/[^0-9.]/g, ""));
    const res = await fetch("/api/objects/items", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...draft,
        image: draft.cutout && !original ? draft.cutout : draft.image,
        price: price > 0 ? price : null,
      }),
    });
    if (!res.ok) {
      setBusy("");
      setError(
        ((await res.json().catch(() => ({}))) as { error?: string }).error ??
          "Couldn't save.",
      );
      return;
    }
    router.push(draft.list === "wishlist" ? "/wishlist" : "/objects");
    router.refresh();
  }

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [k]: v } : d));
  const useCut = !!draft?.cutout && !original;
  const preview: Gift | null = draft
    ? {
        id: "draft",
        name: draft.name || "Untitled",
        maker: draft.maker,
        category: draft.category,
        price: null,
        image: (useCut ? draft.cutout : draft.image) || undefined,
        fit: useCut ? "contain" : "photo",
      }
    : null;

  return (
    <main className={`gx ${GeistSans.variable} min-h-svh w-full`}>
      <div className="mx-auto flex min-h-svh max-w-md flex-col px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <nav className="flex h-12 items-center">
          <Link
            href={startList === "wishlist" ? "/wishlist" : "/objects"}
            className="-ml-1 inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />{" "}
            {startList === "wishlist" ? "Wishlist" : "My objects"}
          </Link>
        </nav>

        <h1 className="mt-6 text-2xl font-medium tracking-tight">
          add a thing
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Paste a link to the product.
        </p>

        {!ready.auth || !ready.store ? (
          <p className="mt-8 rounded-xl bg-muted p-4 text-sm leading-relaxed text-muted-foreground">
            Adding isn&rsquo;t switched on yet: the site still needs{" "}
            {!ready.store && "its database"}
            {!ready.store && !ready.auth && " and "}
            {!ready.auth && "a passcode"} in Vercel.
          </p>
        ) : !authed ? (
          <form onSubmit={signIn} className="mt-8 flex flex-col gap-3">
            <Input
              type="password"
              autoComplete="current-password"
              placeholder="Passcode"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className={field}
              autoFocus
            />
            <Button
              type="submit"
              className="h-10 cursor-pointer rounded-lg"
              disabled={!code || busy === "auth"}
            >
              {busy === "auth" ? (
                <Loader2 className="animate-spin" />
              ) : (
                "Sign in"
              )}
            </Button>
          </form>
        ) : (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void read(url);
              }}
              className="relative mt-8"
            >
              <Link2 className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={linkRef}
                type="url"
                inputMode="url"
                placeholder="https://"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onPaste={(e) => {
                  const t = e.clipboardData.getData("text");
                  if (/^https?:\/\//i.test(t.trim())) {
                    e.preventDefault();
                    setUrl(t.trim());
                    void read(t);
                  }
                }}
                className={`${field} pr-20 pl-9`}
              />
              <Button
                type="submit"
                size="sm"
                variant="ghost"
                className="absolute top-1/2 right-1 -translate-y-1/2 cursor-pointer rounded-md"
                disabled={!url || busy === "read"}
              >
                {busy === "read" ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  "Read"
                )}
              </Button>
            </form>
            {!draft && (
              <button
                type="button"
                onClick={() => setDraft(blank(url))}
                className="mt-3 cursor-pointer self-start text-[13px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                or fill it in by hand
              </button>
            )}

            {error && (
              <p className="mt-3 text-[13px] text-muted-foreground">{error}</p>
            )}

            {draft && preview && (
              <form
                onSubmit={save}
                className="mt-6 flex animate-in flex-col gap-5 duration-300 fade-in slide-in-from-bottom-2"
              >
                <div className="mx-auto flex w-40 flex-col items-center gap-2">
                  <div className="relative w-full">
                    <Picture
                      gift={preview}
                      className={`transition-opacity duration-300 ${cutting ? "opacity-40" : ""}`}
                    />
                    {cutting && (
                      <span className="absolute inset-0 grid place-items-center">
                        <Loader2 className="size-5 animate-spin text-muted-foreground" />
                      </span>
                    )}
                  </div>
                  <p
                    className="min-h-4 text-center text-xs text-muted-foreground"
                    aria-live="polite"
                  >
                    {cutting ? (
                      "Taking the background away…"
                    ) : draft.cutout ? (
                      <button
                        type="button"
                        onClick={() => setOriginal((o) => !o)}
                        className="cursor-pointer underline-offset-4 hover:text-foreground hover:underline"
                      >
                        {original
                          ? "Use the cut-out"
                          : "Keep the original photo"}
                      </button>
                    ) : (
                      cutNote
                    )}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="col-span-2 flex flex-col gap-1.5 text-[13px] text-muted-foreground">
                    Name
                    <Input
                      value={draft.name}
                      onChange={(e) => set("name", e.target.value)}
                      className={field}
                      required
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-[13px] text-muted-foreground">
                    Brand
                    <Input
                      value={draft.maker}
                      onChange={(e) => set("maker", e.target.value)}
                      className={field}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-[13px] text-muted-foreground">
                    Price
                    <Input
                      inputMode="decimal"
                      placeholder="$"
                      value={draft.price}
                      onChange={(e) => set("price", e.target.value)}
                      className={field}
                    />
                  </label>
                  <label className="col-span-2 flex flex-col gap-1.5 text-[13px] text-muted-foreground">
                    Photo link
                    <Input
                      type="url"
                      placeholder="https://"
                      value={draft.image}
                      onChange={(e) =>
                        setDraft((d) =>
                          d ? { ...d, image: e.target.value, cutout: "" } : d,
                        )
                      }
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v && v !== cutting && !draft.cutout) void cut(v);
                      }}
                      className={field}
                    />
                  </label>
                </div>

                <Choice
                  label="Category"
                  value={draft.category}
                  options={categories.filter(
                    (c) => c !== "Spaces" && c !== "Books",
                  )}
                  onChange={(v) => set("category", v)}
                />
                <Choice
                  label="Goes on"
                  value={draft.list}
                  options={["objects", "wishlist"] as const}
                  names={{ objects: "My objects", wishlist: "Wishlist" }}
                  onChange={(v) => set("list", v)}
                />

                <Button
                  type="submit"
                  className="mt-2 h-11 cursor-pointer rounded-lg"
                  disabled={!draft.name.trim() || busy === "save" || !!cutting}
                >
                  {busy === "save" ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    "Save"
                  )}
                </Button>
              </form>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function Choice<T extends string>({
  label,
  value,
  options,
  names,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  names?: Partial<Record<T, string>>;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0">
      <legend className="mb-1.5 p-0 text-[13px] text-muted-foreground">
        {label}
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={o === value}
            onClick={() => onChange(o)}
            className={`cursor-pointer rounded-full px-3.5 py-2 text-[13px] leading-none transition-colors ${o === value ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground"}`}
          >
            {names?.[o] ?? o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
