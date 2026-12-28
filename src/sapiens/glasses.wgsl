// Sapiens: procedural acetate frames, built in the head's coordinate system.
// Two rounded rims, a keyhole bridge and two temples; no texture or portrait asset.
@bag var<uniform> durus: mat4x4f;
@bag var<uniform> durusOnce: mat4x4f;
@bag var<uniform> gozler: array<vec4f, 4>;
struct GlassV {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) now: vec4f,
  @location(3) prev: vec4f,
  @location(4) hinge: f32,
}
struct GlassOut { @location(0) color: vec4f, @location(1) motion: vec2f }
fn glassPath(part: u32, t: f32) -> vec3f {
  let side = select(-1.0, 1.0, part == 0u || part == 3u);
  if (part < 2u) {
    let a = t * 2.0 * PI;
    let c = cos(a); let s = sin(a);
    let dx = sign(c) * pow(abs(c), 0.84);
    let dy = sign(s) * pow(abs(s), 0.87);
    let x = 34.3 + 27.2 * dx;
    return vec3f(side * x, 15.0 + 20.2 * dy + 1.05 * dx + 1.2 * dy * dx, 113.0 - 0.24 * x - 0.0016 * x * x);
  }
  if (part == 2u) {
    return vec3f(mix(-13.0, 13.0, t), 28.0 + 1.75 * sin(PI * t), 109.6 + 2.6 * sin(PI * t));
  }
  // The temples turn back over the ear rather than floating in front of the head.
  return vec3f(side * (58.1 + 18.9 * sin(0.5 * PI * t) - 7.0 * smoothstep(0.71, 0.95, t)), 29.0 - 1.5 * t - 9.0 * smoothstep(0.88, 1.0, t), 93.0 - 111.0 * t);
}
@vertex fn vs(@builtin(vertex_index) i: u32) -> GlassV {
  let corners = array<vec2u,6>(vec2u(0,0),vec2u(1,0),vec2u(0,1),vec2u(0,1),vec2u(1,0),vec2u(1,1));
  let part = i / 3840u; let j = i % 3840u; let q = corners[j % 6u];
  let k = j / 6u;
  let t = f32(k / 10u + q.x) / 64.0;
  let a = 2.0 * PI * f32(k % 10u + q.y) / 10.0;
  let c = glassPath(part, t);
  let tangent = normalize(glassPath(part, t + 0.001) - glassPath(part, t - 0.001));
  let reference = select(vec3f(0,0,1), vec3f(0,1,0), part >= 3u);
  let r = normalize(cross(tangent, reference));
  let u = normalize(cross(tangent, r));
  let n = r * cos(a) + u * sin(a);
  let top = smoothstep(14.0,37.0,c.y);
  let width = select(select(2.15, 2.6, part == 2u), mix(1.02,1.75,top) + 1.5 * smoothstep(53.0,60.0,abs(c.x)) * top, part < 2u);
  let thickness = select(1.45, 1.7, part < 2u);
  let local = (c + r * cos(a) * width + u * sin(a) * thickness) * 0.001;
  let eyeCenter = 0.5 * (gozler[0].xyz + gozler[2].xyz);
  let rot = mat3x3f(durus[0].xyz,durus[1].xyz,durus[2].xyz);
  let restEye = transpose(rot) * (eyeCenter - durus[3].xyz);
  let scale = clamp(distance(gozler[0].xyz,gozler[2].xyz) / 0.0638, 0.86, 1.08);
  let p0 = (local - vec3f(0,0.017,0.0746)) * scale + restEye;
  let p = (durus * vec4f(p0,1)).xyz;
  let now = S.vp * vec4f(p,1);
  let prev = S.vpOnce * durusOnce * vec4f(p0,1);
  let h = select(0.0, 1.0, part >= 3u && t > 0.045 && t < 0.18);
  return GlassV(now,p,normalize(rot*n),now,prev,h);
}
@fragment fn fs(v: GlassV) -> GlassOut {
  let n = normalize(v.n); let view = normalize(S.goz-v.p);
  let base = mix(vec3f(0.012,0.010,0.009), vec3f(0.13,0.14,0.15), v.hinge);
  var col = base * 0.55;
  for (var i=0u; i<3u; i++) {
    let l = S.isik[i]; let light = normalize(l.m-v.p);
    let halfv = normalize(light+view);
    let diffuse = max(dot(n,light),0.0);
    let spec = pow(max(dot(n,halfv),0.0), 42.0);
    col += (base * diffuse * 0.3 + vec3f(0.022) * spec) * min(l.L,vec3f(6.0));
  }
  let motion = (v.now.xy/max(v.now.w,0.0001)-v.prev.xy/max(v.prev.w,0.0001))*vec2f(0.5,-0.5)+(S.titre-S.titreOnce)/S.ekran;
  return GlassOut(vec4f(col,1.0),motion);
}
