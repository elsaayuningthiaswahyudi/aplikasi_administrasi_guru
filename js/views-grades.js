/* ============================================================================
   views-grades.js — Rekap Nilai Siswa (Harian, UTS, UAS, Praktik & Ranking)
   ============================================================================ */

window.gradesViewState = {
  subject: '',
  className: 'ALL'
};

function renderGradesView() {
  const p = appState.profile;
  if (!Array.isArray(appState.subjects)) appState.subjects = [];
  if (appState.subjects.length === 0) {
    window.gradesViewState.subject = '';
  } else if (!window.gradesViewState.subject || !appState.subjects.includes(window.gradesViewState.subject)) {
    window.gradesViewState.subject = appState.subjects[0];
  }
  const subj = window.gradesViewState.subject;
  const cls = window.gradesViewState.className;
  const classes = getUniqueClasses();

  const students = appState.students.filter(s => cls === 'ALL' || s.className === cls);
  const activeRule = getGradingRule(subj, cls === 'ALL' ? '' : cls);

  // Hitung skor akhir & ranking
  const rowsData = subj ? students.map(student => {
    const key = `${subj}__${student.id}`;
    const rec = appState.grades[key] || {};
    const sum = calculateGradeSummary(rec, subj, student.className);
    return { student, key, rec, sum };
  }) : [];

  const rankedScores = rowsData
    .filter(r => r.sum.finalScore !== null)
    .map(r => r.sum.finalScore)
    .sort((a, b) => b - a);

  rowsData.forEach(r => {
    r.rank = r.sum.finalScore !== null ? rankedScores.indexOf(r.sum.finalScore) + 1 : '-';
  });

  const gradedRows = rowsData.filter(r => r.sum.finalScore !== null);
  const avgAll = gradedRows.length > 0
    ? (gradedRows.reduce((acc, r) => acc + r.sum.finalScore, 0) / gradedRows.length).toFixed(1)
    : '-';
  const tuntasCount = gradedRows.filter(r => r.sum.status === 'Tuntas').length;
  const remedialCount = gradedRows.filter(r => r.sum.status === 'Remedial').length;

  return `
    <div class="stack">
      <!-- Ringkasan Cepat -->
      <div class="grid-4">
        <div class="stat-card">
          <div>
            <div class="stat-label">Mata Pelajaran Aktif</div>
            <div class="stat-value" style="font-size:19px;">${escapeHtml(subj || 'Belum Ada Mapel')}</div>
            <div class="stat-desc">KKM: ${activeRule.kkm} • Bobot ${activeRule.weightDaily}/${activeRule.weightUts}/${activeRule.weightUas}%</div>
          </div>
          <div class="stat-icon indigo">${ICONS.award}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Rata-rata Kelas</div>
            <div class="stat-value">${avgAll}</div>
            <div class="stat-desc">${gradedRows.length} dari ${students.length} siswa dinilai</div>
          </div>
          <div class="stat-icon teal">${ICONS.fileText}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Tuntas KKM</div>
            <div class="stat-value" style="color:var(--success);">${tuntasCount}</div>
            <div class="stat-desc">Nilai Akhir ≥ ${activeRule.kkm}</div>
          </div>
          <div class="stat-icon green">${ICONS.checkSquare}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Perlu Remedial</div>
            <div class="stat-value" style="color:var(--danger);">${remedialCount}</div>
            <div class="stat-desc">Nilai Akhir &lt; ${activeRule.kkm}</div>
          </div>
          <div class="stat-icon rose">${ICONS.alert}</div>
        </div>
      </div>

      <!-- Tabel Rekap Nilai -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Buku Nilai${subj ? ` — ${escapeHtml(subj)}` : ''}</h3>
            <p class="card-subtitle">Ketik nilai (0–100) langsung pada kotak; Rata-rata Harian, Nilai Akhir, Predikat, &amp; Ranking dihitung otomatis</p>
          </div>
          <div class="row">
            <button class="btn btn-outline btn-sm" onclick="openAddSubjectModal()">${icon('plus')} Tambah Mapel</button>
            ${subj ? `<button class="btn btn-danger-soft btn-sm" onclick="confirmDeleteSubject('${escapeHtml(subj)}')">${icon('trash')} Hapus Mapel</button>` : ''}
            <button class="btn btn-outline btn-sm" ${subj ? '' : 'disabled'} onclick="printGradesTable()">${icon('printer')} Cetak Nilai</button>
            <button class="btn btn-excel btn-sm" ${subj ? '' : 'disabled'} onclick="exportGradesToExcel('${escapeHtml(subj)}')">${icon('sheet')} Export Excel</button>
          </div>
        </div>

        <div class="card-body">
          <!-- Bar Pilihan & Hapus Cepat Mata Pelajaran -->
          ${appState.subjects.length > 0 ? `
            <div class="subject-pills-bar" aria-label="Daftar Mata Pelajaran">
              <span class="subject-pills-label">Pilih Pelajaran:</span>
              ${appState.subjects.map(m => `
                <div class="subject-pill ${m === subj ? 'active' : ''}">
                  <button type="button" class="subject-pill-select" onclick="selectGradeSubject('${escapeHtml(m)}')">${escapeHtml(m)}</button>
                  <button type="button" class="subject-pill-del" title="Hapus mata pelajaran ${escapeHtml(m)}" onclick="confirmDeleteSubject('${escapeHtml(m)}')">✕</button>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <div class="toolbar">
            <div class="toolbar-group">
              <label class="form-label">Mapel:</label>
              <select class="select select-sm" style="width:auto;" ${appState.subjects.length === 0 ? 'disabled' : ''} onchange="selectGradeSubject(this.value)">
                ${appState.subjects.length === 0
                  ? '<option value="">Belum ada mapel</option>'
                  : appState.subjects.map(m => `<option value="${escapeHtml(m)}" ${m === subj ? 'selected' : ''}>${escapeHtml(m)}</option>`).join('')}
              </select>
              <label class="form-label">Kelas:</label>
              <select class="select select-sm" style="width:auto;" onchange="window.gradesViewState.className=this.value; renderCurrentView();">
                <option value="ALL" ${cls === 'ALL' ? 'selected' : ''}>Semua Kelas</option>
                ${classes.map(c => `<option value="${escapeHtml(c)}" ${c === cls ? 'selected' : ''}>Kelas ${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
            <div class="form-hint">Bobot: Harian ${activeRule.weightDaily}% • UTS ${activeRule.weightUts}% • UAS ${activeRule.weightUas}% (KKM ${activeRule.kkm}${activeRule.isCustom ? ' • Khusus' : ''}) (<a href="#" onclick="event.preventDefault();navigateTo('profile');">ubah di Profil</a>)</div>
          </div>

          ${!subj ? `
            <div class="empty-state">
              <h4>Belum ada mata pelajaran</h4>
              <p>Tambahkan mata pelajaran terlebih dahulu untuk mulai menginput nilai siswa.</p>
              <button class="btn btn-primary btn-sm" onclick="openAddSubjectModal()">${icon('plus')} Tambah Mata Pelajaran</button>
            </div>
          ` : students.length === 0 ? `
            <div class="empty-state">
              <h4>Belum ada siswa</h4>
              <p>Tambahkan siswa di menu Data Siswa untuk mulai mengisi nilai.</p>
              <button class="btn btn-primary btn-sm" onclick="navigateTo('students')">Buka Data Siswa</button>
            </div>
          ` : `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th class="text-center" style="width:36px;">No</th>
                    <th style="min-width:170px;">Nama Siswa</th>
                    <th class="text-center">NH 1</th>
                    <th class="text-center">NH 2</th>
                    <th class="text-center">NH 3</th>
                    <th class="text-center">NH 4</th>
                    <th class="text-center">Rata NH</th>
                    <th class="text-center">UTS</th>
                    <th class="text-center">UAS</th>
                    <th class="text-center">Praktik</th>
                    <th class="text-center">Akhir</th>
                    <th class="text-center">Pred.</th>
                    <th class="text-center">Rank</th>
                    <th>Status</th>
                    <th class="text-right">WA Ortu</th>
                  </tr>
                </thead>
                <tbody>
                  ${rowsData.map(({ student, rec, sum, rank }, idx) => `
                    <tr>
                      <td class="text-center text-muted">${idx + 1}</td>
                      <td>
                        <div class="font-bold">${escapeHtml(student.name)}</div>
                        <div class="text-muted" style="font-size:11px;">${escapeHtml(student.className)} • NIS ${escapeHtml(student.nis || '-')}</div>
                      </td>
                      <td class="text-center"><input type="number" min="0" max="100" class="grade-input" value="${rec.nh1 ?? ''}" onchange="updateGradeField('${escapeHtml(subj)}','${student.id}','nh1',this.value)" /></td>
                      <td class="text-center"><input type="number" min="0" max="100" class="grade-input" value="${rec.nh2 ?? ''}" onchange="updateGradeField('${escapeHtml(subj)}','${student.id}','nh2',this.value)" /></td>
                      <td class="text-center"><input type="number" min="0" max="100" class="grade-input" value="${rec.nh3 ?? ''}" onchange="updateGradeField('${escapeHtml(subj)}','${student.id}','nh3',this.value)" /></td>
                      <td class="text-center"><input type="number" min="0" max="100" class="grade-input" value="${rec.nh4 ?? ''}" onchange="updateGradeField('${escapeHtml(subj)}','${student.id}','nh4',this.value)" /></td>
                      <td class="text-center font-bold" style="background:var(--surface-alt);">${sum.avgDaily ?? '-'}</td>
                      <td class="text-center"><input type="number" min="0" max="100" class="grade-input" value="${rec.uts ?? ''}" onchange="updateGradeField('${escapeHtml(subj)}','${student.id}','uts',this.value)" /></td>
                      <td class="text-center"><input type="number" min="0" max="100" class="grade-input" value="${rec.uas ?? ''}" onchange="updateGradeField('${escapeHtml(subj)}','${student.id}','uas',this.value)" /></td>
                      <td class="text-center"><input type="number" min="0" max="100" class="grade-input" value="${rec.praktik ?? ''}" onchange="updateGradeField('${escapeHtml(subj)}','${student.id}','praktik',this.value)" /></td>
                      <td class="text-center font-bold" style="font-size:14px;color:${sum.status === 'Remedial' ? 'var(--danger)' : 'var(--primary)'};">${sum.finalScore ?? '-'}</td>
                      <td class="text-center"><span class="badge ${sum.predicate === 'A' ? 'badge-success' : sum.predicate === 'B' ? 'badge-teal' : sum.predicate === 'C' ? 'badge-warning' : sum.predicate === 'D' ? 'badge-danger' : 'badge-neutral'}">${sum.predicate}</span></td>
                      <td class="text-center font-bold">${rank === 1 ? '🏆 1' : rank}</td>
                      <td><span class="badge ${sum.statusBadge}">${sum.status}</span></td>
                      <td class="text-right">
                        <button class="btn btn-wa-soft btn-xs" onclick="sendGradeWa('${student.id}', '${escapeHtml(subj)}')" title="Kirim ringkasan nilai ke WA Orang Tua">
                          ${icon('wa')} Kirim
                        </button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}

function selectGradeSubject(subjectName) {
  window.gradesViewState.subject = subjectName;
  renderCurrentView();
}

function confirmDeleteSubject(subjectName) {
  if (!subjectName) return;
  confirmAction(
    `Hapus Mata Pelajaran — ${subjectName}`,
    `Yakin ingin menghapus mata pelajaran "${subjectName}" beserta seluruh data nilai siswa pada mata pelajaran ini?`,
    () => {
      appState.subjects = (appState.subjects || []).filter(s => s !== subjectName);
      Object.keys(appState.grades || {}).forEach(k => {
        if (k.startsWith(`${subjectName}__`)) {
          delete appState.grades[k];
        }
      });
      if (window.gradesViewState.subject === subjectName) {
        window.gradesViewState.subject = appState.subjects[0] || '';
      }
      saveState();
      showToast(`Mata pelajaran "${subjectName}" berhasil dihapus.`, 'info');
      renderCurrentView();
    },
    'Ya, Hapus Mapel',
    true
  );
}

function updateGradeField(subject, studentId, field, rawVal) {
  const key = `${subject}__${studentId}`;
  if (!appState.grades[key]) appState.grades[key] = {};
  if (rawVal === '' || rawVal === null) {
    appState.grades[key][field] = '';
  } else {
    let num = Number(rawVal);
    if (Number.isNaN(num)) num = 0;
    if (num < 0) num = 0;
    if (num > 100) num = 100;
    appState.grades[key][field] = num;
  }
  saveState();
  renderCurrentView();
}

function openAddSubjectModal() {
  openModal({
    title: 'Tambah Mata Pelajaran Baru',
    bodyHtml: `
      <form id="add-subj-form" onsubmit="saveNewSubject(event)">
        <div class="form-group">
          <label class="form-label" for="new-subj-name">Nama Mata Pelajaran *</label>
          <input id="new-subj-name" class="input" required placeholder="Contoh: Bahasa Inggris, PPKn, IPS, Informatika" />
        </div>
      </form>
    `,
    footerHtml: `
      <button class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="add-subj-form" class="btn btn-primary">Tambahkan</button>
    `
  });
}

function saveNewSubject(e) {
  e.preventDefault();
  const name = document.getElementById('new-subj-name').value.trim();
  if (!name) return;
  if (!appState.subjects.includes(name)) {
    appState.subjects.push(name);
    saveState();
  }
  window.gradesViewState.subject = name;
  closeModal();
  showToast(`Mata pelajaran "${name}" ditambahkan.`, 'success');
  renderCurrentView();
}

function printGradesTable() {
  const subj = window.gradesViewState.subject;
  if (!subj) return;
  const cls = window.gradesViewState.className;
  const p = appState.profile;
  const activeRule = getGradingRule(subj, cls === 'ALL' ? '' : cls);
  const students = appState.students.filter(s => cls === 'ALL' || s.className === cls);

  const rows = students.map((s, i) => {
    const rec = appState.grades[`${subj}__${s.id}`] || {};
    const sum = calculateGradeSummary(rec, subj, s.className);
    return `
      <tr>
        <td class="text-center">${i + 1}</td>
        <td>${escapeHtml(s.nis || '-')}</td>
        <td>${escapeHtml(s.name)}</td>
        <td class="text-center">${escapeHtml(s.className)}</td>
        <td class="text-center">${rec.nh1 ?? '-'}</td>
        <td class="text-center">${rec.nh2 ?? '-'}</td>
        <td class="text-center">${rec.nh3 ?? '-'}</td>
        <td class="text-center">${rec.nh4 ?? '-'}</td>
        <td class="text-center"><strong>${sum.avgDaily ?? '-'}</strong></td>
        <td class="text-center">${sum.uts ?? '-'}</td>
        <td class="text-center">${sum.uas ?? '-'}</td>
        <td class="text-center">${sum.praktik ?? '-'}</td>
        <td class="text-center"><strong>${sum.finalScore ?? '-'}</strong></td>
        <td class="text-center">${sum.predicate}</td>
        <td class="text-center">${sum.status}</td>
      </tr>
    `;
  }).join('');

  printDocumentHtml(`
    <div class="report-paper">
      ${buildKopSekolahHtml()}
      <div class="report-title">REKAPITULASI NILAI SISWA — ${escapeHtml(subj.toUpperCase())}</div>
      <p style="font-size:12.5px;margin-bottom:10px;">Guru Pengampu: <strong>${escapeHtml(p.teacherName || '-')}</strong> • Kelas: <strong>${escapeHtml(cls === 'ALL' ? 'Semua Kelas' : cls)}</strong> • KKM: <strong>${activeRule.kkm}</strong> (Bobot: Harian ${activeRule.weightDaily}%, UTS ${activeRule.weightUts}%, UAS ${activeRule.weightUas}%)</p>
      <table class="report-table">
        <thead>
          <tr>
            <th>No</th><th>NIS</th><th>Nama Siswa</th><th>Kls</th>
            <th>NH1</th><th>NH2</th><th>NH3</th><th>NH4</th><th>Rata</th>
            <th>UTS</th><th>UAS</th><th>Prk</th><th>Akhir</th><th>Pred</th><th>Ket</th>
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
