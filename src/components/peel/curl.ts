import type { Pt } from "./geometry";

/*
  The real page, curled.

  Where the browser has HTML-in-Canvas (Chrome 157+), the sheet's own DOM
  is moved inside a <canvas content="drawable"> and uploaded as a WebGL
  texture on every `paint` event. A grid laid over the page is bent round
  a cylinder in the vertex shader, so the corner rolls instead of creasing
  flat. No three.js: one program, one mesh, one texture.

  Everywhere else (WebKit, Firefox) the flat fold in PeelStage stays as it
  is, which is also what the server renders.
*/

type DrawableCanvas = HTMLCanvasElement & {
  content: string;
  requestPaint(): void;
  updateElementGeometry(el: Element, opts: { canvasTransform: DOMMatrix }): void;
  getElementImageDefaultSize(el: Element): { width: number; height: number };
};

type DrawableGL = WebGL2RenderingContext & {
  texElementSubImage2D(
    target: number,
    level: number,
    x: number,
    y: number,
    el: Element,
  ): void;
};

export function supportsCurl(): boolean {
  if (typeof document === "undefined") return false;
  const c = document.createElement("canvas") as DrawableCanvas;
  c.setAttribute("content", "drawable");
  if (c.content !== "drawable") return false;
  if (typeof c.updateElementGeometry !== "function") return false;
  /* Moving the page in with appendChild would restart every running CSS
     animation and video on it; moveBefore keeps them. */
  if (typeof (Element.prototype as { moveBefore?: unknown }).moveBefore !== "function") {
    return false;
  }
  const gl = c.getContext("webgl2") as DrawableGL | null;
  return !!gl && typeof gl.texElementSubImage2D === "function";
}

const VERT = `#version 300 es
in vec2 aPos;
uniform vec2 uSize;
uniform vec2 uAxis;
uniform vec2 uNormal;
uniform float uRadius;
out vec2 vUv;
out float vFacing;
out float vCurl;
out float vFlat;
void main() {
  vec2 p = aPos;
  vFlat = 0.0;
  vUv = p / uSize;
  float s = dot(p - uAxis, uNormal);
  float z = 0.0;
  vFacing = 1.0;
  vCurl = 0.0;
  if (s > 0.0) {
    float r = uRadius;
    float arc = 3.14159265 * r;
    vec2 base = p - uNormal * s;
    if (s < arc) {
      float t = s / r;
      p = base + uNormal * (r * sin(t));
      z = r * (1.0 - cos(t));
      vFacing = cos(t);
      vCurl = t / 3.14159265;
    } else {
      p = base - uNormal * (s - arc);
      z = 2.0 * r;
      vFacing = -1.0;
      vCurl = 1.0;
      vFlat = s - arc;
    }
  }
  vec2 clip = vec2(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0);
  gl_Position = vec4(clip, -z / 4000.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in float vFacing;
in float vCurl;
in float vFlat;
uniform sampler2D uTex;
uniform vec3 uBack;
out vec4 outColor;
void main() {
  vec4 front = texture(uTex, vUv);
  if (vFacing >= 0.0) {
    // Light rakes across the roll: brighter as the paper turns towards it,
    // shading off as it turns away.
    float shade = mix(1.0, 0.78, pow(1.0 - vFacing, 1.6) * step(0.001, vCurl));
    float sheen = smoothstep(0.30, 0.0, abs(vFacing - 0.55)) * 0.10 * step(0.001, vCurl);
    outColor = vec4(front.rgb * shade + sheen, 1.0);
  } else {
    // The reverse of the sheet, with the print showing faintly through.
    float ink = dot(front.rgb, vec3(0.299, 0.587, 0.114));
    vec3 back = mix(uBack, uBack * ink, 0.06);
    // Shadowed where it rolls under, brightest where it lies back over
    // the page, then falling off towards the free edge.
    float roll = mix(0.80, 1.0, smoothstep(0.0, 1.0, clamp(-vFacing, 0.0, 1.0)));
    float away = 1.0 - 0.12 * smoothstep(0.0, 700.0, vFlat);
    outColor = vec4(back * roll * away, 1.0);
  }
}`;

/*
  Shadows, as one full-canvas quad drawn after the page and depth-tested
  against it, so it lands on the flat sheet and the uncovered ground but
  never on the curled paper above them:
  - past the roll, onto the page it has uncovered;
  - round the folded-over flap, onto the sheet it lies on. A point on the
    sheet is under the flap when its pre-image (the point of the page that
    folds onto it) is on the page; its distance outside the page is how
    far it is from the flap's edge.
*/
const SHADOW_VERT = `#version 300 es
in vec2 aPos;
uniform vec2 uSize;
out vec2 vPx;
void main() {
  vPx = aPos;
  gl_Position = vec4(aPos.x / uSize.x * 2.0 - 1.0, 1.0 - aPos.y / uSize.y * 2.0, -0.00002, 1.0);
}`;

const SHADOW_FRAG = `#version 300 es
precision highp float;
in vec2 vPx;
uniform vec2 uAxis;
uniform vec2 uNormal;
uniform float uRadius;
uniform float uStrength;
uniform vec2 uSize;
out vec4 outColor;
float outside(vec2 p) {
  vec2 d = max(-p, p - uSize);
  return length(max(d, 0.0));
}
void main() {
  float r = uRadius;
  float s = dot(vPx - uAxis, uNormal);
  float a = 0.0;
  if (s > r) {
    float u = s - r;
    a = 0.34 * exp(-u / 26.0) + 0.12 * exp(-u / 140.0);
  } else if (s <= 0.0) {
    // Lit from the upper left, so the flap's shadow falls down and right
    // of it, and spreads as the flap stands higher off the page.
    vec2 q = vPx - vec2(2.0, 3.0) * (0.4 + r / 40.0);
    float sq = dot(q - uAxis, uNormal);
    vec2 pre = q + uNormal * (3.14159265 * r - 2.0 * sq);
    float d = sq <= 0.0 ? outside(pre) : 0.0;
    float soft = 3.0 + min(r, 40.0) * 0.35;
    a = 0.30 * exp(-d / soft) + 0.06 * exp(-d / (soft * 2.5));
    // Contact shade where the roll meets the sheet.
    a = max(a, 0.22 * exp(s / (r * 0.5)));
  }
  a *= uStrength;
  if (a < 0.002) discard;
  outColor = vec4(vec3(0.086, 0.078, 0.118) * a, a);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
  }
  return sh;
}

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) ?? "link");
  }
  return p;
}

const hexToRgb = (hex: string): [number, number, number] => {
  const m = hex.trim().replace("#", "");
  const n = parseInt(m.length === 3 ? m.replace(/./g, "$&$&") : m, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export type CurlRenderer = {
  /** Lay the mesh over a page of this many CSS pixels. */
  resize(w: number, h: number): void;
  /** Draw the page with its top-right corner lifted to `p`. */
  draw(p: Pt | null): void;
  destroy(): void;
};

export function createCurl(
  canvas: HTMLCanvasElement,
  page: HTMLElement,
  onLost: () => void,
  onFirstFrame: () => void,
): CurlRenderer {
  const cv = canvas as DrawableCanvas;
  const gl = cv.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
    depth: true,
  }) as DrawableGL;

  const prog = program(gl, VERT, FRAG);
  const shadowProg = program(gl, SHADOW_VERT, SHADOW_FRAG);
  const u = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
  const U = {
    size: u(prog, "uSize"),
    axis: u(prog, "uAxis"),
    normal: u(prog, "uNormal"),
    radius: u(prog, "uRadius"),
    tex: u(prog, "uTex"),
    back: u(prog, "uBack"),
  };
  const S = {
    size: u(shadowProg, "uSize"),
    axis: u(shadowProg, "uAxis"),
    normal: u(shadowProg, "uNormal"),
    radius: u(shadowProg, "uRadius"),
    strength: u(shadowProg, "uStrength"),
  };

  const meshVao = gl.createVertexArray()!;
  const meshBuf = gl.createBuffer()!;
  const meshIdx = gl.createBuffer()!;
  const quadVao = gl.createVertexArray()!;
  const quadBuf = gl.createBuffer()!;
  let indexCount = 0;

  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let texW = 0;
  let texH = 0;
  let hasImage = false;

  const back = hexToRgb(
    getComputedStyle(canvas).getPropertyValue("--paper-back") || "#fcfcfb",
  );

  let w = 0;
  let h = 0;
  let corner: Pt | null = null;
  let lost = false;

  const buildMesh = () => {
    /* Fine enough that a roll a few dozen pixels across stays round at
       any angle, capped so a long phone page stays a cheap draw. */
    const cell = Math.max(3, Math.ceil(Math.sqrt((w * h) / 120000)));
    const cols = Math.max(2, Math.ceil(w / cell));
    const rows = Math.max(2, Math.ceil(h / cell));
    const verts = new Float32Array((cols + 1) * (rows + 1) * 2);
    let k = 0;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        verts[k++] = (i / cols) * w;
        verts[k++] = (j / rows) * h;
      }
    }
    const idx = new Uint32Array(cols * rows * 6);
    k = 0;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = j * (cols + 1) + i;
        const b = a + 1;
        const c = a + cols + 1;
        const d = c + 1;
        idx[k++] = a; idx[k++] = c; idx[k++] = b;
        idx[k++] = b; idx[k++] = c; idx[k++] = d;
      }
    }
    indexCount = idx.length;
    gl.bindVertexArray(meshVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, meshBuf);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, meshIdx);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);

    gl.bindVertexArray(quadVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, w, 0, 0, h, w, h]), gl.STATIC_DRAW);
    const qloc = gl.getAttribLocation(shadowProg, "aPos");
    gl.enableVertexAttribArray(qloc);
    gl.vertexAttribPointer(qloc, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  };

  const upload = () => {
    const size = cv.getElementImageDefaultSize(page);
    const tw = Math.max(1, Math.ceil(size.width));
    const th = Math.max(1, Math.ceil(size.height));
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (tw !== texW || th !== texH) {
      texW = tw;
      texH = th;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, page);
    hasImage = true;
    /* Hit testing and focus rings follow the page where it lies flat. The
       rolled corner is covered by the drag handle anyway. */
    cv.updateElementGeometry(page, { canvasTransform: new DOMMatrix() });
  };

  /*
    The corner at `p` becomes a roll. The flat fold puts its crease on the
    perpendicular bisector of corner→p; the roll's axis sits half a turn of
    the cylinder further in, so the corner still lands on `p` once it has
    gone round. Radius grows with the pull, so a dog-ear is a tight curl
    and a turn is a loose one.
  */
  const rollFor = (p: Pt) => {
    const cx = w - p.x;
    const cy = 0 - p.y;
    const D = Math.hypot(cx, cy);
    if (D < 0.5) return null;
    const n = { x: cx / D, y: cy / D };
    const r = Math.max(10, Math.min(90, D * 0.16));
    const a = (D + Math.PI * r) / 2;
    return { axis: { x: w - n.x * a, y: -n.y * a }, n, r };
  };

  const render = () => {
    if (lost || !w || !h) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!hasImage) return;

    const roll = corner ? rollFor(corner) : null;
    const axis = roll ? roll.axis : { x: w * 4, y: 0 };
    const n = roll ? roll.n : { x: 1, y: 0 };
    const r = roll ? roll.r : 1;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.useProgram(prog);
    gl.uniform2f(U.size, w, h);
    gl.uniform2f(U.axis, axis.x, axis.y);
    gl.uniform2f(U.normal, n.x, n.y);
    gl.uniform1f(U.radius, r);
    gl.uniform3f(U.back, back[0], back[1], back[2]);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(U.tex, 0);
    gl.bindVertexArray(meshVao);
    gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_INT, 0);

    if (roll) {
      gl.depthMask(false);
      gl.useProgram(shadowProg);
      gl.uniform2f(S.size, w, h);
      gl.uniform2f(S.axis, axis.x, axis.y);
      gl.uniform2f(S.normal, n.x, n.y);
      gl.uniform1f(S.radius, r);
      gl.uniform1f(S.strength, Math.min(1, 0.45 + r / 40));
      gl.bindVertexArray(quadVao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true);
    }

    gl.bindVertexArray(null);
  };

  const onPaint = () => {
    if (lost) return;
    const first = !hasImage;
    upload();
    render();
    if (first) onFirstFrame();
  };
  const onLostCtx = (e: Event) => {
    e.preventDefault();
    lost = true;
    onLost();
  };
  canvas.addEventListener("paint", onPaint);
  canvas.addEventListener("webglcontextlost", onLostCtx);

  return {
    resize(nw, nh) {
      if (nw === w && nh === h) return;
      w = nw;
      h = nh;
      const max = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
      const dpr = Math.min(window.devicePixelRatio || 1, max / Math.max(w, h, 1));
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      buildMesh();
      cv.requestPaint();
    },
    draw(p) {
      corner = p;
      render();
    },
    destroy() {
      canvas.removeEventListener("paint", onPaint);
      canvas.removeEventListener("webglcontextlost", onLostCtx);
      gl.deleteTexture(tex);
      gl.deleteProgram(prog);
      gl.deleteProgram(shadowProg);
    },
  };
}
