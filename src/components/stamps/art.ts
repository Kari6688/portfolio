/**
 * The four faces, after real station stamps.
 *
 *   Shibuya   the Tokyu Shibuya stamp: Hachikō's face over two trains
 *             nose to nose, the name set big and a banner under it
 *   Osaka     the JR Osaka stamp: the Central Public Hall on
 *             Nakanoshima, the river with a boat on it, ginkgo trees
 *             either side, a ring of lettering and stars
 *   Okayama   the JR Okayama stamp: the black castle on a cloud over
 *             Kōrakuen — clipped shrubs, the pond, the bridge, a crane
 *   Kamakura  the Kamakura station stamp: Wakamiya-ōji in April, the
 *             torii at the end of it under the cherry trees
 *
 * Latin lettering only. One colour, `currentColor`, so the same drawing
 * is the label on a handle, every print of it and any ink. Knockouts are
 * masks rather than paper-coloured fills, so a print over another print
 * shows through where it should.
 *
 * Each drawing takes a uid because masks, patterns and text paths are
 * found by id, and forty prints of one stamp on a page must not share
 * them.
 */

export type StampDesign = {
  id: string;
  name: string;
  /** The drawing, 200 × 200. */
  art: (uid: string) => string;
};

const LAT = `font-family="'Helvetica Neue',Helvetica,Arial,sans-serif" font-weight="700"`;
const COND = `font-family="'Avenir Next Condensed','Helvetica Neue',Arial Narrow,Arial,sans-serif" font-weight="700"`;
const C = `fill="currentColor"`;
const S = (w: number) =>
  `fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const f = (n: number) => n.toFixed(2);

/** A circle as a path, starting at `from` degrees, for text to run on. */
const arc = (r: number, from: number, to: number, cw: boolean) => {
  const p = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${f(100 + r * Math.cos(a))},${f(100 + r * Math.sin(a))}`;
  };
  const sweep = Math.abs(to - from) > 180 ? 1 : 0;
  return `M ${p(from)} A ${r},${r} 0 ${sweep} ${cw ? 1 : 0} ${p(to)}`;
};

const star = (cx: number, cy: number, r: number) =>
  `<path d="${range(10)
    .map((i) => {
      const a = ((-90 + i * 36) * Math.PI) / 180;
      const rr = i % 2 ? r * 0.42 : r;
      return `${i ? "L" : "M"}${f(cx + rr * Math.cos(a))},${f(cy + rr * Math.sin(a))}`;
    })
    .join(" ")} Z"/>`;

const onRing = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [100 + r * Math.cos(a), 100 + r * Math.sin(a)] as const;
};

/* ------------------------------------------------------------ Shibuya */

const train = `
  <path d="M41,88 Q43,79 62,78 Q81,79 83,88 L85,124 Q62,131 39,124 Z"/>
  <path d="M55,78 Q62,73 69,78"/>
  <path d="M62,73 V69 M58,69 H66"/>
  <rect x="49" y="82.5" width="26" height="4.5" rx="1"/>
  <path d="M45,91 H79 L80,111 Q62,114 44,111 Z"/>
  <path d="M55,91 V112"/>
  <circle cx="47.5" cy="117" r="2"/><circle cx="76.5" cy="117" r="2"/>
  <path d="M41,121 Q62,126 84,121"/>
  <path d="M83,88 L101,101 M85,124 L101,123 M84,117 L101,117"/>
  <path d="M87,96 V110 M91,99 V112 M95,102 V113 M99,104 V114"/>`;

const shibuya: StampDesign = {
  id: "shibuya",
  name: "Shibuya",
  art: (u) => `
  <defs>
    <mask id="k-${u}" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
      <rect width="200" height="200" fill="#fff"/>
      <text x="100" y="180.5" font-size="10.5" textLength="74" lengthAdjust="spacingAndGlyphs" text-anchor="middle" fill="#000" transform="rotate(-4 100 176)" ${COND}>SHIBUYA STATION</text>
    </mask>
  </defs>
  <circle cx="100" cy="100" r="94" ${S(3)}/>
  <g ${S(1.7)}>
    <path d="M84,41 Q84,30 92,29.5 L108,29.5 Q116,30 116,41 L116,59 Q116,70 100,71 Q84,70 84,59 Z"/>
    <path d="M85.5,37 L88.5,21.5 L97,29.5"/>
    <path d="M109,29.5 Q118,23 123.5,30.5 Q126,39 119,40.5 Q115.5,40.5 115.5,35"/>
    <path d="M100,55.5 V58.2 M100,58.2 Q97,61.5 94.5,59.5 M100,58.2 Q103,61.5 105.5,59.5" stroke-width="1.3"/>
    <path d="M86,66 L79,84 M114,66 L121,84"/>
    <path d="M86.5,69.5 Q100,78 113.5,69.5" stroke-width="3"/>
  </g>
  <g ${C}>
    <path d="M87.6,27.5 L89,23.5 L93.4,28.4 Z"/>
    <circle cx="93" cy="46" r="1.8"/><circle cx="107" cy="46" r="1.8"/>
    <path d="M96.8,51.6 L103.2,51.6 L100,55.6 Z"/>
  </g>
  <g ${S(1.6)}>${train}</g>
  <g ${S(1.6)} transform="translate(200 -4) scale(-1 1)">${train}</g>
  <text x="100" y="149" font-size="25" textLength="104" lengthAdjust="spacingAndGlyphs" text-anchor="middle" ${C} ${COND}>SHIBUYA</text>
  <text x="100" y="163" font-size="12" textLength="76" lengthAdjust="spacingAndGlyphs" text-anchor="middle" ${C} ${COND}>HACHIKO EXIT</text>
  <g mask="url(#k-${u})" ${C}>
    <rect x="58" y="168" width="84" height="16" transform="rotate(-4 100 176)"/>
  </g>`,
};

/* -------------------------------------------------------------- Osaka */

const ginkgo = (x: number, y: number, r: number, s: number) =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
    <path d="M0,0 L-10,-13 Q-6,-19 0,-17.5 Q6,-19 10,-13 Z"/>
    <path d="M0,0 L0,9" fill="none" stroke="currentColor" stroke-width="1.4"/>
  </g>`;

const osakaStars = [171, 180, 189, 351, 0, 9]
  .map((deg) => {
    const [x, y] = onRing(80.5, deg);
    return star(x, y, 5.2);
  })
  .join("");

const osaka: StampDesign = {
  id: "osaka",
  name: "Osaka",
  art: (u) => `
  <defs>
    <clipPath id="c-${u}"><circle cx="100" cy="100" r="66"/></clipPath>
    <path id="ta-${u}" d="${arc(75, 196, 344, true)}"/>
    <path id="tb-${u}" d="${arc(86, 162, 18, false)}"/>
    <mask id="k-${u}" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
      <rect width="200" height="200" fill="#fff"/>
            <g stroke="#000" stroke-width="1" fill="none">
        <path d="M108,124.2 L145,128.4"/>
      </g>
    </mask>
  </defs>
  <circle cx="100" cy="100" r="95" ${S(4)}/>
  <circle cx="100" cy="100" r="66.5" ${S(2.4)}/>
  <text font-size="10" ${C} ${LAT}><textPath href="#ta-${u}" startOffset="50%" text-anchor="middle" textLength="184" lengthAdjust="spacingAndGlyphs">CITY OF WATER · GINKGO AVENUE</textPath></text>
  <text font-size="10" ${C} ${LAT}><textPath href="#tb-${u}" startOffset="50%" text-anchor="middle" textLength="196" lengthAdjust="spacingAndGlyphs">KYOTO LINE · KOBE LINE · OSAKA</textPath></text>
  <g ${C}>${osakaStars}</g>
  <g clip-path="url(#c-${u})">
    <g ${S(1.5)}>
      <rect x="60" y="66" width="18" height="44"/>
      <rect x="122" y="66" width="18" height="44"/>
      <path d="M60,66 Q69,52 78,66 M122,66 Q131,52 140,66"/>
      <path d="M69,56 V46 M131,56 V46"/>
      <path d="M78,110 V86 H122 V110"/>
      <path d="M80,86 V72 Q100,44 120,72 V86"/>
      <path d="M86,86 V75 Q100,55 114,75 V86"/>
      <path d="M100,62 V86 M100,74 L90,80 M100,74 L110,80 M100,74 L93,68 M100,74 L107,68"/>
      <path d="M76,88.5 H124" stroke-width="2.4"/>
      <path d="M85,92 V108 M92.5,92 V108 M100,92 V108 M107.5,92 V108 M115,92 V108"/>
      <path d="M64,74 h10 v8 h-10 z M126,74 h10 v8 h-10 z M64,90 h10 v10 h-10 z M126,90 h10 v10 h-10 z"/>
      <path d="M56,110.5 H144 M52,114 H148"/>
      <path d="M70,118 L58,170 M84,118 L80,170 M116,118 L120,170 M130,118 L142,170"/>
      <path d="M44,170 Q42,120 50,92 Q54,72 46,50 M50,92 Q60,74 64,44 M48,110 Q36,96 32,78"/>
      <path d="M156,170 Q158,120 150,92 Q146,72 154,50 M150,92 Q140,74 136,44 M152,110 Q164,96 168,78"/>
    </g>
    <g ${C}>
      <circle cx="69" cy="45" r="1.8"/><circle cx="131" cy="45" r="1.8"/>
      <path d="M38,128 Q70,119 100,125 Q130,131 160,126 L160,132 Q130,138 100,132 Q70,126 38,135 Z"/>
      <path d="M104,120 L148,125 L145,132 L107,128 Z" mask="url(#k-${u})"/>
      ${ginkgo(78, 150, -18, 1)}
      ${ginkgo(104, 160, 8, 1.15)}
      ${ginkgo(58, 146, -40, 0.8)}
      <circle cx="48" cy="40" r="2.2"/><circle cx="60" cy="52" r="1.6"/><circle cx="148" cy="44" r="2"/><circle cx="140" cy="58" r="1.6"/>
    </g>
  </g>`,
};

/* ------------------------------------------------------------ Okayama */

const shrub = (cx: number, cy: number, r: number, u: string) =>
  `<path d="M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy} Z" fill="url(#d-${u})" stroke="currentColor" stroke-width="1.6"/>`;

const okayama: StampDesign = {
  id: "okayama",
  name: "Okayama",
  art: (u) => `
  <defs>
    <clipPath id="c-${u}"><circle cx="100" cy="100" r="71"/></clipPath>
    <pattern id="d-${u}" patternUnits="userSpaceOnUse" width="4.2" height="4.2">
      <circle cx="2.1" cy="2.1" r="0.95" fill="currentColor"/>
    </pattern>
    <path id="ta-${u}" d="${arc(80, 193, 347, true)}"/>
    <path id="tb-${u}" d="${arc(88, 160, 20, false)}"/>
  </defs>
  <circle cx="100" cy="100" r="95" ${S(3.2)}/>
  <circle cx="100" cy="100" r="71.5" ${S(2.4)}/>
  <text font-size="12" letter-spacing="1.6" ${C} ${LAT}><textPath href="#ta-${u}" startOffset="50%" text-anchor="middle">SANYO MAIN LINE · OKAYAMA</textPath></text>
  <text font-size="8.6" letter-spacing="1.3" ${C} ${LAT}><textPath href="#tb-${u}" startOffset="50%" text-anchor="middle">KORAKUEN GARDEN &amp; OKAYAMA CASTLE</textPath></text>
  <g ${S(1.5)}>
    <path d="M10,94 H27 M10,100 H27 M10,106 H27"/>
    <path d="M173,94 H190 M173,100 H190 M173,106 H190"/>
  </g>
  <g clip-path="url(#c-${u})">
    <g ${C}>
      <path d="M83,47 L92,39 H108 L117,47 Z"/>
      <path d="M74,61 L84,52 H116 L126,61 Z"/>
      <path d="M64,77 L76,68 H124 L136,77 Z"/>
      <path d="M97,39 L100,33 L103,39 Z"/>
      <path d="M92,61 L100,54.5 L108,61 Z" fill="none" stroke="currentColor" stroke-width="1"/>
    </g>
    <g ${S(1)}>
      ${range(6).map((i) => `<path d="M${90 + i * 4},47 V52"/>`).join("")}
      ${range(10).map((i) => `<path d="M${82 + i * 4},61 V68"/>`).join("")}
      ${range(13).map((i) => `<path d="M${76 + i * 4},77 V92"/>`).join("")}
    </g>
    <g ${S(1.6)}>
      <path d="M72,77 V92 M128,77 V92"/>
      <path d="M52,104 q2,-9 10,-7 q2,-10 11,-6 q4,-8 12,-2 q5,-6 11,0 q6,-7 12,0 q6,-6 11,1 q8,-3 9,6 q8,0 8,8"/>
      <path d="M48,54 q1,-6 7,-5 q3,-7 10,-3 q6,-2 7,4 q5,1 4,5 z"/>
      ${range(6).map((i) => `<path d="M${36 + i * 3.6},${72 - i * 2} V122"/>`).join("")}
      <path d="M30,136 Q100,126 172,134"/>
      <path d="M80,152 Q100,138 120,152"/>
      <path d="M84,150 V154 M92,145.5 V151 M100,144 V150 M108,145.5 V151 M116,150 V154"/>
      <path d="M40,160 q5,-2.5 10,0 t10,0 t10,0 M124,160 q5,-2.5 10,0 t10,0 t10,0 M76,168 q5,-2.5 10,0 t10,0 t10,0 t10,0"/>
    </g>
    ${shrub(56, 128, 13, u)}
    ${shrub(80, 132, 15, u)}
    ${shrub(104, 120, 12, u)}
    ${shrub(66, 112, 10, u)}
    <g ${S(1.6)}>
      <path d="M124,128 Q132,119 146,121 Q156,123 161,134 Q150,131 142,135 Q130,138 124,128 Z"/>
      <path d="M150,128 L158,132 M146,130 L154,135" stroke-width="1.1"/>
      <path d="M138,124 Q130,102 136,84"/>
      <path d="M137,82 L143,71"/>
      <path d="M140,138 V162 M145,137 V162"/>
      <path d="M146,126 Q152,130 156,136" stroke-width="1.2"/>
    </g>
    <circle cx="136.5" cy="82.5" r="2.6" ${C}/>
  </g>`,
};

/* ----------------------------------------------------------- Kamakura */

const blossom = (x: number, y: number, r: number) =>
  `<g transform="translate(${x} ${y})">${range(5)
    .map((i) => {
      const a = ((i * 72 - 90) * Math.PI) / 180;
      return `<circle cx="${f(Math.cos(a) * r * 0.55)}" cy="${f(Math.sin(a) * r * 0.55)}" r="${f(r * 0.48)}"/>`;
    })
    .join("")}</g>`;

/** A scalloped canopy: bumps along an ellipse. */
const canopy = (cx: number, cy: number, rx: number, ry: number, n: number) => {
  const pts = range(n + 1).map((i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
  return `M${f(pts[0][0])},${f(pts[0][1])} ${pts
    .slice(1)
    .map(([x, y]) => `A${f(rx * 0.24)},${f(ry * 0.24)} 0 0 1 ${f(x)},${f(y)}`)
    .join(" ")} Z`;
};

const kamakura: StampDesign = {
  id: "kamakura",
  name: "Kamakura",
  art: (u) => `
  <defs>
    <clipPath id="c-${u}"><circle cx="100" cy="100" r="90"/></clipPath>
    <mask id="k-${u}" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
      <rect width="200" height="200" fill="#fff"/>
      <g transform="rotate(-8 62 62)" fill="#000">
        <text x="62" y="58" font-size="17" letter-spacing="1" text-anchor="middle" ${LAT}>APRIL</text>
        <text x="62" y="70" font-size="6.4" textLength="44" lengthAdjust="spacingAndGlyphs" text-anchor="middle" ${LAT}>WAKAMIYA-OJI</text>
      </g>
    </mask>
  </defs>
  <circle cx="100" cy="100" r="93" ${S(4.5)}/>
  <g clip-path="url(#c-${u})">
    <g ${S(1.6)}>
      <path d="${canopy(152, 62, 34, 30, 11)}"/>
      <path d="M150,170 Q146,120 152,92 M152,110 Q164,100 170,84 M150,126 Q138,112 132,96"/>
      <path d="${canopy(40, 96, 20, 16, 8)}"/>
      <path d="M30,170 Q34,130 40,112 M36,130 Q26,122 22,112"/>
      <path d="M40,168 L96,122 M180,156 L124,122"/>
      <path d="M60,166 L98,128 M162,160 L122,128"/>
    </g>
    <g ${C}>
      <path d="M82,86 Q110,79 138,86 L138,91 Q110,85 82,91 Z"/>
      <rect x="88" y="97" width="44" height="3.2"/>
      <rect x="94" y="89" width="4" height="35"/>
      <rect x="122" y="89" width="4" height="35"/>
      <rect x="108" y="90" width="4" height="7"/>
      <g mask="url(#k-${u})">
        <rect x="36" y="36" width="52" height="40" transform="rotate(-8 62 62)"/>
      </g>
      ${blossom(118, 46, 4)}${blossom(132, 34, 3.2)}${blossom(170, 40, 3.6)}${blossom(160, 86, 3)}
      ${blossom(176, 70, 3)}${blossom(138, 70, 3.4)}${blossom(30, 92, 3)}${blossom(48, 104, 2.6)}
      ${blossom(100, 60, 2.2)}${blossom(88, 112, 2)}${blossom(160, 120, 2.4)}
    </g>
    <g ${S(1.5)}>
      ${range(6)
        .map((i) => {
          const x = 48 + i * 7.5;
          const y = 152 - i * 5;
          const r = 6 - i * 0.6;
          return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;
        })
        .join("")}
      ${range(5)
        .map((i) => {
          const x = 164 - i * 7.5;
          const y = 148 - i * 4.4;
          const r = 5.4 - i * 0.6;
          return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;
        })
        .join("")}
    </g>
    <text x="100" y="175" font-size="9.5" textLength="84" lengthAdjust="spacingAndGlyphs" text-anchor="middle" ${C} ${LAT}>KAMAKURA STA.</text>
  </g>`,
};

export const designs: StampDesign[] = [shibuya, osaka, okayama, kamakura];

/* -------------------------------------------------------------- Inks */

export type Ink = { id: string; name: string; hex: string };

export const inks: Ink[] = [
  { id: "vermilion", name: "Vermilion", hex: "#d8361c" },
  { id: "indigo", name: "Indigo", hex: "#1f3f7a" },
  { id: "pine", name: "Pine", hex: "#2e7a58" },
  { id: "plum", name: "Plum", hex: "#5d3880" },
  { id: "black", name: "Black", hex: "#211e1c" },
];
