/* ============================================================================
   views-grades.js — Rekap Nilai Siswa Dinamis (NH 1..N, Komponen Kustom, Bobot & Ranking Otomatis)
   ============================================================================ */

window.gradesViewState = {
  subject: '',
  className: 'ALL',
  showColumnEditor: false,
  competencyScope: ''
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
  const cfg = getSubjectGradeConfig(subj, cls === 'ALL' ? '' : cls);
  const totalWeight = getGradeConfigTotalWeight(cfg);

  // Ringkasan string bobot yang aktif
  const weightParts = [];
  if (cfg.dailyCount > 0 && cfg.dailyWeight > 0) weightParts.push(`NH ${cfg.dailyWeight}%`);
  (cfg.components || []).forEach(c => {
    if (c.weight > 0) weightParts.push(`${c.label} ${c.weight}%`);
  });
  const weightSummaryText = weightParts.length > 0 ? weightParts.join(' • ') : 'Rata-rata Sederhana';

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

  const nhIndices = Array.from({ length: cfg.dailyCount }, (_, i) => i + 1);

  return `
    <div class="stack">
      <!-- Ringkasan Cepat -->
      <div class="grid-4">
        <div class="stat-card">
          <div>
            <div class="stat-label">Mata Pelajaran Aktif</div>
            <div class="stat-value" style="font-size:19px;">${escapeHtml(subj || 'Belum Ada Mapel')}</div>
            <div class="stat-desc">KKM: ${cfg.kkm} • ${escapeHtml(weightSummaryText)}</div>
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
            <div class="stat-desc">Nilai Akhir ≥ ${cfg.kkm}</div>
          </div>
          <div class="stat-icon green">${ICONS.checkSquare}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Perlu Remedial</div>
            <div class="stat-value" style="color:var(--danger);">${remedialCount}</div>
            <div class="stat-desc">Nilai Akhir &lt; ${cfg.kkm}</div>
          </div>
          <div class="stat-icon rose">${ICONS.alert}</div>
        </div>
      </div>

      <!-- Tabel Rekap Nilai -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Buku Nilai${subj ? ` — ${escapeHtml(subj)}` : ''}</h3>
            <p class="card-subtitle">Ketik nilai (0–100) langsung pada kotak; Rata-rata NH, Nilai Akhir berbobot, Predikat, &amp; Ranking dihitung otomatis</p>
          </div>
          <div class="row">
            <button class="btn btn-outline btn-sm" onclick="openAddSubjectModal()">${icon('plus')} Tambah Mapel</button>
            ${subj ? `<button class="btn btn-danger-soft btn-sm" onclick="confirmDeleteSubject('${escapeHtml(subj)}')">${icon('trash')} Hapus Mapel</button>` : ''}
            ${subj ? `
              <button class="btn ${window.gradesViewState.showColumnEditor ? 'btn-primary' : 'btn-outline'} btn-sm" onclick="toggleGradeColumnEditor()">
                ${icon('edit')} Atur Kolom &amp; Bobot
              </button>
            ` : ''}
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

          <!-- Panel Atur Kolom NH & Komponen Bobot (UTS/UAS/Praktik/dll.) -->
          ${subj && window.gradesViewState.showColumnEditor ? renderGradeColumnEditorPanel(subj, cfg, totalWeight) : ''}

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
              ${subj ? `
                <button type="button" class="btn btn-outline btn-xs" onclick="addDailyGradeColumn()" title="Tambah kolom Nilai Harian (NH ${cfg.dailyCount + 1})">
                  ${icon('plus')} Tambah NH ${cfg.dailyCount + 1}
                </button>
                <button type="button" class="btn btn-outline btn-xs" onclick="openAddGradeComponentModal()" title="Tambah kolom penilaian baru (mis. Praktik, Proyek, STS, SAS, Kuis)">
                  ${icon('plus')} Tambah Kolom Nilai
                </button>
              ` : ''}
            </div>
            <div class="row" style="gap:8px;">
              <span class="weight-total-pill ${totalWeight === 100 ? 'ok' : 'warn'}" style="font-size:11.5px;padding:3px 9px;">
                Total Bobot: ${totalWeight}% ${totalWeight === 100 ? '✓' : '(Sesuaikan 100%)'}
              </span>
            </div>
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
                    ${nhIndices.map(n => `
                      <th class="text-center grade-col-th">
                        <div class="grade-th-inner">
                          <span>NH ${n}</span>
                          ${n === cfg.dailyCount ? `<button type="button" class="grade-th-del" title="Hapus kolom NH ${n}" onclick="removeLastDailyGradeColumn()">✕</button>` : ''}
                        </div>
                      </th>
                    `).join('')}
                    ${cfg.dailyCount > 0 ? `
                      <th class="text-center grade-col-th">
                        <div class="grade-th-stack">
                          <span>Rata NH</span>
                          <span class="grade-th-weight">${cfg.dailyWeight}%</span>
                        </div>
                      </th>
                    ` : ''}
                    ${cfg.components.map(comp => `
                      <th class="text-center grade-col-th">
                        <div class="grade-th-stack">
                          <div class="grade-th-inner">
                            <span>${escapeHtml(comp.label)}</span>
                            <button type="button" class="grade-th-del" title="Hapus kolom ${escapeHtml(comp.label)}" onclick="removeGradeComponent('${escapeHtml(comp.id)}')">✕</button>
                          </div>
                          <span class="grade-th-weight ${comp.weight > 0 ? 'active' : ''}">${comp.weight}%</span>
                        </div>
                      </th>
                    `).join('')}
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
                      ${nhIndices.map(n => `
                        <td class="text-center">
                          <input type="number" min="0" max="100" class="grade-input" value="${rec[`nh${n}`] ?? ''}" onchange="updateGradeField('${escapeHtml(subj)}','${student.id}','nh${n}',this.value)" />
                        </td>
                      `).join('')}
                      ${cfg.dailyCount > 0 ? `<td class="text-center font-bold" style="background:var(--surface-alt);">${sum.avgDaily ?? '-'}</td>` : ''}
                      ${cfg.components.map(comp => `
                        <td class="text-center">
                          <input type="number" min="0" max="100" class="grade-input" value="${rec[comp.key] ?? ''}" onchange="updateGradeField('${escapeHtml(subj)}','${student.id}','${escapeHtml(comp.key)}',this.value)" />
                        </td>
                      `).join('')}
                      <td class="text-center font-bold" style="font-size:14px;color:${sum.status === 'Remedial' ? 'var(--danger)' : 'var(--primary)'};">${sum.finalScore ?? '-'}</td>
                      <td class="text-center"><span class="badge ${sum.predicate === 'A' ? 'badge-success' : sum.predicate === 'B' ? 'badge-teal' : sum.predicate === 'C' ? 'badge-warning' : sum.predicate === 'D' ? 'badge-danger' : 'badge-neutral'}">${sum.predicate}</span></td>
                      <td class="text-center font-bold">${rank === 1 ? '🏆 1' : rank}</td>
                      <td><span class="badge ${sum.statusBadge}">${sum.status}</span></td>
                      <td class="text-right" style="white-space:nowrap;">
                        <button class="btn btn-outline btn-xs" onclick="openStudentCompetencyModal('${escapeHtml(subj)}', '${student.id}')" title="Lihat atau ubah Capaian Kompetensi khusus siswa ini">Capaian</button>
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

      ${subj ? renderCompetencyTargetsCard(subj, classes, cls) : ''}
    </div>
  `;
}

/* ============================================================================
   INPUT CAPAIAN KOMPETENSI PER MATA PELAJARAN & JENJANG KELAS (PORTAL GURU)
   Otomatis tergabung ke Laporan Hasil Belajar (2 Lembar) di Portal Admin Sekolah
   ============================================================================ */
function getCompetencyScopeOptions(classes) {
  const opts = [];
  const levels = Array.from(new Set(
    (classes || []).map(c => typeof extractGradeLevelFromClass === 'function' ? extractGradeLevelFromClass(c) : '').filter(Boolean)
  )).sort((a, b) => Number(a) - Number(b));

  levels.forEach(lvl => {
    const lbl = typeof getGradeLevelDisplayLabel === 'function' ? getGradeLevelDisplayLabel(lvl) : `Jenjang Kelas ${lvl}`;
    opts.push({ value: `LEVEL_${lvl}`, label: `${lbl} (Semua Rombel)` });
  });
  (classes || []).forEach(c => {
    opts.push({ value: c, label: `Khusus Kelas ${c}` });
  });
  opts.push({ value: 'ALL', label: 'Semua Kelas (Umum Mapel Ini)' });
  return opts;
}

function renderCompetencyTargetsCard(subj, classes, activeClassFilter) {
  if (!appState.competencyTargets || typeof appState.competencyTargets !== 'object') {
    appState.competencyTargets = {};
  }
  const scopeOptions = getCompetencyScopeOptions(classes);
  let activeScope = window.gradesViewState.competencyScope;
  if (!activeScope || !scopeOptions.some(o => o.value === activeScope)) {
    if (activeClassFilter && activeClassFilter !== 'ALL') {
      const lvl = typeof extractGradeLevelFromClass === 'function' ? extractGradeLevelFromClass(activeClassFilter) : '';
      activeScope = (lvl && scopeOptions.some(o => o.value === `LEVEL_${lvl}`)) ? `LEVEL_${lvl}` : activeClassFilter;
    } else {
      activeScope = scopeOptions[0]?.value || 'ALL';
    }
    window.gradesViewState.competencyScope = activeScope;
  }

  const key = `${subj}__${activeScope}`;
  const current = appState.competencyTargets[key] || { achieved: '', needsSupport: '' };
  const activeScopeLabel = scopeOptions.find(o => o.value === activeScope)?.label || activeScope;

  const savedEntries = Object.entries(appState.competencyTargets)
    .filter(([k, v]) => k.startsWith(`${subj}__`) && v && (String(v.achieved || '').trim() || String(v.needsSupport || '').trim()))
    .map(([k, v]) => {
      const sc = k.slice(subj.length + 2);
      const lbl = scopeOptions.find(o => o.value === sc)?.label || (sc.startsWith('LEVEL_') ? getGradeLevelDisplayLabel(sc.slice(6)) : (sc === 'ALL' ? 'Semua Kelas' : `Kelas ${sc}`));
      return { key: k, scope: sc, label: lbl, achieved: v.achieved || '', needsSupport: v.needsSupport || '' };
    });

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Capaian Kompetensi — ${escapeHtml(subj)}</h3>
          <p class="card-subtitle">Diisi oleh guru mapel per jenjang kelas; otomatis masuk &amp; tergabung ke Laporan Hasil Belajar (2 Lembar) di Portal Admin Sekolah</p>
        </div>
        <span class="badge badge-teal">${savedEntries.length} Jenjang/Kelas Diisi</span>
      </div>
      <div class="card-body">
        <form class="form-grid" onsubmit="saveCompetencyTargetForm(event, '${escapeHtml(subj)}')">
          <div class="form-group full">
            <label class="form-label" for="comp-scope-select">Pilih Jenjang / Kelas untuk Mapel ${escapeHtml(subj)} *</label>
            <select id="comp-scope-select" class="select" onchange="window.gradesViewState.competencyScope=this.value; renderCurrentView();">
              ${scopeOptions.map(o => `<option value="${escapeHtml(o.value)}" ${o.value === activeScope ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="comp-achieved">Capaian Kompetensi yang Dikuasai / Unggul</label>
            <textarea id="comp-achieved" class="textarea" rows="3" placeholder="Contoh: Menjelaskan hakikat ilmu sains, alat laboratorium, dan langkah metode ilmiah dengan tepat">${escapeHtml(current.achieved || '')}</textarea>
            <span class="form-hint">Di rapor otomatis diawali <em>"Sangat baik / Baik dalam hal ..."</em> sesuai nilai akhir siswa.</span>
          </div>
          <div class="form-group">
            <label class="form-label" for="comp-support">Capaian Kompetensi yang Perlu Penguatan / Pendampingan</label>
            <textarea id="comp-support" class="textarea" rows="3" placeholder="Contoh: Mengklasifikasikan makhluk hidup dan melakukan pengukuran besaran pokok menggunakan alat ukur">${escapeHtml(current.needsSupport || '')}</textarea>
            <span class="form-hint">Di rapor otomatis diawali <em>"Perlu penguatan / pendampingan dalam hal ..."</em>.</span>
          </div>
          <div class="form-group full">
            <div class="row-between" style="flex-wrap:wrap;gap:8px;">
              <div class="text-muted" style="font-size:12px;">Target aktif: <strong>${escapeHtml(subj)} • ${escapeHtml(activeScopeLabel)}</strong></div>
              <button type="submit" class="btn btn-primary btn-sm">${icon('checkSquare')} Simpan Capaian Kompetensi</button>
            </div>
          </div>
        </form>

        ${savedEntries.length > 0 ? `
          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">
            <div style="font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:8px;">Capaian Kompetensi Tersimpan untuk ${escapeHtml(subj)}:</div>
            <div class="stack" style="gap:8px;">
              ${savedEntries.map(item => `
                <div style="padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--surface-alt);display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                  <div style="font-size:12.5px;">
                    <div style="font-weight:700;margin-bottom:3px;color:var(--primary);">${escapeHtml(item.label)}</div>
                    ${item.achieved ? `<div><strong>Dikuasai:</strong> ${escapeHtml(item.achieved)}</div>` : ''}
                    ${item.needsSupport ? `<div><strong>Perlu Penguatan:</strong> ${escapeHtml(item.needsSupport)}</div>` : ''}
                  </div>
                  <div class="row" style="gap:4px;flex-shrink:0;">
                    <button type="button" class="btn btn-outline btn-xs" onclick="window.gradesViewState.competencyScope='${escapeHtml(item.scope)}'; renderCurrentView();">Edit</button>
                    <button type="button" class="btn btn-danger-soft btn-xs" onclick="deleteCompetencyTarget('${escapeHtml(item.key)}')">✕</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function saveCompetencyTargetForm(e, subj) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const scope = document.getElementById('comp-scope-select')?.value || window.gradesViewState.competencyScope || 'ALL';
  const achieved = (document.getElementById('comp-achieved')?.value || '').trim();
  const needsSupport = (document.getElementById('comp-support')?.value || '').trim();
  if (!appState.competencyTargets || typeof appState.competencyTargets !== 'object') {
    appState.competencyTargets = {};
  }
  appState.competencyTargets[`${subj}__${scope}`] = { achieved, needsSupport };
  saveState();
  showToast(`Capaian Kompetensi ${subj} berhasil disimpan & disinkronkan!`, 'success');
  renderCurrentView();
}

function deleteCompetencyTarget(key) {
  if (appState.competencyTargets && appState.competencyTargets[key]) {
    delete appState.competencyTargets[key];
    saveState();
    showToast('Capaian Kompetensi dihapus.', 'info');
    renderCurrentView();
  }
}

function openStudentCompetencyModal(subj, studentId) {
  const student = appState.students.find(s => s.id === studentId);
  if (!student) return;
  const key = `${subj}__${studentId}`;
  const rec = appState.grades[key] || {};
  const sum = calculateGradeSummary(rec, subj, student.className);
  const autoDesc = typeof buildCompetencyDescription === 'function'
    ? buildCompetencyDescription(subj, student.className, sum.finalScore, sum.kkm, '', appState.competencyTargets).fullText
    : '';

  openModal({
    title: `Capaian Kompetensi — ${student.name} (${subj})`,
    bodyHtml: `
      <form id="stu-comp-form" class="stack" style="gap:12px;" onsubmit="saveStudentCompetencyOverride(event, '${escapeHtml(subj)}', '${studentId}')">
        <div class="alert alert-info" style="font-size:12.5px;">
          <div>
            <strong>Otomatis dari Jenjang/Kelas (${escapeHtml(student.className)} • Nilai Akhir: ${sum.finalScore ?? '-'}):</strong><br/>
            ${autoDesc ? escapeHtml(autoDesc).replace(/\n/g, '<br/>') : '<em>Belum diisi di panel Capaian Kompetensi mapel di bawah tabel nilai.</em>'}
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="stu-comp-override">Catatan Capaian Khusus Siswa Ini (Opsional — kosongkan untuk pakai otomatis di atas)</label>
          <textarea id="stu-comp-override" class="textarea" rows="4" placeholder="Kosongkan jika ingin memakai Capaian Kompetensi otomatis dari jenjang kelas...">${escapeHtml(rec.competencyNote || '')}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="stu-comp-form" class="btn btn-primary">Simpan</button>
    `
  });
}

function saveStudentCompetencyOverride(e, subj, studentId) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const key = `${subj}__${studentId}`;
  if (!appState.grades[key]) appState.grades[key] = {};
  appState.grades[key].competencyNote = (document.getElementById('stu-comp-override')?.value || '').trim();
  saveState();
  closeModal();
  showToast('Capaian Kompetensi siswa disimpan & disinkronkan.', 'success');
  renderCurrentView();
}

/* ============================================================================
   HALAMAN MENU KHUSUS: CAPAIAN KOMPETENSI (PORTAL GURU)
   Otomatis masuk ke Laporan Belajar Siswa & tersinkron ke Portal Admin Sekolah
   ============================================================================ */
function renderCompetenciesView() {
  if (!Array.isArray(appState.subjects)) appState.subjects = [];
  if (!appState.competencyTargets || typeof appState.competencyTargets !== 'object') {
    appState.competencyTargets = {};
  }
  if (appState.subjects.length === 0) {
    window.gradesViewState.subject = '';
  } else if (!window.gradesViewState.subject || !appState.subjects.includes(window.gradesViewState.subject)) {
    window.gradesViewState.subject = appState.subjects[0];
  }
  const subj = window.gradesViewState.subject;
  const cls = window.gradesViewState.className || 'ALL';
  const classes = getUniqueClasses();
  const students = appState.students.filter(s => cls === 'ALL' || s.className === cls);
  const totalConfigured = Object.values(appState.competencyTargets).filter(v =>
    v && (String(v.achieved || '').trim() || String(v.needsSupport || '').trim())
  ).length;
  const isSchoolGuru = typeof isSchoolLicenseAccount === 'function' && isSchoolLicenseAccount(activeAccount);

  return `
    <div class="stack">
      <div class="alert alert-success" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <strong>Sinkronisasi Otomatis Capaian Kompetensi:</strong> Deskripsi capaian kompetensi yang Anda isi di sini <strong>otomatis masuk ke Laporan Belajar Siswa</strong>${isSchoolGuru ? ' dan <strong>langsung tergabung ke Laporan Hasil Belajar (2 Lembar) di Portal Admin Sekolah</strong>' : ''}.
        </div>
        <button type="button" class="btn btn-primary btn-xs" onclick="navigateTo('reports')">Lihat Laporan Belajar →</button>
      </div>

      <!-- Bar Pilih Mata Pelajaran -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Pilih Mata Pelajaran yang Diampu</h3>
            <p class="card-subtitle">Total ${totalConfigured} capaian kompetensi jenjang/kelas sudah diisi</p>
          </div>
          <div class="row" style="gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="openAddSubjectModal()">${icon('plus')} Tambah Mapel</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="navigateTo('grades')">${icon('award')} Input Nilai</button>
          </div>
        </div>
        <div class="card-body">
          ${appState.subjects.length === 0 ? `
            <div class="empty-state">
              <h4>Belum ada mata pelajaran</h4>
              <p>Tambahkan mata pelajaran terlebih dahulu untuk mengisi Capaian Kompetensi.</p>
              <button type="button" class="btn btn-primary btn-sm" onclick="openAddSubjectModal()">${icon('plus')} Tambah Mata Pelajaran</button>
            </div>
          ` : `
            <div class="subject-pills-bar" style="margin-bottom:0;" aria-label="Pilih Mata Pelajaran">
              <span class="subject-pills-label">Mata Pelajaran:</span>
              ${appState.subjects.map(m => `
                <div class="subject-pill ${m === subj ? 'active' : ''}">
                  <button type="button" class="subject-pill-select" onclick="selectGradeSubject('${escapeHtml(m)}')">${escapeHtml(m)}</button>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>

      ${subj ? renderCompetencyTargetsCard(subj, classes, cls) : ''}

      <!-- Pratinjau Otomatis Capaian Kompetensi per Siswa -->
      ${subj ? `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Pratinjau Capaian Kompetensi Siswa — ${escapeHtml(subj)}</h3>
              <p class="card-subtitle">Kalimat berikut otomatis muncul di Laporan Belajar Siswa sesuai Nilai Akhir &amp; Jenjang Kelas tiap siswa</p>
            </div>
            <select class="select select-sm" style="width:auto;" onchange="window.gradesViewState.className=this.value; renderCurrentView();">
              <option value="ALL" ${cls === 'ALL' ? 'selected' : ''}>Semua Kelas (${appState.students.length} siswa)</option>
              ${classes.map(c => `<option value="${escapeHtml(c)}" ${cls === c ? 'selected' : ''}>Kelas ${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
          <div class="card-body">
            ${students.length === 0 ? `
              <div class="empty-state">
                <h4>Belum ada siswa di kelas ini</h4>
                <p>Tambahkan data siswa di menu Data Siswa untuk melihat pratinjau capaian kompetensi per siswa.</p>
              </div>
            ` : `
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th style="width:36px;" class="text-center">No</th>
                      <th style="min-width:170px;">Nama Siswa &amp; Kelas</th>
                      <th class="text-center" style="width:90px;">Nilai Akhir</th>
                      <th>Capaian Kompetensi (Otomatis di Laporan)</th>
                      <th class="text-right" style="width:110px;">Khusus</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${students.map((s, idx) => {
                      const rec = appState.grades[`${subj}__${s.id}`] || {};
                      const sum = calculateGradeSummary(rec, subj, s.className);
                      const comp = typeof buildCompetencyDescription === 'function'
                        ? buildCompetencyDescription(subj, s.className, sum.finalScore, sum.kkm, rec.competencyNote || '', appState.competencyTargets)
                        : { lines: [], fullText: '' };
                      return `
                        <tr>
                          <td class="text-center text-muted">${idx + 1}</td>
                          <td>
                            <div class="font-bold">${escapeHtml(s.name)}</div>
                            <div class="text-muted" style="font-size:11.5px;">Kelas ${escapeHtml(s.className || '-')}</div>
                          </td>
                          <td class="text-center font-bold" style="font-size:14px;color:var(--primary);">${sum.finalScore ?? '-'}</td>
                          <td style="font-size:12.5px;line-height:1.45;">
                            ${comp.lines.length > 0
                              ? comp.lines.map(ln => `<div>${escapeHtml(ln)}</div>`).join('')
                              : '<span class="text-muted" style="font-style:italic;">Belum diisi — isi pada form Capaian Kompetensi di atas.</span>'}
                            ${rec.competencyNote ? '<div style="margin-top:4px;"><span class="badge badge-indigo" style="font-size:10px;">Kustom khusus siswa ini</span></div>' : ''}
                          </td>
                          <td class="text-right">
                            <button type="button" class="btn btn-outline btn-xs" onclick="openStudentCompetencyModal('${escapeHtml(subj)}', '${s.id}')">${icon('edit')} Ubah</button>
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
      ` : ''}
    </div>
  `;
}

function renderGradeColumnEditorPanel(subj, cfg, totalWeight) {
  return `
    <div class="grade-config-panel">
      <div class="row-between" style="margin-bottom:12px;">
        <div>
          <strong style="font-size:14px;">Atur Kolom &amp; Bobot Nilai — ${escapeHtml(subj)}</strong>
          <div class="text-muted" style="font-size:12px;">Tambah/kurangi jumlah NH, edit atau hapus UTS/UAS/Praktik, atau tambah komponen baru. Nilai Akhir dihitung otomatis sesuai bobot (%).</div>
        </div>
        <div class="row" style="gap:8px;">
          <span class="weight-total-pill ${totalWeight === 100 ? 'ok' : 'warn'}">Total Bobot: ${totalWeight}% ${totalWeight === 100 ? '✓' : '(Idealnya 100%)'}</span>
          <button type="button" class="btn btn-outline btn-xs" onclick="resetSubjectGradeConfig()">Reset Ikuti Profil</button>
        </div>
      </div>

      <div class="grade-config-grid">
        <!-- Pengaturan NH (Nilai Harian) -->
        <div class="grade-config-box">
          <div class="grade-config-box-title">Nilai Harian (NH 1 – NH ${cfg.dailyCount})</div>
          <div class="row-between" style="gap:10px;margin-top:8px;">
            <div class="row" style="gap:6px;">
              <span class="form-label">Jumlah NH:</span>
              <button type="button" class="btn btn-outline btn-xs" ${cfg.dailyCount <= 0 ? 'disabled' : ''} onclick="removeLastDailyGradeColumn()">−</button>
              <strong style="min-width:22px;text-align:center;">${cfg.dailyCount}</strong>
              <button type="button" class="btn btn-primary btn-xs" onclick="addDailyGradeColumn()">+</button>
            </div>
            <div class="row" style="gap:6px;">
              <label class="form-label" for="cfg-daily-weight">Bobot (%):</label>
              <input id="cfg-daily-weight" type="number" min="0" max="100" class="input input-sm" style="width:74px;text-align:center;" value="${cfg.dailyWeight}" onchange="updateDailyGradeWeight(this.value)" />
            </div>
          </div>
        </div>

        <!-- Tambah Komponen Nilai Baru -->
        <div class="grade-config-box">
          <div class="grade-config-box-title">Tambah Komponen Nilai Baru</div>
          <div class="row" style="gap:8px;margin-top:8px;">
            <input id="inline-new-comp-label" type="text" class="input input-sm" style="flex:1;min-width:120px;" placeholder="Mis: Praktik, Proyek, STS, Kuis..." />
            <input id="inline-new-comp-weight" type="number" min="0" max="100" class="input input-sm" style="width:78px;text-align:center;" value="20" placeholder="%" />
            <button type="button" class="btn btn-primary btn-sm" onclick="addGradeComponentFromInline()">${icon('plus')} Tambah</button>
          </div>
        </div>
      </div>

      <!-- Daftar Komponen Aktif (UTS, UAS, Praktik, dll.) -->
      <div class="grade-comp-chips-grid">
        ${cfg.components.length === 0 ? `
          <div class="text-muted" style="font-size:12.5px;">Belum ada komponen tambahan selain NH. Tambahkan UTS, UAS, Praktik, atau lainnya di atas.</div>
        ` : cfg.components.map(comp => `
          <div class="grade-comp-item">
            <input type="text" class="input input-sm" style="flex:1;min-width:90px;font-weight:600;" value="${escapeHtml(comp.label)}" title="Ubah nama kolom" onchange="renameGradeComponent('${escapeHtml(comp.id)}', this.value)" />
            <div class="row" style="gap:4px;flex-shrink:0;">
              <input type="number" min="0" max="100" class="input input-sm" style="width:66px;text-align:center;" value="${comp.weight}" title="Bobot (%)" onchange="updateGradeComponentWeight('${escapeHtml(comp.id)}', this.value)" />
              <span class="text-muted" style="font-size:12px;font-weight:700;">%</span>
            </div>
            <button type="button" class="btn btn-danger-soft btn-xs" title="Hapus ${escapeHtml(comp.label)}" onclick="removeGradeComponent('${escapeHtml(comp.id)}')">${icon('trash')}</button>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function toggleGradeColumnEditor() {
  window.gradesViewState.showColumnEditor = !window.gradesViewState.showColumnEditor;
  renderCurrentView();
}

function addDailyGradeColumn() {
  const subj = window.gradesViewState.subject;
  if (!subj) return;
  const cfg = ensureSubjectGradeConfig(subj, window.gradesViewState.className === 'ALL' ? '' : window.gradesViewState.className);
  cfg.dailyCount = Math.min(20, (Number(cfg.dailyCount) || 0) + 1);
  saveState();
  showToast(`Kolom NH ${cfg.dailyCount} ditambahkan.`, 'success');
  renderCurrentView();
}

function removeLastDailyGradeColumn() {
  const subj = window.gradesViewState.subject;
  if (!subj) return;
  const cfg = ensureSubjectGradeConfig(subj, window.gradesViewState.className === 'ALL' ? '' : window.gradesViewState.className);
  if ((Number(cfg.dailyCount) || 0) <= 0) return;
  const removedNum = cfg.dailyCount;
  cfg.dailyCount = removedNum - 1;
  saveState();
  showToast(`Kolom NH ${removedNum} dihapus.`, 'info');
  renderCurrentView();
}

function updateDailyGradeWeight(rawVal) {
  const subj = window.gradesViewState.subject;
  if (!subj) return;
  const cfg = ensureSubjectGradeConfig(subj, window.gradesViewState.className === 'ALL' ? '' : window.gradesViewState.className);
  let v = Number(rawVal);
  if (Number.isNaN(v) || v < 0) v = 0;
  if (v > 100) v = 100;
  cfg.dailyWeight = v;
  saveState();
  renderCurrentView();
}

function addGradeComponentByData(label, weight) {
  const subj = window.gradesViewState.subject;
  if (!subj) return false;
  const cleaned = String(label || '').trim();
  if (!cleaned) {
    showToast('Mohon isi nama kolom penilaian terlebih dahulu.', 'error');
    return false;
  }
  let w = Number(weight);
  if (Number.isNaN(w) || w < 0) w = 0;
  if (w > 100) w = 100;

  const cfg = ensureSubjectGradeConfig(subj, window.gradesViewState.className === 'ALL' ? '' : window.gradesViewState.className);
  let fieldKey = '';
  const lower = cleaned.toLowerCase();
  if (lower === 'uts' && !cfg.components.some(c => c.key === 'uts')) fieldKey = 'uts';
  else if (lower === 'uas' && !cfg.components.some(c => c.key === 'uas')) fieldKey = 'uas';
  else if (lower === 'praktik' && !cfg.components.some(c => c.key === 'praktik')) fieldKey = 'praktik';
  else fieldKey = generateId('col');

  cfg.components.push({
    id: generateId('gcomp'),
    key: fieldKey,
    label: cleaned,
    weight: w
  });
  saveState();
  showToast(`Kolom "${cleaned}" (${w}%) berhasil ditambahkan!`, 'success');
  renderCurrentView();
  return true;
}

function addGradeComponentFromInline() {
  const label = document.getElementById('inline-new-comp-label')?.value || '';
  const weight = document.getElementById('inline-new-comp-weight')?.value ?? 20;
  addGradeComponentByData(label, weight);
}

function openAddGradeComponentModal() {
  openModal({
    title: `Tambah Kolom Penilaian — ${window.gradesViewState.subject}`,
    bodyHtml: `
      <form id="add-grade-comp-form" class="form-grid" onsubmit="submitAddGradeComponentModal(event)">
        <div class="form-group full">
          <label class="form-label" for="modal-gcomp-label">Nama Kolom Nilai *</label>
          <input id="modal-gcomp-label" class="input" required placeholder="Contoh: Praktik, Proyek P5, UTS, UAS, STS, SAS, Kuis, Sikap" />
        </div>
        <div class="form-group full">
          <label class="form-label" for="modal-gcomp-weight">Bobot Penilaian (%)</label>
          <input id="modal-gcomp-weight" type="number" min="0" max="100" class="input" value="20" />
          <span class="form-hint">Isi 0 jika hanya ingin mencatat nilai tanpa memengaruhi hitungan bobot Nilai Akhir, atau atur agar total seluruh bobot = 100%.</span>
        </div>
      </form>
    `,
    footerHtml: `
      <button class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="add-grade-comp-form" class="btn btn-primary">Tambahkan Kolom</button>
    `
  });
}

function submitAddGradeComponentModal(e) {
  e.preventDefault();
  const label = document.getElementById('modal-gcomp-label')?.value || '';
  const weight = document.getElementById('modal-gcomp-weight')?.value ?? 0;
  if (addGradeComponentByData(label, weight)) {
    closeModal();
  }
}

function renameGradeComponent(compId, newLabel) {
  const subj = window.gradesViewState.subject;
  if (!subj) return;
  const cleaned = String(newLabel || '').trim();
  if (!cleaned) return;
  const cfg = ensureSubjectGradeConfig(subj, window.gradesViewState.className === 'ALL' ? '' : window.gradesViewState.className);
  const comp = cfg.components.find(c => c.id === compId);
  if (!comp) return;
  comp.label = cleaned;
  saveState();
  renderCurrentView();
}

function updateGradeComponentWeight(compId, rawVal) {
  const subj = window.gradesViewState.subject;
  if (!subj) return;
  let w = Number(rawVal);
  if (Number.isNaN(w) || w < 0) w = 0;
  if (w > 100) w = 100;
  const cfg = ensureSubjectGradeConfig(subj, window.gradesViewState.className === 'ALL' ? '' : window.gradesViewState.className);
  const comp = cfg.components.find(c => c.id === compId);
  if (!comp) return;
  comp.weight = w;
  saveState();
  renderCurrentView();
}

function removeGradeComponent(compId) {
  const subj = window.gradesViewState.subject;
  if (!subj) return;
  const cfg = ensureSubjectGradeConfig(subj, window.gradesViewState.className === 'ALL' ? '' : window.gradesViewState.className);
  const target = cfg.components.find(c => c.id === compId);
  if (!target) return;
  confirmAction(
    `Hapus Kolom "${target.label}"`,
    `Yakin ingin menghapus kolom penilaian "${target.label}" dari Buku Nilai ${subj}? Nilai Akhir siswa akan langsung dihitung ulang secara otomatis.`,
    () => {
      cfg.components = cfg.components.filter(c => c.id !== compId);
      saveState();
      showToast(`Kolom "${target.label}" dihapus.`, 'info');
      renderCurrentView();
    },
    'Ya, Hapus Kolom',
    true
  );
}

function resetSubjectGradeConfig() {
  const subj = window.gradesViewState.subject;
  if (!subj) return;
  if (appState.gradeConfigs) delete appState.gradeConfigs[subj];
  saveState();
  showToast(`Kolom & bobot ${subj} dikembalikan mengikuti Profil Guru.`, 'info');
  renderCurrentView();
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
      if (appState.gradeConfigs) delete appState.gradeConfigs[subjectName];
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
  const cfg = getSubjectGradeConfig(subj, cls === 'ALL' ? '' : cls);
  const nhIndices = Array.from({ length: cfg.dailyCount }, (_, i) => i + 1);
  const students = appState.students.filter(s => cls === 'ALL' || s.className === cls);

  const weightSummary = [
    ...(cfg.dailyCount > 0 ? [`NH ${cfg.dailyWeight}%`] : []),
    ...cfg.components.map(c => `${c.label} ${c.weight}%`)
  ].join(', ');

  const rows = students.map((s, i) => {
    const rec = appState.grades[`${subj}__${s.id}`] || {};
    const sum = calculateGradeSummary(rec, subj, s.className);
    return `
      <tr>
        <td class="text-center">${i + 1}</td>
        <td>${escapeHtml(s.nis || '-')}</td>
        <td>${escapeHtml(s.name)}</td>
        <td class="text-center">${escapeHtml(s.className)}</td>
        ${nhIndices.map(n => `<td class="text-center">${rec[`nh${n}`] ?? '-'}</td>`).join('')}
        ${cfg.dailyCount > 0 ? `<td class="text-center"><strong>${sum.avgDaily ?? '-'}</strong></td>` : ''}
        ${cfg.components.map(c => `<td class="text-center">${rec[c.key] ?? '-'}</td>`).join('')}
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
      <p style="font-size:12.5px;margin-bottom:10px;">Guru Pengampu: <strong>${escapeHtml(p.teacherName || '-')}</strong> • Kelas: <strong>${escapeHtml(cls === 'ALL' ? 'Semua Kelas' : cls)}</strong> • KKM: <strong>${cfg.kkm}</strong> (Bobot: ${escapeHtml(weightSummary)})</p>
      <table class="report-table">
        <thead>
          <tr>
            <th>No</th><th>NIS</th><th>Nama Siswa</th><th>Kls</th>
            ${nhIndices.map(n => `<th>NH${n}</th>`).join('')}
            ${cfg.dailyCount > 0 ? '<th>Rata</th>' : ''}
            ${cfg.components.map(c => `<th>${escapeHtml(c.label)}</th>`).join('')}
            <th>Akhir</th><th>Pred</th><th>Ket</th>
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
