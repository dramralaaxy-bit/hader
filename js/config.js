// إعدادات «حاضر» — هذه القيم ليست سرية، ومصممة لتوضع داخل كود التطبيق.
export const firebaseConfig = {
  apiKey: "AIzaSyAAWAIWat6kFVa3AAQHVKld4ctdyg-hLak",
  authDomain: "hader-fcba9.firebaseapp.com",
  projectId: "hader-fcba9",
  storageBucket: "hader-fcba9.firebasestorage.app",
  messagingSenderId: "240366786779",
  appId: "1:240366786779:web:c03cd0a1e684ad5d6ed4fe"
};

export const VAPID_KEY =
  "BLD4l9wYdhYwgYKQJBDuny69hy5SgWJCt0ub083K1Nzj8n3bvsBTHB9ZONoIpG8wyMbYe6zeKTelskW-igcAd6Y";

export const ADMIN_UID = "Bb3Hs61QQWPe1YWPVUd4H0pCj6I3";   // حساب المدير (لوحة المتابعة)
export const FACE_CHECK_URL = "https://script.google.com/macros/s/AKfycbzDEEMmuJ9YBrbeMujM66Z6fsrwn80hqPjofnTgeK44K06Q9XD5INwO3taRnAZBBAovTw/exec";   // التحقق من بصمة الوجه على السيرفر

export const FIREBASE_SDK = "https://www.gstatic.com/firebasejs/10.12.2";
export const FACE_API = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15";

// قواعد الحضور بالدقائق من منتصف الليل بتوقيت الرياض
export const RULES = {
  openMin: 6 * 60,          // تفتح البصمة 6:00
  onTimeUntil: 6 * 60 + 30, // حتى 6:30 حضور في الموعد
  absentAfter: 7 * 60 + 40, // بعد انتهاء الحصة الأولى 7:40 = غياب
  checkoutFrom: 13 * 60 + 30, // الانصراف من 1:30
  closeMin: 18 * 60,        // آخر وقت للبصمة 6:00 مساءً
  weekend: [5, 6],          // الجمعة والسبت
  maxFaceAttempts: 3,
  testOpenAllDay: false,    // true = وضع تجربة (البصمة مفتوحة طول اليوم)
  matchThreshold: 0.55
};

// توقيت حصص الصفوف 1–6 أونلاين (School Bell Timing)
export const BELL = [
  [7 * 60, 7 * 60 + 40],
  [7 * 60 + 45, 8 * 60 + 25],
  [8 * 60 + 30, 9 * 60 + 10],
  [9 * 60 + 45, 10 * 60 + 25],
  [10 * 60 + 30, 11 * 60 + 10],
  [11 * 60 + 15, 11 * 60 + 55],
  [12 * 60, 12 * 60 + 40]
];

// المعلمون في المرحلة الأولى (قرار التدريس عن بُعد 1 ديسمبر 2026)

export const POLICY_TEXT = [
  "يُستخدم تطبيق «حاضر» لإثبات حضور وانصراف المعلمين المكلفين بالتدريس عن بُعد، بديلًا عن البصمة، وفق القرار الإداري الصادر من مدير المدرسة.",
  "بصمة الوجه: يحوّل التطبيق صورة وجهك داخل جوالك إلى «بصمة رقمية» (أرقام فقط)، ولا تُحفظ أي صورة لوجهك ولا تُرفع إلى أي مكان.",
  "يُحفظ وقت كل بصمة بتوقيت الخادم، ولا يمكن لأحد تعديل السجل أو حذفه. أي اعتماد إداري يُضاف كسطر جديد مع اسم من اعتمده ووقته.",
  "يطلع على سجلك أنت ومدير قسم البنين فقط.",
  "تُفتح بصمة الحضور من 6:00 صباحًا، والحضور بعد 6:30 يُحتسب تأخيرًا، والحضور بعد انتهاء الحصة الأولى (7:40) يُحتسب غيابًا. الانصراف من 1:30 ظهرًا، والانصراف قبلها يُحتسب يومًا غير مكتمل. الجمعة والسبت لا يُحتسبان.",
  "في حالة الحاجة إلى تأخير صباحي أو انصراف مبكر أو غياب يوم، يُقدَّم طلب استئذان من داخل «حاضر»، ولا يُعتمد إلا بعد موافقة مدير المدرسة. أقصى مدة للاستئذان ساعتان، والتأخير الصباحي المعتمد بيتمسح في حدود مدة الاستئذان.",
  "إذا فشلت بصمة الوجه 3 مرات، يُسجَّل حضورك بحالة «يحتاج اعتماد» حتى يراجعه مدير القسم.",
  "عند انتهاء عملك في المدرسة تُحذف بصمتك الرقمية."
];
