/* Ubaal: a pot of chai, drawn on one canvas and driven by scroll.
   Nothing here is a video. Every frame is painted from the scroll position (p, 0..1)
   plus a clock (t) for things that keep moving on their own: flame, bubbles, steam. */
(() => {
  const cv = document.getElementById("scene");
  const ctx = cv.getContext("2d");
  const story = document.getElementById("story");
  const chapters = [...document.querySelectorAll(".chapter")];
  const railItems = [...document.querySelectorAll(".rail li")];
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // where each chapter lives on the scroll, 0..1
  const RANGES = [[0, 0.11], [0.11, 0.26], [0.26, 0.40], [0.40, 0.54], [0.54, 0.68], [0.68, 0.82], [0.82, 1]];

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (x) => x * x * (3 - 2 * x);
  const lerp = (a, b, x) => a + (b - a) * x;
  const TAU = Math.PI * 2;

  // seeded random, so the leaves land in the same places on every visit
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  const leaves = Array.from({ length: 150 }, () => ({
    rr: Math.sqrt(rnd()) * 0.9, th: rnd() * TAU, s: 0.7 + rnd() * 0.8, rot: rnd() * TAU,
    d: rnd() * 0.72, c: ["#2a1a0c", "#3a2611", "#1f140a", "#4a3115"][(rnd() * 4) | 0],
  }));
  const ginger = Array.from({ length: 7 }, (_, i) => {
    const n = 7 + ((rnd() * 3) | 0);
    return {
      rr: 0.18 + rnd() * 0.55, th: rnd() * TAU, d: i / 7 * 0.6, rot: rnd() * TAU, s: 0.8 + rnd() * 0.5,
      pts: Array.from({ length: n }, (_, k) => [k / n * TAU, 0.7 + rnd() * 0.45]),
    };
  });
  const foamBits = Array.from({ length: 90 }, () => ({ th: rnd() * TAU, u: rnd(), s: 0.5 + rnd() }));
  const clayDots = Array.from({ length: 70 }, () => ({ th: rnd() * TAU, u: rnd(), s: rnd() }));
  let bubbles = [];

  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 100, mobile = false;
  let bg = null;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    mobile = W < 760;
    R = mobile ? Math.min(W * 0.34, H * 0.2) : Math.min(W * 0.2, H * 0.3);
    const textRight = Math.min(W * 0.06, 96) + Math.min(420, W * 0.36);
    cx = mobile ? W * 0.5 : Math.max(W * 0.6, textRight + R * 1.25);
    cy = mobile ? H * 0.34 : H * 0.52;
    bg = paintGranite();
    dirty = true;
  }

  // the kitchen slab, painted once per size
  function paintGranite() {
    const c = document.createElement("canvas");
    c.width = cv.width; c.height = cv.height;
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    g.fillStyle = "#15100d"; g.fillRect(0, 0, W, H);
    let s2 = 11;
    const r2 = () => ((s2 = (s2 * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < (W * H) / 90; i++) {
      const light = r2() > 0.55;
      g.fillStyle = light ? `rgba(255,236,210,${0.015 + r2() * 0.04})` : `rgba(0,0,0,${0.1 + r2() * 0.2})`;
      const z = 0.6 + r2() * 1.8;
      g.fillRect(r2() * W, r2() * H, z, z);
    }
    const pool = g.createRadialGradient(cx, cy, R * 0.5, cx, cy, Math.max(W, H) * 0.75);
    pool.addColorStop(0, "rgba(255,190,130,0.08)");
    pool.addColorStop(1, "rgba(0,0,0,0.55)");
    g.fillStyle = pool; g.fillRect(0, 0, W, H);
    return c;
  }

  /* ---------- pieces ---------- */

  function grate(a) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.lineCap = "round";
    for (let k = 0; k < 4; k++) {
      const ang = Math.PI / 4 + k * Math.PI / 2;
      const x1 = cx + Math.cos(ang) * R * 0.6, y1 = cy + Math.sin(ang) * R * 0.6;
      const x2 = cx + Math.cos(ang) * R * 1.5, y2 = cy + Math.sin(ang) * R * 1.5;
      ctx.strokeStyle = "#0b0908"; ctx.lineWidth = R * 0.085;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = "rgba(255,230,200,0.07)"; ctx.lineWidth = R * 0.02;
      ctx.beginPath(); ctx.moveTo(x1 - 2, y1 - 2); ctx.lineTo(x2 - 2, y2 - 2); ctx.stroke();
    }
    ctx.restore();
  }

  function flame(level, t, a) {
    if (level <= 0.01 || a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.globalCompositeOperation = "lighter";
    const glow = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.35);
    glow.addColorStop(0, `rgba(70,110,255,${0.32 * level})`);
    glow.addColorStop(1, "rgba(70,110,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.35, 0, TAU); ctx.fill();
    const N = 28, rb = R * 0.9;
    for (let i = 0; i < N; i++) {
      const ang = i / N * TAU;
      const flick = 0.72 + 0.22 * Math.sin(t * 9 + i * 2.1) + 0.14 * Math.sin(t * 15.3 + i * 0.7);
      const L = R * (0.08 + 0.13 * level) * flick;
      const w = R * 0.075;
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate(ang);
      const gr = ctx.createLinearGradient(rb, 0, rb + L, 0);
      gr.addColorStop(0, "rgba(40,80,255,0.95)");
      gr.addColorStop(0.55, "rgba(120,170,255,0.55)");
      gr.addColorStop(1, "rgba(200,230,255,0)");
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(rb, -w / 2);
      ctx.quadraticCurveTo(rb + L * 0.6, -w * 0.45, rb + L, Math.sin(t * 7 + i) * w * 0.25);
      ctx.quadraticCurveTo(rb + L * 0.6, w * 0.45, rb, w / 2);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function pan() {
    // shadow
    ctx.save();
    const sh = ctx.createRadialGradient(cx + R * 0.06, cy + R * 0.1, R * 0.8, cx + R * 0.06, cy + R * 0.1, R * 1.25);
    sh.addColorStop(0, "rgba(0,0,0,0.55)"); sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(cx + R * 0.06, cy + R * 0.1, R * 1.25, 0, TAU); ctx.fill();
    ctx.restore();

    // handle
    const hA = 0.42;
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(hA);
    const hw = R * 0.15;
    const hg = ctx.createLinearGradient(0, -hw / 2, 0, hw / 2);
    hg.addColorStop(0, "#3a312c"); hg.addColorStop(0.35, "#1d1714"); hg.addColorStop(1, "#0e0b0a");
    ctx.fillStyle = "#7d868b";
    roundRect(R * 0.9, -hw * 0.32, R * 0.32, hw * 0.64, hw * 0.2); ctx.fill();
    ctx.fillStyle = hg;
    roundRect(R * 1.15, -hw / 2, R * 0.82, hw, hw / 2); ctx.fill();
    ctx.fillStyle = "rgba(255,240,225,0.12)";
    roundRect(R * 1.2, -hw * 0.38, R * 0.72, hw * 0.16, hw * 0.08); ctx.fill();
    ctx.restore();

    // body, rim, inner wall, bottom
    const og = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.1, cx, cy, R);
    og.addColorStop(0, "#d9dee0"); og.addColorStop(0.6, "#9aa2a6"); og.addColorStop(1, "#5d656a");
    ctx.fillStyle = og; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
    const wall = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    wall.addColorStop(0, "#4b5257"); wall.addColorStop(0.5, "#7e878c"); wall.addColorStop(1, "#c5cbce");
    ctx.fillStyle = wall; ctx.beginPath(); ctx.arc(cx, cy, R * 0.955, 0, TAU); ctx.fill();
    const bot = ctx.createRadialGradient(cx - R * 0.2, cy - R * 0.25, 0, cx, cy, R * 0.88);
    bot.addColorStop(0, "#a3abaf"); bot.addColorStop(1, "#666e73");
    ctx.fillStyle = bot; ctx.beginPath(); ctx.arc(cx, cy, R * 0.88, 0, TAU); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.05)"; ctx.lineWidth = 1;
    for (let k = 1; k < 12; k++) { ctx.beginPath(); ctx.arc(cx, cy, R * 0.88 * k / 12, 0, TAU); ctx.stroke(); }
    ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = R * 0.012;
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.985, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
  }

  function liquid(S, t, ang) {
    const Rs = lerp(R * 0.15, R * 0.945, ease(S.water));
    if (S.water <= 0) return;
    const pX = cx - R * 0.28, pY = cy - R * 0.22;
    const lx = lerp(pX, cx, ease(S.water)), ly = lerp(pY, cy, ease(S.water));
    ctx.save();
    ctx.beginPath(); ctx.arc(lx, ly, Rs, 0, TAU); ctx.clip();

    // water: a cool tint with light moving through it
    ctx.fillStyle = `rgba(120,175,200,${0.42 * S.water})`; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    if (S.heat > 0 && S.steep < 1) {
      ctx.lineWidth = Math.max(1, R * 0.006);
      for (let k = 0; k < 6; k++) {
        const u = (t * 0.45 + k / 6) % 1;
        ctx.strokeStyle = `rgba(235,248,255,${0.16 * S.heat * (1 - u) * (1 - S.steep)})`;
        ctx.beginPath(); ctx.arc(cx, cy, R * 0.9 * u, 0, TAU); ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = "lighter";
    for (let k = 0; k < 5; k++) {
      const a2 = ang * 0.5 + k * 1.3;
      const x = cx + Math.cos(a2) * R * 0.35 * (k % 3 + 1) / 2, y = cy + Math.sin(a2 * 1.2) * R * 0.3;
      const c = ctx.createRadialGradient(x, y, 0, x, y, R * 0.35);
      c.addColorStop(0, `rgba(255,255,255,${0.05 * S.water * (1 - S.steep)})`); c.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = c; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    }
    ctx.globalCompositeOperation = "source-over";

    // tea: colour bleeds out of every leaf, then fills the pot
    if (S.steep > 0) {
      for (let i = 0; i < leaves.length; i += 3) {
        const L = leaves[i];
        const land = seg(S.leaves, L.d, L.d + 0.28);
        if (land < 1) continue;
        const [x, y] = polar(L, ang);
        const loc = clamp(S.steep * 1.6 - L.d * 0.4);
        const rad = R * (0.06 + 0.32 * loc);
        const c = ctx.createRadialGradient(x, y, 0, x, y, rad);
        c.addColorStop(0, `rgba(110,40,10,${0.5 * loc})`); c.addColorStop(1, "rgba(110,40,10,0)");
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = `rgba(104,40,12,${0.93 * ease(clamp(S.steep * 1.15 - 0.1))})`;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    }

    // milk: a white spiral that folds itself in
    if (S.milk > 0) {
      const spread = ease(seg(S.milk, 0, 0.75));
      for (let j = 0; j < 46; j++) {
        const u = j / 46;
        if (u > spread) break;
        const rr = 0.12 + u * 0.78, a2 = -u * 7 + ang * 1.4;
        const x = pX + (cx - pX) * u + Math.cos(a2) * rr * R * 0.6;
        const y = pY + (cy - pY) * u + Math.sin(a2) * rr * R * 0.6;
        const rad = R * (0.1 + 0.08 * u);
        const c = ctx.createRadialGradient(x, y, 0, x, y, rad);
        const al = 0.55 * (1 - ease(S.mix)) * (1 - u * 0.4);
        c.addColorStop(0, `rgba(252,244,230,${al})`); c.addColorStop(1, "rgba(252,244,230,0)");
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = `rgba(184,121,74,${ease(S.mix)})`;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    }

    // leaves on the surface; they sink as the milk goes in
    for (const L of leaves) {
      const land = seg(S.leaves, L.d, L.d + 0.28);
      if (land < 1) continue;
      const [x, y] = polar(L, ang);
      leaf(x, y, L, 1, (1 - 0.45 * ease(S.steep)) * (1 - 0.85 * ease(S.mix)));
    }
    for (const G of ginger) {
      if (seg(S.ginger, G.d, G.d + 0.35) < 1) continue;
      const [x, y] = polar(G, ang * 0.8);
      chunk(x, y, G, 1, 1 - 0.6 * ease(S.mix));
    }

    // bubbles
    for (const b of bubbles) {
      const k = b.age / b.life;
      ctx.strokeStyle = `rgba(255,248,235,${0.55 * (1 - k)})`;
      ctx.lineWidth = Math.max(0.8, R * 0.006);
      ctx.beginPath(); ctx.arc(cx + b.x * R, cy + b.y * R, R * b.r * (0.4 + k), 0, TAU); ctx.stroke();
    }

    // the boil: foam climbing in from the rim
    if (S.foam > 0.01) {
      const inner = R * 0.945 * (1 - 0.55 * S.foam);
      const fr = ctx.createRadialGradient(cx, cy, inner * 0.92, cx, cy, R * 0.95);
      const fc = S.mix > 0.5 ? "232,200,160" : "205,160,112";
      fr.addColorStop(0, `rgba(${fc},0)`); fr.addColorStop(0.25, `rgba(${fc},${0.85 * S.foam})`); fr.addColorStop(1, `rgba(${fc},${0.95 * S.foam})`);
      ctx.fillStyle = fr; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
      for (const f of foamBits) {
        const rr = lerp(inner / R, 0.94, f.u);
        const a2 = f.th + ang * 0.3 + Math.sin(t * 2 + f.th * 3) * 0.02;
        ctx.strokeStyle = `rgba(255,240,220,${0.5 * S.foam})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a2) * rr * R, cy + Math.sin(a2) * rr * R, R * 0.018 * f.s, 0, TAU); ctx.stroke();
      }
    }

    // a soft reflection of the kitchen light
    const sh = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, 0, cx - R * 0.35, cy - R * 0.4, R * 0.7);
    sh.addColorStop(0, "rgba(255,250,240,0.12)"); sh.addColorStop(1, "rgba(255,250,240,0)");
    ctx.fillStyle = sh; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.restore();
  }

  function polar(o, ang) {
    const spin = ang * (1.15 - 0.55 * o.rr);
    return [cx + Math.cos(o.th + spin) * o.rr * R * 0.9, cy + Math.sin(o.th + spin) * o.rr * R * 0.9];
  }

  function leaf(x, y, L, scale, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y); ctx.rotate(L.rot);
    ctx.fillStyle = L.c;
    const z = R * 0.012 * L.s * scale;
    ctx.beginPath(); ctx.ellipse(0, 0, z * 1.5, z, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function chunk(x, y, G, scale, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y); ctx.rotate(G.rot);
    const z = R * 0.055 * G.s * scale;
    ctx.beginPath();
    G.pts.forEach(([a, m], k) => { const px = Math.cos(a) * z * m, py = Math.sin(a) * z * m * 0.8; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    ctx.closePath();
    const g = ctx.createRadialGradient(-z * 0.3, -z * 0.3, 0, 0, 0, z);
    g.addColorStop(0, "#f3dd9e"); g.addColorStop(1, "#c79c55");
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(120,80,30,0.6)"; ctx.lineWidth = Math.max(0.8, z * 0.08); ctx.stroke();
    ctx.strokeStyle = "rgba(150,110,50,0.35)"; ctx.lineWidth = Math.max(0.6, z * 0.04);
    for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(-z * 0.5, k * z * 0.22); ctx.lineTo(z * 0.5, k * z * 0.22 + z * 0.08); ctx.stroke(); }
    ctx.restore();
  }

  // things on their way into the pot: big near the camera, shrinking as they fall
  function falling(S, ang) {
    for (const G of ginger) {
      const f = seg(S.ginger, G.d, G.d + 0.35);
      if (f <= 0 || f >= 1) continue;
      const [x, y] = polar(G, ang * 0.8);
      const e = f * f;
      chunk(x + (1 - e) * R * 0.2, y - (1 - e) * R * 0.9, G, lerp(2.6, 1, e), clamp(f * 3));
      if (f > 0.85) splash(x, y, (f - 0.85) / 0.15);
    }
    for (const L of leaves) {
      const f = seg(S.leaves, L.d, L.d + 0.28);
      if (f <= 0 || f >= 1) continue;
      const [x, y] = polar(L, ang);
      const e = f * f;
      leaf(x + (1 - e) * R * 0.5, y - (1 - e) * R * 1.1, L, lerp(2.4, 1, e), clamp(f * 2.5));
    }
  }

  function splash(x, y, k) {
    ctx.strokeStyle = `rgba(255,250,240,${0.6 * (1 - k)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x, y, R * (0.04 + 0.12 * k), 0, TAU); ctx.stroke();
  }

  function stream(x, y, width, color, t, a) {
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = color; ctx.lineCap = "round";
    ctx.lineWidth = width;
    ctx.beginPath();
    const top = -40;
    for (let k = 0; k <= 20; k++) {
      const u = k / 20;
      const yy = lerp(top, y, u), xx = x + Math.sin(u * 9 - t * 14) * width * 0.12 * (1 - u);
      k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
    }
    ctx.stroke();
    ctx.lineWidth = width * 0.25; ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.stroke();
    ctx.restore();
  }

  function steam(x, y, spread, a, t, n) {
    if (a <= 0.01) return;
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const ph = i * 1.7;
      const drift = (t * 0.35 + i / n) % 1;
      const ox = x + (i - (n - 1) / 2) * spread / n;
      const pts = [];
      for (let k = 0; k <= 16; k++) {
        const u = k / 16;
        const yy = y - (u * 2.3 + drift * 0.5) * R;
        const xx = ox + Math.sin(u * 4 + t * 1.3 + ph) * R * 0.16 * u + Math.sin(t * 0.7 + ph) * R * 0.05;
        pts.push([xx, yy]);
      }
      const fade = Math.sin(Math.PI * drift);
      const g = ctx.createLinearGradient(0, y, 0, y - R * 2.6);
      g.addColorStop(0, "rgba(255,248,236,0)");
      g.addColorStop(0.2, `rgba(255,248,236,${0.09 * a * fade})`);
      g.addColorStop(1, "rgba(255,248,236,0)");
      ctx.strokeStyle = g;
      for (const w of [R * 0.22, R * 0.12, R * 0.05]) {
        ctx.lineWidth = w;
        ctx.beginPath();
        pts.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function kulhad(S, t, ang) {
    const Rk = R * 0.8;
    // shadow
    const sh = ctx.createRadialGradient(cx + Rk * 0.08, cy + Rk * 0.14, Rk * 0.7, cx + Rk * 0.08, cy + Rk * 0.14, Rk * 1.3);
    sh.addColorStop(0, "rgba(0,0,0,0.6)"); sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(cx + Rk * 0.08, cy + Rk * 0.14, Rk * 1.3, 0, TAU); ctx.fill();
    // rim
    const rim = ctx.createRadialGradient(cx - Rk * 0.4, cy - Rk * 0.4, Rk * 0.2, cx, cy, Rk);
    rim.addColorStop(0, "#d3825e"); rim.addColorStop(0.7, "#a5482c"); rim.addColorStop(1, "#7a321d");
    ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(cx, cy, Rk, 0, TAU); ctx.fill();
    ctx.strokeStyle = "rgba(60,20,10,0.5)"; ctx.lineWidth = Rk * 0.02;
    ctx.beginPath(); ctx.arc(cx, cy, Rk * 0.99, 0, TAU); ctx.stroke();
    ctx.strokeStyle = "rgba(240,170,130,0.35)"; ctx.lineWidth = Rk * 0.025;
    ctx.beginPath(); ctx.arc(cx, cy, Rk * 0.9, 0, TAU); ctx.stroke();
    // inner wall, tapering to a small floor
    const wall = ctx.createRadialGradient(cx + Rk * 0.1, cy + Rk * 0.1, Rk * 0.35, cx, cy, Rk * 0.9);
    wall.addColorStop(0, "#4a1d10"); wall.addColorStop(1, "#8c3b22");
    ctx.fillStyle = wall; ctx.beginPath(); ctx.arc(cx, cy, Rk * 0.88, 0, TAU); ctx.fill();
    // clay grain
    for (const d of clayDots) {
      const rr = lerp(0.89, 0.99, d.u);
      ctx.fillStyle = d.s > 0.5 ? "rgba(255,210,170,0.18)" : "rgba(60,20,10,0.25)";
      ctx.beginPath(); ctx.arc(cx + Math.cos(d.th) * rr * Rk, cy + Math.sin(d.th) * rr * Rk, Rk * 0.008 * (1 + d.s), 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = "rgba(255,225,195,0.35)"; ctx.lineWidth = Rk * 0.015;
    ctx.beginPath(); ctx.arc(cx, cy, Rk * 0.94, Math.PI * 1.0, Math.PI * 1.55); ctx.stroke();

    // chai rising: the surface widens as the cup fills
    if (S.fill > 0) {
      const rl = lerp(Rk * 0.42, Rk * 0.84, ease(S.fill));
      const cg = ctx.createRadialGradient(cx - rl * 0.3, cy - rl * 0.3, 0, cx, cy, rl);
      cg.addColorStop(0, "#c98d5a"); cg.addColorStop(1, "#9b6136");
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, rl, 0, TAU); ctx.fill();
      // froth at the edge, and a skin of malai beginning to form
      const ring = ctx.createRadialGradient(cx, cy, rl * 0.7, cx, cy, rl);
      ring.addColorStop(0, "rgba(232,200,160,0)"); ring.addColorStop(1, `rgba(232,200,160,${0.55 * ease(S.fill)})`);
      ctx.fillStyle = ring; ctx.beginPath(); ctx.arc(cx, cy, rl, 0, TAU); ctx.fill();
      for (const f of foamBits) {
        const a2 = f.th + ang * 0.15, rr = rl * (0.8 + 0.18 * f.u);
        ctx.strokeStyle = `rgba(250,232,205,${0.35 * ease(S.fill) * f.u})`; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a2) * rr, cy + Math.sin(a2) * rr, rl * 0.012 * f.s, 0, TAU); ctx.stroke();
      }
      const gl = ctx.createRadialGradient(cx - rl * 0.35, cy - rl * 0.4, 0, cx - rl * 0.35, cy - rl * 0.4, rl * 0.6);
      gl.addColorStop(0, "rgba(255,248,235,0.22)"); gl.addColorStop(1, "rgba(255,248,235,0)");
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, rl, 0, TAU); ctx.fill();
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* ---------- the state at scroll position p ---------- */

  function state(p) {
    let foam = 0;
    for (let k = 0; k < 3; k++) {
      const c = 0.565 + k * 0.04;
      foam = Math.max(foam, Math.sin(Math.PI * seg(p, c - 0.018, c + 0.018)));
    }
    const fire = lerp(0.35, 1, ease(seg(p, 0.1, 0.2)));
    return {
      water: seg(p, 0.11, 0.19),
      pourWater: seg(p, 0.105, 0.115) * (1 - seg(p, 0.185, 0.2)),
      heat: seg(p, 0.17, 0.26),
      ginger: seg(p, 0.27, 0.37),
      leaves: seg(p, 0.41, 0.49),
      steep: seg(p, 0.42, 0.56),
      boil: seg(p, 0.53, 0.56) * (1 - 0.65 * seg(p, 0.67, 0.71)),
      foam,
      flame: fire * (1 - 0.5 * foam) * (1 - 0.35 * seg(p, 0.67, 0.71)) * (1 - seg(p, 0.8, 0.84)),
      milk: seg(p, 0.69, 0.79),
      pourMilk: seg(p, 0.685, 0.695) * (1 - seg(p, 0.755, 0.77)),
      mix: seg(p, 0.71, 0.81),
      cut: ease(seg(p, 0.83, 0.88)),
      fill: seg(p, 0.85, 0.94),
      pourChai: seg(p, 0.845, 0.855) * (1 - seg(p, 0.93, 0.945)),
      steam: seg(p, 0.88, 0.96),
    };
  }

  /* ---------- loop ---------- */

  let target = 0, sp = 0, t = 0, last = performance.now(), running = false, dirty = true;
  const shown = new Array(chapters.length).fill(-1);
  let railOn = -1;

  function readScroll() {
    const r = story.getBoundingClientRect();
    target = clamp(-r.top / (r.height - innerHeight));
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const moving = !still.matches;
    if (moving) t += dt;
    const before = sp;
    sp += (target - sp) * (moving ? Math.min(1, dt * 7) : 1);
    if (Math.abs(target - sp) < 0.0002) sp = target;
    const S = state(sp);
    const ang = t * 0.22 + sp * 9;

    // bubbles: a few while it heats, a crowd at the boil
    if (moving) {
      const rate = S.heat * 4 + S.boil * 70 + S.foam * 40;
      const want = rate * dt * (1 - S.cut);
      for (let n = want + Math.random(); n >= 1; n--) {
        const rr = Math.sqrt(Math.random()) * 0.8, th = Math.random() * TAU;
        bubbles.push({ x: Math.cos(th) * rr, y: Math.sin(th) * rr, r: 0.01 + Math.random() * (0.012 + 0.02 * S.boil), age: 0, life: 0.25 + Math.random() * 0.5 });
      }
      bubbles = bubbles.filter((b) => (b.age += dt) < b.life);
      if (bubbles.length > 400) bubbles.splice(0, bubbles.length - 400);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(bg, 0, 0, W, H);

    // the pot, moving away as the cup arrives
    const pa = clamp(1 - S.cut * 1.7);
    if (pa > 0.01) {
      ctx.save();
      ctx.globalAlpha = pa;
      const z = 1 + 0.3 * S.cut;
      ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy);
      grate(1);
      flame(S.flame * (1 - S.cut), t, 1);
      pan();
      liquid(S, t, ang);
      falling(S, ang);
      ctx.restore();
      stream(cx - R * 0.28, cy - R * 0.22, R * 0.05, "rgba(190,220,232,0.75)", t, S.pourWater * pa);
      stream(cx - R * 0.28, cy - R * 0.22, R * 0.075, "rgba(250,244,232,0.95)", t, S.pourMilk * pa);
      steam(cx, cy - R * 0.2, R * 1.2, (S.boil * 0.7 + S.foam * 0.6 + S.mix * 0.4) * pa, t, 5);
    }
    if (S.cut > 0.01) {
      ctx.save();
      ctx.globalAlpha = S.cut;
      const z = lerp(0.82, 1, S.cut);
      ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy);
      kulhad(S, t, ang);
      ctx.restore();
      stream(cx + R * 0.05, cy, R * 0.06, "rgba(176,112,66,0.95)", t, S.pourChai * S.cut);
      steam(cx, cy - R * 0.1, R * 0.9, S.steam, t, 4);
    }

    // chapter words
    chapters.forEach((el, i) => {
      const [a, b] = RANGES[i];
      const w = (b - a) * 0.28;
      let o = Math.min(seg(sp, a, a + w), 1 - seg(sp, b - w, b));
      if (i === 0) o = 1 - seg(sp, b - w, b);
      if (i === chapters.length - 1) o = seg(sp, a, a + w);
      o = Math.round(ease(o) * 100) / 100;
      if (o !== shown[i]) {
        shown[i] = o;
        el.style.opacity = o;
        el.style.setProperty("--d", `${(1 - o) * 24}px`);
        el.style.visibility = o > 0 ? "visible" : "hidden";
      }
    });
    const on = RANGES.findIndex(([a, b]) => sp >= a && sp < b) - 1;
    if (on !== railOn) {
      railOn = on;
      railItems.forEach((li, i) => li.classList.toggle("on", i === on));
    }

    dirty = false;
    const settled = sp === before && !moving;
    if (running && !settled) requestAnimationFrame(frame);
    else running = false;
  }

  function wake() {
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  }

  // draw only while the story is on screen
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); else running = false; }).observe(story);
  const top = document.querySelector(".top");
  const solid = () => top.classList.toggle("solid", story.getBoundingClientRect().bottom < 80);
  addEventListener("scroll", () => { readScroll(); solid(); if (visible) wake(); }, { passive: true });
  solid();
  addEventListener("resize", () => { resize(); readScroll(); wake(); });
  still.addEventListener?.("change", wake);
  resize(); readScroll(); sp = target; wake();

  /* ---------- the order box ---------- */
  const q = document.getElementById("q");
  document.querySelectorAll("[data-q]").forEach((b) =>
    b.addEventListener("click", () => { q.value = q.textContent = clamp(+q.textContent + +b.dataset.q, 1, 9); })
  );
  const toast = document.getElementById("toast");
  let tt;
  document.getElementById("buy").addEventListener("click", () => {
    toast.textContent = "Ubaal is a concept by Scaleqode. Nothing is for sale here, but the page is real.";
    toast.classList.add("show");
    clearTimeout(tt); tt = setTimeout(() => toast.classList.remove("show"), 3200);
  });
})();
