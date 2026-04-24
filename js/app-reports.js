// ══════════════════════════════════════════════════════════════
// 📊 التقارير والطباعة (Reports & Printing)
// ══════════════════════════════════════════════════════════════
//
// 🎯 يحتوي دوال التقارير:
//    • printSessionReport: تقرير جلسة كامل
//    • تقارير فردية للتلاميذ
//
// ══════════════════════════════════════════════════════════════

function printSessionReport(){
  const data=scores.map((r,i)=>({...r,i})).filter(r=>r.ord!==null&&!r.absent);
  const d=new Date();
  const dateStr=`${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
  if(!data.length){ showToast('⚠️ لا توجد نتائج للجلسة الحالية'); return; }
  const total=data.length;
  const sorted=data.sort((a,b)=>a.ord-b.ord);
  const avg=data.reduce((s,r)=>s+score20(r.pts,r.tot),0)/total;
  const above13=data.filter(r=>score20(r.pts,r.tot)>=13).length;
  const above10=data.filter(r=>score20(r.pts,r.tot)>=10).length;
  const below10=data.filter(r=>score20(r.pts,r.tot)<10);
  // تحليل الأسئلة
  const qStats={};
  data.forEach(r=>(r.qdetail||[]).forEach(q=>{
    if(q.t==='skip') return;
    const k=q.q||q.t;
    if(!qStats[k]) qStats[k]={q:q.q||'—',t:q.t,m:q.m,ok:0,tot:0};
    qStats[k].tot++;
    if(q.ok) qStats[k].ok++;
  }));
  const weakQ=Object.values(qStats).filter(r=>r.tot>=2&&r.ok/r.tot<0.5)
    .sort((a,b)=>(a.ok/a.tot)-(b.ok/b.tot)).slice(0,5);
  const levelLabel=CLASSES[curClass].level==='aw1'?'أولى متوسط':'ثانية متوسط';
  const w=window.open('','_blank');
  w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head>
  <meta charset="UTF-8"><title>تقرير الجلسة — ${CLASSES[curClass].label}</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Arial',sans-serif;margin:0;direction:rtl;background:#f5f5f5;color:#222;font-size:12px;}
    .page{max-width:900px;margin:15px auto;background:#fff;padding:22px;border:1px solid #ccc;}
    .header{text-align:center;border-bottom:3px double #1a3a6b;padding-bottom:12px;margin-bottom:14px;}
    .header .rep{font-size:11px;color:#444;line-height:1.8;}
    .header .title{font-size:17px;font-weight:bold;color:#1a3a6b;margin:6px 0 2px;}
    .header .sub{font-size:11px;color:#555;}
    .stats-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:14px;}
    .stat-box{background:#f0f4ff;border:1px solid #c5d0e8;border-radius:6px;padding:8px;text-align:center;}
    .stat-num{font-size:22px;font-weight:900;color:#1a3a6b;}
    .stat-lbl{font-size:10px;color:#555;margin-top:2px;}
    .section-title{font-size:12px;font-weight:bold;color:#1a3a6b;background:#e8edf8;
      padding:5px 10px;border-radius:4px;margin:12px 0 8px;border-right:3px solid #1a3a6b;}
    table{width:100%;border-collapse:collapse;font-size:11px;margin-bottom:12px;}
    th{background:#1a3a6b;color:#fff;padding:6px 8px;border:1px solid #ccc;text-align:right;}
    td{padding:5px 8px;border:1px solid #ddd;text-align:right;}
    .ok{color:#155724;font-weight:bold;text-align:center;}
    .warn{color:#856404;font-weight:bold;text-align:center;}
    .er{color:#721c24;font-weight:bold;text-align:center;}
    .bar-wrap{background:#e9ecef;border-radius:4px;height:8px;width:80px;display:inline-block;vertical-align:middle;}
    .bar{height:100%;border-radius:4px;}
    .remed-box{background:#fff3cd;border:1px solid #ffc107;border-radius:6px;padding:10px 14px;margin-bottom:12px;}
    .remed-title{font-weight:bold;color:#856404;margin-bottom:6px;font-size:12px;}
    .weak-box{background:#f8d7da;border:1px solid #dc3545;border-radius:6px;padding:10px 14px;margin-bottom:12px;}
    .weak-title{font-weight:bold;color:#721c24;margin-bottom:6px;font-size:12px;}
    .footer{display:flex;justify-content:space-between;font-size:10px;color:#555;
      border-top:1px solid #ddd;padding-top:8px;margin-top:10px;}
    @media print{body{background:#fff}.page{margin:0;border:none;padding:15px;max-width:100%}
      .no-print{display:none}}
  </style></head><body>
  <div class="page">
    <div class="header">
      <div class="rep">الجمهورية الجزائرية الديمقراطية الشعبية — وزارة التربية الوطنية</div>
      <div class="rep">مديرية التربية لولاية البليدة — متوسطة بورقعة بن يوسف — بني تامو</div>
      <div class="title">تقرير الجلسة التقويمية الرقمية التفاعلية</div>
      <div class="sub">المادة: التاريخ والجغرافيا &nbsp;|&nbsp; المستوى: ${levelLabel} &nbsp;|&nbsp;
        القسم: ${CLASSES[curClass].label} &nbsp;|&nbsp; التاريخ: ${dateStr}</div>
      <div class="sub" style="margin-top:3px;">الأستاذ: بن سعيد الصادق &nbsp;|&nbsp; أداة مُعِين v15</div>
    </div>

    <!-- إحصائيات عامة -->
    <div class="stats-grid">
      <div class="stat-box"><div class="stat-num">${total}</div><div class="stat-lbl">مُقيَّمون</div></div>
      <div class="stat-box"><div class="stat-num" style="color:#155724">${above13}</div><div class="stat-lbl">تحقق الكفاءة ≥13</div></div>
      <div class="stat-box"><div class="stat-num" style="color:#0d6efd">${above10}</div><div class="stat-lbl">النجاح ≥10</div></div>
      <div class="stat-box"><div class="stat-num" style="color:#dc3545">${total-above10}</div><div class="stat-lbl">دون 10</div></div>
      <div class="stat-box"><div class="stat-num" style="color:#1a3a6b">${Math.round(avg*10)/10}/20</div><div class="stat-lbl">متوسط القسم</div></div>
    </div>

    <!-- جدول النتائج -->
    <div class="section-title">📊 جدول النتائج التفصيلي</div>
    <table>
      <thead><tr><th>#</th><th>اللقب</th><th>الاسم</th><th>الترتيب</th>
        <th style="text-align:center">ص/م</th><th style="text-align:center">النقطة/20</th>
        <th style="text-align:center">التقدير</th><th style="text-align:center">الكفاءة</th>
        <th style="text-align:center">التقدم</th></tr></thead>
      <tbody>
        ${sorted.map((r,i)=>{
          const s20=score20(r.pts,r.tot);
          const cls20=s20>=13?'ok':s20>=10?'warn':'er';
          const mention=s20>=16?'ممتازة':s20>=14?'جيدة جداً':s20>=12?'جيدة':s20>=10?'حسنة':s20>=8?'متوسطة':'دون الوسط';
          const kafa=s20>=13?'متحكم':s20>=8?'في طور':'لم يتحكم';
          const kafaCls=s20>=13?'ok':s20>=8?'warn':'er';
          const pct=Math.round(r.pts/r.tot*100);
          const barCol=pct>=65?'#28a745':pct>=40?'#fd7e14':'#dc3545';
          const bg=s20>=13?'#f0fff4':s20>=10?'#fffdf0':'#fff5f5';
          return `<tr style="background:${bg}">
            <td style="text-align:center">${i+1}</td>
            <td>${ST[r.i][0]}</td><td>${ST[r.i][1]}</td>
            <td style="text-align:center;color:#666">${r.ord}</td>
            <td style="text-align:center">${r.pts}/${r.tot}</td>
            <td class="${cls20}" style="font-size:13px;">${s20}/20</td>
            <td class="${cls20}">${mention}</td>
            <td class="${kafaCls}">${kafa}</td>
            <td style="text-align:center">
              <div class="bar-wrap"><div class="bar" style="width:${pct}%;background:${barCol}"></div></div>
              <span style="font-size:10px;color:#666;margin-right:4px">${pct}%</span>
            </td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>

    ${below10.length?`
    <!-- قائمة المعالجة البيداغوجية -->
    <div class="remed-box">
      <div class="remed-title">⚠️ قائمة التلاميذ المقترحين للمعالجة البيداغوجية (${below10.length} تلميذ دون 10/20)</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${below10.sort((a,b)=>score20(a.pts,a.tot)-score20(b.pts,b.tot)).map(r=>
          `<span style="background:#fff3cd;border:1px solid #ffc107;border-radius:4px;
            padding:3px 8px;font-size:11px;">
            ${ST[r.i][0]} ${ST[r.i][1]} — ${score20(r.pts,r.tot)}/20
          </span>`).join('')}
      </div>
    </div>`:''}

    ${weakQ.length?`
    <!-- الأسئلة الأكثر إخفاقاً -->
    <div class="weak-box">
      <div class="weak-title">🔴 الأسئلة الأكثر إخفاقاً (تحتاج إعادة شرح)</div>
      <table style="margin-bottom:0">
        <thead><tr><th>#</th><th>نص السؤال</th><th style="text-align:center">النوع</th>
          <th style="text-align:center">الصحيحة</th><th style="text-align:center">نسبة الخطأ</th></tr></thead>
        <tbody>
          ${weakQ.map((q,i)=>{
            const errPct=Math.round((1-q.ok/q.tot)*100);
            const tName={yn:'نعم/لا',mcq:'اختيار',mat:'ربط','sit-mcq':'وضعية'};
            return `<tr style="background:#fff5f5">
              <td style="text-align:center">${i+1}</td>
              <td>${q.q&&q.q.length>70?q.q.slice(0,70)+'...':q.q||'—'}</td>
              <td style="text-align:center">${tName[q.t]||q.t}</td>
              <td style="text-align:center">${q.ok}/${q.tot}</td>
              <td class="er">${errPct}%</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`:''}

    <!-- توصيات بيداغوجية تلقائية -->
    <div class="section-title">💡 التوصيات البيداغوجية</div>
    <div style="padding:10px 14px;background:#f0f4ff;border-radius:6px;border:1px solid #c5d0e8;
      font-size:11px;line-height:2;margin-bottom:12px;">
      ${above13/total>=0.7
        ? '✅ <strong>مستوى ممتاز للقسم</strong> — نسبة تحقق الكفاءة تتجاوز 70%. يُنصح بالانتقال للمقطع التالي مع تعميق مفاهيم المقطع الحالي.'
        : above10/total>=0.5
          ? '⚠️ <strong>مستوى متوسط</strong> — أكثر من نصف التلاميذ نجحوا. يُنصح بتنظيم حصة معالجة مستهدفة للتلاميذ دون 10 قبل الانتقال.'
          : '🔴 <strong>الجلسة تكشف عن ثغرات معرفية واضحة</strong> — أقل من 50% حققوا الكفاءة. يُنصح بإعادة تقديم الموارد الأساسية للمقطع قبل الاستمرار.'}
      <br>
      ${weakQ.length>0
        ? `⚠️ ${weakQ.length} سؤال أخطأ فيه أكثر من 50% من التلاميذ — يستوجب إعادة الشرح والتوضيح في الحصة القادمة.`
        : '✅ لم تُسجَّل أسئلة بنسبة إخفاق عالية — مستوى الفهم العام مرضٍ.'}
      <br>
      ${below10.length>0
        ? `🔧 ${below10.length} تلميذ (${Math.round(below10.length/total*100)}%) مقترحون للمعالجة البيداغوجية الفردية.`
        : '✅ جميع التلاميذ تجاوزوا عتبة 10/20.'}
    </div>

    <div class="footer">
      <div>توقيع الأستاذ: ___________________</div>
      <div>ختم المؤسسة: ___________________</div>
      <div>تاريخ الطباعة: ${dateStr} — أداة مُعِين v15</div>
    </div>
  </div>
  <script>window.onload=()=>window.print();<\/script>
  </body></html>`);
  w.document.close();
}
