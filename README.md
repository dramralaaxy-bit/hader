# حاضر – Hader

تطبيق ويب (PWA) لإثبات حضور وانصراف معلمي قسم البنين في مدارس القيادة العالمية (Britus Education) المكلفين بالتدريس عن بُعد، ببصمة الوجه.

- الواجهة: HTML/CSS/JS بدون أدوات بناء، مستضافة على GitHub Pages.
- البيانات: Firebase (Authentication + Firestore في الدمام me-central2) على الخطة المجانية Spark.
- بصمة الوجه: face-api داخل الجوال؛ تُحفظ بصمة رقمية (128 رقمًا) فقط بدون أي صور.
- قواعد الأمان: `firestore.rules` (تُنسخ في Firebase ← Firestore ← Rules).

## الملفات
- `index.html` / `css/style.css` — الواجهة (عربي RTL بخط كبير).
- `js/config.js` — إعدادات المشروع وقواعد الحضور.
- `js/rules.js` — حساب الحضور والتأخير والانصراف بتوقيت الرياض.
- `js/face.js` — التقاط بصمة الوجه الرقمية (المطابقة على السيرفر).
- `js/app.js` — شاشات المعلم ولوحة المدير.
- `firebase-messaging-sw.js` — الإشعارات.
