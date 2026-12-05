// Scroll-driven canvas globe for the home hero.
// Orthographic projection, no libraries. Map data: Natural Earth (public domain).

const D2R = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// Camera path. p = scroll progress (0..1), s = globe size (1 = fits the stage), g = globe opacity.
// arc: dip the zoom while travelling so the move looks like a camera fly-over.
const KEYS = [
  { p: 0.00, lon: -150, lat: 14, s: 0.8, g: 0.12 },
  { p: 0.12, lon: -135, lat: 18, s: 0.84, g: 0.35 },
  { p: 0.30, lon: -60,  lat: 22, s: 0.9, g: 1 },
  { p: 0.42, lon: 10,   lat: 25, s: 0.9, g: 1 },
  { p: 0.52, lon: 50,   lat: 27, s: 0.92, g: 1 },
  { p: 0.62, lon: 69,   lat: 29.5, s: 5.2, g: 1 },
  { p: 0.66, lon: 69,   lat: 29.5, s: 5.2, g: 1 },
  { p: 0.72, lon: 67.0, lat: 25.0, s: 15,  g: 1, arc: 0.25 },
  { p: 0.76, lon: 67.0, lat: 25.0, s: 15,  g: 1 },
  { p: 0.82, lon: 74.0, lat: 31.4, s: 15,  g: 1, arc: 0.5 },
  { p: 0.86, lon: 74.0, lat: 31.4, s: 15,  g: 1 },
  { p: 0.92, lon: 65.3, lat: 28.4, s: 8.5, g: 1, arc: 0.45 },
  { p: 1.00, lon: 65.3, lat: 28.4, s: 8.5, g: 1 },
];

// Which province / city is the focus, and when.
const FOCUS = [
  { prov: 'Sindh',       city: 'Karachi', a: 0.69, b: 0.79 },
  { prov: 'Punjab',      city: 'Lahore',  a: 0.79, b: 0.89 },
  { prov: 'Balochistan', city: 'Quetta',  a: 0.89, b: 1.05 },
];
const MAIN_PROVS = ['Sindh', 'Punjab', 'Balochistan', 'Khyber Pakhtunkhwa'];

function camera(p) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
  const A = KEYS[i], B = KEYS[i + 1];
  const t = smooth((p - A.p) / (B.p - A.p || 1));
  let s = Math.exp(lerp(Math.log(A.s), Math.log(B.s), t));
  if (B.arc) s *= 1 - B.arc * Math.sin(Math.PI * t);
  return { lon: lerp(A.lon, B.lon, t), lat: lerp(A.lat, B.lat, t), s, g: lerp(A.g, B.g, t) };
}

function prep(flat) {
  const n = flat.length / 2;
  const lon = new Float32Array(n), lat = new Float32Array(n), cl = new Float32Array(n), sl = new Float32Array(n);
  let sx = 0, sy = 0, sz = 0;
  for (let i = 0; i < n; i++) {
    lon[i] = flat[2 * i] * D2R; lat[i] = flat[2 * i + 1] * D2R;
    cl[i] = Math.cos(lat[i]); sl[i] = Math.sin(lat[i]);
    sx += cl[i] * Math.cos(lon[i]); sy += cl[i] * Math.sin(lon[i]); sz += sl[i];
  }
  const m = Math.hypot(sx, sy, sz) || 1; const cx = sx / m, cy = sy / m, cz = sz / m;
  let rho = 0;
  for (let i = 0; i < n; i++) {
    const d = Math.acos(clamp(cl[i] * Math.cos(lon[i]) * cx + cl[i] * Math.sin(lon[i]) * cy + sl[i] * cz, -1, 1));
    if (d > rho) rho = d;
  }
  return { n, lon, lat, cl, sl, c: [cx, cy, cz], rho };
}

function bboxCenter(flat) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < flat.length; i += 2) { x0 = Math.min(x0, flat[i]); x1 = Math.max(x1, flat[i]); y0 = Math.min(y0, flat[i + 1]); y1 = Math.max(y1, flat[i + 1]); }
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, area: (x1 - x0) * (y1 - y0) };
}

export function createHero(root, data, opts = {}) {
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const stage = root.querySelector('[data-stage]');
  const overlays = [...root.querySelectorAll('[data-range]')].map((el) => {
    const [a, b] = el.dataset.range.split(',').map(Number);
    return { el, a, b };
  });
  const bar = root.querySelector('[data-bar]');
  const reduced = !!opts.reduced;

  const land = data.land.map(prep);
  const borders = data.borders.map(prep);
  const provinces = data.provinces.map((p) => ({ name: p.n, ...prep(p.p), flat: p.p }));
  const provLabel = {};
  for (const p of data.provinces) {
    const c = bboxCenter(p.p);
    if (!provLabel[p.n] || c.area > provLabel[p.n].area) provLabel[p.n] = c;
  }
  const cities = data.cities;

  // stars
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stars = Array.from({ length: 140 }, () => ({ x: rnd(), y: rnd(), r: rnd() * 1.2 + 0.3, ph: rnd() * 6.28, a: rnd() * 0.6 + 0.25 }));

  let W = 0, H = 0, dpr = 1, col = {};
  function readColors() {
    const cs = getComputedStyle(stage);
    const g = (n, d) => (cs.getPropertyValue(n).trim() || d);
    col = {
      space: g('--h-space', '#1d130d'), sea: g('--h-sea', '#2b1d14'), sea2: g('--h-sea2', '#3a281c'),
      land: g('--h-land', '#d8d3cb'), coast: g('--h-coast', '#f1efe9'), border: g('--h-border', '#b9a6e0'),
      prov: g('--h-prov', '#c9bfe6'), accent: g('--h-accent', '#e6e0f0'), text: g('--h-text', '#f6f3ee'),
      glow: g('--h-glow', '#b9a6e0'), grat: g('--h-grat', '#e5e4e2'),
    };
  }
  function resize() {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    readColors();
    draw(cur);
  }

  const alpha = (hex, a) => {
    // accepts #rgb/#rrggbb or rgb()/rgba(); returns rgba string with alpha multiplied in
    if (hex[0] === '#') {
      let h = hex.slice(1); if (h.length === 3) h = h.split('').map((c) => c + c).join('');
      const n = parseInt(h, 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
    }
    const m = hex.match(/[\d.]+/g) || [0, 0, 0]; return `rgba(${m[0]},${m[1]},${m[2]},${a * (m[3] === undefined ? 1 : +m[3])})`;
  };

  // projection state
  let lon0 = 0, lat0 = 0, sinP = 0, cosP = 1, cx = 0, cy = 0, R = 1, camV = [0, 0, 1];
  function setView(c) {
    lon0 = c.lon * D2R; lat0 = c.lat * D2R; sinP = Math.sin(lat0); cosP = Math.cos(lat0);
    R = c.s * Math.min(W, H) * 0.5; cx = W / 2; cy = H / 2;
    camV = [cosP * Math.cos(lon0), cosP * Math.sin(lon0), sinP];
  }
  const out = { x: 0, y: 0, z: 0 };
  function proj(lonR, latR) {
    const cl = Math.cos(latR), sl = Math.sin(latR), dl = lonR - lon0;
    const cd = Math.cos(dl);
    out.x = cl * Math.sin(dl);
    out.y = cosP * sl - sinP * cl * cd;
    out.z = sinP * sl + cosP * cl * cd;
    return out;
  }
  function visible(r, viewHalf) {
    const d = Math.acos(clamp(r.c[0] * camV[0] + r.c[1] * camV[1] + r.c[2] * camV[2], -1, 1));
    return d - r.rho < viewHalf;
  }

  // Trace a ring. 'line' breaks the path on the far side. 'fill' clips the ring to the visible
  // hemisphere and follows the limb (edge of the globe) between where it leaves and re-enters.
  function trace(r, mode) {
    if (mode === 'line') {
      let pen = false, any = false;
      for (let i = 0; i < r.n; i++) {
        const cl = r.cl[i], sl = r.sl[i], dl = r.lon[i] - lon0, cd = Math.cos(dl);
        const z = sinP * sl + cosP * cl * cd;
        if (z < 0) { pen = false; continue; }
        any = true;
        const px = cx + R * cl * Math.sin(dl), py = cy - R * (cosP * sl - sinP * cl * cd);
        if (!pen) { ctx.moveTo(px, py); pen = true; } else ctx.lineTo(px, py);
      }
      return any;
    }
    const pts = [];
    let px0 = 0, py0 = 0, pz0 = 0;
    for (let i = 0; i < r.n; i++) {
      const cl = r.cl[i], sl = r.sl[i], dl = r.lon[i] - lon0, cd = Math.cos(dl);
      const x = cl * Math.sin(dl), y = cosP * sl - sinP * cl * cd, z = sinP * sl + cosP * cl * cd;
      if (i > 0 && (pz0 >= 0) !== (z >= 0)) {
        const t = pz0 / (pz0 - z);
        const ix = px0 + (x - px0) * t, iy = py0 + (y - py0) * t; const m = Math.hypot(ix, iy) || 1;
        pts.push({ x: ix / m, y: iy / m, limb: true, enter: z >= 0 });
      }
      if (z >= 0) pts.push({ x, y });
      px0 = x; py0 = y; pz0 = z;
    }
    if (!pts.length) return false;
    let started = false;
    const put = (x, y) => { const sx = cx + R * x, sy = cy - R * y; if (!started) { ctx.moveTo(sx, sy); started = true; } else ctx.lineTo(sx, sy); };
    for (let k = 0; k < pts.length; k++) {
      const a = pts[k], b = pts[(k + 1) % pts.length];
      put(a.x, a.y);
      if (a.limb && !a.enter && b.limb && b.enter) {
        const ta = Math.atan2(a.y, a.x); let d = Math.atan2(b.y, b.x) - ta;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        const steps = Math.max(1, Math.ceil(Math.abs(d) / 0.08));
        for (let s = 1; s < steps; s++) put(Math.cos(ta + (d * s) / steps), Math.sin(ta + (d * s) / steps));
      }
    }
    ctx.closePath();
    return true;
  }

  function graticule(a) {
    if (a < 0.01) return;
    ctx.strokeStyle = alpha(col.grat, 0.09 * a); ctx.lineWidth = 1; ctx.beginPath();
    for (let la = -60; la <= 60; la += 30) {
      let pen = false;
      for (let lo = -180; lo <= 180; lo += 4) {
        const q = proj(lo * D2R, la * D2R);
        if (q.z < 0) { pen = false; continue; }
        const px = cx + R * q.x, py = cy - R * q.y;
        if (!pen) { ctx.moveTo(px, py); pen = true; } else ctx.lineTo(px, py);
      }
    }
    for (let lo = -180; lo < 180; lo += 30) {
      let pen = false;
      for (let la = -88; la <= 88; la += 4) {
        const q = proj(lo * D2R, la * D2R);
        if (q.z < 0) { pen = false; continue; }
        const px = cx + R * q.x, py = cy - R * q.y;
        if (!pen) { ctx.moveTo(px, py); pen = true; } else ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
  }

  function bump(p, a, b, f = 0.03) { return smooth((p - a) / f) * (1 - smooth((p - (b - f)) / f)); }

  function label(text, px, py, size, a, align = 'left', weight = 600) {
    if (a < 0.02) return;
    ctx.font = `${weight} ${size}px Inter, system-ui, sans-serif`;
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.lineJoin = 'round';
    ctx.strokeStyle = alpha(col.space, 0.85 * a); ctx.strokeText(text, px, py);
    ctx.fillStyle = alpha(col.text, a); ctx.fillText(text, px, py);
  }

  let time = 0;
  function draw(state) {
    const p = state.p; const c = camera(p);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = col.space; ctx.fillRect(0, 0, W, H);
    // stars (fade as we fly into the country)
    const starA = 1 - smooth((c.s - 0.9) / 1.5);
    if (starA > 0.01) for (const s of stars) {
      const tw = 0.6 + 0.4 * Math.sin(time * 0.0012 + s.ph);
      ctx.fillStyle = alpha(col.text, s.a * tw * starA * 0.8);
      ctx.fillRect(s.x * W, s.y * H, s.r, s.r);
    }
    setView(c);
    const g = c.g;
    if (g < 0.01) return;
    // atmosphere glow around a small globe
    const glowA = (1 - smooth((c.s - 1) / 1.2)) * g;
    if (glowA > 0.01) {
      const gr = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.28);
      gr.addColorStop(0, alpha(col.glow, 0.38 * glowA)); gr.addColorStop(1, alpha(col.glow, 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, R * 1.28, 0, 6.2832); ctx.fill();
    }
    ctx.save();
    ctx.globalAlpha = g;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.clip();
    // sea
    const sg = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R * 1.05);
    sg.addColorStop(0, col.sea2); sg.addColorStop(1, col.sea);
    ctx.fillStyle = sg; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    const zoomA = smooth((c.s - 1.6) / 2.2);       // detail layers
    graticule(1 - zoomA);
    const viewHalf = Math.min(Math.PI / 2, Math.hypot(W, H) / 2 / R + 0.05);

    // land + fine country shapes
    ctx.fillStyle = col.land;
    const coarse = c.s < 3.5;   // coarse 1:50m land only while the whole globe is in view
    if (coarse) { ctx.beginPath(); for (const r of land) if (visible(r, viewHalf)) trace(r, 'fill'); ctx.fill(); }
    ctx.beginPath(); for (const r of borders) if (visible(r, viewHalf)) trace(r, 'fill'); ctx.fill();

    // provinces
    if (zoomA > 0.01) {
      let act = null, actW = 0;
      for (const f of FOCUS) { const w = bump(p, f.a, f.b); if (w > actW) { actW = w; act = f; } }
      for (const pr of provinces) {
        if (!visible(pr, viewHalf)) continue;
        const isAct = act && pr.name === act.prov;
        ctx.beginPath(); trace(pr, 'fill');
        ctx.fillStyle = alpha(isAct ? col.accent : col.prov, (isAct ? 0.55 * actW : 0.16) * zoomA); ctx.fill();
      }
      ctx.lineWidth = 1.1; ctx.strokeStyle = alpha(col.prov, 0.85 * zoomA);
      ctx.beginPath(); for (const pr of provinces) if (visible(pr, viewHalf)) trace(pr, 'line'); ctx.stroke();
    }
    // country borders + coastline
    ctx.lineWidth = 0.8; ctx.strokeStyle = alpha(col.border, 0.35 + 0.5 * zoomA);
    ctx.beginPath(); for (const r of borders) if (visible(r, viewHalf)) trace(r, 'line'); ctx.stroke();
    if (coarse) {
      ctx.lineWidth = 1; ctx.strokeStyle = alpha(col.coast, 0.5);
      ctx.beginPath(); for (const r of land) if (visible(r, viewHalf)) trace(r, 'line'); ctx.stroke();
    }

    // limb shading
    if (R < Math.max(W, H)) {
      const lg = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
      lg.addColorStop(0, alpha(col.space, 0)); lg.addColorStop(1, alpha(col.space, 0.6));
      ctx.fillStyle = lg; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    }

    // markers
    const pulse = (time % 2200) / 2200;
    const worldA = 1 - smooth((c.s - 1.2) / 1.0);
    const pkA = smooth((c.s - 3) / 2);
    const focusCity = FOCUS.reduce((best, f) => { const w = bump(p, f.a, f.b); return w > best.w ? { n: f.city, w } : best; }, { n: null, w: 0 });
    for (const ct of cities) {
      const q = proj(ct.x * D2R, ct.y * D2R); if (q.z < 0.05) continue;
      const px = cx + R * q.x, py = cy - R * q.y;
      const isFocus = ct.n === focusCity.n;
      const a = ct.pk ? Math.max(pkA * (ct.n === 'Karachi' || ct.n === 'Lahore' || ct.n === 'Quetta' ? 1 : 0.7), 0) : worldA * smooth((p - 0.2) / 0.1);
      if (a < 0.02 && !isFocus) continue;
      const rr = isFocus ? 5.5 : 3.2;
      ctx.fillStyle = alpha(col.accent, Math.max(a, isFocus ? focusCity.w : 0));
      ctx.beginPath(); ctx.arc(px, py, rr, 0, 6.2832); ctx.fill();
      if (isFocus || a > 0.5) {
        ctx.strokeStyle = alpha(col.accent, (1 - pulse) * 0.7 * Math.max(a, focusCity.w * (isFocus ? 1 : 0)));
        ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, rr + pulse * (isFocus ? 28 : 14), 0, 6.2832); ctx.stroke();
      }
      if (ct.pk) label(ct.n, px + 10, py - 10, isFocus ? 15 : 12, Math.max(a * 0.9, isFocus ? focusCity.w : 0));
      else label(ct.n, px + 8, py - 8, 11, a * 0.8);
    }
    // province names
    if (pkA > 0.02) for (const n of MAIN_PROVS) {
      const lc = provLabel[n]; if (!lc) continue;
      const q = proj(lc.x * D2R, lc.y * D2R); if (q.z < 0.2) continue;
      const act = FOCUS.find((f) => f.prov === n);
      const w = act ? bump(p, act.a, act.b) : 0;
      label(n.toUpperCase(), cx + R * q.x, cy - R * q.y + 26, 11 + 5 * w, pkA * (0.5 + 0.5 * w), 'center', 600);
    }
    ctx.restore();
    // rim
    ctx.lineWidth = 1.2; ctx.strokeStyle = alpha(col.glow, 0.5 * g * (1 - zoomA));
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.stroke();
  }

  function overlayUpdate(p) {
    for (const o of overlays) {
      const f = 0.035;
      const inn = o.a <= 0 ? 1 : smooth((p - o.a) / f), outt = o.b > 1 ? 1 : 1 - smooth((p - (o.b - f)) / f);
      const v = clamp(Math.min(inn, outt));
      o.el.style.opacity = v.toFixed(3);
      o.el.style.transform = `translateY(${((1 - inn) * 18 - (1 - outt) * 12).toFixed(1)}px)`;
      o.el.classList.toggle('is-live', v > 0.5);
      o.el.style.visibility = v < 0.01 ? 'hidden' : 'visible';
    }
    stage.style.setProperty('--dim', smooth((p - 0.86) / 0.05).toFixed(3));
    if (bar) bar.style.transform = `scaleX(${clamp(p).toFixed(4)})`;
  }

  // scroll mapping
  const track = root; // tall section
  function target() {
    if (reduced) return 0.97;
    const r = track.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    return total <= 0 ? 0 : clamp(-r.top / total);
  }
  let cur = { p: target() }, tgt = cur.p, raf = 0, running = false, last = 0;
  function frame(now) {
    time = now;
    tgt = target();
    const d = tgt - cur.p;
    cur.p = Math.abs(d) < 0.0004 ? tgt : cur.p + d * (reduced ? 1 : 0.14);
    draw(cur); overlayUpdate(cur.p);
    raf = running ? requestAnimationFrame(frame) : 0;
  }
  function start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  const io = new IntersectionObserver((e) => { e[0].isIntersecting ? start() : stop(); }, { rootMargin: '100px' });
  io.observe(root);
  const ro = new ResizeObserver(resize); ro.observe(stage);
  const mo = new MutationObserver(() => { readColors(); draw(cur); });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  resize(); overlayUpdate(cur.p);

  return {
    destroy() { stop(); io.disconnect(); ro.disconnect(); mo.disconnect(); },
    seek(p) { cur.p = p; draw(cur); overlayUpdate(p); },   // used by tests
  };
}
