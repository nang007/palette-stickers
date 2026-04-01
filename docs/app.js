const $ = (sel, el = document) => el.querySelector(sel);

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function toHex2(n) {
  return Math.round(clamp(n, 0, 255)).toString(16).padStart(2, "0").toUpperCase();
}

function rgbToHex([r, g, b]) {
  return `#${toHex2(r)}${toHex2(g)}${toHex2(b)}`;
}

function fmtRgb([r, g, b]) {
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r:
        h = ((g - b) / d) % 6;
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, s, l];
}

function colorNameFromRgb(rgb) {
  const r = rgb?.[0] ?? 0;
  const g = rgb?.[1] ?? 0;
  const b = rgb?.[2] ?? 0;
  const [h, s, l] = rgbToHsl(r, g, b);

  const sat =
    s < 0.18 ? "Muted"
    : s < 0.38 ? "Soft"
    : s < 0.62 ? "Bright"
    : s < 0.82 ? "Vivid"
    : "Neon";

  const light =
    l < 0.22 ? "Midnight"
    : l < 0.38 ? "Deep"
    : l < 0.56 ? "Fresh"
    : l < 0.74 ? "Light"
    : "Milky";

  const hue =
    s < 0.12
      ? (l > 0.78 ? "Snow" : l < 0.26 ? "Ink" : "Cloud")
      : h < 15 || h >= 345
        ? "Cherry"
        : h < 40
          ? "Coral"
          : h < 70
            ? "Lemon"
            : h < 95
              ? "Lime"
              : h < 145
                ? "Mint"
                : h < 175
                  ? "Aqua"
                  : h < 210
                    ? "Sky"
                    : h < 245
                      ? "Ocean"
                      : h < 275
                        ? "Iris"
                        : h < 305
                          ? "Grape"
                          : h < 330
                            ? "Berry"
                            : "Rose";

  // a few nicer combos
  const combo = `${light} ${hue}`.replace("Milky Sky", "Clear Sky").replace("Milky Ocean", "Ice Ocean");
  if (hue === "Sky" && light === "Milky") return "Clear Sky Blue";
  if (hue === "Cherry" && light === "Milky") return "Strawberry Milk";
  if (hue === "Grape" && sat === "Vivid") return "Grape Soda";
  if (hue === "Mint" && sat === "Bright") return "Mint Candy";

  return `${combo} ${sat}`.replace("Snow", "Snow White");
}

function setStatus(msg) {
  $("#status").textContent = msg ?? "";
}

function setActionsEnabled(enabled) {
  const v = !enabled;
  $("#btnSave").disabled = v;
  $("#btnShare").disabled = v;
  $("#btnLike").disabled = v;
}

function getLikeKey() {
  return "polaroid_like_v1";
}

function loadLikeState() {
  try {
    const raw = localStorage.getItem(getLikeKey());
    if (!raw) return { liked: false, count: 0 };
    const v = JSON.parse(raw);
    return { liked: !!v.liked, count: Number(v.count || 0) };
  } catch {
    return { liked: false, count: 0 };
  }
}

function saveLikeState(state) {
  try {
    localStorage.setItem(getLikeKey(), JSON.stringify({ liked: !!state.liked, count: Number(state.count || 0) }));
  } catch {
    // ignore
  }
}

function syncLikeUI() {
  const st = loadLikeState();
  const btn = $("#btnLike");
  btn.setAttribute("aria-pressed", st.liked ? "true" : "false");
}

function buildShareUrl() {
  const url = new URL(window.location.href);
  if (STATE.selectedHex) url.searchParams.set("c", STATE.selectedHex.replace("#", ""));
  url.searchParams.set("seed", String(STATE.stickerSeed ?? 1));
  url.searchParams.set("style", STATE.stickerStyle ?? "cute");
  return url.toString();
}

async function shareLink() {
  const url = buildShareUrl();
  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, url });
      setStatus("Shared.");
      return;
    }
  } catch {
    // fallthrough to clipboard
  }
  try {
    await navigator.clipboard.writeText(url);
    setStatus("Link copied.");
  } catch {
    setStatus("Could not copy the link.");
  }
}

function saveCanvasPng(canvas) {
  const a = document.createElement("a");
  a.download = "polaroid.png";
  a.href = canvas.toDataURL("image/png");
  a.click();
}

function burstLikeParticles(btn, count = 10) {
  const rect = btn.getBoundingClientRect();
  const size = Math.max(1, Math.min(rect.width, rect.height));
  const types = ["heart", "star", "spark"];
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    const t = types[i % types.length];
    p.className = `particle ${t}`;
    const ang = Math.random() * Math.PI * 2;
    const dist = (size * 0.55) + Math.random() * (size * 0.45);
    const dx = Math.cos(ang) * dist;
    const dy = Math.sin(ang) * dist - size * 0.25;
    const rot = (Math.random() * 2 - 1) * 220;
    const s = 10 + Math.random() * 10;
    p.style.width = `${s}px`;
    p.style.height = `${s}px`;
    p.style.setProperty("--dx", `${dx}px`);
    p.style.setProperty("--dy", `${dy}px`);
    p.style.setProperty("--rot", `${rot}deg`);
    const hues = [330, 280, 200, 45, 120];
    const h = hues[Math.floor(Math.random() * hues.length)];
    p.style.background = `hsl(${h} 92% 72%)`;
    btn.appendChild(p);
    p.addEventListener("animationend", () => p.remove(), { once: true });
  }
}

function synthAnimalDemoCanvas() {
  const size = 860;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = Math.round(size * 0.62);
  const ctx = c.getContext("2d");

  const animals = ["cat", "dog", "bunny", "bear"];
  const pick = animals[Math.floor(Math.random() * animals.length)];

  const bg = ctx.createLinearGradient(0, 0, c.width, c.height);
  const palettes = {
    cat: ["#60A5FA", "#A78BFA"],
    dog: ["#FBBF24", "#FB7185"],
    bunny: ["#34D399", "#60A5FA"],
    bear: ["#FB7185", "#FBBF24"],
  };
  const [a, b] = palettes[pick];
  bg.addColorStop(0, a);
  bg.addColorStop(1, b);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  // paper grain overlay
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.globalCompositeOperation = "multiply";
  const pat = makeNoisePattern(ctx, { key: `demo:${pick}`, seed: Math.floor(Math.random() * 1e9), alpha: 0.18 });
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.restore();

  const cx = c.width * 0.52;
  const cy = c.height * 0.54;
  const r = c.height * 0.32;
  const ink = "rgba(20,10,40,0.85)";
  const fur = pick === "bunny" ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.82)";
  const accent = pick === "cat" ? "#A78BFA" : pick === "dog" ? "#F97316" : pick === "bear" ? "#FB7185" : "#F9A8D4";

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 16;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = fur;
  ctx.fill();
  ctx.lineWidth = Math.max(6, Math.round(r * 0.08));
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.restore();

  const ear = (ex, ey, ew, eh, inner) => {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2);
    ctx.fillStyle = fur;
    ctx.fill();
    ctx.lineWidth = Math.max(5, Math.round(r * 0.06));
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(ex, ey + eh * 0.05, ew * 0.55, eh * 0.60, 0, 0, Math.PI * 2);
    ctx.fillStyle = inner;
    ctx.fill();
    ctx.restore();
  };

  if (pick === "bunny") {
    ear(cx - r * 0.55, cy - r * 0.95, r * 0.22, r * 0.55, "rgba(249,168,212,0.85)");
    ear(cx + r * 0.55, cy - r * 0.95, r * 0.22, r * 0.55, "rgba(249,168,212,0.85)");
  } else if (pick === "cat") {
    const triEar = (dir) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx + dir * r * 0.55, cy - r * 0.55);
      ctx.lineTo(cx + dir * r * 0.25, cy - r * 1.05);
      ctx.lineTo(cx + dir * r * 0.05, cy - r * 0.50);
      ctx.closePath();
      ctx.fillStyle = fur;
      ctx.fill();
      ctx.lineWidth = Math.max(5, Math.round(r * 0.06));
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.restore();
    };
    triEar(-1);
    triEar(1);
  } else {
    ear(cx - r * 0.65, cy - r * 0.55, r * 0.25, r * 0.22, "rgba(20,10,40,0.10)");
    ear(cx + r * 0.65, cy - r * 0.55, r * 0.25, r * 0.22, "rgba(20,10,40,0.10)");
  }

  const eye = (ex, ey) => {
    ctx.beginPath();
    ctx.arc(ex, ey, r * 0.07, 0, Math.PI * 2);
    ctx.fillStyle = ink;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex - r * 0.02, ey - r * 0.02, r * 0.02, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.fill();
  };
  eye(cx - r * 0.28, cy - r * 0.10);
  eye(cx + r * 0.28, cy - r * 0.10);

  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.08, r * 0.06, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.lineWidth = Math.max(4, Math.round(r * 0.05));
  ctx.strokeStyle = ink;
  ctx.stroke();

  ctx.beginPath();
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(4, Math.round(r * 0.04));
  ctx.lineCap = "round";
  ctx.moveTo(cx, cy + r * 0.14);
  ctx.lineTo(cx, cy + r * 0.22);
  ctx.moveTo(cx, cy + r * 0.22);
  ctx.quadraticCurveTo(cx - r * 0.12, cy + r * 0.28, cx - r * 0.20, cy + r * 0.22);
  ctx.moveTo(cx, cy + r * 0.22);
  ctx.quadraticCurveTo(cx + r * 0.12, cy + r * 0.28, cx + r * 0.20, cy + r * 0.22);
  ctx.stroke();

  return c;
}

const STATE = {
  img: null, // HTMLImageElement
  clusters: [],
  selectedHex: null,
  stickers: [],
  stickerSeed: 1,
  _stickerInk: null,
  stickerStyle: "cute", // "cute" | "pixel"
};

function seededRand(seed) {
  // Mulberry32
  let t = seed >>> 0;
  return () => {
    t += 0x6D2B79F5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function chooseKMeansPP(points, k, rand) {
  // points: Array<[r,g,b,weight]>
  const centers = [];
  const n = points.length;
  if (!n) return centers;

  centers.push(points[Math.floor(rand() * n)].slice(0, 3));

  const d2 = new Float64Array(n);
  for (let i = 0; i < n; i++) d2[i] = Infinity;

  for (let c = 1; c < k; c++) {
    let total = 0;
    for (let i = 0; i < n; i++) {
      const p = points[i];
      const w = p[3] ?? 1;
      const pr = p[0], pg = p[1], pb = p[2];
      const last = centers[centers.length - 1];
      const dr = pr - last[0];
      const dg = pg - last[1];
      const db = pb - last[2];
      const dist = dr * dr + dg * dg + db * db;
      if (dist < d2[i]) d2[i] = dist;
      total += d2[i] * w;
    }
    if (total <= 0) {
      centers.push(points[Math.floor(rand() * n)].slice(0, 3));
      continue;
    }
    let r = rand() * total;
    let idx = 0;
    for (let i = 0; i < n; i++) {
      const w = points[i][3] ?? 1;
      r -= d2[i] * w;
      if (r <= 0) {
        idx = i;
        break;
      }
    }
    centers.push(points[idx].slice(0, 3));
  }
  return centers;
}

function kmeans(points, k, { maxIter = 14, seed = 1337 } = {}) {
  // points: Array<[r,g,b,weight]>
  if (!points.length) return [];
  const rand = seededRand(seed);
  const centers = chooseKMeansPP(points, k, rand);
  const assignments = new Uint16Array(points.length);

  for (let iter = 0; iter < maxIter; iter++) {
    let changed = 0;

    // assign
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const pr = p[0], pg = p[1], pb = p[2];
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const cc = centers[c];
        const dr = pr - cc[0];
        const dg = pg - cc[1];
        const db = pb - cc[2];
        const d = dr * dr + dg * dg + db * db;
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      if (assignments[i] !== best) {
        assignments[i] = best;
        changed++;
      }
    }

    // update
    const sum = Array.from({ length: centers.length }, () => [0, 0, 0, 0]); // r,g,b,weight
    for (let i = 0; i < points.length; i++) {
      const a = assignments[i];
      const p = points[i];
      const w = p[3] ?? 1;
      sum[a][0] += p[0] * w;
      sum[a][1] += p[1] * w;
      sum[a][2] += p[2] * w;
      sum[a][3] += w;
    }

    for (let c = 0; c < centers.length; c++) {
      const w = sum[c][3];
      if (w <= 0) {
        centers[c] = points[Math.floor(rand() * points.length)].slice(0, 3);
      } else {
        centers[c] = [sum[c][0] / w, sum[c][1] / w, sum[c][2] / w];
      }
    }

    if (changed === 0) break;
  }

  // cluster weights
  const weights = new Float64Array(centers.length);
  let totalW = 0;
  for (let i = 0; i < points.length; i++) {
    const w = points[i][3] ?? 1;
    weights[assignments[i]] += w;
    totalW += w;
  }

  const clusters = centers.map((rgb, i) => ({
    rgb,
    weight: weights[i],
    ratio: totalW ? weights[i] / totalW : 0,
  }));

  clusters.sort((a, b) => b.weight - a.weight);
  return clusters;
}

function buildPointsFromImageData(imgData, { maxSamples, ignoreTransparent, seed = 42 }) {
  const { data, width, height } = imgData;
  const totalPx = width * height;
  if (!totalPx) return [];

  const step = Math.max(1, Math.floor(Math.sqrt(totalPx / maxSamples)));

  // quantize to reduce duplicates; weight duplicates
  const bins = new Map(); // key -> weight
  let taken = 0;
  const rand = seededRand(seed);
  const jitter = Math.max(0, Math.min(step - 1, Math.floor(step / 2)));

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const jx = jitter ? Math.floor((rand() * 2 - 1) * jitter) : 0;
      const jy = jitter ? Math.floor((rand() * 2 - 1) * jitter) : 0;
      const xx = clamp(x + jx, 0, width - 1);
      const yy = clamp(y + jy, 0, height - 1);
      const i = (yy * width + xx) * 4;
      const a = data[i + 3];
      if (ignoreTransparent && a < 16) continue;

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      // 5-bit per channel binning
      const br = r >> 3;
      const bg = g >> 3;
      const bb = b >> 3;
      const key = (br << 10) | (bg << 5) | bb;

      bins.set(key, (bins.get(key) ?? 0) + 1);
      taken++;
    }
  }

  const points = [];
  for (const [key, w] of bins) {
    const br = (key >> 10) & 31;
    const bg = (key >> 5) & 31;
    const bb = key & 31;
    // center of bin back to 0..255
    points.push([(br + 0.5) * 8, (bg + 0.5) * 8, (bb + 0.5) * 8, w]);
  }

  // If bins too many, keep the heaviest bins (fast trim)
  points.sort((a, b) => (b[3] ?? 0) - (a[3] ?? 0));
  const cap = Math.min(points.length, Math.max(600, Math.floor(Math.sqrt(maxSamples) * 120)));
  const trimmed = points.slice(0, cap);
  trimmed.__debug = { step, taken, bins: bins.size, kept: cap };
  return trimmed;
}

function renderPalette(clusters) {
  $("#results").classList.toggle("hidden", clusters.length === 0);

  const palette = $("#palette");
  palette.innerHTML = "";

  clusters.forEach((c, idx) => {
    const hex = rgbToHex(c.rgb);
    const name = colorNameFromRgb(c.rgb);
    const sw = document.createElement("button");
    sw.type = "button";
    sw.className = `swatch${STATE.selectedHex === hex ? " selected" : ""}`;
    sw.setAttribute("aria-label", `Color ${idx + 1}: ${name}`);
    sw.innerHTML = `
      <div class="chip" style="background:${hex}"></div>
      <div class="swatchFooter">
        <div class="hex">${name}</div>
      </div>
    `;
    sw.addEventListener("click", () => {
      STATE.selectedHex = hex;
      STATE.stickerSeed = (STATE.stickerSeed + 1) >>> 0;
      STATE.stickers = [];
      renderPolaroid();
      renderPalette(STATE.clusters);
      setStatus("Applied the selected frame color.");
    });
    palette.append(sw);
  });
}

function parseHex(hex) {
  const h = (hex ?? "").toString().trim();
  if (!/^#?[0-9a-fA-F]{6}$/.test(h)) return null;
  const x = h.startsWith("#") ? h.slice(1) : h;
  return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)];
}

function rgbaStr([r, g, b], a) {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a})`;
}

// --- Texture + sticker rendering (less "vector", more "paper/crayon") ---
const _patternCache = new Map(); // key -> CanvasPattern

function makeNoisePattern(ctx, { key, size = 128, seed = 1, alpha = 0.12 } = {}) {
  const cacheKey = `${key}:${size}:${seed}:${alpha}`;
  const cached = _patternCache.get(cacheKey);
  if (cached) return cached;

  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  const rand = seededRand(seed);

  // paper base grain
  g.clearRect(0, 0, size, size);
  for (let i = 0; i < size * size * 0.06; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const a = (0.04 + rand() * 0.12) * alpha;
    g.fillStyle = `rgba(0,0,0,${a})`;
    g.fillRect(x, y, 1, 1);
  }

  // fibrous streaks
  g.globalAlpha = 0.75 * alpha;
  g.strokeStyle = "rgba(0,0,0,0.35)";
  g.lineCap = "round";
  for (let i = 0; i < 18; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = size * (0.35 + rand() * 0.55);
    const ang = rand() * Math.PI * 2;
    g.lineWidth = 0.6 + rand() * 1.4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  }
  g.globalAlpha = 1;

  const pattern = ctx.createPattern(c, "repeat");
  _patternCache.set(cacheKey, pattern);
  return pattern;
}

function applyTexture(ctx, { x, y, w, h, seed, strength = 0.18 } = {}) {
  const pat = makeNoisePattern(ctx, { key: "paper", seed, alpha: 0.14 });
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.globalCompositeOperation = "multiply";
  ctx.translate(x, y);
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function jitteredStroke(ctx, drawPath, { stroke, width, jitter = 1.1, passes = 2, rand }) {
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let p = 0; p < passes; p++) {
    ctx.lineWidth = width * (0.92 + (rand?.() ?? Math.random()) * 0.14);
    ctx.save();
    ctx.translate(((rand?.() ?? Math.random()) * 2 - 1) * jitter, ((rand?.() ?? Math.random()) * 2 - 1) * jitter);
    drawPath();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function fillPaperBorder(ctx, drawPath, { border = 8, ink = "rgba(20,10,40,0.85)", rand }) {
  // white "cut-out" border + slightly wobbly ink edge
  ctx.save();
  drawPath();
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.fill();
  jitteredStroke(ctx, drawPath, { stroke: "rgba(255,255,255,0.70)", width: border * 0.78, jitter: border * 0.10, passes: 1, rand });
  jitteredStroke(ctx, drawPath, { stroke: ink, width: Math.max(2, border * 0.20), jitter: border * 0.07, passes: 1, rand });
  ctx.restore();
}

function speckleEdge(ctx, { r = 28, count = 12, rand }) {
  // tiny "eraser" nicks on edges
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "rgba(0,0,0,1)";
  for (let i = 0; i < count; i++) {
    const a = (rand?.() ?? Math.random()) * Math.PI * 2;
    const rr = r * (0.65 + (rand?.() ?? Math.random()) * 0.45);
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    const s = 1.0 + (rand?.() ?? Math.random()) * 2.2;
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHeartPath(ctx, s) {
  const top = s * 0.32;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(s * 0.55, s * 0.05, s * 0.45, -top, 0, -s * 0.05);
  ctx.bezierCurveTo(-s * 0.45, -top, -s * 0.55, s * 0.05, 0, s * 0.35);
  ctx.closePath();
}

function drawStarPath(ctx, points, r) {
  const rot = -Math.PI / 2;
  const step = Math.PI / points;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45;
    const a = rot + i * step;
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawBadge(ctx, r, fill, ink, txt, rand) {
  const draw = () => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.closePath();
  };
  fillPaperBorder(ctx, draw, { border: Math.round(r * 0.55), ink, rand });

  ctx.save();
  draw();
  ctx.clip();
  ctx.fillStyle = fill;
  ctx.fillRect(-r * 2, -r * 2, r * 4, r * 4);
  const pat = makeNoisePattern(ctx, { key: "stickerFill", seed: (txt.charCodeAt(0) + Math.round(r)) >>> 0, alpha: 0.16 });
  ctx.globalAlpha = 0.55;
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = pat;
  ctx.fillRect(-r * 2, -r * 2, r * 4, r * 4);
  ctx.restore();

  ctx.font = `${Math.round(r * 1.10)}px var(--display), system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(2, Math.round(r * 0.14));
  ctx.strokeStyle = "rgba(20,10,40,0.75)";
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.strokeText(txt, 0, r * 0.06);
  ctx.fillText(txt, 0, r * 0.06);

  speckleEdge(ctx, { r, count: 10, rand });
}

function drawSticker(ctx, st, { baseSeed, ink }) {
  const rand = seededRand((baseSeed ^ (st.i * 2654435761)) >>> 0);
  ctx.save();
  ctx.translate(st.x, st.y);
  ctx.rotate(st.r);
  ctx.globalAlpha = st.a;

  // drop shadow
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.26)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = Math.round(st.s * 0.05);
  ctx.shadowOffsetY = Math.round(st.s * 0.10);
  ctx.beginPath();
  ctx.rect(-st.s * 0.6, -st.s * 0.6, st.s * 1.2, st.s * 1.2);
  ctx.fillStyle = "rgba(0,0,0,0)";
  ctx.fill();
  ctx.restore();

  const fill = st.fill;
  const s = st.s;

  const fillWithTexture = (seed, alpha = 0.22) => {
    const pat = makeNoisePattern(ctx, { key: "crayon", seed, alpha });
    ctx.globalAlpha = 0.55;
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = pat;
    ctx.fillRect(-s, -s, s * 2, s * 2);
  };

  const drawEllipseBorder = (rx, ry, borderScale = 0.10) => {
    const draw = () => {
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.closePath();
    };
    fillPaperBorder(ctx, draw, { border: Math.round(s * borderScale), ink, rand });
    return draw;
  };

  const drawRectBorder = (w, h, borderScale = 0.09) => {
    const draw = () => {
      ctx.beginPath();
      ctx.rect(-w / 2, -h / 2, w, h);
      ctx.closePath();
    };
    fillPaperBorder(ctx, draw, { border: Math.round(s * borderScale), ink, rand });
    return draw;
  };

  if (st.t === "heart") {
    const draw = () => drawHeartPath(ctx, s * 0.60);
    fillPaperBorder(ctx, draw, { border: Math.round(s * 0.10), ink, rand });
    ctx.save();
    draw();
    ctx.clip();
    ctx.fillStyle = fill;
    ctx.fillRect(-s, -s, s * 2, s * 2);
    fillWithTexture(baseSeed + st.i * 17, 0.22);
    ctx.restore();
    speckleEdge(ctx, { r: s * 0.34, count: 10, rand });
  } else if (st.t === "star") {
    const draw = () => drawStarPath(ctx, 5, s * 0.32);
    fillPaperBorder(ctx, draw, { border: Math.round(s * 0.10), ink, rand });
    ctx.save();
    draw();
    ctx.clip();
    // holo-ish fill: blend two colors + grain
    const g = ctx.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
    g.addColorStop(0, st.fill2);
    g.addColorStop(0.55, "rgba(255,255,255,0.92)");
    g.addColorStop(1, fill);
    ctx.fillStyle = g;
    ctx.fillRect(-s, -s, s * 2, s * 2);
    const pat = makeNoisePattern(ctx, { key: "holo", seed: baseSeed + st.i * 97, alpha: 0.18 });
    ctx.globalAlpha = 0.55;
    ctx.globalCompositeOperation = "overlay";
    ctx.fillStyle = pat;
    ctx.fillRect(-s, -s, s * 2, s * 2);
    ctx.restore();
    speckleEdge(ctx, { r: s * 0.34, count: 10, rand });
  } else if (st.t === "badge") {
    drawBadge(ctx, s * 0.34, fill, ink, String(st.n), rand);
  } else if (st.t === "tape") {
    const w = s * 0.92;
    const h = s * 0.30;
    const draw = () => {
      ctx.beginPath();
      ctx.rect(-w / 2, -h / 2, w, h);
      ctx.closePath();
    };
    fillPaperBorder(ctx, draw, { border: Math.round(s * 0.09), ink, rand });
    ctx.save();
    draw();
    ctx.clip();
    const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    g.addColorStop(0, fill);
    g.addColorStop(1, st.fill2);
    ctx.fillStyle = g;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    // barcode-ish lines
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = "rgba(20,10,40,0.55)";
    for (let i = 0; i < 12; i++) {
      const xx = -w / 2 + (i / 12) * w;
      const lw = rand() < 0.5 ? 1 : 2;
      ctx.fillRect(xx, -h / 2, lw, h);
    }
    const pat = makeNoisePattern(ctx, { key: "tape", seed: baseSeed + st.i * 131, alpha: 0.20 });
    ctx.globalAlpha = 0.45;
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = pat;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
    speckleEdge(ctx, { r: s * 0.35, count: 8, rand });
  } else if (st.t === "gem") {
    // jewel / rhinestone
    const r = s * 0.36;
    const draw = () => {
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.88, -r * 0.20);
      ctx.lineTo(r * 0.60, r);
      ctx.lineTo(-r * 0.60, r);
      ctx.lineTo(-r * 0.88, -r * 0.20);
      ctx.closePath();
    };
    fillPaperBorder(ctx, draw, { border: Math.round(s * 0.095), ink, rand });
    ctx.save();
    draw();
    ctx.clip();
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, st.fill2);
    g.addColorStop(0.5, "rgba(255,255,255,0.92)");
    g.addColorStop(1, fill);
    ctx.fillStyle = g;
    ctx.fillRect(-s, -s, s * 2, s * 2);
    // faceted lines
    ctx.globalAlpha = 0.55;
    ctx.globalCompositeOperation = "overlay";
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = Math.max(1, Math.round(s * 0.02));
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(0, r);
    ctx.moveTo(-r * 0.88, -r * 0.20);
    ctx.lineTo(r * 0.88, -r * 0.20);
    ctx.stroke();
    const pat = makeNoisePattern(ctx, { key: "gem", seed: baseSeed + st.i * 113, alpha: 0.16 });
    ctx.fillStyle = pat;
    ctx.fillRect(-s, -s, s * 2, s * 2);
    ctx.restore();
    speckleEdge(ctx, { r: s * 0.36, count: 10, rand });
  } else if (st.t === "flower") {
    // doodle flower with textured petals
    const rr = s * 0.30;
    const draw = () => {
      ctx.beginPath();
      ctx.arc(0, 0, rr * 1.15, 0, Math.PI * 2);
      ctx.closePath();
    };
    fillPaperBorder(ctx, draw, { border: Math.round(s * 0.10), ink, rand });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const px = Math.cos(a) * rr * 0.78;
      const py = Math.sin(a) * rr * 0.78;
      ctx.save();
      ctx.translate(px, py);
      const pet = () => {
        ctx.beginPath();
        ctx.ellipse(0, 0, rr * 0.34, rr * 0.48, a, 0, Math.PI * 2);
        ctx.closePath();
      };
      fillPaperBorder(ctx, pet, { border: Math.round(s * 0.075), ink, rand });
      ctx.save();
      pet();
      ctx.clip();
      ctx.fillStyle = fill;
      ctx.fillRect(-s, -s, s * 2, s * 2);
      fillWithTexture(baseSeed + st.i * 37 + i * 7, 0.20);
      ctx.restore();
      ctx.restore();
    }
    // center
    const centerDraw = () => {
      ctx.beginPath();
      ctx.arc(0, 0, rr * 0.40, 0, Math.PI * 2);
      ctx.closePath();
    };
    fillPaperBorder(ctx, centerDraw, { border: Math.round(s * 0.08), ink, rand });
    ctx.save();
    centerDraw();
    ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.fillRect(-s, -s, s * 2, s * 2);
    fillWithTexture(baseSeed + st.i * 41, 0.16);
    ctx.restore();
    speckleEdge(ctx, { r: s * 0.35, count: 10, rand });
  } else if (st.t === "cloud") {
    // crayon cloud doodle
    const w = s * 0.92;
    const h = s * 0.52;
    const draw = () => {
      ctx.beginPath();
      ctx.arc(-w * 0.20, 0, h * 0.26, 0, Math.PI * 2);
      ctx.arc(0, -h * 0.12, h * 0.33, 0, Math.PI * 2);
      ctx.arc(w * 0.22, 0, h * 0.25, 0, Math.PI * 2);
      ctx.arc(w * 0.05, h * 0.10, h * 0.28, 0, Math.PI * 2);
      ctx.closePath();
    };
    fillPaperBorder(ctx, draw, { border: Math.round(s * 0.10), ink, rand });
    ctx.save();
    draw();
    ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.fillRect(-s, -s, s * 2, s * 2);
    fillWithTexture(baseSeed + st.i * 53, 0.14);
    ctx.restore();
    // doodle outline
    jitteredStroke(ctx, draw, { stroke: "rgba(20,10,40,0.55)", width: Math.max(2, s * 0.035), jitter: s * 0.008, passes: 1, rand });
    speckleEdge(ctx, { r: s * 0.36, count: 10, rand });
  } else if (st.t === "arrow") {
    // chunky doodle arrow
    const w = s * 0.95;
    const h = s * 0.50;
    const draw = () => {
      ctx.beginPath();
      ctx.moveTo(-w * 0.45, -h * 0.10);
      ctx.lineTo(w * 0.10, -h * 0.10);
      ctx.lineTo(w * 0.10, -h * 0.28);
      ctx.lineTo(w * 0.45, 0);
      ctx.lineTo(w * 0.10, h * 0.28);
      ctx.lineTo(w * 0.10, h * 0.10);
      ctx.lineTo(-w * 0.45, h * 0.10);
      ctx.closePath();
    };
    fillPaperBorder(ctx, draw, { border: Math.round(s * 0.10), ink, rand });
    ctx.save();
    draw();
    ctx.clip();
    ctx.fillStyle = fill;
    ctx.fillRect(-s, -s, s * 2, s * 2);
    fillWithTexture(baseSeed + st.i * 61, 0.22);
    ctx.restore();
    speckleEdge(ctx, { r: s * 0.34, count: 10, rand });
  } else if (st.t === "clover") {
    // four-leaf clover
    const rr = s * 0.20;
    const draw = () => {
      ctx.beginPath();
      ctx.arc(-rr, -rr, rr, 0, Math.PI * 2);
      ctx.arc(rr, -rr, rr, 0, Math.PI * 2);
      ctx.arc(-rr, rr, rr, 0, Math.PI * 2);
      ctx.arc(rr, rr, rr, 0, Math.PI * 2);
      ctx.closePath();
    };
    fillPaperBorder(ctx, draw, { border: Math.round(s * 0.10), ink, rand });
    ctx.save();
    draw();
    ctx.clip();
    ctx.fillStyle = fill;
    ctx.fillRect(-s, -s, s * 2, s * 2);
    fillWithTexture(baseSeed + st.i * 71, 0.20);
    ctx.restore();
    // stem
    ctx.save();
    ctx.strokeStyle = "rgba(20,10,40,0.55)";
    ctx.lineWidth = Math.max(2, Math.round(s * 0.05));
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, rr * 1.4);
    ctx.lineTo(rr * 0.20, rr * 2.6);
    ctx.stroke();
    ctx.restore();
    speckleEdge(ctx, { r: s * 0.32, count: 10, rand });
  } else if (st.t === "mushroom") {
    // cute mushroom (cap + stem)
    const capW = s * 0.78;
    const capH = s * 0.44;
    const stemW = s * 0.28;
    const stemH = s * 0.42;
    const drawCap = () => {
      ctx.beginPath();
      ctx.ellipse(0, -stemH * 0.35, capW / 2, capH / 2, 0, Math.PI, 0, true);
      ctx.lineTo(capW * 0.36, -stemH * 0.35);
      ctx.ellipse(0, -stemH * 0.35, capW / 2, capH / 2, 0, 0, Math.PI, false);
      ctx.closePath();
    };
    fillPaperBorder(ctx, drawCap, { border: Math.round(s * 0.10), ink, rand });
    ctx.save();
    drawCap();
    ctx.clip();
    ctx.fillStyle = fill;
    ctx.fillRect(-s, -s, s * 2, s * 2);
    fillWithTexture(baseSeed + st.i * 83, 0.22);
    ctx.restore();

    const drawStem = () => {
      ctx.beginPath();
      ctx.roundRect(-stemW / 2, -stemH * 0.05, stemW, stemH, stemW * 0.35);
      ctx.closePath();
    };
    fillPaperBorder(ctx, drawStem, { border: Math.round(s * 0.085), ink, rand });
    ctx.save();
    drawStem();
    ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,0.94)";
    ctx.fillRect(-s, -s, s * 2, s * 2);
    fillWithTexture(baseSeed + st.i * 89, 0.14);
    ctx.restore();
    speckleEdge(ctx, { r: s * 0.36, count: 10, rand });
  }

  // tiny glitter
  ctx.save();
  ctx.globalAlpha *= 0.33;
  for (let i = 0; i < 6; i++) {
    const rr = s * (0.016 + rand() * 0.028);
    const rx = (rand() * 2 - 1) * s * 0.34;
    const ry = (rand() * 2 - 1) * s * 0.34;
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

// --- Pixel sticker style ---
function px(ctx, x, y, s) {
  ctx.fillRect(Math.round(x), Math.round(y), s, s);
}

function drawPixelArt(ctx, grid, { x0, y0, cell, fill, stroke }) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // background none; draw pixels + outline
  ctx.fillStyle = fill;
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue;
      ctx.fillRect(x0 + x * cell, y0 + y * cell, cell, cell);
    }
  }
  // outline pass (simple 4-neighbor)
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1, Math.round(cell * 0.9));
  ctx.lineJoin = "miter";
  ctx.beginPath();
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue;
      const n = (yy, xx) => (grid[yy] && grid[yy][xx]) ? 1 : 0;
      if (!n(y - 1, x)) { ctx.rect(x0 + x * cell, y0 + y * cell, cell, 0); }
      if (!n(y + 1, x)) { ctx.rect(x0 + x * cell, y0 + (y + 1) * cell, cell, 0); }
      if (!n(y, x - 1)) { ctx.rect(x0 + x * cell, y0 + y * cell, 0, cell); }
      if (!n(y, x + 1)) { ctx.rect(x0 + (x + 1) * cell, y0 + y * cell, 0, cell); }
    }
  }
  ctx.stroke();
  ctx.restore();
}

function pixelGrids() {
  // 0/1 grids — varied silhouettes (not only chunky rectangles)
  const heart = [
    [0,1,1,0,0,1,1,0],
    [1,1,1,1,1,1,1,1],
    [1,1,1,1,1,1,1,1],
    [0,1,1,1,1,1,1,0],
    [0,0,1,1,1,1,0,0],
    [0,0,0,1,1,0,0,0],
    [0,0,0,0,0,0,0,0],
  ];
  const invader = [
    [0,0,1,0,0,0,1,0,0],
    [0,0,0,1,0,1,0,0,0],
    [0,1,1,1,1,1,1,1,0],
    [1,1,0,1,1,1,0,1,1],
    [1,1,1,1,1,1,1,1,1],
    [0,1,0,0,0,0,0,1,0],
    [1,0,0,0,0,0,0,0,1],
  ];
  const arrow = [
    [0,0,0,0,1,0,0,0],
    [0,0,0,1,1,0,0,0],
    [0,0,1,0,1,0,0,0],
    [0,1,0,0,1,0,0,0],
    [1,1,1,1,1,1,1,1],
    [0,0,0,0,1,0,0,0],
    [0,0,0,0,1,0,0,0],
  ];
  const star = [
    [0,0,0,1,0,0,0],
    [0,1,0,1,0,1,0],
    [0,0,1,1,1,0,0],
    [1,1,1,1,1,1,1],
    [0,0,1,1,1,0,0],
    [0,1,0,1,0,1,0],
    [0,0,0,1,0,0,0],
  ];
  const diamond = [
    [0,0,0,0,1,0,0,0,0],
    [0,0,0,1,1,1,0,0,0],
    [0,0,1,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,1,0],
    [1,1,1,1,1,1,1,1,1],
    [0,1,1,1,1,1,1,1,0],
    [0,0,1,1,1,1,1,0,0],
    [0,0,0,1,1,1,0,0,0],
    [0,0,0,0,1,0,0,0,0],
  ];
  const ghost = [
    [0,1,1,1,1,0,0],
    [1,1,1,1,1,1,0],
    [1,0,1,1,0,1,0],
    [1,1,1,1,1,1,0],
    [1,1,1,1,1,1,0],
    [1,0,0,0,0,1,0],
    [1,0,0,0,0,1,0],
  ];
  const bolt = [
    [0,0,0,1,1,0,0],
    [0,0,1,1,0,0,0],
    [0,1,1,0,0,0,0],
    [1,1,1,0,0,0,0],
    [0,1,1,1,0,0,0],
    [0,0,0,1,1,1,0],
    [0,0,0,0,1,1,0],
  ];
  const ltetris = [
    [1,0,0,0],
    [1,0,0,0],
    [1,1,1,0],
    [0,0,0,0],
  ];
  const mushroom = [
    [0,0,1,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,1,0],
    [1,1,0,1,1,1,0,1,1],
    [1,1,1,1,1,1,1,1,1],
    [0,0,0,1,1,1,0,0,0],
    [0,0,1,1,1,1,1,0,0],
    [0,0,1,0,0,0,1,0,0],
  ];
  const smile = [
    [0,1,1,1,1,1,0],
    [1,0,0,0,0,0,1],
    [1,0,1,0,1,0,1],
    [1,0,0,0,0,0,1],
    [1,0,1,1,1,0,1],
    [1,0,0,0,0,0,1],
    [0,1,1,1,1,1,0],
  ];
  const cup = [
    [0,1,1,1,1,1,0],
    [0,1,0,0,0,1,0],
    [0,1,0,0,0,1,0],
    [0,1,1,1,1,1,0],
    [1,1,1,1,1,1,1],
  ];
  const ufo = [
    [0,0,0,1,0,0,0,0],
    [0,0,1,1,1,0,0,0],
    [0,1,1,1,1,1,0,0],
    [1,1,0,1,1,0,1,0],
    [0,1,1,1,1,1,0,0],
  ];
  return {
    heart, invader, arrow, star, diamond, ghost, bolt, ltetris, mushroom, smile, cup, ufo,
  };
}

function drawPixelSticker(ctx, st, { baseSeed }) {
  const rand = seededRand((baseSeed ^ (st.i * 2246822519)) >>> 0);
  ctx.save();
  ctx.translate(st.x, st.y);
  ctx.rotate(st.r);
  ctx.globalAlpha = st.a;
  ctx.imageSmoothingEnabled = false;

  const ink = "rgba(20,10,40,0.85)";
  const fill = st.fill;
  const fill2 = st.fill2;

  const grids = pixelGrids();
  const pick = st.t;
  const grid = grids[pick] ?? grids.invader;
  const cell = Math.max(2, Math.round((st.s * 0.78) / Math.max(grid[0].length, grid.length)));
  const gw = grid[0].length * cell;
  const gh = grid.length * cell;
  const x0 = -gw / 2;
  const y0 = -gh / 2;

  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[0].length; x++) {
      if (!grid[y][x]) continue;
      const d = (x + y) % 2 === 0;
      ctx.fillStyle = d ? fill : fill2;
      ctx.fillRect(x0 + x * cell, y0 + y * cell, cell, cell);
    }
  }

  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1, Math.round(cell * 0.32));
  ctx.lineJoin = "miter";
  ctx.beginPath();
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue;
      const n = (yy, xx) => (grid[yy] && grid[yy][xx]) ? 1 : 0;
      if (!n(y - 1, x)) ctx.rect(x0 + x * cell, y0 + y * cell, cell, 0);
      if (!n(y + 1, x)) ctx.rect(x0 + x * cell, y0 + (y + 1) * cell, cell, 0);
      if (!n(y, x - 1)) ctx.rect(x0 + x * cell, y0 + y * cell, 0, cell);
      if (!n(y, x + 1)) ctx.rect(x0 + (x + 1) * cell, y0 + y * cell, 0, cell);
    }
  }
  ctx.stroke();

  if (rand() < 0.22) {
    const bw = st.s * 0.55;
    const bh = Math.max(5, Math.round(st.s * 0.07));
    const bx = -bw / 2;
    const by = y0 + gh + Math.max(3, Math.round(cell * 0.35));
    ctx.fillStyle = fill2;
    ctx.globalAlpha *= 0.55;
    ctx.fillRect(bx, by, bw, bh);
    ctx.globalAlpha = st.a;
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1, Math.round(st.s * 0.015));
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
    ctx.fillStyle = ink;
    for (let i = 0; i < 12; i++) {
      const lx = bx + 4 + (i * (bw - 8)) / 12;
      const lw = rand() < 0.55 ? 1 : 2;
      ctx.fillRect(Math.round(lx), by + 2, lw, bh - 4);
    }
  }

  ctx.restore();
}

function generateStickersForColor(hex, frame, win, seed) {
  const rgb = parseHex(hex) ?? [255, 105, 180];
  const ink = "rgba(20,10,40,0.85)";
  const rand = seededRand(seed);

  // derive a few harmonious fills (simple hue shifts)
  const base = rgb;
  const fillA = rgbaStr(base, 0.92);
  const fillB = `rgba(${clamp(base[0] + 40, 0, 255)}, ${clamp(base[1] - 20, 0, 255)}, ${clamp(base[2] + 55, 0, 255)}, 0.92)`;
  const fillC = `rgba(${clamp(base[0] - 30, 0, 255)}, ${clamp(base[1] + 45, 0, 255)}, ${clamp(base[2] + 10, 0, 255)}, 0.92)`;

  const fills = [fillA, fillB, fillC, "rgba(255,255,255,0.92)"];
  const pick = () => fills[Math.floor(rand() * fills.length)];

  const types = [
    "heart",
    "heart",
    "star",
    "star",
    "gem",
    "flower",
    "cloud",
    "arrow",
    "clover",
    "mushroom",
    "badge",
    "tape",
  ];
  const count = 9 + Math.floor(rand() * 4); // 9~12

  const zones = [
    { x1: frame.x, y1: frame.y, x2: frame.x + frame.w * 0.30, y2: frame.y + frame.h * 0.32 },
    { x1: frame.x + frame.w * 0.70, y1: frame.y, x2: frame.x + frame.w, y2: frame.y + frame.h * 0.32 },
    { x1: frame.x, y1: frame.y + frame.h * 0.68, x2: frame.x + frame.w * 0.32, y2: frame.y + frame.h },
    { x1: frame.x + frame.w * 0.68, y1: frame.y + frame.h * 0.68, x2: frame.x + frame.w, y2: frame.y + frame.h },
    { x1: frame.x + frame.w * 0.10, y1: win.y + win.h + frame.h * 0.06, x2: frame.x + frame.w * 0.90, y2: frame.y + frame.h - frame.h * 0.05 },
    { x1: win.x - frame.w * 0.05, y1: win.y + win.h * 0.04, x2: win.x + win.w + frame.w * 0.05, y2: win.y + win.h * 0.22 },
  ];

  const stickers = [];
  for (let i = 0; i < count; i++) {
    const t = types[Math.floor(rand() * types.length)];
    const z = zones[Math.floor(rand() * zones.length)];
    const baseS = Math.min(frame.w, frame.h);
    const s =
      t === "tape"
        ? baseS * (0.18 + rand() * 0.10)
        : t === "cloud"
          ? baseS * (0.16 + rand() * 0.12)
          : t === "arrow"
            ? baseS * (0.16 + rand() * 0.10)
            : baseS * (0.12 + rand() * 0.12);
    const x = z.x1 + rand() * (z.x2 - z.x1);
    const y = z.y1 + rand() * (z.y2 - z.y1);
    stickers.push({
      i,
      t,
      x,
      y,
      s,
      r: (rand() * 2 - 1) * 0.45,
      a: 0.98,
      n: 1 + Math.floor(rand() * 9),
      fill: pick(),
      fill2: pick(),
    });
  }
  return { stickers, ink };
}

function pixelStickerFills(hex, rand) {
  const rgb = parseHex(hex) ?? [255, 105, 180];
  const base = rgb;
  const fillA = rgbaStr(base, 0.92);
  const fillB = `rgba(${clamp(base[0] + 40, 0, 255)}, ${clamp(base[1] - 20, 0, 255)}, ${clamp(base[2] + 55, 0, 255)}, 0.92)`;
  const fillC = `rgba(${clamp(base[0] - 30, 0, 255)}, ${clamp(base[1] + 45, 0, 255)}, ${clamp(base[2] + 10, 0, 255)}, 0.92)`;
  const pool = [fillA, fillB, fillC];
  if (rand() < 0.42) pool.push("rgba(255,255,255,0.90)");
  const pick = () => pool[Math.floor(rand() * pool.length)];
  let fill = pick();
  let fill2 = pick();
  for (let g = 0; g < 12 && fill === fill2; g++) fill2 = pick();
  return { fill, fill2 };
}

function generatePixelStickers(hex, frame, win, seed) {
  const rand = seededRand(seed);
  const types = [
    "invader", "heart", "star", "arrow",
    "diamond", "ghost", "bolt", "ltetris",
    "mushroom", "smile", "cup", "ufo",
  ];
  const count = 8 + Math.floor(rand() * 4); // 8~11

  const zones = [
    { x1: frame.x, y1: frame.y, x2: frame.x + frame.w * 0.30, y2: frame.y + frame.h * 0.32 },
    { x1: frame.x + frame.w * 0.70, y1: frame.y, x2: frame.x + frame.w, y2: frame.y + frame.h * 0.32 },
    { x1: frame.x, y1: frame.y + frame.h * 0.68, x2: frame.x + frame.w * 0.32, y2: frame.y + frame.h },
    { x1: frame.x + frame.w * 0.68, y1: frame.y + frame.h * 0.68, x2: frame.x + frame.w, y2: frame.y + frame.h },
    { x1: frame.x + frame.w * 0.10, y1: win.y + win.h + frame.h * 0.06, x2: frame.x + frame.w * 0.90, y2: frame.y + frame.h - frame.h * 0.05 },
  ];

  const baseS = Math.min(frame.w, frame.h);
  const stickers = [];
  for (let i = 0; i < count; i++) {
    const t = types[Math.floor(rand() * types.length)];
    const z = zones[Math.floor(rand() * zones.length)];
    const s = baseS * (0.12 + rand() * 0.10);
    const x = z.x1 + rand() * (z.x2 - z.x1);
    const y = z.y1 + rand() * (z.y2 - z.y1);
    const { fill, fill2 } = pixelStickerFills(hex, rand);
    stickers.push({
      i,
      t,
      x,
      y,
      s,
      r: (rand() * 2 - 1) * 0.35,
      a: 0.98,
      fill,
      fill2,
    });
  }
  return stickers;
}

function renderPolaroid() {
  const canvas = $("#polaroid");
  const ctx = canvas.getContext("2d");
  const img = STATE.img;
  const hex = STATE.selectedHex;
  if (!img || !hex) return;

  const rgb = parseHex(hex) ?? [255, 255, 255];
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;

  // output sizing: fixed 300px wide (CSS) but draw in device pixels for sharpness
  const cssW = 300;
  const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
  const outW = Math.round(cssW * dpr);
  const aspect = ih / Math.max(1, iw);
  const imgFitH = Math.round(outW * aspect);
  const outH = Math.round(imgFitH * 1.22); // polaroid bottom margin

  canvas.width = outW;
  canvas.height = outH;

  ctx.clearRect(0, 0, outW, outH);

  // subtle drop shadow
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 16;

  const frameX = Math.round(outW * 0.06);
  const frameY = Math.round(outW * 0.06);
  const frameW = outW - frameX * 2;
  const frameH = outH - frameY * 2;

  const sidePad = Math.round(frameW * 0.08);
  const topPad = Math.round(frameH * 0.08);
  const bottomPad = Math.round(frameH * 0.20);

  // frame fill: NO rounding, frame color is the selected color
  ctx.fillStyle = hex;
  ctx.fillRect(frameX, frameY, frameW, frameH);
  // paper grain on frame (adds texture)
  applyTexture(ctx, { x: frameX, y: frameY, w: frameW, h: frameH, seed: (STATE.stickerSeed * 997) >>> 0, strength: 0.22 });
  ctx.restore();

  // inner photo window
  const winX = frameX + sidePad;
  const winY = frameY + topPad;
  const winW = frameW - sidePad * 2;
  const winH = frameH - topPad - bottomPad;

  // fit image into window (cover)
  ctx.save();
  ctx.beginPath();
  ctx.rect(winX, winY, winW, winH);
  ctx.clip();
  const scale = Math.max(winW / iw, winH / ih);
  const dw = Math.round(iw * scale);
  const dh = Math.round(ih * scale);
  const dx = Math.round(winX + (winW - dw) / 2);
  const dy = Math.round(winY + (winH - dh) / 2);
  ctx.drawImage(img, dx, dy, dw, dh);

  // soft overlay for depth + subtle vignetting
  ctx.fillStyle = "rgba(0,0,0,0.06)";
  ctx.fillRect(winX, winY, winW, winH);
  ctx.restore();

  // inner cut edge (thin line) to separate photo from colored frame
  ctx.save();
  ctx.strokeStyle = "rgba(0,0,0,0.22)";
  ctx.lineWidth = Math.max(1, Math.round(outW * 0.003));
  ctx.strokeRect(winX + 0.5, winY + 0.5, winW - 1, winH - 1);
  ctx.restore();

  // stickers on top (textured, paper-cut)
  const frame = { x: frameX, y: frameY, w: frameW, h: frameH };
  const win = { x: winX, y: winY, w: winW, h: winH };
  const seedBase = [...hex.replace("#", "")].reduce((a, ch) => a + ch.charCodeAt(0), 0) ^ (STATE.stickerSeed * 2654435761);
  if (!STATE.stickers.length) {
    if ((STATE.stickerStyle ?? "cute") === "pixel") {
      STATE.stickers = generatePixelStickers(hex, frame, win, seedBase >>> 0);
      STATE._stickerInk = null;
    } else {
      const pack = generateStickersForColor(hex, frame, win, seedBase >>> 0);
      STATE.stickers = pack.stickers;
      STATE._stickerInk = pack.ink;
    }
  }
  if ((STATE.stickerStyle ?? "cute") === "pixel") {
    for (const st of STATE.stickers) drawPixelSticker(ctx, st, { baseSeed: seedBase >>> 0 });
  } else {
    const ink = STATE._stickerInk ?? "rgba(20,10,40,0.85)";
    for (const st of STATE.stickers) drawSticker(ctx, st, { baseSeed: seedBase >>> 0, ink });
  }
}

async function loadImageFromFile(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    // keep url until image decoded; revoked by caller after draw
  }
}

function drawToCanvas(img, canvas, maxSide = 1200) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const scale = Math.min(1, maxSide / Math.max(w, h));
  const dw = Math.max(1, Math.round(w * scale));
  const dh = Math.max(1, Math.round(h * scale));

  canvas.width = dw;
  canvas.height = dh;
  ctx.clearRect(0, 0, dw, dh);
  ctx.drawImage(img, 0, 0, dw, dh);
  return ctx.getImageData(0, 0, dw, dh);
}

function synthDemoCanvas(size = 820) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = Math.round(size * 0.62);
  const ctx = c.getContext("2d");

  // background gradient
  const g = ctx.createLinearGradient(0, 0, c.width, c.height);
  g.addColorStop(0, "#0EA5E9");
  g.addColorStop(0.45, "#8B5CF6");
  g.addColorStop(1, "#22C55E");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);

  // circles
  const circles = [
    ["#111827", 0.18, 0.30, 0.19],
    ["#F97316", 0.62, 0.38, 0.15],
    ["#F59E0B", 0.78, 0.70, 0.12],
    ["#EC4899", 0.35, 0.74, 0.14],
  ];
  for (const [col, x, y, r] of circles) {
    ctx.beginPath();
    ctx.arc(c.width * x, c.height * y, c.width * r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.92;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // noise-like dots
  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * c.width;
    const y = Math.random() * c.height;
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.10})`;
    ctx.fillRect(x, y, 1, 1);
  }

  return c;
}

async function processImageElement(img) {
  setStatus("Analyzing...");

  const canvas = $("#work");
  const imgData = drawToCanvas(img, canvas, 1200);

  const maxSamples = 32000;
  const ignoreTransparent = true;

  const points = buildPointsFromImageData(imgData, { maxSamples, ignoreTransparent, seed: 7 });
  const clusters = kmeans(points, 5, { maxIter: 16, seed: 2026 });

  STATE.img = img;
  STATE.clusters = clusters;
  STATE.selectedHex = rgbToHex(clusters[0]?.rgb ?? [255, 255, 255]);
  STATE.stickerSeed = (STATE.stickerSeed + 1) >>> 0;
  STATE.stickers = [];
  STATE._stickerInk = null;

  renderPolaroid();
  renderPalette(clusters);
  setStatus("Done. Click a color below to change the polaroid frame.");
  setActionsEnabled(true);
  syncLikeUI();

  // subtle theme hint: first color as accent
  const top = clusters[0]?.rgb;
  if (top) {
    document.documentElement.style.setProperty("--a", rgbToHex(top));
  }
}

function resetUI() {
  $("#results").classList.add("hidden");
  $("#palette").innerHTML = "";
  const pol = $("#polaroid");
  const ctx = pol.getContext("2d");
  ctx.clearRect(0, 0, pol.width, pol.height);
  setStatus("");
  document.documentElement.style.setProperty("--a", "#8b5cf6");
  STATE.img = null;
  STATE.clusters = [];
  STATE.selectedHex = null;
  STATE.stickers = [];
  STATE._stickerInk = null;
  setActionsEnabled(false);
}

async function handleFile(file) {
  if (!file) return;
  if (!file.type?.startsWith("image/")) {
    setStatus("Please upload an image file.");
    return;
  }

  const url = URL.createObjectURL(file);
  try {
    const img = await loadImageFromFile(file);
    await processImageElement(img);
  } catch (e) {
    console.error(e);
    setStatus("Could not read that image. Please try another file.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function attachEvents() {
  const dropzone = $("#dropzone");
  const input = $("#file");

  const openPicker = () => input.click();

  dropzone.addEventListener("click", (e) => {
    if (e.target === input) return;
    openPicker();
  });
  dropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPicker();
    }
  });

  input.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    await handleFile(file);
  });

  const dragOn = () => dropzone.classList.add("drag");
  const dragOff = () => dropzone.classList.remove("drag");
  ["dragenter", "dragover"].forEach((t) =>
    dropzone.addEventListener(t, (e) => {
      e.preventDefault();
      dragOn();
    })
  );
  ["dragleave", "dragend", "drop"].forEach((t) =>
    dropzone.addEventListener(t, (e) => {
    e.preventDefault();
      dragOff();
    })
  );
  dropzone.addEventListener("drop", async (e) => {
    const file = e.dataTransfer?.files?.[0];
    await handleFile(file);
  });

  $("#btnReset").addEventListener("click", () => {
    input.value = "";
    resetUI();
  });

  $("#btnDemo").addEventListener("click", async () => {
    setStatus("Generating demo image...");
    const demo = synthAnimalDemoCanvas();
    const img = new Image();
    img.src = demo.toDataURL("image/png");
    await img.decode();
    await processImageElement(img);
  });

  $("#btnSave").addEventListener("click", () => {
    saveCanvasPng($("#polaroid"));
    setStatus("Saved as PNG.");
  });

  $("#btnShare").addEventListener("click", async () => {
    await shareLink();
  });

  $("#btnLike").addEventListener("click", () => {
    const st = loadLikeState();
    const next = { liked: !st.liked, count: st.count + (st.liked ? -1 : 1) };
    saveLikeState(next);
    syncLikeUI();
    burstLikeParticles($("#btnLike"), next.liked ? 14 : 10);
    setStatus(next.liked ? "Liked." : "Unliked.");
  });

  const setStyle = (style) => {
    STATE.stickerStyle = style;
    STATE.stickers = [];
    STATE._stickerInk = null;
    $("#styleCute").classList.toggle("isActive", style === "cute");
    $("#stylePixel").classList.toggle("isActive", style === "pixel");
    $("#styleCute").setAttribute("aria-selected", style === "cute" ? "true" : "false");
    $("#stylePixel").setAttribute("aria-selected", style === "pixel" ? "true" : "false");
    renderPolaroid();
  };

  $("#styleCute").addEventListener("click", () => setStyle("cute"));
  $("#stylePixel").addEventListener("click", () => setStyle("pixel"));
}

resetUI();
syncLikeUI();
attachEvents();

