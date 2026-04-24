// ══════════════════════════════════════════════════════════════
// ⚙️ لوحة الإدارة (Admin Panel)
// ══════════════════════════════════════════════════════════════
//
// 🎯 يحتوي كل ما يخص لوحة الإدارة:
//    • المصادقة بكلمة مرور
//    • إدارة الأسئلة (إضافة، تعديل، حذف)
//    • النسخ الاحتياطي (Export/Import JSON)
//    • الإحصائيات
//
// ══════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════
//  ⚙️ ADMIN ENGINE — محرك لوحة الإدارة
// ══════════════════════════════════════════════════

const ADM_PW_KEY   = 'munada_adm_pw';
const ADM_DATA_KEY = 'munada_adm_qbank';
const ADM_DEFAULT_PW = '1234';

// ── قراءة/كتابة كلمة المرور ──
function admGetPw()  { return localStorage.getItem(ADM_PW_KEY) || ADM_DEFAULT_PW; }
function admSetPw(p) { localStorage.setItem(ADM_PW_KEY, p); }

// ── قراءة/كتابة بنك الأسئلة المخصص ──
function admLoadBank() {
  try {
    const raw = localStorage.getItem(ADM_DATA_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch(e) { return null; }
}
function admSaveBank(bank) {
  localStorage.setItem(ADM_DATA_KEY, JSON.stringify(bank));
  // تطبيق التغييرات فوراً على الأداة
  _applyCustomBank(bank);
}

/**
 * 🆕 _applyCustomBank — يُحدّث بنوك الأسئلة النشطة في الأداة
 * النظام الجديد: يعمل مع كل المواد الديناميكية (تاريخ/جغرافيا/تربية مدنية/...)
 * يُستدعى تلقائياً بعد كل تعديل
 */
function _applyCustomBank(bank) {
  if (!bank) return;
  const sitqs = bank.filter(q => q._bank === 'sit' || q.t === 'sit-mcq');
  const aw1qs = bank.filter(q => q._bank === 'aw1' && q.t !== 'sit-mcq');
  const th2qs = bank.filter(q => (q._bank === 'th2' || !q._bank) && q.t !== 'sit-mcq');

  // 🆕 توزيع الأسئلة على البنوك حسب المادة (q.m) والمستوى
  const distributeTo = (qs, level) => {
    if (!qs.length) return;
    Object.keys(SUBJECTS).forEach(code => {
      const subj = SUBJECTS[code];
      const bankName = subj.banks[level];
      if (!bankName || !window[bankName]) return;
      const targetBank = window[bankName];
      const subjQs = qs.filter(q => q.m === code);
      if (subjQs.length > 0) {
        targetBank.length = 0;
        subjQs.forEach(q => targetBank.push(q));
      }
    });
  };

  distributeTo(aw1qs, 'aw1');
  distributeTo(th2qs, 'th2');

  if (sitqs.length > 0) {
    QB_SIT.length = 0;
    sitqs.forEach(q => QB_SIT.push(q));
  }

  // إعادة بناء ACTIVE_QB
  const level = CLASSES[curClass] ? (CLASSES[curClass].level || 'th2') : 'th2';
  const newActive = buildActiveQB(level);
  ACTIVE_QB.length = 0;
  newActive.forEach(q => ACTIVE_QB.push(q));
  usedQIdx = new Set();

  const el = document.getElementById('docQCount');
  if(el) el.textContent = ACTIVE_QB.length + ' سؤالاً';
}

// ── تطبيق البنك المحفوظ عند بدء الأداة ──
(function _initCustomBank() {
  const bank = admLoadBank();
  if (bank) _applyCustomBank(bank);
})();

// ── فتح لوحة الإدارة (مع كلمة مرور) ──
function openAdmin() {
  document.getElementById('admPwInp').value = '';
  document.getElementById('admPwErr').textContent = '';
  document.getElementById('admPwScreen').classList.add('on');
  setTimeout(() => document.getElementById('admPwInp').focus(), 200);
}
function admCheckPw() {
  const val = document.getElementById('admPwInp').value;
  if (val === admGetPw()) {
    document.getElementById('admPwScreen').classList.remove('on');
    document.getElementById('admOverlay').classList.add('on');
    admRenderQ();
    admRenderStats();
    const bank = admLoadBank();
    document.getElementById('admQsrc').textContent =
      bank ? `✅ بنك مخصص (${bank.length} سؤال)` : '📦 البنك الافتراضي المدمج';
  } else {
    document.getElementById('admPwErr').textContent = '❌ كلمة المرور غير صحيحة';
    document.getElementById('admPwInp').value = '';
    document.getElementById('admPwInp').focus();
  }
}
function admClosePw() {
  document.getElementById('admPwScreen').classList.remove('on');
}
function admClose() {
  document.getElementById('admOverlay').classList.remove('on');
  showToast('✅ تم حفظ التغييرات وتطبيقها فوراً');
}

// ── تبديل تبويبات الإدارة ──
function admGoTab(id, btn) {
  document.querySelectorAll('.adm-tab').forEach(t => t.classList.remove('on'));
  document.querySelectorAll('.adm-pg').forEach(p => p.classList.remove('on'));
  document.getElementById('adm-'+id).classList.add('on');
  btn.classList.add('on');
  if (id === 'settings') admRenderStats();
  if (id === 'students') admRenderStudents();   // 🆕
}

// ── الحصول على البنك الكامل للتعديل ──
function admGetFullBank() {
  const saved = admLoadBank();
  if (saved) return saved;
  // 🆕 إنشاء بنك من كل المواد المفعّلة (تاريخ + جغرافيا + تربية مدنية + ...)
  const all = [];
  Object.keys(SUBJECTS).forEach(code => {
    const subj = SUBJECTS[code];
    if (!subj.enabled) return;
    // أسئلة أولى متوسط
    const aw1bank = window[subj.banks.aw1];
    if (aw1bank) aw1bank.forEach(q => all.push({...q, _bank:'aw1'}));
    // أسئلة ثانية متوسط
    const th2bank = window[subj.banks.th2];
    if (th2bank) th2bank.forEach(q => all.push({...q, _bank:'th2'}));
  });
  // الوضعيات الإدماجية
  QB_SIT.forEach(q => all.push({...q, _bank:'sit'}));
  return all;
}

// ── عرض جدول الأسئلة ──
const _tN = {yn:'نعم/لا', mcq:'اختيار', mat:'ربط', 'sit-mcq':'وضعية'};
// 🆕 أسماء المواد ديناميكية من subjects.js
function _getMN(code) {
  if (!code) return '—';
  const s = SUBJECTS[code];
  return s ? `${s.icon} ${s.name}` : code;
}
const _lN = {1:'سهل', 2:'متوسط', 3:'صعب'};
const _bN = {th2:'ثانية م', aw1:'أولى م', sit:'وضعية'};

function admRenderQ() {
  const bank = admGetFullBank();
  const search = (document.getElementById('admQSearch').value || '').toLowerCase();
  const fType  = document.getElementById('admFType').value;
  const fMat   = document.getElementById('admFMat').value;
  const fLvl   = document.getElementById('admFLvl').value;
  const fBank  = document.getElementById('admFBank').value;

  let filtered = bank.map((q,i) => ({...q, _idx:i})).filter(q => {
    if (search && !(q.q||'').toLowerCase().includes(search)) return false;
    if (fType && q.t !== fType) return false;
    if (fMat  && q.m !== fMat)  return false;
    if (fLvl  && String(q.lvl) !== fLvl) return false;
    if (fBank) {
      const b = q._bank || (q.t==='sit-mcq'?'sit':'th2');
      if (b !== fBank) return false;
    }
    return true;
  });

  document.getElementById('admQCount').textContent =
    filtered.length + ' / ' + bank.length + ' سؤال';

  if (!filtered.length) {
    document.getElementById('admQWrap').innerHTML =
      '<div style="text-align:center;padding:24px;color:var(--mut);font-size:.85rem;">لا توجد أسئلة تطابق الفلاتر</div>';
    return;
  }

  document.getElementById('admQWrap').innerHTML = `
  <table class="adm-tbl">
    <thead><tr>
      <th>#</th><th>النوع</th><th>المادة</th><th>المستوى</th><th>البنك</th>
      <th>نص السؤال</th><th>إجراءات</th>
    </tr></thead>
    <tbody>
    ${filtered.map((q,fi) => {
      const bankKey = q._bank || (q.t==='sit-mcq'?'sit':'th2');
      const qShort = (q.q||'—').length > 65 ? q.q.slice(0,65)+'...' : (q.q||'—');
      return `<tr>
        <td style="color:var(--mut);font-size:.72rem;">${q._idx+1}</td>
        <td><span class="ab ab-${q.t.replace('-mcq','')}">${_tN[q.t]||q.t}</span></td>
        <td><span class="ab ab-${q.m}">${_getMN(q.m)}</span></td>
        <td><span class="ab ab-${q.lvl}">${_lN[q.lvl]||q.lvl}</span></td>
        <td style="font-size:.72rem;color:var(--pur)">${_bN[bankKey]||bankKey}</td>
        <td style="max-width:260px;line-height:1.5;">${qShort}</td>
        <td><div style="display:flex;gap:5px;">
          <button class="adm-btn adm-btn-blu adm-btn-sm" onclick="admOpenEditQ(${q._idx})">✏️</button>
          <button class="adm-btn adm-btn-red adm-btn-sm" onclick="admConfirmDelQ(${q._idx})">🗑️</button>
        </div></td>
      </tr>`;
    }).join('')}
    </tbody>
  </table>`;
}

// ── إضافة سؤال جديد ──
let _admEditIdx = null;
let _admMCQCount = 0;
let _admMatCount = 0;

function admOpenAddQ() {
  _admEditIdx = null;
  document.getElementById('admQModalTitle').textContent = '➕ سؤال جديد';
  document.getElementById('admQDelBtn').style.display = 'none';
  document.getElementById('aFType').value = 'yn';
  document.getElementById('aFMat').value = 'tar';
  document.getElementById('aFLvl').value = '1';
  document.getElementById('aFWad').value = '1';
  document.getElementById('aFBank').value = 'th2';
  document.getElementById('aFQ').value = '';
  document.getElementById('aFYNA').value = '1';
  document.getElementById('aFSupport').value = '';
  document.getElementById('aFP').value = '';
  _admMCQCount = 0; _admMatCount = 0;
  document.getElementById('aFMCQOpts').innerHTML = '';
  document.getElementById('aFMATPairs').innerHTML = '';
  admOnTypeChange();
  document.getElementById('admQModal').classList.add('on');
}

// ── تعديل سؤال موجود ──
function admOpenEditQ(idx) {
  const bank = admGetFullBank();
  const q = bank[idx];
  if (!q) return;
  _admEditIdx = idx;
  document.getElementById('admQModalTitle').textContent = '✏️ تعديل السؤال';
  document.getElementById('admQDelBtn').style.display = 'inline-flex';
  document.getElementById('aFType').value = q.t;
  document.getElementById('aFMat').value = q.m || 'tar';
  document.getElementById('aFLvl').value = q.lvl || 1;
  document.getElementById('aFWad').value = q.wad || 1;
  document.getElementById('aFBank').value = q._bank || (q.t==='sit-mcq'?'sit':'th2');
  document.getElementById('aFQ').value = q.q || '';
  document.getElementById('aFSupport').value = q.support || '';
  document.getElementById('aFP').value = (q.P||[]).join(',');
  _admMCQCount = 0; _admMatCount = 0;
  document.getElementById('aFMCQOpts').innerHTML = '';
  document.getElementById('aFMATPairs').innerHTML = '';

  if (q.t === 'yn') {
    document.getElementById('aFYNA').value = q.a;
  } else if (q.t === 'mcq' || q.t === 'sit-mcq') {
    (q.o || []).forEach((opt, oi) => {
      admAddMCQOpt();
      const inp = document.getElementById('amopt_'+(_admMCQCount-1));
      if (inp) inp.value = opt;
      if (oi === q.a) document.getElementById('amcorr_'+(_admMCQCount-1)).classList.add('on');
    });
  } else if (q.t === 'mat') {
    (q.L || []).forEach((l, li) => {
      admAddMatPair();
      const pi = _admMatCount - 1;
      const li_el = document.getElementById('ampL_'+pi);
      const ri_el = document.getElementById('ampR_'+pi);
      if (li_el) li_el.value = l;
      if (ri_el) ri_el.value = (q.R||[])[li] || '';
    });
  }

  admOnTypeChange();
  document.getElementById('admQModal').classList.add('on');
}

function admOnTypeChange() {
  const t = document.getElementById('aFType').value;
  document.getElementById('aFYN').style.display   = (t==='yn') ? 'block' : 'none';
  document.getElementById('aFMCQ').style.display  = (t==='mcq'||t==='sit-mcq') ? 'block' : 'none';
  document.getElementById('aFMAT').style.display  = (t==='mat') ? 'block' : 'none';
  document.getElementById('aFSitWrap').style.display = (t==='sit-mcq') ? 'block' : 'none';
  // تلقائي: بنك sit للوضعيات
  if (t === 'sit-mcq') document.getElementById('aFBank').value = 'sit';
  // إنشاء خيارات افتراضية للاختيار
  if ((t==='mcq'||t==='sit-mcq') && _admMCQCount === 0) {
    admAddMCQOpt(); admAddMCQOpt(); admAddMCQOpt(); admAddMCQOpt();
    document.getElementById('amcorr_0').classList.add('on');
  }
  if (t==='mat' && _admMatCount === 0) {
    admAddMatPair(); admAddMatPair(); admAddMatPair();
    document.getElementById('aFP').value = '0,1,2';
  }
}

function admAddMCQOpt() {
  const i = _admMCQCount++;
  const div = document.createElement('div');
  div.className = 'adm-opt-row';
  div.innerHTML = `
    <button class="adm-corr-btn" id="amcorr_${i}" onclick="admSetCorrect(${i})" title="الجواب الصحيح">✓</button>
    <input class="adm-inp" type="text" id="amopt_${i}" placeholder="الخيار ${i+1}">
    <button onclick="this.closest('.adm-opt-row').remove()"
      style="width:26px;height:26px;border-radius:50%;border:1px solid rgba(240,79,79,.3);background:rgba(240,79,79,.07);color:var(--red);cursor:pointer;font-size:.75rem;flex-shrink:0;">✕</button>
  `;
  document.getElementById('aFMCQOpts').appendChild(div);
}

function admSetCorrect(i) {
  document.querySelectorAll('#aFMCQOpts .adm-corr-btn').forEach((b,bi) => b.classList.toggle('on', bi===i));
}

function admAddMatPair() {
  const i = _admMatCount++;
  const row = document.createElement('div');
  row.className = 'adm-pair-grid';
  row.innerHTML = `
    <input class="adm-inp" type="text" id="ampL_${i}" placeholder="العمود الأيمن ${i+1}">
    <input class="adm-inp" type="text" id="ampR_${i}" placeholder="العمود الأيسر ${i+1}">
    <button class="adm-pair-del" onclick="this.closest('.adm-pair-grid').remove()">✕</button>
  `;
  document.getElementById('aFMATPairs').appendChild(row);
}

// ── حفظ السؤال ──
function admSaveQ() {
  const t    = document.getElementById('aFType').value;
  const m    = document.getElementById('aFMat').value;
  const lvl  = parseInt(document.getElementById('aFLvl').value);
  const wad  = parseInt(document.getElementById('aFWad').value);
  const bank = document.getElementById('aFBank').value;
  const q    = document.getElementById('aFQ').value.trim();

  if (!q) { admToast('⚠️ اكتب نص السؤال أولاً'); return; }

  let qObj = { t, m, lvl, wad, _bank: bank, q };

  if (t === 'yn') {
    qObj.a = parseInt(document.getElementById('aFYNA').value);

  } else if (t === 'mcq' || t === 'sit-mcq') {
    const opts = [];
    document.querySelectorAll('#aFMCQOpts .adm-opt-row').forEach(row => {
      const inp = row.querySelector('input[type=text]');
      if (inp && inp.value.trim()) opts.push(inp.value.trim());
    });
    const corrBtns = document.querySelectorAll('#aFMCQOpts .adm-corr-btn');
    let corrIdx = 0;
    corrBtns.forEach((b,bi) => { if(b.classList.contains('on')) corrIdx = bi; });
    if (opts.length < 2) { admToast('⚠️ أضف خيارين على الأقل'); return; }
    qObj.o = opts;
    qObj.a = corrIdx;
    if (t === 'sit-mcq') qObj.support = document.getElementById('aFSupport').value.trim();

  } else if (t === 'mat') {
    const Ls = [], Rs = [];
    document.querySelectorAll('#aFMATPairs .adm-pair-grid').forEach(row => {
      const inps = row.querySelectorAll('input');
      if (inps[0] && inps[0].value.trim()) Ls.push(inps[0].value.trim());
      if (inps[1] && inps[1].value.trim()) Rs.push(inps[1].value.trim());
    });
    const Praw = document.getElementById('aFP').value.trim();
    const P = Praw.split(',').map(x => parseInt(x.trim())).filter(x => !isNaN(x));
    if (Ls.length < 2) { admToast('⚠️ أضف زوجين على الأقل'); return; }
    if (P.length !== Ls.length) { admToast('⚠️ عدد قيم P يجب أن يساوي عدد الأزواج'); return; }
    qObj.L = Ls; qObj.R = Rs; qObj.P = P;
  }

  const fullBank = admGetFullBank();
  if (_admEditIdx !== null) {
    fullBank[_admEditIdx] = qObj;
    admToast('✅ تم تحديث السؤال');
  } else {
    fullBank.push(qObj);
    admToast('✅ تمت إضافة السؤال');
  }

  admSaveBank(fullBank);
  admCloseModal('admQModal');
  admRenderQ();
  admRenderStats();
  // تحديث شارة عدد الأسئلة
  document.getElementById('admQsrc').textContent = `✅ بنك مخصص (${fullBank.length} سؤال)`;
}

// ── حذف سؤال ──
function admConfirmDelQ(idx) {
  if (!confirm('حذف هذا السؤال نهائياً؟')) return;
  const bank = admGetFullBank();
  bank.splice(idx, 1);
  admSaveBank(bank);
  admRenderQ();
  admRenderStats();
  admToast('🗑️ تم حذف السؤال');
}
function admDeleteQ() {
  if (_admEditIdx === null) return;
  admCloseModal('admQModal');
  admConfirmDelQ(_admEditIdx);
}

// ── الإحصائيات — 🆕 ديناميكية لكل المواد ──
function admRenderStats() {
  const bank = admGetFullBank();
  const th2 = bank.filter(q => (q._bank||'th2') === 'th2').length;
  const aw1 = bank.filter(q => q._bank === 'aw1').length;
  const sit = bank.filter(q => q._bank === 'sit' || q.t === 'sit-mcq').length;

  // إحصائيات لكل مادة مفعّلة
  let subjStats = '';
  Object.keys(SUBJECTS).forEach(code => {
    const subj = SUBJECTS[code];
    if (!subj.enabled) return;
    const count = bank.filter(q => q.m === code).length;
    subjStats += `
      <div class="adm-sbox"><div class="adm-snum" style="color:${subj.color}">${count}</div>
      <div class="adm-slbl">${subj.icon} ${subj.name}</div></div>`;
  });

  document.getElementById('admStats').innerHTML = `
    <div class="adm-sbox"><div class="adm-snum cg">${bank.length}</div><div class="adm-slbl">إجمالي الأسئلة</div></div>
    <div class="adm-sbox"><div class="adm-snum cb">${th2}</div><div class="adm-slbl">ثانية متوسط</div></div>
    <div class="adm-sbox"><div class="adm-snum cgn">${aw1}</div><div class="adm-slbl">أولى متوسط</div></div>
    <div class="adm-sbox"><div class="adm-snum" style="color:var(--pur)">${sit}</div><div class="adm-slbl">وضعيات إدماجية</div></div>
    ${subjStats}
  `;
}

// ── تغيير كلمة المرور ──
function admChangePw() {
  const p1 = document.getElementById('admNewPw1').value;
  const p2 = document.getElementById('admNewPw2').value;
  if (!p1) { admToast('⚠️ أدخل كلمة المرور الجديدة'); return; }
  if (p1 !== p2) { admToast('⚠️ كلمتا المرور غير متطابقتين'); return; }
  admSetPw(p1);
  document.getElementById('admNewPw1').value = '';
  document.getElementById('admNewPw2').value = '';
  admToast('✅ تم تغيير كلمة المرور بنجاح');
}

// ── تصدير / استيراد ──
function admExportAll() {
  const bank = admGetFullBank();
  const blob = new Blob([JSON.stringify(bank, null, 2)], {type: 'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `munada_questions_${new Date().toLocaleDateString('ar-DZ').replace(/\//g,'-')}.json`;
  a.click();
  admToast('✅ تم تصدير ' + bank.length + ' سؤال');
}

function admImportJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      if (!Array.isArray(data)) throw new Error('الملف يجب أن يحتوي على مصفوفة من الأسئلة');
      if (!confirm(`استيراد ${data.length} سؤال؟\nهل تريد إضافتها للموجودة أم استبدالها؟\n(موافق = إضافة، إلغاء = استبدال)`)) {
        // استبدال
        admSaveBank(data);
      } else {
        // إضافة
        const current = admGetFullBank();
        admSaveBank([...current, ...data]);
      }
      admRenderQ();
      admRenderStats();
      const nb = admLoadBank();
      admToast(`✅ تم الاستيراد — ${nb ? nb.length : 0} سؤال الآن`);
    } catch(err) { admToast('❌ خطأ: ' + err.message); }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function admResetToBuiltin() {
  if (!confirm('⚠️ ستُحذف كل تعديلاتك وستعود الأسئلة الافتراضية. هل أنت متأكد؟')) return;
  localStorage.removeItem(ADM_DATA_KEY);
  // إعادة تحميل بنوك الأسئلة الأصلية
  location.reload();
}

// ── مساعد: إغلاق modal ──
function admCloseModal(id) {
  document.getElementById(id).classList.remove('on');
}

// ── مساعد: toast الإدارة ──
function admToast(msg) { showToast(msg); }

// ══════════════════════════════════════════════════════════════
// 🆕 👥 إدارة التلاميذ (v17)
// ══════════════════════════════════════════════════════════════
// التلاميذ المضافون/المحذوفون يُحفظون في localStorage
// ويُدمجون مع القائمة الأصلية في classes.js عند تحميل الأداة

const STU_STORE_KEY = 'munada_custom_students';

function admLoadCustomStudents() {
  try {
    const s = localStorage.getItem(STU_STORE_KEY);
    return s ? JSON.parse(s) : {};
  } catch(e) { return {}; }
}

function admSaveCustomStudents(data) {
  localStorage.setItem(STU_STORE_KEY, JSON.stringify(data));
}

// عرض قائمة التلاميذ للقسم المختار
function admRenderStudents() {
  const classKey = document.getElementById('admStuClassSel').value;
  const cls = CLASSES[classKey];
  if (!cls) return;

  const listEl = document.getElementById('admStuList');
  const countEl = document.getElementById('admStuCount');
  const students = cls.students;

  countEl.textContent = students.length + ' تلميذ';

  if (students.length === 0) {
    listEl.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:20px;color:var(--mut);">لا يوجد تلاميذ في هذا القسم</div>';
    return;
  }

  listEl.innerHTML = students.map((s, i) => `
    <div style="background:rgba(15,29,53,.6);border:1px solid rgba(246,201,14,.15);border-radius:10px;padding:10px 12px;display:flex;align-items:center;gap:10px;">
      <div style="background:var(--gold);color:#000;font-weight:700;border-radius:50%;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:.75rem;flex-shrink:0;">${i+1}</div>
      <div style="flex:1;min-width:0;">
        <div style="font-weight:700;color:var(--txt);font-size:.9rem;overflow:hidden;text-overflow:ellipsis;">${s[0]} ${s[1]}</div>
      </div>
      <button onclick="admConfirmDelStudent(${i})" style="background:rgba(240,79,79,.12);border:1px solid rgba(240,79,79,.3);color:var(--red);border-radius:6px;padding:4px 8px;cursor:pointer;font-size:.75rem;" title="حذف">🗑️</button>
    </div>
  `).join('');
}

// فتح نافذة إضافة تلميذ
function admOpenAddStudent() {
  document.getElementById('admStuLast').value = '';
  document.getElementById('admStuFirst').value = '';
  document.getElementById('admStuModal').style.display = 'flex';
  setTimeout(() => document.getElementById('admStuLast').focus(), 100);
}

// تأكيد إضافة تلميذ
function admConfirmAddStudent() {
  const last = document.getElementById('admStuLast').value.trim();
  const first = document.getElementById('admStuFirst').value.trim();
  if (!last || !first) {
    admToast('⚠️ يجب إدخال اللقب والاسم');
    return;
  }
  const classKey = document.getElementById('admStuClassSel').value;

  // إضافة إلى CLASSES (في الذاكرة)
  CLASSES[classKey].students.push([last, first]);

  // حفظ في localStorage
  const custom = admLoadCustomStudents();
  if (!custom[classKey]) custom[classKey] = {added: [], removed: []};
  if (!custom[classKey].added) custom[classKey].added = [];
  custom[classKey].added.push([last, first]);
  admSaveCustomStudents(custom);

  document.getElementById('admStuModal').style.display = 'none';
  admRenderStudents();
  admToast(`✅ تمت إضافة التلميذ: ${last} ${first}`);

  // إذا كان القسم الحالي → إعادة تحميل الأسماء
  if (classKey === curClass) {
    ST = CLASSES[curClass].students;
    N = ST.length;
    if (typeof renderGrid === 'function') renderGrid();
    document.getElementById('totalBdg').textContent = N + ' تلميذاً';
  }
}

// تأكيد حذف تلميذ
function admConfirmDelStudent(idx) {
  const classKey = document.getElementById('admStuClassSel').value;
  const stu = CLASSES[classKey].students[idx];
  if (!stu) return;

  if (!confirm(`⚠️ هل تريد حذف التلميذ "${stu[0]} ${stu[1]}" من ${CLASSES[classKey].label}؟\n\nسيتم حذف نتائجه أيضاً.`)) return;

  // الحذف من CLASSES
  CLASSES[classKey].students.splice(idx, 1);

  // حفظ في localStorage — نحفظ الفهارس الأصلية للتلاميذ المحذوفين
  // الأفضل: إعادة بناء كل شيء من الحالة الحالية
  const custom = admLoadCustomStudents();
  if (!custom[classKey]) custom[classKey] = {added: [], removed: []};

  // نُعيد حساب القائمة الكاملة (الأصلية + المضافين)
  // عندما يحمل الملف من جديد، classes.js يدمج هذه التغييرات
  // لذلك نحفظ: added = كل التلاميذ الحاليين بعد الحذف - الأصليين
  // الأبسط: حفظ القائمة الكاملة للقسم
  custom[classKey] = {
    snapshot: CLASSES[classKey].students.slice()
  };
  admSaveCustomStudents(custom);

  admRenderStudents();
  admToast(`🗑️ تم حذف التلميذ: ${stu[0]} ${stu[1]}`);

  // إذا كان القسم الحالي → إعادة تحميل
  if (classKey === curClass) {
    ST = CLASSES[curClass].students;
    N = ST.length;
    if (typeof renderGrid === 'function') renderGrid();
    document.getElementById('totalBdg').textContent = N + ' تلميذاً';
  }
}
