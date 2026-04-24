// ══════════════════════════════════════════════════════════════
// 📝 وضع الفرض الرسمي (Exam Mode — v16)
// ══════════════════════════════════════════════════════════════
//
// 🎯 يحتوي منطق وضع الفرض:
//    • toggleExam: تفعيل/إيقاف
//    • showExamMatch: عرض الربط بدون تصحيح
//    • pickLExam, pickRExam: الربط الحر
//
// 📦 أسئلة الفرض موجودة في data/questions-exam.js
//
// ══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  📝 v16 — وضع الفرض الرسمي
// ═══════════════════════════════════════════════════════════════════════

// ── متغيرات الفرض معرّفة أعلى الكود ─────────────────────────────────

// ══ دوال وضع الفرض — عامة مباشرة (خارج أي IIFE) ══════════════════════

// تفعيل/إيقاف وضع الفرض
function toggleExam(){
  examMode = !examMode;
  localStorage.setItem('munada_examMode', examMode);
  var btn = document.getElementById('examBtn');
  if(!btn) return;
  if(examMode){
    btn.textContent = '📝 فرض: مفعّل';
    btn.style.background='rgba(240,79,79,.22)';
    btn.style.borderColor='rgba(240,79,79,.65)';
    btn.style.color='var(--red)';
    showToast('📝 وضع الفرض مفعّل — 4 أسئلة');
  } else {
    btn.textContent = '📝 فرض: موقوف';
    btn.style.background='rgba(240,79,79,.08)';
    btn.style.borderColor='rgba(240,79,79,.3)';
    btn.style.color='var(--red)';
    showToast('📝 وضع الفرض موقوف');
  }
}

// عرض سؤال الربط الحر — بدون تصحيح ولا تغذية راجعة
function showExamMatch(q){
  examMatchSel   = null;
  examMatchPairs = {};
  qLocked = false;
  var body = document.getElementById('qBody');
  if(!body) return;
  body.innerHTML =
    '<div style="font-size:.76rem;color:var(--blu);font-weight:700;margin-bottom:10px;padding:7px 13px;background:rgba(79,168,240,.07);border-radius:10px;border:1px solid rgba(79,168,240,.22);">🔗 اربط كل عنصر من العمود الأول بما يناسبه في العمود الثاني</div>'+
    '<div class="match-g">'+
      '<div><div class="mcol-t">العمود الأول</div>'+
        q.L.map(function(x,i){return '<div class="mitem" id="eml'+i+'" onclick="pickLExam('+i+')">'+x+'</div>';}).join('')+
      '</div>'+
      '<div><div class="mcol-t">العمود الثاني</div>'+
        q.R.map(function(x,i){return '<div class="mitem" id="emr'+i+'" onclick="pickRExam('+i+')">'+x+'</div>';}).join('')+
      '</div>'+
    '</div>';
}

// اختيار عنصر يسار
function pickLExam(i){
  if(qLocked) return;
  if(examMatchPairs.hasOwnProperty(i)) return;
  examMatchSel = i;
  var q = curQList[curQIdx];
  q.L.forEach(function(_,li){
    var el = document.getElementById('eml'+li);
    if(!el) return;
    if(examMatchPairs.hasOwnProperty(li)) el.className='mitem paired';
    else if(li===i)                        el.className='mitem sel';
    else                                   el.className='mitem';
  });
}

// اختيار عنصر يمين — ربط حر بدون أي تصحيح فوري
function pickRExam(i){
  if(qLocked || examMatchSel===null) return;
  if(Object.values(examMatchPairs).indexOf(i)!==-1) return;
  var q    = curQList[curQIdx];
  var lIdx = examMatchSel;
  examMatchPairs[lIdx] = i;
  var lEl = document.getElementById('eml'+lIdx);
  var rEl = document.getElementById('emr'+i);
  if(lEl) lEl.className='mitem paired';
  if(rEl) rEl.className='mitem paired';
  examMatchSel = null;
  q.L.forEach(function(_,li){
    if(!examMatchPairs.hasOwnProperty(li)){
      var el=document.getElementById('eml'+li);
      if(el) el.className='mitem';
    }
  });
  var pairsCount = Object.keys(examMatchPairs).length;
  var ptsEl = document.getElementById('matchPts');
  if(ptsEl){ptsEl.textContent='الأزواج المكتملة: '+pairsCount+' / '+q.L.length;ptsEl.className='match-pts on';}
  // اكتمل الربط — احسب النقطة وانتقل بصمت بدون تصحيح
  if(pairsCount===q.L.length){
    qLocked=true;
    var correct=0;
    q.L.forEach(function(_,li){
      if(q.P[li]===examMatchPairs[li]) correct++;
    });
    // انتقال مباشر بدون إظهار الصح والخطأ
    setTimeout(function(){recQ(correct===q.L.length, correct/q.L.length);}, 400);
  }
}
