/* ============================================================================
   views-excel.js — Pusat Integrasi Excel (.xlsx), Backup JSON & Pengaturan Data
   ============================================================================ */

function renderExcelView() {
  const totalAttendanceDays = Object.keys(appState.attendance).length;
  const totalGrades = Object.keys(appState.grades).length;

  return `
    <div class="stack">
      <!-- Banner Export Lengkap -->
      <div class="hero-banner" style="background:linear-gradient(135deg, #1d6f42 0%, #15803d 55%, #0f766e 100%);">
        <div>
          <h2>Terhubung Penuh dengan Microsoft Excel &amp; Google Sheets</h2>
          <p>Unduh seluruh administrasi guru dalam <strong>1 file Workbook Excel (.xlsx)</strong> berisi 7 sheet rapi (Profil, Siswa &amp; Link WA, Rekap Absensi, Jadwal, Nilai, Ekskul, Catatan &amp; Jurnal), atau impor daftar siswa langsung dari Excel.</p>
        </div>
        <div class="hero-actions">
          <button class="btn btn-white" style="color:#166534;" onclick="exportAllToExcel()">${icon('download')} Download Workbook Lengkap (.xlsx)</button>
        </div>
      </div>

      <!-- Export Per Modul -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Export Per Modul ke Excel (.xlsx)</h3>
            <p class="card-subtitle">Pilih lembar administrasi tertentu jika ingin langsung dicetak atau dikirim ke kepala sekolah / kurikulum</p>
          </div>
        </div>
        <div class="card-body">
          <div class="grid-3">
            <div class="card" style="padding:14px;">
              <div class="font-bold">Data Siswa &amp; Nomor WA Ortu</div>
              <p class="text-muted" style="font-size:12px;margin:4px 0 12px;">${appState.students.length} siswa (lengkap dengan kolom tautan <code>wa.me</code>)</p>
              <button class="btn btn-excel btn-sm btn-block" onclick="exportStudentsToExcel()">${icon('sheet')} Export Data Siswa</button>
            </div>

            <div class="card" style="padding:14px;">
              <div class="font-bold">Rekap Absensi Kelas</div>
              <p class="text-muted" style="font-size:12px;margin:4px 0 12px;">${totalAttendanceDays} hari tercatat (matriks harian + total H/S/I/A/T &amp; %)</p>
              <button class="btn btn-excel btn-sm btn-block" onclick="exportAttendanceToExcel()">${icon('sheet')} Export Absensi</button>
            </div>

            <div class="card" style="padding:14px;">
              <div class="font-bold">Rekap Nilai (Harian, UTS, UAS)</div>
              <p class="text-muted" style="font-size:12px;margin:4px 0 12px;">${appState.subjects.length} mapel • ${totalGrades} entri nilai lengkap predikat &amp; KKM</p>
              <button class="btn btn-excel btn-sm btn-block" onclick="exportGradesToExcel()">${icon('sheet')} Export Semua Nilai</button>
            </div>

            <div class="card" style="padding:14px;">
              <div class="font-bold">Jadwal Mengajar Guru</div>
              <p class="text-muted" style="font-size:12px;margin:4px 0 12px;">${appState.schedule.length} sesi mengajar (Senin – Sabtu)</p>
              <button class="btn btn-excel btn-sm btn-block" onclick="exportScheduleToExcel()">${icon('sheet')} Export Jadwal</button>
            </div>

            <div class="card" style="padding:14px;">
              <div class="font-bold">Ekstrakurikuler &amp; Buku Catatan</div>
              <p class="text-muted" style="font-size:12px;margin:4px 0 12px;">${appState.extracurriculars.length} ekskul • ${appState.studentNotes.length} catatan siswa &amp; checklist</p>
              <button class="btn btn-excel btn-sm btn-block" onclick="exportEkskulAndNotesToExcel()">${icon('sheet')} Export Ekskul &amp; Catatan</button>
            </div>

            <div class="card" style="padding:14px;">
              <div class="font-bold">Jurnal Mengajar Harian</div>
              <p class="text-muted" style="font-size:12px;margin:4px 0 12px;">${appState.journals.length} catatan materi &amp; evaluasi harian</p>
              <button class="btn btn-excel btn-sm btn-block" onclick="exportJournalsToExcel()">${icon('sheet')} Export Jurnal</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Import Siswa dari Excel & Backup JSON -->
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Import Data Siswa dari Excel (.xlsx / .csv)</h3>
              <p class="card-subtitle">Tambahkan puluhan siswa beserta nomor WA orang tua sekaligus</p>
            </div>
          </div>
          <div class="card-body stack" style="gap:12px;">
            <div class="dropzone" onclick="document.getElementById('excel-page-import-input').click()">
              <div style="font-weight:700;font-size:14px;color:var(--primary);margin-bottom:4px;">Klik untuk Pilih File Excel (.xlsx / .xls / .csv)</div>
              <div class="text-muted" style="font-size:12.5px;">Kolom yang dikenali otomatis: NIS, NISN, Nama Siswa, Kelas, L/P, Nama Orang Tua, No WA Orang Tua, Alamat</div>
            </div>
            <input id="excel-page-import-input" type="file" accept=".xlsx,.xls,.csv" style="display:none;" onchange="handleImportStudentsFile(event)" />
            <div class="row-between">
              <span class="text-muted" style="font-size:12px;">Belum punya formatnya?</span>
              <button class="btn btn-outline btn-sm" onclick="downloadStudentTemplateExcel()">${icon('download')} Download Template Excel Siswa</button>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Backup, Restore &amp; Reset Data</h3>
              <p class="card-subtitle">Pindahkan seluruh data antar laptop atau mulai dari data kosong</p>
            </div>
          </div>
          <div class="card-body stack" style="gap:10px;">
            <div class="row">
              <button class="btn btn-primary btn-sm" onclick="downloadJsonBackup()">${icon('download')} Simpan Backup (.json)</button>
              <button class="btn btn-outline btn-sm" onclick="document.getElementById('json-restore-input').click()">${icon('upload')} Pulihkan Backup (.json)</button>
              <input id="json-restore-input" type="file" accept=".json" style="display:none;" onchange="handleRestoreJsonFile(event)" />
            </div>
            <hr style="border:none;border-top:1px solid var(--border);width:100%;margin:4px 0;" />
            <div class="text-muted" style="font-size:12.5px;">Ingin mencoba dengan data contoh atau mengosongkan semua data untuk mulai mengisi data sekolah Anda sendiri?</div>
            <div class="row">
              <button class="btn btn-outline btn-sm" onclick="confirmLoadDemoData()">Muat Data Contoh</button>
              <button class="btn btn-danger-soft btn-sm" onclick="confirmResetAllData()">${icon('trash')} Kosongkan Semua Data</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function confirmLoadDemoData() {
  confirmAction(
    'Muat Data Contoh',
    'Data saat ini akan diganti dengan data contoh sekolah (10 siswa, jadwal, absensi, nilai, & ekskul). Lanjutkan?',
    () => {
      appState = createDemoState();
      saveState();
      showToast('Data contoh berhasil dimuat.', 'success');
      navigateTo('dashboard');
    },
    'Ya, Muat Data Contoh',
    false
  );
}

function confirmResetAllData() {
  confirmAction(
    'Kosongkan Semua Data',
    'Semua data siswa, absensi, nilai, jadwal, dan catatan akan dihapus agar Anda bisa mulai mengisi dari nol. Pastikan Anda sudah menyimpan backup atau export Excel terlebih dahulu.',
    () => {
      appState = createEmptyState();
      saveState();
      showToast('Semua data dikosongkan. Silakan isi Profil Guru & Sekolah Anda!', 'info');
      navigateTo('profile');
    },
    'Kosongkan Sekarang',
    true
  );
}
