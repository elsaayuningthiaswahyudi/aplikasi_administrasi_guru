/* ============================================================================
   views-students.js — Data Siswa Lengkap & Koneksi Otomatis WA Orang Tua
   ============================================================================ */

window.studentViewState = {
  search: '',
  classFilter: 'ALL',
  genderFilter: 'ALL'
};
window.studentModalPhotoDraft = '';

function getStudentInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SW';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function renderStudentsView() {
  const classes = getUniqueClasses();
  const q = (window.studentViewState.search || '').toLowerCase().trim();
  const cls = window.studentViewState.classFilter;
  const gnd = window.studentViewState.genderFilter;

  const filtered = appState.students.filter(s => {
    if (cls !== 'ALL' && s.className !== cls) return false;
    if (gnd !== 'ALL' && s.gender !== gnd) return false;
    if (q) {
      const hay = `${s.name} ${s.nis} ${s.nisn} ${s.className} ${s.parentName} ${s.parentWa} ${s.address}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }).sort((a, b) => String(a?.name || '').trim().localeCompare(String(b?.name || '').trim(), 'id', { sensitivity: 'base', numeric: true }));

  const waConnectedCount = appState.students.filter(s => normalizeWaNumber(s.parentWa)).length;

  return `
    <div class="stack">
      <div class="alert alert-success">
        <div>
          <strong>Integrasi WhatsApp Orang Tua Aktif:</strong> ${waConnectedCount} dari ${appState.students.length} siswa sudah memiliki nomor WA wali murid. Format nomor seperti <code>0812...</code> otomatis dikonversi ke format WhatsApp internasional <code>62812...</code>.
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Daftar Siswa &amp; Kontak Orang Tua / Wali</h3>
            <p class="card-subtitle">Menampilkan ${filtered.length} dari ${appState.students.length} siswa</p>
          </div>
          <div class="row">
            <button class="btn btn-outline btn-sm" onclick="downloadStudentTemplateExcel()">${icon('download')} Template Excel</button>
            <button class="btn btn-outline btn-sm" onclick="triggerImportStudentsExcel()">${icon('upload')} Import Excel</button>
            <button class="btn btn-excel btn-sm" onclick="exportStudentsToExcel()">${icon('sheet')} Export Excel</button>
            <button class="btn btn-primary btn-sm" onclick="openStudentModal()">${icon('plus')} Tambah Siswa</button>
          </div>
        </div>

        <div class="card-body">
          <div class="toolbar">
            <div class="toolbar-group" style="flex:1;min-width:220px;">
              <input type="text" class="input input-sm" style="max-width:300px;" placeholder="Cari nama siswa, NIS, nama ortu, atau no WA..." value="${escapeHtml(window.studentViewState.search)}" oninput="window.studentViewState.search=this.value; renderCurrentView();" />
              <select class="select select-sm" style="width:auto;" onchange="window.studentViewState.classFilter=this.value; renderCurrentView();">
                <option value="ALL" ${cls === 'ALL' ? 'selected' : ''}>Semua Kelas</option>
                ${classes.map(c => `<option value="${escapeHtml(c)}" ${cls === c ? 'selected' : ''}>Kelas ${escapeHtml(c)}</option>`).join('')}
              </select>
              <select class="select select-sm" style="width:auto;" onchange="window.studentViewState.genderFilter=this.value; renderCurrentView();">
                <option value="ALL" ${gnd === 'ALL' ? 'selected' : ''}>L / P</option>
                <option value="L" ${gnd === 'L' ? 'selected' : ''}>Laki-laki (L)</option>
                <option value="P" ${gnd === 'P' ? 'selected' : ''}>Perempuan (P)</option>
              </select>
            </div>
            <button class="btn btn-wa-soft btn-sm" onclick="openBroadcastWaModal()">${icon('wa')} Kirim Pengumuman Kelas</button>
          </div>

          <input id="quick-import-student-input" type="file" accept=".xlsx,.xls,.csv" style="display:none;" onchange="handleImportStudentsFile(event)" />

          ${filtered.length === 0 ? `
            <div class="empty-state">
              <h4>Belum ada data siswa yang cocok</h4>
              <p>Tambahkan siswa secara manual atau impor massal langsung dari file Excel (.xlsx / .csv).</p>
              <button class="btn btn-primary btn-sm" onclick="openStudentModal()">${icon('plus')} Tambah Siswa Pertama</button>
            </div>
          ` : `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th style="width:42px;" class="text-center">No</th>
                    <th>NIS / NISN</th>
                    <th>Nama Lengkap Siswa</th>
                    <th>Kelas</th>
                    <th class="text-center">L/P</th>
                    <th>Orang Tua / Wali</th>
                    <th>Nomor WA Ortu</th>
                    <th class="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.map((s, idx) => {
                    const hasWa = !!normalizeWaNumber(s.parentWa);
                    return `
                      <tr>
                        <td class="text-center text-muted">${idx + 1}</td>
                        <td class="font-mono" style="font-size:12px;">
                          <div>${escapeHtml(s.nis || '-')}</div>
                          <div class="text-muted">${escapeHtml(s.nisn || '')}</div>
                        </td>
                        <td>
                          <div class="student-cell">
                            <div class="student-avatar ${s.gender === 'P' ? 'female' : 'male'}" onclick="openStudentModal('${s.id}')" title="Klik untuk edit data & foto siswa">
                              ${s.photo
                                ? `<img src="${escapeHtml(s.photo)}" alt="Foto ${escapeHtml(s.name)}" />`
                                : `<span>${escapeHtml(getStudentInitials(s.name))}</span>`}
                            </div>
                            <div class="student-cell-info">
                              <div class="font-bold">${escapeHtml(s.name)}</div>
                              ${s.specialNote ? `<div class="text-muted" style="font-size:11.5px;">${escapeHtml(s.specialNote)}</div>` : ''}
                            </div>
                          </div>
                        </td>
                        <td><span class="badge badge-teal">${escapeHtml(s.className || '-')}</span></td>
                        <td class="text-center"><span class="badge ${s.gender === 'L' ? 'badge-info' : 'badge-indigo'}">${escapeHtml(s.gender || '-')}</span></td>
                        <td>
                          <div>${escapeHtml(s.parentName || '-')}</div>
                          <div class="text-muted" style="font-size:11.5px;">${escapeHtml(s.address || '')}</div>
                        </td>
                        <td>
                          ${hasWa ? `
                            <div class="font-mono" style="font-size:12px;margin-bottom:4px;">${escapeHtml(formatWaDisplay(s.parentWa))}</div>
                            <button class="btn btn-wa btn-xs" onclick="openWaComposer('${s.id}')">${icon('wa')} Chat WA Ortu</button>
                          ` : `<span class="badge badge-danger">Belum ada WA</span>`}
                        </td>
                        <td class="text-right" style="white-space:nowrap;">
                          <button class="btn btn-outline btn-xs" onclick="goStudentReport('${s.id}')" title="Lihat Laporan Belajar">Rapor</button>
                          <button class="btn btn-outline btn-xs" onclick="openStudentModal('${s.id}')" title="Edit Data">${icon('edit')}</button>
                          <button class="btn btn-danger-soft btn-xs" onclick="deleteStudent('${s.id}')" title="Hapus">${icon('trash')}</button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}

function goStudentReport(studentId) {
  window.reportViewState.studentId = studentId;
  navigateTo('reports');
}

function openStudentModal(studentId = null) {
  const existing = studentId ? appState.students.find(s => s.id === studentId) : null;
  const st = existing || {
    nis: '', nisn: '', name: '', className: getUniqueClasses()[0] || 'VII-A',
    gender: 'L', birthInfo: '', parentName: '', parentWa: '', address: '', specialNote: '', photo: ''
  };
  window.studentModalPhotoDraft = st.photo || '';
  const initials = getStudentInitials(st.name || 'Siswa');

  openModal({
    title: existing ? `Edit Data Siswa — ${existing.name}` : 'Tambah Data Siswa Baru',
    wide: true,
    bodyHtml: `
      <form id="student-modal-form" class="form-grid" onsubmit="saveStudentModal(event, '${studentId || ''}')">
        <!-- Upload Foto Profil Siswa -->
        <div class="form-group full">
          <div class="teacher-photo-uploader">
            <div id="stu-photo-preview" class="teacher-photo-preview">
              ${window.studentModalPhotoDraft
                ? `<img src="${escapeHtml(window.studentModalPhotoDraft)}" alt="Foto Siswa" />`
                : `<span>${escapeHtml(initials)}</span>`}
            </div>
            <div class="teacher-photo-info">
              <div class="teacher-photo-title">Foto Profil Siswa</div>
              <div class="teacher-photo-hint">JPG, PNG, atau WebP • otomatis dipotong persegi rapi &amp; dikompres untuk tabel siswa dan absensi scan wajah</div>
              <div class="row" style="gap:8px;margin-top:9px;">
                <button type="button" id="stu-photo-upload-btn" class="btn btn-outline btn-xs" onclick="document.getElementById('stu-photo-file').click()">
                  ${icon('upload')} ${window.studentModalPhotoDraft ? 'Ganti Foto' : 'Upload Foto Siswa'}
                </button>
                <button type="button" class="btn btn-primary btn-xs" onclick="startStudentModalCamera()">
                  ${icon('camera')} Ambil dari Kamera
                </button>
                <button type="button" id="stu-photo-remove-btn" class="btn btn-danger-soft btn-xs ${window.studentModalPhotoDraft ? '' : 'hidden'}" onclick="removeStudentModalPhoto()">
                  ${icon('trash')} Hapus Foto
                </button>
              </div>
              <input id="stu-photo-file" type="file" accept="image/jpeg,image/png,image/webp" style="display:none;" onchange="handleStudentPhotoUpload(event)" />
            </div>
          </div>
          <div id="stu-cam-box" class="stu-cam-box hidden">
            <video id="stu-cam-video" autoplay muted playsinline></video>
            <div class="row" style="justify-content:center;gap:8px;margin-top:8px;">
              <button type="button" class="btn btn-primary btn-xs" onclick="captureStudentModalCamera()">${icon('camera')} Jepret Foto Wajah</button>
              <button type="button" class="btn btn-outline btn-xs" onclick="stopStudentModalCamera()">Batal Kamera</button>
            </div>
          </div>
        </div>

        <div class="form-group full">
          <label class="form-label" for="stu-name">Nama Lengkap Siswa *</label>
          <input id="stu-name" class="input" required value="${escapeHtml(st.name)}" placeholder="Contoh: Aisyah Putri Ramadhani" oninput="refreshStudentModalPhotoPreview()" />
        </div>
        <div class="form-group">
          <label class="form-label" for="stu-nis">NIS (Nomor Induk Siswa)</label>
          <input id="stu-nis" class="input" value="${escapeHtml(st.nis)}" placeholder="24011" />
        </div>
        <div class="form-group">
          <label class="form-label" for="stu-nisn">NISN</label>
          <input id="stu-nisn" class="input" value="${escapeHtml(st.nisn)}" placeholder="0123456789" />
        </div>
        <div class="form-group">
          <label class="form-label" for="stu-class">Kelas *</label>
          <input id="stu-class" class="input" required value="${escapeHtml(st.className)}" placeholder="Contoh: VII-A / X-IPA-1 / 5B" />
        </div>
        <div class="form-group">
          <label class="form-label" for="stu-gender">Jenis Kelamin</label>
          <select id="stu-gender" class="select">
            <option value="L" ${st.gender === 'L' ? 'selected' : ''}>Laki-laki (L)</option>
            <option value="P" ${st.gender === 'P' ? 'selected' : ''}>Perempuan (P)</option>
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label" for="stu-birth">Tempat, Tanggal Lahir</label>
          <input id="stu-birth" class="input" value="${escapeHtml(st.birthInfo)}" placeholder="Bandung, 12 Mei 2013" />
        </div>
        <div class="form-group">
          <label class="form-label" for="stu-parentName">Nama Orang Tua / Wali *</label>
          <input id="stu-parentName" class="input" required value="${escapeHtml(st.parentName)}" placeholder="Bpk. Hendra Wijaya / Ibu Ratna" />
        </div>
        <div class="form-group">
          <label class="form-label" for="stu-parentWa">Nomor WhatsApp Orang Tua *</label>
          <input id="stu-parentWa" class="input" required value="${escapeHtml(st.parentWa)}" placeholder="081234567890 atau 6281234567890" />
          <span class="form-hint">Otomatis diformat agar langsung terhubung ke WhatsApp wali murid.</span>
        </div>
        <div class="form-group full">
          <label class="form-label" for="stu-address">Alamat Rumah</label>
          <input id="stu-address" class="input" value="${escapeHtml(st.address)}" placeholder="Jl. Melati No. 12..." />
        </div>
        <div class="form-group full">
          <label class="form-label" for="stu-note">Catatan Khusus Siswa (Opsional)</label>
          <textarea id="stu-note" class="textarea" rows="2" placeholder="Misal: Alergi, minat bakat, catatan kesehatan, atau karakter belajar...">${escapeHtml(st.specialNote)}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="student-modal-form" class="btn btn-primary">${existing ? 'Simpan Perubahan' : 'Tambahkan Siswa'}</button>
    `
  });
}

function refreshStudentModalPhotoPreview() {
  const preview = document.getElementById('stu-photo-preview');
  const uploadBtn = document.getElementById('stu-photo-upload-btn');
  const removeBtn = document.getElementById('stu-photo-remove-btn');
  if (!preview) return;
  if (window.studentModalPhotoDraft) {
    preview.innerHTML = `<img src="${escapeHtml(window.studentModalPhotoDraft)}" alt="Foto Siswa" />`;
    if (uploadBtn) uploadBtn.innerHTML = `${icon('upload')} Ganti Foto`;
    if (removeBtn) removeBtn.classList.remove('hidden');
  } else {
    const nameVal = document.getElementById('stu-name')?.value || 'Siswa';
    preview.innerHTML = `<span>${escapeHtml(getStudentInitials(nameVal))}</span>`;
    if (uploadBtn) uploadBtn.innerHTML = `${icon('upload')} Upload Foto Siswa`;
    if (removeBtn) removeBtn.classList.add('hidden');
  }
}

function handleStudentPhotoUpload(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    showToast('Mohon pilih file gambar (JPG, PNG, atau WebP).', 'error');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 220;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        window.studentModalPhotoDraft = canvas.toDataURL('image/jpeg', 0.82);
      } catch (err) {
        window.studentModalPhotoDraft = String(reader.result || '');
      }
      refreshStudentModalPhotoPreview();
      showToast('Foto siswa siap. Klik "Simpan Perubahan" untuk menyimpan.', 'info');
    };
    img.onerror = () => showToast('Gagal memproses file gambar.', 'error');
    img.src = String(reader.result || '');
  };
  reader.readAsDataURL(file);
}

function removeStudentModalPhoto() {
  window.studentModalPhotoDraft = '';
  const input = document.getElementById('stu-photo-file');
  if (input) input.value = '';
  refreshStudentModalPhotoPreview();
}

function saveStudentModal(e, studentId) {
  e.preventDefault();
  const payload = {
    nis: document.getElementById('stu-nis').value.trim(),
    nisn: document.getElementById('stu-nisn').value.trim(),
    name: document.getElementById('stu-name').value.trim(),
    className: document.getElementById('stu-class').value.trim(),
    gender: document.getElementById('stu-gender').value,
    birthInfo: document.getElementById('stu-birth').value.trim(),
    parentName: document.getElementById('stu-parentName').value.trim(),
    parentWa: document.getElementById('stu-parentWa').value.trim(),
    address: document.getElementById('stu-address').value.trim(),
    specialNote: document.getElementById('stu-note').value.trim(),
    photo: window.studentModalPhotoDraft || ''
  };

  if (studentId) {
    const idx = appState.students.findIndex(s => s.id === studentId);
    if (idx !== -1) {
      const photoChanged = (appState.students[idx].photo || '') !== (payload.photo || '');
      appState.students[idx] = { ...appState.students[idx], ...payload };
      if (photoChanged) delete appState.students[idx].faceDescriptor;
    }
    showToast(`Data siswa ${payload.name} diperbarui.`, 'success');
  } else {
    appState.students.push({ id: generateId('stu'), ...payload });
    showToast(`Siswa ${payload.name} berhasil ditambahkan.`, 'success');
  }
  if (typeof sortStudentsAlphabetically === 'function') sortStudentsAlphabetically(appState.students);
  saveState();
  closeModal();
  renderCurrentView();
}

function deleteStudent(studentId) {
  const st = appState.students.find(s => s.id === studentId);
  if (!st) return;
  confirmAction(
    'Hapus Data Siswa',
    `Yakin ingin menghapus data siswa "${st.name}"? Data nilai, ekskul, dan catatannya juga akan terhapus.`,
    () => {
      appState.students = appState.students.filter(s => s.id !== studentId);
      appState.extracurriculars = appState.extracurriculars.filter(e => e.studentId !== studentId);
      appState.studentNotes = appState.studentNotes.filter(n => n.studentId !== studentId);
      delete appState.reportNotes[studentId];
      Object.keys(appState.attendance).forEach(d => {
        if (appState.attendance[d]) delete appState.attendance[d][studentId];
      });
      Object.keys(appState.grades).forEach(k => {
        if (k.endsWith(`__${studentId}`)) delete appState.grades[k];
      });
      saveState();
      showToast(`Siswa ${st.name} telah dihapus.`, 'info');
      renderCurrentView();
    },
    'Hapus Permanen',
    true
  );
}

/* Fitur Pengumuman / Broadcast WhatsApp per Kelas */
function openBroadcastWaModal() {
  const classes = getUniqueClasses();
  const p = appState.profile;
  const defaultMsg = `Assalamu'alaikum / Selamat pagi Bapak/Ibu Orang Tua/Wali Murid,\n\nSaya *${p.teacherName || 'Guru'}* (${p.schoolName || 'Sekolah'}) ingin menyampaikan pengumuman penting untuk siswa kelas [KELAS]:\n\n[Tulis pengumuman di sini, misal: jadwal ulangan / kegiatan sekolah / pengumpulan tugas]\n\nTerima kasih atas perhatian Bapak/Ibu.`;

  openModal({
    title: 'Pengumuman Cepat via WhatsApp ke Wali Murid',
    wide: true,
    bodyHtml: `
      <div class="stack" style="gap:12px;">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="bc-class">Pilih Kelas Tujuan</label>
            <select id="bc-class" class="select" onchange="refreshBroadcastList()">
              <option value="ALL">Semua Kelas</option>
              ${classes.map(c => `<option value="${escapeHtml(c)}">Kelas ${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Info</label>
            <div class="form-hint" style="padding-top:6px;">Klik tombol "Kirim" di samping tiap orang tua untuk membuka WhatsApp dengan pesan yang sudah terisi otomatis (termasuk nama siswa & ortu).</div>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="bc-msg">Teks Pengumuman (Gunakan <code>[NAMA_SISWA]</code> & <code>[NAMA_ORTU]</code> jika perlu)</label>
          <textarea id="bc-msg" class="textarea" rows="5" oninput="refreshBroadcastList()">${escapeHtml(defaultMsg)}</textarea>
        </div>
        <div id="bc-list" style="max-height:240px;overflow-y:auto;border:1px solid var(--border);border-radius:10px;"></div>
      </div>
    `,
    footerHtml: `<button class="btn btn-outline" onclick="closeModal()">Tutup</button>`
  });

  refreshBroadcastList();
}

function refreshBroadcastList() {
  const cls = document.getElementById('bc-class')?.value || 'ALL';
  const msgTpl = document.getElementById('bc-msg')?.value || '';
  const listEl = document.getElementById('bc-list');
  if (!listEl) return;

  const targets = appState.students.filter(s => (cls === 'ALL' || s.className === cls) && normalizeWaNumber(s.parentWa));
  if (targets.length === 0) {
    listEl.innerHTML = `<div class="empty-state" style="padding:20px;">Tidak ada siswa dengan nomor WA pada kelas yang dipilih.</div>`;
    return;
  }

  listEl.innerHTML = targets.map(s => {
    const personalized = msgTpl
      .replace(/\[NAMA_SISWA\]/g, s.name)
      .replace(/\[NAMA_ORTU\]/g, s.parentName || 'Bapak/Ibu')
      .replace(/\[KELAS\]/g, s.className || '-');
    const href = buildWaLink(s.parentWa, personalized);
    return `
      <div class="row-between" style="padding:9px 12px;border-bottom:1px solid var(--border);">
        <div>
          <div class="font-bold" style="font-size:13px;">${escapeHtml(s.parentName || 'Orang Tua')} <span class="text-muted" style="font-weight:400;">(Wali ${escapeHtml(s.name)} — ${escapeHtml(s.className)})</span></div>
          <div class="font-mono text-muted" style="font-size:11.5px;">${escapeHtml(formatWaDisplay(s.parentWa))}</div>
        </div>
        <a href="${href}" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-xs">${icon('wa')} Kirim WA</a>
      </div>
    `;
  }).join('');
}

function triggerImportStudentsExcel() {
  const input = document.getElementById('quick-import-student-input');
  if (input) input.click();
}
