/* ============================================================================
   views-attendance.js — Absensi Harian Kelas & Rekap Bulanan / Semester
   ============================================================================ */

window.attendanceViewState = {
  tab: 'daily',
  date: getTodayISO(),
  className: 'ALL',
  month: '',
  exactDate: '',
  startDate: '',
  endDate: ''
};

function getRecapFilterInfo() {
  const st = window.attendanceViewState;
  const exactDate = st.exactDate || '';
  if (exactDate) {
    return {
      month: '',
      exactDate,
      startDate: exactDate,
      endDate: exactDate,
      label: formatDateID(exactDate)
    };
  }
  let startDate = st.startDate || '';
  let endDate = st.endDate || '';
  if (startDate && endDate && startDate > endDate) {
    const tmp = startDate;
    startDate = endDate;
    endDate = tmp;
  }
  const month = (startDate || endDate) ? '' : (st.month || '');
  let label = 'Seluruh Semester';
  if (startDate && endDate) {
    label = startDate === endDate
      ? formatDateID(startDate)
      : `${formatShortDateID(startDate)} s/d ${formatShortDateID(endDate)}`;
  } else if (startDate) {
    label = `Mulai ${formatShortDateID(startDate)}`;
  } else if (endDate) {
    label = `Sampai ${formatShortDateID(endDate)}`;
  } else if (month) {
    label = `Bulan ${month}`;
  }
  return { month, exactDate: '', startDate, endDate, label };
}

function setRecapDateRange(field, val) {
  window.attendanceViewState[field] = val || '';
  if (val) {
    window.attendanceViewState.exactDate = '';
    window.attendanceViewState.month = '';
  }
  renderCurrentView();
}

function setRecapExactDate(val) {
  window.attendanceViewState.exactDate = val || '';
  if (val) {
    window.attendanceViewState.startDate = '';
    window.attendanceViewState.endDate = '';
    window.attendanceViewState.month = '';
  }
  renderCurrentView();
}

function clearRecapDateFilters() {
  window.attendanceViewState.exactDate = '';
  window.attendanceViewState.month = '';
  window.attendanceViewState.startDate = '';
  window.attendanceViewState.endDate = '';
  renderCurrentView();
}

function renderAttendanceView() {
  const st = window.attendanceViewState;
  const classes = getUniqueClasses();

  return `
    <div class="stack">
      <div class="tabs">
        <button class="tab-btn ${st.tab === 'daily' ? 'active' : ''}" onclick="if(typeof stopFaceScanner==='function')stopFaceScanner(false); window.attendanceViewState.tab='daily'; renderCurrentView();">
          ${icon('checkSquare')} Input Absensi Harian
        </button>
        <button class="tab-btn ${st.tab === 'face' ? 'active' : ''}" onclick="window.attendanceViewState.tab='face'; renderCurrentView();">
          ${icon('camera')} Scan Wajah Siswa
        </button>
        <button class="tab-btn ${st.tab === 'recap' ? 'active' : ''}" onclick="if(typeof stopFaceScanner==='function')stopFaceScanner(false); window.attendanceViewState.tab='recap'; renderCurrentView();">
          ${icon('fileText')} Rekap Absensi Bulanan / Semester
        </button>
      </div>

      ${st.tab === 'daily'
        ? renderDailyAttendanceTab(classes)
        : st.tab === 'face'
          ? renderFaceAttendanceTab(classes)
          : renderRecapAttendanceTab(classes)}
    </div>
  `;
}

function renderDailyAttendanceTab(classes) {
  const st = window.attendanceViewState;
  const dateMap = appState.attendance[st.date] || {};
  const list = appState.students.filter(s => st.className === 'ALL' || s.className === st.className);

  const summary = { H: 0, S: 0, I: 0, A: 0, T: 0, none: 0 };
  list.forEach(s => {
    const code = dateMap[s.id]?.status;
    if (code && summary[code] !== undefined) summary[code]++;
    else summary.none++;
  });

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Absensi Harian — ${formatDateID(st.date)}</h3>
          <p class="card-subtitle">Hadir: ${summary.H} • Sakit: ${summary.S} • Izin: ${summary.I} • Alfa: ${summary.A} • Terlambat: ${summary.T} ${summary.none > 0 ? `• Belum diisi: ${summary.none}` : ''}</p>
        </div>
        <div class="row">
          <button class="btn btn-primary btn-sm" onclick="markAllPresent('${st.date}', '${escapeHtml(st.className)}')">${icon('checkSquare')} Tandai Semua Hadir</button>
          <button class="btn btn-excel btn-sm" onclick="exportAttendanceToExcel()">${icon('sheet')} Export Excel</button>
        </div>
      </div>

      <div class="card-body">
        <div class="toolbar">
          <div class="toolbar-group">
            <label class="form-label" style="margin-right:2px;">Tanggal:</label>
            <input type="date" class="input input-sm" style="width:auto;" value="${st.date}" onchange="window.attendanceViewState.date=this.value; renderCurrentView();" />
            <select class="select select-sm" style="width:auto;" onchange="window.attendanceViewState.className=this.value; renderCurrentView();">
              <option value="ALL" ${st.className === 'ALL' ? 'selected' : ''}>Semua Kelas</option>
              ${classes.map(c => `<option value="${escapeHtml(c)}" ${st.className === c ? 'selected' : ''}>Kelas ${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
          <div class="row" style="gap:6px;font-size:12px;">
            <span class="badge badge-success">H = Hadir</span>
            <span class="badge badge-info">S = Sakit</span>
            <span class="badge badge-warning">I = Izin</span>
            <span class="badge badge-danger">A = Alfa</span>
            <span class="badge badge-indigo">T = Terlambat</span>
          </div>
        </div>

        ${list.length === 0 ? `
          <div class="empty-state">
            <h4>Belum ada siswa di kelas ini</h4>
            <p>Silakan tambahkan siswa di menu Data Siswa terlebih dahulu.</p>
            <button class="btn btn-primary btn-sm" onclick="navigateTo('students')">Buka Data Siswa</button>
          </div>
        ` : `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th style="width:40px;" class="text-center">No</th>
                  <th>Nama Siswa</th>
                  <th>Kelas</th>
                  <th>Status Kehadiran</th>
                  <th>Keterangan / Alasan</th>
                  <th class="text-right">Hubungi Wali Murid</th>
                </tr>
              </thead>
              <tbody>
                ${list.map((s, idx) => {
                  const rec = dateMap[s.id] || { status: '', note: '' };
                  const codes = ['H', 'S', 'I', 'A', 'T'];
                  const isAlert = rec.status && rec.status !== 'H';
                  return `
                    <tr>
                      <td class="text-center text-muted">${idx + 1}</td>
                      <td>
                        <div class="font-bold">${escapeHtml(s.name)}</div>
                        <div class="text-muted" style="font-size:11.5px;">Wali: ${escapeHtml(s.parentName || '-')}</div>
                      </td>
                      <td><span class="badge badge-teal">${escapeHtml(s.className)}</span></td>
                      <td>
                        <div class="att-group">
                          ${codes.map(c => `
                            <button type="button"
                              class="att-pill ${rec.status === c ? `active-${c}` : ''}"
                              title="${ATTENDANCE_STATUS[c].label}"
                              onclick="setAttendanceStatus('${st.date}', '${s.id}', '${c}')">${c}</button>
                          `).join('')}
                        </div>
                      </td>
                      <td>
                        <input type="text" class="input input-sm" style="min-width:170px;"
                          placeholder="Tulis keterangan..."
                          value="${escapeHtml(rec.note || '')}"
                          onchange="setAttendanceNote('${st.date}', '${s.id}', this.value)" />
                      </td>
                      <td class="text-right">
                        ${isAlert ? `
                          <button class="btn btn-wa btn-xs" onclick="sendAttendanceWa('${s.id}', '${st.date}', '${rec.status}')">
                            ${icon('wa')} Kirim Info ${ATTENDANCE_STATUS[rec.status].label}
                          </button>
                        ` : `
                          <button class="btn btn-outline btn-xs" onclick="openWaComposer('${s.id}')">${icon('wa')} Chat</button>
                        `}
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
  `;
}

function setAttendanceStatus(dateIso, studentId, statusCode) {
  if (!appState.attendance[dateIso]) appState.attendance[dateIso] = {};
  const prev = appState.attendance[dateIso][studentId] || { note: '' };
  appState.attendance[dateIso][studentId] = { ...prev, status: statusCode };
  saveState();
  renderCurrentView();
}

function setAttendanceNote(dateIso, studentId, note) {
  if (!appState.attendance[dateIso]) appState.attendance[dateIso] = {};
  const prev = appState.attendance[dateIso][studentId] || { status: 'H' };
  appState.attendance[dateIso][studentId] = { ...prev, note: note.trim() };
  saveState();
}

function markAllPresent(dateIso, classFilter) {
  if (!appState.attendance[dateIso]) appState.attendance[dateIso] = {};
  const list = appState.students.filter(s => classFilter === 'ALL' || s.className === classFilter);
  list.forEach(s => {
    const prev = appState.attendance[dateIso][s.id] || {};
    appState.attendance[dateIso][s.id] = { status: 'H', note: prev.note || '' };
  });
  saveState();
  showToast(`${list.length} siswa ditandai Hadir pada ${formatShortDateID(dateIso)}.`, 'success');
  renderCurrentView();
}

function renderRecapAttendanceTab(classes) {
  const st = window.attendanceViewState;
  const list = appState.students.filter(s => st.className === 'ALL' || s.className === st.className);
  const f = getRecapFilterInfo();
  const hasAnyRecap = list.some(s => getStudentAttendanceStats(s.id, f.month, f.startDate, f.endDate).total > 0);

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Rekap Kehadiran Siswa (${escapeHtml(f.label)})</h3>
          <p class="card-subtitle">Persentase kehadiran dihitung dari total hari yang diabsen pada periode terpilih</p>
        </div>
        <div class="row">
          <button class="btn btn-danger-soft btn-sm" ${hasAnyRecap ? '' : 'disabled'} onclick="deleteAttendanceRecapByFilter()">${icon('trash')} Hapus Rekap</button>
          <button class="btn btn-outline btn-sm" onclick="printAttendanceRecap()">${icon('printer')} Cetak Rekap</button>
          <button class="btn btn-excel btn-sm" onclick="exportAttendanceToExcel(true)">${icon('sheet')} Export Excel</button>
        </div>
      </div>

      <div class="card-body">
        <div class="toolbar">
          <div class="toolbar-group">
            <label class="form-label">Dari:</label>
            <input type="date" class="input input-sm" style="width:auto;" value="${escapeHtml(st.startDate)}" title="Tanggal mulai rekap" onchange="setRecapDateRange('startDate', this.value)" />
            <label class="form-label">s/d:</label>
            <input type="date" class="input input-sm" style="width:auto;" value="${escapeHtml(st.endDate)}" title="Tanggal akhir rekap" onchange="setRecapDateRange('endDate', this.value)" />
            <span class="text-muted" style="font-size:12px;">|</span>
            <label class="form-label">Lihat pada tanggal:</label>
            <input type="date" class="input input-sm" style="width:auto;" value="${escapeHtml(st.exactDate)}" title="Pilih tanggal, bulan, dan tahun tertentu" onchange="setRecapExactDate(this.value)" />
            <button type="button" class="btn btn-outline btn-xs" onclick="clearRecapDateFilters()">Semua Periode</button>
            <select class="select select-sm" style="width:auto;" onchange="window.attendanceViewState.className=this.value; renderCurrentView();">
              <option value="ALL" ${st.className === 'ALL' ? 'selected' : ''}>Semua Kelas</option>
              ${classes.map(c => `<option value="${escapeHtml(c)}" ${st.className === c ? 'selected' : ''}>Kelas ${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="text-center" style="width:40px;">No</th>
                <th>Nama Siswa</th>
                <th>Kelas</th>
                <th class="text-center">Hadir</th>
                <th class="text-center">Sakit</th>
                <th class="text-center">Izin</th>
                <th class="text-center">Alfa</th>
                <th class="text-center">Terlambat</th>
                <th class="text-center">Total Hari</th>
                <th>% Kehadiran</th>
                <th class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((s, idx) => {
                const stat = getStudentAttendanceStats(s.id, f.month, f.startDate, f.endDate);
                const color = stat.percent >= 85 ? '#059669' : stat.percent >= 70 ? '#d97706' : '#dc2626';
                return `
                  <tr>
                    <td class="text-center text-muted">${idx + 1}</td>
                    <td class="font-bold">${escapeHtml(s.name)}</td>
                    <td><span class="badge badge-teal">${escapeHtml(s.className)}</span></td>
                    <td class="text-center"><span class="badge badge-success">${stat.H}</span></td>
                    <td class="text-center">${stat.S}</td>
                    <td class="text-center">${stat.I}</td>
                    <td class="text-center">${stat.A > 0 ? `<span class="badge badge-danger">${stat.A}</span>` : '0'}</td>
                    <td class="text-center">${stat.T}</td>
                    <td class="text-center font-bold">${stat.total}</td>
                    <td>
                      <div class="progress-track"><div class="progress-fill" style="width:${stat.percent}%;background:${color};"></div></div>
                      <strong>${stat.percent}%</strong>
                    </td>
                    <td class="text-right">
                      <button type="button" class="btn btn-danger-soft btn-xs" ${stat.total > 0 ? '' : 'disabled'} title="Hapus rekap absensi ${escapeHtml(s.name)}" onclick="deleteStudentAttendanceRecap('${s.id}')">
                        ${icon('trash')}
                      </button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function deleteAttendanceRecapByFilter() {
  const st = window.attendanceViewState;
  const f = getRecapFilterInfo();
  const classFilter = st.className || 'ALL';
  const targetStudents = appState.students.filter(s => classFilter === 'ALL' || s.className === classFilter);
  const targetIds = new Set(targetStudents.map(s => s.id));

  const classText = classFilter === 'ALL' ? 'Semua Kelas' : `Kelas ${classFilter}`;

  confirmAction(
    'Hapus Rekap Absensi',
    `Yakin ingin menghapus seluruh data rekapan absensi untuk ${f.label} (${classText})? Tindakan ini tidak dapat dibatalkan.`,
    () => {
      let removedCount = 0;
      Object.keys(appState.attendance).forEach(dateKey => {
        if (!matchesAttendanceDateFilter(dateKey, f)) return;
        const dayMap = appState.attendance[dateKey];
        if (!dayMap) return;
        Object.keys(dayMap).forEach(stuId => {
          if (targetIds.has(stuId)) {
            delete dayMap[stuId];
            removedCount++;
          }
        });
        if (Object.keys(dayMap).length === 0) {
          delete appState.attendance[dateKey];
        }
      });

      saveState();
      showToast(
        removedCount > 0
          ? `Rekap absensi ${f.label} (${classText}) berhasil dihapus (${removedCount} catatan).`
          : 'Tidak ada data absensi pada filter yang dipilih.',
        'info'
      );
      renderCurrentView();
    },
    'Ya, Hapus Rekap',
    true
  );
}

function deleteStudentAttendanceRecap(studentId) {
  const stu = appState.students.find(s => s.id === studentId);
  if (!stu) return;
  const f = getRecapFilterInfo();

  confirmAction(
    `Hapus Rekap Absensi — ${stu.name}`,
    `Yakin ingin menghapus seluruh riwayat kehadiran ananda "${stu.name}" untuk ${f.label}?`,
    () => {
      let removedCount = 0;
      Object.keys(appState.attendance).forEach(dateKey => {
        if (!matchesAttendanceDateFilter(dateKey, f)) return;
        if (appState.attendance[dateKey] && appState.attendance[dateKey][studentId]) {
          delete appState.attendance[dateKey][studentId];
          removedCount++;
          if (Object.keys(appState.attendance[dateKey]).length === 0) {
            delete appState.attendance[dateKey];
          }
        }
      });

      saveState();
      showToast(
        removedCount > 0
          ? `Rekap absensi ${stu.name} (${f.label}) berhasil dihapus.`
          : 'Tidak ada data absensi untuk dihapus.',
        'info'
      );
      renderCurrentView();
    },
    'Hapus Rekap Siswa',
    true
  );
}

function printAttendanceRecap() {
  const st = window.attendanceViewState;
  const list = appState.students.filter(s => st.className === 'ALL' || s.className === st.className);
  const p = appState.profile;
  const f = getRecapFilterInfo();
  const periodLabel = f.label === 'Seluruh Semester' ? `Semester ${p.semester} TA ${p.academicYear}` : f.label;

  const rows = list.map((s, i) => {
    const stat = getStudentAttendanceStats(s.id, f.month, f.startDate, f.endDate);
    return `
      <tr>
        <td class="text-center">${i + 1}</td>
        <td>${escapeHtml(s.nis || '-')}</td>
        <td>${escapeHtml(s.name)}</td>
        <td class="text-center">${escapeHtml(s.className)}</td>
        <td class="text-center">${stat.H}</td>
        <td class="text-center">${stat.S}</td>
        <td class="text-center">${stat.I}</td>
        <td class="text-center">${stat.A}</td>
        <td class="text-center">${stat.T}</td>
        <td class="text-center"><strong>${stat.percent}%</strong></td>
      </tr>
    `;
  }).join('');

  printDocumentHtml(`
    <div class="report-paper">
      ${buildKopSekolahHtml()}
      <div class="report-title">REKAPITULASI ABSENSI SISWA (${escapeHtml(periodLabel)})</div>
      <p style="font-size:12.5px;margin-bottom:10px;">Guru / Wali Kelas: <strong>${escapeHtml(p.teacherName || '-')}</strong> • Kelas: <strong>${escapeHtml(st.className === 'ALL' ? 'Semua Kelas' : st.className)}</strong></p>
      <table class="report-table">
        <thead>
          <tr>
            <th>No</th><th>NIS</th><th>Nama Siswa</th><th>Kelas</th>
            <th>Hadir</th><th>Sakit</th><th>Izin</th><th>Alfa</th><th>Telat</th><th>%</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="signature-grid">
        <div><div>Mengetahui,<br/>Kepala Sekolah</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(p.principalName || '...........................')}</div><div>NIP. ${escapeHtml(p.principalNip || '-')}</div></div>
        <div></div>
        <div><div>${escapeHtml(p.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Guru / Wali Kelas</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(p.teacherName || '...........................')}</div><div>NIP. ${escapeHtml(p.teacherNip || '-')}</div></div>
      </div>
    </div>
  `);
}
