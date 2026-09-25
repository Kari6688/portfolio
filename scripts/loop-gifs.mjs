#!/usr/bin/env node
/*
  Force every GIF under public/ to loop for ever.

  A GIF's loop count is not a property of the <img> that shows it — it is
  baked into the file, in a Netscape application extension block, and a
  browser obeys whatever is written there. An export that says "loop: 1"
  plays once and freezes on its last frame, and no amount of CSS or markup
  will start it again. This rewrites that block (or inserts one, for a file
  that has none) so the count is 0, which the format defines as endless.

  Nothing else in the file is touched: the frames, their timings, the
  palettes and the dithering are the bytes the designer exported. Run it
  after adding a GIF:

      node scripts/loop-gifs.mjs
*/
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const NETSCAPE = Buffer.from("NETSCAPE2.0", "ascii");
/* 0x21 extension, 0xFF application, 0x0B label length, the label, then a
   3-byte sub-block: 0x01, loop count low, loop count high — then the
   terminator. */
const LOOP_BLOCK = Buffer.from([
  0x21, 0xff, 0x0b,
  ...NETSCAPE,
  0x03, 0x01, 0x00, 0x00,
  0x00,
]);

/** Where the blocks begin: past the header, the screen descriptor and any
 *  global colour table. */
function headerEnd(buf) {
  const packed = buf[10];
  const hasGlobalTable = (packed & 0x80) !== 0;
  const tableBytes = hasGlobalTable ? 3 * 2 ** ((packed & 0x07) + 1) : 0;
  return 13 + tableBytes;
}

function forceLoop(file) {
  const buf = readFileSync(file);
  if (buf.subarray(0, 3).toString("ascii") !== "GIF") return "not a GIF";

  const at = buf.indexOf(NETSCAPE);
  if (at !== -1) {
    /* 'NETSCAPE2.0' is followed by the sub-block length and its id, then
       the two count bytes. */
    const lo = at + NETSCAPE.length + 2;
    if (buf[lo] === 0 && buf[lo + 1] === 0) return "already endless";
    const was = buf[lo] | (buf[lo + 1] << 8);
    buf[lo] = 0;
    buf[lo + 1] = 0;
    writeFileSync(file, buf);
    return `looped ${was} -> endless`;
  }

  const cut = headerEnd(buf);
  writeFileSync(
    file,
    Buffer.concat([buf.subarray(0, cut), LOOP_BLOCK, buf.subarray(cut)]),
  );
  return "had no loop block — inserted one";
}

function* gifs(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* gifs(path);
    else if (extname(name).toLowerCase() === ".gif") yield path;
  }
}

let found = 0;
for (const file of gifs("public")) {
  found += 1;
  console.log(`${file}: ${forceLoop(file)}`);
}
console.log(found ? `\n${found} GIF(s).` : "No GIFs under public/.");
