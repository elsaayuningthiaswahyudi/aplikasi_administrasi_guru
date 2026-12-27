/* ============================================================================
   views-school.js — Portal Kepala Sekolah & Portal Admin Sekolah
   Khusus untuk langganan Paket Sekolah (Lisensi Instansi):
   1. Portal Kepala Sekolah: Profil & Info Sekolah, Monitoring & Lihat Isi
      Lengkap Administrasi Guru (Siswa, Absensi, Perangkat Ajar, Jadwal/Jurnal,
      Nilai), Catatan Supervisi, & Cetak Laporan Supervisi A4.
   2. Portal Admin Sekolah: Dashboard Kuota Lisensi, Kelola Akun Guru & Kepsek
      (Tambah/Edit/Aktif-Nonaktif/Kirim WA), Pengaturan Kop Sekolah, & Export/Backup.
   3. Portal Guru Sekolah: Identik 100% dengan Paket Guru Individu + sinkron
      otomatis ringkasan administrasinya ke Kepala Sekolah.
   ============================================================================ */

const SCHOOL_HUB_PREFIX = 'siadmin_school_hub_v1_';

window.schoolPortalState = {
  selectedTeacherId: null,
  teacherDetailTab: 'overview', // 'overview' | 'students' | 'attendance' | 'materials' | 'schedule' | 'grades' | 'supervision'
  supervisionSearch: '',
  adminAccountSearch: '',
  studentSearch: '',
  studentTeacherFilter: 'ALL',
  studentClassFilter: 'ALL',
  studentGenderFilter: 'ALL',
  scheduleSearch: '',
  scheduleTeacherFilter: 'ALL',
  scheduleClassFilter: 'ALL',
  reportTeacherFilter: 'ALL',
  reportClassFilter: 'ALL',
  reportStudentKey: '',
  settingsTab: 'profile', // 'profile' | 'rombel'
  waliKelasReportKey: '',
  waliKelasGradeSearch: '',
  adminGuruTab: 'schedule', // 'schedule' | 'journals' | 'materials' | 'custom'
  adminJournalSearch: '',
  adminJournalTeacherFilter: 'ALL',
  adminMatSearch: '',
  adminMatTeacherFilter: 'ALL',
  adminMatCatFilter: 'ALL',
  adminCustomSelectedId: 'ALL',
  guruActiveCustomAdminId: '',
  guruAdminMainTab: 'materials' // 'materials' | 'journal' | 'custom:<itemId>'
};

let memoryDemoSchoolHub = null;

function getAccountPortalRole(account = activeAccount) {
  if (!account) return 'guru';
  if (account.activeViewRole === 'kepsek' || account.activeViewRole === 'admin_sekolah' || account.activeViewRole === 'guru') {
    return account.activeViewRole;
  }
  if (account.portalRole === 'kepsek' || account.portalRole === 'admin_sekolah' || account.portalRole === 'guru') {
    return account.portalRole;
  }
  const id = String(account.id || '').toLowerCase();
  const code = String(account.orderCode || '').toLowerCase();
  if (id.includes('kepsek') || code.includes('kepsek')) return 'kepsek';
  if (id.includes('sadmin') || id.includes('admin_sekolah') || code.includes('admin')) return 'admin_sekolah';
  // Akun utama pembeli Paket Sekolah otomatis masuk Portal Admin Sekolah (dan bisa beralih ke Kepsek / Guru)
  if (isSchoolLicenseAccount(account)) return 'admin_sekolah';
  return 'guru';
}

function isSchoolLicenseAccount(account = activeAccount) {
  if (!account) return false;
  if (account.isSchoolLicense) return true;
  if (account.portalRole === 'kepsek' || account.portalRole === 'admin_sekolah') return true;
  return /^sekolah_/i.test(String(account.packageId || '')) || /sekolah/i.test(String(account.packageName || ''));
}

function getSchoolCodeForAccount(account = activeAccount) {
  if (!account) return 'SCHOOL-DEFAULT';
  return account.schoolCode || account.orderCode || account.id || 'SCHOOL-DEFAULT';
}

function getSchoolQuotaLimit(account = activeAccount) {
  if (Number(account?.teacherQuota) > 0) return Number(account.teacherQuota);
  const combined = `${account?.packageId || ''} ${account?.packageName || ''}`.toLowerCase();
  if (/besar/.test(combined)) return 100;
  if (/menengah/.test(combined)) return 40;
  return 20;
}

/* Data Contoh Realistis Multi-Guru untuk Demo Paket Sekolah */
function createDemoSchoolHubData() {
  const today = getTodayISO();
  const y1 = getOffsetDateISO(-1);
  const y2 = getOffsetDateISO(-2);

  const demoGuru1State = createDemoState();
  demoGuru1State.profile.schoolName = 'SMP Negeri 1 Harapan Nusantara';
  demoGuru1State.profile.principalName = 'Drs. H. Ahmad Fauzi, M.Pd.';
  demoGuru1State.profile.principalNip = '19720810 199802 1 001';

  const makeTeacherSample = (overrides) => ({
    id: overrides.id,
    orderCode: overrides.orderCode,
    teacherName: overrides.teacherName,
    teacherNip: overrides.teacherNip,
    teacherRole: overrides.teacherRole,
    mainSubject: overrides.mainSubject,
    email: overrides.email,
    phone: overrides.phone,
    status: overrides.status || 'Aktif',
    classes: overrides.classes,
    students: overrides.students,
    attendanceToday: overrides.attendanceToday,
    attendancePercent: overrides.attendancePercent,
    teachingMaterials: overrides.teachingMaterials,
    schedule: overrides.schedule,
    journals: overrides.journals,
    gradeSummary: overrides.gradeSummary,
    supervisionNotes: overrides.supervisionNotes || []
  });

  const g1Today = demoGuru1State.attendance[today] || {};
  const g1Students = demoGuru1State.students || [];

  return {
    schoolCode: 'SEKOLAH-DEMO-2026',
    schoolProfile: {
      schoolName: 'SMP Negeri 1 Harapan Nusantara',
      schoolNpsn: '20219876',
      schoolLevel: 'SMP / MTs',
      schoolAddress: 'Jl. Pendidikan No. 45, Kec. Sukajadi, Kota Bandung, Jawa Barat',
      schoolCity: 'Bandung',
      schoolPhone: '(022) 2034567',
      schoolEmail: 'info@smpn1harapan.sch.id',
      principalName: 'Drs. H. Ahmad Fauzi, M.Pd.',
      principalNip: '19720810 199802 1 001',
      academicYear: '2026/2027',
      semester: 'Ganjil',
      defaultKkm: 75,
      classRooms: ['VII-A', 'VII-B', 'VIII-A', 'VIII-B', 'IX-A', 'IX-B'],
      vision: 'Mewujudkan peserta didik berakhlak mulia, unggul dalam prestasi akademik, literat digital, dan peduli lingkungan.',
      mission: '1. Menyelenggarakan pembelajaran mendalam yang aktif dan berpusat pada siswa.\n2. Mengembangkan administrasi pembelajaran digital yang transparan dan akuntabel.\n3. Memperkuat kolaborasi sekolah dan orang tua secara real-time.'
    },
    supervisionNotesByTeacher: {
      acc_school_demo_guru1: [
        { id: 'sup_1', date: y1, author: 'Drs. H. Ahmad Fauzi, M.Pd.', rating: 'Sangat Baik', note: 'Administrasi lengkap, modul ajar tersusun rapi, dan kehadiran siswa terpantau aktif dengan WA orang tua.' }
      ],
      acc_school_demo_guru2: [
        { id: 'sup_2', date: y2, author: 'Drs. H. Ahmad Fauzi, M.Pd.', rating: 'Baik', note: 'Jurnal praktikum lab IPA sangat bagus. Mohon lengkapi input nilai UTS kelas VIII-B minggu ini.' }
      ]
    },
    sampleTeachers: [
      makeTeacherSample({
        id: 'acc_school_demo_guru1',
        orderCode: 'SEKOLAH-GURU1',
        teacherName: demoGuru1State.profile.teacherName,
        teacherNip: demoGuru1State.profile.teacherNip,
        teacherRole: 'Wali Kelas VII-A & Guru Matematika',
        mainSubject: 'Matematika',
        email: 'guru1@sekolah.id',
        phone: '081234560001',
        classes: ['VII-A', 'VII-B'],
        students: g1Students,
        attendanceToday: {
          hadir: Object.values(g1Today).filter(r => r.status === 'H' || r.status === 'T').length,
          sakit: Object.values(g1Today).filter(r => r.status === 'S').length,
          izin: Object.values(g1Today).filter(r => r.status === 'I').length,
          alfa: Object.values(g1Today).filter(r => r.status === 'A').length,
          total: g1Students.length
        },
        attendancePercent: 92,
        teachingMaterials: demoGuru1State.teachingMaterials,
        schedule: demoGuru1State.schedule,
        journals: demoGuru1State.journals,
        gradeSummary: [
          { subject: 'Matematika', avg: 81.4, tuntas: 7, remedial: 3, total: 10 },
          { subject: 'IPA', avg: 87.7, tuntas: 4, remedial: 0, total: 4 }
        ]
      }),
      makeTeacherSample({
        id: 'acc_school_demo_guru2',
        orderCode: 'SEKOLAH-GURU2',
        teacherName: 'Bpk. Hendra Kusuma, S.Pd.',
        teacherNip: '19860912 201402 1 002',
        teacherRole: 'Guru IPA & Pembina Lab Sains',
        mainSubject: 'IPA',
        email: 'hendra@sekolah.id',
        phone: '081234560002',
        classes: ['VIII-A', 'VIII-B'],
        students: [
          { id: 's2_1', nis: '23001', name: 'Nadia Kusuma Putri', className: 'VIII-A', parentName: 'Bpk. Wahyu', parentWa: '081311110001' },
          { id: 's2_2', nis: '23002', name: 'Raka Pratama', className: 'VIII-A', parentName: 'Ibu Lina', parentWa: '081311110002' },
          { id: 's2_3', nis: '23003', name: 'Salsa Bila Azzahra', className: 'VIII-B', parentName: 'Bpk. Darto', parentWa: '081311110003' },
          { id: 's2_4', nis: '23004', name: 'Tegar Saputra', className: 'VIII-B', parentName: 'Ibu Yuni', parentWa: '081311110004' }
        ],
        attendanceToday: { hadir: 4, sakit: 0, izin: 0, alfa: 0, total: 4 },
        attendancePercent: 96,
        teachingMaterials: [
          { id: 'm2_1', title: 'Modul Ajar — Sistem Pencernaan Manusia', category: 'Modul Ajar', subject: 'IPA', className: 'VIII-A', status: 'Final', summary: 'Modul ajar berbasis praktikum uji makanan (amilum, glukosa, protein, lemak) lengkap dengan LKPD & rubrik.', updatedAt: today },
          { id: 'm2_2', title: 'LKPD — Pengenalan Alat Laboratorium & Keselamatan Kerja', category: 'LKPD / Bahan Ajar', subject: 'IPA', className: 'VIII-B', status: 'Final', summary: 'Lembar kerja observasi alat lab (mikroskop, gelas ukur, tabung reaksi, neraca).', updatedAt: y1 }
        ],
        schedule: [
          { id: 'sc2_1', day: 'Senin', period: 'Jam 1–2', startTime: '07:30', endTime: '08:50', className: 'VIII-A', subject: 'IPA', room: 'Lab IPA', note: 'Praktikum Uji Bahan Makanan' },
          { id: 'sc2_2', day: 'Rabu', period: 'Jam 3–4', startTime: '09:30', endTime: '10:50', className: 'VIII-B', subject: 'IPA', room: 'R. 8B', note: 'Diskusi Sistem Pernapasan' }
        ],
        journals: [
          { id: 'jr2_1', date: today, className: 'VIII-A', subject: 'IPA', topic: 'Uji Kandungan Makanan di Lab IPA', activity: 'Praktikum kelompok menguji amilum dengan lugol dan glukosa dengan benedict.', notes: 'Siswa sangat antusias dan tertib mematuhi keselamatan lab.' }
        ],
        gradeSummary: [
          { subject: 'IPA', avg: 85.2, tuntas: 4, remedial: 0, total: 4 }
        ]
      }),
      makeTeacherSample({
        id: 'acc_school_demo_guru3',
        orderCode: 'SEKOLAH-GURU3',
        teacherName: 'Ibu Dewi Anggraini, M.Pd.',
        teacherNip: '19900321 201903 2 009',
        teacherRole: 'Wali Kelas IX-A & Guru Bahasa Indonesia',
        mainSubject: 'Bahasa Indonesia',
        email: 'dewi@sekolah.id',
        phone: '081234560003',
        classes: ['IX-A', 'IX-B'],
        students: [
          { id: 's3_1', nis: '22001', name: 'Arif Budiman', className: 'IX-A', parentName: 'Bpk. Slamet', parentWa: '081322220001' },
          { id: 's3_2', nis: '22002', name: 'Bunga Citra Melati', className: 'IX-A', parentName: 'Ibu Sari', parentWa: '081322220002' },
          { id: 's3_3', nis: '22003', name: 'Chandra Wijaya', className: 'IX-B', parentName: 'Bpk. Budi', parentWa: '081322220003' }
        ],
        attendanceToday: { hadir: 2, sakit: 1, izin: 0, alfa: 0, total: 3 },
        attendancePercent: 89,
        teachingMaterials: [
          { id: 'm3_1', title: 'RPP — Teks Laporan Percobaan & Presentasi Lisan', category: 'RPP', subject: 'Bahasa Indonesia', className: 'IX-A', status: 'Final', summary: 'RPP 1 lembar untuk melatih siswa menulis dan mempresentasikan laporan hasil percobaan secara objektif.', updatedAt: y1 }
        ],
        schedule: [
          { id: 'sc3_1', day: 'Selasa', period: 'Jam 1–2', startTime: '07:30', endTime: '08:50', className: 'IX-A', subject: 'Bahasa Indonesia', room: 'R. 9A', note: 'Menulis Teks Pidato Persuasif' },
          { id: 'sc3_2', day: 'Kamis', period: 'Jam 3–4', startTime: '09:30', endTime: '10:50', className: 'IX-B', subject: 'Bahasa Indonesia', room: 'R. 9B', note: 'Praktik Pidato' }
        ],
        journals: [
          { id: 'jr3_1', date: y1, className: 'IX-A', subject: 'Bahasa Indonesia', topic: 'Struktur & Kebahasaan Pidato Persuasif', activity: 'Analisis video pidato tokoh inspiratif dan penyusunan kerangka naskah.', notes: 'Perlu pendampingan intonasi untuk 3 siswa.' }
        ],
        gradeSummary: [
          { subject: 'Bahasa Indonesia', avg: 88.5, tuntas: 3, remedial: 0, total: 3 }
        ]
      })
    ]
  };
}

function loadSchoolHub(accountOrCode = activeAccount) {
  const isCodeStr = typeof accountOrCode === 'string';
  const code = isCodeStr ? (accountOrCode.trim() || 'SCHOOL-DEFAULT') : getSchoolCodeForAccount(accountOrCode);
  const account = isCodeStr ? null : accountOrCode;
  const isDemo = code === 'SEKOLAH-DEMO-2026' || (!isCodeStr && typeof isDemoMode === 'function' && isDemoMode(account));
  if (isDemo) {
    if (!memoryDemoSchoolHub) memoryDemoSchoolHub = createDemoSchoolHubData();
    if (!Array.isArray(memoryDemoSchoolHub.managedAccounts)) {
      memoryDemoSchoolHub.managedAccounts = typeof getDemoSchoolPortalAccounts === 'function'
        ? getDemoSchoolPortalAccounts().filter(a => a.portalRole === 'guru').map(a => ({ ...a, isSchoolSubAccount: true, billingIncludedInSchool: true }))
        : [];
    }
    if (!memoryDemoSchoolHub.teacherStudentsByTeacherId) memoryDemoSchoolHub.teacherStudentsByTeacherId = {};
    if (!memoryDemoSchoolHub.teacherSchedulesByTeacherId) memoryDemoSchoolHub.teacherSchedulesByTeacherId = {};
    if (!memoryDemoSchoolHub.homeroomData) memoryDemoSchoolHub.homeroomData = { gradeOverrides: {}, reportMeta: {} };
    if (!Array.isArray(memoryDemoSchoolHub.customAdminItems)) memoryDemoSchoolHub.customAdminItems = [];
    return memoryDemoSchoolHub;
  }
  const key = `${SCHOOL_HUB_PREFIX}${code}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.schoolProfile) {
        if (!Array.isArray(parsed.schoolProfile.classRooms)) parsed.schoolProfile.classRooms = [];
        if (!Array.isArray(parsed.managedAccounts)) parsed.managedAccounts = [];
        if (!parsed.teacherStudentsByTeacherId || typeof parsed.teacherStudentsByTeacherId !== 'object') {
          parsed.teacherStudentsByTeacherId = {};
        }
        if (!parsed.teacherSchedulesByTeacherId || typeof parsed.teacherSchedulesByTeacherId !== 'object') {
          parsed.teacherSchedulesByTeacherId = {};
        }
        if (!parsed.homeroomData || typeof parsed.homeroomData !== 'object') {
          parsed.homeroomData = { gradeOverrides: {}, reportMeta: {} };
        }
        if (!Array.isArray(parsed.customAdminItems)) parsed.customAdminItems = [];
        return parsed;
      }
    }
  } catch (e) {}

  const p = appState?.profile || {};
  const init = {
    schoolCode: code,
    schoolProfile: {
      schoolName: account?.schoolName || p.schoolName || 'Sekolah / Madrasah Anda',
      schoolNpsn: p.schoolNpsn || '',
      schoolLevel: account?.schoolLevel || 'SMP / MTs',
      schoolAddress: p.schoolAddress || '',
      schoolCity: p.schoolCity || '',
      schoolPhone: '',
      schoolEmail: account?.email || '',
      principalName: p.principalName || (account && getAccountPortalRole(account) === 'kepsek' ? account?.teacherName : '') || '',
      principalNip: p.principalNip || '',
      academicYear: p.academicYear || '2026/2027',
      semester: p.semester || 'Ganjil',
      defaultKkm: Number(p.kkm) || 75,
      classRooms: [],
      vision: '',
      mission: ''
    },
    supervisionNotesByTeacher: {},
    sampleTeachers: [],
    managedAccounts: [],
    teacherStudentsByTeacherId: {},
    teacherSchedulesByTeacherId: {},
    homeroomData: { gradeOverrides: {}, reportMeta: {} },
    customAdminItems: []
  };
  saveSchoolHub(init, isCodeStr ? code : account);
  return init;
}

function saveSchoolHub(hub, accountOrCode = activeAccount) {
  const isCodeStr = typeof accountOrCode === 'string';
  const code = isCodeStr ? accountOrCode.trim() : getSchoolCodeForAccount(accountOrCode);
  const isDemo = code === 'SEKOLAH-DEMO-2026' || (!isCodeStr && typeof isDemoMode === 'function' && isDemoMode(accountOrCode));
  if (isDemo) {
    memoryDemoSchoolHub = hub;
    return false;
  }
  try {
    localStorage.setItem(`${SCHOOL_HUB_PREFIX}${code}`, JSON.stringify(hub));
    return true;
  } catch (e) {
    return false;
  }
}

/* Cek apakah suatu record adalah sub-akun internal sekolah (bukan akun pembayaran utama ke Owner) */
function isSchoolSubAccountRecord(acc, schoolCode = '') {
  if (!acc) return false;
  if (acc.isSchoolSubAccount || acc.billingIncludedInSchool) return true;
  if (acc.isDemo) return false;
  const sc = String(acc.schoolCode || schoolCode || '').trim();
  const oc = String(acc.orderCode || '').trim();
  if (sc && oc && oc !== sc && (acc.portalRole === 'guru' || /^(GR|KS|ADM)-/i.test(oc))) {
    return true;
  }
  return false;
}

/* Sinkronisasi roster guru internal sekolah ke/dari siadmin_config (BUKAN siadmin_accounts milik Owner) */
async function pushSchoolRosterToCloud(schoolCode, hub = null) {
  const code = String(schoolCode || '').trim();
  if (!code || code === 'SEKOLAH-DEMO-2026') return false;
  if (!(typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured())) return false;
  if (!window.SiAdminCloud || typeof window.SiAdminCloud.saveSchoolRoster !== 'function') return false;
  const h = hub || loadSchoolHub(code);
  try {
    await window.SiAdminCloud.saveSchoolRoster(code, {
      schoolCode: code,
      schoolProfile: h.schoolProfile || null,
      accounts: Array.isArray(h.managedAccounts) ? h.managedAccounts : [],
      customAdminItems: Array.isArray(h.customAdminItems) ? h.customAdminItems : [],
      supervisionNotesByTeacher: h.supervisionNotesByTeacher || {}
    });
    return true;
  } catch (err) {
    console.warn('Gagal sinkron roster guru sekolah ke Cloud:', err);
    return false;
  }
}

async function syncSchoolRosterFromCloud(schoolCode) {
  const code = String(schoolCode || '').trim();
  if (!code || code === 'SEKOLAH-DEMO-2026') return null;
  if (!(typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured())) return null;
  if (!window.SiAdminCloud || typeof window.SiAdminCloud.fetchSchoolRoster !== 'function') return null;
  try {
    const roster = await window.SiAdminCloud.fetchSchoolRoster(code);
    if (!roster) return null;
    const hub = loadSchoolHub(code);
    if (roster.schoolProfile && typeof roster.schoolProfile === 'object') {
      hub.schoolProfile = { ...hub.schoolProfile, ...roster.schoolProfile };
    }
    if (Array.isArray(roster.accounts)) {
      hub.managedAccounts = roster.accounts.map(a => ({
        ...a,
        schoolCode: code,
        isSchoolLicense: true,
        isSchoolSubAccount: true,
        billingIncludedInSchool: true
      }));
    }
    if (Array.isArray(roster.customAdminItems)) {
      hub.customAdminItems = roster.customAdminItems;
    }
    if (roster.supervisionNotesByTeacher && typeof roster.supervisionNotesByTeacher === 'object') {
      hub.supervisionNotesByTeacher = { ...(hub.supervisionNotesByTeacher || {}), ...roster.supervisionNotesByTeacher };
    }
    saveSchoolHub(hub, code);
    if (typeof renderGuruCustomAdminSidebarGroup === 'function' && activeAccount && getAccountPortalRole(activeAccount) === 'guru') {
      renderGuruCustomAdminSidebarGroup(activeAccount);
    }
    return hub;
  } catch (err) {
    console.warn('Gagal memuat roster guru sekolah dari Cloud:', err);
    return null;
  }
}

/* Migrasi otomatis bila ada akun guru lama yang terlanjur tersimpan di siadmin_accounts
   agar dipindahkan ke roster internal sekolah (siadmin_config) dan dibersihkan dari Panel Admin Owner */
async function migrateLegacySchoolSubAccounts(schoolCode) {
  const code = String(schoolCode || '').trim();
  if (!code || code === 'SEKOLAH-DEMO-2026') return false;
  if (!portalDb) loadPortalDb();
  const legacySubs = (portalDb.accounts || []).filter(a =>
    a && a.id !== 'acc_demo' && !a.isDemo &&
    getSchoolCodeForAccount(a) === code &&
    isSchoolSubAccountRecord(a, code)
  );
  if (legacySubs.length === 0) return false;

  const hub = loadSchoolHub(code);
  hub.managedAccounts = Array.isArray(hub.managedAccounts) ? hub.managedAccounts : [];
  legacySubs.forEach(acc => {
    const normalized = {
      ...acc,
      schoolCode: code,
      isSchoolLicense: true,
      isSchoolSubAccount: true,
      billingIncludedInSchool: true
    };
    const idx = hub.managedAccounts.findIndex(x => x.id === acc.id);
    if (idx === -1) hub.managedAccounts.unshift(normalized);
    else hub.managedAccounts[idx] = { ...hub.managedAccounts[idx], ...normalized };
  });
  saveSchoolHub(hub, code);

  // Simpan dulu ke roster internal Cloud, lalu hapus dari tabel pembayaran Owner (siadmin_accounts)
  await pushSchoolRosterToCloud(code, hub);

  const legacyIds = new Set(legacySubs.map(a => a.id));
  const legacyOrderCodes = new Set(legacySubs.map(a => a.orderCode));
  portalDb.accounts = (portalDb.accounts || []).filter(a => !legacyIds.has(a.id));
  portalDb.orders = (portalDb.orders || []).filter(o => !legacyOrderCodes.has(o.orderCode));
  savePortalDb(false);

  if (typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured() && window.SiAdminCloud?.deleteAccount) {
    for (const sub of legacySubs) {
      try {
        await window.SiAdminCloud.deleteAccount(sub.id);
      } catch (e) {}
    }
  }
  return true;
}

/* ============================================================================
   SINKRONISASI OTOMATIS DATA SISWA LENGKAP: PORTAL GURU -> PORTAL ADMIN SEKOLAH
   ============================================================================ */
let _schoolStudentSyncTimer = null;

function sanitizeStudentForSchoolSync(s) {
  if (!s || typeof s !== 'object') return null;
  return {
    id: s.id || '',
    nis: s.nis || '',
    nisn: s.nisn || '',
    name: s.name || '',
    className: s.className || '',
    gender: s.gender || '',
    birthInfo: s.birthInfo || '',
    parentName: s.parentName || '',
    parentWa: s.parentWa || '',
    address: s.address || '',
    specialNote: s.specialNote || '',
    photo: s.photo || ''
  };
}

function sanitizeScheduleSlotForSchoolSync(s) {
  if (!s || typeof s !== 'object') return null;
  return {
    id: s.id || generateId('sch'),
    day: s.day || 'Senin',
    period: s.period || '',
    startTime: s.startTime || '07:30',
    endTime: s.endTime || '08:50',
    className: s.className || '',
    subject: s.subject || '',
    room: s.room || '',
    note: s.note || '',
    alarmEnabled: s.alarmEnabled !== false
  };
}

function buildTeacherStudentReportSnapshotsFromState(st) {
  const reportsByStudentId = {};
  if (!st || !Array.isArray(st.students)) return reportsByStudentId;
  const subjects = Array.isArray(st.subjects) && st.subjects.length > 0
    ? st.subjects
    : [st.profile?.mainSubject || 'Umum'];
  const prevState = typeof appState !== 'undefined' ? appState : null;

  st.students.forEach(student => {
    if (!student || !student.id) return;
    let att = { H: 0, S: 0, I: 0, A: 0, T: 0, percent: 100 };
    if (typeof getStudentAttendanceStats === 'function' && st === prevState) {
      att = getStudentAttendanceStats(student.id);
    } else if (st.attendance && typeof st.attendance === 'object') {
      const counts = { H: 0, S: 0, I: 0, A: 0, T: 0 };
      Object.values(st.attendance).forEach(dayMap => {
        const rec = dayMap?.[student.id];
        if (rec && counts[rec.status] !== undefined) counts[rec.status]++;
      });
      const tot = counts.H + counts.S + counts.I + counts.A + counts.T;
      att = { ...counts, percent: tot ? Math.round(((counts.H + counts.T) / tot) * 100) : 100 };
    }

    const gradeRows = subjects.map(subj => {
      const rec = st.grades?.[`${subj}__${student.id}`] || {};
      let sum = { kkm: Number(st.profile?.kkm) || 75, avgDaily: null, uts: null, uas: null, praktik: null, finalScore: null, predicate: '-', status: '-' };
      if (typeof calculateGradeSummary === 'function' && st === prevState) {
        sum = calculateGradeSummary(rec, subj, student.className);
      } else {
        const nh = [rec.nh1, rec.nh2, rec.nh3, rec.nh4].map(Number).filter(n => !Number.isNaN(n) && n > 0);
        const avgDaily = nh.length ? Number((nh.reduce((a, b) => a + b, 0) / nh.length).toFixed(1)) : null;
        const uts = rec.uts !== '' && rec.uts !== undefined && rec.uts !== null ? Number(rec.uts) : null;
        const uas = rec.uas !== '' && rec.uas !== undefined && rec.uas !== null ? Number(rec.uas) : null;
        const praktik = rec.praktik !== '' && rec.praktik !== undefined && rec.praktik !== null ? Number(rec.praktik) : null;
        const parts = [avgDaily, uts, uas, praktik].filter(v => v !== null && !Number.isNaN(v));
        const finalScore = parts.length ? Number((parts.reduce((a, b) => a + b, 0) / parts.length).toFixed(1)) : null;
        const kkm = Number(st.profile?.kkm) || 75;
        const predicate = finalScore === null ? '-' : (finalScore >= 90 ? 'A' : finalScore >= 80 ? 'B' : finalScore >= kkm ? 'C' : 'D');
        const status = finalScore === null ? '-' : (finalScore >= kkm ? 'Tuntas' : 'Perlu Bimbingan');
        sum = { kkm, avgDaily, uts, uas, praktik, finalScore, predicate, status };
      }
      const compRes = typeof buildCompetencyDescription === 'function'
        ? buildCompetencyDescription(subj, student.className, sum.finalScore, sum.kkm, rec.competencyNote || '', st.competencyTargets || {})
        : { lines: [], fullText: '' };
      return {
        subject: subj,
        kkm: sum.kkm,
        avgDaily: sum.avgDaily ?? null,
        uts: sum.uts ?? null,
        uas: sum.uas ?? null,
        praktik: sum.praktik ?? null,
        finalScore: sum.finalScore ?? null,
        predicate: sum.predicate || '-',
        status: sum.status || '-',
        competencyLines: compRes.lines || [],
        competencyText: compRes.fullText || ''
      };
    });

    const ekskuls = (Array.isArray(st.extracurriculars) ? st.extracurriculars : [])
      .filter(e => e.studentId === student.id)
      .map(e => ({ name: e.name || '', predicate: e.predicate || '-', description: e.description || '' }));

    const notes = (Array.isArray(st.studentNotes) ? st.studentNotes : [])
      .filter(n => n.studentId === student.id)
      .map(n => ({ category: n.category || 'Catatan', date: n.date || '', title: n.title || '', content: n.content || '' }));

    const rNote = st.reportNotes?.[student.id] || {};
    reportsByStudentId[student.id] = {
      attendance: att,
      grades: gradeRows,
      extracurriculars: ekskuls,
      notes,
      homeroomNote: rNote.homeroomNote || '',
      recommendation: rNote.recommendation || ''
    };
  });
  return reportsByStudentId;
}

function sanitizeTeachingMaterialForSchoolSync(m) {
  if (!m || typeof m !== 'object') return null;
  return {
    id: m.id || '',
    title: m.title || '',
    category: m.category || 'Perangkat Ajar',
    subject: m.subject || '',
    className: m.className || '',
    semester: m.semester || '',
    academicYear: m.academicYear || '',
    status: m.status || 'Final',
    summary: m.summary || '',
    linkUrl: m.linkUrl || '',
    fileName: m.fileName || '',
    fileSize: m.fileSize || 0,
    fileType: m.fileType || '',
    isAiGenerated: Boolean(m.isAiGenerated),
    aiLayout: m.aiLayout || '',
    createdAt: m.createdAt || '',
    updatedAt: m.updatedAt || ''
  };
}

function sanitizeJournalForSchoolSync(j) {
  if (!j || typeof j !== 'object') return null;
  return {
    id: j.id || '',
    date: j.date || '',
    className: j.className || '',
    subject: j.subject || '',
    topic: j.topic || '',
    activity: j.activity || '',
    notes: j.notes || ''
  };
}

function syncCurrentTeacherStudentsToSchoolHub(pushCloudNow = false) {
  if (!activeAccount || !appState) return false;
  if (!isSchoolLicenseAccount(activeAccount)) return false;
  if (getAccountPortalRole(activeAccount) !== 'guru') return false;

  const schoolCode = getSchoolCodeForAccount(activeAccount);
  const teacherId = activeAccount.id;
  if (!schoolCode || !teacherId) return false;

  const nowIso = new Date().toISOString();
  const studentsList = (Array.isArray(appState.students) ? appState.students : [])
    .map(sanitizeStudentForSchoolSync)
    .filter(Boolean);
  const scheduleList = (Array.isArray(appState.schedule) ? appState.schedule : [])
    .map(sanitizeScheduleSlotForSchoolSync)
    .filter(Boolean);
  const materialsList = (Array.isArray(appState.teachingMaterials) ? appState.teachingMaterials : [])
    .map(sanitizeTeachingMaterialForSchoolSync)
    .filter(Boolean);
  const journalsList = (Array.isArray(appState.journals) ? appState.journals : [])
    .map(sanitizeJournalForSchoolSync)
    .filter(Boolean);
  const customSubList = (Array.isArray(appState.customAdminSubmissions) ? appState.customAdminSubmissions : [])
    .filter(x => x && typeof x === 'object')
    .map(x => ({
      id: x.id || '',
      adminItemId: x.adminItemId || '',
      title: x.title || '',
      date: x.date || '',
      className: x.className || '',
      subject: x.subject || '',
      notes: x.notes || '',
      linkUrl: x.linkUrl || '',
      fileName: x.fileName || '',
      fileSize: Number(x.fileSize) || 0,
      fileType: x.fileType || '',
      createdAt: x.createdAt || '',
      updatedAt: x.updatedAt || ''
    }));
  const reportsByStudentId = buildTeacherStudentReportSnapshotsFromState(appState);

  const p = appState.profile || {};
  const teacherProfile = {
    teacherName: p.teacherName || activeAccount.teacherName || 'Guru',
    teacherNip: p.teacherNip || '',
    mainSubject: p.mainSubject || activeAccount.mainSubject || 'Umum',
    schoolName: p.schoolName || activeAccount.schoolName || '',
    schoolNpsn: p.schoolNpsn || '',
    schoolAddress: p.schoolAddress || '',
    schoolCity: p.schoolCity || '',
    principalName: p.principalName || '',
    principalNip: p.principalNip || '',
    academicYear: p.academicYear || '2026/2027',
    semester: p.semester || 'Ganjil'
  };

  const studentSnapshot = {
    schoolCode,
    teacherId,
    teacherName: teacherProfile.teacherName,
    teacherSubject: teacherProfile.mainSubject,
    teacherProfile,
    students: studentsList,
    reportsByStudentId,
    competencyTargets: appState.competencyTargets || {},
    teachingMaterials: materialsList,
    journals: journalsList,
    customAdminSubmissions: customSubList,
    updatedAt: nowIso
  };

  const scheduleSnapshot = {
    schoolCode,
    teacherId,
    teacherName: teacherProfile.teacherName,
    teacherSubject: teacherProfile.mainSubject,
    schedule: scheduleList,
    updatedBy: 'guru',
    updatedAt: nowIso
  };

  appState._lastScheduleSyncAt = nowIso;
  appState._lastSchoolSyncAt = nowIso;

  const hub = loadSchoolHub(schoolCode);
  hub.teacherStudentsByTeacherId = hub.teacherStudentsByTeacherId || {};
  hub.teacherStudentsByTeacherId[teacherId] = studentSnapshot;
  hub.teacherSchedulesByTeacherId = hub.teacherSchedulesByTeacherId || {};
  hub.teacherSchedulesByTeacherId[teacherId] = scheduleSnapshot;

  // Untuk Mode Demo, perbarui juga sampleTeachers di memori (tidak menulis ke localStorage)
  if (typeof isDemoMode === 'function' && isDemoMode(activeAccount)) {
    const sample = (hub.sampleTeachers || []).find(t => t.id === teacherId);
    if (sample) {
      sample.students = studentsList;
      sample.schedule = scheduleList;
      sample.teachingMaterials = materialsList;
      sample.journals = journalsList;
      sample.customAdminSubmissions = customSubList;
      sample.classes = Array.from(new Set([...studentsList.map(s => s.className), ...scheduleList.map(s => s.className)].filter(Boolean))).sort();
    }
    saveSchoolHub(hub, schoolCode);
    return true;
  }

  saveSchoolHub(hub, schoolCode);

  const pushToCloud = () => {
    if (schoolCode === 'SEKOLAH-DEMO-2026') return Promise.resolve(false);
    if (!(typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured())) return Promise.resolve(false);
    const jobs = [];
    if (window.SiAdminCloud?.saveSchoolTeacherStudents) {
      jobs.push(window.SiAdminCloud.saveSchoolTeacherStudents(schoolCode, teacherId, studentSnapshot).catch(err => {
        console.warn('Gagal sinkron data siswa & administrasi guru ke Cloud sekolah:', err);
      }));
    }
    if (window.SiAdminCloud?.saveSchoolTeacherSchedule) {
      jobs.push(window.SiAdminCloud.saveSchoolTeacherSchedule(schoolCode, teacherId, scheduleSnapshot).catch(err => {
        console.warn('Gagal sinkron jadwal guru ke Cloud sekolah:', err);
      }));
    }
    return Promise.all(jobs).then(() => true);
  };

  if (pushCloudNow) {
    if (_schoolStudentSyncTimer) clearTimeout(_schoolStudentSyncTimer);
    return pushToCloud();
  } else {
    if (_schoolStudentSyncTimer) clearTimeout(_schoolStudentSyncTimer);
    _schoolStudentSyncTimer = setTimeout(() => { pushToCloud(); }, 450);
  }
  return true;
}

function scheduleSyncSchoolTeacherStudents() {
  return syncCurrentTeacherStudentsToSchoolHub(false);
}

async function syncAllSchoolStudentsFromCloud(schoolCode = getSchoolCodeForAccount()) {
  const code = String(schoolCode || '').trim();
  if (!code || code === 'SEKOLAH-DEMO-2026') return null;
  if (!(typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured())) return null;
  if (!window.SiAdminCloud || typeof window.SiAdminCloud.fetchAllSchoolStudents !== 'function') return null;
  try {
    const snapshots = await window.SiAdminCloud.fetchAllSchoolStudents(code);
    const hub = loadSchoolHub(code);
    hub.teacherStudentsByTeacherId = hub.teacherStudentsByTeacherId || {};
    (snapshots || []).forEach(snap => {
      if (!snap || !snap.teacherId) return;
      // Selalu terima snapshot terbaru dari Cloud sebagai sumber kebenaran lintas perangkat
      hub.teacherStudentsByTeacherId[snap.teacherId] = snap;
    });
    saveSchoolHub(hub, code);
    return hub;
  } catch (err) {
    console.warn('Gagal memuat data siswa & laporan sekolah dari Cloud:', err);
    return null;
  }
}

async function syncAllSchoolSchedulesFromCloud(schoolCode = getSchoolCodeForAccount()) {
  const code = String(schoolCode || '').trim();
  if (!code || code === 'SEKOLAH-DEMO-2026') return null;
  if (!(typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured())) return null;
  if (!window.SiAdminCloud || typeof window.SiAdminCloud.fetchAllSchoolSchedules !== 'function') return null;
  try {
    const snapshots = await window.SiAdminCloud.fetchAllSchoolSchedules(code);
    const hub = loadSchoolHub(code);
    hub.teacherSchedulesByTeacherId = hub.teacherSchedulesByTeacherId || {};
    (snapshots || []).forEach(snap => {
      if (!snap || !snap.teacherId) return;
      hub.teacherSchedulesByTeacherId[snap.teacherId] = snap;
    });
    saveSchoolHub(hub, code);
    return hub;
  } catch (err) {
    console.warn('Gagal memuat jadwal guru sekolah dari Cloud:', err);
    return null;
  }
}

/* ============================================================================
   HELPER WALI KELAS & SINKRONISASI DATA WALI KELAS <-> PORTAL ADMIN SEKOLAH
   ============================================================================ */
function normalizeSchoolClassKey(cls) {
  const raw = String(cls || '').trim().toUpperCase();
  if (!raw) return '';
  const lvl = typeof extractGradeLevelFromClass === 'function' ? extractGradeLevelFromClass(raw) : '';
  if (lvl) {
    const rest = raw
      .replace(/^(XII|XI|IX|VIII|VII|VI|IV|III|II|X|V|I|1[0-2]|[1-9])/, '')
      .replace(/[\s\-_.]+/g, '')
      .toLowerCase();
    return `${lvl}__${rest}`;
  }
  return raw.replace(/[\s\-_.]+/g, '').toLowerCase();
}

function isSameSchoolClass(c1, c2) {
  const k1 = normalizeSchoolClassKey(c1);
  const k2 = normalizeSchoolClassKey(c2);
  return Boolean(k1 && k2 && k1 === k2);
}

function isActiveUserSchoolHomeroomTeacher(account = activeAccount) {
  if (!account || !isSchoolLicenseAccount(account)) return false;
  if (getAccountPortalRole(account) !== 'guru') return false;
  return Boolean(account.isHomeroomTeacher && String(account.homeroomClass || '').trim());
}

function findRegisteredWaliKelasForClass(className, account = activeAccount) {
  if (!className) return null;
  const accounts = getSchoolManagedAccounts(account);
  return accounts.find(a =>
    a &&
    a.status !== 'Nonaktif' &&
    getAccountPortalRole(a) === 'guru' &&
    a.isHomeroomTeacher &&
    isSameSchoolClass(a.homeroomClass, className)
  ) || null;
}

async function pushSchoolHomeroomDataToCloud(schoolCode = getSchoolCodeForAccount(), hub = null) {
  const code = String(schoolCode || '').trim();
  if (!code || code === 'SEKOLAH-DEMO-2026') return false;
  if (!(typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured())) return false;
  if (!window.SiAdminCloud || typeof window.SiAdminCloud.saveSchoolHomeroomData !== 'function') return false;
  const h = hub || loadSchoolHub(code);
  try {
    await window.SiAdminCloud.saveSchoolHomeroomData(code, h.homeroomData || { gradeOverrides: {}, reportMeta: {} });
    return true;
  } catch (err) {
    console.warn('Gagal sinkron data Wali Kelas ke Cloud:', err);
    return false;
  }
}

async function syncSchoolHomeroomDataFromCloud(schoolCode = getSchoolCodeForAccount()) {
  const code = String(schoolCode || '').trim();
  if (!code || code === 'SEKOLAH-DEMO-2026') return null;
  if (!(typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured())) return null;
  if (!window.SiAdminCloud || typeof window.SiAdminCloud.fetchSchoolHomeroomData !== 'function') return null;
  try {
    const remote = await window.SiAdminCloud.fetchSchoolHomeroomData(code);
    if (!remote) return null;
    const hub = loadSchoolHub(code);
    hub.homeroomData = {
      gradeOverrides: remote.gradeOverrides || {},
      reportMeta: remote.reportMeta || {},
      updatedAt: remote.updatedAt || ''
    };
    saveSchoolHub(hub, code);
    return hub;
  } catch (err) {
    console.warn('Gagal memuat data Wali Kelas dari Cloud:', err);
    return null;
  }
}

/* Saat Guru Sekolah masuk / membuka Jadwal: tarik perubahan siswa, roster wali kelas, & jadwal dari Admin Sekolah dulu
   agar data terbaru dari Admin tidak tertimpa, baru dorong data lokal jika perlu */
async function syncSchoolTeacherStudentsOnLogin(account = activeAccount) {
  if (!account || !appState || !isSchoolLicenseAccount(account)) return;
  if (getAccountPortalRole(account) !== 'guru') return;
  if (typeof isDemoMode === 'function' && isDemoMode(account)) {
    syncCurrentTeacherStudentsToSchoolHub(false);
    return;
  }
  const code = getSchoolCodeForAccount(account);
  const tid = account.id;
  await Promise.all([
    syncSchoolRosterFromCloud(code),
    syncAllSchoolStudentsFromCloud(code),
    syncAllSchoolSchedulesFromCloud(code),
    syncSchoolHomeroomDataFromCloud(code)
  ]);
  const hub = loadSchoolHub(code);
  let stateUpdated = false;

  // Segarkan status Guru Mapel / Wali Kelas dari roster terbaru Admin Sekolah
  const freshRosterAcc = (hub.managedAccounts || []).find(a => a.id === tid);
  if (freshRosterAcc && activeAccount && activeAccount.id === tid) {
    const roleChanged = (
      Boolean(activeAccount.isHomeroomTeacher) !== Boolean(freshRosterAcc.isHomeroomTeacher) ||
      String(activeAccount.homeroomClass || '') !== String(freshRosterAcc.homeroomClass || '') ||
      String(activeAccount.teacherNip || '') !== String(freshRosterAcc.teacherNip || '')
    );
    activeAccount.isSubjectTeacher = freshRosterAcc.isSubjectTeacher !== false;
    activeAccount.isHomeroomTeacher = Boolean(freshRosterAcc.isHomeroomTeacher);
    activeAccount.homeroomClass = freshRosterAcc.homeroomClass || '';
    activeAccount.teacherNip = freshRosterAcc.teacherNip || activeAccount.teacherNip || '';
    if (typeof setActiveSessionAccount === 'function') setActiveSessionAccount(activeAccount);
    if (roleChanged && typeof applyRoleBasedShellUI === 'function') {
      applyRoleBasedShellUI(activeAccount);
    }
  }

  // 1. Cek data siswa & administrasi dari Cloud (jika perangkat baru masih kosong agar tidak menimpa Cloud)
  const remoteStuSnap = hub?.teacherStudentsByTeacherId?.[tid];
  const remoteStudents = Array.isArray(remoteStuSnap?.students) ? remoteStuSnap.students : [];
  const localStudents = Array.isArray(appState.students) ? appState.students : [];
  if (remoteStudents.length > 0 && localStudents.length === 0) {
    appState.students = remoteStudents.map(s => ({ ...s }));
    stateUpdated = true;
  }
  const remoteMaterials = Array.isArray(remoteStuSnap?.teachingMaterials) ? remoteStuSnap.teachingMaterials : [];
  if (remoteMaterials.length > 0 && (!Array.isArray(appState.teachingMaterials) || appState.teachingMaterials.length === 0)) {
    appState.teachingMaterials = remoteMaterials.map(m => ({ ...m }));
    stateUpdated = true;
  }
  const remoteJournals = Array.isArray(remoteStuSnap?.journals) ? remoteStuSnap.journals : [];
  if (remoteJournals.length > 0 && (!Array.isArray(appState.journals) || appState.journals.length === 0)) {
    appState.journals = remoteJournals.map(j => ({ ...j }));
    stateUpdated = true;
  }
  const remoteCustomSubs = Array.isArray(remoteStuSnap?.customAdminSubmissions) ? remoteStuSnap.customAdminSubmissions : [];
  if (remoteCustomSubs.length > 0 && (!Array.isArray(appState.customAdminSubmissions) || appState.customAdminSubmissions.length === 0)) {
    appState.customAdminSubmissions = remoteCustomSubs.map(c => ({ ...c }));
    stateUpdated = true;
  }

  // 2. Cek jadwal mengajar yang diubah/ditambahkan Admin Sekolah (sinkron 2 arah!)
  const remoteSchSnap = hub?.teacherSchedulesByTeacherId?.[tid];
  const remoteSchedule = Array.isArray(remoteSchSnap?.schedule) ? remoteSchSnap.schedule : null;
  const localSchedule = Array.isArray(appState.schedule) ? appState.schedule : [];
  const lastSyncAt = appState._lastScheduleSyncAt || '';
  const isNewerFromAdmin = Boolean(
    remoteSchSnap &&
    remoteSchedule &&
    remoteSchSnap.updatedBy === 'admin_sekolah' &&
    (!lastSyncAt || (remoteSchSnap.updatedAt && remoteSchSnap.updatedAt > lastSyncAt))
  );
  const isFreshDeviceWithRemoteSchedule = Boolean(remoteSchedule && remoteSchedule.length > 0 && localSchedule.length === 0);

  if (isNewerFromAdmin || isFreshDeviceWithRemoteSchedule) {
    appState.schedule = remoteSchedule.map(s => ({ ...s }));
    appState._lastScheduleSyncAt = remoteSchSnap.updatedAt || new Date().toISOString();
    stateUpdated = true;
    if (isNewerFromAdmin) {
      showToast('Jadwal mengajar Anda telah diperbarui otomatis dari Portal Admin Sekolah.', 'info');
    }
  }

  if (stateUpdated) {
    saveState(false);
    if (typeof renderCurrentView === 'function' && (currentView === 'students' || currentView === 'schedule' || currentView === 'dashboard')) {
      renderCurrentView();
    }
    return;
  }

  const localMaterials = Array.isArray(appState.teachingMaterials) ? appState.teachingMaterials : [];
  const localJournals = Array.isArray(appState.journals) ? appState.journals : [];
  const localCustomSubs = Array.isArray(appState.customAdminSubmissions) ? appState.customAdminSubmissions : [];
  if (localStudents.length > 0 || localSchedule.length > 0 || localMaterials.length > 0 || localJournals.length > 0 || localCustomSubs.length > 0) {
    syncCurrentTeacherStudentsToSchoolHub(true);
  }
  if (typeof renderGuruCustomAdminSidebarGroup === 'function') {
    renderGuruCustomAdminSidebarGroup(activeAccount);
  }
  if (localMaterials.length > 0 && typeof syncExistingSchoolMaterialFilesToCloud === 'function') {
    syncExistingSchoolMaterialFilesToCloud().catch(() => {});
  }
}

/* Agregasi data siswa lengkap dari seluruh Portal Guru dalam satu sekolah */
function getSchoolAggregatedStudents(account = activeAccount) {
  const hub = loadSchoolHub(account);
  const code = getSchoolCodeForAccount(account);
  const isDemo = typeof isDemoMode === 'function' && isDemoMode(account);
  const rows = [];

  if (isDemo) {
    const seenTeachers = new Set();
    const syncedMap = hub.teacherStudentsByTeacherId || {};
    (hub.sampleTeachers || []).forEach(t => {
      seenTeachers.add(t.id);
      const snap = syncedMap[t.id];
      const list = snap && Array.isArray(snap.students) ? snap.students : (Array.isArray(t.students) ? t.students : []);
      list.forEach(s => {
        rows.push({
          ...s,
          _teacherId: t.id,
          _teacherName: snap?.teacherName || t.teacherName || 'Guru',
          _teacherSubject: snap?.teacherSubject || t.mainSubject || 'Umum',
          _updatedAt: snap?.updatedAt || ''
        });
      });
    });
    Object.values(syncedMap).forEach(snap => {
      if (!snap || seenTeachers.has(snap.teacherId)) return;
      (snap.students || []).forEach(s => {
        rows.push({
          ...s,
          _teacherId: snap.teacherId,
          _teacherName: snap.teacherName || 'Guru',
          _teacherSubject: snap.teacherSubject || 'Umum',
          _updatedAt: snap.updatedAt || ''
        });
      });
    });
    return rows;
  }

  const managedTeachers = getSchoolManagedAccounts(account).filter(a => a && a.id !== 'acc_demo' && getAccountPortalRole(a) === 'guru');
  const teacherById = new Map(managedTeachers.map(t => [t.id, t]));
  const syncedMap = hub.teacherStudentsByTeacherId || {};
  const allTeacherIds = new Set([...teacherById.keys(), ...Object.keys(syncedMap)]);

  allTeacherIds.forEach(tid => {
    const acc = teacherById.get(tid);
    const snap = syncedMap[tid];
    let localStudents = null;
    if (acc && typeof getStorageKeyForAccount === 'function') {
      try {
        const raw = localStorage.getItem(getStorageKeyForAccount(acc));
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed?.students)) localStudents = parsed.students;
        }
      } catch (e) {}
    }
    const cloudStudents = Array.isArray(snap?.students) ? snap.students : null;
    const chosenList = (cloudStudents && (!localStudents || cloudStudents.length >= localStudents.length || snap?.updatedAt))
      ? cloudStudents
      : (localStudents || []);

    const tName = acc?.teacherName || snap?.teacherName || 'Guru Sekolah';
    const tSubj = acc?.mainSubject || snap?.teacherSubject || 'Umum';
    chosenList.forEach(s => {
      rows.push({
        ...s,
        _teacherId: tid,
        _teacherName: tName,
        _teacherSubject: tSubj,
        _updatedAt: snap?.updatedAt || ''
      });
    });
  });

  return rows.sort((a, b) => String(a?.name || '').trim().localeCompare(String(b?.name || '').trim(), 'id', { sensitivity: 'base', numeric: true }));
}

/* Agregasi data administrasi seluruh guru di sekolah (untuk dilihat oleh Kepala Sekolah & Admin Sekolah) */
function getSchoolTeachersDirectory(account = activeAccount) {
  const hub = loadSchoolHub(account);
  const today = getTodayISO();

  if (typeof isDemoMode === 'function' && isDemoMode(account)) {
    return (hub.sampleTeachers || []).map(t => ({
      ...t,
      supervisionNotes: hub.supervisionNotesByTeacher?.[t.id] || t.supervisionNotes || []
    }));
  }

  const schoolTeachers = getSchoolManagedAccounts(account).filter(a =>
    a && a.id !== 'acc_demo' && getAccountPortalRole(a) === 'guru'
  );

  return schoolTeachers.map(acc => {
    let st = null;
    try {
      const raw = localStorage.getItem(getStorageKeyForAccount(acc));
      if (raw) st = JSON.parse(raw);
    } catch (e) {}

    const syncedSnap = hub.teacherStudentsByTeacherId?.[acc.id];
    const localUpdatedAt = st?._lastSchoolSyncAt || '';
    const cloudUpdatedAt = syncedSnap?.updatedAt || '';
    const preferLocal = Boolean(st && localUpdatedAt && (!cloudUpdatedAt || localUpdatedAt > cloudUpdatedAt));

    const localStudents = Array.isArray(st?.students) ? st.students : [];
    const cloudStudents = Array.isArray(syncedSnap?.students) ? syncedSnap.students : null;
    const students = preferLocal ? localStudents : (cloudStudents !== null ? cloudStudents : localStudents);

    const syncedSch = hub.teacherSchedulesByTeacherId?.[acc.id];
    const localSchedule = Array.isArray(st?.schedule) ? st.schedule : [];
    const cloudSchedule = Array.isArray(syncedSch?.schedule) ? syncedSch.schedule : null;
    const schedule = (st?._lastScheduleSyncAt && syncedSch?.updatedAt && st._lastScheduleSyncAt > syncedSch.updatedAt)
      ? localSchedule
      : (cloudSchedule !== null ? cloudSchedule : localSchedule);

    const localJournals = Array.isArray(st?.journals) ? st.journals : [];
    const cloudJournals = Array.isArray(syncedSnap?.journals) ? syncedSnap.journals : null;
    const journals = preferLocal ? localJournals : (cloudJournals !== null ? cloudJournals : localJournals);

    const localMaterials = Array.isArray(st?.teachingMaterials) ? st.teachingMaterials : [];
    const cloudMaterials = Array.isArray(syncedSnap?.teachingMaterials) ? syncedSnap.teachingMaterials : null;
    const materials = preferLocal ? localMaterials : (cloudMaterials !== null ? cloudMaterials : localMaterials);

    const localCustomSubs = Array.isArray(st?.customAdminSubmissions) ? st.customAdminSubmissions : [];
    const cloudCustomSubs = Array.isArray(syncedSnap?.customAdminSubmissions) ? syncedSnap.customAdminSubmissions : null;
    const customAdminSubmissions = preferLocal ? localCustomSubs : (cloudCustomSubs !== null ? cloudCustomSubs : localCustomSubs);
    const attTodayMap = st?.attendance?.[today] || {};
    const attVals = Object.values(attTodayMap);
    const hadir = attVals.filter(r => r.status === 'H' || r.status === 'T').length;
    const sakit = attVals.filter(r => r.status === 'S').length;
    const izin = attVals.filter(r => r.status === 'I').length;
    const alfa = attVals.filter(r => r.status === 'A').length;

    const classes = Array.from(new Set([
      ...students.map(s => s.className).filter(Boolean),
      ...schedule.map(s => s.className).filter(Boolean),
      ...materials.map(m => m.className).filter(Boolean),
      ...journals.map(j => j.className).filter(Boolean)
    ])).sort();

    // Hitung ringkasan nilai per mapel guru tsb (lokal + sinkron Cloud reportsByStudentId)
    const gradeSummary = [];
    const kkm = Number(st?.profile?.kkm) || Number(hub.schoolProfile?.defaultKkm) || 75;
    if (st && st.grades && Object.keys(st.grades).length > 0) {
      const subjects = Array.isArray(st?.subjects) ? st.subjects : [acc.mainSubject || 'Umum'];
      subjects.forEach(subj => {
        let count = 0, sum = 0, tuntas = 0, remedial = 0;
        students.forEach(stu => {
          const rec = st?.grades?.[`${subj}__${stu.id}`];
          if (!rec) return;
          const nums = [rec.nh1, rec.nh2, rec.nh3, rec.nh4, rec.uts, rec.uas].map(Number).filter(n => !Number.isNaN(n) && n > 0);
          if (nums.length === 0) return;
          const avgScore = nums.reduce((a, b) => a + b, 0) / nums.length;
          count++;
          sum += avgScore;
          if (avgScore >= kkm) tuntas++;
          else remedial++;
        });
        if (count > 0) {
          gradeSummary.push({ subject: subj, avg: Number((sum / count).toFixed(1)), tuntas, remedial, total: count });
        }
      });
    } else if (syncedSnap?.reportsByStudentId) {
      const bySubj = new Map();
      Object.values(syncedSnap.reportsByStudentId).forEach(rep => {
        (rep?.grades || []).forEach(g => {
          if (!g || !g.subject || g.finalScore === null || g.finalScore === undefined || g.finalScore === '') return;
          const scoreVal = Number(g.finalScore);
          if (Number.isNaN(scoreVal)) return;
          if (!bySubj.has(g.subject)) bySubj.set(g.subject, { sum: 0, count: 0, tuntas: 0, remedial: 0 });
          const cur = bySubj.get(g.subject);
          cur.sum += scoreVal;
          cur.count++;
          if (scoreVal >= (Number(g.kkm) || kkm)) cur.tuntas++;
          else cur.remedial++;
        });
      });
      bySubj.forEach((v, subj) => {
        if (v.count > 0) {
          gradeSummary.push({ subject: subj, avg: Number((v.sum / v.count).toFixed(1)), tuntas: v.tuntas, remedial: v.remedial, total: v.count });
        }
      });
    }

    return {
      id: acc.id,
      orderCode: acc.orderCode,
      teacherName: st?.profile?.teacherName || acc.teacherName || 'Guru',
      teacherNip: st?.profile?.teacherNip || '-',
      teacherRole: st?.profile?.teacherRole || `Guru ${acc.mainSubject || ''}`,
      mainSubject: st?.profile?.mainSubject || acc.mainSubject || '-',
      email: acc.email,
      phone: acc.phone,
      status: acc.status,
      classes,
      students,
      attendanceToday: { hadir, sakit, izin, alfa, total: students.length },
      attendancePercent: students.length > 0 && attVals.length > 0 ? Math.round((hadir / attVals.length) * 100) : (students.length > 0 ? 100 : 0),
      teachingMaterials: materials,
      schedule,
      journals,
      customAdminSubmissions,
      gradeSummary,
      supervisionNotes: hub.supervisionNotesByTeacher?.[acc.id] || []
    };
  });
}

function getTeacherCompletenessScore(teacher) {
  let pts = 0;
  if ((teacher.students || []).length > 0) pts += 25;
  if ((teacher.teachingMaterials || []).length > 0) pts += 25;
  if ((teacher.schedule || []).length > 0) pts += 20;
  if ((teacher.journals || []).length > 0) pts += 15;
  if ((teacher.gradeSummary || []).length > 0) pts += 15;
  return pts;
}

/* ============================================================================
   1. PORTAL KEPALA SEKOLAH
   ============================================================================ */
function renderKepsekDashboardView() {
  const hub = loadSchoolHub();
  const sp = hub.schoolProfile;
  const teachers = getSchoolTeachersDirectory();
  const totalStudents = teachers.reduce((sum, t) => sum + (t.students?.length || 0), 0);
  const totalMaterials = teachers.reduce((sum, t) => sum + (t.teachingMaterials?.length || 0), 0);
  const totalJournals = teachers.reduce((sum, t) => sum + (t.journals?.length || 0), 0);
  const avgCompleteness = teachers.length > 0
    ? Math.round(teachers.reduce((sum, t) => sum + getTeacherCompletenessScore(t), 0) / teachers.length)
    : 0;

  return `
    <div class="stack">
      <!-- Banner Kepala Sekolah -->
      <div class="hero-banner school-hero-kepsek">
        <div class="hero-banner-identity">
          <div class="hero-teacher-avatar" style="background:rgba(255,255,255,0.18);">
            <span>${escapeHtml(getTeacherInitials(sp.principalName || activeAccount?.teacherName || 'KS'))}</span>
          </div>
          <div>
            <span class="badge" style="background:rgba(255,255,255,0.2);color:#fff;margin-bottom:6px;">PORTAL KEPALA SEKOLAH • PAKET SEKOLAH</span>
            <h2>${escapeHtml(sp.schoolName || 'Sekolah Anda')}</h2>
            <p>
              Kepala Sekolah: <strong>${escapeHtml(sp.principalName || activeAccount?.teacherName || '-')}</strong>
              ${sp.schoolNpsn ? ` • NPSN: ${escapeHtml(sp.schoolNpsn)}` : ''}
              • TA ${escapeHtml(sp.academicYear || '2026/2027')} (Sem. ${escapeHtml(sp.semester || 'Ganjil')})
            </p>
          </div>
        </div>
        <div class="hero-actions">
          <button class="btn btn-white" onclick="navigateTo('kepsek-supervision')">${icon('users')} Lihat Administrasi Guru</button>
          <button class="btn btn-light" onclick="printSchoolSupervisionReport()">${icon('printer')} Cetak Laporan Supervisi</button>
        </div>
      </div>

      <!-- KPI Sekolah -->
      <div class="grid-4">
        <div class="stat-card">
          <div>
            <div class="stat-label">Guru Terdaftar</div>
            <div class="stat-value">${teachers.length}</div>
            <div class="stat-desc">Dari kuota ${getSchoolQuotaLimit()} guru</div>
          </div>
          <div class="stat-icon teal">${ICONS.users}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Total Siswa Terdata</div>
            <div class="stat-value">${totalStudents}</div>
            <div class="stat-desc">Tercatat di seluruh kelas</div>
          </div>
          <div class="stat-icon indigo">${ICONS.school}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Perangkat Ajar &amp; Jurnal</div>
            <div class="stat-value">${totalMaterials + totalJournals}</div>
            <div class="stat-desc">${totalMaterials} modul/RPP • ${totalJournals} jurnal</div>
          </div>
          <div class="stat-icon amber">${ICONS.bookOpen}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Kelengkapan Admin Guru</div>
            <div class="stat-value" style="color:var(--success);">${avgCompleteness}%</div>
            <div class="stat-desc">Rata-rata kelengkapan sekolah</div>
          </div>
          <div class="stat-icon green">${ICONS.checkSquare}</div>
        </div>
      </div>

      <!-- Ringkasan Cepat Supervisi Guru -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Ringkasan Administrasi Guru Sekolah</h3>
            <p class="card-subtitle">Status Perangkat Ajar &amp; Jurnal tersinkron otomatis dari Portal Guru — klik "Lihat Isi Administrasi" untuk memeriksa detailnya</p>
          </div>
          <div class="row" style="gap:7px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="refreshKepsekTeachersFromCloud()">↻ Segarkan Data Guru</button>
            <button class="btn btn-outline btn-sm" onclick="navigateTo('kepsek-supervision')">Lihat Semua Guru →</button>
          </div>
        </div>
        <div class="card-body">
          ${renderKepsekTeacherTableHtml(teachers)}
        </div>
      </div>
    </div>
  `;
}

async function refreshKepsekTeachersFromCloud() {
  const code = getSchoolCodeForAccount();
  showToast('Menyegarkan Perangkat Ajar, Jurnal & Administrasi Guru dari Cloud...', 'info');
  await Promise.all([
    syncSchoolRosterFromCloud(code),
    syncAllSchoolStudentsFromCloud(code),
    syncAllSchoolSchedulesFromCloud(code)
  ]);
  renderCurrentView();
  showToast('Data administrasi guru berhasil disegarkan!', 'success');
}

function renderKepsekTeacherTableHtml(teachers) {
  if (!teachers || teachers.length === 0) {
    return `
      <div class="empty-state">
        <h4>Belum ada akun guru di sekolah ini</h4>
        <p>Admin Sekolah dapat menambahkan akun guru melalui Portal Admin Sekolah agar data administrasi mereka tampil di sini.</p>
      </div>
    `;
  }
  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Nama Guru &amp; Mapel</th>
            <th>Kelas</th>
            <th class="text-center">Siswa</th>
            <th class="text-center">Perangkat Ajar</th>
            <th class="text-center">Jurnal</th>
            <th class="text-center">Admin Lain</th>
            <th>Kelengkapan</th>
            <th class="text-right">Supervisi</th>
          </tr>
        </thead>
        <tbody>
          ${teachers.map(t => {
            const score = getTeacherCompletenessScore(t);
            const badgeCls = score >= 80 ? 'badge-success' : (score >= 50 ? 'badge-warning' : 'badge-danger');
            const matCount = (t.teachingMaterials || []).length;
            const jurCount = (t.journals || []).length;
            const customCount = (t.customAdminSubmissions || []).length;
            return `
              <tr>
                <td>
                  <div class="font-bold">${escapeHtml(t.teacherName)}</div>
                  <div class="text-muted" style="font-size:12px;">${escapeHtml(t.mainSubject)} • ${escapeHtml(t.teacherRole || '-')}</div>
                </td>
                <td>${(t.classes || []).map(c => `<span class="badge badge-teal" style="margin-right:4px;">${escapeHtml(c)}</span>`).join('') || '-'}</td>
                <td class="text-center font-bold">${(t.students || []).length}</td>
                <td class="text-center">
                  <div class="font-bold">${matCount}</div>
                  <span class="badge ${matCount > 0 ? 'badge-success' : 'badge-neutral'}" style="font-size:10px;">${matCount > 0 ? '✓ Sudah' : 'Belum'}</span>
                </td>
                <td class="text-center">
                  <div class="font-bold">${jurCount}</div>
                  <span class="badge ${jurCount > 0 ? 'badge-success' : 'badge-neutral'}" style="font-size:10px;">${jurCount > 0 ? '✓ Sudah' : 'Belum'}</span>
                </td>
                <td class="text-center">
                  <div class="font-bold">${customCount}</div>
                  <span class="badge ${customCount > 0 ? 'badge-success' : 'badge-neutral'}" style="font-size:10px;">${customCount > 0 ? '✓ Terisi' : 'Belum'}</span>
                </td>
                <td>
                  <div class="row" style="gap:8px;">
                    <span class="badge ${badgeCls}">${score}%</span>
                    <span class="text-muted" style="font-size:12px;">${score >= 80 ? 'Lengkap' : (score >= 50 ? 'Berjalan' : 'Perlu Lengkapi')}</span>
                  </div>
                </td>
                <td class="text-right">
                  <button type="button" class="btn btn-primary btn-xs" onclick="openKepsekInspectTeacher('${escapeHtml(t.id)}')">
                    ${icon('fileText')} Lihat Isi Administrasi
                  </button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function getSchoolConfiguredClassRooms(account = activeAccount) {
  if (!account || !isSchoolLicenseAccount(account)) return [];
  const hub = loadSchoolHub(account);
  const raw = Array.isArray(hub?.schoolProfile?.classRooms) ? hub.schoolProfile.classRooms : [];
  const cleaned = Array.from(new Set(raw.map(c => String(c || '').trim()).filter(Boolean)));
  return cleaned.sort((a, b) => a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' }));
}

async function saveSchoolRombelList(nextList) {
  const hub = loadSchoolHub();
  const cleaned = Array.from(new Set((nextList || []).map(c => String(c || '').trim()).filter(Boolean)))
    .sort((a, b) => a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' }));
  hub.schoolProfile.classRooms = cleaned;
  saveSchoolHub(hub);
  await pushSchoolRosterToCloud(getSchoolCodeForAccount(), hub);
  return cleaned;
}

async function generateSchoolRombelBatch(e) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const level = (document.getElementById('rmb-gen-level')?.value || '').trim();
  const count = Math.min(30, Math.max(1, Number(document.getElementById('rmb-gen-count')?.value) || 0));
  const style = document.getElementById('rmb-gen-style')?.value || 'alpha';
  const sep = document.getElementById('rmb-gen-sep')?.value ?? '-';
  if (!level || !count) {
    showToast('Masukkan tingkat kelas dan jumlah rombel (minimal 1).', 'error');
    return;
  }
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const current = getSchoolConfiguredClassRooms();
  const generated = [];
  for (let i = 0; i < count; i++) {
    const suffix = style === 'num'
      ? String(i + 1)
      : (i < letters.length ? letters[i] : `${letters[Math.floor(i / letters.length) - 1]}${letters[i % letters.length]}`);
    generated.push(`${level}${sep}${suffix}`);
  }
  await saveSchoolRombelList([...current, ...generated]);
  showToast(`${generated.length} rombel kelas (${generated[0]} s/d ${generated[generated.length - 1]}) berhasil ditambahkan!`, 'success');
  renderCurrentView();
}

async function addSchoolRombelManual(e) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const input = document.getElementById('rmb-manual-input');
  const raw = (input?.value || '').trim();
  if (!raw) {
    showToast('Ketik nama rombel kelas terlebih dahulu.', 'error');
    return;
  }
  const items = raw.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
  if (items.length === 0) return;
  const current = getSchoolConfiguredClassRooms();
  await saveSchoolRombelList([...current, ...items]);
  if (input) input.value = '';
  showToast(`${items.length} rombel kelas berhasil ditambahkan & sinkron ke Portal Guru!`, 'success');
  renderCurrentView();
}

function editSchoolRombel(oldName) {
  openModal({
    title: `Ubah Nama Rombel Kelas`,
    bodyHtml: `
      <form id="rmb-edit-form" class="stack" onsubmit="submitEditSchoolRombel(event, '${escapeHtml(oldName)}')">
        <div class="form-group">
          <label class="form-label" for="rmb-edit-val">Nama Rombel Kelas *</label>
          <input id="rmb-edit-val" class="input" required value="${escapeHtml(oldName)}" placeholder="Contoh: VII-A" />
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="rmb-edit-form" class="btn btn-primary">Simpan Perubahan</button>
    `
  });
}

async function submitEditSchoolRombel(e, oldName) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const nextName = (document.getElementById('rmb-edit-val')?.value || '').trim();
  if (!nextName) return;
  const current = getSchoolConfiguredClassRooms().map(c => c === oldName ? nextName : c);
  await saveSchoolRombelList(current);
  closeModal();
  showToast(`Rombel "${oldName}" diubah menjadi "${nextName}".`, 'success');
  renderCurrentView();
}

async function deleteSchoolRombel(name) {
  const current = getSchoolConfiguredClassRooms().filter(c => c !== name);
  await saveSchoolRombelList(current);
  showToast(`Rombel "${name}" dihapus dari daftar kelas sekolah.`, 'info');
  renderCurrentView();
}

function clearAllSchoolRombels() {
  confirmAction('Hapus Semua Rombel Kelas', 'Yakin ingin mengosongkan seluruh daftar rombel kelas sekolah?', async () => {
    await saveSchoolRombelList([]);
    showToast('Daftar rombel kelas dikosongkan.', 'info');
    renderCurrentView();
  }, 'Ya, Hapus Semua', true);
}

function renderSchoolRombelTab(hub) {
  const rombels = getSchoolConfiguredClassRooms();
  return `
    <div class="stack">
      <div class="alert alert-success">
        <div>
          <strong>Sinkron Otomatis ke Portal Guru:</strong> Seluruh rombel kelas yang Anda daftarkan di sini otomatis menjadi <strong>daftar pilihan Kelas</strong> di Portal Guru saat guru mengisi <strong>Jadwal Mengajar</strong> (dan di form jadwal Portal Admin).
        </div>
      </div>

      <div class="grid-2">
        <!-- Generator Otomatis Jumlah Kelas -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Buat Rombel Otomatis (Per Tingkat)</h3>
              <p class="card-subtitle">Isi tingkat &amp; jumlah kelas, sistem langsung membuatkan daftar rombelnya</p>
            </div>
          </div>
          <div class="card-body">
            <form class="form-grid" onsubmit="generateSchoolRombelBatch(event)">
              <div class="form-group">
                <label class="form-label" for="rmb-gen-level">Tingkat / Jenjang *</label>
                <input id="rmb-gen-level" class="input" required placeholder="Contoh: VII / X IPA / 1" value="VII" />
              </div>
              <div class="form-group">
                <label class="form-label" for="rmb-gen-count">Jumlah Kelas / Rombel *</label>
                <input id="rmb-gen-count" type="number" min="1" max="30" class="input" required value="4" />
              </div>
              <div class="form-group">
                <label class="form-label" for="rmb-gen-style">Format Penamaan</label>
                <select id="rmb-gen-style" class="select">
                  <option value="alpha" selected>Huruf (A, B, C, ...)</option>
                  <option value="num">Angka (1, 2, 3, ...)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="rmb-gen-sep">Pemisah</label>
                <select id="rmb-gen-sep" class="select">
                  <option value="-" selected>Tanda hubung (VII-A)</option>
                  <option value=" ">Spasi (VII A)</option>
                  <option value="">Tanpa spasi (7A)</option>
                </select>
              </div>
              <div class="form-group full">
                <button type="submit" class="btn btn-primary btn-sm">${icon('plus')} Buat Rombel Otomatis</button>
              </div>
            </form>
          </div>
        </div>

        <!-- Tambah Manual 1 atau Banyak Rombel -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Tambah Rombel Manual</h3>
              <p class="card-subtitle">Tambahkan nama kelas satu per satu atau banyak sekaligus (pisahkan dengan koma)</p>
            </div>
          </div>
          <div class="card-body">
            <form class="stack" style="gap:12px;" onsubmit="addSchoolRombelManual(event)">
              <div class="form-group">
                <label class="form-label" for="rmb-manual-input">Nama Rombel Kelas *</label>
                <textarea id="rmb-manual-input" class="textarea" rows="3" placeholder="Contoh: VII-A, VII-B, VIII-A, VIII-B, IX-A, IX-B"></textarea>
                <span class="form-hint">Pisahkan beberapa nama kelas dengan tanda koma (,) atau baris baru.</span>
              </div>
              <div>
                <button type="submit" class="btn btn-primary btn-sm">${icon('plus')} Tambahkan ke Daftar Rombel</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Daftar Rombel Terdaftar -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Daftar Rombel Kelas Sekolah (${rombels.length} Kelas)</h3>
            <p class="card-subtitle">Klik nama kelas untuk mengubah, atau klik ✕ untuk menghapus rombel</p>
          </div>
          ${rombels.length > 0 ? `<button type="button" class="btn btn-danger-soft btn-xs" onclick="clearAllSchoolRombels()">${icon('trash')} Hapus Semua</button>` : ''}
        </div>
        <div class="card-body">
          ${rombels.length === 0 ? `
            <div class="empty-state">
              <h4>Belum ada Rombel Kelas yang diatur</h4>
              <p>Gunakan form di atas untuk menambahkan jumlah &amp; daftar kelas sekolah Anda agar otomatis muncul di pilihan Kelas Portal Guru.</p>
            </div>
          ` : `
            <div style="display:flex;flex-wrap:wrap;gap:9px;">
              ${rombels.map(r => `
                <div class="subject-pill" style="padding-right:2px;">
                  <button type="button" class="subject-pill-select" onclick="editSchoolRombel('${escapeHtml(r)}')" title="Klik untuk ubah nama rombel">
                    ${escapeHtml(r)}
                  </button>
                  <button type="button" class="subject-pill-del" onclick="deleteSchoolRombel('${escapeHtml(r)}')" title="Hapus rombel ${escapeHtml(r)}">✕</button>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}

function renderKepsekSchoolProfileView() {
  const hub = loadSchoolHub();
  const sp = hub.schoolProfile;
  const activeTab = window.schoolPortalState.settingsTab || 'profile';
  const rombelCount = getSchoolConfiguredClassRooms().length;

  return `
    <div class="stack">
      <div class="tabs">
        <button type="button" class="tab-btn ${activeTab === 'profile' ? 'active' : ''}" onclick="window.schoolPortalState.settingsTab='profile'; renderCurrentView();">
          ${icon('school')} Profil &amp; Kop Surat Sekolah
        </button>
        <button type="button" class="tab-btn ${activeTab === 'rombel' ? 'active' : ''}" onclick="window.schoolPortalState.settingsTab='rombel'; renderCurrentView();">
          ${icon('users')} Rombel Kelas (${rombelCount})
        </button>
      </div>

      ${activeTab === 'rombel' ? renderSchoolRombelTab(hub) : `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Profil, Identitas &amp; Visi Misi Sekolah</h3>
            <p class="card-subtitle">Data resmi sekolah yang digunakan pada Kop Laporan Supervisi &amp; identitas instansi</p>
          </div>
          <span class="badge badge-teal">Paket Sekolah • Kuota ${getSchoolQuotaLimit()} Guru</span>
        </div>
        <div class="card-body">
          <form class="form-grid" onsubmit="saveKepsekSchoolProfile(event)">
            <div class="form-group">
              <label class="form-label" for="ksp-name">Nama Sekolah / Madrasah *</label>
              <input id="ksp-name" class="input" required value="${escapeHtml(sp.schoolName)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ksp-npsn">NPSN</label>
              <input id="ksp-npsn" class="input" value="${escapeHtml(sp.schoolNpsn)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ksp-principal">Nama Kepala Sekolah *</label>
              <input id="ksp-principal" class="input" required value="${escapeHtml(sp.principalName)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ksp-nip">NIP Kepala Sekolah</label>
              <input id="ksp-nip" class="input" value="${escapeHtml(sp.principalNip)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ksp-city">Kota / Kabupaten</label>
              <input id="ksp-city" class="input" value="${escapeHtml(sp.schoolCity)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ksp-phone">Telepon / Email Sekolah</label>
              <input id="ksp-phone" class="input" value="${escapeHtml(sp.schoolPhone || sp.schoolEmail || '')}" />
            </div>
            <div class="form-group full">
              <label class="form-label" for="ksp-address">Alamat Lengkap Sekolah</label>
              <input id="ksp-address" class="input" value="${escapeHtml(sp.schoolAddress)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ksp-year">Tahun Ajaran Aktif</label>
              <input id="ksp-year" class="input" value="${escapeHtml(sp.academicYear)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ksp-sem">Semester Aktif</label>
              <select id="ksp-sem" class="select">
                <option value="Ganjil" ${sp.semester === 'Ganjil' ? 'selected' : ''}>Ganjil</option>
                <option value="Genap" ${sp.semester === 'Genap' ? 'selected' : ''}>Genap</option>
              </select>
            </div>
            <div class="form-group full">
              <label class="form-label" for="ksp-vision">Visi Sekolah</label>
              <textarea id="ksp-vision" class="textarea" rows="2">${escapeHtml(sp.vision || '')}</textarea>
            </div>
            <div class="form-group full">
              <label class="form-label" for="ksp-mission">Misi Sekolah</label>
              <textarea id="ksp-mission" class="textarea" rows="3">${escapeHtml(sp.mission || '')}</textarea>
            </div>
            <div class="form-group full">
              <div class="row" style="justify-content:flex-end;">
                <button type="submit" class="btn btn-primary">${icon('checkSquare')} Simpan Profil Sekolah</button>
              </div>
            </div>
          </form>
        </div>
      </div>
      `}
    </div>
  `;
}

function saveKepsekSchoolProfile(e) {
  e.preventDefault();
  const hub = loadSchoolHub();
  hub.schoolProfile = {
    ...hub.schoolProfile,
    schoolName: document.getElementById('ksp-name')?.value.trim() || hub.schoolProfile.schoolName,
    schoolNpsn: document.getElementById('ksp-npsn')?.value.trim() || '',
    principalName: document.getElementById('ksp-principal')?.value.trim() || '',
    principalNip: document.getElementById('ksp-nip')?.value.trim() || '',
    schoolCity: document.getElementById('ksp-city')?.value.trim() || '',
    schoolPhone: document.getElementById('ksp-phone')?.value.trim() || '',
    schoolAddress: document.getElementById('ksp-address')?.value.trim() || '',
    academicYear: document.getElementById('ksp-year')?.value.trim() || '2026/2027',
    semester: document.getElementById('ksp-sem')?.value || 'Ganjil',
    vision: document.getElementById('ksp-vision')?.value.trim() || '',
    mission: document.getElementById('ksp-mission')?.value.trim() || ''
  };
  saveSchoolHub(hub);
  pushSchoolRosterToCloud(getSchoolCodeForAccount(), hub).catch(() => {});
  if (appState && appState.profile) {
    appState.profile.schoolName = hub.schoolProfile.schoolName;
    appState.profile.principalName = hub.schoolProfile.principalName;
    appState.profile.academicYear = hub.schoolProfile.academicYear;
    appState.profile.semester = hub.schoolProfile.semester;
    saveState(false);
  }
  showToast('Profil & identitas sekolah berhasil disimpan.', 'success');
  renderCurrentView();
}

function renderKepsekSupervisionView() {
  const st = window.schoolPortalState;
  const teachers = getSchoolTeachersDirectory();

  if (st.selectedTeacherId) {
    const teacher = teachers.find(t => t.id === st.selectedTeacherId);
    if (teacher) return renderKepsekTeacherDetailView(teacher);
    st.selectedTeacherId = null;
  }

  const q = (st.supervisionSearch || '').toLowerCase().trim();
  const filtered = teachers.filter(t => {
    if (!q) return true;
    return `${t.teacherName} ${t.mainSubject} ${t.teacherRole} ${(t.classes || []).join(' ')}`.toLowerCase().includes(q);
  });

  return `
    <div class="stack">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Monitoring &amp; Supervisi Administrasi Guru</h3>
            <p class="card-subtitle">Kepala Sekolah dapat membuka dan memeriksa seluruh isi administrasi masing-masing guru secara detail</p>
          </div>
          <div class="row" style="gap:8px;flex-wrap:wrap;">
            <input type="text" class="input input-sm" style="width:240px;" placeholder="Cari nama guru / mapel / kelas..." value="${escapeHtml(st.supervisionSearch)}" oninput="window.schoolPortalState.supervisionSearch=this.value; renderCurrentView();" />
            <button type="button" class="btn btn-outline btn-sm" onclick="refreshKepsekTeachersFromCloud()">↻ Segarkan</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="printSchoolSupervisionReport()">${icon('printer')} Cetak Rekap A4</button>
          </div>
        </div>
        <div class="card-body">
          ${renderKepsekTeacherTableHtml(filtered)}
        </div>
      </div>
    </div>
  `;
}

function openKepsekInspectTeacher(teacherId) {
  window.schoolPortalState.selectedTeacherId = teacherId;
  window.schoolPortalState.teacherDetailTab = 'overview';
  navigateTo('kepsek-supervision');
}

function renderKepsekTeacherDetailView(teacher) {
  const hub = loadSchoolHub();
  const customItems = (hub.customAdminItems || []).filter(item =>
    item && item.active !== false &&
    (!item.targetTeacherId || item.targetTeacherId === 'ALL' || item.targetTeacherId === teacher.id)
  );
  const customSubs = Array.isArray(teacher.customAdminSubmissions) ? teacher.customAdminSubmissions : [];
  const customTabKeys = customItems.map(i => `custom:${i.id}`);
  const allowedTabs = ['overview', 'materials', 'schedule', ...customTabKeys, 'supervision'];
  const rawTab = window.schoolPortalState.teacherDetailTab || 'overview';
  const tab = allowedTabs.includes(rawTab) ? rawTab : 'overview';
  const score = getTeacherCompletenessScore(teacher);

  let tabContent = '';
  if (tab === 'materials') {
    tabContent = (teacher.teachingMaterials || []).length === 0
      ? '<div class="empty-state"><h4>Belum ada perangkat ajar</h4><p>Guru ini belum menginput Modul Ajar, RPP, atau LKPD.</p></div>'
      : `
        <div class="materials-grid">
          ${teacher.teachingMaterials.map(m => `
            <div class="material-card">
              <div class="material-card-top">
                <span class="badge badge-teal">${escapeHtml(m.category || 'Perangkat Ajar')}</span>
                <span class="badge ${m.status === 'Final' ? 'badge-success' : 'badge-warning'}">${escapeHtml(m.status || 'Final')}</span>
              </div>
              <h4 class="material-card-title">${escapeHtml(m.title)}</h4>
              <div class="material-card-meta">${escapeHtml(m.subject || '-')} • Kelas ${escapeHtml(m.className || '-')}${m.updatedAt ? ` • ${formatShortDateID(String(m.updatedAt).slice(0, 10))}` : ''}</div>
              ${m.summary ? `<p class="material-card-summary">${escapeHtml(m.summary.replace(/[#*|>`]/g, '').slice(0, 220))}</p>` : ''}
              <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-primary btn-xs" onclick="openKepsekMaterialDetailModal('${escapeHtml(teacher.id)}', '${escapeHtml(m.id)}')">${icon('fileText')} Buka Dokumen</button>
                ${m.fileName ? `<button type="button" class="btn btn-outline btn-xs" onclick="downloadKepsekMaterialFile('${escapeHtml(teacher.id)}', '${escapeHtml(m.id)}')">${icon('download')} Unduh File</button>` : ''}
                ${m.linkUrl ? `<a href="${escapeHtml(/^https?:\/\//i.test(m.linkUrl) ? m.linkUrl : 'https://' + m.linkUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">Buka Tautan ↗</a>` : ''}
              </div>
              ${m.fileName ? `<div class="text-muted" style="font-size:11px;margin-top:5px;">📎 ${escapeHtml(m.fileName)}${m.fileSize && typeof formatFileSize === 'function' ? ` (${formatFileSize(m.fileSize)})` : ''}</div>` : ''}
            </div>
          `).join('')}
        </div>
      `;
  } else if (tab === 'schedule') {
    tabContent = `
      <div class="stack" style="gap:16px;">
        <div>
          <h4 style="margin:0 0 8px;">Jadwal Mengajar Mingguan (${(teacher.schedule || []).length} sesi)</h4>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Hari</th><th>Waktu</th><th>Kelas</th><th>Mata Pelajaran</th><th>Ruang</th><th>Keterangan</th></tr></thead>
              <tbody>
                ${(teacher.schedule || []).length === 0 ? '<tr><td colspan="6" class="text-center text-muted">Belum ada jadwal</td></tr>' : teacher.schedule.map(s => `
                  <tr>
                    <td class="font-bold">${escapeHtml(s.day)}</td>
                    <td>${escapeHtml(s.startTime)}–${escapeHtml(s.endTime)}</td>
                    <td><span class="badge badge-teal">${escapeHtml(s.className)}</span></td>
                    <td class="font-bold">${escapeHtml(s.subject)}</td>
                    <td>${escapeHtml(s.room || '-')}</td>
                    <td>${escapeHtml(s.note || '-')}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <div class="row-between" style="margin-bottom:8px;flex-wrap:wrap;gap:8px;">
            <h4 style="margin:0;">Jurnal Mengajar Harian (${(teacher.journals || []).length} catatan)</h4>
            ${(teacher.journals || []).length > 0 ? `
              <div class="row" style="gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn btn-outline btn-xs" onclick="downloadKepsekTeacherJournalsWord('${escapeHtml(teacher.id)}')">${icon('fileText')} Unduh Word</button>
                <button type="button" class="btn btn-excel btn-xs" onclick="exportKepsekTeacherJournalsExcel('${escapeHtml(teacher.id)}')">${icon('sheet')} Unduh Excel</button>
                <button type="button" class="btn btn-primary btn-xs" onclick="printKepsekTeacherJournals('${escapeHtml(teacher.id)}')">${icon('printer')} Cetak / PDF</button>
              </div>
            ` : ''}
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Tanggal</th><th>Kelas / Mapel</th><th>Materi Pokok</th><th>Kegiatan</th><th>Catatan</th><th class="text-right">Aksi</th></tr></thead>
              <tbody>
                ${(teacher.journals || []).length === 0 ? '<tr><td colspan="6" class="text-center text-muted">Belum ada jurnal mengajar</td></tr>' : teacher.journals.map(j => `
                  <tr>
                    <td>${formatShortDateID(j.date)}</td>
                    <td><strong>${escapeHtml(j.className)}</strong> • ${escapeHtml(j.subject)}</td>
                    <td class="font-bold">${escapeHtml(j.topic)}</td>
                    <td>${escapeHtml(j.activity || '-')}</td>
                    <td>${escapeHtml(j.notes || '-')}</td>
                    <td class="text-right" style="white-space:nowrap;">
                      <button type="button" class="btn btn-outline btn-xs" onclick="openKepsekJournalDetailModal('${escapeHtml(teacher.id)}', '${escapeHtml(j.id)}')">${icon('fileText')} Buka</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  } else if (tab.startsWith('custom:')) {
    const cid = tab.slice(7);
    const cItem = customItems.find(i => i.id === cid);
    const subsForItem = customSubs
      .filter(s => s.adminItemId === cid)
      .sort((a, b) => String(b.updatedAt || b.date || '').localeCompare(String(a.updatedAt || a.date || '')));
    tabContent = `
      <div class="stack" style="gap:12px;">
        <div class="alert alert-info" style="margin:0;">
          <div>
            <strong>${escapeHtml(cItem?.title || 'Administrasi Tambahan')}</strong>
            ${cItem?.category ? `<span class="badge badge-teal" style="margin-left:6px;">${escapeHtml(cItem.category)}</span>` : ''}
            ${cItem?.deadline ? `<span class="badge badge-warning" style="margin-left:6px;">Batas: ${formatShortDateID(cItem.deadline)}</span>` : ''}
            ${cItem?.description ? `<div style="font-size:12.5px;margin-top:4px;">${escapeHtml(cItem.description)}</div>` : ''}
          </div>
        </div>
        ${subsForItem.length === 0 ? `
          <div class="empty-state">
            <h4>Guru belum mengisi "${escapeHtml(cItem?.title || 'Administrasi ini')}"</h4>
            <p>Isian guru dari Portal Guru (menu Administrasi) otomatis tampil di sini setelah disimpan.</p>
          </div>
        ` : `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Tanggal</th><th>Judul / Keterangan</th><th>Kelas / Mapel</th><th>Lampiran</th><th class="text-right">Aksi</th></tr>
              </thead>
              <tbody>
                ${subsForItem.map(sub => {
                  const safeLink = sub.linkUrl ? (/^https?:\/\//i.test(sub.linkUrl) ? sub.linkUrl : `https://${sub.linkUrl}`) : '';
                  return `
                    <tr>
                      <td style="white-space:nowrap;">${formatShortDateID(sub.date || sub.updatedAt || getTodayISO())}</td>
                      <td>
                        <div class="font-bold">${escapeHtml(sub.title || '-')}</div>
                        ${sub.notes ? `<div class="text-muted" style="font-size:12px;white-space:pre-wrap;margin-top:3px;">${escapeHtml(sub.notes)}</div>` : ''}
                      </td>
                      <td>${[sub.className ? `Kelas ${escapeHtml(sub.className)}` : '', escapeHtml(sub.subject || '')].filter(Boolean).join(' • ') || '-'}</td>
                      <td>
                        ${sub.fileName ? `<div style="font-size:11.5px;color:var(--primary);">📎 ${escapeHtml(sub.fileName)}${sub.fileSize && typeof formatFileSize === 'function' ? ` (${formatFileSize(sub.fileSize)})` : ''}</div>` : ''}
                        ${!sub.fileName && !safeLink ? '<span class="text-muted">-</span>' : ''}
                      </td>
                      <td class="text-right" style="white-space:nowrap;">
                        <div class="row" style="justify-content:flex-end;gap:5px;">
                          <button type="button" class="btn btn-outline btn-xs" onclick="openCustomSubmissionDetailModal('${escapeHtml(teacher.id)}', '${escapeHtml(sub.id)}')">${icon('fileText')} Buka</button>
                          ${sub.fileName ? `<button type="button" class="btn btn-primary btn-xs" onclick="downloadCustomSubmissionFile('${escapeHtml(sub.id)}')">${icon('download')} Unduh</button>` : ''}
                          ${safeLink ? `<a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">Link ↗</a>` : ''}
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
    `;
  } else if (tab === 'supervision') {
    tabContent = `
      <div class="stack" style="gap:14px;">
        <form class="form-grid" onsubmit="saveKepsekSupervisionNote(event, '${escapeHtml(teacher.id)}')">
          <div class="form-group">
            <label class="form-label" for="sup-rating">Hasil Supervisi</label>
            <select id="sup-rating" class="select">
              <option value="Sangat Baik">Sangat Baik</option>
              <option value="Baik">Baik</option>
              <option value="Cukup (Perlu Pembinaan)">Cukup (Perlu Pembinaan)</option>
            </select>
          </div>
          <div class="form-group full">
            <label class="form-label" for="sup-note">Catatan / Arahan Supervisi Kepala Sekolah *</label>
            <textarea id="sup-note" class="textarea" rows="3" required placeholder="Tulis catatan pembinaan, apresiasi, atau tindak lanjut untuk guru ini..."></textarea>
          </div>
          <div class="form-group full">
            <button type="submit" class="btn btn-primary btn-sm">${icon('plus')} Simpan Catatan Supervisi</button>
          </div>
        </form>

        <div class="stack" style="gap:8px;">
          ${(teacher.supervisionNotes || []).length === 0 ? '<p class="text-muted">Belum ada catatan supervisi untuk guru ini.</p>' : teacher.supervisionNotes.map(n => `
            <div class="card" style="background:var(--surface-alt);padding:12px 14px;">
              <div class="row-between" style="margin-bottom:4px;">
                <span class="badge badge-teal">${escapeHtml(n.rating || 'Baik')}</span>
                <span class="text-muted" style="font-size:12px;">${formatShortDateID(n.date)} • ${escapeHtml(n.author || 'Kepala Sekolah')}</span>
              </div>
              <div style="font-size:13.5px;color:var(--text);">${escapeHtml(n.note)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else {
    tabContent = `
      <div class="stack" style="gap:14px;">
        <div class="${customItems.length > 0 || customSubs.length > 0 ? 'grid-3' : 'grid-2'}">
          <div class="stat-card"><div><div class="stat-label">Perangkat Ajar</div><div class="stat-value">${(teacher.teachingMaterials || []).length}</div><div class="stat-desc">Modul, RPP, LKPD</div></div><div class="stat-icon indigo">${ICONS.bookOpen}</div></div>
          ${customItems.length > 0 || customSubs.length > 0 ? `
            <div class="stat-card"><div><div class="stat-label">Administrasi Tambahan</div><div class="stat-value">${customSubs.length}</div><div class="stat-desc">Dari ${customItems.length} jenis administrasi sekolah</div></div><div class="stat-icon teal">${ICONS.clipboard}</div></div>
          ` : ''}
          <div class="stat-card"><div><div class="stat-label">Kelengkapan Admin</div><div class="stat-value" style="color:var(--success);">${score}%</div><div class="stat-desc">${(teacher.journals || []).length} jurnal mengajar</div></div><div class="stat-icon amber">${ICONS.award}</div></div>
        </div>
        ${customItems.length > 0 ? `
          <div style="padding:12px 14px;border-radius:11px;border:1px solid var(--border);background:var(--surface-alt);">
            <div style="font-size:12.5px;font-weight:700;margin-bottom:8px;">Status Pengisian Administrasi Tambahan dari Admin Sekolah (Klik untuk Membuka)</div>
            <div class="row" style="gap:8px;flex-wrap:wrap;">
              ${customItems.map(it => {
                const cnt = customSubs.filter(s => s.adminItemId === it.id).length;
                return `
                  <button type="button" class="btn btn-outline btn-xs" onclick="window.schoolPortalState.teacherDetailTab='custom:${escapeHtml(it.id)}'; renderCurrentView();">
                    ${escapeHtml(it.title)} <span class="badge ${cnt > 0 ? 'badge-success' : 'badge-neutral'}" style="margin-left:4px;">${cnt > 0 ? `✓ ${cnt} isian` : 'Belum diisi'}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  return `
    <div class="stack">
      <div class="row-between" style="flex-wrap:wrap;gap:8px;">
        <button type="button" class="btn btn-outline btn-sm" onclick="window.schoolPortalState.selectedTeacherId=null; renderCurrentView();">← Kembali ke Daftar Guru</button>
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center;">
          <details class="export-dropdown">
            <summary class="btn btn-primary btn-sm">${icon('download')} Simpan Laporan Supervisi Guru ▾</summary>
            <div class="export-dropdown-menu">
              <button type="button" class="export-dropdown-item" onclick="this.closest('details').removeAttribute('open'); downloadSchoolSupervisionReportWord('${escapeHtml(teacher.id)}');">${icon('fileText')} Simpan sebagai Word (.doc)</button>
              <button type="button" class="export-dropdown-item" onclick="this.closest('details').removeAttribute('open'); downloadSchoolSupervisionReportExcel('${escapeHtml(teacher.id)}');">${icon('sheet')} Simpan sebagai Excel (.xlsx)</button>
              <button type="button" class="export-dropdown-item" onclick="this.closest('details').removeAttribute('open'); downloadSchoolSupervisionReportPdf('${escapeHtml(teacher.id)}');">${icon('download')} Simpan sebagai PDF (.pdf)</button>
            </div>
          </details>
          <button type="button" class="btn btn-outline btn-sm" onclick="printSchoolSupervisionReport('${escapeHtml(teacher.id)}')">${icon('printer')} Cetak Laporan Supervisi Guru</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${escapeHtml(teacher.teacherName)}</h3>
            <p class="card-subtitle">${escapeHtml(teacher.teacherRole || '-')} • Mapel: <strong>${escapeHtml(teacher.mainSubject)}</strong> • NIP: ${escapeHtml(teacher.teacherNip || '-')}</p>
          </div>
          <span class="badge ${score >= 80 ? 'badge-success' : 'badge-warning'}">Kelengkapan ${score}%</span>
        </div>

        <div class="card-body">
          <div class="tabs" style="margin-bottom:16px;flex-wrap:wrap;gap:4px;">
            ${[
              ['overview', 'Ringkasan'],
              ['materials', `Perangkat Ajar (${(teacher.teachingMaterials || []).length})`],
              ['schedule', `Jadwal & Jurnal (${(teacher.journals || []).length})`],
              ...customItems.map(it => [`custom:${it.id}`, `${it.title} (${customSubs.filter(s => s.adminItemId === it.id).length})`]),
              ['supervision', `Catatan Supervisi (${(teacher.supervisionNotes || []).length})`]
            ].map(([key, lbl]) => `
              <button type="button" class="tab-btn ${tab === key ? 'active' : ''}" onclick="window.schoolPortalState.teacherDetailTab='${escapeHtml(key)}'; renderCurrentView();">${escapeHtml(lbl)}</button>
            `).join('')}
          </div>
          ${tabContent}
        </div>
      </div>
    </div>
  `;
}

function saveKepsekSupervisionNote(e, teacherId) {
  e.preventDefault();
  const rating = document.getElementById('sup-rating')?.value || 'Baik';
  const note = (document.getElementById('sup-note')?.value || '').trim();
  if (!note) return;

  const hub = loadSchoolHub();
  if (!hub.supervisionNotesByTeacher) hub.supervisionNotesByTeacher = {};
  if (!Array.isArray(hub.supervisionNotesByTeacher[teacherId])) hub.supervisionNotesByTeacher[teacherId] = [];

  hub.supervisionNotesByTeacher[teacherId].unshift({
    id: generateId('sup'),
    date: getTodayISO(),
    author: hub.schoolProfile?.principalName || activeAccount?.teacherName || 'Kepala Sekolah',
    rating,
    note
  });
  saveSchoolHub(hub);
  pushSchoolRosterToCloud(getSchoolCodeForAccount(), hub).catch(() => {});
  showToast('Catatan supervisi Kepala Sekolah berhasil disimpan.', 'success');
  renderCurrentView();
}

function buildSchoolSupervisionSingleDetailHtml(teacher, isWord = false) {
  const tblClass = isWord ? 'km-table' : 'report-table';
  const materials = teacher.teachingMaterials || [];
  const journals = teacher.journals || [];
  const notes = teacher.supervisionNotes || [];

  const matRows = materials.length > 0
    ? materials.map((m, i) => `
      <tr>
        <td class="text-center">${i + 1}</td>
        <td>${escapeHtml(m.category || 'Perangkat Ajar')}</td>
        <td><strong>${escapeHtml(m.title || '-')}</strong></td>
        <td>${escapeHtml(m.subject || '-')} / ${escapeHtml(m.className || '-')}</td>
        <td class="text-center">${escapeHtml(m.status || 'Final')}</td>
        <td>${escapeHtml(m.fileName || (m.linkUrl ? 'Tautan Online' : 'Ringkasan Teks'))}</td>
      </tr>
    `).join('')
    : '<tr><td colspan="6" class="text-center">Belum ada perangkat ajar yang diinput</td></tr>';

  const journalRows = journals.length > 0
    ? journals.map((j, i) => `
      <tr>
        <td class="text-center">${i + 1}</td>
        <td>${formatShortDateID(j.date)}</td>
        <td>${escapeHtml(j.className || '-')} • ${escapeHtml(j.subject || '-')}</td>
        <td><strong>${escapeHtml(j.topic || '-')}</strong></td>
        <td>${escapeHtml(j.activity || '-')}</td>
        <td>${escapeHtml(j.notes || '-')}</td>
      </tr>
    `).join('')
    : '<tr><td colspan="6" class="text-center">Belum ada jurnal mengajar harian</td></tr>';

  const noteRows = notes.length > 0
    ? notes.map((n, i) => `
      <tr>
        <td class="text-center">${i + 1}</td>
        <td>${formatShortDateID(n.date)}</td>
        <td class="text-center"><strong>${escapeHtml(n.rating || 'Baik')}</strong></td>
        <td>${escapeHtml(n.author || 'Kepala Sekolah')}</td>
        <td>${escapeHtml(n.note || '-')}</td>
      </tr>
    `).join('')
    : '<tr><td colspan="5" class="text-center">Belum ada catatan supervisi Kepala Sekolah</td></tr>';

  const customSubs = teacher.customAdminSubmissions || [];
  const customItemMap = new Map((loadSchoolHub().customAdminItems || []).map(i => [i.id, i.title]));
  const customRows = customSubs.length > 0
    ? customSubs.map((sub, i) => `
      <tr>
        <td class="text-center">${i + 1}</td>
        <td>${formatShortDateID(sub.date || sub.updatedAt || getTodayISO())}</td>
        <td>${escapeHtml(customItemMap.get(sub.adminItemId) || 'Administrasi Tambahan')}</td>
        <td><strong>${escapeHtml(sub.title || '-')}</strong></td>
        <td>${escapeHtml(sub.notes || '-')}</td>
        <td>${escapeHtml(sub.fileName || (sub.linkUrl ? 'Tautan Online' : '-'))}</td>
      </tr>
    `).join('')
    : '';

  return `
    <div style="margin-top:14px;font-weight:bold;font-size:${isWord ? '10.5pt' : '12.5px'};margin-bottom:6px;">A. Daftar Perangkat Ajar Guru (${materials.length} Dokumen)</div>
    <table class="${tblClass}">
      <thead><tr><th>No</th><th>Kategori</th><th>Judul Perangkat Ajar</th><th>Mapel / Kelas</th><th>Status</th><th>Lampiran</th></tr></thead>
      <tbody>${matRows}</tbody>
    </table>

    <div style="margin-top:14px;font-weight:bold;font-size:${isWord ? '10.5pt' : '12.5px'};margin-bottom:6px;">B. Jurnal Mengajar Harian (${journals.length} Catatan)</div>
    <table class="${tblClass}">
      <thead><tr><th>No</th><th>Tanggal</th><th>Kelas / Mapel</th><th>Materi Pokok</th><th>Kegiatan Pembelajaran</th><th>Catatan</th></tr></thead>
      <tbody>${journalRows}</tbody>
    </table>

    ${customSubs.length > 0 ? `
      <div style="margin-top:14px;font-weight:bold;font-size:${isWord ? '10.5pt' : '12.5px'};margin-bottom:6px;">C. Administrasi Tambahan Sekolah (${customSubs.length} Isian)</div>
      <table class="${tblClass}">
        <thead><tr><th>No</th><th>Tanggal</th><th>Jenis Administrasi</th><th>Judul</th><th>Uraian / Catatan</th><th>Lampiran</th></tr></thead>
        <tbody>${customRows}</tbody>
      </table>
    ` : ''}

    <div style="margin-top:14px;font-weight:bold;font-size:${isWord ? '10.5pt' : '12.5px'};margin-bottom:6px;">${customSubs.length > 0 ? 'D' : 'C'}. Riwayat Catatan Supervisi Kepala Sekolah (${notes.length} Catatan)</div>
    <table class="${tblClass}">
      <thead><tr><th>No</th><th>Tanggal</th><th>Hasil</th><th>Penilai</th><th>Catatan / Arahan Supervisi</th></tr></thead>
      <tbody>${noteRows}</tbody>
    </table>
  `;
}

function downloadSchoolSupervisionReportWord(singleTeacherId = null) {
  const hub = loadSchoolHub();
  const sp = hub.schoolProfile || {};
  const allTeachers = getSchoolTeachersDirectory();
  const list = singleTeacherId ? allTeachers.filter(t => t.id === singleTeacherId) : allTeachers;
  if (list.length === 0) {
    showToast('Data guru tidak ditemukan untuk laporan supervisi.', 'error');
    return;
  }
  const single = singleTeacherId && list.length === 1 ? list[0] : null;
  const rows = list.map((t, i) => `
    <tr>
      <td class="text-center">${i + 1}</td>
      <td><strong>${escapeHtml(t.teacherName)}</strong><br/><span style="font-size:8.5pt;color:#475569;">NIP. ${escapeHtml(t.teacherNip || '-')}</span></td>
      <td>${escapeHtml(t.mainSubject || '-')}</td>
      <td class="text-center">${(t.teachingMaterials || []).length}</td>
      <td class="text-center">${(t.journals || []).length}</td>
      <td class="text-center"><strong>${getTeacherCompletenessScore(t)}%</strong></td>
      <td>${escapeHtml(t.supervisionNotes?.[0]?.note || 'Administrasi terpantau baik.')}</td>
    </tr>
  `).join('');

  const bodyHtml = `
    <div class="kop-word">
      <div style="font-size:13pt;font-weight:bold;">${escapeHtml((sp.schoolName || 'SEKOLAH / MADRASAH').toUpperCase())}</div>
      <div style="font-size:9.5pt;">${escapeHtml(sp.schoolAddress || '')}${sp.schoolNpsn ? ` • NPSN: ${escapeHtml(sp.schoolNpsn)}` : ''}</div>
      <div style="font-size:9.5pt;">Tahun Ajaran ${escapeHtml(sp.academicYear || '2026/2027')} • Semester ${escapeHtml(sp.semester || 'Ganjil')}</div>
    </div>
    <div style="text-align:center;font-size:12pt;font-weight:bold;margin:8px 0 12px;">LAPORAN SUPERVISI ADMINISTRASI GURU${single ? ` — ${escapeHtml(single.teacherName.toUpperCase())}` : ''}</div>
    <table class="km-table">
      <thead>
        <tr><th>No</th><th>Nama Guru</th><th>Mapel</th><th>Perangkat Ajar</th><th>Jurnal</th><th>Kelengkapan</th><th>Catatan Supervisi Terakhir</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    ${single ? buildSchoolSupervisionSingleDetailHtml(single, true) : ''}
    <table style="width:100%;margin-top:24px;">
      <tr>
        <td style="width:50%;text-align:center;border:none;font-size:9.5pt;">
          ${single ? `Guru yang Disupervisi,<br/><br/><br/><br/><u><strong>${escapeHtml(single.teacherName)}</strong></u><br/>NIP. ${escapeHtml(single.teacherNip || '-')}` : ''}
        </td>
        <td style="width:50%;text-align:center;border:none;font-size:9.5pt;">
          ${escapeHtml(sp.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Kepala Sekolah<br/><br/><br/><br/>
          <u><strong>${escapeHtml(sp.principalName || '...........................')}</strong></u><br/>
          NIP. ${escapeHtml(sp.principalNip || '-')}
        </td>
      </tr>
    </table>
  `;
  const safeName = (single ? single.teacherName : (sp.schoolName || 'Sekolah')).replace(/[^a-zA-Z0-9]+/g, '_');
  downloadReportHtmlAsWord(bodyHtml, `Laporan_Supervisi_Guru_${safeName}_${getTodayISO()}.doc`);
}

function downloadSchoolSupervisionReportExcel(singleTeacherId = null) {
  if (typeof XLSX === 'undefined') {
    showToast('Library Excel belum siap.', 'error');
    return;
  }
  const hub = loadSchoolHub();
  const sp = hub.schoolProfile || {};
  const allTeachers = getSchoolTeachersDirectory();
  const list = singleTeacherId ? allTeachers.filter(t => t.id === singleTeacherId) : allTeachers;
  if (list.length === 0) {
    showToast('Data guru tidak ditemukan untuk laporan supervisi.', 'error');
    return;
  }
  const single = singleTeacherId && list.length === 1 ? list[0] : null;
  const wb = XLSX.utils.book_new();

  const summarySheet = XLSX.utils.json_to_sheet(list.map((t, i) => ({
    No: i + 1,
    'Nama Guru': t.teacherName || '-',
    NIP: t.teacherNip || '-',
    'Mata Pelajaran': t.mainSubject || '-',
    'Jumlah Perangkat Ajar': (t.teachingMaterials || []).length,
    'Jumlah Jurnal Mengajar': (t.journals || []).length,
    'Kelengkapan (%)': `${getTeacherCompletenessScore(t)}%`,
    'Hasil Supervisi Terakhir': t.supervisionNotes?.[0]?.rating || '-',
    'Catatan Supervisi Terakhir': t.supervisionNotes?.[0]?.note || 'Administrasi terpantau baik.'
  })));
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Ringkasan Supervisi');

  if (single) {
    const matSheet = XLSX.utils.json_to_sheet((single.teachingMaterials || []).length > 0
      ? single.teachingMaterials.map((m, i) => ({
          No: i + 1,
          Kategori: m.category || 'Perangkat Ajar',
          Judul: m.title || '-',
          'Mata Pelajaran': m.subject || '-',
          Kelas: m.className || '-',
          Status: m.status || 'Final',
          Lampiran: m.fileName || m.linkUrl || 'Ringkasan Teks'
        }))
      : [{ Info: 'Belum ada perangkat ajar yang diinput' }]
    );
    XLSX.utils.book_append_sheet(wb, matSheet, 'Perangkat Ajar');

    const journalSheet = XLSX.utils.json_to_sheet((single.journals || []).length > 0
      ? single.journals.map((j, i) => ({
          No: i + 1,
          Tanggal: j.date || '-',
          Kelas: j.className || '-',
          'Mata Pelajaran': j.subject || '-',
          'Materi Pokok': j.topic || '-',
          Kegiatan: j.activity || '-',
          Catatan: j.notes || '-'
        }))
      : [{ Info: 'Belum ada jurnal mengajar harian' }]
    );
    XLSX.utils.book_append_sheet(wb, journalSheet, 'Jurnal Mengajar');

    const supSheet = XLSX.utils.json_to_sheet((single.supervisionNotes || []).length > 0
      ? single.supervisionNotes.map((n, i) => ({
          No: i + 1,
          Tanggal: n.date || '-',
          Hasil: n.rating || 'Baik',
          Penilai: n.author || 'Kepala Sekolah',
          'Catatan Supervisi': n.note || '-'
        }))
      : [{ Info: 'Belum ada catatan supervisi' }]
    );
    XLSX.utils.book_append_sheet(wb, supSheet, 'Catatan Supervisi');

    const cItemMap = new Map((hub.customAdminItems || []).map(i => [i.id, i.title]));
    const customSubsList = single.customAdminSubmissions || [];
    if (customSubsList.length > 0) {
      const customSheet = XLSX.utils.json_to_sheet(customSubsList.map((sub, i) => ({
        No: i + 1,
        Tanggal: sub.date || '-',
        'Jenis Administrasi': cItemMap.get(sub.adminItemId) || 'Administrasi Tambahan',
        Judul: sub.title || '-',
        Kelas: sub.className || '-',
        Mapel: sub.subject || '-',
        'Uraian / Catatan': sub.notes || '-',
        Lampiran: sub.fileName || sub.linkUrl || '-'
      })));
      XLSX.utils.book_append_sheet(wb, customSheet, 'Administrasi Tambahan');
    }
  }

  const safeName = (single ? single.teacherName : (sp.schoolName || 'Sekolah')).replace(/[^a-zA-Z0-9]+/g, '_');
  XLSX.writeFile(wb, `Laporan_Supervisi_Guru_${safeName}_${getTodayISO()}.xlsx`);
  showToast('Laporan Supervisi Guru berhasil disimpan ke Excel (.xlsx)!', 'success');
}

/* ============================================================================
   Generator PDF A4 Native Langsung (Tanpa Dialog Print Browser — Langsung Unduh .pdf)
   ============================================================================ */
function buildDirectA4PdfBytes(renderCallback) {
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN_X = 42;
  const MARGIN_TOP = 44;
  const MARGIN_BOTTOM = 48;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const pages = [];
  let cmds = [];
  let cursorY = PAGE_H - MARGIN_TOP;

  function sanitizePdfStr(raw) {
    return String(raw ?? '')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u2022/g, '-')
      .replace(/\u00A0/g, ' ')
      .replace(/\r/g, '')
      .replace(/[^\x20-\x7E\xA1-\xFF\n]/g, ' ');
  }

  function pdfEscape(str) {
    return sanitizePdfStr(str)
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  function estimateCharWidth(ch, fontSize, bold) {
    const narrow = 'ijlI1.,;:\'!|()[] ';
    const wide = 'MWmw@%#&';
    let factor = bold ? 0.56 : 0.52;
    if (narrow.includes(ch)) factor = bold ? 0.30 : 0.28;
    else if (wide.includes(ch)) factor = bold ? 0.84 : 0.78;
    else if (ch >= 'A' && ch <= 'Z') factor = bold ? 0.68 : 0.64;
    return fontSize * factor;
  }

  function measureText(text, fontSize, bold = false) {
    const s = sanitizePdfStr(text);
    let w = 0;
    for (let i = 0; i < s.length; i++) w += estimateCharWidth(s[i], fontSize, bold);
    return w;
  }

  function wrapText(text, maxWidth, fontSize, bold = false) {
    const clean = sanitizePdfStr(text);
    const paragraphs = clean.split('\n');
    const lines = [];
    for (const para of paragraphs) {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        lines.push('');
        continue;
      }
      let current = '';
      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (measureText(candidate, fontSize, bold) <= maxWidth) {
          current = candidate;
        } else {
          if (current) lines.push(current);
          if (measureText(word, fontSize, bold) <= maxWidth) {
            current = word;
          } else {
            let chunk = '';
            for (const ch of word) {
              if (measureText(chunk + ch, fontSize, bold) > maxWidth && chunk) {
                lines.push(chunk);
                chunk = ch;
              } else {
                chunk += ch;
              }
            }
            current = chunk;
          }
        }
      }
      if (current) lines.push(current);
    }
    return lines.length > 0 ? lines : [''];
  }

  function newPage() {
    if (cmds.length > 0) pages.push(cmds.join('\n'));
    cmds = [];
    cursorY = PAGE_H - MARGIN_TOP;
  }

  function ensureSpace(neededHeight) {
    if (cursorY - neededHeight < MARGIN_BOTTOM) {
      newPage();
      return true;
    }
    return false;
  }

  function drawText(text, x, y, opts = {}) {
    const size = opts.size || 9.5;
    const bold = Boolean(opts.bold);
    const font = bold ? 'F2' : 'F1';
    const align = opts.align || 'left';
    const color = opts.color || '0.09 0.13 0.2';
    const str = sanitizePdfStr(text);
    let drawX = x;
    if (align === 'center') drawX = x - measureText(str, size, bold) / 2;
    else if (align === 'right') drawX = x - measureText(str, size, bold);
    cmds.push(`BT /${font} ${size} Tf ${color} rg 1 0 0 1 ${drawX.toFixed(2)} ${y.toFixed(2)} Tm (${pdfEscape(str)}) Tj ET`);
  }

  function drawLine(x1, y1, x2, y2, width = 0.7, color = '0.2 0.25 0.33') {
    cmds.push(`q ${width} w ${color} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S Q`);
  }

  function drawRect(x, y, w, h, fillColor = null, strokeColor = '0.62 0.67 0.74', strokeWidth = 0.55) {
    cmds.push('q');
    if (fillColor) cmds.push(`${fillColor} rg`);
    if (strokeColor) cmds.push(`${strokeWidth} w ${strokeColor} RG`);
    const op = fillColor && strokeColor ? 'B' : (fillColor ? 'f' : 'S');
    cmds.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${op}`);
    cmds.push('Q');
  }

  function drawSectionTitle(title) {
    ensureSpace(26);
    cursorY -= 8;
    drawText(title, MARGIN_X, cursorY, { size: 10.5, bold: true, color: '0.06 0.46 0.43' });
    cursorY -= 12;
  }

  function drawTable(columns, rows) {
    const padX = 5;
    const padY = 4.5;
    const headerFont = 8.5;
    const bodyFont = 8.2;
    const lineH = 10.8;

    const totalRatio = columns.reduce((s, c) => s + (c.w || 1), 0);
    const colWidths = columns.map(c => ((c.w || 1) / totalRatio) * CONTENT_W);

    function drawRow(cells, isHeader = false) {
      const fSize = isHeader ? headerFont : bodyFont;
      const wrapped = cells.map((cell, idx) => wrapText(cell ?? '-', Math.max(16, colWidths[idx] - padX * 2), fSize, isHeader));
      const maxLines = Math.max(1, ...wrapped.map(lines => lines.length));
      const rowH = maxLines * lineH + padY * 2;
      if (ensureSpace(rowH + 4) && !isHeader) {
        drawRow(columns.map(c => c.label), true);
      }
      const rowBottom = cursorY - rowH;
      let curX = MARGIN_X;
      for (let i = 0; i < columns.length; i++) {
        const w = colWidths[i];
        drawRect(curX, rowBottom, w, rowH, isHeader ? '0.92 0.96 0.96' : null, '0.68 0.73 0.79', 0.55);
        const align = isHeader ? 'center' : (columns[i].align || 'left');
        const lines = wrapped[i];
        for (let li = 0; li < lines.length; li++) {
          const textY = cursorY - padY - (li + 1) * lineH + 2.5;
          let textX = curX + padX;
          if (align === 'center') textX = curX + w / 2;
          else if (align === 'right') textX = curX + w - padX;
          drawText(lines[li], textX, textY, { size: fSize, bold: isHeader, align, color: isHeader ? '0.07 0.25 0.28' : '0.1 0.13 0.18' });
        }
        curX += w;
      }
      cursorY = rowBottom;
    }

    drawRow(columns.map(c => c.label), true);
    if (!rows || rows.length === 0) {
      const emptyH = 22;
      ensureSpace(emptyH);
      drawRect(MARGIN_X, cursorY - emptyH, CONTENT_W, emptyH, null, '0.68 0.73 0.79', 0.55);
      drawText('Belum ada data', MARGIN_X + CONTENT_W / 2, cursorY - 14, { size: 8.5, align: 'center', color: '0.45 0.5 0.56' });
      cursorY -= emptyH;
    } else {
      rows.forEach(r => drawRow(r, false));
    }
    cursorY -= 8;
  }

  const ctx = {
    PAGE_W, PAGE_H, MARGIN_X, CONTENT_W,
    getY: () => cursorY,
    setY: (v) => { cursorY = v; },
    moveDown: (d) => { cursorY -= d; },
    ensureSpace,
    drawText,
    drawLine,
    drawRect,
    drawSectionTitle,
    drawTable,
    wrapText
  };

  renderCallback(ctx);
  if (cmds.length > 0) pages.push(cmds.join('\n'));
  if (pages.length === 0) pages.push('');

  // Rakit file PDF 1.4 valid lengkap dengan tabel xref akurat
  // Object 1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold, lalu pasang Page & Content stream
  const objects = [];
  const pageObjIds = [];
  const firstPageId = 5;
  for (let i = 0; i < pages.length; i++) {
    pageObjIds.push(firstPageId + i * 2);
  }

  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  objects.push(`<< /Type /Pages /Kids [${pageObjIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

  for (let i = 0; i < pages.length; i++) {
    const contentId = firstPageId + i * 2 + 1;
    const footerLabel = `Halaman ${i + 1} / ${pages.length}`;
    const footerX = PAGE_W - MARGIN_X - measureText(footerLabel, 8, false);
    const footerCmd = `BT /F1 8 Tf 0.45 0.5 0.56 rg 1 0 0 1 ${footerX.toFixed(2)} 24 Tm (${pdfEscape(footerLabel)}) Tj ET`;
    const streamStr = `${pages[i]}\n${footerCmd}`;
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`);
    objects.push(`<< /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream`);
  }

  let pdfStr = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdfStr.length);
    pdfStr += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefPos = pdfStr.length;
  pdfStr += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdfStr += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdfStr += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  const bytes = new Uint8Array(pdfStr.length);
  for (let i = 0; i < pdfStr.length; i++) bytes[i] = pdfStr.charCodeAt(i) & 0xFF;
  return bytes;
}

function downloadSchoolSupervisionReportPdf(singleTeacherId = null) {
  const hub = loadSchoolHub();
  const sp = hub.schoolProfile || {};
  const allTeachers = getSchoolTeachersDirectory();
  const list = singleTeacherId ? allTeachers.filter(t => t.id === singleTeacherId) : allTeachers;
  if (list.length === 0) {
    showToast('Data guru tidak ditemukan untuk laporan supervisi.', 'error');
    return;
  }
  const single = singleTeacherId && list.length === 1 ? list[0] : null;

  const pdfBytes = buildDirectA4PdfBytes(doc => {
    const centerX = doc.PAGE_W / 2;

    // Kop Surat Sekolah
    doc.drawText((sp.schoolName || 'SEKOLAH / MADRASAH').toUpperCase(), centerX, doc.getY(), { size: 13.5, bold: true, align: 'center', color: '0.07 0.14 0.25' });
    doc.moveDown(14);
    const addrLine = `${sp.schoolAddress || ''}${sp.schoolNpsn ? ` - NPSN: ${sp.schoolNpsn}` : ''}`.trim();
    if (addrLine) {
      doc.drawText(addrLine, centerX, doc.getY(), { size: 8.8, align: 'center', color: '0.32 0.38 0.46' });
      doc.moveDown(12);
    }
    doc.drawText(`Tahun Ajaran ${sp.academicYear || '2026/2027'} - Semester ${sp.semester || 'Ganjil'}`, centerX, doc.getY(), { size: 8.8, align: 'center', color: '0.32 0.38 0.46' });
    doc.moveDown(8);
    doc.drawLine(doc.MARGIN_X, doc.getY(), doc.PAGE_W - doc.MARGIN_X, doc.getY(), 1.6, '0.07 0.14 0.25');
    doc.moveDown(3);
    doc.drawLine(doc.MARGIN_X, doc.getY(), doc.PAGE_W - doc.MARGIN_X, doc.getY(), 0.6, '0.07 0.14 0.25');
    doc.moveDown(20);

    // Judul Laporan
    const reportTitle = `LAPORAN SUPERVISI ADMINISTRASI GURU${single ? ` - ${String(single.teacherName || '').toUpperCase()}` : ''}`;
    doc.drawText(reportTitle, centerX, doc.getY(), { size: 11.5, bold: true, align: 'center', color: '0.07 0.14 0.25' });
    doc.moveDown(18);

    // Tabel Ringkasan Supervisi
    doc.drawTable(
      [
        { label: 'No', w: 0.55, align: 'center' },
        { label: 'Nama Guru & NIP', w: 2.3 },
        { label: 'Mapel', w: 1.3 },
        { label: 'Perangkat', w: 0.95, align: 'center' },
        { label: 'Jurnal', w: 0.8, align: 'center' },
        { label: 'Kelengkapan', w: 1.05, align: 'center' },
        { label: 'Catatan Supervisi Terakhir', w: 2.6 }
      ],
      list.map((t, i) => [
        String(i + 1),
        `${t.teacherName || '-'}\nNIP. ${t.teacherNip || '-'}`,
        t.mainSubject || '-',
        String((t.teachingMaterials || []).length),
        String((t.journals || []).length),
        `${getTeacherCompletenessScore(t)}%`,
        t.supervisionNotes?.[0]?.note || 'Administrasi terpantau baik.'
      ])
    );

    // Detail Lengkap untuk Laporan Supervisi 1 Guru
    if (single) {
      const materials = single.teachingMaterials || [];
      const journals = single.journals || [];
      const notes = single.supervisionNotes || [];

      doc.drawSectionTitle(`A. Daftar Perangkat Ajar Guru (${materials.length} Dokumen)`);
      doc.drawTable(
        [
          { label: 'No', w: 0.5, align: 'center' },
          { label: 'Kategori', w: 1.35 },
          { label: 'Judul Perangkat Ajar', w: 2.3 },
          { label: 'Mapel / Kelas', w: 1.4 },
          { label: 'Status', w: 0.8, align: 'center' },
          { label: 'Lampiran', w: 1.8 }
        ],
        materials.map((m, i) => [
          String(i + 1),
          m.category || 'Perangkat Ajar',
          m.title || '-',
          `${m.subject || '-'} / ${m.className || '-'}`,
          m.status || 'Final',
          m.fileName || (m.linkUrl ? 'Tautan Online' : 'Ringkasan Teks')
        ])
      );

      doc.drawSectionTitle(`B. Jurnal Mengajar Harian (${journals.length} Catatan)`);
      doc.drawTable(
        [
          { label: 'No', w: 0.5, align: 'center' },
          { label: 'Tanggal', w: 1.2 },
          { label: 'Kelas / Mapel', w: 1.4 },
          { label: 'Materi Pokok', w: 2.0 },
          { label: 'Kegiatan Pembelajaran', w: 2.1 },
          { label: 'Catatan', w: 1.4 }
        ],
        journals.map((j, i) => [
          String(i + 1),
          formatShortDateID(j.date),
          `${j.className || '-'} - ${j.subject || '-'}`,
          j.topic || '-',
          j.activity || '-',
          j.notes || '-'
        ])
      );

      const customSubsPdf = single.customAdminSubmissions || [];
      const customItemMapPdf = new Map((hub.customAdminItems || []).map(i => [i.id, i.title]));
      if (customSubsPdf.length > 0) {
        doc.drawSectionTitle(`C. Administrasi Tambahan Sekolah (${customSubsPdf.length} Isian)`);
        doc.drawTable(
          [
            { label: 'No', w: 0.5, align: 'center' },
            { label: 'Tanggal', w: 1.15 },
            { label: 'Jenis Administrasi', w: 1.75 },
            { label: 'Judul', w: 1.8 },
            { label: 'Uraian / Catatan', w: 2.1 },
            { label: 'Lampiran', w: 1.3 }
          ],
          customSubsPdf.map((sub, i) => [
            String(i + 1),
            formatShortDateID(sub.date || sub.updatedAt || getTodayISO()),
            customItemMapPdf.get(sub.adminItemId) || 'Administrasi Tambahan',
            sub.title || '-',
            sub.notes || '-',
            sub.fileName || (sub.linkUrl ? 'Tautan Online' : '-')
          ])
        );
      }

      doc.drawSectionTitle(`${customSubsPdf.length > 0 ? 'D' : 'C'}. Riwayat Catatan Supervisi Kepala Sekolah (${notes.length} Catatan)`);
      doc.drawTable(
        [
          { label: 'No', w: 0.5, align: 'center' },
          { label: 'Tanggal', w: 1.25 },
          { label: 'Hasil', w: 1.2, align: 'center' },
          { label: 'Penilai', w: 1.6 },
          { label: 'Catatan / Arahan Supervisi', w: 3.4 }
        ],
        notes.map((n, i) => [
          String(i + 1),
          formatShortDateID(n.date),
          n.rating || 'Baik',
          n.author || 'Kepala Sekolah',
          n.note || '-'
        ])
      );
    }

    // Blok Tanda Tangan Kepala Sekolah (& Guru jika 1 guru)
    doc.ensureSpace(95);
    doc.moveDown(12);
    const sigTop = doc.getY();
    const leftX = doc.MARGIN_X + 110;
    const rightX = doc.PAGE_W - doc.MARGIN_X - 115;

    if (single) {
      doc.drawText('Guru yang Disupervisi,', leftX, sigTop, { size: 9.2, align: 'center' });
      doc.drawText(single.teacherName || '...........................', leftX, sigTop - 52, { size: 9.2, bold: true, align: 'center' });
      doc.drawText(`NIP. ${single.teacherNip || '-'}`, leftX, sigTop - 64, { size: 8.8, align: 'center', color: '0.3 0.35 0.42' });
    }

    doc.drawText(`${sp.schoolCity || 'Kota'}, ${formatShortDateID(getTodayISO())}`, rightX, sigTop, { size: 9.2, align: 'center' });
    doc.drawText('Kepala Sekolah,', rightX, sigTop - 12, { size: 9.2, align: 'center' });
    doc.drawText(sp.principalName || '...........................', rightX, sigTop - 52, { size: 9.2, bold: true, align: 'center' });
    doc.drawText(`NIP. ${sp.principalNip || '-'}`, rightX, sigTop - 64, { size: 8.8, align: 'center', color: '0.3 0.35 0.42' });
  });

  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (single ? single.teacherName : (sp.schoolName || 'Sekolah')).replace(/[^a-zA-Z0-9]+/g, '_');
  a.href = url;
  a.download = `Laporan_Supervisi_Guru_${safeName}_${getTodayISO()}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 10000);
  showToast('Laporan Supervisi Guru berhasil langsung disimpan sebagai file PDF (.pdf)!', 'success');
}

function printSchoolSupervisionReport(singleTeacherId = null) {
  const hub = loadSchoolHub();
  const sp = hub.schoolProfile;
  const allTeachers = getSchoolTeachersDirectory();
  const list = singleTeacherId ? allTeachers.filter(t => t.id === singleTeacherId) : allTeachers;
  const single = singleTeacherId && list.length === 1 ? list[0] : null;

  const rows = list.map((t, i) => `
    <tr>
      <td class="text-center">${i + 1}</td>
      <td><strong>${escapeHtml(t.teacherName)}</strong><br/><span style="font-size:11px;color:#475569;">NIP. ${escapeHtml(t.teacherNip || '-')}</span></td>
      <td>${escapeHtml(t.mainSubject)}</td>
      <td class="text-center">${(t.teachingMaterials || []).length}</td>
      <td class="text-center">${(t.journals || []).length}</td>
      <td class="text-center"><strong>${getTeacherCompletenessScore(t)}%</strong></td>
      <td>${escapeHtml(t.supervisionNotes?.[0]?.note || 'Administrasi terpantau baik.')}</td>
    </tr>
  `).join('');

  printDocumentHtml(`
    <div class="report-paper">
      <div class="kop-header">
        <div class="kop-school">${escapeHtml(sp.schoolName || 'SEKOLAH / MADRASAH')}</div>
        <div class="kop-sub">${escapeHtml(sp.schoolAddress || '')}${sp.schoolNpsn ? ` • NPSN: ${escapeHtml(sp.schoolNpsn)}` : ''}</div>
        <div class="kop-sub">Tahun Ajaran ${escapeHtml(sp.academicYear || '2026/2027')} • Semester ${escapeHtml(sp.semester || 'Ganjil')}</div>
      </div>
      <div class="report-title">LAPORAN SUPERVISI ADMINISTRASI GURU${single ? ` — ${escapeHtml(single.teacherName.toUpperCase())}` : ''}</div>
      <table class="report-table">
        <thead>
          <tr><th>No</th><th>Nama Guru</th><th>Mapel</th><th>Perangkat</th><th>Jurnal</th><th>Kelengkapan</th><th>Catatan Supervisi</th></tr>
        </thead>
        <tbody>${rows || '<tr><td colspan="7" class="text-center">Belum ada data guru</td></tr>'}</tbody>
      </table>
      ${single ? buildSchoolSupervisionSingleDetailHtml(single, false) : ''}
      <div class="signature-grid">
        <div>${single ? `<div>Guru yang Disupervisi,</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(single.teacherName)}</div><div>NIP. ${escapeHtml(single.teacherNip || '-')}</div>` : ''}</div>
        <div></div>
        <div><div>${escapeHtml(sp.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Kepala Sekolah</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(sp.principalName || '...........................')}</div><div>NIP. ${escapeHtml(sp.principalNip || '-')}</div></div>
      </div>
    </div>
  `);
}

/* ============================================================================
   2. PORTAL ADMIN SEKOLAH (KELOLA AKUN GURU & KEPSEK, KUOTA, & PENGATURAN)
   ============================================================================ */
function getSchoolManagedAccounts(accountOrCode = activeAccount) {
  const isCodeStr = typeof accountOrCode === 'string';
  const code = isCodeStr ? accountOrCode.trim() : getSchoolCodeForAccount(accountOrCode);
  if (!portalDb) loadPortalDb();
  const hub = loadSchoolHub(isCodeStr ? code : accountOrCode);
  const primaryList = (portalDb.accounts || []).filter(a =>
    a && a.id !== 'acc_demo' && getSchoolCodeForAccount(a) === code
  );
  const subList = Array.isArray(hub.managedAccounts) ? hub.managedAccounts : [];
  const merged = [];
  const seen = new Set();
  [...subList, ...primaryList].forEach(acc => {
    if (!acc || !acc.id || seen.has(acc.id)) return;
    seen.add(acc.id);
    merged.push(acc);
  });
  return merged;
}

function getSchoolTeacherPortalUrl(schoolCode = getSchoolCodeForAccount()) {
  const code = encodeURIComponent(schoolCode || 'SEKOLAH-DEMO-2026');
  try {
    if (window.location && /^https?:$/i.test(window.location.protocol || '')) {
      const base = `${window.location.origin}${window.location.pathname}`;
      return `${base}?portal=guru-sekolah&school=${code}`;
    }
    if (window.location && window.location.href) {
      const clean = window.location.href.split('?')[0].split('#')[0];
      return `${clean}?portal=guru-sekolah&school=${code}`;
    }
  } catch (e) {}
  return `?portal=guru-sekolah&school=${code}`;
}

function copySchoolTeacherPortalLink() {
  const url = getSchoolTeacherPortalUrl();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url)
      .then(() => showToast('Link Portal Guru berhasil disalin! Bagikan ke guru di sekolah Anda.', 'success'))
      .catch(() => fallbackCopyText(url, 'Link Portal Guru'));
  } else {
    fallbackCopyText(url, 'Link Portal Guru');
  }
}

function shareSchoolTeacherPortalLinkWa() {
  const hub = loadSchoolHub();
  const schoolName = hub.schoolProfile?.schoolName || activeAccount?.schoolName || 'Sekolah';
  const url = getSchoolTeacherPortalUrl();
  const msg = `Assalamu'alaikum / Selamat pagi Bapak/Ibu Guru *${schoolName}*,\n\nBerikut *Link Login Portal Guru* Aplikasi Administrasi Guru sekolah kita:\n${url}\n\nSilakan masuk menggunakan *Nama Guru* dan *Kata Sandi* yang telah dibuatkan oleh Admin Sekolah. Terima kasih.`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
}

function openSchoolTeacherPortalLinkPreview() {
  const code = getSchoolCodeForAccount();
  if (typeof openDedicatedSchoolTeacherLogin === 'function') {
    openDedicatedSchoolTeacherLogin(code);
  }
}

function renderSchoolTeacherLinkCard() {
  const code = getSchoolCodeForAccount();
  const linkUrl = getSchoolTeacherPortalUrl(code);
  return `
    <div class="card school-teacher-link-card">
      <div class="card-body">
        <div class="school-link-header">
          <div>
            <span class="badge badge-teal" style="margin-bottom:5px;">Link Khusus Login Guru Sekolah</span>
            <h4 style="margin:0;font-size:15.5px;">Link Portal Guru (${escapeHtml(code)})</h4>
            <p class="text-muted" style="margin:4px 0 0;font-size:12.5px;">
              Bagikan link ini kepada para guru di sekolah Anda. Guru masuk lewat link ini menggunakan <strong>Nama Guru</strong> &amp; <strong>Kata Sandi</strong> yang Anda buat di tabel bawah.
            </p>
          </div>
          <div class="row" style="gap:7px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" onclick="copySchoolTeacherPortalLink()">${icon('copy')} Salin Link Guru</button>
            <button type="button" class="btn btn-wa btn-sm" onclick="shareSchoolTeacherPortalLinkWa()">${icon('wa')} Bagikan ke WA</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="openSchoolTeacherPortalLinkPreview()">${icon('users')} Buka Portal Guru →</button>
          </div>
        </div>
        <div class="school-link-url-box">
          <input type="text" class="input input-sm" readonly value="${escapeHtml(linkUrl)}" onclick="this.select()" />
        </div>
      </div>
    </div>
  `;
}

function renderSchoolAdminDashboardView() {
  const hub = loadSchoolHub();
  const sp = hub.schoolProfile;
  const accounts = getSchoolManagedAccounts();
  const teacherAccounts = accounts.filter(a => getAccountPortalRole(a) === 'guru');
  const kepsekAccounts = accounts.filter(a => getAccountPortalRole(a) === 'kepsek');
  const activeCount = accounts.filter(a => a.status === 'Aktif').length;
  const quota = getSchoolQuotaLimit();
  const totalSchoolStudents = getSchoolAggregatedStudents().length;

  return `
    <div class="stack">
      <div class="hero-banner school-hero-admin">
        <div class="hero-banner-identity">
          <div class="hero-teacher-avatar" style="background:rgba(255,255,255,0.18);"><span>AD</span></div>
          <div>
            <span class="badge" style="background:rgba(255,255,255,0.2);color:#fff;margin-bottom:6px;">PORTAL ADMIN SEKOLAH • MANAJEMEN INSTANSI</span>
            <h2>${escapeHtml(sp.schoolName || activeAccount?.schoolName || 'Admin Sekolah')}</h2>
            <p>Buat data login (Nama Guru &amp; Password), bagikan Link Portal Guru, dan pantau Data Siswa otomatis dari Portal Guru.</p>
          </div>
        </div>
        <div class="hero-actions">
          <button class="btn btn-white" onclick="openSchoolCreateAccountModal('guru')">${icon('plus')} Tambah Akun Guru</button>
          <button class="btn btn-light" onclick="navigateTo('sadmin-students')">${icon('users')} Data Siswa (${totalSchoolStudents})</button>
        </div>
      </div>

      ${renderSchoolTeacherLinkCard()}

      <div class="grid-4">
        <div class="stat-card">
          <div>
            <div class="stat-label">Kuota Guru Terpakai</div>
            <div class="stat-value">${teacherAccounts.length} / ${quota}</div>
            <div class="stat-desc">Sisa ${Math.max(0, quota - teacherAccounts.length)} slot guru</div>
          </div>
          <div class="stat-icon teal">${ICONS.users}</div>
        </div>
        <div class="stat-card" style="cursor:pointer;" onclick="navigateTo('sadmin-students')" title="Klik untuk melihat seluruh data siswa dari Portal Guru">
          <div>
            <div class="stat-label">Data Siswa Terdata</div>
            <div class="stat-value" style="color:var(--primary);">${totalSchoolStudents}</div>
            <div class="stat-desc">Otomatis dari Portal Guru →</div>
          </div>
          <div class="stat-icon indigo">${ICONS.users}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Total Akun Aktif</div>
            <div class="stat-value" style="color:var(--success);">${activeCount}</div>
            <div class="stat-desc">${kepsekAccounts.length} Kepsek • ${accounts.length} total akun</div>
          </div>
          <div class="stat-icon green">${ICONS.checkSquare}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Kode Instansi Sekolah</div>
            <div class="stat-value" style="font-size:17px;">${escapeHtml(getSchoolCodeForAccount())}</div>
            <div class="stat-desc">${escapeHtml(activeAccount?.packageName || 'Paket Sekolah')}</div>
          </div>
          <div class="stat-icon amber">${ICONS.award}</div>
        </div>
      </div>

      ${renderSchoolAdminAccountsCard(accounts)}
    </div>
  `;
}

function renderSchoolAdminAccountsView() {
  const accounts = getSchoolManagedAccounts();
  return `<div class="stack">${renderSchoolTeacherLinkCard()}${renderSchoolAdminAccountsCard(accounts)}</div>`;
}

/* ============================================================================
   MENU DATA SISWA SEKOLAH (OTOMATIS SINKRON LENGKAP DARI PORTAL GURU)
   ============================================================================ */
async function refreshSchoolAdminStudentsFromCloud() {
  const code = getSchoolCodeForAccount();
  showToast('Menyegarkan data siswa terbaru dari seluruh Portal Guru...', 'info');
  await syncAllSchoolStudentsFromCloud(code);
  renderCurrentView();
  showToast('Data siswa sekolah berhasil disegarkan!', 'success');
}

function renderSchoolAdminStudentsView() {
  const allStudents = getSchoolAggregatedStudents();
  const q = (window.schoolPortalState.studentSearch || '').toLowerCase().trim();
  const tFilter = window.schoolPortalState.studentTeacherFilter || 'ALL';
  const cFilter = window.schoolPortalState.studentClassFilter || 'ALL';
  const gFilter = window.schoolPortalState.studentGenderFilter || 'ALL';

  const teacherOptions = [];
  const seenT = new Set();
  allStudents.forEach(s => {
    if (s._teacherId && !seenT.has(s._teacherId)) {
      seenT.add(s._teacherId);
      teacherOptions.push({ id: s._teacherId, name: s._teacherName, subject: s._teacherSubject });
    }
  });
  const classOptions = Array.from(new Set(allStudents.map(s => s.className).filter(Boolean))).sort();

  const filtered = allStudents.filter(s => {
    if (tFilter !== 'ALL' && s._teacherId !== tFilter) return false;
    if (cFilter !== 'ALL' && s.className !== cFilter) return false;
    if (gFilter !== 'ALL' && s.gender !== gFilter) return false;
    if (q) {
      const hay = `${s.name} ${s.nis} ${s.nisn} ${s.className} ${s.parentName} ${s.parentWa} ${s.address} ${s.specialNote} ${s._teacherName} ${s._teacherSubject}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const maleCount = allStudents.filter(s => s.gender === 'L').length;
  const femaleCount = allStudents.filter(s => s.gender === 'P').length;
  const waCount = allStudents.filter(s => typeof normalizeWaNumber === 'function' && normalizeWaNumber(s.parentWa)).length;

  return `
    <div class="stack">
      <div class="alert alert-success" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <strong>Sinkronisasi Otomatis &amp; Input Admin:</strong> Data siswa yang diisi para guru di Portal Guru otomatis terdata di sini, dan <strong>Admin Sekolah</strong> juga dapat menambah, mengedit, menghapus, atau mengimpor Excel data siswa langsung dari halaman ini.
        </div>
        <button type="button" class="btn btn-outline btn-xs" onclick="refreshSchoolAdminStudentsFromCloud()">↻ Segarkan Data</button>
      </div>

      <div class="grid-4">
        <div class="stat-card">
          <div>
            <div class="stat-label">Total Siswa Terdata</div>
            <div class="stat-value">${allStudents.length}</div>
            <div class="stat-desc">Dari ${teacherOptions.length} guru penginput</div>
          </div>
          <div class="stat-icon teal">${ICONS.users}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Laki-laki / Perempuan</div>
            <div class="stat-value" style="font-size:20px;">${maleCount} L / ${femaleCount} P</div>
            <div class="stat-desc">Komposisi jenis kelamin</div>
          </div>
          <div class="stat-icon indigo">${ICONS.users}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">WA Orang Tua Terhubung</div>
            <div class="stat-value" style="color:var(--success);">${waCount}</div>
            <div class="stat-desc">Dari ${allStudents.length} siswa terdata</div>
          </div>
          <div class="stat-icon green">${ICONS.wa}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Total Rombel / Kelas</div>
            <div class="stat-value">${classOptions.length}</div>
            <div class="stat-desc">${classOptions.slice(0, 3).join(', ') || 'Belum ada kelas'}</div>
          </div>
          <div class="stat-icon amber">${ICONS.school}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Daftar Lengkap Data Siswa Sekolah</h3>
            <p class="card-subtitle">Menampilkan ${filtered.length} dari ${allStudents.length} siswa (dari Portal Guru &amp; Admin Sekolah)</p>
          </div>
          <div class="row" style="gap:7px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="downloadStudentTemplateExcel()">${icon('download')} Template Excel</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="triggerSchoolAdminImportStudentsExcel()">${icon('upload')} Import Excel</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="printSchoolStudentsReport()">${icon('printer')} Cetak A4</button>
            <button type="button" class="btn btn-excel btn-sm" onclick="exportSchoolStudentsToExcel()">${icon('sheet')} Export Excel</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="openSchoolAdminStudentModal()">${icon('plus')} Tambah Siswa</button>
          </div>
        </div>
        <div class="card-body">
          <input id="sadmin-import-student-input" type="file" accept=".xlsx,.xls,.csv" style="display:none;" onchange="handleSchoolAdminImportStudentsFile(event)" />
          <div class="toolbar">
            <div class="toolbar-group" style="flex:1;min-width:220px;">
              <input type="text" class="input input-sm" style="max-width:280px;" placeholder="Cari nama siswa, NIS, ortu, WA, guru..." value="${escapeHtml(window.schoolPortalState.studentSearch)}" oninput="window.schoolPortalState.studentSearch=this.value; renderCurrentView();" />
              <select class="select select-sm" style="width:auto;" onchange="window.schoolPortalState.studentTeacherFilter=this.value; renderCurrentView();">
                <option value="ALL" ${tFilter === 'ALL' ? 'selected' : ''}>Semua Penginput (${teacherOptions.length})</option>
                ${teacherOptions.map(t => `<option value="${escapeHtml(t.id)}" ${tFilter === t.id ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}
              </select>
              <select class="select select-sm" style="width:auto;" onchange="window.schoolPortalState.studentClassFilter=this.value; renderCurrentView();">
                <option value="ALL" ${cFilter === 'ALL' ? 'selected' : ''}>Semua Kelas</option>
                ${classOptions.map(c => `<option value="${escapeHtml(c)}" ${cFilter === c ? 'selected' : ''}>Kelas ${escapeHtml(c)}</option>`).join('')}
              </select>
              <select class="select select-sm" style="width:auto;" onchange="window.schoolPortalState.studentGenderFilter=this.value; renderCurrentView();">
                <option value="ALL" ${gFilter === 'ALL' ? 'selected' : ''}>L / P</option>
                <option value="L" ${gFilter === 'L' ? 'selected' : ''}>Laki-laki (L)</option>
                <option value="P" ${gFilter === 'P' ? 'selected' : ''}>Perempuan (P)</option>
              </select>
            </div>
          </div>

          ${filtered.length === 0 ? `
            <div class="empty-state">
              <h4>${allStudents.length === 0 ? 'Belum ada data siswa terdata' : 'Tidak ada data siswa yang cocok dengan filter'}</h4>
              <p>${allStudents.length === 0 ? 'Tambahkan siswa langsung dari tombol di bawah, impor dari Excel, atau tunggu guru mengisi di Portal Guru.' : 'Ubah kata kunci pencarian atau filter kelas / penginput di atas.'}</p>
              ${allStudents.length === 0 ? `<button type="button" class="btn btn-primary btn-sm" onclick="openSchoolAdminStudentModal()">${icon('plus')} Tambah Siswa Pertama</button>` : ''}
            </div>
          ` : `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th style="width:40px;" class="text-center">No</th>
                    <th>NIS / NISN</th>
                    <th>Nama Lengkap Siswa</th>
                    <th>Kelas</th>
                    <th class="text-center">L/P</th>
                    <th>Orang Tua / Wali &amp; Alamat</th>
                    <th>No. WA Ortu</th>
                    <th>Diinput Oleh</th>
                    <th class="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.map((s, idx) => {
                    const waNum = typeof normalizeWaNumber === 'function' ? normalizeWaNumber(s.parentWa) : '';
                    const initials = typeof getStudentInitials === 'function' ? getStudentInitials(s.name) : 'SW';
                    return `
                      <tr>
                        <td class="text-center text-muted">${idx + 1}</td>
                        <td class="font-mono" style="font-size:12px;">
                          <div>${escapeHtml(s.nis || '-')}</div>
                          <div class="text-muted">${escapeHtml(s.nisn || '')}</div>
                        </td>
                        <td>
                          <div class="student-cell">
                            <div class="student-avatar ${s.gender === 'P' ? 'female' : 'male'}" style="cursor:pointer;" onclick="openSchoolAdminStudentModal('${escapeHtml(s._teacherId)}', '${escapeHtml(s.id)}')" title="Klik untuk edit data & foto siswa">
                              ${s.photo ? `<img src="${escapeHtml(s.photo)}" alt="Foto ${escapeHtml(s.name)}" />` : `<span>${escapeHtml(initials)}</span>`}
                            </div>
                            <div class="student-cell-info">
                              <div class="font-bold">${escapeHtml(s.name)}</div>
                              ${s.specialNote ? `<div class="text-muted" style="font-size:11.5px;">${escapeHtml(s.specialNote)}</div>` : ''}
                            </div>
                          </div>
                        </td>
                        <td><span class="badge badge-teal">${escapeHtml(s.className || '-')}</span></td>
                        <td class="text-center"><span class="badge ${s.gender === 'L' ? 'badge-info' : 'badge-indigo'}">${escapeHtml(s.gender || '-')}</span></td>
                        <td>
                          <div class="font-bold" style="font-size:12.5px;">${escapeHtml(s.parentName || '-')}</div>
                          <div class="text-muted" style="font-size:11.5px;">${escapeHtml(s.address || '-')}</div>
                        </td>
                        <td>
                          ${waNum ? `
                            <div class="font-mono" style="font-size:12px;margin-bottom:4px;">${escapeHtml(typeof formatWaDisplay === 'function' ? formatWaDisplay(s.parentWa) : s.parentWa)}</div>
                            <a href="${escapeHtml(buildWaLink(s.parentWa, `Assalamu'alaikum Bapak/Ibu ${s.parentName || 'Wali Murid'} dari ananda ${s.name} (Kelas ${s.className || '-'}),`))}" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-xs">${icon('wa')} Chat WA</a>
                          ` : '<span class="badge badge-danger">Belum ada WA</span>'}
                        </td>
                        <td>
                          <div style="font-size:12.5px;font-weight:600;">${escapeHtml(s._teacherName || '-')}</div>
                          <div class="text-muted" style="font-size:11px;">${escapeHtml(s._teacherSubject || '')}</div>
                        </td>
                        <td class="text-right" style="white-space:nowrap;">
                          <div class="row" style="justify-content:flex-end;gap:4px;">
                            <button type="button" class="btn btn-outline btn-xs" onclick="openSchoolAdminStudentDetailModal('${escapeHtml(s._teacherId)}', '${escapeHtml(s.id)}')" title="Lihat Biodata">Lihat</button>
                            <button type="button" class="btn btn-outline btn-xs" onclick="openSchoolAdminStudentModal('${escapeHtml(s._teacherId)}', '${escapeHtml(s.id)}')" title="Edit Data Siswa">${icon('edit')}</button>
                            <button type="button" class="btn btn-danger-soft btn-xs" onclick="deleteSchoolAdminStudent('${escapeHtml(s._teacherId)}', '${escapeHtml(s.id)}')" title="Hapus Data Siswa">${icon('trash')}</button>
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
  `;
}

const ADMIN_SCHOOL_STUDENT_BUCKET_ID = '__ADMIN_SEKOLAH__';

function getSchoolAdminStudentBucketList(hub, ownerId) {
  hub.teacherStudentsByTeacherId = hub.teacherStudentsByTeacherId || {};
  const existingSnap = hub.teacherStudentsByTeacherId[ownerId];
  if (existingSnap && Array.isArray(existingSnap.students)) {
    return existingSnap.students.map(s => ({ ...s }));
  }
  if (typeof isDemoMode === 'function' && isDemoMode()) {
    const sample = (hub.sampleTeachers || []).find(t => t.id === ownerId);
    if (sample && Array.isArray(sample.students)) return sample.students.map(s => ({ ...s }));
  }
  const teacherAcc = getSchoolManagedAccounts().find(a => a.id === ownerId);
  if (teacherAcc && typeof getStorageKeyForAccount === 'function') {
    try {
      const raw = localStorage.getItem(getStorageKeyForAccount(teacherAcc));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.students)) return parsed.students.map(s => ({ ...s }));
      }
    } catch (e) {}
  }
  return [];
}

async function persistSchoolAdminStudentBucket(schoolCode, hub, ownerId, studentsList) {
  const isDemo = typeof isDemoMode === 'function' && isDemoMode();
  const teacherAcc = getSchoolManagedAccounts().find(a => a.id === ownerId);
  const ownerName = ownerId === ADMIN_SCHOOL_STUDENT_BUCKET_ID
    ? (activeAccount?.teacherName || 'Admin Sekolah')
    : (teacherAcc?.teacherName || hub.teacherStudentsByTeacherId?.[ownerId]?.teacherName || 'Guru Sekolah');
  const ownerSubject = ownerId === ADMIN_SCHOOL_STUDENT_BUCKET_ID
    ? 'Admin Sekolah'
    : (teacherAcc?.mainSubject || hub.teacherStudentsByTeacherId?.[ownerId]?.teacherSubject || 'Umum');

  const cleanList = (studentsList || [])
    .map(sanitizeStudentForSchoolSync)
    .filter(Boolean)
    .sort((a, b) => String(a?.name || '').trim().localeCompare(String(b?.name || '').trim(), 'id', { sensitivity: 'base', numeric: true }));
  const prevSnap = hub.teacherStudentsByTeacherId?.[ownerId] || {};
  const snapshot = {
    schoolCode,
    teacherId: ownerId,
    teacherName: ownerName,
    teacherSubject: ownerSubject,
    teacherProfile: prevSnap.teacherProfile || null,
    students: cleanList,
    reportsByStudentId: prevSnap.reportsByStudentId || {},
    competencyTargets: prevSnap.competencyTargets || {},
    teachingMaterials: prevSnap.teachingMaterials || [],
    journals: prevSnap.journals || [],
    updatedAt: new Date().toISOString()
  };

  hub.teacherStudentsByTeacherId = hub.teacherStudentsByTeacherId || {};
  hub.teacherStudentsByTeacherId[ownerId] = snapshot;

  if (isDemo) {
    const sample = (hub.sampleTeachers || []).find(t => t.id === ownerId);
    if (sample) {
      sample.students = cleanList;
      sample.classes = Array.from(new Set(cleanList.map(s => s.className).filter(Boolean))).sort();
    }
    saveSchoolHub(hub, schoolCode);
    return true;
  }

  saveSchoolHub(hub, schoolCode);

  // Jika data milik guru tertentu dan state lokal guru tsb ada di browser ini, ikut sinkronkan langsung
  if (teacherAcc && typeof getStorageKeyForAccount === 'function') {
    try {
      const storageKey = getStorageKeyForAccount(teacherAcc);
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        parsed.students = cleanList;
        localStorage.setItem(storageKey, JSON.stringify(parsed));
      }
    } catch (e) {}
  }

  if (schoolCode !== 'SEKOLAH-DEMO-2026' && typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured() && window.SiAdminCloud?.saveSchoolTeacherStudents) {
    try {
      await window.SiAdminCloud.saveSchoolTeacherStudents(schoolCode, ownerId, snapshot);
    } catch (err) {
      console.warn('Gagal sinkron data siswa dari Admin Sekolah ke Cloud:', err);
    }
  }
  return true;
}

function openSchoolAdminStudentModal(ownerId = '', studentId = '') {
  const existing = (ownerId && studentId)
    ? getSchoolAggregatedStudents().find(s => s._teacherId === ownerId && s.id === studentId)
    : null;
  const allStudents = getSchoolAggregatedStudents();
  const defaultClass = allStudents[0]?.className || 'VII-A';
  const st = existing || {
    nis: '', nisn: '', name: '', className: defaultClass,
    gender: 'L', birthInfo: '', parentName: '', parentWa: '', address: '', specialNote: '', photo: ''
  };
  const teachers = getSchoolManagedAccounts().filter(a => getAccountPortalRole(a) === 'guru');
  const selectedOwnerId = existing ? existing._teacherId : ADMIN_SCHOOL_STUDENT_BUCKET_ID;

  window.studentModalPhotoDraft = st.photo || '';
  const initials = typeof getStudentInitials === 'function' ? getStudentInitials(st.name || 'Siswa') : 'SW';

  openModal({
    title: existing ? `Edit Data Siswa — ${existing.name}` : 'Tambah Data Siswa Sekolah',
    wide: true,
    bodyHtml: `
      <form id="sadmin-student-modal-form" class="form-grid" onsubmit="saveSchoolAdminStudentModal(event, '${escapeHtml(existing ? existing._teacherId : '')}', '${escapeHtml(existing ? existing.id : '')}')">
        <!-- Upload Foto Profil Siswa -->
        <div class="form-group full">
          <div class="teacher-photo-uploader">
            <div id="stu-photo-preview" class="teacher-photo-preview">
              ${window.studentModalPhotoDraft
                ? `<img src="${escapeHtml(window.studentModalPhotoDraft)}" alt="Foto Siswa" />`
                : `<span>${escapeHtml(initials)}</span>`}
            </div>
            <div class="teacher-photo-info">
              <div class="teacher-photo-title">Foto Profil Siswa</div>
              <div class="teacher-photo-hint">JPG, PNG, atau WebP • otomatis dipotong persegi rapi &amp; dikompres untuk tabel siswa dan absensi scan wajah</div>
              <div class="row" style="gap:8px;margin-top:9px;flex-wrap:wrap;">
                <button type="button" id="stu-photo-upload-btn" class="btn btn-outline btn-xs" onclick="document.getElementById('stu-photo-file').click()">
                  ${icon('upload')} ${window.studentModalPhotoDraft ? 'Ganti Foto' : 'Upload Foto Siswa'}
                </button>
                <button type="button" class="btn btn-primary btn-xs" onclick="startStudentModalCamera()">
                  ${icon('camera')} Ambil dari Kamera
                </button>
                <button type="button" id="stu-photo-remove-btn" class="btn btn-danger-soft btn-xs ${window.studentModalPhotoDraft ? '' : 'hidden'}" onclick="removeStudentModalPhoto()">
                  ${icon('trash')} Hapus Foto
                </button>
              </div>
              <input id="stu-photo-file" type="file" accept="image/jpeg,image/png,image/webp" style="display:none;" onchange="handleStudentPhotoUpload(event)" />
            </div>
          </div>
          <div id="stu-cam-box" class="stu-cam-box hidden">
            <video id="stu-cam-video" autoplay muted playsinline></video>
            <div class="row" style="justify-content:center;gap:8px;margin-top:8px;">
              <button type="button" class="btn btn-primary btn-xs" onclick="captureStudentModalCamera()">${icon('camera')} Jepret Foto Wajah</button>
              <button type="button" class="btn btn-outline btn-xs" onclick="stopStudentModalCamera()">Batal Kamera</button>
            </div>
          </div>
        </div>

        <div class="form-group full">
          <label class="form-label" for="sadmin-stu-owner">Dicatat Atas Nama (Admin Sekolah / Guru)</label>
          <select id="sadmin-stu-owner" class="select">
            <option value="${ADMIN_SCHOOL_STUDENT_BUCKET_ID}" ${selectedOwnerId === ADMIN_SCHOOL_STUDENT_BUCKET_ID ? 'selected' : ''}>Admin Sekolah (Data Induk Sekolah)</option>
            ${teachers.map(t => `<option value="${escapeHtml(t.id)}" ${selectedOwnerId === t.id ? 'selected' : ''}>Guru: ${escapeHtml(t.teacherName)} (${escapeHtml(t.mainSubject || 'Umum')})</option>`).join('')}
          </select>
        </div>

        <div class="form-group full">
          <label class="form-label" for="stu-name">Nama Lengkap Siswa *</label>
          <input id="stu-name" class="input" required value="${escapeHtml(st.name)}" placeholder="Contoh: Aisyah Putri Ramadhani" oninput="refreshStudentModalPhotoPreview()" />
        </div>
        <div class="form-group">
          <label class="form-label" for="stu-nis">NIS (Nomor Induk Siswa)</label>
          <input id="stu-nis" class="input" value="${escapeHtml(st.nis)}" placeholder="24011" />
        </div>
        <div class="form-group">
          <label class="form-label" for="stu-nisn">NISN</label>
          <input id="stu-nisn" class="input" value="${escapeHtml(st.nisn)}" placeholder="0123456789" />
        </div>
        <div class="form-group">
          <label class="form-label" for="stu-class">Kelas *</label>
          <input id="stu-class" class="input" required value="${escapeHtml(st.className)}" placeholder="Contoh: VII-A / X-IPA-1 / 5B" />
        </div>
        <div class="form-group">
          <label class="form-label" for="stu-gender">Jenis Kelamin</label>
          <select id="stu-gender" class="select">
            <option value="L" ${st.gender === 'L' ? 'selected' : ''}>Laki-laki (L)</option>
            <option value="P" ${st.gender === 'P' ? 'selected' : ''}>Perempuan (P)</option>
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label" for="stu-birth">Tempat, Tanggal Lahir</label>
          <input id="stu-birth" class="input" value="${escapeHtml(st.birthInfo || '')}" placeholder="Bandung, 12 Mei 2013" />
        </div>
        <div class="form-group">
          <label class="form-label" for="stu-parentName">Nama Orang Tua / Wali *</label>
          <input id="stu-parentName" class="input" required value="${escapeHtml(st.parentName)}" placeholder="Bpk. Hendra Wijaya / Ibu Ratna" />
        </div>
        <div class="form-group">
          <label class="form-label" for="stu-parentWa">Nomor WhatsApp Orang Tua *</label>
          <input id="stu-parentWa" class="input" required value="${escapeHtml(st.parentWa)}" placeholder="081234567890 atau 6281234567890" />
          <span class="form-hint">Otomatis diformat agar langsung terhubung ke WhatsApp wali murid.</span>
        </div>
        <div class="form-group full">
          <label class="form-label" for="stu-address">Alamat Rumah</label>
          <input id="stu-address" class="input" value="${escapeHtml(st.address)}" placeholder="Jl. Melati No. 12..." />
        </div>
        <div class="form-group full">
          <label class="form-label" for="stu-note">Catatan Khusus Siswa (Opsional)</label>
          <textarea id="stu-note" class="textarea" rows="2" placeholder="Misal: Alergi, minat bakat, catatan kesehatan, atau karakter belajar...">${escapeHtml(st.specialNote)}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="sadmin-student-modal-form" class="btn btn-primary">${existing ? 'Simpan Perubahan' : 'Tambahkan Siswa'}</button>
    `
  });
}

async function saveSchoolAdminStudentModal(e, oldOwnerId = '', studentId = '') {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const targetOwnerId = document.getElementById('sadmin-stu-owner')?.value || oldOwnerId || ADMIN_SCHOOL_STUDENT_BUCKET_ID;
  const payload = {
    nis: document.getElementById('stu-nis')?.value.trim() || '',
    nisn: document.getElementById('stu-nisn')?.value.trim() || '',
    name: document.getElementById('stu-name')?.value.trim() || '',
    className: document.getElementById('stu-class')?.value.trim() || '',
    gender: document.getElementById('stu-gender')?.value || 'L',
    birthInfo: document.getElementById('stu-birth')?.value.trim() || '',
    parentName: document.getElementById('stu-parentName')?.value.trim() || '',
    parentWa: document.getElementById('stu-parentWa')?.value.trim() || '',
    address: document.getElementById('stu-address')?.value.trim() || '',
    specialNote: document.getElementById('stu-note')?.value.trim() || '',
    photo: window.studentModalPhotoDraft || ''
  };

  if (!payload.name || !payload.className) {
    showToast('Nama Lengkap Siswa dan Kelas wajib diisi.', 'error');
    return;
  }

  const schoolCode = getSchoolCodeForAccount();
  const hub = loadSchoolHub(schoolCode);

  if (studentId && oldOwnerId && oldOwnerId !== targetOwnerId) {
    // Pindahkan siswa dari pemilik lama ke pemilik baru
    const oldList = getSchoolAdminStudentBucketList(hub, oldOwnerId).filter(s => s.id !== studentId);
    await persistSchoolAdminStudentBucket(schoolCode, hub, oldOwnerId, oldList);
    const targetList = getSchoolAdminStudentBucketList(hub, targetOwnerId);
    targetList.push({ id: studentId, ...payload });
    await persistSchoolAdminStudentBucket(schoolCode, hub, targetOwnerId, targetList);
    showToast(`Data siswa ${payload.name} diperbarui.`, 'success');
  } else if (studentId) {
    const owner = oldOwnerId || targetOwnerId;
    const list = getSchoolAdminStudentBucketList(hub, owner);
    const idx = list.findIndex(s => s.id === studentId);
    if (idx !== -1) list[idx] = { ...list[idx], ...payload };
    else list.push({ id: studentId, ...payload });
    await persistSchoolAdminStudentBucket(schoolCode, hub, owner, list);
    showToast(`Data siswa ${payload.name} berhasil diperbarui.`, 'success');
  } else {
    const list = getSchoolAdminStudentBucketList(hub, targetOwnerId);
    list.push({ id: generateId('stu'), ...payload });
    await persistSchoolAdminStudentBucket(schoolCode, hub, targetOwnerId, list);
    showToast(`Siswa ${payload.name} berhasil ditambahkan ke Data Siswa Sekolah!`, 'success');
  }

  closeModal();
  renderCurrentView();
}

function deleteSchoolAdminStudent(ownerId, studentId) {
  const stu = getSchoolAggregatedStudents().find(s => s._teacherId === ownerId && s.id === studentId);
  if (!stu) return;
  confirmAction(
    'Hapus Data Siswa Sekolah',
    `Yakin ingin menghapus data siswa "${stu.name}" (Kelas ${stu.className || '-'})?`,
    async () => {
      const schoolCode = getSchoolCodeForAccount();
      const hub = loadSchoolHub(schoolCode);
      const nextList = getSchoolAdminStudentBucketList(hub, ownerId).filter(s => s.id !== studentId);
      await persistSchoolAdminStudentBucket(schoolCode, hub, ownerId, nextList);
      showToast(`Data siswa ${stu.name} telah dihapus.`, 'info');
      renderCurrentView();
    },
    'Hapus Permanen',
    true
  );
}

function triggerSchoolAdminImportStudentsExcel() {
  const input = document.getElementById('sadmin-import-student-input');
  if (input) input.click();
}

function handleSchoolAdminImportStudentsFile(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  if (typeof XLSX === 'undefined') {
    showToast('Library Excel belum siap.', 'error');
    return;
  }
  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const wb = XLSX.read(data, { type: 'array' });
      const sheetName = wb.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
      if (!rows.length) {
        showToast('File Excel kosong atau format tidak dikenali.', 'error');
        return;
      }

      const schoolCode = getSchoolCodeForAccount();
      const hub = loadSchoolHub(schoolCode);
      const list = getSchoolAdminStudentBucketList(hub, ADMIN_SCHOOL_STUDENT_BUCKET_ID);
      let added = 0;

      rows.forEach(r => {
        const pick = (...keys) => {
          for (const k of keys) {
            const matchKey = Object.keys(r).find(rk => rk.toLowerCase().trim() === k.toLowerCase());
            if (matchKey !== undefined && String(r[matchKey]).trim() !== '') return String(r[matchKey]).trim();
          }
          return '';
        };
        const name = pick('Nama Lengkap Siswa', 'Nama Lengkap', 'Nama Siswa', 'Nama');
        if (!name) return;
        const genderRaw = pick('L/P', 'Jenis Kelamin', 'Gender').toUpperCase();
        const gender = genderRaw.startsWith('P') ? 'P' : 'L';
        list.push({
          id: generateId('stu'),
          nis: pick('NIS'),
          nisn: pick('NISN'),
          name,
          className: pick('Kelas') || 'VII-A',
          gender,
          birthInfo: pick('Tempat, Tanggal Lahir', 'TTL'),
          parentName: pick('Nama Orang Tua / Wali', 'Nama Orang Tua', 'Orang Tua', 'Wali'),
          parentWa: pick('No. WA Orang Tua', 'Nomor WA Orang Tua', 'WA Ortu', 'No WA', 'WhatsApp'),
          address: pick('Alamat', 'Alamat Rumah'),
          specialNote: pick('Catatan Khusus', 'Catatan'),
          photo: ''
        });
        added++;
      });

      if (added === 0) {
        showToast('Tidak ditemukan baris siswa yang valid. Pastikan kolom "Nama Lengkap Siswa" terisi.', 'error');
        return;
      }

      await persistSchoolAdminStudentBucket(schoolCode, hub, ADMIN_SCHOOL_STUDENT_BUCKET_ID, list);
      showToast(`${added} siswa berhasil diimpor ke Data Siswa Sekolah!`, 'success');
      renderCurrentView();
    } catch (err) {
      showToast(`Gagal impor file Excel: ${err.message}`, 'error');
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsArrayBuffer(file);
}

function openSchoolAdminStudentDetailModal(teacherId, studentId) {
  const stu = getSchoolAggregatedStudents().find(s => s._teacherId === teacherId && s.id === studentId);
  if (!stu) return;
  const initials = typeof getStudentInitials === 'function' ? getStudentInitials(stu.name) : 'SW';
  const waNum = typeof normalizeWaNumber === 'function' ? normalizeWaNumber(stu.parentWa) : '';

  openModal({
    title: `Biodata Lengkap Siswa — ${stu.name}`,
    bodyHtml: `
      <div class="stack" style="gap:14px;">
        <div class="row" style="gap:14px;align-items:center;">
          <div class="student-avatar ${stu.gender === 'P' ? 'female' : 'male'}" style="width:68px;height:68px;font-size:22px;">
            ${stu.photo ? `<img src="${escapeHtml(stu.photo)}" alt="Foto ${escapeHtml(stu.name)}" />` : `<span>${escapeHtml(initials)}</span>`}
          </div>
          <div>
            <h3 style="margin:0 0 4px;">${escapeHtml(stu.name)}</h3>
            <div class="row" style="gap:6px;flex-wrap:wrap;">
              <span class="badge badge-teal">Kelas ${escapeHtml(stu.className || '-')}</span>
              <span class="badge ${stu.gender === 'L' ? 'badge-info' : 'badge-indigo'}">${stu.gender === 'L' ? 'Laki-laki' : (stu.gender === 'P' ? 'Perempuan' : '-')}</span>
              <span class="badge badge-neutral">Guru: ${escapeHtml(stu._teacherName || '-')}</span>
            </div>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <tbody>
              <tr><th>NIS</th><td class="font-mono">${escapeHtml(stu.nis || '-')}</td></tr>
              <tr><th>NISN</th><td class="font-mono">${escapeHtml(stu.nisn || '-')}</td></tr>
              <tr><th>Tempat, Tanggal Lahir</th><td>${escapeHtml(stu.birthInfo || '-')}</td></tr>
              <tr><th>Nama Orang Tua / Wali</th><td>${escapeHtml(stu.parentName || '-')}</td></tr>
              <tr><th>Nomor WA Orang Tua</th><td class="font-mono">${escapeHtml(stu.parentWa || '-')}</td></tr>
              <tr><th>Alamat Lengkap</th><td>${escapeHtml(stu.address || '-')}</td></tr>
              <tr><th>Catatan Khusus</th><td>${escapeHtml(stu.specialNote || '-')}</td></tr>
              <tr><th>Sumber Data (Portal Guru)</th><td><strong>${escapeHtml(stu._teacherName || '-')}</strong> (${escapeHtml(stu._teacherSubject || '-')})</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `,
    footerHtml: `
      ${waNum ? `<a href="${escapeHtml(buildWaLink(stu.parentWa, `Halo Bapak/Ibu ${stu.parentName || 'Wali Murid'} dari ${stu.name},`))}" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-sm">${icon('wa')} Hubungi WA Ortu</a>` : ''}
      <button type="button" class="btn btn-primary btn-sm" onclick="closeModal()">Tutup</button>
    `
  });
}

function exportSchoolStudentsToExcel() {
  if (typeof XLSX === 'undefined') {
    showToast('Library Excel belum siap.', 'error');
    return;
  }
  const hub = loadSchoolHub();
  const students = getSchoolAggregatedStudents();
  if (students.length === 0) {
    showToast('Belum ada data siswa yang terdata dari Portal Guru.', 'error');
    return;
  }
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(students.map((s, i) => ({
    No: i + 1,
    NIS: s.nis || '-',
    NISN: s.nisn || '-',
    'Nama Lengkap Siswa': s.name || '-',
    Kelas: s.className || '-',
    'L/P': s.gender || '-',
    'Nama Orang Tua / Wali': s.parentName || '-',
    'No. WA Orang Tua': s.parentWa || '-',
    Alamat: s.address || '-',
    'Catatan Khusus': s.specialNote || '-',
    'Guru Penginput': s._teacherName || '-',
    'Mata Pelajaran Guru': s._teacherSubject || '-'
  })));
  XLSX.utils.book_append_sheet(wb, ws, 'Data Siswa Sekolah');
  const safeName = (hub.schoolProfile?.schoolName || 'Sekolah').replace(/[^a-zA-Z0-9]+/g, '_');
  XLSX.writeFile(wb, `Data_Siswa_${safeName}_${getTodayISO()}.xlsx`);
  showToast(`Data ${students.length} siswa sekolah berhasil diexport ke Excel!`, 'success');
}

function printSchoolStudentsReport() {
  const hub = loadSchoolHub();
  const sp = hub.schoolProfile;
  const students = getSchoolAggregatedStudents();
  const rows = students.map((s, i) => `
    <tr>
      <td class="text-center">${i + 1}</td>
      <td style="font-size:11px;">${escapeHtml(s.nis || '-')}${s.nisn ? `<br/>${escapeHtml(s.nisn)}` : ''}</td>
      <td><strong>${escapeHtml(s.name)}</strong>${s.specialNote ? `<br/><span style="font-size:10.5px;color:#475569;">${escapeHtml(s.specialNote)}</span>` : ''}</td>
      <td class="text-center">${escapeHtml(s.className || '-')}</td>
      <td class="text-center">${escapeHtml(s.gender || '-')}</td>
      <td>${escapeHtml(s.parentName || '-')}<br/><span style="font-size:10.5px;color:#475569;">${escapeHtml(s.address || '')}</span></td>
      <td style="font-size:11px;">${escapeHtml(s.parentWa || '-')}</td>
      <td style="font-size:11px;">${escapeHtml(s._teacherName || '-')}</td>
    </tr>
  `).join('');

  printDocumentHtml(`
    <div class="report-paper">
      <div class="kop-header">
        <div class="kop-school">${escapeHtml(sp.schoolName || 'SEKOLAH / MADRASAH')}</div>
        <div class="kop-sub">${escapeHtml(sp.schoolAddress || '')}${sp.schoolNpsn ? ` • NPSN: ${escapeHtml(sp.schoolNpsn)}` : ''}</div>
        <div class="kop-sub">Tahun Ajaran ${escapeHtml(sp.academicYear || '2026/2027')} • Semester ${escapeHtml(sp.semester || 'Ganjil')}</div>
      </div>
      <div class="report-title">DATA INDUK SISWA SEKOLAH (SINKRONISASI PORTAL GURU)</div>
      <table class="report-table">
        <thead>
          <tr><th>No</th><th>NIS / NISN</th><th>Nama Lengkap Siswa</th><th>Kelas</th><th>L/P</th><th>Orang Tua &amp; Alamat</th><th>No. WA Ortu</th><th>Guru Penginput</th></tr>
        </thead>
        <tbody>${rows || '<tr><td colspan="8" class="text-center">Belum ada data siswa terdata dari Portal Guru</td></tr>'}</tbody>
      </table>
      <div class="signature-grid">
        <div></div>
        <div></div>
        <div><div>${escapeHtml(sp.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Kepala Sekolah</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(sp.principalName || '...........................')}</div><div>NIP. ${escapeHtml(sp.principalNip || '-')}</div></div>
      </div>
    </div>
  `);
}

function renderSchoolAdminAccountsCard(accounts) {
  const q = (window.schoolPortalState.adminAccountSearch || '').toLowerCase().trim();
  const filtered = accounts.filter(a => {
    if (!q) return true;
    return `${a.teacherName} ${a.email} ${a.mainSubject} ${a.orderCode} ${a.portalRole}`.toLowerCase().includes(q);
  });

  const roleBadge = (acc) => {
    const r = getAccountPortalRole(acc);
    if (r === 'kepsek') return '<span class="badge badge-indigo">Kepala Sekolah</span>';
    if (r === 'admin_sekolah') return '<span class="badge badge-warning">Admin Sekolah</span>';
    const badges = [];
    if (acc.isSubjectTeacher !== false) badges.push('<span class="badge badge-teal">Guru Mapel</span>');
    if (acc.isHomeroomTeacher && acc.homeroomClass) {
      badges.push(`<span class="badge badge-indigo">Wali Kelas ${escapeHtml(acc.homeroomClass)}</span>`);
    }
    return badges.join(' ');
  };

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Daftar Akun Guru, Kepala Sekolah &amp; Admin</h3>
          <p class="card-subtitle">Tambahkan akun login untuk setiap guru di sekolah Anda, aktifkan/nonaktifkan, atau kirim akses ke WA guru</p>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap;">
          <input type="text" class="input input-sm" style="width:210px;" placeholder="Cari nama / email / mapel..." value="${escapeHtml(window.schoolPortalState.adminAccountSearch)}" oninput="window.schoolPortalState.adminAccountSearch=this.value; renderCurrentView();" />
          <button type="button" class="btn btn-primary btn-sm" onclick="openSchoolCreateAccountModal('guru')">${icon('plus')} Tambah Akun</button>
        </div>
      </div>
      <div class="card-body">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Nama Guru / Login &amp; Peran</th>
                <th>Password Login</th>
                <th>Mapel / Tugas</th>
                <th>Status</th>
                <th class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(a => `
                <tr>
                  <td>
                    <div class="font-bold">${escapeHtml(a.teacherName)}</div>
                    <div style="margin-top:3px;">${roleBadge(a)}</div>
                  </td>
                  <td>
                    <div>Password: <code class="code-pill">${escapeHtml(a.password)}</code></div>
                    <div class="text-muted" style="font-size:11.5px;margin-top:3px;">Kode: ${escapeHtml(a.orderCode)}${a.email ? ` • ${escapeHtml(a.email)}` : ''}</div>
                  </td>
                  <td>${escapeHtml(a.mainSubject || '-')}</td>
                  <td><span class="badge ${a.status === 'Aktif' ? 'badge-success' : 'badge-danger'}">${escapeHtml(a.status)}</span></td>
                  <td class="text-right" style="white-space:nowrap;">
                    <div class="row" style="justify-content:flex-end;gap:5px;">
                      <button type="button" class="btn btn-wa btn-xs" onclick="sendSchoolAccountWa('${escapeHtml(a.id)}')" title="Kirim Link Portal & Nama + Password ke WA">${icon('wa')}</button>
                      <button type="button" class="btn btn-outline btn-xs" onclick="openSchoolCreateAccountModal('${escapeHtml(getAccountPortalRole(a))}', '${escapeHtml(a.id)}')" title="Edit Nama / Password">${icon('edit')}</button>
                      ${a.id !== activeAccount?.id ? `
                        <button type="button" class="btn btn-outline btn-xs" onclick="toggleSchoolAccountStatus('${escapeHtml(a.id)}')">${a.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}</button>
                        <button type="button" class="btn btn-danger-soft btn-xs" onclick="deleteSchoolManagedAccount('${escapeHtml(a.id)}')" title="Hapus akun">${icon('trash')}</button>
                      ` : '<span class="badge badge-neutral">Akun Anda</span>'}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function toggleSchoolAccModalFields() {
  const role = document.getElementById('sacc-role')?.value || 'guru';
  const taskWrap = document.getElementById('sacc-guru-tasks-wrap');
  const wkCheck = document.getElementById('sacc-is-walikelas');
  const wkBox = document.getElementById('sacc-walikelas-box');
  if (taskWrap) taskWrap.classList.toggle('hidden', role !== 'guru');
  if (wkBox) wkBox.classList.toggle('hidden', role !== 'guru' || !wkCheck?.checked);
}

function openSchoolCreateAccountModal(defaultRole = 'guru', editAccId = null) {
  if (!portalDb) loadPortalDb();
  const existing = editAccId ? getSchoolManagedAccounts().find(a => a.id === editAccId) : null;
  const roleVal = existing ? getAccountPortalRole(existing) : defaultRole;
  const isMapelChecked = existing ? existing.isSubjectTeacher !== false : true;
  const isWaliChecked = Boolean(existing?.isHomeroomTeacher);
  const homeroomVal = existing?.homeroomClass || '';
  const rombels = getSchoolConfiguredClassRooms();
  const rombelOpts = rombels.length > 0
    ? Array.from(new Set([...(homeroomVal ? [homeroomVal] : []), ...rombels]))
    : [];

  openModal({
    title: existing ? `Edit Akun — ${existing.teacherName}` : 'Tambah Akun Guru / Kepala Sekolah',
    wide: true,
    bodyHtml: `
      <form id="school-acc-form" class="form-grid" onsubmit="saveSchoolManagedAccount(event, '${escapeHtml(editAccId || '')}')">
        <div class="form-group">
          <label class="form-label" for="sacc-role">Peran / Portal *</label>
          <select id="sacc-role" class="select" onchange="toggleSchoolAccModalFields()">
            <option value="guru" ${roleVal === 'guru' ? 'selected' : ''}>Portal Guru (Login via Link Portal Guru)</option>
            <option value="kepsek" ${roleVal === 'kepsek' ? 'selected' : ''}>Portal Kepala Sekolah (Monitoring &amp; Supervisi)</option>
            <option value="admin_sekolah" ${roleVal === 'admin_sekolah' ? 'selected' : ''}>Portal Admin Sekolah</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="sacc-name">Nama Guru / Akun (Dipakai untuk Login) *</label>
          <input id="sacc-name" class="input" required value="${escapeHtml(existing?.teacherName || '')}" placeholder="Contoh: Ibu Rina Marlina, S.Pd." />
        </div>
        <div class="form-group">
          <label class="form-label" for="sacc-pass">Kata Sandi / Password Login *</label>
          <input id="sacc-pass" class="input" required value="${escapeHtml(existing?.password || '123456')}" placeholder="Masukkan password guru" />
        </div>
        <div class="form-group">
          <label class="form-label" for="sacc-subject">Mata Pelajaran / Jabatan</label>
          <input id="sacc-subject" class="input" value="${escapeHtml(existing?.mainSubject || '')}" placeholder="Matematika / IPA / Kepala Sekolah" />
        </div>

        <!-- Submenu Tugas Guru: Guru Mapel & / atau Guru Wali Kelas -->
        <div id="sacc-guru-tasks-wrap" class="form-group full ${roleVal === 'guru' ? '' : 'hidden'}">
          <div style="padding:12px 14px;border-radius:11px;border:1px solid var(--border-strong);background:var(--surface-alt);">
            <div style="font-size:12.5px;font-weight:700;margin-bottom:8px;">Penugasan Guru di Sekolah (Bisa Pilih Salah Satu atau Keduanya)</div>
            <div class="row" style="gap:18px;flex-wrap:wrap;">
              <label style="display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:600;cursor:pointer;">
                <input id="sacc-is-mapel" type="checkbox" ${isMapelChecked ? 'checked' : ''} />
                <span>Guru Mata Pelajaran</span>
              </label>
              <label style="display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:600;cursor:pointer;color:var(--primary);">
                <input id="sacc-is-walikelas" type="checkbox" ${isWaliChecked ? 'checked' : ''} onchange="toggleSchoolAccModalFields()" />
                <span>Guru Wali Kelas (Akses Nilai Semua Mapel &amp; Rapor Kelasnya)</span>
              </label>
            </div>

            <div id="sacc-walikelas-box" class="form-grid ${roleVal === 'guru' && isWaliChecked ? '' : 'hidden'}" style="margin-top:12px;padding-top:12px;border-top:1px dashed var(--border-strong);">
              <div class="form-group">
                <label class="form-label" for="sacc-homeroom-class">Kelas Perwalian (Wali Kelas) *</label>
                ${rombelOpts.length > 0 ? `
                  <select id="sacc-homeroom-class" class="select">
                    <option value="">-- Pilih Kelas Perwalian --</option>
                    ${rombelOpts.map(c => `<option value="${escapeHtml(c)}" ${homeroomVal === c ? 'selected' : ''}>Kelas ${escapeHtml(c)}</option>`).join('')}
                  </select>
                ` : `
                  <input id="sacc-homeroom-class" class="input" value="${escapeHtml(homeroomVal)}" placeholder="Contoh: VII-A / IX A" />
                `}
                <span class="form-hint">Nama guru ini otomatis tampil sebagai Wali Kelas di TTD Laporan Hasil Belajar kelas tsb.</span>
              </div>
              <div class="form-group">
                <label class="form-label" for="sacc-nip">NIP Wali Kelas (Opsional — untuk TTD Rapor)</label>
                <input id="sacc-nip" class="input" value="${escapeHtml(existing?.teacherNip || '')}" placeholder="19850101 201001 2 001" />
              </div>
            </div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="sacc-phone">No. WhatsApp (Opsional — untuk kirim link)</label>
          <input id="sacc-phone" class="input" value="${escapeHtml(existing?.phone || '')}" placeholder="0812xxxxxxxx" />
        </div>
        <div class="form-group">
          <label class="form-label" for="sacc-email">Email (Opsional)</label>
          <input id="sacc-email" type="email" class="input" value="${escapeHtml(existing?.email || '')}" placeholder="Boleh dikosongkan untuk Guru" />
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="school-acc-form" class="btn btn-primary">${existing ? 'Simpan Perubahan' : 'Simpan & Aktifkan Akun'}</button>
    `
  });
}

async function saveSchoolManagedAccount(e, editAccId = '') {
  e.preventDefault();
  if (!portalDb) loadPortalDb();

  const role = document.getElementById('sacc-role').value;
  const teacherName = document.getElementById('sacc-name').value.trim();
  const isSubjectTeacher = role === 'guru' ? (document.getElementById('sacc-is-mapel') ? document.getElementById('sacc-is-mapel').checked : true) : false;
  const isHomeroomTeacher = role === 'guru' ? Boolean(document.getElementById('sacc-is-walikelas')?.checked) : false;
  const homeroomClass = isHomeroomTeacher ? (document.getElementById('sacc-homeroom-class')?.value || '').trim() : '';
  const teacherNip = (document.getElementById('sacc-nip')?.value || '').trim();
  const mainSubject = document.getElementById('sacc-subject').value.trim() || (role === 'kepsek' ? 'Kepala Sekolah' : (isHomeroomTeacher && !isSubjectTeacher ? `Wali Kelas ${homeroomClass}` : 'Umum'));
  const phone = document.getElementById('sacc-phone').value.trim();
  const rawEmail = (document.getElementById('sacc-email')?.value || '').trim().toLowerCase();
  const password = document.getElementById('sacc-pass').value;

  if (!teacherName || !password) {
    showToast('Nama Guru dan Kata Sandi wajib diisi.', 'error');
    return;
  }
  if (role === 'guru' && !isSubjectTeacher && !isHomeroomTeacher) {
    showToast('Pilih minimal salah satu tugas: Guru Mata Pelajaran atau Guru Wali Kelas.', 'error');
    return;
  }
  if (isHomeroomTeacher && !homeroomClass) {
    showToast('Pilih atau isi Kelas Perwalian untuk Guru Wali Kelas.', 'error');
    return;
  }

  const schoolCode = getSchoolCodeForAccount();
  const hub = loadSchoolHub();
  hub.managedAccounts = Array.isArray(hub.managedAccounts) ? hub.managedAccounts : [];
  const isDemo = Boolean(typeof isDemoMode === 'function' && isDemoMode());

  // Edit akun yang sudah ada
  if (editAccId) {
    const subExisting = hub.managedAccounts.find(a => a.id === editAccId);
    const primaryExisting = !subExisting ? (portalDb.accounts || []).find(a => a.id === editAccId) : null;
    const existing = subExisting || primaryExisting;
    if (!existing) return;

    existing.portalRole = role;
    existing.teacherName = teacherName;
    existing.mainSubject = mainSubject;
    existing.isSubjectTeacher = isSubjectTeacher;
    existing.isHomeroomTeacher = isHomeroomTeacher;
    existing.homeroomClass = homeroomClass;
    existing.teacherNip = teacherNip;
    existing.phone = phone;
    if (rawEmail) existing.email = rawEmail;
    existing.password = password;
    existing.updatedAt = new Date().toISOString();

    if (isDemo) {
      const st = (hub.sampleTeachers || []).find(t => t.id === editAccId);
      if (st) {
        st.teacherName = teacherName;
        st.mainSubject = mainSubject;
      }
      saveSchoolHub(hub);
    } else if (subExisting || isSchoolSubAccountRecord(existing, schoolCode)) {
      // Sub-akun internal sekolah (guru/staf) TIDAK masuk ke siadmin_accounts milik Owner
      if (!subExisting) {
        hub.managedAccounts.unshift({ ...existing, isSchoolSubAccount: true, billingIncludedInSchool: true });
        portalDb.accounts = (portalDb.accounts || []).filter(a => a.id !== editAccId);
        savePortalDb(false);
        if (typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured() && window.SiAdminCloud?.deleteAccount) {
          window.SiAdminCloud.deleteAccount(editAccId).catch(() => {});
        }
      }
      saveSchoolHub(hub);
      await pushSchoolRosterToCloud(schoolCode, hub);
    } else {
      // Akun utama pembeli Paket Sekolah
      savePortalDb(true);
      if (typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured()) {
        try {
          await window.SiAdminCloud.upsertAccount(existing);
        } catch (err) {
          console.warn('Gagal sinkron edit akun utama sekolah ke Cloud:', err);
        }
      }
    }
    closeModal();
    showToast(`Data akun "${teacherName}" berhasil diperbarui.`, 'success');
    renderCurrentView();
    return;
  }

  // Cegah duplikasi Nama Guru yang sama persis di sekolah yang sama
  const duplicateName = getSchoolManagedAccounts().some(a =>
    getAccountPortalRole(a) === role &&
    String(a.teacherName || '').trim().toLowerCase() === teacherName.toLowerCase()
  );
  if (duplicateName) {
    showToast(`Nama "${teacherName}" sudah ada di daftar akun sekolah. Gunakan nama yang berbeda.`, 'error');
    return;
  }

  if (role === 'guru') {
    const currentTeachers = getSchoolManagedAccounts().filter(a => getAccountPortalRole(a) === 'guru').length;
    const quota = getSchoolQuotaLimit();
    if (currentTeachers >= quota) {
      showToast(`Kuota guru paket sekolah Anda sudah penuh (${currentTeachers}/${quota}). Hubungi Admin untuk upgrade paket.`, 'error');
      return;
    }
  }

  const slug = teacherName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 24) || 'guru';
  const email = rawEmail || `${slug}.${Math.floor(100 + Math.random() * 900)}@sekolah.local`;

  if (rawEmail && getSchoolManagedAccounts().some(a => a.email && a.email.toLowerCase() === rawEmail)) {
    showToast('Email tersebut sudah terdaftar di sekolah ini. Kosongkan atau gunakan email lain.', 'error');
    return;
  }

  const nowIso = new Date().toISOString();
  const prefix = role === 'kepsek' ? 'KS' : (role === 'admin_sekolah' ? 'ADM' : 'GR');
  const newAcc = {
    id: generateId('sacc'),
    orderCode: `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`,
    schoolCode,
    isSchoolLicense: true,
    isSchoolSubAccount: true,
    billingIncludedInSchool: true,
    portalRole: role,
    isSubjectTeacher,
    isHomeroomTeacher,
    homeroomClass,
    teacherNip,
    teacherQuota: getSchoolQuotaLimit(),
    teacherName,
    schoolName: hub.schoolProfile.schoolName || activeAccount?.schoolName || 'Sekolah',
    schoolLevel: hub.schoolProfile.schoolLevel || activeAccount?.schoolLevel || 'SMP / MTs',
    mainSubject,
    email,
    phone,
    password,
    packageId: activeAccount?.packageId || 'sekolah_kecil_tahunan',
    packageName: activeAccount?.packageName || 'Paket Sekolah',
    packagePrice: '',
    status: 'Aktif',
    isDemo,
    activatedAt: activeAccount?.activatedAt || nowIso,
    expiresAt: activeAccount?.expiresAt || '',
    includeDemoData: false,
    createdAt: getTodayISO(),
    updatedAt: nowIso
  };

  // Simpan HANYA ke roster internal sekolah (hub.managedAccounts + siadmin_config),
  // BUKAN ke portalDb.accounts / siadmin_accounts agar TIDAK masuk ke Panel Admin Owner!
  hub.managedAccounts.unshift(newAcc);
  if (!isDemo) {
    saveSchoolHub(hub);
    await pushSchoolRosterToCloud(schoolCode, hub);
  } else if (role === 'guru') {
    hub.sampleTeachers.unshift({
      id: newAcc.id,
      orderCode: newAcc.orderCode,
      teacherName: newAcc.teacherName,
      teacherNip: '-',
      teacherRole: `Guru ${mainSubject}`,
      mainSubject,
      email,
      phone,
      status: 'Aktif',
      classes: [],
      students: [],
      attendanceToday: { hadir: 0, sakit: 0, izin: 0, alfa: 0, total: 0 },
      attendancePercent: 100,
      teachingMaterials: [],
      schedule: [],
      journals: [],
      gradeSummary: []
    });
    saveSchoolHub(hub);
  }

  closeModal();
  showToast(`Akun "${teacherName}" dibuat! Guru kini bisa login melalui Link Portal Guru tanpa biaya tambahan.`, 'success');
  renderCurrentView();
}

async function toggleSchoolAccountStatus(accId) {
  if (!portalDb) loadPortalDb();
  const schoolCode = getSchoolCodeForAccount();
  const hub = loadSchoolHub();
  hub.managedAccounts = Array.isArray(hub.managedAccounts) ? hub.managedAccounts : [];
  const subAcc = hub.managedAccounts.find(a => a.id === accId);
  const primaryAcc = !subAcc ? (portalDb.accounts || []).find(a => a.id === accId) : null;
  const acc = subAcc || primaryAcc;
  if (!acc) return;

  acc.status = acc.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
  acc.updatedAt = new Date().toISOString();

  if (!(typeof isDemoMode === 'function' && isDemoMode())) {
    if (subAcc) {
      saveSchoolHub(hub);
      await pushSchoolRosterToCloud(schoolCode, hub);
    } else {
      savePortalDb(true);
      if (typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured()) {
        window.SiAdminCloud.upsertAccount(acc).catch(() => {});
      }
    }
  } else {
    saveSchoolHub(hub);
  }
  showToast(`Status akun "${acc.teacherName}" diubah menjadi ${acc.status}.`, 'info');
  renderCurrentView();
}

function deleteSchoolManagedAccount(accId) {
  if (!portalDb) loadPortalDb();
  const schoolCode = getSchoolCodeForAccount();
  const hub = loadSchoolHub();
  hub.managedAccounts = Array.isArray(hub.managedAccounts) ? hub.managedAccounts : [];
  const subAcc = hub.managedAccounts.find(a => a.id === accId);
  const primaryAcc = !subAcc ? (portalDb.accounts || []).find(a => a.id === accId) : null;
  const acc = subAcc || primaryAcc;
  if (!acc) return;

  confirmAction('Hapus Akun Sekolah', `Yakin ingin menghapus akun "${acc.teacherName}"?`, async () => {
    if (subAcc) {
      hub.managedAccounts = hub.managedAccounts.filter(a => a.id !== accId);
      if (typeof isDemoMode === 'function' && isDemoMode()) {
        hub.sampleTeachers = (hub.sampleTeachers || []).filter(t => t.id !== accId);
        saveSchoolHub(hub);
      } else {
        saveSchoolHub(hub);
        await pushSchoolRosterToCloud(schoolCode, hub);
      }
    } else {
      portalDb.accounts = portalDb.accounts.filter(a => a.id !== accId);
      if (!(typeof isDemoMode === 'function' && isDemoMode())) {
        savePortalDb(true);
        if (typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured()) {
          window.SiAdminCloud.deleteAccount(accId).catch(() => {});
        }
      }
    }
    showToast(`Akun "${acc.teacherName}" dihapus.`, 'info');
    renderCurrentView();
  }, 'Ya, Hapus', true);
}

function sendSchoolAccountWa(accId) {
  if (!portalDb) loadPortalDb();
  const acc = getSchoolManagedAccounts().find(a => a.id === accId);
  if (!acc) return;
  const role = getAccountPortalRole(acc);
  const teacherLink = getSchoolTeacherPortalUrl(getSchoolCodeForAccount(acc));
  const msg = role === 'guru'
    ? `Assalamu'alaikum / Halo *${acc.teacherName}*,\n\nAkun *Portal Guru* Anda di *${acc.schoolName}* sudah dibuatkan oleh Admin Sekolah:\n• Link Portal Guru:\n${teacherLink}\n• Nama Guru: *${acc.teacherName}*\n• Password: *${acc.password}*\n\nSilakan buka link di atas lalu login menggunakan Nama Guru dan Password persis seperti di atas. Terima kasih.`
    : `Assalamu'alaikum / Halo *${acc.teacherName}*,\n\nAkun *${role === 'kepsek' ? 'Portal Kepala Sekolah' : 'Portal Admin Sekolah'}* Anda di *${acc.schoolName}* sudah aktif:\n• Email / Kode Akses: *${acc.email}* / *${acc.orderCode}*\n• Password: *${acc.password}*\n\nSilakan masuk melalui menu Masuk di website aplikasi. Terima kasih.`;

  if (acc.phone) {
    window.open(buildWaLink(acc.phone, msg), '_blank', 'noopener,noreferrer');
  } else {
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  }
}

function renderSchoolAdminBackupView() {
  const teachers = getSchoolTeachersDirectory();
  const accounts = getSchoolManagedAccounts();
  return `
    <div class="stack">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Backup &amp; Export Rekap Instansi Sekolah</h3>
            <p class="card-subtitle">Unduh rekap seluruh akun dan kelengkapan administrasi guru di sekolah Anda</p>
          </div>
        </div>
        <div class="card-body">
          <div class="grid-2">
            <div class="card" style="background:var(--surface-alt);padding:16px;">
              <h4 style="margin:0 0 6px;">Export Rekap Administrasi Guru ke Excel</h4>
              <p class="text-muted" style="font-size:12.5px;margin:0 0 12px;">Berisi daftar seluruh guru (${teachers.length} guru), jumlah siswa, perangkat ajar, jurnal mengajar, dan persentase kelengkapan administrasi.</p>
              <button type="button" class="btn btn-excel btn-sm" onclick="exportSchoolSummaryToExcel()">${icon('sheet')} Export Excel Sekolah (.xlsx)</button>
            </div>
            <div class="card" style="background:var(--surface-alt);padding:16px;">
              <h4 style="margin:0 0 6px;">Cetak Laporan Kelengkapan Sekolah (A4)</h4>
              <p class="text-muted" style="font-size:12.5px;margin:0 0 12px;">Siap cetak PDF A4 resmi dengan Kop Sekolah dan tanda tangan Kepala Sekolah (${accounts.length} total akun sekolah).</p>
              <button type="button" class="btn btn-primary btn-sm" onclick="printSchoolSupervisionReport()">${icon('printer')} Cetak Laporan A4</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function exportSchoolSummaryToExcel() {
  if (typeof XLSX === 'undefined') {
    showToast('Library Excel belum siap.', 'error');
    return;
  }
  const hub = loadSchoolHub();
  const teachers = getSchoolTeachersDirectory();
  const accounts = getSchoolManagedAccounts();
  const wb = XLSX.utils.book_new();

  const wsTeachers = XLSX.utils.json_to_sheet(teachers.map((t, i) => ({
    No: i + 1,
    'Nama Guru': t.teacherName,
    NIP: t.teacherNip || '-',
    'Mata Pelajaran': t.mainSubject,
    Kelas: (t.classes || []).join(', '),
    'Jumlah Siswa': (t.students || []).length,
    'Perangkat Ajar': (t.teachingMaterials || []).length,
    'Jurnal Mengajar': (t.journals || []).length,
    'Kelengkapan (%)': getTeacherCompletenessScore(t)
  })));
  XLSX.utils.book_append_sheet(wb, wsTeachers, 'Rekap Guru');

  const wsAccounts = XLSX.utils.json_to_sheet(accounts.map((a, i) => ({
    No: i + 1,
    Nama: a.teacherName,
    Portal: getAccountPortalRole(a),
    Email: a.email,
    'Kode Akses': a.orderCode,
    Status: a.status
  })));
  XLSX.utils.book_append_sheet(wb, wsAccounts, 'Akun Sekolah');

  const safeSchool = (hub.schoolProfile?.schoolName || 'Sekolah').replace(/[^a-zA-Z0-9]+/g, '_');
  XLSX.writeFile(wb, `Rekap_Sekolah_${safeSchool}.xlsx`);
  showToast('File Excel rekap sekolah berhasil diunduh!', 'success');
}

/* Switch cepat khusus 2 Portal di Paket Sekolah (Kepala Sekolah & Admin Sekolah — Portal Guru diakses lewat Link Khusus di Portal Admin) */
function switchSchoolPortalRole(targetRole) {
  if (!activeAccount) return;
  if (targetRole !== 'kepsek' && targetRole !== 'admin_sekolah') return;
  if (!portalDb) loadPortalDb();

  if (String(activeAccount.id || '').startsWith('acc_school_demo_')) {
    const roleToId = {
      kepsek: 'acc_school_demo_kepsek',
      admin_sekolah: 'acc_school_demo_admin'
    };
    const targetAcc = portalDb.accounts.find(a => a.id === roleToId[targetRole]);
    if (targetAcc) {
      enterAppWithAccount(targetAcc);
      const lbl = targetRole === 'kepsek' ? 'Portal Kepala Sekolah' : 'Portal Admin Sekolah';
      showToast(`Beralih ke ${lbl} (Paket Sekolah).`, 'info');
    }
    return;
  }

  if (!isSchoolLicenseAccount(activeAccount)) return;
  window.activeSchoolPreviewRole = targetRole;
  const switchedAcc = { ...activeAccount, activeViewRole: targetRole };
  activeAccount = switchedAcc;
  if (typeof applyRoleBasedShellUI === 'function') applyRoleBasedShellUI(switchedAcc);
  const lbl = targetRole === 'kepsek' ? 'Portal Kepala Sekolah' : 'Portal Admin Sekolah';
  if (targetRole === 'kepsek') navigateTo('kepsek-dashboard');
  else navigateTo('sadmin-dashboard');
  showToast(`Beralih ke ${lbl}.`, 'info');
}

function switchDemoSchoolPortalRole(targetRole) {
  switchSchoolPortalRole(targetRole);
}

/* ============================================================================
   MENU JADWAL MENGAJAR GURU DI PORTAL ADMIN SEKOLAH (SINKRON 2 ARAH)
   ============================================================================ */
function getSchoolAggregatedSchedules(account = activeAccount) {
  const hub = loadSchoolHub(account);
  const isDemo = typeof isDemoMode === 'function' && isDemoMode(account);
  const rows = [];

  if (isDemo) {
    const seen = new Set();
    const syncedMap = hub.teacherSchedulesByTeacherId || {};
    (hub.sampleTeachers || []).forEach(t => {
      seen.add(t.id);
      const snap = syncedMap[t.id];
      const list = snap && Array.isArray(snap.schedule) ? snap.schedule : (Array.isArray(t.schedule) ? t.schedule : []);
      list.forEach(slot => {
        rows.push({
          ...slot,
          _teacherId: t.id,
          _teacherName: snap?.teacherName || t.teacherName || 'Guru',
          _teacherSubject: snap?.teacherSubject || t.mainSubject || 'Umum'
        });
      });
    });
    Object.values(syncedMap).forEach(snap => {
      if (!snap || seen.has(snap.teacherId)) return;
      (snap.schedule || []).forEach(slot => {
        rows.push({
          ...slot,
          _teacherId: snap.teacherId,
          _teacherName: snap.teacherName || 'Guru',
          _teacherSubject: snap.teacherSubject || 'Umum'
        });
      });
    });
    return rows;
  }

  const managedTeachers = getSchoolManagedAccounts(account).filter(a => a && a.id !== 'acc_demo' && getAccountPortalRole(a) === 'guru');
  const teacherById = new Map(managedTeachers.map(t => [t.id, t]));
  const syncedMap = hub.teacherSchedulesByTeacherId || {};
  const allTeacherIds = new Set([...teacherById.keys(), ...Object.keys(syncedMap)]);

  allTeacherIds.forEach(tid => {
    const acc = teacherById.get(tid);
    const snap = syncedMap[tid];
    let localSchedule = null;
    if (acc && typeof getStorageKeyForAccount === 'function') {
      try {
        const raw = localStorage.getItem(getStorageKeyForAccount(acc));
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed?.schedule)) localSchedule = parsed.schedule;
        }
      } catch (e) {}
    }
    const cloudSchedule = Array.isArray(snap?.schedule) ? snap.schedule : null;
    const chosenList = (cloudSchedule && (!localSchedule || snap?.updatedAt))
      ? cloudSchedule
      : (localSchedule || []);
    const tName = acc?.teacherName || snap?.teacherName || 'Guru Sekolah';
    const tSubj = acc?.mainSubject || snap?.teacherSubject || 'Umum';
    chosenList.forEach(slot => {
      rows.push({
        ...slot,
        _teacherId: tid,
        _teacherName: tName,
        _teacherSubject: tSubj
      });
    });
  });

  return rows;
}

function getSchoolAdminTeacherScheduleList(hub, teacherId) {
  hub.teacherSchedulesByTeacherId = hub.teacherSchedulesByTeacherId || {};
  const existingSnap = hub.teacherSchedulesByTeacherId[teacherId];
  if (existingSnap && Array.isArray(existingSnap.schedule)) {
    return existingSnap.schedule.map(s => ({ ...s }));
  }
  if (typeof isDemoMode === 'function' && isDemoMode()) {
    const sample = (hub.sampleTeachers || []).find(t => t.id === teacherId);
    if (sample && Array.isArray(sample.schedule)) return sample.schedule.map(s => ({ ...s }));
  }
  const teacherAcc = getSchoolManagedAccounts().find(a => a.id === teacherId);
  if (teacherAcc && typeof getStorageKeyForAccount === 'function') {
    try {
      const raw = localStorage.getItem(getStorageKeyForAccount(teacherAcc));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.schedule)) return parsed.schedule.map(s => ({ ...s }));
      }
    } catch (e) {}
  }
  return [];
}

async function persistSchoolAdminTeacherSchedule(schoolCode, hub, teacherId, scheduleList) {
  const isDemo = typeof isDemoMode === 'function' && isDemoMode();
  const teacherAcc = getSchoolManagedAccounts().find(a => a.id === teacherId);
  const teacherName = teacherAcc?.teacherName || hub.teacherSchedulesByTeacherId?.[teacherId]?.teacherName || 'Guru Sekolah';
  const teacherSubject = teacherAcc?.mainSubject || hub.teacherSchedulesByTeacherId?.[teacherId]?.teacherSubject || 'Umum';
  const nowIso = new Date().toISOString();
  const cleanList = (scheduleList || []).map(sanitizeScheduleSlotForSchoolSync).filter(Boolean);

  const snapshot = {
    schoolCode,
    teacherId,
    teacherName,
    teacherSubject,
    schedule: cleanList,
    updatedBy: 'admin_sekolah',
    updatedAt: nowIso
  };

  hub.teacherSchedulesByTeacherId = hub.teacherSchedulesByTeacherId || {};
  hub.teacherSchedulesByTeacherId[teacherId] = snapshot;

  if (isDemo) {
    const sample = (hub.sampleTeachers || []).find(t => t.id === teacherId);
    if (sample) sample.schedule = cleanList;
    saveSchoolHub(hub, schoolCode);
    return true;
  }

  saveSchoolHub(hub, schoolCode);

  // Jika guru tsb ada di browser yang sama, langsung sinkronkan ke storage lokal guru
  if (teacherAcc && typeof getStorageKeyForAccount === 'function') {
    try {
      const storageKey = getStorageKeyForAccount(teacherAcc);
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        parsed.schedule = cleanList;
        parsed._lastScheduleSyncAt = nowIso;
        localStorage.setItem(storageKey, JSON.stringify(parsed));
      }
    } catch (e) {}
  }

  if (schoolCode !== 'SEKOLAH-DEMO-2026' && typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured() && window.SiAdminCloud?.saveSchoolTeacherSchedule) {
    try {
      await window.SiAdminCloud.saveSchoolTeacherSchedule(schoolCode, teacherId, snapshot);
    } catch (err) {
      console.warn('Gagal sinkron jadwal guru dari Admin Sekolah ke Cloud:', err);
    }
  }
  return true;
}

async function refreshSchoolAdminSchedulesFromCloud() {
  const code = getSchoolCodeForAccount();
  showToast('Menyegarkan data administrasi guru terbaru dari seluruh Portal Guru...', 'info');
  await Promise.all([
    syncSchoolRosterFromCloud(code),
    syncAllSchoolStudentsFromCloud(code),
    syncAllSchoolSchedulesFromCloud(code)
  ]);
  renderCurrentView();
  showToast('Data Administrasi Guru berhasil disegarkan!', 'success');
}

function getSchoolAdminGuruTotalBadgeCount() {
  const allSlots = getSchoolAggregatedSchedules();
  const dir = getSchoolTeachersDirectory();
  const totalMaterials = dir.reduce((s, t) => s + (t.teachingMaterials || []).length, 0);
  const totalJournals = dir.reduce((s, t) => s + (t.journals || []).length, 0);
  const hub = loadSchoolHub();
  const customCount = (hub.customAdminItems || []).filter(i => i && i.active !== false).length;
  return allSlots.length + totalMaterials + totalJournals + customCount;
}

function renderSchoolAdminScheduleView() {
  const tab = window.schoolPortalState.adminGuruTab || 'schedule';
  const allSlots = getSchoolAggregatedSchedules();
  const dir = getSchoolTeachersDirectory();
  const hub = loadSchoolHub();
  const customItems = Array.isArray(hub.customAdminItems) ? hub.customAdminItems : [];
  const allJournals = [];
  const allMaterials = [];
  const allCustomSubs = [];

  dir.forEach(t => {
    (t.journals || []).forEach(j => allJournals.push({ ...j, _teacherId: t.id, _teacherName: t.teacherName, _teacherSubject: t.mainSubject }));
    (t.teachingMaterials || []).forEach(m => allMaterials.push({ ...m, _teacherId: t.id, _teacherName: t.teacherName, _teacherSubject: t.mainSubject }));
    (t.customAdminSubmissions || []).forEach(c => allCustomSubs.push({ ...c, _teacherId: t.id, _teacherName: t.teacherName, _teacherSubject: t.mainSubject }));
  });
  allJournals.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  allMaterials.sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
  allCustomSubs.sort((a, b) => String(b.updatedAt || b.date || '').localeCompare(String(a.updatedAt || a.date || '')));

  let tabBody = '';
  if (tab === 'journals') {
    tabBody = renderSchoolAdminJournalsTab(allJournals, dir);
  } else if (tab === 'materials') {
    tabBody = renderSchoolAdminMaterialsTab(allMaterials, dir);
  } else if (tab === 'custom') {
    tabBody = renderSchoolAdminCustomItemsTab(customItems, allCustomSubs, dir);
  } else {
    tabBody = renderSchoolAdminScheduleTabBody(allSlots);
  }

  return `
    <div class="stack">
      <div class="alert alert-success" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <strong>Pusat Administrasi Guru (Sinkron 2 Arah):</strong> Pantau <strong>Jadwal Mengajar</strong>, <strong>Jurnal Mengajar</strong>, <strong>Perangkat Ajar</strong>, dan tambahkan <strong>jenis administrasi kustom</strong> yang otomatis tampil di Portal Guru untuk diisi oleh guru.
        </div>
        <div class="row" style="gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-xs" onclick="window.schoolPortalState.adminGuruTab='custom'; openSchoolCustomAdminItemModal();">${icon('plus')} Tambah Administrasi Portal Guru</button>
          <button type="button" class="btn btn-outline btn-xs" onclick="refreshSchoolAdminSchedulesFromCloud()">↻ Segarkan Semua</button>
        </div>
      </div>

      <div class="card">
        <div class="card-body" style="padding:12px 16px;">
          <div class="tabs">
            ${[
              ['schedule', `Jadwal Mengajar (${allSlots.length})`],
              ['journals', `Jurnal Mengajar (${allJournals.length})`],
              ['materials', `Perangkat Ajar (${allMaterials.length})`],
              ['custom', `Administrasi Portal Guru (${customItems.length})`]
            ].map(([key, label]) => `
              <button type="button" class="tab-btn ${tab === key ? 'active' : ''}" onclick="window.schoolPortalState.adminGuruTab='${key}'; renderCurrentView();">${label}</button>
            `).join('')}
          </div>
        </div>
      </div>

      ${tabBody}
    </div>
  `;
}

function renderSchoolAdminScheduleTabBody(allSlots) {
  const teachers = getSchoolManagedAccounts().filter(a => getAccountPortalRole(a) === 'guru');
  const q = (window.schoolPortalState.scheduleSearch || '').toLowerCase().trim();
  const tFilter = window.schoolPortalState.scheduleTeacherFilter || 'ALL';
  const cFilter = window.schoolPortalState.scheduleClassFilter || 'ALL';
  const todayDay = typeof getTodayDayNameID === 'function' ? getTodayDayNameID() : 'Senin';

  const classOptions = Array.from(new Set(allSlots.map(s => s.className).filter(Boolean))).sort();
  const filtered = allSlots.filter(s => {
    if (tFilter !== 'ALL' && s._teacherId !== tFilter) return false;
    if (cFilter !== 'ALL' && s.className !== cFilter) return false;
    if (q) {
      const hay = `${s.subject} ${s.className} ${s.room} ${s.note} ${s.day} ${s.period} ${s._teacherName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const activeTeacherCount = new Set(allSlots.map(s => s._teacherId)).size;
  const todayCount = allSlots.filter(s => s.day === todayDay).length;

  return `
    <div class="stack">
      <div class="grid-4">
        <div class="stat-card">
          <div>
            <div class="stat-label">Total Sesi Mengajar</div>
            <div class="stat-value">${allSlots.length}</div>
            <div class="stat-desc">Jadwal aktif per minggu</div>
          </div>
          <div class="stat-icon teal">${ICONS.calendar}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Guru Terjadwal</div>
            <div class="stat-value">${activeTeacherCount} / ${teachers.length}</div>
            <div class="stat-desc">Guru yang sudah punya jadwal</div>
          </div>
          <div class="stat-icon indigo">${ICONS.users}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Jadwal Hari Ini (${escapeHtml(todayDay)})</div>
            <div class="stat-value" style="color:var(--primary);">${todayCount}</div>
            <div class="stat-desc">Sesi berlangsung hari ini</div>
          </div>
          <div class="stat-icon green">${ICONS.checkSquare}</div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Total Rombel / Kelas</div>
            <div class="stat-value">${classOptions.length}</div>
            <div class="stat-desc">${classOptions.slice(0, 3).join(', ') || 'Belum ada kelas'}</div>
          </div>
          <div class="stat-icon amber">${ICONS.school}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Jadwal Mengajar Mingguan Seluruh Guru</h3>
            <p class="card-subtitle">Menampilkan ${filtered.length} dari ${allSlots.length} sesi mengajar</p>
          </div>
          <div class="row" style="gap:7px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="printSchoolAdminScheduleReport()">${icon('printer')} Cetak Jadwal A4</button>
            <button type="button" class="btn btn-excel btn-sm" onclick="exportSchoolSchedulesToExcel()">${icon('sheet')} Export Excel</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="openSchoolAdminScheduleModal()">${icon('plus')} Tambah Jadwal Guru</button>
          </div>
        </div>
        <div class="card-body">
          <div class="toolbar">
            <div class="toolbar-group" style="flex:1;min-width:220px;">
              <input type="text" class="input input-sm" style="max-width:260px;" placeholder="Cari guru, mapel, kelas, ruang..." value="${escapeHtml(window.schoolPortalState.scheduleSearch)}" oninput="window.schoolPortalState.scheduleSearch=this.value; renderCurrentView();" />
              <select class="select select-sm" style="width:auto;" onchange="window.schoolPortalState.scheduleTeacherFilter=this.value; renderCurrentView();">
                <option value="ALL" ${tFilter === 'ALL' ? 'selected' : ''}>Semua Guru (${teachers.length})</option>
                ${teachers.map(t => `<option value="${escapeHtml(t.id)}" ${tFilter === t.id ? 'selected' : ''}>${escapeHtml(t.teacherName)}</option>`).join('')}
              </select>
              <select class="select select-sm" style="width:auto;" onchange="window.schoolPortalState.scheduleClassFilter=this.value; renderCurrentView();">
                <option value="ALL" ${cFilter === 'ALL' ? 'selected' : ''}>Semua Kelas</option>
                ${classOptions.map(c => `<option value="${escapeHtml(c)}" ${cFilter === c ? 'selected' : ''}>Kelas ${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="schedule-grid">
            ${DAYS_LIST.map(day => {
              const daySlots = filtered
                .filter(s => s.day === day)
                .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
              const isToday = day === todayDay;
              return `
                <div class="day-card ${isToday ? 'today' : ''}">
                  <div class="day-card-header">
                    <span>${day} ${isToday ? '<span class="badge badge-teal" style="margin-left:6px;">Hari Ini</span>' : ''}</span>
                    <button type="button" class="btn btn-outline btn-xs" onclick="openSchoolAdminScheduleModal('${tFilter !== 'ALL' ? escapeHtml(tFilter) : ''}', '', '${day}')">+ Tambah</button>
                  </div>
                  <div>
                    ${daySlots.length === 0 ? `
                      <div style="padding:18px 14px;color:var(--text-light);font-size:12.5px;text-align:center;">Tidak ada jadwal mengajar</div>
                    ` : daySlots.map(slot => `
                      <div class="schedule-slot">
                        <div style="min-width:0;">
                          <span class="slot-time">${escapeHtml(slot.startTime)} – ${escapeHtml(slot.endTime)} ${slot.period ? `• ${escapeHtml(slot.period)}` : ''}</span>
                          <div class="slot-subject">${escapeHtml(slot.subject)}</div>
                          <div class="slot-meta">Kelas <strong>${escapeHtml(slot.className)}</strong> ${slot.room ? `• ${escapeHtml(slot.room)}` : ''}</div>
                          <div style="margin-top:4px;"><span class="badge badge-indigo" style="font-size:10.5px;">Guru: ${escapeHtml(slot._teacherName)}</span></div>
                          ${slot.note ? `<div class="slot-meta" style="font-style:italic;margin-top:2px;">${escapeHtml(slot.note)}</div>` : ''}
                        </div>
                        <div class="row" style="gap:4px;flex-shrink:0;">
                          <button type="button" class="btn btn-outline btn-xs" onclick="openSchoolAdminScheduleModal('${escapeHtml(slot._teacherId)}', '${escapeHtml(slot.id)}')" title="Edit Jadwal">${icon('edit')}</button>
                          <button type="button" class="btn btn-danger-soft btn-xs" onclick="deleteSchoolAdminScheduleSlot('${escapeHtml(slot._teacherId)}', '${escapeHtml(slot.id)}')" title="Hapus Jadwal">${icon('trash')}</button>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

function openSchoolAdminScheduleModal(ownerTeacherId = '', slotId = '', defaultDay = 'Senin') {
  const teachers = getSchoolManagedAccounts().filter(a => getAccountPortalRole(a) === 'guru');
  if (teachers.length === 0) {
    showToast('Tambahkan akun guru terlebih dahulu di menu Akun Guru & Kepsek sebelum mengatur jadwal.', 'error');
    return;
  }
  const existing = (ownerTeacherId && slotId)
    ? getSchoolAggregatedSchedules().find(s => s._teacherId === ownerTeacherId && s.id === slotId)
    : null;
  const selectedTeacherId = existing ? existing._teacherId : (ownerTeacherId || teachers[0].id);
  const selTeacher = teachers.find(t => t.id === selectedTeacherId) || teachers[0];
  const s = existing || {
    day: defaultDay || 'Senin',
    period: 'Jam 1–2',
    startTime: '07:30',
    endTime: '08:50',
    className: getSchoolAggregatedStudents()[0]?.className || 'VII-A',
    subject: selTeacher?.mainSubject || 'Matematika',
    room: '',
    note: '',
    alarmEnabled: true
  };

  openModal({
    title: existing ? `Edit Jadwal Guru — ${existing._teacherName}` : 'Tambah Jadwal Mengajar Guru',
    bodyHtml: `
      <form id="sadmin-schedule-form" class="form-grid" onsubmit="saveSchoolAdminScheduleModal(event, '${escapeHtml(existing ? existing._teacherId : '')}', '${escapeHtml(existing ? existing.id : '')}')">
        <div class="form-group full">
          <label class="form-label" for="sadmin-sch-teacher">Pilih Guru *</label>
          <select id="sadmin-sch-teacher" class="select" required>
            ${teachers.map(t => `<option value="${escapeHtml(t.id)}" ${t.id === selectedTeacherId ? 'selected' : ''}>${escapeHtml(t.teacherName)} (${escapeHtml(t.mainSubject || 'Umum')})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="sadmin-sch-day">Hari *</label>
          <select id="sadmin-sch-day" class="select">
            ${DAYS_LIST.map(d => `<option value="${d}" ${s.day === d ? 'selected' : ''}>${d}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="sadmin-sch-period">Jam Pelajaran</label>
          <input id="sadmin-sch-period" class="input" value="${escapeHtml(s.period || '')}" placeholder="Contoh: Jam 1–2" />
        </div>
        <div class="form-group">
          <label class="form-label" for="sadmin-sch-start">Waktu Mulai *</label>
          <input id="sadmin-sch-start" type="time" class="input" required value="${escapeHtml(s.startTime || '07:30')}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="sadmin-sch-end">Waktu Selesai *</label>
          <input id="sadmin-sch-end" type="time" class="input" required value="${escapeHtml(s.endTime || '08:50')}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="sadmin-sch-class">Kelas *</label>
          ${(() => {
            const rombels = getSchoolConfiguredClassRooms();
            if (rombels.length > 0) {
              const opts = Array.from(new Set([...(s.className ? [s.className] : []), ...rombels]));
              return `<select id="sadmin-sch-class" class="select" required>
                ${opts.map(c => `<option value="${escapeHtml(c)}" ${s.className === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>`;
            }
            return `<input id="sadmin-sch-class" class="input" required value="${escapeHtml(s.className || '')}" placeholder="VII-A" />`;
          })()}
        </div>
        <div class="form-group">
          <label class="form-label" for="sadmin-sch-subject">Mata Pelajaran *</label>
          <input id="sadmin-sch-subject" class="input" required value="${escapeHtml(s.subject || '')}" placeholder="Matematika" />
        </div>
        <div class="form-group full">
          <label class="form-label" for="sadmin-sch-room">Ruangan / Lokasi</label>
          <input id="sadmin-sch-room" class="input" value="${escapeHtml(s.room || '')}" placeholder="Ruang 7A / Lab IPA" />
        </div>
        <div class="form-group full">
          <label class="form-label" for="sadmin-sch-note">Catatan / Topik Singkat</label>
          <input id="sadmin-sch-note" class="input" value="${escapeHtml(s.note || '')}" placeholder="Misal: Praktikum, Ulangan, Remedial" />
        </div>
        <div class="form-group full">
          <label class="alarm-check-toggle">
            <input id="sadmin-sch-alarm" type="checkbox" ${s.alarmEnabled === false ? '' : 'checked'} />
            <span>Aktifkan alarm otomatis di perangkat guru sesuai jam mulai mengajar</span>
          </label>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="sadmin-schedule-form" class="btn btn-primary">${existing ? 'Simpan Perubahan' : 'Tambahkan Jadwal'}</button>
    `
  });
}

async function saveSchoolAdminScheduleModal(e, oldTeacherId = '', slotId = '') {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const targetTeacherId = document.getElementById('sadmin-sch-teacher')?.value || oldTeacherId;
  const payload = {
    day: document.getElementById('sadmin-sch-day')?.value || 'Senin',
    period: document.getElementById('sadmin-sch-period')?.value.trim() || '',
    startTime: document.getElementById('sadmin-sch-start')?.value || '07:30',
    endTime: document.getElementById('sadmin-sch-end')?.value || '08:50',
    className: document.getElementById('sadmin-sch-class')?.value.trim() || '',
    subject: document.getElementById('sadmin-sch-subject')?.value.trim() || '',
    room: document.getElementById('sadmin-sch-room')?.value.trim() || '',
    note: document.getElementById('sadmin-sch-note')?.value.trim() || '',
    alarmEnabled: document.getElementById('sadmin-sch-alarm') ? document.getElementById('sadmin-sch-alarm').checked : true
  };

  if (!targetTeacherId || !payload.className || !payload.subject) {
    showToast('Guru, Kelas, dan Mata Pelajaran wajib diisi.', 'error');
    return;
  }

  const schoolCode = getSchoolCodeForAccount();
  const hub = loadSchoolHub(schoolCode);

  if (slotId && oldTeacherId && oldTeacherId !== targetTeacherId) {
    const oldList = getSchoolAdminTeacherScheduleList(hub, oldTeacherId).filter(s => s.id !== slotId);
    await persistSchoolAdminTeacherSchedule(schoolCode, hub, oldTeacherId, oldList);
    const nextList = getSchoolAdminTeacherScheduleList(hub, targetTeacherId);
    nextList.push({ id: slotId, ...payload });
    await persistSchoolAdminTeacherSchedule(schoolCode, hub, targetTeacherId, nextList);
    showToast('Jadwal guru berhasil dipindahkan & disinkronkan!', 'success');
  } else if (slotId) {
    const owner = oldTeacherId || targetTeacherId;
    const list = getSchoolAdminTeacherScheduleList(hub, owner);
    const idx = list.findIndex(s => s.id === slotId);
    if (idx !== -1) list[idx] = { ...list[idx], ...payload };
    else list.push({ id: slotId, ...payload });
    await persistSchoolAdminTeacherSchedule(schoolCode, hub, owner, list);
    showToast('Jadwal mengajar guru berhasil diperbarui & disinkronkan!', 'success');
  } else {
    const list = getSchoolAdminTeacherScheduleList(hub, targetTeacherId);
    list.push({ id: generateId('sch'), ...payload });
    await persistSchoolAdminTeacherSchedule(schoolCode, hub, targetTeacherId, list);
    showToast('Jadwal mengajar guru ditambahkan & otomatis sinkron ke Portal Guru!', 'success');
  }

  closeModal();
  renderCurrentView();
}

function deleteSchoolAdminScheduleSlot(teacherId, slotId) {
  const slot = getSchoolAggregatedSchedules().find(s => s._teacherId === teacherId && s.id === slotId);
  if (!slot) return;
  confirmAction(
    'Hapus Jadwal Mengajar Guru',
    `Yakin ingin menghapus jadwal "${slot.subject}" (${slot.day} ${slot.startTime}–${slot.endTime}, Kelas ${slot.className}) milik ${slot._teacherName}?`,
    async () => {
      const schoolCode = getSchoolCodeForAccount();
      const hub = loadSchoolHub(schoolCode);
      const nextList = getSchoolAdminTeacherScheduleList(hub, teacherId).filter(s => s.id !== slotId);
      await persistSchoolAdminTeacherSchedule(schoolCode, hub, teacherId, nextList);
      showToast('Jadwal guru berhasil dihapus & disinkronkan.', 'info');
      renderCurrentView();
    },
    'Hapus Jadwal',
    true
  );
}

function exportSchoolSchedulesToExcel() {
  if (typeof XLSX === 'undefined') {
    showToast('Library Excel belum siap.', 'error');
    return;
  }
  const hub = loadSchoolHub();
  const slots = getSchoolAggregatedSchedules();
  if (slots.length === 0) {
    showToast('Belum ada jadwal mengajar guru untuk diexport.', 'error');
    return;
  }
  const dayOrder = { Senin: 1, Selasa: 2, Rabu: 3, Kamis: 4, Jumat: 5, Sabtu: 6 };
  const sorted = [...slots].sort((a, b) => (dayOrder[a.day] || 9) - (dayOrder[b.day] || 9) || (a.startTime || '').localeCompare(b.startTime || ''));
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sorted.map((s, i) => ({
    No: i + 1,
    Hari: s.day,
    'Waktu': `${s.startTime} - ${s.endTime}`,
    'Jam Ke': s.period || '-',
    'Nama Guru': s._teacherName,
    'Mata Pelajaran': s.subject,
    Kelas: s.className,
    Ruangan: s.room || '-',
    Catatan: s.note || '-'
  })));
  XLSX.utils.book_append_sheet(wb, ws, 'Jadwal Guru Sekolah');
  const safeName = (hub.schoolProfile?.schoolName || 'Sekolah').replace(/[^a-zA-Z0-9]+/g, '_');
  XLSX.writeFile(wb, `Jadwal_Guru_${safeName}_${getTodayISO()}.xlsx`);
  showToast('Jadwal mengajar seluruh guru berhasil diexport ke Excel!', 'success');
}

function printSchoolAdminScheduleReport() {
  const hub = loadSchoolHub();
  const sp = hub.schoolProfile;
  const slots = getSchoolAggregatedSchedules();
  const dayOrder = { Senin: 1, Selasa: 2, Rabu: 3, Kamis: 4, Jumat: 5, Sabtu: 6 };
  const sorted = [...slots].sort((a, b) => (dayOrder[a.day] || 9) - (dayOrder[b.day] || 9) || (a.startTime || '').localeCompare(b.startTime || ''));
  const rows = sorted.map((s, i) => `
    <tr>
      <td class="text-center">${i + 1}</td>
      <td><strong>${escapeHtml(s.day)}</strong></td>
      <td>${escapeHtml(s.startTime)} – ${escapeHtml(s.endTime)}${s.period ? `<br/><span style="font-size:10.5px;color:#475569;">${escapeHtml(s.period)}</span>` : ''}</td>
      <td><strong>${escapeHtml(s._teacherName)}</strong></td>
      <td>${escapeHtml(s.subject)}</td>
      <td class="text-center">${escapeHtml(s.className)}</td>
      <td>${escapeHtml(s.room || '-')}</td>
      <td>${escapeHtml(s.note || '-')}</td>
    </tr>
  `).join('');

  printDocumentHtml(`
    <div class="report-paper">
      <div class="kop-header">
        <div class="kop-school">${escapeHtml(sp.schoolName || 'SEKOLAH / MADRASAH')}</div>
        <div class="kop-sub">${escapeHtml(sp.schoolAddress || '')}${sp.schoolNpsn ? ` • NPSN: ${escapeHtml(sp.schoolNpsn)}` : ''}</div>
        <div class="kop-sub">Tahun Ajaran ${escapeHtml(sp.academicYear || '2026/2027')} • Semester ${escapeHtml(sp.semester || 'Ganjil')}</div>
      </div>
      <div class="report-title">JADWAL MENGAJAR DEWAN GURU</div>
      <table class="report-table">
        <thead>
          <tr><th>No</th><th>Hari</th><th>Waktu</th><th>Nama Guru</th><th>Mata Pelajaran</th><th>Kelas</th><th>Ruang</th><th>Keterangan</th></tr>
        </thead>
        <tbody>${rows || '<tr><td colspan="8" class="text-center">Belum ada jadwal mengajar guru</td></tr>'}</tbody>
      </table>
      <div class="signature-grid">
        <div></div>
        <div></div>
        <div><div>${escapeHtml(sp.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Kepala Sekolah</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(sp.principalName || '...........................')}</div><div>NIP. ${escapeHtml(sp.principalNip || '-')}</div></div>
      </div>
    </div>
  `);
}

/* ============================================================================
   MENU LAPORAN BELAJAR SISWA 2 LEMBAR (KURIKULUM MERDEKA — GABUNGAN SEMUA GURU MAPEL)
   ============================================================================ */
function buildUnifiedStudentIdentityKey(stu) {
  const nisn = String(stu?.nisn || '').replace(/\s+/g, '').trim();
  const nis = String(stu?.nis || '').replace(/\s+/g, '').trim();
  const normName = String(stu?.name || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const normCls = String(stu?.className || '').trim().replace(/[\s\-_]+/g, '').toLowerCase();
  if (nisn && nisn !== '-' && nisn.length >= 4) return `nisn::${nisn}`;
  if (nis && nis !== '-' && nis.length >= 2) return `nis::${nis}::${normCls}`;
  return `name::${normName}::${normCls}`;
}

function getSchoolAggregatedReports(account = activeAccount) {
  const hub = loadSchoolHub(account);
  const sp = hub.schoolProfile || {};
  const isDemo = typeof isDemoMode === 'function' && isDemoMode(account);
  const adminMetaMap = (sp.adminReportMeta && typeof sp.adminReportMeta === 'object') ? sp.adminReportMeta : {};

  // Kumpulkan seluruh target Capaian Kompetensi dari semua guru mapel di sekolah
  const schoolCompetencyMap = {};
  const registerCompMap = (mapObj) => {
    if (!mapObj || typeof mapObj !== 'object') return;
    Object.entries(mapObj).forEach(([k, v]) => {
      if (v && (String(v.achieved || '').trim() || String(v.needsSupport || '').trim())) {
        schoolCompetencyMap[k] = v;
      }
    });
  };

  // Struktur penggabungan lintas guru mapel per siswa
  const mergedByStudent = new Map();

  const ensureStudentBucket = (stu, teacherMeta) => {
    const idKey = buildUnifiedStudentIdentityKey(stu);
    if (!mergedByStudent.has(idKey)) {
      mergedByStudent.set(idKey, {
        key: idKey,
        student: { ...stu },
        teacherIds: new Set(),
        teacherNames: [],
        waliKelasName: teacherMeta.teacherName || '',
        waliKelasNip: teacherMeta.teacherNip || '-',
        gradesBySubject: new Map(),
        attendance: { H: 0, S: 0, I: 0, A: 0, T: 0, percent: 100 },
        extracurriculars: [],
        ekskulSeen: new Set(),
        notes: [],
        homeroomNote: '',
        recommendation: '',
        profile: {
          schoolName: sp.schoolName || teacherMeta.schoolName || activeAccount?.schoolName || 'SEKOLAH / MADRASAH',
          schoolNpsn: sp.schoolNpsn || teacherMeta.schoolNpsn || '',
          schoolAddress: sp.schoolAddress || teacherMeta.schoolAddress || '-',
          schoolCity: sp.schoolCity || teacherMeta.schoolCity || 'Kota',
          schoolLevel: sp.schoolLevel || activeAccount?.schoolLevel || 'SMP / MTs',
          principalName: sp.principalName || teacherMeta.principalName || '',
          principalNip: sp.principalNip || teacherMeta.principalNip || '-',
          academicYear: sp.academicYear || teacherMeta.academicYear || '2026/2027',
          semester: sp.semester || teacherMeta.semester || 'Ganjil'
        }
      });
    }
    const b = mergedByStudent.get(idKey);
    // Lengkapi field siswa jika ada yang lebih lengkap dari guru lain / admin
    ['nis', 'nisn', 'className', 'gender', 'parentName', 'parentWa', 'address', 'birthInfo', 'photo'].forEach(f => {
      if (!b.student[f] && stu[f]) b.student[f] = stu[f];
    });
    if (teacherMeta.teacherId && teacherMeta.teacherId !== ADMIN_SCHOOL_STUDENT_BUCKET_ID && !b.teacherIds.has(teacherMeta.teacherId)) {
      b.teacherIds.add(teacherMeta.teacherId);
      if (teacherMeta.teacherName) b.teacherNames.push(teacherMeta.teacherName);
      if (!b.waliKelasName && teacherMeta.teacherName) {
        b.waliKelasName = teacherMeta.teacherName;
        b.waliKelasNip = teacherMeta.teacherNip || '-';
      }
    }
    return b;
  };

  const mergeReportIntoBucket = (bucket, rep, teacherMeta, teacherCompMap) => {
    if (!rep) return;
    // 1. Gabungkan mata pelajaran + nilai akhir + capaian kompetensi dari guru mapel
    (Array.isArray(rep.grades) ? rep.grades : []).forEach(g => {
      if (!g || !g.subject) return;
      const subjKey = String(g.subject).trim().toLowerCase();
      let compLines = Array.isArray(g.competencyLines) ? g.competencyLines.filter(Boolean) : [];
      let compText = String(g.competencyText || '').trim();
      if (!compText && typeof buildCompetencyDescription === 'function') {
        const res = buildCompetencyDescription(
          g.subject,
          bucket.student.className,
          g.finalScore,
          g.kkm || sp.defaultKkm || 75,
          '',
          teacherCompMap || schoolCompetencyMap
        );
        compLines = res.lines || [];
        compText = res.fullText || '';
      }
      const candidate = {
        ...g,
        subject: String(g.subject).trim(),
        competencyLines: compLines,
        competencyText: compText,
        teacherName: teacherMeta.teacherName || ''
      };
      const existing = bucket.gradesBySubject.get(subjKey);
      if (!existing) {
        bucket.gradesBySubject.set(subjKey, candidate);
      } else {
        // Prioritaskan data yang punya nilai akhir & capaian kompetensi lebih lengkap
        const existingHasScore = existing.finalScore !== null && existing.finalScore !== undefined && existing.finalScore !== '';
        const candHasScore = candidate.finalScore !== null && candidate.finalScore !== undefined && candidate.finalScore !== '';
        if ((!existingHasScore && candHasScore) || (candHasScore && !existing.competencyText && candidate.competencyText)) {
          bucket.gradesBySubject.set(subjKey, {
            ...existing,
            ...candidate,
            competencyLines: candidate.competencyLines.length ? candidate.competencyLines : existing.competencyLines,
            competencyText: candidate.competencyText || existing.competencyText
          });
        } else if (!existing.competencyText && candidate.competencyText) {
          existing.competencyLines = candidate.competencyLines;
          existing.competencyText = candidate.competencyText;
        }
      }
    });

    // 2. Gabungkan ketidakhadiran (ambil nilai tertinggi/terlengkap agar tidak terhitung ganda jika sama-sama absen)
    if (rep.attendance) {
      ['H', 'S', 'I', 'A', 'T'].forEach(k => {
        const v = Number(rep.attendance[k]) || 0;
        if (v > (bucket.attendance[k] || 0)) bucket.attendance[k] = v;
      });
      const tot = bucket.attendance.H + bucket.attendance.S + bucket.attendance.I + bucket.attendance.A + bucket.attendance.T;
      bucket.attendance.percent = tot ? Math.round(((bucket.attendance.H + bucket.attendance.T) / tot) * 100) : 100;
    }

    // 3. Gabungkan ekstrakurikuler (bebas duplikat)
    (Array.isArray(rep.extracurriculars) ? rep.extracurriculars : []).forEach(e => {
      if (!e || !e.name) return;
      const ekKey = `${String(e.name).trim().toLowerCase()}__${String(e.predicate || '').trim().toLowerCase()}`;
      if (!bucket.ekskulSeen.has(ekKey)) {
        bucket.ekskulSeen.add(ekKey);
        bucket.extracurriculars.push(e);
      }
    });

    // 4. Gabungkan catatan wali kelas
    if (!bucket.homeroomNote && rep.homeroomNote) bucket.homeroomNote = rep.homeroomNote;
    if (!bucket.recommendation && rep.recommendation) bucket.recommendation = rep.recommendation;
    (Array.isArray(rep.notes) ? rep.notes : []).forEach(n => bucket.notes.push(n));
  };

  if (isDemo) {
    const syncedMap = hub.teacherStudentsByTeacherId || {};
    Object.values(syncedMap).forEach(snap => registerCompMap(snap?.competencyTargets));

    const demoCompFallback = {
      'Matematika': {
        achieved: 'Melakukan operasi hitung bilangan bulat, menyusun bentuk aljabar sederhana, dan menyajikan himpunan dengan diagram Venn',
        needsSupport: 'Menyelesaikan soal cerita persamaan linear satu variabel'
      },
      'IPA': {
        achieved: 'Mengklasifikasikan makhluk hidup, menerapkan pengukuran besaran baku, dan mengenal alat laboratorium IPA',
        needsSupport: 'Mengidentifikasi sistem organisasi kehidupan dan komponen penyusunnya'
      },
      'Bahasa Indonesia': {
        achieved: 'Mengidentifikasi informasi teks deskripsi dan menyusun kerangka teks narasi dengan baik',
        needsSupport: 'Menyunting kebahasaan teks laporan hasil observasi secara mandiri'
      }
    };

    (hub.sampleTeachers || []).forEach(t => {
      const snap = syncedMap[t.id];
      const students = snap && Array.isArray(snap.students) ? snap.students : (Array.isArray(t.students) ? t.students : []);
      const defaultGrades = (t.gradeSummary || []).map(g => {
        const fb = demoCompFallback[g.subject] || {
          achieved: `Memahami konsep inti ${g.subject} dan menerapkannya dalam latihan kelas`,
          needsSupport: `Meningkatkan ketelitian dalam analisis soal HOTS ${g.subject}`
        };
        const comp = typeof buildCompetencyDescription === 'function'
          ? buildCompetencyDescription(g.subject, 'VII-A', g.avg, sp.defaultKkm || 75, '', { [`${g.subject}__ALL`]: fb })
          : { lines: [`Baik dalam hal ${fb.achieved}`, `Perlu penguatan dalam hal ${fb.needsSupport}`], fullText: '' };
        return {
          subject: g.subject,
          kkm: Number(sp.defaultKkm) || 75,
          avgDaily: g.avg,
          uts: g.avg,
          uas: g.avg,
          praktik: null,
          finalScore: Math.round(g.avg),
          predicate: g.avg >= 90 ? 'A' : (g.avg >= 80 ? 'B' : 'C'),
          status: g.avg >= (Number(sp.defaultKkm) || 75) ? 'Tuntas' : 'Perlu Bimbingan',
          competencyLines: comp.lines,
          competencyText: comp.fullText
        };
      });
      const tMeta = { teacherId: t.id, teacherName: t.teacherName, teacherNip: t.teacherNip || '-', schoolName: sp.schoolName };
      students.forEach(stu => {
        const b = ensureStudentBucket(stu, tMeta);
        const rep = snap?.reportsByStudentId?.[stu.id] || {
          attendance: { H: 18, S: 1, I: 0, A: 0, T: 0, percent: 95 },
          grades: defaultGrades,
          extracurriculars: [{ name: 'Pramuka', predicate: 'Baik', description: 'Telah menguasai berbagai teknik kepramukaan' }],
          notes: [],
          homeroomNote: 'Fokus dan seriuslah dalam belajar di kelas ya nak. Pertahankan semangat belajar dan terus tingkatkan prestasimu!',
          recommendation: ''
        };
        mergeReportIntoBucket(b, rep, tMeta, snap?.competencyTargets || null);
      });
    });
  } else {
    const managedTeachers = getSchoolManagedAccounts(account).filter(a => a && a.id !== 'acc_demo' && getAccountPortalRole(a) === 'guru');
    const teacherById = new Map(managedTeachers.map(t => [t.id, t]));
    const syncedMap = hub.teacherStudentsByTeacherId || {};
    const allTeacherIds = new Set([...teacherById.keys(), ...Object.keys(syncedMap)]);

    // Pass 1: kumpulkan seluruh Capaian Kompetensi semua guru mapel di sekolah (lokal + Cloud)
    const teacherBundleList = [];
    allTeacherIds.forEach(tid => {
      const acc = teacherById.get(tid);
      const snap = syncedMap[tid];
      let localState = null;
      if (acc && typeof getStorageKeyForAccount === 'function') {
        try {
          const raw = localStorage.getItem(getStorageKeyForAccount(acc));
          if (raw) localState = JSON.parse(raw);
        } catch (e) {}
      }
      const compMap = { ...(localState?.competencyTargets || {}), ...(snap?.competencyTargets || {}) };
      registerCompMap(compMap);
      teacherBundleList.push({ tid, acc, snap, localState, compMap });
    });

    // Pass 2: gabungkan seluruh siswa, nilai mapel, dan capaian kompetensi dari semua guru mapel
    teacherBundleList.forEach(({ tid, acc, snap, localState, compMap }) => {
      const localReports = localState ? buildTeacherStudentReportSnapshotsFromState(localState) : {};
      const cloudStudents = Array.isArray(snap?.students) ? snap.students : null;
      const localStudents = Array.isArray(localState?.students) ? localState.students : null;
      const students = (cloudStudents && (!localStudents || cloudStudents.length >= localStudents.length || snap?.updatedAt))
        ? cloudStudents
        : (localStudents || []);

      const tProf = snap?.teacherProfile || localState?.profile || {};
      const teacherName = acc?.teacherName || tProf.teacherName || snap?.teacherName || (tid === ADMIN_SCHOOL_STUDENT_BUCKET_ID ? '' : 'Guru Sekolah');
      const teacherSubject = acc?.mainSubject || tProf.mainSubject || snap?.teacherSubject || 'Umum';
      const tMeta = {
        teacherId: tid,
        teacherName,
        teacherNip: tProf.teacherNip || '-',
        schoolName: tProf.schoolName || '',
        schoolNpsn: tProf.schoolNpsn || '',
        schoolAddress: tProf.schoolAddress || '',
        schoolCity: tProf.schoolCity || '',
        principalName: tProf.principalName || '',
        principalNip: tProf.principalNip || '',
        academicYear: tProf.academicYear || '',
        semester: tProf.semester || ''
      };

      students.forEach(stu => {
        const b = ensureStudentBucket(stu, tMeta);
        const rep = snap?.reportsByStudentId?.[stu.id] || localReports[stu.id] || (tid === ADMIN_SCHOOL_STUDENT_BUCKET_ID ? null : {
          attendance: { H: 0, S: 0, I: 0, A: 0, T: 0, percent: 100 },
          grades: [{ subject: teacherSubject, kkm: Number(sp.defaultKkm) || 75, avgDaily: null, uts: null, uas: null, praktik: null, finalScore: null, predicate: '-', status: '-' }],
          extracurriculars: [],
          notes: [],
          homeroomNote: '',
          recommendation: ''
        });
        mergeReportIntoBucket(b, rep, tMeta, compMap);
      });
    });

    // Pass 3: Pastikan setiap mapel yang belum ada teks capaiannya mencocokkan dari schoolCompetencyMap lintas guru per jenjang kelas!
    mergedByStudent.forEach(b => {
      b.gradesBySubject.forEach(g => {
        if (!g.competencyText && typeof buildCompetencyDescription === 'function') {
          const res = buildCompetencyDescription(
            g.subject,
            b.student.className,
            g.finalScore,
            g.kkm || sp.defaultKkm || 75,
            '',
            schoolCompetencyMap
          );
          if (res.fullText) {
            g.competencyLines = res.lines;
            g.competencyText = res.fullText;
          }
        }
      });
    });
  }

  // Terapkan perubahan nilai, capaian kompetensi, catatan & kehadiran dari Guru Wali Kelas (hub.homeroomData)
  const homeroomGradeOverrides = hub.homeroomData?.gradeOverrides || {};
  const homeroomReportMeta = hub.homeroomData?.reportMeta || {};

  // Konversi Map ke array terurut abjad A-Z
  const finalEntries = Array.from(mergedByStudent.values()).map(b => {
    // 1. Gabungkan override nilai & capaian kompetensi dari Wali Kelas
    const wkGrades = homeroomGradeOverrides[b.key];
    if (wkGrades && typeof wkGrades === 'object') {
      Object.values(wkGrades).forEach(ov => {
        if (!ov || !ov.subject) return;
        const sk = String(ov.subject).trim().toLowerCase();
        const prev = b.gradesBySubject.get(sk) || {};
        const scoreNum = ov.finalScore !== '' && ov.finalScore !== null && ov.finalScore !== undefined ? Number(ov.finalScore) : prev.finalScore;
        const kkmVal = Number(ov.kkm || prev.kkm || sp.defaultKkm || 75);
        let compLines = Array.isArray(ov.competencyLines) && ov.competencyLines.length > 0 ? ov.competencyLines : (prev.competencyLines || []);
        let compText = ov.competencyText || prev.competencyText || '';
        if (!compText && typeof buildCompetencyDescription === 'function') {
          const res = buildCompetencyDescription(ov.subject, b.student.className, scoreNum, kkmVal, '', schoolCompetencyMap);
          compLines = res.lines || [];
          compText = res.fullText || '';
        }
        b.gradesBySubject.set(sk, {
          ...prev,
          subject: String(ov.subject).trim(),
          kkm: kkmVal,
          finalScore: scoreNum,
          predicate: scoreNum === null || scoreNum === undefined || Number.isNaN(scoreNum) ? '-' : (scoreNum >= 90 ? 'A' : scoreNum >= 80 ? 'B' : scoreNum >= kkmVal ? 'C' : 'D'),
          status: scoreNum === null || scoreNum === undefined || Number.isNaN(scoreNum) ? '-' : (scoreNum >= kkmVal ? 'Tuntas' : 'Perlu Bimbingan'),
          competencyLines: compLines,
          competencyText: compText,
          editedByWaliKelas: true
        });
      });
    }

    // 2. Gabungkan catatan wali kelas, ketidakhadiran & ekstrakurikuler yang diinput oleh Wali Kelas
    const wkMeta = homeroomReportMeta[b.key] || {};
    if (wkMeta.attendance && typeof wkMeta.attendance === 'object') {
      ['S', 'I', 'A'].forEach(k => {
        if (wkMeta.attendance[k] !== undefined && wkMeta.attendance[k] !== '') {
          b.attendance[k] = Number(wkMeta.attendance[k]) || 0;
        }
      });
    }
    if (Array.isArray(wkMeta.extracurriculars) && wkMeta.extracurriculars.length > 0) {
      wkMeta.extracurriculars.forEach(e => {
        if (!e || !e.name) return;
        const ekKey = `${String(e.name).trim().toLowerCase()}__${String(e.predicate || '').trim().toLowerCase()}`;
        if (!b.ekskulSeen.has(ekKey)) {
          b.ekskulSeen.add(ekKey);
          b.extracurriculars.push(e);
        }
      });
    }

    // 3. Tentukan Nama & NIP Wali Kelas di TTD bawah:
    // Prioritas: override manual Admin di rapor -> Wali Kelas yang didaftarkan Admin untuk kelas tsb -> guru pertama
    const override = adminMetaMap[b.key] || {};
    const registeredWali = findRegisteredWaliKelasForClass(b.student?.className, account);
    const gradesArr = Array.from(b.gradesBySubject.values());
    const teacherNameDisplay = override.waliKelasName
      || registeredWali?.teacherName
      || b.waliKelasName
      || b.teacherNames[0]
      || '-';
    const teacherNipDisplay = override.waliKelasNip
      || registeredWali?.teacherNip
      || b.waliKelasNip
      || '-';
    const finalHomeroomNote = (override.homeroomNote !== undefined && override.homeroomNote !== '')
      ? override.homeroomNote
      : ((wkMeta.homeroomNote !== undefined && wkMeta.homeroomNote !== '') ? wkMeta.homeroomNote : (b.homeroomNote || ''));

    return {
      key: b.key,
      teacherIds: Array.from(b.teacherIds),
      teacherNames: b.teacherNames,
      registeredWaliKelas: registeredWali || null,
      teacherName: teacherNameDisplay,
      teacherNip: teacherNipDisplay,
      student: b.student,
      report: {
        attendance: b.attendance,
        grades: gradesArr,
        extracurriculars: b.extracurriculars,
        notes: b.notes,
        homeroomNote: finalHomeroomNote,
        recommendation: b.recommendation || ''
      },
      profile: {
        ...b.profile,
        fase: typeof inferKurikulumFase === 'function' ? inferKurikulumFase(b.student?.className, b.profile.schoolLevel) : 'D',
        teacherName: teacherNameDisplay,
        teacherNip: teacherNipDisplay
      }
    };
  });

  return finalEntries.sort((a, b) =>
    String(a?.student?.name || '').trim().localeCompare(String(b?.student?.name || '').trim(), 'id', { sensitivity: 'base', numeric: true })
  );
}

function buildRaporKmHeaderHtml(student, p) {
  const semRaw = String(p.semester || 'Ganjil').trim();
  const semDisplay = /genap|2/i.test(semRaw) ? '2 (Genap)' : (/ganjil|1/i.test(semRaw) ? '1 (Ganjil)' : semRaw);
  const nisNisn = `${student.nis || '-'} / ${student.nisn || '-'}`;
  return `
    <div class="rapor-km-header">
      <table class="rapor-km-id-table">
        <tbody>
          <tr><td>Nama</td><td>:</td><td><strong>${escapeHtml((student.name || '-').toUpperCase())}</strong></td></tr>
          <tr><td>NIS/NISN</td><td>:</td><td>${escapeHtml(nisNisn)}</td></tr>
          <tr><td>Nama Sekolah</td><td>:</td><td><strong>${escapeHtml((p.schoolName || 'SEKOLAH / MADRASAH').toUpperCase())}</strong></td></tr>
          <tr><td>Alamat</td><td>:</td><td>${escapeHtml(p.schoolAddress || '-')}</td></tr>
        </tbody>
      </table>
      <table class="rapor-km-id-table">
        <tbody>
          <tr><td>Kelas</td><td>:</td><td><strong>${escapeHtml(student.className || '-')}</strong></td></tr>
          <tr><td>Fase</td><td>:</td><td>${escapeHtml(p.fase || 'D')}</td></tr>
          <tr><td>Semester</td><td>:</td><td>${escapeHtml(semDisplay)}</td></tr>
          <tr><td>Tahun Pelajaran</td><td>:</td><td>${escapeHtml(p.academicYear || '2026/2027')}</td></tr>
        </tbody>
      </table>
    </div>
  `;
}

function buildSchoolAdminStudentReportHtml(entry, withTrailingPageBreak = false) {
  if (!entry) return '';
  const p = entry.profile || {};
  const student = entry.student || {};
  const rep = entry.report || {};
  const att = rep.attendance || { H: 0, S: 0, I: 0, A: 0, T: 0, percent: 100 };
  const grades = Array.isArray(rep.grades) ? rep.grades : [];
  const ekskuls = Array.isArray(rep.extracurriculars) ? rep.extracurriculars : [];
  const headerHtml = buildRaporKmHeaderHtml(student, p);

  const gradeRows = grades.length === 0
    ? '<tr><td colspan="4" class="text-center text-muted" style="padding:18px;">Belum ada nilai &amp; capaian kompetensi dari guru mata pelajaran</td></tr>'
    : grades.map((g, idx) => {
        const lines = Array.isArray(g.competencyLines) && g.competencyLines.length > 0
          ? g.competencyLines
          : (g.competencyText ? String(g.competencyText).split(/\n+/).filter(Boolean) : []);
        const scoreDisplay = (g.finalScore !== null && g.finalScore !== undefined && g.finalScore !== '')
          ? Math.round(Number(g.finalScore))
          : '-';
        return `
          <tr>
            <td class="text-center" style="width:34px;">${idx + 1}</td>
            <td style="width:24%;">${escapeHtml(g.subject)}</td>
            <td class="text-center" style="width:74px;"><strong>${escapeHtml(String(scoreDisplay))}</strong></td>
            <td class="rapor-km-comp-cell">
              ${lines.length > 0
                ? lines.map(ln => `<div class="rapor-km-comp-line">${escapeHtml(ln)}</div>`).join('')
                : `<span style="color:#64748b;font-style:italic;">Belum diisi oleh guru mapel (${escapeHtml(g.subject)})</span>`}
            </td>
          </tr>
        `;
      }).join('');

  // Minimal 2 baris di tabel Ekstrakurikuler agar rapi persis seperti format resmi
  const minEkskulRows = Math.max(2, ekskuls.length);
  const ekskulRowsHtml = Array.from({ length: minEkskulRows }, (_, i) => {
    const e = ekskuls[i];
    return `
      <tr>
        <td class="text-center" style="width:34px;">${i + 1}</td>
        <td style="width:32%;">${e ? escapeHtml(e.name) : '&nbsp;'}</td>
        <td class="text-center" style="width:16%;">${e ? escapeHtml(e.predicate || '-') : '&nbsp;'}</td>
        <td>${e ? escapeHtml(e.description || '-') : '&nbsp;'}</td>
      </tr>
    `;
  }).join('');

  const homeroomText = rep.homeroomNote
    || (rep.recommendation ? rep.recommendation : 'Teruslah belajar dengan tekun, jaga kedisiplinan, dan tingkatkan prestasi di kelas. Semangat dan semoga berhasil!');

  return `
    <div class="rapor-km-pages">
      <!-- LEMBAR 1: LAPORAN HASIL BELAJAR (NILAI AKHIR & CAPAIAN KOMPETENSI GABUNGAN GURU MAPEL) -->
      <div class="rapor-km-page rapor-km-page-1 rapor-km-page-break">
        ${headerHtml}
        <div class="rapor-km-title">LAPORAN HASIL BELAJAR</div>
        <table class="rapor-km-table">
          <thead>
            <tr>
              <th style="width:34px;">No</th>
              <th style="width:24%;">Mata Pelajaran</th>
              <th style="width:74px;">Nilai Akhir</th>
              <th>Capaian Kompetensi</th>
            </tr>
          </thead>
          <tbody>${gradeRows}</tbody>
        </table>
      </div>

      <!-- LEMBAR 2: EKSTRAKURIKULER, KETIDAKHADIRAN, CATATAN WALI KELAS & TANDA TANGAN -->
      <div class="rapor-km-page rapor-km-page-2 ${withTrailingPageBreak ? 'rapor-km-page-break' : ''}">
        ${headerHtml}

        <table class="rapor-km-table">
          <thead>
            <tr>
              <th style="width:34px;">No</th>
              <th style="width:32%;">Kegiatan Ekstrakurikuler</th>
              <th style="width:16%;">Predikat</th>
              <th>Keterangan</th>
            </tr>
          </thead>
          <tbody>${ekskulRowsHtml}</tbody>
        </table>

        <table class="rapor-km-att-table">
          <tbody>
            <tr>
              <td style="width:140px;">Sakit</td>
              <td style="width:14px;text-align:center;">:</td>
              <td>${att.S ? `${att.S} hari` : '0 hari'}</td>
            </tr>
            <tr>
              <td>Izin</td>
              <td style="text-align:center;">:</td>
              <td>${att.I ? `${att.I} hari` : '0 hari'}</td>
            </tr>
            <tr>
              <td>Tanpa Keterangan</td>
              <td style="text-align:center;">:</td>
              <td>${att.A ? `${att.A} hari` : '0 hari'}</td>
            </tr>
          </tbody>
        </table>

        <div class="rapor-km-note-label">Catatan Wali Kelas</div>
        <div class="rapor-km-note-box">
          ${escapeHtml(homeroomText)}
        </div>

        <div class="rapor-km-sig-top">
          <div class="rapor-km-sig-col">
            <div>Mengetahui</div>
            <div>Orang Tua/Wali,</div>
            <div class="rapor-km-sig-space"></div>
            <div>${student.parentName ? `<span class="rapor-km-sig-name">${escapeHtml(student.parentName)}</span>` : '.......................................'}</div>
          </div>
          <div class="rapor-km-sig-col right">
            <div>${escapeHtml(p.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}</div>
            <div>Wali Kelas,</div>
            <div class="rapor-km-sig-space"></div>
            <div class="rapor-km-sig-name">${escapeHtml(p.teacherName || '...................................')}</div>
            <div>NIP. ${escapeHtml(p.teacherNip || '-')}</div>
          </div>
        </div>

        <div class="rapor-km-sig-center">
          <div>Mengetahui</div>
          <div>Kepala Sekolah</div>
          <div class="rapor-km-sig-space"></div>
          <div class="rapor-km-sig-name">${escapeHtml(p.principalName || '...................................')}</div>
          <div>NIP. ${escapeHtml(p.principalNip || '-')}</div>
        </div>
      </div>
    </div>
  `;
}

async function saveSchoolAdminReportMeta(e, studentKey) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const hub = loadSchoolHub();
  if (!hub.schoolProfile.adminReportMeta || typeof hub.schoolProfile.adminReportMeta !== 'object') {
    hub.schoolProfile.adminReportMeta = {};
  }
  hub.schoolProfile.adminReportMeta[studentKey] = {
    waliKelasName: (document.getElementById('sadmin-rep-wali')?.value || '').trim(),
    waliKelasNip: (document.getElementById('sadmin-rep-nip')?.value || '').trim(),
    homeroomNote: (document.getElementById('sadmin-rep-note')?.value || '').trim()
  };
  saveSchoolHub(hub);
  await pushSchoolRosterToCloud(getSchoolCodeForAccount(), hub);
  showToast('Data Wali Kelas & Catatan Rapor berhasil diperbarui!', 'success');
  renderCurrentView();
}

async function refreshSchoolAdminReportsFromCloud() {
  const code = getSchoolCodeForAccount();
  showToast('Menyegarkan nilai & capaian kompetensi terbaru dari semua guru mapel...', 'info');
  await Promise.all([
    syncSchoolRosterFromCloud(code),
    syncAllSchoolStudentsFromCloud(code)
  ]);
  renderCurrentView();
  showToast('Laporan Hasil Belajar siswa berhasil disegarkan & digabungkan!', 'success');
}

function renderSchoolAdminReportsView() {
  const allEntries = getSchoolAggregatedReports();
  const tFilter = window.schoolPortalState.reportTeacherFilter || 'ALL';
  const cFilter = window.schoolPortalState.reportClassFilter || 'ALL';
  const teachers = getSchoolManagedAccounts().filter(a => getAccountPortalRole(a) === 'guru');
  const classOptions = Array.from(new Set(allEntries.map(e => e.student?.className).filter(Boolean)))
    .sort((a, b) => a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' }));

  const filtered = allEntries.filter(e => {
    if (tFilter !== 'ALL' && !(e.teacherIds || []).includes(tFilter)) return false;
    if (cFilter !== 'ALL' && e.student?.className !== cFilter) return false;
    return true;
  });

  if (allEntries.length === 0) {
    return `
      <div class="stack">
        <div class="alert alert-success" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <strong>Laporan Hasil Belajar 2 Lembar (Gabungan Otomatis Semua Guru Mapel):</strong> Nilai akhir dan <strong>Capaian Kompetensi</strong> yang diinput masing-masing guru mapel di Portal Guru otomatis digabungkan menjadi rapor 2 lembar siap cetak di sini.
          </div>
          <button type="button" class="btn btn-outline btn-xs" onclick="refreshSchoolAdminReportsFromCloud()">↻ Segarkan Laporan</button>
        </div>
        <div class="card"><div class="card-body">
          <div class="empty-state">
            <h4>Belum ada Laporan Hasil Belajar Siswa</h4>
            <p>Saat guru mengisi Data Siswa, Nilai, dan Capaian Kompetensi di Portal Guru masing-masing, rapor 2 lembar gabungan otomatis tampil di sini.</p>
          </div>
        </div></div>
      </div>
    `;
  }

  let current = filtered.find(e => e.key === window.schoolPortalState.reportStudentKey) || filtered[0] || allEntries[0];
  window.schoolPortalState.reportStudentKey = current.key;
  const currentIdx = filtered.findIndex(e => e.key === current.key);
  const waNum = typeof normalizeWaNumber === 'function' ? normalizeWaNumber(current.student?.parentWa) : '';

  return `
    <div class="stack">
      <div class="alert alert-success" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <strong>Laporan Hasil Belajar 2 Lembar (Gabungan Otomatis Guru Mapel):</strong> Menampilkan <strong>${filtered.length}</strong> siswa dengan <strong>${current.report.grades.length} mata pelajaran</strong> tergabung otomatis dari guru mapel (${escapeHtml((current.teacherNames || []).join(', ') || current.teacherName)}).
        </div>
        <button type="button" class="btn btn-outline btn-xs" onclick="refreshSchoolAdminReportsFromCloud()">↻ Segarkan &amp; Gabungkan</button>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="toolbar" style="margin-bottom:0;">
            <div class="toolbar-group" style="flex-wrap:wrap;">
              <select class="select select-sm" style="width:auto;" onchange="window.schoolPortalState.reportClassFilter=this.value; window.schoolPortalState.reportStudentKey=''; renderCurrentView();">
                <option value="ALL" ${cFilter === 'ALL' ? 'selected' : ''}>Semua Kelas</option>
                ${classOptions.map(c => `<option value="${escapeHtml(c)}" ${cFilter === c ? 'selected' : ''}>Kelas ${escapeHtml(c)}</option>`).join('')}
              </select>
              <select class="select select-sm" style="width:auto;" onchange="window.schoolPortalState.reportTeacherFilter=this.value; window.schoolPortalState.reportStudentKey=''; renderCurrentView();">
                <option value="ALL" ${tFilter === 'ALL' ? 'selected' : ''}>Semua Guru Mapel (${teachers.length})</option>
                ${teachers.map(t => `<option value="${escapeHtml(t.id)}" ${tFilter === t.id ? 'selected' : ''}>${escapeHtml(t.teacherName)}</option>`).join('')}
              </select>
              <select class="select select-sm" style="width:auto;min-width:220px;" onchange="window.schoolPortalState.reportStudentKey=this.value; renderCurrentView();">
                ${filtered.map(e => `<option value="${escapeHtml(e.key)}" ${e.key === current.key ? 'selected' : ''}>${escapeHtml(e.student.name)} (${escapeHtml(e.student.className || '-')}) • ${e.report.grades.length} Mapel</option>`).join('')}
              </select>
              <button type="button" class="btn btn-outline btn-xs" ${currentIdx <= 0 ? 'disabled' : ''} onclick="stepSchoolAdminReportStudent(-1)">← Sebelumnya</button>
              <button type="button" class="btn btn-outline btn-xs" ${currentIdx >= filtered.length - 1 ? 'disabled' : ''} onclick="stepSchoolAdminReportStudent(1)">Berikutnya →</button>
            </div>
            <div class="toolbar-group" style="flex-wrap:wrap;">
              ${waNum ? `<button type="button" class="btn btn-wa btn-sm" onclick="sendSchoolAdminReportWa('${escapeHtml(current.key)}')">${icon('wa')} Kirim WA</button>` : ''}
              <button type="button" class="btn btn-outline btn-sm" onclick="downloadSchoolAdminStudentReportWord('${escapeHtml(current.key)}')">${icon('fileText')} Simpan Word</button>
              <button type="button" class="btn btn-excel btn-sm" onclick="exportSchoolAdminStudentReportExcel('${escapeHtml(current.key)}')">${icon('sheet')} Simpan Excel</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="printSchoolAdminBatchReports()">${icon('printer')} PDF Semua (${filtered.length})</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="printSchoolAdminStudentReport('${escapeHtml(current.key)}')">${icon('printer')} Simpan PDF / Cetak</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Pengaturan Ringkas Lembar 2 (Wali Kelas & Catatan Wali Kelas) -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Lengkapi Pengesahan &amp; Catatan Wali Kelas — ${escapeHtml(current.student.name)}</h3>
            <p class="card-subtitle">Opsional: sesuaikan Nama/NIP Wali Kelas dan Catatan Wali Kelas yang tampil di Lembar 2 sebelum dicetak</p>
          </div>
        </div>
        <div class="card-body">
          <form class="form-grid" onsubmit="saveSchoolAdminReportMeta(event, '${escapeHtml(current.key)}')">
            <div class="form-group">
              <label class="form-label" for="sadmin-rep-wali">Nama Wali Kelas</label>
              <input id="sadmin-rep-wali" class="input input-sm" value="${escapeHtml(current.profile.teacherName || '')}" placeholder="Contoh: Dyah Pangastuti, S.Pd." />
            </div>
            <div class="form-group">
              <label class="form-label" for="sadmin-rep-nip">NIP Wali Kelas</label>
              <input id="sadmin-rep-nip" class="input input-sm" value="${escapeHtml(current.profile.teacherNip === '-' ? '' : (current.profile.teacherNip || ''))}" placeholder="19660806 198903 2 008" />
            </div>
            <div class="form-group full">
              <label class="form-label" for="sadmin-rep-note">Catatan Wali Kelas (Lembar 2)</label>
              <textarea id="sadmin-rep-note" class="textarea" rows="2" placeholder="Tulis pesan motivasi untuk siswa...">${escapeHtml(current.report.homeroomNote || '')}</textarea>
            </div>
            <div class="form-group full">
              <div class="row" style="justify-content:flex-end;">
                <button type="submit" class="btn btn-primary btn-xs">${icon('checkSquare')} Simpan Pengesahan Lembar 2</button>
              </div>
            </div>
          </form>
        </div>
      </div>

      ${buildSchoolAdminStudentReportHtml(current, false)}
    </div>
  `;
}

function stepSchoolAdminReportStudent(delta) {
  const allEntries = getSchoolAggregatedReports();
  const tFilter = window.schoolPortalState.reportTeacherFilter || 'ALL';
  const cFilter = window.schoolPortalState.reportClassFilter || 'ALL';
  const filtered = allEntries.filter(e =>
    (tFilter === 'ALL' || (e.teacherIds || []).includes(tFilter)) &&
    (cFilter === 'ALL' || e.student?.className === cFilter)
  );
  const idx = filtered.findIndex(e => e.key === window.schoolPortalState.reportStudentKey);
  const next = filtered[idx + delta];
  if (next) {
    window.schoolPortalState.reportStudentKey = next.key;
    renderCurrentView();
  }
}

function printSchoolAdminStudentReport(reportKey) {
  const entry = getSchoolAggregatedReports().find(e => e.key === reportKey);
  if (!entry) return;
  printDocumentHtml(buildSchoolAdminStudentReportHtml(entry, false));
}

function buildSchoolAdminStudentReportWordHtml(entry) {
  if (!entry) return '';
  const p = entry.profile || {};
  const student = entry.student || {};
  const rep = entry.report || {};
  const att = rep.attendance || { H: 0, S: 0, I: 0, A: 0, T: 0, percent: 100 };
  const grades = Array.isArray(rep.grades) ? rep.grades : [];
  const ekskuls = Array.isArray(rep.extracurriculars) ? rep.extracurriculars : [];
  const semRaw = String(p.semester || 'Ganjil').trim();
  const semDisplay = /genap|2/i.test(semRaw) ? '2 (Genap)' : (/ganjil|1/i.test(semRaw) ? '1 (Ganjil)' : semRaw);
  const nisNisn = `${student.nis || '-'} / ${student.nisn || '-'}`;

  const wordHeader = `
    <table style="width:100%;border-bottom:1.5px solid #111111;margin-bottom:12px;padding-bottom:6px;">
      <tr>
        <td style="width:58%;vertical-align:top;border:none;padding:0 8px 6px 0;">
          <table style="width:100%;">
            <tr><td style="width:95px;border:none;padding:2px;font-size:9.5pt;">Nama</td><td style="width:10px;border:none;padding:2px;font-size:9.5pt;">:</td><td style="border:none;padding:2px;font-size:9.5pt;"><strong>${escapeHtml((student.name || '-').toUpperCase())}</strong></td></tr>
            <tr><td style="border:none;padding:2px;font-size:9.5pt;">NIS/NISN</td><td style="border:none;padding:2px;font-size:9.5pt;">:</td><td style="border:none;padding:2px;font-size:9.5pt;">${escapeHtml(nisNisn)}</td></tr>
            <tr><td style="border:none;padding:2px;font-size:9.5pt;">Nama Sekolah</td><td style="border:none;padding:2px;font-size:9.5pt;">:</td><td style="border:none;padding:2px;font-size:9.5pt;"><strong>${escapeHtml((p.schoolName || 'SEKOLAH / MADRASAH').toUpperCase())}</strong></td></tr>
            <tr><td style="border:none;padding:2px;font-size:9.5pt;">Alamat</td><td style="border:none;padding:2px;font-size:9.5pt;">:</td><td style="border:none;padding:2px;font-size:9.5pt;">${escapeHtml(p.schoolAddress || '-')}</td></tr>
          </table>
        </td>
        <td style="width:42%;vertical-align:top;border:none;padding:0 0 6px 8px;">
          <table style="width:100%;">
            <tr><td style="width:100px;border:none;padding:2px;font-size:9.5pt;">Kelas</td><td style="width:10px;border:none;padding:2px;font-size:9.5pt;">:</td><td style="border:none;padding:2px;font-size:9.5pt;"><strong>${escapeHtml(student.className || '-')}</strong></td></tr>
            <tr><td style="border:none;padding:2px;font-size:9.5pt;">Fase</td><td style="border:none;padding:2px;font-size:9.5pt;">:</td><td style="border:none;padding:2px;font-size:9.5pt;">${escapeHtml(p.fase || 'D')}</td></tr>
            <tr><td style="border:none;padding:2px;font-size:9.5pt;">Semester</td><td style="border:none;padding:2px;font-size:9.5pt;">:</td><td style="border:none;padding:2px;font-size:9.5pt;">${escapeHtml(semDisplay)}</td></tr>
            <tr><td style="border:none;padding:2px;font-size:9.5pt;">Tahun Pelajaran</td><td style="border:none;padding:2px;font-size:9.5pt;">:</td><td style="border:none;padding:2px;font-size:9.5pt;">${escapeHtml(p.academicYear || '2026/2027')}</td></tr>
          </table>
        </td>
      </tr>
    </table>
  `;

  const gradeRows = grades.length === 0
    ? '<tr><td colspan="4" class="text-center">Belum ada nilai &amp; capaian kompetensi dari guru mata pelajaran</td></tr>'
    : grades.map((g, idx) => {
        const lines = Array.isArray(g.competencyLines) && g.competencyLines.length > 0
          ? g.competencyLines
          : (g.competencyText ? String(g.competencyText).split(/\n+/).filter(Boolean) : []);
        const scoreDisplay = (g.finalScore !== null && g.finalScore !== undefined && g.finalScore !== '')
          ? Math.round(Number(g.finalScore))
          : '-';
        return `
          <tr>
            <td class="text-center" style="width:32px;">${idx + 1}</td>
            <td style="width:24%;">${escapeHtml(g.subject)}</td>
            <td class="text-center" style="width:70px;"><strong>${escapeHtml(String(scoreDisplay))}</strong></td>
            <td style="vertical-align:top;">${lines.length ? lines.map(ln => escapeHtml(ln)).join('<br/>') : '-'}</td>
          </tr>
        `;
      }).join('');

  const minEkskulRows = Math.max(2, ekskuls.length);
  const ekskulRows = Array.from({ length: minEkskulRows }, (_, i) => {
    const e = ekskuls[i];
    return `
      <tr>
        <td class="text-center" style="width:32px;">${i + 1}</td>
        <td style="width:32%;">${e ? escapeHtml(e.name) : '&nbsp;'}</td>
        <td class="text-center" style="width:16%;">${e ? escapeHtml(e.predicate || '-') : '&nbsp;'}</td>
        <td>${e ? escapeHtml(e.description || '-') : '&nbsp;'}</td>
      </tr>
    `;
  }).join('');

  const homeroomText = rep.homeroomNote
    || (rep.recommendation ? rep.recommendation : 'Teruslah belajar dengan tekun, jaga kedisiplinan, dan tingkatkan prestasi di kelas. Semangat dan semoga berhasil!');

  return `
    ${wordHeader}
    <div style="text-align:center;font-size:12pt;font-weight:bold;margin:4px 0 12px;">LAPORAN HASIL BELAJAR</div>
    <table class="km-table">
      <thead>
        <tr>
          <th style="width:32px;">No</th>
          <th style="width:24%;">Mata Pelajaran</th>
          <th style="width:70px;">Nilai Akhir</th>
          <th>Capaian Kompetensi</th>
        </tr>
      </thead>
      <tbody>${gradeRows}</tbody>
    </table>

    <br clear="all" style="page-break-before:always;mso-break-type:section-break;" />

    ${wordHeader}
    <table class="km-table" style="margin-bottom:14px;">
      <thead>
        <tr>
          <th style="width:32px;">No</th>
          <th style="width:32%;">Kegiatan Ekstrakurikuler</th>
          <th style="width:16%;">Predikat</th>
          <th>Keterangan</th>
        </tr>
      </thead>
      <tbody>${ekskulRows}</tbody>
    </table>

    <table class="km-att-table">
      <tbody>
        <tr><td style="width:130px;">Sakit</td><td style="width:14px;text-align:center;">:</td><td>${att.S ? `${att.S} hari` : '0 hari'}</td></tr>
        <tr><td>Izin</td><td style="text-align:center;">:</td><td>${att.I ? `${att.I} hari` : '0 hari'}</td></tr>
        <tr><td>Tanpa Keterangan</td><td style="text-align:center;">:</td><td>${att.A ? `${att.A} hari` : '0 hari'}</td></tr>
      </tbody>
    </table>

    <div style="font-weight:bold;font-size:10pt;margin-bottom:5px;">Catatan Wali Kelas</div>
    <div class="km-note-box">${escapeHtml(homeroomText)}</div>

    <table style="width:100%;margin-top:16px;">
      <tr>
        <td style="width:50%;vertical-align:top;border:none;font-size:9.5pt;">
          Mengetahui<br/>Orang Tua/Wali,<br/><br/><br/><br/>
          ${student.parentName ? `<u><strong>${escapeHtml(student.parentName)}</strong></u>` : '.......................................'}
        </td>
        <td style="width:50%;vertical-align:top;border:none;padding-left:36px;font-size:9.5pt;">
          ${escapeHtml(p.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Wali Kelas,<br/><br/><br/><br/>
          <u><strong>${escapeHtml(p.teacherName || '...................................')}</strong></u><br/>
          NIP. ${escapeHtml(p.teacherNip || '-')}
        </td>
      </tr>
    </table>

    <div style="text-align:center;margin-top:18px;font-size:9.5pt;">
      Mengetahui<br/>Kepala Sekolah<br/><br/><br/><br/>
      <u><strong>${escapeHtml(p.principalName || '...................................')}</strong></u><br/>
      NIP. ${escapeHtml(p.principalNip || '-')}
    </div>
  `;
}

function downloadSchoolAdminStudentReportWord(reportKey) {
  const entry = getSchoolAggregatedReports().find(e => e.key === reportKey);
  if (!entry) return;
  const safeName = String(entry.student?.name || 'Siswa').replace(/[^a-zA-Z0-9]+/g, '_');
  const safeCls = String(entry.student?.className || '').replace(/[^a-zA-Z0-9]+/g, '_');
  downloadReportHtmlAsWord(
    buildSchoolAdminStudentReportWordHtml(entry),
    `Laporan_Hasil_Belajar_${safeName}_${safeCls || 'Kelas'}_${getTodayISO()}.doc`
  );
}

function exportSchoolAdminStudentReportExcel(reportKey) {
  if (typeof XLSX === 'undefined') {
    showToast('Library Excel belum siap.', 'error');
    return;
  }
  const entry = getSchoolAggregatedReports().find(e => e.key === reportKey);
  if (!entry) return;
  const s = entry.student || {};
  const p = entry.profile || {};
  const rep = entry.report || {};
  const att = rep.attendance || { S: 0, I: 0, A: 0 };

  const wb = XLSX.utils.book_new();

  // Sheet 1: Lembar 1 — Identitas, Nilai Akhir & Capaian Kompetensi
  const sheet1Rows = [
    ['LAPORAN HASIL BELAJAR'],
    ['Nama Siswa', s.name || '-', '', 'Kelas', s.className || '-'],
    ['NIS / NISN', `${s.nis || '-'} / ${s.nisn || '-'}`, '', 'Fase', p.fase || 'D'],
    ['Nama Sekolah', p.schoolName || '-', '', 'Semester', p.semester || 'Ganjil'],
    ['Alamat', p.schoolAddress || '-', '', 'Tahun Pelajaran', p.academicYear || '2026/2027'],
    [],
    ['No', 'Mata Pelajaran', 'Nilai Akhir', 'Capaian Kompetensi']
  ];
  (rep.grades || []).forEach((g, idx) => {
    const comp = Array.isArray(g.competencyLines) && g.competencyLines.length
      ? g.competencyLines.join(' | ')
      : (g.competencyText || '-');
    const scoreVal = (g.finalScore !== null && g.finalScore !== undefined && g.finalScore !== '')
      ? Math.round(Number(g.finalScore))
      : '-';
    sheet1Rows.push([idx + 1, g.subject, scoreVal, comp]);
  });
  const ws1 = XLSX.utils.aoa_to_sheet(sheet1Rows);
  XLSX.utils.book_append_sheet(wb, ws1, 'Lembar 1 - Nilai');

  // Sheet 2: Lembar 2 — Ekstrakurikuler, Ketidakhadiran, Catatan Wali Kelas & Pengesahan
  const sheet2Rows = [
    ['KEGIATAN EKSTRAKURIKULER'],
    ['No', 'Kegiatan Ekstrakurikuler', 'Predikat', 'Keterangan']
  ];
  const eks = Array.isArray(rep.extracurriculars) ? rep.extracurriculars : [];
  if (eks.length === 0) {
    sheet2Rows.push([1, '-', '-', '-']);
  } else {
    eks.forEach((e, i) => sheet2Rows.push([i + 1, e.name || '-', e.predicate || '-', e.description || '-']));
  }
  sheet2Rows.push([]);
  sheet2Rows.push(['KETIDAKHADIRAN']);
  sheet2Rows.push(['Sakit', `${att.S || 0} hari`]);
  sheet2Rows.push(['Izin', `${att.I || 0} hari`]);
  sheet2Rows.push(['Tanpa Keterangan', `${att.A || 0} hari`]);
  sheet2Rows.push([]);
  sheet2Rows.push(['CATATAN WALI KELAS']);
  sheet2Rows.push([rep.homeroomNote || '-']);
  sheet2Rows.push([]);
  sheet2Rows.push(['Orang Tua / Wali', s.parentName || '-']);
  sheet2Rows.push(['Wali Kelas', p.teacherName || '-', `NIP. ${p.teacherNip || '-'}`]);
  sheet2Rows.push(['Kepala Sekolah', p.principalName || '-', `NIP. ${p.principalNip || '-'}`]);

  const ws2 = XLSX.utils.aoa_to_sheet(sheet2Rows);
  XLSX.utils.book_append_sheet(wb, ws2, 'Lembar 2 - Catatan');

  const safeName = String(s.name || 'Siswa').replace(/[^a-zA-Z0-9]+/g, '_');
  const safeCls = String(s.className || '').replace(/[^a-zA-Z0-9]+/g, '_');
  XLSX.writeFile(wb, `Laporan_Hasil_Belajar_${safeName}_${safeCls || 'Kelas'}_${getTodayISO()}.xlsx`);
  showToast(`Laporan ${s.name} berhasil disimpan ke Excel (.xlsx)!`, 'success');
}

function printSchoolAdminBatchReports() {
  const allEntries = getSchoolAggregatedReports();
  const tFilter = window.schoolPortalState.reportTeacherFilter || 'ALL';
  const cFilter = window.schoolPortalState.reportClassFilter || 'ALL';
  const filtered = allEntries.filter(e =>
    (tFilter === 'ALL' || (e.teacherIds || []).includes(tFilter)) &&
    (cFilter === 'ALL' || e.student?.className === cFilter)
  );
  if (filtered.length === 0) {
    showToast('Belum ada laporan siswa untuk dicetak.', 'error');
    return;
  }
  const combinedHtml = filtered
    .map((entry, idx) => buildSchoolAdminStudentReportHtml(entry, idx < filtered.length - 1))
    .join('');
  printDocumentHtml(combinedHtml);
}

function sendSchoolAdminReportWa(reportKey) {
  const entry = getSchoolAggregatedReports().find(e => e.key === reportKey);
  if (!entry || !entry.student?.parentWa) return;
  const s = entry.student;
  const p = entry.profile || {};
  const rep = entry.report || {};
  const att = rep.attendance || { H: 0, S: 0, I: 0, A: 0, percent: 100 };
  const gradesText = (rep.grades || [])
    .map(g => `• ${g.subject}: ${g.finalScore !== null && g.finalScore !== undefined ? Math.round(Number(g.finalScore)) : '-'}${g.competencyText ? ` — ${g.competencyText.replace(/\n/g, '; ')}` : ''}`)
    .join('\n');
  const msg = `Assalamu'alaikum Bapak/Ibu *${s.parentName || 'Wali Murid'}*,\n\nBerikut *Laporan Hasil Belajar* ananda *${s.name}* (Kelas ${s.className || '-'} / Fase ${p.fase || 'D'}) di *${p.schoolName || 'Sekolah'}* (TA ${p.academicYear || '-'} Sem. ${p.semester || '-'}):\n\n*Nilai & Capaian Kompetensi:*\n${gradesText || '• Belum ada nilai'}\n\n*Ketidakhadiran:* Sakit ${att.S || 0} hari, Izin ${att.I || 0} hari, Tanpa Keterangan ${att.A || 0} hari\n${rep.homeroomNote ? `\n*Catatan Wali Kelas:*\n${rep.homeroomNote}\n` : ''}\nTerima kasih.`;
  window.open(buildWaLink(s.parentWa, msg), '_blank', 'noopener,noreferrer');
}

/* ============================================================================
   MENU TAMBAHAN KHUSUS GURU WALI KELAS DI PORTAL GURU
   1. Nilai Semua Mapel Kelas (lihat & ubah nilai keseluruhan anak kelasnya)
   2. Laporan Belajar Anak Wali Kelas (rapor 2 lembar siap cetak & sinkron Admin)
   ============================================================================ */
function getWaliKelasStudentReports(account = activeAccount) {
  if (!isActiveUserSchoolHomeroomTeacher(account)) return [];
  const homeroomClass = account.homeroomClass;
  return getSchoolAggregatedReports(account).filter(e => isSameSchoolClass(e.student?.className, homeroomClass));
}

async function refreshWaliKelasDataFromCloud() {
  const code = getSchoolCodeForAccount();
  showToast('Menyegarkan nilai & capaian kompetensi dari semua guru mapel...', 'info');
  await Promise.all([
    syncSchoolRosterFromCloud(code),
    syncAllSchoolStudentsFromCloud(code),
    syncSchoolHomeroomDataFromCloud(code)
  ]);
  renderCurrentView();
  showToast('Data kelas perwalian berhasil disegarkan!', 'success');
}

function renderWaliKelasGradesView() {
  if (!isActiveUserSchoolHomeroomTeacher()) {
    return `<div class="card"><div class="card-body"><div class="empty-state"><h4>Menu Khusus Guru Wali Kelas</h4><p>Akun Anda belum ditetapkan sebagai Wali Kelas di Portal Admin Sekolah.</p></div></div></div>`;
  }
  const homeroomClass = activeAccount.homeroomClass;
  const allClassEntries = getWaliKelasStudentReports();
  const q = (window.schoolPortalState.waliKelasGradeSearch || '').toLowerCase().trim();
  const entries = allClassEntries.filter(e => {
    if (!q) return true;
    return `${e.student?.name} ${e.student?.nis} ${e.student?.nisn}`.toLowerCase().includes(q);
  });

  // Kumpulkan daftar seluruh mata pelajaran lintas guru untuk kelas ini
  const subjectSet = new Map();
  allClassEntries.forEach(e => {
    (e.report?.grades || []).forEach(g => {
      if (g && g.subject) {
        const k = String(g.subject).trim().toLowerCase();
        if (!subjectSet.has(k)) subjectSet.set(k, String(g.subject).trim());
      }
    });
  });
  const subjects = Array.from(subjectSet.values());

  return `
    <div class="stack">
      <div class="alert alert-success" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <strong>Portal Wali Kelas ${escapeHtml(homeroomClass)}:</strong> Anda dapat melihat, melengkapi, dan mengubah <strong>nilai akhir &amp; capaian kompetensi seluruh mata pelajaran</strong> untuk semua siswa kelas <strong>${escapeHtml(homeroomClass)}</strong>. Perubahan otomatis tersinkron ke Rapor 2 Lembar &amp; Portal Admin Sekolah.
        </div>
        <div class="row" style="gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-xs" onclick="refreshWaliKelasDataFromCloud()">↻ Segarkan Nilai Mapel</button>
          <button type="button" class="btn btn-primary btn-xs" onclick="navigateTo('walikelas-reports')">Buka Rapor Kelas →</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Leger &amp; Editor Nilai Semua Mapel — Kelas ${escapeHtml(homeroomClass)}</h3>
            <p class="card-subtitle">${entries.length} siswa • ${subjects.length} mata pelajaran tergabung dari seluruh guru mapel</p>
          </div>
          <div class="row" style="gap:7px;flex-wrap:wrap;">
            <input type="text" class="input input-sm" style="width:200px;" placeholder="Cari nama / NIS siswa..." value="${escapeHtml(window.schoolPortalState.waliKelasGradeSearch)}" oninput="window.schoolPortalState.waliKelasGradeSearch=this.value; renderCurrentView();" />
            <button type="button" class="btn btn-primary btn-sm" onclick="openWaliKelasAddSubjectModal()">${icon('plus')} Tambah Mapel</button>
          </div>
        </div>
        <div class="card-body">
          ${entries.length === 0 ? `
            <div class="empty-state">
              <h4>Belum ada siswa terdata di Kelas ${escapeHtml(homeroomClass)}</h4>
              <p>Tambahkan siswa Kelas ${escapeHtml(homeroomClass)} di menu Data Siswa (atau tunggu Admin / guru mapel menginput siswa kelas ini), lalu klik Segarkan.</p>
              <button type="button" class="btn btn-primary btn-sm" onclick="navigateTo('students')">Buka Data Siswa</button>
            </div>
          ` : subjects.length === 0 ? `
            <div class="empty-state">
              <h4>Belum ada mata pelajaran untuk Kelas ${escapeHtml(homeroomClass)}</h4>
              <p>Klik "+ Tambah Mapel" atau tunggu guru mapel menginput nilai siswa kelas ini.</p>
              <button type="button" class="btn btn-primary btn-sm" onclick="openWaliKelasAddSubjectModal()">${icon('plus')} Tambah Mapel</button>
            </div>
          ` : `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th class="text-center" style="width:36px;">No</th>
                    <th style="min-width:170px;">Nama Siswa</th>
                    ${subjects.map(subj => `<th class="text-center" style="min-width:118px;">${escapeHtml(subj)}</th>`).join('')}
                    <th class="text-center">Rata-rata</th>
                    <th class="text-right">Rapor</th>
                  </tr>
                </thead>
                <tbody>
                  ${entries.map((entry, idx) => {
                    const gradeMap = new Map((entry.report?.grades || []).map(g => [String(g.subject).trim().toLowerCase(), g]));
                    const numericScores = subjects
                      .map(s => gradeMap.get(s.toLowerCase())?.finalScore)
                      .filter(v => v !== null && v !== undefined && v !== '' && !Number.isNaN(Number(v)))
                      .map(Number);
                    const avg = numericScores.length ? (numericScores.reduce((a, b) => a + b, 0) / numericScores.length).toFixed(1) : '-';

                    return `
                      <tr>
                        <td class="text-center text-muted">${idx + 1}</td>
                        <td>
                          <div class="font-bold">${escapeHtml(entry.student.name)}</div>
                          <div class="text-muted" style="font-size:11px;">NIS ${escapeHtml(entry.student.nis || '-')} • ${escapeHtml(entry.student.className || homeroomClass)}</div>
                        </td>
                        ${subjects.map(subj => {
                          const g = gradeMap.get(subj.toLowerCase());
                          const val = g && g.finalScore !== null && g.finalScore !== undefined && g.finalScore !== '' ? Math.round(Number(g.finalScore)) : '';
                          return `
                            <td class="text-center">
                              <div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
                                <input type="number" min="0" max="100" class="grade-input" value="${escapeHtml(String(val))}" onchange="updateWaliKelasSubjectScore('${escapeHtml(entry.key)}', '${escapeHtml(subj)}', this.value)" />
                                <button type="button" class="btn btn-outline btn-xs" style="font-size:10px;padding:1px 6px;" onclick="openWaliKelasCompetencyEditorModal('${escapeHtml(entry.key)}', '${escapeHtml(subj)}')" title="Ubah Capaian Kompetensi ${escapeHtml(subj)}">Capaian</button>
                              </div>
                            </td>
                          `;
                        }).join('')}
                        <td class="text-center font-bold" style="color:var(--primary);">${avg}</td>
                        <td class="text-right">
                          <button type="button" class="btn btn-primary btn-xs" onclick="window.schoolPortalState.waliKelasReportKey='${escapeHtml(entry.key)}'; navigateTo('walikelas-reports');">Rapor</button>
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
  `;
}

async function updateWaliKelasSubjectScore(studentKey, subject, rawVal) {
  const code = getSchoolCodeForAccount();
  const hub = loadSchoolHub(code);
  hub.homeroomData = hub.homeroomData || { gradeOverrides: {}, reportMeta: {} };
  hub.homeroomData.gradeOverrides = hub.homeroomData.gradeOverrides || {};
  hub.homeroomData.gradeOverrides[studentKey] = hub.homeroomData.gradeOverrides[studentKey] || {};

  const subjKey = String(subject || '').trim().toLowerCase();
  const prev = hub.homeroomData.gradeOverrides[studentKey][subjKey] || {};
  const trimmed = String(rawVal ?? '').trim();
  const numScore = trimmed === '' ? null : Math.min(100, Math.max(0, Number(trimmed)));

  hub.homeroomData.gradeOverrides[studentKey][subjKey] = {
    ...prev,
    subject: String(subject).trim(),
    finalScore: Number.isNaN(numScore) ? null : numScore,
    updatedBy: activeAccount?.teacherName || 'Wali Kelas',
    updatedAt: new Date().toISOString()
  };

  saveSchoolHub(hub, code);
  await pushSchoolHomeroomDataToCloud(code, hub);
  showToast(`Nilai ${subject} diperbarui & tersinkron ke Rapor dan Portal Admin!`, 'success');
  renderCurrentView();
}

function openWaliKelasAddSubjectModal() {
  openModal({
    title: `Tambah Mata Pelajaran — Kelas ${activeAccount?.homeroomClass || ''}`,
    bodyHtml: `
      <form id="wk-add-subj-form" class="stack" onsubmit="saveWaliKelasNewSubject(event)">
        <div class="form-group">
          <label class="form-label" for="wk-new-subj-name">Nama Mata Pelajaran *</label>
          <input id="wk-new-subj-name" class="input" required placeholder="Contoh: Pendidikan Pancasila / Bahasa Inggris / PJOK" />
          <span class="form-hint">Mata pelajaran ini akan ditambahkan ke tabel nilai keseluruhan kelas perwalian Anda.</span>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="wk-add-subj-form" class="btn btn-primary">Tambahkan Mapel</button>
    `
  });
}

async function saveWaliKelasNewSubject(e) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const subj = (document.getElementById('wk-new-subj-name')?.value || '').trim();
  if (!subj) return;
  const entries = getWaliKelasStudentReports();
  if (entries.length === 0) {
    showToast('Tambahkan minimal 1 siswa di kelas perwalian terlebih dahulu.', 'error');
    closeModal();
    return;
  }
  const code = getSchoolCodeForAccount();
  const hub = loadSchoolHub(code);
  hub.homeroomData = hub.homeroomData || { gradeOverrides: {}, reportMeta: {} };
  hub.homeroomData.gradeOverrides = hub.homeroomData.gradeOverrides || {};
  const subjKey = subj.toLowerCase();
  entries.forEach(ent => {
    hub.homeroomData.gradeOverrides[ent.key] = hub.homeroomData.gradeOverrides[ent.key] || {};
    if (!hub.homeroomData.gradeOverrides[ent.key][subjKey]) {
      hub.homeroomData.gradeOverrides[ent.key][subjKey] = {
        subject: subj,
        finalScore: null,
        updatedBy: activeAccount?.teacherName || 'Wali Kelas',
        updatedAt: new Date().toISOString()
      };
    }
  });
  saveSchoolHub(hub, code);
  await pushSchoolHomeroomDataToCloud(code, hub);
  closeModal();
  showToast(`Mata pelajaran "${subj}" ditambahkan ke kelas ${activeAccount.homeroomClass}.`, 'success');
  renderCurrentView();
}

function openWaliKelasCompetencyEditorModal(studentKey, subject) {
  const entry = getWaliKelasStudentReports().find(e => e.key === studentKey);
  if (!entry) return;
  const grade = (entry.report?.grades || []).find(g => String(g.subject).trim().toLowerCase() === String(subject).trim().toLowerCase()) || {};
  const currentText = grade.competencyText || (Array.isArray(grade.competencyLines) ? grade.competencyLines.join('\n') : '');

  openModal({
    title: `Ubah Capaian Kompetensi — ${entry.student.name} (${subject})`,
    bodyHtml: `
      <form id="wk-comp-form" class="stack" style="gap:12px;" onsubmit="saveWaliKelasCompetencyOverride(event, '${escapeHtml(studentKey)}', '${escapeHtml(subject)}')">
        <div class="form-group">
          <label class="form-label" for="wk-comp-text">Deskripsi Capaian Kompetensi (${escapeHtml(subject)})</label>
          <textarea id="wk-comp-text" class="textarea" rows="4" placeholder="Contoh:\nBaik dalam hal memahami konsep...\nPerlu penguatan dalam hal...">${escapeHtml(currentText)}</textarea>
          <span class="form-hint">Pisahkan paragraf dengan Enter (baris baru). Otomatis masuk ke Rapor 2 Lembar &amp; Portal Admin.</span>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="wk-comp-form" class="btn btn-primary">Simpan Capaian</button>
    `
  });
}

async function saveWaliKelasCompetencyOverride(e, studentKey, subject) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const text = (document.getElementById('wk-comp-text')?.value || '').trim();
  const lines = text ? text.split(/\n+/).map(l => l.trim()).filter(Boolean) : [];
  const code = getSchoolCodeForAccount();
  const hub = loadSchoolHub(code);
  hub.homeroomData = hub.homeroomData || { gradeOverrides: {}, reportMeta: {} };
  hub.homeroomData.gradeOverrides = hub.homeroomData.gradeOverrides || {};
  hub.homeroomData.gradeOverrides[studentKey] = hub.homeroomData.gradeOverrides[studentKey] || {};
  const subjKey = String(subject).trim().toLowerCase();
  const prev = hub.homeroomData.gradeOverrides[studentKey][subjKey] || {};
  hub.homeroomData.gradeOverrides[studentKey][subjKey] = {
    ...prev,
    subject: String(subject).trim(),
    competencyLines: lines,
    competencyText: lines.join('\n'),
    updatedBy: activeAccount?.teacherName || 'Wali Kelas',
    updatedAt: new Date().toISOString()
  };
  saveSchoolHub(hub, code);
  await pushSchoolHomeroomDataToCloud(code, hub);
  closeModal();
  showToast(`Capaian Kompetensi ${subject} diperbarui & disinkronkan!`, 'success');
  renderCurrentView();
}

function renderWaliKelasReportsView() {
  if (!isActiveUserSchoolHomeroomTeacher()) {
    return `<div class="card"><div class="card-body"><div class="empty-state"><h4>Menu Khusus Guru Wali Kelas</h4><p>Akun Anda belum ditetapkan sebagai Wali Kelas di Portal Admin Sekolah.</p></div></div></div>`;
  }
  const homeroomClass = activeAccount.homeroomClass;
  const entries = getWaliKelasStudentReports();

  if (entries.length === 0) {
    return `
      <div class="stack">
        <div class="alert alert-success" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <strong>Laporan Belajar Anak Wali Kelas ${escapeHtml(homeroomClass)}:</strong> Rapor 2 lembar gabungan seluruh mata pelajaran untuk siswa kelas perwalian Anda.
          </div>
          <button type="button" class="btn btn-outline btn-xs" onclick="refreshWaliKelasDataFromCloud()">↻ Segarkan Data</button>
        </div>
        <div class="card"><div class="card-body">
          <div class="empty-state">
            <h4>Belum ada siswa di Kelas ${escapeHtml(homeroomClass)}</h4>
            <p>Tambahkan siswa Kelas ${escapeHtml(homeroomClass)} di Data Siswa atau tunggu sinkronisasi dari Admin Sekolah &amp; guru mapel.</p>
          </div>
        </div></div>
      </div>
    `;
  }

  let current = entries.find(e => e.key === window.schoolPortalState.waliKelasReportKey) || entries[0];
  window.schoolPortalState.waliKelasReportKey = current.key;
  const currentIdx = entries.findIndex(e => e.key === current.key);
  const waNum = typeof normalizeWaNumber === 'function' ? normalizeWaNumber(current.student?.parentWa) : '';
  const att = current.report?.attendance || { S: 0, I: 0, A: 0 };

  return `
    <div class="stack">
      <div class="alert alert-success" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <strong>Rapor Anak Wali Kelas ${escapeHtml(homeroomClass)}:</strong> Menampilkan <strong>${entries.length} siswa</strong> kelas perwalian Anda dengan <strong>${current.report.grades.length} mata pelajaran</strong> tergabung otomatis &amp; sinkron ke Portal Admin Sekolah.
        </div>
        <div class="row" style="gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-xs" onclick="refreshWaliKelasDataFromCloud()">↻ Segarkan dari Guru Mapel</button>
          <button type="button" class="btn btn-outline btn-xs" onclick="navigateTo('walikelas-grades')">Ubah Nilai Semua Mapel</button>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="toolbar" style="margin-bottom:0;">
            <div class="toolbar-group" style="flex-wrap:wrap;">
              <select class="select select-sm" style="width:auto;min-width:230px;" onchange="window.schoolPortalState.waliKelasReportKey=this.value; renderCurrentView();">
                ${entries.map(e => `<option value="${escapeHtml(e.key)}" ${e.key === current.key ? 'selected' : ''}>${escapeHtml(e.student.name)} (${escapeHtml(e.student.className || homeroomClass)}) • ${e.report.grades.length} Mapel</option>`).join('')}
              </select>
              <button type="button" class="btn btn-outline btn-xs" ${currentIdx <= 0 ? 'disabled' : ''} onclick="stepWaliKelasReportStudent(-1)">← Sebelumnya</button>
              <button type="button" class="btn btn-outline btn-xs" ${currentIdx >= entries.length - 1 ? 'disabled' : ''} onclick="stepWaliKelasReportStudent(1)">Berikutnya →</button>
            </div>
            <div class="toolbar-group" style="flex-wrap:wrap;">
              ${waNum ? `<button type="button" class="btn btn-wa btn-sm" onclick="sendSchoolAdminReportWa('${escapeHtml(current.key)}')">${icon('wa')} Kirim WA</button>` : ''}
              <button type="button" class="btn btn-outline btn-sm" onclick="downloadSchoolAdminStudentReportWord('${escapeHtml(current.key)}')">${icon('fileText')} Simpan Word</button>
              <button type="button" class="btn btn-excel btn-sm" onclick="exportSchoolAdminStudentReportExcel('${escapeHtml(current.key)}')">${icon('sheet')} Simpan Excel</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="printWaliKelasBatchReports()">${icon('printer')} PDF Semua (${entries.length})</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="printSchoolAdminStudentReport('${escapeHtml(current.key)}')">${icon('printer')} Simpan PDF / Cetak</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Editor Catatan Wali Kelas & Ketidakhadiran (otomatis sinkron ke Portal Admin) -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Catatan Wali Kelas &amp; Ketidakhadiran — ${escapeHtml(current.student.name)}</h3>
            <p class="card-subtitle">Tersimpan &amp; langsung tersinkron ke Lembar 2 Rapor di Portal Admin Sekolah</p>
          </div>
        </div>
        <div class="card-body">
          <form class="form-grid" onsubmit="saveWaliKelasReportMetaForm(event, '${escapeHtml(current.key)}')">
            <div class="form-group">
              <label class="form-label" for="wk-att-s">Sakit (hari)</label>
              <input id="wk-att-s" type="number" min="0" class="input input-sm" value="${Number(att.S) || 0}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="wk-att-i">Izin (hari)</label>
              <input id="wk-att-i" type="number" min="0" class="input input-sm" value="${Number(att.I) || 0}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="wk-att-a">Tanpa Keterangan / Alfa (hari)</label>
              <input id="wk-att-a" type="number" min="0" class="input input-sm" value="${Number(att.A) || 0}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="wk-ekskul-add">Tambah Ekstrakurikuler (Opsional)</label>
              <input id="wk-ekskul-add" class="input input-sm" placeholder="Format: Pramuka | Baik | Aktif latihan" />
            </div>
            <div class="form-group full">
              <label class="form-label" for="wk-rep-note">Catatan Wali Kelas (Lembar 2)</label>
              <textarea id="wk-rep-note" class="textarea" rows="2" placeholder="Tulis pesan & motivasi wali kelas untuk ananda...">${escapeHtml(current.report.homeroomNote || '')}</textarea>
            </div>
            <div class="form-group full">
              <div class="row" style="justify-content:flex-end;">
                <button type="submit" class="btn btn-primary btn-xs">${icon('checkSquare')} Simpan Catatan Wali Kelas</button>
              </div>
            </div>
          </form>
        </div>
      </div>

      ${buildSchoolAdminStudentReportHtml(current, false)}
    </div>
  `;
}

function stepWaliKelasReportStudent(delta) {
  const entries = getWaliKelasStudentReports();
  const idx = entries.findIndex(e => e.key === window.schoolPortalState.waliKelasReportKey);
  const next = entries[idx + delta];
  if (next) {
    window.schoolPortalState.waliKelasReportKey = next.key;
    renderCurrentView();
  }
}

async function saveWaliKelasReportMetaForm(e, studentKey) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const code = getSchoolCodeForAccount();
  const hub = loadSchoolHub(code);
  hub.homeroomData = hub.homeroomData || { gradeOverrides: {}, reportMeta: {} };
  hub.homeroomData.reportMeta = hub.homeroomData.reportMeta || {};
  const prev = hub.homeroomData.reportMeta[studentKey] || {};
  const nextEkskuls = Array.isArray(prev.extracurriculars) ? [...prev.extracurriculars] : [];
  const rawEk = (document.getElementById('wk-ekskul-add')?.value || '').trim();
  if (rawEk) {
    const [name = '', predicate = 'Baik', description = ''] = rawEk.split('|').map(x => x.trim());
    if (name) nextEkskuls.push({ name, predicate: predicate || 'Baik', description });
  }
  hub.homeroomData.reportMeta[studentKey] = {
    ...prev,
    homeroomNote: (document.getElementById('wk-rep-note')?.value || '').trim(),
    attendance: {
      S: Math.max(0, Number(document.getElementById('wk-att-s')?.value) || 0),
      I: Math.max(0, Number(document.getElementById('wk-att-i')?.value) || 0),
      A: Math.max(0, Number(document.getElementById('wk-att-a')?.value) || 0)
    },
    extracurriculars: nextEkskuls,
    updatedAt: new Date().toISOString()
  };
  saveSchoolHub(hub, code);
  await pushSchoolHomeroomDataToCloud(code, hub);
  showToast('Catatan Wali Kelas & ketidakhadiran disimpan & tersinkron ke Portal Admin!', 'success');
  renderCurrentView();
}

let _kepsekActivePreviewUrl = '';

function openKepsekMaterialDetailModal(teacherId, materialId) {
  const teacher = getSchoolTeachersDirectory().find(t => t.id === teacherId);
  const mat = (teacher?.teachingMaterials || []).find(m => m.id === materialId);
  if (!mat) return;
  const safeLink = mat.linkUrl ? (/^https?:\/\//i.test(mat.linkUrl) ? mat.linkUrl : `https://${mat.linkUrl}`) : '';
  const hasRichSummary = Boolean(mat.summary && String(mat.summary).trim());

  openModal({
    title: `${mat.category || 'Perangkat Ajar'} — ${mat.title}`,
    wide: true,
    bodyHtml: `
      <div class="stack" style="gap:12px;">
        <div class="row" style="gap:8px;flex-wrap:wrap;">
          <span class="badge badge-teal">${escapeHtml(mat.category || 'Perangkat Ajar')}</span>
          <span class="badge ${mat.status === 'Final' ? 'badge-success' : 'badge-warning'}">${escapeHtml(mat.status || 'Final')}</span>
          <span class="badge badge-indigo">Guru: ${escapeHtml(teacher.teacherName)}</span>
          <span class="badge badge-neutral">${escapeHtml(mat.subject || '-')} • Kelas ${escapeHtml(mat.className || '-')}</span>
        </div>

        ${mat.fileName ? `
          <div style="padding:12px 14px;border-radius:11px;border:1px solid var(--border-strong);background:var(--surface-alt);">
            <div class="row-between" style="gap:10px;flex-wrap:wrap;margin-bottom:10px;">
              <div>
                <div style="font-weight:700;font-size:13px;">📎 Lampiran Dokumen: ${escapeHtml(mat.fileName)}</div>
                <div class="text-muted" style="font-size:11.5px;">${mat.fileSize && typeof formatFileSize === 'function' ? formatFileSize(mat.fileSize) : 'Dokumen dari Portal Guru'}</div>
              </div>
              <div class="row" style="gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn btn-primary btn-xs" onclick="openKepsekMaterialFileInNewTab('${escapeHtml(teacherId)}', '${escapeHtml(materialId)}')">${icon('fileText')} Buka di Tab Baru</button>
                <button type="button" class="btn btn-outline btn-xs" onclick="downloadKepsekMaterialFile('${escapeHtml(teacherId)}', '${escapeHtml(materialId)}')">${icon('download')} Unduh File</button>
              </div>
            </div>
            <div id="kepsek-mat-preview-box" style="text-align:center;padding:12px;border-radius:8px;background:var(--surface);border:1px dashed var(--border);font-size:12.5px;color:var(--text-muted);">
              Memuat pratinjau dokumen...
            </div>
          </div>
        ` : ''}

        ${safeLink ? `
          <div style="padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--primary-tint);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div style="font-size:12.5px;word-break:break-all;"><strong>Tautan Dokumen:</strong> <a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" style="color:var(--primary);font-weight:600;">${escapeHtml(safeLink)}</a></div>
            <a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-xs">Buka Tautan ↗</a>
          </div>
        ` : ''}

        ${hasRichSummary ? (
          mat.isAiGenerated && typeof renderAiDocumentByLayout === 'function'
            ? `<div style="max-height:460px;overflow:auto;padding:4px;border:1px solid var(--border);border-radius:10px;">
                ${renderAiDocumentByLayout({
                  title: mat.title,
                  markdown: mat.summary || '',
                  images: [],
                  category: mat.category,
                  subject: mat.subject,
                  className: mat.className,
                  layout: mat.aiLayout || 'word'
                })}
              </div>`
            : `<div style="padding:14px;border-radius:10px;border:1px solid var(--border);background:var(--surface-alt);white-space:pre-wrap;font-size:13px;line-height:1.6;max-height:380px;overflow-y:auto;">${escapeHtml(mat.summary)}</div>`
        ) : (!mat.fileName && !safeLink ? '<div class="empty-state" style="padding:18px;">Belum ada isi ringkasan atau lampiran pada perangkat ajar ini.</div>' : '')}
      </div>
    `,
    footerHtml: `
      ${hasRichSummary ? `<button type="button" class="btn btn-outline btn-sm" onclick="downloadKepsekMaterialSummaryWord('${escapeHtml(teacherId)}', '${escapeHtml(materialId)}')">${icon('fileText')} Simpan Word</button>` : ''}
      ${hasRichSummary ? `<button type="button" class="btn btn-outline btn-sm" onclick="printKepsekMaterialSummary('${escapeHtml(teacherId)}', '${escapeHtml(materialId)}')">${icon('printer')} Cetak / PDF</button>` : ''}
      <button type="button" class="btn btn-primary btn-sm" onclick="closeModal()">Tutup</button>
    `
  });

  if (mat.fileName) {
    loadKepsekMaterialPreview(materialId);
  }
}

async function loadKepsekMaterialPreview(materialId) {
  const box = document.getElementById('kepsek-mat-preview-box');
  if (!box) return;
  const schoolCode = getSchoolCodeForAccount();
  const rec = typeof getMaterialFileBlob === 'function'
    ? await getMaterialFileBlob(materialId, schoolCode, (done, total) => {
        if (box) box.innerHTML = `Mengunduh pratinjau dokumen dari Cloud (${done}/${total} bagian)...`;
      })
    : null;
  if (!rec || !rec.blob) {
    box.innerHTML = 'File lampiran belum tersinkron ke Cloud. Minta guru membuka Portal Guru sekali (otomatis mengunggah file lama hingga 20 MB) atau menyimpan ulang perangkat ajar ini.';
    return;
  }
  if (_kepsekActivePreviewUrl) {
    try { URL.revokeObjectURL(_kepsekActivePreviewUrl); } catch (e) {}
  }
  const url = URL.createObjectURL(rec.blob);
  _kepsekActivePreviewUrl = url;
  const isPdf = /pdf/i.test(rec.fileType || '') || /\.pdf$/i.test(rec.fileName || '');
  const isImg = /image\//i.test(rec.fileType || '') || /\.(png|jpe?g|webp|gif)$/i.test(rec.fileName || '');

  if (isPdf) {
    box.style.padding = '0';
    box.innerHTML = `<iframe src="${url}" title="Pratinjau PDF" style="width:100%;height:460px;border:none;border-radius:8px;background:#fff;"></iframe>`;
  } else if (isImg) {
    box.innerHTML = `<img src="${url}" alt="${escapeHtml(rec.fileName)}" style="max-width:100%;max-height:440px;border-radius:8px;object-fit:contain;" />`;
  } else {
    box.innerHTML = `
      <div style="padding:10px;">
        <div style="font-weight:700;color:var(--text);margin-bottom:4px;">Dokumen siap dibuka: ${escapeHtml(rec.fileName)}</div>
        <div style="font-size:12px;">Format dokumen Office (Word / PPT / Excel) dapat langsung diunduh &amp; dibuka menggunakan tombol <strong>Unduh File</strong> di atas.</div>
      </div>
    `;
  }
}

async function openKepsekMaterialFileInNewTab(teacherId, materialId) {
  const schoolCode = getSchoolCodeForAccount();
  const rec = typeof getMaterialFileBlob === 'function' ? await getMaterialFileBlob(materialId, schoolCode) : null;
  if (!rec || !rec.blob) {
    showToast('File lampiran belum tersedia di Cloud. Pastikan guru sudah menyimpan perangkat ajar ini.', 'error');
    return;
  }
  const url = URL.createObjectURL(rec.blob);
  const canPreview = /pdf|image\//i.test(rec.fileType || '') || /\.(pdf|png|jpe?g|webp|gif)$/i.test(rec.fileName || '');
  if (canPreview) {
    window.open(url, '_blank', 'noopener,noreferrer');
  } else {
    const a = document.createElement('a');
    a.href = url;
    a.download = rec.fileName || 'dokumen-perangkat-ajar';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 60000);
}

async function downloadKepsekMaterialFile(teacherId, materialId) {
  const schoolCode = getSchoolCodeForAccount();
  showToast('Menyiapkan dokumen dari Cloud...', 'info');
  const rec = typeof getMaterialFileBlob === 'function' ? await getMaterialFileBlob(materialId, schoolCode) : null;
  if (!rec || !rec.blob) {
    showToast('File lampiran belum tersedia di Cloud. Minta guru membuka Portal Guru sekali agar file tersinkron otomatis.', 'error');
    return;
  }
  const url = URL.createObjectURL(rec.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = rec.fileName || 'dokumen-perangkat-ajar';
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast(`Mengunduh dokumen "${rec.fileName}"...`, 'success');
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 15000);
}

/* ============================================================================
   BUKA DETAIL & UNDUH JURNAL MENGAJAR GURU DI PORTAL KEPALA SEKOLAH (WORD / EXCEL / PDF)
   ============================================================================ */
function openKepsekJournalDetailModal(teacherId, journalId) {
  const teacher = getSchoolTeachersDirectory().find(t => t.id === teacherId);
  const j = (teacher?.journals || []).find(item => item.id === journalId);
  if (!j) return;

  openModal({
    title: `Jurnal Mengajar — ${teacher.teacherName}`,
    wide: true,
    bodyHtml: `
      <div class="stack" style="gap:12px;">
        <div class="row" style="gap:8px;flex-wrap:wrap;">
          <span class="badge badge-teal">${formatDateID(j.date)}</span>
          <span class="badge badge-indigo">Kelas ${escapeHtml(j.className || '-')}</span>
          <span class="badge badge-neutral">${escapeHtml(j.subject || '-')}</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <tbody>
              <tr><th style="width:28%;">Guru Pengajar</th><td class="font-bold">${escapeHtml(teacher.teacherName)}</td></tr>
              <tr><th>Materi Pokok</th><td class="font-bold">${escapeHtml(j.topic || '-')}</td></tr>
              <tr><th>Kegiatan Pembelajaran</th><td style="white-space:pre-wrap;">${escapeHtml(j.activity || '-')}</td></tr>
              <tr><th>Catatan / Refleksi</th><td style="white-space:pre-wrap;">${escapeHtml(j.notes || '-')}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline btn-sm" onclick="downloadKepsekTeacherJournalsWord('${escapeHtml(teacherId)}', '${escapeHtml(journalId)}')">${icon('fileText')} Unduh Word</button>
      <button type="button" class="btn btn-outline btn-sm" onclick="printKepsekTeacherJournals('${escapeHtml(teacherId)}', '${escapeHtml(journalId)}')">${icon('printer')} Cetak / PDF</button>
      <button type="button" class="btn btn-primary btn-sm" onclick="closeModal()">Tutup</button>
    `
  });
}

function buildKepsekJournalsDocBody(teacher, singleJournalId = '') {
  const hub = loadSchoolHub();
  const sp = hub.schoolProfile || {};
  const list = singleJournalId
    ? (teacher.journals || []).filter(j => j.id === singleJournalId)
    : (teacher.journals || []);

  const rows = list.map((j, i) => `
    <tr>
      <td class="text-center">${i + 1}</td>
      <td>${formatShortDateID(j.date)}</td>
      <td class="text-center">${escapeHtml(j.className || '-')}</td>
      <td>${escapeHtml(j.subject || '-')}</td>
      <td><strong>${escapeHtml(j.topic || '-')}</strong></td>
      <td>${escapeHtml(j.activity || '-')}</td>
      <td>${escapeHtml(j.notes || '-')}</td>
    </tr>
  `).join('');

  return {
    sp,
    list,
    rows,
    title: `JURNAL MENGAJAR HARIAN — ${(teacher.teacherName || 'GURU').toUpperCase()}`
  };
}

function downloadKepsekTeacherJournalsWord(teacherId, singleJournalId = '') {
  const teacher = getSchoolTeachersDirectory().find(t => t.id === teacherId);
  if (!teacher || !(teacher.journals || []).length) {
    showToast('Belum ada jurnal mengajar untuk diunduh.', 'error');
    return;
  }
  const { sp, rows, title } = buildKepsekJournalsDocBody(teacher, singleJournalId);
  const bodyHtml = `
    <div class="kop-word">
      <div style="font-size:13pt;font-weight:bold;">${escapeHtml((sp.schoolName || 'SEKOLAH / MADRASAH').toUpperCase())}</div>
      <div style="font-size:9.5pt;">${escapeHtml(sp.schoolAddress || '')}${sp.schoolNpsn ? ` • NPSN: ${escapeHtml(sp.schoolNpsn)}` : ''}</div>
      <div style="font-size:9.5pt;">Tahun Ajaran ${escapeHtml(sp.academicYear || '2026/2027')} • Semester ${escapeHtml(sp.semester || 'Ganjil')}</div>
    </div>
    <div style="text-align:center;font-size:12pt;font-weight:bold;margin:8px 0 12px;">${escapeHtml(title)}</div>
    <table class="km-table">
      <thead>
        <tr><th>No</th><th>Tanggal</th><th>Kelas</th><th>Mapel</th><th>Materi Pokok</th><th>Kegiatan Pembelajaran</th><th>Catatan</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <table style="width:100%;margin-top:22px;">
      <tr>
        <td style="width:50%;text-align:center;border:none;font-size:9.5pt;">
          Mengetahui,<br/>Kepala Sekolah<br/><br/><br/><br/>
          <u><strong>${escapeHtml(sp.principalName || '...........................')}</strong></u><br/>
          NIP. ${escapeHtml(sp.principalNip || '-')}
        </td>
        <td style="width:50%;text-align:center;border:none;font-size:9.5pt;">
          ${escapeHtml(sp.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Guru Mata Pelajaran<br/><br/><br/><br/>
          <u><strong>${escapeHtml(teacher.teacherName || '...........................')}</strong></u><br/>
          NIP. ${escapeHtml(teacher.teacherNip || '-')}
        </td>
      </tr>
    </table>
  `;
  const safeName = String(teacher.teacherName || 'Guru').replace(/[^a-zA-Z0-9]+/g, '_');
  downloadReportHtmlAsWord(bodyHtml, `Jurnal_Mengajar_${safeName}_${getTodayISO()}.doc`);
}

function exportKepsekTeacherJournalsExcel(teacherId) {
  if (typeof XLSX === 'undefined') {
    showToast('Library Excel belum siap.', 'error');
    return;
  }
  const teacher = getSchoolTeachersDirectory().find(t => t.id === teacherId);
  if (!teacher || !(teacher.journals || []).length) {
    showToast('Belum ada jurnal mengajar untuk diunduh.', 'error');
    return;
  }
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(teacher.journals.map((j, i) => ({
    No: i + 1,
    Tanggal: j.date || '-',
    Guru: teacher.teacherName,
    Kelas: j.className || '-',
    'Mata Pelajaran': j.subject || '-',
    'Materi Pokok': j.topic || '-',
    'Kegiatan Pembelajaran': j.activity || '-',
    'Catatan / Refleksi': j.notes || '-'
  })));
  XLSX.utils.book_append_sheet(wb, ws, 'Jurnal Mengajar');
  const safeName = String(teacher.teacherName || 'Guru').replace(/[^a-zA-Z0-9]+/g, '_');
  XLSX.writeFile(wb, `Jurnal_Mengajar_${safeName}_${getTodayISO()}.xlsx`);
  showToast(`Jurnal mengajar ${teacher.teacherName} berhasil diunduh ke Excel!`, 'success');
}

function printKepsekTeacherJournals(teacherId, singleJournalId = '') {
  const teacher = getSchoolTeachersDirectory().find(t => t.id === teacherId);
  if (!teacher || !(teacher.journals || []).length) return;
  const { sp, rows, title } = buildKepsekJournalsDocBody(teacher, singleJournalId);
  printDocumentHtml(`
    <div class="report-paper">
      <div class="kop-header">
        <div class="kop-school">${escapeHtml(sp.schoolName || 'SEKOLAH / MADRASAH')}</div>
        <div class="kop-sub">${escapeHtml(sp.schoolAddress || '')}${sp.schoolNpsn ? ` • NPSN: ${escapeHtml(sp.schoolNpsn)}` : ''}</div>
        <div class="kop-sub">Tahun Ajaran ${escapeHtml(sp.academicYear || '2026/2027')} • Semester ${escapeHtml(sp.semester || 'Ganjil')}</div>
      </div>
      <div class="report-title">${escapeHtml(title)}</div>
      <table class="report-table">
        <thead>
          <tr><th>No</th><th>Tanggal</th><th>Kelas</th><th>Mapel</th><th>Materi Pokok</th><th>Kegiatan Pembelajaran</th><th>Catatan</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="signature-grid">
        <div><div>Mengetahui,<br/>Kepala Sekolah</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(sp.principalName || '...........................')}</div><div>NIP. ${escapeHtml(sp.principalNip || '-')}</div></div>
        <div></div>
        <div><div>${escapeHtml(sp.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Guru Mata Pelajaran</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(teacher.teacherName || '...........................')}</div><div>NIP. ${escapeHtml(teacher.teacherNip || '-')}</div></div>
      </div>
    </div>
  `);
}

function downloadKepsekMaterialSummaryWord(teacherId, materialId) {
  const teacher = getSchoolTeachersDirectory().find(t => t.id === teacherId);
  const mat = (teacher?.teachingMaterials || []).find(m => m.id === materialId);
  if (!mat || !mat.summary) return;
  const hub = loadSchoolHub();
  const sp = hub.schoolProfile || {};
  const bodyHtml = `
    <div class="kop-word">
      <div style="font-size:13pt;font-weight:bold;">${escapeHtml((sp.schoolName || 'SEKOLAH / MADRASAH').toUpperCase())}</div>
      <div style="font-size:9.5pt;">${escapeHtml(sp.schoolAddress || '')}</div>
    </div>
    <div style="text-align:center;font-size:12pt;font-weight:bold;margin:8px 0;">${escapeHtml((mat.category || 'PERANGKAT AJAR').toUpperCase())} — ${escapeHtml(mat.title)}</div>
    <div style="font-size:9.5pt;margin-bottom:12px;">Guru: <strong>${escapeHtml(teacher.teacherName)}</strong> • Mapel: <strong>${escapeHtml(mat.subject || '-')}</strong> • Kelas: <strong>${escapeHtml(mat.className || '-')}</strong></div>
    <div style="white-space:pre-wrap;font-size:10pt;line-height:1.55;">${escapeHtml(mat.summary)}</div>
  `;
  const safeName = String(mat.title || 'Perangkat_Ajar').replace(/[^a-zA-Z0-9]+/g, '_');
  downloadReportHtmlAsWord(bodyHtml, `${safeName}.doc`);
}

function printKepsekMaterialSummary(teacherId, materialId) {
  const teacher = getSchoolTeachersDirectory().find(t => t.id === teacherId);
  const mat = (teacher?.teachingMaterials || []).find(m => m.id === materialId);
  if (!mat || !mat.summary) return;
  const hub = loadSchoolHub();
  const sp = hub.schoolProfile || {};
  printDocumentHtml(`
    <div class="report-paper">
      <div class="kop-header">
        <div class="kop-school">${escapeHtml(sp.schoolName || 'SEKOLAH / MADRASAH')}</div>
        <div class="kop-sub">${escapeHtml(sp.schoolAddress || '')}</div>
      </div>
      <div class="report-title">${escapeHtml((mat.category || 'PERANGKAT AJAR').toUpperCase())} — ${escapeHtml(mat.title)}</div>
      <p style="font-size:12px;margin-bottom:12px;">Guru: <strong>${escapeHtml(teacher.teacherName)}</strong> • Mapel: <strong>${escapeHtml(mat.subject || '-')}</strong> • Kelas: <strong>${escapeHtml(mat.className || '-')}</strong></p>
      <div style="white-space:pre-wrap;font-size:12.5px;line-height:1.6;">${escapeHtml(mat.summary)}</div>
    </div>
  `);
}

function printWaliKelasBatchReports() {
  const entries = getWaliKelasStudentReports();
  if (entries.length === 0) {
    showToast('Belum ada rapor siswa di kelas perwalian Anda.', 'error');
    return;
  }
  const combinedHtml = entries
    .map((entry, idx) => buildSchoolAdminStudentReportHtml(entry, idx < entries.length - 1))
    .join('');
  printDocumentHtml(combinedHtml);
}

/* ============================================================================
   PORTAL ADMIN: TAB JURNAL MENGAJAR, PERANGKAT AJAR, & ATUR ADMINISTRASI PORTAL GURU
   ============================================================================ */
function renderSchoolAdminJournalsTab(allJournals, dir) {
  const q = (window.schoolPortalState.adminJournalSearch || '').toLowerCase().trim();
  const tFilter = window.schoolPortalState.adminJournalTeacherFilter || 'ALL';
  const filtered = allJournals.filter(j => {
    if (tFilter !== 'ALL' && j._teacherId !== tFilter) return false;
    if (q) {
      const hay = `${j._teacherName} ${j.className} ${j.subject} ${j.topic} ${j.activity} ${j.notes}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Jurnal Mengajar Harian Seluruh Guru</h3>
          <p class="card-subtitle">Menampilkan ${filtered.length} dari ${allJournals.length} jurnal yang otomatis tersinkron dari Portal Guru</p>
        </div>
        <div class="row" style="gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-xs" onclick="downloadSchoolAdminAllJournalsWord()">${icon('fileText')} Unduh Word</button>
          <button type="button" class="btn btn-excel btn-xs" onclick="exportSchoolAdminAllJournalsExcel()">${icon('sheet')} Unduh Excel</button>
          <button type="button" class="btn btn-primary btn-xs" onclick="printSchoolAdminAllJournals()">${icon('printer')} Cetak / PDF</button>
        </div>
      </div>
      <div class="card-body">
        <div class="toolbar">
          <div class="toolbar-group" style="flex:1;min-width:220px;">
            <input type="text" class="input input-sm" style="max-width:270px;" placeholder="Cari guru, materi, kelas, mapel..." value="${escapeHtml(window.schoolPortalState.adminJournalSearch || '')}" oninput="window.schoolPortalState.adminJournalSearch=this.value; renderCurrentView();" />
            <select class="select select-sm" style="width:auto;" onchange="window.schoolPortalState.adminJournalTeacherFilter=this.value; renderCurrentView();">
              <option value="ALL" ${tFilter === 'ALL' ? 'selected' : ''}>Semua Guru (${dir.length})</option>
              ${dir.map(t => `<option value="${escapeHtml(t.id)}" ${tFilter === t.id ? 'selected' : ''}>${escapeHtml(t.teacherName)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Tanggal</th><th>Guru</th><th>Kelas / Mapel</th><th>Materi Pokok</th><th>Kegiatan &amp; Catatan</th><th class="text-right">Aksi</th></tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? '<tr><td colspan="6" class="text-center text-muted" style="padding:24px;">Belum ada jurnal mengajar yang diinput guru.</td></tr>' : filtered.map(j => `
                <tr>
                  <td style="white-space:nowrap;">${formatShortDateID(j.date)}</td>
                  <td class="font-bold">${escapeHtml(j._teacherName)}</td>
                  <td><span class="badge badge-teal">${escapeHtml(j.className || '-')}</span> ${escapeHtml(j.subject || '-')}</td>
                  <td class="font-bold">${escapeHtml(j.topic || '-')}</td>
                  <td>
                    <div>${escapeHtml(j.activity || '-')}</div>
                    ${j.notes ? `<div class="text-muted" style="font-size:11.5px;margin-top:2px;">Catatan: ${escapeHtml(j.notes)}</div>` : ''}
                  </td>
                  <td class="text-right" style="white-space:nowrap;">
                    <button type="button" class="btn btn-outline btn-xs" onclick="openKepsekJournalDetailModal('${escapeHtml(j._teacherId)}', '${escapeHtml(j.id)}')">${icon('fileText')} Buka</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function getFilteredSchoolAdminJournals() {
  const dir = getSchoolTeachersDirectory();
  const q = (window.schoolPortalState.adminJournalSearch || '').toLowerCase().trim();
  const tFilter = window.schoolPortalState.adminJournalTeacherFilter || 'ALL';
  const rows = [];
  dir.forEach(t => {
    if (tFilter !== 'ALL' && t.id !== tFilter) return;
    (t.journals || []).forEach(j => {
      if (q && !`${t.teacherName} ${j.className} ${j.subject} ${j.topic} ${j.activity} ${j.notes}`.toLowerCase().includes(q)) return;
      rows.push({ ...j, _teacherName: t.teacherName });
    });
  });
  return rows.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
}

function downloadSchoolAdminAllJournalsWord() {
  const list = getFilteredSchoolAdminJournals();
  if (list.length === 0) { showToast('Belum ada jurnal mengajar untuk diunduh.', 'error'); return; }
  const sp = loadSchoolHub().schoolProfile || {};
  const rows = list.map((j, i) => `
    <tr>
      <td class="text-center">${i + 1}</td>
      <td>${formatShortDateID(j.date)}</td>
      <td><strong>${escapeHtml(j._teacherName)}</strong></td>
      <td class="text-center">${escapeHtml(j.className || '-')}</td>
      <td>${escapeHtml(j.subject || '-')}</td>
      <td><strong>${escapeHtml(j.topic || '-')}</strong></td>
      <td>${escapeHtml(j.activity || '-')}${j.notes ? `<br/><em>${escapeHtml(j.notes)}</em>` : ''}</td>
    </tr>
  `).join('');
  downloadReportHtmlAsWord(`
    <div class="kop-word">
      <div style="font-size:13pt;font-weight:bold;">${escapeHtml((sp.schoolName || 'SEKOLAH / MADRASAH').toUpperCase())}</div>
      <div style="font-size:9.5pt;">${escapeHtml(sp.schoolAddress || '')}</div>
    </div>
    <div style="text-align:center;font-size:12pt;font-weight:bold;margin:8px 0 12px;">REKAP JURNAL MENGAJAR HARIAN GURU</div>
    <table class="km-table">
      <thead><tr><th>No</th><th>Tanggal</th><th>Guru</th><th>Kelas</th><th>Mapel</th><th>Materi Pokok</th><th>Kegiatan &amp; Catatan</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `, `Rekap_Jurnal_Mengajar_${getTodayISO()}.doc`);
}

function exportSchoolAdminAllJournalsExcel() {
  if (typeof XLSX === 'undefined') { showToast('Library Excel belum siap.', 'error'); return; }
  const list = getFilteredSchoolAdminJournals();
  if (list.length === 0) { showToast('Belum ada jurnal mengajar untuk diunduh.', 'error'); return; }
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(list.map((j, i) => ({
    No: i + 1, Tanggal: j.date || '-', Guru: j._teacherName || '-', Kelas: j.className || '-',
    'Mata Pelajaran': j.subject || '-', 'Materi Pokok': j.topic || '-', Kegiatan: j.activity || '-', Catatan: j.notes || '-'
  })));
  XLSX.utils.book_append_sheet(wb, ws, 'Jurnal Mengajar');
  XLSX.writeFile(wb, `Rekap_Jurnal_Mengajar_${getTodayISO()}.xlsx`);
  showToast('Rekap jurnal mengajar berhasil diunduh ke Excel!', 'success');
}

function printSchoolAdminAllJournals() {
  const list = getFilteredSchoolAdminJournals();
  if (list.length === 0) { showToast('Belum ada jurnal mengajar untuk dicetak.', 'error'); return; }
  const sp = loadSchoolHub().schoolProfile || {};
  const rows = list.map((j, i) => `
    <tr>
      <td class="text-center">${i + 1}</td>
      <td>${formatShortDateID(j.date)}</td>
      <td><strong>${escapeHtml(j._teacherName)}</strong></td>
      <td class="text-center">${escapeHtml(j.className || '-')}</td>
      <td>${escapeHtml(j.subject || '-')}</td>
      <td><strong>${escapeHtml(j.topic || '-')}</strong></td>
      <td>${escapeHtml(j.activity || '-')}${j.notes ? `<br/><span style="font-size:10.5px;color:#475569;">${escapeHtml(j.notes)}</span>` : ''}</td>
    </tr>
  `).join('');
  printDocumentHtml(`
    <div class="report-paper">
      <div class="kop-header">
        <div class="kop-school">${escapeHtml(sp.schoolName || 'SEKOLAH / MADRASAH')}</div>
        <div class="kop-sub">${escapeHtml(sp.schoolAddress || '')}</div>
      </div>
      <div class="report-title">REKAP JURNAL MENGAJAR HARIAN GURU</div>
      <table class="report-table">
        <thead><tr><th>No</th><th>Tanggal</th><th>Guru</th><th>Kelas</th><th>Mapel</th><th>Materi Pokok</th><th>Kegiatan &amp; Catatan</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `);
}

function renderSchoolAdminMaterialsTab(allMaterials, dir) {
  const q = (window.schoolPortalState.adminMatSearch || '').toLowerCase().trim();
  const tFilter = window.schoolPortalState.adminMatTeacherFilter || 'ALL';
  const cFilter = window.schoolPortalState.adminMatCatFilter || 'ALL';
  const categories = Array.from(new Set(allMaterials.map(m => m.category).filter(Boolean))).sort();

  const filtered = allMaterials.filter(m => {
    if (tFilter !== 'ALL' && m._teacherId !== tFilter) return false;
    if (cFilter !== 'ALL' && m.category !== cFilter) return false;
    if (q) {
      const hay = `${m._teacherName} ${m.title} ${m.category} ${m.subject} ${m.className} ${m.fileName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Perangkat Ajar Seluruh Guru</h3>
          <p class="card-subtitle">Menampilkan ${filtered.length} dari ${allMaterials.length} dokumen Modul Ajar, RPP, LKPD, &amp; bahan ajar yang tersinkron dari Portal Guru</p>
        </div>
      </div>
      <div class="card-body">
        <div class="toolbar">
          <div class="toolbar-group" style="flex:1;min-width:220px;">
            <input type="text" class="input input-sm" style="max-width:260px;" placeholder="Cari judul, guru, mapel, file..." value="${escapeHtml(window.schoolPortalState.adminMatSearch || '')}" oninput="window.schoolPortalState.adminMatSearch=this.value; renderCurrentView();" />
            <select class="select select-sm" style="width:auto;" onchange="window.schoolPortalState.adminMatTeacherFilter=this.value; renderCurrentView();">
              <option value="ALL" ${tFilter === 'ALL' ? 'selected' : ''}>Semua Guru (${dir.length})</option>
              ${dir.map(t => `<option value="${escapeHtml(t.id)}" ${tFilter === t.id ? 'selected' : ''}>${escapeHtml(t.teacherName)}</option>`).join('')}
            </select>
            <select class="select select-sm" style="width:auto;" onchange="window.schoolPortalState.adminMatCatFilter=this.value; renderCurrentView();">
              <option value="ALL" ${cFilter === 'ALL' ? 'selected' : ''}>Semua Kategori</option>
              ${categories.map(c => `<option value="${escapeHtml(c)}" ${cFilter === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
        </div>
        ${filtered.length === 0 ? '<div class="empty-state"><h4>Belum ada perangkat ajar</h4><p>Perangkat ajar yang disimpan guru di Portal Guru otomatis muncul di sini dan dapat dibuka/diunduh langsung.</p></div>' : `
          <div class="materials-grid">
            ${filtered.map(m => `
              <div class="material-card">
                <div class="material-card-top">
                  <span class="badge badge-teal">${escapeHtml(m.category || 'Perangkat Ajar')}</span>
                  <span class="badge badge-indigo">Guru: ${escapeHtml(m._teacherName)}</span>
                </div>
                <h4 class="material-card-title">${escapeHtml(m.title)}</h4>
                <div class="material-card-meta">${escapeHtml(m.subject || '-')} • Kelas ${escapeHtml(m.className || '-')}${m.updatedAt ? ` • ${formatShortDateID(String(m.updatedAt).slice(0, 10))}` : ''}</div>
                ${m.summary ? `<p class="material-card-summary">${escapeHtml(m.summary.replace(/[#*|>`]/g, '').slice(0, 200))}</p>` : ''}
                <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-primary btn-xs" onclick="openKepsekMaterialDetailModal('${escapeHtml(m._teacherId)}', '${escapeHtml(m.id)}')">${icon('fileText')} Buka Dokumen</button>
                  ${m.fileName ? `<button type="button" class="btn btn-outline btn-xs" onclick="downloadKepsekMaterialFile('${escapeHtml(m._teacherId)}', '${escapeHtml(m.id)}')">${icon('download')} Unduh File</button>` : ''}
                  ${m.linkUrl ? `<a href="${escapeHtml(/^https?:\/\//i.test(m.linkUrl) ? m.linkUrl : 'https://' + m.linkUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">Buka Tautan ↗</a>` : ''}
                </div>
                ${m.fileName ? `<div class="text-muted" style="font-size:11px;margin-top:5px;">📎 ${escapeHtml(m.fileName)}${m.fileSize && typeof formatFileSize === 'function' ? ` (${formatFileSize(m.fileSize)})` : ''}</div>` : ''}
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>
  `;
}

const CUSTOM_ADMIN_QUICK_TEMPLATES = [
  { title: 'Program Tahunan (Prota)', category: 'Perencanaan', description: 'Unggah atau isi Program Tahunan mata pelajaran yang diampu untuk tahun ajaran berjalan.' },
  { title: 'Program Semester (Promes)', category: 'Perencanaan', description: 'Unggah atau isi Program Semester (Promes) sesuai alokasi minggu efektif.' },
  { title: 'Analisis Hasil Ulangan', category: 'Evaluasi', description: 'Laporkan hasil analisis ketuntasan ulangan harian / sumatif dan rencana tindak lanjut.' },
  { title: 'Program Remedial & Pengayaan', category: 'Pembinaan', description: 'Catat pelaksanaan bimbingan remedial bagi siswa belum tuntas dan pengayaan bagi siswa tuntas.' },
  { title: 'Laporan Piket Guru', category: 'Laporan Harian', description: 'Isi rekap kehadiran guru/siswa, kejadian penting, dan catatan piket harian.' },
  { title: 'Laporan Kunjungan Rumah (Home Visit)', category: 'Pembinaan', description: 'Dokumentasikan hasil kunjungan rumah / koordinasi bersama orang tua siswa.' },
  { title: 'Daftar Inventaris Kelas', category: 'Sarpras', description: 'Catat kondisi sarana prasarana dan inventaris ruang kelas/laboratorium.' }
];

function renderSchoolAdminCustomItemsTab(customItems, allCustomSubs, dir) {
  const selectedId = window.schoolPortalState.adminCustomSelectedId || 'ALL';
  const filteredSubs = selectedId === 'ALL'
    ? allCustomSubs
    : allCustomSubs.filter(s => s.adminItemId === selectedId);
  const itemById = new Map(customItems.map(i => [i.id, i]));

  return `
    <div class="stack" style="gap:16px;">
      <!-- Daftar Jenis Administrasi yang Diatur Admin untuk Portal Guru -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Jenis Administrasi yang Muncul di Portal Guru</h3>
            <p class="card-subtitle">Tambahkan administrasi apa saja sesuai kebutuhan sekolah — otomatis tampil di menu samping Portal Guru untuk diisi oleh guru</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" onclick="openSchoolCustomAdminItemModal()">${icon('plus')} Tambah Administrasi Baru</button>
        </div>
        <div class="card-body">
          <div style="margin-bottom:14px;">
            <div class="text-muted" style="font-size:12px;margin-bottom:6px;">Tambah cepat contoh administrasi sekolah:</div>
            <div class="row" style="gap:6px;flex-wrap:wrap;">
              ${CUSTOM_ADMIN_QUICK_TEMPLATES.map((tpl, idx) => `
                <button type="button" class="quick-fill-chip" onclick="quickAddSchoolCustomAdminTemplate(${idx})">+ ${escapeHtml(tpl.title)}</button>
              `).join('')}
            </div>
          </div>

          ${customItems.length === 0 ? `
            <div class="empty-state">
              <h4>Belum ada administrasi tambahan untuk Portal Guru</h4>
              <p>Klik <strong>Tambah Administrasi Baru</strong> atau pilih contoh cepat di atas. Setiap item aktif otomatis muncul di Portal Guru agar dapat diisi/diunggah oleh guru.</p>
            </div>
          ` : `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Nama Administrasi &amp; Petunjuk</th>
                    <th>Kolom Isian Guru</th>
                    <th>Target &amp; Tenggat</th>
                    <th class="text-center">Isian Guru</th>
                    <th>Status di Portal Guru</th>
                    <th class="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  ${customItems.map(item => {
                    const subCount = allCustomSubs.filter(s => s.adminItemId === item.id).length;
                    const fields = item.fields || {};
                    const activeFields = [
                      fields.date !== false ? 'Tanggal' : '',
                      fields.className !== false ? 'Kelas' : '',
                      fields.subject !== false ? 'Mapel' : '',
                      fields.notes !== false ? 'Uraian' : '',
                      fields.file !== false ? 'Upload File' : '',
                      fields.link !== false ? 'Link Drive' : ''
                    ].filter(Boolean);
                    const targetLabel = item.targetTeacherId && item.targetTeacherId !== 'ALL'
                      ? (dir.find(t => t.id === item.targetTeacherId)?.teacherName || 'Guru Tertentu')
                      : 'Semua Guru';
                    return `
                      <tr>
                        <td>
                          <div class="font-bold">${escapeHtml(item.title)}</div>
                          <div style="margin-top:2px;"><span class="badge badge-teal" style="font-size:10.5px;">${escapeHtml(item.category || 'Administrasi Sekolah')}</span></div>
                          ${item.description ? `<div class="text-muted" style="font-size:11.5px;margin-top:3px;">${escapeHtml(item.description)}</div>` : ''}
                        </td>
                        <td style="font-size:12px;">${activeFields.join(', ') || 'Judul & Uraian'}</td>
                        <td style="font-size:12px;">
                          <div><strong>${escapeHtml(targetLabel)}</strong></div>
                          ${item.deadline ? `<div class="text-muted">Batas: ${formatShortDateID(item.deadline)}</div>` : ''}
                        </td>
                        <td class="text-center">
                          <button type="button" class="btn btn-outline btn-xs" onclick="window.schoolPortalState.adminCustomSelectedId='${escapeHtml(item.id)}'; renderCurrentView();">${subCount} isian</button>
                        </td>
                        <td>
                          <span class="badge ${item.active !== false ? 'badge-success' : 'badge-neutral'}">${item.active !== false ? 'Aktif di Portal Guru' : 'Disembunyikan'}</span>
                        </td>
                        <td class="text-right" style="white-space:nowrap;">
                          <div class="row" style="justify-content:flex-end;gap:5px;">
                            <button type="button" class="btn btn-outline btn-xs" onclick="toggleSchoolCustomAdminItemStatus('${escapeHtml(item.id)}')">${item.active !== false ? 'Sembunyikan' : 'Tampilkan'}</button>
                            <button type="button" class="btn btn-outline btn-xs" onclick="openSchoolCustomAdminItemModal('${escapeHtml(item.id)}')" title="Edit">${icon('edit')}</button>
                            <button type="button" class="btn btn-danger-soft btn-xs" onclick="deleteSchoolCustomAdminItem('${escapeHtml(item.id)}')" title="Hapus">${icon('trash')}</button>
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

      <!-- Rekap Hasil Isian Guru atas Administrasi Tambahan -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Rekap Isian Guru — Administrasi Portal Guru</h3>
            <p class="card-subtitle">Menampilkan ${filteredSubs.length} isian yang telah dikirim guru dari Portal Guru</p>
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap;">
            <select class="select select-sm" style="width:auto;" onchange="window.schoolPortalState.adminCustomSelectedId=this.value; renderCurrentView();">
              <option value="ALL" ${selectedId === 'ALL' ? 'selected' : ''}>Semua Jenis Administrasi (${allCustomSubs.length})</option>
              ${customItems.map(i => `<option value="${escapeHtml(i.id)}" ${selectedId === i.id ? 'selected' : ''}>${escapeHtml(i.title)}</option>`).join('')}
            </select>
            ${filteredSubs.length > 0 ? `<button type="button" class="btn btn-excel btn-xs" onclick="exportSchoolCustomAdminSubsExcel()">${icon('sheet')} Export Excel</button>` : ''}
          </div>
        </div>
        <div class="card-body">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Tanggal</th><th>Jenis Administrasi</th><th>Guru Pengisi</th><th>Judul / Kelas / Mapel</th><th>Uraian &amp; Lampiran</th><th class="text-right">Aksi</th></tr>
              </thead>
              <tbody>
                ${filteredSubs.length === 0 ? '<tr><td colspan="6" class="text-center text-muted" style="padding:22px;">Belum ada isian guru untuk administrasi ini.</td></tr>' : filteredSubs.map(sub => {
                  const item = itemById.get(sub.adminItemId);
                  const safeLink = sub.linkUrl ? (/^https?:\/\//i.test(sub.linkUrl) ? sub.linkUrl : `https://${sub.linkUrl}`) : '';
                  return `
                    <tr>
                      <td style="white-space:nowrap;">${formatShortDateID(sub.date || sub.updatedAt || getTodayISO())}</td>
                      <td><span class="badge badge-teal">${escapeHtml(item?.title || 'Administrasi')}</span></td>
                      <td class="font-bold">${escapeHtml(sub._teacherName || '-')}</td>
                      <td>
                        <div class="font-bold">${escapeHtml(sub.title || '-')}</div>
                        <div class="text-muted" style="font-size:11.5px;">${[sub.className ? `Kelas ${sub.className}` : '', sub.subject || ''].filter(Boolean).join(' • ') || '-'}</div>
                      </td>
                      <td>
                        ${sub.notes ? `<div style="font-size:12.5px;white-space:pre-wrap;">${escapeHtml(sub.notes.slice(0, 180))}${sub.notes.length > 180 ? '...' : ''}</div>` : ''}
                        ${sub.fileName ? `<div style="font-size:11.5px;color:var(--primary);margin-top:3px;">📎 ${escapeHtml(sub.fileName)}${sub.fileSize && typeof formatFileSize === 'function' ? ` (${formatFileSize(sub.fileSize)})` : ''}</div>` : ''}
                      </td>
                      <td class="text-right" style="white-space:nowrap;">
                        <div class="row" style="justify-content:flex-end;gap:5px;">
                          <button type="button" class="btn btn-outline btn-xs" onclick="openCustomSubmissionDetailModal('${escapeHtml(sub._teacherId)}', '${escapeHtml(sub.id)}')">${icon('fileText')} Buka</button>
                          ${sub.fileName ? `<button type="button" class="btn btn-primary btn-xs" onclick="downloadCustomSubmissionFile('${escapeHtml(sub.id)}')">${icon('download')} Unduh</button>` : ''}
                          ${safeLink ? `<a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">Link ↗</a>` : ''}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
}

async function quickAddSchoolCustomAdminTemplate(idx) {
  const tpl = CUSTOM_ADMIN_QUICK_TEMPLATES[idx];
  if (!tpl) return;
  const code = getSchoolCodeForAccount();
  const hub = loadSchoolHub(code);
  hub.customAdminItems = Array.isArray(hub.customAdminItems) ? hub.customAdminItems : [];
  if (hub.customAdminItems.some(i => String(i.title || '').trim().toLowerCase() === tpl.title.toLowerCase())) {
    showToast(`"${tpl.title}" sudah ada di daftar administrasi Portal Guru.`, 'info');
    return;
  }
  hub.customAdminItems.unshift({
    id: generateId('cadm'),
    title: tpl.title,
    category: tpl.category,
    description: tpl.description,
    targetTeacherId: 'ALL',
    deadline: '',
    active: true,
    fields: { date: true, className: true, subject: true, notes: true, file: true, link: true },
    createdAt: new Date().toISOString()
  });
  saveSchoolHub(hub, code);
  await pushSchoolRosterToCloud(code, hub);
  showToast(`"${tpl.title}" ditambahkan & otomatis muncul di Portal Guru!`, 'success');
  renderCurrentView();
}

function openSchoolCustomAdminItemModal(editId = '') {
  const hub = loadSchoolHub();
  const existing = editId ? (hub.customAdminItems || []).find(i => i.id === editId) : null;
  const teachers = getSchoolManagedAccounts().filter(a => getAccountPortalRole(a) === 'guru');
  const f = existing?.fields || { date: true, className: true, subject: true, notes: true, file: true, link: true };

  openModal({
    title: existing ? `Edit Administrasi — ${existing.title}` : 'Tambah Jenis Administrasi untuk Portal Guru',
    wide: true,
    bodyHtml: `
      <form id="school-custom-admin-form" class="form-grid" onsubmit="saveSchoolCustomAdminItemModal(event, '${escapeHtml(editId)}')">
        <div class="form-group full">
          <label class="form-label" for="cadm-title">Nama Administrasi (Akan Muncul sebagai Menu di Portal Guru) *</label>
          <input id="cadm-title" class="input" required value="${escapeHtml(existing?.title || '')}" placeholder="Contoh: Laporan Piket Guru, Program Remedial, Analisis Hasil Ulangan, Prota/Promes..." />
        </div>
        <div class="form-group">
          <label class="form-label" for="cadm-category">Kategori / Kelompok</label>
          <input id="cadm-category" class="input" value="${escapeHtml(existing?.category || 'Administrasi Sekolah')}" placeholder="Contoh: Perencanaan, Evaluasi, Laporan Harian..." />
        </div>
        <div class="form-group">
          <label class="form-label" for="cadm-target">Target Guru</label>
          <select id="cadm-target" class="select">
            <option value="ALL" ${(existing?.targetTeacherId || 'ALL') === 'ALL' ? 'selected' : ''}>Semua Guru di Sekolah</option>
            ${teachers.map(t => `<option value="${escapeHtml(t.id)}" ${existing?.targetTeacherId === t.id ? 'selected' : ''}>Khusus: ${escapeHtml(t.teacherName)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="cadm-deadline">Batas Waktu Pengisian (Opsional)</label>
          <input id="cadm-deadline" type="date" class="input" value="${escapeHtml(existing?.deadline || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="cadm-active">Status Tampil di Portal Guru</label>
          <select id="cadm-active" class="select">
            <option value="1" ${existing?.active !== false ? 'selected' : ''}>Aktif — Otomatis Muncul di Portal Guru</option>
            <option value="0" ${existing?.active === false ? 'selected' : ''}>Disembunyikan Sementara</option>
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label" for="cadm-desc">Petunjuk / Keterangan Pengisian untuk Guru</label>
          <textarea id="cadm-desc" class="textarea" rows="2" placeholder="Tuliskan petunjuk singkat tentang data atau dokumen apa yang perlu diisi/diunggah oleh guru...">${escapeHtml(existing?.description || '')}</textarea>
        </div>
        <div class="form-group full">
          <label class="form-label">Kolom Isian yang Disediakan di Portal Guru</label>
          <div class="row" style="gap:14px;flex-wrap:wrap;padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--surface-alt);">
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;"><input id="cadm-f-date" type="checkbox" ${f.date !== false ? 'checked' : ''} /> Tanggal</label>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;"><input id="cadm-f-class" type="checkbox" ${f.className !== false ? 'checked' : ''} /> Kelas / Rombel</label>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;"><input id="cadm-f-subject" type="checkbox" ${f.subject !== false ? 'checked' : ''} /> Mata Pelajaran</label>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;"><input id="cadm-f-notes" type="checkbox" ${f.notes !== false ? 'checked' : ''} /> Uraian / Catatan</label>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;"><input id="cadm-f-file" type="checkbox" ${f.file !== false ? 'checked' : ''} /> Unggah File (maks. 20 MB)</label>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;"><input id="cadm-f-link" type="checkbox" ${f.link !== false ? 'checked' : ''} /> Tautan Google Drive / Link</label>
          </div>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="school-custom-admin-form" class="btn btn-primary">${existing ? 'Simpan Perubahan' : 'Tambahkan ke Portal Guru'}</button>
    `
  });
}

async function saveSchoolCustomAdminItemModal(e, editId = '') {
  e.preventDefault();
  const title = (document.getElementById('cadm-title')?.value || '').trim();
  if (!title) { showToast('Nama administrasi wajib diisi.', 'error'); return; }
  const code = getSchoolCodeForAccount();
  const hub = loadSchoolHub(code);
  hub.customAdminItems = Array.isArray(hub.customAdminItems) ? hub.customAdminItems : [];

  const payload = {
    title,
    category: (document.getElementById('cadm-category')?.value || '').trim() || 'Administrasi Sekolah',
    targetTeacherId: document.getElementById('cadm-target')?.value || 'ALL',
    deadline: document.getElementById('cadm-deadline')?.value || '',
    active: document.getElementById('cadm-active')?.value !== '0',
    description: (document.getElementById('cadm-desc')?.value || '').trim(),
    fields: {
      date: Boolean(document.getElementById('cadm-f-date')?.checked),
      className: Boolean(document.getElementById('cadm-f-class')?.checked),
      subject: Boolean(document.getElementById('cadm-f-subject')?.checked),
      notes: Boolean(document.getElementById('cadm-f-notes')?.checked),
      file: Boolean(document.getElementById('cadm-f-file')?.checked),
      link: Boolean(document.getElementById('cadm-f-link')?.checked)
    },
    updatedAt: new Date().toISOString()
  };

  if (editId) {
    const idx = hub.customAdminItems.findIndex(i => i.id === editId);
    if (idx !== -1) hub.customAdminItems[idx] = { ...hub.customAdminItems[idx], ...payload };
  } else {
    hub.customAdminItems.unshift({
      id: generateId('cadm'),
      createdAt: new Date().toISOString(),
      ...payload
    });
  }

  saveSchoolHub(hub, code);
  await pushSchoolRosterToCloud(code, hub);
  closeModal();
  showToast(`"${title}" tersimpan & otomatis muncul di Portal Guru!`, 'success');
  renderCurrentView();
}

async function toggleSchoolCustomAdminItemStatus(itemId) {
  const code = getSchoolCodeForAccount();
  const hub = loadSchoolHub(code);
  const item = (hub.customAdminItems || []).find(i => i.id === itemId);
  if (!item) return;
  item.active = item.active === false;
  item.updatedAt = new Date().toISOString();
  saveSchoolHub(hub, code);
  await pushSchoolRosterToCloud(code, hub);
  showToast(`"${item.title}" ${item.active ? 'ditampilkan di Portal Guru' : 'disembunyikan dari Portal Guru'}.`, 'info');
  renderCurrentView();
}

function deleteSchoolCustomAdminItem(itemId) {
  const code = getSchoolCodeForAccount();
  const hub = loadSchoolHub(code);
  const item = (hub.customAdminItems || []).find(i => i.id === itemId);
  if (!item) return;
  confirmAction(
    'Hapus Jenis Administrasi',
    `Hapus "${item.title}" dari daftar administrasi Portal Guru?`,
    async () => {
      hub.customAdminItems = (hub.customAdminItems || []).filter(i => i.id !== itemId);
      if (window.schoolPortalState.adminCustomSelectedId === itemId) {
        window.schoolPortalState.adminCustomSelectedId = 'ALL';
      }
      saveSchoolHub(hub, code);
      await pushSchoolRosterToCloud(code, hub);
      showToast(`"${item.title}" dihapus dari Portal Guru.`, 'info');
      renderCurrentView();
    },
    'Ya, Hapus',
    true
  );
}

function exportSchoolCustomAdminSubsExcel() {
  if (typeof XLSX === 'undefined') { showToast('Library Excel belum siap.', 'error'); return; }
  const hub = loadSchoolHub();
  const itemById = new Map((hub.customAdminItems || []).map(i => [i.id, i]));
  const selectedId = window.schoolPortalState.adminCustomSelectedId || 'ALL';
  const rows = [];
  getSchoolTeachersDirectory().forEach(t => {
    (t.customAdminSubmissions || []).forEach(sub => {
      if (selectedId !== 'ALL' && sub.adminItemId !== selectedId) return;
      rows.push({
        No: rows.length + 1,
        Tanggal: sub.date || '-',
        'Jenis Administrasi': itemById.get(sub.adminItemId)?.title || 'Administrasi',
        'Guru Pengisi': t.teacherName || '-',
        Judul: sub.title || '-',
        Kelas: sub.className || '-',
        'Mata Pelajaran': sub.subject || '-',
        'Uraian / Catatan': sub.notes || '-',
        Lampiran: sub.fileName || sub.linkUrl || '-'
      });
    });
  });
  if (rows.length === 0) { showToast('Belum ada data isian guru.', 'error'); return; }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Administrasi Guru');
  XLSX.writeFile(wb, `Rekap_Administrasi_Tambahan_${getTodayISO()}.xlsx`);
  showToast('Rekap isian administrasi guru berhasil diunduh ke Excel!', 'success');
}

/* ============================================================================
   PORTAL GURU SEKOLAH: MENU & HALAMAN OTOMATIS UNTUK ADMINISTRASI DARI ADMIN
   ============================================================================ */
function getActiveCustomAdminItemsForGuru(account = activeAccount) {
  if (!account) return [];
  if (!isSchoolLicenseAccount(account)) return [];
  if (getAccountPortalRole(account) !== 'guru') return [];
  const hub = loadSchoolHub(account);
  return (hub.customAdminItems || []).filter(item => {
    if (!item || item.active === false) return false;
    if (item.targetTeacherId && item.targetTeacherId !== 'ALL' && item.targetTeacherId !== account.id) return false;
    return true;
  });
}

function getActiveGuruCustomAdminItem() {
  const items = getActiveCustomAdminItemsForGuru(activeAccount);
  const id = window.schoolPortalState.guruActiveCustomAdminId;
  return items.find(i => i.id === id) || items[0] || null;
}

function renderGuruCustomAdminSidebarGroup(account = activeAccount) {
  // Semua administrasi dari Admin Sekolah (Perangkat Ajar, Jurnal Mengajar, & Administrasi Kustom)
  // kini disatukan dalam satu menu "Administrasi" di Portal Guru agar rapi dan tidak terpencar.
  const box = document.getElementById('sidebar-school-custom-admin-group');
  if (box) {
    box.classList.add('hidden');
    box.innerHTML = '';
  }
}

function openGuruCustomAdminItem(itemId) {
  window.schoolPortalState.guruActiveCustomAdminId = itemId;
  window.schoolPortalState.guruAdminMainTab = `custom:${itemId}`;
  navigateTo('materials');
}

let _pendingCustomSubFile = null;

function renderSchoolGuruUnifiedAdminView() {
  const customItems = getActiveCustomAdminItemsForGuru(activeAccount);
  const subs = Array.isArray(appState?.customAdminSubmissions) ? appState.customAdminSubmissions : [];
  const matCount = (appState?.teachingMaterials || []).length;
  const journalCount = (appState?.journals || []).length;

  let activeTab = window.schoolPortalState.guruAdminMainTab || 'materials';
  if (activeTab.startsWith('custom:')) {
    const cid = activeTab.slice(7);
    if (!customItems.some(i => i.id === cid)) {
      activeTab = 'materials';
      window.schoolPortalState.guruAdminMainTab = 'materials';
    }
  } else if (activeTab !== 'materials' && activeTab !== 'journal') {
    activeTab = 'materials';
    window.schoolPortalState.guruAdminMainTab = 'materials';
  }

  let bodyHtml = '';
  if (activeTab === 'journal') {
    bodyHtml = typeof renderTeachingJournalTab === 'function' ? renderTeachingJournalTab() : '';
  } else if (activeTab.startsWith('custom:')) {
    const cid = activeTab.slice(7);
    const item = customItems.find(i => i.id === cid);
    window.schoolPortalState.guruActiveCustomAdminId = cid;
    bodyHtml = item ? renderGuruSingleCustomAdminBody(item) : '';
  } else {
    bodyHtml = typeof renderMaterialsView === 'function' ? renderMaterialsView() : '';
  }

  return `
    <div class="stack">
      <div class="card">
        <div class="card-body" style="padding:12px 16px;">
          <div class="tabs" style="flex-wrap:wrap;gap:4px;">
            <button type="button" class="tab-btn ${activeTab === 'materials' ? 'active' : ''}" onclick="window.schoolPortalState.guruAdminMainTab='materials'; renderCurrentView();">
              ${icon('bookOpen')} Perangkat Ajar (${matCount})
            </button>
            <button type="button" class="tab-btn ${activeTab === 'journal' ? 'active' : ''}" onclick="window.schoolPortalState.guruAdminMainTab='journal'; renderCurrentView();">
              ${icon('clipboard')} Jurnal Mengajar (${journalCount})
            </button>
            ${customItems.map(it => {
              const cnt = subs.filter(s => s.adminItemId === it.id).length;
              const key = `custom:${it.id}`;
              return `
                <button type="button" class="tab-btn ${activeTab === key ? 'active' : ''}" onclick="window.schoolPortalState.guruAdminMainTab='${escapeHtml(key)}'; window.schoolPortalState.guruActiveCustomAdminId='${escapeHtml(it.id)}'; renderCurrentView();">
                  ${icon('fileText')} ${escapeHtml(it.title)} (${cnt})
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      ${bodyHtml}
    </div>
  `;
}

function renderGuruCustomAdminView() {
  return renderSchoolGuruUnifiedAdminView();
}

function renderGuruSingleCustomAdminBody(item) {
  if (!item) return '';
  if (!Array.isArray(appState.customAdminSubmissions)) appState.customAdminSubmissions = [];
  const list = appState.customAdminSubmissions
    .filter(s => s.adminItemId === item.id)
    .sort((a, b) => String(b.updatedAt || b.date || '').localeCompare(String(a.updatedAt || a.date || '')));

  return `
    <div class="stack">
      <div class="alert alert-info" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
            <strong>${escapeHtml(item.title)}</strong>
            <span class="badge badge-teal">${escapeHtml(item.category || 'Administrasi Sekolah')}</span>
            ${item.deadline ? `<span class="badge badge-warning">Batas: ${formatShortDateID(item.deadline)}</span>` : ''}
          </div>
          <div style="font-size:12.5px;">${escapeHtml(item.description || 'Isi data atau unggah dokumen administrasi sesuai arahan Admin Sekolah. Data otomatis tersinkron ke Portal Admin Sekolah.')}</div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" onclick="openGuruCustomSubmissionModal('${escapeHtml(item.id)}')">${icon('plus')} Isi / Tambah Data</button>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Daftar Isian Anda — ${escapeHtml(item.title)}</h3>
            <p class="card-subtitle">Total ${list.length} catatan tersimpan (otomatis masuk ke Portal Admin Sekolah)</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" onclick="openGuruCustomSubmissionModal('${escapeHtml(item.id)}')">${icon('plus')} Tambah Isian</button>
        </div>
        <div class="card-body">
          ${list.length === 0 ? `
            <div class="empty-state">
              <h4>Belum ada isian untuk "${escapeHtml(item.title)}"</h4>
              <p>Klik <strong>Isi / Tambah Data</strong> untuk mulai mengisi atau mengunggah dokumen.</p>
              <button type="button" class="btn btn-primary btn-sm" onclick="openGuruCustomSubmissionModal('${escapeHtml(item.id)}')">${icon('plus')} Isi Sekarang</button>
            </div>
          ` : `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>Tanggal</th><th>Judul / Keterangan</th><th>Kelas / Mapel</th><th>Lampiran</th><th class="text-right">Aksi</th></tr>
                </thead>
                <tbody>
                  ${list.map(sub => {
                    const safeLink = sub.linkUrl ? (/^https?:\/\//i.test(sub.linkUrl) ? sub.linkUrl : `https://${sub.linkUrl}`) : '';
                    return `
                      <tr>
                        <td style="white-space:nowrap;">${formatShortDateID(sub.date || sub.updatedAt || getTodayISO())}</td>
                        <td>
                          <div class="font-bold">${escapeHtml(sub.title || '-')}</div>
                          ${sub.notes ? `<div class="text-muted" style="font-size:12px;white-space:pre-wrap;margin-top:3px;">${escapeHtml(sub.notes)}</div>` : ''}
                        </td>
                        <td>${[sub.className ? `Kelas ${escapeHtml(sub.className)}` : '', escapeHtml(sub.subject || '')].filter(Boolean).join(' • ') || '-'}</td>
                        <td>
                          ${sub.fileName ? `<button type="button" class="btn btn-outline btn-xs" onclick="downloadCustomSubmissionFile('${escapeHtml(sub.id)}')">📎 ${escapeHtml(sub.fileName)}</button>` : ''}
                          ${safeLink ? `<a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs" style="margin-left:4px;">Buka Link ↗</a>` : ''}
                          ${!sub.fileName && !safeLink ? '<span class="text-muted">-</span>' : ''}
                        </td>
                        <td class="text-right" style="white-space:nowrap;">
                          <div class="row" style="justify-content:flex-end;gap:5px;">
                            <button type="button" class="btn btn-outline btn-xs" onclick="openGuruCustomSubmissionModal('${escapeHtml(item.id)}', '${escapeHtml(sub.id)}')" title="Edit">${icon('edit')}</button>
                            <button type="button" class="btn btn-danger-soft btn-xs" onclick="deleteGuruCustomSubmission('${escapeHtml(sub.id)}')" title="Hapus">${icon('trash')}</button>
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
  `;
}

function handleCustomSubFilePick(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  if (file.size > 20 * 1024 * 1024) {
    showToast('Ukuran file melebihi batas 20 MB. Gunakan tautan Google Drive untuk file sangat besar.', 'error');
    event.target.value = '';
    return;
  }
  _pendingCustomSubFile = {
    fileName: file.name,
    fileType: file.type || 'application/octet-stream',
    fileSize: file.size,
    blob: file
  };
  const stEl = document.getElementById('csub-file-status');
  if (stEl) stEl.innerHTML = `<strong>${escapeHtml(file.name)}</strong> (${typeof formatFileSize === 'function' ? formatFileSize(file.size) : ''})`;
}

function openGuruCustomSubmissionModal(itemId, editSubId = '') {
  const item = getActiveCustomAdminItemsForGuru(activeAccount).find(i => i.id === itemId);
  if (!item) return;
  const f = item.fields || {};
  const existing = editSubId ? (appState.customAdminSubmissions || []).find(s => s.id === editSubId) : null;
  const rombels = getSchoolConfiguredClassRooms();
  const classOptions = Array.from(new Set([...rombels, ...(typeof getUniqueClasses === 'function' ? getUniqueClasses() : [])].filter(Boolean))).sort();
  _pendingCustomSubFile = null;

  openModal({
    title: existing ? `Edit Isian — ${item.title}` : `Isi ${item.title}`,
    wide: true,
    bodyHtml: `
      <form id="guru-csub-form" class="form-grid" onsubmit="saveGuruCustomSubmissionModal(event, '${escapeHtml(itemId)}', '${escapeHtml(editSubId)}')">
        <div class="form-group full">
          <label class="form-label" for="csub-title">Judul / Nama Dokumen / Kegiatan *</label>
          <input id="csub-title" class="input" required value="${escapeHtml(existing?.title || '')}" placeholder="Contoh: ${escapeHtml(item.title)} — Semester Ganjil" />
        </div>
        ${f.date !== false ? `
          <div class="form-group">
            <label class="form-label" for="csub-date">Tanggal</label>
            <input id="csub-date" type="date" class="input" value="${escapeHtml(existing?.date || getTodayISO())}" />
          </div>
        ` : ''}
        ${f.className !== false ? `
          <div class="form-group">
            <label class="form-label" for="csub-class">Kelas / Rombel</label>
            ${classOptions.length > 0 ? `
              <select id="csub-class" class="select">
                <option value="">-- Semua / Pilih Kelas --</option>
                ${classOptions.map(c => `<option value="${escapeHtml(c)}" ${existing?.className === c ? 'selected' : ''}>Kelas ${escapeHtml(c)}</option>`).join('')}
              </select>
            ` : `<input id="csub-class" class="input" value="${escapeHtml(existing?.className || '')}" placeholder="Contoh: VII-A / IX A" />`}
          </div>
        ` : ''}
        ${f.subject !== false ? `
          <div class="form-group">
            <label class="form-label" for="csub-subject">Mata Pelajaran</label>
            <input id="csub-subject" class="input" value="${escapeHtml(existing?.subject || appState?.profile?.mainSubject || '')}" placeholder="Contoh: IPA, Matematika..." />
          </div>
        ` : ''}
        ${f.notes !== false ? `
          <div class="form-group full">
            <label class="form-label" for="csub-notes">Uraian / Isi / Catatan</label>
            <textarea id="csub-notes" class="textarea" rows="4" placeholder="Tuliskan detail laporan atau catatan...">${escapeHtml(existing?.notes || '')}</textarea>
          </div>
        ` : ''}
        ${f.file !== false ? `
          <div class="form-group full">
            <label class="form-label">Unggah File Lampiran (PDF, Word, Excel, PPT, Gambar — maks. 20 MB)</label>
            <div class="material-upload-box">
              <div id="csub-file-status" class="material-file-status">
                ${existing?.fileName ? `<strong>${escapeHtml(existing.fileName)}</strong>` : '<span class="text-muted">Belum ada file dipilih (otomatis tersinkron ke Portal Admin)</span>'}
              </div>
              <button type="button" class="btn btn-outline btn-xs" onclick="document.getElementById('csub-file-input').click()">${icon('upload')} ${existing?.fileName ? 'Ganti File' : 'Pilih File'}</button>
              <input id="csub-file-input" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.webp" style="display:none;" onchange="handleCustomSubFilePick(event)" />
            </div>
          </div>
        ` : ''}
        ${f.link !== false ? `
          <div class="form-group full">
            <label class="form-label" for="csub-link">Tautan Google Drive / Link (Opsional)</label>
            <input id="csub-link" class="input" value="${escapeHtml(existing?.linkUrl || '')}" placeholder="https://drive.google.com/..." />
          </div>
        ` : ''}
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="submit" form="guru-csub-form" class="btn btn-primary">${existing ? 'Simpan Perubahan' : 'Simpan & Kirim ke Admin'}</button>
    `
  });
}

async function saveGuruCustomSubmissionModal(e, itemId, editSubId = '') {
  e.preventDefault();
  if (!Array.isArray(appState.customAdminSubmissions)) appState.customAdminSubmissions = [];
  const title = (document.getElementById('csub-title')?.value || '').trim();
  if (!title) { showToast('Judul isian wajib diisi.', 'error'); return; }

  const nowIso = new Date().toISOString();
  const payload = {
    adminItemId: itemId,
    title,
    date: document.getElementById('csub-date')?.value || getTodayISO(),
    className: (document.getElementById('csub-class')?.value || '').trim(),
    subject: (document.getElementById('csub-subject')?.value || '').trim(),
    notes: (document.getElementById('csub-notes')?.value || '').trim(),
    linkUrl: (document.getElementById('csub-link')?.value || '').trim(),
    updatedAt: nowIso
  };

  let targetId = editSubId || generateId('csub');
  const existingIdx = editSubId ? appState.customAdminSubmissions.findIndex(s => s.id === editSubId) : -1;
  const prev = existingIdx !== -1 ? appState.customAdminSubmissions[existingIdx] : null;
  let fileMeta = {
    fileName: prev?.fileName || '',
    fileSize: prev?.fileSize || 0,
    fileType: prev?.fileType || ''
  };

  if (_pendingCustomSubFile?.blob && typeof saveMaterialFileBlob === 'function') {
    fileMeta = {
      fileName: _pendingCustomSubFile.fileName,
      fileSize: _pendingCustomSubFile.fileSize,
      fileType: _pendingCustomSubFile.fileType
    };
    await saveMaterialFileBlob(`csub_${targetId}`, _pendingCustomSubFile);
  }

  if (existingIdx !== -1) {
    appState.customAdminSubmissions[existingIdx] = { ...prev, ...payload, ...fileMeta };
  } else {
    appState.customAdminSubmissions.unshift({
      id: targetId,
      createdAt: nowIso,
      ...payload,
      ...fileMeta
    });
  }

  _pendingCustomSubFile = null;
  saveState(true);
  await syncCurrentTeacherStudentsToSchoolHub(true);
  closeModal();
  renderGuruCustomAdminSidebarGroup(activeAccount);
  showToast('Data administrasi disimpan & otomatis tersinkron ke Portal Admin & Kepsek!', 'success');
  renderCurrentView();
}

function deleteGuruCustomSubmission(subId) {
  confirmAction('Hapus Isian Administrasi', 'Hapus catatan ini dari daftar isian Anda?', async () => {
    appState.customAdminSubmissions = (appState.customAdminSubmissions || []).filter(s => s.id !== subId);
    if (typeof deleteMaterialFileBlob === 'function') {
      await deleteMaterialFileBlob(`csub_${subId}`).catch(() => {});
    }
    saveState(true);
    await syncCurrentTeacherStudentsToSchoolHub(true);
    renderGuruCustomAdminSidebarGroup(activeAccount);
    showToast('Isian administrasi dihapus.', 'info');
    renderCurrentView();
  }, 'Ya, Hapus', true);
}

function openCustomSubmissionDetailModal(teacherId, subId) {
  const teacher = getSchoolTeachersDirectory().find(t => t.id === teacherId);
  const sub = (teacher?.customAdminSubmissions || []).find(s => s.id === subId);
  if (!sub) return;
  const hub = loadSchoolHub();
  const item = (hub.customAdminItems || []).find(i => i.id === sub.adminItemId);
  const safeLink = sub.linkUrl ? (/^https?:\/\//i.test(sub.linkUrl) ? sub.linkUrl : `https://${sub.linkUrl}`) : '';

  openModal({
    title: `${item?.title || 'Administrasi'} — ${sub.title}`,
    wide: true,
    bodyHtml: `
      <div class="stack" style="gap:12px;">
        <div class="row" style="gap:8px;flex-wrap:wrap;">
          <span class="badge badge-teal">${escapeHtml(item?.title || 'Administrasi Sekolah')}</span>
          <span class="badge badge-indigo">Guru: ${escapeHtml(teacher.teacherName)}</span>
          <span class="badge badge-neutral">${formatShortDateID(sub.date || sub.updatedAt || getTodayISO())}</span>
          ${sub.className ? `<span class="badge badge-neutral">Kelas ${escapeHtml(sub.className)}</span>` : ''}
          ${sub.subject ? `<span class="badge badge-neutral">${escapeHtml(sub.subject)}</span>` : ''}
        </div>
        ${sub.fileName ? `
          <div style="padding:12px 14px;border-radius:10px;border:1px solid var(--border-strong);background:var(--surface-alt);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div><strong>📎 ${escapeHtml(sub.fileName)}</strong>${sub.fileSize && typeof formatFileSize === 'function' ? ` <span class="text-muted">(${formatFileSize(sub.fileSize)})</span>` : ''}</div>
            <button type="button" class="btn btn-primary btn-xs" onclick="downloadCustomSubmissionFile('${escapeHtml(sub.id)}')">${icon('download')} Unduh File</button>
          </div>
        ` : ''}
        ${safeLink ? `
          <div style="padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--primary-tint);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <span style="font-size:12.5px;word-break:break-all;"><strong>Tautan:</strong> ${escapeHtml(safeLink)}</span>
            <a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-xs">Buka Tautan ↗</a>
          </div>
        ` : ''}
        ${sub.notes ? `<div style="padding:14px;border-radius:10px;border:1px solid var(--border);background:var(--surface-alt);white-space:pre-wrap;font-size:13px;line-height:1.6;">${escapeHtml(sub.notes)}</div>` : ''}
      </div>
    `,
    footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="closeModal()">Tutup</button>`
  });
}

async function downloadCustomSubmissionFile(subId) {
  const schoolCode = getSchoolCodeForAccount();
  showToast('Menyiapkan file lampiran dari Cloud...', 'info');
  const rec = typeof getMaterialFileBlob === 'function'
    ? await getMaterialFileBlob(`csub_${subId}`, schoolCode)
    : null;
  if (!rec || !rec.blob) {
    showToast('File lampiran belum tersedia di Cloud.', 'error');
    return;
  }
  const url = URL.createObjectURL(rec.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = rec.fileName || 'dokumen-administrasi';
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast(`Mengunduh "${rec.fileName}"...`, 'success');
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 15000);
}

/* ============================================================================
   SINKRONISASI REAL-TIME OTOMATIS (LINTAS TAB & LINTAS PERANGKAT)
   Portal Guru <-> Portal Kepala Sekolah <-> Portal Admin Sekolah
   ============================================================================ */
let _schoolLiveSyncRunning = false;
let _lastSchoolSyncFingerprint = '';

function isSafeToAutoRefreshSchoolView() {
  const modalOverlay = document.getElementById('modal-overlay');
  if (modalOverlay && !modalOverlay.classList.contains('hidden')) return false;
  const activeEl = document.activeElement;
  if (activeEl && /^(INPUT|TEXTAREA|SELECT)$/i.test(activeEl.tagName)) return false;
  return true;
}

function getSchoolHubSyncFingerprint(code) {
  const hub = loadSchoolHub(code);
  return JSON.stringify({
    ci: (hub.customAdminItems || []).map(i => `${i.id}:${i.active}:${i.updatedAt || ''}`),
    ts: Object.entries(hub.teacherStudentsByTeacherId || {}).map(([k, v]) => `${k}:${v?.updatedAt || ''}:${(v?.teachingMaterials || []).length}:${(v?.journals || []).length}:${(v?.customAdminSubmissions || []).length}`),
    sc: Object.entries(hub.teacherSchedulesByTeacherId || {}).map(([k, v]) => `${k}:${v?.updatedAt || ''}:${(v?.schedule || []).length}`)
  });
}

async function runSchoolLiveBackgroundSync(forceRender = false) {
  if (_schoolLiveSyncRunning) return;
  if (!activeAccount || typeof isSchoolLicenseAccount !== 'function' || !isSchoolLicenseAccount(activeAccount)) return;
  if (typeof isDemoMode === 'function' && isDemoMode(activeAccount)) return;
  const role = getAccountPortalRole(activeAccount);
  const view = typeof currentView !== 'undefined' ? currentView : '';
  const watchedViews = ['kepsek-dashboard', 'kepsek-supervision', 'sadmin-schedule', 'sadmin-students', 'sadmin-reports', 'materials', 'schedule', 'dashboard'];
  if (!watchedViews.includes(view)) return;

  const code = getSchoolCodeForAccount(activeAccount);
  if (!code || code === 'SEKOLAH-DEMO-2026') return;
  if (!(typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured())) return;

  _schoolLiveSyncRunning = true;
  try {
    const beforeFp = _lastSchoolSyncFingerprint || getSchoolHubSyncFingerprint(code);
    await Promise.all([
      syncSchoolRosterFromCloud(code),
      syncAllSchoolStudentsFromCloud(code),
      syncAllSchoolSchedulesFromCloud(code)
    ]);
    const afterFp = getSchoolHubSyncFingerprint(code);
    _lastSchoolSyncFingerprint = afterFp;
    if ((forceRender || afterFp !== beforeFp) && isSafeToAutoRefreshSchoolView() && typeof renderCurrentView === 'function') {
      if (role === 'kepsek' || role === 'admin_sekolah' || view === 'materials') {
        renderCurrentView();
      }
    }
  } catch (e) {
  } finally {
    _schoolLiveSyncRunning = false;
  }
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  // 1. Sinkron instan lintas tab di browser yang sama
  window.addEventListener('storage', (e) => {
    if (!e || !e.key) return;
    if (e.key.startsWith(SCHOOL_HUB_PREFIX) || e.key.startsWith('siadmin_guru_data_v1')) {
      if (isSafeToAutoRefreshSchoolView() && activeAccount && isSchoolLicenseAccount(activeAccount) && typeof renderCurrentView === 'function') {
        renderCurrentView();
      }
    }
  });

  // 2. Sinkron otomatis begitu tab browser kembali aktif / fokus
  window.addEventListener('focus', () => {
    runSchoolLiveBackgroundSync(false).catch(() => {});
  });
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        runSchoolLiveBackgroundSync(false).catch(() => {});
      }
    });
  }

  // 3. Sinkron otomatis berkala di latar belakang setiap 8 detik untuk Portal Kepsek / Admin / Guru Sekolah
  setInterval(() => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    runSchoolLiveBackgroundSync(false).catch(() => {});
  }, 8000);
}
