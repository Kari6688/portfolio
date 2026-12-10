/**
 * The surface of the pond.
 *
 * A height field on a grid a few pixels to a cell, stepped as the wave
 * equation with a nine-point Laplacian (so a ring stays a ring, not a
 * diamond), a little damping everywhere and a lot near the edges, so a
 * ripple dies into the bank instead of bouncing back off it.
 *
 * A touch is not one push but a press and a release over a fifth of a
 * second: the water goes down under the finger and comes back up, and
 * that is what sends out several rings, one after another, as real
 * ripples do.
 */
export class Wave {
  gw: number;
  gh: number;
  cell: number;
  a: Float32Array;
  b: Float32Array;
  damp: Float32Array;
  data: Uint8Array;
  sources: { x: number; y: number; s: number; r: number; t: number; T: number }[] = [];

  constructor(W: number, H: number) {
    this.cell = Math.max(2.6, Math.sqrt((W * H) / 110000));
    this.gw = Math.max(8, Math.ceil(W / this.cell) + 1);
    this.gh = Math.max(8, Math.ceil(H / this.cell) + 1);
    const n = this.gw * this.gh;
    this.a = new Float32Array(n);
    this.b = new Float32Array(n);
    this.damp = new Float32Array(n);
    this.data = new Uint8Array(n * 4);
    const edge = 10;
    for (let y = 0; y < this.gh; y++) {
      for (let x = 0; x < this.gw; x++) {
        const e = Math.min(x, y, this.gw - 1 - x, this.gh - 1 - y);
        const k = Math.min(1, e / edge);
        this.damp[y * this.gw + x] = 0.93 + (0.9935 - 0.93) * k * k;
      }
    }
  }

  /** A touch at (x, y), in CSS pixels. */
  poke(x: number, y: number, strength: number, radius: number, duration = 0.22) {
    this.sources.push({ x, y, s: strength, r: radius, t: 0, T: duration });
  }

  /* Push the water down (or up) under a soft disc. */
  private press(x: number, y: number, r: number, amount: number) {
    const c = this.cell;
    const gx = x / c;
    const gy = y / c;
    const gr = Math.max(1.5, r / c);
    const x0 = Math.max(1, Math.floor(gx - gr));
    const x1 = Math.min(this.gw - 2, Math.ceil(gx + gr));
    const y0 = Math.max(1, Math.floor(gy - gr));
    const y1 = Math.min(this.gh - 2, Math.ceil(gy + gr));
    for (let j = y0; j <= y1; j++) {
      for (let i = x0; i <= x1; i++) {
        const d = Math.hypot(i - gx, j - gy) / gr;
        if (d >= 1) continue;
        this.a[j * this.gw + i] += amount * 0.5 * (1 + Math.cos(Math.PI * d));
      }
    }
  }

  step(dt: number) {
    for (let k = this.sources.length - 1; k >= 0; k--) {
      const s = this.sources[k];
      const f0 = s.t / s.T;
      s.t += dt;
      const f1 = Math.min(1, s.t / s.T);
      /* Down, then back up past level, then still. */
      const shape = (f: number) => -Math.sin(f * Math.PI * 2) * (1 - f * 0.4);
      this.press(s.x, s.y, s.r, (shape(f1) - shape(f0)) * s.s);
      if (s.t >= s.T) this.sources.splice(k, 1);
    }

    const { a, b, damp, gw, gh } = this;
    const K = 0.3;
    for (let y = 1; y < gh - 1; y++) {
      let i = y * gw + 1;
      for (let x = 1; x < gw - 1; x++, i++) {
        const lap =
          (4 * (a[i - 1] + a[i + 1] + a[i - gw] + a[i + gw]) +
            (a[i - gw - 1] + a[i - gw + 1] + a[i + gw - 1] + a[i + gw + 1]) -
            20 * a[i]) /
          6;
        b[i] = (a[i] + (a[i] - b[i]) * damp[i] + K * lap) * (damp[i] > 0.99 ? 0.9995 : damp[i]);
      }
    }
    this.a = b;
    this.b = a;
  }

  /** Height at a point, in the field's own units. */
  height(x: number, y: number) {
    const i = Math.max(0, Math.min(this.gw - 1, Math.round(x / this.cell)));
    const j = Math.max(0, Math.min(this.gh - 1, Math.round(y / this.cell)));
    return this.a[j * this.gw + i];
  }

  /** Slope at a point: which way the water is leaning. */
  slope(x: number, y: number) {
    const i = Math.max(1, Math.min(this.gw - 2, Math.round(x / this.cell)));
    const j = Math.max(1, Math.min(this.gh - 2, Math.round(y / this.cell)));
    const k = j * this.gw + i;
    return [(this.a[k + 1] - this.a[k - 1]) * 0.5, (this.a[k + this.gw] - this.a[k - this.gw]) * 0.5];
  }

  /** Slope and height packed into bytes for the shader. */
  pack() {
    const { a, gw, gh, data } = this;
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const i = y * gw + x;
        const l = a[x > 0 ? i - 1 : i];
        const r = a[x < gw - 1 ? i + 1 : i];
        const u = a[y > 0 ? i - gw : i];
        const d = a[y < gh - 1 ? i + gw : i];
        const o = i * 4;
        data[o] = clamp(128 + (r - l) * 0.5 * 255);
        data[o + 1] = clamp(128 + (d - u) * 0.5 * 255);
        data[o + 2] = clamp(128 + a[i] * 60);
        data[o + 3] = 255;
      }
    }
    return data;
  }
}

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);

const VERT = `
attribute vec2 p;
varying vec2 uv;
void main() {
  uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

/*
 * Everything you see is one pass of this, per pixel:
 *
 * 1. The slope of the water under the pixel bends the view down: the
 *    bed further than the fish, the fish more than the lilies, which
 *    float on top and are only nudged.
 * 2. The bed: lit by caustics, the bright net that sunlight makes when a
 *    surface focuses it, wobbling with time and with the ripples; dark
 *    where a fish or a pad is between it and the sun; and sunk under a
 *    green column of water, deeper in the middle than at the edges.
 * 3. The fish, already drawn and already faded with depth, over that,
 *    with a little of the caustic light moving on their backs.
 * 4. The sky in the surface: barely there where the water is flat, as
 *    on a real pond seen from straight above, and coming up wherever it
 *    tilts, with a hard glint of sun on the steepest crests.
 * 5. The lilies, on the surface, over everything.
 */
const FRAG = `
precision highp float;
varying vec2 uv;
uniform sampler2D bed;
uniform sampler2D fish;
uniform sampler2D shade;
uniform sampler2D lily;
uniform sampler2D wave;
uniform sampler2D sky;
uniform vec2 res;
uniform float time;
uniform float slopeGain;

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

/* How far a point is from the nearest edge between two cells of a
   moving Voronoi pattern: zero on the edges. */
float edge(vec2 p, float t) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 b = vec2(float(x), float(y));
      vec2 h = hash2(i + b);
      vec2 r = b + 0.5 + 0.42 * sin(t + 6.2831 * h) - f;
      float d = dot(r, r);
      if (d < d1) {
        d2 = d1;
        d1 = d;
      } else if (d < d2) {
        d2 = d;
      }
    }
  }
  return sqrt(d2) - sqrt(d1);
}

/* Caustics: the bright net sunlight makes on a bed under moving
   water. Two of those patterns, warped and drifting at different
   speeds, so the net never repeats. */
float caustic(vec2 p, float t) {
  p += 0.22 * vec2(sin(p.y * 1.7 + t * 0.8), sin(p.x * 1.9 - t * 0.7));
  float c1 = 1.0 - smoothstep(0.0, 0.2, edge(p, t));
  float c2 = 1.0 - smoothstep(0.0, 0.24, edge(p * 0.83 + vec2(3.7, 1.3), t * 1.3 + 2.0));
  return c1 * c1 * 0.65 + c2 * c2 * 0.5;
}

void main() {
  vec4 w = texture2D(wave, uv);
  vec2 g = (w.rg - 0.5) * slopeGain;
  float h = (w.b - 0.5);
  vec3 n = normalize(vec3(-g * 1.4, 1.0));
  vec2 px = 1.0 / res;

  /* Light getting down through the leaves overhead. */
  float dapple = dot(texture2D(sky, uv * 0.85 + 0.05).rgb, vec3(0.333));
  dapple = smoothstep(0.35, 0.85, dapple);

  /* The bed, bent by the surface. */
  vec2 ub = uv - g * 46.0 * px;
  vec3 bedc = texture2D(bed, ub).rgb;
  vec2 cp = (uv * res) / 78.0 + g * 0.25;
  float ca = caustic(cp, time * 0.9);
  float sh = 0.0;
  sh += texture2D(shade, ub).a * 0.4;
  sh += texture2D(shade, ub + vec2(5.0, 0.0) * px).a * 0.15;
  sh += texture2D(shade, ub - vec2(5.0, 0.0) * px).a * 0.15;
  sh += texture2D(shade, ub + vec2(0.0, 5.0) * px).a * 0.15;
  sh += texture2D(shade, ub - vec2(0.0, 5.0) * px).a * 0.15;
  float lit = (1.0 - sh * 0.62);
  bedc *= (0.72 + 0.45 * dapple) * lit;
  float patchy = 0.55 + 0.45 * sin(uv.x * 5.3 + time * 0.07) * sin(uv.y * 4.1 - time * 0.05);
  bedc += vec3(0.95, 1.0, 0.85) * ca * 0.3 * patchy * lit * (0.4 + 0.8 * dapple);

  /* The water between the eye and the bed: green, darker in the
     middle where the pond is deep. */
  vec2 q = uv - 0.5;
  float deep = 0.6 + 0.24 * smoothstep(0.15, 0.7, 1.0 - length(q * vec2(1.3, 1.1)));
  vec3 water = vec3(0.04, 0.105, 0.095);
  vec3 col = mix(bedc, water, deep);
  col += vec3(0.02, 0.05, 0.035) * dapple;

  /* The fish, a touch soft through the water. Where a fish's edge
     faces the sun it is lit and where it faces away it is in shade,
     read off the slope of its own outline, which is what makes a flat
     drawing of a fish read as a body. */
  vec2 uf = uv - g * 16.0 * px;
  vec4 f = texture2D(fish, uf) * 0.5;
  f += texture2D(fish, uf + vec2(0.8, 0.0) * px) * 0.125;
  f += texture2D(fish, uf - vec2(0.8, 0.0) * px) * 0.125;
  f += texture2D(fish, uf + vec2(0.0, 0.8) * px) * 0.125;
  f += texture2D(fish, uf - vec2(0.0, 0.8) * px) * 0.125;
  vec2 ga = vec2(
    texture2D(fish, uf + vec2(2.5, 0.0) * px).a - texture2D(fish, uf - vec2(2.5, 0.0) * px).a,
    texture2D(fish, uf + vec2(0.0, 2.5) * px).a - texture2D(fish, uf - vec2(0.0, 2.5) * px).a
  );
  float rim = dot(ga, vec2(-0.6, -0.8));
  vec3 fn = normalize(vec3(-ga * 1.6, 1.0));
  vec3 fl = normalize(vec3(-0.35, -0.45, 1.0));
  float fspec = pow(max(dot(fn, normalize(fl + vec3(0.0, 0.0, 1.0))), 0.0), 24.0);
  vec3 fc = f.rgb * (0.74 + 0.32 * dapple) * clamp(1.0 - rim * 0.55, 0.55, 1.35);
  fc += vec3(1.0, 0.98, 0.92) * (fspec * 0.1 * dapple + ca * 0.07) * f.a;
  col = fc + col * (1.0 - f.a);

  /* The sky in the surface, and the sun. */
  float tilt = length(g);
  float fres = 0.055 + clamp(tilt * 3.2, 0.0, 0.32);
  vec3 sk = texture2D(sky, clamp(uv * 0.7 + 0.15 + n.xy * 0.35, 0.0, 1.0)).rgb;
  col = mix(col, sk, fres);
  vec3 L = normalize(vec3(-0.35, -0.45, 1.0));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, H), 0.0), 380.0);
  col += vec3(1.0, 0.98, 0.9) * spec * 1.2 * (0.35 + 0.65 * dapple);
  col += vec3(0.6, 0.7, 0.7) * clamp(h, 0.0, 1.0) * 0.08;

  /* The lilies, floating, only nudged by the swell. */
  vec4 l = texture2D(lily, uv - g * 3.0 * px);
  vec3 lc = l.rgb * (0.82 + 0.3 * dapple);
  col = lc + col * (1.0 - l.a);

  /* The bank's shade around the edge. */
  float v = smoothstep(0.95, 0.35, length(q * vec2(1.0, 0.9)) * 1.25);
  col *= 0.62 + 0.38 * v;

  gl_FragColor = vec4(col, 1.0);
}`;

type Tex = WebGLTexture;

export class Renderer {
  gl: WebGLRenderingContext;
  prog: WebGLProgram;
  tex: Record<"bed" | "fish" | "shade" | "lily" | "wave" | "sky", Tex>;
  loc: Record<string, WebGLUniformLocation | null>;

  static create(el: HTMLCanvasElement) {
    const gl = el.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
    }) as WebGLRenderingContext | null;
    if (!gl) return null;
    try {
      return new Renderer(gl);
    } catch {
      return null;
    }
  }

  constructor(gl: WebGLRenderingContext) {
    this.gl = gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
    this.prog = p;
    gl.useProgram(p);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(p, "p");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);

    const names = ["bed", "fish", "shade", "lily", "wave", "sky"] as const;
    const tex = {} as Renderer["tex"];
    names.forEach((name, i) => {
      const t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(gl.getUniformLocation(p, name), i);
      tex[name] = t;
    });
    this.tex = tex;
    this.loc = {
      res: gl.getUniformLocation(p, "res"),
      time: gl.getUniformLocation(p, "time"),
      slopeGain: gl.getUniformLocation(p, "slopeGain"),
    };
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  }

  image(name: keyof Renderer["tex"], src: HTMLCanvasElement) {
    const gl = this.gl;
    const i = ["bed", "fish", "shade", "lily", "wave", "sky"].indexOf(name);
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }

  wave(w: Wave) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w.gw, w.gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, w.pack());
  }

  draw(W: number, H: number, t: number, cell: number) {
    const gl = this.gl;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform2f(this.loc.res, W, H);
    gl.uniform1f(this.loc.time, t);
    /* Slope per cell into slope per pixel, and back to field units. */
    gl.uniform1f(this.loc.slopeGain, 2 / cell);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
