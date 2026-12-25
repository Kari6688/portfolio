import { hash, makeField, scales, type Scene } from "../stage";
import { makeSchool } from "../school";

const WORD = "Karima";

/**
 * Her name across the whole foot of the page, and the koi swimming
 * behind it: the letters are the window you see them through.
 */
export function nameScene(): Scene {
  const field = makeField();
  const letters = makeField();
  const school = makeSchool();
  let inside = new Float32Array(0);

  return {
    resize(s) {
      school.resize(s);
      letters.begin(s);
      const { ctx } = letters;
      ctx.fillStyle = "#fff";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.font = `500 100px ${s.fonts.text}`;
      const m = ctx.measureText(WORD);
      const wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      const tall = m.actualBoundingBoxAscent;
      const scale = Math.min((s.W * 0.95) / wide, (s.H * 0.86) / tall);
      ctx.font = `500 ${100 * scale}px ${s.fonts.text}`;
      ctx.fillText(
        WORD,
        (s.W - wide * scale) / 2 + m.actualBoundingBoxLeft * scale,
        (s.H + tall * scale) / 2,
      );
      inside = new Float32Array(s.cols * s.rows);
      letters.read(s, (i, cover) => (inside[i] = cover));
    },
    step: (s, dt) => school.step(s, dt),
    press: (_s, x, y) => school.startle(x, y),
    paint(s, t) {
      for (let r = 0; r < s.rows; r++) {
        for (let c = 0; c < s.cols; c++) {
          const k = r * s.cols + c;
          const heat = s.heat[k];
          const light = Math.sin(c * 0.07 + r * 0.16 + t * 0.6) * Math.sin(c * 0.03 - r * 0.1 - t * 0.4);
          if (inside[k] > 0.3) {
            s.tone[k] = Math.max(
              (0.42 + light * 0.1) * Math.min(1, inside[k] + 0.2),
              heat * (0.7 + hash(c, r) * 0.3),
            );
          } else if (heat > 0.3) {
            s.tone[k] = (heat - 0.25) * 0.35;
          }
        }
      }
      field.begin(s);
      school.draw(field.ctx);
      field.read(s, (i, cover, blue) => {
        if (cover < 0.2) return;
        const seen = inside[i] > 0.3;
        s.tone[i] = seen ? Math.max(0.5, scales(cover, i, s.cols)) : 0.05;
        s.blue[i] = seen && blue > 0.5 ? 1 : 0;
      });
    },
  };
}
