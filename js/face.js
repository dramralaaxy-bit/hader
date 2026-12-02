// بصمة الوجه: كاميرا بدقة عالية + كاشف الوجوه الأدق (SSD MobileNet) + مطابقة 128 رقمًا.
// كل المعالجة داخل الجوال؛ لا تُحفظ ولا تُرفع أي صورة.
import { FACE_API } from "./config.js";

let faceapi = null;
let ready = null;

export function loadFace() {
  if (!ready) {
    ready = (async () => {
      faceapi = await import(`${FACE_API}/dist/face-api.esm.js`);
      const uri = `${FACE_API}/model/`;
      await Promise.all([
        faceapi.nets.ssdMobilenetv1.loadFromUri(uri),
        faceapi.nets.faceLandmark68Net.loadFromUri(uri),
        faceapi.nets.faceRecognitionNet.loadFromUri(uri)
      ]);
      return faceapi;
    })();
    ready.catch(() => { ready = null; });
  }
  return ready;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const withTimeout = (p, ms) => Promise.race([p, sleep(ms)]);

async function openCamera(video) {
  const tries = [
    { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
    { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
    { facingMode: "user" }
  ];
  let stream = null, lastErr = null;
  for (const v of tries) {
    try { stream = await navigator.mediaDevices.getUserMedia({ video: v, audio: false }); break; }
    catch (e) { lastErr = e; }
  }
  if (!stream) {
    if (lastErr && lastErr.name === "NotAllowedError") throw new Error(/iPhone|iPad|iPod/.test(navigator.userAgent) ? "اسمح بالكاميرا: الإعدادات ← Safari ← الكاميرا ← سماح، وافتح التطبيق تاني." : "اسمح بالكاميرا: Chrome ← ⋮ ← الإعدادات ← إعدادات المواقع ← الكاميرا ← سماح، وافتح التطبيق تاني.");
    throw new Error("ما قدرناش نفتح الكاميرا. اقفل أي تطبيق تاني بيستخدمها وجرّب تاني.");
  }
  // ملاحظة: على الآيفون أي خطوة هنا ممكن ما ترجعش أبدًا، فكل انتظار له حد أقصى
  video.muted = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.setAttribute("muted", "");
  video.autoplay = true;
  video.srcObject = stream;
  await withTimeout(new Promise(r => { if (video.readyState >= 1) r(); else video.onloadedmetadata = r; }), 3000);
  await withTimeout(video.play().catch(() => {}), 3000);
  for (let i = 0; i < 60 && !(video.videoWidth && video.readyState >= 2); i++) await sleep(100);
  if (!video.videoWidth) {
    stream.getTracks().forEach(t => t.stop());
    throw new Error("الكاميرا اتفتحت بس الصورة ما وصلتش. اقفل التطبيق خالص وافتحه تاني.");
  }
  return stream;
}

/**
 * يفتح الكاميرا ويلتقط بصمات الوجه تلقائيًا بمجرد ظهور وجه واضح.
 * ui: { video, say(text), progress(0..1) }
 * samples: عدد البصمات (3 للتسجيل، 2 للتحقق)
 */
export async function captureLive(ui, samples = 2) {
  const api = await loadFace();
  ui.say("جارٍ فتح الكاميرا…");
  const stream = await openCamera(ui.video);
  const opts = new api.SsdMobilenetv1Options({ minConfidence: 0.4, maxResults: 3 });
  const started = Date.now();
  const descs = [];
  let lastHint = "";
  const hint = t => { if (t !== lastHint) { ui.say(t); lastHint = t; } };
  try {
    hint("بص للكاميرا مباشرة وخلّي وشك جوه الدايرة");
    let first = true;
    while (descs.length < samples) {
      if (first) { first = false; } else if (Date.now() - started > 30000) throw new Error("ما قدرناش نلتقط وشك بوضوح. قرّب الجوال وخلّي النور قدام وشك وجرّب تاني.");
      const all = await api.detectAllFaces(ui.video, opts).withFaceLandmarks().withFaceDescriptors();
      if (!all.length) { hint("مش شايف وشك… قرّب الجوال شوية وخلّي النور قدامك"); await sleep(150); continue; }
      const big = all.filter(f => f.detection.box.width > ui.video.videoWidth * 0.12);
      if (big.length > 1) { hint("فيه أكتر من وش قدام الكاميرا. لازم تكون لوحدك"); await sleep(300); continue; }
      const f = big[0] || all.sort((a, b) => b.detection.box.width - a.detection.box.width)[0];
      const box = f.detection.box;
      if (box.width < ui.video.videoWidth * 0.18) { hint("قرّب الجوال من وشك شوية"); await sleep(150); continue; }
      if (f.detection.score < 0.6) { hint("ثبّت الجوال وخلّي الإضاءة أحسن"); await sleep(150); continue; }
      descs.push(f.descriptor);
      ui.progress(descs.length / samples);
      hint("تمام… خليك ثابت");
      await sleep(250);
    }
    ui.progress(1);
    return descs;
  } finally {
    stream.getTracks().forEach(t => t.stop());
    ui.video.srcObject = null;
  }
}

export function average(descs) {
  const out = new Array(128).fill(0);
  descs.forEach(d => d.forEach((v, i) => { out[i] += v / descs.length; }));
  return out.map(v => Math.round(v * 1e6) / 1e6);
}

export function bestDistance(descs, stored) {
  const s = Float32Array.from(stored);
  return Math.min(...descs.map(d => faceapi.euclideanDistance(d, s)));
}
