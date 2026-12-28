/* ============================================================================
   views-reports-notes.js — Laporan Belajar Siswa, Ekstrakurikuler & Catatan Lain
   ============================================================================ */

window.reportViewState = {
  className: 'ALL',
  studentId: ''
};

window.notesViewState = {
  tab: 'ekskul', // 'ekskul' | 'anecdote' | 'admin'
  studentFilter: 'ALL'
};

/* ============================================================================
   LAPORAN BELAJAR SISWA (RAPOR RINGKAS + CETAK A4 + WA ORANG TUA)
   ============================================================================ */
function renderReportsView() {
  const classes = getUniqueClasses();
  const cls = window.reportViewState.className;
  const students = appState.students.filter(s => cls === 'ALL' || s.className === cls);

  if (students.length === 0) {
    return `
      <div class="card"><div class="card-body">
        <div class="empty-state">
          <h4>Belum ada data siswa</h4>
          <p>Tambahkan data siswa terlebih dahulu untuk membuat Laporan Belajar Siswa.</p>
          <button class="btn btn-primary btn-sm" onclick="navigateTo('students')">Buka Data Siswa</button>
        </div>
      </div></div>
    `;
  }

  let current = students.find(s => s.id === window.reportViewState.studentId) || students[0];
  window.reportViewState.studentId = current.id;
  const currentIdx = students.findIndex(s => s.id === current.id);

  const reportDocHtml = buildStudentReportHtml(current);
  const rNote = appState.reportNotes[current.id] || { homeroomNote: '', recommendation: '' };

  return `
    <div class="stack">
      <!-- Bar Navigasi Siswa & Aksi -->
      <div class="card">
        <div class="card-body">
          <div class="toolbar" style="margin-bottom:0;">
            <div class="toolbar-group">
              <select class="select select-sm" style="width:auto;" onchange="window.reportViewState.className=this.value; window.reportViewState.studentId=''; renderCurrentView();">
                <option value="ALL" ${cls === 'ALL' ? 'selected' : ''}>Semua Kelas</option>
                ${classes.map(c => `<option value="${escapeHtml(c)}" ${c === cls ? 'selected' : ''}>Kelas ${escapeHtml(c)}</option>`).join('')}
              </select>
              <select class="select select-sm" style="width:auto;min-width:220px;" onchange="window.reportViewState.studentId=this.value; renderCurrentView();">
                ${students.map(s => `<option value="${s.id}" ${s.id === current.id ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.className)})</option>`).join('')}
              </select>
              <button class="btn btn-outline btn-xs" ${currentIdx <= 0 ? 'disabled' : ''} onclick="stepReportStudent(-1)">← Sebelumnya</button>
              <button class="btn btn-outline btn-xs" ${currentIdx >= students.length - 1 ? 'disabled' : ''} onclick="stepReportStudent(1)">Berikutnya →</button>
            </div>
            <div class="toolbar-group" style="flex-wrap:wrap;">
              <button class="btn btn-outline btn-sm" onclick="navigateTo('competencies')">${icon('checkSquare')} Isi Capaian Kompetensi</button>
              <button class="btn btn-wa btn-sm" onclick="sendFullReportWa('${current.id}')">${icon('wa')} Kirim ke WA Ortu</button>
              <button class="btn btn-outline btn-sm" onclick="downloadStudentReportWord('${current.id}')">${icon('fileText')} Simpan Word</button>
              <button class="btn btn-excel btn-sm" onclick="exportStudentReportExcel('${current.id}')">${icon('sheet')} Simpan Excel</button>
              <button class="btn btn-primary btn-sm" onclick="printStudentReport('${current.id}')">${icon('printer')} Simpan PDF / Cetak</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Editor Catatan Wali Kelas untuk Laporan -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Catatan Guru / Wali Kelas untuk ${escapeHtml(current.name)}</h3>
            <p class="card-subtitle">Teks ini otomatis masuk ke pratinjau laporan di bawah, hasil cetak PDF, & pesan WA</p>
          </div>
        </div>
        <div class="card-body">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label" for="rep-homeroomNote">Catatan Perkembangan Belajar &amp; Sikap</label>
              <textarea id="rep-homeroomNote" class="textarea" rows="3" placeholder="Tulis catatan perkembangan siswa..." onchange="saveReportNoteField('${current.id}')">${escapeHtml(rNote.homeroomNote || '')}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label" for="rep-recommendation">Rekomendasi / Tindak Lanjut untuk Orang Tua</label>
              <textarea id="rep-recommendation" class="textarea" rows="3" placeholder="Saran pendampingan di rumah, pengayaan, atau remedial..." onchange="saveReportNoteField('${current.id}')">${escapeHtml(rNote.recommendation || '')}</textarea>
            </div>
          </div>
        </div>
      </div>

      <!-- Pratinjau Dokumen Rapor A4 -->
      ${reportDocHtml}
    </div>
  `;
}

function stepReportStudent(delta) {
  const cls = window.reportViewState.className;
  const students = appState.students.filter(s => cls === 'ALL' || s.className === cls);
  const idx = students.findIndex(s => s.id === window.reportViewState.studentId);
  const next = students[idx + delta];
  if (next) {
    window.reportViewState.studentId = next.id;
    renderCurrentView();
  }
}

function saveReportNoteField(studentId) {
  const homeroomNote = document.getElementById('rep-homeroomNote')?.value.trim() || '';
  const recommendation = document.getElementById('rep-recommendation')?.value.trim() || '';
  appState.reportNotes[studentId] = { homeroomNote, recommendation };
  saveState();
  showToast('Catatan laporan siswa disimpan.', 'success');
  renderCurrentView();
}

function isPersonalTeacherLicenseReport() {
  return !(typeof isSchoolLicenseAccount === 'function' && isSchoolLicenseAccount(activeAccount));
}

function buildPersonalStudentReportEntry(student) {
  const p = appState.profile || {};
  const att = getStudentAttendanceStats(student.id);
  const ekskuls = (appState.extracurriculars || []).filter(e => e.studentId === student.id);
  const rNote = (appState.reportNotes && appState.reportNotes[student.id]) || {};
  const subjects = Array.isArray(appState.subjects) ? appState.subjects : [];

  const grades = subjects.map(subj => {
    const rec = (appState.grades && appState.grades[`${subj}__${student.id}`]) || {};
    const sum = calculateGradeSummary(rec, subj, student.className);
    const comp = typeof buildCompetencyDescription === 'function'
      ? buildCompetencyDescription(subj, student.className, sum.finalScore, sum.kkm, rec.competencyNote || '', appState.competencyTargets || {})
      : { lines: [], fullText: '' };
    return {
      subject: subj,
      kkm: sum.kkm,
      avgDaily: sum.avgDaily,
      uts: sum.uts,
      uas: sum.uas,
      praktik: sum.praktik,
      finalScore: sum.finalScore,
      predicate: sum.predicate,
      status: sum.status,
      competencyLines: Array.isArray(comp.lines) ? comp.lines : [],
      competencyText: comp.fullText || ''
    };
  });

  const combinedNote = [rNote.homeroomNote, rNote.recommendation].filter(Boolean).join('\n');
  const fase = typeof inferKurikulumFase === 'function'
    ? inferKurikulumFase(student.className, p.schoolLevel || activeAccount?.schoolLevel || '')
    : 'D';

  return {
    key: student.id,
    student,
    profile: {
      schoolName: p.schoolName || activeAccount?.schoolName || 'SEKOLAH / MADRASAH',
      schoolAddress: p.schoolAddress || '-',
      schoolCity: p.schoolCity || 'Kota',
      academicYear: p.academicYear || '2026/2027',
      semester: p.semester || 'Ganjil',
      teacherName: p.teacherName || activeAccount?.teacherName || '...........................',
      teacherNip: p.teacherNip || '-',
      principalName: p.principalName || '...........................',
      principalNip: p.principalNip || '-',
      fase
    },
    report: {
      attendance: att,
      grades,
      extracurriculars: ekskuls,
      homeroomNote: combinedNote,
      recommendation: rNote.recommendation || ''
    }
  };
}

function buildStudentReportHtml(student) {
  // Khusus Paket Guru Individu (Lisensi Personal): gunakan format 2 Lembar Laporan Hasil Belajar
  // sama persis seperti Portal Admin pada Paket Sekolah (Lisensi Instansi)
  if (isPersonalTeacherLicenseReport() && typeof buildSchoolAdminStudentReportHtml === 'function') {
    return buildSchoolAdminStudentReportHtml(buildPersonalStudentReportEntry(student), false);
  }

  const p = appState.profile;
  const att = getStudentAttendanceStats(student.id);
  const ekskuls = appState.extracurriculars.filter(e => e.studentId === student.id);
  const notes = appState.studentNotes.filter(n => n.studentId === student.id);
  const rNote = appState.reportNotes[student.id] || {};

  const gradeRows = appState.subjects.map((subj, idx) => {
    const rec = appState.grades[`${subj}__${student.id}`] || {};
    const sum = calculateGradeSummary(rec, subj, student.className);
    const comp = typeof buildCompetencyDescription === 'function'
      ? buildCompetencyDescription(subj, student.className, sum.finalScore, sum.kkm, rec.competencyNote || '', appState.competencyTargets || {})
      : { lines: [], fullText: '' };
    return `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td><strong>${escapeHtml(subj)}</strong></td>
        <td class="text-center">${sum.kkm}</td>
        <td class="text-center">${sum.avgDaily ?? '-'}</td>
        <td class="text-center">${sum.uts ?? '-'}</td>
        <td class="text-center">${sum.uas ?? '-'}</td>
        <td class="text-center">${sum.praktik ?? '-'}</td>
        <td class="text-center"><strong>${sum.finalScore ?? '-'}</strong></td>
        <td class="text-center">${sum.predicate}</td>
        <td>${sum.status}</td>
        <td style="font-size:11.5px;line-height:1.4;min-width:190px;">
          ${comp.lines.length > 0
            ? comp.lines.map(ln => `<div>${escapeHtml(ln)}</div>`).join('')
            : '<span class="text-muted" style="font-style:italic;">-</span>'}
        </td>
      </tr>
    `;
  }).join('');

  return `
    <div class="report-paper">
      ${buildKopSekolahHtml()}
      <div class="report-title">LAPORAN PERKEMBANGAN BELAJAR SISWA</div>

      <div class="report-meta-grid">
        <div>
          <div class="report-meta-row"><span class="label">Nama Siswa</span><span>: <strong>${escapeHtml(student.name)}</strong></span></div>
          <div class="report-meta-row"><span class="label">NIS / NISN</span><span>: ${escapeHtml(student.nis || '-')} / ${escapeHtml(student.nisn || '-')}</span></div>
          <div class="report-meta-row"><span class="label">Kelas</span><span>: ${escapeHtml(student.className || '-')}</span></div>
        </div>
        <div>
          <div class="report-meta-row"><span class="label">Tahun Ajaran</span><span>: ${escapeHtml(p.academicYear || '-')}</span></div>
          <div class="report-meta-row"><span class="label">Semester</span><span>: ${escapeHtml(p.semester || '-')}</span></div>
          <div class="report-meta-row"><span class="label">Orang Tua / Wali</span><span>: ${escapeHtml(student.parentName || '-')}</span></div>
        </div>
      </div>

      <div class="report-section-title">A. Rekapitulasi Nilai Akademik</div>
      <table class="report-table">
        <thead>
          <tr>
            <th style="width:32px;">No</th>
            <th>Mata Pelajaran</th>
            <th>KKM</th>
            <th>Rata NH</th>
            <th>UTS</th>
            <th>UAS</th>
            <th>Praktik</th>
            <th>Nilai Akhir</th>
            <th>Pred.</th>
            <th>Keterangan</th>
            <th>Capaian Kompetensi</th>
          </tr>
        </thead>
        <tbody>${gradeRows}</tbody>
      </table>

      <div class="report-section-title">B. Rekapitulasi Kehadiran</div>
      <table class="report-table">
        <thead>
          <tr>
            <th class="text-center">Hadir</th>
            <th class="text-center">Sakit</th>
            <th class="text-center">Izin</th>
            <th class="text-center">Tanpa Keterangan (Alfa)</th>
            <th class="text-center">Terlambat</th>
            <th class="text-center">Persentase Kehadiran</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="text-center">${att.H} hari</td>
            <td class="text-center">${att.S} hari</td>
            <td class="text-center">${att.I} hari</td>
            <td class="text-center">${att.A} hari</td>
            <td class="text-center">${att.T} kali</td>
            <td class="text-center"><strong>${att.percent}%</strong></td>
          </tr>
        </tbody>
      </table>

      <div class="report-section-title">C. Kegiatan Ekstrakurikuler</div>
      <table class="report-table">
        <thead>
          <tr>
            <th style="width:32px;">No</th>
            <th>Nama Ekstrakurikuler</th>
            <th class="text-center" style="width:76px;">Predikat</th>
            <th>Keterangan / Capaian</th>
          </tr>
        </thead>
        <tbody>
          ${ekskuls.length === 0 ? `
            <tr><td colspan="4" class="text-center text-muted">Belum ada catatan ekstrakurikuler</td></tr>
          ` : ekskuls.map((e, i) => `
            <tr>
              <td class="text-center">${i + 1}</td>
              <td><strong>${escapeHtml(e.name)}</strong></td>
              <td class="text-center"><strong>${escapeHtml(e.predicate)}</strong></td>
              <td>${escapeHtml(e.description || '-')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="report-section-title">D. Catatan Guru / Wali Kelas &amp; Prestasi</div>
      <div style="border:1px solid #94a3b8;padding:10px 12px;font-size:12.5px;min-height:60px;background:#fcfdff;">
        <p style="margin:0 0 6px;"><strong>Catatan Perkembangan:</strong> ${escapeHtml(rNote.homeroomNote || 'Ananda mengikuti kegiatan pembelajaran dengan baik dan menunjukkan sikap positif di kelas.')}</p>
        ${rNote.recommendation ? `<p style="margin:0 0 6px;"><strong>Rekomendasi:</strong> ${escapeHtml(rNote.recommendation)}</p>` : ''}
        ${notes.length > 0 ? `
          <div style="margin-top:8px;padding-top:6px;border-top:1px dashed #cbd5e1;">
            <strong>Catatan Khusus / Prestasi:</strong>
            <ul style="margin:4px 0 0;padding-left:18px;">
              ${notes.map(n => `<li>[${escapeHtml(n.category)} — ${formatShortDateID(n.date)}] <strong>${escapeHtml(n.title)}</strong>: ${escapeHtml(n.content)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
      </div>

      <div class="signature-grid">
        <div>
          <div>Mengetahui,<br/>Orang Tua / Wali Siswa</div>
          <div class="sig-space"></div>
          <div class="sig-name">${escapeHtml(student.parentName || '...........................')}</div>
        </div>
        <div>
          <div>Mengetahui,<br/>Kepala Sekolah</div>
          <div class="sig-space"></div>
          <div class="sig-name">${escapeHtml(p.principalName || '...........................')}</div>
          <div>NIP. ${escapeHtml(p.principalNip || '-')}</div>
        </div>
        <div>
          <div>${escapeHtml(p.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Guru / Wali Kelas</div>
          <div class="sig-space"></div>
          <div class="sig-name">${escapeHtml(p.teacherName || '...........................')}</div>
          <div>NIP. ${escapeHtml(p.teacherNip || '-')}</div>
        </div>
      </div>
    </div>
  `;
}

function printStudentReport(studentId) {
  const st = appState.students.find(s => s.id === studentId);
  if (!st) return;
  printDocumentHtml(buildStudentReportHtml(st));
}

function downloadStudentReportWord(studentId) {
  const student = appState.students.find(s => s.id === studentId);
  if (!student) return;

  // Khusus Paket Guru Individu (Lisensi Personal): simpan Word format 2 Lembar Laporan Hasil Belajar
  if (isPersonalTeacherLicenseReport() && typeof buildSchoolAdminStudentReportWordHtml === 'function') {
    const entry = buildPersonalStudentReportEntry(student);
    const bodyHtml2Page = buildSchoolAdminStudentReportWordHtml(entry);
    const safeName2 = String(student.name || 'Siswa').replace(/[^a-zA-Z0-9]+/g, '_');
    downloadReportHtmlAsWord(bodyHtml2Page, `Laporan_Hasil_Belajar_${safeName2}_${getTodayISO()}.doc`);
    return;
  }

  const p = appState.profile || {};
  const att = getStudentAttendanceStats(student.id);
  const ekskuls = appState.extracurriculars.filter(e => e.studentId === student.id);
  const notes = appState.studentNotes.filter(n => n.studentId === student.id);
  const rNote = appState.reportNotes[student.id] || {};

  const gradeRows = appState.subjects.map((subj, idx) => {
    const rec = appState.grades[`${subj}__${student.id}`] || {};
    const sum = calculateGradeSummary(rec, subj, student.className);
    const comp = typeof buildCompetencyDescription === 'function'
      ? buildCompetencyDescription(subj, student.className, sum.finalScore, sum.kkm, rec.competencyNote || '', appState.competencyTargets || {})
      : { lines: [] };
    return `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td><strong>${escapeHtml(subj)}</strong></td>
        <td class="text-center">${sum.kkm}</td>
        <td class="text-center">${sum.avgDaily ?? '-'}</td>
        <td class="text-center">${sum.uts ?? '-'}</td>
        <td class="text-center">${sum.uas ?? '-'}</td>
        <td class="text-center">${sum.praktik ?? '-'}</td>
        <td class="text-center"><strong>${sum.finalScore ?? '-'}</strong></td>
        <td class="text-center">${escapeHtml(sum.predicate)}</td>
        <td>${escapeHtml(sum.status)}</td>
        <td style="vertical-align:top;">${comp.lines.length ? comp.lines.map(l => escapeHtml(l)).join('<br/>') : '-'}</td>
      </tr>
    `;
  }).join('');

  const bodyHtml = `
    <div class="kop-word">
      <div style="font-size:14pt;font-weight:bold;">${escapeHtml((p.schoolName || 'SEKOLAH / MADRASAH').toUpperCase())}</div>
      <div style="font-size:9.5pt;">${escapeHtml(p.schoolAddress || '')}${p.schoolNpsn ? ` • NPSN: ${escapeHtml(p.schoolNpsn)}` : ''}</div>
      <div style="font-size:9.5pt;">Tahun Ajaran ${escapeHtml(p.academicYear || '-')} • Semester ${escapeHtml(p.semester || '-')}</div>
    </div>
    <div style="text-align:center;font-size:12pt;font-weight:bold;margin:8px 0 12px;">LAPORAN PERKEMBANGAN BELAJAR SISWA</div>

    <table style="margin-bottom:12px;">
      <tr>
        <td style="width:52%;vertical-align:top;border:none;padding:2px;">
          <table>
            <tr><td style="width:105px;border:none;padding:2px;">Nama Siswa</td><td style="width:10px;border:none;padding:2px;">:</td><td style="border:none;padding:2px;"><strong>${escapeHtml(student.name)}</strong></td></tr>
            <tr><td style="border:none;padding:2px;">NIS / NISN</td><td style="border:none;padding:2px;">:</td><td style="border:none;padding:2px;">${escapeHtml(student.nis || '-')} / ${escapeHtml(student.nisn || '-')}</td></tr>
            <tr><td style="border:none;padding:2px;">Kelas</td><td style="border:none;padding:2px;">:</td><td style="border:none;padding:2px;">${escapeHtml(student.className || '-')}</td></tr>
          </table>
        </td>
        <td style="width:48%;vertical-align:top;border:none;padding:2px;">
          <table>
            <tr><td style="width:110px;border:none;padding:2px;">Tahun Ajaran</td><td style="width:10px;border:none;padding:2px;">:</td><td style="border:none;padding:2px;">${escapeHtml(p.academicYear || '-')}</td></tr>
            <tr><td style="border:none;padding:2px;">Semester</td><td style="border:none;padding:2px;">:</td><td style="border:none;padding:2px;">${escapeHtml(p.semester || '-')}</td></tr>
            <tr><td style="border:none;padding:2px;">Orang Tua / Wali</td><td style="border:none;padding:2px;">:</td><td style="border:none;padding:2px;">${escapeHtml(student.parentName || '-')}</td></tr>
          </table>
        </td>
      </tr>
    </table>

    <div style="font-weight:bold;margin:8px 0 4px;">A. Rekapitulasi Nilai Akademik</div>
    <table class="km-table" style="margin-bottom:12px;">
      <thead>
        <tr>
          <th>No</th><th>Mata Pelajaran</th><th>KKM</th><th>Rata NH</th><th>UTS</th><th>UAS</th><th>Praktik</th><th>Akhir</th><th>Pred.</th><th>Ket.</th><th>Capaian Kompetensi</th>
        </tr>
      </thead>
      <tbody>${gradeRows}</tbody>
    </table>

    <div style="font-weight:bold;margin:8px 0 4px;">B. Rekapitulasi Kehadiran</div>
    <table class="km-table" style="margin-bottom:12px;">
      <thead>
        <tr><th>Hadir</th><th>Sakit</th><th>Izin</th><th>Alfa</th><th>Terlambat</th><th>Persentase</th></tr>
      </thead>
      <tbody>
        <tr>
          <td class="text-center">${att.H} hari</td>
          <td class="text-center">${att.S} hari</td>
          <td class="text-center">${att.I} hari</td>
          <td class="text-center">${att.A} hari</td>
          <td class="text-center">${att.T} kali</td>
          <td class="text-center"><strong>${att.percent}%</strong></td>
        </tr>
      </tbody>
    </table>

    <div style="font-weight:bold;margin:8px 0 4px;">C. Kegiatan Ekstrakurikuler</div>
    <table class="km-table" style="margin-bottom:12px;">
      <thead><tr><th style="width:32px;">No</th><th>Nama Ekstrakurikuler</th><th style="width:72px;">Predikat</th><th>Keterangan</th></tr></thead>
      <tbody>
        ${ekskuls.length === 0
          ? '<tr><td colspan="4" class="text-center">Belum ada catatan ekstrakurikuler</td></tr>'
          : ekskuls.map((e, i) => `<tr><td class="text-center">${i + 1}</td><td><strong>${escapeHtml(e.name)}</strong></td><td class="text-center">${escapeHtml(e.predicate)}</td><td>${escapeHtml(e.description || '-')}</td></tr>`).join('')}
      </tbody>
    </table>

    <div style="font-weight:bold;margin:8px 0 4px;">D. Catatan Guru / Wali Kelas &amp; Prestasi</div>
    <div style="border:1px solid #222222;padding:8px 10px;margin-bottom:18px;font-size:9.5pt;">
      <div><strong>Catatan Perkembangan:</strong> ${escapeHtml(rNote.homeroomNote || 'Ananda mengikuti kegiatan pembelajaran dengan baik dan menunjukkan sikap positif di kelas.')}</div>
      ${rNote.recommendation ? `<div style="margin-top:4px;"><strong>Rekomendasi:</strong> ${escapeHtml(rNote.recommendation)}</div>` : ''}
      ${notes.length ? `<div style="margin-top:6px;"><strong>Catatan Khusus / Prestasi:</strong><br/>${notes.map(n => `• [${escapeHtml(n.category)}] ${escapeHtml(n.title)}: ${escapeHtml(n.content)}`).join('<br/>')}</div>` : ''}
    </div>

    <table style="margin-top:16px;">
      <tr>
        <td style="width:33%;text-align:center;vertical-align:top;border:none;">
          Mengetahui,<br/>Orang Tua / Wali Siswa<br/><br/><br/><br/>
          <u><strong>${escapeHtml(student.parentName || '...........................')}</strong></u>
        </td>
        <td style="width:34%;text-align:center;vertical-align:top;border:none;">
          Mengetahui,<br/>Kepala Sekolah<br/><br/><br/><br/>
          <u><strong>${escapeHtml(p.principalName || '...........................')}</strong></u><br/>
          NIP. ${escapeHtml(p.principalNip || '-')}
        </td>
        <td style="width:33%;text-align:center;vertical-align:top;border:none;">
          ${escapeHtml(p.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Guru / Wali Kelas<br/><br/><br/><br/>
          <u><strong>${escapeHtml(p.teacherName || '...........................')}</strong></u><br/>
          NIP. ${escapeHtml(p.teacherNip || '-')}
        </td>
      </tr>
    </table>
  `;

  const safeName = String(student.name || 'Siswa').replace(/[^a-zA-Z0-9]+/g, '_');
  downloadReportHtmlAsWord(bodyHtml, `Laporan_Belajar_${safeName}_${getTodayISO()}.doc`);
}

function sendFullReportWa(studentId) {
  const st = appState.students.find(s => s.id === studentId);
  if (!st) return;
  const msg = generateFullReportWaMessage(st);
  openWaComposer(studentId, msg, `Kirim Laporan Belajar ${st.name} ke WA Orang Tua`);
}

/* ============================================================================
   CATATAN EKSTRAKURIKULER, BUKU ANEKDOT / BIMBINGAN & CHECKLIST ADMINISTRASI
   ============================================================================ */
function renderNotesView() {
  const tab = window.notesViewState.tab;
  return `
    <div class="stack">
      <div class="tabs">
        <button class="tab-btn ${tab === 'ekskul' ? 'active' : ''}" onclick="window.notesViewState.tab='ekskul'; renderCurrentView();">
          ${icon('award')} Catatan Ekstrakurikuler (${appState.extracurriculars.length})
        </button>
        <button class="tab-btn ${tab === 'anecdote' ? 'active' : ''}" onclick="window.notesViewState.tab='anecdote'; renderCurrentView();">
          ${icon('clipboard')} Catatan Bimbingan, Prestasi &amp; Kasus (${appState.studentNotes.length})
        </button>
        <button class="tab-btn ${tab === 'admin' ? 'active' : ''}" onclick="window.notesViewState.tab='admin'; renderCurrentView();">
          ${icon('checkSquare')} Checklist Administrasi Guru (${appState.adminChecklist.length})
        </button>
      </div>

      ${tab === 'ekskul' ? renderEkskulTab() : tab === 'anecdote' ? renderAnecdoteTab() : renderAdminChecklistTab()}
    </div>
  `;
}

function renderEkskulTab() {
  const filterId = window.notesViewState.studentFilter;
  const list = appState.extracurriculars.filter(e => filterId === 'ALL' || e.studentId === filterId);

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Catatan Ekstrakurikuler Siswa</h3>
          <p class="card-subtitle">Terhubung otomatis ke Laporan Belajar Siswa dan file Export Excel</p>
        </div>
        <div class="row">
          <button class="btn btn-excel btn-sm" onclick="exportEkskulAndNotesToExcel()">${icon('sheet')} Export Excel</button>
          <button class="btn btn-primary btn-sm" onclick="openEkskulModal()">${icon('plus')} Tambah Catatan Ekskul</button>
        </div>
      </div>
      <div class="card-body">
        <div class="toolbar">
          <select class="select select-sm" style="width:auto;" onchange="window.notesViewState.studentFilter=this.value; renderCurrentView();">
            <option value="ALL" ${filterId === 'ALL' ? 'selected' : ''}>Semua Siswa</option>
            ${appState.students.map(s => `<option value="${s.id}" ${filterId === s.id ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.className)})</option>`).join('')}
          </select>
        </div>

        ${list.length === 0 ? `
          <div class="empty-state">
            <h4>Belum ada catatan ekstrakurikuler</h4>
            <p>Catat kegiatan Pramuka, PMR, Futsal, KIR, Seni, Tahfidz, dan lainnya di sini.</p>
            <button class="btn btn-primary btn-sm" onclick="openEkskulModal()">${icon('plus')} Tambah Ekstrakurikuler</button>
          </div>
        ` : `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Nama Siswa</th>
                  <th>Kelas</th>
                  <th>Ekstrakurikuler</th>
                  <th>Semester</th>
                  <th class="text-center">Predikat</th>
                  <th>Deskripsi / Capaian</th>
                  <th class="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${list.map(e => {
                  const st = appState.students.find(s => s.id === e.studentId);
                  return `
                    <tr>
                      <td class="font-bold">${escapeHtml(st ? st.name : '(Siswa dihapus)')}</td>
                      <td><span class="badge badge-teal">${escapeHtml(st ? st.className : '-')}</span></td>
                      <td class="font-bold">${escapeHtml(e.name)}</td>
                      <td>${escapeHtml(e.semester || '-')}</td>
                      <td class="text-center"><span class="badge ${e.predicate === 'A' ? 'badge-success' : e.predicate === 'B' ? 'badge-info' : 'badge-warning'}">${escapeHtml(e.predicate)}</span></td>
                      <td>${escapeHtml(e.description || '-')}</td>
                      <td class="text-right" style="white-space:nowrap;">
                        <button class="btn btn-outline btn-xs" onclick="openEkskulModal('${e.id}')">${icon('edit')}</button>
                        <button class="btn btn-danger-soft btn-xs" onclick="deleteEkskul('${e.id}')">${icon('trash')}</button>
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

function openEkskulModal(ekskulId = null) {
  if (appState.students.length === 0) {
    showToast('Tambahkan data siswa terlebih dahulu.', 'error');
    return;
  }
  const existing = ekskulId ? appState.extracurriculars.find(e => e.id === ekskulId) : null;
  const e = existing || { studentId: appState.students[0].id, name: '', semester: appState.profile.semester || 'Ganjil', predicate: 'A', description: '' };

  openModal({
    title: existing ? 'Edit Catatan Ekstrakurikuler' : 'Tambah Catatan Ekstrakurikuler',
    bodyHtml: `
      <form id="ekskul-form" class="form-grid" onsubmit="saveEkskulModal(event, '${ekskulId || ''}')">
        <div class="form-group full">
          <label class="form-label" for="eks-student">Pilih Siswa *</label>
          <select id="eks-student" class="select" required>
            ${appState.students.map(s => `<option value="${s.id}" ${s.id === e.studentId ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.className)})</option>`).join('')}
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label" for="eks-name">Nama Ekstrakurikuler *</label>
          <input id="eks-name" class="input" required value="${escapeHtml(e.name)}" placeholder="Contoh: Pramuka, PMR, Futsal, Paskibra, KIR, Seni Tari" />
        </div>
        <div class="form-group">
          <label class="form-label" for="eks-semester">Semester</label>
          <select id="eks-semester" class="select">
            <option value="Ganjil" ${e.semester === 'Ganjil' ? 'selected' : ''}>Ganjil</option>
            <option value="Genap" ${e.semester === 'Genap' ? 'selected' : ''}>Genap</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="eks-predicate">Predikat / Nilai</label>
          <select id="eks-predicate" class="select">
            <option value="A" ${e.predicate === 'A' ? 'selected' : ''}>A — Sangat Baik</option>
            <option value="B" ${e.predicate === 'B' ? 'selected' : ''}>B — Baik</option>
            <option value="C" ${e.predicate === 'C' ? 'selected' : ''}>C — Cukup</option>
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label" for="eks-desc">Deskripsi Keaktifan / Capaian</label>
          <textarea id="eks-desc" class="textarea" rows="3" placeholder="Uraikan keaktifan atau prestasi siswa...">${escapeHtml(e.description)}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="ekskul-form" class="btn btn-primary">Simpan</button>
    `
  });
}

function saveEkskulModal(ev, ekskulId) {
  ev.preventDefault();
  const payload = {
    studentId: document.getElementById('eks-student').value,
    name: document.getElementById('eks-name').value.trim(),
    semester: document.getElementById('eks-semester').value,
    predicate: document.getElementById('eks-predicate').value,
    description: document.getElementById('eks-desc').value.trim()
  };
  if (ekskulId) {
    const idx = appState.extracurriculars.findIndex(x => x.id === ekskulId);
    if (idx !== -1) appState.extracurriculars[idx] = { ...appState.extracurriculars[idx], ...payload };
  } else {
    appState.extracurriculars.push({ id: generateId('eks'), ...payload });
  }
  saveState();
  closeModal();
  showToast('Catatan ekstrakurikuler disimpan.', 'success');
  renderCurrentView();
}

function deleteEkskul(id) {
  confirmAction('Hapus Catatan Ekskul', 'Yakin ingin menghapus catatan ekstrakurikuler ini?', () => {
    appState.extracurriculars = appState.extracurriculars.filter(e => e.id !== id);
    saveState();
    showToast('Catatan dihapus.', 'info');
    renderCurrentView();
  }, 'Hapus');
}

/* Tab Catatan Bimbingan / Prestasi / Kejadian Khusus */
function renderAnecdoteTab() {
  const filterId = window.notesViewState.studentFilter;
  const list = [...appState.studentNotes]
    .filter(n => filterId === 'ALL' || n.studentId === filterId)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const badgeForCat = cat => {
    if (cat === 'Prestasi') return 'badge-success';
    if (cat === 'Kedisiplinan') return 'badge-danger';
    if (cat === 'Bimbingan Belajar') return 'badge-info';
    if (cat === 'Kesehatan') return 'badge-warning';
    return 'badge-indigo';
  };

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Buku Anekdot — Catatan Bimbingan, Prestasi &amp; Kejadian Siswa</h3>
          <p class="card-subtitle">Dokumentasikan prestasi, konseling, kedisiplinan, & tindak lanjut komunikasi dengan orang tua</p>
        </div>
        <div class="row">
          <button class="btn btn-excel btn-sm" onclick="exportEkskulAndNotesToExcel()">${icon('sheet')} Export Excel</button>
          <button class="btn btn-primary btn-sm" onclick="openStudentNoteModal()">${icon('plus')} Tambah Catatan</button>
        </div>
      </div>
      <div class="card-body">
        <div class="toolbar">
          <select class="select select-sm" style="width:auto;" onchange="window.notesViewState.studentFilter=this.value; renderCurrentView();">
            <option value="ALL" ${filterId === 'ALL' ? 'selected' : ''}>Semua Siswa</option>
            ${appState.students.map(s => `<option value="${s.id}" ${filterId === s.id ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.className)})</option>`).join('')}
          </select>
        </div>

        ${list.length === 0 ? `
          <div class="empty-state">
            <h4>Belum ada catatan siswa</h4>
            <p>Tambahkan catatan prestasi, bimbingan belajar, atau kejadian khusus siswa.</p>
            <button class="btn btn-primary btn-sm" onclick="openStudentNoteModal()">${icon('plus')} Tambah Catatan</button>
          </div>
        ` : `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Siswa</th>
                  <th>Kategori</th>
                  <th>Judul &amp; Uraian Catatan</th>
                  <th>Tindak Lanjut</th>
                  <th class="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${list.map(n => {
                  const st = appState.students.find(s => s.id === n.studentId);
                  return `
                    <tr>
                      <td style="white-space:nowrap;">${formatShortDateID(n.date)}</td>
                      <td>
                        <div class="font-bold">${escapeHtml(st ? st.name : '-')}</div>
                        <div class="text-muted" style="font-size:11.5px;">${escapeHtml(st ? st.className : '')}</div>
                      </td>
                      <td><span class="badge ${badgeForCat(n.category)}">${escapeHtml(n.category)}</span></td>
                      <td>
                        <div class="font-bold">${escapeHtml(n.title)}</div>
                        <div class="text-muted" style="font-size:12.5px;">${escapeHtml(n.content)}</div>
                      </td>
                      <td>${escapeHtml(n.followUp || '-')}</td>
                      <td class="text-right" style="white-space:nowrap;">
                        ${st ? `<button class="btn btn-wa-soft btn-xs" onclick="sendNoteWa('${n.id}')" title="Kirim catatan ini ke WA Ortu">${icon('wa')}</button>` : ''}
                        <button class="btn btn-outline btn-xs" onclick="openStudentNoteModal('${n.id}')">${icon('edit')}</button>
                        <button class="btn btn-danger-soft btn-xs" onclick="deleteStudentNote('${n.id}')">${icon('trash')}</button>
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

function sendNoteWa(noteId) {
  const n = appState.studentNotes.find(x => x.id === noteId);
  if (!n) return;
  const st = appState.students.find(s => s.id === n.studentId);
  if (!st) return;
  const p = appState.profile;
  const msg = `Assalamu'alaikum / Selamat pagi ${st.parentName || 'Bapak/Ibu'},\n\nSaya *${p.teacherName || 'Guru'}* (${p.schoolName || 'Sekolah'}) ingin menyampaikan catatan (${n.category}) mengenai ananda *${st.name}* (${st.className}) pada tanggal ${formatDateID(n.date)}:\n\n*${n.title}*\n${n.content}\n${n.followUp ? `\nTindak Lanjut: ${n.followUp}` : ''}\n\nTerima kasih atas perhatian dan kerja sama Bapak/Ibu.`;
  openWaComposer(st.id, msg, `Kirim Catatan ${n.category} ke WA Orang Tua`);
}

function openStudentNoteModal(noteId = null) {
  if (appState.students.length === 0) {
    showToast('Tambahkan data siswa terlebih dahulu.', 'error');
    return;
  }
  const existing = noteId ? appState.studentNotes.find(n => n.id === noteId) : null;
  const n = existing || {
    date: getTodayISO(), studentId: appState.students[0].id,
    category: 'Bimbingan Belajar', title: '', content: '', followUp: ''
  };
  const cats = ['Prestasi', 'Bimbingan Belajar', 'Kedisiplinan', 'Kesehatan', 'Komunikasi Orang Tua', 'Lainnya'];

  openModal({
    title: existing ? 'Edit Catatan Siswa' : 'Tambah Catatan Bimbingan / Prestasi / Kejadian',
    wide: true,
    bodyHtml: `
      <form id="stunote-form" class="form-grid" onsubmit="saveStudentNoteModal(event, '${noteId || ''}')">
        <div class="form-group">
          <label class="form-label" for="sn-date">Tanggal *</label>
          <input id="sn-date" type="date" class="input" required value="${escapeHtml(n.date)}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="sn-cat">Kategori *</label>
          <select id="sn-cat" class="select">
            ${cats.map(c => `<option value="${c}" ${n.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label" for="sn-student">Pilih Siswa *</label>
          <select id="sn-student" class="select" required>
            ${appState.students.map(s => `<option value="${s.id}" ${s.id === n.studentId ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.className)})</option>`).join('')}
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label" for="sn-title">Judul / Ringkasan Singkat *</label>
          <input id="sn-title" class="input" required value="${escapeHtml(n.title)}" placeholder="Contoh: Juara 1 Lomba, Perlu Pendampingan Matematika, dll." />
        </div>
        <div class="form-group full">
          <label class="form-label" for="sn-content">Uraian Catatan *</label>
          <textarea id="sn-content" class="textarea" rows="3" required placeholder="Tuliskan detail kejadian atau perkembangan siswa...">${escapeHtml(n.content)}</textarea>
        </div>
        <div class="form-group full">
          <label class="form-label" for="sn-followup">Tindak Lanjut / Rencana Pembinaan</label>
          <input id="sn-followup" class="input" value="${escapeHtml(n.followUp)}" placeholder="Misal: Hubungi orang tua via WA, berikan latihan tambahan..." />
        </div>
      </form>
    `,
    footerHtml: `
      <button class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="stunote-form" class="btn btn-primary">Simpan Catatan</button>
    `
  });
}

function saveStudentNoteModal(ev, noteId) {
  ev.preventDefault();
  const payload = {
    date: document.getElementById('sn-date').value,
    category: document.getElementById('sn-cat').value,
    studentId: document.getElementById('sn-student').value,
    title: document.getElementById('sn-title').value.trim(),
    content: document.getElementById('sn-content').value.trim(),
    followUp: document.getElementById('sn-followup').value.trim()
  };
  if (noteId) {
    const idx = appState.studentNotes.findIndex(x => x.id === noteId);
    if (idx !== -1) appState.studentNotes[idx] = { ...appState.studentNotes[idx], ...payload };
  } else {
    appState.studentNotes.push({ id: generateId('note'), ...payload });
  }
  saveState();
  closeModal();
  showToast('Catatan siswa tersimpan.', 'success');
  renderCurrentView();
}

function deleteStudentNote(id) {
  confirmAction('Hapus Catatan', 'Hapus catatan siswa ini?', () => {
    appState.studentNotes = appState.studentNotes.filter(n => n.id !== id);
    saveState();
    showToast('Catatan dihapus.', 'info');
    renderCurrentView();
  }, 'Hapus');
}

/* Tab Checklist Administrasi Guru */
function renderAdminChecklistTab() {
  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Checklist &amp; Catatan Tugas Administrasi Guru</h3>
          <p class="card-subtitle">Pantau kelengkapan RPP/Modul Ajar, kisi-kisi soal, rekap absensi, & jadwal rapat</p>
        </div>
      </div>
      <div class="card-body">
        <form class="row" style="margin-bottom:16px;" onsubmit="addAdminTask(event)">
          <input id="chk-new-title" class="input input-sm" style="flex:1;min-width:220px;" required placeholder="Tambahkan tugas administrasi baru (misal: Cetak Rapor Tengah Semester)..." />
          <input id="chk-new-deadline" type="date" class="input input-sm" style="width:auto;" value="${getOffsetDateISO(7)}" />
          <button type="submit" class="btn btn-primary btn-sm">${icon('plus')} Tambah</button>
        </form>

        ${appState.adminChecklist.length === 0 ? `
          <div class="empty-state"><p>Belum ada daftar tugas administrasi.</p></div>
        ` : `
          <div class="stack" style="gap:8px;">
            ${appState.adminChecklist.map(item => `
              <div class="checklist-item ${item.done ? 'done' : ''}">
                <label class="row" style="cursor:pointer;gap:10px;flex:1;">
                  <input type="checkbox" ${item.done ? 'checked' : ''} onchange="toggleAdminTask('${item.id}')" />
                  <span class="checklist-text font-bold">${escapeHtml(item.title)}</span>
                </label>
                <div class="row" style="gap:8px;">
                  <span class="badge ${item.done ? 'badge-success' : 'badge-warning'}">${item.done ? 'Selesai' : `Target: ${formatShortDateID(item.deadline)}`}</span>
                  <button class="btn btn-danger-soft btn-xs" onclick="deleteAdminTask('${item.id}')">${icon('trash')}</button>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>
  `;
}

function addAdminTask(e) {
  e.preventDefault();
  const titleEl = document.getElementById('chk-new-title');
  const dlEl = document.getElementById('chk-new-deadline');
  const title = titleEl.value.trim();
  if (!title) return;
  appState.adminChecklist.unshift({
    id: generateId('chk'),
    title,
    deadline: dlEl.value || getTodayISO(),
    done: false
  });
  saveState();
  showToast('Tugas administrasi ditambahkan.', 'success');
  renderCurrentView();
}

function toggleAdminTask(id) {
  const item = appState.adminChecklist.find(c => c.id === id);
  if (!item) return;
  item.done = !item.done;
  saveState();
  renderCurrentView();
}

function deleteAdminTask(id) {
  appState.adminChecklist = appState.adminChecklist.filter(c => c.id !== id);
  saveState();
  renderCurrentView();
}
