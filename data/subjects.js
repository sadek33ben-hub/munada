// ══════════════════════════════════════════════════════════════
// 📚 تعريف المواد — النظام الديناميكي
// ══════════════════════════════════════════════════════════════
//
// 🎯 هذا الملف هو "قلب" نظام المواد في الأداة
// 🎯 لإضافة مادة جديدة (فلسفة، تربية إسلامية...)، أضف كائناً هنا فقط!
//
// ✏️ كيف تضيف مادة جديدة؟
//
//   'code': {                      ← الرمز التقني (3 أحرف لاتينية)
//     name:   'اسم المادة',        ← الاسم الظاهر للمستخدم
//     icon:   '🌟',                ← أيقونة (إيموجي)
//     color:  '#4fa8f0',           ← لون التمييز (hex)
//     enabled: true,               ← true لتفعيل، false لإخفاء
//     banks: {
//       aw1: 'QB_CODE_AW1',        ← اسم متغير بنك أولى متوسط
//       th2: 'QB_CODE_TH2'         ← اسم متغير بنك ثانية متوسط
//     }
//   }
//
// ══════════════════════════════════════════════════════════════

const SUBJECTS = {

  // ──────── التاريخ ────────
  'tar': {
    name: 'تاريخ',
    icon: '📖',
    color: '#f6c90e',
    enabled: true,
    banks: {
      aw1: 'QB_HISTORY_AW1',
      th2: 'QB_HISTORY_TH2'
    }
  },

  // ──────── الجغرافيا ────────
  'geo': {
    name: 'جغرافيا',
    icon: '🌍',
    color: '#22d46b',
    enabled: true,
    banks: {
      aw1: 'QB_GEO_AW1',
      th2: 'QB_GEO_TH2'
    }
  },

  // ──────── التربية المدنية 🆕 ────────
  'civ': {
    name: 'تربية مدنية',
    icon: '⚖️',
    color: '#4fa8f0',
    enabled: true,
    banks: {
      aw1: 'QB_CIVICS_AW1',
      th2: 'QB_CIVICS_TH2'
    }
  }

  // ══════════════════════════════════════════════════════════════
  // ⬇️ أضف مواداً جديدة هنا (مثال: تربية إسلامية، فلسفة...)
  // ══════════════════════════════════════════════════════════════
  //
  // ,'isl': {
  //   name: 'تربية إسلامية',
  //   icon: '☪️',
  //   color: '#a78bfa',
  //   enabled: true,
  //   banks: {
  //     aw1: 'QB_ISLAM_AW1',
  //     th2: 'QB_ISLAM_TH2'
  //   }
  // }

};

// ══════════════════════════════════════════════════════════════
// 🔧 دوال مساعدة للتعامل مع المواد (لا تعدّل)
// ══════════════════════════════════════════════════════════════

// الحصول على بنك أسئلة مادة معينة لمستوى معين
function getSubjectBank(subjectCode, level) {
  const subject = SUBJECTS[subjectCode];
  if (!subject || !subject.enabled) return [];
  const bankName = subject.banks[level];
  if (!bankName) return [];
  return window[bankName] || [];
}

// الحصول على كل الأسئلة من كل المواد المفعّلة لمستوى معين
function getAllSubjectsBank(level) {
  let allQ = [];
  Object.keys(SUBJECTS).forEach(code => {
    const subject = SUBJECTS[code];
    if (!subject.enabled) return;
    const bank = getSubjectBank(code, level);
    allQ = allQ.concat(bank);
  });
  return allQ;
}

// الحصول على أسماء المواد المفعّلة
function getEnabledSubjects() {
  return Object.keys(SUBJECTS).filter(c => SUBJECTS[c].enabled);
}

// ترجمة رمز المادة لاسمها العربي
function getSubjectName(code) {
  return SUBJECTS[code] ? SUBJECTS[code].name : code;
}

// ترجمة رمز المادة لأيقونتها
function getSubjectIcon(code) {
  return SUBJECTS[code] ? SUBJECTS[code].icon : '📄';
}

// ترجمة رمز المادة للونها
function getSubjectColor(code) {
  return SUBJECTS[code] ? SUBJECTS[code].color : '#888';
}

// تصدير
window.SUBJECTS = SUBJECTS;
window.getSubjectBank = getSubjectBank;
window.getAllSubjectsBank = getAllSubjectsBank;
window.getEnabledSubjects = getEnabledSubjects;
window.getSubjectName = getSubjectName;
window.getSubjectIcon = getSubjectIcon;
window.getSubjectColor = getSubjectColor;
