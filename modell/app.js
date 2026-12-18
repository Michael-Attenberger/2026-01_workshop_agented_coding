// Ingolstadt 3D – virtuelles Modell der Altstadt.
// Reines JavaScript + WebGL, ohne Bibliotheken.
(function () {
  "use strict";

  const D = window.APP_DATA;
  const $ = (id) => document.getElementById(id);
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  const canvas = $("scene");

  // =========================================================
  // 1. Mathe: Vektoren und 4×4-Matrizen (spaltenweise wie WebGL)
  // =========================================================
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const normalize = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
  }

  // Parallelprojektion (für die Schattenkarte: Sonnenstrahlen sind parallel)
  function ortho(l, r, b, t, n, f) {
    return [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0,
      -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1];
  }

  function lookAt(eye, target, up) {
    const z = normalize(sub(eye, target));
    const x = normalize(cross(up, z));
    const y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
      -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
  }

  function multiply(a, b) {
    const out = new Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
        out[c * 4 + r] = s;
      }
    }
    return out;
  }

  function invert(m) {
    const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return null;
    det = 1 / det;
    return [
      (a11 * b11 - a12 * b10 + a13 * b09) * det, (a02 * b10 - a01 * b11 - a03 * b09) * det,
      (a31 * b05 - a32 * b04 + a33 * b03) * det, (a22 * b04 - a21 * b05 - a23 * b03) * det,
      (a12 * b08 - a10 * b11 - a13 * b07) * det, (a00 * b11 - a02 * b08 + a03 * b07) * det,
      (a32 * b02 - a30 * b05 - a33 * b01) * det, (a20 * b05 - a22 * b02 + a23 * b01) * det,
      (a10 * b10 - a11 * b08 + a13 * b06) * det, (a01 * b08 - a00 * b10 - a03 * b06) * det,
      (a30 * b04 - a31 * b02 + a33 * b00) * det, (a21 * b02 - a20 * b04 - a23 * b00) * det,
      (a11 * b07 - a10 * b09 - a12 * b06) * det, (a00 * b09 - a01 * b07 + a02 * b06) * det,
      (a31 * b01 - a30 * b03 - a32 * b00) * det, (a20 * b03 - a21 * b01 + a22 * b00) * det,
    ];
  }

  function transform(m, v) {
    const out = [0, 0, 0, 0];
    for (let r = 0; r < 4; r++) out[r] = m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * v[3];
    return out;
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  const shade = (c, f) => [clamp(c[0] * f, 0, 1), clamp(c[1] * f, 0, 1), clamp(c[2] * f, 0, 1)];

  // Zufall mit festem Startwert: das Modell sieht bei jedem Start gleich aus
  function seededRandom(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // =========================================================
  // 2. Geometrie: alles landet in einer Liste von Dreiecken
  //    pro Ecke: Position (3), Normale (3), Farbe (3), Wahrzeichen-Nummer (1)
  // =========================================================
  // Zwei Listen: flacher Boden (wird ohne Tiefentest in fester Reihenfolge gezeichnet)
  // und alles, was hochsteht (Häuser, Bäume, Brücke … mit Tiefentest).
  let verts = [];
  const groundVerts = [];
  let sink = verts; // in diese Liste schreiben die Bau-Funktionen gerade
  const pickBoxes = []; // Quader zum Anklicken: { min, max, id } (id 0 = normales Haus)

  const ID_WATER = -1;
  const ID_HOUSE = -2;     // normale Häuser (nachts leuchtende Fenster)
  const ID_SHIP_LIGHT = -3; // Schiffsaufbauten, die nachts leuchten

  function pushVert(p, n, c, id) {
    sink.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], id);
  }

  // Vieleck mit nach außen zeigender Normale (bezogen auf den Mittelpunkt des Körpers)
  function addPoly(pts, center, color, id) {
    let n = normalize(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    const mid = [0, 0, 0];
    pts.forEach((p) => { mid[0] += p[0] / pts.length; mid[1] += p[1] / pts.length; mid[2] += p[2] / pts.length; });
    if (dot(n, sub(mid, center)) < 0) n = [-n[0], -n[1], -n[2]];
    for (let i = 1; i < pts.length - 1; i++) {
      pushVert(pts[0], n, color, id);
      pushVert(pts[i], n, color, id);
      pushVert(pts[i + 1], n, color, id);
    }
  }

  // Ecken eines Rechtecks im Grundriss, optional gedreht (Grad)
  function rectCorners(x, z, w, d, rot) {
    const a = ((rot || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]
      .map(([px, pz]) => [x + px * c - pz * s, z + px * s + pz * c]);
  }

  function boundsOf(corners, y0, y1) {
    const xs = corners.map((c) => c[0]), zs = corners.map((c) => c[1]);
    return { min: [Math.min(...xs), y0, Math.min(...zs)], max: [Math.max(...xs), y1, Math.max(...zs)] };
  }

  // Säule (ohne Boden) aus einem konvexen Grundriss, z. B. 4 Ecken = Quader, 5 Ecken = Schiffsrumpf mit Bug
  function addPrism(corners, y0, y1, color, id) {
    const n = corners.length;
    const cx = corners.reduce((s, c) => s + c[0], 0) / n, cz = corners.reduce((s, c) => s + c[1], 0) / n;
    const center = [cx, (y0 + y1) / 2, cz];
    addPoly(corners.map((c) => [c[0], y1, c[1]]), [cx, y0 - 1, cz], color, id);
    const sideColor = shade(color, 0.97);
    for (let i = 0; i < n; i++) {
      const a = corners[i], b = corners[(i + 1) % n];
      addPoly([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], center, sideColor, id);
    }
  }

  // Turmspitze
  function addPyramid(corners, y, h, color, id) {
    const cx = (corners[0][0] + corners[2][0]) / 2, cz = (corners[0][1] + corners[2][1]) / 2;
    const apex = [cx, y + h, cz], center = [cx, y + h / 4, cz];
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4];
      addPoly([[a[0], y, a[1]], [b[0], y, b[1]], apex], center, color, id);
    }
  }

  // Satteldach, First entlang der längeren Seite
  function addGable(x, z, w, d, y, h, color, id) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, yr = y + h;
    const center = [x, y + h / 3, z];
    const gableColor = shade(color, 1.12);
    if (w >= d) {
      addPoly([[x0, y, z0], [x1, y, z0], [x1, yr, z], [x0, yr, z]], center, color, id);
      addPoly([[x0, y, z1], [x1, y, z1], [x1, yr, z], [x0, yr, z]], center, color, id);
      addPoly([[x0, y, z0], [x0, y, z1], [x0, yr, z]], center, gableColor, id);
      addPoly([[x1, y, z0], [x1, y, z1], [x1, yr, z]], center, gableColor, id);
    } else {
      addPoly([[x0, y, z0], [x0, y, z1], [x, yr, z1], [x, yr, z0]], center, color, id);
      addPoly([[x1, y, z0], [x1, y, z1], [x, yr, z1], [x, yr, z0]], center, color, id);
      addPoly([[x0, y, z0], [x1, y, z0], [x, yr, z0]], center, gableColor, id);
      addPoly([[x0, y, z1], [x1, y, z1], [x, yr, z1]], center, gableColor, id);
    }
  }

  // Flaches Rechteck auf dem Boden
  function addFlat(x0, z0, x1, z1, y, color, id) {
    addPoly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [(x0 + x1) / 2, y - 1, (z0 + z1) / 2], color, id || 0);
  }

  // ---------- Altstadt-Umriss ----------
  const T = D.oldTown;
  function townMetric(x, z) {
    return Math.pow(Math.abs(x - T.cx) / T.rx, T.power) + Math.pow(Math.abs(z - T.cz) / T.rz, T.power);
  }
  function townOutline(count) {
    const pts = [];
    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      pts.push([
        T.cx + T.rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / T.power),
        T.cz + T.rz * Math.sign(s) * Math.pow(Math.abs(s), 2 / T.power),
      ]);
    }
    return pts;
  }
  function streetExtent(z) {
    // halbe Breite der Altstadt in Höhe z
    const r = 1 - Math.pow(Math.abs(z - T.cz) / T.rz, T.power);
    return r <= 0 ? 0 : T.rx * Math.pow(r, 1 / T.power);
  }
  function streetExtentZ(x) {
    const r = 1 - Math.pow(Math.abs(x - T.cx) / T.rx, T.power);
    return r <= 0 ? 0 : T.rz * Math.pow(r, 1 / T.power);
  }

  function hitsStreet(x0, z0, x1, z1, margin) {
    return D.streets.some((s) => {
      const half = s.width / 2 + margin;
      return s.axis === "x"
        ? z1 > s.at - half && z0 < s.at + half
        : x1 > s.at - half && x0 < s.at + half;
    });
  }
  const overlaps = (a, x0, z0, x1, z1, m) =>
    x1 > a.min[0] - m && x0 < a.max[0] + m && z1 > a.min[2] - m && z0 < a.max[2] + m;

  // ---------- Wahrzeichen ----------
  const landmarks = D.landmarks.map((lm, i) => {
    const id = i + 1;
    const wall = hexToRgb(lm.color);
    const roof = shade(wall, 0.72);
    const bounds = { min: [Infinity, 0, Infinity], max: [-Infinity, 0, -Infinity] };
    lm.parts.forEach((p) => {
      const y = p.y || 0;
      const corners = rectCorners(p.x, p.z, p.w, p.d, p.rot);
      if (p.type === "box") addPrism(corners, y, y + p.h, wall, id);
      else if (p.type === "pyramid") addPyramid(corners, y, p.h, roof, id);
      else if (p.type === "gable") addGable(p.x, p.z, p.w, p.d, y, p.h, roof, id);
      const b = boundsOf(corners, y, y + p.h);
      pickBoxes.push({ min: b.min, max: b.max, id });
      for (let k = 0; k < 3; k++) {
        bounds.min[k] = Math.min(bounds.min[k], b.min[k]);
        bounds.max[k] = Math.max(bounds.max[k], b.max[k]);
      }
    });
    return {
      id, data: lm, bounds,
      center: [(bounds.min[0] + bounds.max[0]) / 2, bounds.max[1] * 0.35, (bounds.min[2] + bounds.max[2]) / 2],
      size: Math.max(bounds.max[0] - bounds.min[0], bounds.max[2] - bounds.min[2], bounds.max[1]),
    };
  });

  // ---------- Boden, Altstadt, Straßen, Donau, Brücke ----------
  const COLORS = {
    grass: hexToRgb("#9fb97c"),
    paved: hexToRgb("#ddd6c8"),
    street: hexToRgb("#c2baab"),
    water: hexToRgb("#3f7fb8"),
    bank: hexToRgb("#b9b08f"),
    bridge: hexToRgb("#a9a39a"),
    wall: hexToRgb("#b5ab9d"),
    house: hexToRgb("#ece7dd"),
    roof: hexToRgb("#a98575"),
    tree: hexToRgb("#5e8d4c"),
    trunk: hexToRgb("#7a5b3e"),
  };
  const R = D.river, B = D.bridge;

  // ---------- Donau: geglättete Mittellinie ----------
  // Catmull-Rom-Kurve durch die Punkte aus data.js, etwa alle 20 m ein Punkt
  const riverLine = [];
  for (let i = 0; i < R.path.length - 1; i++) {
    const p0 = R.path[Math.max(i - 1, 0)], p1 = R.path[i], p2 = R.path[i + 1], p3 = R.path[Math.min(i + 2, R.path.length - 1)];
    const steps = Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 20));
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      riverLine.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  riverLine.push(R.path[R.path.length - 1]);

  // Mitte der Donau (z) an der Stelle x
  function riverZ(x) {
    for (let i = 1; i < riverLine.length; i++) {
      const a = riverLine[i - 1], b = riverLine[i];
      if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1);
    }
    return riverLine[riverLine.length - 1][1];
  }

  // Streifen entlang der Mittellinie (für Ufer und Wasser)
  function addRiverStrip(width, color, id) {
    const side = riverLine.map((p, i) => {
      const a = riverLine[Math.max(i - 1, 0)], b = riverLine[Math.min(i + 1, riverLine.length - 1)];
      const t = normalize([b[0] - a[0], 0, b[1] - a[1]]);
      return [[p[0] - t[2] * width / 2, p[1] + t[0] * width / 2], [p[0] + t[2] * width / 2, p[1] - t[0] * width / 2]];
    });
    for (let i = 1; i < side.length; i++) {
      const [l0, r0] = side[i - 1], [l1, r1] = side[i];
      const pts = [[l0[0], 0, l0[1]], [l1[0], 0, l1[1]], [r1[0], 0, r1[1]], [r0[0], 0, r0[1]]];
      addPoly(pts, [riverLine[i][0], -1, riverLine[i][1]], color, id);
    }
  }

  // ---------- Boden: alles bei y = 0, Reihenfolge = was oben liegt ----------
  sink = groundVerts;
  addFlat(-7000, -7000, 7000, 7000, 0, COLORS.grass);
  addRiverStrip(R.width + 32, COLORS.bank, 0);

  const outline = townOutline(96);
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    addPoly([[T.cx, 0, T.cz], [a[0], 0, a[1]], [b[0], 0, b[1]]], [T.cx, -1, T.cz], COLORS.paved, 0);
  }

  D.streets.forEach((s) => {
    const h = s.width / 2;
    if (s.axis === "x") { const e = streetExtent(s.at); addFlat(T.cx - e, s.at - h, T.cx + e, s.at + h, 0, COLORS.street); }
    else { const e = streetExtentZ(s.at); addFlat(s.at - h, T.cz - e, s.at + h, T.cz + e, 0, COLORS.street); }
  });
  D.squares.forEach((q) => addFlat(q.x0, q.z0, q.x1, q.z1, 0, COLORS.street));

  // Straße zur Brücke und weiter nach Süden
  addFlat(B.x - 7, T.cz + T.rz - 5, B.x + 7, 1100, 0, COLORS.street);
  addRiverStrip(R.width, COLORS.water, ID_WATER);
  sink = verts;

  // ---------- Brücke: hoch genug, dass Schiffe darunter durchfahren ----------
  const BRIDGE_TOP = 11, BRIDGE_RAMP = 70;
  // Rampe von Höhe 0 (bei zLow) auf Höhe h (bei zHigh)
  function addRamp(x, zLow, zHigh, w, h, color) {
    const x0 = x - w / 2, x1 = x + w / 2, center = [x, h / 3, (zLow + 2 * zHigh) / 3];
    addPoly([[x0, 0, zLow], [x1, 0, zLow], [x1, h, zHigh], [x0, h, zHigh]], center, color, 0);
    addPoly([[x0, 0, zLow], [x0, 0, zHigh], [x0, h, zHigh]], center, color, 0);
    addPoly([[x1, 0, zLow], [x1, 0, zHigh], [x1, h, zHigh]], center, color, 0);
  }
  {
    const zc = riverZ(B.x), half = (R.width + 44) / 2;
    addPrism(rectCorners(B.x, zc, B.width, half * 2), BRIDGE_TOP - 2, BRIDGE_TOP, COLORS.bridge, 0);
    addRamp(B.x, zc - half - BRIDGE_RAMP, zc - half, B.width, BRIDGE_TOP, COLORS.bridge);
    addRamp(B.x, zc + half + BRIDGE_RAMP, zc + half, B.width, BRIDGE_TOP, COLORS.bridge);
    [-28, 28].forEach((dz) => addPrism(rectCorners(B.x, zc + dz, 5, 8), 0, BRIDGE_TOP - 2, shade(COLORS.bridge, 0.85), 0));
  }

  // ---------- Schiffe: eigene kleine Modelle, die später entlang der Donau bewegt werden ----------
  // Lokale Lage: Bug zeigt nach +x, Breite in z, Wasserlinie bei y = 0
  function buildShip(kind) {
    const list = [];
    sink = list;
    const hull = (len, w, h, color) => {
      const b = len / 2;
      addPrism([[-b, -w / 2], [b - w * 0.7, -w / 2], [b, 0], [b - w * 0.7, w / 2], [-b, w / 2]], 0, h, color, 0);
    };
    // Bugwelle / Kielwasser: heller Keil hinter dem Heck, knapp über dem Wasser
    const wake = (len, w) => {
      const s = -len / 2;
      addPoly([[s, 0.15, -w / 2], [s - len * 1.1, 0.15, -w * 1.3], [s - len * 1.1, 0.15, w * 1.3], [s, 0.15, w / 2]],
        [s - len, -1, 0], hexToRgb("#8fbde0"), 0);
      addPoly([[s, 0.2, -w / 4], [s - len * 0.6, 0.2, -w * 0.5], [s - len * 0.6, 0.2, w * 0.5], [s, 0.2, w / 4]],
        [s - len, -1, 0], hexToRgb("#c6def0"), 0);
      addPoly([[len / 2, 0.15, 0], [len / 2 - 6, 0.15, -w * 0.8], [len / 2 - 6, 0.15, w * 0.8]], [len / 2 - 3, -1, 0], hexToRgb("#c6def0"), 0);
    };
    if (kind === "ausflug") {
      wake(42, 9);
      hull(42, 9, 2.4, hexToRgb("#f4f6f8"));
      addPrism(rectCorners(-3, 0, 26, 7.2), 2.4, 5.2, hexToRgb("#cfe0ef"), ID_SHIP_LIGHT);  // Salon mit Fenstern
      addPrism(rectCorners(-3, 0, 27, 7.8), 5.2, 5.7, hexToRgb("#2f6fd6"), 0);  // blaues Band
      addPrism(rectCorners(11, 0, 5, 5.5), 5.7, 8, hexToRgb("#f4f6f8"), ID_SHIP_LIGHT);    // Steuerhaus
      addPrism(rectCorners(-8, 0, 16, 7.4), 7.2, 7.6, hexToRgb("#e05a47"), 0);  // Sonnendach
    } else {
      wake(70, 10);
      hull(70, 10, 2.2, hexToRgb("#3b3f46"));
      ["#c0392b", "#2e86c1", "#e6a23c", "#27ae60"].forEach((c, i) =>
        addPrism(rectCorners(15 - i * 11, 0, 10, 8), 2.2, 5, hexToRgb(c), 0));  // Container
      addPrism(rectCorners(-30, 0, 6, 8.4), 2.2, 6.5, hexToRgb("#f1f1f1"), ID_SHIP_LIGHT);  // Steuerhaus
      addPrism(rectCorners(-30, 0, 6.6, 9), 6.5, 7, hexToRgb("#3b3f46"), 0);
    }
    sink = verts;
    return list;
  }
  const shipModels = { ausflug: buildShip("ausflug"), kahn: buildShip("kahn") };

  // Länge der Donau entlang der Mittellinie (für gleichmäßige Fahrt)
  const riverDist = [0];
  for (let i = 1; i < riverLine.length; i++) {
    riverDist.push(riverDist[i - 1] + Math.hypot(riverLine[i][0] - riverLine[i - 1][0], riverLine[i][1] - riverLine[i - 1][1]));
  }
  const riverLength = riverDist[riverDist.length - 1];

  // Position und Fahrtrichtung an der Stelle s (Meter ab dem westlichen Ende)
  function riverAt(s) {
    let i = 1;
    while (i < riverDist.length - 1 && riverDist[i] < s) i++;
    const a = riverLine[i - 1], b = riverLine[i];
    const t = (s - riverDist[i - 1]) / (riverDist[i] - riverDist[i - 1] || 1);
    const dir = normalize([b[0] - a[0], 0, b[1] - a[1]]);
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: dir[0], dz: dir[2] };
  }

  // Schiffe: Geschwindigkeit in m/s (bewusst schneller als echt), + = flussabwärts nach Osten.
  // Rechtsverkehr: flussabwärts auf der Südseite, flussaufwärts auf der Nordseite.
  const ships = D.ships.map((s) => ({
    model: s.kind, speed: s.speed, pos: riverLength * s.start,
    lane: (s.speed > 0 ? 1 : -1) * R.width * 0.22, phase: Math.random() * 6,
  }));

  // ---------- Normale Häuser ----------
  const rnd = seededRandom(1385);
  const clearZones = landmarks.map((l) => l.bounds);
  const GRID = 23;
  for (let gz = T.cz - T.rz; gz <= T.cz + T.rz; gz += GRID) {
    for (let gx = T.cx - T.rx; gx <= T.cx + T.rx; gx += GRID) {
      const w = 15 + rnd() * 5, d = 15 + rnd() * 5;
      const x = gx + (rnd() - 0.5) * 3, z = gz + (rnd() - 0.5) * 3;
      const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
      if ([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].some(([px, pz]) => townMetric(px, pz) > 0.9)) continue;
      if (hitsStreet(x0, z0, x1, z1, 2)) continue;
      if (D.squares.some((q) => x1 > q.x0 && x0 < q.x1 && z1 > q.z0 && z0 < q.z1)) continue;
      if (clearZones.some((b) => overlaps(b, x0, z0, x1, z1, 8))) continue;

      const h = 8 + rnd() * 9 + (rnd() < 0.1 ? 6 : 0);
      const wall = shade(COLORS.house, 0.94 + rnd() * 0.08);
      addPrism(rectCorners(x, z, w, d), 0, h, wall, ID_HOUSE);
      let top = h;
      if (rnd() < 0.75) {
        const rh = 4 + rnd() * 3;
        addGable(x, z, w, d, h, rh, shade(COLORS.roof, 0.9 + rnd() * 0.2), 0);
        top += rh;
      }
      pickBoxes.push({ min: [x0, 0, z0], max: [x1, top, z1], id: 0 });
    }
  }

  // ---------- Stadtmauer (einzelne Mauerblöcke entlang des Umrisses) ----------
  const fine = townOutline(2400);
  let walked = 0;
  for (let i = 1; i < fine.length; i++) {
    walked += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]);
    if (walked < 9) continue;
    walked = 0;
    const [x, z] = fine[i];
    if (hitsStreet(x - 3, z - 3, x + 3, z + 3, 3)) continue;
    if (clearZones.some((b) => overlaps(b, x - 3, z - 3, x + 3, z + 3, 6))) continue;
    addPrism(rectCorners(x, z, 6, 6), 0, 8, COLORS.wall, 0);
    pickBoxes.push({ min: [x - 3, 0, z - 3], max: [x + 3, 8, z + 3], id: 0 });
  }

  // ---------- Bäume: Grüngürtel um die Altstadt und Park südlich der Donau ----------
  function addTree(x, z) {
    const s = 0.8 + rnd() * 0.5;
    addPrism(rectCorners(x, z, 1.4, 1.4), 0, 3 * s, COLORS.trunk, 0);
    addPyramid(rectCorners(x, z, 9 * s, 9 * s, rnd() * 90), 2.5 * s, 13 * s, shade(COLORS.tree, 0.85 + rnd() * 0.3), 0);
  }
  for (let i = 0; i < 1400; i++) {
    const x = -1050 + rnd() * 2100, z = -700 + rnd() * 1070;
    const m = townMetric(x, z);
    if (m < 1.25 || m > 3.2 || z > riverZ(x) - R.width / 2 - 25 || Math.abs(x - B.x) < 14) continue;
    addTree(x, z);
  }
  // Klenzepark südlich der Donau
  for (let i = 0; i < 260; i++) {
    const x = -400 + rnd() * 1150, z = riverZ(x) + R.width / 2 + 30 + rnd() * 330;
    if (Math.abs(x - B.x) < 14) continue;
    addTree(x, z);
  }

  // =========================================================
  // 3. WebGL einrichten und Shader
  // =========================================================
  const gl = (() => {
    const opts = { antialias: true, alpha: true, premultipliedAlpha: true };
    try { return canvas.getContext("webgl", opts) || canvas.getContext("experimental-webgl", opts); }
    catch (e) { return null; }
  })();

  let lang = (navigator.language || "de").toLowerCase().startsWith("de") ? "de" : "en";

  if (!gl) {
    showFatal();
    return;
  }

  const MAIN_VS = `
    attribute vec3 aPos; attribute vec3 aNormal; attribute vec3 aColor; attribute float aId;
    uniform mat4 uViewProj; uniform mat4 uModel; // uModel: Lage eines Schiffs, sonst Einheitsmatrix
    varying vec3 vN; varying vec3 vC; varying float vId; varying vec3 vP;
    void main() {
      vec4 world = uModel * vec4(aPos, 1.0);
      vN = (uModel * vec4(aNormal, 0.0)).xyz; vC = aColor; vId = aId; vP = world.xyz;
      gl_Position = uViewProj * world;
    }`;

  const MAIN_FS = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec3 vN; varying vec3 vC; varying float vId; varying vec3 vP;
    uniform vec3 uEye;
    uniform vec3 uLightDir; uniform vec3 uLight; uniform vec3 uAmbient; uniform vec3 uFogColor;
    uniform float uFogDensity; uniform float uFogStart; uniform float uHorizon0; uniform float uHorizon1;
    uniform float uFlash; uniform float uHover; uniform float uSelected; uniform float uSnow; uniform float uTime;
    uniform float uNight; // 0 = Tag, 1 = Nacht
    // Schatten: Schattenkarte aus Sicht der Sonne
    uniform sampler2D uShadowMap; uniform mat4 uLightMat;
    uniform float uShadowOn; uniform float uShadowTexel; uniform float uNormalBias;

    float unpackDepth(vec4 c) { return dot(c, vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0)); }

    // 1 = volle Sonne, 0 = ganz im Schatten. 3×3 Proben ergeben weiche Ränder.
    float shadowAt(vec3 p, vec3 n) {
      if (uShadowOn < 0.5) return 1.0;
      // Punkt ein Stück entlang der Normale verschieben, damit Flächen sich nicht selbst beschatten
      vec4 ls = uLightMat * vec4(p + n * uNormalBias, 1.0);
      vec3 c = ls.xyz * 0.5 + 0.5;
      vec2 edge = min(c.xy, 1.0 - c.xy);
      float fade = smoothstep(0.0, 0.05, min(edge.x, edge.y)); // am Rand der Karte sanft ausblenden
      if (fade <= 0.0 || c.z > 1.0) return 1.0;
      float lit = 0.0;
      for (int x = -1; x <= 1; x++) {
        for (int y = -1; y <= 1; y++) {
          float d = unpackDepth(texture2D(uShadowMap, c.xy + vec2(float(x), float(y)) * uShadowTexel));
          lit += step(c.z - 0.0003, d);
        }
      }
      return mix(1.0, lit / 9.0, fade);
    }

    // Nummern-Codes in aId: >0 Wahrzeichen, 0 sonstiges, -1 Wasser, -2 Haus, -3 beleuchteter Schiffsaufbau
    void main() {
      vec3 n = normalize(vN);
      vec3 base = vC;
      bool water = abs(vId + 1.0) < 0.5;
      if (uSnow > 0.0 && n.y > 0.5 && !water) base = mix(base, vec3(0.95, 0.96, 1.0), uSnow);
      float diff = max(dot(n, uLightDir), 0.0);
      if (diff > 0.0) diff *= shadowAt(vP, n);
      vec3 col = base * (uAmbient + uLight * diff);
      float brightness = min(1.0, uAmbient.g + uLight.g); // wie hell es gerade insgesamt ist

      // Nachts: Fenster an Hauswänden und Wahrzeichen leuchten (Raster aus der Weltposition)
      if (uNight > 0.01 && (abs(vId + 2.0) < 0.5 || vId > 0.5) && abs(n.y) < 0.2 && vP.y > 1.5) {
        float along = abs(n.x) > abs(n.z) ? vP.z : vP.x;
        vec2 g = vec2(along / 4.0, (vP.y - 1.0) / 3.2);
        vec2 f = fract(g);
        float inWindow = step(0.3, f.x) * step(f.x, 0.7) * step(0.3, f.y) * step(f.y, 0.75);
        float r = fract(sin(dot(floor(g) + vec2(n.x * 7.0, n.z * 13.0), vec2(12.9898, 78.233))) * 43758.5453);
        float lit = inWindow * step(0.45, r); // gut die Hälfte der Fenster ist an
        col = mix(col, vec3(1.0, 0.8, 0.48) * (0.75 + 0.25 * r), lit * uNight * 0.95);
      }
      // Nachts: Salon und Steuerhäuser der Schiffe leuchten
      if (abs(vId + 3.0) < 0.5) col = mix(col, vec3(1.0, 0.85, 0.55), uNight * 0.8);

      if (water) {
        // Donau: alles wandert nach Osten (+x), bewusst schneller als echt, damit man es sieht
        float w1 = sin(vP.x * 0.035 - uTime * 0.7 + sin(vP.z * 0.05) * 1.2);  // große Wellen, ca. 20 m/s
        float w2 = sin(vP.x * 0.09 + vP.z * 0.13 - uTime * 1.6);              // kleine Kräuselung
        col *= 0.9 + 0.09 * w1 + 0.04 * w2;
        // helle Strömungsstreifen: schmale Bahnen quer zum Fluss, die in Fließrichtung ziehen
        float lane = sin(vP.z * 0.21 + sin(vP.x * 0.004) * 3.0);
        float along = sin(vP.x * 0.012 - uTime * 0.25 + vP.z * 0.02);
        float streak = smoothstep(0.82, 1.0, lane) * smoothstep(0.1, 0.9, along);
        col = mix(col, vec3(0.86, 0.93, 1.0) * brightness, streak * 0.45);
        // Glitzer, stärker bei Sonne
        float glint = pow(max(0.0, sin(vP.x * 0.02 + vP.z * 0.25 - uTime * 1.6) * w2), 6.0);
        col += vec3(0.45) * glint * (uLight.r + 0.15 * brightness);
      }
      if (vId > 0.5) {
        if (abs(vId - uSelected) < 0.5) col = mix(col, vec3(1.0), 0.15 + 0.12 * sin(uTime * 4.0));
        else if (abs(vId - uHover) < 0.5) col = mix(col, vec3(1.0), 0.3);
      }
      // Abstand pro Bildpunkt (nicht pro Ecke): große Flächen wie Gras und Donau
      // würden sonst überall als „weit weg“ gelten und im Dunst verschwinden
      float dist = distance(vP, uEye);
      float d = max(dist - uFogStart, 0.0) * uFogDensity;
      float fog = max(1.0 - exp(-d * d), smoothstep(uHorizon0, uHorizon1, dist));
      col = mix(col, uFogColor, fog);
      col += vec3(uFlash);
      gl_FragColor = vec4(col, 1.0);
    }`;

  // Schattenkarte: speichert für jeden Punkt den Abstand zur Sonne, verpackt in die 4 Farbkanäle
  const SHADOW_VS = `
    attribute vec3 aPos;
    uniform mat4 uLightMat; uniform mat4 uModel;
    void main() { gl_Position = uLightMat * uModel * vec4(aPos, 1.0); }`;

  const SHADOW_FS = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    void main() {
      vec4 e = fract(gl_FragCoord.z * vec4(1.0, 255.0, 65025.0, 16581375.0));
      e -= e.yzww * vec4(1.0 / 255.0, 1.0 / 255.0, 1.0 / 255.0, 0.0);
      gl_FragColor = e;
    }`;

  const PART_VS = `
    attribute vec3 aPos;
    uniform mat4 uViewProj; uniform float uSize;
    void main() {
      gl_Position = uViewProj * vec4(aPos, 1.0);
      gl_PointSize = clamp(uSize / gl_Position.w, 1.5, 9.0);
    }`;

  const PART_FS = `
    precision mediump float;
    uniform vec4 uColor; uniform float uRound;
    void main() {
      if (uRound > 0.5) { vec2 p = gl_PointCoord - 0.5; if (dot(p, p) > 0.25) discard; }
      gl_FragColor = uColor;
    }`;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs, attribs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    attribs.forEach((name, i) => gl.bindAttribLocation(p, i, name));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i).name;
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }

  let mainProg, partProg, shadowProg;
  try {
    mainProg = program(MAIN_VS, MAIN_FS, ["aPos", "aNormal", "aColor", "aId"]);
    partProg = program(PART_VS, PART_FS, ["aPos"]);
    shadowProg = program(SHADOW_VS, SHADOW_FS, ["aPos"]);
  } catch (e) {
    console.error(e);
    showFatal();
    return;
  }

  function uploadBuffer(list) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW);
    return { buffer, count: list.length / 10 };
  }
  const groundMesh = uploadBuffer(groundVerts);
  const sceneMesh = uploadBuffer(verts);
  const shipMeshes = { ausflug: uploadBuffer(shipModels.ausflug), kahn: uploadBuffer(shipModels.kahn) };
  groundVerts.length = 0;
  verts = sink = null; // Speicher freigeben

  gl.enable(gl.DEPTH_TEST);

  // ---------- Schattenkarte: unsichtbares Bild, in das die Stadt aus Sicht der Sonne gezeichnet wird ----------
  const SHADOW_SIZE = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), isTouch ? 1024 : 2048);
  const shadowTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadowTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SHADOW_SIZE, SHADOW_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const shadowDepth = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, shadowDepth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SHADOW_SIZE, SHADOW_SIZE);
  const shadowFb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shadowTex, 0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, shadowDepth);
  // Kann das Gerät das nicht, läuft das Modell einfach ohne Schatten weiter
  const shadowsOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // Blick der Sonne: Parallelprojektion rund um den Punkt, den die Kamera gerade ansieht.
  // Je näher die Kamera, desto kleiner der Bereich und desto schärfer die Schatten.
  function lightMatrix(dir) {
    const up = Math.abs(dir[1]) > 0.99 ? [0, 0, -1] : [0, 1, 0];
    const view = lookAt([dir[0] * 2500, dir[1] * 2500, dir[2] * 2500], [0, 0, 0], up);
    const half = clamp(cam.dist * 0.85, 250, 1400);
    const texel = (2 * half) / SHADOW_SIZE;
    // Mitte auf ganze Bildpunkte der Karte runden, damit die Schattenränder beim Verschieben nicht flimmern
    const c = transform(view, [cam.target[0], cam.target[1], cam.target[2], 1]);
    const cx = Math.round(c[0] / texel) * texel, cy = Math.round(c[1] / texel) * texel;
    return { matrix: multiply(ortho(cx - half, cx + half, cy - half, cy + half, 500, 4500), view), texel };
  }

  // =========================================================
  // 4. Kamera: kreist um einen Zielpunkt
  // =========================================================
  const PITCH_MIN = (8 * Math.PI) / 180;
  const PITCH_MAX = (85 * Math.PI) / 180;
  const DIST_MIN = 60, DIST_MAX = 2400;
  const FOV = (45 * Math.PI) / 180;
  const START = { target: [0, 0, 40], yaw: 0.45, pitch: 0.62, dist: isTouch ? 1700 : 1350 };
  const cam = { target: START.target.slice(), yaw: START.yaw, pitch: START.pitch, dist: START.dist };
  let flight = null;

  function clampCam() {
    cam.pitch = clamp(cam.pitch, PITCH_MIN, PITCH_MAX);
    cam.dist = clamp(cam.dist, DIST_MIN, DIST_MAX);
    cam.target[0] = clamp(cam.target[0], -1100, 1100);
    cam.target[2] = clamp(cam.target[2], -800, 900);
  }

  function eyePos() {
    const c = Math.cos(cam.pitch);
    return [
      cam.target[0] + cam.dist * c * Math.sin(cam.yaw),
      cam.target[1] + cam.dist * Math.sin(cam.pitch),
      cam.target[2] + cam.dist * c * Math.cos(cam.yaw),
    ];
  }

  function flyTo(to) {
    let dyaw = (to.yaw - cam.yaw) % (Math.PI * 2);
    if (dyaw > Math.PI) dyaw -= Math.PI * 2;
    if (dyaw < -Math.PI) dyaw += Math.PI * 2;
    flight = {
      from: { target: cam.target.slice(), yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist },
      to: { target: to.target.slice(), yaw: cam.yaw + dyaw, pitch: to.pitch, dist: to.dist },
      start: performance.now(),
      duration: 1000,
    };
  }

  function updateFlight(now) {
    if (!flight) return;
    const t = clamp((now - flight.start) / flight.duration, 0, 1);
    const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const f = flight.from, to = flight.to;
    for (let i = 0; i < 3; i++) cam.target[i] = lerp(f.target[i], to.target[i], k);
    cam.yaw = lerp(f.yaw, to.yaw, k);
    cam.pitch = lerp(f.pitch, to.pitch, k);
    cam.dist = lerp(f.dist, to.dist, k);
    if (t >= 1) flight = null;
  }

  function resetView() {
    flyTo(START);
  }

  // =========================================================
  // 5. Bedienung mit Maus und Fingern
  // =========================================================
  const pointers = new Map();
  let gesture = null; // Daten der aktuellen Geste
  let viewProj = null;

  function rotate(dx, dy) {
    cam.yaw -= dx * 0.006;
    cam.pitch += dy * 0.005;
    clampCam();
  }

  function pan(dx, dy) {
    const k = cam.dist * 0.0013;
    const right = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)];
    const forward = [-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)];
    cam.target[0] += -right[0] * dx * k + forward[0] * dy * k;
    cam.target[2] += -right[2] * dx * k + forward[2] * dy * k;
    clampCam();
  }

  function twoFingerState() {
    const [a, b] = [...pointers.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  }

  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    flight = null;
    hideTooltip();
    if (pointers.size === 1) {
      gesture = { startX: e.clientX, startY: e.clientY, moved: 0, panMode: e.button === 2 || e.shiftKey, button: e.button };
    } else if (pointers.size === 2) {
      gesture = Object.assign({ moved: 99, two: true }, twoFingerState());
    }
    canvas.classList.add("dragging");
  });

  canvas.addEventListener("pointermove", (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) {
      if (e.pointerType === "mouse") updateHover(e.clientX, e.clientY);
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 1 && gesture && !gesture.two) {
      gesture.moved = Math.max(gesture.moved, Math.hypot(e.clientX - gesture.startX, e.clientY - gesture.startY));
      if (gesture.panMode) pan(dx, dy);
      else rotate(dx, dy);
    } else if (pointers.size === 2 && gesture && gesture.two) {
      const s = twoFingerState();
      if (s.dist > 0 && gesture.dist > 0) cam.dist *= gesture.dist / s.dist;
      pan(s.mx - gesture.mx, s.my - gesture.my);
      clampCam();
      Object.assign(gesture, s);
    }
  });

  function endPointer(e) {
    if (!pointers.has(e.pointerId)) return;
    const wasSingle = pointers.size === 1;
    pointers.delete(e.pointerId);
    if (e.type === "pointerup" && wasSingle && gesture && !gesture.two && gesture.moved < 6 && gesture.button === 0) {
      handleClick(e.clientX, e.clientY);
    }
    if (pointers.size === 0) {
      gesture = null;
      canvas.classList.remove("dragging");
    } else if (pointers.size === 1) {
      // vom Zoomen zurück zum Drehen: nicht als Klick werten
      gesture = { startX: 0, startY: 0, moved: 99, panMode: false, button: -1 };
    }
  }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hideTooltip(); });

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    flight = null;
    const delta = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
    cam.dist *= Math.exp(delta * 0.0012);
    clampCam();
  }, { passive: false });

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  $("reset").addEventListener("click", () => { closeInfo(); resetView(); });

  // =========================================================
  // 6. Anklicken: Strahl von der Maus gegen alle Gebäude-Quader
  // =========================================================
  function pickAt(clientX, clientY) {
    if (!viewProj) return 0;
    const inv = invert(viewProj);
    if (!inv) return 0;
    const rect = canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = 1 - ((clientY - rect.top) / rect.height) * 2;
    const a = transform(inv, [nx, ny, -1, 1]), b = transform(inv, [nx, ny, 1, 1]);
    const p0 = [a[0] / a[3], a[1] / a[3], a[2] / a[3]];
    const p1 = [b[0] / b[3], b[1] / b[3], b[2] / b[3]];
    const dir = sub(p1, p0);

    let best = Infinity, bestId = 0;
    for (const box of pickBoxes) {
      let tmin = 0, tmax = best;
      let hit = true;
      for (let k = 0; k < 3; k++) {
        if (Math.abs(dir[k]) < 1e-9) {
          if (p0[k] < box.min[k] || p0[k] > box.max[k]) { hit = false; break; }
        } else {
          let t1 = (box.min[k] - p0[k]) / dir[k], t2 = (box.max[k] - p0[k]) / dir[k];
          if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
          tmin = Math.max(tmin, t1);
          tmax = Math.min(tmax, t2);
          if (tmin > tmax) { hit = false; break; }
        }
      }
      if (hit && tmin < best) { best = tmin; bestId = box.id; }
    }
    return bestId;
  }

  let hoverId = 0;
  let selectedId = 0;
  const tooltip = $("tooltip");

  function updateHover(x, y) {
    hoverId = pickAt(x, y);
    canvas.classList.toggle("over-landmark", hoverId > 0);
    if (hoverId > 0) {
      tooltip.textContent = landmarks[hoverId - 1].data.text[lang].name;
      tooltip.hidden = false;
      tooltip.style.left = x + 14 + "px";
      tooltip.style.top = y + 14 + "px";
    } else {
      tooltip.hidden = true;
    }
  }
  function hideTooltip() {
    hoverId = 0;
    tooltip.hidden = true;
    canvas.classList.remove("over-landmark");
  }

  function handleClick(x, y) {
    const id = pickAt(x, y);
    if (id > 0) selectLandmark(id);
    else closeInfo();
  }

  function selectLandmark(id) {
    popovers.forEach((pop) => { if (pop.panel.id === "list-panel") setPopover(pop, false); });
    selectedId = id;
    renderInfo();
    const lm = landmarks[id - 1];
    flyTo({
      target: lm.center,
      yaw: cam.yaw,
      pitch: 0.5,
      dist: clamp(lm.size * 3.2, 150, 420),
    });
  }

  function renderInfo() {
    const info = $("info");
    if (!selectedId) { info.hidden = true; return; }
    const lm = landmarks[selectedId - 1].data;
    const t = lm.text[lang];
    $("info-name").textContent = t.name;
    $("info-desc").textContent = t.desc;
    $("info-tip").textContent = t.tip;
    info.style.setProperty("--lm-color", lm.color);
    info.hidden = false;
  }

  function closeInfo() {
    selectedId = 0;
    $("info").hidden = true;
  }
  $("info-close").addEventListener("click", closeInfo);

  // ---------- Aufklapp-Menüs (Liste der Wahrzeichen, Wetter ausprobieren) ----------
  const popovers = [
    { button: $("list-btn"), panel: $("list-panel") },
    { button: $("w-toggle"), panel: $("w-menu") },
  ];
  function setPopover(pop, open) {
    pop.panel.hidden = !open;
    pop.button.setAttribute("aria-expanded", String(open));
  }
  popovers.forEach((pop) => {
    pop.button.addEventListener("click", () => {
      const open = pop.panel.hidden;
      if (open && pop.panel.id === "list-panel") closeInfo();
      setPopover(pop, open);
    });
  });
  // Klick daneben oder Escape schließt die Menüs
  document.addEventListener("pointerdown", (e) => {
    popovers.forEach((pop) => {
      if (!pop.panel.hidden && !pop.panel.contains(e.target) && !pop.button.contains(e.target)) setPopover(pop, false);
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    popovers.forEach((pop) => setPopover(pop, false));
    closeInfo();
  });

  // ---------- Liste der Wahrzeichen ----------
  function renderList() {
    const ul = $("lm-list");
    ul.innerHTML = "";
    landmarks.forEach((lm) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.style.setProperty("--lm-color", lm.data.color);
      const name = document.createElement("span");
      name.textContent = lm.data.text[lang].name;
      b.append(dot, name);
      b.addEventListener("click", () => selectLandmark(lm.id));
      li.append(b);
      ul.append(li);
    });
  }

  // ---------- Schwebende Namen über den Wahrzeichen ----------
  const labelLayer = $("labels");
  let labelsOn = true;
  const labelEls = landmarks.map((lm) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "label";
    b.style.setProperty("--lm-color", lm.data.color);
    b.addEventListener("click", () => selectLandmark(lm.id));
    labelLayer.append(b);
    return b;
  });
  $("labels-btn").addEventListener("click", () => {
    labelsOn = !labelsOn;
    labelLayer.classList.toggle("off", !labelsOn);
    $("labels-btn").setAttribute("aria-pressed", String(labelsOn));
  });

  // Schild über die Spitze des Wahrzeichens setzen (3D-Punkt → Bildschirm)
  function updateLabels() {
    if (!labelsOn || !viewProj) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    landmarks.forEach((lm, i) => {
      const el = labelEls[i];
      const c = transform(viewProj, [lm.center[0], lm.bounds.max[1] + 4, lm.center[2], 1]);
      if (c[3] <= 0) { el.hidden = true; return; }
      const x = ((c[0] / c[3] + 1) / 2) * w, y = ((1 - c[1] / c[3]) / 2) * h;
      const outside = x < -150 || x > w + 150 || y < -40 || y > h + 60;
      el.hidden = outside;
      if (outside) return;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, calc(-100% - 6px))`;
      el.style.zIndex = String(Math.round(100000 - c[3])); // nähere Schilder liegen oben
    });
  }

  // =========================================================
  // 7. Wetter: Live-Daten von Open-Meteo und Darstellung im Modell
  // =========================================================
  const PROFILES = {
    klar:     { top: [74, 144, 217],  bottom: [207, 230, 247], light: [1.0, 0.96, 0.88],   ambient: [0.5, 0.53, 0.6],    fog: 0.00015, snow: 0 },
    bewoelkt: { top: [128, 140, 153], bottom: [200, 206, 213], light: [0.55, 0.56, 0.58],  ambient: [0.62, 0.63, 0.66], fog: 0.0004,  snow: 0 },
    regen:    { top: [86, 97, 110],   bottom: [160, 168, 177], light: [0.38, 0.39, 0.42],  ambient: [0.55, 0.57, 0.6],  fog: 0.0006,  snow: 0 },
    schnee:   { top: [176, 186, 198], bottom: [228, 232, 237], light: [0.5, 0.51, 0.55],   ambient: [0.66, 0.67, 0.7],  fog: 0.0008,  snow: 0.85 },
    nebel:    { top: [190, 194, 198], bottom: [205, 208, 211], light: [0.3, 0.3, 0.31],    ambient: [0.68, 0.68, 0.69], fog: 0.0016,  snow: 0 },
    gewitter: { top: [40, 46, 58],    bottom: [100, 108, 118], light: [0.28, 0.28, 0.32],  ambient: [0.42, 0.43, 0.48], fog: 0.0007,  snow: 0 },
  };

  // Werte gleiten weich zum neuen Wetter
  const env = JSON.parse(JSON.stringify(PROFILES.bewoelkt));
  let envTarget = PROFILES.bewoelkt;
  let lastSky = "";

  const precip = { kind: "none", amount: 0, windX: 0, windZ: 0, thunder: false };
  let liveWeather = null;  // { code, temp, wind, windDir, time } oder { error: true }
  let weatherMode = "live"; // "live" oder eine Art aus D.testWeather (Wetter zum Ausprobieren)

  function applyWeatherScene(code, windKmh, windDirDeg) {
    const info = D.weatherCodes[code] || D.weatherCodes[3];
    envTarget = PROFILES[info.kind];
    precip.kind = info.kind === "regen" || info.kind === "gewitter" ? "rain" : info.kind === "schnee" ? "snow" : "none";
    precip.amount = info.kind === "gewitter" ? 1 : info.amount;
    precip.thunder = info.kind === "gewitter";
    // Wind: Richtung gibt an, woher er weht (0° = Norden). Norden ist im Modell -z.
    const strength = clamp((windKmh || 0) / 40, 0, 0.8);
    const a = ((windDirDeg || 0) * Math.PI) / 180;
    precip.windX = -Math.sin(a) * strength;
    precip.windZ = Math.cos(a) * strength;
  }

  function weatherUrl() {
    const { lat, lon } = D.location;
    return "https://api.open-meteo.com/v1/forecast" +
      `?latitude=${lat}&longitude=${lon}` +
      "&current=weather_code,temperature_2m,wind_speed_10m,wind_direction_10m" +
      "&timezone=Europe%2FBerlin";
  }

  async function loadWeather() {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(weatherUrl(), { signal: ctrl.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const c = (await res.json()).current;
      liveWeather = {
        code: c.weather_code, temp: c.temperature_2m,
        wind: c.wind_speed_10m, windDir: c.wind_direction_10m, time: new Date(),
      };
    } catch (err) {
      console.warn("Wetter nicht verfügbar:", err);
      // Ältere gültige Daten bleiben stehen; nur ohne Daten gilt „nicht verfügbar“
      if (!liveWeather || liveWeather.error) liveWeather = { error: true };
    } finally {
      clearTimeout(timer);
      applyCurrentWeather();
    }
  }

  // Zeigt im Modell das Wetter der aktuellen Auswahl (Live oder ausprobiert)
  function applyCurrentWeather() {
    if (weatherMode !== "live") applyWeatherScene(D.testWeather[weatherMode], 15, 270);
    else if (liveWeather && !liveWeather.error) applyWeatherScene(liveWeather.code, liveWeather.wind, liveWeather.windDir);
    else applyWeatherScene(3, 0, 0); // neutral, ohne Regen oder Schnee
    renderWeatherBox();
    renderWeatherMenu();
  }

  function setWeatherMode(mode) {
    weatherMode = mode;
    applyCurrentWeather();
  }

  function renderWeatherBox() {
    const ui = D.ui[lang];
    const icon = $("w-icon"), main = $("w-main"), subline = $("w-sub");
    if (weatherMode !== "live") {
      const info = D.weatherCodes[D.testWeather[weatherMode]];
      icon.textContent = nightIcon(info.icon);
      main.textContent = ui.kinds[weatherMode];
      subline.textContent = ui.testWeather;
    } else if (!liveWeather) {
      icon.textContent = "⏳"; main.textContent = ui.weatherLoading; subline.textContent = "";
    } else if (liveWeather.error) {
      icon.textContent = "⚠️"; main.textContent = ui.weatherUnavailable; subline.textContent = "";
    } else {
      const info = D.weatherCodes[liveWeather.code] || { icon: "❔", de: "Unbekannt", en: "Unknown" };
      const locale = lang === "de" ? "de-DE" : "en-GB";
      icon.textContent = nightIcon(info.icon);
      main.textContent = `${Math.round(liveWeather.temp).toLocaleString(locale)} °C · ${info[lang]}`;
      const time = liveWeather.time.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
      subline.textContent = `${ui.asOf} ${time}`;
    }
  }

  // Menü „Wetter ausprobieren“: Live + jede Wetterart
  function renderWeatherMenu() {
    const menu = $("w-menu"), ui = D.ui[lang];
    menu.innerHTML = "";
    ["live"].concat(Object.keys(D.testWeather)).forEach((mode) => {
      const b = document.createElement("button");
      b.type = "button";
      const icon = mode === "live" ? "📡" : D.weatherCodes[D.testWeather[mode]].icon;
      b.textContent = `${icon} ${mode === "live" ? ui.live : ui.kinds[mode]}`;
      if (mode === "live") b.className = "live";
      b.setAttribute("aria-pressed", String(mode === weatherMode));
      b.addEventListener("click", () => setWeatherMode(mode));
      menu.append(b);
    });
  }

  // ---------- Regen und Schnee als Partikel ----------
  const MAX_PARTICLES = isTouch ? 1300 : 2600;
  const particles = new Float32Array(MAX_PARTICLES * 3);
  for (let i = 0; i < particles.length; i++) particles[i] = Math.random();
  const particleVerts = new Float32Array(MAX_PARTICLES * 6);
  const particleBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, particleBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, particleVerts.byteLength, gl.DYNAMIC_DRAW);

  // Partikel leben in einer Kiste um den Zielpunkt der Kamera; Werte 0..1 innerhalb der Kiste
  function updateParticles(dt, time) {
    if (precip.kind === "none" || precip.amount <= 0) return 0;
    const count = Math.round(MAX_PARTICLES * (precip.kind === "snow" ? 0.8 : 1) * precip.amount);
    const half = clamp(cam.dist * 0.55, 120, 900);
    const H = half * 1.3;
    const rain = precip.kind === "rain";
    const fall = rain ? 1.1 : 0.12;           // Kistenhöhen pro Sekunde
    const vy = -H * fall;
    const vx = precip.windX * H * fall * (rain ? 1 : 2.5);
    const vz = precip.windZ * H * fall * (rain ? 1 : 2.5);
    const tx = cam.target[0], tz = cam.target[2];
    const len = rain ? 0.035 : 0;
    let o = 0;
    for (let i = 0; i < count; i++) {
      const j = i * 3;
      let ux = particles[j] + (vx * dt) / (2 * half);
      let uy = particles[j + 1] + (vy * dt) / H;
      let uz = particles[j + 2] + (vz * dt) / (2 * half);
      if (!rain) { ux += Math.sin(time * 1.3 + i) * 0.0008; uz += Math.cos(time * 1.1 + i * 0.7) * 0.0008; }
      ux -= Math.floor(ux); uy -= Math.floor(uy); uz -= Math.floor(uz);
      particles[j] = ux; particles[j + 1] = uy; particles[j + 2] = uz;
      const x = tx + (ux - 0.5) * 2 * half, y = uy * H, z = tz + (uz - 0.5) * 2 * half;
      particleVerts[o++] = x; particleVerts[o++] = y; particleVerts[o++] = z;
      if (rain) {
        particleVerts[o++] = x - vx * len; particleVerts[o++] = y - vy * len; particleVerts[o++] = z - vz * len;
      }
    }
    return { count, half };
  }

  // ---------- Blitze ----------
  let flash = 0, nextFlash = 3;
  const flashEl = $("flash");
  function updateFlash(dt) {
    if (precip.thunder) {
      nextFlash -= dt;
      if (nextFlash <= 0) {
        flash = 1;
        nextFlash = Math.random() < 0.35 ? 0.15 : 4 + Math.random() * 8; // manchmal Doppelblitz
      }
    }
    flash *= Math.exp(-dt * 7);
    if (flash < 0.01) flash = 0;
    flashEl.style.opacity = (flash * 0.45).toFixed(3);
  }

  function updateEnv(dt) {
    const k = 1 - Math.exp(-dt * 2);
    ["top", "bottom", "light", "ambient"].forEach((key) => {
      for (let i = 0; i < 3; i++) env[key][i] = lerp(env[key][i], envTarget[key][i], k);
    });
    env.fog = lerp(env.fog, envTarget.fog, k);
    env.snow = lerp(env.snow, envTarget.snow, k);
  }

  // =========================================================
  // Tag und Nacht: Sonnenstand für Ingolstadt, Himmel, Licht, Sterne
  // =========================================================
  const DEG = Math.PI / 180;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const NIGHT_SKY = { top: [8, 14, 34], bottom: [24, 36, 66] };
  const DUSK_COLOR = [255, 140, 80];
  const MOON_DIR = normalize([0.35, 0.75, -0.45]);
  let timeMode = "live"; // "live" = echte Uhrzeit, "manual" = Regler
  let manualHour = 12;

  function currentHour() {
    if (timeMode === "manual") return manualHour;
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  }

  // Vereinfachte Sonnenformel: Höhe und Richtung der Sonne heute zur Uhrzeit hourLocal
  function sunPosition(hourLocal) {
    const now = new Date();
    const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    const decl = -23.44 * Math.cos((2 * Math.PI / 365) * (dayOfYear + 10)) * DEG;
    const zone = -now.getTimezoneOffset() / 60; // Winterzeit 1, Sommerzeit 2
    const solarHour = hourLocal - zone + D.location.lon / 15;
    const H = (solarHour - 12) * 15 * DEG; // Stundenwinkel: + = Nachmittag (Sonne im Westen)
    const lat = D.location.lat * DEG;
    const el = Math.asin(Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(H));
    const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(lat) - Math.tan(decl) * Math.cos(lat)); // ab Süden, + = Westen
    // Modell: Norden = -z, Osten = +x
    return { el, dir: [-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)] };
  }

  const starsEl = $("stars");
  let lastStars = "";
  function updateDaylight() {
    const hour = currentHour();
    const sun = sunPosition(hour);
    const elDeg = sun.el / DEG;
    const dayF = smooth(-6, 6, elDeg);              // 0 = Nacht, 1 = Tag (Übergang = Dämmerung)
    const night = 1 - dayF;
    const clarity = clamp((env.light[0] - 0.25) / 0.75, 0, 1); // klarer Himmel = 1, trüb = 0
    const dusk = Math.max(0, 1 - Math.abs(elDeg - 1) / 9) * (0.35 + 0.65 * clarity);
    const warm = smooth(2, 20, elDeg);              // tiefe Sonne = orangefarbenes Licht
    const sunCol = [1, lerp(0.62, 1, warm), lerp(0.38, 1, warm)];
    const moonCol = [0.13, 0.16, 0.26];
    const nightTint = [0.7, 0.8, 1.15];
    const light = [0, 1, 2].map((i) => env.light[i] * sunCol[i] * dayF + moonCol[i] * night);
    const ambient = [0, 1, 2].map((i) => env.ambient[i] * lerp(nightTint[i] * 0.3, 1, dayF));
    // Licht kommt aus Richtung Sonne, aber nie flacher als ca. 30° – sonst wirkt das Modell
    // im Winter (Mittagssonne nur ~18° hoch) sehr matt
    const sunDir = normalize([sun.dir[0], Math.max(sun.dir[1], 0.5), sun.dir[2]]);
    const dir = normalize([0, 1, 2].map((i) => sunDir[i] * dayF + MOON_DIR[i] * night));

    const top = [0, 1, 2].map((i) => lerp(env.top[i], NIGHT_SKY.top[i], night));
    const bottom = [0, 1, 2].map((i) => lerp(lerp(env.bottom[i], NIGHT_SKY.bottom[i], night), DUSK_COLOR[i], dusk * 0.55));
    const rgb = (c) => `rgb(${c.map((v) => Math.round(v)).join(",")})`;
    const sky = `linear-gradient(${rgb(top)}, ${rgb(bottom)})`;
    if (sky !== lastSky) { document.body.style.background = sky; lastSky = sky; }
    const stars = (night * clarity * clarity).toFixed(2);
    if (stars !== lastStars) { starsEl.style.opacity = stars; lastStars = stars; }

    return { hour, elDeg, dayF, night, dir, light, ambient, fogColor: bottom.map((v) => v / 255) };
  }

  // ---------- Regler für die Tageszeit ----------
  const timeSlider = $("t-slider");
  let lastTimeText = "";
  let isNight = false;
  // Nachts zeigt klares Wetter den Mond statt der Sonne
  const nightIcon = (icon) => (isNight && (icon === "☀️" || icon === "🌤️") ? "🌙" : icon);
  function renderTimePanel(day, force) {
    const h = Math.floor(day.hour) % 24, m = Math.floor((day.hour % 1) * 60);
    const icon = day.elDeg > 6 ? "☀️" : day.elDeg > -6 ? (day.hour < 12 ? "🌅" : "🌇") : "🌙";
    const text = `${icon}|${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}|${timeMode}|${lang}`;
    if (text === lastTimeText && !force) return;
    lastTimeText = text;
    const wasNight = isNight;
    isNight = day.night > 0.5;
    if (wasNight !== isNight) renderWeatherBox(); // ☀️ ↔ 🌙 im Wetter-Kästchen
    $("t-icon").textContent = icon;
    $("t-value").textContent = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}` +
      (timeMode === "live" ? ` · ${D.ui[lang].timeLive}` : "");
    $("t-now").setAttribute("aria-pressed", String(timeMode === "live"));
    if (timeMode === "live") timeSlider.value = String(day.hour);
  }
  timeSlider.addEventListener("input", () => {
    timeMode = "manual";
    manualHour = parseFloat(timeSlider.value) % 24;
  });
  $("t-now").addEventListener("click", () => { timeMode = "live"; });

  // =========================================================
  // 8. Sprache
  // =========================================================
  function setLang(l) {
    lang = l;
    const ui = D.ui[lang];
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = ui[el.dataset.i18n]; });
    document.querySelectorAll("[data-i18n-label]").forEach((el) => el.setAttribute("aria-label", ui[el.dataset.i18nLabel]));
    document.querySelectorAll("[data-i18n-title]").forEach((el) => el.setAttribute("title", ui[el.dataset.i18nTitle]));
    document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    $("hint").textContent = isTouch ? ui.hintTouch : ui.hintMouse;
    labelEls.forEach((el, i) => { el.textContent = landmarks[i].data.text[lang].name; });
    renderList();
    renderWeatherBox();
    renderWeatherMenu();
    renderInfo();
    hideTooltip();
  }
  document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));

  // =========================================================
  // 9. Fehler, Größe, Zeichnen
  // =========================================================
  function showFatal() {
    const box = $("error");
    box.innerHTML = "";
    const inner = document.createElement("div");
    const de = document.createElement("p"); de.textContent = D.ui.de.noWebgl;
    const en = document.createElement("p"); en.textContent = D.ui.en.noWebgl; en.lang = "en";
    inner.append(de, en);
    box.append(inner);
    box.hidden = false;
    ["weather", "hint", "info", "list-panel", "labels", "time"].forEach((id) => { $(id).hidden = true; });
    document.querySelector(".bar").hidden = true;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  window.addEventListener("resize", resize);

  // Ein Puffer mit Position, Normale, Farbe, Wahrzeichen-Nummer (10 Zahlen = 40 Byte pro Ecke)
  function drawMesh(mesh) {
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    [[3, 0], [3, 12], [3, 24], [1, 36]].forEach(([size, offset], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 40, offset);
    });
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  // Schiffe weiterbewegen; am Ende der Donau tauchen sie am anderen Ende wieder auf
  function updateShips(dt, time) {
    return ships.map((s) => {
      s.pos = (((s.pos + s.speed * dt) % riverLength) + riverLength) % riverLength;
      const r = riverAt(s.pos);
      // Querversatz auf die eigene Fahrspur (rechts in Fließrichtung = Süden)
      const x = r.x - r.dz * s.lane, z = r.z + r.dx * s.lane;
      // Bug zeigt in Fahrtrichtung
      const fx = s.speed >= 0 ? r.dx : -r.dx, fz = s.speed >= 0 ? r.dz : -r.dz;
      const bob = 0.12 + 0.12 * Math.sin(time * 1.3 + s.phase); // leichtes Schaukeln
      // Drehung um die Hochachse: lokale +x-Achse → Fahrtrichtung (fx, fz)
      s.matrix = new Float32Array([fx, 0, fz, 0, 0, 1, 0, 0, -fz, 0, fx, 0, x, bob, z, 1]);
      return s;
    });
  }

  let lastTime = performance.now();

  function frame(now) {
    // Zeit seit dem letzten Bild; nie negativ (der Zeitstempel von requestAnimationFrame
    // kann vor dem Startzeitpunkt liegen) und nie zu groß (z. B. nach Tab-Wechsel)
    const dt = clamp((now - lastTime) / 1000, 0, 0.1);
    lastTime = now;
    const time = now / 1000;

    resize();
    updateFlight(now);
    updateEnv(dt);
    updateFlash(dt);
    const day = updateDaylight();
    renderTimePanel(day);

    const aspect = canvas.width / Math.max(canvas.height, 1);
    const eye = eyePos();
    viewProj = multiply(perspective(FOV, aspect, 10, 12000), lookAt(eye, cam.target, [0, 1, 0]));
    const shipList = updateShips(dt, time);

    // Schatten, Schritt 1: Stadt und Schiffe aus Sicht der Sonne in die Schattenkarte zeichnen.
    // Der flache Boden wirft keinen Schatten, er empfängt nur welchen.
    const light = lightMatrix(day.dir);
    const lightMat = new Float32Array(light.matrix);
    if (shadowsOk) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFb);
      gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
      gl.clearColor(1, 1, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadowProg.p);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.uniformMatrix4fv(shadowProg.u.uLightMat, false, lightMat);
      gl.uniformMatrix4fv(shadowProg.u.uModel, false, IDENTITY);
      drawMesh(sceneMesh);
      shipList.forEach((s) => {
        gl.uniformMatrix4fv(shadowProg.u.uModel, false, s.matrix);
        drawMesh(shipMeshes[s.model]);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    // Schritt 2: das eigentliche Bild
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Stadt
    const u = mainProg.u;
    gl.useProgram(mainProg.p);
    gl.disable(gl.BLEND);
    gl.uniformMatrix4fv(u.uViewProj, false, new Float32Array(viewProj));
    gl.uniform3fv(u.uEye, eye);
    gl.uniform3fv(u.uLightDir, day.dir);
    gl.uniform3fv(u.uLight, day.light);
    gl.uniform3fv(u.uAmbient, day.ambient);
    gl.uniform3fv(u.uFogColor, day.fogColor);
    gl.uniform1f(u.uNight, day.night);
    gl.uniform1f(u.uFogDensity, env.fog);
    gl.uniform1f(u.uFogStart, cam.dist * 0.6);
    gl.uniform1f(u.uHorizon0, 3000);
    gl.uniform1f(u.uHorizon1, 6500);
    gl.uniform1f(u.uFlash, flash * 0.35);
    gl.uniform1f(u.uHover, hoverId);
    gl.uniform1f(u.uSelected, selectedId);
    gl.uniform1f(u.uSnow, env.snow);
    gl.uniform1f(u.uTime, time);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.uniform1i(u.uShadowMap, 0);
    gl.uniformMatrix4fv(u.uLightMat, false, lightMat);
    gl.uniform1f(u.uShadowOn, shadowsOk ? 1 : 0);
    gl.uniform1f(u.uShadowTexel, 1 / SHADOW_SIZE);
    gl.uniform1f(u.uNormalBias, light.texel * 1.5);

    // Boden ohne Tiefentest: was später kommt, liegt sichtbar oben (Gras → Ufer → Pflaster → Straßen → Donau).
    // Geht, weil die Kamera nie unter den Boden kommt – der Boden verdeckt also nie etwas.
    gl.uniformMatrix4fv(u.uModel, false, IDENTITY);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    drawMesh(groundMesh);
    // Alles, was hochsteht, mit Tiefentest
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    drawMesh(sceneMesh);
    // Schiffe: jedes mit eigener Lage
    shipList.forEach((s) => {
      gl.uniformMatrix4fv(u.uModel, false, s.matrix);
      drawMesh(shipMeshes[s.model]);
    });

    // Regen / Schnee
    const p = updateParticles(dt, time);
    if (p && p.count > 0) {
      const rain = precip.kind === "rain";
      [1, 2, 3].forEach((i) => gl.disableVertexAttribArray(i));
      gl.useProgram(partProg.p);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.bindBuffer(gl.ARRAY_BUFFER, particleBuffer);
      const n = rain ? p.count * 2 : p.count;
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, particleVerts.subarray(0, n * 3));
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
      gl.uniformMatrix4fv(partProg.u.uViewProj, false, new Float32Array(viewProj));
      const projScale = canvas.height / (2 * Math.tan(FOV / 2));
      gl.uniform1f(partProg.u.uSize, p.half * 0.006 * projScale);
      gl.uniform1f(partProg.u.uRound, rain ? 0 : 1);
      const b = 0.3 + 0.7 * day.dayF; // nachts dunklerer Regen/Schnee
      gl.uniform4fv(partProg.u.uColor, rain ? [0.82 * b, 0.86 * b, 0.93 * b, 0.55] : [b, b, b, 0.9]);
      gl.drawArrays(rain ? gl.LINES : gl.POINTS, 0, n);
    }

    updateLabels();
    requestAnimationFrame(frame);
  }

  // =========================================================
  // Start
  // =========================================================
  setLang(lang);

  const testKey = new URLSearchParams(location.search).get("wetter");
  if (testKey && Object.prototype.hasOwnProperty.call(D.testWeather, testKey)) weatherMode = testKey;
  // Feste Uhrzeit zum Testen, z. B. index.html?zeit=22.5 (= 22:30)
  const testHour = parseFloat(new URLSearchParams(location.search).get("zeit"));
  if (testHour >= 0 && testHour < 24) { timeMode = "manual"; manualHour = testHour; timeSlider.value = String(testHour); }
  applyCurrentWeather();
  loadWeather(); // Live-Wetter immer laden, damit „Live“ jederzeit zurückschalten kann
  setInterval(loadWeather, 15 * 60 * 1000);

  requestAnimationFrame(frame);
})();
