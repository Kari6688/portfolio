"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import KnowledgeMap, { type ComposerApi, type KnowledgeMapProps } from "../KnowledgeMap";
import { uid } from "../store";
import type { Card, PhotoCard } from "../types";
import PhotoView from "./PhotoView";
import { putPhoto } from "./photoStore";
import { resizeImage, type Resized } from "./resizeImage";
import styles from "../knowledge.module.css";

/**
 * Day 22 — the knowledge map, with photos.
 *
 * Something noticed out in the world goes on the same canvas as the
 * links and quotes: take a photo or pick one, give it a few words, and
 * it lands as a card you can drag next to whatever it reminded you of.
 * Tap the picture to see it full size.
 *
 * On a phone the one Photo button offers the camera or the library
 * (that is what the system sheet for an image input does); on a
 * desktop it picks a file, and a picture can also be pasted or dropped
 * onto the map.
 */

type Pending = Resized & { url: string };

export default function PhotoMap({
  moreActions,
  onOpenCard,
  ...props
}: Omit<KnowledgeMapProps, "composerActions" | "onOpenCard" | "onFiles"> & {
  /** Buttons a later day adds beside the photo one (day 24's microphone). */
  moreActions?: (api: ComposerApi) => ReactNode;
  /** Opening a card that is not a photo. */
  onOpenCard?: (card: Card) => void;
}) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [viewing, setViewing] = useState<PhotoCard | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const captionRef = useRef<HTMLInputElement>(null);
  const apiRef = useRef<ComposerApi | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const clear = useCallback(() => {
    setPending(null);
    setCaption("");
    setError(null);
  }, []);

  // Each preview's URL goes when the preview does.
  useEffect(() => {
    if (!pending) return;
    return () => URL.revokeObjectURL(pending.url);
  }, [pending]);

  const take = useCallback(
    async (files: File[]) => {
      const file = files.find((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
      if (!file) return;
      setError(null);
      setBusy(true);
      try {
        const r = await resizeImage(file);
        setPending({ ...r, url: URL.createObjectURL(r.blob) });
        requestAnimationFrame(() => captionRef.current?.focus({ preventScroll: true }));
      } catch {
        setError("That picture could not be opened here. Try a JPEG or PNG.");
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const place = async () => {
    const api = apiRef.current;
    if (!pending || !api) return;
    const id = uid();
    setBusy(true);
    try {
      await putPhoto(id, pending.blob);
    } catch {
      setBusy(false);
      setError("This browser would not keep the photo. It may be in private mode or out of space.");
      return;
    }
    // A card's height, for finding it a spot: the picture at card width
    // (to the frame's cap), the label, a caption line or two.
    const h = Math.min(300, (216 * pending.height) / pending.width) + 44 + (caption.trim() ? 48 : 0);
    api.add({ kind: "photo", photoId: id, w: pending.width, h: pending.height, caption: caption.trim() || undefined }, h);
    setBusy(false);
    clear();
    buttonRef.current?.focus({ preventScroll: true });
  };

  const actions = (api: ComposerApi) => {
    apiRef.current = api;
    return (
      <>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            void take(files);
          }}
        />
        <button
          ref={buttonRef}
          type="button"
          className={styles.photoBtn}
          aria-label="Add a photo"
          title="Add a photo"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.2-1.8A1 1 0 0 1 9.5 4.8h5a1 1 0 0 1 .8.4L16.5 7h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="12.6" r="3.4" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>

        {moreActions?.(api)}

        {(pending || error) && (
          <div className={styles.photoPanel} role="group" aria-label="New photo">
            {pending && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.photoThumb} src={pending.url} alt="" />
                <input
                  ref={captionRef}
                  className={styles.titleInput}
                  value={caption}
                  maxLength={140}
                  placeholder="Add a caption (optional)"
                  aria-label="Caption, optional"
                  onChange={(e) => setCaption(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      void place();
                    }
                    if (e.key === "Escape") clear();
                  }}
                />
              </>
            )}
            {error && <p className={styles.photoError}>{error}</p>}
            <button type="button" className={`${styles.tool} bit`} onClick={clear}>
              {pending ? "Cancel" : "OK"}
            </button>
            {pending && (
              <button type="button" className={styles.save} disabled={busy} onClick={() => void place()}>
                Place
              </button>
            )}
          </div>
        )}
      </>
    );
  };

  return (
    <>
      <KnowledgeMap
        {...props}
        composerActions={actions}
        onFiles={(files) => void take(files)}
        onOpenCard={(c: Card) => (c.kind === "photo" ? setViewing(c) : onOpenCard?.(c))}
      />
      {viewing && <PhotoView card={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
