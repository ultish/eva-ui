// The WGSL of reference/evangelion-react/post/shaders, verbatim (MIT).

export const canvasPrefilter = /* wgsl */ `
// Direct GPU-to-GPU bright pass for \`<canvas data-bloom>\` elements (WebGL2 & 2D).
// Draws a positioned textured quad straight into bloom level 0, eliminating the
// Canvas2D drawImage() readback hop while applying the exact same knee/chroma
// prefilter as prefilter.wgsl.
struct CanvasPre {
  // Normalized [0..1] top-left x0, y0 and bottom-right x1, y1 in bloom space
  rect: vec4f,
  knee: vec2f,
  chroma: f32,
  mono: f32,
}
@group(0) @binding(0) var<uniform> cp: CanvasPre;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

struct VsOut {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}

@vertex fn vs_main(@builtin(vertex_index) vi: u32) -> VsOut {
  var corners = array<vec2f, 6>(
    vec2f(0.0, 0.0), vec2f(1.0, 0.0), vec2f(0.0, 1.0),
    vec2f(1.0, 0.0), vec2f(1.0, 1.0), vec2f(0.0, 1.0),
  );
  let u = corners[vi];
  let p = mix(cp.rect.xy, cp.rect.zw, u);
  var out: VsOut;
  out.pos = vec4f(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
  out.uv = u;
  return out;
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let c = pow(textureSampleLevel(src, samp, uv, 0.0).rgb, vec3f(2.2));
  let luma = dot(c, vec3f(0.2126, 0.7152, 0.0722));
  if (cp.mono > 0.5) {
    return vec4f(vec3f(luma * smoothstep(cp.knee.x, cp.knee.y, luma)), 1.0);
  }
  let hi = max(c.r, max(c.g, c.b));
  let lo = min(c.r, min(c.g, c.b));
  let w = smoothstep(cp.knee.x, cp.knee.y, hi) * mix(cp.chroma, 1.0, smoothstep(0.04, 0.22, hi - lo));
  return vec4f(c * w, 1.0);
}
`;

export const combine = /* wgsl */ `
// Sums the bloom pyramid back into one half-res glow: a tight core around
// each mark and a short, quickly falling halo, the way a panel's light bleeds
// into the dark glass around it. Uses hardware-bilinear 4-tap tent filtering
// (reproducing the 9-tap tent kernel at 2.25x fewer fetches) and single
// bilinear taps on the already-soft wide mips (14 taps total vs 45).
struct Combine {
  weights: vec4f,
  wide: f32,
  pad0: f32,
  pad1: f32,
  pad2: f32,
}
@group(0) @binding(0) var<uniform> comb: Combine;
@group(0) @binding(1) var b0: texture_2d<f32>;
@group(0) @binding(2) var b1: texture_2d<f32>;
@group(0) @binding(3) var b2: texture_2d<f32>;
@group(0) @binding(4) var b3: texture_2d<f32>;
@group(0) @binding(5) var b4: texture_2d<f32>;
@group(0) @binding(6) var samp: sampler;

fn tent4(t: texture_2d<f32>, uv: vec2f) -> vec3f {
  let h = 0.5 / vec2f(textureDimensions(t));
  return (
    textureSampleLevel(t, samp, uv + vec2f(-h.x, -h.y), 0.0).rgb +
    textureSampleLevel(t, samp, uv + vec2f( h.x, -h.y), 0.0).rgb +
    textureSampleLevel(t, samp, uv + vec2f(-h.x,  h.y), 0.0).rgb +
    textureSampleLevel(t, samp, uv + vec2f( h.x,  h.y), 0.0).rgb
  ) * 0.25;
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let w = comb.weights;
  let c =
    tent4(b0, uv) * w.x +
    tent4(b1, uv) * w.y +
    tent4(b2, uv) * w.z +
    textureSampleLevel(b3, samp, uv, 0.0).rgb * w.w +
    textureSampleLevel(b4, samp, uv, 0.0).rgb * comb.wide;
  return vec4f(c, 1.0);
}
`;

export const down = /* wgsl */ `
// 13-tap downsample (Jimenez, "Next Generation Post Processing in Call of Duty").
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let t = 1.0 / vec2f(textureDimensions(src));
  let a = textureSampleLevel(src, samp, uv + t * vec2f(-2.0, -2.0), 0.0).rgb;
  let b = textureSampleLevel(src, samp, uv + t * vec2f(0.0, -2.0), 0.0).rgb;
  let c = textureSampleLevel(src, samp, uv + t * vec2f(2.0, -2.0), 0.0).rgb;
  let d = textureSampleLevel(src, samp, uv + t * vec2f(-2.0, 0.0), 0.0).rgb;
  let e = textureSampleLevel(src, samp, uv, 0.0).rgb;
  let f = textureSampleLevel(src, samp, uv + t * vec2f(2.0, 0.0), 0.0).rgb;
  let g = textureSampleLevel(src, samp, uv + t * vec2f(-2.0, 2.0), 0.0).rgb;
  let h = textureSampleLevel(src, samp, uv + t * vec2f(0.0, 2.0), 0.0).rgb;
  let i = textureSampleLevel(src, samp, uv + t * vec2f(2.0, 2.0), 0.0).rgb;
  let j = textureSampleLevel(src, samp, uv + t * vec2f(-1.0, -1.0), 0.0).rgb;
  let k = textureSampleLevel(src, samp, uv + t * vec2f(1.0, -1.0), 0.0).rgb;
  let l = textureSampleLevel(src, samp, uv + t * vec2f(-1.0, 1.0), 0.0).rgb;
  let m = textureSampleLevel(src, samp, uv + t * vec2f(1.0, 1.0), 0.0).rgb;
  var o = e * 0.125;
  o += (a + c + g + i) * 0.03125;
  o += (b + d + f + h) * 0.0625;
  o += (j + k + l + m) * 0.125;
  return vec4f(o, 1.0);
}
`;

export const light = /* wgsl */ `
// The light layer, drawn over the page with mix-blend-mode: screen, so black
// is "no change" and nothing here can darken a label. Runs at half resolution
// and carries only bloom + faint radial colour fringe (Modern). Film grain and
// vignette run on zero-GPU fixed compositor layers so the screen blend only
// updates when bloom actually changes.
struct Light {
  res: vec2f,
  // top of the viewport inside this canvas, and the viewport's height (px)
  view: vec2f,
  gain: f32,
  fringe: f32,
  mono: f32,
  pad: f32,
}
@group(0) @binding(0) var<uniform> light: Light;
@group(0) @binding(1) var bloom: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  var c: vec3f;
  if (light.fringe > 0.0 && light.mono < 0.5) {
    let centre = vec2f(0.5, (light.view.x + light.view.y * 0.5) / light.res.y);
    let d = (uv - centre) * vec2f(1.0, light.res.y / light.res.x);
    let off = d * length(d) * light.fringe * vec2f(1.0, light.res.x / light.res.y);
    c = vec3f(
      textureSampleLevel(bloom, samp, uv + off, 0.0).r,
      textureSampleLevel(bloom, samp, uv, 0.0).g,
      textureSampleLevel(bloom, samp, uv - off, 0.0).b,
    );
  } else {
    c = textureSampleLevel(bloom, samp, uv, 0.0).rgb;
  }
  c = c * light.gain;
  if (light.mono > 0.5) {
    c = vec3f(dot(c, vec3f(0.2126, 0.7152, 0.0722)));
  }
  // soft shoulder, then to the sRGB the page is blended in
  c = pow(vec3f(1.0) - exp(-c), vec3f(1.0 / 2.2));
  return vec4f(c, 1.0);
}
`;

export const prefilter = /* wgsl */ `
// Bright pass over the half-res raster of the [data-bloom] instruments.
// Modern: only saturated, bright data feeds the glow (amber, vermilion, blue),
// so grey scale labels drawn inside a canvas stay out of it. Mono: only the
// whites, by luminance, and the result is grey.
struct Pre {
  knee: vec2f,
  chroma: f32,
  mono: f32,
}
@group(0) @binding(0) var<uniform> pre: Pre;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let c = pow(textureSampleLevel(src, samp, uv, 0.0).rgb, vec3f(2.2));
  let luma = dot(c, vec3f(0.2126, 0.7152, 0.0722));
  if (pre.mono > 0.5) {
    return vec4f(vec3f(luma * smoothstep(pre.knee.x, pre.knee.y, luma)), 1.0);
  }
  let hi = max(c.r, max(c.g, c.b));
  let lo = min(c.r, min(c.g, c.b));
  let w = smoothstep(pre.knee.x, pre.knee.y, hi) * mix(pre.chroma, 1.0, smoothstep(0.04, 0.22, hi - lo));
  return vec4f(c * w, 1.0);
}
`;
