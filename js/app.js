import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, updatePassword,
  sendPasswordResetEmail, createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc, collection, query, where, getDocs,
  onSnapshot, serverTimestamp, arrayUnion, deleteField
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getMessaging, getToken, onMessage, isSupported } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js";

import { firebaseConfig, VAPID_KEY, ADMIN_UID, FACE_CHECK_URL, RULES, BELL, POLICY_TEXT } from "./config.js?v=12";
import { riyadh, fmtMin, DAY_NAMES, isWeekend, inStatus, outStatus, summarizeDay, periodNow, approvedLeavesIndex, MAX_LEAVE_MIN, REVIEW_OPTS, applyReview } from "./rules.js?v=14";
import { initI18n } from "./i18n.js?v=14";
import { loadFace, captureLive } from "./face.js?v=8";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $app = document.getElementById("app");
initI18n();

let me = null;       // Firebase user
let profile = null;  // users/{uid}
let unsubs = [];
let deferredInstall = null;

window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredInstall = e; });
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000 && profile && profile.role === "teacher" && false && !document.querySelector(".modal")) {
    teacherFlow();
  }
});

// ---------- أدوات ----------
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isAdminUser = u => !!u && u.uid === ADMIN_UID;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
function clearSubs() { unsubs.forEach(u => u()); unsubs = []; }
function toast(msg, kind = "") {
  const t = document.createElement("div");
  t.className = `toast ${kind}`; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 4500);
}
function header(sub = "") {
  return `<header class="top">
    <img src="assets/shield.png" alt="" class="shield">
    <div class="brand"><b data-en="Hader">حاضر</b><small>مدارس القيادة العالمية – قسم البنين</small></div>
    <button class="ghost small lang" id="langBtn" type="button">EN</button>
    ${me ? `<button class="ghost small" id="logout">خروج</button>` : ""}
  </header>${sub ? `<div class="subhead">${sub}</div>` : ""}`;
}
function bindLogout() {
  const b = document.getElementById("logout");
  if (b) b.onclick = async () => { clearSubs(); await signOut(auth); };
}
function errMsg(e) {
  const c = e?.code || "";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found")) return "الإيميل أو كلمة المرور غير صحيحة.";
  if (c.includes("too-many-requests")) return "محاولات كتير. استنى شوية وجرّب تاني.";
  if (c.includes("network")) return "مفيش اتصال بالإنترنت.";
  if (c.includes("permission-denied")) return "العملية غير مسموحة (خارج وقت البصمة أو الحساب غير مفعّل).";
  if (c.includes("email-already-in-use")) return "الإيميل ده عليه حساب بالفعل.";
  if (c.includes("weak-password")) return "كلمة المرور لازم تكون 6 حروف أو أكتر.";
  return e?.message || "حصل خطأ غير متوقع.";
}
const tsMs = v => (v && v.toMillis ? v.toMillis() : 0);
function deviceId() {
  try {
    let id = localStorage.getItem("haderDevice");
    if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)); localStorage.setItem("haderDevice", id); }
    return id;
  } catch (e) { return "unknown"; }
}
const DEV = deviceId();
function deviceLabel() {
  const ua = navigator.userAgent;
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? (ua.match(/Android[^;)]*;\s*([^;)]+)/)?.[1] || "Android") : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : "جهاز";
  return `${os}${standalone ? " (التطبيق)" : " (المتصفح)"}`;
}

// ---------- التنقل: زر الرجوع ----------
let viewOpen = false;
function openView(title, html) {
  viewOpen = true;
  history.pushState({ hv: 1 }, "");
  $app.innerHTML = `<div class="viewbar no-print"><button id="vback" class="primary">→ رجوع</button><b>${esc(title)}</b><button id="vprint" class="secondary">طباعة / حفظ PDF</button></div><div class="printable">${html}</div>`;
  document.getElementById("vback").onclick = () => history.back();
  document.getElementById("vprint").onclick = () => window.print();
  window.scrollTo(0, 0);
}
window.addEventListener("popstate", e => {
  if (viewOpen) { viewOpen = false; if (profile && isAdminUser(me)) paintAdmin(); return; }
  if (profile && isAdminUser(me) && e.state && e.state.tab) { adminTab = e.state.tab; paintAdmin(); }
});

// ---------- تسجيل الدخول ----------
function renderLogin() {
  $app.innerHTML = `${header()}
  <main class="card narrow">
    <h1>تسجيل الدخول</h1>
    <label>الإيميل<input id="em" type="email" autocomplete="username" dir="ltr" placeholder="name@lis.edu.sa"></label>
    <label>كلمة المرور<input id="pw" type="password" autocomplete="current-password" dir="ltr"></label>
    <button id="go" class="primary big">دخول</button>
    <button id="forgot" class="link">نسيت كلمة المرور؟</button>
    <p class="foot">مدارس القيادة العالمية – قسم البنين · Britus Education</p>
  </main>`;
  const em = document.getElementById("em"), pw = document.getElementById("pw");
  document.getElementById("go").onclick = async () => {
    try { await signInWithEmailAndPassword(auth, em.value.trim(), pw.value); }
    catch (e) { toast(errMsg(e), "bad"); }
  };
  pw.onkeydown = e => { if (e.key === "Enter") document.getElementById("go").click(); };
  document.getElementById("forgot").onclick = async () => {
    if (!em.value.trim()) return toast("اكتب إيميلك الأول.");
    try { await sendPasswordResetEmail(auth, em.value.trim()); toast("اتبعتلك رسالة لتغيير كلمة المرور على الإيميل.", "good"); }
    catch (e) { toast(errMsg(e), "bad"); }
  };
}

// ---------- بوابة التطبيق ----------
onAuthStateChanged(auth, async user => {
  clearSubs();
  me = user; profile = null;
  if (!user) return renderLogin();
  $app.innerHTML = `${header()}<main class="card narrow"><p class="center">جارٍ التحميل…</p></main>`;
  try {
    const ref = doc(db, "users", user.uid);
    let snap = await getDoc(ref);
    if (isAdminUser(user)) {
      if (!snap.exists()) {
        await setDoc(ref, { role: "admin", name: "د. عمرو علاء", email: user.email.toLowerCase(), createdAt: serverTimestamp() });
        snap = await getDoc(ref);
      }
      profile = { id: user.uid, ...snap.data() };
      if (profile.mustChangePassword) return renderChangePassword();
      return renderAdmin();
    }
    if (!snap.exists() || snap.data().active === false) {
      $app.innerHTML = `${header()}<main class="card narrow"><h1>الحساب غير مفعّل</h1><p>تواصل مع مدير قسم البنين لتفعيل حسابك.</p></main>`;
      return bindLogout();
    }
    profile = { id: user.uid, ...snap.data() };
    teacherFlow();
  } catch (e) {
    $app.innerHTML = `${header()}<main class="card narrow"><h1>حصل خطأ</h1><p>${esc(errMsg(e))}</p></main>`;
    bindLogout();
  }
});

// ================= المعلم =================
const inAppBrowser = /FBAN|FBAV|Instagram|Line\/|Snapchat|; wv\)/i.test(navigator.userAgent);

function renderOpenInBrowser() {
  $app.innerHTML = `${header()}
  <main class="card narrow">
    <h1>افتح «حاضر» من ${isIOS ? "Safari" : "Chrome"}</h1>
    <p>إنت فاتح اللينك من جوه تطبيق تاني، والكاميرا والإشعارات مش بتشتغل كده.</p>
    <ol class="steps">
      <li>اضغط على النقاط ⋮ أو زر المشاركة فوق.</li>
      <li>اختار <b>«فتح في ${isIOS ? "Safari" : "Chrome"}»</b> (Open in ${isIOS ? "Safari" : "Chrome"}).</li>
      <li>${isIOS ? "ضيفه للشاشة الرئيسية من زر المشاركة ⬆️." : "اضغط «تثبيت التطبيق» أو ⋮ ← «إضافة إلى الشاشة الرئيسية»."}</li>
    </ol>
  </main>`;
  bindLogout();
}

function teacherFlow() {
  if (inAppBrowser) return renderOpenInBrowser();
  if (isIOS && !standalone) return renderInstallGate();
  if (profile.mustChangePassword) return renderChangePassword();
  if (!profile.consentAt) return renderConsent();
  if (!profile.faceEnrolledAt && !profile.faceDescriptor) return renderEnroll();
  checkDevice();
  renderTeacherHome();
}

let deviceChecked = false;
async function checkDevice() {
  if (deviceChecked) return; deviceChecked = true;
  try {
    if (!profile.deviceId) {
      await updateDoc(doc(db, "users", me.uid), { deviceId: DEV, deviceLabel: deviceLabel() });
      profile.deviceId = DEV;
    } else if (profile.deviceId !== DEV) {
      await addDoc(collection(db, "deviceAlerts"), {
        uid: me.uid, name: profile.name, email: profile.email, deviceId: DEV, device: deviceLabel(),
        ua: navigator.userAgent.slice(0, 160), date: riyadh().date, at: serverTimestamp()
      });
    }
  } catch (e) { console.warn(e); }
}

function renderInstallGate() {
  $app.innerHTML = `${header()}
  <main class="card narrow">
    <h1>ثبّت «حاضر» على الشاشة الرئيسية</h1>
    <p>على الآيفون لازم تضيف التطبيق للشاشة الرئيسية عشان الإشعارات والبصمة تشتغل صح:</p>
    <ol class="steps">
      <li>اضغط زر <b>المشاركة</b> <span class="ico">⬆️</span> تحت في Safari.</li>
      <li>انزل واختار <b>إضافة إلى الشاشة الرئيسية</b> (Add to Home Screen).</li>
      <li>اضغط <b>إضافة</b>، وافتح «حاضر» من أيقونته على الشاشة.</li>
    </ol>
    <p class="note">لازم تكون فاتح اللينك من Safari نفسه، ونظام iOS 16.4 أو أحدث.</p>
  </main>`;
  bindLogout();
}

function renderChangePassword() {
  $app.innerHTML = `${header("أول دخول")}
  <main class="card narrow">
    <h1>اختار كلمة مرور جديدة</h1>
    <p>كلمة المرور اللي وصلتك مؤقتة. اختار كلمة مرور خاصة بيك (8 حروف أو أكتر).</p>
    <label>كلمة المرور الجديدة<input id="p1" type="password" dir="ltr" autocomplete="new-password"></label>
    <label>اكتبها تاني<input id="p2" type="password" dir="ltr" autocomplete="new-password"></label>
    <button id="save" class="primary big">حفظ</button>
  </main>`;
  bindLogout();
  document.getElementById("save").onclick = async () => {
    const a = document.getElementById("p1").value, b = document.getElementById("p2").value;
    if (a.length < 8) return toast("كلمة المرور لازم تكون 8 حروف أو أكتر.", "bad");
    if (a !== b) return toast("الكلمتين مش زي بعض.", "bad");
    try {
      await updatePassword(me, a);
      await updateDoc(doc(db, "users", me.uid), { mustChangePassword: false });
      profile.mustChangePassword = false;
      toast("تم حفظ كلمة المرور.", "good");
      isAdminEmail(me.email) ? renderAdmin() : teacherFlow();
    } catch (e) { toast(errMsg(e), "bad"); }
  };
}

function renderConsent() {
  $app.innerHTML = `${header("سياسة الاستخدام والخصوصية")}
  <main class="card">
    <h1>قبل ما نبدأ</h1>
    <ul class="policy">${POLICY_TEXT.map(p => `<li>${esc(p)}</li>`).join("")}</ul>
    <label class="check"><input type="checkbox" id="ok"> قرأت السياسة وأوافق على استخدام بصمة الوجه لإثبات حضوري.</label>
    <button id="agree" class="primary big" disabled>موافق</button>
  </main>`;
  bindLogout();
  const ok = document.getElementById("ok"), btn = document.getElementById("agree");
  ok.onchange = () => { btn.disabled = !ok.checked; };
  btn.onclick = async () => {
    try {
      await updateDoc(doc(db, "users", me.uid), { consentAt: serverTimestamp() });
      profile.consentAt = true;
      teacherFlow();
    } catch (e) { toast(errMsg(e), "bad"); }
  };
}

function faceModal(title) {
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = `<div class="sheet">
    <h2>${esc(title)}</h2>
    <div class="cam"><video playsinline muted autoplay></video><div class="ring"></div></div>
    <div class="say">جارٍ تجهيز الكاميرا…</div>
    <div class="bar"><span></span></div>
    <button class="ghost cancel">إلغاء</button>
  </div>`;
  document.body.appendChild(m);
  const ui = {
    el: m,
    video: m.querySelector("video"),
    say: t => { m.querySelector(".say").textContent = t; },
    progress: p => { m.querySelector(".bar span").style.width = `${Math.round(p * 100)}%`; },
    close: () => m.remove()
  };
  return ui;
}

// التحقق من بصمة الوجه على السيرفر
async function faceServer(op, descs, type) {
  const idToken = await me.getIdToken();
  let r;
  try {
    r = await fetch(FACE_CHECK_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ op, type, idToken, descs: descs.map(d => Array.from(d, x => Math.round(x * 1e6) / 1e6)), device: deviceLabel(), deviceId: DEV }) });
    r = await r.json();
  } catch (e) { throw new Error("مفيش اتصال بالإنترنت."); }
  if (r.ok) return r;
  const M = { nomatch: "الوش مش مطابق للبصمة المسجلة.", weekend: "اليوم إجازة.", early: "البصمة بتفتح الساعة 6:00 صباحًا.", closed: "وقت البصمة انتهى لليوم.",
    inactive: "الحساب غير مفعّل", exists: "بصمة الوجه متسجلة بالفعل.", auth: "حصل خطأ غير متوقع.", bad: "ما قدرناش نلتقط وشك بوضوح. قرّب الجوال وخلّي النور قدام وشك وجرّب تاني." };
  throw new Error(M[r.code] || "حصل خطأ غير متوقع.");
}

function renderEnroll() {
  $app.innerHTML = `${header("تسجيل بصمة الوجه")}
  <main class="card narrow">
    <h1>سجّل بصمة الوجه</h1>
    <p>الخطوة دي بتتعمل <b>مرة واحدة بس</b>. بص للكاميرا مباشرة، والتطبيق هيلتقط وشك لوحده في ثواني.</p>
    <ul class="tips"><li>النور يكون قدام وشك مش وراك.</li><li>شيل النضارة الشمس أو الكمامة.</li><li>امسك الجوال قدام وشك على مسافة دراع تقريبًا.</li></ul>
    <button id="start" class="primary big">ابدأ التسجيل</button>
  </main>`;
  bindLogout();
  loadFace().catch(() => {});
  document.getElementById("start").onclick = async () => {
    const ui = faceModal("تسجيل بصمة الوجه");
    let cancelled = false;
    ui.el.querySelector(".cancel").onclick = () => { cancelled = true; ui.close(); };
    try {
      ui.say("جارٍ تحميل نظام التعرف على الوجه…");
      const descs = await captureLive(ui, 3);
      if (cancelled) return;
      await faceServer("enroll", descs);
      if (!profile.deviceId) profile.deviceId = DEV;
      profile.faceEnrolledAt = true;
      ui.close();
      toast("تم تسجيل بصمة الوجه بنجاح.", "good");
      teacherFlow();
    } catch (e) {
      if (!cancelled) { ui.close(); toast(errMsg(e), "bad"); }
    }
  };
}

let failCount = { in: 0, out: 0 };

async function myRecords() {
  const snap = await getDocs(query(collection(db, "attendance"), where("uid", "==", me.uid)));
  const recs = snap.docs.map(d => ({ id: d.id, ...d.data(), ms: tsMs(d.data().at) }));
  const apSnap = await getDocs(query(collection(db, "approvals"), where("uid", "==", me.uid)));
  const approvals = {};
  apSnap.docs.forEach(d => { approvals[d.data().attendanceId] = d.data(); });
  const lvSnap = await getDocs(query(collection(db, "leaves"), where("uid", "==", me.uid)));
  const leaves = lvSnap.docs.map(d => ({ id: d.id, ...d.data(), ms: tsMs(d.data().at) })).sort((a, b) => b.ms - a.ms);
  const decisions = {};
  try {
    const dcSnap = await getDocs(query(collection(db, "leaveDecisions"), where("uid", "==", me.uid)));
    dcSnap.docs.forEach(d => { decisions[d.id] = d.data(); });
  } catch (e) { /* قبل نشر القواعد */ }
  return { recs, approvals, leaves, decisions, lvIdx: approvedLeavesIndex(leaves, decisions) };
}

async function renderTeacherHome() {
  const now = riyadh();
  const { recs, approvals, leaves, decisions, lvIdx } = await myRecords();
  const today = recs.filter(r => r.date === now.date);
  const sum = summarizeDay(today, approvals, lvIdx[me.uid + "|" + now.date]);
  const hasIn = today.some(r => r.type === "in");
  const weekend = isWeekend(now.dow);
  const mySched = (profile.schedule || []).map(x => [x.d, x.p, x.c, x.s]).filter(r => r[0] === now.dow).sort((a, b) => a[1] - b[1]);
  const cur = periodNow(now.min);

  // آخر 14 يوم
  const byDate = {};
  recs.forEach(r => { (byDate[r.date] ||= []).push(r); });
  const days = Object.keys(byDate).sort().reverse().slice(0, 14);

  const notifOk = ("Notification" in window) && Notification.permission === "granted" && (profile.fcmTokens || []).length > 0;
  const todo = [];
  if (!standalone) todo.push(`<li><span>📲 ثبّت «حاضر» على الشاشة الرئيسية</span>${deferredInstall ? `<button class="primary small" id="todoInstall">تثبيت</button>` : `<small>${isIOS ? "Safari ← زر المشاركة ⬆️ ← إضافة إلى الشاشة الرئيسية" : "Chrome ← ⋮ ← إضافة إلى الشاشة الرئيسية"}</small>`}</li>`);
  if (!notifOk) todo.push(`<li><span>🔔 فعّل الإشعارات عشان توصلك مواعيد حصصك</span><button class="primary small" id="todoNotif">تفعيل</button></li>`);
  $app.innerHTML = `${header(`${DAY_NAMES[now.dow]} ${now.date}`)}
  <main class="stack">
    ${todo.length ? `<section class="card todo"><h2>📌 مطلوب منك</h2><ul class="todolist">${todo.join("")}</ul></section>` : ""}
    <section class="card hello">
      <h1>أهلًا أ. ${esc(profile.name)}</h1>
      <div class="status ${sum.color}">
        <div><span>الحضور</span><b>${sum.in ? `${sum.in.time} · ${esc(sum.in.label)}${sum.in.code === "late" ? ` ${sum.in.late} د` : ""}` : sum.pending ? "يحتاج اعتماد" : sum.leave.absentOk ? "غياب بإذن معتمد" : "لم يُسجَّل"}</b></div>
        <div><span>الانصراف</span><b>${sum.out ? `${sum.out.time} · ${esc(sum.out.label)}` : "لم يُسجَّل"}</b></div>
      </div>
      ${weekend && !RULES.testOpenAllDay ? `<p class="note">اليوم إجازة نهاية الأسبوع.</p>` : `
      <div class="actions">
        <button id="pin" class="primary huge" ${hasIn ? "disabled" : ""}>${hasIn ? "✓ تم تسجيل الحضور" : "تسجيل الحضور"}</button>
        <button id="pout" class="maroon huge" ${!hasIn && !sum.pending ? "disabled" : ""}>تسجيل الانصراف</button>
      </div>
      <p class="hint">البصمة تُفتح 6:00 ص · التأخير بعد 6:30 ص · الانصراف من 1:30 م</p>`}
    </section>

    <section class="card" id="notifCard"></section>

    <section class="card">
      <h2>حصصك النهارده</h2>
      ${mySched.length ? `<ul class="periods">${mySched.map(r => {
        const [s, e] = BELL[r[1] - 1];
        return `<li class="${cur === r[1] - 1 ? "now" : ""}"><b>الحصة ${r[1]}</b><span>${fmtMin(s)} – ${fmtMin(e)}</span><span>${esc(r[2])} · ${esc(r[3])}</span></li>`;
      }).join("")}</ul>` : `<p class="muted">مفيش حصص مسجلة النهارده.</p>`}
    </section>

    <section class="card" id="leaveCard">
      <h2>طلب استئذان</h2>
      <p class="note">أي استئذان لازم <b>موافقة مدير المدرسة</b> من داخل التطبيق، والمدة <b>ما تزيدش عن ساعتين</b>. لو اتوافق على استئذان التأخير، التأخير الصباحي بيتمسح في حدود مدة الاستئذان.</p>
      <label>نوع الطلب<select id="ltype"><option value="late">تأخير صباحي</option><option value="early">انصراف مبكر</option><option value="absent">غياب يوم</option></select></label>
      <label>التاريخ<input id="ldate" type="date" value="${now.date}" min="${now.date}"></label>
      <label id="ltimeL"><span id="ltimeT">هوصل الساعة</span><input id="ltime" type="time" value="07:30" step="300"></label>
      <p class="hint" id="ldur"></p>
      <label>السبب<textarea id="lreason" rows="2" placeholder="اكتب السبب باختصار"></textarea></label>
      <button id="lsend" class="secondary big">إرسال الطلب لمدير المدرسة</button>
      ${leaves.length ? `<h3>طلباتي</h3><table class="tbl"><thead><tr><th>التاريخ</th><th>النوع</th><th>المدة</th><th>الحالة</th></tr></thead><tbody>
      ${leaves.slice(0, 10).map(l => { const d = decisions[l.id]; return `<tr><td>${esc(l.date)}</td><td>${LEAVE_TYPES[l.type] || l.type}</td><td>${leaveSpan(l)}</td><td class="${d ? (d.decision === "approved" ? "c-green" : "c-red") : "c-orange"}">${d ? (d.decision === "approved" ? "✓ موافق عليه" : "✗ مرفوض") : "⏳ في انتظار الموافقة"}</td></tr>`; }).join("")}
      </tbody></table>` : ""}
    </section>

    <section class="card">
      <h2>سجلي (آخر 14 يوم)</h2>
      ${days.length ? `<table class="tbl"><thead><tr><th>التاريخ</th><th>الحضور</th><th>الانصراف</th></tr></thead><tbody>
      ${days.map(d => { const s = summarizeDay(byDate[d], approvals, lvIdx[me.uid + "|" + d]); return `<tr><td>${d}</td><td class="c-${s.color}">${s.in ? `${s.in.time}<br><small>${esc(s.in.label)}</small>` : s.pending ? "يحتاج اعتماد" : "—"}</td><td>${s.out ? `${s.out.time}<br><small>${esc(s.out.label)}</small>` : "—"}</td></tr>`; }).join("")}
      </tbody></table>` : `<p class="muted">لسه مفيش بصمات.</p>`}
    </section>
  </main>`;
  bindLogout();
  renderNotifCard();
  const ti = document.getElementById("todoInstall");
  if (ti) ti.onclick = async () => { deferredInstall.prompt(); deferredInstall = null; };
  const tn = document.getElementById("todoNotif");
  if (tn) tn.onclick = async () => { await enableNotifications(); renderTeacherHome(); };
  if (!weekend || RULES.testOpenAllDay) {
    document.getElementById("pin").onclick = () => punch("in");
    document.getElementById("pout").onclick = () => punch("out");
  }
  const lt = document.getElementById("ltype"), ltime = document.getElementById("ltime");
  const lInfo = () => {
    const type = lt.value, t = ltime.value ? Number(ltime.value.slice(0, 2)) * 60 + Number(ltime.value.slice(3, 5)) : null;
    document.getElementById("ltimeL").style.display = type === "absent" ? "none" : "";
    document.getElementById("ltimeT").textContent = type === "late" ? "هوصل الساعة" : "همشي الساعة";
    let minutes = 0, err = "";
    if (type === "late") { minutes = t - RULES.onTimeUntil; if (t == null || minutes <= 0) err = "وقت الوصول لازم يكون بعد 6:30 ص."; }
    if (type === "early") { minutes = RULES.checkoutFrom - t; if (t == null || minutes <= 0) err = "وقت الانصراف لازم يكون قبل 1:30 م."; }
    if (!err && minutes > MAX_LEAVE_MIN) err = "مدة الاستئذان ما تزيدش عن ساعتين.";
    document.getElementById("ldur").innerHTML = type === "absent" ? "" : err ? `<span class="c-red">${err}</span>` : `مدة الاستئذان: <b>${minutes} دقيقة</b>`;
    return { type, time: type === "absent" ? null : t, minutes: type === "absent" ? 0 : minutes, err: type === "absent" ? "" : err };
  };
  lt.onchange = () => { ltime.value = lt.value === "late" ? "07:30" : "12:30"; lInfo(); };
  ltime.oninput = lInfo; lInfo();
  document.getElementById("lsend").onclick = async () => {
    const reason = document.getElementById("lreason").value.trim();
    const info = lInfo();
    if (info.err) return toast(info.err, "bad");
    if (!reason) return toast("اكتب السبب.", "bad");
    const btn = document.getElementById("lsend"); btn.disabled = true;
    try {
      const data = { uid: me.uid, name: profile.name, email: profile.email, type: info.type, date: document.getElementById("ldate").value, minutes: info.minutes, reason, at: serverTimestamp() };
      if (info.time != null) data.time = info.time;
      await addDoc(collection(db, "leaves"), data);
      toast("تم إرسال الطلب لمدير المدرسة. هيوصلك إشعار بالرد.", "good");
      renderTeacherHome();
    } catch (e) { btn.disabled = false; toast(errMsg(e), "bad"); }
  };
}

function leaveSpan(l) {
  if (l.type === "absent") return "يوم كامل";
  if (l.type === "late") return `لحد ${fmtMin(l.time ?? (RULES.onTimeUntil + (l.minutes || 0)))} (${l.minutes || 0} د)`;
  return `من ${fmtMin(l.time ?? (RULES.checkoutFrom - (l.minutes || 0)))} (${l.minutes || 0} د)`;
}

async function punch(type) {
  const now = riyadh();
  if (!RULES.testOpenAllDay) {
    if (isWeekend(now.dow)) return toast("اليوم إجازة.", "bad");
    if (now.min < RULES.openMin) return toast("البصمة بتفتح الساعة 6:00 صباحًا.", "bad");
    if (now.min > RULES.closeMin) return toast("وقت البصمة انتهى لليوم.", "bad");
  }
  if (type === "out" && now.min < RULES.checkoutFrom && !RULES.testOpenAllDay &&
      !confirmBox(`لسه بدري على الانصراف (من 1:30). لو كملت هيتسجل يوم غير مكتمل. تكمل؟`)) return;

  const ui = faceModal(type === "in" ? "بصمة الحضور" : "بصمة الانصراف");
  let cancelled = false;
  ui.el.querySelector(".cancel").onclick = () => { cancelled = true; ui.close(); };
  try {
    ui.say("جارٍ تحميل نظام التعرف على الوجه…");
    const descs = await captureLive(ui, 2);
    if (cancelled) return;
    await faceServer("punch", descs, type);
    failCount[type] = 0;
    ui.close();
    toast(type === "in" ? "تم تسجيل حضورك ✓" : "تم تسجيل انصرافك ✓", "good");
    renderTeacherHome();
  } catch (e) {
    if (cancelled) return;
    ui.close();
    failCount[type]++;
    const left = RULES.maxFaceAttempts - failCount[type];
    if (left > 0) return toast(`${errMsg(e)} (باقي ${left} محاولة)`, "bad");
    offerPending(type, errMsg(e));
  }
}

function confirmBox(text) {
  // نافذة تأكيد داخل الصفحة بدل confirm() — نسخة متزامنة بسيطة
  return window.confirm(text);
}

function offerPending(type, lastErr) {
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = `<div class="sheet">
    <h2>البصمة فشلت 3 مرات</h2>
    <p>${esc(lastErr)}</p>
    <p>تقدر تسجّل ${type === "in" ? "الحضور" : "الانصراف"} بحالة <b>«يحتاج اعتماد»</b>، وهيراجعه مدير القسم.</p>
    <label>سبب مختصر (اختياري)<input id="pr" placeholder="مثلًا: الإضاءة ضعيفة"></label>
    <button class="primary big" id="pok">سجّل بحالة يحتاج اعتماد</button>
    <button class="ghost" id="pno">إلغاء</button>
  </div>`;
  document.body.appendChild(m);
  m.querySelector("#pno").onclick = () => m.remove();
  m.querySelector("#pok").onclick = async () => {
    try {
      await addDoc(collection(db, "attendance"), {
        uid: me.uid, name: profile.name, email: profile.email, type, date: riyadh().date,
        at: serverTimestamp(), method: "pending", attempts: RULES.maxFaceAttempts,
        note: m.querySelector("#pr").value.trim().slice(0, 200), device: deviceLabel(), deviceId: DEV, otherDevice: !!(profile.deviceId && profile.deviceId !== DEV)
      });
      failCount[type] = 0;
      m.remove();
      toast("اتسجل وفي انتظار الاعتماد.", "good");
      renderTeacherHome();
    } catch (e) { toast(errMsg(e), "bad"); }
  };
}

async function renderNotifCard() {
  const el = document.getElementById("notifCard");
  if (!el) return;
  const supported = await isSupported().catch(() => false);
  if (!supported) {
    el.innerHTML = `<h2>الإشعارات</h2><p class="muted">${isIOS ? "الإشعارات بتشتغل بس لما «حاضر» يكون مضاف للشاشة الرئيسية وiOS 16.4 أو أحدث." : "المتصفح ده مش بيدعم الإشعارات. افتح التطبيق من Chrome."}</p>`;
    return;
  }
  const on = Notification.permission === "granted" && (profile.fcmTokens || []).length;
  el.innerHTML = `<h2>الإشعارات</h2>
    <p>${on ? "✓ الإشعارات شغالة: هيوصلك تنبيه قبل بداية كل حصة وقبل نهايتها بـ 5 دقايق." : "فعّل الإشعارات عشان يوصلك تنبيه قبل بداية كل حصة وقبل نهايتها بـ 5 دقايق."}</p>
    ${deferredInstall && !standalone ? `<button id="inst" class="secondary">ثبّت «حاضر» على الشاشة الرئيسية</button>` : ""}
    <button id="enN" class="${on ? "ghost" : "primary"}">${on ? "تحديث الإشعارات" : "تفعيل الإشعارات"}</button>`;
  const inst = document.getElementById("inst");
  if (inst) inst.onclick = async () => { deferredInstall.prompt(); deferredInstall = null; inst.remove(); };
  document.getElementById("enN").onclick = enableNotifications;
}

async function enableNotifications() {
  try {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return toast("لازم تسمح بالإشعارات من إعدادات الجوال.", "bad");
    const reg = await navigator.serviceWorker.register("./firebase-messaging-sw.js");
    const messaging = getMessaging(app);
    const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg });
    if (!token) throw new Error("ما قدرناش نفعّل الإشعارات.");
    await updateDoc(doc(db, "users", me.uid), { fcmTokens: arrayUnion(token) });
    profile.fcmTokens = [...(profile.fcmTokens || []), token];
    onMessage(messaging, p => toast(`${p.data?.title || p.notification?.title || "حاضر"}: ${p.data?.body || p.notification?.body || ""}`));
    toast("تم تفعيل الإشعارات ✓", "good");
    renderNotifCard();
  } catch (e) { toast(errMsg(e), "bad"); }
}

// ================= المدير =================
const LEAVE_TYPES = { late: "تأخير صباحي", early: "انصراف مبكر", absent: "غياب يوم" };
let adminTab = "today";
let A = { users: [], today: [], approvals: {}, approvalsList: [], holidays: [], devAlerts: [], leaves: [], decisions: {}, lvIdx: {}, reviews: {}, viewDate: null, dayRecs: [], recDays: {}, edits: {} };

function renderAdmin() {
  clearSubs();
  history.replaceState({ tab: adminTab }, "");
  const now = riyadh();
  unsubs.push(onSnapshot(query(collection(db, "users"), where("role", "==", "teacher")), s => {
    A.users = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.name || "").localeCompare(b.name || "", "ar"));
    paintAdmin();
  }, e => toast(errMsg(e), "bad")));
  unsubs.push(onSnapshot(query(collection(db, "attendance"), where("date", "==", now.date)), s => {
    A.today = s.docs.map(d => ({ id: d.id, ...d.data(), ms: tsMs(d.data().at) }));
    paintAdmin();
  }, e => toast(errMsg(e), "bad")));
  unsubs.push(onSnapshot(collection(db, "approvals"), s => {
    A.approvals = {}; A.approvalsList = s.docs.map(d => ({ id: d.id, ...d.data() }));
    A.approvalsList.forEach(a => { A.approvals[a.attendanceId] = a; });
    paintAdmin();
  }));
  unsubs.push(onSnapshot(query(collection(db, "deviceAlerts"), where("date", "==", now.date)), s => {
    A.devAlerts = s.docs.map(d => ({ id: d.id, ...d.data(), ms: tsMs(d.data().at) })).sort((a, b) => b.ms - a.ms);
    if (adminTab === "today") paintAdmin();
  }, () => {}));
  const reLv = () => { A.lvIdx = approvedLeavesIndex(A.leaves, A.decisions); paintAdmin(); };
  unsubs.push(onSnapshot(collection(db, "leaves"), s => {
    A.leaves = s.docs.map(d => ({ id: d.id, ...d.data(), ms: tsMs(d.data().at) })).sort((a, b) => b.ms - a.ms); reLv();
  }, () => {}));
  unsubs.push(onSnapshot(collection(db, "leaveDecisions"), s => {
    A.decisions = {}; s.docs.forEach(d => { A.decisions[d.id] = d.data(); }); reLv();
  }, () => {}));
  unsubs.push(onSnapshot(collection(db, "reviews"), s => {
    A.reviews = {}; s.docs.forEach(d => { A.reviews[d.id] = d.data(); });
    if (adminTab === "today") paintAdmin();
  }, () => {}));
  loadRecDays();
  unsubs.push(onSnapshot(collection(db, "holidays"), s => {
    A.holidays = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.id.localeCompare(b.id));
    if (adminTab === "holidays") paintAdmin();
  }));
  paintAdmin();
}

function adminShell(body) {
  const tabs = [["today", "متابعة اليوم"], ["approvals", "الاعتماد"], ["leaves", "الاستئذان"], ["reports", "التقارير"], ["teachers", "المعلمون"], ["holidays", "الإجازات"]];
  const pend = Object.values(A.today).filter(r => r.method === "pending" && !A.approvals[r.id]).length;
  const lvPend = A.leaves.filter(l => !A.decisions[l.id]).length;
  $app.innerHTML = `${header(`لوحة المدير · ${DAY_NAMES[riyadh().dow]} ${riyadh().date}`)}
  <nav class="tabs">${tabs.map(([k, l]) => `<button data-t="${k}" class="${adminTab === k ? "on" : ""}">${l}${k === "approvals" && pend ? ` <i>${pend}</i>` : ""}${k === "leaves" && lvPend ? ` <i>${lvPend}</i>` : ""}</button>`).join("")}</nav>
  <main class="stack wide">${body}</main>`;
  bindLogout();
  document.querySelectorAll(".tabs button").forEach(b => b.onclick = () => { adminTab = b.dataset.t; history.pushState({ tab: adminTab }, ""); paintAdmin(); });
}

function paintAdmin() {
  if (!profile || !isAdminUser(me) || viewOpen) return;
  if (adminTab === "today") return paintToday();
  if (adminTab === "approvals") return paintApprovals();
  if (adminTab === "leaves") return paintLeaves();
  if (adminTab === "reports") return paintReports();
  if (adminTab === "teachers") return paintTeachers();
  if (adminTab === "holidays") return paintHolidays();
}

function dayRows(records, users, date = riyadh().date) {
  return users.map(u => {
    const recs = records.filter(r => r.uid === u.id);
    return { u, s: applyReview(summarizeDay(recs, A.approvals, A.lvIdx[u.id + "|" + date]), A.reviews[u.id + "_" + date]) };
  });
}

// أيام العمل اللي فيها بصمات (لحساب الأيام اللي محتاجة مراجعة)
async function loadRecDays() {
  try {
    const snap = await getDocs(collection(db, "attendance"));
    A.recDays = {};
    snap.docs.forEach(d => { const x = d.data(); if (x.date) A.recDays[x.date] = true; });
    if (adminTab === "today") paintAdmin();
  } catch (e) {}
}

// أيام العمل من أول يوم فيه بصمات لحد النهارده، وعدد المعلمين اللي لسه ما اتراجعوش
function pendingReviewDays() {
  const days = Object.keys(A.recDays).sort();
  if (!days.length) return [];
  const today = riyadh().date, out = [];
  const users = A.users.filter(u => u.active !== false);
  for (let d = new Date(days[0] + "T00:00:00Z"); d <= new Date(today + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + 1)) {
    const date = d.toISOString().slice(0, 10);
    if (isWeekend(d.getUTCDay()) || A.holidays.some(h => h.id === date)) continue;
    const n = users.filter(u => !A.reviews[u.id + "_" + date] && !(u.createdAt && riyadh(tsMs(u.createdAt)).date > date)).length;
    if (n) out.push({ date, n });
  }
  return out;
}

function addDays(date, n) {
  const d = new Date(date + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
}

async function setViewDate(date) {
  const today = riyadh().date;
  if (!date || date > today) date = today;
  A.viewDate = date === today ? null : date;
  A.edits = {};
  if (A.viewDate) {
    try {
      const snap = await getDocs(query(collection(db, "attendance"), where("date", "==", date)));
      A.dayRecs = snap.docs.map(d => ({ id: d.id, ...d.data(), ms: tsMs(d.data().at) }));
    } catch (e) { A.dayRecs = []; toast(errMsg(e), "bad"); }
  }
  paintAdmin();
}

async function saveReview(u, date, status, note) {
  if (!REVIEW_OPTS[status]) { toast("اختار نتيجة المراجعة الأول.", "bad"); return false; }
  try {
    await setDoc(doc(db, "reviews", u.id + "_" + date), { uid: u.id, name: u.name || "", date, status, note: (note || "").trim().slice(0, 300), by: me.email, at: serverTimestamp() });
    logAdmin("review:" + status, u.id + "_" + date);
    return true;
  } catch (e) { toast(errMsg(e), "bad"); return false; }
}

function paintToday() {
  const now = riyadh();
  const date = A.viewDate || now.date, isToday = !A.viewDate;
  const dow = new Date(date + "T00:00:00Z").getUTCDay();
  const holiday = A.holidays.find(h => h.id === date);
  const rows = dayRows(isToday ? A.today : A.dayRecs, A.users.filter(u => u.active !== false && !(u.createdAt && riyadh(tsMs(u.createdAt)).date > date)), date);
  const count = c => rows.filter(r => r.s.finalColor === c).length;
  const pend = pendingReviewDays();
  const reviewedN = rows.filter(r => r.s.reviewed).length;
  const opt = (v, cur) => `<option value="${v}" ${v === cur ? "selected" : ""}>${REVIEW_OPTS[v].label}</option>`;
  adminShell(`
  <section class="card">
    <div class="row daynav">
      <button class="secondary small" id="dPrev">◀ اليوم السابق</button>
      <input type="date" id="dPick" value="${date}" max="${now.date}">
      <button class="secondary small" id="dNext" ${isToday ? "disabled" : ""}>اليوم التالي ▶</button>
      ${isToday ? "" : `<button class="primary small" id="dToday">رجوع للنهارده</button>`}
    </div>
    <h2>${isToday ? "متابعة اليوم" : "مراجعة يوم"} · ${DAY_NAMES[dow]} ${date}</h2>
    ${isWeekend(dow) || holiday ? `<p class="note">اليوم ده ${holiday ? `إجازة: ${esc(holiday.name || "")}` : "إجازة نهاية الأسبوع"}.</p>` : ""}
    ${isToday && A.devAlerts.length ? `<div class="alertbox"><b>⚠️ دخول من جهاز مختلف اليوم</b><ul>${A.devAlerts.map(a => `<li>${esc(a.name)} — ${esc(a.device || "")} — ${a.ms ? riyadh(a.ms).hhmm : ""}</li>`).join("")}</ul></div>` : ""}
    <div class="kpis">
      <div class="k green"><b>${count("green")}</b><span>حاضر</span></div>
      <div class="k yellow"><b>${count("yellow")}</b><span>متأخر / ناقص</span></div>
      <div class="k orange"><b>${count("orange")}</b><span>يحتاج اعتماد</span></div>
      <div class="k red"><b>${count("red")}</b><span>غائب</span></div>
      ${count("blue") ? `<div class="k blue"><b>${count("blue")}</b><span>غياب بإذن</span></div>` : ""}
    </div>
    <p class="hint">تمت مراجعة ${reviewedN} من ${rows.length} معلم في اليوم ده.</p>
    <table class="tbl big"><thead><tr><th>المعلم</th><th>الحضور</th><th>الانصراف</th><th>حالة البصمة</th><th>مراجعة المدير</th></tr></thead><tbody>
    ${rows.map(({ u, s }) => { const rv = s.review || {}; const ed = A.edits[u.id] || {}; const st = ed.status ?? rv.status ?? ""; const nt = ed.note ?? rv.note ?? "";
      const recs = (isToday ? A.today : A.dayRecs);
      return `<tr><td><b>${esc(u.name)}</b><br><small>${esc(u.subject || "")}</small></td>
      <td>${s.in ? `${s.in.time}${s.in.method === "pending" ? " *" : ""}` : "—"}${recs.some(r => r.uid === u.id && r.otherDevice) ? `<br><span class="badge orange">⚠️ جهاز مختلف</span>` : ""}</td>
      <td>${s.out ? `${s.out.time}<br><small>${esc(s.out.label)}</small>` : "—"}</td>
      <td><span class="badge ${s.color}">${esc(s.label)}</span>${s.reviewed && s.final !== s.label ? `<br><small>← <span class="badge ${s.finalColor}">${esc(s.final)}</span></small>` : ""}</td>
      <td class="rvcell">
        <select data-rs="${u.id}"><option value="">— اختار —</option>${Object.keys(REVIEW_OPTS).map(v => opt(v, st)).join("")}</select>
        <input type="text" data-rn="${u.id}" maxlength="300" placeholder="ملاحظة (مثلًا: غاب عن آخر حصتين)" value="${esc(nt)}">
        <button class="primary small" data-rsave="${u.id}">حفظ</button>
        ${s.reviewed ? `<small class="c-green">✓ اتراجع</small>` : `<small class="muted">لسه ما اتراجعش</small>`}
      </td></tr>`; }).join("") || `<tr><td colspan="5" class="muted">مفيش معلمين لسه. ضيفهم من تبويب «المعلمون».</td></tr>`}
    </tbody></table>
    <p class="hint">* حضور تم اعتماده يدويًا. المراجعة ما بتغيّرش البصمات الأصلية، بتتحفظ جنبها وبتظهر في التقارير.</p>
    ${rows.some(r => !r.s.reviewed) ? `<div class="row"><button id="allValid" class="secondary">اعتماد كل اللي لسه ما اتراجعش «صحيح كما هو»</button></div>` : ""}
    ${isToday ? `<div class="row"><button id="midRep" class="secondary">طباعة تقرير حتى الآن</button></div>` : `<div class="row"><button id="dayRep" class="secondary">طباعة تقرير اليوم ده</button></div>`}
  </section>
  <section class="card"><h2>إرسال تقارير على الإيميل</h2>
    <div class="row">
      <button class="secondary" data-mail="now">تقرير اليوم الحالي (حتى الآن)</button>
      <button class="primary" data-mail="end" ${now.min < RULES.checkoutFrom ? "disabled" : ""}>تقرير نهاية اليوم ${now.min < RULES.checkoutFrom ? "(من 1:30)" : ""}</button>
      <button class="secondary" data-mail="prev">تقرير اليوم السابق</button>
      <button class="secondary" data-mail="week">تقرير الأسبوع السابق كامل</button>
    </div>
    <p class="hint">التقرير بيوصل إيميلك خلال دقيقة، وفيه مراجعاتك وملاحظاتك. «اليوم السابق» = آخر يوم دراسي قبل النهارده، و«الأسبوع السابق» = من الأحد للخميس اللي فاتوا. التقرير التلقائي بيوصل كل يوم الساعة 2:00 ظهرًا.</p>
  </section>
  <section class="card"><h2>أيام محتاجة مراجعة</h2>
    ${pend.length ? `<div class="chips">${pend.map(p => `<button class="chip ${p.date === date ? "on" : ""}" data-go="${p.date}">${DAY_NAMES[new Date(p.date + "T00:00:00Z").getUTCDay()]} ${p.date} <i>${p.n}</i></button>`).join("")}</div>
    <p class="hint">الرقم = عدد المعلمين اللي لسه ما اتراجعوش في اليوم ده.</p>` : `<p class="c-green">✓ كل الأيام اتراجعت.</p>`}
  </section>`);
  const $ = id => document.getElementById(id);
  $("dPrev").onclick = () => setViewDate(addDays(date, -1));
  $("dNext").onclick = () => setViewDate(addDays(date, 1));
  $("dPick").onchange = e => setViewDate(e.target.value);
  if ($("dToday")) $("dToday").onclick = () => setViewDate(now.date);
  document.querySelectorAll("[data-go]").forEach(b => b.onclick = () => setViewDate(b.dataset.go));
  document.querySelectorAll("[data-rs]").forEach(el => el.onchange = () => { (A.edits[el.dataset.rs] ||= {}).status = el.value; });
  document.querySelectorAll("[data-rn]").forEach(el => el.oninput = () => { (A.edits[el.dataset.rn] ||= {}).note = el.value; });
  document.querySelectorAll("[data-rsave]").forEach(b => b.onclick = async () => {
    const uid = b.dataset.rsave, u = A.users.find(x => x.id === uid);
    const st = document.querySelector(`[data-rs="${uid}"]`).value, nt = document.querySelector(`[data-rn="${uid}"]`).value;
    if (await saveReview(u, date, st, nt)) { delete A.edits[uid]; toast(`اتحفظت مراجعة ${u.name}.`, "good"); }
  });
  if ($("allValid")) $("allValid").onclick = async () => {
    const left = rows.filter(r => !r.s.reviewed);
    if (!confirmBox(`اعتماد ${left.length} معلم «صحيح كما هو» ليوم ${date}؟`)) return;
    let ok = 0; for (const r of left) if (await saveReview(r.u, date, "valid", "")) ok++;
    toast(`اتراجع ${ok} معلم.`, "good");
  };
  if (isToday) $("midRep").onclick = () => printReport(now.date, now.date, A.today);
  else $("dayRep").onclick = () => printReport(date, date, A.dayRecs);
  document.querySelectorAll("[data-mail]").forEach(b => b.onclick = async () => {
    b.disabled = true;
    try {
      await addDoc(collection(db, "reportRequests"), { date: now.date, kind: b.dataset.mail, done: false, by: me.email, at: serverTimestamp() });
      toast("تمام، التقرير هيوصل إيميلك خلال دقيقة.", "good");
    } catch (e) { toast(errMsg(e), "bad"); }
    setTimeout(() => { b.disabled = false; }, 4000);
  });
}

async function paintApprovals() {
  adminShell(`<section class="card"><h2>بصمات تحتاج اعتماد</h2><div id="apList"><p class="muted">جارٍ التحميل…</p></div></section>`);
  const snap = await getDocs(query(collection(db, "attendance"), where("method", "==", "pending")));
  const list = snap.docs.map(d => ({ id: d.id, ...d.data(), ms: tsMs(d.data().at) })).sort((a, b) => b.ms - a.ms);
  const el = document.getElementById("apList");
  if (!el) return;
  el.innerHTML = list.length ? `<table class="tbl"><thead><tr><th>المعلم</th><th>النوع</th><th>الوقت</th><th>ملاحظة</th><th>القرار</th></tr></thead><tbody>
    ${list.map(r => { const a = A.approvals[r.id]; const t = riyadh(r.ms);
      return `<tr><td>${esc(r.name)}</td><td>${r.type === "in" ? "حضور" : "انصراف"}</td><td>${t.date}<br>${t.hhmm}</td><td>${esc(r.note || "")}</td>
      <td>${a ? `<span class="badge ${a.decision === "approved" ? "green" : "red"}">${a.decision === "approved" ? "معتمد" : "مرفوض"}</span>`
        : `<button class="primary small" data-ok="${r.id}" data-uid="${r.uid}">اعتماد</button> <button class="maroon small" data-no="${r.id}" data-uid="${r.uid}">رفض</button>`}</td></tr>`; }).join("")}
    </tbody></table>` : `<p class="muted">مفيش طلبات اعتماد.</p>`;
  const decide = async (id, uid, decision) => {
    try {
      await addDoc(collection(db, "approvals"), { attendanceId: id, uid, decision, by: me.email, at: serverTimestamp() });
      toast(decision === "approved" ? "تم الاعتماد." : "تم الرفض.", "good");
      paintApprovals();
    } catch (e) { toast(errMsg(e), "bad"); }
  };
  el.querySelectorAll("[data-ok]").forEach(b => b.onclick = () => decide(b.dataset.ok, b.dataset.uid, "approved"));
  el.querySelectorAll("[data-no]").forEach(b => b.onclick = () => decide(b.dataset.no, b.dataset.uid, "rejected"));
}

function paintLeaves() {
  const pend = A.leaves.filter(l => !A.decisions[l.id]);
  const done = A.leaves.filter(l => A.decisions[l.id]);
  const row = (l, act) => `<tr><td>${esc(l.name)}</td><td>${LEAVE_TYPES[l.type] || l.type}</td><td>${esc(l.date)}</td><td>${leaveSpan(l)}</td><td>${esc(l.reason)}</td><td>${l.ms ? `${riyadh(l.ms).date} ${riyadh(l.ms).hhmm}` : ""}</td><td>${act}</td></tr>`;
  const head = `<thead><tr><th>المعلم</th><th>النوع</th><th>التاريخ</th><th>المدة</th><th>السبب</th><th>وقت الطلب</th><th></th></tr></thead>`;
  adminShell(`<section class="card"><h2>طلبات في انتظار موافقة مدير المدرسة</h2>
    <p class="note">لما توافق على استئذان تأخير صباحي، التأخير بيتمسح في حدود مدة الاستئذان (بحد أقصى ساعتين). استئذان الانصراف المبكر بيخلي اليوم مكتمل في حدود مدته، والغياب المعتمد بيظهر «غياب بإذن معتمد».</p>
    ${pend.length ? `<table class="tbl">${head}<tbody>${pend.map(l => row(l, `<button class="primary small" data-lok="${l.id}">موافقة</button> <button class="maroon small" data-lno="${l.id}">رفض</button>`)).join("")}</tbody></table>` : `<p class="muted">مفيش طلبات جديدة.</p>`}</section>
    <section class="card"><h2>طلبات اتردّ عليها</h2>
    ${done.length ? `<table class="tbl">${head}<tbody>${done.map(l => { const d = A.decisions[l.id]; return row(l, `<span class="${d.decision === "approved" ? "c-green" : "c-red"}">${d.decision === "approved" ? "✓ موافق عليه" : "✗ مرفوض"}</span>${d.decision === "approved" ? `<br><button class="secondary small" data-lpr="${l.id}">🖨 طلب الاستئذان PDF</button>` : ""}`); }).join("")}</tbody></table>` : `<p class="muted">لسه مفيش.</p>`}</section>`);
  document.querySelectorAll("[data-lok]").forEach(b => b.onclick = () => decideLeave(b.dataset.lok, "approved"));
  document.querySelectorAll("[data-lno]").forEach(b => b.onclick = () => decideLeave(b.dataset.lno, "rejected"));
  document.querySelectorAll("[data-lpr]").forEach(b => b.onclick = () => { const l = A.leaves.find(x => x.id === b.dataset.lpr); if (l) leaveLetter(l); });
}

// خطاب «طلب استئذان» للطباعة (بدون حالة الموافقة)
function leaveLetter(l) {
  const u = A.users.find(x => x.id === l.uid) || {};
  const dow = new Date(l.date + "T00:00:00Z").getUTCDay();
  const req = l.ms ? riyadh(l.ms) : null;
  const mins = Number(l.minutes) || 0;
  const D8 = d => `<span dir="ltr">${esc(String(d).split("-").reverse().join("/"))}</span>`;
  let span;
  if (l.type === "absent") span = "غياب يوم كامل";
  else if (l.type === "late") span = `من الساعة ${fmtMin(RULES.onTimeUntil)} إلى الساعة ${fmtMin(l.time ?? (RULES.onTimeUntil + mins))} (${mins} دقيقة)`;
  else span = `من الساعة ${fmtMin(l.time ?? (RULES.checkoutFrom - mins))} إلى الساعة ${fmtMin(RULES.checkoutFrom)} (${mins} دقيقة)`;
  openView(`طلب استئذان – ${l.name}`, `<div class="letter">
    <header class="lethead"><img src="assets/logo.jpg" alt=""><div><b>مدارس القيادة العالمية</b><br>قسم البنين · Britus Education</div></header>
    <h1>طلب استئذان</h1>
    <p class="letdate">التاريخ: ${D8(req ? req.date : l.date)}</p>
    <p>سعادة مدير قسم البنين / د. عمرو علاء &nbsp;&nbsp; المحترم</p>
    <p>السلام عليكم ورحمة الله وبركاته،</p>
    <p>أتقدّم أنا المعلم/ <b>${esc(l.name)}</b>${u.subject ? `، معلم <b>${esc(u.subject)}</b>` : ""}، بطلب <b>${LEAVE_TYPES[l.type] || esc(l.type)}</b>
    يوم <b>${DAY_NAMES[dow]}</b> الموافق <b>${D8(l.date)}</b>، ${span}.</p>
    <p>وذلك بسبب: <b>${esc(l.reason || "—")}</b></p>
    <p>شاكرًا لكم حسن تعاونكم.</p>
    <table class="lettbl">
      <tr><th>اسم المعلم</th><td>${esc(l.name)}</td></tr>
      <tr><th>نوع الاستئذان</th><td>${LEAVE_TYPES[l.type] || esc(l.type)}</td></tr>
      <tr><th>تاريخ الاستئذان</th><td>${DAY_NAMES[dow]} ${D8(l.date)}</td></tr>
      <tr><th>المدة</th><td>${span}</td></tr>
      <tr><th>السبب</th><td>${esc(l.reason || "—")}</td></tr>
      <tr><th>وقت تقديم الطلب</th><td>${req ? `${D8(req.date)} – ${req.hhmm}` : "—"} (عبر تطبيق «حاضر»)</td></tr>
    </table>
    <div class="letsign"><div>مقدّم الطلب<br><b>${esc(l.name)}</b></div><div>التوقيع<br>........................</div></div>
  </div>`);
}

async function decideLeave(id, decision) {
  const l = A.leaves.find(x => x.id === id); if (!l) return;
  if (!confirmBox(decision === "approved" ? `موافقة على استئذان ${l.name}؟` : `رفض استئذان ${l.name}؟`)) return;
  try {
    await setDoc(doc(db, "leaveDecisions", id), { leaveId: id, uid: l.uid, name: l.name, date: l.date, type: l.type, minutes: l.minutes || 0, decision, by: me.email, at: serverTimestamp() });
    toast(decision === "approved" ? "تمت الموافقة." : "تم الرفض.", "good");
    if (decision === "approved") leaveLetter(l);
  } catch (e) { toast(errMsg(e), "bad"); }
}

function paintReports() {
  const today = riyadh().date;
  adminShell(`<section class="card">
    <h2>تقرير شامل</h2>
    <div class="row"><label>من<input type="date" id="rf" value="${today.slice(0, 8)}01"></label><label>إلى<input type="date" id="rt" value="${today}"></label></div>
    <div class="row"><button id="rshow" class="primary">عرض وطباعة</button><button id="rcsv" class="secondary">تحميل Excel (CSV)</button></div>
  </section>`);
  const load = async () => {
    const f = document.getElementById("rf").value, t = document.getElementById("rt").value;
    const snap = await getDocs(query(collection(db, "attendance"), where("date", ">=", f), where("date", "<=", t)));
    return { f, t, recs: snap.docs.map(d => ({ id: d.id, ...d.data(), ms: tsMs(d.data().at) })) };
  };
  document.getElementById("rshow").onclick = async () => { const { f, t, recs } = await load(); printReport(f, t, recs); };
  document.getElementById("rcsv").onclick = async () => {
    const { f, t, recs } = await load();
    const rows = [["التاريخ", "اليوم", "المعلم", "المادة", "وقت الحضور", "حالة الحضور", "دقائق التأخير", "وقت الانصراف", "حالة الانصراف", "دقائق ناقصة", "إجازة", "مراجعة المدير", "الحالة النهائية", "ملاحظة المدير"]];
    reportGrid(f, t, recs).forEach(r => rows.push([r.date, r.day, r.u.name, r.u.subject || "", r.s.in?.time || "", r.s.in?.label || r.s.label, r.s.in?.late || "", r.s.out?.time || "", r.s.out?.label || "", r.s.out?.short || "", r.holiday || "", r.s.reviewed ? REVIEW_OPTS[r.s.review.status].label : "لم تتم المراجعة", r.s.final, r.s.review?.note || ""]));
    const csv = "﻿" + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `hader-report-${f}-to-${t}.csv`; a.click();
  };
}

function reportGrid(from, to, recs) {
  const out = [];
  const users = A.users.filter(u => u.active !== false);
  for (let d = new Date(from + "T00:00:00Z"); d <= new Date(to + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + 1)) {
    const date = d.toISOString().slice(0, 10), dow = d.getUTCDay();
    if (isWeekend(dow)) continue;
    const hol = A.holidays.find(h => h.id === date);
    users.forEach(u => {
      if (u.createdAt && riyadh(tsMs(u.createdAt)).date > date) return;
      const s = applyReview(summarizeDay(recs.filter(r => r.uid === u.id && r.date === date), A.approvals, A.lvIdx[u.id + "|" + date]), A.reviews[u.id + "_" + date]);
      out.push({ date, day: DAY_NAMES[dow], u, s, holiday: hol ? `إجازة: ${hol.name || ""}` : "" });
    });
  }
  return out;
}

function printReport(from, to, recs) {
  const grid = reportGrid(from, to, recs);
  openView(`تقرير ${from === to ? from : from + " – " + to}`, `<div class="rep">
  <header class="rephead"><img src="assets/logo.jpg"><div><h1>تقرير حضور وانصراف المعلمين عن بُعد – «حاضر»</h1>
  <div>من ${from} إلى ${to} · وقت الإصدار ${riyadh().date} ${riyadh().hhmm}</div></div></header>
  <table class="tbl reptbl"><thead><tr><th>التاريخ</th><th>المعلم</th><th>الحضور</th><th>حالة الحضور</th><th>الانصراف</th><th>حالة الانصراف</th><th>مراجعة المدير</th></tr></thead><tbody>
  ${grid.map(r => `<tr class="r-${r.s.finalColor}"><td>${r.day} ${r.date}</td><td>${esc(r.u.name)}</td><td>${r.s.in?.time || "—"}</td>
  <td>${r.holiday || esc(r.s.in ? r.s.in.label + (r.s.in.code === "late" ? ` (${r.s.in.late} د)` : "") : r.s.label)}</td>
  <td>${r.s.out?.time || "—"}</td><td>${r.s.out ? esc(r.s.out.label + (r.s.out.short ? ` (ناقص ${r.s.out.short} د)` : "")) : "لم يسجل انصراف"}</td>
  <td>${r.s.reviewed ? `<b>${esc(r.s.final)}</b>${r.s.review.note ? `<br><small>${esc(r.s.review.note)}</small>` : ""}` : "<small>لم تتم المراجعة</small>"}</td></tr>`).join("") || `<tr><td colspan="7">مفيش بيانات في الفترة دي.</td></tr>`}
  </tbody></table></div>`);
}

// سجل إجراءات المدير (لا يتعدّل ولا يتمسح)
function logAdmin(action, target) {
  addDoc(collection(db, "adminLog"), { action, target: target || "", by: me.email, at: serverTimestamp() }).catch(() => {});
}

function genPass() {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const r = crypto.getRandomValues(new Uint32Array(8));
  return "H" + Array.from(r, x => c[x % c.length]).join("") + "!";
}

async function createTeacher(t) {
  const sec = initializeApp(firebaseConfig, "creator-" + Date.now());
  const secAuth = getAuth(sec);
  const pass = genPass();
  const cred = await createUserWithEmailAndPassword(secAuth, t.email.trim(), pass);
  await signOut(secAuth);
  await setDoc(doc(db, "users", cred.user.uid), {
    role: "teacher", name: t.name, email: t.email.trim().toLowerCase(), phone: t.phone || "", subject: t.subject || "",
    active: true, mustChangePassword: true, createdAt: serverTimestamp(), createdBy: me.email
  });
  return pass;
}

let lastCreds = [];
function printCards() {
  const link = location.href.split("#")[0];
  openView("بطاقات الدخول", lastCreds.map(c => `<div class="logincard">
  <header class="rephead"><img src="assets/logo.jpg"><div><h1>«حاضر» — بطاقة دخول</h1><div>إثبات الحضور والانصراف عن بُعد</div></div></header>
  <p>أ. <b>${esc(c.name)}</b> — ${esc(c.subject || "")}</p>
  <table class="tbl"><tr><td><b>رابط التطبيق</b></td><td dir="ltr">${esc(link)}</td></tr>
  <tr><td><b>الإيميل</b></td><td dir="ltr">${esc(c.email)}</td></tr>
  <tr><td><b>كلمة المرور المؤقتة</b></td><td dir="ltr"><code>${esc(c.pass)}</code></td></tr></table>
  <ol><li>آيفون: افتح الرابط من <b>Safari</b> ← زر المشاركة ⬆️ ← «إضافة إلى الشاشة الرئيسية». أندرويد: افتحه من <b>Chrome</b> ← «تثبيت التطبيق».</li>
  <li>افتح «حاضر» من أيقونته وسجّل الدخول، واختار كلمة مرور جديدة.</li>
  <li>وافق على سياسة الاستخدام، وسجّل بصمة الوجه (بص للكاميرا مباشرة).</li>
  <li>فعّل الإشعارات.</li>
  <li>البصمة كل يوم من 6:00 ص، والتأخير بعد 6:30، والانصراف من 1:30 م.</li></ol>
  <p class="note">الاستئذان (تأخير صباحي / انصراف مبكر / غياب يوم) بيتطلب من التطبيق وبيحتاج موافقة مدير المدرسة، وأقصى مدة ساعتين.</p></div>`).join(""));
}

function credsBox(list) {
  const link = location.href.split("#")[0];
  lastCreds = list;
  setTimeout(() => { const b = document.getElementById("printCards"); if (b) b.onclick = printCards; }, 0);
  return `<div class="creds"><h3>بيانات الدخول المؤقتة — ابعتها لكل معلم (بتظهر مرة واحدة بس)</h3>
  <button id="printCards" class="primary">طباعة بطاقات الدخول (PDF) — بطاقة لكل معلم</button>
  <table class="tbl"><thead><tr><th>المعلم</th><th>الإيميل</th><th>كلمة المرور المؤقتة</th><th></th></tr></thead><tbody>
  ${list.map(c => { const msg = `السلام عليكم أ. ${c.name}\nتم إنشاء حسابك على تطبيق «حاضر» لإثبات الحضور والانصراف عن بُعد.\nالرابط: ${link}\nالإيميل: ${c.email}\nكلمة المرور المؤقتة: ${c.pass}\nهتغيّرها أول ما تدخل. على الآيفون افتح الرابط من Safari وأضفه للشاشة الرئيسية.`;
    return `<tr><td>${esc(c.name)}</td><td dir="ltr">${esc(c.email)}</td><td dir="ltr"><code>${esc(c.pass)}</code></td>
    <td>${c.phone ? `<a class="btn small" target="_blank" href="https://wa.me/${c.phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}">واتساب</a>` : ""}</td></tr>`; }).join("")}
  </tbody></table></div>`;
}

function paintTeachers() {
  const missing = [];
  adminShell(`
  <section class="card">
    <h2>المعلمون (${A.users.length})</h2>
    ${missing.length ? `<div class="row"><button id="mkPhase1" class="primary">إنشاء حسابات المرحلة الأولى (${missing.length})</button></div>` : ""}
    <div id="credsOut"></div>
    <table class="tbl"><thead><tr><th>المعلم</th><th>الجوال</th><th>البصمة / الجهاز</th><th>الإشعارات</th><th>الحساب</th><th></th></tr></thead><tbody>
    ${A.users.map(u => `<tr><td><b>${esc(u.name)}</b><br><small dir="ltr">${esc(u.email)}</small><br><small>${esc(u.subject || "")}</small></td>
      <td dir="ltr">${esc(u.phone || "")}</td>
      <td>${u.faceEnrolledAt || u.faceDescriptor ? "✓ مسجلة" : "لم تُسجل"}${u.deviceLabel ? `<br><small>${esc(u.deviceLabel)}</small>` : ""}</td>
      <td>${(u.fcmTokens || []).length ? "✓" : "—"}</td>
      <td>${u.active === false ? `<span class="badge red">موقوف</span>` : u.mustChangePassword ? `<span class="badge yellow">لم يدخل بعد</span>` : `<span class="badge green">مفعّل</span>`}</td>
      <td class="acts">
        ${u.faceEnrolledAt || u.faceDescriptor ? `<button class="ghost small" data-rf="${u.id}">إعادة تسجيل الوجه</button>` : ""}
        <button class="ghost small" data-rp="${esc(u.email)}">إعادة كلمة المرور</button>
        <button class="ghost small" data-act="${u.id}" data-v="${u.active === false ? "1" : "0"}">${u.active === false ? "تفعيل" : "إيقاف"}</button>
      </td></tr>`).join("")}
    </tbody></table>
  </section>
  <section class="card">
    <h2>إضافة معلم</h2>
    <div class="grid2">
      <label>الاسم<input id="tn"></label><label>الإيميل<input id="te" type="email" dir="ltr"></label>
      <label>الجوال<input id="tp" dir="ltr" placeholder="+9665xxxxxxxx"></label><label>المادة<input id="ts"></label>
    </div>
    <button id="addT" class="secondary">إضافة وإنشاء الحساب</button>
  </section>`);
  const out = document.getElementById("credsOut");
  const mk = document.getElementById("mkPhase1");
  if (mk) mk.onclick = async () => {
    mk.disabled = true; mk.textContent = "جارٍ الإنشاء…";
    const made = [];
    for (const t of missing) {
      try { made.push({ ...t, pass: await createTeacher(t) }); }
      catch (e) { toast(`${t.name}: ${errMsg(e)}`, "bad"); }
    }
    out.innerHTML = made.length ? credsBox(made) : "";
    toast(`تم إنشاء ${made.length} حساب.`, "good");
  };
  document.getElementById("addT").onclick = async () => {
    const v = id => document.getElementById(id).value.trim();
    const t = { name: v("tn"), email: v("te"), phone: v("tp"), subject: v("ts") };
    if (!t.name || !t.email) return toast("الاسم والإيميل مطلوبين.", "bad");
    try { const pass = await createTeacher(t); out.innerHTML = credsBox([{ ...t, pass }]); toast("تم إنشاء الحساب.", "good"); }
    catch (e) { toast(errMsg(e), "bad"); }
  };
  document.querySelectorAll("[data-rf]").forEach(b => b.onclick = async () => {
    if (!confirm("هتتمسح بصمة الوجه والجهاز المسجل، والمعلم هيسجلهم من جديد (مثلًا لو غيّر جواله). تكمل؟")) return;
    await deleteDoc(doc(db, "faces", b.dataset.rf)).catch(() => {});
    await updateDoc(doc(db, "users", b.dataset.rf), { faceDescriptor: deleteField(), faceEnrolledAt: deleteField(), deviceId: deleteField(), deviceLabel: deleteField(), faceResetAt: serverTimestamp() });
    logAdmin("faceReset", b.dataset.rf);
    toast("تمت إعادة تعيين بصمة الوجه.", "good");
  });
  document.querySelectorAll("[data-rp]").forEach(b => b.onclick = async () => {
    try { await sendPasswordResetEmail(auth, b.dataset.rp); toast("اتبعت رابط تغيير كلمة المرور على إيميل المعلم.", "good"); }
    catch (e) { toast(errMsg(e), "bad"); }
  });
  document.querySelectorAll("[data-act]").forEach(b => b.onclick = async () => {
    await updateDoc(doc(db, "users", b.dataset.act), { active: b.dataset.v === "1" });
    logAdmin(b.dataset.v === "1" ? "activate" : "deactivate", b.dataset.act);
  });
}

function paintHolidays() {
  adminShell(`<section class="card">
    <h2>الإجازات الرسمية</h2>
    <p class="note">الجمعة والسبت إجازة تلقائيًا. ضيف هنا أي إجازة رسمية تانية.</p>
    <div class="row"><label>التاريخ<input type="date" id="hd"></label><label>اسم الإجازة<input id="hn" placeholder="مثلًا: اليوم الوطني"></label><button id="hadd" class="secondary">إضافة</button></div>
    <ul class="list">${A.holidays.map(h => `<li><b>${h.id}</b> ${esc(h.name || "")} <button class="ghost small" data-del="${h.id}">حذف</button></li>`).join("") || `<li class="muted">مفيش إجازات مضافة.</li>`}</ul>
  </section>`);
  document.getElementById("hadd").onclick = async () => {
    const d = document.getElementById("hd").value; if (!d) return toast("اختار التاريخ.", "bad");
    await setDoc(doc(db, "holidays", d), { name: document.getElementById("hn").value.trim(), by: me.email });
  };
  document.querySelectorAll("[data-del]").forEach(b => b.onclick = () => deleteDoc(doc(db, "holidays", b.dataset.del)));
}
