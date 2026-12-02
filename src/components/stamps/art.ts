/**
 * The four faces, drawn as eki stamps are.
 *
 * Every staffed station in Japan keeps a rubber stamp by the ticket gate:
 * a frame, the station's name in kanji knocked out of a solid band, and a
 * picture of whatever the place is known for. These follow that recipe
 * with each station's own landmark —
 *
 *   渋谷  Shibuya   Hachikō's paw over the scramble (JR East's own
 *                   Shibuya stamp is the paw)
 *   東京  Tokyo     the Marunouchi building, its two domes and the
 *                   red-brick front, opened 1914
 *   大阪  Osaka     the great vault roof over the platforms
 *   岡山  Okayama   a peach, for Momotarō: his 日本一 banner, the kibi
 *                   dango he paid his companions with, and the black
 *                   castle (烏城)
 *
 * One colour each, `currentColor`, so the same drawing is the label on a
 * handle, the guide on the page and every print of it in any ink. Knock-
 * outs are masks rather than paper-coloured fills, so a print laid over
 * another print shows through where it should.
 *
 * Each drawing takes a uid because masks and text paths are found by id,
 * and forty prints of the same stamp on one page must not share them.
 */

export type StampDesign = {
  id: string;
  name: string;
  kanji: string;
  /** The drawing, 200 × 200. */
  art: (uid: string) => string;
  /** The frame alone, for the dashed guide on the page. */
  outline: string;
};

const JP = `font-family="'Hiragino Mincho ProN','Yu Mincho','YuMincho','Noto Serif JP','Noto Serif CJK JP',serif" font-weight="700"`;
const LAT = `font-family="'Helvetica Neue',Helvetica,Arial,sans-serif" font-weight="700"`;
const C = `fill="currentColor"`;
const S = (w: number) => `fill="none" stroke="currentColor" stroke-width="${w}"`;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/* ------------------------------------------------------------ Shibuya */

const shibuyaPaw = `
  <ellipse cx="100" cy="86" rx="16" ry="13"/>
  <ellipse cx="82.5" cy="68" rx="5.5" ry="7.2" transform="rotate(-24 82.5 68)"/>
  <ellipse cx="94" cy="59.5" rx="5.6" ry="7.4" transform="rotate(-8 94 59.5)"/>
  <ellipse cx="106" cy="59.5" rx="5.6" ry="7.4" transform="rotate(8 106 59.5)"/>
  <ellipse cx="117.5" cy="68" rx="5.5" ry="7.2" transform="rotate(24 117.5 68)"/>`;

const shibuya: StampDesign = {
  id: "shibuya",
  name: "Shibuya",
  kanji: "渋谷",
  outline: `<circle cx="100" cy="100" r="95"/>`,
  art: (u) => `
  <defs>
    <clipPath id="c-${u}"><circle cx="100" cy="100" r="67"/></clipPath>
    <path id="ta-${u}" d="M 26,100 A 74,74 0 0 1 174,100"/>
    <path id="tb-${u}" d="M 21,100 A 79,79 0 0 0 179,100"/>
    <mask id="k-${u}" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
      <rect width="200" height="200" fill="#fff"/>
      <g fill="#000" stroke="#000" stroke-width="9">${shibuyaPaw}</g>
      <text x="100" y="132" font-size="23" letter-spacing="7" text-anchor="middle" fill="#000" ${JP}>渋谷駅</text>
    </mask>
  </defs>
  <circle cx="100" cy="100" r="95" ${S(5)}/>
  <circle cx="100" cy="100" r="88.5" ${S(1.6)}/>
  <circle cx="100" cy="100" r="68" ${S(2.4)}/>
  <text font-size="12.5" letter-spacing="2.4" ${C} ${LAT}><textPath href="#ta-${u}" startOffset="50%" text-anchor="middle">SHIBUYA STATION</textPath></text>
  <text font-size="9.5" letter-spacing="2.2" ${C} ${LAT}><textPath href="#tb-${u}" startOffset="50%" text-anchor="middle">HACHIKŌ EXIT · JY 20</textPath></text>
  <circle cx="18.5" cy="100" r="2.6" ${C}/>
  <circle cx="181.5" cy="100" r="2.6" ${C}/>
  <g clip-path="url(#c-${u})">
    <g mask="url(#k-${u})" ${C}>
      ${range(7).map((i) => `<rect x="${72.5 + i * 8.6}" y="35" width="4.6" height="12"/>`).join("")}
      ${range(5).map((i) => `<rect x="36" y="${55 + i * 8.6}" width="13" height="4.6"/>`).join("")}
      ${range(5).map((i) => `<rect x="151" y="${55 + i * 8.6}" width="13" height="4.6"/>`).join("")}
      <path d="M30,50 H56 Q62,50 62,44 V30" ${S(1.8)}/>
      <path d="M170,50 H144 Q138,50 138,44 V30" ${S(1.8)}/>
      <path d="M30,101 H58" ${S(1.8)}/>
      <path d="M170,101 H142" ${S(1.8)}/>
      <path d="M66,102 L80,96 M134,102 L120,96" ${S(1.4)}/>
      <rect x="0" y="108" width="200" height="31"/>
    </g>
    <g ${C}>${shibuyaPaw}</g>
    <text x="100" y="157" font-size="11.5" letter-spacing="3" text-anchor="middle" ${C} ${JP}>ハチ公口</text>
  </g>`,
};

/* -------------------------------------------------------------- Tokyo */

const dome = (cx: number) => `
  <rect x="${cx - 13}" y="80" width="26" height="14"/>
  <path d="M${cx - 15},81 Q${cx - 15},62 ${cx},60 Q${cx + 15},62 ${cx + 15},81 Z"/>
  <path d="M${cx},60 V52" ${S(1.5)}/>
  <circle cx="${cx}" cy="51" r="1.7"/>`;

const tokyoWindows = range(22)
  .map((i) => 25.5 + i * 7)
  .filter((x) => !(x > 80 && x < 117))
  .flatMap((x) => [
    `<rect x="${x}" y="98" width="2.8" height="6"/>`,
    `<rect x="${x}" y="109" width="2.8" height="6"/>`,
  ])
  .join("");

const tokyo: StampDesign = {
  id: "tokyo",
  name: "Tokyo",
  kanji: "東京",
  outline: `<rect x="6" y="16" width="188" height="168" rx="16"/>`,
  art: (u) => `
  <defs>
    <mask id="k-${u}" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
      <rect width="200" height="200" fill="#fff"/>
      <g fill="#000">
        ${tokyoWindows}
        <rect x="23" y="71" width="30" height="1.8"/>
        <rect x="147" y="71" width="30" height="1.8"/>
        <rect x="26" y="84" width="2.6" height="7"/><rect x="33" y="84" width="2.6" height="7"/><rect x="40" y="84" width="2.6" height="7"/><rect x="47" y="84" width="2.6" height="7"/>
        <rect x="150" y="84" width="2.6" height="7"/><rect x="157" y="84" width="2.6" height="7"/><rect x="164" y="84" width="2.6" height="7"/><rect x="171" y="84" width="2.6" height="7"/>
        <rect x="90" y="97" width="20" height="23" rx="2"/>
        <circle cx="100" cy="77" r="2.6"/>
        <text x="100" y="151" font-size="23" letter-spacing="9" text-anchor="middle" ${JP}>東京駅</text>
      </g>
    </mask>
  </defs>
  <rect x="6" y="16" width="188" height="168" rx="16" ${S(5)}/>
  <rect x="13" y="23" width="174" height="154" rx="11" ${S(1.6)}/>
  <text x="100" y="42" font-size="12" letter-spacing="3.4" text-anchor="middle" ${C} ${LAT}>TOKYO STATION</text>
  <circle cx="36" cy="38" r="2" ${C}/><circle cx="164" cy="38" r="2" ${C}/>
  <g mask="url(#k-${u})" ${C}>
    <rect x="21" y="92" width="158" height="28"/>
    <rect x="19" y="89" width="162" height="3.4"/>
    ${dome(38)}
    ${dome(162)}
    <rect x="83" y="82" width="34" height="10"/>
    <path d="M80,83 L100,69 L120,83 Z"/>
    <rect x="13" y="128" width="174" height="30"/>
  </g>
  <path d="M17,121.5 H183" ${S(2)}/>
  <text x="100" y="170.5" font-size="8.6" letter-spacing="2.6" text-anchor="middle" ${C} ${LAT}>MARUNOUCHI · EST. 1914</text>`,
};

/* -------------------------------------------------------------- Osaka */

const oct = (r: number) =>
  range(8)
    .map((k) => {
      const a = ((22.5 + 45 * k) * Math.PI) / 180;
      return `${(100 + r * Math.cos(a)).toFixed(2)},${(100 + r * Math.sin(a)).toFixed(2)}`;
    })
    .join(" ");

const osakaLattice = range(16)
  .flatMap((i) => {
    const x = 34 + i * 8;
    return [
      `<line x1="${x}" y1="44" x2="${x + 28}" y2="90"/>`,
      `<line x1="${x + 28}" y1="44" x2="${x}" y2="90"/>`,
    ];
  })
  .join("");

const tower = (x: number, y: number, w: number) =>
  range(Math.floor((118 - y) / 7))
    .flatMap((r) =>
      range(Math.floor((w - 4) / 6)).map(
        (c) =>
          `<rect x="${x + 3.5 + c * 6}" y="${y + 5 + r * 7}" width="3" height="3.6"/>`,
      ),
    )
    .join("");

const osaka: StampDesign = {
  id: "osaka",
  name: "Osaka",
  kanji: "大阪",
  outline: `<polygon points="${oct(96)}"/>`,
  art: (u) => `
  <defs>
    <clipPath id="c-${u}"><polygon points="${oct(88)}"/></clipPath>
    <clipPath id="r-${u}"><path d="M50,94 Q100,40 150,94 L150,96 Q100,56 50,96 Z"/></clipPath>
    <mask id="k-${u}" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
      <rect width="200" height="200" fill="#fff"/>
      <g fill="#000">
        ${tower(29, 68, 22)}
        ${tower(150, 62, 22)}
        <rect x="88" y="101" width="24" height="8" rx="2"/>
        <circle cx="91" cy="116" r="2"/><circle cx="109" cy="116" r="2"/>
        <rect x="98.8" y="112" width="2.4" height="9"/>
        <text x="100" y="153" font-size="23" letter-spacing="9" text-anchor="middle" ${JP}>大阪駅</text>
      </g>
      <g stroke="#000" stroke-width="1.3" clip-path="url(#r-${u})">${osakaLattice}</g>
    </mask>
  </defs>
  <polygon points="${oct(96)}" ${S(5)}/>
  <polygon points="${oct(88.5)}" ${S(1.6)}/>
  <text x="100" y="44" font-size="12" letter-spacing="3.2" text-anchor="middle" ${C} ${LAT}>OSAKA STATION</text>
  <g clip-path="url(#c-${u})">
    <g mask="url(#k-${u})" ${C}>
      <rect x="27" y="68" width="24" height="54"/>
      <rect x="148" y="62" width="24" height="60"/>
      <path d="M50,94 Q100,40 150,94 L150,100 Q100,56 50,100 Z"/>
      <rect x="54" y="92" width="3" height="30"/><rect x="143" y="92" width="3" height="30"/>
      <rect x="84" y="96" width="32" height="26" rx="7"/>
      <rect x="0" y="130" width="200" height="29"/>
    </g>
    <path d="M18,122.5 H182" ${S(2)}/>
    <path d="M60,122.5 L66,113 M140,122.5 L134,113" ${S(1.2)}/>
    <text x="100" y="172" font-size="8.6" letter-spacing="2.6" text-anchor="middle" ${C} ${LAT}>UMEDA · 梅田</text>
  </g>`,
};

/* ------------------------------------------------------------ Okayama */

const PEACH =
  "M100,12 C122,22 174,34 184,92 C192,142 150,176 100,176 C50,176 8,142 16,92 C26,34 78,22 100,12 Z";
const PEACH_IN = `transform="translate(100 96) scale(0.9) translate(-100 -96)"`;

const okayama: StampDesign = {
  id: "okayama",
  name: "Okayama",
  kanji: "岡山",
  outline: `<path d="${PEACH}"/>`,
  art: (u) => `
  <defs>
    <clipPath id="c-${u}"><path d="${PEACH}" ${PEACH_IN}/></clipPath>
    <mask id="k-${u}" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
      <rect width="200" height="200" fill="#fff"/>
      <g fill="#000">
        <rect x="64" y="101" width="3" height="4.5"/><rect x="71" y="101" width="3" height="4.5"/><rect x="78" y="101" width="3" height="4.5"/>
        <rect x="67" y="88.5" width="2.6" height="4"/><rect x="73" y="88.5" width="2.6" height="4"/>
        <rect x="69.5" y="76" width="2.6" height="3.6"/>
        <text x="128.5" y="79" font-size="13.5" text-anchor="middle" ${JP}>日</text>
        <text x="128.5" y="95" font-size="13.5" text-anchor="middle" ${JP}>本</text>
        <text x="128.5" y="111" font-size="13.5" text-anchor="middle" ${JP}>一</text>
        <text x="100" y="149" font-size="21" letter-spacing="8" text-anchor="middle" ${JP}>岡山駅</text>
      </g>
    </mask>
  </defs>
  <path d="M100,172 C86,184 62,192 42,186 C56,172 82,165 100,172 Z" ${C}/>
  <path d="M100,172 C114,184 138,192 158,186 C144,172 118,165 100,172 Z" ${C}/>
  <path d="${PEACH}" ${S(5)}/>
  <path d="${PEACH}" ${PEACH_IN} fill="none" stroke="currentColor" stroke-width="1.8"/>
  <path d="M100,12 C95,22 94,28 96,34" ${S(1.8)}/>
  <g clip-path="url(#c-${u})">
    <text x="100" y="52" font-size="11" letter-spacing="3.4" text-anchor="middle" ${C} ${LAT}>OKAYAMA</text>
    <g mask="url(#k-${u})" ${C}>
      <path d="M44,122 L50,109 H92 L98,122 Z"/>
      <rect x="57" y="99" width="28" height="10"/>
      <path d="M47,100.5 L53,94 H89 L95,100.5 Z"/>
      <rect x="61" y="86.5" width="20" height="8"/>
      <path d="M52,88 L58,81.5 H84 L90,88 Z"/>
      <rect x="65" y="74.5" width="12" height="7.5"/>
      <path d="M58,76 L64,68.5 H78 L84,76 Z"/>
      <rect x="69.5" y="63" width="3" height="6"/>
      <rect x="119" y="63" width="19" height="56"/>
      <rect x="0" y="128" width="200" height="27"/>
    </g>
    <path d="M140,58 V122" ${S(2.2)}/>
    <circle cx="140" cy="56" r="2.4" ${C}/>
    <path d="M116,62.5 H141" ${S(2)}/>
    <path d="M100,120 L113,68" ${S(1.5)}/>
    <circle cx="103.5" cy="105" r="5" ${C}/>
    <circle cx="106.6" cy="93" r="5" ${C}/>
    <circle cx="109.7" cy="81" r="5" ${C}/>
    <path d="M38,122.5 H162" ${S(2)}/>
    <text x="100" y="167" font-size="10" letter-spacing="3" text-anchor="middle" ${C} ${JP}>桃太郎</text>
  </g>`,
};

export const designs: StampDesign[] = [shibuya, tokyo, osaka, okayama];

/* -------------------------------------------------------------- Inks */

export type Ink = { id: string; name: string; jp: string; hex: string };

/** Traditional names for traditional colours. */
export const inks: Ink[] = [
  { id: "shu", name: "Vermilion", jp: "朱", hex: "#d8361c" },
  { id: "ai", name: "Indigo", jp: "藍", hex: "#1f3f7a" },
  { id: "matsuba", name: "Pine", jp: "松葉", hex: "#2e6a4c" },
  { id: "murasaki", name: "Purple", jp: "紫", hex: "#5d3880" },
  { id: "sumi", name: "Sumi", jp: "墨", hex: "#211e1c" },
];
