import { RULES, BELL } from "./config.js";

// كل الحسابات بتوقيت الرياض (UTC+3 بدون توقيت صيفي)
const OFFSET = 3 * 3600 * 1000;

export function riyadh(ms = Date.now()) {
  const d = new Date(ms + OFFSET);
  const date = d.toISOString().slice(0, 10);
  return {
    date,
    dow: d.getUTCDay(), // 0=الأحد
    min: d.getUTCHours() * 60 + d.getUTCMinutes(),
    hhmm: fmtMin(d.getUTCHours() * 60 + d.getUTCMinutes())
  };
}

export function fmtMin(m) {
  const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, "0");
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}:${mm} ${h < 12 ? "ص" : "م"}`;
}

export const DAY_NAMES = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

export function isWeekend(dow) { return RULES.weekend.includes(dow); }

// أثر الاستئذانات المعتمدة على يوم (leaves: الاستئذانات المعتمدة لنفس المعلم ونفس اليوم)
export const MAX_LEAVE_MIN = 120;
export function leaveEffect(leaves = []) {
  const e = { lateAllow: 0, earlyAllow: 0, absentOk: false };
  leaves.forEach(l => {
    const m = Math.min(MAX_LEAVE_MIN, Math.max(0, Number(l.minutes) || 0));
    if (l.type === "late") e.lateAllow = Math.max(e.lateAllow, m);
    if (l.type === "early") e.earlyAllow = Math.max(e.earlyAllow, m);
    if (l.type === "absent") e.absentOk = true;
  });
  return e;
}

// حالة بصمة الحضور (lateAllow: دقايق استئذان التأخير المعتمد)
export function inStatus(min, lateAllow = 0) {
  if (min <= RULES.onTimeUntil) return { code: "present", label: "حاضر", late: 0 };
  const allowed = RULES.onTimeUntil + lateAllow;
  if (lateAllow && min <= allowed) return { code: "present", label: "حاضر (استئذان معتمد)", late: 0, excused: min - RULES.onTimeUntil };
  if (min <= Math.max(RULES.absentAfter, allowed)) return { code: "late", label: "متأخر", late: min - allowed };
  return { code: "absent", label: "غائب (بعد الحصة الأولى)", late: min - allowed };
}

// حالة بصمة الانصراف (earlyAllow: دقايق استئذان الانصراف المبكر المعتمد)
export function outStatus(min, earlyAllow = 0) {
  if (min >= RULES.checkoutFrom) return { code: "complete", label: "يوم مكتمل", short: 0 };
  if (earlyAllow && min >= RULES.checkoutFrom - earlyAllow) return { code: "complete", label: "يوم مكتمل (استئذان معتمد)", short: 0 };
  return { code: "incomplete", label: "يوم غير مكتمل", short: RULES.checkoutFrom - earlyAllow - min };
}

// ملخص يوم معلم من سجلاته (records: بصمات ذلك اليوم، approvals: قرارات اعتماد البصمات، leaves: استئذانات معتمدة لنفس اليوم)
export function summarizeDay(records, approvalsById = {}, leaves = []) {
  const eff = leaveEffect(leaves);
  const valid = records.filter(r => {
    if (r.method !== "pending") return true;
    const a = approvalsById[r.id];
    return a && a.decision === "approved";
  });
  const pending = records.filter(r => r.method === "pending" && !approvalsById[r.id]);
  const ins = valid.filter(r => r.type === "in").sort((a, b) => a.ms - b.ms);
  const outs = valid.filter(r => r.type === "out").sort((a, b) => b.ms - a.ms);
  const first = ins[0], last = outs[0];
  const res = { in: null, out: null, pending: pending.length, color: "red", label: "غائب", leave: eff };
  if (first) res.in = { ...inStatus(riyadh(first.ms).min, eff.lateAllow), time: riyadh(first.ms).hhmm, method: first.method };
  if (last) res.out = { ...outStatus(riyadh(last.ms).min, eff.earlyAllow), time: riyadh(last.ms).hhmm, method: last.method };
  if (res.in) {
    res.color = res.in.code === "present" ? "green" : res.in.code === "late" ? "yellow" : "red";
    res.label = res.in.label + (res.in.late && res.in.code === "late" ? ` ${res.in.late} د` : "");
  } else if (pending.length) {
    res.color = "orange"; res.label = "يحتاج اعتماد";
  } else if (eff.absentOk) {
    res.color = "blue"; res.label = "غياب بإذن معتمد";
  }
  return res;
}

// يجمع الاستئذانات المعتمدة: { "uid|date": [leave,...] }
export function approvedLeavesIndex(leaves, decisions) {
  const idx = {};
  leaves.forEach(l => { const d = decisions[l.id]; if (d && d.decision === "approved") (idx[l.uid + "|" + l.date] ||= []).push(l); });
  return idx;
}

export function periodNow(min) {
  return BELL.findIndex(([s, e]) => min >= s && min < e);
}

// ---------- مراجعة المدير لكل يوم (لا تغيّر البصمات الأصلية) ----------
export const REVIEW_OPTS = {
  valid:    { label: "صحيح كما هو",               color: null },
  inSchool: { label: "حضر في المدرسة (يوم حضوري)", color: "green" },
  techIssue:{ label: "خلل تقني (يُحتسب حاضر في الموعد)", color: "green", final: "حاضر في الموعد (خلل تقني)" },
  partial:  { label: "يوم ناقص (غاب عن حصص)",       color: "yellow" },
  excused:  { label: "غياب بعذر / مهمة رسمية",      color: "blue" },
  absent:   { label: "غائب (البصمة غير معتمدة)",    color: "red" }
};

// يطبّق قرار المراجعة على ملخص اليوم ويرجّع النتيجة النهائية للتقارير
export function applyReview(s, rv) {
  if (!rv || !REVIEW_OPTS[rv.status]) return { ...s, final: s.label, finalColor: s.color, reviewed: false };
  const o = REVIEW_OPTS[rv.status];
  return { ...s, final: rv.status === "valid" ? s.label : (o.final || o.label), finalColor: o.color || s.color, reviewed: true, review: rv };
}
