// ══════════════════════════════════════════════════════════════
// 🎯 نظام الكفاءات (KAFA — Competencies System)
// ══════════════════════════════════════════════════════════════
//
// 🎯 يحتوي منطق تقييم الكفاءات لكل تلميذ:
//    • القيم والمواقف
//    • الكفاءات العرضية
//    • الكفاءات الختامية
//    • رسم الرادار البياني
//
// ⚠️ التعاريف موجودة في data/kafa-definitions.js
//
// ══════════════════════════════════════════════════════════════

// ── متغيرات الكفاءات ──
let kafaData = {};
let radarChartInst = null;
let curKafaStudent = 0;

function loadKafaData(){
  try{ return JSON.parse(localStorage.getItem(KAFA_KEY)||'{}'); }catch(e){ return {}; }
}
function saveKafaData(){
  localStorage.setItem(KAFA_KEY, JSON.stringify(kafaData));
  showToast('✅ تم حفظ تقييمات الكفاءات');
}

function kafaKey(cls, idx){ return `${cls}_${idx}`; }
function getStudentKafa(idx){
  const k = kafaKey(curClass, idx);
  if(!kafaData[k]) kafaData[k] = { values:{}, cross:{}, final:{} };
  return kafaData[k];
}
function setStudentKafa(idx, section, id, val){
  const d = getStudentKafa(idx);
  d[section][id] = val;
}

// ── تبديل تبويبات الصفحة ──
function switchKafaTab(name, btn){
  document.querySelectorAll('.kafa-pg').forEach(p=>p.classList.remove('on'));
  document.querySelectorAll('.kafa-page-tab').forEach(b=>b.classList.remove('on'));
  document.getElementById('kafapg-'+name).classList.add('on');
  btn.classList.add('on');
  if(name==='cross') renderRadar(curKafaStudent);
  if(name==='class') renderClassKafa();
}

// ── تهيئة الصفحة ──
function initKafa(){
  kafaData = loadKafaData();
  const sel = document.getElementById('kafaStudentSelect');
  sel.innerHTML = ST.map((s,i)=>`<option value="${i}">${s[0]} ${s[1]}</option>`).join('');
  curKafaStudent = 0;
  renderKafaStudent();
}

function renderKafaStudent(){
  curKafaStudent = Number(document.getElementById('kafaStudentSelect').value);
  renderValuesSection(curKafaStudent);
  renderCrossSection(curKafaStudent);
  renderFinalSection(curKafaStudent);
  renderRadar(curKafaStudent);
}

// ── واجهة القيم والمواقف ──
function renderValuesSection(idx){
  const d = getStudentKafa(idx);
  const body = document.getElementById('valuesBody');
  if(!body) return;
  body.innerHTML = VALUES_DEF.map(v=>{
    const val = d.values[v.id] || 0;
    const starsHtml = [1,2,3,4,5].map(s=>
      `<span class="kafa-star ${s<=val?'on':''}" 
        onclick="setKafaStar(${idx},'values','${v.id}',${s})" 
        style="cursor:pointer;color:${v.color}">★</span>`
    ).join('');
    const pct = val*20;
    return `<div class="kafa-row-item">
      <div style="font-size:1.4rem;flex-shrink:0">${v.icon}</div>
      <div style="flex:1;min-width:0">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
          <div class="kafa-row-label">${v.label}</div>
          <div class="kafa-row-stars">${starsHtml}</div>
        </div>
        <div style="font-size:.72rem;color:var(--mut);margin-bottom:6px;">${v.desc}</div>
        <div style="display:flex;align-items:center;gap:8px;">
          <div class="kafa-bar-wrap">
            <div class="kafa-bar" style="width:${pct}%;background:${v.color};"></div>
          </div>
          <div class="kafa-row-pct" style="color:${v.color}">${pct}%</div>
        </div>
        <div style="font-size:.65rem;color:var(--mut);margin-top:3px;">📌 ${v.ref}</div>
      </div>
    </div>`;
  }).join('');
}

function setKafaStar(idx, section, id, val){
  setStudentKafa(idx, section, id, val);
  if(section==='values') renderValuesSection(idx);
  if(section==='cross'){ renderCrossSection(idx); renderRadar(idx); }
}

// ── واجهة الكفاءات العرضية ──
function renderCrossSection(idx){
  const d = getStudentKafa(idx);
  const body = document.getElementById('crossBody');
  if(!body) return;
  body.innerHTML = CROSS_DEF.map(c=>{
    const val = d.cross[c.id] || 0;
    const starsHtml = [1,2,3,4,5].map(s=>
      `<span class="kafa-star ${s<=val?'on':''}" 
        onclick="setKafaStar(${idx},'cross','${c.id}',${s})" 
        style="cursor:pointer;color:${c.color}">★</span>`
    ).join('');
    const pct = val*20;
    return `<div class="kafa-row-item">
      <div style="font-size:1.4rem;flex-shrink:0">${c.icon}</div>
      <div style="flex:1;min-width:0">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
          <div class="kafa-row-label" style="font-size:.82rem">${c.label}</div>
          <div class="kafa-row-stars">${starsHtml}</div>
        </div>
        <div style="font-size:.7rem;color:var(--mut);margin-bottom:6px;">${c.desc}</div>
        <div style="display:flex;align-items:center;gap:8px;">
          <div class="kafa-bar-wrap">
            <div class="kafa-bar" style="width:${pct}%;background:${c.color};"></div>
          </div>
          <div class="kafa-row-pct" style="color:${c.color}">${pct}%</div>
        </div>
      </div>
    </div>`;
  }).join('');
}

// ── مخطط الرادار ──
function renderRadar(idx){
  const d = getStudentKafa(idx);
  const vals = CROSS_DEF.map(c=> (d.cross[c.id]||0)*20 );
  const labels = CROSS_DEF.map(c=> c.label.replace('الكفاءة ','') );
  const ctx = document.getElementById('radarChart');
  if(!ctx) return;
  if(radarChartInst){ radarChartInst.destroy(); radarChartInst=null; }
  // رسم الرادار يدوياً بـ Canvas (بدون Chart.js خارجي)
  drawRadarCanvas(ctx, labels, vals, CROSS_DEF.map(c=>c.color));
}

function drawRadarCanvas(canvas, labels, values, colors){
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const cx = W/2, cy = H/2;
  const R = Math.min(W,H)/2 - 40;
  const n = labels.length;
  ctx.clearRect(0,0,W,H);
  // شبكة الخلفية
  for(let ring=1; ring<=5; ring++){
    const r = R*ring/5;
    ctx.beginPath();
    for(let i=0;i<n;i++){
      const angle = (i/n)*Math.PI*2 - Math.PI/2;
      const x = cx + r*Math.cos(angle);
      const y = cy + r*Math.sin(angle);
      i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.02)';
    ctx.fill();
  }
  // خطوط المحاور
  for(let i=0;i<n;i++){
    const angle = (i/n)*Math.PI*2 - Math.PI/2;
    ctx.beginPath();
    ctx.moveTo(cx,cy);
    ctx.lineTo(cx+R*Math.cos(angle), cy+R*Math.sin(angle));
    ctx.strokeStyle='rgba(255,255,255,0.15)';
    ctx.lineWidth=1;
    ctx.stroke();
  }
  // البيانات
  ctx.beginPath();
  for(let i=0;i<n;i++){
    const angle=(i/n)*Math.PI*2-Math.PI/2;
    const r=R*(values[i]/100);
    const x=cx+r*Math.cos(angle), y=cy+r*Math.sin(angle);
    i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
  }
  ctx.closePath();
  ctx.fillStyle='rgba(246,201,14,0.18)';
  ctx.fill();
  ctx.strokeStyle='#f6c90e';
  ctx.lineWidth=2.5;
  ctx.stroke();
  // نقاط البيانات
  for(let i=0;i<n;i++){
    const angle=(i/n)*Math.PI*2-Math.PI/2;
    const r=R*(values[i]/100);
    const x=cx+r*Math.cos(angle), y=cy+r*Math.sin(angle);
    ctx.beginPath();
    ctx.arc(x,y,5,0,Math.PI*2);
    ctx.fillStyle=colors[i]||'#f6c90e';
    ctx.fill();
  }
  // التسميات
  ctx.font='bold 11px Cairo,Tahoma,sans-serif';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  for(let i=0;i<n;i++){
    const angle=(i/n)*Math.PI*2-Math.PI/2;
    const r=R+26;
    const x=cx+r*Math.cos(angle), y=cy+r*Math.sin(angle);
    ctx.fillStyle=colors[i]||'#ecf2ff';
    const short=labels[i].length>8?labels[i].slice(0,8)+'..':labels[i];
    ctx.fillText(short,x,y);
    // نسبة
    ctx.font='10px Cairo,Tahoma,sans-serif';
    ctx.fillStyle='rgba(255,255,255,0.5)';
    ctx.fillText(values[i]+'%',x,y+14);
    ctx.font='bold 11px Cairo,Tahoma,sans-serif';
  }
}

// ── واجهة الكفاءات الختامية ──
function renderFinalSection(idx){
  const d = getStudentKafa(idx);
  const curLevel = CLASSES[curClass].level;
  const filtered = FINAL_DEF.filter(f=>f.level===curLevel);
  const body = document.getElementById('finalBody');
  if(!body) return;
  // تجميع حسب المادة
  const byMat = {};
  filtered.forEach(f=>{
    if(!byMat[f.matieres]) byMat[f.matieres]={};
    byMat[f.matieres][f.id]=f;
  });
  body.innerHTML = Object.keys(byMat).map(mat=>`
    <div style="margin-bottom:18px;">
      <div style="font-size:.85rem;font-weight:700;color:var(--gold);margin-bottom:10px;
        padding-bottom:6px;border-bottom:1px solid var(--bdr);">
        ${mat==='تاريخ'?'📖':'🌍'} ${mat}
      </div>
      <table class="kafa-grid-table">
        <thead><tr>
          <th>الكفاءة الختامية</th>
          <th style="text-align:center">مستوى التحكم</th>
          <th style="text-align:center">ملاحظة</th>
        </tr></thead>
        <tbody>
          ${Object.values(byMat[mat]).map(f=>{
            const curVal = d.final[f.id] || 0;
            const lvlBtns = [3,2,1].map(lv=>`
              <button class="kafa-lvl-btn ${curVal===lv?'sel-'+lv:''}"
                style="border-color:${lv===3?'var(--grn)':lv===2?'#f97316':'var(--red)'};
                       color:${lv===3?'var(--grn)':lv===2?'#f97316':'var(--red)'}"
                onclick="setFinalKafa(${idx},'${f.id}',${lv})">
                ${KAFA_LEVELS[lv].label}
              </button>`).join('');
            const noteKey=`kafa_note_${curClass}_${idx}_${f.id}`;
            const noteVal=localStorage.getItem(noteKey)||'';
            return `<tr>
              <td>
                <div style="font-weight:700;font-size:.82rem;color:var(--txt)">${f.icon} ${f.label}</div>
                <div style="font-size:.7rem;color:var(--mut);margin-top:3px;">${f.desc}</div>
              </td>
              <td style="text-align:center;white-space:nowrap">${lvlBtns}</td>
              <td>
                <input type="text" placeholder="ملاحظة..." value="${noteVal}"
                  onchange="localStorage.setItem('kafa_note_${curClass}_${idx}_${f.id}',this.value)"
                  style="width:100%;padding:5px 8px;border-radius:8px;border:1px solid var(--bdr);
                  background:rgba(255,255,255,.06);color:var(--txt);font-family:'Cairo',sans-serif;
                  font-size:.72rem;outline:none;direction:rtl;">
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `).join('');
}

function setFinalKafa(idx, id, val){
  setStudentKafa(idx, 'final', id, val);
  renderFinalSection(idx);
}

// ── ملمح القسم ──
function renderClassKafa(){
  const body = document.getElementById('classKafaBody');
  if(!body) return;
  const allStudents = ST.map((_,i)=>i);
  // حساب متوسط كل مؤشر
  const calcAvg=(section, defArr)=>{
    return defArr.map(def=>{
      const vals = allStudents.map(i=>{
        const d=getStudentKafa(i);
        return d[section][def.id]||0;
      });
      const avg=vals.reduce((s,v)=>s+v,0)/vals.length;
      return {...def, avg:Math.round(avg*10)/10, pct:Math.round(avg*20)};
    });
  };
  const vAvg=calcAvg('values',VALUES_DEF);
  const cAvg=calcAvg('cross',CROSS_DEF);
  const curLevel=CLASSES[curClass].level;
  const fAvg=calcAvg('final',FINAL_DEF.filter(f=>f.level===curLevel));

  const renderSection=(title,items,maxVal=5)=>`
    <div style="margin-bottom:20px;">
      <div style="font-size:.88rem;font-weight:700;color:var(--gold);margin-bottom:10px;
        padding-bottom:6px;border-bottom:1px solid var(--bdr);">${title}</div>
      ${items.map(item=>{
        const pct=Math.round((item.avg/maxVal)*100);
        const col=pct>=70?'var(--grn)':pct>=40?'#f97316':'var(--red)';
        return `<div style="display:flex;align-items:center;gap:10px;margin-bottom:7px;">
          <div style="font-size:1rem;flex-shrink:0">${item.icon}</div>
          <div style="min-width:160px;font-size:.8rem;font-weight:700;color:var(--txt)">${item.label}</div>
          <div class="kafa-bar-wrap">
            <div class="kafa-bar" style="width:${pct}%;background:${item.color||col};"></div>
          </div>
          <div style="font-size:.8rem;font-weight:900;min-width:40px;color:${item.color||col}">${item.avg}/5</div>
        </div>`;
      }).join('')}
    </div>`;

  body.innerHTML =
    renderSection('🏛️ القيم والمواقف — متوسط القسم', vAvg) +
    renderSection('🔗 الكفاءات العرضية — متوسط القسم', cAvg) +
    (fAvg.length ? renderSection('📋 الكفاءات الختامية — نسبة التحكم', fAvg.map(f=>({...f,avg:f.avg,icon:f.icon}))) : '');
}

