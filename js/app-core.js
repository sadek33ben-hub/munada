// ══════════════════════════════════════════════════════════════
// 🎙️ المنطق الأساسي للأداة (Core Logic)
// ══════════════════════════════════════════════════════════════
//
// 🎯 هذا الملف يحتوي:
//    • منطق المناداة (callNext, skipStudent, retryAbsent)
//    • عرض الأسئلة والتصحيح (showQ, ansYN, ansMCQ, pickL, pickR)
//    • التقدير والإحصائيات (recQ, finishStudent, updateStats)
//    • النتائج والتصدير (renderResults, expCSV, expJSON)
//    • Portfolio والتحليل (saveToPortfolio, renderAnalysis)
//    • الشارات (BADGES_DEF, checkBadges, showBadge)
//    • الإحصائيات الختامية (showFinalStats)
//
// ⚠️ هذا ملف كبير نسبياً لكنه مترابط — يُنصح بعدم تقسيمه
// ⚠️ التعديل فيه يتطلب فهم المنطق الكامل
//
// ══════════════════════════════════════════════════════════════

function switchWad(v){ curWad=Number(v); usedQIdx=new Set(); }
// ── تبديل المستوى ──
function switchLvl(v){ curLvl=Number(v); usedQIdx=new Set(); }
// ── 🆕 تبديل المادة (all=كل المواد، tar=تاريخ، geo=جغرافيا، civ=تربية مدنية) ──
function switchSubject(v){
  curSubject = v;
  usedQIdx = new Set();
  const subj = v==='all' ? 'كل المواد' : getSubjectName(v);
  const icon = v==='all' ? '📚' : getSubjectIcon(v);
  if(typeof showToast === 'function') showToast(`${icon} المادة المختارة: ${subj}`);
}
// ── تفعيل/إيقاف الوضعية الإدماجية — v14: مؤقت تكيفي 3 دقائق ──
function toggleSit(){
  sitMode=!sitMode;
  usedSitIdx=new Set();
  const btn=document.getElementById('sitBtn');
  if(btn){
    btn.textContent=sitMode?'🧩 وضعية: مفعّل':'🧩 وضعية: موقوف';
    btn.style.background=sitMode?'rgba(167,139,250,.25)':'rgba(167,139,250,.08)';
    btn.style.borderColor=sitMode?'rgba(167,139,250,.7)':'rgba(167,139,250,.3)';
  }
  // v14: عند تفعيل الوضعية الإدماجية يصبح الوقت 3 دقائق
  if(sitMode){
    showToast('🧩 وضع الوضعية الإدماجية: المؤقت سيكون 3 دقائق لكل تلميذ');
  }
}

// ══════════════════════════════════════════════════
// v14 — دوال جديدة
// ══════════════════════════════════════════════════

// ── 1. وضع المعالجة البيداغوجية ──
function toggleRemedial(){
  remedialMode=!remedialMode;
  const btn=document.getElementById('remBtn');
  if(remedialMode){
    btn.classList.add('btn-remedial-on');
    btn.textContent='🔧 معالجة: مفعّل';
    // ضبط الفلاتر تلقائياً
    document.getElementById('lvlSelect').value='1';
    document.getElementById('wadSelect').value='1';
    switchLvl(1); switchWad(1);
    showToast('🔧 وضع المعالجة: سهل + وضعية 1 — التلاميذ دون 10 محددون باللون البرتقالي');
  } else {
    btn.classList.remove('btn-remedial-on');
    btn.textContent='🔧 معالجة';
    showToast('🔧 وضع المعالجة: موقوف');
  }
  renderGrid();
}

// ── 2. Fullscreen ──
function toggleFullscreen(){
  if(!document.fullscreenElement){
    document.documentElement.requestFullscreen().catch(()=>{});
  } else {
    document.exitFullscreen().catch(()=>{});
  }
}

// ── 3. تبديل القراءة الصوتية التلقائية للأسئلة ──
function toggleAutoSpeak(){
  autoSpeakQ=!autoSpeakQ;
  const btn=document.getElementById('autoSpeakBtn');
  btn.textContent=autoSpeakQ?'🔉 قراءة: مفعّل':'🔉 قراءة: موقوف';
  btn.style.background=autoSpeakQ?'rgba(79,168,240,.25)':'rgba(79,168,240,.08)';
  showToast(autoSpeakQ?'🔉 سيُقرأ نص السؤال تلقائياً':'🔇 القراءة التلقائية موقوفة');
}

// ── 4. قراءة السؤال الحالي صوتياً (يدوياً) ──
function speakQuestion(){
  const txt=document.getElementById('qTxt').textContent;
  if(!txt||txt==='—') return;
  const btn=document.getElementById('qSpeakBtn');
  btn.classList.add('reading');
  speak(txt);
  setTimeout(()=>btn.classList.remove('reading'),2500);
}

// ── 5. تحديث مؤشر التقدم ──
function updateProgress(){
  const done=called.length;
  const total=N;
  document.getElementById('progressPill').innerHTML=`✅ ${done} / ${total}`;
  const t2=document.getElementById('sTot2');
  if(t2) t2.textContent=total;
}

// ── 6. التأمل الذاتي — اختيار نجمة ──
function selectStar(v){
  selfEvalVal=v;
  const labels=['','لم أفهم جيداً 😟','فهمت قليلاً 😐','فهمت بشكل معقول 🙂','فهمت جيداً 😊','فهمت تماماً 🌟'];
  document.querySelectorAll('.self-eval-star').forEach((s,i)=>{
    s.classList.toggle('active', i<v);
  });
  document.getElementById('selfEvalLabel').textContent=labels[v]||'';
  document.getElementById('selfEvalConfirm').disabled=false;
}

// ── 7. تأكيد التأمل الذاتي وحفظه ──
function confirmSelfEval(){
  if(selfEvalPending===null) return;
  const idx=selfEvalPending;
  if(scores[idx]){
    scores[idx].selfEval=selfEvalVal;
    saveScores();
  }
  document.getElementById('selfEvalWrap').classList.remove('on');
  selfEvalPending=null;
  selfEvalVal=0;
  // إعادة تعيين النجوم
  document.querySelectorAll('.self-eval-star').forEach(s=>s.classList.remove('active'));
  document.getElementById('selfEvalLabel').textContent='';
  document.getElementById('selfEvalConfirm').disabled=true;
  // الانتقال للتلميذ التالي
  setTimeout(()=>callNext(), CONFIG.nextStudentDelayMs);
}

// ── 7b. تخطي التأمل الذاتي ──
function skipSelfEval(){
  document.getElementById('selfEvalWrap').classList.remove('on');
  selfEvalPending=null;
  selfEvalVal=0;
  document.querySelectorAll('.self-eval-star').forEach(s=>s.classList.remove('active'));
  document.getElementById('selfEvalLabel').textContent='';
  document.getElementById('selfEvalConfirm').disabled=true;
  setTimeout(()=>callNext(), CONFIG.nextStudentDelayMs);
}

// ── 8. عرض سؤال التأمل الذاتي — مُعطَّل في وضع الفرض ──
function showSelfEval(idx){
  // تخطي التأمل الذاتي مباشرة
  selfEvalPending=null;
  setTimeout(()=>callNext(), CONFIG.nextStudentDelayMs);
}

// ── 9. التنبيهات الذكية ──
function showSmartAlert(title,body){
  document.getElementById('smartAlertTitle').textContent=title;
  document.getElementById('smartAlertBody').innerHTML=body;
  const el=document.getElementById('smartAlert');
  el.classList.add('on');
  setTimeout(()=>el.classList.remove('on'),7000);
}

function checkSmartAlerts(){
  const data=scores.filter(r=>r.ord!==null&&r.tot>0);
  if(data.length<3) return; // لا تنبيه حتى 3 تلاميذ على الأقل
  // أسئلة أخطأ فيها أكثر من 50%
  const qErr={};
  data.forEach(r=>(r.qdetail||[]).forEach(q=>{
    if(q.t==='skip') return;
    const k=q.q||q.t;
    if(!qErr[k]) qErr[k]={q:q.q||'—',ok:0,tot:0};
    qErr[k].tot++;
    if(q.ok) qErr[k].ok++;
  }));
  const weakQ=Object.values(qErr).filter(r=>r.tot>=2&&r.ok/r.tot<0.5);
  // نسبة التلاميذ دون 10
  const below10=data.filter(r=>score20(r.pts,r.tot)<10).length;
  const pct=Math.round(below10/data.length*100);
  if(weakQ.length>0){
    showSmartAlert('💡 تشخيص تربوي',
      `${weakQ.length} سؤال أخطأ فيه أكثر من 50% من التلاميذ — يُنصح بإعادة الشرح.<br>
       <span style="color:var(--red)">نسبة دون 10: ${pct}% (${below10} تلميذ)</span>`);
  }
}

// ── 10. تسمية الجلسة — فتح النافذة ──
function logSession(){
  document.getElementById('sessionNameInput').value='';
  document.getElementById('sessionNameModal').classList.add('on');
  setTimeout(()=>document.getElementById('sessionNameInput').focus(),200);
}

// ── 11. تأكيد حفظ الجلسة مع الاسم ──
function confirmLogSession(){
  const nameVal=document.getElementById('sessionNameInput').value.trim();
  const d=new Date();
  const dateStr=`${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
  const called_count=scores.filter(r=>r.ord!==null).length;
  const sessions=JSON.parse(localStorage.getItem('munada_sessions')||'[]');
  const noteName=nameVal||dateStr;
  sessions.push({date:dateStr,cls:CLASSES[curClass].label,count:called_count,note:noteName,remedial:remedialMode});
  localStorage.setItem('munada_sessions',JSON.stringify(sessions));
  document.getElementById('sessionNameModal').classList.remove('on');
  renderSessions();
  showToast('✅ تم تسجيل الجلسة: '+noteName);
}

// ── تسجيل تلقائي عند إنهاء الكل — v14: يضيف اسم الجلسة إذا كانت معالجة ──
function autoLogSession(){
  const d=new Date();
  const dateStr=`${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
  const called_count=scores.filter(r=>r.ord!==null).length;
  const avg=scores.filter(r=>r.tot>0).reduce((s,r)=>s+score20(r.pts,r.tot),0)/Math.max(1,scores.filter(r=>r.tot>0).length);
  const sessions=JSON.parse(localStorage.getItem('munada_sessions')||'[]');
  const noteName=remedialMode?`معالجة بيداغوجية — متوسط: ${Math.round(avg*10)/10}/20`:`متوسط: ${Math.round(avg*10)/10}/20`;
  sessions.push({date:dateStr,cls:CLASSES[curClass].label,count:called_count,note:noteName,remedial:remedialMode});
  localStorage.setItem('munada_sessions',JSON.stringify(sessions));
  renderSessions();
  // التنبيهات الذكية عند نهاية الجلسة
  setTimeout(checkSmartAlerts, 1200);
}

// ── 12. مقارنة الأقسام ──
function renderCompare(){
  const body=document.getElementById('cmpBody');
  const rows=[];
  Object.keys(CLASSES).forEach(cls=>{
    const key=CLASSES[cls].key;
    try{
      const data=JSON.parse(localStorage.getItem(key)||'null');
      if(!data||!Array.isArray(data)) return;
      const valid=data.filter(r=>r&&r.tot>0&&r.ord!==null);
      if(!valid.length) return;
      const avg=valid.reduce((s,r)=>s+score20(r.pts,r.tot),0)/valid.length;
      const above13=valid.filter(r=>score20(r.pts,r.tot)>=13).length;
      const above10=valid.filter(r=>score20(r.pts,r.tot)>=10).length;
      rows.push({cls,label:CLASSES[cls].label,avg:Math.round(avg*10)/10,
        pct13:Math.round(above13/valid.length*100),
        pct10:Math.round(above10/valid.length*100),
        count:valid.length,total:data.length});
    }catch(e){}
  });
  if(!rows.length){
    body.innerHTML='<div style="color:var(--mut);text-align:center;padding:24px;font-size:.9rem;">لا توجد بيانات محفوظة بعد في أي قسم</div>';
    return;
  }
  rows.sort((a,b)=>b.avg-a.avg);
  body.innerHTML=`
    <table class="cmp-table">
      <thead><tr><th>#</th><th>القسم</th><th>المُقيَّمون</th><th>متوسط القسم</th><th>نسبة الكفاءة ≥13</th><th>نسبة النجاح ≥10</th></tr></thead>
      <tbody>${rows.map((r,i)=>{
        const col=r.avg>=13?'var(--grn)':r.avg>=10?'#f97316':'var(--red)';
        const medal=i===0?'🥇':i===1?'🥈':i===2?'🥉':'';
        return `<tr>
          <td>${medal||i+1}</td>
          <td style="font-weight:700">${r.label}</td>
          <td style="text-align:center;color:var(--mut)">${r.count}/${r.total}</td>
          <td style="text-align:center">
            <span style="font-weight:900;font-size:1.1rem;color:${col}">${r.avg}</span><span style="color:var(--mut);font-size:.75rem">/20</span>
            <br><div class="cmp-bar-wrap"><div class="cmp-bar" style="width:${r.avg/20*100}%;background:${col};"></div></div>
          </td>
          <td style="text-align:center;color:${r.pct13>=50?'var(--grn)':'var(--red)'};font-weight:700">${r.pct13}%</td>
          <td style="text-align:center;color:${r.pct10>=50?'var(--grn)':'#f97316'};font-weight:700">${r.pct10}%</td>
        </tr>`;
      }).join('')}</tbody>
    </table>`;
}

// ── 13. تصدير Portfolio كامل CSV ──
function expPortfolioCSV(){
  const port=JSON.parse(localStorage.getItem('munada_portfolio')||'{}');
  if(!Object.keys(port).length){showToast('⚠️ لا توجد بيانات Portfolio بعد');return;}
  let csv='القسم,رقم التلميذ,اللقب,الاسم,التاريخ,الصحيحة,المجموع,النقطة/20,الكفاءة\n';
  Object.keys(CLASSES).forEach(cls=>{
    const st=CLASSES[cls].students;
    st.forEach((s,i)=>{
      const key=`${cls}_${i}`;
      const sessions=port[key]||[];
      sessions.forEach(sess=>{
        const kafa=sess.s20>=13?'متحكم':sess.s20>=8?'في طور التحكم':'لم يتحكم';
        csv+=`${CLASSES[cls].label},${i+1},${s[0]},${s[1]},${sess.date},${sess.pts},${sess.tot},${sess.s20}/20,${kafa}\n`;
      });
    });
  });
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
  a.download=`portfolio_كامل_${new Date().toLocaleDateString('ar')}.csv`;
  a.click();
  showToast('✅ تم تصدير Portfolio الكامل');
}

// ── 14. تحديث وقت الاستجابة عند تسجيل الإجابة ──
function getResponseTime(){
  return qStartTime>0?Math.round((Date.now()-qStartTime)/1000):0;
}

// ── تحذير إغلاق المتصفح أثناء جلسة نشطة ──
window.addEventListener('beforeunload', function(e){
  const active=scores.some(r=>r.ord!==null);
  if(active && rem.length>0){
    e.preventDefault();
    e.returnValue='';
  }
});

// ── ESC يغلق Leaderboard وباقي النوافذ ──
document.addEventListener('keydown',function(e){
  // إغلاق النوافذ بـ ESC
  if(e.key==='Escape'){
    document.getElementById('leaderWrap').classList.remove('on');
    document.getElementById('selfEvalWrap').classList.remove('on');
    document.getElementById('sessionNameModal').classList.remove('on');
    return;
  }
  // لا تفعّل الاختصارات إذا كان المستخدم يكتب في حقل نصي
  if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.isContentEditable) return;
  // لا تفعّل إذا كانت نافذة مفتوحة
  const anyModalOpen=
    document.getElementById('leaderWrap').classList.contains('on')||
    document.getElementById('selfEvalWrap').classList.contains('on')||
    document.getElementById('sessionNameModal').classList.contains('on')||
    document.getElementById('admOverlay')?.classList.contains('on')||
    document.getElementById('admPwScreen')?.classList.contains('on');
  if(anyModalOpen) return;

  switch(e.key){
    // Space أو Enter — نادِ التالي (فقط إذا لم يكن هناك تلميذ حالي)
    case ' ':
    case 'Enter':
      if(cur===null && rem.length>0){
        e.preventDefault();
        callNext();
      }
      break;
    // Y أو نعم — الإجابة بـ "نعم"
    case 'y': case 'Y':
      if(!qLocked && cur!==null){
        const q=curQList[curQIdx];
        if(q&&q.t==='yn') ansYN(1);
      }
      break;
    // N أو لا — الإجابة بـ "لا"
    case 'n': case 'N':
      if(!qLocked && cur!==null){
        const q=curQList[curQIdx];
        if(q&&q.t==='yn') ansYN(0);
      }
      break;
    // R — إعادة قراءة السؤال صوتياً
    case 'r': case 'R':
      if(cur!==null) speakQuestion();
      break;
    // P — إيقاف/استئناف المؤقت
    case 'p': case 'P':
      if(cur!==null) togglePause();
      break;
    // 1/2/3/4 — اختيار في MCQ
    case '1': case '2': case '3': case '4':
      if(!qLocked && cur!==null){
        const q2=curQList[curQIdx];
        if(q2&&(q2.t==='mcq'||q2.t==='sit-mcq')){
          const idx=parseInt(e.key)-1;
          if(idx<q2.o.length) ansMCQ(idx);
        }
      }
      break;
  }
});

// ── STORAGE ──
function loadScores(){
  try{ const d=JSON.parse(localStorage.getItem(SKEY)||'null'); if(d&&d.length===N)return d; }catch(e){}
  return Array.from({length:N},()=>({ord:null,pts:0,tot:0}));
}
function saveScores(){
  try{
    localStorage.setItem(SKEY,JSON.stringify(scores));
  }catch(e){
    showToast('⚠️ تحذير: فشل حفظ النتائج! الذاكرة ممتلئة — صوّر الشاشة الآن');
    // إظهار تحذير مرئي ثابت
    const w=document.getElementById('storageWarn');
    if(w) w.style.display='flex';
  }
}
function clearScores(){ scores=Array.from({length:N},()=>({ord:null,pts:0,tot:0})); saveScores(); }

// ── SPEECH — نبرة طبيعية لـ Windows Chrome ──
function getBestArabicVoice(){
  const voices=speechSynthesis.getVoices();
  // الأولوية: Microsoft Hoda (أفضل صوت عربي في Windows)
  return voices.find(v=>v.name.includes('Hoda'))
    || voices.find(v=>v.name.includes('Naayf'))
    || voices.find(v=>v.lang==='ar-EG')
    || voices.find(v=>v.lang==='ar-SA')
    || voices.find(v=>v.lang.startsWith('ar'))
    || null;
}
function speak(t,slow=false){
  if(!window.speechSynthesis)return;
  speechSynthesis.cancel();
  setTimeout(()=>{
    const u=new SpeechSynthesisUtterance(t);
    const v=getBestArabicVoice();
    if(v) u.voice=v;
    u.lang='ar-SA';
    u.rate=slow?0.82:0.88;  // طبيعي — لا بطيء جداً ولا سريع
    u.pitch=1.0;             // طبيعي 100% — لا تشويه
    u.volume=1;
    speechSynthesis.speak(u);
  },50);
}
function speakName(last,first){
  if(!window.speechSynthesis)return;
  speechSynthesis.cancel();
  const v=getBestArabicVoice();
  const mkU=(txt,rate)=>{
    const u=new SpeechSynthesisUtterance(txt);
    if(v) u.voice=v;
    u.lang='ar-SA';
    u.rate=rate||0.82;
    u.pitch=1.0;
    u.volume=1;
    return u;
  };
  // اللقب بنبرة المناداة — الاسم أهدأ قليلاً
  const u1=mkU(last, 0.78);
  const u2=mkU(first, 0.85);
  let done=false;
  u1.onend=()=>{ done=true; setTimeout(()=>speechSynthesis.speak(u2),280); };
  // fallback لـ Chrome على Windows
  setTimeout(()=>{ if(!done){ done=true; speechSynthesis.speak(u2); } },2200);
  setTimeout(()=>speechSynthesis.speak(u1),50);
}

// ── BEEP ──
function beep(){
  try{
    const ctx=new(window.AudioContext||window.webkitAudioContext)();
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.connect(g);g.connect(ctx.destination);o.type='sine';o.frequency.value=880;
    g.gain.setValueAtTime(0.6,ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.4);
    o.start(ctx.currentTime);o.stop(ctx.currentTime+0.4);
  }catch(e){}
}

// ── TIMER — v14: وقت تكيفي حسب وضع الوضعية ──
function startTimer(extraSec=0){
  clearInterval(tim);clearTimeout(autoTim);
  // v14: إذا كان وضع الوضعية الإدماجية مفعلاً → 3 دقائق ثابتة
  tLeft = sitMode ? 180 : (TPT+extraSec);
  renderTimer();
  tim=setInterval(()=>{
    if(paused)return;
    tLeft--;renderTimer();
    if(tLeft===10)beep();
    if(tLeft<=0){
      clearInterval(tim);
      speak('انتهى الوقت');
      finishStudent();
      showTimeUp();
      autoTim=setTimeout(()=>{ hideTimeUp(); callNext(); },2500);
    }
  },1000);
}
function renderTimer(){
  const m=Math.floor(tLeft/60),s=tLeft%60;
  const d=document.getElementById('tDisp');
  d.textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  d.className='tdisp'+(tLeft<=20?' dngr':tLeft<=40?' warn':'');
  const maxT=sitMode?180:TPT;
  document.getElementById('progB').style.width=(Math.max(0,tLeft)/maxT*100)+'%';
}
function togglePause(){
  paused=!paused;
  const b=document.getElementById('pauseBtn');
  b.textContent=paused?'▶️ استئناف':'⏸️ إيقاف مؤقت';
  b.style.color=paused?'var(--grn)':'var(--blu)';
  const fp=document.getElementById('floatPause');
  if(fp){ fp.textContent=paused?'▶️':'⏸️'; fp.style.background=paused?'rgba(34,212,107,.2)':'rgba(79,168,240,.18)'; }
}

// ── PICK QUESTIONS — مع فلتر الوضعية والمستوى ──
function pickQuestions(){
  // وضع الفرض — يختار البنك المناسب للمستوى
  if(examMode){
    const bank = CLASSES[curClass].level==='aw1' ? QB_EXAM_AW1 : QB_EXAM;
    var g0=bank.slice(0,3);
    var g1=bank.slice(3,6);
    var g2=bank.slice(6,9);
    var g3=bank.slice(9,12);
    var pick1=function(g){return g[Math.floor(Math.random()*g.length)];};
    return [pick1(g0),pick1(g1),pick1(g2),pick1(g3)];
  }
  const pick=(type,count=1)=>{
    // 🆕 فلتر المادة (curSubject): 'all' = كل المواد
    const subjectFilter=q=>(curSubject==='all'||q.m===curSubject);
    const fullFilter=q=>q.t===type&&subjectFilter(q)&&(curWad===0||q.wad===curWad)&&(curLvl===0||q.lvl===curLvl);
    const fb2=q=>q.t===type&&subjectFilter(q)&&(curWad===0||q.wad===curWad);
    const fb3=q=>q.t===type&&subjectFilter(q);
    let pool=ACTIVE_QB.map((q,i)=>({q,i})).filter(({q,i})=>fullFilter(q)&&!usedQIdx.has(i));
    if(!pool.length){ usedQIdx=new Set(); pool=ACTIVE_QB.map((q,i)=>({q,i})).filter(({q})=>fullFilter(q)); }
    if(!pool.length) pool=ACTIVE_QB.map((q,i)=>({q,i})).filter(({q})=>fb2(q));
    if(!pool.length) pool=ACTIVE_QB.map((q,i)=>({q,i})).filter(({q})=>fb3(q));
    for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
    const picked=pool.slice(0,count);
    picked.forEach(p=>usedQIdx.add(p.i));
    return picked.map(p=>p.q);
  };
  // ── اختيار وضعية إدماجية (اختياري) ──
  const pickSit=()=>{
    if(!sitMode||!QB_SIT.length) return [];
    let pool=QB_SIT.map((q,i)=>({q,i})).filter(({i})=>!usedSitIdx.has(i));
    if(!pool.length){ usedSitIdx=new Set(); pool=QB_SIT.map((q,i)=>({q,i})); }
    const idx=Math.floor(Math.random()*pool.length);
    usedSitIdx.add(pool[idx].i);
    return [pool[idx].q];
  };
  const list=[...pick('yn',2),...pick('mcq',2),...pick('mat',1),...pickSit()];
  for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
  return list;
}

// ── وضع المناداة (عشوائي / بالترتيب) ──
function toggleMode(){
  seqMode=!seqMode;
  const btn=document.getElementById('modeBtn');
  btn.textContent=seqMode?'🔢 بالترتيب':'🔀 عشوائي';
  btn.className='border-mode '+(seqMode?'border-seq':'border-rnd');
}

// ── CALL ──
function callNext(){
  clearInterval(tim);clearTimeout(autoTim);
  paused=false;
  document.getElementById('pauseBtn').textContent='⏸️ إيقاف مؤقت';
  document.getElementById('pauseBtn').style.color='var(--blu)';
  if(!rem.length){
    speak('أحسنتم، انتهت جميع المناداة');
    document.getElementById('skipBtn').style.display='none';
    document.getElementById('qZone').classList.remove('on');
    const fp2=document.getElementById('floatPause');
    if(fp2) fp2.style.display='none';
    // حفظ الجلسة تلقائياً
    autoLogSession();
    setTimeout(()=>showLeader(),800);
    return;
  }
  // اختيار التلميذ — عشوائي أو بالترتيب
  let idx;
  if(seqMode){
    // بالترتيب: أول واحد في rem بأصغر index
    rem.sort((a,b)=>a-b);
    idx=0;
  } else {
    idx=Math.floor(Math.random()*rem.length);
  }
  cur=rem[idx]; rem.splice(idx,1);
  // تحقق وقائي — إذا سبق تقييمه تخطاه
  if(scores[cur].ord!==null && !scores[cur].absent){
    callNext(); return;
  }
  called.push(cur);
  scores[cur].ord=called.length;
  curQList=pickQuestions(); curQIdx=0; qLocked=false; mSel=null; mDone={};
  // دوران الأسماء
  const el=document.getElementById('nameEl');
  el.className='sname roll'; el.style.color='';
  const fs=document.getElementById('finalScore'); if(fs) fs.remove(); let n=0;
  const iv=setInterval(()=>{
    el.textContent=ST[Math.floor(Math.random()*N)][0];
    if(++n>=20){
      clearInterval(iv);
      el.className='sname land';
      el.textContent=ST[cur][0]+' '+ST[cur][1];
      speakName(ST[cur][0], ST[cur][1]);
      setTimeout(()=>showQ(),1200);
    }
  },80);
  document.getElementById('skipBtn').style.display='inline-flex';
  const fp=document.getElementById('floatPause');
  if(fp) fp.style.display='flex';
  document.getElementById('sbL').textContent=`التلميذ ${called.length} / ${N}`;
  document.getElementById('sbR').textContent=`${rem.length} متبقٍ`;
  document.getElementById('sRem').textContent=rem.length;
  document.getElementById('hCalled').textContent=`${called.filter(i=>!scores[i]?.absent).length} نودي عليهم`;
  document.getElementById('hRem').textContent=`${rem.length} متبقٍ`;
  updateProgress(); // v14
  startTimer(); renderGrid();
}

// ── SHOW QUESTION ──
function showQ(){
  if(curQIdx>=curQList.length){ finishStudent(); return; }
  const q=curQList[curQIdx];
  qLocked=false; mSel=null; mDone={}; matchPtsVal=0; matchWrongAttempts=0;
  document.getElementById('qCounter').innerHTML=
    `<span style="font-size:.82rem;color:var(--gold);font-weight:900;margin-left:10px">س${curQIdx+1}/${curQList.length}</span>`+
    curQList.map((_,i)=>`<div class="q-dot ${i<curQIdx?'done':i===curQIdx?'cur':''}"></div>`).join('');
  // ✅ badges نوع + مستوى
  const typeNames={yn:'نعم/لا',mcq:'اختيار',mat:'ربط'};
  const lvlNames={1:'سهل',2:'متوسط',3:'صعب'};
  const lvlCls={1:'lvl1',2:'lvl2',3:'lvl3'};
  const badgesEl=document.getElementById('qBadges');
  if(badgesEl) badgesEl.innerHTML=
    `<span class="q-type-badge">${typeNames[q.t]||q.t}</span>`+
    `<span class="q-lvl-badge ${lvlCls[q.lvl]||'lvl1'}">${lvlNames[q.lvl]||''}</span>`;
  document.getElementById('qTxt').textContent=q.q;
  const matchPtsEl=document.getElementById('matchPts');
  if(matchPtsEl){matchPtsEl.className='match-pts';matchPtsEl.textContent='';}
  const body=document.getElementById('qBody');
  const LB=['أ','ب','ج','د'];
  // ── عرض السند للوضعية الإدماجية ──
  const supportEl=document.getElementById('qSupport');
  if(q.t==='sit-mcq'&&q.support){
    if(supportEl) supportEl.style.display='block';
    if(supportEl) supportEl.innerHTML=`<div style="font-size:.7rem;color:var(--pur);font-weight:700;letter-spacing:1px;margin-bottom:6px;">📄 السند</div><div style="font-size:.88rem;color:var(--txt);line-height:1.8;">${q.support}</div>`;
  } else {
    if(supportEl) supportEl.style.display='none';
  }
  if(q.t==='yn'){
    body.innerHTML=`<div class="yn-row">
      <button class="yn-b yn-y" id="ynY" onclick="ansYN(1)">✅ نعم</button>
      <button class="yn-b yn-n" id="ynN" onclick="ansYN(0)">❌ لا</button>
    </div>`;
  } else if(q.t==='mcq'||q.t==='sit-mcq'){
    body.innerHTML=`<div class="mcq-g">${q.o.map((o,j)=>
      `<button class="mcq-b" id="mb${j}" onclick="ansMCQ(${j})">${LB[j]}) ${o}</button>`).join('')}</div>`;
  } else {
    // وقت إضافي لسؤال الربط
    startTimer(CONFIG.matchExtraTime);
    body.innerHTML=`<div class="match-g">
      <div><div class="mcol-t">العمود الأول</div>
        ${q.L.map((x,i)=>`<div class="mitem" id="ml${i}" onclick="pickL(${i})">${x}</div>`).join('')}
      </div>
      <div><div class="mcol-t">العمود الثاني</div>
        ${q.R.map((x,i)=>`<div class="mitem" id="mr${i}" onclick="pickR(${i})">${x}</div>`).join('')}
      </div>
    </div>`;
  }
  document.getElementById('qZone').classList.add('on');
  document.getElementById('qZone').style.pointerEvents='auto';
  // وضع الفرض — الربط الحر بدون تصحيح فوري
  if(examMode && q.t==='mat'){
    showExamMatch(q);
  }
  // v14: تسجيل وقت بداية السؤال
  qStartTime=Date.now();
  // v14: قراءة صوتية تلقائية إذا كانت مفعلة
  if(autoSpeakQ) setTimeout(()=>speakQuestion(),400);
}

// ── ANSWER YN ──
function ansYN(v){
  if(qLocked)return; qLocked=true;
  const q=curQList[curQIdx]; const ok=(v===q.a);
  const yEl=document.getElementById('ynY'), nEl=document.getElementById('ynN');
  if(ok){
    (v===1?yEl:nEl).classList.add('ok');
  } else {
    // ✅ بدون صوت خطأ — إظهار الجواب الصحيح بصرياً
    (v===1?yEl:nEl).classList.add('er');
    (q.a===1?yEl:nEl).classList.add('show-correct');
  }
  recQ(ok,1);
}

// ── ANSWER MCQ ──
function ansMCQ(j){
  if(qLocked)return; qLocked=true;
  const q=curQList[curQIdx]; const ok=(j===q.a);
  document.querySelectorAll('.mcq-b').forEach((b,bi)=>{
    if(ok){
      if(bi===q.a) b.classList.add('ok');
    } else {
      if(bi===j) b.classList.add('er');
      if(bi===q.a) b.classList.add('show-correct');
    }
  });
  recQ(ok,1);
}

// ── ANSWER MATCH — ربط حر بدون تصحيح فوري ──
function pickL(i){
  if(qLocked) return;
  if(mDone.hasOwnProperty(i)) return; // مقفول بالفعل
  mSel=i;
  const q=curQList[curQIdx];
  q.L.forEach((_,li)=>{
    const el=document.getElementById('ml'+li);
    if(!el) return;
    if(mDone.hasOwnProperty(li)) el.className='mitem paired';
    else if(li===i)               el.className='mitem sel';
    else                          el.className='mitem';
  });
}
function pickR(i){
  if(qLocked || mSel===null) return;
  // منع اختيار عنصر يمين مستخدم بالفعل
  if(Object.values(mDone).indexOf(i)!==-1) return;
  const q=curQList[curQIdx];
  const lIdx=mSel;
  mDone[lIdx]=i; // حفظ الزوج
  const lEl=document.getElementById('ml'+lIdx);
  const rEl=document.getElementById('mr'+i);
  if(lEl) lEl.className='mitem paired';
  if(rEl) rEl.className='mitem paired';
  mSel=null;
  // إلغاء تحديد بقية اليسار
  q.L.forEach((_,li)=>{
    if(!mDone.hasOwnProperty(li)){
      const el=document.getElementById('ml'+li);
      if(el) el.className='mitem';
    }
  });
  // عداد الأزواج
  const pairsCount=Object.keys(mDone).length;
  const ptsEl=document.getElementById('matchPts');
  if(ptsEl){ptsEl.textContent=`الأزواج: ${pairsCount} / ${q.L.length}`;ptsEl.className='match-pts on';}
  // اكتمل الربط — احسب وانتقل بصمت
  if(pairsCount===q.L.length){
    qLocked=true;
    let correct=0;
    q.L.forEach((_,li)=>{ if(q.P[li]===mDone[li]) correct++; });
    setTimeout(()=>{ recQ(correct===q.L.length, correct/q.L.length); },400);
  }
}

function recQ(ok,weight=1){
  if(cur===null)return;
  const q=curQList[curQIdx];
  const isMat=(q&&q.t==='mat');
  scores[cur].tot=(scores[cur].tot||0)+1;
  scores[cur].pts=(scores[cur].pts||0)+(isMat?weight:ok?weight:0);
  if(!scores[cur].qdetail) scores[cur].qdetail=[];
  // v14: حفظ زمن الاستجابة
  const rt=getResponseTime();
  scores[cur].qdetail.push({t:q.t,m:q.m,lvl:q.lvl,wad:q.wad||0,ok:ok,pts:weight,q:q.q,rt:rt});
  saveScores(); updateStats();
  flashFx(ok);
  checkBadges(cur,ok);
  document.getElementById('qZone').style.pointerEvents='none';
  if(ok){ speak('ممتاز',false); showStar(ST[cur][0]+' '+ST[cur][1]); }
  setTimeout(()=>{
    curQIdx++;
    if(curQIdx>=curQList.length){
      document.getElementById('qZone').classList.remove('on');
      clearInterval(tim);
      saveToPortfolio(cur);
      // v14: عرض سؤال التأمل الذاتي بدلاً من الانتقال المباشر
      showSelfEval(cur);
    } else { showQ(); }
  },CONFIG.correctShowMs);
}

// ── نجمة المتفوق ──
function showStar(name){
  const b=document.getElementById('starBanner');
  document.getElementById('starName').textContent=name;
  b.classList.add('on');
  setTimeout(()=>b.classList.remove('on'),1800);
}

// ── حساب النقطة من 20 ──
function score20(pts,tot){
  if(!tot)return 0;
  return Math.round((pts/tot)*20*10)/10;
}

function finishStudent(){
  if(cur===null)return;
  const remaining=curQList.length-curQIdx;
  scores[cur].tot=(scores[cur].tot||0)+remaining;
  saveScores(); updateStats();
  document.getElementById('qZone').classList.remove('on');
  // v14: النقطة النهائية لا تُعرض في منطقة الاسم (يراها الأستاذ فقط في تبويب النتائج)
  // إزالة أي نقطة سابقة معروضة إن وُجدت
  const exist=document.getElementById('finalScore');
  if(exist) exist.remove();
}

// ── STATS ──
function updateStats(){
  document.getElementById('sOk').textContent=scores.reduce((s,r)=>s+(r.pts||0),0);
  document.getElementById('sEr').textContent=scores.reduce((s,r)=>s+((r.tot||0)-(r.pts||0)),0);
}

// ── FLASH + CONFETTI ──
function flashFx(ok){
  const f=document.getElementById('flash'), ic=document.getElementById('flashIcon');
  ic.textContent=ok?'✅':'❌';
  f.classList.add('on');
  if(ok)confetti();
  setTimeout(()=>f.classList.remove('on'),700);
}
function confetti(){
  const wrap=document.getElementById('confWrap'); wrap.innerHTML='';
  const cols=['#f6c90e','#22d46b','#4fa8f0','#f04f4f','#a78bfa','#fff'];
  for(let i=0;i<38;i++){
    const c=document.createElement('div'); c.className='conf';
    c.style.cssText=`left:${Math.random()*100}%;background:${cols[i%cols.length]};
      width:${6+Math.random()*7}px;height:${6+Math.random()*7}px;
      animation-duration:${1.1+Math.random()*.9}s;animation-delay:${Math.random()*.25}s;`;
    wrap.appendChild(c);
  }
  setTimeout(()=>wrap.innerHTML='',2200);
}

// ── renderSessions ──
function renderSessions(){
  const sessions=JSON.parse(localStorage.getItem('munada_sessions')||'[]');
  const b=document.getElementById('sessionLog');
  if(!sessions.length){b.innerHTML='<tr><td colspan="4" style="text-align:center;color:var(--mut);padding:18px">لا توجد جلسات مسجلة بعد</td></tr>';return;}
  b.innerHTML=sessions.slice(-10).reverse().map((s,i)=>`<tr>
    <td style="padding:7px 12px;background:var(--c2);border-radius:0 8px 8px 0">${s.date}</td>
    <td style="padding:7px 12px;background:var(--c2)">${s.cls}</td>
    <td style="padding:7px 12px;background:var(--c2);text-align:center">${s.count}</td>
    <td style="padding:7px 12px;background:var(--c2);border-radius:8px 0 0 8px;color:var(--mut)">${s.note||'—'}</td>
  </tr>`).join('');
}
function resetAll(){
  if(!confirm('إعادة تشغيل المناداة من البداية؟'))return;
  clearInterval(tim);clearTimeout(autoTim);
  clearScores(); rem=[...Array(N).keys()]; called=[]; cur=null; tLeft=TPT;
  curQList=[]; curQIdx=0; paused=false; usedQIdx=new Set();
  selfEvalPending=null; // v14
  const el=document.getElementById('nameEl');
  el.className='sname wait'; el.textContent='اضغط "نادِ على تلميذ" للبدء';
  document.getElementById('sbL').textContent='—';
  document.getElementById('sbR').textContent=N+' متبقٍ';
  document.getElementById('sRem').textContent=N;
  document.getElementById('sOk').textContent=0;
  document.getElementById('sEr').textContent=0;
  document.getElementById('hCalled').textContent='0 نودي عليهم';
  document.getElementById('hRem').textContent=N+' متبقٍ';
  document.getElementById('qZone').classList.remove('on');
  document.getElementById('pauseBtn').textContent='⏸️ إيقاف مؤقت';
  document.getElementById('pauseBtn').style.color='var(--blu)';
  updateProgress(); // v14
  renderTimer(); renderGrid(); renderResults();
}

// ── شاشة انتهى الوقت ──
function showTimeUp(){
  const el=document.getElementById('timeUpBanner');
  el.style.display='flex';
}
function hideTimeUp(){
  document.getElementById('timeUpBanner').style.display='none';
}

// ── تخطي التلميذ الغائب ──
function skipStudent(){
  if(cur===null)return;
  clearInterval(tim); clearTimeout(autoTim);
  document.getElementById('qZone').classList.remove('on');
  scores[cur].ord=-(called.length);
  scores[cur].pts=0; scores[cur].tot=0;
  scores[cur].absent=true;
  scores[cur].qdetail=[{t:'skip',m:'',lvl:0,wad:0,ok:false,pts:0}];
  saveScores();
  document.getElementById('skipBtn').style.display='none';
  speak('التلميذ التالي');
  setTimeout(()=>callNext(),800);
}

// ── إعادة مناداة الغائبين ──
function retryAbsent(){
  const absentList=scores.map((r,i)=>({r,i})).filter(({r})=>r.absent===true);
  if(!absentList.length){showToast('✅ لا يوجد غائبون');return;}
  if(!confirm(`إعادة مناداة ${absentList.length} غائب؟`))return;
  absentList.forEach(({r,i})=>{
    r.ord=null; r.pts=0; r.tot=0;
    delete r.absent; delete r.qdetail;
    if(!rem.includes(i)) rem.push(i);
    const ci=called.indexOf(i);
    if(ci!==-1) called.splice(ci,1);
  });
  saveScores();
  // إعادة تفعيل زر النداء وإخفاء لوحة المتصدرين
  document.getElementById('leaderWrap').classList.remove('on');
  document.getElementById('sbR').textContent=rem.length+' متبقٍ';
  document.getElementById('sRem').textContent=rem.length;
  document.getElementById('hRem').textContent=rem.length+' متبقٍ';
  renderGrid(); updateStats(); updateProgress();
  showToast(`🔁 أُعيد ${absentList.length} غائب للقائمة — اضغط نادِ للبدء`);
}

// ── إعادة فرض تلميذ معين ──
function retryStudent(i){
  if(cur!==null){showToast('⚠️ أنهِ التلميذ الحالي أولاً');return;}
  if(!confirm(`إعادة فرض: ${ST[i][0]} ${ST[i][1]}؟\nسيُمسح تاريخ إجابته كلياً.`))return;
  // تصفير كامل كأنه لم يمتحن أصلاً
  scores[i]={ord:null,pts:0,tot:0};
  delete scores[i].absent;
  delete scores[i].qdetail;
  delete scores[i].badges;
  // إضافته لقائمة الانتظار وإزالته من called
  if(!rem.includes(i)) rem.push(i);
  const ci=called.indexOf(i);
  if(ci!==-1) called.splice(ci,1);
  saveScores();
  // تحديث العدادات
  document.getElementById('leaderWrap').classList.remove('on');
  const sRemEl=document.getElementById('sRem');
  const sbREl=document.getElementById('sbR');
  const hRemEl=document.getElementById('hRem');
  if(sRemEl) sRemEl.textContent=rem.length;
  if(sbREl) sbREl.textContent=rem.length+' متبقٍ';
  if(hRemEl) hRemEl.textContent=rem.length+' متبقٍ';
  renderGrid(); updateStats(); updateProgress();
  showToast(`🔄 ${ST[i][0]} ${ST[i][1]} — جاهز للامتحان من جديد`);
}

// ── LEADERBOARD ──
function showLeader(){
  const ranked=scores.map((r,i)=>({...r,i})).filter(r=>r.ord!==null&&!r.absent&&r.tot>0).sort((a,b)=>b.pts-a.pts);
  const medals=['🥇','🥈','🥉'],rCls=['gold-rank','silver-rank','bronze-rank'];
  const totOk=ranked.reduce((s,r)=>s+r.pts,0), totQ=ranked.reduce((s,r)=>s+r.tot,0);
  document.getElementById('leaderSub').textContent=`${ranked.length} تلميذاً — ${totOk} صحيحة من ${totQ}`;
  document.getElementById('leaderList').innerHTML=ranked.slice(0,10).map((r,idx)=>
    `<li class="leader-item ${rCls[idx]||''}">
      <span class="leader-rank">${medals[idx]||idx+1}</span>
      <span class="leader-name">${ST[r.i][0]} ${ST[r.i][1]}</span>
      <span class="leader-pts">${r.pts}/${r.tot}</span>
    </li>`).join('');
  document.getElementById('leaderWrap').classList.add('on');
  if(ranked.length>0&&ranked[0].pts>0)confetti();
}
function hideLeader(){ document.getElementById('leaderWrap').classList.remove('on'); }

// ── RESULTS ──
function renderResults(){
  const data=scores.map((r,i)=>({...r,i})).filter(r=>r.ord!==null&&!r.absent).sort((a,b)=>Math.abs(a.ord)-Math.abs(b.ord));
  const b=document.getElementById('rBody');
  if(!data.length){
    b.innerHTML='<tr><td colspan="9" style="text-align:center;color:var(--mut);padding:24px">لا توجد نتائج بعد</td></tr>';
    return;
  }
  b.innerHTML=data.map((r,idx)=>{
    const s20=score20(r.pts,r.tot);
    const cls=s20>=13?'r-ok':s20>=10?'r-na':'r-er';
    const mention=s20>=16?'ممتازة':s20>=14?'جيدة جداً':s20>=12?'جيدة':s20>=10?'حسنة':s20>=8?'متوسطة':'دون الوسط';
    const kafa=s20>=13?'✅ متحكم':s20>=8?'⚠️ في طور التحكم':'❌ لم يتحكم';
    const kafaCls=s20>=13?'r-ok':s20>=8?'r-na':'r-er';
    return `<tr>
      <td>${idx+1}</td><td>${ST[r.i][0]}</td><td>${ST[r.i][1]}</td>
      <td style="text-align:center">${r.ord}</td>
      <td style="text-align:center">${r.pts}/${r.tot}</td>
      <td class="${cls}" style="text-align:center;font-weight:900">${s20}/20</td>
      <td class="${cls}" style="font-size:.75rem">${mention}</td>
      <td class="${kafaCls}" style="font-size:.73rem;font-weight:700">${kafa}</td>
      <td style="min-width:160px">
        <input id="teacherNote_${r.i}" type="text" placeholder="ملاحظة الأستاذ..." style="
          width:100%;padding:4px 7px;border-radius:7px;border:1px solid var(--bdr);
          background:rgba(255,255,255,.06);color:var(--txt);font-family:'Cairo',sans-serif;
          font-size:.72rem;outline:none;direction:rtl;">
        <button onclick="printOne(${r.i})" style="margin-top:4px;width:100%;padding:4px;
          border-radius:7px;border:1px solid rgba(34,212,107,.4);background:rgba(34,212,107,.08);
          color:var(--grn);font-family:'Cairo',sans-serif;font-size:.7rem;cursor:pointer;font-weight:700">
          🖨️ طباعة ورقته
        </button>
      </td>
    </tr>`;
  }).join('');
}
function clearRes(){
  if(!confirm('مسح جميع النتائج؟'))return;
  clearScores(); rem=[...Array(N).keys()]; called=[]; cur=null;
  document.getElementById('sOk').textContent=0; document.getElementById('sEr').textContent=0;
  renderResults(); renderGrid();
}
function expCSV(){
  let c='الرقم,اللقب,الاسم,ترتيب,صحيحة,مجموع,النقطة/20,التقدير\n';
  scores.forEach((r,i)=>{
    if(!r.ord)return;
    const s20=score20(r.pts,r.tot);
    const mention=s20>=16?'ممتازة':s20>=14?'جيدة جداً':s20>=12?'جيدة':s20>=10?'حسنة':s20>=8?'متوسطة':'دون الوسط';
    c+=`${i+1},${ST[i][0]},${ST[i][1]},${r.ord},${r.pts},${r.tot},${s20}/20,${mention}\n`;
  });
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+c],{type:'text/csv;charset=utf-8'}));
  a.download=`نتائج_${CLASSES[curClass].label}.csv`; a.click();
}

// ── تصدير JSON — نسخة احتياطية كاملة لكل الأقسام ──
function expJSON(){
  const backup={
    version:'v13',
    date:new Date().toISOString(),
    // نسخ كل النتائج من جميع الأقسام
    scores:{},
    sessions:JSON.parse(localStorage.getItem('munada_sessions')||'[]'),
    // بيانات Portfolio المخزنة
    portfolio:JSON.parse(localStorage.getItem('munada_portfolio')||'{}'),
  };
  // تجميع نتائج كل الأقسام
  Object.keys(CLASSES).forEach(cls=>{
    const key=CLASSES[cls].key;
    const data=localStorage.getItem(key);
    if(data) backup.scores[key]=JSON.parse(data);
  });
  const a=document.createElement('a');
  const d=new Date();
  const fname=`munada_backup_${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}.json`;
  a.href=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));
  a.download=fname; a.click();
  showToast('✅ تم تصدير النسخة الاحتياطية بنجاح');
}

// ── استيراد JSON ──
function impJSON(event){
  const file=event.target.files[0];
  if(!file)return;
  const reader=new FileReader();
  reader.onload=e=>{
    try{
      const backup=JSON.parse(e.target.result);
      if(!backup.version) throw new Error('ملف غير صالح');
      if(!confirm(`استيراد نسخة احتياطية بتاريخ ${backup.date||'غير معروف'}؟\nسيتم استبدال البيانات الحالية.`))return;
      // استعادة نتائج الأقسام
      if(backup.scores){
        Object.keys(backup.scores).forEach(key=>{
          localStorage.setItem(key,JSON.stringify(backup.scores[key]));
        });
      }
      // استعادة الجلسات
      if(backup.sessions) localStorage.setItem('munada_sessions',JSON.stringify(backup.sessions));
      // استعادة Portfolio
      if(backup.portfolio) localStorage.setItem('munada_portfolio',JSON.stringify(backup.portfolio));
      // إعادة تحميل البيانات
      scores=loadScores();
      renderResults(); renderGrid(); renderSessions();
      showToast('✅ تم استيراد البيانات بنجاح');
    }catch(err){
      alert('❌ خطأ في الملف: '+err.message);
    }
  };
  reader.readAsText(file);
  event.target.value=''; // إعادة تعيين الحقل
}

// ── Toast notification ──
function showToast(msg){
  let t=document.getElementById('toastEl');
  if(!t){
    t=document.createElement('div');
    t.id='toastEl';
    t.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:var(--c3);border:1px solid var(--bdr);color:var(--txt);padding:10px 22px;border-radius:20px;font-size:.85rem;font-family:Cairo,sans-serif;z-index:9999;box-shadow:0 4px 20px rgba(0,0,0,.4);transition:opacity .3s;';
    document.body.appendChild(t);
  }
  t.textContent=msg; t.style.opacity='1';
  setTimeout(()=>t.style.opacity='0',2500);
}

// ── PRINT FULL ── كشف كامل
// ── عرض النتائج في نافذة بدون طباعة ──
function showResultsModal(){
  const data=scores.map((r,i)=>({...r,i})).filter(r=>r.ord!==null&&!r.absent).sort((a,b)=>score20(b.pts,b.tot)-score20(a.pts,a.tot));
  if(!data.length){showToast('⚠️ لا توجد نتائج بعد');return;}
  const rows=data.map((r,idx)=>{
    const s20=score20(r.pts,r.tot);
    const col=s20>=13?'#22d46b':s20>=10?'#f97316':'#f04f4f';
    const mention=s20>=16?'ممتازة':s20>=14?'جيدة جداً':s20>=12?'جيدة':s20>=10?'حسنة':s20>=8?'متوسطة':'دون الوسط';
    return `<tr>
      <td style="padding:6px 10px;text-align:center;color:var(--mut)">${idx+1}</td>
      <td style="padding:6px 10px">${ST[r.i][0]}</td>
      <td style="padding:6px 10px">${ST[r.i][1]}</td>
      <td style="padding:6px 10px;text-align:center">${r.pts}/${r.tot}</td>
      <td style="padding:6px 10px;text-align:center;font-weight:900;color:${col}">${s20}/20</td>
      <td style="padding:6px 10px;text-align:center;color:${col}">${mention}</td>
    </tr>`;
  }).join('');
  const avg=data.reduce((s,r)=>s+score20(r.pts,r.tot),0)/data.length;
  const above13=data.filter(r=>score20(r.pts,r.tot)>=13).length;
  document.getElementById('resModalBody').innerHTML=`
    <div style="display:flex;gap:12px;margin-bottom:14px;flex-wrap:wrap;">
      <div style="background:rgba(246,201,14,.1);border:1px solid var(--bdr);border-radius:10px;padding:10px 16px;text-align:center;flex:1">
        <div style="font-size:1.4rem;font-weight:900;color:var(--gold)">${Math.round(avg*10)/10}</div>
        <div style="font-size:.7rem;color:var(--mut)">متوسط القسم</div>
      </div>
      <div style="background:rgba(34,212,107,.1);border:1px solid rgba(34,212,107,.3);border-radius:10px;padding:10px 16px;text-align:center;flex:1">
        <div style="font-size:1.4rem;font-weight:900;color:var(--grn)">${above13}</div>
        <div style="font-size:.7rem;color:var(--mut)">تحقق الكفاءة ≥13</div>
      </div>
      <div style="background:rgba(79,168,240,.1);border:1px solid rgba(79,168,240,.3);border-radius:10px;padding:10px 16px;text-align:center;flex:1">
        <div style="font-size:1.4rem;font-weight:900;color:var(--blu)">${data.length}</div>
        <div style="font-size:.7rem;color:var(--mut)">مُقيَّمون</div>
      </div>
    </div>
    <div style="overflow-x:auto;max-height:55vh;overflow-y:auto;">
      <table style="width:100%;border-collapse:separate;border-spacing:0 3px;font-size:.82rem;">
        <thead><tr>
          <th style="padding:8px 10px;color:var(--gold);text-align:center;border-bottom:1px solid var(--bdr)">#</th>
          <th style="padding:8px 10px;color:var(--gold);text-align:right;border-bottom:1px solid var(--bdr)">اللقب</th>
          <th style="padding:8px 10px;color:var(--gold);text-align:right;border-bottom:1px solid var(--bdr)">الاسم</th>
          <th style="padding:8px 10px;color:var(--gold);text-align:center;border-bottom:1px solid var(--bdr)">ص/م</th>
          <th style="padding:8px 10px;color:var(--gold);text-align:center;border-bottom:1px solid var(--bdr)">النقطة</th>
          <th style="padding:8px 10px;color:var(--gold);text-align:center;border-bottom:1px solid var(--bdr)">التقدير</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  document.getElementById('resModal').classList.add('on');
}

function printAll(){
  const data=scores.map((r,i)=>({...r,i})).filter(r=>r.ord!==null).sort((a,b)=>a.ord-b.ord);
  if(!data.length){alert('لا توجد نتائج للطباعة');return;}
  const d=new Date();
  const dateStr=`${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
  const rows=data.map((r,idx)=>{
    const s20=score20(r.pts,r.tot);
    const mention=s20>=16?'ممتازة':s20>=14?'جيدة جداً':s20>=12?'جيدة':s20>=10?'حسنة':s20>=8?'متوسطة':'دون الوسط';
    const kafa=s20>=13?'متحكم':s20>=8?'في طور التحكم':'لم يتحكم';
    const bg=s20>=13?'#d4edda':s20>=10?'#fff3cd':'#f8d7da';
    return `<tr style="background:${bg}">
      <td>${idx+1}</td><td>${ST[r.i][0]}</td><td>${ST[r.i][1]}</td>
      <td style="text-align:center">${r.pts}/${r.tot}</td>
      <td style="text-align:center;font-weight:bold">${s20}/20</td>
      <td>${mention}</td>
      <td style="font-weight:bold">${kafa}</td>
    </tr>`;
  }).join('');
  const total=data.length, above=data.filter(r=>score20(r.pts,r.tot)>=10).length;
  const w=window.open('','_blank');
  w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head>
  <meta charset="UTF-8"><title>كشف النتائج</title>
  <style>
    body{font-family:'Arial',sans-serif;margin:20px;direction:rtl}
    .header{text-align:center;margin-bottom:20px;border-bottom:2px solid #333;padding-bottom:10px}
    .header h3{margin:4px 0;font-size:14px}
    .header h2{margin:6px 0;font-size:16px;color:#1a3a6b}
    table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:16px}
    th{background:#1a3a6b;color:white;padding:7px 10px;border:1px solid #ccc}
    td{padding:6px 10px;border:1px solid #ddd;text-align:right}
    .footer{display:flex;justify-content:space-between;margin-top:20px;font-size:12px}
    .stats-row{display:flex;gap:20px;margin-bottom:12px;font-size:12px}
    .stat{background:#f0f4ff;padding:6px 12px;border-radius:6px;border:1px solid #c5d0e8}
    @media print{body{margin:10px}}
  </style></head><body>
  <div class="header">
    <h3>الجمهورية الجزائرية الديمقراطية الشعبية — وزارة التربية الوطنية</h3>
    <h3>مديرية التربية لولاية البليدة — متوسطة بورقعة بن يوسف — بني تامو</h3>
    <h2>كشف نتائج التقويم الرقمي التفاعلي</h2>
    <h3>المادة: التاريخ والجغرافيا | المستوى: ${CLASSES[curClass].label} | التاريخ: ${dateStr}</h3>
    <h3>الأستاذ: بن سعيد الصادق | المقطع الثالث</h3>
  </div>
  <div class="stats-row">
    <div class="stat">عدد التلاميذ المقيَّمين: <strong>${total}</strong></div>
    <div class="stat">النجاح (≥10): <strong>${above}</strong></div>
    <div class="stat">الرسوب: <strong>${total-above}</strong></div>
    <div class="stat">نسبة النجاح: <strong>${Math.round(above/total*100)}%</strong></div>
  </div>
  <table>
    <thead><tr><th>#</th><th>اللقب</th><th>الاسم</th><th>الصحيحة/المجموع</th><th>النقطة/20</th><th>التقدير</th><th>الكفاءة</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="footer">
    <div>توقيع الأستاذ: ___________________</div>
    <div>تاريخ الطباعة: ${dateStr}</div>
  </div>
  <script>window.onload=()=>window.print();<\/script>
  </body></html>`);
  w.document.close();
}

// ── PRINT ONE ── ورقة تلميذ رسمية كاملة
function printOne(idx){
  const r=scores[idx];
  if(!r||r.ord===null){alert('هذا التلميذ لم يُقيَّم بعد');return;}
  const note=document.getElementById('teacherNote_'+idx)?document.getElementById('teacherNote_'+idx).value:'';
  const d=new Date();
  const dateStr=`${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
  const s20=score20(r.pts,r.tot);
  const mention=s20>=16?'ممتازة':s20>=14?'جيدة جداً':s20>=12?'جيدة':s20>=10?'حسنة':s20>=8?'متوسطة':'دون الوسط';
  const kafa=s20>=13?'متحكم':s20>=8?'في طور التحكم':'لم يتحكم';
  const kafaIcon=s20>=13?'✅':s20>=8?'⚠️':'❌';
  const col=s20>=13?'#155724':s20>=10?'#856404':'#721c24';
  const bg=s20>=13?'#d4edda':s20>=10?'#fff3cd':'#f8d7da';
  const bdr=s20>=13?'#28a745':s20>=10?'#ffc107':'#dc3545';
  const wadLabel=curWad===0?'كل الوضعيات':curWad===1?'الوضعية 1':curWad===2?'الوضعية 2':'الوضعية 3';
  const levelLabel=CLASSES[curClass].level==='aw1'?'أولى متوسط':'ثانية متوسط';
  // ملاحظة تشجيعية حسب النقطة
  let autoNote='';
  if(s20>=16) autoNote='أداء متميز يعكس جهداً حقيقياً — واصل هذا المستوى الرائع.';
  else if(s20>=13) autoNote='نتيجة جيدة تدل على فهم واضح للدرس — أنت على الطريق الصحيح.';
  else if(s20>=10) autoNote='مستوى مقبول — مراجعة إضافية ستساعدك على تحسين نتائجك.';
  else if(s20>=8) autoNote='هناك جهد ملحوظ — الاستمرار في المراجعة سيُحسّن نتائجك قريباً.';
  else autoNote='لا تيأس — كل تلميذ يتعلم بوتيرته الخاصة، والمراجعة المنتظمة ستُحدث فرقاً كبيراً.';
  const finalNote = note.trim() ? note : autoNote;
  // أنواع الأسئلة
  const typeLabel={'yn':'نعم/لا','mcq':'اختيار من 4','mat':'ربط'};
  const matLabel={'tar':'تاريخ','geo':'جغرافيا'};
  const w=window.open('','_blank');
  w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head>
  <meta charset="UTF-8"><title>نتيجة ${ST[idx][0]} ${ST[idx][1]}</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Arial',sans-serif;margin:0;direction:rtl;background:#f5f5f5;color:#222}
    .page{max-width:720px;margin:20px auto;background:#fff;border:1px solid #ccc;padding:28px;border-radius:4px}
    .header{text-align:center;border-bottom:3px double #1a3a6b;padding-bottom:14px;margin-bottom:16px}
    .header .rep{font-size:12px;color:#444;line-height:1.8}
    .header .title{font-size:16px;font-weight:bold;color:#1a3a6b;margin:8px 0 4px}
    .header .sub{font-size:12px;color:#555}
    .info-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px;font-size:12px}
    .info-box{background:#f0f4ff;border:1px solid #c5d0e8;border-radius:6px;padding:7px 12px}
    .info-box span{color:#1a3a6b;font-weight:bold}
    .score-band{display:flex;align-items:center;justify-content:space-between;
      background:${bg};border:2px solid ${bdr};border-radius:10px;
      padding:14px 20px;margin-bottom:16px}
    .score-num{font-size:52px;font-weight:900;color:${col};line-height:1}
    .score-right{text-align:right}
    .score-mention{font-size:20px;font-weight:bold;color:${col}}
    .score-kafa{font-size:13px;color:${col};margin-top:4px;font-weight:600}
    .section-title{font-size:12px;font-weight:bold;color:#1a3a6b;background:#e8edf8;
      padding:5px 10px;border-radius:4px;margin-bottom:8px;border-right:3px solid #1a3a6b}
    table{width:100%;border-collapse:collapse;font-size:11px;margin-bottom:14px}
    th{background:#1a3a6b;color:#fff;padding:6px 8px;border:1px solid #ccc;text-align:center}
    td{padding:5px 8px;border:1px solid #ddd;text-align:center}
    .ok{color:#155724;font-weight:bold} .er{color:#721c24;font-weight:bold}
    .kafa-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;font-size:11px}
    .kafa-ok{background:#d4edda;border:1px solid #28a745;border-radius:6px;padding:7px 10px;color:#155724}
    .kafa-no{background:#f8d7da;border:1px solid #dc3545;border-radius:6px;padding:7px 10px;color:#721c24}
    .note-box{background:#fffbf0;border:1px solid #ffc107;border-radius:6px;padding:10px 14px;
      font-size:12px;color:#333;margin-bottom:14px;line-height:1.7}
    .note-label{font-weight:bold;color:#856404;margin-bottom:4px;font-size:11px}
    .footer{display:flex;justify-content:space-between;font-size:11px;color:#555;
      border-top:1px solid #ddd;padding-top:10px;margin-top:4px}
    @media print{body{background:#fff}.page{margin:0;border:none;padding:20px}}
  </style></head><body>
  <div class="page">
    <div class="header">
      <div class="rep">الجمهورية الجزائرية الديمقراطية الشعبية</div>
      <div class="rep">وزارة التربية الوطنية — مديرية التربية لولاية البليدة</div>
      <div class="rep">متوسطة بورقعة بن يوسف — بني تامو</div>
      <div class="title">بطاقة نتيجة الوقفة التقويمية</div>
      <div class="sub">المادة: التاريخ والجغرافيا | المستوى: ${levelLabel} | المقطع الثالث</div>
    </div>
    <div class="info-grid">
      <div class="info-box">اللقب والاسم: <span>${ST[idx][0]} ${ST[idx][1]}</span></div>
      <div class="info-box">القسم: <span>${CLASSES[curClass].label}</span></div>
      <div class="info-box">الأستاذ: <span>بن سعيد الصادق</span></div>
      <div class="info-box">التاريخ: <span>${dateStr}</span></div>
      <div class="info-box">نوع التقويم: <span>شفهي تفاعلي رقمي</span></div>
      <div class="info-box">الوضعيات: <span>${wadLabel}</span></div>
    </div>
    <div class="score-band">
      <div class="score-num">${s20}<span style="font-size:20px">/20</span></div>
      <div class="score-right">
        <div class="score-mention">${mention}</div>
        <div class="score-kafa">${kafaIcon} ${kafa}</div>
        <div style="font-size:11px;color:${col};margin-top:3px">الإجابات الصحيحة: ${r.pts} من ${r.tot}</div>
      </div>
    </div>
    <div class="section-title">📊 تفاصيل الكفاءات</div>
    <div class="kafa-row">
      <div class="${s20>=13?'kafa-ok':'kafa-no'}"><strong>${s20>=13?'✅ الكفاءة محققة':'❌ الكفاءة غير محققة'}</strong><br>التحكم في موارد المقطع الثالث</div>
      <div class="${r.pts/r.tot>=0.5?'kafa-ok':'kafa-no'}"><strong>${r.pts/r.tot>=0.5?'✅ مستوى مقبول':'⚠️ يحتاج مراجعة'}</strong><br>نسبة الإجابات الصحيحة: ${Math.round(r.pts/r.tot*100)}%</div>
    </div>
    <div class="section-title">📝 نوع الأسئلة المقدَّمة</div>
    <table>
      <thead><tr><th>نوع السؤال</th><th>المادة</th><th>الوضعية</th><th>المستوى</th><th>النتيجة</th></tr></thead>
      <tbody>${(r.qdetail||[]).map(q=>`<tr>
        <td>${typeLabel[q.t]||q.t}</td>
        <td>${matLabel[q.m]||q.m}</td>
        <td>و${q.wad||'؟'}</td>
        <td>${q.lvl===1?'سهل':q.lvl===2?'متوسط':'صعب'}</td>
        <td class="${q.ok?'ok':'er'}">${q.ok?'✅ صحيح':'❌ خطأ'}</td>
      </tr>`).join('')||'<tr><td colspan="5" style="color:#888;padding:10px">التفاصيل غير متوفرة لهذه الجلسة</td></tr>'}</tbody>
    </table>
    <div class="section-title">💬 ملاحظة الأستاذ</div>
    <div class="note-box">
      <div class="note-label">ملاحظة:</div>
      ${finalNote}
    </div>
    <div class="footer">
      <div>توقيع الأستاذ: ___________________</div>
      <div>تاريخ الطباعة: ${dateStr}</div>
      <div>v15 — أداة المناداة الرقمية</div>
    </div>
  </div>
  <script>window.onload=()=>window.print();<\/script>
  </body></html>`);
  w.document.close();
}

// ── GRID — v14: أوسمة + تمييز المعالجة ──
function renderGrid(){
  document.getElementById('sgrid').innerHTML=ST.map((s,i)=>{
    const r=scores[i], isCalled=r.ord!==null, isCur=i===cur;
    const pct=r.tot>0?Math.round(r.pts/r.tot*100):null;
    const col=pct===null?'var(--mut)':pct>=67?'var(--grn)':pct>=33?'#f97316':'var(--red)';
    const s20val=r.tot>0?score20(r.pts,r.tot):null;
    const isRemedial=remedialMode&&isCalled&&s20val!==null&&s20val<10;
    const isAbsent=r.absent===true;
    const badgesList=(r.badges||[]);
    const badgesHtml=badgesList.length?
      `<div class="sc-badges">${badgesList.map(bid=>{const b=BADGES_DEF.find(x=>x.id===bid);return b?`<span class="sc-badge-icon" title="${b.name}">${b.icon}</span>`:''}).join('')}</div>`:'';
    // زر إعادة الفرض — يظهر فقط للتلاميذ المُقيَّمين أو الغائبين
    const retryBtn=isCalled?
      `<button onclick="retryStudent(${i})" style="margin-top:3px;width:100%;padding:2px 4px;
        border-radius:5px;border:1px solid rgba(167,139,250,.35);background:rgba(167,139,250,.08);
        color:var(--pur);font-family:'Cairo',sans-serif;font-size:.62rem;cursor:pointer;font-weight:700;">
        🔄 إعادة
      </button>`:'';
    return `<div class="sc ${isCalled?'called':''} ${isCur?'cur-active':''} ${isRemedial?'remedial':''}" style="${isAbsent?'border-color:rgba(249,115,22,.4);background:rgba(249,115,22,.06);':''}">
      <div class="sn-num" style="${isAbsent?'color:#f97316;':''}">
        ${isAbsent?'⚠️':(i+1)}
      </div>
      <div class="sn-info">
        <div class="sn-name">${s[0]}</div>
        <div class="sn-score" style="color:${isAbsent?'#f97316':col}">
          ${isAbsent?'غائب':isCalled?r.pts+'/'+r.tot+' نقطة':'لم يُنادَ'}
        </div>
        ${badgesHtml}
        ${retryBtn}
      </div>
    </div>`;
  }).join('');
}

// ── SWITCH CLASS ──
function switchClass(v){
  // v15: حفظ تلقائي قبل تغيير القسم
  autoSaveBeforeSwitch();
  clearInterval(tim); clearTimeout(autoTim);
  curClass=v;
  ST=CLASSES[curClass].students;
  N=ST.length;
  TPT=120; // دقيقتان لكل تلميذ
  SKEY=CLASSES[curClass].key;
  // بنك الأسئلة حسب المستوى (🆕 ديناميكي: يشمل كل المواد المفعّلة)
  ACTIVE_QB = buildActiveQB(CLASSES[curClass].level);
  scores=loadScores();
  rem=[...Array(N).keys()]; called=[]; cur=null;
  tLeft=TPT; curQList=[]; curQIdx=0; paused=false; usedQIdx=new Set();
  document.getElementById('sTot').textContent=N;
  document.getElementById('sTot2').textContent=N; // v14
  document.getElementById('totalBdg').textContent=N+' تلميذاً';
  document.getElementById('hRem').textContent=N+' متبقٍ';
  document.getElementById('hCalled').textContent='0 نودي عليهم';
  document.getElementById('sRem').textContent=N;
  document.getElementById('sbR').textContent=N+' متبقٍ';
  document.getElementById('sbL').textContent='—';
  document.getElementById('sOk').textContent=0;
  document.getElementById('sEr').textContent=0;
  document.getElementById('tInfo').textContent=`50 دقيقة ÷ ${N} ≈ ${TPT} ثانية / تلميذ`;
  document.getElementById('docQCount').textContent=ACTIVE_QB.length+' سؤالاً';
  const el=document.getElementById('nameEl');
  el.className='sname wait'; el.textContent='اضغط "نادِ على تلميذ" للبدء';
  document.getElementById('qZone').classList.remove('on');
  document.getElementById('pauseBtn').textContent='⏸️ إيقاف مؤقت';
  document.getElementById('pauseBtn').style.color='var(--blu)';
  remedialMode=false; // v14: إعادة تعيين وضع المعالجة
  const remBtn=document.getElementById('remBtn');
  if(remBtn){remBtn.classList.remove('btn-remedial-on');remBtn.textContent='🔧 معالجة';}
  // v15: تحديث عنوان المتصفح
  document.title = `🎙️ المناداة — ${CLASSES[curClass].label} — v15`;
  updateProgress(); // v14
  renderTimer(); renderGrid(); renderResults(); updateStats();
}

// ── PAGES ──
function goPage(n,btn){
  document.querySelectorAll('.pg').forEach(p=>p.classList.remove('on'));
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('on'));
  document.getElementById('pg-'+n).classList.add('on'); btn.classList.add('on');
  const cw=document.querySelector('.content-wrap');
  if(cw) cw.scrollTop=0;
  if(n==='res') renderResults();
  if(n==='stu') renderGrid();
  if(n==='portfolio') initPortfolio();
  if(n==='analysis') renderAnalysis();
  if(n==='compare') renderCompare();
  if(n==='kafa') initKafa(); // v15
}

// ══════════════════════════════════════════════════
// 📈 PORTFOLIO — السجل التتبعي الفردي
// ══════════════════════════════════════════════════

// حفظ نتيجة التلميذ في سجل Portfolio عند اكتمال جلسته
function saveToPortfolio(idx){
  const r=scores[idx];
  if(!r||r.tot===0) return;
  const port=JSON.parse(localStorage.getItem('munada_portfolio')||'{}');
  const key=`${curClass}_${idx}`; // مفتاح فريد: القسم + رقم التلميذ
  if(!port[key]) port[key]=[];
  const d=new Date();
  port[key].push({
    date:`${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`,
    cls:CLASSES[curClass].label,
    pts:r.pts, tot:r.tot,
    s20:score20(r.pts,r.tot),
    badges:r.badges||[]
  });
  localStorage.setItem('munada_portfolio',JSON.stringify(port));
}

// تهيئة صفحة Portfolio
function initPortfolio(){
  const sel=document.getElementById('portSelect');
  sel.innerHTML=ST.map((s,i)=>`<option value="${i}">${s[0]} ${s[1]}</option>`).join('');
  renderPortfolio();
}

// رسم منحنى التلميذ
function renderPortfolio(){
  const idx=Number(document.getElementById('portSelect').value);
  const port=JSON.parse(localStorage.getItem('munada_portfolio')||'{}');
  const key=`${curClass}_${idx}`;
  const sessions=port[key]||[];

  // إضافة الجلسة الحالية إذا كانت موجودة ولم تُسجَّل بعد
  const r=scores[idx];
  let allSessions=[...sessions];
  if(r&&r.ord!==null&&r.tot>0){
    const d=new Date();
    const today=`${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
    const alreadySaved=sessions.some(s=>s.date===today&&s.cls===CLASSES[curClass].label);
    if(!alreadySaved) allSessions=[...sessions,{date:today,cls:CLASSES[curClass].label,pts:r.pts,tot:r.tot,s20:score20(r.pts,r.tot),current:true}];
  }

  const chart=document.getElementById('portChart');
  const info=document.getElementById('portInfo');

  if(!allSessions.length){
    chart.innerHTML='<span style="color:var(--mut);font-size:.9rem;">لا توجد جلسات مسجلة لهذا التلميذ بعد</span>';
    info.style.display='none';
    return;
  }

  // رسم الأعمدة البيانية
  const maxH=160;
  const bars=allSessions.map((s,i)=>{
    const pct=s.s20/20;
    const h=Math.max(16,Math.round(pct*maxH));
    const col=s.s20>=13?'var(--grn)':s.s20>=10?'#f97316':'var(--red)';
    const isCur=s.current?'box-shadow:0 0 10px rgba(246,201,14,.5);border:2px solid var(--gold);':'';
    return `<div style="display:flex;flex-direction:column;align-items:center;flex:1;min-width:28px;">
      <div style="font-size:.7rem;font-weight:900;color:${col};margin-bottom:3px;">${s.s20}</div>
      <div style="width:100%;height:${h}px;background:${col};border-radius:6px 6px 0 0;${isCur}opacity:${s.current?'1':'.75'};transition:all .3s;"></div>
      <div style="font-size:.58rem;color:var(--mut);margin-top:3px;text-align:center;max-width:44px;word-break:break-all;">${s.date}</div>
    </div>`;
  }).join('');

  chart.innerHTML=`
    <div style="width:100%;">
      <div style="display:flex;align-items:flex-end;gap:5px;height:${maxH+30}px;padding:0 4px;border-bottom:1px solid var(--bdr);">
        ${bars}
      </div>
      <div style="font-size:.65rem;color:var(--mut);margin-top:6px;text-align:center;">📅 المحور الزمني — ${allSessions.length} جلسة مسجلة</div>
    </div>`;

  // الإحصائيات الملخصة
  const avg=allSessions.reduce((s,x)=>s+x.s20,0)/allSessions.length;
  const best=Math.max(...allSessions.map(x=>x.s20));
  const trend=allSessions.length>=2?(allSessions[allSessions.length-1].s20-allSessions[0].s20):0;
  const trendIcon=trend>0?'📈 تحسن':trend<0?'📉 تراجع':'➡️ ثابت';
  const trendCol=trend>0?'var(--grn)':trend<0?'var(--red)':'var(--mut)';

  document.getElementById('portStats').innerHTML=`
    <div class="port-stat"><div class="port-stat-num" style="color:var(--gold)">${Math.round(avg*10)/10}</div><div class="port-stat-lbl">المتوسط العام</div></div>
    <div class="port-stat"><div class="port-stat-num" style="color:var(--grn)">${best}</div><div class="port-stat-lbl">أعلى نقطة</div></div>
    <div class="port-stat"><div class="port-stat-num" style="color:${trendCol};font-size:1.1rem;">${trendIcon}</div><div class="port-stat-lbl">مسار التطور</div></div>`;

  // جدول الجلسات
  document.getElementById('portTable').innerHTML=`
    <table class="rtable" style="font-size:.76rem;">
      <thead><tr><th>التاريخ</th><th>القسم</th><th>ص/مجموع</th><th>النقطة</th><th>الكفاءة</th></tr></thead>
      <tbody>${allSessions.map(s=>{
        const kc=s.s20>=13?'r-ok':s.s20>=8?'r-na':'r-er';
        const kf=s.s20>=13?'✅ متحكم':s.s20>=8?'⚠️ في طور':'❌ لم يتحكم';
        const cur=s.current?'border-right:3px solid var(--gold);':''
        return `<tr style="${cur}"><td>${s.date}</td><td>${s.cls}</td><td>${s.pts}/${s.tot}</td><td class="${kc}" style="font-weight:900;">${s.s20}/20</td><td class="${kc}">${kf}</td></tr>`;
      }).join('')}</tbody>
    </table>`;

  info.style.display='block';
}

// ══════════════════════════════════════════════════
// 🔬 ITEM ANALYSIS — تحليل الأسئلة
// ══════════════════════════════════════════════════
function renderAnalysis(){
  const matF=document.getElementById('anaMatSelect').value;
  const typeF=document.getElementById('anaTypeSelect').value;

  // جمع كل بيانات الأسئلة من كل التلاميذ
  const qStats={}; // key = نص السؤال
  scores.forEach(r=>{
    if(!r.qdetail) return;
    r.qdetail.forEach(q=>{
      const k=q.q||q.t; // نفرق بالنص أو بالنوع
      if(!qStats[k]) qStats[k]={q:q.q||'—',t:q.t,m:q.m,lvl:q.lvl,wad:q.wad,ok:0,tot:0};
      qStats[k].tot++;
      if(q.ok) qStats[k].ok++;
    });
  });

  const body=document.getElementById('anaBody');
  let rows=Object.values(qStats).filter(r=>r.tot>0);

  if(!rows.length){
    body.innerHTML='<div style="color:var(--mut);text-align:center;padding:24px;font-size:.9rem;">لا توجد بيانات بعد — ابدأ الجلسة لتظهر التحليلات</div>';
    return;
  }

  // تطبيق الفلاتر
  if(matF!=='all') rows=rows.filter(r=>r.m===matF);
  if(typeF!=='all') rows=rows.filter(r=>r.t===typeF);

  if(!rows.length){
    body.innerHTML='<div style="color:var(--mut);text-align:center;padding:16px;font-size:.9rem;">لا توجد أسئلة بهذه الفلاتر</div>';
    return;
  }

  // ترتيب من الأكثر خطأ إلى الأقل
  rows.sort((a,b)=>(a.ok/a.tot)-(b.ok/b.tot));

  const typeN={yn:'نعم/لا',mcq:'اختيار','sit-mcq':'وضعية',mat:'ربط'};
  const matN={tar:'📖 تاريخ',geo:'🌍 جغرافيا'};
  const lvlN={1:'🟢',2:'🟡',3:'🔴'};

  // ملخص عام
  const totalQ=rows.length;
  const redQ=rows.filter(r=>r.ok/r.tot<0.5).length;
  const avgOk=rows.reduce((s,r)=>s+r.ok/r.tot,0)/rows.length;

  body.innerHTML=`
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px;">
      <div class="sbox"><div class="snum cg">${totalQ}</div><div class="slbl">إجمالي الأسئلة</div></div>
      <div class="sbox"><div class="snum" style="color:var(--red)">${redQ}</div><div class="slbl">تحتاج معالجة</div></div>
      <div class="sbox"><div class="snum cgn">${Math.round(avgOk*100)}%</div><div class="slbl">متوسط الإجابات الصحيحة</div></div>
    </div>
    ${redQ>0?`<div style="background:rgba(240,79,79,.1);border:1px solid rgba(240,79,79,.3);border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:.8rem;color:var(--red);">
      ⚠️ <strong>${redQ} سؤال</strong> أخطأ فيه أكثر من 50% من التلاميذ — يُنصح بإعادة شرح هذه العناصر (معالجة بيداغوجية)
    </div>`:''}
    <div id="anaRows">
    ${rows.map(r=>{
      const pct=Math.round(r.ok/r.tot*100);
      const errPct=100-pct;
      const col=pct>=67?'var(--grn)':pct>=50?'#f97316':'var(--red)';
      const bg=pct<50?'rgba(240,79,79,.06)':'';
      return `<div class="ana-row" style="${bg}border:1px solid ${pct<50?'rgba(240,79,79,.2)':'var(--bdr)'};">
        <div style="min-width:26px;text-align:center;">${lvlN[r.lvl]||'⚪'}</div>
        <div class="ana-q"><span style="font-size:.65rem;color:var(--mut);">${typeN[r.t]||r.t} — ${matN[r.m]||r.m}</span><br>${r.q&&r.q.length>80?r.q.slice(0,80)+'...':r.q||'—'}</div>
        <div class="ana-bar-wrap"><div class="ana-bar" style="width:${pct}%;background:${col};"></div></div>
        <div class="ana-pct" style="color:${col};">${pct}%</div>
        <div class="ana-cnt" style="color:var(--mut);">${r.ok}/${r.tot}</div>
      </div>`;
    }).join('')}
    </div>`;
}

// ══════════════════════════════════════════════════
// 🏅 BADGES — نظام الأوسمة
// ══════════════════════════════════════════════════
// تعريف الأوسمة — لإضافة وسام جديد: أضف كائناً هنا
const BADGES_DEF=[
  {id:'perfect',icon:'🌟',name:'إجابة مثالية',desc:'أجاب بشكل صحيح على كل الأسئلة',check:(r)=>r.tot>=3&&r.pts===r.tot},
  {id:'streak3',icon:'⚡',name:'شعلة النشاط',desc:'ثلاث إجابات صحيحة متتالية',check:(r,streak)=>streak>=3},
  {id:'improved',icon:'📈',name:'تطور ملحوظ',desc:'تحسّن ملحوظ عن آخر جلسة',check:(r,streak,prev)=>prev!==null&&score20(r.pts,r.tot)-prev>=3},
  {id:'brave',icon:'🦁',name:'شجاع',desc:'أجاب على سؤال صعب بشكل صحيح',check:(r)=>(r.qdetail||[]).some(q=>q.lvl===3&&q.ok)},
  {id:'historian',icon:'📜',name:'المؤرخ',desc:'أجاب صحيحاً على كل أسئلة التاريخ',check:(r)=>{const tq=(r.qdetail||[]).filter(q=>q.m==='tar');return tq.length>0&&tq.every(q=>q.ok);}},
  {id:'geographer',icon:'🌍',name:'الجغرافي',desc:'أجاب صحيحاً على كل أسئلة الجغرافيا',check:(r)=>{const gq=(r.qdetail||[]).filter(q=>q.m==='geo');return gq.length>0&&gq.every(q=>q.ok);}},
];

let streakCount=0; // عداد الإجابات الصحيحة المتتالية

// فحص وتوزيع الأوسمة بعد كل إجابة
function checkBadges(idx,isOk){
  if(isOk) streakCount++; else streakCount=0;
  const r=scores[idx];
  if(!r.badges) r.badges=[];

  // استرجاع النقطة السابقة من Portfolio
  const port=JSON.parse(localStorage.getItem('munada_portfolio')||'{}');
  const portKey=`${curClass}_${idx}`;
  const prevSessions=port[portKey]||[];
  const prevScore=prevSessions.length?prevSessions[prevSessions.length-1].s20:null;

  BADGES_DEF.forEach(b=>{
    if(r.badges.includes(b.id)) return; // لا تكرار
    if(b.check(r,streakCount,prevScore)){
      r.badges.push(b.id);
      showBadge(b);
    }
  });
}

function showBadge(b){
  const pop=document.getElementById('badgePop');
  document.getElementById('badgeIcon').textContent=b.icon;
  document.getElementById('badgeName').textContent=b.name;
  document.getElementById('badgeDesc').textContent=b.desc;
  pop.classList.add('on');
  setTimeout(()=>pop.classList.remove('on'),2800);
}

// ══════════════════════════════════════════════════
// 📊 الإحصائيات الختامية للجلسة
// ══════════════════════════════════════════════════
function showFinalStats(){
  const data=scores.filter(r=>r.ord!==null&&r.tot>0);
  if(!data.length) return;
  const total=data.length;
  const avg=data.reduce((s,r)=>s+score20(r.pts,r.tot),0)/total;
  const above13=data.filter(r=>score20(r.pts,r.tot)>=13).length;
  const above10=data.filter(r=>score20(r.pts,r.tot)>=10).length;

  // أكثر الأسئلة خطأ
  const qErr={};
  data.forEach(r=>(r.qdetail||[]).forEach(q=>{
    if(!q.ok){
      const k=q.q||q.t;
      qErr[k]=(qErr[k]||0)+1;
    }
  }));
  const topErr=Object.entries(qErr).sort((a,b)=>b[1]-a[1]).slice(0,3);

  // تحديث leaderboard ليشمل الإحصائيات
  document.getElementById('leaderSub').innerHTML=`
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px;text-align:center;">
      <div style="background:rgba(246,201,14,.1);border-radius:10px;padding:8px;">
        <div style="font-size:1.4rem;font-weight:900;color:var(--gold);">${Math.round(avg*10)/10}</div>
        <div style="font-size:.65rem;color:var(--mut);">متوسط القسم</div>
      </div>
      <div style="background:rgba(34,212,107,.1);border-radius:10px;padding:8px;">
        <div style="font-size:1.4rem;font-weight:900;color:var(--grn);">${Math.round(above13/total*100)}%</div>
        <div style="font-size:.65rem;color:var(--mut);">تحقق الكفاءة (≥13)</div>
      </div>
      <div style="background:rgba(79,168,240,.1);border-radius:10px;padding:8px;">
        <div style="font-size:1.4rem;font-weight:900;color:var(--blu);">${Math.round(above10/total*100)}%</div>
        <div style="font-size:.65rem;color:var(--mut);">النجاح (≥10)</div>
      </div>
    </div>
    ${topErr.length?`<div style="font-size:.75rem;color:var(--red);text-align:right;padding:6px 10px;background:rgba(240,79,79,.07);border-radius:8px;margin-bottom:8px;">
      ⚠️ أكثر ما أخطأ فيه التلاميذ: <strong>${topErr.map(([q,n])=>`(${n}✗)`).join(' · ')}</strong>
    </div>`:''}
    <div style="font-size:.72rem;color:var(--mut);">${total} تلميذ مُقيَّم — ${CLASSES[curClass].label}</div>`;
}

// ── INIT ──
if(window.speechSynthesis){
  speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged=()=>{ speechSynthesis.getVoices(); };
}
document.getElementById('sTot').textContent=N;
document.getElementById('sTot2').textContent=N;
document.getElementById('totalBdg').textContent=N+' تلميذاً';
document.getElementById('hRem').textContent=N+' متبقٍ';
document.getElementById('sRem').textContent=N;
document.getElementById('sbR').textContent=N+' متبقٍ';
document.getElementById('tInfo').textContent=`50 دقيقة ÷ ${N} ≈ ${TPT} ثانية / تلميذ`;
document.getElementById('docQCount').textContent=ACTIVE_QB.length+' سؤالاً';
updateProgress();
renderGrid(); renderTimer(); renderResults(); updateStats(); renderSessions();

