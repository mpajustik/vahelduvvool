// Vahelduvvoolu simulatsioon. Kõik arvutused töötavad ilma väliste teekideta.

const els = {
  fRange: document.getElementById("fRange"),
  fNumber: document.getElementById("fNumber"),
  uRange: document.getElementById("uRange"),
  uNumber: document.getElementById("uNumber"),
  rRange: document.getElementById("rRange"),
  rNumber: document.getElementById("rNumber"),
  phiRange: document.getElementById("phiRange"),
  phiNumber: document.getElementById("phiNumber"),
  timeRange: document.getElementById("timeRange"),
  timeOutput: document.getElementById("timeOutput"),
  playPauseBtn: document.getElementById("playPauseBtn"),
  resetBtn: document.getElementById("resetBtn"),
  generatorCanvas: document.getElementById("generatorCanvas"),
  graphCanvas: document.getElementById("graphCanvas"),
  powerCanvas: document.getElementById("powerCanvas"),
  speedSelect: document.getElementById("speedSelect"),
  graphMode: document.getElementById("graphMode"),
  stepBackBtn: document.getElementById("stepBackBtn"),
  stepForwardBtn: document.getElementById("stepForwardBtn"),
  periodValue: document.getElementById("periodValue"),
  omegaValue: document.getElementById("omegaValue"),
  uMaxValue: document.getElementById("uMaxValue"),
  iRmsValue: document.getElementById("iRmsValue"),
  iMaxValue: document.getElementById("iMaxValue"),
  pAvgValue: document.getElementById("pAvgValue"),
  uInstantValue: document.getElementById("uInstantValue"),
  iInstantValue: document.getElementById("iInstantValue"),
  pInstantValue: document.getElementById("pInstantValue"),
  formulaText: document.getElementById("formulaText"),
  interpretationText: document.getElementById("interpretationText"),
  examplesContainer: document.getElementById("examplesContainer"),
  tasksContainer: document.getElementById("tasksContainer"),
  checkAllTasksBtn: document.getElementById("checkAllTasksBtn"),
  resetTasksBtn: document.getElementById("resetTasksBtn"),
  quizForm: document.getElementById("quizForm"),
  checkQuizBtn: document.getElementById("checkQuizBtn"),
  resetQuizBtn: document.getElementById("resetQuizBtn"),
  quizResult: document.getElementById("quizResult")
};

const defaultState = {
  f: 50,
  U: 230,
  R: 100,
  phiDeg: 0,
  t: 0.005,
  speedFactor: 0.06,
  graphMode: "real",
  playing: false
};

let state = { ...defaultState };
let lastFrameTime = null;

function formatNumber(value, digits = 2) {
  if (!Number.isFinite(value)) return "–";
  return value.toLocaleString("et-EE", {
    maximumFractionDigits: digits,
    minimumFractionDigits: Math.min(digits, 2)
  });
}

function formatUnit(value, unit, digits = 2) {
  return `${formatNumber(value, digits)} ${unit}`;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

function calculate(s = state) {
  const omega = 2 * Math.PI * s.f;
  const T = 1 / s.f;
  const Um = Math.sqrt(2) * s.U;
  const I = s.U / s.R;
  const Im = Math.sqrt(2) * I;
  const phi = degToRad(s.phiDeg);
  const angle = omega * s.t;
  const u = Um * Math.sin(angle);
  const i = Im * Math.sin(angle - phi);
  const p = u * i;
  const cosPhi = Math.cos(phi);
  const P = s.U * I * cosPhi;
  const apparentPower = s.U * I;

  return { omega, T, Um, I, Im, phi, angle, u, i, p, P, cosPhi, apparentPower };
}

function setupPair(rangeEl, numberEl, key, parser = Number) {
  function apply(value) {
    const min = Number(rangeEl.min);
    const max = Number(rangeEl.max);
    const parsed = clamp(parser(value), min, max);
    state[key] = parsed;
    rangeEl.value = parsed;
    numberEl.value = parsed;
    if (key === "f") updateTimeSliderScale();
    updateUI();
  }

  rangeEl.addEventListener("input", () => apply(rangeEl.value));
  numberEl.addEventListener("input", () => apply(numberEl.value));
}

function updateTimeSliderScale() {
  const T = 1 / state.f;
  const max = 2 * T;
  els.timeRange.max = String(max);
  els.timeRange.step = String(max / 500);
  state.t = clamp(state.t, 0, max);
  els.timeRange.value = String(state.t);
}

function updateControls() {
  els.fRange.value = state.f;
  els.fNumber.value = state.f;
  els.uRange.value = state.U;
  els.uNumber.value = state.U;
  els.rRange.value = state.R;
  els.rNumber.value = state.R;
  els.phiRange.value = state.phiDeg;
  els.phiNumber.value = state.phiDeg;
  if (els.speedSelect) els.speedSelect.value = String(state.speedFactor);
  if (els.graphMode) els.graphMode.value = state.graphMode;
  updateTimeSliderScale();
}

function updateUI() {
  const c = calculate();
  els.timeRange.value = String(state.t);
  els.timeOutput.textContent = `${formatNumber(state.t, 4)} s`;

  els.periodValue.textContent = formatUnit(c.T, "s", 4);
  els.omegaValue.textContent = formatUnit(c.omega, "rad/s", 1);
  els.uMaxValue.textContent = formatUnit(c.Um, "V", 1);
  els.iRmsValue.textContent = formatUnit(c.I, "A", 3);
  els.iMaxValue.textContent = formatUnit(c.Im, "A", 3);
  els.pAvgValue.textContent = formatUnit(c.P, "W", 1);
  els.uInstantValue.textContent = formatUnit(c.u, "V", 1);
  els.iInstantValue.textContent = formatUnit(c.i, "A", 3);
  els.pInstantValue.textContent = formatUnit(c.p, "W", 1);

  els.formulaText.innerHTML =
    `u = ${formatNumber(c.Um, 1)} sin(${formatNumber(c.omega, 1)} · t) V; ` +
    `i = ${formatNumber(c.Im, 3)} sin(${formatNumber(c.omega, 1)} · t − ${state.phiDeg}°) A`;
  els.interpretationText.textContent =
    `Efektiivpinge U = ${formatNumber(state.U, 1)} V tähendab, et puhtal takistil R = ${formatNumber(state.R, 1)} Ω ` +
    `oleks sama keskmine soojuslik toime nagu alalispingel ${formatNumber(state.U, 1)} V. ` +
    `Võimsustegur cos φ = ${formatNumber(c.cosPhi, 3)}. Puhta takisti korral vali φ = 0°.`;

  drawGenerator(c);
  drawGraph(c);
  drawPowerGraph(c);
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawGenerator(c) {
  const canvas = els.generatorCanvas;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Taust
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  // Magnetid
  drawRoundedRect(ctx, 40, 95, 120, 170, 16);
  ctx.fillStyle = "#bfdbfe";
  ctx.fill();
  ctx.strokeStyle = "#2563eb";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#1e3a8a";
  ctx.font = "bold 46px Arial";
  ctx.fillText("N", 82, 190);

  drawRoundedRect(ctx, 600, 95, 120, 170, 16);
  ctx.fillStyle = "#fecaca";
  ctx.fill();
  ctx.strokeStyle = "#dc2626";
  ctx.stroke();
  ctx.fillStyle = "#991b1b";
  ctx.fillText("S", 642, 190);

  // Magnetvälja jõujooned
  ctx.strokeStyle = "#0f766e";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  for (let y = 125; y <= 240; y += 28) {
    ctx.beginPath();
    ctx.moveTo(175, y);
    ctx.lineTo(585, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(575, y - 6);
    ctx.lineTo(588, y);
    ctx.lineTo(575, y + 6);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle = "#0f766e";
  ctx.font = "bold 16px Arial";
  ctx.fillText("Magnetväli B", 326, 118);

  // Pöörlev juhtmekeerd
  const cx = 380;
  const cy = 180;
  const a = 105;
  const b = 70;
  const theta = c.angle % (2 * Math.PI);
  const projectedWidth = Math.max(10, Math.abs(Math.cos(theta)) * a);
  const sideOffset = Math.sin(theta) * 18;

  ctx.lineWidth = 6;
  ctx.strokeStyle = "#b45309";
  ctx.beginPath();
  ctx.moveTo(cx - projectedWidth, cy - b + sideOffset);
  ctx.lineTo(cx + projectedWidth, cy - b - sideOffset);
  ctx.lineTo(cx + projectedWidth, cy + b - sideOffset);
  ctx.lineTo(cx - projectedWidth, cy + b + sideOffset);
  ctx.closePath();
  ctx.stroke();

  // Telg
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 105);
  ctx.lineTo(cx, cy + 105);
  ctx.stroke();

  // Pöörlemisnool
  ctx.strokeStyle = "#7c3aed";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 120, theta - 0.7, theta + 0.6);
  ctx.stroke();
  const arrowX = cx + 120 * Math.cos(theta + 0.6);
  const arrowY = cy + 120 * Math.sin(theta + 0.6);
  ctx.fillStyle = "#7c3aed";
  ctx.beginPath();
  ctx.arc(arrowX, arrowY, 6, 0, Math.PI * 2);
  ctx.fill();

  // Harjad ja lihtne koormus
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 35, 295);
  ctx.lineTo(cx - 35, 325);
  ctx.lineTo(585, 325);
  ctx.lineTo(585, 278);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + 35, 295);
  ctx.lineTo(cx + 35, 340);
  ctx.lineTo(625, 340);
  ctx.lineTo(625, 278);
  ctx.stroke();

  ctx.fillStyle = "#facc15";
  const brightness = clamp(Math.abs(c.p) / Math.max(1, Math.abs(c.P) * 2), 0.15, 1);
  ctx.globalAlpha = brightness;
  ctx.beginPath();
  ctx.arc(605, 255, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "#b45309";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#334155";
  ctx.font = "bold 14px Arial";
  ctx.fillText("takisti / lamp", 558, 285);

  // Väärtuste ribad
  const flux = Math.cos(theta);
  const emf = Math.sin(theta);
  drawBar(ctx, 35, 315, 170, 16, flux, "Φ ∝ cos(α)");
  drawBar(ctx, 230, 315, 170, 16, emf, "ε ∝ sin(ωt)");

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 16px Arial";
  ctx.fillText(`α = ${formatNumber((theta * 180) / Math.PI % 360, 0)}°`, 332, 50);
  ctx.fillText(`f = ${formatNumber(state.f, 0)} Hz`, 430, 50);
}

function drawBar(ctx, x, y, w, h, value, label) {
  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#cbd5e1";
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = value >= 0 ? "#2563eb" : "#ef4444";
  const center = x + w / 2;
  ctx.fillRect(center, y, (w / 2) * value, h);
  ctx.fillStyle = "#334155";
  ctx.font = "bold 13px Arial";
  ctx.fillText(label, x, y - 7);
}

function drawGraph(c) {
  const canvas = els.graphCanvas;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  const left = 86;
  const right = 28;
  const top = 38;
  const bottom = 70;
  const graphW = w - left - right;
  const graphH = h - top - bottom;
  const midY = top + graphH / 2;
  const T = c.T;
  const window = 2 * T;
  const startT = state.t - window * 0.55;
  const realMode = state.graphMode === "real";

  const uScale = realMode ? c.Um : 1;
  const iScale = realMode ? c.Im : 1;
  const scale = realMode ? Math.max(Math.abs(c.Um), Math.abs(c.Im) || 1) : 1;
  const amp = graphH * 0.40;

  function yFromValue(value, maxAbs) {
    return midY - (value / maxAbs) * amp;
  }

  // Võrk
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const x = left + (graphW * i) / 10;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + graphH);
    ctx.stroke();
  }
  for (let j = 0; j <= 8; j++) {
    const y = top + (graphH * j) / 8;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + graphW, y);
    ctx.stroke();
  }

  // Nulljoon ja teljed
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, midY);
  ctx.lineTo(left + graphW, midY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left, top + graphH);
  ctx.stroke();

  // Abijooned efektiivväärtustele ja maksimaalväärtustele
  function helperLine(value, label, color, dash) {
    const y = realMode ? yFromValue(value, scale) : yFromValue(value, 1);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + graphW, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.font = "12px Arial";
    ctx.fillText(label, 8, y + 4);
  }

  if (realMode) {
    helperLine(c.Um, "+Um", "#2563eb", [8, 6]);
    helperLine(-c.Um, "−Um", "#2563eb", [8, 6]);
    helperLine(state.U, "+U", "#1d4ed8", [3, 6]);
    helperLine(-state.U, "−U", "#1d4ed8", [3, 6]);
  } else {
    helperLine(1, "+1", "#2563eb", [8, 6]);
    helperLine(-1, "−1", "#2563eb", [8, 6]);
    helperLine(1 / Math.sqrt(2), "+1/√2", "#1d4ed8", [3, 6]);
    helperLine(-1 / Math.sqrt(2), "−1/√2", "#1d4ed8", [3, 6]);
  }

  function plotWave(color, phase, kind, dash = []) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.setLineDash(dash);
    ctx.beginPath();
    for (let px = 0; px <= graphW; px++) {
      const t = startT + (px / graphW) * window;
      const raw = Math.sin(c.omega * t - phase);
      let value = raw;
      let maxAbs = 1;
      if (realMode && kind === "u") {
        value = c.Um * raw;
        maxAbs = scale;
      }
      if (realMode && kind === "i") {
        value = c.Im * raw;
        maxAbs = scale;
      }
      const y = yFromValue(value, maxAbs);
      const x = left + px;
      if (px === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  plotWave("#2563eb", 0, "u");
  plotWave("#e11d48", c.phi, "i", [9, 7]);

  // Hetkejoon
  const currentX = left + ((state.t - startT) / window) * graphW;
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(currentX, top);
  ctx.lineTo(currentX, top + graphH);
  ctx.stroke();

  const uVal = realMode ? c.u : c.u / c.Um;
  const iVal = realMode ? c.i : c.i / c.Im;
  const uY = yFromValue(uVal, realMode ? scale : 1);
  const iY = yFromValue(iVal, realMode ? scale : 1);
  drawPoint(ctx, currentX, uY, "#2563eb");
  drawPoint(ctx, currentX, iY, "#e11d48");

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 16px Arial";
  ctx.fillText(realMode ? "Tegelikud väärtused: pinge V ja voolutugevus A" : "Normaliseeritud väärtus: u/Um ja i/Im", left, 24);
  ctx.fillText("t (s)", w - 58, h - 20);

  ctx.font = "bold 15px Arial";
  ctx.fillStyle = "#2563eb";
  ctx.fillText(`pinge u(t), U = ${formatNumber(state.U, 1)} V, Um = ${formatNumber(c.Um, 1)} V`, left + 15, h - 42);
  ctx.fillStyle = "#e11d48";
  ctx.fillText(`vool i(t), I = ${formatNumber(c.I, 3)} A, Im = ${formatNumber(c.Im, 3)} A`, left + 15, h - 20);
  ctx.fillStyle = "#111827";
  ctx.fillText(`hetk t = ${formatNumber(state.t, 4)} s`, Math.min(currentX + 8, w - 180), top + 20);

  // Ajamärgid
  ctx.fillStyle = "#475569";
  ctx.font = "13px Arial";
  for (let i = 0; i <= 4; i++) {
    const x = left + (graphW * i) / 4;
    const tLabel = startT + (window * i) / 4;
    ctx.fillText(formatNumber(tLabel, 3), x - 12, h - 52);
  }

  if (realMode) {
    ctx.fillStyle = "#475569";
    ctx.font = "13px Arial";
    ctx.fillText(`${formatNumber(scale, 1)}`, 30, midY - amp + 5);
    ctx.fillText("0", 58, midY + 5);
    ctx.fillText(`${formatNumber(-scale, 1)}`, 24, midY + amp + 5);
  }
}

function drawPowerGraph(c) {
  const canvas = els.powerCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  const left = 86;
  const right = 28;
  const top = 34;
  const bottom = 52;
  const graphW = w - left - right;
  const graphH = h - top - bottom;
  const baseY = top + graphH;
  const T = c.T;
  const window = 2 * T;
  const startT = state.t - window * 0.55;
  const maxP = Math.max(1, 2 * state.U * c.I);

  // Võrk ja teljed
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const x = left + (graphW * i) / 10;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, baseY);
    ctx.stroke();
  }
  for (let j = 0; j <= 4; j++) {
    const y = top + (graphH * j) / 4;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + graphW, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, baseY);
  ctx.lineTo(left + graphW, baseY);
  ctx.moveTo(left, top);
  ctx.lineTo(left, baseY);
  ctx.stroke();

  // Keskmise võimsuse abijoon
  const pAvgY = baseY - (c.P / maxP) * graphH;
  ctx.strokeStyle = "#0f766e";
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(left, pAvgY);
  ctx.lineTo(left + graphW, pAvgY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#0f766e";
  ctx.font = "13px Arial";
  ctx.fillText(`keskmine P = ${formatNumber(c.P, 1)} W`, left + 10, pAvgY - 6);

  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let px = 0; px <= graphW; px++) {
    const t = startT + (px / graphW) * window;
    const u = c.Um * Math.sin(c.omega * t);
    const i = c.Im * Math.sin(c.omega * t - c.phi);
    const pNow = Math.max(0, u * i);
    const y = baseY - (pNow / maxP) * graphH;
    const x = left + px;
    if (px === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const currentX = left + ((state.t - startT) / window) * graphW;
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(currentX, top);
  ctx.lineTo(currentX, baseY);
  ctx.stroke();

  const yNow = baseY - (Math.max(0, c.p) / maxP) * graphH;
  drawPoint(ctx, currentX, yNow, "#f59e0b");

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 16px Arial";
  ctx.fillText("Hetkvõimsus p(t) takistil", left, 24);
  ctx.font = "13px Arial";
  ctx.fillStyle = "#475569";
  ctx.fillText(`${formatNumber(maxP, 0)} W`, 20, top + 6);
  ctx.fillText("0 W", 42, baseY + 4);
}

function drawPoint(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.stroke();
}

const examples = [
  {
    tag: "Pistikupesa",
    title: "Kodune 230 V vahelduvpinge",
    values: "U = 230 V, f = 50 Hz, Uₘ = √2 · 230 V ≈ 325 V.",
    explanation: "Voltmeeter näitab efektiivväärtust. Juhtmete ja seadmete isolatsioon peab taluma ka hetkväärtuse tippe."
  },
  {
    tag: "Veekeetja",
    title: "Miks veekeetja kiiresti soojeneb?",
    values: "P = 2000 W, U = 230 V, I = P / U ≈ 8,70 A, R = U² / P ≈ 26,45 Ω.",
    explanation: "Kuigi voolu keskmine väärtus üle perioodi on 0 A, sõltub soojuslik toime voolutugevuse ruudust ja keskmine võimsus ei ole null."
  },
  {
    tag: "LED-lamp",
    title: "10 W LED-lamp võrgus",
    values: "P = 10 W, U = 230 V, I = P / U ≈ 0,043 A.",
    explanation: "Efektiivväärtuste abil saab ligikaudu hinnata, kui suur vool seadmest läbi läheb."
  },
  {
    tag: "Generaator",
    title: "Kiirem pöörlemine annab tihedamad võnked",
    values: "Kui f kasvab 25 Hz → 50 Hz, siis T väheneb 0,040 s → 0,020 s.",
    explanation: "Graafikul on sama aja jooksul kaks korda rohkem perioode. Ideaalgeneraatoris kasvab ka indutseeritud elektromotoorjõu maksimum pöörlemiskiirusega."
  },
  {
    tag: "Ohutus",
    title: "Miks ei tohi elektriseadmeid niiskete kätega puutuda?",
    values: "Kui takistus väheneb, siis I = U / R suureneb. Näiteks R = 10 000 Ω korral I ≈ 0,023 A.",
    explanation: "Niiskus vähendab takistust ja võib suurendada kehast läbivat voolu ohtliku väärtuseni. Elektriohutus on alati tähtis."
  },
  {
    tag: "Graafik",
    title: "Pinge ja vool puhtal takistil",
    values: "φ = 0°, u(t) ja i(t) saavutavad maksimumi samal ajal.",
    explanation: "Kui koormus on puhas takisti, on pinge ja voolutugevuse graafikud samas faasis ning P = U · I."
  }
];

const tasks = [
  {
    question: "Selgita ühe lausega, mis on vahelduvvool.",
    type: "text",
    keywordGroups: [["suund", "suunda"], ["tugevus", "voolutugevus"], ["periood", "muutub", "muutuv"]],
    solution: "Vahelduvvool on elektrivool, mille suund ja tugevus muutuvad ajas perioodiliselt."
  },
  {
    question: "Mis on sageduse f ühik?",
    type: "select",
    options: ["V", "A", "Hz", "Ω"],
    answer: "Hz",
    solution: "Sageduse ühik on herts, tähis Hz."
  },
  {
    question: "Võrgus on f = 50 Hz. Leia periood T sekundites.",
    type: "number",
    answer: 0.02,
    tolerance: 0.001,
    unit: "s",
    solution: "T = 1 / f = 1 / 50 Hz = 0,020 s."
  },
  {
    question: "Efektiivpinge on U = 230 V. Leia pinge maksimaalväärtus Uₘ voltides.",
    type: "number",
    answer: 325.27,
    tolerance: 1.0,
    unit: "V",
    solution: "Uₘ = √2 · U = 1,414 · 230 V ≈ 325 V."
  },
  {
    question: "Voolutugevuse maksimaalväärtus on Iₘ = 10 A. Leia efektiivväärtus I amprites.",
    type: "number",
    answer: 7.07,
    tolerance: 0.08,
    unit: "A",
    solution: "I = Iₘ / √2 = 10 A / 1,414 ≈ 7,07 A."
  },
  {
    question: "Puhas takisti R = 46 Ω on ühendatud pingele U = 230 V. Leia efektiivvool I.",
    type: "number",
    answer: 5.0,
    tolerance: 0.08,
    unit: "A",
    solution: "I = U / R = 230 V / 46 Ω = 5,0 A."
  },
  {
    question: "Eelmise ülesande takistil R = 46 Ω ja U = 230 V. Leia keskmine võimsus P.",
    type: "number",
    answer: 1150,
    tolerance: 20,
    unit: "W",
    solution: "P = U · I = 230 V · 5,0 A = 1150 W."
  },
  {
    question: "Kui sagedus suureneb kaks korda ja muud suurused ei muutu, mis juhtub perioodiga?",
    type: "select",
    options: ["Periood suureneb kaks korda", "Periood väheneb kaks korda", "Periood ei muutu", "Periood muutub nulliks"],
    answer: "Periood väheneb kaks korda",
    solution: "T = 1 / f, seega sageduse kahekordistamisel periood poolitub."
  },
  {
    question: "Puhta takisti korral on faasinihe φ = 0°. Mida see graafikul tähendab?",
    type: "select",
    options: [
      "Pinge ja voolutugevus on samas faasis",
      "Voolutugevus on alati null",
      "Pinge on alati negatiivne",
      "Graafikul puudub periood"
    ],
    answer: "Pinge ja voolutugevus on samas faasis",
    solution: "Puhtal takistil saavutavad pinge ja voolutugevus maksimumid ning nullkohad samal ajal."
  },
  {
    question: "Miks on generaatoris elektromotoorjõud suurim siis, kui magnetvoog muutub kõige kiiremini?",
    type: "text",
    keywordGroups: [["magnetvoog", "voog"], ["muutub", "muutumise"], ["kiire", "kiiremini", "kiirus"]],
    solution: "Induktsiooni elektromotoorjõud sõltub magnetvoo muutumise kiirusest; mida kiiremini magnetvoog muutub, seda suurem on indutseeritud pinge."
  }
];

const quiz = [
  {
    question: "Milline kirjeldus sobib vahelduvvoolule?",
    type: "select",
    options: [
      "Vool, mille suund ja tugevus ajas perioodiliselt muutuvad",
      "Vool, mille suund on alati sama ja tugevus ei muutu",
      "Ainult patareist saadav vool",
      "Vool, mis ei tekita soojuslikku toimet"
    ],
    answer: "Vool, mille suund ja tugevus ajas perioodiliselt muutuvad",
    solution: "Vahelduvvoolu suund ja tugevus muutuvad perioodiliselt."
  },
  {
    question: "Arvuta ringsagedus ω, kui f = 50 Hz. Vastus anna ühikus rad/s.",
    type: "number",
    answer: 314.16,
    tolerance: 2,
    unit: "rad/s",
    solution: "ω = 2πf = 2π · 50 Hz ≈ 314 rad/s."
  },
  {
    question: "Mida näitab vahelduvvoolu voltmeeter tavaliselt?",
    type: "select",
    options: ["Maksimaalväärtust", "Efektiivväärtust", "Ainult negatiivset väärtust", "Perioodi"],
    answer: "Efektiivväärtust",
    solution: "Vahelduvvoolu voltmeeter näitab tavaliselt pinge efektiivväärtust."
  },
  {
    question: "Kui Iₘ = 2,8 A, siis kui suur on I?",
    type: "number",
    answer: 1.98,
    tolerance: 0.06,
    unit: "A",
    solution: "I = Iₘ / √2 = 2,8 A / 1,414 ≈ 1,98 A."
  },
  {
    question: "Selgita, mida tähendab voolutugevuse efektiivväärtus.",
    type: "text",
    keywordGroups: [["alalisvool", "alalis"], ["sama", "võrdne"], ["soojus", "võimsus"]],
    solution: "Efektiivväärtus on selline alalisvoolu tugevus, mis tekitab samas takistis sama keskmise soojusliku võimsuse."
  },
  {
    question: "Hetkel on u = 12 V ja i = 0,50 A. Leia hetkvõimsus p.",
    type: "number",
    answer: 6,
    tolerance: 0.1,
    unit: "W",
    solution: "p = u · i = 12 V · 0,50 A = 6 W."
  },
  {
    question: "Milline faasinihe on puhta takisti korral?",
    type: "select",
    options: ["0°", "90°", "−90°", "180°"],
    answer: "0°",
    solution: "Puhta takisti korral on pinge ja voolutugevus samas faasis, seega φ = 0°."
  },
  {
    question: "Seade tarbib P = 1000 W pingel U = 230 V. Leia ligikaudne takistus R, eeldades puhast takistit.",
    type: "number",
    answer: 52.9,
    tolerance: 1.5,
    unit: "Ω",
    solution: "P = U² / R, seega R = U² / P = 230² / 1000 ≈ 52,9 Ω."
  },
  {
    question: "Nimeta üks selle simulatsiooni mudeli piirang.",
    type: "text",
    keywordGroups: [["ideaal", "lihtsustatud", "puhas", "trafo", "kondensaator", "pool", "häiring"]],
    solution: "Näiteks: mudel eeldab ideaalset sinusoidaalset generaatorit ja puhast takistit ega käsitle trafot ega keerukaid koormusi."
  },
  {
    question: "Millisel nähtusel põhineb vahelduvvoolugeneraatori töö?",
    type: "select",
    options: ["Elektromagnetilisel induktsioonil", "Ainult hõõrdumisel", "Ainult gravitatsioonil", "Soojuspaisumisel"],
    answer: "Elektromagnetilisel induktsioonil",
    solution: "Muutuv magnetvoog indutseerib juhtmekeerus elektromotoorjõu."
  }
];

function renderExamples() {
  els.examplesContainer.innerHTML = examples.map((example) => `
    <article class="example">
      <span class="badge">${example.tag}</span>
      <h3>${example.title}</h3>
      <p><strong>Mudeli väärtused:</strong> ${example.values}</p>
      <p>${example.explanation}</p>
    </article>
  `).join("");
}

function renderTasks() {
  els.tasksContainer.innerHTML = tasks.map((task, index) => {
    const input = renderAnswerInput(task, `task-${index}`);
    return `
      <article class="task-card" id="task-card-${index}">
        <h3>Ülesanne ${index + 1}</h3>
        <p>${task.question}</p>
        ${input}
        <div class="button-row">
          <button type="button" onclick="checkTaskAnswer(${index})">Kontrolli</button>
        </div>
        <div id="task-feedback-${index}" class="feedback" hidden></div>
      </article>
    `;
  }).join("");
}

function renderQuiz() {
  els.quizForm.innerHTML = quiz.map((item, index) => {
    const input = renderAnswerInput(item, `quiz-${index}`);
    return `
      <article class="quiz-card" id="quiz-card-${index}">
        <h3>Küsimus ${index + 1}</h3>
        <p>${item.question}</p>
        ${input}
        <div id="quiz-feedback-${index}" class="feedback" hidden></div>
      </article>
    `;
  }).join("");
}

function renderAnswerInput(item, idBase) {
  if (item.type === "select") {
    return `
      <select id="${idBase}" aria-label="Vastus küsimusele">
        <option value="">Vali vastus...</option>
        ${item.options.map((opt) => `<option value="${escapeHtml(opt)}">${opt}</option>`).join("")}
      </select>
    `;
  }

  if (item.type === "number") {
    return `
      <div class="range-row">
        <input id="${idBase}" type="number" step="any" aria-label="Arvuline vastus" placeholder="Sisesta arv" />
        <span class="badge">${item.unit}</span>
      </div>
    `;
  }

  return `<textarea id="${idBase}" aria-label="Lühivastus" placeholder="Kirjuta vastus siia"></textarea>`;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function normalizeText(text) {
  return String(text)
    .toLowerCase()
    .replaceAll(",", ".")
    .trim();
}

function checkAnswer(item, rawValue) {
  const value = normalizeText(rawValue);

  if (item.type === "select") {
    return value === normalizeText(item.answer);
  }

  if (item.type === "number") {
    const number = parseFloat(value.replace(/[^0-9+\-.]/g, ""));
    if (!Number.isFinite(number)) return false;
    return Math.abs(number - item.answer) <= item.tolerance;
  }

  if (item.type === "text") {
    if (!value) return false;
    return item.keywordGroups.every((group) =>
      group.some((keyword) => value.includes(keyword.toLowerCase()))
    );
  }

  return false;
}

function showFeedback(element, correct, solution) {
  element.hidden = false;
  element.className = `feedback ${correct ? "correct" : "wrong"}`;
  element.textContent = correct
    ? `Õige. Selgitus: ${solution}`
    : `See ei ole päris õige. Õige vastus/lahenduskäik: ${solution}`;
}

window.checkTaskAnswer = function checkTaskAnswer(index) {
  const task = tasks[index];
  const input = document.getElementById(`task-${index}`);
  const feedback = document.getElementById(`task-feedback-${index}`);
  const correct = checkAnswer(task, input.value);
  showFeedback(feedback, correct, task.solution);
  return correct;
};

function checkAllTasks() {
  tasks.forEach((_, index) => window.checkTaskAnswer(index));
}

function resetTasks() {
  tasks.forEach((task, index) => {
    const input = document.getElementById(`task-${index}`);
    const feedback = document.getElementById(`task-feedback-${index}`);
    if (input) input.value = "";
    if (feedback) {
      feedback.hidden = true;
      feedback.textContent = "";
    }
  });
}

function checkQuiz() {
  let score = 0;

  quiz.forEach((item, index) => {
    const input = document.getElementById(`quiz-${index}`);
    const feedback = document.getElementById(`quiz-feedback-${index}`);
    const correct = checkAnswer(item, input.value);
    if (correct) score += 1;
    showFeedback(feedback, correct, item.solution);
  });

  const percent = Math.round((score / quiz.length) * 100);
  let level = "korda teooriaosa ja proovi uuesti";
  let advice = "Korda mõisteid, ühikuid ning efektiivväärtuse seoseid.";

  if (percent >= 90) {
    level = "väga hea";
    advice = "Oskad teemat väga hästi. Harjuta veel graafikute lugemist.";
  } else if (percent >= 75) {
    level = "hea";
    advice = "Tulemus on hea. Korda arvutusülesannete lahenduskäike.";
  } else if (percent >= 50) {
    level = "vajab harjutamist";
    advice = "Vaata uuesti üle Uₘ = √2U, Iₘ = √2I ja T = 1/f.";
  }

  els.quizResult.style.display = "block";
  els.quizResult.innerHTML = `
    <h3>Tulemus: ${score}/${quiz.length} punkti (${percent}%)</h3>
    <p><strong>Hinnang:</strong> ${level}</p>
    <p><strong>Soovitus:</strong> ${advice}</p>
  `;
}

function resetQuiz() {
  quiz.forEach((_, index) => {
    const input = document.getElementById(`quiz-${index}`);
    const feedback = document.getElementById(`quiz-feedback-${index}`);
    if (input) input.value = "";
    if (feedback) {
      feedback.hidden = true;
      feedback.textContent = "";
    }
  });
  els.quizResult.style.display = "none";
  els.quizResult.innerHTML = "";
}

function resetSimulation() {
  state = { ...defaultState };
  updateControls();
  updateUI();
  els.playPauseBtn.textContent = "Käivita animatsioon";
}

function animate(timestamp) {
  if (lastFrameTime === null) lastFrameTime = timestamp;
  const deltaSeconds = (timestamp - lastFrameTime) / 1000;
  lastFrameTime = timestamp;

  if (state.playing) {
    const c = calculate();
    state.t += deltaSeconds * state.speedFactor;
    const maxT = 2 * c.T;
    if (state.t > maxT) state.t = state.t % maxT;
    updateUI();
  }

  requestAnimationFrame(animate);
}

function stepAngle(degrees) {
  const c = calculate();
  const dt = (degrees / 360) * c.T;
  const maxT = 2 * c.T;
  state.t = (state.t + dt + maxT) % maxT;
  state.playing = false;
  els.playPauseBtn.textContent = "Käivita animatsioon";
  updateUI();
}

function init() {
  setupPair(els.fRange, els.fNumber, "f");
  setupPair(els.uRange, els.uNumber, "U");
  setupPair(els.rRange, els.rNumber, "R");
  setupPair(els.phiRange, els.phiNumber, "phiDeg");

  els.timeRange.addEventListener("input", () => {
    state.t = Number(els.timeRange.value);
    updateUI();
  });

  els.speedSelect.addEventListener("change", () => {
    state.speedFactor = Number(els.speedSelect.value);
    updateUI();
  });

  els.graphMode.addEventListener("change", () => {
    state.graphMode = els.graphMode.value;
    updateUI();
  });

  els.stepBackBtn.addEventListener("click", () => stepAngle(-15));
  els.stepForwardBtn.addEventListener("click", () => stepAngle(15));

  els.playPauseBtn.addEventListener("click", () => {
    state.playing = !state.playing;
    els.playPauseBtn.textContent = state.playing ? "Peata animatsioon" : "Käivita animatsioon";
  });

  els.resetBtn.addEventListener("click", resetSimulation);
  els.checkAllTasksBtn.addEventListener("click", checkAllTasks);
  els.resetTasksBtn.addEventListener("click", resetTasks);
  els.checkQuizBtn.addEventListener("click", checkQuiz);
  els.resetQuizBtn.addEventListener("click", resetQuiz);

  renderExamples();
  renderTasks();
  renderQuiz();
  updateControls();
  updateUI();
  requestAnimationFrame(animate);
}

init();
