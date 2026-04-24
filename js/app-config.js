// ══════════════════════════════════════════════════════════════
// ⚙️ إعدادات ومتغيرات الحالة (Configuration & State)
// ══════════════════════════════════════════════════════════════
//
// 🎯 هذا الملف يحتوي:
//    • CONFIG: ثوابت الأداة (وقت، تأخيرات...)
//    • متغيرات الحالة الحالية (القسم الحالي، الأسئلة...)
//    • نظام ACTIVE_QB الديناميكي حسب المستوى والمادة
//
// ══════════════════════════════════════════════════════════════

// ── الإعدادات الأساسية ──
const CONFIG = {
  totalMinutes: 50,           // وقت الحصة الإجمالي
  matchExtraTime: 30,         // وقت إضافي لسؤال الربط
  correctShowMs: 1000,        // وقت عرض الإجابة الصحيحة
  nextStudentDelayMs: 1100,   // تأخير قبل التلميذ التالي
};

// ── متغيرات القسم الحالي ──
let curClass = 'ث2م1';
let ST = CLASSES[curClass].students;
let N = ST.length;
let TPT = 120;                            // دقيقتان لكل تلميذ
let SKEY = CLASSES[curClass].key;

// ══════════════════════════════════════════════════════════════
// 🆕 نظام ACTIVE_QB الديناميكي — يدعم كل المواد (تاريخ+جغرافيا+تربية مدنية)
// ══════════════════════════════════════════════════════════════

// بناء بنك الأسئلة الحالي بناءً على المستوى (aw1 أو th2)
// يجمع تلقائياً كل المواد المفعّلة في subjects.js
function buildActiveQB(level) {
  return getAllSubjectsBank(level);
}

let ACTIVE_QB = buildActiveQB(CLASSES[curClass].level);

// ── متغيرات حالة الجلسة ──
let scores = loadScores();

const _anyEvaluated = scores.some(r => r.ord !== null);
let examMode = localStorage.getItem('munada_examMode') === 'true';

let rem = _anyEvaluated
  ? scores.map((r,i) => i).filter(i => scores[i].ord === null && !scores[i].absent)
  : [...Array(N).keys()];

let called = _anyEvaluated
  ? scores.map((r,i) => i).filter(i => scores[i].ord !== null)
  : [];

let cur = null;
let tLeft = TPT, tim = null, autoTim = null, paused = false;
let curQList = [], curQIdx = 0, qLocked = false;
let mSel = null, mDone = {}, matchPtsVal = 0, matchWrongAttempts = 0;
let usedQIdx = new Set();
let usedSitIdx = new Set();
let seqMode = false;
let curWad = 0;
let curLvl = 0;
let curSubject = 'all'; // 🆕 المادة المختارة (all=كل المواد)
let sitMode = false;

// ── متغيرات الوظائف المتقدمة (v14) ──
let remedialMode = false;
let autoSpeakQ = false;
let selfEvalVal = 0;
let selfEvalPending = null;
let qStartTime = 0;

// ── متغيرات وضع الفرض (v16) ──
let examMatchSel = null;
let examMatchPairs = {};
