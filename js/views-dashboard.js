/* ============================================================================
   views-dashboard.js — Dashboard Utama & Profil Guru / Sekolah
   ============================================================================ */

function renderDashboardView() {
  const p = appState.profile;
  const todayIso = getTodayISO();
  const todayDay = getTodayDayNameID();
  const todaySchedules = appState.schedule
    .filter(s => s.day === todayDay)
    .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

  const todayAttMap = appState.attendance[todayIso] || {};
  let hadirCount = 0, sakitCount = 0, izinCount = 0, alfaCount = 0, telatCount = 0;
  const needAttentionStudents = [];

  appState.students.forEach(st => {
    const rec = todayAttMap[st.id];
    if (rec) {
      if (rec.status === 'H') hadirCount++;
      else if (rec.status === 'S') { sakitCount++; needAttentionStudents.push({ student: st, rec }); }
      else if (rec.status === 'I') { izinCount++; needAttentionStudents.push({ student: st, rec }); }
      else if (rec.status === 'A') { alfaCount++; needAttentionStudents.push({ student: st, rec }); }
      else if (rec.status === 'T') { telatCount++; needAttentionStudents.push({ student: st, rec }); }
    }
  });

  const recordedToday = hadirCount + sakitCount + izinCount + alfaCount + telatCount;
  const attPercentToday = recordedToday > 0 ? Math.round(((hadirCount + telatCount) / recordedToday) * 100) : 0;

  // Hitung siswa remedial pada mata pelajaran utama
  const mainSubj = p.mainSubject || appState.subjects[0] || 'Matematika';
  let gradedCount = 0, sumFinal = 0, remedialList = [];
  appState.students.forEach(st => {
    const g = appState.grades[`${mainSubj}__${st.id}`];
    if (g) {
      const s = calculateGradeSummary(g, mainSubj, st.className);
      if (s.finalScore !== null) {
        gradedCount++;
        sumFinal += s.finalScore;
        if (s.status === 'Remedial') remedialList.push({ student: st, summary: s });
      }
    }
  });
  const avgClassScore = gradedCount > 0 ? (sumFinal / gradedCount).toFixed(1) : '-';

  const pendingTasks = appState.adminChecklist.filter(c => !c.done).slice(0, 4);
  const teacherInitials = typeof getTeacherInitials === 'function' ? getTeacherInitials(p.teacherName) : 'GR';

  return `
    <div class="stack">
      <!-- Hero Banner -->
      <div class="hero-banner">
        <div class="hero-banner-identity">
          <div class="hero-teacher-avatar" onclick="navigateTo('profile')" title="Ubah foto & profil guru">
            ${p.teacherPhoto ? `<img src="${escapeHtml(p.teacherPhoto)}" alt="Foto Guru" />` : `<span>${escapeHtml(teacherInitials)}</span>`}
          </div>
          <div>
            <h2>Selamat Datang, ${escapeHtml(p.teacherName || 'Bapak/Ibu Guru')}</h2>
            <p>
              <strong>${escapeHtml(p.schoolName || 'Lengkapi Nama Sekolah di Profil')}</strong>
              ${p.teacherRole ? ` • ${escapeHtml(p.teacherRole)}` : ''}
              • TA ${escapeHtml(p.academicYear)} (Semester ${escapeHtml(p.semester)})
            </p>
          </div>
        </div>
        <div class="hero-actions">
          <button class="btn btn-white" onclick="navigateTo('attendance')">${icon('checkSquare')} Isi Absensi Hari Ini</button>
          <button class="btn btn-light" onclick="navigateTo('grades')">${icon('award')} Input Nilai</button>
          <button class="btn btn-light" onclick="navigateTo('profile')">${icon('school')} Edit Profil</button>
        </div>
      </div>

      <!-- KPI Cards -->
      <div class="grid-4">
        <div class="stat-card">
          <div>
            <div class="stat-label">Total Siswa Terdaftar</div>
            <div class="stat-value">${appState.students.length}</div>
            <div class="stat-desc">${getUniqueClasses().length} kelas aktif • WA terhubung</div>
          </div>
          <div class="stat-icon teal">${ICONS.users}</div>
        </div>

        <div class="stat-card">
          <div>
            <div class="stat-label">Kehadiran Hari Ini</div>
            <div class="stat-value">${recordedToday > 0 ? `${attPercentToday}%` : 'Belum'}</div>
            <div class="stat-desc">H: ${hadirCount} • S: ${sakitCount} • I: ${izinCount} • A: ${alfaCount} • T: ${telatCount}</div>
          </div>
          <div class="stat-icon green">${ICONS.checkSquare}</div>
        </div>

        <div class="stat-card">
          <div>
            <div class="stat-label">Jadwal Mengajar (${todayDay})</div>
            <div class="stat-value">${todaySchedules.length} <span style="font-size:14px;font-weight:500;color:var(--text-light);">sesi</span></div>
            <div class="stat-desc">Total ${appState.schedule.length} jam mengajar / pekan</div>
          </div>
          <div class="stat-icon indigo">${ICONS.calendar}</div>
        </div>

        <div class="stat-card">
          <div>
            <div class="stat-label">Rata-rata ${escapeHtml(mainSubj)}</div>
            <div class="stat-value">${avgClassScore}</div>
            <div class="stat-desc">KKM ${p.kkm} • ${remedialList.length} siswa perlu remedial</div>
          </div>
          <div class="stat-icon ${remedialList.length > 0 ? 'amber' : 'teal'}">${ICONS.award}</div>
        </div>
      </div>

      <!-- Main Grid -->
      <div class="grid-2">
        <!-- Jadwal Mengajar Hari Ini -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Jadwal Mengajar Hari Ini (${todayDay})</h3>
              <p class="card-subtitle">${formatDateID(todayIso)}</p>
            </div>
            <button class="btn btn-outline btn-xs" onclick="navigateTo('schedule')">Lihat Semua</button>
          </div>
          <div class="card-body" style="padding:0;">
            ${todaySchedules.length === 0 ? `
              <div class="empty-state">
                <p>Tidak ada jadwal mengajar tercatat untuk hari <strong>${todayDay}</strong>.</p>
                <button class="btn btn-outline btn-sm" onclick="navigateTo('schedule')">Kelola Jadwal Mengajar</button>
              </div>
            ` : todaySchedules.map(s => `
              <div class="schedule-slot">
                <div>
                  <span class="slot-time">${escapeHtml(s.startTime)} – ${escapeHtml(s.endTime)} (${escapeHtml(s.period || '-')})</span>
                  <div class="slot-subject">${escapeHtml(s.subject)} — Kelas ${escapeHtml(s.className)}</div>
                  <div class="slot-meta">${escapeHtml(s.room || 'Ruang kelas')} ${s.note ? `• ${escapeHtml(s.note)}` : ''}</div>
                </div>
                <button class="btn btn-primary btn-xs" onclick="quickGoAttendance('${escapeHtml(s.className)}')">Absen</button>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Siswa Tidak Hadir / Terlambat Hari Ini (Langsung WA Ortu) -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Notifikasi Ketidakhadiran Hari Ini</h3>
              <p class="card-subtitle">Kirim informasi ke WhatsApp orang tua dengan 1 klik</p>
            </div>
            <button class="btn btn-outline btn-xs" onclick="navigateTo('attendance')">Buka Absensi</button>
          </div>
          <div class="card-body" style="padding:0;">
            ${needAttentionStudents.length === 0 ? `
              <div class="empty-state">
                <p>${recordedToday === 0 ? 'Absensi hari ini belum diisi.' : 'Semua siswa tercatat hadir hari ini!'}</p>
                <button class="btn btn-primary btn-sm" onclick="navigateTo('attendance')">Buka Absensi Kelas</button>
              </div>
            ` : needAttentionStudents.map(({ student, rec }) => {
              const stInfo = ATTENDANCE_STATUS[rec.status] || { label: rec.status, badge: 'badge-neutral' };
              return `
                <div class="schedule-slot">
                  <div>
                    <div class="row" style="gap:6px;">
                      <span class="slot-subject">${escapeHtml(student.name)}</span>
                      <span class="badge ${stInfo.badge}">${stInfo.label}</span>
                    </div>
                    <div class="slot-meta">Kelas ${escapeHtml(student.className)} • Wali: ${escapeHtml(student.parentName || '-')} ${rec.note ? `• "${escapeHtml(rec.note)}"` : ''}</div>
                  </div>
                  <button class="btn btn-wa btn-xs" onclick="sendAttendanceWa('${student.id}', '${todayIso}', '${rec.status}')">
                    ${icon('wa')} WA Ortu
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- Bottom Grid: Siswa Remedial & Agenda Administrasi -->
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Siswa Perlu Perhatian Nilai (${escapeHtml(mainSubj)})</h3>
              <p class="card-subtitle">Nilai akhir di bawah KKM (${p.kkm})</p>
            </div>
            <button class="btn btn-outline btn-xs" onclick="navigateTo('grades')">Buka Rekap Nilai</button>
          </div>
          <div class="card-body">
            ${remedialList.length === 0 ? `
              <p class="text-muted" style="margin:0;">Semua siswa yang telah dinilai pada mapel ${escapeHtml(mainSubj)} sudah mencapai KKM.</p>
            ` : `
              <div class="stack" style="gap:10px;">
                ${remedialList.map(({ student, summary }) => `
                  <div class="row-between" style="padding:9px 12px;border:1px solid var(--border);border-radius:9px;">
                    <div>
                      <div class="font-bold">${escapeHtml(student.name)} <span class="badge badge-neutral">${escapeHtml(student.className)}</span></div>
                      <div class="text-muted" style="font-size:12px;">Nilai Akhir: <strong style="color:var(--danger);">${summary.finalScore}</strong> (Harian: ${summary.avgDaily ?? '-'}, UTS: ${summary.uts ?? '-'}, UAS: ${summary.uas ?? '-'})</div>
                    </div>
                    <button class="btn btn-wa-soft btn-xs" onclick="sendGradeWa('${student.id}', '${escapeHtml(mainSubj)}')">${icon('wa')} Kabari Ortu</button>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Daftar Tugas Administrasi Guru</h3>
              <p class="card-subtitle">Checklist dokumen & agenda guru</p>
            </div>
            <button class="btn btn-outline btn-xs" onclick="navigateTo('notes')">Kelola Catatan</button>
          </div>
          <div class="card-body">
            ${pendingTasks.length === 0 ? `
              <p class="text-muted" style="margin:0;">Semua tugas administrasi sudah selesai.</p>
            ` : `
              <div class="stack" style="gap:8px;">
                ${pendingTasks.map(item => `
                  <div class="checklist-item">
                    <label class="row" style="cursor:pointer;gap:9px;">
                      <input type="checkbox" ${item.done ? 'checked' : ''} onchange="toggleAdminTask('${item.id}')" />
                      <span class="checklist-text">${escapeHtml(item.title)}</span>
                    </label>
                    <span class="badge badge-warning">${formatShortDateID(item.deadline)}</span>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    </div>
  `;
}

function quickGoAttendance(className) {
  window.attendanceViewState.className = className;
  window.attendanceViewState.date = getTodayISO();
  window.attendanceViewState.tab = 'daily';
  navigateTo('attendance');
}

function sendAttendanceWa(studentId, dateIso, statusCode) {
  const st = appState.students.find(s => s.id === studentId);
  if (!st) return;
  const note = appState.attendance[dateIso]?.[studentId]?.note || '';
  const msg = generateAttendanceWaMessage(st, dateIso, statusCode, note);
  openWaComposer(studentId, msg, 'Kirim Notifikasi Absensi ke WhatsApp Orang Tua');
}

function sendGradeWa(studentId, subject) {
  const st = appState.students.find(s => s.id === studentId);
  if (!st) return;
  const rec = appState.grades[`${subject}__${studentId}`] || {};
  const msg = generateGradeWaMessage(st, subject, rec);
  openWaComposer(studentId, msg, `Kirim Rekap Nilai ${subject} via WhatsApp`);
}

/* ============================================================================
   Profil Guru & Sekolah View (Dengan Foto Guru + Bobot & KKM per Kelas/Mapel)
   ============================================================================ */
window.profileViewState = {
  editingRuleId: '',
  editingStandardId: ''
};

function ensureDefaultStandards() {
  const p = appState.profile;
  if (!Array.isArray(p.defaultStandards) || p.defaultStandards.length === 0) {
    p.defaultStandards = [
      {
        id: 'std_default_1',
        name: 'Standar Umum Utama',
        kkm: Number(p.kkm) || 75,
        weightDaily: Number(p.weightDaily) || 40,
        weightUts: Number(p.weightUts) || 30,
        weightUas: Number(p.weightUas) || 30
      }
    ];
    p.activeStandardId = 'std_default_1';
  }
  if (!p.activeStandardId || !p.defaultStandards.some(s => s.id === p.activeStandardId)) {
    p.activeStandardId = p.defaultStandards[0].id;
  }
  return p.defaultStandards;
}

function renderProfileView() {
  const p = appState.profile;
  if (!Array.isArray(p.gradingRules)) p.gradingRules = [];
  const rules = p.gradingRules;
  const standards = ensureDefaultStandards();
  const initials = typeof getTeacherInitials === 'function' ? getTeacherInitials(p.teacherName) : 'GR';

  const existingClasses = getUniqueClasses();

  const editingStd = window.profileViewState.editingStandardId
    ? standards.find(s => s.id === window.profileViewState.editingStandardId)
    : null;
  const activeStd = standards.find(s => s.id === p.activeStandardId) || standards[0];
  const stdNameVal = editingStd ? editingStd.name : (activeStd?.name || 'Standar Umum Utama');
  const stdKkmVal = editingStd ? editingStd.kkm : (p.kkm ?? 75);
  const stdDailyVal = editingStd ? editingStd.weightDaily : (p.weightDaily ?? 40);
  const stdUtsVal = editingStd ? editingStd.weightUts : (p.weightUts ?? 30);
  const stdUasVal = editingStd ? editingStd.weightUas : (p.weightUas ?? 30);
  const defaultTotal = (Number(stdDailyVal) || 0) + (Number(stdUtsVal) || 0) + (Number(stdUasVal) || 0);

  const editingRule = window.profileViewState.editingRuleId
    ? rules.find(r => r.id === window.profileViewState.editingRuleId)
    : null;
  const ruleClassVal = editingRule ? editingRule.className : '';
  const ruleSubjVal = editingRule ? editingRule.subject : '';
  const ruleKkmVal = editingRule ? editingRule.kkm : (p.kkm ?? 75);
  const ruleDailyVal = editingRule ? editingRule.weightDaily : (p.weightDaily ?? 40);
  const ruleUtsVal = editingRule ? editingRule.weightUts : (p.weightUts ?? 30);
  const ruleUasVal = editingRule ? editingRule.weightUas : (p.weightUas ?? 30);
  const ruleTotal = (Number(ruleDailyVal) || 0) + (Number(ruleUtsVal) || 0) + (Number(ruleUasVal) || 0);

  return `
    <form id="profile-form" class="stack profile-studio" onsubmit="saveProfileForm(event)">
      <!-- Ringkasan Profil Guru & Sekolah -->
      <div class="profile-overview-banner">
        <div class="profile-overview-left">
          <div class="profile-avatar-lg">
            ${p.teacherPhoto
              ? `<img src="${escapeHtml(p.teacherPhoto)}" alt="Foto Guru" />`
              : `<span>${escapeHtml(initials)}</span>`}
          </div>
          <div class="profile-overview-meta">
            <span class="profile-overview-kicker">Profil Guru &amp; Identitas Instansi</span>
            <h2>${escapeHtml(p.teacherName || 'Nama Guru Belum Diisi')}</h2>
            <p>
              <strong>${escapeHtml(p.schoolName || 'Nama Sekolah Belum Diisi')}</strong>
              ${p.teacherRole ? ` • ${escapeHtml(p.teacherRole)}` : ''}
            </p>
            <div class="profile-overview-chips">
              <span class="profile-chip">TA ${escapeHtml(p.academicYear || '-')}</span>
              <span class="profile-chip">Semester ${escapeHtml(p.semester || '-')}</span>
              <span class="profile-chip">Mapel Utama: ${escapeHtml(p.mainSubject || '-')}</span>
              <span class="profile-chip">${rules.length} Aturan KKM Khusus</span>
            </div>
          </div>
        </div>
        <div class="profile-overview-actions">
          <button type="submit" class="btn btn-white">${icon('checkSquare')} Simpan Perubahan</button>
        </div>
      </div>

      <div class="grid-2">
        <!-- Identitas Guru -->
        <div class="card profile-card">
          <div class="card-header">
            <div class="profile-card-head">
              <div class="profile-section-icon teal">${ICONS.users}</div>
              <div>
                <h3 class="card-title">Identitas Guru</h3>
                <p class="card-subtitle">Tampil otomatis pada dashboard, kop laporan belajar, pesan WA, &amp; Excel</p>
              </div>
            </div>
          </div>
          <div class="card-body">
            <!-- Upload Foto Guru -->
            <div class="teacher-photo-uploader">
              <div class="teacher-photo-preview">
                ${p.teacherPhoto
                  ? `<img src="${escapeHtml(p.teacherPhoto)}" alt="Foto Guru" />`
                  : `<span>${escapeHtml(initials)}</span>`}
              </div>
              <div class="teacher-photo-info">
                <div class="teacher-photo-title">Foto Profil Guru</div>
                <div class="teacher-photo-hint">JPG, PNG, atau WebP • otomatis dipotong rapi berbentuk persegi &amp; dikompres</div>
                <div class="row" style="gap:8px;margin-top:9px;">
                  <button type="button" class="btn btn-outline btn-xs" onclick="document.getElementById('prof-photo-input').click()">
                    ${icon('upload')} ${p.teacherPhoto ? 'Ganti Foto' : 'Upload Foto Guru'}
                  </button>
                  ${p.teacherPhoto ? `
                    <button type="button" class="btn btn-danger-soft btn-xs" onclick="removeTeacherPhoto()">
                      ${icon('trash')} Hapus Foto
                    </button>
                  ` : ''}
                </div>
                <input id="prof-photo-input" type="file" accept="image/jpeg,image/png,image/webp" style="display:none;" onchange="handleTeacherPhotoUpload(event)" />
              </div>
            </div>

            <div class="form-grid" style="margin-top:16px;">
              <div class="form-group full">
                <label class="form-label" for="prof-teacherName">Nama Lengkap Guru (beserta Gelar) *</label>
                <input id="prof-teacherName" class="input" required value="${escapeHtml(p.teacherName)}" placeholder="Contoh: Ibu Siti Rahmawati, S.Pd." />
              </div>
              <div class="form-group">
                <label class="form-label" for="prof-teacherNip">NIP / NUPTK</label>
                <input id="prof-teacherNip" class="input" value="${escapeHtml(p.teacherNip)}" placeholder="19880514 201503 2 004" />
              </div>
              <div class="form-group">
                <label class="form-label" for="prof-mainSubject">Mata Pelajaran Utama</label>
                <input id="prof-mainSubject" class="input" value="${escapeHtml(p.mainSubject)}" placeholder="Matematika / Guru Kelas" />
              </div>
              <div class="form-group full">
                <label class="form-label" for="prof-teacherRole">Jabatan / Tugas Tambahan</label>
                <input id="prof-teacherRole" class="input" value="${escapeHtml(p.teacherRole)}" placeholder="Wali Kelas VII-A & Guru Matematika" />
              </div>
              <div class="form-group">
                <label class="form-label" for="prof-academicYear">Tahun Ajaran</label>
                <input id="prof-academicYear" class="input" value="${escapeHtml(p.academicYear)}" placeholder="2026/2027" />
              </div>
              <div class="form-group">
                <label class="form-label" for="prof-semester">Semester Aktif</label>
                <select id="prof-semester" class="select">
                  <option value="Ganjil" ${p.semester === 'Ganjil' ? 'selected' : ''}>Semester Ganjil (1)</option>
                  <option value="Genap" ${p.semester === 'Genap' ? 'selected' : ''}>Semester Genap (2)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <!-- Identitas Sekolah -->
        <div class="card profile-card">
          <div class="card-header">
            <div class="profile-card-head">
              <div class="profile-section-icon indigo">${ICONS.school}</div>
              <div>
                <h3 class="card-title">Identitas Sekolah</h3>
                <p class="card-subtitle">Digunakan untuk Kop Surat Laporan Belajar &amp; dokumen cetak A4</p>
              </div>
            </div>
          </div>
          <div class="card-body">
            <div class="form-grid">
              <div class="form-group full">
                <label class="form-label" for="prof-schoolName">Nama Sekolah *</label>
                <input id="prof-schoolName" class="input" required value="${escapeHtml(p.schoolName)}" placeholder="Contoh: SDN 01 Nusantara / SMPN 1 Harapan" />
              </div>
              <div class="form-group">
                <label class="form-label" for="prof-schoolNpsn">NPSN</label>
                <input id="prof-schoolNpsn" class="input" value="${escapeHtml(p.schoolNpsn)}" placeholder="20219876" />
              </div>
              <div class="form-group">
                <label class="form-label" for="prof-schoolCity">Kota / Kabupaten</label>
                <input id="prof-schoolCity" class="input" value="${escapeHtml(p.schoolCity)}" placeholder="Bandung" />
              </div>
              <div class="form-group full">
                <label class="form-label" for="prof-schoolAddress">Alamat Lengkap Sekolah</label>
                <textarea id="prof-schoolAddress" class="textarea" rows="3" placeholder="Jl. Pendidikan No. 45...">${escapeHtml(p.schoolAddress)}</textarea>
              </div>
              <div class="form-group">
                <label class="form-label" for="prof-principalName">Nama Kepala Sekolah</label>
                <input id="prof-principalName" class="input" value="${escapeHtml(p.principalName)}" placeholder="Drs. H. Ahmad Fauzi, M.Pd." />
              </div>
              <div class="form-group">
                <label class="form-label" for="prof-principalNip">NIP Kepala Sekolah</label>
                <input id="prof-principalNip" class="input" value="${escapeHtml(p.principalNip)}" placeholder="19720810 199802 1 001" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Pengaturan Bobot Penilaian & KKM -->
      <div class="card profile-card">
        <div class="card-header">
          <div class="profile-card-head">
            <div class="profile-section-icon amber">${ICONS.award}</div>
            <div>
              <h3 class="card-title">Pengaturan Bobot Penilaian &amp; KKM</h3>
              <p class="card-subtitle">Atur standar default sekaligus KKM / KKTP &amp; bobot nilai khusus berdasarkan jenjang kelas dan mata pelajaran</p>
            </div>
          </div>
          <span id="default-weight-pill" class="weight-total-pill ${defaultTotal === 100 ? 'ok' : 'warn'}">
            Total Standar: ${defaultTotal}% ${defaultTotal === 100 ? '✓' : '(Harus 100%)'}
          </span>
        </div>

        <div class="card-body stack" style="gap:20px;">
          <!-- Bagian A: Pengaturan Standar Umum (Bisa Tambah, Edit, Pilih & Hapus) -->
          <div class="grading-default-box">
            <div class="row-between" style="margin-bottom:12px;">
              <div class="grading-subhead" style="margin-bottom:0;">
                <strong>1. Standar Umum (Default)</strong>
                <span>Edit standar aktif atau tambahkan beberapa standar penilaian sesuai keinginan Anda, lalu pilih mana yang aktif.</span>
              </div>
              <button type="button" class="btn btn-outline btn-xs" onclick="prepareAddNewStandard()">
                ${icon('plus')} Tambah Standar Baru
              </button>
            </div>

            <!-- Daftar Standar Umum Tersimpan -->
            <div class="default-standards-list">
              ${standards.map(std => {
                const isActive = std.id === p.activeStandardId;
                const isEditingThis = editingStd && editingStd.id === std.id;
                return `
                  <div class="default-std-card ${isActive ? 'active' : ''} ${isEditingThis ? 'editing' : ''}">
                    <div class="default-std-main">
                      <div class="row" style="gap:7px;">
                        <strong>${escapeHtml(std.name)}</strong>
                        ${isActive ? `<span class="badge badge-success">Aktif</span>` : ''}
                        ${isEditingThis ? `<span class="badge badge-indigo">Sedang Diedit</span>` : ''}
                      </div>
                      <div class="default-std-meta">
                        KKM <strong>${escapeHtml(std.kkm)}</strong> • Harian <strong>${escapeHtml(std.weightDaily)}%</strong> • UTS <strong>${escapeHtml(std.weightUts)}%</strong> • UAS <strong>${escapeHtml(std.weightUas)}%</strong>
                      </div>
                    </div>
                    <div class="row" style="gap:6px;">
                      ${!isActive ? `<button type="button" class="btn btn-primary btn-xs" onclick="activateDefaultStandard('${escapeHtml(std.id)}')">Gunakan</button>` : ''}
                      <button type="button" class="btn btn-outline btn-xs" onclick="editDefaultStandard('${escapeHtml(std.id)}')">${icon('edit')} Edit</button>
                      ${standards.length > 1 ? `<button type="button" class="btn btn-danger-soft btn-xs" onclick="deleteDefaultStandard('${escapeHtml(std.id)}')">${icon('trash')}</button>` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            <!-- Form Edit / Tambah Standar Umum -->
            <div class="default-std-editor">
              <div class="default-std-grid">
                <div class="form-group">
                  <label class="form-label" for="prof-stdName">Nama Standar Umum *</label>
                  <input id="prof-stdName" type="text" class="input" value="${escapeHtml(stdNameVal)}" placeholder="Contoh: Standar Kurikulum Merdeka / Standar SD" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="prof-kkm">KKM / KKTP (0–100)</label>
                  <input id="prof-kkm" type="number" min="0" max="100" class="input" value="${escapeHtml(stdKkmVal)}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="prof-wDaily">Harian (%)</label>
                  <input id="prof-wDaily" type="number" min="0" max="100" class="input" value="${escapeHtml(stdDailyVal)}" oninput="updateDefaultWeightTotalBadge()" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="prof-wUts">UTS (%)</label>
                  <input id="prof-wUts" type="number" min="0" max="100" class="input" value="${escapeHtml(stdUtsVal)}" oninput="updateDefaultWeightTotalBadge()" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="prof-wUas">UAS (%)</label>
                  <input id="prof-wUas" type="number" min="0" max="100" class="input" value="${escapeHtml(stdUasVal)}" oninput="updateDefaultWeightTotalBadge()" />
                </div>
              </div>
              <div class="row" style="margin-top:11px;gap:8px;">
                <button type="button" class="btn btn-primary btn-xs" onclick="saveDefaultStandardItem(false)">
                  ${icon('checkSquare')} ${editingStd ? 'Simpan Perubahan Standar' : 'Simpan & Terapkan Standar'}
                </button>
                ${!editingStd ? `
                  <button type="button" class="btn btn-outline btn-xs" onclick="saveDefaultStandardItem(true)">
                    ${icon('plus')} Simpan sebagai Standar Baru
                  </button>
                ` : `
                  <button type="button" class="btn btn-outline btn-xs" onclick="cancelEditDefaultStandard()">Batal Edit</button>
                `}
              </div>
            </div>
          </div>

          <!-- Bagian B: Input Aturan per Jenjang Kelas & Mata Pelajaran (Jenjang/Kelas Bebas Diisi) -->
          <div class="grading-rule-composer">
            <div class="row-between" style="margin-bottom:12px;">
              <div class="grading-subhead" style="margin-bottom:0;">
                <strong>2. Aturan KKM &amp; Bobot per Kelas &amp; Mata Pelajaran</strong>
                <span>Ketik bebas nama jenjang/kelas dan mata pelajaran sesuai kebutuhan Anda (contoh: <em>Kelas 1A</em>, <em>VII-A</em>, <em>X IPA 2</em>, atau <em>Semua Kelas</em>).</span>
              </div>
              <span id="rule-weight-pill" class="weight-total-pill ${ruleTotal === 100 ? 'ok' : 'warn'}">
                Total Bobot: ${ruleTotal}% ${ruleTotal === 100 ? '✓' : '(Harus 100%)'}
              </span>
            </div>

            <div class="grading-rule-grid">
              <div class="form-group">
                <label class="form-label" for="rule-className">Jenjang / Kelas (Bebas Diisi) *</label>
                <input id="rule-className" type="text" class="input" autocomplete="off" value="${escapeHtml(ruleClassVal)}" placeholder="Ketik bebas: Kelas 4 SD, VII-A, X IPA 1..." />
              </div>
              <div class="form-group">
                <label class="form-label" for="rule-subject">Mata Pelajaran *</label>
                <input id="rule-subject" type="text" class="input" autocomplete="off" value="${escapeHtml(ruleSubjVal)}" placeholder="Ketik bebas: Matematika, IPA, PJOK..." />
              </div>
              <div class="form-group">
                <label class="form-label" for="rule-kkm">KKM / KKTP</label>
                <input id="rule-kkm" type="number" min="0" max="100" class="input" value="${escapeHtml(ruleKkmVal)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="rule-wDaily">Harian (%)</label>
                <input id="rule-wDaily" type="number" min="0" max="100" class="input" value="${escapeHtml(ruleDailyVal)}" oninput="updateRuleWeightTotalBadge()" />
              </div>
              <div class="form-group">
                <label class="form-label" for="rule-wUts">UTS (%)</label>
                <input id="rule-wUts" type="number" min="0" max="100" class="input" value="${escapeHtml(ruleUtsVal)}" oninput="updateRuleWeightTotalBadge()" />
              </div>
              <div class="form-group">
                <label class="form-label" for="rule-wUas">UAS (%)</label>
                <input id="rule-wUas" type="number" min="0" max="100" class="input" value="${escapeHtml(ruleUasVal)}" oninput="updateRuleWeightTotalBadge()" />
              </div>
            </div>

            ${existingClasses.length > 0 ? `
              <div class="quick-fill-row">
                <span class="quick-fill-label">Isi cepat kelas (opsional):</span>
                <button type="button" class="quick-fill-chip" onclick="fillRuleClassInput('Semua Kelas')">Semua Kelas</button>
                ${existingClasses.slice(0, 6).map(c => `<button type="button" class="quick-fill-chip" onclick="fillRuleClassInput('${escapeHtml(c)}')">${escapeHtml(c)}</button>`).join('')}
              </div>
            ` : ''}

            <div class="row" style="margin-top:12px;gap:8px;">
              <button type="button" class="btn btn-primary btn-sm" onclick="saveGradingRuleItem()">
                ${icon(editingRule ? 'checkSquare' : 'plus')} ${editingRule ? 'Simpan Perubahan Aturan' : 'Tambah Aturan Kelas & Mapel'}
              </button>
              ${editingRule ? `
                <button type="button" class="btn btn-outline btn-sm" onclick="cancelEditGradingRule()">Batal Edit</button>
              ` : ''}
            </div>
          </div>

          <!-- Daftar Aturan Tersimpan -->
          <div>
            <div class="row-between" style="margin-bottom:10px;">
              <div class="font-bold" style="font-size:13.5px;">Daftar Aturan KKM &amp; Bobot per Kelas &amp; Mapel (${rules.length})</div>
              <span class="form-hint">Otomatis aktif di menu Rekap Nilai, Rapor A4, &amp; Export Excel</span>
            </div>

            ${rules.length === 0 ? `
              <div class="grading-empty-box">
                Belum ada aturan khusus per kelas &amp; mata pelajaran. Semua mapel saat ini menggunakan <strong>Standar Umum (KKM ${escapeHtml(p.kkm)}, Bobot ${escapeHtml(p.weightDaily)}/${escapeHtml(p.weightUts)}/${escapeHtml(p.weightUas)}%)</strong>.
              </div>
            ` : `
              <div class="table-wrap grading-rules-table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Jenjang / Kelas</th>
                      <th>Mata Pelajaran</th>
                      <th class="text-center">KKM / KKTP</th>
                      <th class="text-center">Harian</th>
                      <th class="text-center">UTS</th>
                      <th class="text-center">UAS</th>
                      <th class="text-center">Total</th>
                      <th class="text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rules.map(r => {
                      const tot = (Number(r.weightDaily) || 0) + (Number(r.weightUts) || 0) + (Number(r.weightUas) || 0);
                      const isEditing = editingRule && editingRule.id === r.id;
                      return `
                        <tr class="${isEditing ? 'row-editing' : ''}">
                          <td><span class="badge badge-indigo">${escapeHtml(r.className || 'Semua Kelas')}</span></td>
                          <td><strong>${escapeHtml(r.subject)}</strong></td>
                          <td class="text-center"><span class="badge badge-teal">${escapeHtml(r.kkm)}</span></td>
                          <td class="text-center">${escapeHtml(r.weightDaily)}%</td>
                          <td class="text-center">${escapeHtml(r.weightUts)}%</td>
                          <td class="text-center">${escapeHtml(r.weightUas)}%</td>
                          <td class="text-center"><span class="badge ${tot === 100 ? 'badge-success' : 'badge-warning'}">${tot}%</span></td>
                          <td class="text-right">
                            <div class="row" style="justify-content:flex-end;gap:6px;">
                              <button type="button" class="btn btn-outline btn-xs" onclick="editGradingRuleItem('${escapeHtml(r.id)}')">${icon('edit')} Edit</button>
                              <button type="button" class="btn btn-danger-soft btn-xs" onclick="deleteGradingRuleItem('${escapeHtml(r.id)}')">${icon('trash')} Hapus</button>
                            </div>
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

      <!-- Bar Simpan Bawah -->
      <div class="profile-save-bar">
        <div class="text-muted" style="font-size:13px;">
          Semua perubahan profil, foto guru, serta bobot &amp; KKM otomatis diterapkan ke seluruh modul aplikasi.
        </div>
        <button type="submit" class="btn btn-primary portal-btn-lg">${icon('checkSquare')} Simpan Profil Guru &amp; Sekolah</button>
      </div>
    </form>
  `;
}

function syncDraftProfileInputsFromDom() {
  const getVal = id => document.getElementById(id)?.value;
  if (getVal('prof-teacherName') !== undefined) appState.profile.teacherName = getVal('prof-teacherName').trim();
  if (getVal('prof-teacherNip') !== undefined) appState.profile.teacherNip = getVal('prof-teacherNip').trim();
  if (getVal('prof-teacherRole') !== undefined) appState.profile.teacherRole = getVal('prof-teacherRole').trim();
  if (getVal('prof-mainSubject') !== undefined) appState.profile.mainSubject = getVal('prof-mainSubject').trim() || appState.profile.mainSubject;
  if (getVal('prof-schoolName') !== undefined) appState.profile.schoolName = getVal('prof-schoolName').trim();
  if (getVal('prof-schoolNpsn') !== undefined) appState.profile.schoolNpsn = getVal('prof-schoolNpsn').trim();
  if (getVal('prof-schoolAddress') !== undefined) appState.profile.schoolAddress = getVal('prof-schoolAddress').trim();
  if (getVal('prof-schoolCity') !== undefined) appState.profile.schoolCity = getVal('prof-schoolCity').trim();
  if (getVal('prof-principalName') !== undefined) appState.profile.principalName = getVal('prof-principalName').trim();
  if (getVal('prof-principalNip') !== undefined) appState.profile.principalNip = getVal('prof-principalNip').trim();
  if (getVal('prof-academicYear') !== undefined) appState.profile.academicYear = getVal('prof-academicYear').trim();
  if (getVal('prof-semester') !== undefined) appState.profile.semester = getVal('prof-semester');
  if (getVal('prof-kkm') !== undefined) appState.profile.kkm = Number(getVal('prof-kkm')) || 75;
  if (getVal('prof-wDaily') !== undefined) appState.profile.weightDaily = Number(getVal('prof-wDaily')) || 0;
  if (getVal('prof-wUts') !== undefined) appState.profile.weightUts = Number(getVal('prof-wUts')) || 0;
  if (getVal('prof-wUas') !== undefined) appState.profile.weightUas = Number(getVal('prof-wUas')) || 0;
}

function updateDefaultWeightTotalBadge() {
  const pill = document.getElementById('default-weight-pill');
  if (!pill) return;
  const total =
    (Number(document.getElementById('prof-wDaily')?.value) || 0) +
    (Number(document.getElementById('prof-wUts')?.value) || 0) +
    (Number(document.getElementById('prof-wUas')?.value) || 0);
  pill.className = `weight-total-pill ${total === 100 ? 'ok' : 'warn'}`;
  pill.textContent = `Total Standar: ${total}% ${total === 100 ? '✓' : '(Harus 100%)'}`;
}

function updateRuleWeightTotalBadge() {
  const pill = document.getElementById('rule-weight-pill');
  if (!pill) return;
  const total =
    (Number(document.getElementById('rule-wDaily')?.value) || 0) +
    (Number(document.getElementById('rule-wUts')?.value) || 0) +
    (Number(document.getElementById('rule-wUas')?.value) || 0);
  pill.className = `weight-total-pill ${total === 100 ? 'ok' : 'warn'}`;
  pill.textContent = `Total Bobot: ${total}% ${total === 100 ? '✓' : '(Harus 100%)'}`;
}

function handleTeacherPhotoUpload(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    showToast('Mohon pilih file gambar (JPG, PNG, atau WebP).', 'error');
    return;
  }
  syncDraftProfileInputsFromDom();
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 280;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        appState.profile.teacherPhoto = canvas.toDataURL('image/jpeg', 0.84);
      } catch (err) {
        appState.profile.teacherPhoto = String(reader.result || '');
      }
      saveState();
      showToast('Foto profil guru berhasil diperbarui!', 'success');
      renderCurrentView();
    };
    img.onerror = () => showToast('Gagal memproses file gambar.', 'error');
    img.src = String(reader.result || '');
  };
  reader.readAsDataURL(file);
}

function removeTeacherPhoto() {
  syncDraftProfileInputsFromDom();
  appState.profile.teacherPhoto = '';
  saveState();
  showToast('Foto profil guru dihapus.', 'info');
  renderCurrentView();
}

function fillRuleClassInput(val) {
  const input = document.getElementById('rule-className');
  if (input) {
    input.value = val;
    input.focus();
  }
}

function prepareAddNewStandard() {
  syncDraftProfileInputsFromDom();
  window.profileViewState.editingStandardId = '';
  renderCurrentView();
  setTimeout(() => {
    const nameEl = document.getElementById('prof-stdName');
    if (nameEl) {
      nameEl.value = '';
      nameEl.placeholder = 'Ketik nama standar baru (mis. Standar Kelas Atas / Praktik)';
      nameEl.focus();
    }
  }, 30);
}

function activateDefaultStandard(stdId) {
  syncDraftProfileInputsFromDom();
  const standards = ensureDefaultStandards();
  const found = standards.find(s => s.id === stdId);
  if (!found) return;
  appState.profile.activeStandardId = found.id;
  appState.profile.kkm = found.kkm;
  appState.profile.weightDaily = found.weightDaily;
  appState.profile.weightUts = found.weightUts;
  appState.profile.weightUas = found.weightUas;
  window.profileViewState.editingStandardId = '';
  saveState();
  showToast(`Standar Umum "${found.name}" diaktifkan!`, 'success');
  renderCurrentView();
}

function editDefaultStandard(stdId) {
  syncDraftProfileInputsFromDom();
  window.profileViewState.editingStandardId = stdId;
  renderCurrentView();
  setTimeout(() => document.getElementById('prof-stdName')?.focus(), 30);
}

function cancelEditDefaultStandard() {
  syncDraftProfileInputsFromDom();
  window.profileViewState.editingStandardId = '';
  renderCurrentView();
}

function deleteDefaultStandard(stdId) {
  syncDraftProfileInputsFromDom();
  const standards = ensureDefaultStandards();
  if (standards.length <= 1) {
    showToast('Minimal harus ada 1 Standar Umum.', 'error');
    return;
  }
  appState.profile.defaultStandards = standards.filter(s => s.id !== stdId);
  if (appState.profile.activeStandardId === stdId) {
    const first = appState.profile.defaultStandards[0];
    appState.profile.activeStandardId = first.id;
    appState.profile.kkm = first.kkm;
    appState.profile.weightDaily = first.weightDaily;
    appState.profile.weightUts = first.weightUts;
    appState.profile.weightUas = first.weightUas;
  }
  if (window.profileViewState.editingStandardId === stdId) {
    window.profileViewState.editingStandardId = '';
  }
  saveState();
  showToast('Standar Umum dihapus.', 'info');
  renderCurrentView();
}

function saveDefaultStandardItem(forceCreateNew = false) {
  syncDraftProfileInputsFromDom();
  const standards = ensureDefaultStandards();
  const name = (document.getElementById('prof-stdName')?.value || '').trim();
  const kkm = Number(document.getElementById('prof-kkm')?.value);
  const weightDaily = Number(document.getElementById('prof-wDaily')?.value);
  const weightUts = Number(document.getElementById('prof-wUts')?.value);
  const weightUas = Number(document.getElementById('prof-wUas')?.value);

  if (!name) {
    showToast('Mohon isi Nama Standar Umum terlebih dahulu.', 'error');
    document.getElementById('prof-stdName')?.focus();
    return;
  }
  if (Number.isNaN(kkm) || kkm < 0 || kkm > 100) {
    showToast('Nilai KKM / KKTP harus antara 0 sampai 100.', 'error');
    return;
  }
  const total = (weightDaily || 0) + (weightUts || 0) + (weightUas || 0);
  if (total !== 100) {
    showToast(`Total bobot Harian + UTS + UAS saat ini ${total}%. Pastikan totalnya tepat 100%.`, 'error');
    return;
  }

  if (forceCreateNew) {
    const newStd = { id: generateId('std'), name, kkm, weightDaily, weightUts, weightUas };
    standards.push(newStd);
    appState.profile.activeStandardId = newStd.id;
    appState.profile.kkm = kkm;
    appState.profile.weightDaily = weightDaily;
    appState.profile.weightUts = weightUts;
    appState.profile.weightUas = weightUas;
    window.profileViewState.editingStandardId = '';
    saveState();
    showToast(`Standar Umum baru "${name}" berhasil ditambahkan & diaktifkan!`, 'success');
    renderCurrentView();
    return;
  }

  const targetId = window.profileViewState.editingStandardId || appState.profile.activeStandardId;
  const idx = standards.findIndex(s => s.id === targetId);
  if (idx >= 0) {
    standards[idx] = { ...standards[idx], name, kkm, weightDaily, weightUts, weightUas };
    if (standards[idx].id === appState.profile.activeStandardId) {
      appState.profile.kkm = kkm;
      appState.profile.weightDaily = weightDaily;
      appState.profile.weightUts = weightUts;
      appState.profile.weightUas = weightUas;
    }
  } else {
    const newStd = { id: generateId('std'), name, kkm, weightDaily, weightUts, weightUas };
    standards.push(newStd);
    appState.profile.activeStandardId = newStd.id;
    appState.profile.kkm = kkm;
    appState.profile.weightDaily = weightDaily;
    appState.profile.weightUts = weightUts;
    appState.profile.weightUas = weightUas;
  }
  window.profileViewState.editingStandardId = '';
  saveState();
  showToast(`Standar Umum "${name}" berhasil disimpan!`, 'success');
  renderCurrentView();
}

function saveGradingRuleItem() {
  syncDraftProfileInputsFromDom();
  const className = (document.getElementById('rule-className')?.value || '').trim() || 'Semua Kelas';
  const subject = (document.getElementById('rule-subject')?.value || '').trim();
  const kkm = Number(document.getElementById('rule-kkm')?.value);
  const weightDaily = Number(document.getElementById('rule-wDaily')?.value);
  const weightUts = Number(document.getElementById('rule-wUts')?.value);
  const weightUas = Number(document.getElementById('rule-wUas')?.value);

  if (!subject) {
    showToast('Mohon isi nama Mata Pelajaran terlebih dahulu.', 'error');
    document.getElementById('rule-subject')?.focus();
    return;
  }
  if (Number.isNaN(kkm) || kkm < 0 || kkm > 100) {
    showToast('Nilai KKM / KKTP harus berada di antara 0 sampai 100.', 'error');
    return;
  }
  const totalWeight = (weightDaily || 0) + (weightUts || 0) + (weightUas || 0);
  if (totalWeight !== 100) {
    showToast(`Total bobot Harian + UTS + UAS saat ini ${totalWeight}%. Mohon pastikan totalnya tepat 100%.`, 'error');
    return;
  }

  if (!Array.isArray(appState.profile.gradingRules)) appState.profile.gradingRules = [];
  const rules = appState.profile.gradingRules;

  if (window.profileViewState.editingRuleId) {
    const idx = rules.findIndex(r => r.id === window.profileViewState.editingRuleId);
    if (idx >= 0) {
      rules[idx] = { ...rules[idx], className, subject, kkm, weightDaily, weightUts, weightUas };
    }
    window.profileViewState.editingRuleId = '';
    showToast(`Aturan KKM & bobot ${className} — ${subject} berhasil diperbarui!`, 'success');
  } else {
    const dupIdx = rules.findIndex(r =>
      String(r.className || '').trim().toLowerCase() === className.toLowerCase() &&
      String(r.subject || '').trim().toLowerCase() === subject.toLowerCase()
    );
    if (dupIdx >= 0) {
      rules[dupIdx] = { ...rules[dupIdx], className, subject, kkm, weightDaily, weightUts, weightUas };
      showToast(`Aturan ${className} — ${subject} diperbarui!`, 'success');
    } else {
      rules.push({
        id: generateId('rule'),
        className,
        subject,
        kkm,
        weightDaily,
        weightUts,
        weightUas
      });
      showToast(`Aturan KKM & bobot ${className} — ${subject} berhasil ditambahkan!`, 'success');
    }
  }

  if (subject && !appState.subjects.includes(subject)) {
    appState.subjects.push(subject);
  }
  saveState();
  renderCurrentView();
}

function editGradingRuleItem(ruleId) {
  syncDraftProfileInputsFromDom();
  window.profileViewState.editingRuleId = ruleId;
  renderCurrentView();
  setTimeout(() => {
    document.getElementById('rule-className')?.focus();
  }, 30);
}

function cancelEditGradingRule() {
  syncDraftProfileInputsFromDom();
  window.profileViewState.editingRuleId = '';
  renderCurrentView();
}

function deleteGradingRuleItem(ruleId) {
  syncDraftProfileInputsFromDom();
  if (!Array.isArray(appState.profile.gradingRules)) return;
  appState.profile.gradingRules = appState.profile.gradingRules.filter(r => r.id !== ruleId);
  if (window.profileViewState.editingRuleId === ruleId) {
    window.profileViewState.editingRuleId = '';
  }
  saveState();
  showToast('Aturan KKM & bobot dihapus.', 'info');
  renderCurrentView();
}

function saveProfileForm(e) {
  e.preventDefault();
  const mainSubj = document.getElementById('prof-mainSubject').value.trim();
  const wDaily = Number(document.getElementById('prof-wDaily').value);
  const wUts = Number(document.getElementById('prof-wUts').value);
  const wUas = Number(document.getElementById('prof-wUas').value);
  const totalDefault = (wDaily || 0) + (wUts || 0) + (wUas || 0);
  if (totalDefault !== 100) {
    showToast(`Total Bobot Standar (Harian + UTS + UAS) saat ini ${totalDefault}%. Pastikan totalnya 100%.`, 'error');
    return;
  }

  const kkmVal = Number(document.getElementById('prof-kkm').value) || 75;
  const stdNameVal = (document.getElementById('prof-stdName')?.value || '').trim();
  const standards = ensureDefaultStandards();
  const activeIdx = standards.findIndex(s => s.id === appState.profile.activeStandardId);
  if (activeIdx >= 0 && !window.profileViewState.editingStandardId) {
    standards[activeIdx] = {
      ...standards[activeIdx],
      name: stdNameVal || standards[activeIdx].name,
      kkm: kkmVal,
      weightDaily: wDaily,
      weightUts: wUts,
      weightUas: wUas
    };
  }

  appState.profile = {
    ...appState.profile,
    teacherName: document.getElementById('prof-teacherName').value.trim(),
    teacherNip: document.getElementById('prof-teacherNip').value.trim(),
    teacherRole: document.getElementById('prof-teacherRole').value.trim(),
    teacherPhoto: appState.profile.teacherPhoto || '',
    mainSubject: mainSubj || 'Matematika',
    schoolName: document.getElementById('prof-schoolName').value.trim(),
    schoolNpsn: document.getElementById('prof-schoolNpsn').value.trim(),
    schoolAddress: document.getElementById('prof-schoolAddress').value.trim(),
    schoolCity: document.getElementById('prof-schoolCity').value.trim(),
    principalName: document.getElementById('prof-principalName').value.trim(),
    principalNip: document.getElementById('prof-principalNip').value.trim(),
    academicYear: document.getElementById('prof-academicYear').value.trim(),
    semester: document.getElementById('prof-semester').value,
    kkm: kkmVal,
    weightDaily: wDaily,
    weightUts: wUts,
    weightUas: wUas,
    defaultStandards: standards,
    gradingRules: Array.isArray(appState.profile.gradingRules) ? appState.profile.gradingRules : []
  };
  if (mainSubj && !appState.subjects.includes(mainSubj)) {
    appState.subjects.unshift(mainSubj);
  }
  saveState();
  if (typeof syncTeacherProfileToAdmin === 'function') {
    syncTeacherProfileToAdmin(appState.profile);
  }
  showToast('Profil Guru & Sekolah berhasil disimpan!', 'success');
  renderCurrentView();
}
