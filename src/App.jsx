import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, ScatterChart, Scatter, ZAxis, Cell,
} from "recharts";
import {
  Activity, TrendingUp, TrendingDown, AlertTriangle, CheckCircle2, Clock,
  ListChecks, ChevronLeft, ChevronRight, Landmark, MapPin, Zap,
  Radar as RadarIcon, Route, HeartPulse, Building2, Waves, TrainFront,
  Star, ArrowLeft, SlidersHorizontal, Award, Camera, UploadCloud, ShieldAlert,
  HardHat, LogOut, Wallet, FileText, XCircle, X,
} from "lucide-react";

/* =================================================================
   SYNTHETIC DATA — demo only. No real project, contractor or
   department data is used anywhere in this file.
================================================================= */

const SECTOR_ICON = { Roads: Route, Health: HeartPulse, Housing: Building2, Irrigation: Waves, Transit: TrainFront };

const CATEGORY_OPTIONS = [
  { key: "Roads", desc: "Highways, bypasses, bridges" },
  { key: "Health", desc: "Hospitals, PHCs, medical infrastructure" },
  { key: "Housing", desc: "Urban & rural housing schemes" },
  { key: "Irrigation", desc: "Canals, embankments, lift schemes" },
  { key: "Transit", desc: "Metro, rail, bus corridors" },
];

const CONTRACTORS = {
  c1: { name: "Shreeniwas Infra Ltd.", projectsCompleted: 34, onTimePct: 72, avgCostOverrunPct: 9, qualityScore: 4.1, safetyIncidents: 2, rating: 4.0 },
  c2: { name: "Konark Buildcon Pvt. Ltd.", projectsCompleted: 19, onTimePct: 51, avgCostOverrunPct: 22, qualityScore: 3.2, safetyIncidents: 5, rating: 2.6 },
  c3: { name: "Vindhya Roadways & Engg.", projectsCompleted: 41, onTimePct: 84, avgCostOverrunPct: 6, qualityScore: 4.5, safetyIncidents: 1, rating: 4.5 },
  c4: { name: "Amaravati Structures Co.", projectsCompleted: 12, onTimePct: 60, avgCostOverrunPct: 17, qualityScore: 3.6, safetyIncidents: 3, rating: 3.2 },
  c5: { name: "Trident Hydro Projects", projectsCompleted: 27, onTimePct: 68, avgCostOverrunPct: 13, qualityScore: 3.9, safetyIncidents: 2, rating: 3.7 },
};

const PROJECTS_RAW = [
  { id: "p1", name: "NH Bypass Elevated Corridor", state: "Maharashtra", sector: "Roads", district: "North Ridge", contractorId: "c2", budgetCr: 284, plannedDuration: 18, monthsElapsed: 11, finalActualPct: 46, finalSpentPct: 61, riskFactors: { weather: 0.6, landAcquisition: true, litigation: false, geoRisk: 0.4 } },
  { id: "p2", name: "District General Hospital Upgrade", state: "Karnataka", sector: "Health", district: "Coastal Belt", contractorId: "c3", budgetCr: 96, plannedDuration: 14, monthsElapsed: 9, finalActualPct: 63, finalSpentPct: 58, riskFactors: { weather: 0.2, landAcquisition: false, litigation: false, geoRisk: 0.1 } },
  { id: "p3", name: "Riverfront Housing Cluster — Phase II", state: "Gujarat", sector: "Housing", district: "River Delta", contractorId: "c1", budgetCr: 158, plannedDuration: 20, monthsElapsed: 13, finalActualPct: 55, finalSpentPct: 64, riskFactors: { weather: 0.3, landAcquisition: false, litigation: true, geoRisk: 0.2 } },
  { id: "p4", name: "Hill Country Lift Irrigation Scheme", state: "Rajasthan", sector: "Irrigation", district: "Hill Country", contractorId: "c5", budgetCr: 212, plannedDuration: 24, monthsElapsed: 16, finalActualPct: 58, finalSpentPct: 55, riskFactors: { weather: 0.7, landAcquisition: true, litigation: false, geoRisk: 0.5 } },
  { id: "p5", name: "Metro Feeder Corridor — Pkg 3", state: "Maharashtra", sector: "Transit", district: "Central Plains", contractorId: "c4", budgetCr: 340, plannedDuration: 30, monthsElapsed: 10, finalActualPct: 29, finalSpentPct: 38, riskFactors: { weather: 0.2, landAcquisition: true, litigation: true, geoRisk: 0.3 } },
  { id: "p6", name: "Coastal Flood Protection Embankment", state: "Karnataka", sector: "Irrigation", district: "Coastal Belt", contractorId: "c3", budgetCr: 74, plannedDuration: 10, monthsElapsed: 8, finalActualPct: 81, finalSpentPct: 76, riskFactors: { weather: 0.5, landAcquisition: false, litigation: false, geoRisk: 0.2 } },
];

// All Indian states and union territories the platform can be scoped
// to. Whichever ones have projects in PROJECTS_RAW are "active"; every
// other one is still listed (a real national rollout wouldn't hide
// states that haven't onboarded projects yet) but marked accordingly.
const ALL_INDIA_STATES_UTS = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim",
  "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
  // Union territories
  "Andaman and Nicobar Islands", "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi (NCT)",
  "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

// Builds the state-select screen's option list from the full India list,
// filling in project counts/budgets for states with data straight from
// PROJECTS_RAW so it can never drift out of sync with which state has what.
function buildStateOptions(projectsRaw) {
  const byState = {};
  projectsRaw.forEach((p) => {
    if (!byState[p.state]) byState[p.state] = [];
    byState[p.state].push(p);
  });
  return [...ALL_INDIA_STATES_UTS].sort().map((state) => {
    const list = byState[state];
    if (list && list.length) {
      const budget = list.reduce((s, p) => s + p.budgetCr, 0);
      return { key: state, count: list.length, desc: `${list.length} active project${list.length === 1 ? "" : "s"} · ₹${budget} cr combined budget` };
    }
    return { key: state, count: 0, desc: "Onboarded — no active projects yet" };
  });
}

const STATE_OPTIONS = buildStateOptions(PROJECTS_RAW);

/* =================================================================
   COST & EXPENDITURE — demo/synthetic data only.
   Real financial data would come from a contractor's submitted bills
   and an authority's verification workflow, not this seed data.
================================================================= */

const EXPENSE_CATEGORIES = ["Material", "Labour", "Equipment", "Other"];

// A few seeded expenditure records for the flagship demo project
// ("NH Bypass Elevated Corridor" / p1) so the verification workflow,
// history table and EVM linkage have something realistic to show on
// first load. Everything else starts with an empty expenditure list —
// contractors add their own via the "+ Add Expenditure" flow.
const DEMO_EXPENSES = {
  p1: [
    { id: "e1", category: "Material", description: "Structural steel & reinforcement bar", amount: 42000000, date: "2025-11-04", vendor: "Bhoomi Steel Traders", document: "invoice_material_102.pdf", status: "Verified" },
    { id: "e2", category: "Material", description: "Ready-mix concrete supply", amount: 31000000, date: "2025-12-10", vendor: "Konkan RMC Suppliers", document: "invoice_material_118.pdf", status: "Verified" },
    { id: "e3", category: "Material", description: "Bitumen & road surfacing material", amount: 17000000, date: "2026-01-18", vendor: "Deccan Bitumen Co.", document: "invoice_material_131.pdf", status: "Verified" },
    { id: "e4", category: "Labour", description: "Skilled & unskilled site labour — Nov/Dec cycle", amount: 24000000, date: "2025-12-28", vendor: "Site labour contractor pool", document: "labour_muster_dec.pdf", status: "Verified" },
    { id: "e5", category: "Labour", description: "Skilled & unskilled site labour — Jan cycle", amount: 21000000, date: "2026-01-30", vendor: "Site labour contractor pool", document: "labour_muster_jan.pdf", status: "Verified" },
    { id: "e6", category: "Equipment", description: "Excavator & piling rig usage", amount: 14000000, date: "2025-12-15", vendor: "Vindhya Heavy Equipment Rentals", document: "equipment_hire_dec.pdf", status: "Verified" },
    { id: "e7", category: "Equipment", description: "Concrete batching plant usage", amount: 8000000, date: "2026-01-22", vendor: "Vindhya Heavy Equipment Rentals", document: "equipment_hire_jan.jpg", status: "Verified" },
    { id: "e8", category: "Other", description: "Site safety, signage & traffic diversion", amount: 7000000, date: "2026-01-05", vendor: "Highway Safety Services", document: "other_expense_005.pdf", status: "Verified" },
    { id: "e9", category: "Other", description: "Survey & geotechnical consultancy", amount: 6000000, date: "2026-02-02", vendor: "Terra Survey Associates", document: "other_expense_011.pdf", status: "Verified" },
    { id: "e10", category: "Material", description: "Precast girder segments — Feb batch", amount: 8000000, date: "2026-02-14", vendor: "Bhoomi Steel Traders", document: "invoice_material_147.pdf", status: "Pending Verification" },
    { id: "e11", category: "Labour", description: "Skilled & unskilled site labour — Feb cycle", amount: 4000000, date: "2026-02-27", vendor: "Site labour contractor pool", document: "labour_muster_feb.pdf", status: "Pending Verification" },
  ],
};

function makeExpenseId() {
  return `e${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
}

// Sums a project's expenditure list into category + status totals.
// This is the single place that turns raw contractor submissions into
// the numbers used everywhere else (dashboard card, financial summary,
// and — once verified — the EVM Actual Cost below).
function expenseTotals(list) {
  const base = { Material: 0, Labour: 0, Equipment: 0, Other: 0 };
  let verifiedTotal = 0, pendingTotal = 0, needsReviewTotal = 0, submittedTotal = 0;
  (list || []).forEach((e) => {
    const amt = Number(e.amount) || 0;
    if (base[e.category] != null) base[e.category] += amt;
    submittedTotal += amt;
    if (e.status === "Verified") verifiedTotal += amt;
    else if (e.status === "Needs Review") needsReviewTotal += amt;
    else pendingTotal += amt;
  });
  return {
    byCategory: base,
    submittedTotal,
    verifiedTotal,
    pendingTotal,
    needsReviewTotal,
    // "not yet resolved" = still pending or flagged for review — neither
    // counts toward verified Actual Cost yet.
    unverifiedTotal: pendingTotal + needsReviewTotal,
  };
}

// Full Indian digit-grouping currency format, e.g. 3100000 -> ₹31,00,000.
// Used for individual expenditure line items; project-wide aggregates
// elsewhere in the app use the existing "₹NNN cr" shorthand instead.
function formatINR(amount) {
  return `₹${Math.round(amount || 0).toLocaleString("en-IN")}`;
}

const HERO_SLIDES = [
  { eyebrow: "Cost & Time Overrun Prediction", title: "EVM-based forecasting — where budget and schedule are actually heading", sub: "Cost & Schedule Performance Indices projected to completion, not just a status snapshot." },
  { eyebrow: "Risk Ranking & Early Warning", title: "Every project scored and ranked, before it becomes a crisis", sub: "Composite risk scoring across schedule, cost, land, litigation and weather exposure." },
  { eyebrow: "What-If Simulation", title: "Test an intervention before you commit funds or manpower", sub: "Simulate added crew, released funds, or a resolved blocker — see the projected impact instantly." },
  { eyebrow: "Contractor Field Portal", title: "Daily progress and photo evidence, straight from the site", sub: "Contractors log physical progress and photos; anomalous claims are flagged automatically." },
];

/* =================================================================
   PREDICTIVE / PRESCRIPTIVE ENGINE
================================================================= */

function seeded(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

function progressCurve(finalPct, months, seed) {
  const rnd = seeded(seed);
  const pts = [];
  for (let i = 0; i < months; i++) {
    const t = (i + 1) / months;
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const noise = (rnd() - 0.5) * finalPct * 0.05;
    pts.push(Math.max(0, Math.round((ease * finalPct + noise) * 10) / 10));
  }
  for (let i = 1; i < pts.length; i++) if (pts[i] < pts[i - 1]) pts[i] = pts[i - 1];
  pts[pts.length - 1] = finalPct;
  return pts;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function evaluateProject(p, overrides = {}) {
  const plannedPct = clamp((p.monthsElapsed / p.plannedDuration) * 100, 0, 100);
  const actualPct = p.finalActualPct;

  // --- COST & EXPENDITURE INTEGRATION ---------------------------------
  // AC (Actual Cost, expressed here as a % of budget) normally falls back
  // to the static demo baseline (finalSpentPct). Once a project has
  // authority-verified expenditure records, `overrides.verifiedSpentPct`
  // is supplied instead — this is Verified Actual Cost, never an
  // unverified contractor submission — and it takes over as AC for every
  // downstream calculation (CPI, EAC, health score, risk score) below.
  // No separate/duplicate cost engine is created; this is the same EVM
  // math the app already used, just fed a more accurate AC when we have one.
  const spentPct = overrides.verifiedSpentPct != null ? overrides.verifiedSpentPct : p.finalSpentPct;
  // ---------------------------------------------------------------------

  const EV = actualPct, AC = spentPct, PV = plannedPct;
  let SPI = PV > 0 ? EV / PV : 1;
  let CPI = AC > 0 ? EV / AC : 1;

  // what-if overrides
  const manpower = overrides.extraManpowerPct || 0;
  const funds = overrides.extraFundsPct || 0;
  const resolveBlocker = !!overrides.resolveBlocker;
  const rf = { ...p.riskFactors };

  SPI = Math.min(1.15, SPI * (1 + manpower / 300) + (resolveBlocker && (rf.landAcquisition || rf.litigation) ? 0.12 : 0));
  CPI = Math.min(1.1, CPI * (1 + funds / 700));
  if (resolveBlocker) { rf.landAcquisition = false; rf.litigation = false; }

  const EAC = CPI > 0 ? p.budgetCr / CPI : p.budgetCr * 1.5;
  const costOverrunPct = ((EAC - p.budgetCr) / p.budgetCr) * 100;

  const forecastDuration = SPI > 0 ? p.plannedDuration / SPI : p.plannedDuration * 1.5;
  const timeOverrunMonths = forecastDuration - p.plannedDuration;
  const timeOverrunPct = (timeOverrunMonths / p.plannedDuration) * 100;

  const riskScore = clamp(
    Math.max(0, 1 - Math.min(1, SPI)) * 100 * 0.30 +
    Math.max(0, 1 - Math.min(1, CPI)) * 100 * 0.25 +
    rf.weather * 15 +
    (rf.landAcquisition ? 10 : 0) +
    (rf.litigation ? 10 : 0) +
    rf.geoRisk * 10,
    0, 100
  );

  const contractor = CONTRACTORS[p.contractorId];
  const healthScore = Math.round(clamp(100 - riskScore * 0.75 + (contractor.rating - 3) * 5, 0, 100));

  let riskLevel = "Low";
  if (riskScore >= 70) riskLevel = "Critical";
  else if (riskScore >= 50) riskLevel = "High";
  else if (riskScore >= 30) riskLevel = "Medium";

  return {
    plannedPct, actualPct, spentPct, SPI, CPI, EAC,
    costOverrunPct, forecastDuration, timeOverrunMonths, timeOverrunPct,
    riskScore, riskLevel, healthScore, rf,
  };
}

function buildChartData(p, evm) {
  const history = progressCurve(p.finalActualPct, p.monthsElapsed, 100 + p.id.charCodeAt(1) * 13);
  const spentHistory = progressCurve(evm.spentPct, p.monthsElapsed, 400 + p.id.charCodeAt(1) * 13);
  const horizon = Math.max(p.plannedDuration, Math.ceil(evm.forecastDuration)) + 1;
  const pts = [];
  for (let i = 0; i < horizon; i++) {
    const monthNum = i + 1;
    const planned = Math.min(100, (monthNum / p.plannedDuration) * 100);
    const actual = i < p.monthsElapsed ? history[i] : null;
    const spent = i < p.monthsElapsed ? spentHistory[i] : null;
    let forecast = null;
    if (i >= p.monthsElapsed - 1) {
      const span = Math.max(1, evm.forecastDuration - p.monthsElapsed);
      const t = clamp((monthNum - p.monthsElapsed) / span, 0, 1);
      forecast = Math.round((p.finalActualPct + (100 - p.finalActualPct) * t) * 10) / 10;
      if (i === p.monthsElapsed - 1) forecast = history[p.monthsElapsed - 1];
    }
    pts.push({ month: `M${monthNum}`, planned: Math.round(planned * 10) / 10, actual, spent, forecast });
  }
  return pts;
}

function buildAlerts(p, evm, logs) {
  const alerts = [];
  if (evm.SPI < 0.9) alerts.push({ sev: evm.SPI < 0.8 ? "High" : "Medium", text: `Schedule Performance Index at ${evm.SPI.toFixed(2)} — running behind baseline pace.` });
  if (evm.CPI < 0.9) alerts.push({ sev: evm.CPI < 0.8 ? "High" : "Medium", text: `Cost Performance Index at ${evm.CPI.toFixed(2)} — spend is outrunning delivered value.` });
  if (evm.rf.litigation) alerts.push({ sev: "High", text: "Active litigation or legal hold linked to this project." });
  if (evm.rf.landAcquisition) alerts.push({ sev: "Medium", text: "Pending land acquisition may block upcoming work fronts." });
  if (evm.rf.weather > 0.5) alerts.push({ sev: "Medium", text: "High weather/monsoon exposure on remaining critical-path activities." });
  const contractor = CONTRACTORS[p.contractorId];
  if (contractor.avgCostOverrunPct > 15) alerts.push({ sev: "Low", text: `Assigned contractor (${contractor.name}) has a historical average cost overrun of ${contractor.avgCostOverrunPct}% across past projects.` });

  (logs || []).forEach((l) => {
    if (l.anomaly) alerts.push({ sev: "Medium", text: `Progress claim submitted on ${l.date} (${l.claimedPct}%) is inconsistent with recent pace — flagged for field verification.` });
  });

  const order = { High: 0, Medium: 1, Low: 2 };
  return alerts.sort((a, b) => order[a.sev] - order[b.sev]);
}

function buildRecommendations(p, evm, alerts) {
  const recs = [];
  if (evm.SPI < 0.85) recs.push({ priority: "High", text: `Mobilise additional crew and shift-work on critical-path activities. Modelled to lift SPI toward ${(evm.SPI + 0.12).toFixed(2)} within 6–8 weeks.`, impact: "+6–9 health pts (est.)", confidence: 74 });
  if (evm.CPI < 0.9) recs.push({ priority: "High", text: "Freeze non-essential scope variations and renegotiate high-variance line items with the contractor before the next tranche.", impact: `Contain cost overrun toward ~${Math.max(2, Math.round(evm.costOverrunPct * 0.5))}%`, confidence: 68 });
  if (evm.rf.litigation || evm.rf.landAcquisition) recs.push({ priority: "High", text: "Escalate to the district collector / legal cell for expedited resolution of the pending land or litigation blocker.", impact: "Unblocks schedule recovery path", confidence: 71 });
  if (CONTRACTORS[p.contractorId].avgCostOverrunPct > 15 || CONTRACTORS[p.contractorId].rating < 3.2) recs.push({ priority: "Medium", text: "Increase inspection frequency; require a weekly third-party quality and progress audit for this contractor.", impact: "Earlier detection of slippage", confidence: 80 });
  if (alerts.some((a) => a.text.includes("field verification"))) recs.push({ priority: "Medium", text: "Hold the next payment tranche pending a field verification visit against the contractor's claimed progress.", impact: "Prevents payment against unverified work", confidence: 85 });
  if (recs.length === 0) recs.push({ priority: "Low", text: "Project is tracking within tolerance. Maintain current monitoring cadence.", impact: "No action required", confidence: 88 });

  const order = { High: 0, Medium: 1, Low: 2 };
  return recs.sort((a, b) => order[a.priority] - order[b.priority]);
}

function sevColor(sev) { return sev === "High" ? C.bad : sev === "Medium" ? C.warn : C.good; }
function riskColor(level) { return level === "Critical" ? C.bad : level === "High" ? C.warn : level === "Medium" ? "#B08900" : C.good; }

/* =================================================================
   IMAGE HELPER — resize a contractor photo upload client-side
================================================================= */

function resizeImage(file, maxW = 320) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.7));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* =================================================================
   COMPONENT
================================================================= */

export default function GovernanceConsole() {
  // view: state | login | category | portfolio | project | upload | expenditure
  const [view, setView] = useState("state");
  // The state (Maharashtra, Karnataka, …) chosen on the very first screen.
  // Every project list, KPI and table below is scoped to this selection —
  // switching state means signing out and picking again, so data never
  // mixes across states.
  const [selectedState, setSelectedState] = useState(null);
  const [auth, setAuth] = useState({ role: null, category: null, userId: "" });
  const [projectId, setProjectId] = useState(null);
  const [heroIdx, setHeroIdx] = useState(0);
  const [now, setNow] = useState(new Date());

  const [dailyLogs, setDailyLogs] = useState({});
  const [logsLoading, setLogsLoading] = useState(true);

  // Cost & Expenditure: expenses[projectId] = array of expenditure records.
  const [expenses, setExpenses] = useState({});
  const [expensesLoading, setExpensesLoading] = useState(true);
  // projectId this "+ Add Expenditure" modal is currently open for, or null.
  const [expenseModalProjectId, setExpenseModalProjectId] = useState(null);

  const [whatIf, setWhatIf] = useState({ extraManpowerPct: 0, extraFundsPct: 0, resolveBlocker: false });

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { const t = setInterval(() => setHeroIdx((i) => (i + 1) % HERO_SLIDES.length), 5000); return () => clearInterval(t); }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const entries = {};
      try {
        const res = await window.storage.list("dailylog:", false);
        if (res && res.keys) {
          for (const k of res.keys) {
            try {
              const r = await window.storage.get(k, false);
              if (r) entries[k.replace("dailylog:", "")] = JSON.parse(r.value);
            } catch (e) { /* key missing, skip */ }
          }
        }
      } catch (e) { /* storage unavailable, fall back to empty */ }
      if (alive) { setDailyLogs(entries); setLogsLoading(false); }
    })();
    return () => { alive = false; };
  }, []);

  const saveLog = useCallback(async (pid, entries) => {
    setDailyLogs((prev) => ({ ...prev, [pid]: entries }));
    try { await window.storage.set(`dailylog:${pid}`, JSON.stringify(entries), false); } catch (e) { /* ignore in demo */ }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      // Start from the seeded demo expenditure so the verification workflow
      // has something to show even before storage is available/populated.
      const entries = { ...DEMO_EXPENSES };
      try {
        const res = await window.storage.list("expense:", false);
        if (res && res.keys) {
          for (const k of res.keys) {
            try {
              const r = await window.storage.get(k, false);
              if (r) entries[k.replace("expense:", "")] = JSON.parse(r.value);
            } catch (e) { /* key missing, skip */ }
          }
        }
      } catch (e) { /* storage unavailable, fall back to seeded demo data */ }
      if (alive) { setExpenses(entries); setExpensesLoading(false); }
    })();
    return () => { alive = false; };
  }, []);

  const saveExpenses = useCallback(async (pid, entries) => {
    setExpenses((prev) => ({ ...prev, [pid]: entries }));
    try { await window.storage.set(`expense:${pid}`, JSON.stringify(entries), false); } catch (e) { /* ignore in demo */ }
  }, []);

  // Contractor submits a new expenditure record — always starts life as
  // "Pending Verification". It never touches Verified Actual Cost until
  // an authority user verifies it below.
  const addExpense = useCallback(async (pid, record) => {
    const prior = expenses[pid] || [];
    const withMeta = { ...record, id: makeExpenseId(), status: "Pending Verification" };
    await saveExpenses(pid, [...prior, withMeta]);
  }, [expenses, saveExpenses]);

  // Authority action: move a record to "Verified" (which then feeds AC in
  // the EVM engine) or "Needs Review" (which keeps it out of Verified
  // Actual Cost and back in the contractor's/authority's queue).
  const setExpenseStatus = useCallback(async (pid, expenseId, status) => {
    const prior = expenses[pid] || [];
    const next = prior.map((e) => (e.id === expenseId ? { ...e, status } : e));
    await saveExpenses(pid, next);
  }, [expenses, saveExpenses]);

  const projects = useMemo(() => PROJECTS_RAW.filter((p) => p.state === selectedState).map((p) => {
    const list = expenses[p.id] || [];
    const expTotals = expenseTotals(list);
    // Only override AC once the project actually has expenditure records —
    // otherwise every other (un-costed) demo project keeps behaving exactly
    // as before. Budget is stored in ₹ crore (budgetCr); expense amounts
    // are stored in full ₹, hence the ×1e7 conversion.
    const verifiedSpentPct = list.length ? (expTotals.verifiedTotal / (p.budgetCr * 1e7)) * 100 : undefined;
    const evm = evaluateProject(p, { verifiedSpentPct });
    return { ...p, evm, expenses: list, expTotals, verifiedSpentPct };
  }), [expenses, selectedState]);

  const projectsRanked = useMemo(() => [...projects].sort((a, b) => b.evm.riskScore - a.evm.riskScore), [projects]);

  const portfolioStats = useMemo(() => {
    // Guarded for the (real, for a newly onboarded state) case of zero
    // projects, so an empty state never renders NaN instead of a KPI.
    if (projects.length === 0) return { avgHealth: 0, critical: 0, totalOverrunCr: 0, avgSlipMonths: "0.0" };
    const avgHealth = Math.round(projects.reduce((s, p) => s + p.evm.healthScore, 0) / projects.length);
    const critical = projects.filter((p) => p.evm.riskLevel === "Critical").length;
    const totalOverrunCr = projects.reduce((s, p) => s + Math.max(0, p.evm.EAC - p.budgetCr), 0);
    const avgSlipMonths = projects.reduce((s, p) => s + Math.max(0, p.evm.timeOverrunMonths), 0) / projects.length;
    return { avgHealth, critical, totalOverrunCr: Math.round(totalOverrunCr), avgSlipMonths: avgSlipMonths.toFixed(1) };
  }, [projects]);

  // Projects this signed-in user is allowed to see. Contractors are scoped
  // to the category they chose at login; authority accounts can see everything.
  const scopedProjects = useMemo(() => {
    if (auth.role === "contractor" && auth.category) return projects.filter((p) => p.sector === auth.category);
    return projects;
  }, [projects, auth.role, auth.category]);

  const categoryProjects = useMemo(() => {
    if (!auth.category) return [];
    return projects.filter((p) => p.sector === auth.category);
  }, [projects, auth.category]);

  const project = projects.find((p) => p.id === projectId);
  const projectEvmAdjusted = useMemo(() => project ? evaluateProject(project, { ...whatIf, verifiedSpentPct: project.verifiedSpentPct }) : null, [project, whatIf]);
  const chartData = useMemo(() => project ? buildChartData(project, project.evm) : [], [project]);
  const alerts = useMemo(() => project ? buildAlerts(project, project.evm, dailyLogs[project.id]) : [], [project, dailyLogs]);
  const recommendations = useMemo(() => project ? buildRecommendations(project, project.evm, alerts) : [], [project, alerts]);

  const goToProject = (pid) => { setProjectId(pid); setWhatIf({ extraManpowerPct: 0, extraFundsPct: 0, resolveBlocker: false }); setView("project"); };

  // Step 0, before login: pick which state's data this session works with.
  const handleStateSelected = (state) => {
    setSelectedState(state);
    setView("login");
  };

  const handleLoginComplete = (role, category, userId) => {
    setAuth({ role, category, userId });
    const firstInCat = projects.find((p) => p.sector === category);
    if (firstInCat) setProjectId(firstInCat.id);
    setView("category");
  };

  const handleLogout = () => {
    setAuth({ role: null, category: null, userId: "" });
    setProjectId(null);
    setSelectedState(null);
    setView("state");
  };

  if (view === "state") {
    return (
      <div style={S.wrap}>
        <style>{FONT_IMPORT}</style>
        <StateSelectView onSelect={handleStateSelected} />
      </div>
    );
  }

  if (view === "login") {
    return (
      <div style={S.wrap}>
        <style>{FONT_IMPORT}</style>
        <LoginView onComplete={handleLoginComplete} />
      </div>
    );
  }

  const CategoryIcon = SECTOR_ICON[auth.category] || Activity;

  return (
    <div style={S.wrap}>
      <style>{FONT_IMPORT}</style>

      <div style={S.topbar}>
        <div style={S.topbarLeft}>
          <RadarIcon size={18} color={C.accent} />
           <span style={S.topbarTitle}>KARYATRACKERS</span>
          <span style={S.topbarSub}>predictive &amp; prescriptive project monitoring — demo, synthetic data</span>
        </div>
        <div style={S.topbarRight}>
          <span style={S.roleBadge}>
            <MapPin size={12} style={{ marginRight: 5, verticalAlign: -2 }} />{selectedState}
          </span>
          <span style={S.roleBadge}>
            {auth.role === "contractor" ? <HardHat size={12} style={{ marginRight: 5, verticalAlign: -2 }} /> : <Landmark size={12} style={{ marginRight: 5, verticalAlign: -2 }} />}
            {auth.role === "contractor" ? "Contractor" : "Authority"}{auth.userId ? ` · ${auth.userId}` : ""}
          </span>
          <button style={S.logoutBtn} onClick={handleLogout}><LogOut size={12} style={{ marginRight: 5, verticalAlign: -2 }} />Sign out</button>
          <Clock size={14} color={C.muted} />
          <span style={S.clock}>{now.toLocaleTimeString("en-IN", { hour12: false })} IST</span>
        </div>
      </div>

      <div style={S.hero}>
        <HeroIllustration />
        <button aria-label="Previous" onClick={() => setHeroIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)} style={{ ...S.heroArrow, left: 14 }}><ChevronLeft size={18} color="#fff" /></button>
        <button aria-label="Next" onClick={() => setHeroIdx((i) => (i + 1) % HERO_SLIDES.length)} style={{ ...S.heroArrow, right: 14 }}><ChevronRight size={18} color="#fff" /></button>
        <div style={S.heroCard}>
          <div style={S.heroEyebrow}>{HERO_SLIDES[heroIdx].eyebrow}</div>
          <div style={S.heroTitle}>{HERO_SLIDES[heroIdx].title}</div>
          <div style={S.heroSub}>{HERO_SLIDES[heroIdx].sub}</div>
        </div>
        <div style={S.heroDots}>
          {HERO_SLIDES.map((_, i) => (
            <button key={i} aria-label={`Slide ${i + 1}`} onClick={() => setHeroIdx(i)} style={{ ...S.heroDot, background: i === heroIdx ? C.accent : "rgba(255,255,255,0.55)" }} />
          ))}
        </div>
      </div>

      <div style={S.body}>
        <div style={S.sidebar}>
          <button style={{ ...S.navBtn, ...(view === "category" ? S.navBtnActive : {}) }} onClick={() => setView("category")}>
            <CategoryIcon size={13} style={{ marginRight: 6, verticalAlign: -2 }} />
            {auth.role === "contractor" ? "My Category" : `${auth.category} Overview`}
          </button>
          {auth.role === "authority" && (
            <button style={{ ...S.navBtn, ...(view === "portfolio" ? S.navBtnActive : {}) }} onClick={() => setView("portfolio")}>Full Portfolio Overview</button>
          )}
          {auth.role === "contractor" && (
            <button style={{ ...S.navBtn, ...(view === "upload" ? S.navBtnActive : {}) }} onClick={() => setView("upload")}>
              <UploadCloud size={13} style={{ marginRight: 6, verticalAlign: -2 }} />Contractor Upload
            </button>
          )}
          {auth.role === "contractor" && (
            <button style={{ ...S.navBtn, ...(view === "expenditure" ? S.navBtnActive : {}) }} onClick={() => setView("expenditure")}>
              <Wallet size={13} style={{ marginRight: 6, verticalAlign: -2 }} />Cost &amp; Expenditure
            </button>
          )}

          <div style={{ ...S.sidebarLabel, marginTop: 20 }}>
            {auth.role === "contractor" ? `${auth.category.toUpperCase()} PROJECTS` : "PROJECTS"}
          </div>
          {scopedProjects.map((p) => {
            const Icon = SECTOR_ICON[p.sector] || Activity;
            return (
              <button key={p.id} onClick={() => goToProject(p.id)} style={{ ...S.projBtn, ...(p.id === projectId && view === "project" ? S.projBtnActive : {}) }}>
                <Icon size={14} color={C.muted} style={{ marginTop: 2, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={S.projBtnText}>{p.name}</div>
                  <div style={S.projBtnMeta}>{p.district}</div>
                </div>
                <span style={{ ...S.riskDot, background: riskColor(p.evm.riskLevel) }} title={p.evm.riskLevel} />
              </button>
            );
          })}
          {scopedProjects.length === 0 && <div style={S.caption}>No projects in this category yet.</div>}

          <div style={{ ...S.sidebarLabel, marginTop: 20 }}>{auth.role === "contractor" ? "CATEGORY SUMMARY" : "PORTFOLIO SUMMARY"}</div>
          <SummaryPill icon={<Activity size={14} color={C.accent} />} label="Avg. health score" value={auth.role === "contractor" ? Math.round(scopedProjects.reduce((s, p) => s + p.evm.healthScore, 0) / (scopedProjects.length || 1)) : portfolioStats.avgHealth} color={C.accent} />
          <SummaryPill icon={<AlertTriangle size={14} color={C.bad} />} label="Critical-risk projects" value={auth.role === "contractor" ? scopedProjects.filter((p) => p.evm.riskLevel === "Critical").length : portfolioStats.critical} color={C.bad} />
          {auth.role === "authority" && (
            <SummaryPill icon={<Landmark size={14} color={C.warn} />} label="Predicted overrun (₹cr)" value={portfolioStats.totalOverrunCr} color={C.warn} />
          )}
        </div>

        <div style={S.main}>
          {view === "category" && (
            <CategoryView
              category={auth.category}
              role={auth.role}
              userId={auth.userId}
              projects={categoryProjects}
              allProjects={projectsRanked}
              portfolioStats={portfolioStats}
              onSelectProject={goToProject}
              onGoUpload={() => setView("upload")}
              onGoPortfolio={() => setView("portfolio")}
              onGoExpenditure={() => setView("expenditure")}
              onAddExpenditure={(pid) => setExpenseModalProjectId(pid)}
            />
          )}

          {view === "portfolio" && auth.role === "authority" && (
            <PortfolioView
              projects={projects} projectsRanked={projectsRanked} stats={portfolioStats} onSelect={goToProject}
              onVerifyExpense={(pid, eid, status) => setExpenseStatus(pid, eid, status)}
            />
          )}

          {view === "project" && project && (
            <ProjectView
              project={project} evmBase={project.evm} evmAdjusted={projectEvmAdjusted}
              chartData={chartData} alerts={alerts} recommendations={recommendations}
              whatIf={whatIf} setWhatIf={setWhatIf}
              logs={dailyLogs[project.id] || []}
              onBack={() => setView("category")}
              onGoUpload={() => setView("upload")}
              canUpload={auth.role === "contractor"}
              canVerifyExpense={auth.role === "authority"}
              onAddExpenditure={() => setExpenseModalProjectId(project.id)}
              onGoExpenditure={() => setView("expenditure")}
              onVerifyExpense={(eid, status) => setExpenseStatus(project.id, eid, status)}
            />
          )}

          {view === "upload" && auth.role === "contractor" && (
            <UploadView
              projects={scopedProjects} projectId={projectId} setProjectId={setProjectId}
              logs={dailyLogs[projectId] || []} loading={logsLoading}
              onSubmit={async (entry) => {
                const p = projects.find((x) => x.id === projectId);
                const prior = dailyLogs[projectId] || [];
                const baseline = prior.length ? prior[prior.length - 1].claimedPct : p.finalActualPct;
                const avgMonthlyPace = p.finalActualPct / p.monthsElapsed;
                const anomaly = entry.claimedPct - baseline > avgMonthlyPace * 2.5;
                const withFlag = { ...entry, anomaly };
                await saveLog(projectId, [...prior, withFlag]);
              }}
            />
          )}

          {view === "expenditure" && auth.role === "contractor" && (
            <ExpenditureView
              projects={scopedProjects} projectId={projectId} setProjectId={setProjectId}
              loading={expensesLoading}
              onAddExpenditure={(pid) => setExpenseModalProjectId(pid)}
            />
          )}

          <div style={S.footnote}>All figures on this screen are synthetic demo data generated for illustration — nothing here reflects a real project, contractor, or department.</div>
        </div>
      </div>

      {expenseModalProjectId && (
        <AddExpenditureModal
          projects={scopedProjects}
          projectId={expenseModalProjectId}
          onCancel={() => setExpenseModalProjectId(null)}
          onSubmit={async (pid, record) => {
            await addExpense(pid, record);
          }}
        />
      )}
    </div>
  );
}

/* =================================================================
   STATE SELECTION — shown before login. Everything downstream
   (projects, KPIs, dashboards, expenditure) is scoped to whichever
   state is picked here, so data from different states never mixes.
================================================================= */

function StateSelectView({ onSelect }) {
  const [state, setState] = useState(null);

  return (
    <div style={S.loginScreen}>
      <div style={S.loginHero}>
        <HeroIllustration />
        <div style={S.loginHeroOverlay}>
          <RadarIcon size={22} color="#F0B36A" />
          <div style={S.loginHeroTitle}>KARYATRACKERS</div>
          <div style={S.loginHeroSub}>predictive &amp; prescriptive project monitoring</div>
        </div>
      </div>

      <div style={S.loginCardWrap}>
        <div style={{ ...S.loginCard, maxWidth: 760 }}>
          <div style={S.loginStepLabel}>Step 1 of 3</div>
          <div style={S.loginTitle}>Select a state</div>
          <div style={S.loginSub}>Choose the state whose projects you want to work with. Every dashboard, project list and report is scoped to this state, so data stays cleanly sorted and never mixes across states.</div>

          <div style={{ ...S.categoryGrid, maxHeight: 360, overflowY: "auto", paddingRight: 6 }}>
            {STATE_OPTIONS.map((s) => {
              const active = state === s.key;
              const empty = s.count === 0;
              return (
                <button
                  type="button"
                  key={s.key}
                  style={{ ...S.categoryCard, ...(active ? S.categoryCardActive : {}), ...(empty ? { opacity: 0.75 } : {}) }}
                  onClick={() => setState(s.key)}
                >
                  <MapPin size={20} color={active ? C.accent : C.muted} />
                  <div style={S.categoryCardTitle}>{s.key}</div>
                  <div style={S.categoryCardDesc}>{s.desc}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 18 }}>
            <button
              type="button"
              style={{ ...S.loginContinueBtn, ...(state ? {} : S.btnDisabled) }}
              disabled={!state}
              onClick={() => onSelect(state)}
            >
              Continue <ChevronRight size={14} style={{ marginLeft: 4, verticalAlign: -2 }} />
            </button>
          </div>
        </div>
      </div>
      <div style={S.footnote}>Demo state selection — all states and figures shown are synthetic.</div>
    </div>
  );
}

/* =================================================================
   LOGIN — role select, then category select
================================================================= */

function LoginView({ onComplete }) {
  const [step, setStep] = useState(1);
  const [role, setRole] = useState(null);
  const [userId, setUserId] = useState("");
  const [category, setCategory] = useState(null);

  const canContinueStep1 = !!role;
  const canEnter = !!category;

  return (
    <div style={S.loginScreen}>
      <div style={S.loginHero}>
        <HeroIllustration />
        <div style={S.loginHeroOverlay}>
          <RadarIcon size={22} color="#F0B36A" />
          <div style={S.loginHeroTitle}>KARYATRACKERS</div>
          <div style={S.loginHeroSub}>predictive &amp; prescriptive project monitoring</div>
        </div>
      </div>

      <div style={S.loginCardWrap}>
        <div style={S.loginCard}>
          {step === 1 && (
            <>
              <div style={S.loginStepLabel}>Step 2 of 3</div>
              <div style={S.loginTitle}>Sign in to continue</div>
              <div style={S.loginSub}>Choose how you're accessing the console.</div>

              <div style={S.roleGrid}>
                <button
                  type="button"
                  style={{ ...S.roleCard, ...(role === "authority" ? S.roleCardActive : {}) }}
                  onClick={() => setRole("authority")}
                >
                  <Landmark size={22} color={role === "authority" ? C.accent : C.muted} />
                  <div style={S.roleCardTitle}>Authority login</div>
                  <div style={S.roleCardDesc}>Department officials tracking portfolio-wide progress and risk.</div>
                </button>
                <button
                  type="button"
                  style={{ ...S.roleCard, ...(role === "contractor" ? S.roleCardActive : {}) }}
                  onClick={() => setRole("contractor")}
                >
                  <HardHat size={22} color={role === "contractor" ? C.accent : C.muted} />
                  <div style={S.roleCardTitle}>Contractor login</div>
                  <div style={S.roleCardDesc}>Field teams submitting daily progress and site photos.</div>
                </button>
              </div>

              <div style={S.formField}>
                <label style={S.formLabel}>{role === "contractor" ? "Contractor ID" : role === "authority" ? "Officer ID" : "ID"}</label>
                <input
                  type="text"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder={role ? "e.g. DEMO-2026" : "Select a login type first"}
                  disabled={!role}
                  style={S.input}
                />
              </div>

              <div style={{ marginTop: 18 }}>
                <button
                  type="button"
                  style={{ ...S.loginContinueBtn, ...(canContinueStep1 ? {} : S.btnDisabled) }}
                  disabled={!canContinueStep1}
                  onClick={() => setStep(2)}
                >
                  Continue <ChevronRight size={14} style={{ marginLeft: 4, verticalAlign: -2 }} />
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div style={S.loginStepLabel}>Step 3 of 3</div>
              <div style={S.loginTitle}>Choose a project category</div>
              <div style={S.loginSub}>
                {role === "contractor" ? "You'll see and update projects in this category." : "Sets your default dashboard — you can still open the full portfolio."}
              </div>

              <div style={S.categoryGrid}>
                {CATEGORY_OPTIONS.map((c) => {
                  const Icon = SECTOR_ICON[c.key];
                  const active = category === c.key;
                  return (
                    <button
                      type="button"
                      key={c.key}
                      style={{ ...S.categoryCard, ...(active ? S.categoryCardActive : {}) }}
                      onClick={() => setCategory(c.key)}
                    >
                      <Icon size={20} color={active ? C.accent : C.muted} />
                      <div style={S.categoryCardTitle}>{c.key}</div>
                      <div style={S.categoryCardDesc}>{c.desc}</div>
                    </button>
                  );
                })}
              </div>

              <div style={S.loginBtnRow}>
                <button type="button" style={S.loginBackBtn} onClick={() => setStep(1)}>
                  <ChevronLeft size={14} style={{ marginRight: 4, verticalAlign: -2 }} />Back
                </button>
                <button
                  type="button"
                  style={{ ...S.loginContinueBtn, ...(canEnter ? {} : S.btnDisabled) }}
                  disabled={!canEnter}
                  onClick={() => onComplete(role, category, userId)}
                >
                  Enter dashboard <ChevronRight size={14} style={{ marginLeft: 4, verticalAlign: -2 }} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      <div style={S.footnote}>Demo login — no real credentials required. All data shown is synthetic.</div>
    </div>
  );
}

/* =================================================================
   CATEGORY DASHBOARD — landing page per chosen category
================================================================= */

function CategoryView({ category, role, userId, projects, allProjects, portfolioStats, onSelectProject, onGoUpload, onGoPortfolio, onGoExpenditure, onAddExpenditure }) {
  const Icon = SECTOR_ICON[category] || Activity;
  const stats = useMemo(() => {
    if (projects.length === 0) return null;
    const avgHealth = Math.round(projects.reduce((s, p) => s + p.evm.healthScore, 0) / projects.length);
    const attention = projects.filter((p) => p.evm.riskLevel === "Critical" || p.evm.riskLevel === "High").length;
    const totalBudget = projects.reduce((s, p) => s + p.budgetCr, 0);
    return { avgHealth, attention, totalBudget };
  }, [projects]);

  // Category-wide expenditure snapshot for the contractor's "💰 Cost &
  // Expenditure" dashboard card — sums verified/pending cost across every
  // project in the contractor's category, alongside its combined budget.
  const costStats = useMemo(() => {
    if (role !== "contractor" || projects.length === 0) return null;
    const budgetRupees = projects.reduce((s, p) => s + p.budgetCr * 1e7, 0);
    const verifiedTotal = projects.reduce((s, p) => s + (p.expTotals ? p.expTotals.verifiedTotal : 0), 0);
    const pendingTotal = projects.reduce((s, p) => s + (p.expTotals ? p.expTotals.unverifiedTotal : 0), 0);
    const utilizationPct = budgetRupees > 0 ? (verifiedTotal / budgetRupees) * 100 : 0;
    return { budgetRupees, verifiedTotal, pendingTotal, utilizationPct };
  }, [projects, role]);

  return (
    <>
      <div style={S.headerRow}>
        <div>
          <div style={S.schemeTitle}><Icon size={20} color={C.accent} style={{ marginRight: 8, verticalAlign: -3 }} />{category} projects</div>
          <div style={S.schemeMeta}>
            Signed in as {role === "contractor" ? "contractor" : "authority"}{userId ? ` · ${userId}` : ""} · {projects.length} project{projects.length === 1 ? "" : "s"} in this category
          </div>
        </div>
        {role === "authority" && (
          <button style={S.linkBtn} onClick={onGoPortfolio}>View full portfolio →</button>
        )}
      </div>

      {stats && (
        <div style={S.kpiRow}>
          <KpiCard icon={<Activity size={16} color={C.accent} />} label="Average health score" value={stats.avgHealth} sub={`across ${category.toLowerCase()} projects`} />
          <KpiCard icon={<AlertTriangle size={16} color={C.bad} />} label="Needs attention" value={stats.attention} sub="high or critical risk" />
          <KpiCard icon={<Landmark size={16} color={C.warn} />} label="Combined budget" value={`₹${stats.totalBudget} cr`} sub="sanctioned across category" />
        </div>
      )}

      {role === "authority" && (
        <div style={S.panel}>
          <div style={S.panelTitle}><RadarIcon size={14} color={C.accent} style={{ marginRight: 6, verticalAlign: -2 }} />Full portfolio snapshot — all categories</div>
          <div style={S.kpiRow}>
            <KpiCard icon={<Activity size={16} color={C.accent} />} label="Portfolio avg. health" value={portfolioStats.avgHealth} sub="all sectors, 0–100" />
            <KpiCard icon={<AlertTriangle size={16} color={C.bad} />} label="Critical-risk projects" value={portfolioStats.critical} sub="portfolio-wide" />
            <KpiCard icon={<Landmark size={16} color={C.warn} />} label="Predicted overrun" value={`₹${portfolioStats.totalOverrunCr} cr`} sub="portfolio-wide" />
            <KpiCard icon={<Clock size={16} color={C.warn} />} label="Avg. schedule slip" value={`${portfolioStats.avgSlipMonths} mo`} sub="portfolio-wide" />
          </div>
          <table style={S.table}>
            <thead>
              <tr>
                {["Project", "Sector", "Health", "Risk", "Cost overrun", "Schedule slip"].map((h) => (
                  <th key={h} style={S.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {allProjects.map((p) => {
                const SIcon = SECTOR_ICON[p.sector] || Activity;
                return (
                  <tr key={p.id} style={S.tr} onClick={() => onSelectProject(p.id)}>
                    <td style={S.td}><div style={{ fontWeight: 600 }}>{p.name}</div><div style={S.tdSub}>{p.district}</div></td>
                    <td style={S.td}><SIcon size={13} color={C.muted} style={{ marginRight: 5, verticalAlign: -2 }} />{p.sector}</td>
                    <td style={S.td}><span style={{ ...S.badgeSoft, color: p.evm.healthScore >= 70 ? C.good : p.evm.healthScore >= 45 ? C.warn : C.bad }}>{p.evm.healthScore}</span></td>
                    <td style={S.td}><span style={{ ...S.pill2, background: riskColor(p.evm.riskLevel) }}>{p.evm.riskLevel}</span></td>
                    <td style={S.td}>{p.evm.costOverrunPct > 0 ? `+${p.evm.costOverrunPct.toFixed(1)}%` : `${p.evm.costOverrunPct.toFixed(1)}%`}</td>
                    <td style={S.td}>{p.evm.timeOverrunMonths > 0 ? `+${p.evm.timeOverrunMonths.toFixed(1)} mo` : "on time"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {role === "contractor" && (
        <div style={S.panel}>
          <div style={S.panelTitle}><Camera size={14} color={C.accent} style={{ marginRight: 6, verticalAlign: -2 }} />Field updates</div>
          <div style={S.caption}>Submit today's physical progress and site photos for any project below.</div>
          <button style={{ ...S.submitBtn, marginTop: 10 }} onClick={onGoUpload}>
            <UploadCloud size={14} style={{ marginRight: 6, verticalAlign: -2 }} />Go to field portal
          </button>
        </div>
      )}

      {role === "contractor" && costStats && (
        <div style={S.panel}>
          <div style={S.panelTitle}><Wallet size={14} color={C.accent} style={{ marginRight: 6, verticalAlign: -2 }} />💰 Cost &amp; Expenditure</div>
          <div style={S.costCardRow}>
            <div style={S.costCardStat}>
              <div style={S.costCardLabel}>Budget</div>
              <div style={S.costCardValue}>₹{Math.round(costStats.budgetRupees / 1e7)} cr</div>
            </div>
            <div style={S.costCardStat}>
              <div style={S.costCardLabel}>Verified Cost</div>
              <div style={{ ...S.costCardValue, color: C.good }}>{formatINR(costStats.verifiedTotal)}</div>
            </div>
            <div style={S.costCardStat}>
              <div style={S.costCardLabel}>Pending Verification</div>
              <div style={{ ...S.costCardValue, color: C.warn }}>{formatINR(costStats.pendingTotal)}</div>
            </div>
            <div style={S.costCardStat}>
              <div style={S.costCardLabel}>Utilization</div>
              <div style={S.costCardValue}>{costStats.utilizationPct.toFixed(0)}%</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            <button style={S.submitBtn} onClick={() => onAddExpenditure(projects[0].id)}>
              <Wallet size={14} style={{ marginRight: 6, verticalAlign: -2 }} />+ Add Expenditure
            </button>
            <button style={S.secondaryBtn} onClick={onGoExpenditure}>View History</button>
          </div>
          <div style={S.caption}>Only authority-verified expenditure counts toward Verified Actual Cost and feeds the EVM/risk engine.</div>
        </div>
      )}

      <div style={S.panel}>
        <div style={S.panelTitle}>Projects in this category</div>
        {projects.length === 0 && <div style={S.caption}>No projects currently assigned to this category.</div>}
        <div style={S.categoryProjectGrid}>
          {projects.map((p) => {
            const c = CONTRACTORS[p.contractorId];
            return (
              <button key={p.id} style={S.categoryProjectCard} onClick={() => onSelectProject(p.id)}>
                <div style={S.categoryProjectHead}>
                  <div style={S.categoryProjectName}>{p.name}</div>
                  <span style={{ ...S.pill2, background: riskColor(p.evm.riskLevel) }}>{p.evm.riskLevel}</span>
                </div>
                <div style={S.tdSub}>{p.district} · ₹{p.budgetCr} cr · {c.name}</div>
                <div style={S.categoryProjectFoot}>
                  <span>Health {p.evm.healthScore}</span>
                  <span>{p.evm.costOverrunPct > 0 ? `+${p.evm.costOverrunPct.toFixed(1)}% cost` : "on budget"}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

/* =================================================================
   PORTFOLIO VIEW (authority — all categories)
================================================================= */

function PortfolioView({ projects, projectsRanked, stats, onSelect, onVerifyExpense }) {
  const scatterData = projects.map((p) => ({ x: Math.round(p.evm.CPI * 100) / 100, y: Math.round(p.evm.SPI * 100) / 100, z: p.budgetCr, name: p.name, risk: p.evm.riskLevel }));

  // Cross-project queue of expenditure awaiting an authority decision —
  // lets an authority user triage financial verification portfolio-wide
  // instead of hunting through each project individually.
  const pendingAcrossPortfolio = useMemo(() => {
    const rows = [];
    projects.forEach((p) => {
      (p.expenses || []).filter((e) => e.status !== "Verified").forEach((e) => {
        rows.push({ ...e, projectId: p.id, projectName: p.name, contractorName: CONTRACTORS[p.contractorId]?.name });
      });
    });
    return rows.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [projects]);

  return (
    <>
      <div style={S.headerRow}>
        <div>
          <div style={S.schemeTitle}>Portfolio Overview</div>
          <div style={S.schemeMeta}>{projects.length} active projects · risk-ranked, predictive cost &amp; schedule forecasts</div>
        </div>
      </div>

      <div style={S.kpiRow}>
        <KpiCard icon={<Activity size={16} color={C.accent} />} label="Average health score" value={stats.avgHealth} sub="portfolio-wide, 0–100" />
        <KpiCard icon={<AlertTriangle size={16} color={C.bad} />} label="Critical-risk projects" value={stats.critical} sub="risk score ≥ 70" />
        <KpiCard icon={<Landmark size={16} color={C.warn} />} label="Predicted cost overrun" value={`₹${stats.totalOverrunCr} cr`} sub="sum of EAC − budget, overruns only" />
        <KpiCard icon={<Clock size={16} color={C.warn} />} label="Avg. predicted schedule slip" value={`${stats.avgSlipMonths} mo`} sub="vs. planned completion" />
      </div>

      <div style={S.panel}>
        <div style={S.panelTitle}>Cost vs. schedule performance (predictive quadrant)</div>
        <ResponsiveContainer width="100%" height={260}>
          <ScatterChart margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
            <CartesianGrid stroke={C.grid} strokeDasharray="3 6" />
            <XAxis type="number" dataKey="x" name="CPI" domain={[0.5, 1.2]} tick={{ fill: C.muted, fontSize: 11 }} label={{ value: "Cost Performance Index (CPI)", position: "insideBottom", offset: -5, fill: C.muted, fontSize: 11 }} />
            <YAxis type="number" dataKey="y" name="SPI" domain={[0.4, 1.2]} tick={{ fill: C.muted, fontSize: 11 }} label={{ value: "Schedule Performance Index (SPI)", angle: -90, position: "insideLeft", fill: C.muted, fontSize: 11 }} />
            <ZAxis type="number" dataKey="z" range={[80, 400]} name="Budget (₹cr)" />
            <ReferenceLine x={1} stroke={C.grid} />
            <ReferenceLine y={1} stroke={C.grid} />
            <Tooltip cursor={{ strokeDasharray: "3 3" }} content={<ScatterTooltip />} />
            <Scatter data={scatterData}>
              {scatterData.map((d, i) => <Cell key={i} fill={riskColor(d.risk)} fillOpacity={0.75} />)}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
        <div style={S.caption}>Bottom-left = behind schedule and over budget (highest risk). Top-right = ahead of schedule and under budget. Bubble size = project budget.</div>
      </div>

      <div style={S.panel}>
        <div style={S.panelTitle}><ShieldAlert size={14} color={C.warn} style={{ marginRight: 6, verticalAlign: -2 }} />Pending Financial Verification</div>
        {pendingAcrossPortfolio.length === 0 ? (
          <div style={S.caption}>No expenditure awaiting financial verification across the portfolio.</div>
        ) : (
          <table style={S.table}>
            <thead>
              <tr>{["Date", "Category", "Amount", "Contractor", "Document", "Status", "Action"].map((h) => <th key={h} style={S.th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {pendingAcrossPortfolio.map((e) => (
                <tr key={e.id}>
                  <td style={S.td}>{e.date}</td>
                  <td style={S.td}>{e.category}</td>
                  <td style={S.td}>{formatINR(e.amount)}</td>
                  <td style={S.td}><div style={{ fontWeight: 600 }}>{e.contractorName}</div><div style={S.tdSub}>{e.projectName}</div></td>
                  <td style={S.td}>{e.document ? <span style={{ fontSize: 11 }}><FileText size={12} color={C.muted} style={{ marginRight: 4, verticalAlign: -2 }} />{e.document}</span> : <span style={S.tdSub}>—</span>}</td>
                  <td style={S.td}><ExpenseStatusPill status={e.status} /></td>
                  <td style={S.td}>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button style={S.verifyBtn} onClick={() => onVerifyExpense(e.projectId, e.id, "Verified")}><CheckCircle2 size={12} style={{ marginRight: 4, verticalAlign: -2 }} />Verify</button>
                      <button style={S.reviewBtn} onClick={() => onVerifyExpense(e.projectId, e.id, "Needs Review")}><XCircle size={12} style={{ marginRight: 4, verticalAlign: -2 }} />Needs Review</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div style={S.panel}>
        <div style={S.panelTitle}>Risk ranking</div>
        <table style={S.table}>
          <thead>
            <tr>
              {["#", "Project", "Contractor", "Health", "Risk", "Pred. cost overrun", "Pred. schedule slip"].map((h) => (
                <th key={h} style={S.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {projectsRanked.map((p, i) => {
              const c = CONTRACTORS[p.contractorId];
              return (
                <tr key={p.id} style={S.tr} onClick={() => onSelect(p.id)}>
                  <td style={S.td}>{i + 1}</td>
                  <td style={S.td}><div style={{ fontWeight: 600 }}>{p.name}</div><div style={S.tdSub}>{p.sector} · {p.district}</div></td>
                  <td style={S.td}><Stars value={c.rating} small /><div style={S.tdSub}>{c.name}</div></td>
                  <td style={S.td}><span style={{ ...S.badgeSoft, color: p.evm.healthScore >= 70 ? C.good : p.evm.healthScore >= 45 ? C.warn : C.bad }}>{p.evm.healthScore}</span></td>
                  <td style={S.td}><span style={{ ...S.pill2, background: riskColor(p.evm.riskLevel) }}>{p.evm.riskLevel}</span></td>
                  <td style={S.td}>{p.evm.costOverrunPct > 0 ? `+${p.evm.costOverrunPct.toFixed(1)}%` : `${p.evm.costOverrunPct.toFixed(1)}%`}</td>
                  <td style={S.td}>{p.evm.timeOverrunMonths > 0 ? `+${p.evm.timeOverrunMonths.toFixed(1)} mo` : "on time"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function ScatterTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.grid}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }}>
      <div style={{ fontWeight: 600, marginBottom: 3 }}>{d.name}</div>
      <div>CPI {d.x} · SPI {d.y} · ₹{d.z} cr</div>
    </div>
  );
}

/* =================================================================
   PROJECT DETAIL VIEW
================================================================= */

function ProjectView({ project, evmBase, evmAdjusted, chartData, alerts, recommendations, whatIf, setWhatIf, logs, onBack, onGoUpload, canUpload, canVerifyExpense, onAddExpenditure, onGoExpenditure, onVerifyExpense }) {
  const contractor = CONTRACTORS[project.contractorId];
  const Icon = SECTOR_ICON[project.sector] || Activity;
  const isAdjusted = whatIf.extraManpowerPct > 0 || whatIf.extraFundsPct > 0 || whatIf.resolveBlocker;

  return (
    <>
      <button style={S.backLink} onClick={onBack}><ArrowLeft size={13} style={{ marginRight: 5, verticalAlign: -2 }} />Back</button>

      <div style={S.headerRow}>
        <div>
          <div style={S.schemeTitle}><Icon size={20} color={C.accent} style={{ marginRight: 8, verticalAlign: -3 }} />{project.name}</div>
          <div style={S.schemeMeta}>
            <Landmark size={13} color={C.muted} style={{ marginRight: 5 }} />{project.sector} · {project.district} · ₹{project.budgetCr} cr budget · {project.plannedDuration} mo planned duration
          </div>
        </div>
        <span style={{ ...S.pill2, background: riskColor(evmBase.riskLevel), fontSize: 12 }}>{evmBase.riskLevel} risk</span>
      </div>

      <div style={S.kpiRow}>
        <KpiCard icon={<Activity size={16} color={C.accent} />} label="Project health score" value={evmBase.healthScore} sub="0–100 composite" />
        <KpiCard icon={evmBase.costOverrunPct > 5 ? <TrendingUp size={16} color={C.bad} /> : <CheckCircle2 size={16} color={C.good} />} label="Predicted cost overrun" value={`${evmBase.costOverrunPct > 0 ? "+" : ""}${evmBase.costOverrunPct.toFixed(1)}%`} sub={`EAC ₹${evmBase.EAC.toFixed(0)} cr vs. ₹${project.budgetCr} cr`} />
        <KpiCard icon={evmBase.timeOverrunMonths > 1 ? <TrendingUp size={16} color={C.bad} /> : <CheckCircle2 size={16} color={C.good} />} label="Predicted schedule slip" value={evmBase.timeOverrunMonths > 0 ? `+${evmBase.timeOverrunMonths.toFixed(1)} mo` : "on time"} sub={`forecast finish: month ${evmBase.forecastDuration.toFixed(1)}`} />
        <KpiCard icon={<ShieldAlert size={16} color={riskColor(evmBase.riskLevel)} />} label="Risk score" value={`${Math.round(evmBase.riskScore)}/100`} sub={`${alerts.length} active alert${alerts.length === 1 ? "" : "s"}`} />
      </div>

      <div style={S.panel}>
        <div style={S.panelTitle}>Planned vs. actual vs. predicted physical progress</div>
        <ResponsiveContainer width="100%" height={260}>
          <ComposedChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
            <CartesianGrid stroke={C.grid} strokeDasharray="3 6" vertical={false} />
            <XAxis dataKey="month" tick={{ fill: C.muted, fontSize: 11, fontFamily: "IBM Plex Mono, monospace" }} axisLine={{ stroke: C.grid }} tickLine={false} />
            <YAxis tick={{ fill: C.muted, fontSize: 11, fontFamily: "IBM Plex Mono, monospace" }} axisLine={false} tickLine={false} domain={[0, 100]} />
            <Tooltip contentStyle={{ background: C.panel, border: `1px solid ${C.grid}`, borderRadius: 8, fontSize: 12 }} labelStyle={{ color: C.text }} itemStyle={{ color: C.text }} />
            <ReferenceLine x={`M${project.monthsElapsed}`} stroke={C.grid} strokeDasharray="2 4" />
            <Line dataKey="planned" stroke={C.muted} strokeWidth={2} strokeDasharray="2 3" dot={false} isAnimationActive={false} />
            <Line dataKey="spent" stroke={C.good} strokeWidth={1.5} dot={false} isAnimationActive={false} />
            <Line dataKey="actual" stroke={C.text} strokeWidth={2.5} dot={false} isAnimationActive={false} />
            <Line dataKey="forecast" stroke={C.accent} strokeWidth={2.5} strokeDasharray="6 4" dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
        <div style={S.legendRow}>
          <LegendDot color={C.muted} label="Planned baseline" dashed />
          <LegendDot color={C.text} label="Actual physical progress" />
          <LegendDot color={C.good} label="Cumulative fund utilisation" />
          <LegendDot color={C.accent} label="Predicted (EVM schedule forecast)" dashed />
        </div>
      </div>

      <div style={S.twoCol}>
        <div style={S.panel}>
          <div style={S.panelTitle}><AlertTriangle size={14} color={C.warn} style={{ marginRight: 6, verticalAlign: -2 }} />Early warning alerts</div>
          {alerts.length === 0 && <div style={S.caption}>No active alerts.</div>}
          <div style={S.recList}>
            {alerts.map((a, i) => (
              <div key={i} style={S.recItem}>
                <div style={{ ...S.recBadge, background: sevColor(a.sev) }}>{a.sev}</div>
                <div style={S.recText}>{a.text}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={S.panel}>
          <div style={S.panelTitle}><ListChecks size={14} color={C.accent} style={{ marginRight: 6, verticalAlign: -2 }} />Recommended interventions</div>
          <div style={S.recList}>
            {recommendations.map((r, i) => (
              <div key={i} style={S.recItem}>
                <div style={{ ...S.recBadge, background: sevColor(r.priority) }}>{r.priority}</div>
                <div style={{ flex: 1 }}>
                  <div style={S.recText}>{r.text}</div>
                  <div style={S.recMeta}>{r.impact} · {r.confidence}% confidence</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={S.panel}>
        <div style={S.panelTitle}><SlidersHorizontal size={14} color={C.accent} style={{ marginRight: 6, verticalAlign: -2 }} />What-if analysis</div>
        <div style={S.whatIfGrid}>
          <div style={S.sliderBlock}>
            <div style={S.sliderLabel}>Additional manpower / shifts <span style={S.sliderVal}>+{whatIf.extraManpowerPct}%</span></div>
            <input type="range" min={0} max={50} value={whatIf.extraManpowerPct} onChange={(e) => setWhatIf((w) => ({ ...w, extraManpowerPct: Number(e.target.value) }))} style={S.slider} />
          </div>
          <div style={S.sliderBlock}>
            <div style={S.sliderLabel}>Additional funds released <span style={S.sliderVal}>+{whatIf.extraFundsPct}%</span></div>
            <input type="range" min={0} max={50} value={whatIf.extraFundsPct} onChange={(e) => setWhatIf((w) => ({ ...w, extraFundsPct: Number(e.target.value) }))} style={S.slider} />
          </div>
          <label style={S.checkboxRow}>
            <input type="checkbox" checked={whatIf.resolveBlocker} onChange={(e) => setWhatIf((w) => ({ ...w, resolveBlocker: e.target.checked }))} />
            Resolve land / litigation blocker
          </label>
        </div>

        <div style={S.whatIfCompare}>
          <WhatIfStat label="Health score" before={evmBase.healthScore} after={evmAdjusted.healthScore} suffix="" />
          <WhatIfStat label="Cost overrun" before={evmBase.costOverrunPct} after={evmAdjusted.costOverrunPct} suffix="%" invert />
          <WhatIfStat label="Schedule slip" before={evmBase.timeOverrunMonths} after={evmAdjusted.timeOverrunMonths} suffix=" mo" invert />
          <WhatIfStat label="Risk score" before={Math.round(evmBase.riskScore)} after={Math.round(evmAdjusted.riskScore)} suffix="" invert />
        </div>
        {!isAdjusted && <div style={S.caption}>Move a slider or resolve a blocker to see the projected impact vs. the current baseline.</div>}
      </div>

      <div style={S.twoCol}>
        <div style={S.panel}>
          <div style={S.panelTitle}><Award size={14} color={C.accent} style={{ marginRight: 6, verticalAlign: -2 }} />Contractor record</div>
          <div style={S.contractorHead}>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{contractor.name}</div>
            <Stars value={contractor.rating} />
          </div>
          <div style={S.contractorGrid}>
            <ContractorStat label="Projects completed" value={contractor.projectsCompleted} />
            <ContractorStat label="On-time completion" value={`${contractor.onTimePct}%`} />
            <ContractorStat label="Avg. cost overrun (past)" value={`${contractor.avgCostOverrunPct}%`} />
            <ContractorStat label="Quality score" value={`${contractor.qualityScore}/5`} />
            <ContractorStat label="Safety incidents (3yr)" value={contractor.safetyIncidents} />
          </div>
        </div>

        <div style={S.panel}>
          <div style={S.panelTitle}><Camera size={14} color={C.accent} style={{ marginRight: 6, verticalAlign: -2 }} />Daily progress &amp; photo log</div>
          {logs.length === 0 && <div style={S.caption}>No field submissions yet for this project.</div>}
          <div style={S.logList}>
            {[...logs].reverse().slice(0, 4).map((l, i) => (
              <div key={i} style={{ ...S.logItem, ...(l.anomaly ? S.logItemFlagged : {}) }}>
                {l.photo && <img src={l.photo} alt="site" style={S.logThumb} />}
                <div style={{ flex: 1 }}>
                  <div style={S.logMeta}>{l.date} · claimed {l.claimedPct}%{l.anomaly && <span style={S.logAnomalyTag}>anomaly flagged</span>}</div>
                  {l.remark && <div style={S.logRemark}>{l.remark}</div>}
                </div>
              </div>
            ))}
          </div>
          {canUpload && <button style={S.linkBtn} onClick={onGoUpload}>Go to contractor upload →</button>}
        </div>
      </div>

      <FinancialSummaryPanel project={project} />

      <div style={S.panel}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <div style={S.panelTitle}>Expenditure History</div>
          {canUpload && (
            <div style={{ display: "flex", gap: 10 }}>
              <button style={S.submitBtn} onClick={() => onAddExpenditure(project.id)}>
                <Wallet size={14} style={{ marginRight: 6, verticalAlign: -2 }} />+ Add Expenditure
              </button>
              <button style={S.secondaryBtn} onClick={onGoExpenditure}>View History</button>
            </div>
          )}
        </div>
        <ExpenditureHistoryTable expenses={project.expenses} />
      </div>

      {canVerifyExpense && <PendingFinancialVerification expenses={project.expenses} onVerify={onVerifyExpense} />}
    </>
  );
}

// Authority-only queue: submitted expenditure awaiting a Verify /
// Needs Review decision for this project. Verifying feeds the amount
// into Verified Actual Cost (AC) and, through evaluateProject, into
// CPI/EAC and the risk engine on next render — Needs Review keeps it
// out of AC entirely.
function PendingFinancialVerification({ expenses, onVerify }) {
  const pending = (expenses || []).filter((e) => e.status !== "Verified");
  return (
    <div style={S.panel}>
      <div style={S.panelTitle}><ShieldAlert size={14} color={C.warn} style={{ marginRight: 6, verticalAlign: -2 }} />Pending Financial Verification</div>
      {pending.length === 0 ? (
        <div style={S.caption}>Nothing awaiting financial verification for this project.</div>
      ) : (
        <table style={S.table}>
          <thead>
            <tr>{["Date", "Category", "Amount", "Document", "Status", "Action"].map((h) => <th key={h} style={S.th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {pending.map((e) => (
              <tr key={e.id}>
                <td style={S.td}>{e.date}</td>
                <td style={S.td}>{e.category}</td>
                <td style={S.td}>{formatINR(e.amount)}</td>
                <td style={S.td}>{e.document ? <span style={{ fontSize: 11 }}><FileText size={12} color={C.muted} style={{ marginRight: 4, verticalAlign: -2 }} />{e.document}</span> : <span style={S.tdSub}>—</span>}</td>
                <td style={S.td}><ExpenseStatusPill status={e.status} /></td>
                <td style={S.td}>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button style={S.verifyBtn} onClick={() => onVerify(e.id, "Verified")}><CheckCircle2 size={12} style={{ marginRight: 4, verticalAlign: -2 }} />Verify</button>
                    <button style={S.reviewBtn} onClick={() => onVerify(e.id, "Needs Review")}><XCircle size={12} style={{ marginRight: 4, verticalAlign: -2 }} />Needs Review</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function WhatIfStat({ label, before, after, suffix, invert }) {
  const delta = after - before;
  const improved = invert ? delta < 0 : delta > 0;
  const changed = Math.abs(delta) > 0.05;
  return (
    <div style={S.whatIfStat}>
      <div style={S.whatIfLabel}>{label}</div>
      <div style={S.whatIfValRow}>
        <span style={S.whatIfBefore}>{typeof before === "number" ? before.toFixed(before % 1 === 0 ? 0 : 1) : before}{suffix}</span>
        {changed && (
          <>
            <span style={{ color: C.muted, margin: "0 4px" }}>→</span>
            <span style={{ ...S.whatIfAfter, color: improved ? C.good : C.bad }}>{after.toFixed(after % 1 === 0 ? 0 : 1)}{suffix}</span>
          </>
        )}
      </div>
    </div>
  );
}

function ContractorStat({ label, value }) {
  return (
    <div style={S.cStat}>
      <div style={S.cStatValue}>{value}</div>
      <div style={S.cStatLabel}>{label}</div>
    </div>
  );
}

/* =================================================================
   CONTRACTOR UPLOAD VIEW
================================================================= */

function UploadView({ projects, projectId, setProjectId, logs, loading, onSubmit }) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [claimedPct, setClaimedPct] = useState(50);
  const [remark, setRemark] = useState("");
  const [photoPreview, setPhotoPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (projects.length && !projects.some((p) => p.id === projectId)) {
      setProjectId(projects[0].id);
    }
  }, [projects, projectId, setProjectId]);

  const handlePhoto = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImage(file);
      setPhotoPreview(dataUrl);
    } catch (err) { setError("Could not read that image — try a different file."); }
  };

  const handleSubmit = async () => {
    setSubmitting(true); setError(null);
    try {
      await onSubmit({ date, claimedPct: Number(claimedPct), remark, photo: photoPreview });
      setRemark(""); setPhotoPreview(null);
    } catch (err) { setError("Could not save this entry. Please try again."); }
    setSubmitting(false);
  };

  return (
    <>
      <div style={S.headerRow}>
        <div>
          <div style={S.schemeTitle}>Contractor Field Portal</div>
          <div style={S.schemeMeta}>Submit daily physical progress and site photos. Entries are checked against recent pace and flagged if inconsistent.</div>
        </div>
      </div>

      <div style={S.panel}>
        <div style={S.panelTitle}>Select project</div>
        {projects.length === 0 ? (
          <div style={S.caption}>No projects assigned to your category yet.</div>
        ) : (
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)} style={S.select}>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.district}</option>)}
          </select>
        )}
      </div>

      <div style={S.panel}>
        <div style={S.panelTitle}>Submit today's progress</div>
        <div style={S.uploadGrid}>
          <div style={S.formField}>
            <label style={S.formLabel}>Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={S.input} />
          </div>
          <div style={S.formField}>
            <label style={S.formLabel}>Claimed physical progress <span style={S.sliderVal}>{claimedPct}%</span></label>
            <input type="range" min={0} max={100} value={claimedPct} onChange={(e) => setClaimedPct(e.target.value)} style={S.slider} />
          </div>
          <div style={{ ...S.formField, gridColumn: "1 / -1" }}>
            <label style={S.formLabel}>Remarks</label>
            <textarea value={remark} onChange={(e) => setRemark(e.target.value)} rows={3} placeholder="Work completed today, blockers, material status…" style={S.textarea} />
          </div>
          <div style={{ ...S.formField, gridColumn: "1 / -1" }}>
            <label style={S.formLabel}>Site photo</label>
            <input type="file" accept="image/*" onChange={handlePhoto} style={S.fileInput} />
            {photoPreview && <img src={photoPreview} alt="preview" style={S.uploadPreview} />}
          </div>
        </div>
        {error && <div style={S.errorText}>{error}</div>}
        <button style={S.submitBtn} onClick={handleSubmit} disabled={submitting || projects.length === 0}>
          <UploadCloud size={14} style={{ marginRight: 6, verticalAlign: -2 }} />
          {submitting ? "Submitting…" : "Submit progress entry"}
        </button>
      </div>

      <div style={S.panel}>
        <div style={S.panelTitle}>Recent submissions for this project</div>
        {loading && <div style={S.caption}>Loading saved entries…</div>}
        {!loading && logs.length === 0 && <div style={S.caption}>No entries yet — submit the first one above.</div>}
        <div style={S.logList}>
          {[...logs].reverse().map((l, i) => (
            <div key={i} style={{ ...S.logItem, ...(l.anomaly ? S.logItemFlagged : {}) }}>
              {l.photo && <img src={l.photo} alt="site" style={S.logThumb} />}
              <div style={{ flex: 1 }}>
                <div style={S.logMeta}>{l.date} · claimed {l.claimedPct}%{l.anomaly && <span style={S.logAnomalyTag}>anomaly flagged — recommend field verification</span>}</div>
                {l.remark && <div style={S.logRemark}>{l.remark}</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* =================================================================
   COST & EXPENDITURE — shared pieces used by both the contractor's
   dedicated Expenditure view and the Project Financial Summary shown
   inside ProjectView (to both contractor and authority users).

   Product logic reminder (kept out of the UI text, but true throughout):
     Site photos      -> physical progress evidence
     Financial records-> expenditure (this feature)
     Schedule/baseline-> Planned Value (PV)
     EVM + risk engine-> project health
   A photo never determines how much money was spent — the two systems
   stay separate and are only connected downstream, through EVM/risk.
================================================================= */

function FinancialSummaryPanel({ project }) {
  const budgetRupees = project.budgetCr * 1e7;
  const t = project.expTotals || expenseTotals([]);
  const remaining = budgetRupees - t.verifiedTotal - t.unverifiedTotal;
  const utilizationPct = budgetRupees > 0 ? (t.verifiedTotal / budgetRupees) * 100 : 0;

  return (
    <div style={S.panel}>
      <div style={S.panelTitle}><Wallet size={14} color={C.accent} style={{ marginRight: 6, verticalAlign: -2 }} />Project Financial Summary</div>
      <div style={S.finSummaryGrid}>
        <FinStat label="Approved Budget" value={`₹${project.budgetCr} cr`} />
        <FinStat label="Verified Actual Expenditure" value={formatINR(t.verifiedTotal)} color={C.good} />
        <FinStat label="Pending Expenditure" value={formatINR(t.unverifiedTotal)} color={C.warn} />
        <FinStat label="Remaining Budget" value={formatINR(Math.max(0, remaining))} />
        <FinStat label="Budget Utilization" value={`${utilizationPct.toFixed(1)}%`} color={utilizationPct > 90 ? C.bad : C.text} />
      </div>
      <CategoryBreakdown byCategory={t.byCategory} total={t.submittedTotal} />
      <CostProgressMismatch physicalProgressPct={project.evm.actualPct} utilizationPct={utilizationPct} />
    </div>
  );
}

function FinStat({ label, value, color }) {
  return (
    <div style={S.cStat}>
      <div style={{ ...S.cStatValue, color: color || C.text }}>{value}</div>
      <div style={S.cStatLabel}>{label}</div>
    </div>
  );
}

function CategoryBreakdown({ byCategory, total }) {
  return (
    <div style={S.categoryBreakdownRow}>
      {EXPENSE_CATEGORIES.map((cat) => (
        <div key={cat} style={S.categoryBreakdownItem}>
          <div style={S.categoryBreakdownLabel}>{cat}</div>
          <div style={S.categoryBreakdownValue}>{formatINR(byCategory[cat])}</div>
        </div>
      ))}
      <div style={{ ...S.categoryBreakdownItem, borderLeft: `1px solid ${C.grid}`, paddingLeft: 14 }}>
        <div style={S.categoryBreakdownLabel}>Total</div>
        <div style={{ ...S.categoryBreakdownValue, fontWeight: 700 }}>{formatINR(total)}</div>
      </div>
    </div>
  );
}

// Neutral-wording warning: flags a gap between what's been verified as
// spent and what physical progress has actually been reported, without
// ever asserting fraud or wrongdoing on the contractor's part.
function CostProgressMismatch({ physicalProgressPct, utilizationPct }) {
  const gap = utilizationPct - physicalProgressPct;
  if (gap <= 15) return null;
  return (
    <div style={S.mismatchBanner}>
      <AlertTriangle size={15} color={C.bad} style={{ flexShrink: 0, marginTop: 1 }} />
      <div>
        <div style={S.mismatchTitle}>Cost–Progress Mismatch — Review Required</div>
        <div style={S.mismatchText}>
          Verified expenditure ({utilizationPct.toFixed(0)}%) is significantly higher than reported physical progress ({physicalProgressPct.toFixed(0)}%). Inconsistency detected — review recommended.
        </div>
      </div>
    </div>
  );
}

function ExpenseStatusPill({ status }) {
  const color = status === "Verified" ? C.good : status === "Needs Review" ? C.bad : C.warn;
  const Icon = status === "Verified" ? CheckCircle2 : status === "Needs Review" ? XCircle : Clock;
  return (
    <span style={{ ...S.pill2, background: color, display: "inline-flex", alignItems: "center", gap: 4 }}>
      <Icon size={11} />{status}
    </span>
  );
}

function ExpenditureHistoryTable({ expenses }) {
  if (!expenses || expenses.length === 0) {
    return <div style={S.caption}>No expenditure submitted yet — use "+ Add Expenditure" above.</div>;
  }
  return (
    <table style={S.table}>
      <thead>
        <tr>
          {["Date", "Category", "Description", "Amount", "Document", "Status"].map((h) => (
            <th key={h} style={S.th}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {[...expenses].reverse().map((e) => (
          <tr key={e.id} style={{ cursor: "default" }}>
            <td style={S.td}>{e.date}</td>
            <td style={S.td}>{e.category}</td>
            <td style={S.td}>
              <div>{e.description}</div>
              {e.vendor && <div style={S.tdSub}>{e.vendor}</div>}
            </td>
            <td style={S.td}>{formatINR(e.amount)}</td>
            <td style={S.td}>
              {e.document ? (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11 }}>
                  <FileText size={12} color={C.muted} />{e.document}
                </span>
              ) : (
                <span style={S.tdSub}>—</span>
              )}
            </td>
            <td style={S.td}><ExpenseStatusPill status={e.status} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* =================================================================
   CONTRACTOR — DEDICATED COST & EXPENDITURE VIEW
================================================================= */

function ExpenditureView({ projects, projectId, setProjectId, loading, onAddExpenditure }) {
  useEffect(() => {
    if (projects.length && !projects.some((p) => p.id === projectId)) {
      setProjectId(projects[0].id);
    }
  }, [projects, projectId, setProjectId]);

  const project = projects.find((p) => p.id === projectId);

  return (
    <>
      <div style={S.headerRow}>
        <div>
          <div style={S.schemeTitle}>Cost &amp; Expenditure</div>
          <div style={S.schemeMeta}>Submit material, labour, equipment and other project expenditure for authority verification.</div>
        </div>
      </div>

      <div style={S.panel}>
        <div style={S.panelTitle}>Select project</div>
        {projects.length === 0 ? (
          <div style={S.caption}>No projects assigned to your category yet.</div>
        ) : (
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)} style={S.select}>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.district}</option>)}
          </select>
        )}
      </div>

      {project && (
        <>
          <FinancialSummaryPanel project={project} />

          <div style={S.panel}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
              <div style={S.panelTitle}>Expenditure History</div>
              <button style={S.submitBtn} onClick={() => onAddExpenditure(project.id)}>
                <Wallet size={14} style={{ marginRight: 6, verticalAlign: -2 }} />+ Add Expenditure
              </button>
            </div>
            {loading ? <div style={S.caption}>Loading saved expenditure…</div> : <ExpenditureHistoryTable expenses={project.expenses} />}
          </div>
        </>
      )}
    </>
  );
}

/* =================================================================
   ADD EXPENDITURE MODAL
================================================================= */

function AddExpenditureModal({ projects, projectId, onCancel, onSubmit }) {
  const [pid, setPid] = useState(projectId);
  const [category, setCategory] = useState("Material");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [vendor, setVendor] = useState("");
  const [documentName, setDocumentName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  const handleFile = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const okType = /\.(pdf|jpg|jpeg|png)$/i.test(file.name);
    if (!okType) { setError("Only PDF, JPG or PNG files are accepted."); return; }
    setError(null);
    setDocumentName(file.name); // prototype: filename only, no backend to store the binary
  };

  const handleSubmit = async () => {
    if (!amount || Number(amount) <= 0) { setError("Enter an amount greater than zero."); return; }
    if (!description.trim()) { setError("Add a short description."); return; }
    setSubmitting(true); setError(null);
    try {
      await onSubmit(pid, { category, description: description.trim(), amount: Number(amount), date, vendor: vendor.trim(), document: documentName || null });
      setDone(true);
    } catch (err) { setError("Could not submit this expenditure. Please try again."); setSubmitting(false); }
  };

  return (
    <div style={S.modalOverlay} onClick={onCancel}>
      <div style={S.modalCard} onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div style={S.modalConfirm}>
            <CheckCircle2 size={28} color={C.good} />
            <div style={S.modalConfirmText}>Expenditure submitted successfully and sent for verification.</div>
            <button style={S.submitBtn} onClick={onCancel}>Done</button>
          </div>
        ) : (
          <>
            <div style={S.modalHeader}>
              <div style={S.panelTitle}>💰 Add Expenditure</div>
              <button style={S.modalCloseBtn} onClick={onCancel} aria-label="Close"><X size={16} color={C.muted} /></button>
            </div>

            {projects.length > 1 && (
              <div style={{ ...S.formField, marginBottom: 12 }}>
                <label style={S.formLabel}>Project</label>
                <select value={pid} onChange={(e) => setPid(e.target.value)} style={S.select}>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            )}

            <div style={S.uploadGrid}>
              <div style={S.formField}>
                <label style={S.formLabel}>Expense Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} style={S.select}>
                  {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div style={S.formField}>
                <label style={S.formLabel}>Amount (₹)</label>
                <input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 1850000" style={S.input} />
              </div>
              <div style={{ ...S.formField, gridColumn: "1 / -1" }}>
                <label style={S.formLabel}>Description</label>
                <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Cement & aggregate supply — March batch" style={S.input} />
              </div>
              <div style={S.formField}>
                <label style={S.formLabel}>Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={S.input} />
              </div>
              <div style={S.formField}>
                <label style={S.formLabel}>Vendor / Resource</label>
                <input type="text" value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="Supplier, labour contractor, equipment vendor…" style={S.input} />
              </div>
              <div style={{ ...S.formField, gridColumn: "1 / -1" }}>
                <label style={S.formLabel}>Upload Supporting Document</label>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFile} style={S.fileInput} />
                {documentName && (
                  <div style={{ fontSize: 11.5, color: C.text, marginTop: 4 }}>
                    <FileText size={12} color={C.muted} style={{ marginRight: 4, verticalAlign: -2 }} />📎 {documentName}
                  </div>
                )}
              </div>
            </div>

            {error && <div style={S.errorText}>{error}</div>}

            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <button style={S.secondaryBtn} onClick={onCancel}>Cancel</button>
              <button style={S.submitBtn} onClick={handleSubmit} disabled={submitting}>
                {submitting ? "Submitting…" : "Submit for Verification"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* =================================================================
   SMALL PRESENTATIONAL PIECES
================================================================= */

function KpiCard({ icon, label, value, sub }) {
  return (
    <div style={S.kpiCard}>
      <div style={S.kpiIcon}>{icon}</div>
      <div>
        <div style={S.kpiValue}>{value}</div>
        <div style={S.kpiLabel}>{label}</div>
        <div style={S.kpiSub}>{sub}</div>
      </div>
    </div>
  );
}

function SummaryPill({ icon, label, value, color }) {
  return (
    <div style={S.pill}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>{icon}<span style={S.pillLabel}>{label}</span></div>
      <span style={{ ...S.pillValue, color }}>{value}</span>
    </div>
  );
}

function LegendDot({ color, label, dashed }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: C.muted, fontFamily: "IBM Plex Sans, sans-serif" }}>
      <span style={{ width: 14, height: dashed ? 2 : 8, background: color, borderRadius: dashed ? 0 : 8 }} />
      {label}
    </div>
  );
}

function Stars({ value, small }) {
  const filled = Math.round(value);
  return (
    <div style={{ display: "flex", gap: 1, alignItems: "center" }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} size={small ? 11 : 14} color={C.accent} fill={i < filled ? C.accent : "none"} />
      ))}
      <span style={{ fontSize: small ? 10.5 : 12, color: C.muted, marginLeft: 4 }}>{value.toFixed(1)}</span>
    </div>
  );
}

function HeroIllustration() {
  return (
    <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" style={S.heroSvg}>
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBEFDD" />
          <stop offset="100%" stopColor="#F3D9AE" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="1200" height="260" fill="url(#skyGrad)" />
      <circle cx="1080" cy="60" r="46" fill="#F6C878" opacity="0.8" />
      {[[40, 150, 46, 90], [96, 120, 60, 120], [168, 165, 40, 75], [980, 140, 50, 100], [1040, 110, 44, 130], [900, 168, 36, 72]].map(([x, y, w, h], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} fill="#3A4152" opacity="0.16" rx="2" />
      ))}
      <rect x="0" y="214" width="1200" height="46" fill="#2B3242" opacity="0.85" />
      {Array.from({ length: 14 }).map((_, i) => (
        <rect key={i} x={20 + i * 90} y="235" width="42" height="6" rx="3" fill="#F2F4F8" opacity="0.7" />
      ))}
      {[220, 300, 700, 780, 860].map((x, i) => (
        <g key={i}><rect x={x} y="196" width="4" height="18" fill="#6B5238" /><circle cx={x + 2} cy="192" r="12" fill="#4C8C6B" opacity="0.75" /></g>
      ))}
      <g stroke="#2B3242" strokeWidth="3" fill="none" opacity="0.55">
        <line x1="470" y1="214" x2="470" y2="60" />
        <line x1="470" y1="66" x2="600" y2="66" />
        <line x1="470" y1="66" x2="440" y2="96" />
        <line x1="560" y1="66" x2="560" y2="110" strokeDasharray="4 4" />
        <line x1="470" y1="130" x2="500" y2="130" />
      </g>
      <g transform="translate(150,40) rotate(18)" opacity="0.5">
        <path d="M0 6 L34 0 L40 6 L34 12 L20 10 L10 16 L4 14 L10 8 Z" fill="#2B3242" />
      </g>
      <rect x="0" y="0" width="1200" height="260" fill="#121826" opacity="0.12" />
    </svg>
  );
}

/* =================================================================
   DESIGN TOKENS
================================================================= */

const C = {
  bg: "#F2F4F8", panel: "#FFFFFF", panel2: "#FBFCFE", grid: "#E2E6EF",
  text: "#121826", muted: "#6B7385", accent: "#C46A1D", accentDim: "#EBD3B2",
  good: "#0E8F82", warn: "#C46A1D", bad: "#D14343",
};

const FONT_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');`;

const S = {
  wrap: { background: C.bg, color: C.text, fontFamily: "IBM Plex Sans, sans-serif", minHeight: "100%", width: "100%" },
  topbar: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", borderBottom: `1px solid ${C.grid}` },
  topbarLeft: { display: "flex", alignItems: "center", gap: 10 },
  topbarTitle: { fontFamily: "Space Grotesk, sans-serif", fontWeight: 700, fontSize: 14, letterSpacing: "0.06em" },
  topbarSub: { fontSize: 11, color: C.muted, marginLeft: 4 },
  topbarRight: { display: "flex", alignItems: "center", gap: 10 },
  clock: { fontFamily: "IBM Plex Mono, monospace", fontSize: 12, color: C.muted },
  roleBadge: { fontSize: 11, color: C.text, background: C.panel2, border: `1px solid ${C.grid}`, borderRadius: 7, padding: "4px 9px", display: "flex", alignItems: "center" },
  logoutBtn: { display: "flex", alignItems: "center", background: "none", border: `1px solid ${C.grid}`, borderRadius: 7, padding: "5px 10px", fontSize: 11.5, color: C.muted, cursor: "pointer" },

  hero: { position: "relative", width: "100%", height: 200, overflow: "hidden", borderBottom: `1px solid ${C.grid}` },
  heroSvg: { width: "100%", height: "100%", display: "block" },
  heroCard: { position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", background: "rgba(18,24,38,0.68)", borderRadius: 12, padding: "16px 28px", maxWidth: 620, textAlign: "center" },
  heroEyebrow: { fontFamily: "IBM Plex Mono, monospace", fontSize: 11, letterSpacing: "0.1em", color: "#F0B36A", textTransform: "uppercase", marginBottom: 6 },
  heroTitle: { fontFamily: "Space Grotesk, sans-serif", fontSize: 20, fontWeight: 600, color: "#FFFFFF", lineHeight: 1.25 },
  heroSub: { fontSize: 12, color: "rgba(255,255,255,0.8)", marginTop: 7, lineHeight: 1.4 },
  heroArrow: { position: "absolute", top: "50%", transform: "translateY(-50%)", background: "rgba(18,24,38,0.35)", border: "none", borderRadius: "50%", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" },
  heroDots: { position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 6 },
  heroDot: { width: 7, height: 7, borderRadius: "50%", border: "none", cursor: "pointer", padding: 0 },

  body: { display: "flex", minHeight: 700 },
  sidebar: { width: 250, borderRight: `1px solid ${C.grid}`, padding: "18px 14px", flexShrink: 0 },
  navBtn: { display: "block", width: "100%", textAlign: "left", background: "transparent", border: "none", borderRadius: 8, padding: "9px 10px", marginBottom: 4, cursor: "pointer", fontSize: 12.5, fontWeight: 500, color: C.text },
  navBtnActive: { background: C.panel, boxShadow: `inset 3px 0 0 ${C.accent}` },
  sidebarLabel: { fontSize: 10, letterSpacing: "0.08em", color: C.muted, marginBottom: 10, fontFamily: "IBM Plex Mono, monospace" },

  projBtn: { display: "flex", alignItems: "flex-start", gap: 8, width: "100%", textAlign: "left", background: "transparent", border: "none", borderRadius: 8, padding: "8px 10px", marginBottom: 3, cursor: "pointer" },
  projBtnActive: { background: C.panel, boxShadow: `inset 3px 0 0 ${C.accent}` },
  projBtnText: { fontSize: 12, color: C.text, fontWeight: 500, lineHeight: 1.3 },
  projBtnMeta: { fontSize: 10, color: C.muted, marginTop: 2 },
  riskDot: { width: 8, height: 8, borderRadius: "50%", marginTop: 4, flexShrink: 0 },

  pill: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 10px", background: C.panel, borderRadius: 7, marginBottom: 6 },
  pillLabel: { fontSize: 11, color: C.muted },
  pillValue: { fontFamily: "IBM Plex Mono, monospace", fontWeight: 600, fontSize: 13 },
  pill2: { fontSize: 11, fontWeight: 700, color: "#fff", borderRadius: 5, padding: "3px 9px", fontFamily: "IBM Plex Mono, monospace" },

  main: { flex: 1, padding: "20px 26px", overflow: "hidden" },
  headerRow: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 },
  schemeTitle: { fontFamily: "Space Grotesk, sans-serif", fontSize: 22, fontWeight: 600 },
  schemeMeta: { fontSize: 12, color: C.muted, marginTop: 5, display: "flex", alignItems: "center" },
  backLink: { background: "none", border: "none", color: C.muted, fontSize: 12, cursor: "pointer", padding: 0, marginBottom: 12 },

  kpiRow: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 16 },
  kpiCard: { background: C.panel, borderRadius: 10, padding: "14px 14px", display: "flex", gap: 10, border: `1px solid ${C.grid}` },
  kpiIcon: { marginTop: 2 },
  kpiValue: { fontFamily: "Space Grotesk, sans-serif", fontSize: 22, fontWeight: 600, lineHeight: 1.1 },
  kpiLabel: { fontSize: 11.5, color: C.text, marginTop: 3 },
  kpiSub: { fontSize: 10.5, color: C.muted, marginTop: 2 },

  panel: { background: C.panel2, border: `1px solid ${C.grid}`, borderRadius: 12, padding: "16px 18px", marginBottom: 16 },
  panelTitle: { fontSize: 12.5, fontWeight: 600, color: C.text, marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.03em" },
  legendRow: { display: "flex", gap: 16, marginTop: 8, flexWrap: "wrap" },
  caption: { fontSize: 10.5, color: C.muted, marginTop: 8, lineHeight: 1.4 },

  twoCol: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 },

  recList: { display: "flex", flexDirection: "column", gap: 10, maxHeight: 260, overflowY: "auto" },
  recItem: { display: "flex", gap: 10, background: C.panel, borderRadius: 8, padding: "10px 12px" },
  recBadge: { fontSize: 10, fontWeight: 700, color: "#FFFFFF", borderRadius: 5, padding: "2px 7px", height: "fit-content", fontFamily: "IBM Plex Mono, monospace" },
  recText: { fontSize: 12, lineHeight: 1.45, color: C.text },
  recMeta: { fontSize: 10.5, color: C.muted, marginTop: 5 },

  table: { width: "100%", borderCollapse: "collapse" },
  th: { textAlign: "left", fontSize: 10.5, color: C.muted, textTransform: "uppercase", letterSpacing: "0.03em", padding: "6px 8px", borderBottom: `1px solid ${C.grid}` },
  tr: { cursor: "pointer" },
  td: { padding: "9px 8px", fontSize: 12, borderBottom: `1px solid ${C.grid}`, verticalAlign: "top" },
  tdSub: { fontSize: 10.5, color: C.muted, marginTop: 2 },
  badgeSoft: { fontFamily: "IBM Plex Mono, monospace", fontWeight: 700, fontSize: 13 },

  whatIfGrid: { display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 20, alignItems: "end", marginBottom: 14 },
  sliderBlock: { display: "flex", flexDirection: "column", gap: 6 },
  sliderLabel: { fontSize: 11.5, color: C.text },
  sliderVal: { color: C.accent, fontFamily: "IBM Plex Mono, monospace", fontWeight: 600, marginLeft: 4 },
  slider: { width: "100%" },
  checkboxRow: { display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: C.text, whiteSpace: "nowrap" },

  whatIfCompare: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, borderTop: `1px solid ${C.grid}`, paddingTop: 14 },
  whatIfStat: {},
  whatIfLabel: { fontSize: 10.5, color: C.muted, marginBottom: 4 },
  whatIfValRow: { display: "flex", alignItems: "baseline", fontFamily: "IBM Plex Mono, monospace" },
  whatIfBefore: { fontSize: 15, fontWeight: 600, color: C.text },
  whatIfAfter: { fontSize: 15, fontWeight: 700 },

  contractorHead: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  contractorGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  cStat: { background: C.panel, borderRadius: 8, padding: "8px 10px" },
  cStatValue: { fontFamily: "IBM Plex Mono, monospace", fontWeight: 600, fontSize: 14 },
  cStatLabel: { fontSize: 10.5, color: C.muted, marginTop: 2 },

  logList: { display: "flex", flexDirection: "column", gap: 8, maxHeight: 280, overflowY: "auto" },
  logItem: { display: "flex", gap: 10, background: C.panel, borderRadius: 8, padding: "8px 10px", border: "1px solid transparent" },
  logItemFlagged: { border: `1px solid ${C.bad}` },
  logThumb: { width: 48, height: 48, objectFit: "cover", borderRadius: 6, flexShrink: 0 },
  logMeta: { fontSize: 11, fontWeight: 600, color: C.text },
  logRemark: { fontSize: 11, color: C.muted, marginTop: 3, lineHeight: 1.4 },
  logAnomalyTag: { color: C.bad, marginLeft: 8, fontWeight: 700 },
  linkBtn: { background: "none", border: "none", color: C.accent, fontSize: 11.5, fontWeight: 600, cursor: "pointer", padding: 0, marginTop: 8 },

  select: { width: "100%", padding: "9px 10px", borderRadius: 8, border: `1px solid ${C.grid}`, background: C.panel, fontSize: 12.5, color: C.text, fontFamily: "IBM Plex Sans, sans-serif" },
  uploadGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 },
  formField: { display: "flex", flexDirection: "column", gap: 6 },
  formLabel: { fontSize: 11.5, color: C.text, fontWeight: 500 },
  input: { padding: "8px 10px", borderRadius: 7, border: `1px solid ${C.grid}`, fontSize: 12.5, fontFamily: "IBM Plex Sans, sans-serif" },
  textarea: { padding: "8px 10px", borderRadius: 7, border: `1px solid ${C.grid}`, fontSize: 12.5, fontFamily: "IBM Plex Sans, sans-serif", resize: "vertical" },
  fileInput: { fontSize: 12 },
  uploadPreview: { width: 100, height: 100, objectFit: "cover", borderRadius: 8, marginTop: 8 },
  submitBtn: { display: "flex", alignItems: "center", background: C.accent, color: "#fff", border: "none", borderRadius: 8, padding: "10px 16px", fontSize: 12.5, fontWeight: 600, cursor: "pointer", marginTop: 14 },
  errorText: { color: C.bad, fontSize: 11.5, marginTop: 10 },

  footnote: { fontSize: 10.5, color: C.muted, textAlign: "center", marginTop: 4, paddingTop: 12, borderTop: `1px solid ${C.grid}` },

  /* ---- login screen ---- */
  loginScreen: { minHeight: "100%", width: "100%", display: "flex", flexDirection: "column" },
  loginHero: { position: "relative", width: "100%", height: 190, overflow: "hidden", borderBottom: `1px solid ${C.grid}` },
  loginHeroOverlay: { position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, textAlign: "center" },
  loginHeroTitle: { fontFamily: "Space Grotesk, sans-serif", fontWeight: 700, fontSize: 19, letterSpacing: "0.06em", color: "#FFFFFF", marginTop: 4 },
  loginHeroSub: { fontSize: 11.5, color: "rgba(255,255,255,0.82)" },
  loginCardWrap: { flex: 1, display: "flex", justifyContent: "center", padding: "36px 20px" },
  loginCard: { width: "100%", maxWidth: 620, background: C.panel, border: `1px solid ${C.grid}`, borderRadius: 14, padding: "30px 34px", height: "fit-content" },
  loginStepLabel: { fontSize: 10.5, letterSpacing: "0.08em", color: C.accent, fontFamily: "IBM Plex Mono, monospace", marginBottom: 8, textTransform: "uppercase" },
  loginTitle: { fontFamily: "Space Grotesk, sans-serif", fontSize: 22, fontWeight: 600 },
  loginSub: { fontSize: 12.5, color: C.muted, marginTop: 6, marginBottom: 20, lineHeight: 1.4 },
  roleGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 },
  roleCard: { display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6, textAlign: "left", background: C.panel2, border: `1.5px solid ${C.grid}`, borderRadius: 10, padding: "16px 16px", cursor: "pointer" },
  roleCardActive: { borderColor: C.accent, background: "#FBF0E2" },
  roleCardTitle: { fontSize: 13.5, fontWeight: 600, color: C.text, marginTop: 4 },
  roleCardDesc: { fontSize: 11, color: C.muted, lineHeight: 1.4 },
  categoryGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, margin: "6px 0 22px" },
  categoryCard: { display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6, textAlign: "left", background: C.panel2, border: `1.5px solid ${C.grid}`, borderRadius: 10, padding: "14px 14px", cursor: "pointer" },
  categoryCardActive: { borderColor: C.accent, background: "#FBF0E2" },
  categoryCardTitle: { fontSize: 12.5, fontWeight: 600, color: C.text, marginTop: 2 },
  categoryCardDesc: { fontSize: 10.5, color: C.muted, lineHeight: 1.35 },
  loginBtnRow: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  loginContinueBtn: { display: "inline-flex", alignItems: "center", background: C.accent, color: "#fff", border: "none", borderRadius: 8, padding: "10px 18px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" },
  loginBackBtn: { display: "inline-flex", alignItems: "center", background: "none", border: "none", color: C.muted, fontSize: 12, cursor: "pointer", padding: 0 },
  btnDisabled: { opacity: 0.45, cursor: "not-allowed" },

  /* ---- category dashboard ---- */
  categoryProjectGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 },
  categoryProjectCard: { textAlign: "left", background: C.panel, border: `1px solid ${C.grid}`, borderRadius: 10, padding: "12px 14px", cursor: "pointer" },
  categoryProjectHead: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  categoryProjectName: { fontSize: 12.5, fontWeight: 600, color: C.text, lineHeight: 1.3 },
  categoryProjectFoot: { display: "flex", justifyContent: "space-between", fontSize: 10.5, color: C.muted, marginTop: 8, fontFamily: "IBM Plex Mono, monospace" },

  /* ---- cost & expenditure ---- */
  secondaryBtn: { display: "flex", alignItems: "center", background: "none", color: C.text, border: `1px solid ${C.grid}`, borderRadius: 8, padding: "10px 16px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" },

  costCardRow: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 12 },
  costCardStat: { background: C.panel, borderRadius: 8, padding: "10px 12px", border: `1px solid ${C.grid}` },
  costCardLabel: { fontSize: 10.5, color: C.muted },
  costCardValue: { fontFamily: "IBM Plex Mono, monospace", fontWeight: 700, fontSize: 15, marginTop: 3 },

  finSummaryGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, marginBottom: 12 },

  categoryBreakdownRow: { display: "flex", gap: 18, flexWrap: "wrap", paddingTop: 12, marginTop: 4, borderTop: `1px solid ${C.grid}` },
  categoryBreakdownItem: { minWidth: 90 },
  categoryBreakdownLabel: { fontSize: 10.5, color: C.muted },
  categoryBreakdownValue: { fontFamily: "IBM Plex Mono, monospace", fontSize: 13, marginTop: 3, color: C.text },

  mismatchBanner: { display: "flex", gap: 10, background: "#FBEAEA", border: `1px solid ${C.bad}`, borderRadius: 8, padding: "10px 12px", marginTop: 14 },
  mismatchTitle: { fontSize: 12, fontWeight: 700, color: C.bad },
  mismatchText: { fontSize: 11.5, color: C.text, marginTop: 3, lineHeight: 1.45 },

  verifyBtn: { display: "flex", alignItems: "center", background: C.good, color: "#fff", border: "none", borderRadius: 6, padding: "5px 9px", fontSize: 11, fontWeight: 600, cursor: "pointer" },
  reviewBtn: { display: "flex", alignItems: "center", background: "none", color: C.bad, border: `1px solid ${C.bad}`, borderRadius: 6, padding: "5px 9px", fontSize: 11, fontWeight: 600, cursor: "pointer" },

  modalOverlay: { position: "fixed", inset: 0, background: "rgba(18,24,38,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, zIndex: 100 },
  modalCard: { width: "100%", maxWidth: 560, maxHeight: "88vh", overflowY: "auto", background: C.panel, borderRadius: 14, border: `1px solid ${C.grid}`, padding: "22px 24px" },
  modalHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 },
  modalCloseBtn: { background: "none", border: "none", cursor: "pointer", padding: 4 },
  modalConfirm: { display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 12, padding: "20px 10px" },
  modalConfirmText: { fontSize: 13.5, color: C.text, lineHeight: 1.5 },
};
