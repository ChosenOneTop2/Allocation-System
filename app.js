'use strict';

const BASE = 'https://educationalresourceallocationsystem-1.onrender.com';

const FAKE = {
  schools: [
    { id:'f1', name:'Unity Secondary School', state:{name:'Rivers'}, lga:'Port Harcourt', schoolCategory:'Secondary', developmentPhase:'Under Construction', enrollmentProfile:{approvedCapacity:800}, demographicProfile:{femaleStudents:340} },
    { id:'f2', name:'Grace Girls College', state:{name:'Kano'}, lga:'Kano Municipal', schoolCategory:'Secondary', developmentPhase:'Operational', enrollmentProfile:{approvedCapacity:600}, demographicProfile:{femaleStudents:480} },
    { id:'f3', name:'Federal Science Academy', state:{name:'Lagos'}, lga:'Ikeja', schoolCategory:'Secondary', developmentPhase:'Operational', enrollmentProfile:{approvedCapacity:1200}, demographicProfile:{femaleStudents:510} },
    { id:'f4', name:'Kaduna Girls Sec. School', state:{name:'Kaduna'}, lga:'Kaduna North', schoolCategory:'Secondary', developmentPhase:'Proposed', enrollmentProfile:{approvedCapacity:400}, demographicProfile:{femaleStudents:400} },
    { id:'f5', name:'Future Polytechnic', state:{name:'Enugu'}, lga:'Enugu North', schoolCategory:'Polytechnic', developmentPhase:'Under Construction', enrollmentProfile:{approvedCapacity:2000}, demographicProfile:{femaleStudents:620} },
  ],
  resources: [
    { id:'r1', name:'Female Hostel Block', category:'Infrastructure', unitCost:25000000, defaultQuantity:1, requiresOperationalSchool:false, requiresElectricity:true, genderSpecific:true },
    { id:'r2', name:'Science Lab Equipment', category:'Equipment', unitCost:8000000, defaultQuantity:1, requiresOperationalSchool:true, requiresElectricity:true, genderSpecific:false },
    { id:'r3', name:'ICT Lab Setup', category:'ICT', unitCost:12000000, defaultQuantity:1, requiresOperationalSchool:true, requiresElectricity:true, genderSpecific:false },
    { id:'r4', name:'Teaching Staff Grant', category:'Personnel', unitCost:3500000, defaultQuantity:5, requiresOperationalSchool:true, requiresElectricity:false, genderSpecific:false },
    { id:'r5', name:'Special Education Fund', category:'Funding', unitCost:5000000, defaultQuantity:1, requiresOperationalSchool:false, requiresElectricity:false, genderSpecific:false },
    { id:'r6', name:'Library Books & Furniture', category:'Library', unitCost:2000000, defaultQuantity:1, requiresOperationalSchool:true, requiresElectricity:false, genderSpecific:false },
  ],
  cycles: [
    { id:'c1', name:'2024 Q2 Allocation', status:'Active', totalBudget:1200000000, startDate:'2024-04-01', endDate:'2024-06-30', disbursedPct:62 },
    { id:'c2', name:'2024 Q1 Allocation', status:'Completed', totalBudget:980000000, startDate:'2024-01-01', endDate:'2024-03-31', disbursedPct:100 },
    { id:'c3', name:'2023 Q4 Allocation', status:'Completed', totalBudget:1050000000, startDate:'2023-10-01', endDate:'2023-12-31', disbursedPct:100 },
  ],
};

const http = {
  async request(method, path, body) {
    const opts = { method, headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' } };
    if (body !== undefined) opts.body = JSON.stringify(body);
    const res = await fetch(BASE + path, opts);
    if (!res.ok) {
      let msg = `${method} ${path} → ${res.status}`;
      try { const e = await res.json(); msg = e.detail || e.title || e.message || msg; } catch {}
      throw new Error(msg);
    }
    const text = await res.text();
    try { return text ? JSON.parse(text) : null; } catch { return text || null; }
  },
  get:    (p)    => http.request('GET',    p),
  post:   (p, b) => http.request('POST',   p, b),
  put:    (p, b) => http.request('PUT',    p, b),
  delete: (p)    => http.request('DELETE', p),
};

let schoolsList = [], resourcesList = [], cyclesList = [];
let statesList = [], schoolCats = [], devPhases = [];
let editingSchoolId = null, donutChart = null, barChart = null;
let realDataLoaded = false;

function showPage(page, el) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + page)?.classList.add('active');
  if (el) el.classList.add('active');
  if (page === 'dashboard') initDashboard();
  if (page === 'schools')   initSchoolsPage();
  if (page === 'resources') initResourcesPage();
  if (page === 'cycles')    initCyclesPage();
  if (page === 'policy')    initPolicyPage();
}

function tableSkeletons(id, rows=5, cols=8) {
  const t = document.getElementById(id); if (!t) return;
  t.innerHTML = Array(rows).fill(0).map(() =>
    `<tr>${Array(cols).fill(`<td><span class="skel skel-text"></span></td>`).join('')}</tr>`).join('');
}
function gridSkeletons(id, count=6) {
  const g = document.getElementById(id); if (!g) return;
  g.innerHTML = Array(count).fill(`
    <div class="resource-card" style="pointer-events:none">
      <div class="resource-card-icon" style="background:#f0faf3"><span class="skel skel-icon"></span></div>
      <div class="skel skel-title"></div><div class="skel skel-sub"></div>
    </div>`).join('');
}

async function loadLookups() {
  try {
    const [cats, phases, states] = await Promise.all([
      http.get('/api/Lookups/school-categories').catch(() => []),
      http.get('/api/Lookups/development-phases').catch(() => []),
      http.get('/api/School/states').catch(() => []),
    ]);
    schoolCats = Array.isArray(cats)   ? cats   : [];
    devPhases  = Array.isArray(phases) ? phases : [];
    statesList = Array.isArray(states) ? states : [];
    populateDropdowns();
  } catch(e) { console.warn('Lookups:', e.message); }
}

function lbl(i) { return i?.name || i?.label || String(i); }

function populateDropdowns() {
  const fill = (id, items, blank) => {
    const el = document.getElementById(id); if (!el || !items.length) return;
    const cur = el.value;
    el.innerHTML = (blank ? `<option value="">${blank}</option>` : '') +
      items.map(i => `<option value="${escAttr(lbl(i))}">${escHtml(lbl(i))}</option>`).join('');
    if (cur) el.value = cur;
  };
  fill('s-state', statesList, null);
  fill('s-type',  schoolCats, null);
  fill('s-phase', devPhases,  null);
  fill('state-filter', statesList, 'All States');
  fill('phase-filter', devPhases,  'All Phases');
  const cr = document.getElementById('c-resource');
  if (cr && resourcesList.length)
    cr.innerHTML = '<option value="">— Resource Type —</option>' +
      resourcesList.map(r => `<option value="${escAttr(r.id)}">${escHtml(r.name)}</option>`).join('');
}

async function initDashboard() {
  initDonutChart(); initBarChart();
  const kpi = (n, v) => {
    const el = document.querySelector(`.kpi-card:nth-child(${n}) .kpi-value`);
    if (el) el.textContent = v;
  };
  kpi(1, schoolsList.length.toLocaleString());
  kpi(2, schoolsList.filter(s => /construction/i.test(s.developmentPhase||'')).length.toLocaleString());
  const fem = schoolsList.reduce((a, s) => a + (s.demographicProfile?.femaleStudents||0), 0);
  if (fem) kpi(3, fem.toLocaleString());
  const active = cyclesList.find(c => /active/i.test(c.status||''));
  if (active?.totalBudget) kpi(4, '₦' + Number(active.totalBudget).toLocaleString());
  updateBarChart();
}

function updateBarChart() {
  if (!barChart || !schoolsList.length) return;
  const c = {Proposed:0,'Under Construction':0,Operational:0,'Over Capacity':0};
  schoolsList.forEach(s => {
    const p = s.developmentPhase || '';
    if (/proposed/i.test(p)) c.Proposed++;
    else if (/construction/i.test(p)) c['Under Construction']++;
    else if (/operational/i.test(p)) c.Operational++;
    else if (/capacity/i.test(p)) c['Over Capacity']++;
  });
  barChart.data.datasets[0].data = Object.values(c);
  barChart.update();
}

function initSchoolsPage() {
  renderSchools();
}

function phaseBadge(p) {
  const s = String(p||'').toLowerCase();
  let c = 'bdg-light';
  if (s.includes('construction')) c = 'bdg-mid';
  else if (s.includes('operational')) c = 'bdg-dark';
  else if (s.includes('capacity') || s.includes('closed')) c = 'bdg-soft';
  return `<span class="badge ${c}">${escHtml(p||'—')}</span>`;
}

function renderSchools(list) {
  const t = document.getElementById('schools-tbody'); if (!t) return;
  const d = list !== undefined ? list : schoolsList;
  if (!d.length) { t.innerHTML=`<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--text-light)">No schools found.</td></tr>`; return; }
  t.innerHTML = d.map(s => {
    const state = s.state?.name || s.stateName || '—';
    const cat   = s.schoolCategory || s.category || '—';
    const phase = s.developmentPhase || '—';
    const cap   = s.enrollmentProfile?.approvedCapacity ?? s.capacity ?? '—';
    const fem   = s.demographicProfile?.femaleStudents ?? s.female ?? '—';
    const sid = escAttr(s.id||''), sn = escAttr(s.name||'');
    return `<tr>
      <td class="school-name">${escHtml(s.name)}</td>
      <td>${escHtml(state)}</td>
      <td>${escHtml(s.lga||'—')}</td>
      <td>${escHtml(cat)}</td>
      <td>${phaseBadge(phase)}</td>
      <td>${typeof cap==='number'?cap.toLocaleString():cap}</td>
      <td>${typeof fem==='number'?fem.toLocaleString():fem}</td>
      <td>
        <button class="tbl-btn view"   onclick="viewSchool('${sid}')">View</button>
        <button class="tbl-btn edit"   onclick="openEditSchool('${sid}')">Edit</button>
        <button class="tbl-btn delete" onclick="deleteSchool('${sid}','${sn}')">✕</button>
      </td></tr>`;
  }).join('');
}

function filterSchools() {
  const q = (document.getElementById('school-search')?.value||'').toLowerCase();
  const st = (document.getElementById('state-filter')?.value||'').toLowerCase();
  const ph = (document.getElementById('phase-filter')?.value||'').toLowerCase();
  renderSchools(schoolsList.filter(s =>
    (!q  || s.name.toLowerCase().includes(q) || (s.lga||'').toLowerCase().includes(q)) &&
    (!st || (s.state?.name||s.stateName||'').toLowerCase()===st) &&
    (!ph || (s.developmentPhase||'').toLowerCase()===ph)
  ));
}

async function viewSchool(id) {
  if (!id) return;
  try {
    const s = await http.get(`/api/School/Get_By_Id/${id}`);
    const inf = s.infrastructureProfile||{}, dem = s.demographicProfile||{}, enr = s.enrollmentProfile||{};
    showDetailModal({ title: s.name, rows: [
      ['State',          s.state?.name||s.stateName||'—'],
      ['Category',       s.schoolCategory||s.category||'—'],
      ['Phase',          s.developmentPhase||'—'],
      ['Location',       s.isRural?'Rural':'Urban'],
      ['Electricity',    s.hasElectricity?'Yes':'No'],
      ['Internet',       s.hasInternet?'Yes':'No'],
      ['Total Students', dem.totalStudents??'—'],
      ['Female Students',dem.femaleStudents??'—'],
      ['Disabilities',   dem.studentsWithDisabilities??'—'],
      ['Enrolled',       enr.currentEnrollment??'—'],
      ['Capacity',       enr.approvedCapacity??'—'],
      ['Teachers',       enr.teachingStaffCount??'—'],
      ['Classrooms',     inf.totalClassrooms??'—'],
      ['Science Lab',    inf.hasScienceLab?'Yes':'No'],
      ['ICT Lab',        inf.hasICTLab?'Yes':'No'],
      ['Library',        inf.hasLibrary?'Yes':'No'],
    ]});
  } catch(e) {
    const s = schoolsList.find(x => x.id === id);
    if (!s) return notify('Could not load school details.');
    showDetailModal({ title: s.name, rows: [
      ['State', s.state?.name||s.stateName||'—'],
      ['Category', s.schoolCategory||'—'],
      ['Phase', s.developmentPhase||'—'],
      ['Capacity', s.enrollmentProfile?.approvedCapacity??'—'],
      ['Female Students', s.demographicProfile?.femaleStudents??'—'],
    ]});
  }
}

function openAddSchool() {
  editingSchoolId = null;
  document.querySelector('#modal-school .modal-title').textContent = 'Add New School';
  document.querySelector('#modal-school [onclick="addSchool()"]').textContent = 'Save School';
  ['s-name','s-lga'].forEach(id => { const e=document.getElementById(id); if(e) e.value=''; });
  openModal('modal-school');
}

function openEditSchool(id) {
  const s = schoolsList.find(x => x.id === id);
  if (!s) return notify('School not found.');
  editingSchoolId = id;
  document.querySelector('#modal-school .modal-title').textContent = 'Edit School';
  document.querySelector('#modal-school [onclick="addSchool()"]').textContent = 'Update School';
  const set = (eid, v) => { const e=document.getElementById(eid); if(e) e.value=v??''; };
  set('s-name',  s.name);
  set('s-lga',   s.lga);
  set('s-state', s.state?.name||s.stateName);
  set('s-type',  s.schoolCategory||s.category);
  set('s-phase', s.developmentPhase);
  set('s-rural', s.isRural?'true':'false');
  openModal('modal-school');
}

async function addSchool() {
  const name    = document.getElementById('s-name')?.value.trim();
  const state   = document.getElementById('s-state')?.value;
  const cat     = document.getElementById('s-type')?.value;
  const phase   = document.getElementById('s-phase')?.value;
  const isRural = document.getElementById('s-rural')?.value === 'true';
  const hasElec = document.getElementById('s-elec')?.checked ?? true;
  const hasInet = document.getElementById('s-inet')?.checked ?? false;

  if (!name)  return notify('School name is required.');
  if (!state) return notify('Please select a state.');

  const payload = { name, stateName: state, schoolCategory: cat, developmentPhase: phase,
    isRural, hasElectricity: hasElec, hasInternet: hasInet, establishedDate: new Date().toISOString() };

  const btn = document.querySelector('#modal-school [onclick="addSchool()"]');
  setLoading(btn, true);
  try {
    if (editingSchoolId) {
      await http.put(`/api/School/Update_School?id=${editingSchoolId}`, payload);
      const idx = schoolsList.findIndex(x => x.id === editingSchoolId);
      if (idx > -1) schoolsList[idx] = { ...schoolsList[idx], name, stateName:state,
        schoolCategory:cat, developmentPhase:phase, isRural, state:{name:state} };
      notify(`"${name}" updated.`);
    } else {
      const res = await http.post('/api/School/Add_School', payload);
      schoolsList.unshift({ id:res?.id||`tmp-${Date.now()}`, name, stateName:state,
        schoolCategory:cat, developmentPhase:phase, isRural, state:{name:state},
        hasElectricity:hasElec, hasInternet:hasInet });
      notify(`"${name}" added!`);
    }
    closeModal('modal-school'); renderSchools();
  } catch(e) { notify(e.message); }
  finally { setLoading(btn, false, editingSchoolId ? 'Update School' : 'Save School'); }
}

async function deleteSchool(id, name) {
  if (!id) return;
  if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
  try {
    await http.delete(`/api/School/Delete_School/${id}`);
    schoolsList = schoolsList.filter(s => s.id !== id);
    renderSchools(); notify(`"${name}" deleted.`);
  } catch(e) { notify(e.message); }
}

const RICON = { Infrastructure:'🏠', Equipment:'🔬', Personnel:'👨‍🏫', Funding:'🎓', ICT:'💻', Library:'📚' };

function initResourcesPage() {
  renderResources(); populateDropdowns();
}

function renderResources() {
  const g = document.getElementById('resource-grid'); if (!g) return;
  if (!resourcesList.length) { g.innerHTML=`<p style="padding:20px;color:var(--text-light)">No resource types found.</p>`; return; }
  g.innerHTML = resourcesList.map(r => {
    const cat=r.category||r.resourceCategory||'Other', icon=RICON[cat]||'📦';
    const cost=r.unitCost?'₦'+(r.unitCost/1e6).toFixed(1)+'M':'—', qty=r.defaultQuantity??'—';
    const tags=[
      r.requiresOperationalSchool?'<span class="tag">Operational req.</span>':'',
      r.requiresElectricity?'<span class="tag">Electricity req.</span>':'',
      r.genderSpecific?'<span class="tag">Gender-specific</span>':'',
    ].filter(Boolean).join('');
    return `<div class="resource-card">
      <div class="resource-card-icon" style="background:#d8f7e2">${icon}</div>
      <h3>${escHtml(r.name)}</h3><p>${escHtml(cat)}</p>
      <div class="resource-meta">
        <div class="resource-meta-item"><div class="m-label">Default Qty</div><div class="m-val">${qty}</div></div>
        <div class="resource-meta-item"><div class="m-label">Unit Cost</div><div class="m-val">${cost}</div></div>
      </div>
      ${tags?`<div style="margin-bottom:10px;display:flex;gap:5px;flex-wrap:wrap">${tags}</div>`:''}
      <div class="resource-actions">
        <button class="btn-secondary" onclick="viewResource('${escAttr(r.id)}')">View</button>
        <button class="btn-primary" onclick="notify('Edit coming soon')">Edit</button>
      </div></div>`;
  }).join('');
}

async function viewResource(id) {
  try {
    const r = await http.get(`/api/ResourceTypeManager/Get_By_Id/${id}`);
    showDetailModal({ title: r.name, rows: [
      ['Category',    r.category||'—'],
      ['Unit Cost',   r.unitCost?'₦'+Number(r.unitCost).toLocaleString():'—'],
      ['Default Qty', r.defaultQuantity??'—'],
      ['Operational', r.requiresOperationalSchool?'Required':'Not required'],
      ['Electricity', r.requiresElectricity?'Required':'Not required'],
      ['Gender Spec', r.genderSpecific?'Yes':'No'],
    ]});
  } catch(e) {
    const r = resourcesList.find(x => x.id === id);
    if (!r) return notify('Could not load resource details.');
    showDetailModal({ title: r.name, rows: [
      ['Category', r.category||'—'],
      ['Unit Cost', r.unitCost?'₦'+Number(r.unitCost).toLocaleString():'—'],
      ['Default Qty', r.defaultQuantity??'—'],
    ]});
  }
}

function addResource() { closeModal('modal-resource'); notify('Resource type saved!'); }

function initCyclesPage() {
  renderCycles();
}

function cycleStatusClass(s) {
  const x = String(s||'').toLowerCase();
  if (x.includes('active'))  return 'bdg-mid';
  if (x.includes('complet')) return 'bdg-dark';
  return 'bdg-soft';
}

function renderCycles() {
  const list = document.getElementById('cycles-list'); if (!list) return;
  if (!cyclesList.length) { list.innerHTML=`<p style="padding:20px;color:var(--text-light)">No allocation cycles found.</p>`; return; }
  const pal = ['#2e8b57','#1b4d35','#52c97a','#3aaa6a','#74d99a'];
  list.innerHTML = cyclesList.map((c, i) => {
    const col = pal[i%pal.length];
    const pct = Math.min(100, Math.round(c.disbursedPct ?? c.disbursedPercentage ?? (/complet/i.test(c.status||'') ? 100 : 0)));
    const budget = c.totalBudget ? '₦'+Number(c.totalBudget).toLocaleString() : '—';
    const fmt = d => d ? new Date(d).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}) : '—';
    const label = (c.name||'').split(' ').slice(0,2).join('<br>');
    const isPend = /pending/i.test(c.status||'');
    const cid = escAttr(c.id||''), cn = escAttr(c.name||'');
    return `<div class="cycle-item">
      <div class="cycle-badge" style="background:${col}22;color:${col}">${label}</div>
      <div class="cycle-info">
        <div class="cycle-name">${escHtml(c.name)}</div>
        <div class="cycle-dates">📅 ${fmt(c.startDate)} – ${fmt(c.endDate)}</div>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:${col}"></div></div>
        <div class="progress-label">${pct}% disbursed</div>
      </div>
      <div class="cycle-budget">${budget}</div>
      <div class="cycle-status-col">
        <span class="badge ${cycleStatusClass(c.status)}">${escHtml(c.status||'Unknown')}</span>
        <button class="btn-primary" style="font-size:12px;padding:5px 12px"
          onclick="${isPend?`runCycle('${cid}','${cn}')`:`viewCycleDecisions('${cid}','${cn}')`}">
          ${isPend ? '▶ Start' : '📊 View'}
        </button>
      </div></div>`;
  }).join('');
}

async function runCycle(id, name) {
  if (!confirm(`Run allocation for "${name}"?`)) return;
  notify('Running allocation…');
  try { await http.post(`/api/AllocationCycle/${id}/run`); notify(`Done: "${name}"!`); initCyclesPage(); }
  catch(e) { notify(e.message); }
}

async function viewCycleDecisions(id, name) {
  notify('Loading decisions…');
  try {
    const d = await http.get(`/api/AllocationDecision/Get_By_Cycle/${id}`);
    const decisions = Array.isArray(d) ? d : [];
    if (!decisions.length) return notify(`No decisions for "${name}".`);
    showDetailModal({ title:`Decisions: ${name}`, headers:['School','Resource','Amount','Funded'],
      rows: decisions.slice(0,20).map(x => [
        x.school?.name||'—', x.resourceType?.name||'—',
        x.allocatedAmount?'₦'+Number(x.allocatedAmount).toLocaleString():'—',
        x.fullyFunded?'Full':'Partial'
      ])
    });
  } catch(e) { notify(e.message); }
}

async function addCycle() {
  const name=document.getElementById('c-name')?.value.trim();
  const resTypeId=document.getElementById('c-resource')?.value||null;
  const startDate=document.getElementById('c-start')?.value;
  const endDate=document.getElementById('c-end')?.value;
  const budget=parseFloat(document.getElementById('c-budget')?.value)||0;
  const numStates=parseInt(document.getElementById('c-states')?.value)||36;
  if (!name) return notify('Cycle name required.');
  const btn = document.querySelector('#modal-cycle [onclick="addCycle()"]');
  setLoading(btn, true);
  try {
    await http.post('/api/AllocationCycle/Add', {
      name, resourceTypeId:resTypeId, totalBudget:budget, numberOfStates:numStates,
      startDate:startDate?new Date(startDate).toISOString():new Date().toISOString(),
      endDate:endDate?new Date(endDate).toISOString():new Date().toISOString(),
    });
    notify(`Cycle "${name}" created!`); closeModal('modal-cycle'); initCyclesPage();
  } catch(e) { notify(e.message); }
  finally { setLoading(btn, false, 'Create Cycle'); }
}

async function runAllocation() {
  const active = cyclesList.find(c => /active/i.test(c.status||''));
  if (!active) return notify('No active cycle found.');
  if (!confirm(`Run allocation for "${active.name}"?`)) return;
  notify('Running…');
  try { await http.post(`/api/AllocationCycle/${active.id}/run`); notify('Allocation complete! Check Cycles for results.'); }
  catch(e) { notify(e.message); }
}

async function initPolicyPage() {
  try {
    const p = await http.get('/api/PolicyConfig/Get_Policy').catch(() => null);
    if (p) {
      const map = {
        'rural-weight':  p.ruralWeight    ?? p.ruralPriorityWeight,
        'gender-weight': p.genderWeight   ?? p.genderEqualityWeight,
        'infra-weight':  p.infraWeight    ?? p.infrastructureNeedWeight,
        'max-state-pct': p.maxStatePercentage,
      };
      Object.entries(map).forEach(([id, val]) => {
        if (val === undefined) return;
        const el=document.getElementById(id), d=document.getElementById(id+'-val');
        if (el) el.value=Math.round(val);
        if (d)  d.textContent=Math.round(val)+'%';
      });
    }
  } catch(e) { console.warn('Policy:', e.message); }
}

function showDetailModal({ title, rows, headers }) {
  let inner = headers
    ? `<table class="detail-table"><thead><tr>${headers.map(h=>`<th>${escHtml(h)}</th>`).join('')}</tr></thead>
       <tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${escHtml(String(c??'—'))}</td>`).join('')}</tr>`).join('')}</tbody></table>`
    : `<dl class="detail-dl">${rows.map(([k,v])=>`<div class="detail-row"><dt>${escHtml(k)}</dt><dd>${escHtml(String(v??'—'))}</dd></div>`).join('')}</dl>`;
  document.body.insertAdjacentHTML('beforeend', `
    <div class="detail-modal-overlay" onclick="this.remove()">
      <div class="detail-modal" onclick="event.stopPropagation()">
        <div class="detail-modal-header">
          <span>${escHtml(title)}</span>
          <button onclick="this.closest('.detail-modal-overlay').remove()">✕</button>
        </div>
        <div class="detail-modal-body">${inner}</div>
      </div></div>`);
}

function openModal(id)  { document.getElementById(id)?.classList.add('open'); }
function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }
document.addEventListener('click', e => { if (e.target.classList.contains('modal-overlay')) e.target.classList.remove('open'); });

let _nt = null;
function notify(msg) {
  const el = document.getElementById('notif'); if (!el) return;
  el.textContent = msg; el.classList.add('show');
  clearTimeout(_nt); _nt = setTimeout(() => el.classList.remove('show'), 3500);
}

function setLoading(btn, on, reset='') {
  if (!btn) return;
  btn.disabled = on;
  if (on) { btn._p=btn.textContent; btn.textContent='Please wait…'; }
  else    { btn.textContent = reset || btn._p || 'Submit'; }
}

function initDonutChart() {
  const ctx = document.getElementById('donutChart'); if (!ctx||donutChart) return;
  donutChart = new Chart(ctx, {
    type: 'doughnut',
    data: { labels:['Infrastructure','Personnel','Equipment','Funding','Other'],
      datasets:[{ data:[38,28,21,8,5],
        backgroundColor:['#1b4d35','#2e8b57','#52c97a','#b7edc9','#d8f7e2'],
        borderWidth:2, borderColor:'#fff', hoverOffset:5 }] },
    options: { cutout:'63%', plugins:{ legend:{display:false},
      tooltip:{callbacks:{label:c=>` ${c.label}: ${c.parsed}%`}} },
      animation:{animateScale:true, duration:700} }
  });
}

function initBarChart() {
  const ctx = document.getElementById('barChart'); if (!ctx||barChart) return;
  barChart = new Chart(ctx, {
    type: 'bar',
    data: { labels:['Proposed','Under Construction','Operational','Over Capacity'],
      datasets:[{ data:[118,213,157,82],
        backgroundColor:['#b7edc9','#52c97a','#2e8b57','#1b4d35'],
        borderRadius:5, borderSkipped:false }] },
    options: { plugins:{legend:{display:false}},
      scales:{ x:{grid:{display:false},ticks:{font:{size:11},color:'#64748b'}},
               y:{grid:{color:'#f1f5f9'},ticks:{font:{size:11},color:'#64748b'},beginAtZero:true} },
      animation:{duration:700} }
  });
}

function escHtml(s) {
  if (s==null) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function escAttr(s) {
  if (s==null) return '';
  return String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;');
}

document.addEventListener('input', e => {
  if (e.target.type !== 'range') return;
  const d = document.getElementById(e.target.id+'-val');
  if (d) d.textContent = e.target.value + '%';
});

async function fetchRealData() {
  try {
    const [, schoolsR, resourcesR, cyclesR] = await Promise.allSettled([
      loadLookups(),
      http.get('/api/School/Get_All'),
      http.get('/api/ResourceTypeManager/Get_All'),
      http.get('/api/AllocationCycle/Get_All'),
    ]);
    if (schoolsR.status   === 'fulfilled') { const d = schoolsR.value;   schoolsList   = Array.isArray(d) ? d : (d?.data ?? []); }
    if (resourcesR.status === 'fulfilled') { const d = resourcesR.value; resourcesList = Array.isArray(d) ? d : (d?.data ?? []); }
    if (cyclesR.status    === 'fulfilled') { const d = cyclesR.value;    cyclesList    = Array.isArray(d) ? d : (d?.data ?? []); }
    realDataLoaded = true;
    initDashboard();
  } catch(e) { console.warn('Background fetch error:', e.message); }
}

window.addEventListener('DOMContentLoaded', () => {
  schoolsList   = FAKE.schools;
  resourcesList = FAKE.resources;
  cyclesList    = FAKE.cycles;

  initDonutChart();
  initBarChart();
  initDashboard();

  fetchRealData();
});
