// تبديل اللغة عربي / English — بيترجم الواجهة كلها تلقائيًا (نصوص، placeholders، رسائل التأكيد)
const KEY = "haderLang";
export let LANG = (() => { try { return localStorage.getItem(KEY) || "ar"; } catch { return "ar"; } })();

const D = {
  // عام وهيدر
  "حاضر – Hader": "Hader – Attendance",
  "مدارس القيادة العالمية – قسم البنين · Britus Education": "Leadership International Schools – Boys Section · Britus Education",
  "مدارس القيادة العالمية – قسم البنين": "Leadership International Schools – Boys Section",
  "حاضر: إثبات حضور وانصراف المعلمين عن بُعد ببصمة الوجه – مدارس القيادة العالمية": "Hader: remote teachers' face check-in and check-out – Leadership International Schools",
  "لازم تفعّل JavaScript عشان «حاضر» يشتغل.": "Please enable JavaScript for Hader to work.",
  "خروج": "Sign out",
  "→ رجوع": "← Back",
  "طباعة / حفظ PDF": "Print / Save PDF",
  "«حاضر»": "“Hader”",
  "الأحد": "Sunday", "الإثنين": "Monday", "الثلاثاء": "Tuesday", "الأربعاء": "Wednesday", "الخميس": "Thursday", "الجمعة": "Friday", "السبت": "Saturday",

  // الدخول وكلمة المرور
  "تسجيل الدخول": "Sign in",
  "الإيميل": "Email",
  "كلمة المرور": "Password",
  "دخول": "Sign in",
  "نسيت كلمة المرور؟": "Forgot password?",
  "اكتب إيميلك الأول.": "Enter your email first.",
  "اتبعتلك رسالة لتغيير كلمة المرور على الإيميل.": "We emailed you a password reset link.",
  "الإيميل أو كلمة المرور غير صحيحة.": "Incorrect email or password.",
  "محاولات كتير. استنى شوية وجرّب تاني.": "Too many attempts. Wait a little and try again.",
  "مفيش اتصال بالإنترنت.": "No internet connection.",
  "حصل خطأ غير متوقع.": "An unexpected error occurred.",
  "حصل خطأ": "An error occurred",
  "العملية غير مسموحة (خارج وقت البصمة أو الحساب غير مفعّل).": "Not allowed (outside punch hours or the account is inactive).",
  "الإيميل ده عليه حساب بالفعل.": "This email already has an account.",
  "كلمة المرور لازم تكون 6 حروف أو أكتر.": "Password must be at least 6 characters.",
  "كلمة المرور لازم تكون 8 حروف أو أكتر.": "Password must be at least 8 characters.",
  "كلمة مرور المدير لازم تكون 8 حروف أو أكتر.": "The admin password must be at least 8 characters.",
  "اختار كلمة مرور جديدة": "Choose a new password",
  "كلمة المرور اللي وصلتك مؤقتة. اختار كلمة مرور خاصة بيك (8 حروف أو أكتر).": "The password you received is temporary. Choose your own password (8 characters or more).",
  "كلمة المرور الجديدة": "New password",
  "اكتبها تاني": "Repeat it",
  "حفظ": "Save",
  "الكلمتين مش زي بعض.": "The two passwords don't match.",
  "تم حفظ كلمة المرور.": "Password saved.",
  "أول دخول": "First sign-in",
  "الحساب غير مفعّل": "Account inactive",
  "تواصل مع مدير قسم البنين لتفعيل حسابك.": "Contact the Boys Section Director to activate your account.",
  "إنشاء حساب المدير لأول مرة": "Create the admin account (first time)",
  "لو دي أول مرة تدخل كمدير، اكتب كلمة مرور جديدة (8 حروف أو أكتر) واضغط:": "If this is your first sign-in as admin, type a new password (8+ characters) and press:",
  "تم إنشاء حساب المدير.": "Admin account created.",
  "إنت فاتح اللينك من جوه تطبيق تاني، والكاميرا والإشعارات مش بتشتغل كده.": "You opened the link inside another app; the camera and notifications won't work there.",
  "اضغط على النقاط ⋮ أو زر المشاركة فوق.": "Tap the ⋮ dots or the share button at the top.",

  // السياسة والموافقة
  "سياسة الاستخدام والخصوصية": "Usage & privacy policy",
  "قبل ما نبدأ": "Before we start",
  "قرأت السياسة وأوافق على استخدام بصمة الوجه لإثبات حضوري.": "I have read the policy and agree to use face recognition to record my attendance.",
  "موافق": "I agree",
  "يُستخدم تطبيق «حاضر» لإثبات حضور وانصراف المعلمين المكلفين بالتدريس عن بُعد، بديلًا عن البصمة، وفق القرار الإداري الصادر من مدير المدرسة.": "Hader records check-in and check-out for teachers assigned to remote teaching, replacing the fingerprint machine, per the principal's administrative decision.",
  "بصمة الوجه: يحوّل التطبيق صورة وجهك داخل جوالك إلى «بصمة رقمية» (أرقام فقط)، ولا تُحفظ أي صورة لوجهك ولا تُرفع إلى أي مكان.": "Face ID: the app turns your face into a “digital template” (numbers only) on your phone. No photo of your face is saved or uploaded anywhere.",
  "يُحفظ وقت كل بصمة بتوقيت الخادم، ولا يمكن لأحد تعديل السجل أو حذفه. أي اعتماد إداري يُضاف كسطر جديد مع اسم من اعتمده ووقته.": "Every punch is stamped with the server time, and no one can edit or delete the log. Any admin approval is added as a new line with the approver's name and time.",
  "تُفتح بصمة الحضور من 6:00 صباحًا، والحضور بعد 6:30 يُحتسب تأخيرًا، والحضور بعد انتهاء الحصة الأولى (7:40) يُحتسب غيابًا. الانصراف من 1:30 ظهرًا، والانصراف قبلها يُحتسب يومًا غير مكتمل. الجمعة والسبت لا يُحتسبان.": "Check-in opens at 6:00 AM; after 6:30 counts as late, and after the end of period 1 (7:40) counts as absent. Check-out is from 1:30 PM; earlier counts as an incomplete day. Fridays and Saturdays are not counted.",
  "إذا فشلت بصمة الوجه 3 مرات، يُسجَّل حضورك بحالة «يحتاج اعتماد» حتى يراجعه مدير القسم.": "If face recognition fails 3 times, your punch is saved as “Needs approval” until the section director reviews it.",
  "في حالة الحاجة إلى تأخير صباحي أو انصراف مبكر أو غياب يوم، يُقدَّم طلب استئذان من داخل «حاضر»، ولا يُعتمد إلا بعد موافقة مدير المدرسة. أقصى مدة للاستئذان ساعتان، والتأخير الصباحي المعتمد بيتمسح في حدود مدة الاستئذان.": "For a late arrival, early leave or a day's absence, submit a permission request inside Hader. It counts only after the principal approves it. The maximum is two hours, and approved lateness is cleared within the approved duration.",
  "يطلع على سجلك أنت ومدير قسم البنين فقط.": "Only you and the Boys Section Director can see your record.",
  "عند انتهاء عملك في المدرسة تُحذف بصمتك الرقمية.": "When your work at the school ends, your digital template is deleted.",

  // تسجيل الوجه والكاميرا
  "تسجيل بصمة الوجه": "Face enrolment",
  "سجّل بصمة الوجه": "Enrol your face",
  "الخطوة دي بتتعمل": "This step is done",
  "مرة واحدة بس": "only once",
  ". بص للكاميرا مباشرة، والتطبيق هيلتقط وشك لوحده في ثواني.": ". Look straight at the camera and the app will capture your face in seconds.",
  "النور يكون قدام وشك مش وراك.": "Keep the light in front of you, not behind you.",
  "شيل النضارة الشمس أو الكمامة.": "Remove sunglasses or a face mask.",
  "امسك الجوال قدام وشك على مسافة دراع تقريبًا.": "Hold the phone in front of your face at about arm's length.",
  "ابدأ التسجيل": "Start",
  "تم تسجيل بصمة الوجه بنجاح.": "Your face was enrolled successfully.",
  "جارٍ تحميل نظام التعرف على الوجه…": "Loading face recognition…",
  "جارٍ تجهيز الكاميرا…": "Preparing the camera…",
  "جارٍ فتح الكاميرا…": "Opening the camera…",
  "بص للكاميرا مباشرة وخلّي وشك جوه الدايرة": "Look straight at the camera and keep your face inside the circle",
  "بص للكاميرا مباشرة، والنور قدام وشك.": "Look straight at the camera with the light in front of you.",
  "قرّب الجوال من وشك شوية": "Bring the phone a little closer",
  "فيه أكتر من وش قدام الكاميرا. لازم تكون لوحدك": "More than one face in view. You need to be alone",
  "ثبّت الجوال وخلّي الإضاءة أحسن": "Hold the phone steady and improve the lighting",
  "تمام… خليك ثابت": "Good… hold still",
  "مش شايف وشك… قرّب الجوال شوية وخلّي النور قدامك": "Can't see your face… move closer with the light in front of you",
  "ما قدرناش نلتقط وشك بوضوح. قرّب الجوال وخلّي النور قدام وشك وجرّب تاني.": "We couldn't capture your face clearly. Move closer, face the light and try again.",
  "ما قدرناش نفتح الكاميرا. اقفل أي تطبيق تاني بيستخدمها وجرّب تاني.": "We couldn't open the camera. Close any other app using it and try again.",
  "الكاميرا اتفتحت بس الصورة ما وصلتش. اقفل التطبيق خالص وافتحه تاني.": "The camera opened but no image arrived. Close the app fully and reopen it.",
  "اسمح بالكاميرا: الإعدادات ← Safari ← الكاميرا ← سماح، وافتح التطبيق تاني.": "Allow the camera: Settings → Safari → Camera → Allow, then reopen the app.",
  "اسمح بالكاميرا: Chrome ← ⋮ ← الإعدادات ← إعدادات المواقع ← الكاميرا ← سماح، وافتح التطبيق تاني.": "Allow the camera: Chrome → ⋮ → Settings → Site settings → Camera → Allow, then reopen the app.",
  "الوش مش مطابق للبصمة المسجلة.": "The face doesn't match the enrolled template.",
  "إلغاء": "Cancel",
  "تأكيد الهوية": "Identity check",
  "للدخول على «حاضر» لازم نتأكد إنك إنت.": "To open Hader we need to confirm it's you.",
  "الدخول ببصمة الوجه": "Sign in with face",

  // الصفحة الرئيسية للمعلم
  "📌 مطلوب منك": "📌 To do",
  "📲 ثبّت «حاضر» على الشاشة الرئيسية": "📲 Add Hader to your home screen",
  "ثبّت «حاضر» على الشاشة الرئيسية": "Add Hader to your home screen",
  "🔔 فعّل الإشعارات عشان توصلك مواعيد حصصك": "🔔 Turn on notifications to get your period reminders",
  "تثبيت": "Install",
  "تفعيل": "Turn on",
  "Safari ← زر المشاركة ⬆️ ← إضافة إلى الشاشة الرئيسية": "Safari → Share ⬆️ → Add to Home Screen",
  "Chrome ← ⋮ ← إضافة إلى الشاشة الرئيسية": "Chrome → ⋮ → Add to Home Screen",
  "أهلًا أ.": "Welcome,",
  "أهلًا بيك ✓": "Welcome ✓",
  "الحضور": "Check-in",
  "الانصراف": "Check-out",
  "لم يُسجَّل": "Not recorded",
  "اليوم إجازة نهاية الأسبوع.": "Today is a weekend.",
  "تسجيل الحضور": "Check in",
  "✓ تم تسجيل الحضور": "✓ Checked in",
  "تسجيل الانصراف": "Check out",
  "البصمة تُفتح 6:00 ص · التأخير بعد 6:30 ص · الانصراف من 1:30 م": "Punch opens 6:00 AM · late after 6:30 AM · check-out from 1:30 PM",
  "حصصك النهارده": "Your periods today",
  "مفيش حصص مسجلة النهارده.": "No periods scheduled today.",
  "الحصة": "Period",
  "سجلي (آخر 14 يوم)": "My record (last 14 days)",
  "لسه مفيش بصمات.": "No punches yet.",
  "التاريخ": "Date",
  "الإشعارات": "Notifications",
  "تم تفعيل الإشعارات ✓": "Notifications turned on ✓",
  "ما قدرناش نفعّل الإشعارات.": "We couldn't turn on notifications.",
  "لازم تسمح بالإشعارات من إعدادات الجوال.": "Allow notifications in your phone settings.",
  "لازم تكون فاتح اللينك من Safari نفسه، ونظام iOS 16.4 أو أحدث.": "Open the link in Safari itself, on iOS 16.4 or later.",
  "على الآيفون لازم تضيف التطبيق للشاشة الرئيسية عشان الإشعارات والبصمة تشتغل صح:": "On iPhone, add the app to your home screen so notifications and punching work properly:",
  "اضغط زر": "Tap",
  "المشاركة": "Share",
  "انزل واختار": "scroll down and choose",
  "إضافة إلى الشاشة الرئيسية": "Add to Home Screen",
  "، وافتح «حاضر» من أيقونته على الشاشة.": ", then open Hader from its icon.",
  "تحت في Safari.": "at the bottom of Safari.",

  // البصمة
  "بصمة الحضور": "Check-in",
  "بصمة الانصراف": "Check-out",
  "تم تسجيل حضورك ✓": "You're checked in ✓",
  "تم تسجيل انصرافك ✓": "You're checked out ✓",
  "اليوم إجازة.": "Today is a day off.",
  "البصمة بتفتح الساعة 6:00 صباحًا.": "Punching opens at 6:00 AM.",
  "وقت البصمة انتهى لليوم.": "Punching has closed for today.",
  "لسه بدري على الانصراف (من 1:30). لو كملت هيتسجل يوم غير مكتمل. تكمل؟": "It's early to check out (from 1:30). If you continue, the day will be marked incomplete. Continue?",
  "البصمة فشلت 3 مرات. اتأكد من الإضاءة وجرّب تاني، ولو استمرت تواصل مع مدير القسم.": "Face check failed 3 times. Check the lighting and try again; if it continues, contact the section director.",
  "البصمة فشلت 3 مرات": "Face check failed 3 times",
  "سجّل بحالة يحتاج اعتماد": "Save as “Needs approval”",
  "سبب مختصر (اختياري)": "Short reason (optional)",
  "مثلًا: الإضاءة ضعيفة": "e.g. poor lighting",
  "اتسجل وفي انتظار الاعتماد.": "Saved and awaiting approval.",
  "، وهيراجعه مدير القسم.": ", and the section director will review it.",
  "(باقي": "(remaining",
  "محاولة)": "attempts)",

  // الاستئذان
  "طلب استئذان": "Permission request",
  "أي استئذان لازم": "Every permission needs",
  "موافقة مدير المدرسة": "the principal's approval",
  "من داخل التطبيق، والمدة": "inside the app, and it",
  "ما تزيدش عن ساعتين": "can't exceed two hours",
  ". لو اتوافق على استئذان التأخير، التأخير الصباحي بيتمسح في حدود مدة الاستئذان.": ". If a late-arrival permission is approved, the lateness is cleared within its duration.",
  "نوع الطلب": "Request type",
  "تأخير صباحي": "Late arrival",
  "انصراف مبكر": "Early leave",
  "غياب يوم": "Day absence",
  "هوصل الساعة": "I'll arrive at",
  "همشي الساعة": "I'll leave at",
  "السبب": "Reason",
  "اكتب السبب باختصار": "Write a short reason",
  "إرسال الطلب لمدير المدرسة": "Send to the principal",
  "طلباتي": "My requests",
  "النوع": "Type",
  "المدة": "Duration",
  "الحالة": "Status",
  "✓ موافق عليه": "✓ Approved",
  "✗ مرفوض": "✗ Rejected",
  "⏳ في انتظار الموافقة": "⏳ Awaiting approval",
  "مدة الاستئذان:": "Permission duration:",
  "دقيقة": "minutes",
  "وقت الوصول لازم يكون بعد 6:30 ص.": "Arrival time must be after 6:30 AM.",
  "وقت الانصراف لازم يكون قبل 1:30 م.": "Leaving time must be before 1:30 PM.",
  "مدة الاستئذان ما تزيدش عن ساعتين.": "A permission can't exceed two hours.",
  "اكتب السبب.": "Write the reason.",
  "تم إرسال الطلب لمدير المدرسة. هيوصلك إشعار بالرد.": "Request sent to the principal. You'll get a notification with the reply.",
  "يوم كامل": "Full day",
  "لحد": "until",
  "غياب بإذن معتمد": "Approved absence",
  "حاضر (استئذان معتمد)": "Present (approved permission)",
  "يوم مكتمل (استئذان معتمد)": "Complete day (approved permission)",

  // الحالات
  "حاضر": "Present",
  "متأخر": "Late",
  "غائب (بعد الحصة الأولى)": "Absent (after period 1)",
  "غائب": "Absent",
  "يوم مكتمل": "Complete day",
  "يوم غير مكتمل": "Incomplete day",
  "يحتاج اعتماد": "Needs approval",
  "«يحتاج اعتماد»": "“Needs approval”",
  "لم يسجل انصراف": "No check-out",
  "غياب بإذن": "Approved absence",

  // المدير
  "لوحة المدير ·": "Admin dashboard ·",
  "لوحة المدير": "Admin dashboard",
  "متابعة اليوم": "Today",
  "الاعتماد": "Approvals",
  "الاستئذان": "Permissions",
  "التقارير": "Reports",
  "المعلمون": "Teachers",
  "المعلمون (": "Teachers (",
  "الإجازات": "Holidays",
  "المعلم": "Teacher",
  "الوقت": "Time",
  "الجهاز": "Device",
  "جهاز": "Device",
  "⚠️ دخول من جهاز مختلف اليوم": "⚠️ Sign-in from a different device today",
  "⚠️ جهاز مختلف": "⚠️ Different device",
  "* حضور تم اعتماده يدويًا. الصفحة بتتحدث لوحدها.": "* Manually approved. This page updates live.",
  "مفيش معلمين لسه. ضيفهم من تبويب «المعلمون».": "No teachers yet. Add them from the Teachers tab.",
  "تقرير حتى الآن": "Report so far",
  "إرسال تقرير نهاية اليوم للإيميل": "Email the end-of-day report",
  "تمام، التقرير هيوصل إيميلك خلال دقيقة.": "Done. The report will reach your email within a minute.",
  "التقرير التلقائي بيوصل إيميلك كل يوم الساعة 2:00 ظهرًا. زرار نهاية اليوم بيبعت التقرير خلال دقيقة.": "The automatic report reaches your email every day at 2:00 PM. The end-of-day button sends it within a minute.",
  "بصمات تحتاج اعتماد": "Punches needing approval",
  "مفيش طلبات اعتماد.": "No approval requests.",
  "اعتماد": "Approve",
  "رفض": "Reject",
  "تم الاعتماد.": "Approved.",
  "تم الرفض.": "Rejected.",
  "طلبات في انتظار موافقة مدير المدرسة": "Requests awaiting the principal's approval",
  "لما توافق على استئذان تأخير صباحي، التأخير بيتمسح في حدود مدة الاستئذان (بحد أقصى ساعتين). استئذان الانصراف المبكر بيخلي اليوم مكتمل في حدود مدته، والغياب المعتمد بيظهر «غياب بإذن معتمد».": "Approving a late-arrival permission clears lateness within its duration (two hours max). An approved early leave keeps the day complete within its duration, and an approved absence shows as “Approved absence”.",
  "مفيش طلبات جديدة.": "No new requests.",
  "طلبات اتردّ عليها": "Answered requests",
  "لسه مفيش.": "None yet.",
  "وقت الطلب": "Requested at",
  "موافقة": "Approve",
  "موافقة على استئذان": "Approve the permission of",
  "رفض استئذان": "Reject the permission of",
  "تمت الموافقة.": "Approved.",
  "تقرير شامل": "Full report",
  "من": "From",
  "إلى": "To",
  "عرض وطباعة": "View & print",
  "تحميل Excel (CSV)": "Download Excel (CSV)",
  "تقرير حضور وانصراف المعلمين عن بُعد – «حاضر»": "Remote teachers' attendance report – Hader",
  "· وقت الإصدار": "· Issued",
  "تقرير": "Report",
  "حالة الحضور": "Check-in status",
  "حالة الانصراف": "Check-out status",
  "وقت الحضور": "Check-in time",
  "وقت الانصراف": "Check-out time",
  "دقائق التأخير": "Late minutes",
  "دقائق ناقصة": "Missing minutes",
  "ملاحظة": "Note",
  "اليوم": "Day",
  "المادة": "Subject",
  "مفيش بيانات في الفترة دي.": "No data for this period.",
  "إجازة:": "Holiday:",
  "إضافة معلم": "Add teacher",
  "الاسم": "Name",
  "الجوال": "Mobile",
  "إضافة وإنشاء الحساب": "Add & create account",
  "جارٍ الإنشاء…": "Creating…",
  "تم إنشاء الحساب.": "Account created.",
  "الاسم والإيميل مطلوبين.": "Name and email are required.",
  "بيانات الدخول المؤقتة — ابعتها لكل معلم (بتظهر مرة واحدة بس)": "Temporary sign-in details — send them to each teacher (shown only once)",
  "طباعة بطاقات الدخول (PDF) — بطاقة لكل معلم": "Print sign-in cards (PDF) — one per teacher",
  "واتساب": "WhatsApp",
  "البصمة / الجهاز": "Face / Device",
  "إعادة تسجيل الوجه": "Reset face",
  "إعادة كلمة المرور": "Reset password",
  "اتبعت رابط تغيير كلمة المرور على إيميل المعلم.": "A password reset link was sent to the teacher's email.",
  "تمت إعادة تعيين بصمة الوجه.": "Face template reset.",
  "هتتمسح بصمة الوجه والجهاز المسجل، والمعلم هيسجلهم من جديد (مثلًا لو غيّر جواله). تكمل؟": "The face template and registered device will be cleared and the teacher will enrol again (e.g. after changing phones). Continue?",
  "الإجازات الرسمية": "Official holidays",
  "الجمعة والسبت إجازة تلقائيًا. ضيف هنا أي إجازة رسمية تانية.": "Fridays and Saturdays are off automatically. Add any other official holiday here.",
  "اسم الإجازة": "Holiday name",
  "مثلًا: اليوم الوطني": "e.g. National Day",
  "إضافة": "Add",
  "حذف": "Delete",
  "مفيش إجازات مضافة.": "No holidays added.",
  "اختار التاريخ.": "Choose the date.",
  "جارٍ التحميل…": "Loading…",
  "بطاقات الدخول": "Sign-in cards",
  "«حاضر» — بطاقة دخول": "Hader — sign-in card",
  "إثبات الحضور والانصراف عن بُعد": "Remote check-in and check-out",
  "رابط التطبيق": "App link",
  "كلمة المرور المؤقتة": "Temporary password",
  "آيفون: افتح الرابط من": "iPhone: open the link in",
  "← زر المشاركة ⬆️ ← «إضافة إلى الشاشة الرئيسية». أندرويد: افتحه من": "→ Share ⬆️ → “Add to Home Screen”. Android: open it in",
  "← «تثبيت التطبيق».": "→ “Install app”.",
  "افتح «حاضر» من أيقونته وسجّل الدخول، واختار كلمة مرور جديدة.": "Open Hader from its icon, sign in and choose a new password.",
  "وافق على سياسة الاستخدام، وسجّل بصمة الوجه (بص للكاميرا مباشرة).": "Accept the usage policy and enrol your face (look straight at the camera).",
  "فعّل الإشعارات.": "Turn on notifications.",
  "البصمة كل يوم من 6:00 ص، والتأخير بعد 6:30، والانصراف من 1:30 م.": "Punch daily from 6:00 AM; late after 6:30; check-out from 1:30 PM.",
  "الاستئذان (تأخير صباحي / انصراف مبكر / غياب يوم) بيتطلب من التطبيق وبيحتاج موافقة مدير المدرسة، وأقصى مدة ساعتين.": "Permissions (late arrival / early leave / day absence) are requested in the app, need the principal's approval, and last two hours at most.",
  "إجازة نهاية الأسبوع": "Weekend",
  "الحساب": "Account",
  "تقدر تسجّل": "You can record",
  "حساب.": "account.",
  "تم إنشاء": "Created",
  "علوم": "Science",
  "رياضيات": "Math",
  "لغة عربية": "Arabic",
  "لغة إنجليزية": "English",
  "لغة إنجليزية + دراسات اجتماعية": "English + Social Studies",
  "طباعة تقرير حتى الآن": "Print report so far",
  "إرسال تقارير على الإيميل": "Email reports",
  "تقرير اليوم الحالي (حتى الآن)": "Today's report (so far)",
  "تقرير نهاية اليوم": "End-of-day report",
  "تقرير اليوم السابق": "Previous day's report",
  "تقرير الأسبوع السابق كامل": "Full previous week's report",
  "التقرير بيوصل إيميلك خلال دقيقة، وفيه مراجعاتك وملاحظاتك. «اليوم السابق» = آخر يوم دراسي قبل النهارده، و«الأسبوع السابق» = من الأحد للخميس اللي فاتوا. التقرير التلقائي بيوصل كل يوم الساعة 2:00 ظهرًا.": "The report reaches your email within a minute and includes your reviews and notes. “Previous day” = the last school day before today; “previous week” = last Sunday to Thursday. The automatic report arrives daily at 2:00 PM.",
  "◀ اليوم السابق": "◀ Previous day",
  "اليوم التالي ▶": "Next day ▶",
  "رجوع للنهارده": "Back to today",
  "مراجعة يوم": "Day review",
  "اليوم ده": "This day is",
  "متأخر / ناقص": "Late / partial",
  "تمت مراجعة": "Reviewed",
  "معلم في اليوم ده.": "teachers on this day.",
  "حالة البصمة": "Punch status",
  "مراجعة المدير": "Director review",
  "— اختار —": "— Choose —",
  "صحيح كما هو": "Valid as recorded",
  "حضر في المدرسة (يوم حضوري)": "Attended at school (in-person day)",
  "خلل تقني (يُحتسب حاضر في الموعد)": "Technical issue (counted on time)",
  "حاضر في الموعد (خلل تقني)": "On time (technical issue)",
  "يوم ناقص (غاب عن حصص)": "Partial day (missed periods)",
  "غياب بعذر / مهمة رسمية": "Excused absence / official duty",
  "غائب (البصمة غير معتمدة)": "Absent (punch not accepted)",
  "ملاحظة (مثلًا: غاب عن آخر حصتين)": "Note (e.g. missed the last two periods)",
  "حفظ": "Save",
  "✓ اتراجع": "✓ Reviewed",
  "لسه ما اتراجعش": "Not reviewed yet",
  "* حضور تم اعتماده يدويًا. المراجعة ما بتغيّرش البصمات الأصلية، بتتحفظ جنبها وبتظهر في التقارير.": "* Manually approved check-in. A review never changes the original punches; it is saved alongside them and shown in reports.",
  "اعتماد كل اللي لسه ما اتراجعش «صحيح كما هو»": "Mark all unreviewed as “Valid as recorded”",
  "طباعة تقرير اليوم ده": "Print this day's report",
  "أيام محتاجة مراجعة": "Days needing review",
  "الرقم = عدد المعلمين اللي لسه ما اتراجعوش في اليوم ده.": "The number = teachers not yet reviewed on that day.",
  "✓ كل الأيام اتراجعت.": "✓ All days reviewed.",
  "لم تتم المراجعة": "Not reviewed",
  "اختار نتيجة المراجعة الأول.": "Choose a review result first.",
};

const KEYS = Object.keys(D).filter(k => k.length > 1).sort((a, b) => b.length - a.length)
  .map(k => [new RegExp("(?<![\\u0621-\\u064A])" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\u0621-\\u064A])", "g"), D[k]]);
const AR = /[؀-ۿ]/;

export function T(str) {
  if (LANG !== "en" || !str || !AR.test(str)) return str;
  const lead = str.match(/^\s*/)[0], trail = str.match(/\s*$/)[0], core = str.trim();
  if (D[core]) return lead + D[core] + trail;
  let out = str;
  for (const [re, en] of KEYS) { re.lastIndex = 0; if (re.test(out)) { re.lastIndex = 0; out = out.replace(re, () => en); } }
  return out
    .replace(/(\d{1,2}:\d{2})\s?ص/g, "$1 AM").replace(/(\d{1,2}:\d{2})\s?م/g, "$1 PM")
    .replace(/(\d+)\s?د(?![؀-ۿ])/g, "$1 min")
    .replace(/ظهرًا/g, "PM").replace(/أ\.\s/g, "").replace(/؟/g, "?").replace(/،/g, ",");
}

const seen = new WeakMap();
function trNode(n) {
  if (n.nodeType === 3) {
    const p = n.parentElement;
    if (!p || p.closest("script,style,[data-notr]")) return;
    if (p.dataset && p.dataset.en && p.childNodes.length === 1) { if (n.data !== p.dataset.en) n.data = p.dataset.en; return; }
    if (seen.get(n) === n.data) return;
    const t = T(n.data);
    if (t !== n.data) n.data = t;
    seen.set(n, n.data);
  } else if (n.nodeType === 1) {
    if (n.closest("[data-notr]")) return;
    ["placeholder", "title", "aria-label"].forEach(a => { const v = n.getAttribute(a); if (v && AR.test(v)) n.setAttribute(a, T(v)); });
    n.childNodes.forEach(trNode);
  }
}

function applyDir() {
  const h = document.documentElement, dir = LANG === "en" ? "ltr" : "rtl", lbl = LANG === "en" ? "ع" : "EN";
  if (h.lang !== LANG) h.lang = LANG;
  if (h.dir !== dir) h.dir = dir;
  document.querySelectorAll("#langBtn").forEach(b => { if (b.textContent !== lbl) b.textContent = lbl; });
  if (LANG === "en" && document.title !== "Hader – Attendance") document.title = "Hader – Attendance";
}

export function initI18n(rerender) {
  const _c = window.confirm.bind(window), _a = window.alert.bind(window);
  window.confirm = m => _c(T(m));
  window.alert = m => _a(T(m));
  let busy = false;
  new MutationObserver(ms => {
    if (busy) return;
    busy = true;
    try {
    if (LANG !== "en") { applyDir(); return; }
    ms.forEach(m => {
      if (m.type === "characterData") trNode(m.target);
      else if (m.type === "attributes") trNode(m.target);
      else m.addedNodes.forEach(trNode);
    });
    applyDir();
    } finally { busy = false; }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title"] });
  document.addEventListener("click", e => {
    if (!e.target.closest("#langBtn")) return;
    LANG = LANG === "en" ? "ar" : "en";
    try { localStorage.setItem(KEY, LANG); } catch {}
    applyDir();
    if (LANG === "en") trNode(document.body); else location.reload();
  });
  applyDir();
  if (LANG === "en") trNode(document.body);
}
