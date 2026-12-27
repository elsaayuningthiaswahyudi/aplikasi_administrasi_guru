/* ============================================================================
   storage.js — Manajemen Data Lokal, Data Contoh, Kalkulasi & Utilitas WA
   ============================================================================ */

const STORAGE_KEY = 'siadmin_guru_data_v1';
const PORTAL_STORAGE_KEY = 'siadmin_portal_accounts_v1';
const PORTAL_CONFIG_KEY = 'siadmin_portal_config_v1';
const SESSION_STORAGE_KEY = 'siadmin_active_session_v1';
const SYNC_CHANNEL_NAME = 'siadmin_realtime_sync_v1';
const PORTAL_ADMIN_WA = '6285168069261'; // Nomor WA Admin default (085168069261)

const DAYS_LIST = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const ATTENDANCE_STATUS = {
  H: { label: 'Hadir', short: 'H', badge: 'badge-success' },
  S: { label: 'Sakit', short: 'S', badge: 'badge-info' },
  I: { label: 'Izin', short: 'I', badge: 'badge-warning' },
  A: { label: 'Alfa', short: 'A', badge: 'badge-danger' },
  T: { label: 'Terlambat', short: 'T', badge: 'badge-indigo' }
};

function generateId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getOffsetDateISO(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateID(isoDate) {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return `${dayNames[d.getDay()]}, ${Number(parts[2])} ${months[Number(parts[1]) - 1]} ${parts[0]}`;
}

function formatShortDateID(isoDate) {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${Number(parts[2])} ${months[Number(parts[1]) - 1]} ${parts[0]}`;
}

function getTodayDayNameID() {
  const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return dayNames[new Date().getDay()];
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* Normalisasi Nomor WhatsApp Indonesia -> 628xxxxxxxxx */
function normalizeWaNumber(phone) {
  if (!phone) return '';
  let digits = String(phone).replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    digits = '62' + digits.slice(1);
  } else if (digits.startsWith('8')) {
    digits = '62' + digits;
  }
  return digits;
}

function formatWaDisplay(phone) {
  const norm = normalizeWaNumber(phone);
  if (!norm) return '-';
  if (norm.startsWith('62') && norm.length >= 10) {
    return '+' + norm.slice(0, 2) + ' ' + norm.slice(2, 5) + '-' + norm.slice(5, 9) + '-' + norm.slice(9);
  }
  return '+' + norm;
}

function buildWaLink(phone, message) {
  const norm = normalizeWaNumber(phone);
  if (!norm) return '';
  const encoded = encodeURIComponent(message || '');
  return `https://wa.me/${norm}?text=${encoded}`;
}

/* Data Kosong Default */
function createEmptyState() {
  return {
    profile: {
      teacherName: '',
      teacherNip: '',
      teacherRole: 'Wali Kelas & Guru Mata Pelajaran',
      teacherPhoto: '',
      mainSubject: 'Matematika',
      schoolName: '',
      schoolNpsn: '',
      schoolAddress: '',
      schoolCity: '',
      principalName: '',
      principalNip: '',
      academicYear: '2026/2027',
      semester: 'Ganjil',
      kkm: 75,
      weightDaily: 40,
      weightUts: 30,
      weightUas: 30,
      standardComponents: [
        { id: 'std_kkm', key: 'kkm', label: 'KKM / KKTP', type: 'score', value: 75 },
        { id: 'std_daily', key: 'daily', label: 'Nilai Harian', type: 'weight', value: 40 },
        { id: 'std_uts', key: 'uts', label: 'UTS', type: 'weight', value: 30 },
        { id: 'std_uas', key: 'uas', label: 'UAS', type: 'weight', value: 30 }
      ],
      gradingRules: []
    },
    subjects: ['Matematika', 'Bahasa Indonesia', 'IPA'],
    students: [],
    attendance: {}, // { 'YYYY-MM-DD': { studentId: { status: 'H'|'S'|'I'|'A'|'T', note: '' } } }
    schedule: [],   // [{ id, day, period, startTime, endTime, className, subject, room, note }]
    journals: [],   // [{ id, date, className, subject, topic, activity, notes }]
    grades: {},     // { `${subject}__${studentId}`: { nh1..nhN, uts, uas, praktik, ...customKeys, note, competencyNote } }
    gradeConfigs: {}, // { [subject]: { dailyCount, dailyWeight, components: [{ id, key, label, weight }] } }
    competencyTargets: {}, // { `${subject}__${scope}`: { achieved: '', needsSupport: '', scopeLabel: '' } }
    extracurriculars: [], // [{ id, studentId, name, semester, predicate, description }]
    studentNotes: [],     // [{ id, date, studentId, category, title, content, followUp }]
    reportNotes: {},      // { studentId: { homeroomNote, recommendation } }
    adminChecklist: [],   // [{ id, title, deadline, done }]
    materialCategories: [
      'Modul Ajar',
      'RPP',
      'ATP / Silabus',
      'CP (Capaian Pembelajaran)',
      'Prota & Promes',
      'LKPD / Bahan Ajar',
      'Kisi-Kisi & Soal',
      'Media / Presentasi',
      'Lainnya'
    ],
    teachingMaterials: [], // [{ id, title, category, subject, className, semester, academicYear, status, summary, linkUrl, fileName, fileSize, fileType, createdAt, updatedAt }]
    customAdminSubmissions: [] // [{ id, adminItemId, title, date, className, subject, notes, linkUrl, fileName, fileSize, fileType, createdAt, updatedAt }]
  };
}

/* Data Contoh Realistis untuk Demo Guru Indonesia */
function createDemoState() {
  const today = getTodayISO();
  const y1 = getOffsetDateISO(-1);
  const y2 = getOffsetDateISO(-2);
  const y3 = getOffsetDateISO(-3);

  const students = [
    { id: 'stu_1', nis: '24001', nisn: '0123456701', name: 'Aisyah Putri Ramadhani', className: 'VII-A', gender: 'P', birthInfo: 'Bandung, 14 Mei 2013', parentName: 'Bpk. Hendra Wijaya', parentWa: '081234567801', address: 'Jl. Melati No. 12, Sukajadi', specialNote: 'Aktif berdiskusi di kelas' },
    { id: 'stu_2', nis: '24002', nisn: '0123456702', name: 'Bagas Pratama Nugroho', className: 'VII-A', gender: 'L', birthInfo: 'Bandung, 22 Agustus 2013', parentName: 'Ibu Ratna Dewi', parentWa: '081345678902', address: 'Jl. Kenanga No. 5, Coblong', specialNote: 'Perlu pendampingan soal cerita' },
    { id: 'stu_3', nis: '24003', nisn: '0123456703', name: 'Citra Lestari Kusuma', className: 'VII-A', gender: 'P', birthInfo: 'Cimahi, 03 Februari 2013', parentName: 'Bpk. Agus Kusuma', parentWa: '085678901203', address: 'Jl. Cempaka Blok B4', specialNote: 'Ketua kelas VII-A' },
    { id: 'stu_4', nis: '24004', nisn: '0123456704', name: 'Dimas Aditya Saputra', className: 'VII-A', gender: 'L', birthInfo: 'Bandung, 19 November 2012', parentName: 'Bpk. Rudi Saputra', parentWa: '081298765404', address: 'Jl. Anggrek Raya No. 18', specialNote: 'Sering terlambat jika hujan' },
    { id: 'stu_5', nis: '24005', nisn: '0123456705', name: 'Eka Nurul Hidayah', className: 'VII-A', gender: 'P', birthInfo: 'Garut, 08 Juli 2013', parentName: 'Ibu Siti Aminah', parentWa: '082134567805', address: 'Jl. Flamboyan No. 27', specialNote: '' },
    { id: 'stu_6', nis: '24006', nisn: '0123456706', name: 'Fajar Maulana Hakim', className: 'VII-A', gender: 'L', birthInfo: 'Bandung, 30 Januari 2013', parentName: 'Bpk. Lukman Hakim', parentWa: '081987654306', address: 'Jl. Dahlia No. 9', specialNote: 'Berbakat di bidang sains & robotik' },
    { id: 'stu_7', nis: '24007', nisn: '0123456707', name: 'Gita Savitri Maharani', className: 'VII-B', gender: 'P', birthInfo: 'Sumedang, 12 April 2013', parentName: 'Ibu Wulan Sari', parentWa: '085234567807', address: 'Jl. Mawar Indah No. 3', specialNote: '' },
    { id: 'stu_8', nis: '24008', nisn: '0123456708', name: 'Hafiz Ramadhan Putra', className: 'VII-B', gender: 'L', birthInfo: 'Bandung, 25 September 2013', parentName: 'Bpk. Dedi Kurniawan', parentWa: '081567890108', address: 'Jl. Teratai No. 14', specialNote: 'Aktif ekstrakurikuler Pramuka' },
    { id: 'stu_9', nis: '24009', nisn: '0123456709', name: 'Intan Permata Sari', className: 'VII-B', gender: 'P', birthInfo: 'Bandung, 06 Juni 2013', parentName: 'Ibu Sri Wahyuni', parentWa: '087812345609', address: 'Jl. Kamboja No. 21', specialNote: '' },
    { id: 'stu_10', nis: '24010', nisn: '0123456710', name: 'Kevin Alfarizi', className: 'VII-B', gender: 'L', birthInfo: 'Jakarta, 17 Maret 2013', parentName: 'Bpk. Andi Alfarizi', parentWa: '081223344510', address: 'Komplek Griya Asri Blok C2', specialNote: 'Perlu motivasi menyelesaikan PR' }
  ];

  const attendance = {};
  attendance[today] = {
    stu_1: { status: 'H', note: '' },
    stu_2: { status: 'S', note: 'Demam (surat dari orang tua)' },
    stu_3: { status: 'H', note: '' },
    stu_4: { status: 'A', note: 'Belum ada keterangan' },
    stu_5: { status: 'H', note: '' },
    stu_6: { status: 'H', note: '' },
    stu_7: { status: 'H', note: '' },
    stu_8: { status: 'I', note: 'Keperluan keluarga' },
    stu_9: { status: 'H', note: '' },
    stu_10: { status: 'T', note: 'Terlambat 10 menit' }
  };
  attendance[y1] = {
    stu_1: { status: 'H', note: '' }, stu_2: { status: 'H', note: '' }, stu_3: { status: 'H', note: '' },
    stu_4: { status: 'T', note: 'Hujan deras' }, stu_5: { status: 'H', note: '' }, stu_6: { status: 'H', note: '' },
    stu_7: { status: 'H', note: '' }, stu_8: { status: 'H', note: '' }, stu_9: { status: 'H', note: '' }, stu_10: { status: 'H', note: '' }
  };
  attendance[y2] = {
    stu_1: { status: 'H', note: '' }, stu_2: { status: 'H', note: '' }, stu_3: { status: 'H', note: '' },
    stu_4: { status: 'H', note: '' }, stu_5: { status: 'I', note: 'Acara keluarga' }, stu_6: { status: 'H', note: '' },
    stu_7: { status: 'H', note: '' }, stu_8: { status: 'H', note: '' }, stu_9: { status: 'S', note: 'Flu ringan' }, stu_10: { status: 'H', note: '' }
  };
  attendance[y3] = {
    stu_1: { status: 'H', note: '' }, stu_2: { status: 'H', note: '' }, stu_3: { status: 'H', note: '' },
    stu_4: { status: 'H', note: '' }, stu_5: { status: 'H', note: '' }, stu_6: { status: 'H', note: '' },
    stu_7: { status: 'H', note: '' }, stu_8: { status: 'H', note: '' }, stu_9: { status: 'H', note: '' }, stu_10: { status: 'A', note: 'Tanpa keterangan' }
  };

  const schedule = [
    { id: 'sch_1', day: 'Senin', period: 'Jam 1–2', startTime: '07:30', endTime: '08:50', className: 'VII-A', subject: 'Matematika', room: 'R. 7A', note: 'Aljabar Dasar' },
    { id: 'sch_2', day: 'Senin', period: 'Jam 4–5', startTime: '10:00', endTime: '11:20', className: 'VII-B', subject: 'Matematika', room: 'R. 7B', note: 'Latihan Soal' },
    { id: 'sch_3', day: 'Selasa', period: 'Jam 1–2', startTime: '07:30', endTime: '08:50', className: 'VII-A', subject: 'IPA', room: 'Lab IPA', note: 'Praktikum Pengukuran' },
    { id: 'sch_4', day: 'Rabu', period: 'Jam 2–3', startTime: '08:10', endTime: '09:30', className: 'VII-A', subject: 'Matematika', room: 'R. 7A', note: 'Ulangan Harian' },
    { id: 'sch_5', day: 'Rabu', period: 'Jam 5–6', startTime: '10:40', endTime: '12:00', className: 'VII-B', subject: 'IPA', room: 'R. 7B', note: 'Klasifikasi Makhluk Hidup' },
    { id: 'sch_6', day: 'Kamis', period: 'Jam 1–2', startTime: '07:30', endTime: '08:50', className: 'VII-B', subject: 'Matematika', room: 'R. 7B', note: 'Persamaan Linear' },
    { id: 'sch_7', day: 'Kamis', period: 'Jam 4–5', startTime: '10:00', endTime: '11:20', className: 'VII-A', subject: 'Bahasa Indonesia', room: 'R. 7A', note: 'Teks Deskripsi' },
    { id: 'sch_8', day: 'Jumat', period: 'Jam 1–2', startTime: '07:30', endTime: '08:50', className: 'VII-A', subject: 'Matematika', room: 'R. 7A', note: 'Bimbingan & Remedial' },
    { id: 'sch_9', day: 'Sabtu', period: 'Jam 3–4', startTime: '09:00', endTime: '10:30', className: 'VII-A', subject: 'Ekstrakurikuler KIR', room: 'Perpustakaan', note: 'Pembinaan Kelompok Ilmiah' }
  ];

  const journals = [
    { id: 'jrn_1', date: today, className: 'VII-A', subject: 'Matematika', topic: 'Operasi Hitung Bentuk Aljabar', activity: 'Diskusi kelompok dan pengerjaan LKS halaman 34–36.', notes: 'Mayoritas siswa memahami penyederhanaan suku sejenis. Dimas belum hadir.' },
    { id: 'jrn_2', date: y1, className: 'VII-B', subject: 'Matematika', topic: 'Persamaan Linear Satu Variabel', activity: 'Penjelasan konsep dengan papan tulis dan kuis singkat 5 soal.', notes: 'Kevin perlu latihan tambahan di rumah.' }
  ];

  const grades = {
    'Matematika__stu_1': { nh1: 92, nh2: 88, nh3: 94, nh4: 90, uts: 90, uas: 92, praktik: 93, note: 'Sangat teliti dan konsisten' },
    'Matematika__stu_2': { nh1: 72, nh2: 75, nh3: 70, nh4: 74, uts: 68, uas: 72, praktik: 76, note: 'Perlu bimbingan soal cerita' },
    'Matematika__stu_3': { nh1: 86, nh2: 88, nh3: 85, nh4: 90, uts: 84, uas: 88, praktik: 89, note: 'Aktif membantu teman kelompok' },
    'Matematika__stu_4': { nh1: 68, nh2: 70, nh3: 65, nh4: 72, uts: 66, uas: 70, praktik: 74, note: 'Ikut program remedial bab 2' },
    'Matematika__stu_5': { nh1: 82, nh2: 84, nh3: 80, nh4: 85, uts: 82, uas: 84, praktik: 85, note: 'Perkembangan sangat baik' },
    'Matematika__stu_6': { nh1: 95, nh2: 92, nh3: 96, nh4: 94, uts: 94, uas: 96, praktik: 95, note: 'Siap diikutkan OSN Matematika' },
    'Matematika__stu_7': { nh1: 84, nh2: 86, nh3: 82, nh4: 88, uts: 85, uas: 86, praktik: 86, note: 'Rapi dalam menuliskan langkah' },
    'Matematika__stu_8': { nh1: 78, nh2: 80, nh3: 76, nh4: 82, uts: 78, uas: 80, praktik: 82, note: 'Cukup baik, tingkatkan latihan' },
    'Matematika__stu_9': { nh1: 88, nh2: 90, nh3: 86, nh4: 88, uts: 86, uas: 90, praktik: 88, note: 'Sangat baik' },
    'Matematika__stu_10': { nh1: 65, nh2: 68, nh3: 70, nh4: 72, uts: 64, uas: 68, praktik: 72, note: 'Perlu pengawasan tugas rumah' },
    'IPA__stu_1': { nh1: 90, nh2: 92, nh3: 89, nh4: 91, uts: 88, uas: 92, praktik: 94, note: 'Aktif saat praktikum lab' },
    'IPA__stu_2': { nh1: 78, nh2: 76, nh3: 80, nh4: 78, uts: 76, uas: 78, praktik: 82, note: 'Antusias saat praktik' },
    'IPA__stu_3': { nh1: 88, nh2: 86, nh3: 90, nh4: 88, uts: 87, uas: 89, praktik: 90, note: 'Laporan praktikum sangat lengkap' },
    'IPA__stu_6': { nh1: 94, nh2: 96, nh3: 93, nh4: 95, uts: 95, uas: 96, praktik: 96, note: 'Pemahaman konsep sangat unggul' },
    'Bahasa Indonesia__stu_1': { nh1: 91, nh2: 89, nh3: 92, nh4: 90, uts: 90, uas: 91, praktik: 92, note: 'Kemampuan menulis esai sangat baik' },
    'Bahasa Indonesia__stu_3': { nh1: 89, nh2: 90, nh3: 88, nh4: 91, uts: 88, uas: 90, praktik: 92, note: 'Presentasi lisan sangat percaya diri' }
  };

  const extracurriculars = [
    { id: 'eks_1', studentId: 'stu_1', name: 'Karya Ilmiah Remaja (KIR)', semester: 'Ganjil', predicate: 'A', description: 'Sangat aktif dalam penelitian sederhana dan presentasi karya.' },
    { id: 'eks_2', studentId: 'stu_1', name: 'Pramuka', semester: 'Ganjil', predicate: 'A', description: 'Disiplin dan menjadi pemimpin regu yang bertanggung jawab.' },
    { id: 'eks_3', studentId: 'stu_2', name: 'Futsal', semester: 'Ganjil', predicate: 'B', description: 'Aktif berlatih rutin dan memiliki kerja sama tim yang baik.' },
    { id: 'eks_4', studentId: 'stu_3', name: 'PMR (Palang Merah Remaja)', semester: 'Ganjil', predicate: 'A', description: 'Sigap bertugas piket UKS dan menguasai materi P3K dasar.' },
    { id: 'eks_5', studentId: 'stu_6', name: 'Robotika & Coding', semester: 'Ganjil', predicate: 'A', description: 'Berhasil membuat prototipe sensor otomatis tingkat sekolah.' },
    { id: 'eks_6', studentId: 'stu_8', name: 'Pramuka', semester: 'Ganjil', predicate: 'A', description: 'Aktif mengikuti jambore ranting dan kegiatan sosial.' }
  ];

  const studentNotes = [
    { id: 'note_1', date: today, studentId: 'stu_4', category: 'Kedisiplinan', title: 'Tidak hadir tanpa keterangan', content: 'Ananda Dimas tidak masuk sekolah hari ini tanpa surat/pesan dari orang tua.', followUp: 'Hubungi orang tua melalui WhatsApp untuk konfirmasi kehadiran.' },
    { id: 'note_2', date: y1, studentId: 'stu_6', category: 'Prestasi', title: 'Juara 1 Kuis Matematika Tingkat Sekolah', content: 'Fajar meraih skor tertinggi pada seleksi internal persiapan OSN Matematika.', followUp: 'Berikan apresiasi dan informasikan jadwal pembinaan ke orang tua.' },
    { id: 'note_3', date: y2, studentId: 'stu_2', category: 'Bimbingan Belajar', title: 'Kesulitan pada soal cerita aljabar', content: 'Bagas memahami rumus dasar namun masih bingung menerjemahkan kalimat soal ke bentuk matematika.', followUp: 'Berikan latihan bertahap 3 soal per hari dan koordinasi dengan orang tua.' }
  ];

  const reportNotes = {
    stu_1: {
      homeroomNote: 'Aisyah menunjukkan prestasi akademik dan sikap yang sangat baik selama semester ini. Terus pertahankan semangat belajar serta kepedulian terhadap teman.',
      recommendation: 'Sangat direkomendasikan mengikuti kelas pengayaan dan lomba literasi/sains.'
    },
    stu_2: {
      homeroomNote: 'Bagas memiliki semangat belajar yang baik dan sopan di kelas. Perlu peningkatan latihan mandiri khususnya pada pemahaman soal cerita Matematika.',
      recommendation: 'Mohon pendampingan belajar 30 menit setiap malam di rumah bersama orang tua.'
    },
    stu_4: {
      homeroomNote: 'Dimas memiliki potensi yang baik jika lebih disiplin dalam kehadiran dan pengumpulan tugas tepat waktu.',
      recommendation: 'Perlu komunikasi rutin antara wali kelas dan orang tua untuk memantau kedisiplinan harian.'
    }
  };

  const adminChecklist = [
    { id: 'chk_1', title: 'Menyusun Modul Ajar / RPP Semester Ganjil', deadline: getOffsetDateISO(5), done: true },
    { id: 'chk_2', title: 'Rekap Absensi Bulanan & Laporan ke Wakil Kurikulum', deadline: getOffsetDateISO(3), done: false },
    { id: 'chk_3', title: 'Menyiapkan Kisi-Kisi & Soal Penilaian Tengah Semester (UTS)', deadline: getOffsetDateISO(10), done: false },
    { id: 'chk_4', title: 'Komunikasi WA dengan Orang Tua Siswa Remedial', deadline: getOffsetDateISO(2), done: false }
  ];

  return {
    profile: {
      teacherName: 'Ibu Siti Rahmawati, S.Pd.',
      teacherNip: '19880514 201503 2 004',
      teacherRole: 'Wali Kelas VII-A & Guru Matematika',
      teacherPhoto: '',
      mainSubject: 'Matematika',
      schoolName: 'SMP Negeri 1 Harapan Nusantara',
      schoolNpsn: '20219876',
      schoolAddress: 'Jl. Pendidikan No. 45, Kec. Sukajadi, Kota Bandung, Jawa Barat',
      schoolCity: 'Bandung',
      principalName: 'Drs. H. Ahmad Fauzi, M.Pd.',
      principalNip: '19720810 199802 1 001',
      academicYear: '2026/2027',
      semester: 'Ganjil',
      kkm: 75,
      weightDaily: 40,
      weightUts: 30,
      weightUas: 30,
      standardComponents: [
        { id: 'std_kkm', key: 'kkm', label: 'KKM / KKTP', type: 'score', value: 75 },
        { id: 'std_daily', key: 'daily', label: 'Nilai Harian', type: 'weight', value: 40 },
        { id: 'std_uts', key: 'uts', label: 'UTS', type: 'weight', value: 30 },
        { id: 'std_uas', key: 'uas', label: 'UAS', type: 'weight', value: 30 }
      ],
      gradingRules: [
        { id: 'rule_demo_1', className: 'VII-A', subject: 'Matematika', kkm: 75, weightDaily: 40, weightUts: 30, weightUas: 30 },
        { id: 'rule_demo_2', className: 'VII-A', subject: 'IPA', kkm: 78, weightDaily: 35, weightUts: 30, weightUas: 35 }
      ]
    },
    subjects: ['Matematika', 'IPA', 'Bahasa Indonesia'],
    students,
    attendance,
    schedule,
    journals,
    grades,
    gradeConfigs: {},
    extracurriculars,
    studentNotes,
    reportNotes,
    adminChecklist,
    materialCategories: [
      'Modul Ajar',
      'RPP',
      'ATP / Silabus',
      'CP (Capaian Pembelajaran)',
      'Prota & Promes',
      'LKPD / Bahan Ajar',
      'Kisi-Kisi & Soal',
      'Media / Presentasi',
      'Lainnya'
    ],
    teachingMaterials: [
      {
        id: 'mat_demo_1',
        title: 'Modul Ajar Bab 1 — Operasi Hitung Bentuk Aljabar',
        category: 'Modul Ajar',
        subject: 'Matematika',
        className: 'VII-A',
        semester: 'Ganjil',
        academicYear: '2026/2027',
        status: 'Final',
        summary: 'Tujuan Pembelajaran: Peserta didik mampu mengidentifikasi unsur bentuk aljabar dan menyelesaikan operasi penjumlahan, pengurangan, serta perkalian bentuk aljabar dalam kehidupan sehari-hari.\nAlokasi Waktu: 4 JP (2 Pertemuan).',
        linkUrl: '',
        fileName: '',
        fileSize: 0,
        fileType: '',
        createdAt: y2,
        updatedAt: today
      },
      {
        id: 'mat_demo_2',
        title: 'RPP — Persamaan Linear Satu Variabel (PLSV)',
        category: 'RPP',
        subject: 'Matematika',
        className: 'VII-B',
        semester: 'Ganjil',
        academicYear: '2026/2027',
        status: 'Final',
        summary: 'Model Pembelajaran: Problem Based Learning (PBL). Dilengkapi langkah kegiatan pendahuluan, inti diskusi kelompok, refleksi, dan rubrik asesmen formatif.',
        linkUrl: '',
        fileName: '',
        fileSize: 0,
        fileType: '',
        createdAt: y3,
        updatedAt: y1
      },
      {
        id: 'mat_demo_3',
        title: 'LKPD — Latihan Soal Cerita & Pemecahan Masalah Aljabar',
        category: 'LKPD / Bahan Ajar',
        subject: 'Matematika',
        className: 'VII-A',
        semester: 'Ganjil',
        academicYear: '2026/2027',
        status: 'Draft',
        summary: 'Lembar kerja peserta didik berisi 10 soal kontekstual bertingkat (mudah, sedang, HOTS) beserta panduan diskusi kelompok.',
        linkUrl: '',
        fileName: '',
        fileSize: 0,
        fileType: '',
        createdAt: y1,
        updatedAt: today
      }
    ],
    customAdminSubmissions: []
  };
}

let appState = null;
let activeAccount = null;

function isDemoMode(account = activeAccount) {
  if (!account) return true;
  if (account.isDemo === true) return true;
  if (account.id === 'acc_demo' || account.orderCode === 'GURU-2026') return true;
  return String(account.id || '').startsWith('acc_school_demo_');
}

function getStorageKeyForAccount(account) {
  if (!account || !account.id || account.id === 'acc_demo') return STORAGE_KEY;
  return `${STORAGE_KEY}_${account.id}`;
}

function updateSaveStatusUI(timeLabel = '') {
  const el = document.getElementById('save-status-text');
  const dot = document.querySelector('.save-status .status-dot');
  if (isDemoMode()) {
    if (el) el.textContent = 'Mode Demo (tidak tersimpan)';
    if (dot) dot.classList.add('demo');
  } else {
    if (el) el.textContent = timeLabel ? `Tersimpan ${timeLabel}` : 'Tersimpan otomatis';
    if (dot) dot.classList.remove('demo');
  }
}

function loadState(account = null) {
  activeAccount = account || activeAccount;

  // Mode Demo: selalu muat data contoh baru di memori (tidak membaca/menyimpan ke localStorage)
  if (isDemoMode(activeAccount)) {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    appState = createDemoState();
    sortStudentsAlphabetically(appState.students);
    updateSaveStatusUI();
    return appState;
  }

  const key = getStorageKeyForAccount(activeAccount);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      const base = createEmptyState();
      appState = {
        ...base,
        ...parsed,
        profile: { ...base.profile, ...(parsed.profile || {}) }
      };
      sortStudentsAlphabetically(appState.students);
      // Terapkan perbaikan profil guru dari Panel Admin jika ada perubahan lebih baru
      if (activeAccount && activeAccount.updatedAt && activeAccount.updatedAt !== appState._lastAccountSyncAt) {
        if (activeAccount.teacherName) appState.profile.teacherName = activeAccount.teacherName;
        if (activeAccount.schoolName) appState.profile.schoolName = activeAccount.schoolName;
        if (activeAccount.mainSubject) appState.profile.mainSubject = activeAccount.mainSubject;
        appState._lastAccountSyncAt = activeAccount.updatedAt;
        saveState(false);
      }
      updateSaveStatusUI();
      return appState;
    }
  } catch (e) {
    console.warn('Gagal membaca localStorage, menggunakan data default:', e);
  }

  // Untuk akun pemesan baru isi profil dari pesanan
  if (activeAccount && activeAccount.includeDemoData) {
    appState = createDemoState();
    appState.profile.teacherName = activeAccount.teacherName || appState.profile.teacherName;
    appState.profile.schoolName = activeAccount.schoolName || appState.profile.schoolName;
    appState.profile.mainSubject = activeAccount.mainSubject || appState.profile.mainSubject;
  } else {
    appState = createEmptyState();
    appState.profile.teacherName = activeAccount?.teacherName || '';
    appState.profile.schoolName = activeAccount?.schoolName || '';
    appState.profile.mainSubject = activeAccount?.mainSubject || 'Matematika';
  }
  saveState(false);
  return appState;
}

function sortStudentsAlphabetically(list = appState?.students) {
  if (!Array.isArray(list)) return list;
  return list.sort((a, b) => {
    const na = String(a?.name || '').trim();
    const nb = String(b?.name || '').trim();
    return na.localeCompare(nb, 'id', { sensitivity: 'base', numeric: true });
  });
}

function saveState(showIndicator = true) {
  if (appState && Array.isArray(appState.students)) {
    sortStudentsAlphabetically(appState.students);
  }
  // Mode Demo: pengguna bisa mencoba fitur di sesi berjalan, namun data tidak disimpan permanen
  if (isDemoMode()) {
    updateSaveStatusUI();
    if (showIndicator && typeof scheduleSyncSchoolTeacherStudents === 'function') scheduleSyncSchoolTeacherStudents();
    if (typeof updateSidebarSummary === 'function') updateSidebarSummary();
    return false;
  }

  const key = getStorageKeyForAccount(activeAccount);
  try {
    if (showIndicator && appState) {
      appState._lastSchoolSyncAt = new Date().toISOString();
    }
    localStorage.setItem(key, JSON.stringify(appState));
    if (showIndicator) {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      updateSaveStatusUI(`${hh}:${mm}`);
      if (typeof scheduleSyncSchoolTeacherStudents === 'function') scheduleSyncSchoolTeacherStudents();
    } else {
      updateSaveStatusUI();
    }
    if (typeof updateSidebarSummary === 'function') updateSidebarSummary();
    return true;
  } catch (e) {
    console.error('Gagal menyimpan data:', e);
    showToast('Gagal menyimpan ke memori browser (kuota penuh).', 'error');
    return false;
  }
}

/* Helper Inisial Nama Guru untuk Avatar */
function getTeacherInitials(name) {
  const cleaned = String(name || '')
    .replace(/\b(ibu|bpk|bapak|drs|dr|prof|hj|h)\.?\s+/gi, '')
    .replace(/,.*$/, '')
    .trim();
  if (!cleaned) return 'GR';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/* Helper Daftar Kelas Unik */
function getUniqueClasses() {
  const set = new Set();
  if (typeof getSchoolConfiguredClassRooms === 'function') {
    getSchoolConfiguredClassRooms().forEach(c => { if (c) set.add(c); });
  }
  appState.students.forEach(s => { if (s.className) set.add(s.className.trim()); });
  appState.schedule.forEach(s => { if (s.className) set.add(s.className.trim()); });
  const rules = Array.isArray(appState.profile?.gradingRules) ? appState.profile.gradingRules : [];
  rules.forEach(r => {
    if (r.className && !/^semua/i.test(r.className.trim())) set.add(r.className.trim());
  });
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' }));
}

/* ============================================================================
   CAPAIAN KOMPETENSI KURIKULUM MERDEKA & DETEKSI JENJANG / FASE OTOMATIS
   ============================================================================ */
function extractGradeLevelFromClass(className) {
  const raw = String(className || '').trim().toUpperCase();
  if (!raw) return '';
  const romanMap = { XII: '12', XI: '11', X: '10', IX: '9', VIII: '8', VII: '7', VI: '6', V: '5', IV: '4', III: '3', II: '2', I: '1' };
  const romanMatch = raw.match(/^(XII|XI|IX|VIII|VII|VI|IV|III|II|X|V|I)(?:\b|[\s\-_.0-9A-Z]|$)/);
  if (romanMatch && romanMap[romanMatch[1]]) {
    // Pastikan huruf tunggal seperti 'X' tidak cocok kata lain kecuali memang kelas X / X-A / X IPA
    if (romanMatch[1].length > 1 || /^(I|V|X)(?:$|[\s\-_.]|[A-Z0-9]$|\s+(?:IPA|IPS|MIPA|BAHASA))/i.test(raw)) {
      return romanMap[romanMatch[1]];
    }
  }
  const numMatch = raw.match(/^(1[0-2]|[1-9])(?:\b|[\s\-_.A-Z]|$)/);
  if (numMatch) return numMatch[1];
  return '';
}

function getGradeLevelDisplayLabel(levelNum) {
  const n = String(levelNum || '').trim();
  const roman = { '7': 'VII', '8': 'VIII', '9': 'IX', '10': 'X', '11': 'XI', '12': 'XII' };
  if (!n) return '';
  return roman[n] ? `Jenjang Kelas ${roman[n]} (${n})` : `Jenjang Kelas ${n}`;
}

function inferKurikulumFase(className, schoolLevel = '') {
  const lvl = Number(extractGradeLevelFromClass(className));
  if (lvl >= 1 && lvl <= 2) return 'A';
  if (lvl >= 3 && lvl <= 4) return 'B';
  if (lvl >= 5 && lvl <= 6) return 'C';
  if (lvl >= 7 && lvl <= 9) return 'D';
  if (lvl === 10) return 'E';
  if (lvl >= 11 && lvl <= 12) return 'F';
  const sl = String(schoolLevel || '').toUpperCase();
  if (/SMA|SMK|MA/.test(sl)) return 'E';
  if (/SMP|MTS/.test(sl)) return 'D';
  if (/SD|MI/.test(sl)) return 'B';
  return 'D';
}

function formatCompetencySentence(prefix, text) {
  const clean = String(text || '').trim();
  if (!clean) return '';
  if (/^(sangat\s+baik|baik|cukup|perlu\s+penguatan|perlu\s+pendampingan|perlu\s+bimbingan|menunjukkan|mampu)\b/i.test(clean)) {
    return clean;
  }
  return `${prefix} ${clean}`;
}

function resolveCompetencyEntry(competencyMap, subject, className) {
  if (!competencyMap || typeof competencyMap !== 'object' || !subject) return null;
  const subj = String(subject).trim();
  const cls = String(className || '').trim();
  const lvl = extractGradeLevelFromClass(cls);
  const candidates = [];
  if (cls) candidates.push(`${subj}__${cls}`);
  if (lvl) candidates.push(`${subj}__LEVEL_${lvl}`);
  candidates.push(`${subj}__ALL`);

  for (const k of candidates) {
    const found = competencyMap[k];
    if (found && (String(found.achieved || '').trim() || String(found.needsSupport || '').trim())) {
      return found;
    }
  }
  // Pencocokan case-insensitive untuk nama mapel / kelas
  const subjLow = subj.toLowerCase();
  const clsLow = cls.toLowerCase();
  for (const [k, val] of Object.entries(competencyMap)) {
    if (!val || (!String(val.achieved || '').trim() && !String(val.needsSupport || '').trim())) continue;
    const [kSubj = '', kScope = ''] = k.split('__');
    if (kSubj.trim().toLowerCase() !== subjLow) continue;
    if (cls && kScope.trim().toLowerCase() === clsLow) return val;
    if (lvl && kScope.trim().toUpperCase() === `LEVEL_${lvl}`) return val;
    if (kScope.trim().toUpperCase() === 'ALL') return val;
  }
  return null;
}

function buildCompetencyDescription(subject, className, finalScore, kkm = 75, customNote = '', competencyMap = null) {
  const custom = String(customNote || '').trim();
  if (custom) {
    const lines = custom.split(/\n+/).map(l => l.trim()).filter(Boolean);
    return { lines, fullText: lines.join('\n') };
  }
  const map = competencyMap || appState?.competencyTargets || {};
  const entry = resolveCompetencyEntry(map, subject, className);
  if (!entry) return { lines: [], fullText: '' };

  const numScore = finalScore !== null && finalScore !== undefined && finalScore !== '' ? Number(finalScore) : null;
  const numKkm = Number(kkm) || 75;
  const lines = [];

  if (String(entry.achieved || '').trim()) {
    let pref = 'Baik dalam hal';
    if (numScore !== null && !Number.isNaN(numScore)) {
      if (numScore >= 90) pref = 'Sangat baik dalam hal';
      else if (numScore >= numKkm) pref = 'Baik dalam hal';
      else pref = 'Cukup baik dalam hal';
    }
    lines.push(formatCompetencySentence(pref, entry.achieved));
  }
  if (String(entry.needsSupport || '').trim()) {
    const pref = (numScore !== null && !Number.isNaN(numScore) && numScore < numKkm)
      ? 'Perlu pendampingan dalam hal'
      : 'Perlu penguatan dalam hal';
    lines.push(formatCompetencySentence(pref, entry.needsSupport));
  }
  return { lines, fullText: lines.join('\n') };
}

/* Helper Komponen Standar Penilaian Umum (Bisa diedit labelnya & ditambah komponen baru) */
function getStandardComponents() {
  const p = appState?.profile || {};
  if (!Array.isArray(p.standardComponents) || p.standardComponents.length === 0) {
    p.standardComponents = [
      { id: 'std_kkm', key: 'kkm', label: 'KKM / KKTP', type: 'score', value: Number(p.kkm ?? 75) },
      { id: 'std_daily', key: 'daily', label: 'Nilai Harian', type: 'weight', value: Number(p.weightDaily ?? 40) },
      { id: 'std_uts', key: 'uts', label: 'UTS', type: 'weight', value: Number(p.weightUts ?? 30) },
      { id: 'std_uas', key: 'uas', label: 'UAS', type: 'weight', value: Number(p.weightUas ?? 30) }
    ];
  }
  return p.standardComponents;
}

/* Ambil Aturan KKM & Bobot berdasarkan Kelas & Mata Pelajaran (fallback ke standar profil) */
function getGradingRule(subject = '', className = '') {
  const p = appState.profile || {};
  const fallback = {
    kkm: Number(p.kkm) || 75,
    weightDaily: Number(p.weightDaily) || 40,
    weightUts: Number(p.weightUts) || 30,
    weightUas: Number(p.weightUas) || 30,
    isCustom: false
  };
  const rules = Array.isArray(p.gradingRules) ? p.gradingRules : [];
  if (rules.length === 0) return fallback;

  const normSubj = String(subject || '').trim().toLowerCase();
  const normCls = String(className || '').trim().toLowerCase();
  const isAllCls = !normCls || normCls === 'all' || normCls === 'semua kelas';

  let matched = null;
  if (normSubj && !isAllCls) {
    matched = rules.find(r =>
      String(r.subject || '').trim().toLowerCase() === normSubj &&
      String(r.className || '').trim().toLowerCase() === normCls
    );
  }
  if (!matched && normSubj) {
    matched = rules.find(r =>
      String(r.subject || '').trim().toLowerCase() === normSubj &&
      (!r.className || /^semua/i.test(String(r.className).trim()))
    );
  }
  if (!matched && !isAllCls) {
    matched = rules.find(r =>
      String(r.className || '').trim().toLowerCase() === normCls &&
      (!r.subject || /^semua/i.test(String(r.subject).trim()))
    );
  }
  if (!matched) return fallback;

  return {
    kkm: Number(matched.kkm) >= 0 ? Number(matched.kkm) : fallback.kkm,
    weightDaily: Number(matched.weightDaily) >= 0 ? Number(matched.weightDaily) : fallback.weightDaily,
    weightUts: Number(matched.weightUts) >= 0 ? Number(matched.weightUts) : fallback.weightUts,
    weightUas: Number(matched.weightUas) >= 0 ? Number(matched.weightUas) : fallback.weightUas,
    isCustom: true,
    className: matched.className,
    subject: matched.subject
  };
}

/* Bangun Konfigurasi Kolom & Bobot Nilai per Mata Pelajaran (Sinkron dengan Profil & Kustomisasi Guru) */
function buildDefaultSubjectGradeConfig(subject = '', className = '') {
  const rule = getGradingRule(subject, className);
  const stdComps = getStandardComponents();
  const findRuleVal = (comp, fallback) => {
    const p = appState?.profile || {};
    const rules = Array.isArray(p.gradingRules) ? p.gradingRules : [];
    const normSubj = String(subject || '').trim().toLowerCase();
    const normCls = String(className || '').trim().toLowerCase();
    const isAllCls = !normCls || normCls === 'all' || normCls === 'semua kelas';
    const matched = rules.find(r =>
      String(r.subject || '').trim().toLowerCase() === normSubj &&
      ((!isAllCls && String(r.className || '').trim().toLowerCase() === normCls) ||
        !r.className || /^semua/i.test(String(r.className).trim()))
    );
    if (matched && matched.values && matched.values[comp.id] !== undefined) {
      return Number(matched.values[comp.id]) || 0;
    }
    return Number(fallback) || 0;
  };

  const dailyStd = stdComps.find(c => c.key === 'daily');
  const dailyWeight = dailyStd ? findRuleVal(dailyStd, rule.weightDaily) : rule.weightDaily;
  const components = [];
  let hasPraktik = false;

  stdComps.forEach(c => {
    if (c.type !== 'weight' || c.key === 'daily') return;
    let fieldKey = c.key || '';
    if (!fieldKey) {
      if (/praktik/i.test(c.label)) {
        fieldKey = 'praktik';
        hasPraktik = true;
      } else {
        fieldKey = `comp_${c.id}`;
      }
    }
    const w = c.key === 'uts'
      ? findRuleVal(c, rule.weightUts)
      : c.key === 'uas'
        ? findRuleVal(c, rule.weightUas)
        : findRuleVal(c, c.value);
    components.push({
      id: c.id,
      key: fieldKey,
      label: c.label,
      weight: w
    });
  });

  if (!hasPraktik && !components.some(c => c.key === 'praktik')) {
    components.push({
      id: 'comp_praktik',
      key: 'praktik',
      label: 'Praktik',
      weight: 0
    });
  }

  return {
    dailyCount: 4,
    dailyWeight,
    kkm: rule.kkm,
    isCustomRule: rule.isCustom,
    components
  };
}

function getSubjectGradeConfig(subject = '', className = '') {
  if (!appState.gradeConfigs || typeof appState.gradeConfigs !== 'object') {
    appState.gradeConfigs = {};
  }
  const rule = getGradingRule(subject, className);
  const saved = subject ? appState.gradeConfigs[subject] : null;
  if (saved && Array.isArray(saved.components)) {
    return {
      dailyCount: Math.max(0, Number(saved.dailyCount ?? 4)),
      dailyWeight: Math.max(0, Number(saved.dailyWeight ?? rule.weightDaily)),
      kkm: rule.kkm,
      isCustomRule: rule.isCustom,
      isCustomColumns: true,
      components: saved.components.map(c => ({
        id: c.id,
        key: c.key,
        label: c.label,
        weight: Math.max(0, Number(c.weight) || 0)
      }))
    };
  }
  return buildDefaultSubjectGradeConfig(subject, className);
}

function ensureSubjectGradeConfig(subject, className = '') {
  if (!appState.gradeConfigs || typeof appState.gradeConfigs !== 'object') {
    appState.gradeConfigs = {};
  }
  if (!appState.gradeConfigs[subject]) {
    const def = buildDefaultSubjectGradeConfig(subject, className);
    appState.gradeConfigs[subject] = {
      dailyCount: def.dailyCount,
      dailyWeight: def.dailyWeight,
      components: def.components.map(c => ({ ...c }))
    };
  }
  return appState.gradeConfigs[subject];
}

function getGradeConfigTotalWeight(cfg) {
  if (!cfg) return 0;
  const dailyW = cfg.dailyCount > 0 ? (Number(cfg.dailyWeight) || 0) : 0;
  const compsW = (cfg.components || []).reduce((acc, c) => acc + (Number(c.weight) || 0), 0);
  return dailyW + compsW;
}

/* Kalkulasi Nilai Siswa Otomatis untuk 1 Mapel & Kelas (Mendukung NH dinamis + multi bobot komponen) */
function calculateGradeSummary(gradeRec, subject = '', className = '') {
  const g = gradeRec || {};
  const cfg = getSubjectGradeConfig(subject, className);

  const nhValues = [];
  for (let i = 1; i <= cfg.dailyCount; i++) {
    const raw = g[`nh${i}`];
    if (raw !== '' && raw !== null && raw !== undefined && !Number.isNaN(Number(raw))) {
      nhValues.push(Number(raw));
    }
  }

  const avgDaily = nhValues.length > 0
    ? nhValues.reduce((a, b) => a + b, 0) / nhValues.length
    : null;

  const parseScore = v => (v === '' || v === null || v === undefined || Number.isNaN(Number(v))) ? null : Number(v);
  const componentValues = {};
  let weightedSum = 0;
  let totalWeight = 0;
  const fallbackFilled = [];

  if (cfg.dailyCount > 0 && avgDaily !== null) {
    fallbackFilled.push(avgDaily);
    if (cfg.dailyWeight > 0) {
      weightedSum += avgDaily * cfg.dailyWeight;
      totalWeight += cfg.dailyWeight;
    }
  }

  (cfg.components || []).forEach(comp => {
    const val = parseScore(g[comp.key]);
    componentValues[comp.key] = val;
    if (val !== null) {
      fallbackFilled.push(val);
      if (comp.weight > 0) {
        weightedSum += val * comp.weight;
        totalWeight += comp.weight;
      }
    }
  });

  let finalScore = null;
  if (totalWeight > 0) {
    finalScore = Math.round((weightedSum / totalWeight) * 10) / 10;
  } else if (fallbackFilled.length > 0) {
    finalScore = Math.round((fallbackFilled.reduce((a, b) => a + b, 0) / fallbackFilled.length) * 10) / 10;
  }

  const kkm = cfg.kkm;
  let predicate = '-';
  let status = 'Belum Dinilai';
  let statusBadge = 'badge-neutral';

  if (finalScore !== null) {
    if (finalScore >= 90) predicate = 'A';
    else if (finalScore >= 80) predicate = 'B';
    else if (finalScore >= kkm) predicate = 'C';
    else predicate = 'D';

    if (finalScore >= kkm) {
      status = 'Tuntas';
      statusBadge = 'badge-success';
    } else {
      status = 'Remedial';
      statusBadge = 'badge-danger';
    }
  }

  const uts = parseScore(g.uts);
  const uas = parseScore(g.uas);
  const praktik = parseScore(g.praktik);
  const utsComp = (cfg.components || []).find(c => c.key === 'uts');
  const uasComp = (cfg.components || []).find(c => c.key === 'uas');

  return {
    avgDaily: avgDaily !== null ? Math.round(avgDaily * 10) / 10 : null,
    uts,
    uas,
    praktik,
    componentValues,
    finalScore,
    predicate,
    status,
    statusBadge,
    kkm,
    weightDaily: cfg.dailyWeight,
    weightUts: utsComp ? utsComp.weight : 0,
    weightUas: uasComp ? uasComp.weight : 0,
    config: cfg
  };
}

/* Cek apakah tanggal absensi (YYYY-MM-DD) cocok dengan filter rentang tanggal / bulan */
function matchesAttendanceDateFilter(dateKey, filter = {}) {
  const startDate = filter?.startDate || '';
  const endDate = filter?.endDate || '';
  const monthPrefix = filter?.month || '';
  if (startDate || endDate) {
    if (startDate && dateKey < startDate) return false;
    if (endDate && dateKey > endDate) return false;
    return true;
  }
  if (monthPrefix) {
    return dateKey.startsWith(monthPrefix);
  }
  return true;
}

/* Rekap Kehadiran 1 Siswa (Mendukung filter rentang tanggal startDate..endDate atau bulan YYYY-MM) */
function getStudentAttendanceStats(studentId, monthPrefix = '', startDate = '', endDate = '') {
  const counts = { H: 0, S: 0, I: 0, A: 0, T: 0, total: 0 };
  const filter = { month: monthPrefix, startDate, endDate };
  Object.keys(appState.attendance).forEach(dateKey => {
    if (!matchesAttendanceDateFilter(dateKey, filter)) return;
    const rec = appState.attendance[dateKey]?.[studentId];
    if (rec && rec.status && counts[rec.status] !== undefined) {
      counts[rec.status]++;
      counts.total++;
    }
  });
  // Terlambat tetap dihitung masuk sekolah
  const presentCount = counts.H + counts.T;
  counts.percent = counts.total > 0 ? Math.round((presentCount / counts.total) * 100) : 100;
  return counts;
}

/* Template Pesan WhatsApp Otomatis ke Orang Tua */
function generateAttendanceWaMessage(student, dateIso, statusCode, note) {
  const p = appState.profile;
  const school = p.schoolName || 'Sekolah';
  const teacher = p.teacherName || 'Guru';
  const parentName = student.parentName || 'Bapak/Ibu Orang Tua/Wali';
  const statusInfo = ATTENDANCE_STATUS[statusCode] || { label: statusCode };
  const dateStr = formatDateID(dateIso);

  let statusSentence = `tercatat *${statusInfo.label}*`;
  if (statusCode === 'A') {
    statusSentence = `tercatat *Tidak Hadir Tanpa Keterangan (Alfa)*. Mohon konfirmasi kabar ananda hari ini`;
  } else if (statusCode === 'S') {
    statusSentence = `tercatat *Sakit*. Semoga ananda lekas diberikan kesembuhan dan kesehatan kembali`;
  } else if (statusCode === 'I') {
    statusSentence = `tercatat *Izin*`;
  } else if (statusCode === 'T') {
    statusSentence = `tercatat *Terlambat* masuk kelas`;
  }

  const noteLine = note ? `\nCatatan: ${note}` : '';

  return `Assalamu'alaikum / Selamat pagi ${parentName},\n\nSaya *${teacher}* dari *${school}* menginformasikan bahwa ananda:\n• Nama: *${student.name}*\n• Kelas: *${student.className || '-'}*\n• Hari/Tanggal: ${dateStr}\n\nHari ini ${statusSentence}.${noteLine}\n\nTerima kasih atas perhatian dan kerja sama Bapak/Ibu.`;
}

function generateGradeWaMessage(student, subject, gradeRec) {
  const p = appState.profile;
  const sum = calculateGradeSummary(gradeRec, subject, student.className);
  const cfg = sum.config || getSubjectGradeConfig(subject, student.className);
  const parentName = student.parentName || 'Bapak/Ibu Orang Tua/Wali';
  const noteLine = gradeRec?.note ? `\nCatatan Guru: ${gradeRec.note}` : '';
  const detailLines = [];
  if (cfg.dailyCount > 0) {
    detailLines.push(`• Rata-rata Nilai Harian (${cfg.dailyWeight}%): ${sum.avgDaily ?? '-'}`);
  }
  (cfg.components || []).forEach(comp => {
    const val = sum.componentValues?.[comp.key];
    detailLines.push(`• ${comp.label}${comp.weight > 0 ? ` (${comp.weight}%)` : ''}: ${val ?? '-'}`);
  });

  return `Assalamu'alaikum / Selamat pagi ${parentName},\n\nSaya *${p.teacherName || 'Guru'}* (${p.schoolName || 'Sekolah'}) menyampaikan ringkasan nilai ananda *${student.name}* (Kelas ${student.className || '-'}) untuk mata pelajaran *${subject}*:\n\n${detailLines.join('\n')}\n• *Nilai Akhir: ${sum.finalScore ?? '-'} (Predikat ${sum.predicate} — ${sum.status})*${noteLine}\n\nMohon dukungan dan bimbingan di rumah. Terima kasih.`;
}

function generateFullReportWaMessage(student) {
  const p = appState.profile;
  const parentName = student.parentName || 'Bapak/Ibu Orang Tua/Wali';
  const att = getStudentAttendanceStats(student.id);
  const rNote = appState.reportNotes[student.id] || {};
  const ekskulList = appState.extracurriculars.filter(e => e.studentId === student.id);

  let gradeLines = '';
  appState.subjects.forEach(subj => {
    const rec = appState.grades[`${subj}__${student.id}`];
    if (rec) {
      const s = calculateGradeSummary(rec, subj, student.className);
      if (s.finalScore !== null) {
        gradeLines += `• ${subj}: *${s.finalScore}* (${s.predicate} / ${s.status}) [Harian: ${s.avgDaily ?? '-'}, UTS: ${s.uts ?? '-'}, UAS: ${s.uas ?? '-'}]\n`;
      }
    }
  });
  if (!gradeLines) gradeLines = '• Belum ada data nilai yang diinput.\n';

  let ekskulLines = '';
  if (ekskulList.length > 0) {
    ekskulList.forEach(e => {
      ekskulLines += `• ${e.name} (Predikat ${e.predicate}): ${e.description || '-'}\n`;
    });
  } else {
    ekskulLines = '• Belum ada catatan ekstrakurikuler.\n';
  }

  return `*LAPORAN PERKEMBANGAN BELAJAR SISWA*\n*${p.schoolName || 'Sekolah'}* — TA ${p.academicYear} (${p.semester})\n\nYth. ${parentName},\nBerikut laporan belajar ananda:\n• Nama: *${student.name}*\n• NIS / Kelas: ${student.nis || '-'} / ${student.className || '-'}\n\n*1. Rekap Nilai*\n${gradeLines}\n*2. Rekap Kehadiran*\n• Hadir: ${att.H} | Sakit: ${att.S} | Izin: ${att.I} | Alfa: ${att.A} | Terlambat: ${att.T} (Kehadiran ${att.percent}%)\n\n*3. Ekstrakurikuler*\n${ekskulLines}\n*4. Catatan Guru*\n${rNote.homeroomNote || 'Ananda mengikuti kegiatan belajar dengan baik.'}\n${rNote.recommendation ? `Rekomendasi: ${rNote.recommendation}\n` : ''}\nHormat kami,\n*${p.teacherName || 'Guru'}*`;
}
