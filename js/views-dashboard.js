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
      const s = calculateGradeSummary(g);
      if (s.finalScore !== null) {
        gradedCount++;
        sumFinal += s.finalScore;
        if (s.status === 'Remedial') remedialList.push({ student: st, summary: s });
      }
    }
  });
  const avgClassScore = gradedCount > 0 ? (sumFinal / gradedCount).toFixed(1) : '-';

  const pendingTasks = appState.adminChecklist.filter(c => !c.done).slice(0, 4);

  return `
    <div class="stack">
      <!-- Hero Banner -->
      <div class="hero-banner">
        <div>
          <h2>Selamat Datang, ${escapeHtml(p.teacherName || 'Bapak/Ibu Guru')}</h2>
          <p>
            <strong>${escapeHtml(p.schoolName || 'Lengkapi Nama Sekolah di Profil')}</strong>
            ${p.teacherRole ? ` • ${escapeHtml(p.teacherRole)}` : ''}
            • TA ${escapeHtml(p.academicYear)} (Semester ${escapeHtml(p.semester)})
          </p>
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
   Profil Guru & Sekolah View
   ============================================================================ */
function renderProfileView() {
  const p = appState.profile;
  return `
    <form id="profile-form" class="stack" onsubmit="saveProfileForm(event)">
      <div class="grid-2">
        <!-- Identitas Guru -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Identitas Guru</h3>
              <p class="card-subtitle">Akan tampil otomatis pada kop laporan belajar, pesan WA, & file Excel</p>
            </div>
          </div>
          <div class="card-body">
            <div class="form-grid">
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
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Identitas Sekolah</h3>
              <p class="card-subtitle">Digunakan untuk Kop Surat Laporan Belajar & dokumen cetak A4</p>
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
                <textarea id="prof-schoolAddress" class="textarea" rows="2" placeholder="Jl. Pendidikan No. 45...">${escapeHtml(p.schoolAddress)}</textarea>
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

      <!-- Pengaturan Penilaian -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Pengaturan Bobot Penilaian &amp; KKM</h3>
            <p class="card-subtitle">Otomatis digunakan untuk menghitung Nilai Akhir & status ketuntasan di menu Rekap Nilai</p>
          </div>
        </div>
        <div class="card-body">
          <div class="form-grid-3" style="grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));">
            <div class="form-group">
              <label class="form-label" for="prof-kkm">KKM / KKTP (0–100)</label>
              <input id="prof-kkm" type="number" min="0" max="100" class="input" value="${escapeHtml(p.kkm)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-wDaily">Bobot Nilai Harian (%)</label>
              <input id="prof-wDaily" type="number" min="0" max="100" class="input" value="${escapeHtml(p.weightDaily)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-wUts">Bobot Nilai UTS (%)</label>
              <input id="prof-wUts" type="number" min="0" max="100" class="input" value="${escapeHtml(p.weightUts)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-wUas">Bobot Nilai UAS (%)</label>
              <input id="prof-wUas" type="number" min="0" max="100" class="input" value="${escapeHtml(p.weightUas)}" />
            </div>
          </div>
          <div class="form-hint" style="margin-top:8px;">Pastikan total bobot Harian + UTS + UAS = 100% (contoh standar: 40% + 30% + 30%).</div>
        </div>
      </div>

      <div class="row-between">
        <div class="text-muted" style="font-size:12.5px;">Semua perubahan langsung disimpan di perangkat Anda.</div>
        <button type="submit" class="btn btn-primary">${icon('checkSquare')} Simpan Profil Guru &amp; Sekolah</button>
      </div>
    </form>
  `;
}

function saveProfileForm(e) {
  e.preventDefault();
  const mainSubj = document.getElementById('prof-mainSubject').value.trim();
  appState.profile = {
    teacherName: document.getElementById('prof-teacherName').value.trim(),
    teacherNip: document.getElementById('prof-teacherNip').value.trim(),
    teacherRole: document.getElementById('prof-teacherRole').value.trim(),
    mainSubject: mainSubj || 'Matematika',
    schoolName: document.getElementById('prof-schoolName').value.trim(),
    schoolNpsn: document.getElementById('prof-schoolNpsn').value.trim(),
    schoolAddress: document.getElementById('prof-schoolAddress').value.trim(),
    schoolCity: document.getElementById('prof-schoolCity').value.trim(),
    principalName: document.getElementById('prof-principalName').value.trim(),
    principalNip: document.getElementById('prof-principalNip').value.trim(),
    academicYear: document.getElementById('prof-academicYear').value.trim(),
    semester: document.getElementById('prof-semester').value,
    kkm: Number(document.getElementById('prof-kkm').value) || 75,
    weightDaily: Number(document.getElementById('prof-wDaily').value) || 40,
    weightUts: Number(document.getElementById('prof-wUts').value) || 30,
    weightUas: Number(document.getElementById('prof-wUas').value) || 30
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
