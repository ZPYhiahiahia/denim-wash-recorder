/**
 * 牛仔洗水记录 App
 * 纯前端，数据存在 localStorage，可离线使用
 */

const STORAGE_KEY = 'denim_styles_v1';

let styles = [];
let editingId = null;
let currentPhoto = null;
let currentSteps = [];

// ============ 数据层 ============

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  styles = raw ? JSON.parse(raw) : [];
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(styles));
}

function getTodayStr() {
  return new Date().toISOString().slice(0, 10);
}

// ============ 导航 ============

function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

// ============ 列表页 ============

function renderList() {
  loadData();
  const today = getTodayStr();
  const todayCount = styles.filter(s => s.createdAt?.startsWith(today)).length;

  document.getElementById('stat-today').textContent = todayCount;
  document.getElementById('stat-total').textContent = styles.length;

  const listEl = document.getElementById('style-list');
  if (styles.length === 0) {
    listEl.innerHTML = '<div class="hint" style="text-align:center;padding-top:40px;">点击右下角 + 添加第一款记录</div>';
    return;
  }

  // 按时间倒序
  const sorted = [...styles].sort((a, b) => (b.updatedAt || '') > (a.updatedAt || '') ? 1 : -1);

  listEl.innerHTML = sorted.map(s => `
    <div class="item" data-id="${s.id}">
      ${s.photo ? `<img class="item-photo" src="${s.photo}">` : `<div class="item-photo placeholder">👖</div>`}
      <div class="item-info">
        <div class="item-title">${escapeHtml(s.styleId)}</div>
        <div class="item-meta">${s.category || '打版'} · ${s.steps?.length || 0} 步 · ${s.composition || '成分未知'}</div>
      </div>
      <div class="item-arrow">›</div>
    </div>
  `).join('');

  listEl.querySelectorAll('.item').forEach(item => {
    item.addEventListener('click', () => openEdit(item.dataset.id));
  });
}

// ============ 表单页 ============

function resetForm() {
  editingId = null;
  currentPhoto = null;
  currentSteps = [];
  document.getElementById('form-title').textContent = '新款式';
  document.getElementById('f-style-id').value = '';
  document.getElementById('f-composition').value = '';
  document.querySelectorAll('#f-category button').forEach(b => b.classList.remove('active'));
  document.querySelector('#f-category button[data-value="打版"]').classList.add('active');
  document.getElementById('photo-preview').hidden = true;
  document.querySelector('.btn-photo').style.display = 'block';
  document.getElementById('delete-section').hidden = true;
  renderSteps();
}

function openEdit(id) {
  const s = styles.find(x => x.id === id);
  if (!s) return;
  editingId = id;
  currentPhoto = s.photo || null;
  currentSteps = s.steps ? JSON.parse(JSON.stringify(s.steps)) : [];

  document.getElementById('form-title').textContent = s.styleId;
  document.getElementById('f-style-id').value = s.styleId || '';
  document.getElementById('f-composition').value = s.composition || '';

  document.querySelectorAll('#f-category button').forEach(b => b.classList.remove('active'));
  const catBtn = document.querySelector(`#f-category button[data-value="${s.category || '打版'}"]`);
  if (catBtn) catBtn.classList.add('active');

  if (currentPhoto) {
    document.getElementById('photo-preview').src = currentPhoto;
    document.getElementById('photo-preview').hidden = false;
    document.querySelector('.btn-photo').style.display = 'none';
  } else {
    document.getElementById('photo-preview').hidden = true;
    document.querySelector('.btn-photo').style.display = 'block';
  }

  document.getElementById('delete-section').hidden = false;

  renderSteps();
  showPage('page-form');
}

// 品类切换
document.querySelectorAll('#f-category button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#f-category button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

// 拍照
document.getElementById('f-photo').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    currentPhoto = ev.target.result;
    document.getElementById('photo-preview').src = currentPhoto;
    document.getElementById('photo-preview').hidden = false;
    document.querySelector('.btn-photo').style.display = 'none';
  };
  reader.readAsDataURL(file);
});

// ============ 工艺步骤 ============

const STEP_OPTIONS = ['退浆','酵磨','炒盐','喷马骝','过软','烘干','磨烂','猫须','手擦','压皱','套色','漂洗'];

function addStep(data = {}) {
  currentSteps.push({
    name: data.name || '',
    temp: data.temp || '',
    time: data.time || '',
    level: data.level || '',
    material: data.material || '',
    note: data.note || ''
  });
  renderSteps();
}

function removeStep(idx) {
  currentSteps.splice(idx, 1);
  renderSteps();
}

function renderSteps() {
  const el = document.getElementById('steps-list');
  if (currentSteps.length === 0) {
    el.innerHTML = '<div class="hint" style="text-align:center;color:var(--text2);padding:20px;">点击右上角「+ 添加」录入工艺步骤</div>';
    return;
  }

  el.innerHTML = currentSteps.map((step, i) => `
    <div class="step-card" data-idx="${i}">
      <div class="step-header-row">
        <div class="step-num">${i+1}</div>
        <select class="step-name" onchange="updateStep(${i},'name',this.value)" style="flex:1;padding:8px;border-radius:6px;border:1px solid var(--border);font-size:15px;">
          <option value="">选择步骤...</option>
          ${STEP_OPTIONS.map(o => `<option value="${o}" ${step.name===o?'selected':''}>${o}</option>`).join('')}
          <option value="其他" ${!STEP_OPTIONS.includes(step.name)&&step.name?'selected':''}>其他</option>
        </select>
        ${!STEP_OPTIONS.includes(step.name) && step.name ? `<input type="text" value="${escapeHtml(step.name)}" onchange="updateStep(${i},'name',this.value)" style="flex:1;padding:8px;border-radius:6px;border:1px solid var(--border);font-size:15px;">` : ''}
        <button class="btn-delete-step" onclick="removeStep(${i})">🗑</button>
      </div>
      <div class="step-fields">
        <input type="text" placeholder="温度" value="${escapeHtml(step.temp)}" onchange="updateStep(${i},'temp',this.value)">
        <input type="text" placeholder="时间(分)" value="${escapeHtml(step.time)}" onchange="updateStep(${i},'time',this.value)">
        <select onchange="updateStep(${i},'level',this.value)">
          <option value="">水位</option>
          <option value="低" ${step.level==='低'?'selected':''}>低</option>
          <option value="中" ${step.level==='中'?'selected':''}>中</option>
          <option value="高" ${step.level==='高'?'selected':''}>高</option>
        </select>
        <input type="text" placeholder="备注" value="${escapeHtml(step.note)}" onchange="updateStep(${i},'note',this.value)">
        <input type="text" class="full-width" placeholder="加料（如：烧碱800g/2.6kg, 防染膏120g）" value="${escapeHtml(step.material)}" onchange="updateStep(${i},'material',this.value)">
      </div>
    </div>
  `).join('');
}

window.updateStep = function(idx, field, value) {
  currentSteps[idx][field] = value;
};
window.removeStep = removeStep;

document.getElementById('btn-add-step').addEventListener('click', () => addStep());

// ============ 保存 ============

document.getElementById('btn-save').addEventListener('click', () => {
  const styleId = document.getElementById('f-style-id').value.trim();
  if (!styleId) {
    alert('请输入款式编号');
    return;
  }

  const category = document.querySelector('#f-category button.active')?.dataset.value || '打版';
  const composition = document.getElementById('f-composition').value.trim();

  // 过滤空步骤
  const validSteps = currentSteps.filter(s => s.name.trim());

  const now = new Date().toISOString();
  const record = {
    id: editingId || 'st_' + Date.now(),
    styleId,
    category,
    composition,
    photo: currentPhoto,
    steps: validSteps,
    createdAt: editingId ? (styles.find(s => s.id === editingId)?.createdAt || now) : now,
    updatedAt: now,
  };

  if (editingId) {
    const idx = styles.findIndex(s => s.id === editingId);
    styles[idx] = record;
  } else {
    styles.push(record);
  }

  saveData();
  showPage('page-list');
  renderList();
});

// ============ 导出 ============

function renderExportList() {
  loadData();
  const el = document.getElementById('export-list');
  if (styles.length === 0) {
    el.innerHTML = '<div class="hint" style="text-align:center;">没有可导出的数据</div>';
    return;
  }

  el.innerHTML = styles.map(s => `
    <div class="item item-check">
      <input type="checkbox" class="export-check" data-id="${s.id}" checked>
      ${s.photo ? `<img class="item-photo" src="${s.photo}">` : `<div class="item-photo placeholder">👖</div>`}
      <div class="item-info">
        <div class="item-title">${escapeHtml(s.styleId)}</div>
        <div class="item-meta">${s.category} · ${s.steps?.length || 0} 步</div>
      </div>
    </div>
  `).join('');
}

function doExport() {
  const checked = document.querySelectorAll('.export-check:checked');
  if (checked.length === 0) {
    alert('请至少选择一款');
    return;
  }

  const ids = Array.from(checked).map(c => c.dataset.id);
  const selected = styles.filter(s => ids.includes(s.id));

  // 转换为项目标准格式
  const output = selected.map(s => ({
    style_id: s.styleId,
    source: 'mobile-app',
    category: s.category,
    created_at: s.createdAt,
    process_flow: s.steps.map(st => ({
      工艺步骤: st.name,
      温度: st.temp,
      时间: st.time,
      水位: st.level,
      加料: st.material,
      备注: st.note,
      款式图片: s.photo ? '款式图片.png' : ''
    })),
    meta: {
      成分: s.composition,
      记录方式: 'mobile-app'
    },
    inputs: {
      fab_cotton: null, fab_tencel: null, fab_poly: null,
      fab_hemp: null, fab_spandex: null, fab_other: null,
      stretch: null, thickness: null,
      color_pre: null, color_post: null,
      handfeel: s.steps.some(st => ['过软','加软','柔软'].some(k => st.name.includes(k))) ? 1 : 0
    }
  }));

  const blob = new Blob([JSON.stringify(output, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `denim_export_${getTodayStr()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

document.getElementById('btn-export').addEventListener('click', () => {
  renderExportList();
  showPage('page-export');
});

document.getElementById('btn-back-export').addEventListener('click', () => showPage('page-list'));
document.getElementById('btn-do-export').addEventListener('click', doExport);

// ============ 工具函数 ============

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ============ 删除款式 ============

document.getElementById('btn-delete-style').addEventListener('click', () => {
  if (!editingId) return;
  const s = styles.find(x => x.id === editingId);
  if (!s) return;
  if (!confirm(`确定要删除「${s.styleId}」吗？此操作不可恢复。`)) return;

  styles = styles.filter(x => x.id !== editingId);
  saveData();
  showPage('page-list');
  renderList();
});

// ============ 事件绑定 ============

document.getElementById('btn-add').addEventListener('click', () => {
  resetForm();
  showPage('page-form');
});

document.getElementById('btn-back').addEventListener('click', () => showPage('page-list'));

// ============ 初始化 ============

loadData();
renderList();
