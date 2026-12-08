/* Ubaal: shaam ki chai.
   The tapri at the top is one SVG. Below it, everyone sitting at the stall is drawn
   in code, and a tray of kulhads follows a road worked out from where each of them is
   holding out a hand, so it lands in the right hands on any screen size. */
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- the hero fits the tapri to the screen ---------- */
  const tapri = document.getElementById("tapri");
  const hero = document.querySelector(".hero");
  function fitHero() {
    const a = hero.clientWidth / hero.clientHeight;
    if (a >= 1440 / 900) { tapri.setAttribute("viewBox", "0 0 1440 900"); return; }
    let vw = 900 * a;
    if (vw >= 640) {
      tapri.setAttribute("viewBox", `${clamp(960 - vw / 2, 0, 1440 - vw)} 0 ${vw} 900`);
    } else {
      // a phone: keep the stall and the bench in frame, and let the sky grow upward for the words
      vw = 700;
      const vh = vw / a;
      tapri.setAttribute("viewBox", `${600} ${900 - vh + 40} ${vw} ${vh}`);
    }
  }

  /* ---------- people ---------- */
  const SKIN = ["#8d5a3b", "#a8714a", "#6f4630", "#c08a62", "#9a6544"];

  function kulhad(x, y, cls = "cup") {
    return `<g transform="translate(${x} ${y})"><g class="${cls}">
      <g class="steam" fill="none" stroke="#fff6e6" stroke-linecap="round">
        <path d="M-4 -16 q-6 -12 2 -22 q7 -10 -1 -22" /><path d="M5 -16 q-6 -14 2 -26 q7 -10 -1 -22" /></g>
      <path d="M-11 -12 H11 L8 12 H-8Z" fill="#b5532f" />
      <path d="M-11 -12 H11 L10.5 -8 H-10.5Z" fill="#cf6a42" />
      <ellipse cx="0" cy="-12" rx="11" ry="3.4" fill="#a66a3c" />
      <circle class="anchor" cx="0" cy="0" r="1" fill="none" />
    </g></g>`;
  }

  // one seated person facing right; the cup sits in the raised hand
  function seated(o) {
    const x = o.x, sk = o.skin, sh = o.shirt, shd = o.shirtDark || sh, pa = o.pants;
    const hair = {
      short: `<path d="M${x - 25} 80 Q${x - 24} 54 ${x + 2} 55 Q${x + 26} 56 ${x + 25} 78 Q${x + 16} 66 ${x} 66 Q${x - 14} 66 ${x - 25} 80Z" fill="${o.hair}" />`,
      long: `<path d="M${x - 25} 82 Q${x - 26} 54 ${x + 2} 55 Q${x + 27} 56 ${x + 24} 80 Q${x + 14} 66 ${x - 2} 68 Q${x - 12} 72 ${x - 14} 96 Q${x - 18} 130 ${x - 30} 140 Q${x - 34} 110 ${x - 25} 82Z" fill="${o.hair}" />`,
      bald: `<path d="M${x - 25} 84 Q${x - 26} 70 ${x - 18} 64 Q${x - 22} 78 ${x - 20} 92Z M${x + 22} 70 Q${x + 26} 78 ${x + 24} 86 Q${x + 18} 80 ${x + 22} 70Z" fill="${o.hair}" />`,
    }[o.hairStyle || "short"];
    const face = `
      <path d="M${x + 6} 83 q4 3 8 0" stroke="#2b1a12" stroke-width="2" fill="none" stroke-linecap="round" />
      <path d="M${x + 11} 95 q4 2 8 -1" stroke="#2b1a12" stroke-width="1.6" fill="none" stroke-linecap="round" />
      <circle cx="${x - 8}" cy="85" r="5" fill="${sk}" stroke="rgba(0,0,0,0.15)" />`;
    return `<g class="person">
      <path d="M${x - 8} 128 Q${x + 4} 172 ${x + 40} 192" stroke="${shd}" stroke-width="16" fill="none" stroke-linecap="round" />
      <circle cx="${x + 42}" cy="192" r="7.5" fill="${sk}" />
      <path d="M${x - 10} 206 L${x + 56} 208" stroke="${pa}" stroke-width="30" stroke-linecap="round" />
      <path d="M${x + 56} 208 L${x + 62} 278" stroke="${pa}" stroke-width="24" stroke-linecap="round" />
      <ellipse cx="${x + 72}" cy="284" rx="17" ry="8" fill="${o.shoes || "#2a2220"}" />
      ${o.lap || ""}
      <path class="body" d="M${x - 32} 212 Q${x - 38} 150 ${x - 20} 122 Q${x} 108 ${x + 20} 122 Q${x + 34} 150 ${x + 28} 212Z" fill="${sh}" />
      ${o.overBody || ""}
      <g class="head">
        <rect x="${x - 7}" y="98" width="14" height="18" fill="${sk}" />
        <circle cx="${x}" cy="82" r="24" fill="${sk}" />
        ${hair}${face}${o.onHead || ""}
      </g>
      <path d="M${x + 12} 126 Q${x + 20} 160 ${x + 24} 168 Q${x + 34} 160 ${x + 46} 152" stroke="${sh}" stroke-width="17" fill="none" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="${x + 48}" cy="150" r="8" fill="${sk}" />
      ${o.noCup ? "" : kulhad(x + 50, 138)}
    </g>`;
  }

  const mirror = (svg, cx) => `<g transform="translate(${2 * cx} 0) scale(-1 1)">${svg}</g>`;
  const shadow = (cx, rx) => `<ellipse cx="${cx}" cy="292" rx="${rx}" ry="8" fill="rgba(0,0,0,0.28)" />`;
  const stool = (x) => `<rect x="${x - 44}" y="212" width="96" height="11" rx="3" fill="#7a4a2c" />
    <path d="M${x - 34} 223 L${x - 40} 290 M${x + 42} 223 L${x + 48} 290" stroke="#4f2f1c" stroke-width="7" stroke-linecap="round" />`;
  const bench = (x1, x2) => `<rect x="${x1}" y="212" width="${x2 - x1}" height="12" rx="3" fill="#6b4229" />
    <path d="M${x1 + 14} 224 V290 M${x2 - 14} 224 V290" stroke="#4a2c1b" stroke-width="8" stroke-linecap="round" />`;

  const PEOPLE = {
    auto: () => `
      ${shadow(150, 150)}
      <g>
        <path d="M-10 286 V170 Q-10 140 20 138 H96 Q110 140 112 170 V286Z" fill="#2f7d4f" />
        <path d="M-22 150 Q-24 70 40 62 H92 Q118 66 120 150Z" fill="#e9c43b" />
        <path d="M-22 150 H120" stroke="#2a2a2a" stroke-width="6" />
        <rect x="6" y="178" width="70" height="40" rx="6" fill="#26493a" />
        <circle cx="30" cy="282" r="18" fill="#1d1b1a" /><circle cx="30" cy="282" r="7" fill="#6b6b6b" />
      </g>
      ${stool(176)}
      ${seated({ x: 170, skin: SKIN[0], hair: "#1e1512", shirt: "#c8b27e", shirtDark: "#a8935f", pants: "#4b4a52",
        onHead: `<path d="M150 70 Q152 50 172 50 Q192 50 194 68 L210 72 Q196 76 150 74Z" fill="#e9e2d0" />` })}`,

    students: () => `
      ${shadow(170, 165)}
      ${bench(40, 300)}
      <g><rect x="150" y="196" width="40" height="8" rx="2" fill="#5b7fc4" /><rect x="152" y="188" width="36" height="8" rx="2" fill="#e8b64c" /><rect x="149" y="180" width="38" height="8" rx="2" fill="#d4553d" /></g>
      ${seated({ x: 92, skin: SKIN[3], hair: "#241a14", shirt: "#6f8fbf", shirtDark: "#58739e", pants: "#3a4157" })}
      ${mirror(seated({ x: 248, skin: SKIN[1], hair: "#1a1410", hairStyle: "long", shirt: "#d98c6a", shirtDark: "#b8714f", pants: "#2f3a4f" }), 248)}`,

    uncle: () => `
      ${shadow(170, 120)}
      ${stool(176)}
      ${seated({ x: 170, skin: SKIN[4], hair: "#cfc8bd", hairStyle: "bald", shirt: "#efe9dc", shirtDark: "#d8d0c0", pants: "#e3dccd", shoes: "#5a3a26",
        lap: `<g transform="rotate(-8 150 196)"><rect x="118" y="178" width="70" height="40" rx="2" fill="#f4efe2" stroke="#b9b1a0" /><path d="M126 188 H180 M126 196 H170 M126 204 H178" stroke="#a89f8c" stroke-width="2" /></g>`,
        onHead: `<circle cx="180" cy="82" r="8" fill="none" stroke="#3b2a22" stroke-width="2" /><path d="M172 81 H160" stroke="#3b2a22" stroke-width="2" />
                 <path d="M178 92 q6 4 14 0" stroke="#efe9dc" stroke-width="4" fill="none" stroke-linecap="round" />` })}`,

    rider: () => `
      ${shadow(170, 130)}
      <rect x="60" y="214" width="230" height="78" rx="4" fill="#3a3340" /><rect x="60" y="214" width="230" height="8" fill="#4a4250" />
      ${seated({ x: 170, skin: SKIN[2], hair: "#120d0b", shirt: "#2d4a7a", shirtDark: "#243c63", pants: "#222634",
        lap: `<g><path d="M112 200 Q112 168 144 168 Q176 168 176 200Z" fill="#c94a3a" /><path d="M136 178 H172 V196 H136Z" fill="#2a2f3a" opacity="0.85" /></g>`,
        overBody: `<path d="M150 124 Q170 116 190 124 L186 140 Q170 132 154 140Z" fill="#355a92" />` })}
      <g class="drops" fill="#9fb3e6" opacity="0.55"><circle cx="146" cy="66" r="2" /><circle cx="190" cy="74" r="1.6" /></g>`,

    office: () => `
      ${shadow(170, 140)}
      ${bench(80, 300)}
      <g><rect x="232" y="168" width="54" height="44" rx="6" fill="#4a3a33" /><path d="M240 168 Q259 140 278 168" stroke="#4a3a33" stroke-width="5" fill="none" /></g>
      ${seated({ x: 150, skin: SKIN[3], hair: "#1d1511", hairStyle: "long", shirt: "#3f7f7a", shirtDark: "#336a66", pants: "#2c2a33",
        overBody: `<path d="M128 124 Q150 150 176 128 L178 214 L168 214 Q160 160 134 132Z" fill="#e8b64c" opacity="0.85" />` })}`,

    you: () => `
      ${shadow(170, 80)}
      ${stool(170)}
      ${kulhad(170, 198)}
      <text x="170" y="256" text-anchor="middle" class="note">aapke liye</text>`,
  };

  const stops = [...document.querySelectorAll(".stop")];
  stops.forEach((stop) => {
    const who = stop.querySelector(".who");
    const kind = who.dataset.person;
    let inner = PEOPLE[kind]();
    if (stop.classList.contains("flip") && kind !== "you") inner = mirror(inner, 170);
    who.innerHTML = `<svg viewBox="0 0 340 300" role="img" aria-label="${stop.querySelector("h2").textContent}">${inner}</svg>`;
  });
  const noteStyle = document.createElement("style");
  noteStyle.textContent = ".note{font:italic 400 20px var(--serif);fill:rgba(244,236,224,.7)}";
  document.head.appendChild(noteStyle);

  /* ---------- the tray ---------- */
  const tray = document.getElementById("tray");
  const slots = [[22, 74], [48, 74], [74, 74], [100, 74], [35, 60], [64, 60], [93, 60]];
  tray.innerHTML = `<svg viewBox="0 0 128 110">
    <path d="M22 66 Q64 -4 106 66" stroke="#8c9295" stroke-width="4" fill="none" />
    <g class="steam" fill="none" stroke="#fff6e6" stroke-linecap="round"><path d="M50 40 q-6 -12 2 -22 q7 -10 -1 -22" /><path d="M64 38 q-6 -14 2 -26 q7 -10 -1 -22" /><path d="M78 40 q-6 -12 2 -22 q7 -10 -1 -22" /></g>
    ${[4, 5, 6, 0, 1, 2, 3].map((i) => {
      const [x, y] = slots[i], back = i > 3;
      return `<g transform="translate(${x} ${y})"><g class="k" data-i="${i}">
        <path d="M-11 -12 H11 L8 12 H-8Z" fill="${back ? "#9d4527" : "#b5532f"}" />
        <ellipse cx="0" cy="-12" rx="11" ry="3.4" fill="#a66a3c" /></g></g>`;
    }).join("")}
    <path d="M8 76 H120" stroke="#9aa0a3" stroke-width="3" />
    <rect x="6" y="86" width="116" height="9" rx="4" fill="#6f7477" />
  </svg>`;
  const trayCups = [...tray.querySelectorAll(".k")].sort((a, b) => a.dataset.i - b.dataset.i);

  /* ---------- the road through everyone's hands ---------- */
  const journey = document.getElementById("journey");
  const roadSvg = journey.querySelector(".road");
  const road = document.getElementById("road");
  let samples = [], anchors = [], cupsBefore = [];

  function buildRoad() {
    const jr = journey.getBoundingClientRect();
    const W = journey.clientWidth, Hj = journey.scrollHeight;
    roadSvg.setAttribute("viewBox", `0 0 ${W} ${Hj}`);
    roadSvg.style.height = `${Hj}px`;
    const narrow = W < 760;
    anchors = stops.map((stop) => {
      const toward = stop.classList.contains("flip") ? -1 : 1;
      // of several hands, the one nearest the words; the tray waits just beyond it, clear of the knees
      const rects = [...stop.querySelectorAll(".anchor")].map((n) => n.getBoundingClientRect());
      const a = rects.sort((p, q) => toward * (q.left - p.left))[0];
      const ax = a.left + a.width / 2 - jr.left, ay = a.top + a.height / 2 - jr.top;
      return { x: clamp(ax + toward * (narrow ? 92 : 124), 60, W - 60), y: ay, stop };
    });
    const pts = [{ x: W * 0.62, y: 0 }];
    anchors.forEach((p, i) => {
      const prev = pts[pts.length - 1];
      pts.push({ x: W * (i % 2 ? 0.42 : 0.58), y: (prev.y + p.y) / 2 }); // a gentle meander between people
      pts.push(p);
    });
    pts.push({ x: W * 0.5, y: Hj - 40 });
    road.setAttribute("d", catmull(pts));
    const L = road.getTotalLength();
    samples = [];
    for (let l = 0; l <= L; l += 5) { const q = road.getPointAtLength(l); samples.push([l, q.x, q.y]); }
    let n = 0;
    cupsBefore = stops.map((s) => { const c = n; n += +s.dataset.cups; return c; });
    placeBulbs(W);
  }

  function catmull(p) {
    let d = `M${p[0].x} ${p[0].y}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C${c1x} ${c1y} ${c2x} ${c2y} ${p2.x} ${p2.y}`;
    }
    return d;
  }

  // string lights at the top of the journey
  const bulbs = document.createElement("div");
  bulbs.className = "bulbs";
  journey.prepend(bulbs);
  function placeBulbs(W) {
    const path = journey.querySelector(".lights path");
    const L = path.getTotalLength();
    bulbs.innerHTML = "";
    const n = Math.round(W / 90);
    for (let i = 1; i < n; i++) {
      const q = path.getPointAtLength((L * i) / n);
      const s = document.createElement("span");
      s.style.left = `${(q.x / 1440) * 100}%`;
      s.style.top = `${q.y + 6}px`;
      bulbs.appendChild(s);
    }
  }

  // fireflies, thicker toward the bottom as it gets darker
  const flies = journey.querySelector(".flies");
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 34; i++) {
    const f = document.createElement("i");
    f.style.left = `${rnd() * 100}%`;
    f.style.top = `${20 + Math.sqrt(rnd()) * 78}%`;
    f.style.animationDelay = `${-rnd() * 14}s, ${-rnd() * 4}s`;
    f.style.animationDuration = `${12 + rnd() * 10}s, ${3 + rnd() * 3}s`;
    flies.appendChild(f);
  }

  /* ---------- moving the tray ---------- */
  let cur = 0, target = 0, lastX = null, raf = 0;

  function findTarget() {
    const jr = journey.getBoundingClientRect();
    const y = innerHeight * 0.55 - jr.top;
    if (!samples.length) return 0;
    let lo = 0, hi = samples.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (samples[m][2] < y) lo = m + 1; else hi = m; }
    return samples[lo][0];
  }

  function at(l) {
    const i = clamp(Math.round(l / 5), 0, samples.length - 1);
    return samples[i];
  }

  function tick() {
    raf = 0;
    target = findTarget();
    const k = still.matches ? 1 : 0.085;
    cur += (target - cur) * k;
    if (Math.abs(target - cur) < 0.5) cur = target;
    const [, x, y] = at(cur);
    const dx = lastX == null ? 0 : x - lastX;
    lastX = x;
    const tilt = clamp(dx * 1.4, -9, 9);
    tray.style.transform = `translate(${x}px, ${y}px) rotate(${tilt}deg)`;

    // whoever the tray has reached has their chai
    let gone = 0;
    anchors.forEach((a, i) => {
      const served = y >= a.y - 4;
      a.stop.classList.toggle("served", served);
      if (served) gone = cupsBefore[i] + +a.stop.dataset.cups;
    });
    trayCups.forEach((c, i) => c.classList.toggle("gone", i < gone));
    tray.classList.toggle("empty", gone >= trayCups.length);

    if (cur !== target) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

  /* ---------- the words come up as you reach each person ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("near", e.isIntersecting)),
    { rootMargin: "-22% 0px -22% 0px" });
  stops.forEach((s) => io.observe(s));

  const top = document.querySelector(".top");
  const solid = () => top.classList.toggle("solid", hero.getBoundingClientRect().bottom < 80);

  let rt;
  function relayout() { fitHero(); buildRoad(); cur = findTarget(); wake(); }
  addEventListener("scroll", () => { solid(); wake(); }, { passive: true });
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(relayout, 120); });
  relayout(); solid();
  document.fonts && document.fonts.ready.then(relayout);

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
