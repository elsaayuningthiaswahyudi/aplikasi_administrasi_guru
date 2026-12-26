/* ============================================================================
   excel.js — Integrasi Penuh Microsoft Excel (.xlsx / .csv) via SheetJS
   ============================================================================ */

function ensureXlsxLoaded() {
  if (typeof XLSX === 'undefined') {
    showToast('Pustaka Excel (SheetJS) gagal dimuat. Pastikan folder vendor/xlsx.full.min.js tersedia.', 'error');
    return false;
  }
  return true;
}

function autoFitColumns(ws, rows) {
  if (!rows || rows.length === 0) return;
  const colWidths = [];
  rows.forEach(row => {
    row.forEach((cell, idx) => {
      const len = String(cell ?? '').length;
      colWidths[idx] = Math.min(48, Math.max(colWidths[idx] || 10, len + 3));
    });
  });
  ws['!cols'] = colWidths.map(w => ({ wch: w }));
}

function makeSheet(aoa) {
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  autoFitColumns(ws, aoa);
  return ws;
}

function safeFileName(str) {
  return String(str || 'Administrasi_Guru')
    .replace(/[^a-zA-Z0-9_\- ]/g, '')
    .trim()
    .replace(/\s+/g, '_');
}

/* Builder Sheet Arrays */
function buildProfileAoa() {
  const p = appState.profile;
  return [
    ['PROFIL GURU & IDENTITAS SEKOLAH'],
    ['Diekspor pada', formatDateID(getTodayISO())],
    [],
    ['Field', 'Isi'],
    ['Nama Guru', p.teacherName],
    ['NIP / NUPTK', p.teacherNip],
    ['Jabatan / Tugas', p.teacherRole],
    ['Mata Pelajaran Utama', p.mainSubject],
    ['Nama Sekolah', p.schoolName],
    ['NPSN', p.schoolNpsn],
    ['Alamat Sekolah', p.schoolAddress],
    ['Kota / Kabupaten', p.schoolCity],
    ['Kepala Sekolah', p.principalName],
    ['NIP Kepala Sekolah', p.principalNip],
    ['Tahun Ajaran', p.academicYear],
    ['Semester', p.semester],
    ['KKM / KKTP', p.kkm],
    ['Bobot Nilai Harian (%)', p.weightDaily],
    ['Bobot Nilai UTS (%)', p.weightUts],
    ['Bobot Nilai UAS (%)', p.weightUas]
  ];
}

function buildStudentsAoa() {
  const header = [
    'No', 'NIS', 'NISN', 'Nama Lengkap Siswa', 'Kelas', 'L/P',
    'Tempat & Tgl Lahir', 'Nama Orang Tua / Wali', 'Nomor WA Orang Tua',
    'Link WhatsApp Otomatis', 'Alamat Rumah', 'Catatan Khusus'
  ];
  const rows = appState.students.map((s, idx) => [
    idx + 1, s.nis || '', s.nisn || '', s.name, s.className, s.gender,
    s.birthInfo || '', s.parentName || '', normalizeWaNumber(s.parentWa) || s.parentWa || '',
    normalizeWaNumber(s.parentWa) ? `https://wa.me/${normalizeWaNumber(s.parentWa)}` : '',
    s.address || '', s.specialNote || ''
  ]);
  return [
    [`DATA SISWA & KONTAK ORANG TUA — ${appState.profile.schoolName || 'SEKOLAH'}`],
    [`Guru: ${appState.profile.teacherName || '-'} | TA ${appState.profile.academicYear} (${appState.profile.semester})`],
    [],
    header,
    ...rows
  ];
}

function buildAttendanceAoa(filter = null) {
  const f = filter || {};
  const dates = Object.keys(appState.attendance)
    .filter(d => typeof matchesAttendanceDateFilter === 'function' ? matchesAttendanceDateFilter(d, f) : true)
    .sort();
  const classFilter = f.className || 'ALL';
  const students = appState.students.filter(s => classFilter === 'ALL' || s.className === classFilter);
  const header = ['No', 'NIS', 'Nama Siswa', 'Kelas', ...dates, 'Hadir (H)', 'Sakit (S)', 'Izin (I)', 'Alfa (A)', 'Terlambat (T)', '% Kehadiran'];
  const rows = students.map((s, idx) => {
    const stat = getStudentAttendanceStats(s.id, f.month || '', f.startDate || '', f.endDate || '');
    const dailyStatuses = dates.map(d => appState.attendance[d]?.[s.id]?.status || '-');
    return [
      idx + 1, s.nis || '', s.name, s.className,
      ...dailyStatuses,
      stat.H, stat.S, stat.I, stat.A, stat.T, `${stat.percent}%`
    ];
  });
  const periodNote = f.label ? ` | Periode: ${f.label}` : '';
  return [
    [`REKAP ABSENSI KELAS — ${appState.profile.schoolName || 'SEKOLAH'}`],
    [`Guru: ${appState.profile.teacherName || '-'} | TA ${appState.profile.academicYear} (${appState.profile.semester})${periodNote}`],
    [],
    header,
    ...rows
  ];
}

function buildScheduleAoa() {
  const header = ['Hari', 'Jam Ke', 'Waktu Mulai', 'Waktu Selesai', 'Kelas', 'Mata Pelajaran', 'Ruang', 'Keterangan'];
  const rows = [];
  DAYS_LIST.forEach(day => {
    appState.schedule
      .filter(s => s.day === day)
      .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''))
      .forEach(s => {
        rows.push([s.day, s.period || '', s.startTime || '', s.endTime || '', s.className || '', s.subject || '', s.room || '', s.note || '']);
      });
  });
  return [
    [`JADWAL MENGAJAR GURU — ${appState.profile.teacherName || '-'}`],
    [`Sekolah: ${appState.profile.schoolName || '-'} | TA ${appState.profile.academicYear} (${appState.profile.semester})`],
    [],
    header,
    ...rows
  ];
}

function buildGradesAoa(filterSubject = null) {
  const subjects = filterSubject ? [filterSubject] : appState.subjects;
  const maxNh = Math.max(
    4,
    ...subjects.map(subj => (typeof getSubjectGradeConfig === 'function' ? getSubjectGradeConfig(subj).dailyCount : 4))
  );
  const nhCols = Array.from({ length: maxNh }, (_, i) => `NH ${i + 1}`);
  const extraCompMap = new Map();
  subjects.forEach(subj => {
    const cfg = typeof getSubjectGradeConfig === 'function' ? getSubjectGradeConfig(subj) : null;
    (cfg?.components || []).forEach(c => {
      if (!extraCompMap.has(c.key)) extraCompMap.set(c.key, c.label);
    });
  });
  const extraKeys = Array.from(extraCompMap.keys());
  const extraLabels = Array.from(extraCompMap.values());

  const header = [
    'No', 'Mata Pelajaran', 'NIS', 'Nama Siswa', 'Kelas',
    ...nhCols, 'Rata-rata Harian',
    ...extraLabels, 'Nilai Akhir', 'Predikat', 'Status KKM', 'Catatan'
  ];
  const rows = [];
  let no = 1;
  subjects.forEach(subj => {
    appState.students.forEach(s => {
      const rec = appState.grades[`${subj}__${s.id}`] || {};
      const sum = calculateGradeSummary(rec, subj, s.className);
      rows.push([
        no++, subj, s.nis || '', s.name, s.className,
        ...Array.from({ length: maxNh }, (_, i) => rec[`nh${i + 1}`] ?? ''),
        sum.avgDaily ?? '',
        ...extraKeys.map(k => rec[k] ?? ''),
        sum.finalScore ?? '', sum.predicate, sum.status, rec.note || ''
      ]);
    });
  });
  return [
    [`REKAP NILAI SISWA — ${appState.profile.schoolName || 'SEKOLAH'}`],
    [`Guru: ${appState.profile.teacherName || '-'} | KKM Default: ${appState.profile.kkm}`],
    [],
    header,
    ...rows
  ];
}

function buildEkskulAoa() {
  const header = ['No', 'Nama Siswa', 'Kelas', 'Nama Ekstrakurikuler', 'Semester', 'Predikat', 'Deskripsi / Capaian'];
  const rows = appState.extracurriculars.map((e, i) => {
    const st = appState.students.find(s => s.id === e.studentId);
    return [i + 1, st ? st.name : '-', st ? st.className : '-', e.name, e.semester || '', e.predicate || '', e.description || ''];
  });
  return [
    [`CATATAN EKSTRAKURIKULER — ${appState.profile.schoolName || 'SEKOLAH'}`],
    [],
    header,
    ...rows
  ];
}

function buildNotesAndJournalsAoa() {
  const headerNotes = ['Tanggal', 'Nama Siswa', 'Kelas', 'Kategori', 'Judul', 'Uraian Catatan', 'Tindak Lanjut'];
  const noteRows = appState.studentNotes.map(n => {
    const st = appState.students.find(s => s.id === n.studentId);
    return [n.date, st ? st.name : '-', st ? st.className : '-', n.category, n.title, n.content, n.followUp || ''];
  });

  const headerJrn = ['Tanggal', 'Kelas', 'Mata Pelajaran', 'Materi Pokok', 'Kegiatan Pembelajaran', 'Evaluasi / Catatan'];
  const jrnRows = appState.journals.map(j => [j.date, j.className, j.subject, j.topic, j.activity || '', j.notes || '']);

  const headerChk = ['Status', 'Tugas Administrasi Guru', 'Target Tanggal'];
  const chkRows = appState.adminChecklist.map(c => [c.done ? 'Selesai' : 'Belum', c.title, c.deadline || '']);

  return [
    ['CATATAN BIMBINGAN, PRESTASI & KEJADIAN SISWA'],
    headerNotes,
    ...noteRows,
    [],
    ['JURNAL MENGAJAR HARIAN GURU'],
    headerJrn,
    ...jrnRows,
    [],
    ['CHECKLIST ADMINISTRASI GURU'],
    headerChk,
    ...chkRows
  ];
}

/* ============================================================================
   FUNGSI EXPORT EXCEL (.xlsx)
   ============================================================================ */
function exportAllToExcel() {
  if (!ensureXlsxLoaded()) return;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeSheet(buildProfileAoa()), 'Profil Guru & Sekolah');
  XLSX.utils.book_append_sheet(wb, makeSheet(buildStudentsAoa()), 'Data Siswa & WA');
  XLSX.utils.book_append_sheet(wb, makeSheet(buildAttendanceAoa()), 'Rekap Absensi');
  XLSX.utils.book_append_sheet(wb, makeSheet(buildScheduleAoa()), 'Jadwal Mengajar');
  XLSX.utils.book_append_sheet(wb, makeSheet(buildGradesAoa()), 'Rekap Nilai');
  XLSX.utils.book_append_sheet(wb, makeSheet(buildEkskulAoa()), 'Ekstrakurikuler');
  XLSX.utils.book_append_sheet(wb, makeSheet(buildNotesAndJournalsAoa()), 'Catatan & Jurnal');

  const filename = `Administrasi_Guru_${safeFileName(appState.profile.teacherName || 'Lengkap')}_${getTodayISO()}.xlsx`;
  XLSX.writeFile(wb, filename);
  showToast(`File Excel lengkap (${filename}) berhasil diunduh!`, 'success');
}

function exportStudentsToExcel() {
  if (!ensureXlsxLoaded()) return;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeSheet(buildStudentsAoa()), 'Data Siswa');
  XLSX.writeFile(wb, `Data_Siswa_${getTodayISO()}.xlsx`);
  showToast('Data siswa berhasil diekspor ke Excel.', 'success');
}

function exportAttendanceToExcel(useRecapFilter = false) {
  if (!ensureXlsxLoaded()) return;
  let filter = null;
  if (useRecapFilter && typeof getRecapFilterInfo === 'function' && window.attendanceViewState) {
    const f = getRecapFilterInfo();
    filter = { ...f, className: window.attendanceViewState.className || 'ALL' };
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeSheet(buildAttendanceAoa(filter)), 'Rekap Absensi');
  XLSX.writeFile(wb, `Rekap_Absensi_${getTodayISO()}.xlsx`);
  showToast('Rekap absensi berhasil diekspor ke Excel.', 'success');
}

function exportScheduleToExcel() {
  if (!ensureXlsxLoaded()) return;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeSheet(buildScheduleAoa()), 'Jadwal Mengajar');
  XLSX.writeFile(wb, `Jadwal_Mengajar_${getTodayISO()}.xlsx`);
  showToast('Jadwal mengajar berhasil diekspor ke Excel.', 'success');
}

function exportJournalsToExcel() {
  if (!ensureXlsxLoaded()) return;
  const wb = XLSX.utils.book_new();
  const aoa = [
    ['JURNAL MENGAJAR HARIAN GURU'],
    [`Guru: ${appState.profile.teacherName || '-'} | Sekolah: ${appState.profile.schoolName || '-'}`],
    [],
    ['Tanggal', 'Kelas', 'Mata Pelajaran', 'Materi Pokok', 'Kegiatan Pembelajaran', 'Evaluasi / Catatan'],
    ...appState.journals.map(j => [j.date, j.className, j.subject, j.topic, j.activity || '', j.notes || ''])
  ];
  XLSX.utils.book_append_sheet(wb, makeSheet(aoa), 'Jurnal Mengajar');
  XLSX.writeFile(wb, `Jurnal_Mengajar_${getTodayISO()}.xlsx`);
  showToast('Jurnal mengajar berhasil diekspor ke Excel.', 'success');
}

function exportGradesToExcel(subject = null) {
  if (!ensureXlsxLoaded()) return;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeSheet(buildGradesAoa(subject)), 'Rekap Nilai');
  const label = subject ? safeFileName(subject) : 'Semua_Mapel';
  XLSX.writeFile(wb, `Rekap_Nilai_${label}_${getTodayISO()}.xlsx`);
  showToast('Rekap nilai berhasil diekspor ke Excel.', 'success');
}

function exportEkskulAndNotesToExcel() {
  if (!ensureXlsxLoaded()) return;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeSheet(buildEkskulAoa()), 'Ekstrakurikuler');
  XLSX.utils.book_append_sheet(wb, makeSheet(buildNotesAndJournalsAoa()), 'Catatan & Jurnal');
  XLSX.writeFile(wb, `Ekskul_dan_Catatan_${getTodayISO()}.xlsx`);
  showToast('Catatan ekstrakurikuler & buku catatan berhasil diekspor ke Excel.', 'success');
}

function exportStudentReportExcel(studentId) {
  if (!ensureXlsxLoaded()) return;
  const s = appState.students.find(x => x.id === studentId);
  if (!s) return;
  const p = appState.profile;
  const att = getStudentAttendanceStats(s.id);
  const rNote = appState.reportNotes[s.id] || {};
  const ekskuls = appState.extracurriculars.filter(e => e.studentId === s.id);

  const aoa = [
    [`LAPORAN BELAJAR SISWA — ${p.schoolName || 'SEKOLAH'}`],
    ['Nama Siswa', s.name, 'Kelas', s.className],
    ['NIS / NISN', `${s.nis || '-'} / ${s.nisn || '-'}`, 'Orang Tua / WA', `${s.parentName || '-'} (${s.parentWa || '-'})`],
    ['Guru / Wali Kelas', p.teacherName || '-', 'TA / Semester', `${p.academicYear} / ${p.semester}`],
    [],
    ['REKAP NILAI AKADEMIK'],
    ['Mata Pelajaran', 'Rata NH', 'UTS', 'UAS', 'Praktik', 'Nilai Akhir', 'Predikat', 'Status'],
    ...appState.subjects.map(subj => {
      const rec = appState.grades[`${subj}__${s.id}`] || {};
      const sum = calculateGradeSummary(rec, subj, s.className);
      return [subj, sum.avgDaily ?? '-', sum.uts ?? '-', sum.uas ?? '-', sum.praktik ?? '-', sum.finalScore ?? '-', sum.predicate, sum.status];
    }),
    [],
    ['REKAP KEHADIRAN'],
    ['Hadir', 'Sakit', 'Izin', 'Alfa', 'Terlambat', '% Kehadiran'],
    [att.H, att.S, att.I, att.A, att.T, `${att.percent}%`],
    [],
    ['EKSTRAKURIKULER'],
    ['Nama Ekskul', 'Predikat', 'Deskripsi'],
    ...(ekskuls.length ? ekskuls.map(e => [e.name, e.predicate, e.description || '']) : [['-', '-', '-']]),
    [],
    ['CATATAN GURU', rNote.homeroomNote || '-'],
    ['REKOMENDASI', rNote.recommendation || '-']
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeSheet(aoa), 'Laporan Siswa');
  XLSX.writeFile(wb, `Laporan_${safeFileName(s.name)}_${getTodayISO()}.xlsx`);
  showToast(`Laporan belajar ${s.name} berhasil diekspor ke Excel.`, 'success');
}

/* ============================================================================
   TEMPLATE & IMPORT DATA SISWA DARI EXCEL (.xlsx / .csv)
   ============================================================================ */
function downloadStudentTemplateExcel() {
  if (!ensureXlsxLoaded()) return;
  const aoa = [
    ['NIS', 'NISN', 'Nama Siswa', 'Kelas', 'Jenis Kelamin', 'Tempat Tanggal Lahir', 'Nama Orang Tua', 'No WA Orang Tua', 'Alamat', 'Catatan'],
    ['24011', '0123456711', 'Budi Santoso', 'VII-A', 'L', 'Bandung, 10 Jan 2013', 'Bpk. Slamet', '081234567890', 'Jl. Merdeka No. 10', ''],
    ['24012', '0123456712', 'Sari Melati', 'VII-A', 'P', 'Bandung, 15 Mar 2013', 'Ibu Dewi', '085612345678', 'Jl. Asia Afrika No. 8', 'Aktif OSIS']
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeSheet(aoa), 'Template Siswa');
  XLSX.writeFile(wb, 'Template_Import_Data_Siswa.xlsx');
  showToast('Template Excel siswa diunduh. Isi datanya lalu unggah kembali!', 'success');
}

function handleImportStudentsFile(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  if (!ensureXlsxLoaded()) return;

  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = new Uint8Array(e.target.result);
      const wb = XLSX.read(data, { type: 'array' });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

      if (!rows || rows.length === 0) {
        showToast('File Excel kosong atau format kolom tidak terbaca.', 'error');
        return;
      }

      const pickVal = (obj, keys) => {
        const objKeys = Object.keys(obj);
        for (const k of keys) {
          const found = objKeys.find(ok => ok.toLowerCase().replace(/[^a-z0-9]/g, '').includes(k));
          if (found && String(obj[found]).trim() !== '') return String(obj[found]).trim();
        }
        return '';
      };

      let added = 0;
      rows.forEach(r => {
        const name = pickVal(r, ['namasiswa', 'namalengkap', 'nama']);
        if (!name) return;
        const genderRaw = pickVal(r, ['jeniskelamin', 'lp', 'gender', 'kelamin']).toUpperCase();
        const gender = genderRaw.startsWith('P') ? 'P' : 'L';
        appState.students.push({
          id: generateId('stu'),
          nis: pickVal(r, ['nis']),
          nisn: pickVal(r, ['nisn']),
          name,
          className: pickVal(r, ['kelas', 'rombel']) || 'VII-A',
          gender,
          birthInfo: pickVal(r, ['tempat', 'ttl', 'lahir']),
          parentName: pickVal(r, ['orangtua', 'walimurid', 'ortu', 'wali']),
          parentWa: pickVal(r, ['wa', 'whatsapp', 'hp', 'telepon', 'telp', 'nomor']),
          address: pickVal(r, ['alamat']),
          specialNote: pickVal(r, ['catatan', 'keterangan'])
        });
        added++;
      });

      if (added > 0) {
        saveState();
        showToast(`Berhasil mengimpor ${added} siswa dari Excel!`, 'success');
        renderCurrentView();
      } else {
        showToast('Tidak ada baris nama siswa yang ditemukan. Gunakan Template Excel yang disediakan.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Gagal membaca file Excel. Pastikan format .xlsx / .xls / .csv valid.', 'error');
    } finally {
      if (event.target) event.target.value = '';
    }
  };
  reader.readAsArrayBuffer(file);
}

/* ============================================================================
   BACKUP & RESTORE JSON
   ============================================================================ */
function downloadJsonBackup() {
  const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Backup_SiAdmin_Guru_${getTodayISO()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('File backup database (.json) berhasil diunduh.', 'success');
}

function handleRestoreJsonFile(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed || !parsed.profile || !Array.isArray(parsed.students)) {
        showToast('File JSON bukan cadangan SiAdmin Guru yang valid.', 'error');
        return;
      }
      const base = createEmptyState();
      appState = { ...base, ...parsed, profile: { ...base.profile, ...parsed.profile } };
      saveState();
      showToast('Data berhasil dipulihkan dari file backup!', 'success');
      renderCurrentView();
    } catch (err) {
      showToast('Gagal membaca file JSON backup.', 'error');
    } finally {
      if (event.target) event.target.value = '';
    }
  };
  reader.readAsText(file);
}
