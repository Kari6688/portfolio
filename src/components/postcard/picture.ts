/**
 * The postcard as a picture: its front and its back side by side on the
 * desk, as one PNG, to send in a chat or keep, with no link.
 *
 * It is drawn from the card as it is on the page. Each piece is placed
 * by its layout box (offsetLeft and the rest), which the card's turns
 * and the envelope's tilt leave alone, so the card can be drawn in any
 * state, sealed in its envelope included. The stamps, the stitching and
 * the cloth are the page's own SVG, copied out; the photo is the page's
 * image; the words are set again in the same fonts.
 */

/** How wide each side is drawn, in pixels. */
const SIDE = 1000;
const PAD = 140;
const GAP = 120;

type Box = { x: number; y: number; w: number; h: number };

/* Where an element sits inside the face, by layout alone. */
function boxIn(el: HTMLElement, face: HTMLElement): Box {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== face) {
    x += n.offsetLeft;
    y += n.offsetTop;
    const p = n.offsetParent as HTMLElement | null;
    /* the face is positioned, so it is always somebody's offsetParent */
    if (p && p !== face && !face.contains(p)) break;
    n = p;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

/* An element's own CSS transform, about its own origin. */
function withTransform(ctx: CanvasRenderingContext2D, el: Element, b: Box, draw: () => void) {
  const cs = getComputedStyle(el);
  ctx.save();
  if (cs.transform && cs.transform !== "none") {
    const m = new DOMMatrix(cs.transform);
    const [ox, oy] = cs.transformOrigin.split(" ").map((v) => parseFloat(v) || 0);
    ctx.translate(b.x + ox, b.y + oy);
    ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    ctx.translate(-ox, -oy);
  } else {
    ctx.translate(b.x, b.y);
  }
  draw();
  ctx.restore();
}

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => ok(img);
    img.onerror = fail;
    img.src = src;
  });

/* A copy of an SVG on the page as an image, at the size it is drawn. */
async function svgImage(svg: SVGSVGElement, w: number, h: number, scale: number) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(Math.max(1, Math.round(w * scale))));
  copy.setAttribute("height", String(Math.max(1, Math.round(h * scale))));
  copy.removeAttribute("class");
  /* an SVG drawn as an image can't see the page's fonts or variables */
  const display = getComputedStyle(svg).getPropertyValue("--font-display").trim();
  const text = new XMLSerializer()
    .serializeToString(copy)
    .replace(/var\(--font-display\)/g, `${display ? `${display.replace(/"/g, "'")}, ` : ""}Helvetica, Arial, sans-serif`);
  const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
  try {
    return await load(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function roundRect(ctx: CanvasRenderingContext2D, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.arcTo(w, 0, w, h, r);
  ctx.arcTo(w, h, 0, h, r);
  ctx.arcTo(0, h, 0, 0, r);
  ctx.arcTo(0, 0, w, 0, r);
  ctx.closePath();
}

function stampShadow(ctx: CanvasRenderingContext2D, k: number) {
  ctx.shadowColor = "rgba(30, 20, 10, 0.28)";
  ctx.shadowBlur = 6 * k;
  ctx.shadowOffsetY = 3 * k;
}

/* Words broken into lines as the page breaks them, near enough. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/(\s+)/)) {
      const next = line + word;
      if (ctx.measureText(next).width <= width || !line.trim()) {
        line = next;
        /* a word longer than the line is broken where it must be */
        while (ctx.measureText(line).width > width && line.length > 1) {
          let cut = line.length - 1;
          while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > width) cut--;
          lines.push(line.slice(0, cut));
          line = line.slice(cut);
        }
      } else {
        lines.push(line.trimEnd());
        line = word.trimStart();
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

const valueOf = (el: Element | null) => (el ? ("value" in el ? String((el as HTMLInputElement).value) : el.textContent ?? "") : "");

async function drawFront(ctx: CanvasRenderingContext2D, face: HTMLElement, k: number) {
  const W = face.offsetWidth;
  const H = face.offsetHeight;
  const cs = getComputedStyle(face);
  ctx.fillStyle = cs.backgroundColor || "#f8f3e8";
  ctx.fillRect(0, 0, W, H);

  const photo = face.querySelector<HTMLImageElement>("img");
  if (photo?.currentSrc || photo?.src) {
    const img = photo.complete && photo.naturalWidth ? photo : await load(photo.currentSrc || photo.src);
    const b = boxIn(photo, face);
    const s = Math.max(b.w / img.naturalWidth, b.h / img.naturalHeight);
    const dw = img.naturalWidth * s;
    const dh = img.naturalHeight * s;
    const [px, py] = getComputedStyle(photo)
      .objectPosition.split(" ")
      .map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : 0.5));
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x, b.y, b.w, b.h);
    ctx.clip();
    ctx.drawImage(img, b.x + (b.w - dw) * px, b.y + (b.h - dh) * py, dw, dh);
    ctx.restore();
  }

  /* the stamps, in the order they were stuck down */
  for (const el of face.querySelectorAll<HTMLElement>("[data-stamp]")) {
    const svg = el.querySelector("svg");
    if (!svg) continue;
    const b = boxIn(el, face);
    const img = await svgImage(svg, b.w, b.h, k);
    withTransform(ctx, el, b, () => {
      stampShadow(ctx, k * 0.5);
      ctx.drawImage(img, 0, 0, b.w, b.h);
    });
  }
}

async function drawBack(ctx: CanvasRenderingContext2D, face: HTMLElement, k: number) {
  const W = face.offsetWidth;
  const H = face.offsetHeight;
  const cs = getComputedStyle(face);
  ctx.fillStyle = cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)" ? cs.backgroundColor : "#f8f3e8";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.3, H * 0.2, 0, W * 0.3, H * 0.2, W * 1.1);
  glow.addColorStop(0, "rgba(255, 255, 255, 0.6)");
  glow.addColorStop(0.6, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  /* the stitched border round the edge */
  const border = face.querySelector<SVGSVGElement>("[data-border]");
  if (border) ctx.drawImage(await svgImage(border, W, H, k), 0, 0, W, H);

  /* the message, on its ruled lines */
  const msg = face.querySelector<HTMLElement>("[data-message]");
  if (msg) {
    const b = boxIn(msg, face);
    const m = getComputedStyle(msg);
    const size = parseFloat(m.fontSize);
    const lh = parseFloat(m.lineHeight) || size * 1.5;
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x, b.y, b.w, b.h);
    ctx.clip();
    ctx.fillStyle = "rgba(80, 60, 35, 0.16)";
    for (let y = b.y + lh; y <= b.y + b.h + 0.5; y += lh) ctx.fillRect(b.x, y - 1, b.w, 1);
    ctx.font = `${m.fontStyle} ${m.fontWeight} ${size}px ${m.fontFamily}`;
    ctx.fillStyle = m.color;
    ctx.textBaseline = "middle";
    wrap(ctx, valueOf(msg), b.w).forEach((line, i) => ctx.fillText(line, b.x, b.y + i * lh + lh / 2 + size * 0.04));
    ctx.restore();
  }

  /* the patch of cross stitch, bottom left */
  const lower = face.querySelector<HTMLElement>("[data-lower]");
  const cloth = lower?.querySelector<SVGSVGElement>("svg");
  if (lower && cloth) {
    const l = boxIn(lower, face);
    const lc = getComputedStyle(lower);
    const w = parseFloat(lc.gridTemplateColumns) || W * 0.34;
    const bottom = l.y + l.h - (parseFloat(lc.paddingBottom) || 0);
    const b = { x: l.x + (parseFloat(lc.paddingLeft) || 0), y: bottom - w, w, h: w };
    const img = await svgImage(cloth, w, w, k);
    withTransform(ctx, cloth, b, () => {
      ctx.shadowColor = "rgba(40, 30, 15, 0.16)";
      ctx.shadowBlur = 2 * k;
      ctx.shadowOffsetY = 1 * k;
      ctx.drawImage(img, 0, 0, w, w);
    });
  }

  /* who it is for */
  const label = face.querySelector<HTMLElement>("[data-to-label]");
  if (label) {
    const b = boxIn(label, face);
    const lc = getComputedStyle(label);
    const base = b.y + b.h - (parseFloat(lc.paddingBottom) || 0) - parseFloat(lc.fontSize) * 0.28;
    ctx.fillStyle = "rgba(80, 60, 35, 0.3)";
    ctx.fillRect(b.x, b.y + b.h - 1, b.w, 1);
    ctx.textBaseline = "alphabetic";
    ctx.font = `${lc.fontWeight} ${lc.fontSize} ${lc.fontFamily}`;
    ctx.fillStyle = lc.color;
    const track = parseFloat(lc.fontSize) * 0.14;
    let x = b.x;
    for (const ch of "TO") {
      ctx.fillText(ch, x, base);
      x += ctx.measureText(ch).width + track;
    }
    const to = label.querySelector<HTMLElement>("[data-to]");
    if (to) {
      const t = boxIn(to, face);
      const tc = getComputedStyle(to);
      ctx.font = `${tc.fontStyle} ${tc.fontWeight} ${tc.fontSize} ${tc.fontFamily}`;
      ctx.fillStyle = tc.color;
      ctx.fillText(valueOf(to).trim(), t.x, base);
    }
  }
  ctx.fillStyle = "rgba(80, 60, 35, 0.3)";
  for (const r of face.querySelectorAll<HTMLElement>("[data-rule]")) {
    const b = boxIn(r, face);
    ctx.fillRect(b.x, b.y, b.w, Math.max(1, b.h));
  }
}

/** The card's front and back, side by side on the desk, as a PNG. `onto` is the desk's colour, middle and edge. */
export async function postcardPicture(front: HTMLElement, back: HTMLElement, onto: [string, string] = ["#f6f2ea", "#e4ded2"]): Promise<Blob> {
  await document.fonts?.ready;
  const W = front.offsetWidth;
  const H = front.offsetHeight;
  const k = SIDE / W;
  const cw = SIDE;
  const ch = Math.round(H * k);
  const canvas = document.createElement("canvas");
  canvas.width = PAD * 2 + cw * 2 + GAP;
  canvas.height = PAD * 2 + ch;
  const ctx = canvas.getContext("2d")!;

  const desk = ctx.createRadialGradient(canvas.width / 2, canvas.height * 0.45, 0, canvas.width / 2, canvas.height * 0.45, canvas.width * 0.7);
  desk.addColorStop(0, onto[0]);
  desk.addColorStop(1, onto[1]);
  ctx.fillStyle = desk;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const sides: [HTMLElement, typeof drawFront, number][] = [
    [front, drawFront, PAD],
    [back, drawBack, PAD + cw + GAP],
  ];
  for (const [face, draw, left] of sides) {
    ctx.save();
    ctx.translate(left, PAD);
    /* the card's shadow on the desk */
    ctx.save();
    ctx.shadowColor = "rgba(40, 30, 15, 0.22)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = "#f8f3e8";
    roundRect(ctx, cw, ch, 0.014 * cw);
    ctx.fill();
    ctx.restore();
    roundRect(ctx, cw, ch, 0.014 * cw);
    ctx.clip();
    ctx.scale(k, k);
    await draw(ctx, face, k);
    ctx.restore();
  }

  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("no picture"))), "image/png"));
}

/**
 * Hands the picture on: to the share sheet on a phone (Messages, mail and
 * the rest), and as a download everywhere else. Resolves false if the
 * person closed the share sheet without sending it.
 */
export async function sharePicture(blob: Blob, name: string): Promise<boolean> {
  const file = new File([blob], `${name}.png`, { type: "image/png" });
  const touch = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "A postcard for you" });
      return true;
    } catch (e) {
      if ((e as Error).name === "AbortError") return false;
      /* no share sheet after all: fall through to a download */
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}
