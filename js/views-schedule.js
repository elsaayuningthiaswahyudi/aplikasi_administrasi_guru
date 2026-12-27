/* ============================================================================
   views-schedule.js — Jadwal Mengajar Guru & Jurnal Agenda Mengajar Harian
   ============================================================================ */

window.scheduleViewState = {
  tab: 'weekly' // 'weekly' | 'journal'
};

function renderScheduleView() {
  const isSchoolGuru = Boolean(
    typeof isSchoolLicenseAccount === 'function' &&
    isSchoolLicenseAccount(activeAccount) &&
    typeof getAccountPortalRole === 'function' &&
    getAccountPortalRole(activeAccount) === 'guru'
  );
  // Khusus Portal Guru Sekolah: Jurnal Mengajar sudah disatukan ke dalam menu "Administrasi"
  if (isSchoolGuru) {
    return renderWeeklyScheduleTab();
  }
  const tab = window.scheduleViewState.tab;
  return `
    <div class="stack">
      <div class="tabs">
        <button class="tab-btn ${tab === 'weekly' ? 'active' : ''}" onclick="window.scheduleViewState.tab='weekly'; renderCurrentView();">
          ${icon('calendar')} Jadwal Mengajar Mingguan
        </button>
        <button class="tab-btn ${tab === 'journal' ? 'active' : ''}" onclick="window.scheduleViewState.tab='journal'; renderCurrentView();">
          ${icon('clipboard')} Jurnal &amp; Agenda Mengajar Harian
        </button>
      </div>
      ${tab === 'weekly' ? renderWeeklyScheduleTab() : renderTeachingJournalTab()}
    </div>
  `;
}

function renderWeeklyScheduleTab() {
  const todayDay = getTodayDayNameID();

  return `
    <div class="stack">
      ${typeof renderScheduleAlarmPanel === 'function' ? renderScheduleAlarmPanel() : ''}

      <div class="row-between">
        <div>
          <h3 style="margin:0;font-size:16px;">Jadwal Mengajar — ${escapeHtml(appState.profile.teacherName || 'Guru')}</h3>
          <p class="text-muted" style="margin:2px 0 0;font-size:12.5px;">Total ${appState.schedule.length} sesi mengajar per minggu • Tahun Ajaran ${escapeHtml(appState.profile.academicYear)}</p>
        </div>
        <div class="row">
          <button class="btn btn-outline btn-sm" onclick="printWeeklySchedule()">${icon('printer')} Cetak Jadwal</button>
          <button class="btn btn-excel btn-sm" onclick="exportScheduleToExcel()">${icon('sheet')} Export Excel</button>
          <button class="btn btn-primary btn-sm" onclick="openScheduleModal()">${icon('plus')} Tambah Jadwal</button>
        </div>
      </div>

      <div class="schedule-grid">
        ${DAYS_LIST.map(day => {
          const slots = appState.schedule
            .filter(s => s.day === day)
            .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
          const isToday = day === todayDay;
          return `
            <div class="day-card ${isToday ? 'today' : ''}">
              <div class="day-card-header">
                <span>${day} ${isToday ? '<span class="badge badge-teal" style="margin-left:6px;">Hari Ini</span>' : ''}</span>
                <button class="btn btn-outline btn-xs" onclick="openScheduleModal(null, '${day}')">+ Tambah</button>
              </div>
              <div>
                ${slots.length === 0 ? `
                  <div style="padding:18px 14px;color:var(--text-light);font-size:12.5px;text-align:center;">Tidak ada jadwal mengajar</div>
                ` : slots.map(slot => `
                  <div class="schedule-slot">
                    <div style="min-width:0;">
                      <span class="slot-time">${escapeHtml(slot.startTime)} – ${escapeHtml(slot.endTime)} ${slot.period ? `• ${escapeHtml(slot.period)}` : ''}</span>
                      <div class="slot-subject">${escapeHtml(slot.subject)}</div>
                      <div class="slot-meta">Kelas <strong>${escapeHtml(slot.className)}</strong> ${slot.room ? `• ${escapeHtml(slot.room)}` : ''}</div>
                      ${slot.note ? `<div class="slot-meta" style="font-style:italic;">${escapeHtml(slot.note)}</div>` : ''}
                    </div>
                    <div class="row" style="gap:4px;flex-shrink:0;">
                      <button
                        type="button"
                        class="btn ${slot.alarmEnabled === false ? 'btn-outline' : 'btn-alarm-on'} btn-xs"
                        onclick="toggleSlotAlarm('${slot.id}')"
                        title="${slot.alarmEnabled === false ? 'Alarm sesi ini mati — klik untuk aktifkan' : `Alarm aktif pukul ${escapeHtml(slot.startTime)} — klik untuk matikan`}"
                      >${slot.alarmEnabled === false ? icon('bellOff') : icon('bell')}</button>
                      <button class="btn btn-outline btn-xs" onclick="openScheduleModal('${slot.id}')" title="Edit">${icon('edit')}</button>
                      <button class="btn btn-danger-soft btn-xs" onclick="deleteScheduleSlot('${slot.id}')" title="Hapus">${icon('trash')}</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function openScheduleModal(slotId = null, defaultDay = 'Senin') {
  const existing = slotId ? appState.schedule.find(s => s.id === slotId) : null;
  const schoolRombels = typeof getSchoolConfiguredClassRooms === 'function' ? getSchoolConfiguredClassRooms() : [];
  const defaultClass = schoolRombels[0] || getUniqueClasses()[0] || 'VII-A';
  const s = existing || {
    day: defaultDay, period: 'Jam 1–2', startTime: '07:30', endTime: '08:50',
    className: defaultClass, subject: appState.profile.mainSubject || 'Matematika', room: '', note: ''
  };
  const classOptions = schoolRombels.length > 0
    ? Array.from(new Set([...(s.className ? [s.className] : []), ...schoolRombels]))
    : [];

  openModal({
    title: existing ? 'Edit Jadwal Mengajar' : 'Tambah Jadwal Mengajar',
    bodyHtml: `
      <form id="schedule-form" class="form-grid" onsubmit="saveScheduleModal(event, '${slotId || ''}')">
        <div class="form-group">
          <label class="form-label" for="sch-day">Hari *</label>
          <select id="sch-day" class="select">
            ${DAYS_LIST.map(d => `<option value="${d}" ${s.day === d ? 'selected' : ''}>${d}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="sch-period">Jam Pelajaran</label>
          <input id="sch-period" class="input" value="${escapeHtml(s.period)}" placeholder="Contoh: Jam 1–2" />
        </div>
        <div class="form-group">
          <label class="form-label" for="sch-start">Waktu Mulai *</label>
          <input id="sch-start" type="time" class="input" required value="${escapeHtml(s.startTime)}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="sch-end">Waktu Selesai *</label>
          <input id="sch-end" type="time" class="input" required value="${escapeHtml(s.endTime)}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="sch-class">Kelas *</label>
          ${classOptions.length > 0 ? `
            <select id="sch-class" class="select" required>
              ${classOptions.map(c => `<option value="${escapeHtml(c)}" ${s.className === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
            <span class="form-hint">Pilihan kelas otomatis dari Rombel Kelas Admin Sekolah.</span>
          ` : `
            <input id="sch-class" class="input" required value="${escapeHtml(s.className)}" placeholder="VII-A" />
          `}
        </div>
        <div class="form-group">
          <label class="form-label" for="sch-subject">Mata Pelajaran *</label>
          <input id="sch-subject" class="input" required value="${escapeHtml(s.subject)}" placeholder="Matematika" />
        </div>
        <div class="form-group full">
          <label class="form-label" for="sch-room">Ruangan / Lokasi</label>
          <input id="sch-room" class="input" value="${escapeHtml(s.room)}" placeholder="Ruang 7A / Lab IPA" />
        </div>
        <div class="form-group full">
          <label class="form-label" for="sch-note">Catatan / Topik Singkat</label>
          <input id="sch-note" class="input" value="${escapeHtml(s.note)}" placeholder="Misal: Praktikum, Ulangan, Remedial" />
        </div>
        <div class="form-group full">
          <label class="alarm-check-toggle">
            <input id="sch-alarm-enabled" type="checkbox" ${s.alarmEnabled === false ? '' : 'checked'} />
            <span>Bunyikan alarm otomatis di perangkat sesuai waktu mulai mengajar</span>
          </label>
        </div>
      </form>
    `,
    footerHtml: `
      <button class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="schedule-form" class="btn btn-primary">Simpan Jadwal</button>
    `
  });
}

function saveScheduleModal(e, slotId) {
  e.preventDefault();
  const payload = {
    day: document.getElementById('sch-day').value,
    period: document.getElementById('sch-period').value.trim(),
    startTime: document.getElementById('sch-start').value,
    endTime: document.getElementById('sch-end').value,
    className: document.getElementById('sch-class').value.trim(),
    subject: document.getElementById('sch-subject').value.trim(),
    room: document.getElementById('sch-room').value.trim(),
    note: document.getElementById('sch-note').value.trim(),
    alarmEnabled: document.getElementById('sch-alarm-enabled') ? document.getElementById('sch-alarm-enabled').checked : true
  };

  if (slotId) {
    const idx = appState.schedule.findIndex(x => x.id === slotId);
    if (idx !== -1) appState.schedule[idx] = { ...appState.schedule[idx], ...payload };
  } else {
    appState.schedule.push({ id: generateId('sch'), ...payload });
  }
  saveState();
  if (typeof syncScheduleToServiceWorker === 'function') syncScheduleToServiceWorker();
  closeModal();
  showToast('Jadwal mengajar berhasil disimpan.', 'success');
  renderCurrentView();
}

function deleteScheduleSlot(slotId) {
  confirmAction('Hapus Jadwal', 'Hapus sesi jadwal mengajar ini?', () => {
    appState.schedule = appState.schedule.filter(s => s.id !== slotId);
    saveState();
    if (typeof syncScheduleToServiceWorker === 'function') syncScheduleToServiceWorker();
    showToast('Jadwal dihapus.', 'info');
    renderCurrentView();
  }, 'Hapus');
}

function printWeeklySchedule() {
  const p = appState.profile;
  const rows = [];
  DAYS_LIST.forEach(day => {
    const slots = appState.schedule.filter(s => s.day === day).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
    slots.forEach(s => {
      rows.push(`
        <tr>
          <td><strong>${day}</strong></td>
          <td>${escapeHtml(s.period || '-')}</td>
          <td>${escapeHtml(s.startTime)} – ${escapeHtml(s.endTime)}</td>
          <td class="text-center">${escapeHtml(s.className)}</td>
          <td>${escapeHtml(s.subject)}</td>
          <td>${escapeHtml(s.room || '-')}</td>
          <td>${escapeHtml(s.note || '-')}</td>
        </tr>
      `);
    });
  });

  printDocumentHtml(`
    <div class="report-paper">
      ${buildKopSekolahHtml()}
      <div class="report-title">JADWAL MENGAJAR GURU</div>
      <p style="font-size:12.5px;margin-bottom:10px;">Nama Guru: <strong>${escapeHtml(p.teacherName || '-')}</strong> • NIP: ${escapeHtml(p.teacherNip || '-')}</p>
      <table class="report-table">
        <thead><tr><th>Hari</th><th>Jam Ke</th><th>Waktu</th><th>Kelas</th><th>Mata Pelajaran</th><th>Ruang</th><th>Keterangan</th></tr></thead>
        <tbody>${rows.join('') || '<tr><td colspan="7" class="text-center">Belum ada jadwal</td></tr>'}</tbody>
      </table>
    </div>
  `);
}

/* Jurnal Mengajar Harian */
function renderTeachingJournalTab() {
  const sorted = [...appState.journals].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Jurnal &amp; Agenda Mengajar Harian Guru</h3>
          <p class="card-subtitle">Catat materi pokok, kegiatan pembelajaran, dan evaluasi harian di kelas</p>
        </div>
        <div class="row">
          <button class="btn btn-excel btn-sm" onclick="exportJournalsToExcel()">${icon('sheet')} Export Excel</button>
          <button class="btn btn-primary btn-sm" onclick="openJournalModal()">${icon('plus')} Catat Jurnal Baru</button>
        </div>
      </div>
      <div class="card-body">
        ${sorted.length === 0 ? `
          <div class="empty-state">
            <h4>Belum ada jurnal mengajar</h4>
            <p>Mulai catat materi yang diajarkan setiap hari sebagai bukti administrasi KBM.</p>
            <button class="btn btn-primary btn-sm" onclick="openJournalModal()">${icon('plus')} Tambah Jurnal Pertama</button>
          </div>
        ` : `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Kelas / Mapel</th>
                  <th>Materi Pokok / KD</th>
                  <th>Kegiatan Pembelajaran</th>
                  <th>Catatan / Evaluasi</th>
                  <th class="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${sorted.map(j => `
                  <tr>
                    <td style="white-space:nowrap;"><strong>${formatShortDateID(j.date)}</strong></td>
                    <td>
                      <span class="badge badge-teal">${escapeHtml(j.className)}</span>
                      <div class="font-bold" style="margin-top:3px;">${escapeHtml(j.subject)}</div>
                    </td>
                    <td class="font-bold">${escapeHtml(j.topic)}</td>
                    <td>${escapeHtml(j.activity || '-')}</td>
                    <td class="text-muted">${escapeHtml(j.notes || '-')}</td>
                    <td class="text-right" style="white-space:nowrap;">
                      <button class="btn btn-outline btn-xs" onclick="openJournalModal('${j.id}')">${icon('edit')}</button>
                      <button class="btn btn-danger-soft btn-xs" onclick="deleteJournal('${j.id}')">${icon('trash')}</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    </div>
  `;
}

function openJournalModal(journalId = null) {
  const existing = journalId ? appState.journals.find(j => j.id === journalId) : null;
  const j = existing || {
    date: getTodayISO(), className: getUniqueClasses()[0] || 'VII-A',
    subject: appState.profile.mainSubject || 'Matematika', topic: '', activity: '', notes: ''
  };

  openModal({
    title: existing ? 'Edit Jurnal Mengajar' : 'Catat Jurnal Mengajar Harian',
    wide: true,
    bodyHtml: `
      <form id="journal-form" class="form-grid" onsubmit="saveJournalModal(event, '${journalId || ''}')">
        <div class="form-group">
          <label class="form-label" for="jrn-date">Tanggal *</label>
          <input id="jrn-date" type="date" class="input" required value="${escapeHtml(j.date)}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="jrn-class">Kelas *</label>
          <input id="jrn-class" class="input" required value="${escapeHtml(j.className)}" placeholder="VII-A" />
        </div>
        <div class="form-group full">
          <label class="form-label" for="jrn-subject">Mata Pelajaran *</label>
          <input id="jrn-subject" class="input" required value="${escapeHtml(j.subject)}" />
        </div>
        <div class="form-group full">
          <label class="form-label" for="jrn-topic">Materi Pokok / Tujuan Pembelajaran *</label>
          <input id="jrn-topic" class="input" required value="${escapeHtml(j.topic)}" placeholder="Contoh: Operasi Hitung Bentuk Aljabar" />
        </div>
        <div class="form-group full">
          <label class="form-label" for="jrn-activity">Uraian Kegiatan &amp; Metode Pembelajaran</label>
          <textarea id="jrn-activity" class="textarea" rows="3" placeholder="Diskusi kelompok, latihan soal, praktikum...">${escapeHtml(j.activity)}</textarea>
        </div>
        <div class="form-group full">
          <label class="form-label" for="jrn-notes">Evaluasi / Hambatan / Tindak Lanjut</label>
          <textarea id="jrn-notes" class="textarea" rows="2" placeholder="Catatan kemajuan kelas atau siswa yang perlu bimbingan...">${escapeHtml(j.notes)}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="journal-form" class="btn btn-primary">Simpan Jurnal</button>
    `
  });
}

function saveJournalModal(e, journalId) {
  e.preventDefault();
  const payload = {
    date: document.getElementById('jrn-date').value,
    className: document.getElementById('jrn-class').value.trim(),
    subject: document.getElementById('jrn-subject').value.trim(),
    topic: document.getElementById('jrn-topic').value.trim(),
    activity: document.getElementById('jrn-activity').value.trim(),
    notes: document.getElementById('jrn-notes').value.trim()
  };
  if (journalId) {
    const idx = appState.journals.findIndex(x => x.id === journalId);
    if (idx !== -1) appState.journals[idx] = { ...appState.journals[idx], ...payload };
  } else {
    appState.journals.push({ id: generateId('jrn'), ...payload });
  }
  saveState();
  if (typeof syncCurrentTeacherStudentsToSchoolHub === 'function') {
    syncCurrentTeacherStudentsToSchoolHub(true);
  }
  if (typeof syncScheduleToServiceWorker === 'function') syncScheduleToServiceWorker();
  closeModal();
  showToast('Jurnal mengajar tersimpan.', 'success');
  renderCurrentView();
}

function deleteJournal(journalId) {
  confirmAction('Hapus Jurnal', 'Hapus catatan jurnal mengajar ini?', () => {
    appState.journals = appState.journals.filter(j => j.id !== journalId);
    saveState();
    if (typeof syncCurrentTeacherStudentsToSchoolHub === 'function') {
      syncCurrentTeacherStudentsToSchoolHub(true);
    }
    showToast('Jurnal dihapus.', 'info');
    renderCurrentView();
  }, 'Hapus');
}
