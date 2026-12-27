/* ============================================================================
   views-materials.js — Perangkat Ajar Guru (Modul Ajar, RPP, ATP, LKPD, dll.)
   Mendukung upload file (PDF/Word/PPT/Excel/Gambar) via IndexedDB, tautan Drive,
   ringkasan teks, & cetak daftar/detail perangkat ajar A4
   ============================================================================ */

const MATERIAL_CATEGORIES = [
  'Modul Ajar',
  'RPP',
  'ATP / Silabus',
  'CP (Capaian Pembelajaran)',
  'Prota & Promes',
  'LKPD / Bahan Ajar',
  'Kisi-Kisi & Soal',
  'Media / Presentasi',
  'Lainnya'
];

const MATERIAL_IDB_NAME = 'siadmin_materials_files_v1';
const MATERIAL_IDB_STORE = 'files';

window.materialsViewState = {
  tab: 'archive',
  search: '',
  category: 'ALL',
  classFilter: 'ALL',
  subjectFilter: 'ALL',
  statusFilter: 'ALL'
};

// Penyimpanan sementara file di memori (untuk sesi berjalan & Mode Demo)
const memoryMaterialFiles = new Map();
let pendingMaterialUpload = null; // { fileName, fileType, fileSize, blob } | { remove: true } | null

/* ============================================================================
   IndexedDB Helper untuk Menyimpan File PDF / Word / PPT / Gambar Secara Aman
   ============================================================================ */
function openMaterialFilesDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia'));
      return;
    }
    const req = indexedDB.open(MATERIAL_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(MATERIAL_IDB_STORE)) {
        db.createObjectStore(MATERIAL_IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const MAX_CLOUD_MATERIAL_BYTES = 20 * 1024 * 1024; // Hingga 20 MB dengan unggah chunk otomatis agar Kepsek bisa membuka semua file guru!

function materialBlobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    try {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('Gagal membaca file'));
      reader.readAsDataURL(blob);
    } catch (err) {
      reject(err);
    }
  });
}

function materialDataUrlToBlob(dataUrl, fallbackType = 'application/octet-stream') {
  try {
    const parts = String(dataUrl || '').split(',');
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = (mimeMatch && mimeMatch[1]) || fallbackType;
    const binary = atob(parts[1]);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  } catch (err) {
    return null;
  }
}

async function uploadMaterialFileToSchoolCloud(materialId, fileRecord) {
  if (!fileRecord || !fileRecord.blob) return false;
  if (typeof isDemoMode === 'function' && isDemoMode()) return false;
  if (!(typeof isSchoolLicenseAccount === 'function' && isSchoolLicenseAccount(activeAccount))) return false;
  if (!(typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured())) return false;
  if (!window.SiAdminCloud || typeof window.SiAdminCloud.saveSchoolMaterialFile !== 'function') return false;

  const size = Number(fileRecord.fileSize || fileRecord.blob.size || 0);
  if (size > MAX_CLOUD_MATERIAL_BYTES) {
    showToast('File > 20 MB tersimpan lokal. Untuk akses lintas perangkat oleh Kepsek, tambahkan tautan Google Drive.', 'info');
    return false;
  }
  const schoolCode = typeof getSchoolCodeForAccount === 'function' ? getSchoolCodeForAccount(activeAccount) : '';
  if (!schoolCode || schoolCode === 'SEKOLAH-DEMO-2026') return false;
  try {
    if (size > 1024 * 1024) {
      showToast(`Menyinkronkan dokumen "${fileRecord.fileName}" (${formatFileSize(size)}) ke Portal Kepala Sekolah...`, 'info');
    }
    const dataUrl = await materialBlobToDataUrl(fileRecord.blob);
    await window.SiAdminCloud.saveSchoolMaterialFile(schoolCode, materialId, {
      fileName: fileRecord.fileName || 'dokumen',
      fileType: fileRecord.fileType || fileRecord.blob.type || 'application/octet-stream',
      fileSize: size,
      dataUrl
    });
    return true;
  } catch (err) {
    console.warn('Gagal upload lampiran perangkat ajar ke Cloud sekolah:', err);
    return false;
  }
}

async function syncExistingSchoolMaterialFilesToCloud() {
  if (!appState || !Array.isArray(appState.teachingMaterials) || appState.teachingMaterials.length === 0) return;
  if (typeof isDemoMode === 'function' && isDemoMode()) return;
  if (!(typeof isSchoolLicenseAccount === 'function' && isSchoolLicenseAccount(activeAccount))) return;
  const schoolCode = typeof getSchoolCodeForAccount === 'function' ? getSchoolCodeForAccount(activeAccount) : '';
  if (!schoolCode || schoolCode === 'SEKOLAH-DEMO-2026') return;

  for (const mat of appState.teachingMaterials) {
    if (!mat || !mat.id || !mat.fileName || Number(mat.fileSize || 0) > MAX_CLOUD_MATERIAL_BYTES) continue;
    try {
      const localRec = await getLocalMaterialFileBlobOnly(mat.id);
      if (localRec && localRec.blob) {
        const remoteExists = window.SiAdminCloud?.hasSchoolMaterialFile
          ? await window.SiAdminCloud.hasSchoolMaterialFile(schoolCode, mat.id).catch(() => false)
          : false;
        if (!remoteExists) {
          await uploadMaterialFileToSchoolCloud(mat.id, localRec);
        }
      }
    } catch (e) {}
  }
}

async function getLocalMaterialFileBlobOnly(materialId) {
  if (memoryMaterialFiles.has(materialId)) {
    return memoryMaterialFiles.get(materialId);
  }
  if (typeof isDemoMode === 'function' && isDemoMode()) return null;
  try {
    const db = await openMaterialFilesDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(MATERIAL_IDB_STORE, 'readonly');
      const req = tx.objectStore(MATERIAL_IDB_STORE).get(materialId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    return null;
  }
}

async function saveMaterialFileBlob(materialId, fileRecord) {
  memoryMaterialFiles.set(materialId, fileRecord);
  // Di Mode Demo jangan simpan permanen ke IndexedDB
  if (typeof isDemoMode === 'function' && isDemoMode()) return;
  try {
    const db = await openMaterialFilesDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(MATERIAL_IDB_STORE, 'readwrite');
      tx.objectStore(MATERIAL_IDB_STORE).put({ id: materialId, ...fileRecord });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Gagal menyimpan file perangkat ajar ke IndexedDB:', err);
  }
  // Sinkron otomatis ke Cloud internal sekolah agar Kepala Sekolah bisa langsung membuka dokumen
  await uploadMaterialFileToSchoolCloud(materialId, fileRecord);
}

async function getMaterialFileBlob(materialId, schoolCodeOverride = '', onProgress = null) {
  const localRec = await getLocalMaterialFileBlobOnly(materialId);
  if (localRec && localRec.blob) return localRec;

  // Jika tidak ada di perangkat lokal (misal Kepala Sekolah membuka dari perangkat lain), ambil dari Cloud internal sekolah (termasuk file besar chunked)
  const schoolCode = schoolCodeOverride || (typeof getSchoolCodeForAccount === 'function' && typeof isSchoolLicenseAccount === 'function' && isSchoolLicenseAccount(activeAccount) ? getSchoolCodeForAccount(activeAccount) : '');
  if (schoolCode && schoolCode !== 'SEKOLAH-DEMO-2026' && typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured() && window.SiAdminCloud?.fetchSchoolMaterialFile) {
    try {
      const remote = await window.SiAdminCloud.fetchSchoolMaterialFile(schoolCode, materialId, onProgress);
      if (remote && remote.dataUrl) {
        const blob = materialDataUrlToBlob(remote.dataUrl, remote.fileType || 'application/octet-stream');
        if (blob) {
          const rec = {
            id: materialId,
            fileName: remote.fileName || 'dokumen',
            fileType: remote.fileType || blob.type || 'application/octet-stream',
            fileSize: remote.fileSize || blob.size || 0,
            blob
          };
          memoryMaterialFiles.set(materialId, rec);
          return rec;
        }
      }
    } catch (err) {
      console.warn('Gagal memuat lampiran perangkat ajar dari Cloud sekolah:', err);
    }
  }
  return null;
}

async function deleteMaterialFileBlob(materialId) {
  memoryMaterialFiles.delete(materialId);
  if (typeof isDemoMode === 'function' && isDemoMode()) return;
  try {
    const db = await openMaterialFilesDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(MATERIAL_IDB_STORE, 'readwrite');
      tx.objectStore(MATERIAL_IDB_STORE).delete(materialId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {}
  const schoolCode = typeof getSchoolCodeForAccount === 'function' && typeof isSchoolLicenseAccount === 'function' && isSchoolLicenseAccount(activeAccount)
    ? getSchoolCodeForAccount(activeAccount)
    : '';
  if (schoolCode && schoolCode !== 'SEKOLAH-DEMO-2026' && typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured() && window.SiAdminCloud?.deleteSchoolMaterialFile) {
    window.SiAdminCloud.deleteSchoolMaterialFile(schoolCode, materialId).catch(() => {});
  }
}

function formatFileSize(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

function getMaterialCategories() {
  if (!Array.isArray(appState.materialCategories)) {
    appState.materialCategories = [...MATERIAL_CATEGORIES];
  }
  return appState.materialCategories;
}

function selectMaterialCategory(idx) {
  const cats = getMaterialCategories();
  const cat = cats[idx];
  window.materialsViewState.category = cat !== undefined ? cat : 'ALL';
  renderCurrentView();
}

function openAddMaterialCategoryModal() {
  openModal({
    title: 'Tambah Kategori Perangkat Ajar',
    bodyHtml: `
      <form id="add-material-cat-form" class="form-grid" onsubmit="saveNewMaterialCategory(event)">
        <div class="form-group full">
          <label class="form-label" for="new-material-cat-name">Nama Kategori Baru *</label>
          <input id="new-material-cat-name" class="input" required maxlength="60" placeholder="Contoh: Modul P5, Rubrik Penilaian, Bank Soal, Bahan Tayang..." />
          <div class="form-hint" style="margin-top:6px;">Kategori baru akan muncul di daftar tab filter dan di pilihan Jenis Perangkat Ajar.</div>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="add-material-cat-form" class="btn btn-primary">${icon('plus')} Tambah Kategori</button>
    `
  });
  setTimeout(() => {
    const inp = document.getElementById('new-material-cat-name');
    if (inp) inp.focus();
  }, 50);
}

function saveNewMaterialCategory(e) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const input = document.getElementById('new-material-cat-name');
  const rawName = (input?.value || '').trim();
  if (!rawName) {
    showToast('Nama kategori tidak boleh kosong.', 'warning');
    return;
  }
  const cats = getMaterialCategories();
  const exists = cats.some(c => c.toLowerCase() === rawName.toLowerCase());
  if (exists) {
    showToast(`Kategori "${rawName}" sudah ada di daftar.`, 'warning');
    return;
  }
  cats.push(rawName);
  window.materialsViewState.category = rawName;
  saveState();
  closeModal();
  showToast(`Kategori "${rawName}" berhasil ditambahkan.`, 'success');
  renderCurrentView();
}

function deleteMaterialCategory(event, idx) {
  if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
  const cats = getMaterialCategories();
  const catName = cats[idx];
  if (!catName) return;

  const docsInCat = (appState.teachingMaterials || []).filter(m => m.category === catName).length;
  const noteText = docsInCat > 0
    ? `Saat ini ada ${docsInCat} dokumen di kategori "${catName}". Dokumen Anda tetap aman (tidak ikut terhapus) dan tetap dapat diakses lewat tab "Semua".`
    : `Kategori "${catName}" akan dihapus dari daftar filter dan pilihan jenis perangkat ajar.`;

  confirmAction(
    'Hapus Kategori Perangkat Ajar',
    `Yakin ingin menghapus kategori "${catName}"?\n\n${noteText}`,
    () => {
      appState.materialCategories = getMaterialCategories().filter((_, i) => i !== idx);
      if (window.materialsViewState.category === catName) {
        window.materialsViewState.category = 'ALL';
      }
      saveState();
      showToast(`Kategori "${catName}" dihapus.`, 'info');
      renderCurrentView();
    },
    'Ya, Hapus Kategori',
    true
  );
}

function getMaterialCategoryBadgeClass(cat) {
  const map = {
    'Modul Ajar': 'badge-teal',
    'RPP': 'badge-indigo',
    'ATP / Silabus': 'badge-info',
    'CP (Capaian Pembelajaran)': 'badge-info',
    'Prota & Promes': 'badge-warning',
    'LKPD / Bahan Ajar': 'badge-success',
    'Kisi-Kisi & Soal': 'badge-danger',
    'Media / Presentasi': 'badge-indigo'
  };
  return map[cat] || 'badge-neutral';
}

/* ============================================================================
   RENDER HALAMAN PERANGKAT AJAR
   ============================================================================ */
function renderMaterialsView() {
  if (!Array.isArray(appState.teachingMaterials)) appState.teachingMaterials = [];
  const all = appState.teachingMaterials;
  const st = window.materialsViewState;
  if (!st.tab) st.tab = 'archive';

  const tabsHtml = `
    <div class="tabs">
      <button type="button" class="tab-btn ${st.tab === 'archive' ? 'active' : ''}" onclick="window.materialsViewState.tab='archive'; renderCurrentView();">
        ${icon('bookOpen')} Arsip Perangkat Ajar (${all.length})
      </button>
      <button type="button" class="tab-btn ${st.tab === 'ai' ? 'active' : ''}" onclick="window.materialsViewState.tab='ai'; renderCurrentView();">
        ${icon('sparkles')} Asisten AI Perangkat Ajar <span class="ai-tab-pill">AI</span>
      </button>
    </div>
  `;

  if (st.tab === 'ai') {
    return `
      <div class="stack">
        ${tabsHtml}
        ${typeof renderAiMaterialsTab === 'function' ? renderAiMaterialsTab() : ''}
      </div>
    `;
  }

  const q = (st.search || '').toLowerCase().trim();

  const classes = Array.from(new Set([
    ...getUniqueClasses(),
    ...all.map(m => (m.className || '').trim()).filter(Boolean)
  ])).sort();

  const subjects = Array.from(new Set([
    ...(appState.subjects || []),
    ...all.map(m => (m.subject || '').trim()).filter(Boolean)
  ])).sort();

  const filtered = all.filter(m => {
    if (st.category !== 'ALL' && m.category !== st.category) return false;
    if (st.classFilter !== 'ALL' && m.className !== st.classFilter) return false;
    if (st.subjectFilter !== 'ALL' && m.subject !== st.subjectFilter) return false;
    if (st.statusFilter !== 'ALL' && m.status !== st.statusFilter) return false;
    if (q) {
      const hay = `${m.title} ${m.category} ${m.className} ${m.subject} ${m.summary} ${m.fileName || ''} ${m.linkUrl || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const modulRppCount = all.filter(m => m.category === 'Modul Ajar' || m.category === 'RPP').length;
  const readyCount = all.filter(m => m.status === 'Final').length;
  const attachedCount = all.filter(m => m.fileName || m.linkUrl).length;

  return `
    <div class="stack">
      ${tabsHtml}
      <!-- KPI Ringkasan Perangkat Ajar -->
      <div class="grid-4">
        <div class="stat-card">
          <div>
            <div class="stat-label">Total Perangkat Ajar</div>
            <div class="stat-value">${all.length}</div>
            <div class="stat-desc">Dokumen tersusun rapi</div>
          </div>
          <div class="stat-icon teal">${ICONS.bookOpen}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Modul Ajar &amp; RPP</div>
            <div class="stat-value">${modulRppCount}</div>
            <div class="stat-desc">Perangkat inti mengajar</div>
          </div>
          <div class="stat-icon indigo">${ICONS.fileText}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Status Siap / Final</div>
            <div class="stat-value" style="color:var(--success);">${readyCount}</div>
            <div class="stat-desc">${all.length - readyCount} masih draft</div>
          </div>
          <div class="stat-icon green">${ICONS.checkSquare}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">File / Tautan Terlampir</div>
            <div class="stat-value">${attachedCount}</div>
            <div class="stat-desc">PDF, Word, PPT, atau Drive</div>
          </div>
          <div class="stat-icon amber">${ICONS.upload}</div>
        </div>
      </div>

      <!-- Daftar Perangkat Ajar -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Arsip Perangkat Ajar Guru</h3>
            <p class="card-subtitle">Simpan &amp; kelola Modul Ajar, RPP, ATP/Silabus, Prota/Promes, LKPD, Kisi-Kisi Soal, dan tautan materi</p>
          </div>
          <div class="row">
            <button type="button" class="btn btn-outline btn-sm" ${filtered.length === 0 ? 'disabled' : ''} onclick="printMaterialsList()">
              ${icon('printer')} Cetak Daftar
            </button>
            <button type="button" class="btn btn-outline btn-sm" onclick="window.materialsViewState.tab='ai'; renderCurrentView();">
              ${icon('sparkles')} Buat dengan AI
            </button>
            <button type="button" class="btn btn-primary btn-sm" onclick="openMaterialModal()">
              ${icon('plus')} Tambah Perangkat Ajar
            </button>
          </div>
        </div>

        <div class="card-body">
          <!-- Pill Filter Kategori Cepat (Dapat Dihapus & Ditambah Bebas oleh Guru) -->
          <div class="material-cat-pills">
            <button type="button" class="quick-fill-chip ${st.category === 'ALL' ? 'active' : ''}" onclick="window.materialsViewState.category='ALL'; renderCurrentView();">
              Semua (${all.length})
            </button>
            ${getMaterialCategories().map((cat, idx) => {
              const cnt = all.filter(m => m.category === cat).length;
              const isActive = st.category === cat;
              return `
                <span class="material-cat-chip ${isActive ? 'active' : ''}">
                  <button type="button" class="material-cat-chip-label" onclick="selectMaterialCategory(${idx})">
                    ${escapeHtml(cat)}${cnt > 0 ? ` (${cnt})` : ''}
                  </button>
                  <button type="button" class="material-cat-chip-del" onclick="deleteMaterialCategory(event, ${idx})" title="Hapus kategori ${escapeHtml(cat)}" aria-label="Hapus kategori ${escapeHtml(cat)}">&times;</button>
                </span>
              `;
            }).join('')}
            <button type="button" class="quick-fill-chip material-cat-add-btn" onclick="openAddMaterialCategoryModal()">
              + Tambah Kategori
            </button>
          </div>

          <!-- Toolbar Pencarian & Filter -->
          <div class="toolbar" style="margin-top:12px;">
            <div class="toolbar-group" style="flex:1;min-width:220px;">
              <input type="text" class="input input-sm" style="max-width:290px;" placeholder="Cari judul modul, RPP, mapel, file..." value="${escapeHtml(st.search)}" oninput="window.materialsViewState.search=this.value; renderCurrentView();" />
              <select class="select select-sm" style="width:auto;" onchange="window.materialsViewState.subjectFilter=this.value; renderCurrentView();">
                <option value="ALL" ${st.subjectFilter === 'ALL' ? 'selected' : ''}>Semua Mapel</option>
                ${subjects.map(s => `<option value="${escapeHtml(s)}" ${st.subjectFilter === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
              </select>
              <select class="select select-sm" style="width:auto;" onchange="window.materialsViewState.classFilter=this.value; renderCurrentView();">
                <option value="ALL" ${st.classFilter === 'ALL' ? 'selected' : ''}>Semua Kelas</option>
                ${classes.map(c => `<option value="${escapeHtml(c)}" ${st.classFilter === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>
              <select class="select select-sm" style="width:auto;" onchange="window.materialsViewState.statusFilter=this.value; renderCurrentView();">
                <option value="ALL" ${st.statusFilter === 'ALL' ? 'selected' : ''}>Semua Status</option>
                <option value="Final" ${st.statusFilter === 'Final' ? 'selected' : ''}>Siap / Final</option>
                <option value="Draft" ${st.statusFilter === 'Draft' ? 'selected' : ''}>Draft</option>
              </select>
            </div>
            <span class="form-hint">Menampilkan ${filtered.length} dari ${all.length} dokumen</span>
          </div>

          ${filtered.length === 0 ? `
            <div class="empty-state">
              <h4>Belum ada perangkat ajar${st.category !== 'ALL' ? ` pada kategori "${escapeHtml(st.category)}"` : ''}</h4>
              <p>Tambahkan Modul Ajar, RPP, ATP, LKPD, Prota/Promes, atau lampirkan file PDF / Word / tautan Google Drive Anda di sini.</p>
              <button type="button" class="btn btn-primary btn-sm" onclick="openMaterialModal()">${icon('plus')} Tambah Perangkat Ajar Pertama</button>
            </div>
          ` : `
            <div class="materials-grid">
              ${filtered.map(m => `
                <article class="material-card">
                  <div class="material-card-top">
                    <span class="badge ${getMaterialCategoryBadgeClass(m.category)}">${escapeHtml(m.category || 'Lainnya')}</span>
                    <span class="badge ${m.status === 'Final' ? 'badge-success' : 'badge-warning'}">${m.status === 'Final' ? 'Siap / Final' : 'Draft'}</span>
                  </div>

                  <h4 class="material-card-title">${escapeHtml(m.title)}</h4>
                  <div class="material-card-meta">
                    <span>${escapeHtml(m.subject || '-')}</span>
                    <span>•</span>
                    <span>${escapeHtml(m.className || 'Semua Kelas')}</span>
                    <span>•</span>
                    <span>Sem. ${escapeHtml(m.semester || appState.profile.semester || '-')} (${escapeHtml(m.academicYear || appState.profile.academicYear || '-')})</span>
                  </div>

                  ${Array.isArray(m.aiImages) && m.aiImages.length > 0 ? `
                    <div class="material-ai-thumb" onclick="viewMaterialDetailModal('${escapeHtml(m.id)}')">
                      <img src="${escapeHtml(m.aiImages[0].url)}" alt="${escapeHtml(m.aiImages[0].caption || m.title)}" loading="lazy" />
                      ${m.aiImages.length > 1 ? `<span class="material-ai-thumb-badge">+${m.aiImages.length - 1} gambar</span>` : ''}
                    </div>
                  ` : ''}

                  ${m.summary ? `<p class="material-card-summary">${escapeHtml(m.summary.replace(/[#*|>`]/g, '').slice(0, 220))}</p>` : ''}

                  <div class="material-attachments">
                    ${m.fileName ? `
                      <button type="button" class="material-attach-chip file" onclick="openMaterialFile('${escapeHtml(m.id)}')" title="Klik untuk membuka / mengunduh file">
                        ${icon('fileText')} <span>${escapeHtml(m.fileName)}</span>${m.fileSize ? ` <em>(${formatFileSize(m.fileSize)})</em>` : ''}
                      </button>
                    ` : ''}
                    ${m.linkUrl ? `
                      <a href="${escapeHtml(normalizeMaterialUrl(m.linkUrl))}" target="_blank" rel="noopener noreferrer" class="material-attach-chip link">
                        ${icon('upload')} <span>Buka Tautan Materi</span>
                      </a>
                    ` : ''}
                  </div>

                  <div class="material-card-footer">
                    <span class="text-muted" style="font-size:11.5px;">Diperbarui ${formatShortDateID(m.updatedAt || m.createdAt || getTodayISO())}</span>
                    <div class="row" style="gap:6px;">
                      <button type="button" class="btn btn-outline btn-xs" onclick="viewMaterialDetailModal('${escapeHtml(m.id)}')">Detail</button>
                      <button type="button" class="btn btn-outline btn-xs" onclick="openMaterialModal('${escapeHtml(m.id)}')" title="Edit">${icon('edit')}</button>
                      <button type="button" class="btn btn-danger-soft btn-xs" onclick="deleteMaterialItem('${escapeHtml(m.id)}')" title="Hapus">${icon('trash')}</button>
                    </div>
                  </div>
                </article>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}

function normalizeMaterialUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return `https://${s}`;
}

function openMaterialModal(materialId = null) {
  if (!Array.isArray(appState.teachingMaterials)) appState.teachingMaterials = [];
  const existing = materialId ? appState.teachingMaterials.find(m => m.id === materialId) : null;
  const p = appState.profile;
  const cats = getMaterialCategories();
  const activeCat = window.materialsViewState?.category;
  const defaultCat = (activeCat && activeCat !== 'ALL' && cats.includes(activeCat))
    ? activeCat
    : (cats[0] || 'Lainnya');
  const item = existing || {
    title: '',
    category: defaultCat,
    subject: p.mainSubject || (appState.subjects?.[0] || 'Matematika'),
    className: getUniqueClasses()[0] || '',
    semester: p.semester || 'Ganjil',
    academicYear: p.academicYear || '2026/2027',
    status: 'Final',
    summary: '',
    linkUrl: '',
    fileName: '',
    fileSize: 0,
    fileType: ''
  };
  const modalCategories = Array.from(new Set([
    ...cats,
    ...(item.category ? [item.category] : [])
  ]));
  if (modalCategories.length === 0) modalCategories.push('Lainnya');
  pendingMaterialUpload = null;

  openModal({
    title: existing ? `Edit Perangkat Ajar — ${existing.title}` : 'Tambah Perangkat Ajar Baru',
    wide: true,
    bodyHtml: `
      <form id="material-modal-form" class="form-grid" onsubmit="saveMaterialModal(event, '${materialId || ''}')">
        <div class="form-group full">
          <label class="form-label" for="mat-title">Judul Perangkat Ajar *</label>
          <input id="mat-title" class="input" required value="${escapeHtml(item.title)}" placeholder="Contoh: Modul Ajar Bab 1 — Operasi Hitung Bentuk Aljabar" />
        </div>

        <div class="form-group">
          <label class="form-label" for="mat-category">Jenis Perangkat Ajar *</label>
          <select id="mat-category" class="select">
            ${modalCategories.map(c => `<option value="${escapeHtml(c)}" ${item.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="mat-status">Status Dokumen</label>
          <select id="mat-status" class="select">
            <option value="Final" ${item.status === 'Final' ? 'selected' : ''}>Siap / Final</option>
            <option value="Draft" ${item.status === 'Draft' ? 'selected' : ''}>Draft (Dalam Penyusunan)</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="mat-subject">Mata Pelajaran *</label>
          <input id="mat-subject" class="input" required value="${escapeHtml(item.subject)}" placeholder="Contoh: Matematika, IPA, Bahasa Indonesia..." />
        </div>

        <div class="form-group">
          <label class="form-label" for="mat-class">Jenjang / Kelas / Fase *</label>
          <input id="mat-class" class="input" required value="${escapeHtml(item.className)}" placeholder="Contoh: Kelas 5 SD, VII-A, Fase D, X IPA 1..." />
        </div>

        <div class="form-group">
          <label class="form-label" for="mat-semester">Semester</label>
          <select id="mat-semester" class="select">
            <option value="Ganjil" ${item.semester === 'Ganjil' ? 'selected' : ''}>Ganjil</option>
            <option value="Genap" ${item.semester === 'Genap' ? 'selected' : ''}>Genap</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="mat-year">Tahun Ajaran</label>
          <input id="mat-year" class="input" value="${escapeHtml(item.academicYear)}" placeholder="2026/2027" />
        </div>

        <!-- Upload File Dokumen -->
        <div class="form-group full">
          <label class="form-label">Lampiran File Perangkat Ajar (PDF, Word, PPT, Excel, Gambar — Opsional)</label>
          <div class="material-upload-box">
            <div id="mat-file-status" class="material-file-status">
              ${item.fileName
                ? `<strong>${escapeHtml(item.fileName)}</strong>${item.fileSize ? ` (${formatFileSize(item.fileSize)})` : ''}`
                : '<span class="text-muted">Belum ada file dipilih (maks. 20 MB, tersimpan aman di perangkat)</span>'}
            </div>
            <div class="row" style="gap:8px;">
              <button type="button" class="btn btn-outline btn-xs" onclick="document.getElementById('mat-file-input').click()">
                ${icon('upload')} ${item.fileName ? 'Ganti File' : 'Pilih File'}
              </button>
              <button type="button" id="mat-file-remove-btn" class="btn btn-danger-soft btn-xs ${item.fileName ? '' : 'hidden'}" onclick="clearPendingMaterialFile()">
                ${icon('trash')} Hapus File
              </button>
            </div>
            <input id="mat-file-input" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.webp" style="display:none;" onchange="handleMaterialFilePick(event)" />
          </div>
        </div>

        <div class="form-group full">
          <label class="form-label" for="mat-link">Tautan Google Drive / Canva / Link Materi (Opsional)</label>
          <input id="mat-link" type="text" class="input" value="${escapeHtml(item.linkUrl || '')}" placeholder="https://drive.google.com/... atau https://canva.com/..." />
        </div>

        <div class="form-group full">
          <label class="form-label" for="mat-summary">Tujuan Pembelajaran / Ringkasan Isi / Catatan Perangkat Ajar</label>
          <textarea id="mat-summary" class="textarea" rows="4" placeholder="Tulis tujuan pembelajaran, alokasi waktu, materi pokok, metode pembelajaran, atau asesmen...">${escapeHtml(item.summary || '')}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="material-modal-form" class="btn btn-primary">${existing ? 'Simpan Perubahan' : 'Simpan Perangkat Ajar'}</button>
    `
  });
}

function handleMaterialFilePick(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  const maxBytes = 20 * 1024 * 1024;
  if (file.size > maxBytes) {
    showToast('Ukuran file melebihi batas 20 MB. Gunakan tautan Google Drive untuk file sangat besar.', 'error');
    event.target.value = '';
    return;
  }
  pendingMaterialUpload = {
    fileName: file.name,
    fileType: file.type || 'application/octet-stream',
    fileSize: file.size,
    blob: file
  };
  const statusEl = document.getElementById('mat-file-status');
  const removeBtn = document.getElementById('mat-file-remove-btn');
  if (statusEl) {
    statusEl.innerHTML = `<strong>${escapeHtml(file.name)}</strong> (${formatFileSize(file.size)})`;
  }
  if (removeBtn) removeBtn.classList.remove('hidden');
}

function clearPendingMaterialFile() {
  pendingMaterialUpload = { remove: true };
  const input = document.getElementById('mat-file-input');
  if (input) input.value = '';
  const statusEl = document.getElementById('mat-file-status');
  const removeBtn = document.getElementById('mat-file-remove-btn');
  if (statusEl) {
    statusEl.innerHTML = '<span class="text-muted">File akan dihapus saat disimpan.</span>';
  }
  if (removeBtn) removeBtn.classList.add('hidden');
}

async function saveMaterialModal(e, materialId) {
  e.preventDefault();
  if (!Array.isArray(appState.teachingMaterials)) appState.teachingMaterials = [];
  const today = getTodayISO();

  const payload = {
    title: document.getElementById('mat-title').value.trim(),
    category: document.getElementById('mat-category').value,
    status: document.getElementById('mat-status').value,
    subject: document.getElementById('mat-subject').value.trim(),
    className: document.getElementById('mat-class').value.trim(),
    semester: document.getElementById('mat-semester').value,
    academicYear: document.getElementById('mat-year').value.trim() || appState.profile.academicYear || '2026/2027',
    linkUrl: document.getElementById('mat-link').value.trim(),
    summary: document.getElementById('mat-summary').value.trim(),
    updatedAt: today
  };

  let targetId = materialId;
  if (materialId) {
    const idx = appState.teachingMaterials.findIndex(m => m.id === materialId);
    if (idx !== -1) {
      const prev = appState.teachingMaterials[idx];
      let fileMeta = {
        fileName: prev.fileName || '',
        fileSize: prev.fileSize || 0,
        fileType: prev.fileType || ''
      };
      if (pendingMaterialUpload?.remove) {
        fileMeta = { fileName: '', fileSize: 0, fileType: '' };
        await deleteMaterialFileBlob(materialId);
      } else if (pendingMaterialUpload?.blob) {
        fileMeta = {
          fileName: pendingMaterialUpload.fileName,
          fileSize: pendingMaterialUpload.fileSize,
          fileType: pendingMaterialUpload.fileType
        };
        await saveMaterialFileBlob(materialId, pendingMaterialUpload);
      } else if (fileMeta.fileName) {
        // Pastikan file lama yang belum tersinkron ke Cloud ikut diunggah saat guru menyimpan ulang
        const existingLocal = await getLocalMaterialFileBlobOnly(materialId);
        if (existingLocal && existingLocal.blob) {
          await uploadMaterialFileToSchoolCloud(materialId, existingLocal);
        }
      }
      appState.teachingMaterials[idx] = { ...prev, ...payload, ...fileMeta };
    }
    showToast(`Perangkat ajar "${payload.title}" diperbarui!`, 'success');
  } else {
    targetId = generateId('mat');
    let fileMeta = { fileName: '', fileSize: 0, fileType: '' };
    if (pendingMaterialUpload?.blob) {
      fileMeta = {
        fileName: pendingMaterialUpload.fileName,
        fileSize: pendingMaterialUpload.fileSize,
        fileType: pendingMaterialUpload.fileType
      };
      await saveMaterialFileBlob(targetId, pendingMaterialUpload);
    }
    appState.teachingMaterials.unshift({
      id: targetId,
      createdAt: today,
      ...payload,
      ...fileMeta
    });
    showToast(`Perangkat ajar "${payload.title}" berhasil ditambahkan!`, 'success');
  }

  pendingMaterialUpload = null;
  saveState();
  if (typeof syncCurrentTeacherStudentsToSchoolHub === 'function') {
    await syncCurrentTeacherStudentsToSchoolHub(true);
  }
  closeModal();
  renderCurrentView();
}

async function openMaterialFile(materialId) {
  const rec = await getMaterialFileBlob(materialId);
  if (!rec || !rec.blob) {
    showToast('File lampiran tidak ditemukan di perangkat ini (silakan upload ulang file jika berpindah perangkat).', 'error');
    return;
  }
  const url = URL.createObjectURL(rec.blob);
  const canPreview = /pdf|image\//i.test(rec.fileType || '') || /\.(pdf|png|jpe?g|webp)$/i.test(rec.fileName || '');
  if (canPreview) {
    window.open(url, '_blank', 'noopener,noreferrer');
  } else {
    const a = document.createElement('a');
    a.href = url;
    a.download = rec.fileName || 'perangkat-ajar';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function viewMaterialDetailModal(materialId) {
  const item = (appState.teachingMaterials || []).find(m => m.id === materialId);
  if (!item) return;

  openModal({
    title: `${item.category} — ${item.title}`,
    wide: true,
    bodyHtml: `
      <div class="stack" style="gap:14px;">
        <div class="row" style="gap:8px;">
          <span class="badge ${getMaterialCategoryBadgeClass(item.category)}">${escapeHtml(item.category)}</span>
          <span class="badge ${item.status === 'Final' ? 'badge-success' : 'badge-warning'}">${item.status === 'Final' ? 'Siap / Final' : 'Draft'}</span>
          <span class="badge badge-neutral">${escapeHtml(item.subject || '-')}</span>
          <span class="badge badge-neutral">${escapeHtml(item.className || '-')}</span>
          <span class="badge badge-neutral">Sem. ${escapeHtml(item.semester || '-')} • TA ${escapeHtml(item.academicYear || '-')}</span>
        </div>

        ${item.isAiGenerated && typeof renderAiDocumentByLayout === 'function' ? `
          <div style="max-height:540px;overflow:auto;padding:4px;">
            ${renderAiDocumentByLayout({
              title: item.title,
              markdown: item.summary || '',
              images: item.aiImages || [],
              category: item.category,
              subject: item.subject,
              className: item.className,
              theme: item.aiTheme || 'science-blue',
              layoutFormat: item.aiLayoutFormat || '',
              interactive: false
            })}
          </div>
        ` : `
          <div class="card" style="background:var(--surface-alt);">
            <div class="card-body">
              <div class="form-label" style="margin-bottom:8px;">Tujuan Pembelajaran / Ringkasan Materi</div>
              <div style="white-space:pre-line;font-size:13.5px;line-height:1.65;color:var(--text);">
                ${escapeHtml(item.summary || 'Belum ada ringkasan materi yang ditulis.')}
              </div>
            </div>
          </div>
        `}

        ${(item.fileName || item.linkUrl) ? `
          <div class="row" style="gap:10px;">
            ${item.fileName ? `
              <button type="button" class="btn btn-primary btn-sm" onclick="openMaterialFile('${escapeHtml(item.id)}')">
                ${icon('download')} Buka / Unduh ${escapeHtml(item.fileName)}
              </button>
            ` : ''}
            ${item.linkUrl ? `
              <a href="${escapeHtml(normalizeMaterialUrl(item.linkUrl))}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">
                ${icon('upload')} Buka Tautan Eksternal
              </a>
            ` : ''}
          </div>
        ` : ''}
      </div>
    `,
    footerHtml: `
      <button class="btn btn-outline" onclick="closeModal()">Tutup</button>
      <button class="btn btn-outline" onclick="printSingleMaterial('${escapeHtml(item.id)}')">${icon('printer')} Cetak A4</button>
      <button class="btn btn-primary" onclick="closeModal(); openMaterialModal('${escapeHtml(item.id)}')">${icon('edit')} Edit</button>
    `
  });
}

function deleteMaterialItem(materialId) {
  const item = (appState.teachingMaterials || []).find(m => m.id === materialId);
  if (!item) return;
  confirmAction(
    'Hapus Perangkat Ajar',
    `Yakin ingin menghapus "${item.title}" beserta file lampirannya?`,
    async () => {
      appState.teachingMaterials = appState.teachingMaterials.filter(m => m.id !== materialId);
      await deleteMaterialFileBlob(materialId);
      saveState();
      if (typeof syncCurrentTeacherStudentsToSchoolHub === 'function') {
        await syncCurrentTeacherStudentsToSchoolHub(true);
      }
      showToast(`Perangkat ajar "${item.title}" dihapus.`, 'info');
      renderCurrentView();
    },
    'Ya, Hapus',
    true
  );
}

function printSingleMaterial(materialId) {
  const item = (appState.teachingMaterials || []).find(m => m.id === materialId);
  if (!item) return;
  if (item.isAiGenerated && typeof buildPrintableAiDocumentHtml === 'function') {
    printDocumentHtml(buildPrintableAiDocumentHtml(item.title, item.summary || '', item.aiImages || [], {
      category: item.category,
      subject: item.subject,
      className: item.className,
      theme: item.aiTheme || 'science-blue',
      layoutFormat: item.aiLayoutFormat || ''
    }));
    return;
  }
  const p = appState.profile;
  printDocumentHtml(`
    <div class="report-paper">
      ${buildKopSekolahHtml()}
      <div class="report-title">${escapeHtml((item.category || 'PERANGKAT AJAR').toUpperCase())}</div>
      <div class="report-meta-grid">
        <div>
          <div class="report-meta-row"><span class="label">Judul</span><span>: <strong>${escapeHtml(item.title)}</strong></span></div>
          <div class="report-meta-row"><span class="label">Mata Pelajaran</span><span>: ${escapeHtml(item.subject || '-')}</span></div>
          <div class="report-meta-row"><span class="label">Kelas / Fase</span><span>: ${escapeHtml(item.className || '-')}</span></div>
        </div>
        <div>
          <div class="report-meta-row"><span class="label">Guru Pengampu</span><span>: ${escapeHtml(p.teacherName || '-')}</span></div>
          <div class="report-meta-row"><span class="label">Tahun Ajaran</span><span>: ${escapeHtml(item.academicYear || p.academicYear || '-')}</span></div>
          <div class="report-meta-row"><span class="label">Semester</span><span>: ${escapeHtml(item.semester || p.semester || '-')}</span></div>
        </div>
      </div>

      <div class="report-section-title">Tujuan Pembelajaran &amp; Ringkasan Perangkat Ajar</div>
      <div style="border:1px solid #94a3b8;padding:12px 14px;font-size:13px;line-height:1.7;white-space:pre-line;min-height:120px;">
        ${escapeHtml(item.summary || '-')}
      </div>

      ${(item.fileName || item.linkUrl) ? `
        <div class="report-section-title">Lampiran &amp; Tautan Referensi</div>
        <div style="font-size:12.5px;line-height:1.6;">
          ${item.fileName ? `<div>• File Dokumen: <strong>${escapeHtml(item.fileName)}</strong></div>` : ''}
          ${item.linkUrl ? `<div>• Tautan Materi: ${escapeHtml(item.linkUrl)}</div>` : ''}
        </div>
      ` : ''}

      <div class="signature-grid">
        <div><div>Mengetahui,<br/>Kepala Sekolah</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(p.principalName || '...........................')}</div><div>NIP. ${escapeHtml(p.principalNip || '-')}</div></div>
        <div></div>
        <div><div>${escapeHtml(p.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Guru Mata Pelajaran</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(p.teacherName || '...........................')}</div><div>NIP. ${escapeHtml(p.teacherNip || '-')}</div></div>
      </div>
    </div>
  `);
}

function printMaterialsList() {
  const all = appState.teachingMaterials || [];
  const p = appState.profile;
  const rows = all.map((m, i) => `
    <tr>
      <td class="text-center">${i + 1}</td>
      <td>${escapeHtml(m.category)}</td>
      <td><strong>${escapeHtml(m.title)}</strong></td>
      <td>${escapeHtml(m.subject || '-')}</td>
      <td class="text-center">${escapeHtml(m.className || '-')}</td>
      <td class="text-center">${escapeHtml(m.status || '-')}</td>
      <td>${escapeHtml(m.fileName || m.linkUrl || '-')}</td>
    </tr>
  `).join('');

  printDocumentHtml(`
    <div class="report-paper">
      ${buildKopSekolahHtml()}
      <div class="report-title">DAFTAR PERANGKAT AJAR GURU</div>
      <p style="font-size:12.5px;margin-bottom:10px;">Guru: <strong>${escapeHtml(p.teacherName || '-')}</strong> • Total Dokumen: <strong>${all.length}</strong></p>
      <table class="report-table">
        <thead>
          <tr>
            <th>No</th><th>Jenis</th><th>Judul Perangkat Ajar</th><th>Mapel</th><th>Kelas</th><th>Status</th><th>Lampiran</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="signature-grid">
        <div><div>Mengetahui,<br/>Kepala Sekolah</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(p.principalName || '...........................')}</div><div>NIP. ${escapeHtml(p.principalNip || '-')}</div></div>
        <div></div>
        <div><div>${escapeHtml(p.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Guru Mata Pelajaran</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(p.teacherName || '...........................')}</div><div>NIP. ${escapeHtml(p.teacherNip || '-')}</div></div>
      </div>
    </div>
  `);
}
