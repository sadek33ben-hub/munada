// ══════════════════════════════════════════════════════════════
// 🚀 تهيئة الأداة (Initialization)
// ══════════════════════════════════════════════════════════════
//
// 🎯 يشغّل التهيئة عند فتح الأداة:
//    • autoSaveBeforeSwitch: حفظ تلقائي عند تبديل القسم
//    • initApp: التهيئة الأولى
//    • ربط أحداث لوحة المفاتيح
//
// ══════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════
// 💾 v15 — حفظ تلقائي عند تغيير القسم
// ══════════════════════════════════════════════════
function autoSaveBeforeSwitch(){
  const hasData = scores.some(r=>r.ord!==null);
  if(!hasData) return;
  saveScores();
  showToast(`💾 تم حفظ نتائج ${CLASSES[curClass].label} تلقائياً`);
}

// إغلاق modals بالنقر على الخلفية
document.getElementById('admQModal').addEventListener('click', function(e) {
  if (e.target === this) this.classList.remove('on');
});
// ESC للإدارة
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    document.getElementById('admQModal').classList.remove('on');
    document.getElementById('admPwScreen').classList.remove('on');
  }
});

// ══════════════════════════════════════════════════
// 🚀 INIT — تهيئة الأداة عند الفتح
// ══════════════════════════════════════════════════
(function initApp(){
  // ── إشعار مصدر البيانات ──
  const customBank = localStorage.getItem(ADM_DATA_KEY);
  const srcMsg = customBank
    ? `📦 بنك مخصص (${JSON.parse(customBank).length} سؤال) — من لوحة الإدارة`
    : `📚 بنك مدمج (${ACTIVE_QB.length} سؤال) — افتراضي`;
  setTimeout(()=> showToast(srcMsg), 800);

  // ── تحديث عنوان المتصفح ──
  document.title = `🎙️ المناداة — ${CLASSES[curClass].label} — v16`;

  // ── ضبط عداد الأسئلة ──
  const docQEl = document.getElementById('docQCount');
  if(docQEl) docQEl.textContent = ACTIVE_QB.length + ' سؤالاً';

  // ── تهيئة عناصر الشاشة الأولية ──
  const sTotEl=document.getElementById('sTot');
  const sTot2El=document.getElementById('sTot2');
  const tInfoEl=document.getElementById('tInfo');
  if(sTotEl) sTotEl.textContent = N;
  if(sTot2El) sTot2El.textContent = N;
  if(tInfoEl) tInfoEl.textContent = `المؤقت: دقيقتان / تلميذ`;

  // ── استعادة مظهر زر الفرض إذا كان مفعّلاً ──
  const examBtn=document.getElementById('examBtn');
  if(examBtn && examMode){
    examBtn.textContent='📝 فرض: مفعّل';
    examBtn.style.background='rgba(240,79,79,.22)';
    examBtn.style.borderColor='rgba(240,79,79,.65)';
    examBtn.style.color='var(--red)';
  }

  // ── تحديث عدادات الجلسة المستأنفة ──
  const remCount=rem.length;
  const calledCount=called.length;
  const sRemEl=document.getElementById('sRem');
  const sbREl=document.getElementById('sbR');
  const hRemEl=document.getElementById('hRem');
  const hCalledEl=document.getElementById('hCalled');
  if(sRemEl) sRemEl.textContent=remCount;
  if(sbREl) sbREl.textContent=remCount+' متبقٍ';
  if(hRemEl) hRemEl.textContent=remCount+' متبقٍ';
  if(hCalledEl) hCalledEl.textContent=calledCount+' نودي عليهم';
  if(_anyEvaluated) setTimeout(()=>showToast('📂 تم استئناف الجلسة — '+remCount+' تلميذ متبقٍ'),1200);

  renderTimer();
  renderGrid();
  renderResults();
  renderSessions();
  updateStats();
  updateProgress();
})();
