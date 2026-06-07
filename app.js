const canvas = document.querySelector("#dartboard");
const ctx = canvas.getContext("2d");

const diameterSlider = document.querySelector("#diameterSlider");
const diameterOutput = document.querySelector("#diameterOutput");
const expectedValueEl = document.querySelector("#expectedValue");
const bestValueEl = document.querySelector("#bestValue");
const aimReadout = document.querySelector("#aimReadout");
const coordReadout = document.querySelector("#coordReadout");
const sampleReadout = document.querySelector("#sampleReadout");
const multiplierReadout = document.querySelector("#multiplierReadout");
const breakdownList = document.querySelector("#breakdownList");
const optimiseButton = document.querySelector("#optimiseButton");
const resetButton = document.querySelector("#resetButton");

const BOARD_NUMBERS = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
];

const GEOMETRY = {
  boardRadius: 225.5,
  scoringRadius: 170,
  doubleInner: 162,
  tripleOuter: 107,
  tripleInner: 99,
  outerBull: 15.9,
  innerBull: 6.35,
};

const COLORS = {
  surround: "#11120f",
  wire: "#d9d2c4",
  black: "#161713",
  cream: "#e9dcc0",
  red: "#c84c48",
  green: "#4fa66a",
  bullRed: "#b93738",
  bullGreen: "#4d9e64",
  overlay: "rgba(242, 193, 78, 0.22)",
  overlayLine: "#ffdc73",
  overlayCenter: "#f4f0e7",
  text: "#f4f0e7",
};

const state = {
  aimX: 0,
  aimY: -103,
  diameter: Number(diameterSlider.value),
  best: null,
  dragging: false,
  latestResult: null,
  scale: 1,
  centerX: 0,
  centerY: 0,
};

let resizeFrame = null;

function cssSize() {
  const rect = canvas.getBoundingClientRect();
  return {
    width: Math.max(1, rect.width),
    height: Math.max(1, rect.height),
  };
}

function resizeCanvas() {
  const { width, height } = cssSize();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  state.centerX = width / 2;
  state.centerY = height / 2;
  state.scale = (Math.min(width, height) * 0.47) / GEOMETRY.boardRadius;
  render();
}

function scheduleResize() {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(resizeCanvas);
}

function mmToPxX(x) {
  return state.centerX + x * state.scale;
}

function mmToPxY(y) {
  return state.centerY + y * state.scale;
}

function pxToMm(x, y) {
  return {
    x: (x - state.centerX) / state.scale,
    y: (y - state.centerY) / state.scale,
  };
}

function ringSegment(innerRadius, outerRadius, startAngle, endAngle, fill) {
  ctx.beginPath();
  ctx.arc(state.centerX, state.centerY, outerRadius * state.scale, startAngle, endAngle);
  ctx.arc(state.centerX, state.centerY, innerRadius * state.scale, endAngle, startAngle, true);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = COLORS.wire;
  ctx.lineWidth = Math.max(0.7, state.scale * 0.36);
  ctx.stroke();
}

function drawFullCircle(radius, fill, stroke = true) {
  ctx.beginPath();
  ctx.arc(state.centerX, state.centerY, radius * state.scale, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = COLORS.wire;
    ctx.lineWidth = Math.max(0.7, state.scale * 0.36);
    ctx.stroke();
  }
}

function drawBoard() {
  const width = canvas.width / (window.devicePixelRatio || 1);
  const height = canvas.height / (window.devicePixelRatio || 1);
  ctx.clearRect(0, 0, width, height);

  drawFullCircle(GEOMETRY.boardRadius, COLORS.surround, false);

  const wedge = (Math.PI * 2) / BOARD_NUMBERS.length;
  const top = -Math.PI / 2;

  for (let index = 0; index < BOARD_NUMBERS.length; index += 1) {
    const start = top + index * wedge - wedge / 2;
    const end = top + index * wedge + wedge / 2;
    const singleFill = index % 2 === 0 ? COLORS.black : COLORS.cream;
    const trebDoubleFill = index % 2 === 0 ? COLORS.red : COLORS.green;

    ringSegment(GEOMETRY.outerBull, GEOMETRY.tripleInner, start, end, singleFill);
    ringSegment(GEOMETRY.tripleInner, GEOMETRY.tripleOuter, start, end, trebDoubleFill);
    ringSegment(GEOMETRY.tripleOuter, GEOMETRY.doubleInner, start, end, singleFill);
    ringSegment(GEOMETRY.doubleInner, GEOMETRY.scoringRadius, start, end, trebDoubleFill);
  }

  drawFullCircle(GEOMETRY.outerBull, COLORS.bullGreen);
  drawFullCircle(GEOMETRY.innerBull, COLORS.bullRed);
  drawNumbers();
}

function drawNumbers() {
  ctx.save();
  ctx.fillStyle = COLORS.text;
  ctx.font = `${Math.max(14, GEOMETRY.boardRadius * state.scale * 0.083)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const wedge = (Math.PI * 2) / BOARD_NUMBERS.length;
  const radius = GEOMETRY.scoringRadius + 25;

  BOARD_NUMBERS.forEach((number, index) => {
    const angle = -Math.PI / 2 + index * wedge;
    const x = state.centerX + Math.cos(angle) * radius * state.scale;
    const y = state.centerY + Math.sin(angle) * radius * state.scale;
    ctx.fillText(number, x, y);
  });

  ctx.restore();
}

function drawAimCircle() {
  const radiusPx = (state.diameter / 2) * state.scale;
  const x = mmToPxX(state.aimX);
  const y = mmToPxY(state.aimY);

  ctx.beginPath();
  ctx.arc(x, y, radiusPx, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.overlay;
  ctx.fill();
  ctx.strokeStyle = COLORS.overlayLine;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, Math.max(3.5, state.scale * 2.1), 0, Math.PI * 2);
  ctx.fillStyle = COLORS.overlayCenter;
  ctx.fill();
  ctx.strokeStyle = "#161713";
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function segmentValue(x, y) {
  const radius = Math.hypot(x, y);
  if (radius > GEOMETRY.scoringRadius) {
    return { score: 0, label: "Miss", type: "miss", pointsLabel: "0 pts" };
  }

  if (radius <= GEOMETRY.innerBull) {
    return { score: 50, label: "Bull", type: "bull", pointsLabel: formatPoints(50) };
  }

  if (radius <= GEOMETRY.outerBull) {
    return { score: 25, label: "Outer bull", type: "bull", pointsLabel: formatPoints(25) };
  }

  const angleFromTopClockwise = normalizeAngle(Math.atan2(x, -y));
  const wedge = (Math.PI * 2) / BOARD_NUMBERS.length;
  const index = Math.floor((angleFromTopClockwise + wedge / 2) / wedge) % BOARD_NUMBERS.length;
  const number = BOARD_NUMBERS[index];

  if (radius >= GEOMETRY.doubleInner) {
    return {
      score: number * 2,
      label: `D${number}`,
      type: "double",
      pointsLabel: `${number} x 2 = ${formatPoints(number * 2)}`,
    };
  }

  if (radius >= GEOMETRY.tripleInner && radius <= GEOMETRY.tripleOuter) {
    return {
      score: number * 3,
      label: `T${number}`,
      type: "triple",
      pointsLabel: `${number} x 3 = ${formatPoints(number * 3)}`,
    };
  }

  return {
    score: number,
    label: `${number}`,
    type: "single",
    pointsLabel: formatPoints(number),
  };
}

function normalizeAngle(angle) {
  const full = Math.PI * 2;
  return ((angle % full) + full) % full;
}

function pointFromPolar(radius, angle) {
  return {
    x: Math.cos(angle) * radius,
    y: Math.sin(angle) * radius,
  };
}

function targetCandidates() {
  const wedge = (Math.PI * 2) / BOARD_NUMBERS.length;
  const radii = [
    (GEOMETRY.outerBull + GEOMETRY.tripleInner) / 2,
    (GEOMETRY.tripleInner + GEOMETRY.tripleOuter) / 2,
    (GEOMETRY.tripleOuter + GEOMETRY.doubleInner) / 2,
    (GEOMETRY.doubleInner + GEOMETRY.scoringRadius) / 2,
  ];
  const candidates = [{ x: 0, y: 0 }];

  for (let index = 0; index < BOARD_NUMBERS.length; index += 1) {
    const angle = -Math.PI / 2 + index * wedge;

    for (const radius of radii) {
      candidates.push(pointFromPolar(radius, angle));
    }

    candidates.push(pointFromPolar((GEOMETRY.innerBull + GEOMETRY.outerBull) / 2, angle));
  }

  return candidates;
}

function makeSamples(diameter, quality = 1) {
  const radius = diameter / 2;
  const area = Math.PI * radius * radius;
  const count = Math.max(350, Math.min(5000, Math.round(area / 2.8) * quality));
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const samples = [];

  for (let i = 0; i < count; i += 1) {
    const sampleRadius = radius * Math.sqrt((i + 0.5) / count);
    const angle = i * goldenAngle;
    samples.push({
      x: Math.cos(angle) * sampleRadius,
      y: Math.sin(angle) * sampleRadius,
    });
  }

  return samples;
}

function expectedValueAt(aimX, aimY, diameter, quality = 1) {
  const samples = makeSamples(diameter, quality);
  const scores = new Map();
  const typeCounts = {
    single: 0,
    double: 0,
    triple: 0,
    bull: 0,
    miss: 0,
  };
  let total = 0;

  for (const point of samples) {
    const hit = segmentValue(aimX + point.x, aimY + point.y);
    total += hit.score;
    typeCounts[hit.type] += 1;

    const current = scores.get(hit.label) || {
      score: hit.score,
      label: hit.label,
      type: hit.type,
      pointsLabel: hit.pointsLabel,
      count: 0,
    };
    current.count += 1;
    scores.set(hit.label, current);
  }

  const average = total / samples.length;
  const breakdown = [...scores.values()]
    .map((item) => ({
      ...item,
      pct: item.count / samples.length,
      contribution: (item.count / samples.length) * item.score,
    }))
    .sort((a, b) => b.contribution - a.contribution || b.pct - a.pct || b.score - a.score);

  const stats = Object.fromEntries(
    Object.entries(typeCounts).map(([key, count]) => [key, count / samples.length]),
  );

  return { average, breakdown, samples: samples.length, stats };
}

function aimLabel(x, y) {
  return segmentValue(x, y).label;
}

function render() {
  state.latestResult = expectedValueAt(state.aimX, state.aimY, state.diameter);
  drawBoard();
  drawAimCircle();
  updateReadouts();
}

function updateReadouts() {
  const result = state.latestResult;
  diameterOutput.value = `${state.diameter} mm`;
  expectedValueEl.textContent = result.average.toFixed(2);
  bestValueEl.textContent = state.best ? state.best.average.toFixed(2) : "-";
  aimReadout.textContent = aimLabel(state.aimX, state.aimY);
  coordReadout.textContent = `${Math.round(state.aimX)}, ${Math.round(state.aimY)} mm`;
  sampleReadout.textContent = result.samples.toLocaleString();
  multiplierReadout.textContent = `${formatPct(result.stats.triple)} / ${formatPct(result.stats.double)}`;
  renderBreakdown(result.breakdown);
}

function renderBreakdown(breakdown) {
  breakdownList.innerHTML = "";
  const topItems = breakdown.slice(0, 6);

  for (const item of topItems) {
    const li = document.createElement("li");
    const score = document.createElement("strong");
    const main = document.createElement("span");
    const bar = document.createElement("span");
    const fill = document.createElement("span");
    const meta = document.createElement("span");
    const contribution = document.createElement("span");

    score.textContent = item.label;
    main.className = "breakdown-main";
    bar.className = "bar";
    fill.style.width = `${Math.max(2, item.pct * 100)}%`;
    meta.className = "breakdown-meta";
    meta.textContent = `${formatPct(item.pct)} chance · ${item.pointsLabel}`;
    contribution.className = "contribution";
    contribution.textContent = `+${item.contribution.toFixed(1)}`;

    bar.append(fill);
    main.append(bar, meta);
    li.append(score, main, contribution);
    breakdownList.append(li);
  }
}

function formatPct(value) {
  return `${Math.round(value * 100)}%`;
}

function formatPoints(value) {
  return `${value} ${value === 1 ? "pt" : "pts"}`;
}

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  const point = event.touches ? event.touches[0] : event;
  return pxToMm(point.clientX - rect.left, point.clientY - rect.top);
}

function moveAim(event) {
  const point = pointerPosition(event);
  const maxAimRadius = GEOMETRY.boardRadius + state.diameter / 2;
  const distance = Math.hypot(point.x, point.y);

  if (distance > maxAimRadius) {
    const ratio = maxAimRadius / distance;
    state.aimX = point.x * ratio;
    state.aimY = point.y * ratio;
  } else {
    state.aimX = point.x;
    state.aimY = point.y;
  }

  state.best = null;
  render();
}

function optimiseAim() {
  optimiseButton.disabled = true;
  optimiseButton.textContent = "Optimising";

  requestAnimationFrame(() => {
    const best = findBestAim(state.diameter);
    state.aimX = best.x;
    state.aimY = best.y;
    state.best = best;
    optimiseButton.disabled = false;
    optimiseButton.textContent = "Optimise";
    render();
  });
}

function findBestAim(diameter) {
  const searchRadius = GEOMETRY.scoringRadius;
  let best = scanCandidates(diameter, targetCandidates(), null);
  best = scanGrid(diameter, searchRadius, 10, best, true);

  best = scanGrid(diameter, 18, 2, best);
  best = scanGrid(diameter, 4, 0.5, best);

  return {
    x: best.x,
    y: best.y,
    average: expectedValueAt(best.x, best.y, diameter, 2).average,
  };
}

function scanCandidates(diameter, candidates, existingBest) {
  let best = existingBest;

  for (const candidate of candidates) {
    const average = expectedValueAt(candidate.x, candidate.y, diameter, 0.55).average;
    if (!best || average > best.average) {
      best = { x: candidate.x, y: candidate.y, average };
    }
  }

  return best;
}

function scanGrid(diameter, radiusOrWindow, step, existingBest, global = false) {
  let best = existingBest;
  const centered = Boolean(existingBest) && !global;
  const minX = centered ? existingBest.x - radiusOrWindow : -radiusOrWindow;
  const maxX = centered ? existingBest.x + radiusOrWindow : radiusOrWindow;
  const minY = centered ? existingBest.y - radiusOrWindow : -radiusOrWindow;
  const maxY = centered ? existingBest.y + radiusOrWindow : radiusOrWindow;

  for (let y = minY; y <= maxY; y += step) {
    for (let x = minX; x <= maxX; x += step) {
      if (!centered && Math.hypot(x, y) > radiusOrWindow) {
        continue;
      }

      const average = expectedValueAt(x, y, diameter, 0.32).average;
      if (!best || average > best.average) {
        best = { x, y, average };
      }
    }
  }

  return best;
}

diameterSlider.addEventListener("input", () => {
  state.diameter = Number(diameterSlider.value);
  state.best = null;
  render();
});

optimiseButton.addEventListener("click", optimiseAim);

resetButton.addEventListener("click", () => {
  state.aimX = 0;
  state.aimY = -103;
  state.diameter = 60;
  state.best = null;
  diameterSlider.value = String(state.diameter);
  render();
});

canvas.addEventListener("pointerdown", (event) => {
  state.dragging = true;
  canvas.setPointerCapture(event.pointerId);
  moveAim(event);
});

canvas.addEventListener("pointermove", (event) => {
  if (state.dragging) {
    moveAim(event);
  }
});

canvas.addEventListener("pointerup", (event) => {
  state.dragging = false;
  canvas.releasePointerCapture(event.pointerId);
});

canvas.addEventListener("pointercancel", () => {
  state.dragging = false;
});

window.addEventListener("resize", scheduleResize);

window.dartApp = {
  expectedValueAt,
  segmentValue,
};

resizeCanvas();
