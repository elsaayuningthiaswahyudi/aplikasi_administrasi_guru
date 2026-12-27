/* ============================================================================
   portal.js — Portal Halaman Depan, Menu Pesan Aplikasi & Menu Masuk Guru
   ============================================================================ */

const DEFAULT_PAYMENT_INFO = {
  banks: [
    { id: 'bri', bank: 'Bank BRI', number: '356101021986505', holder: 'ELSA AYUNINGTHIAS WAHYUDI' },
    { id: 'bsi', bank: 'Bank BSI', number: '7380851638', holder: 'ELSA AYUNINGTHIAS WAHYUDI' }
  ],
  qris: {
    merchant: 'edutech',
    imagePath: 'assets/qris-edutech.png',
    downloadName: 'QRIS_edutech_SiAdmin_Guru.png'
  },
  bosNote: 'Tersedia dokumen pendukung pembayaran berupa kwitansi/invoice resmi untuk kebutuhan pelaporan administrasi sekolah.'
};

const DEFAULT_SCHOOL_FACILITIES = [
  {
    title: '3 Portal Terpisah (Kepsek, Admin & Guru)',
    desc: 'Semua Paket Sekolah (Kecil, Menengah, Besar — Semester & Tahunan) mendapat Portal Kepala Sekolah, Portal Admin Sekolah, dan Portal Guru yang lengkap.'
  },
  {
    title: 'Portal Kepala Sekolah & Monitoring Guru',
    desc: 'Kepala Sekolah dapat mengelola profil sekolah serta melihat isi administrasi seluruh guru (siswa, absensi, perangkat ajar, jurnal, nilai) & cetak supervisi A4.'
  },
  {
    title: 'Portal Admin Sekolah & Kelola Akun',
    desc: 'Admin Sekolah dapat menambah/mengatur akun Guru & Kepala Sekolah sesuai kuota paket, mengatur kop surat sekolah, serta export rekap sekolah.'
  },
  {
    title: 'Portal Guru Lengkap (Sama seperti Lisensi Personal)',
    desc: 'Setiap guru mendapat seluruh fitur lengkap: Absensi + Scan Wajah, Perangkat Ajar AI, Jadwal + Alarm, Rekap Nilai, Rapor A4, & WA Orang Tua.'
  },
  {
    title: 'Bantuan Setup Awal, Bimtek & Invoice Resmi',
    desc: 'Gratis bantuan setup awal, panduan penggunaan untuk dewan guru, serta kwitansi/invoice resmi untuk administrasi sekolah.'
  }
];

const DEFAULT_PACKAGES_LIST = [
  {
    id: 'individu_bulanan',
    category: 'individu',
    name: 'Paket Bulanan',
    duration: '1 Bulan',
    price: 'Rp29.000',
    period: '/ bulan',
    badge: '1 Bulan',
    desc: 'Akses penuh seluruh fitur administrasi kelas. Cocok untuk uji coba atau kebutuhan mendesak (supervisi/akreditasi).',
    features: [
      'Akses penuh seluruh fitur administrasi kelas (HP & Laptop)',
      'Absensi harian, jurnal mengajar & rekap nilai otomatis',
      'Terhubung langsung ke WhatsApp Orang Tua',
      'Laporan belajar siap cetak PDF A4 & Export Excel (.xlsx)'
    ]
  },
  {
    id: 'individu_semester',
    category: 'individu',
    featured: true,
    name: 'Paket Semester',
    duration: '6 Bulan',
    price: 'Rp99.000',
    period: 'Setara ~Rp16.500/bln',
    badge: 'Paling Populer • Hemat ~43%',
    desc: 'Berlaku penuh untuk 1 semester ajaran (Ganjil/Genap). Gratis pembaruan fitur selama masa aktif.',
    features: [
      'Berlaku penuh untuk 1 semester ajaran (Ganjil/Genap)',
      'Akses penuh seluruh fitur administrasi kelas (HP & Laptop)',
      'Absensi, jurnal, rekap nilai, rapor PDF A4 & Excel 7 Sheet',
      'Gratis pembaruan fitur selama masa aktif'
    ]
  },
  {
    id: 'individu_tahunan',
    category: 'individu',
    name: 'Paket Tahunan',
    duration: '12 Bulan',
    price: 'Rp179.000',
    period: 'Setara ~Rp14.900/bln',
    badge: 'Hemat ~48%',
    desc: 'Berlaku untuk 2 semester penuh (1 tahun ajaran). Prioritas bantuan teknis dan gratis pembaruan fitur.',
    features: [
      'Berlaku untuk 2 semester penuh (1 tahun ajaran)',
      'Akses penuh seluruh fitur administrasi kelas (HP & Laptop)',
      'Prioritas bantuan teknis via WhatsApp',
      'Gratis pembaruan fitur selama masa aktif'
    ]
  },
  {
    id: 'sekolah_kecil_semester',
    category: 'sekolah',
    tier: 'Sekolah Kecil',
    billingCycle: 'semester',
    capacity: 'Hingga 20 Guru + 1 Admin / Kepsek',
    name: 'Sekolah Kecil — Per Semester',
    duration: 'Per Semester (6 Bulan)',
    price: 'Rp499.000',
    period: 'Hingga 20 Guru + 1 Admin / Kepsek',
    badge: 'Lisensi Sekolah',
    desc: 'Lisensi instansi lengkap 3 Portal (Kepala Sekolah, Admin Sekolah & Guru) untuk hingga 20 guru selama 1 semester.',
    features: [
      'Kapasitas hingga 20 Guru + Portal Kepala Sekolah & Portal Admin Sekolah',
      'Portal Kepala Sekolah: Info Sekolah, Lihat Isi Administrasi Guru & Supervisi A4',
      'Portal Admin Sekolah: Kelola Akun Guru & Kepsek, Kop Sekolah & Export Rekap',
      'Portal Guru Lengkap (sama dengan Lisensi Personal) + Bantuan Setup & Invoice'
    ]
  },
  {
    id: 'sekolah_kecil_tahunan',
    category: 'sekolah',
    tier: 'Sekolah Kecil',
    billingCycle: 'tahun',
    capacity: 'Hingga 20 Guru + 1 Admin / Kepsek',
    name: 'Sekolah Kecil — Per Tahun (Hemat)',
    duration: 'Per Tahun (12 Bulan)',
    price: 'Rp899.000',
    period: 'Hingga 20 Guru + 1 Admin / Kepsek',
    badge: 'Hemat Tahunan',
    desc: 'Lisensi tahunan hemat lengkap 3 Portal (Kepala Sekolah, Admin Sekolah & Guru) untuk hingga 20 guru selama 1 tahun ajaran.',
    features: [
      'Kapasitas hingga 20 Guru + Portal Kepala Sekolah & Portal Admin Sekolah (1 Tahun)',
      'Portal Kepala Sekolah: Info Sekolah, Lihat Isi Administrasi Guru & Supervisi A4',
      'Portal Admin Sekolah: Kelola Akun Guru & Kepsek, Kop Sekolah & Export Rekap',
      'Portal Guru Lengkap (sama dengan Lisensi Personal) + Bantuan Setup & Invoice'
    ]
  },
  {
    id: 'sekolah_menengah_semester',
    category: 'sekolah',
    tier: 'Sekolah Menengah',
    billingCycle: 'semester',
    capacity: 'Hingga 40 Guru + 2 Admin / Kepsek',
    name: 'Sekolah Menengah — Per Semester',
    duration: 'Per Semester (6 Bulan)',
    price: 'Rp899.000',
    period: 'Hingga 40 Guru + 2 Admin / Kepsek',
    badge: 'Lisensi Sekolah',
    desc: 'Lisensi instansi lengkap 3 Portal (Kepala Sekolah, Admin Sekolah & Guru) untuk hingga 40 guru selama 1 semester.',
    features: [
      'Kapasitas hingga 40 Guru + Portal Kepala Sekolah & Portal Admin Sekolah',
      'Portal Kepala Sekolah: Info Sekolah, Lihat Isi Administrasi Guru & Supervisi A4',
      'Portal Admin Sekolah: Kelola Akun Guru & Kepsek, Kop Sekolah & Export Rekap',
      'Portal Guru Lengkap (sama dengan Lisensi Personal) + Bantuan Setup & Invoice'
    ]
  },
  {
    id: 'sekolah_menengah_tahunan',
    category: 'sekolah',
    tier: 'Sekolah Menengah',
    billingCycle: 'tahun',
    capacity: 'Hingga 40 Guru + 2 Admin / Kepsek',
    name: 'Sekolah Menengah — Per Tahun (Hemat)',
    duration: 'Per Tahun (12 Bulan)',
    price: 'Rp1.599.000',
    period: 'Hingga 40 Guru + 2 Admin / Kepsek',
    badge: 'Hemat Tahunan',
    desc: 'Lisensi tahunan hemat lengkap 3 Portal (Kepala Sekolah, Admin Sekolah & Guru) untuk hingga 40 guru selama 1 tahun ajaran.',
    features: [
      'Kapasitas hingga 40 Guru + Portal Kepala Sekolah & Portal Admin Sekolah (1 Tahun)',
      'Portal Kepala Sekolah: Info Sekolah, Lihat Isi Administrasi Guru & Supervisi A4',
      'Portal Admin Sekolah: Kelola Akun Guru & Kepsek, Kop Sekolah & Export Rekap',
      'Portal Guru Lengkap (sama dengan Lisensi Personal) + Bantuan Setup & Invoice'
    ]
  },
  {
    id: 'sekolah_besar_semester',
    category: 'sekolah',
    tier: 'Sekolah Besar',
    billingCycle: 'semester',
    capacity: '> 40 Guru (Custom)',
    name: 'Sekolah Besar — Per Semester',
    duration: 'Per Semester (6 Bulan)',
    price: 'Mulai Rp1.399.000',
    period: '> 40 Guru (Custom)',
    badge: 'Custom Instansi',
    desc: 'Lisensi instansi lengkap 3 Portal (Kepala Sekolah, Admin Sekolah & Guru) untuk sekolah besar (> 40 guru) / yayasan per semester.',
    features: [
      'Kapasitas > 40 Guru (Custom) + Portal Kepala Sekolah & Portal Admin Sekolah',
      'Portal Kepala Sekolah: Info Sekolah, Lihat Isi Administrasi Guru & Supervisi A4',
      'Portal Admin Sekolah: Kelola Akun Guru & Kepsek, Kop Sekolah & Export Rekap',
      'Portal Guru Lengkap (sama dengan Lisensi Personal) + Bantuan Setup & Invoice'
    ]
  },
  {
    id: 'sekolah_besar_tahunan',
    category: 'sekolah',
    tier: 'Sekolah Besar',
    billingCycle: 'tahun',
    capacity: '> 40 Guru (Custom)',
    name: 'Sekolah Besar — Per Tahun (Hemat)',
    duration: 'Per Tahun (12 Bulan)',
    price: 'Mulai Rp2.499.000',
    period: '> 40 Guru (Custom)',
    badge: 'Custom Tahunan',
    desc: 'Lisensi tahunan hemat lengkap 3 Portal (Kepala Sekolah, Admin Sekolah & Guru) untuk sekolah besar (> 40 guru) / yayasan.',
    features: [
      'Kapasitas > 40 Guru (Custom) + Portal Kepala Sekolah & Portal Admin Sekolah (1 Tahun)',
      'Portal Kepala Sekolah: Info Sekolah, Lihat Isi Administrasi Guru & Supervisi A4',
      'Portal Admin Sekolah: Kelola Akun Guru & Kepsek, Kop Sekolah & Export Rekap',
      'Portal Guru Lengkap (sama dengan Lisensi Personal) + Bantuan Setup & Invoice'
    ]
  }
];

const portalSyncChannel = typeof BroadcastChannel !== 'undefined'
  ? new BroadcastChannel(SYNC_CHANNEL_NAME)
  : null;

let portalConfig = null;
let lastKnownPortalAccRaw = '';
let lastKnownPortalCfgRaw = '';

function createDefaultPortalConfig() {
  return {
    adminWa: PORTAL_ADMIN_WA,
    consultUrl: 'aplikasiadministrasiguru-nine.vercel.app',
    trialNote: 'Guru maupun pihak sekolah dapat mencoba fitur aplikasi terlebih dahulu sebelum memilih paket berlangganan.',
    payment: JSON.parse(JSON.stringify(DEFAULT_PAYMENT_INFO)),
    schoolFacilities: JSON.parse(JSON.stringify(DEFAULT_SCHOOL_FACILITIES)),
    packages: JSON.parse(JSON.stringify(DEFAULT_PACKAGES_LIST)),
    updatedAt: new Date().toISOString()
  };
}

function stripBosPhrases(text) {
  if (typeof text !== 'string') return text;
  return text
    .replace(/\s*\/\s*Dana\s+BOS/gi, '')
    .replace(/\s*•\s*Dana\s+BOS/gi, '')
    .replace(/\s*•\s*BOS\b/gi, '')
    .replace(/\buntuk kebutuhan pelaporan Dana\s+BOS\b/gi, 'untuk kebutuhan pelaporan administrasi sekolah')
    .replace(/\bAdministrasi Pembayaran\s+BOS\b/gi, 'Administrasi Pembayaran Resmi')
    .replace(/\bPembayaran Dana\s+BOS\b/gi, 'Pembayaran Instansi')
    .replace(/\s*\bDana\s+BOS\b/gi, '')
    .replace(/\s*\bBOS\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;:])/g, '$1')
    .trim();
}

function sanitizePortalConfig(cfg) {
  if (!cfg) return cfg;
  return {
    ...cfg,
    payment: {
      ...(cfg.payment || {}),
      bosNote: stripBosPhrases(cfg.payment?.bosNote || '')
    },
    schoolFacilities: Array.isArray(cfg.schoolFacilities)
      ? cfg.schoolFacilities.map(f => ({
          ...f,
          title: stripBosPhrases(f.title || ''),
          desc: stripBosPhrases(f.desc || '')
        }))
      : cfg.schoolFacilities,
    packages: Array.isArray(cfg.packages)
      ? cfg.packages.map(p => {
          const isSchool = p.category === 'sekolah' || /^sekolah_/i.test(p.id || '') || /sekolah/i.test(p.name || '');
          const defMatch = DEFAULT_PACKAGES_LIST.find(dp => dp.id === p.id);
          let features = Array.isArray(p.features) ? p.features.map(ft => stripBosPhrases(ft)) : p.features;
          // Pastikan semua Paket Sekolah (Kecil, Menengah, Besar — Semester & Tahunan) menampilkan 3 Portal seragam
          if (isSchool && defMatch && (!Array.isArray(features) || !features.some(f => /portal kepala sekolah/i.test(f)))) {
            features = [...defMatch.features];
          }
          return {
            ...p,
            name: stripBosPhrases(p.name || ''),
            badge: stripBosPhrases(p.badge || ''),
            desc: isSchool && defMatch && !/3 portal/i.test(p.desc || '') ? defMatch.desc : stripBosPhrases(p.desc || ''),
            period: stripBosPhrases(p.period || ''),
            features
          };
        })
      : cfg.packages
  };
}

function loadPortalConfig() {
  try {
    const raw = localStorage.getItem(PORTAL_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.packages) && parsed.packages.length > 0) {
        const def = createDefaultPortalConfig();
        portalConfig = sanitizePortalConfig({
          adminWa: parsed.adminWa || def.adminWa,
          consultUrl: parsed.consultUrl || def.consultUrl,
          trialNote: parsed.trialNote || def.trialNote,
          payment: {
            banks: Array.isArray(parsed.payment?.banks) ? parsed.payment.banks : def.payment.banks,
            qris: { ...def.payment.qris, ...(parsed.payment?.qris || {}) },
            bosNote: parsed.payment?.bosNote || def.payment.bosNote
          },
          schoolFacilities: Array.isArray(parsed.schoolFacilities) && parsed.schoolFacilities.length > 0
            ? parsed.schoolFacilities
            : def.schoolFacilities,
          packages: parsed.packages,
          updatedAt: parsed.updatedAt || def.updatedAt
        });
        lastKnownPortalCfgRaw = raw;
        return portalConfig;
      }
    }
  } catch (e) {
    console.warn('Gagal membaca portalConfig:', e);
  }
  portalConfig = createDefaultPortalConfig();
  try {
    const raw = JSON.stringify(portalConfig);
    localStorage.setItem(PORTAL_CONFIG_KEY, raw);
    lastKnownPortalCfgRaw = raw;
  } catch (e) {}
  return portalConfig;
}

function getPackagesList() {
  if (!portalConfig) loadPortalConfig();
  return portalConfig.packages || DEFAULT_PACKAGES_LIST;
}

function getPaymentInfo() {
  if (!portalConfig) loadPortalConfig();
  return portalConfig.payment || DEFAULT_PAYMENT_INFO;
}

function getSchoolFacilities() {
  if (!portalConfig) loadPortalConfig();
  return portalConfig.schoolFacilities || DEFAULT_SCHOOL_FACILITIES;
}

const DIRECT_ADMIN_WA = '6285168069261'; // Nomor WA resmi Admin (085168069261)

function getPortalAdminWa() {
  if (!portalConfig) loadPortalConfig();
  const wa = portalConfig.adminWa;
  if (!wa || wa === '6281234567890') return DIRECT_ADMIN_WA;
  return wa;
}

function contactAdminViaWa() {
  const msg = 'Halo Admin Aplikasi Administrasi Guru,\n\nSaya ingin bertanya mengenai Aplikasi Administrasi Guru. Mohon informasinya. Terima kasih.';
  window.open(buildWaLink(DIRECT_ADMIN_WA, msg), '_blank', 'noopener,noreferrer');
  showToast('Membuka WhatsApp Admin (0851-6806-9261)...', 'success');
}

function consultSchoolViaWa() {
  loadPortalConfig();
  const msg = 'Halo Admin Aplikasi Administrasi Guru,\n\nSaya ingin berkonsultasi mengenai *Paket Sekolah (Lisensi Instansi)* dan fitur Coba Gratis 7 Hari Aplikasi Administrasi Guru. Mohon informasinya. Terima kasih.';
  window.open(buildWaLink(DIRECT_ADMIN_WA, msg), '_blank', 'noopener,noreferrer');
  showToast('Membuka WhatsApp Admin untuk konsultasi Paket Sekolah...', 'success');
}

function broadcastPortalSync(type, detail = {}) {
  if (!portalSyncChannel) return;
  try {
    portalSyncChannel.postMessage({
      source: 'aplikasi-guru',
      type,
      detail,
      ts: Date.now()
    });
  } catch (e) {}
}

function getDemoSchoolPortalAccounts() {
  const today = getTodayISO();
  return [
    {
      id: 'acc_school_demo_kepsek',
      orderCode: 'SEKOLAH-KEPSEK',
      schoolCode: 'SEKOLAH-DEMO-2026',
      isSchoolLicense: true,
      portalRole: 'kepsek',
      teacherQuota: 40,
      teacherName: 'Drs. H. Ahmad Fauzi, M.Pd.',
      schoolName: 'SMP Negeri 1 Harapan Nusantara',
      schoolLevel: 'SMP / MTs',
      mainSubject: 'Kepala Sekolah',
      email: 'kepsek@sekolah.id',
      phone: '081234560000',
      password: '123456',
      packageId: 'sekolah_menengah_tahunan',
      packageName: 'Sekolah Menengah — Per Tahun (Hemat)',
      status: 'Aktif',
      isDemo: true,
      includeDemoData: true,
      createdAt: today
    },
    {
      id: 'acc_school_demo_admin',
      orderCode: 'SEKOLAH-ADMIN',
      schoolCode: 'SEKOLAH-DEMO-2026',
      isSchoolLicense: true,
      portalRole: 'admin_sekolah',
      teacherQuota: 40,
      teacherName: 'Admin Tata Usaha Sekolah',
      schoolName: 'SMP Negeri 1 Harapan Nusantara',
      schoolLevel: 'SMP / MTs',
      mainSubject: 'Admin Sekolah',
      email: 'admin@sekolah.id',
      phone: '081234560099',
      password: '123456',
      packageId: 'sekolah_menengah_tahunan',
      packageName: 'Sekolah Menengah — Per Tahun (Hemat)',
      status: 'Aktif',
      isDemo: true,
      includeDemoData: true,
      createdAt: today
    },
    {
      id: 'acc_school_demo_guru1',
      orderCode: 'SEKOLAH-GURU1',
      schoolCode: 'SEKOLAH-DEMO-2026',
      isSchoolLicense: true,
      portalRole: 'guru',
      teacherQuota: 40,
      teacherName: 'Ibu Siti Rahmawati, S.Pd.',
      schoolName: 'SMP Negeri 1 Harapan Nusantara',
      schoolLevel: 'SMP / MTs',
      mainSubject: 'Matematika',
      email: 'guru1@sekolah.id',
      phone: '081234560001',
      password: '123456',
      packageId: 'sekolah_menengah_tahunan',
      packageName: 'Sekolah Menengah — Per Tahun (Hemat)',
      status: 'Aktif',
      isDemo: true,
      includeDemoData: true,
      createdAt: today
    },
    {
      id: 'acc_school_demo_guru2',
      orderCode: 'SEKOLAH-GURU2',
      schoolCode: 'SEKOLAH-DEMO-2026',
      isSchoolLicense: true,
      portalRole: 'guru',
      teacherQuota: 40,
      teacherName: 'Bpk. Hendra Kusuma, S.Pd.',
      schoolName: 'SMP Negeri 1 Harapan Nusantara',
      schoolLevel: 'SMP / MTs',
      mainSubject: 'IPA',
      email: 'guru2@sekolah.id',
      phone: '081234560002',
      password: '123456',
      packageId: 'sekolah_menengah_tahunan',
      packageName: 'Sekolah Menengah — Per Tahun (Hemat)',
      status: 'Aktif',
      isDemo: true,
      includeDemoData: true,
      createdAt: today
    },
    {
      id: 'acc_school_demo_guru3',
      orderCode: 'SEKOLAH-GURU3',
      schoolCode: 'SEKOLAH-DEMO-2026',
      isSchoolLicense: true,
      portalRole: 'guru',
      teacherQuota: 40,
      teacherName: 'Ibu Dewi Anggraini, M.Pd.',
      schoolName: 'SMP Negeri 1 Harapan Nusantara',
      schoolLevel: 'SMP / MTs',
      mainSubject: 'Bahasa Indonesia',
      email: 'guru3@sekolah.id',
      phone: '081234560003',
      password: '123456',
      packageId: 'sekolah_menengah_tahunan',
      packageName: 'Sekolah Menengah — Per Tahun (Hemat)',
      status: 'Aktif',
      isDemo: true,
      includeDemoData: true,
      createdAt: today
    }
  ];
}

function ensureDemoSchoolAccountsInDb() {
  if (!portalDb || !Array.isArray(portalDb.accounts)) return;
  getDemoSchoolPortalAccounts().forEach(demoAcc => {
    if (!portalDb.accounts.some(a => a.id === demoAcc.id)) {
      portalDb.accounts.push(demoAcc);
    }
  });
}

function createDefaultPortalDb() {
  return {
    accounts: [
      {
        id: 'acc_demo',
        orderCode: 'GURU-2026',
        portalRole: 'guru',
        teacherName: 'Ibu Siti Rahmawati, S.Pd.',
        schoolName: 'SMP Negeri 1 Harapan Nusantara',
        schoolLevel: 'SMP / MTs',
        mainSubject: 'Matematika',
        email: 'guru@siadmin.id',
        phone: '081234567890',
        password: '123456',
        packageId: 'individu',
        packageName: 'Paket Guru Individu',
        status: 'Aktif',
        includeDemoData: true,
        createdAt: getTodayISO()
      },
      ...getDemoSchoolPortalAccounts()
    ],
    orders: [
      {
        orderCode: 'GURU-2026',
        teacherName: 'Ibu Siti Rahmawati, S.Pd.',
        schoolName: 'SMP Negeri 1 Harapan Nusantara',
        schoolLevel: 'SMP / MTs',
        email: 'guru@siadmin.id',
        phone: '081234567890',
        packageName: 'Paket Guru Individu',
        status: 'Aktif & Terverifikasi',
        createdAt: getTodayISO()
      }
    ]
  };
}

let portalDb = null;
let portalActiveSection = 'beranda'; // 'beranda' | 'pesan' | 'masuk' | 'guru-sekolah'
let activeSchoolLoginCode = '';
let selectedOrderPackage = 'individu_semester';
let schoolBillingCycle = 'tahun'; // 'tahun' | 'semester'
let lastCreatedOrder = null;

function getSchoolPricingRows() {
  const allPkgs = getPackagesList();
  const sekolahPkgs = allPkgs.filter(p => p.category === 'sekolah');
  const tierMap = new Map();
  sekolahPkgs.forEach(p => {
    const tierKey = p.tier || p.name.split('—')[0].trim();
    if (!tierMap.has(tierKey)) {
      tierMap.set(tierKey, { tier: tierKey, capacity: p.capacity || p.period || '-', semester: null, tahun: null });
    }
    const entry = tierMap.get(tierKey);
    if (p.capacity) entry.capacity = p.capacity;
    if (p.billingCycle === 'tahun' || /tahun/i.test(p.name)) entry.tahun = p;
    else entry.semester = p;
  });
  return Array.from(tierMap.values());
}

function renderSchoolPricingContent(schoolRows) {
  const isSemester = schoolBillingCycle === 'semester';
  const hasBothCycles = schoolRows.some(r => r.semester && r.tahun);

  return `
    <div class="pricing-group-head school-pricing-head">
      <div>
        <h3>2. Paket Sekolah (Lisensi Instansi)</h3>
        <p>Solusi terpusat bagi Kepala Sekolah dan Wakasek Kurikulum untuk memantau kelengkapan administrasi seluruh dewan guru dalam satu sistem terintegrasi.</p>
      </div>
      ${hasBothCycles ? `
        <div class="billing-toggle" role="tablist" aria-label="Pilih periode paket sekolah">
          <button type="button" role="tab" aria-selected="${isSemester ? 'true' : 'false'}" class="billing-toggle-btn ${isSemester ? 'active' : ''}" onclick="setSchoolBillingCycle('semester')">
            Per Semester
          </button>
          <button type="button" role="tab" aria-selected="${!isSemester ? 'true' : 'false'}" class="billing-toggle-btn ${!isSemester ? 'active' : ''}" onclick="setSchoolBillingCycle('tahun')">
            Per Tahun <span class="billing-toggle-pill">Hemat</span>
          </button>
        </div>
      ` : ''}
    </div>
    <div class="grid-3">
      ${schoolRows.map((row, i) => {
        const activePkg = isSemester ? (row.semester || row.tahun) : (row.tahun || row.semester);
        const altPkg = isSemester ? row.tahun : row.semester;
        if (!activePkg) return '';
        const isFeatured = activePkg.featured || /menengah/i.test(row.tier) || (schoolRows.length === 3 && i === 1);
        const durationLabel = (activePkg.billingCycle === 'semester' || /semester/i.test(activePkg.name)) ? '6 Bulan' : '12 Bulan';
        const badgeLabel = isFeatured
          ? (isSemester ? 'Paling Populer • Instansi' : 'Paling Populer • Hemat')
          : (activePkg.badge || (isSemester ? 'Lisensi Sekolah' : 'Hemat Tahunan'));
        const periodLabel = durationLabel === '6 Bulan' ? '/ semester (6 bulan)' : '/ tahun (12 bulan • Hemat)';
        const altLabel = altPkg
          ? `${durationLabel === '6 Bulan' ? 'Per Tahun (Hemat)' : 'Per Semester'}: ${altPkg.price}`
          : '';
        const features = Array.isArray(activePkg.features) && activePkg.features.length > 0
          ? activePkg.features
          : [row.capacity];

        return `
          <div class="pricing-card">
            <div class="pricing-card-top">
              <span class="badge ${isFeatured ? 'badge-teal' : 'badge-neutral'}">${escapeHtml(badgeLabel)}</span>
              <span class="pricing-duration">${escapeHtml(durationLabel)}</span>
            </div>
            <h4 class="pricing-title">${escapeHtml(row.tier)}</h4>
            <div class="pricing-price">${escapeHtml(activePkg.price)}</div>
            <div class="pricing-period">${escapeHtml(periodLabel)}</div>
            ${altLabel ? `<div class="school-alt-price">${escapeHtml(altLabel)}</div>` : ''}
            <p class="pricing-desc">${escapeHtml(activePkg.desc || row.capacity)}</p>
            <div class="pricing-divider"></div>
            <ul class="pricing-features">
              ${features.map(ft => `<li><span class="check-dot" aria-hidden="true">✓</span><span>${escapeHtml(ft)}</span></li>`).join('')}
            </ul>
            <div class="pricing-card-actions">
              <button class="btn btn-outline btn-block pricing-cta-btn" onclick="showPortalView('pesan', '${escapeHtml(activePkg.id)}')">
                Pesan ${escapeHtml(row.tier)} (${durationLabel === '6 Bulan' ? 'Semester' : 'Tahunan'})
              </button>
              ${altPkg ? `
                <button type="button" class="btn-link-subtle" onclick="showPortalView('pesan', '${escapeHtml(altPkg.id)}')">
                  Atau pesan ${durationLabel === '6 Bulan' ? 'Per Tahun (Hemat)' : 'Per Semester'} • ${escapeHtml(altPkg.price)}
                </button>
              ` : ''}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function setSchoolBillingCycle(cycle) {
  schoolBillingCycle = cycle === 'semester' ? 'semester' : 'tahun';
  const wrap = document.getElementById('school-pricing-group');
  if (wrap) {
    wrap.innerHTML = renderSchoolPricingContent(getSchoolPricingRows());
  } else {
    renderPortal();
  }
}

/* ============================================================================
   SISTEM MASA AKTIF PAKET & PENONAKTIFAN OTOMATIS AKUN GURU
   Menghitung masa aktif sesuai paket yang dibeli (1 Bulan, 6 Bulan, 12 Bulan,
   Uji Coba 7 Hari, atau durasi kustom) & menonaktifkan akun otomatis saat habis.
   ============================================================================ */
const EXPIRED_ACCOUNT_STATUS = 'Nonaktif (Masa Aktif Habis)';

function getPackageDurationSpec(account) {
  if (!account) return { months: 1, days: 0, label: '1 Bulan' };
  const packages = typeof getPackagesList === 'function' ? getPackagesList() : DEFAULT_PACKAGES_LIST;
  const pkg = packages.find(p =>
    (account.packageId && p.id === account.packageId) ||
    (account.packageName && p.name && p.name.toLowerCase() === String(account.packageName).toLowerCase())
  );

  if (Number(account.durationDays) > 0) {
    const d = Number(account.durationDays);
    return { months: 0, days: d, label: `${d} Hari` };
  }
  if (Number(account.durationMonths) > 0) {
    const m = Number(account.durationMonths);
    return { months: m, days: 0, label: `${m} Bulan` };
  }

  const combined = `${pkg?.duration || ''} ${account.durationLabel || ''} ${account.packageName || ''} ${account.packageId || ''}`.toLowerCase();

  const hariMatch = combined.match(/(\d+)\s*hari/);
  if (hariMatch && Number(hariMatch[1]) > 0) {
    const d = Number(hariMatch[1]);
    return { months: 0, days: d, label: `${d} Hari` };
  }
  if (/trial|coba\s*gratis|uji\s*coba/.test(combined)) {
    return { months: 0, days: 7, label: '7 Hari (Uji Coba)' };
  }
  const bulanMatch = combined.match(/(\d+)\s*bulan/);
  if (bulanMatch && Number(bulanMatch[1]) > 0) {
    const m = Number(bulanMatch[1]);
    return { months: m, days: 0, label: `${m} Bulan` };
  }
  const tahunMatch = combined.match(/(\d+)\s*tahun/);
  if (tahunMatch && Number(tahunMatch[1]) > 0) {
    const m = Number(tahunMatch[1]) * 12;
    return { months: m, days: 0, label: `${m} Bulan (${tahunMatch[1]} Tahun)` };
  }
  if (/tahunan|per\s*tahun|\btahun\b/.test(combined)) {
    return { months: 12, days: 0, label: '12 Bulan (1 Tahun)' };
  }
  if (/semester/.test(combined)) {
    return { months: 6, days: 0, label: '6 Bulan (1 Semester)' };
  }
  if (/bulanan|bulan/.test(combined)) {
    return { months: 1, days: 0, label: '1 Bulan' };
  }
  return { months: 1, days: 0, label: '1 Bulan' };
}

function parseFlexibleDate(val) {
  if (!val) return null;
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d, 23, 59, 59, 999);
  }
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toLocalDateISO(dateObj) {
  if (!dateObj || Number.isNaN(dateObj.getTime())) return '';
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function calculateExpirationIso(startInput, spec) {
  const base = parseFlexibleDate(startInput) || new Date();
  const exp = new Date(base.getTime());
  if (spec && spec.days > 0) {
    exp.setDate(exp.getDate() + spec.days);
  } else {
    const addMonths = (spec && spec.months > 0) ? spec.months : 1;
    const origDay = exp.getDate();
    exp.setMonth(exp.getMonth() + addMonths);
    if (exp.getDate() < origDay) {
      exp.setDate(0);
    }
  }
  // Beri akses penuh hingga akhir hari (23:59:59) tanggal berakhir
  exp.setHours(23, 59, 59, 999);
  return exp.toISOString();
}

function getAccountSubscriptionStatus(account, nowMs = Date.now()) {
  if (!account) {
    return { isDemo: false, isActive: false, isExpired: false, isPending: false, isDeactivated: true, remainingDays: 0 };
  }
  if (typeof isDemoMode === 'function' && isDemoMode(account)) {
    return {
      isDemo: true,
      isActive: true,
      isExpired: false,
      isPending: false,
      isDeactivated: false,
      isExpiringSoon: false,
      remainingDays: Infinity,
      packageName: 'Akun Demo',
      durationSpec: { months: 0, days: 0, label: 'Demo' },
      expiresAt: '',
      expiresDateISO: ''
    };
  }

  const spec = getPackageDurationSpec(account);
  const pkgName = account.packageName || 'Paket Guru';
  const rawStatus = String(account.status || '').trim();

  if (rawStatus === 'Menunggu Aktivasi') {
    return {
      isDemo: false,
      isActive: false,
      isExpired: false,
      isPending: true,
      isDeactivated: false,
      isExpiringSoon: false,
      remainingDays: 0,
      packageName: pkgName,
      durationSpec: spec,
      activatedAt: '',
      expiresAt: '',
      expiresDateISO: ''
    };
  }

  const activatedAt = account.activatedAt || account.updatedAt || account.createdAt || new Date().toISOString();
  const expiresAt = account.expiresAt || calculateExpirationIso(activatedAt, spec);
  const expDate = parseFlexibleDate(expiresAt);
  const expMs = expDate ? expDate.getTime() : 0;
  const remainingMs = expMs - nowMs;
  const remainingDays = expMs ? Math.max(0, Math.ceil(remainingMs / 86400000)) : 0;

  const isStatusExpired = /habis|expired|kadaluarsa/i.test(rawStatus);
  const isTimeExpired = Boolean(expMs && remainingMs <= 0);
  const isExpired = isStatusExpired || (rawStatus === 'Aktif' && isTimeExpired);
  const isDeactivated = !isExpired && rawStatus !== 'Aktif';
  const isActive = rawStatus === 'Aktif' && !isExpired;
  const isExpiringSoon = isActive && remainingDays <= 7;

  return {
    isDemo: false,
    isActive,
    isExpired,
    isPending: false,
    isDeactivated,
    isExpiringSoon,
    activatedAt,
    expiresAt,
    expiresDateISO: expDate ? toLocalDateISO(expDate) : '',
    remainingDays,
    remainingMs,
    durationSpec: spec,
    packageName: pkgName
  };
}

/* Cek & nonaktifkan otomatis akun yang masa aktif paketnya sudah habis (lokal + sinkron Cloud) */
function enforceAllAccountExpirations(syncCloud = false) {
  if (!portalDb || !Array.isArray(portalDb.accounts)) return [];
  const nowMs = Date.now();
  let dbMutated = false;
  const expiredAccounts = [];
  const cloudUpdates = [];

  portalDb.accounts.forEach(acc => {
    if (!acc || (typeof isDemoMode === 'function' && isDemoMode(acc))) return;
    if (acc.status !== 'Aktif') return;

    const spec = getPackageDurationSpec(acc);

    // Deteksi perpanjangan dari Panel Admin: jika status Aktif & updatedAt lebih baru dari expiresAt lama, hitung ulang masa aktif baru!
    if (acc.expiresAt && acc.updatedAt) {
      const oldExp = parseFlexibleDate(acc.expiresAt);
      const upd = parseFlexibleDate(acc.updatedAt);
      const oldAct = parseFlexibleDate(acc.activatedAt);
      if (oldExp && upd && upd.getTime() > oldExp.getTime() && (!oldAct || upd.getTime() > oldAct.getTime() + 60000)) {
        acc.activatedAt = acc.updatedAt;
        acc.expiresAt = calculateExpirationIso(acc.activatedAt, spec);
        dbMutated = true;
        cloudUpdates.push(acc);
      }
    }

    // Jika akun baru saja diaktifkan Admin namun belum punya activatedAt / expiresAt, otomatis tetapkan sesuai durasi paket yang dibeli!
    if (!acc.activatedAt || !acc.expiresAt) {
      acc.activatedAt = acc.activatedAt || acc.updatedAt || acc.createdAt || new Date().toISOString();
      acc.expiresAt = acc.expiresAt || calculateExpirationIso(acc.activatedAt, spec);
      dbMutated = true;
      cloudUpdates.push(acc);
    }

    const sub = getAccountSubscriptionStatus(acc, nowMs);
    if (sub.isExpired) {
      acc.status = EXPIRED_ACCOUNT_STATUS;
      acc.updatedAt = new Date().toISOString();
      dbMutated = true;
      expiredAccounts.push(acc);
      cloudUpdates.push(acc);

      const ord = (portalDb.orders || []).find(o => o.orderCode === acc.orderCode);
      if (ord) ord.status = EXPIRED_ACCOUNT_STATUS;
    }
  });

  if (dbMutated) {
    savePortalDb(false);
    if (syncCloud && isPortalCloudConfigured() && cloudUpdates.length > 0) {
      const uniqueIds = new Set();
      cloudUpdates.forEach(acc => {
        if (uniqueIds.has(acc.id)) return;
        uniqueIds.add(acc.id);
        window.SiAdminCloud.upsertAccount(acc).catch(err => {
          console.warn('Gagal sinkron status masa aktif akun ke Cloud:', err);
        });
      });
    }
  }
  return expiredAccounts;
}

function renewAccountViaWa(orderCode = '') {
  loadPortalDb();
  loadPortalConfig();
  const acc = (orderCode && (portalDb.accounts || []).find(a => a.orderCode === orderCode))
    || activeAccount
    || null;
  const sub = acc ? getAccountSubscriptionStatus(acc) : null;
  const expStr = sub && sub.expiresDateISO ? formatShortDateID(sub.expiresDateISO) : '-';

  const msg = acc
    ? `Halo Admin Aplikasi Administrasi Guru,\n\nSaya ingin *memperpanjang masa aktif akun* Aplikasi Administrasi Guru:\n• Kode Pesanan: *${acc.orderCode || '-'}*\n• Nama Guru: *${acc.teacherName || '-'}*\n• Sekolah: *${acc.schoolName || '-'}*\n• Email: ${acc.email || '-'}\n• Paket Sebelumnya: *${acc.packageName || '-'}* (${sub?.durationSpec?.label || '-'})\n• Berakhir pada: ${expStr}\n\nMohon informasi pembayarannya agar akun dapat segera diaktifkan kembali. Terima kasih.`
    : 'Halo Admin Aplikasi Administrasi Guru,\n\nSaya ingin memperpanjang masa aktif akun Aplikasi Administrasi Guru saya. Mohon informasinya. Terima kasih.';

  window.open(buildWaLink(getPortalAdminWa(), msg), '_blank', 'noopener,noreferrer');
  showToast('Membuka WhatsApp Admin untuk perpanjangan paket...', 'success');
}

function loadPortalDb() {
  try {
    const raw = localStorage.getItem(PORTAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.accounts) && parsed.accounts.length > 0) {
        portalDb = parsed;
        lastKnownPortalAccRaw = raw;
        ensureDemoSchoolAccountsInDb();
        enforceAllAccountExpirations(false);
        return portalDb;
      }
    }
  } catch (e) {
    console.warn('Gagal membaca portalDb:', e);
  }
  portalDb = createDefaultPortalDb();
  savePortalDb(false);
  return portalDb;
}

function savePortalDb(notify = true) {
  try {
    const raw = JSON.stringify(portalDb);
    localStorage.setItem(PORTAL_STORAGE_KEY, raw);
    lastKnownPortalAccRaw = raw;
    if (notify) {
      broadcastPortalSync('new_order', { count: portalDb.accounts.length });
    }
  } catch (e) {
    console.error('Gagal menyimpan portalDb:', e);
  }
}

const SESSION_SCHOOL_ACC_KEY = 'siadmin_session_school_acc_v1';

function getSchoolParentLicenseAccount(schoolCode) {
  if (!schoolCode) return null;
  if (!portalDb) loadPortalDb();
  const code = String(schoolCode).trim();
  const list = (portalDb.accounts || []).filter(a =>
    a && a.id !== 'acc_demo' &&
    typeof getSchoolCodeForAccount === 'function' &&
    getSchoolCodeForAccount(a) === code &&
    !(typeof isSchoolSubAccountRecord === 'function' && isSchoolSubAccountRecord(a, code))
  );
  return list.find(a => a.orderCode === code) || list[0] || null;
}

function getActiveSessionAccount() {
  try {
    const accId = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!accId) return null;
    if (!portalDb) loadPortalDb();
    const primary = portalDb.accounts.find(a => a.id === accId);
    if (primary) return primary;

    const rawSub = localStorage.getItem(SESSION_SCHOOL_ACC_KEY);
    if (rawSub) {
      const savedSub = JSON.parse(rawSub);
      if (savedSub && savedSub.id === accId) {
        if (savedSub.schoolCode && typeof loadSchoolHub === 'function') {
          const hub = loadSchoolHub(savedSub.schoolCode);
          const fresh = (hub.managedAccounts || []).find(a => a.id === accId);
          if (fresh) return fresh;
        }
        return savedSub;
      }
    }
    return null;
  } catch (e) {
    return null;
  }
}

function setActiveSessionAccount(account) {
  if (account && account.id) {
    localStorage.setItem(SESSION_STORAGE_KEY, account.id);
    if (account.isSchoolSubAccount || account.billingIncludedInSchool) {
      try {
        localStorage.setItem(SESSION_SCHOOL_ACC_KEY, JSON.stringify(account));
      } catch (e) {}
    } else {
      localStorage.removeItem(SESSION_SCHOOL_ACC_KEY);
    }
  } else {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(SESSION_SCHOOL_ACC_KEY);
  }
}

function generateOrderCode() {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear();
  return `SIA-${year}-${rand}`;
}

/* ============================================================================
   NAVIGASI PORTAL HALAMAN DEPAN
   ============================================================================ */
function openDedicatedSchoolTeacherLogin(schoolCode) {
  if (typeof stopFaceScanner === 'function') stopFaceScanner(false);
  loadPortalConfig();
  const code = String(schoolCode || '').trim() || 'SEKOLAH-DEMO-2026';
  if (!portalDb || code !== 'SEKOLAH-DEMO-2026') {
    loadPortalDb();
  }
  ensureDemoSchoolAccountsInDb();
  activeSchoolLoginCode = code;
  portalActiveSection = 'guru-sekolah';

  try {
    if (window.history && window.history.replaceState && window.location && /^https?:$/i.test(window.location.protocol || '')) {
      const url = new URL(window.location.href);
      url.searchParams.set('portal', 'guru-sekolah');
      url.searchParams.set('school', activeSchoolLoginCode);
      window.history.replaceState({}, '', url.toString());
    }
  } catch (e) {}

  const portalRoot = document.getElementById('portal-shell');
  const appShell = document.getElementById('app-shell');
  if (portalRoot) portalRoot.classList.remove('hidden');
  if (appShell) appShell.classList.add('hidden');

  renderPortal();
  window.scrollTo({ top: 0, behavior: 'instant' });

  // Muat roster guru terbaru dari Cloud (siadmin_config) secara diam-diam bila guru membuka link dari perangkat lain
  if (code !== 'SEKOLAH-DEMO-2026' && isPortalCloudConfigured() && typeof syncSchoolRosterFromCloud === 'function') {
    syncSchoolRosterFromCloud(code).then(hub => {
      if (hub && portalActiveSection === 'guru-sekolah' && activeSchoolLoginCode === code) {
        renderPortalPreservingForm();
      }
    }).catch(() => {});
  }
}

function showPortalView(section = 'beranda', packageId = null) {
  if (typeof stopFaceScanner === 'function') stopFaceScanner(false);
  loadPortalConfig();
  loadPortalDb();
  portalActiveSection = section;
  if (section !== 'guru-sekolah') {
    activeSchoolLoginCode = '';
    try {
      if (window.history && window.history.replaceState && window.location && /^https?:$/i.test(window.location.protocol || '')) {
        const url = new URL(window.location.href);
        if (url.searchParams.has('portal') || url.searchParams.has('school')) {
          url.searchParams.delete('portal');
          url.searchParams.delete('school');
          window.history.replaceState({}, '', url.toString());
        }
      }
    } catch (e) {}
  }
  if (packageId) selectedOrderPackage = packageId;

  const portalRoot = document.getElementById('portal-shell');
  const appShell = document.getElementById('app-shell');
  if (portalRoot) portalRoot.classList.remove('hidden');
  if (appShell) appShell.classList.add('hidden');

  renderPortal();
  window.scrollTo({ top: 0, behavior: 'instant' });

  // Muat roster guru terbaru dari Cloud (siadmin_config) secara diam-diam bila guru membuka link dari perangkat lain
  if (code !== 'SEKOLAH-DEMO-2026' && isPortalCloudConfigured() && typeof syncSchoolRosterFromCloud === 'function') {
    syncSchoolRosterFromCloud(code).then(hub => {
      if (hub && portalActiveSection === 'guru-sekolah' && activeSchoolLoginCode === code) {
        renderPortalPreservingForm();
      }
    }).catch(() => {});
  }
}

function enterAppWithAccount(account) {
  if (!account) {
    showPortalView('masuk');
    return false;
  }

  // Cek otomatis masa aktif paket sebelum mengizinkan masuk aplikasi
  if (typeof isDemoMode === 'function' && !isDemoMode(account)) {
    if (!portalDb) loadPortalDb();
    enforceAllAccountExpirations(true);
    const isSubAcc = Boolean(account.isSchoolSubAccount || account.billingIncludedInSchool ||
      (typeof isSchoolSubAccountRecord === 'function' && isSchoolSubAccountRecord(account)));

    if (isSubAcc) {
      // Sub-akun guru sekolah mengikuti 1 pembayaran Paket Sekolah induknya (tidak bayar terpisah)
      const sc = typeof getSchoolCodeForAccount === 'function' ? getSchoolCodeForAccount(account) : account.schoolCode;
      const hub = typeof loadSchoolHub === 'function' ? loadSchoolHub(sc) : null;
      const latestSub = (hub?.managedAccounts || []).find(a => a.id === account.id) || account;
      const parentLicense = getSchoolParentLicenseAccount(sc);
      const parentSub = parentLicense ? getAccountSubscriptionStatus(parentLicense) : getAccountSubscriptionStatus(latestSub);

      if (latestSub.status !== 'Aktif' || !parentSub.isActive) {
        setActiveSessionAccount(null);
        activeAccount = null;
        if (parentSub.isExpired) {
          showToast(`Masa aktif Paket Sekolah telah habis pada ${formatShortDateID(parentSub.expiresDateISO)}. Hubungi Admin Sekolah.`, 'error');
        } else {
          showToast('Akun guru Anda sedang nonaktif. Silakan hubungi Admin Sekolah.', 'error');
        }
        openDedicatedSchoolTeacherLogin(sc);
        return false;
      }
      account = {
        ...latestSub,
        isSchoolSubAccount: true,
        billingIncludedInSchool: true,
        activatedAt: parentLicense?.activatedAt || latestSub.activatedAt,
        expiresAt: parentLicense?.expiresAt || latestSub.expiresAt,
        packageName: parentLicense?.packageName || latestSub.packageName
      };
    } else {
      const latest = (portalDb.accounts || []).find(a => a.id === account.id) || account;
      const sub = getAccountSubscriptionStatus(latest);

      if (!sub.isActive) {
        setActiveSessionAccount(null);
        activeAccount = null;
        if (sub.isExpired) {
          showToast(`Masa aktif paket "${sub.packageName}" Anda telah habis pada ${formatShortDateID(sub.expiresDateISO)}. Akun otomatis dinonaktifkan.`, 'error');
        } else {
          showToast('Akun Anda saat ini tidak aktif. Silakan hubungi Admin.', 'error');
        }
        if (typeof isSchoolLicenseAccount === 'function' && isSchoolLicenseAccount(latest) && typeof getAccountPortalRole === 'function' && getAccountPortalRole(latest) === 'guru') {
          openDedicatedSchoolTeacherLogin(getSchoolCodeForAccount(latest));
        } else {
          showPortalView('masuk');
        }
        return false;
      }
      account = latest;
    }
  }

  setActiveSessionAccount(account);
  loadState(account);

  const portalRoot = document.getElementById('portal-shell');
  const appShell = document.getElementById('app-shell');
  if (portalRoot) portalRoot.classList.add('hidden');
  if (appShell) appShell.classList.remove('hidden');

  const demoBanner = document.getElementById('demo-mode-banner');
  if (demoBanner) {
    demoBanner.classList.toggle('hidden', !isDemoMode(account));
  }

  hydrateStaticIcons();
  if (typeof applyRoleBasedShellUI === 'function') applyRoleBasedShellUI(account);
  if (typeof updateSaveStatusUI === 'function') updateSaveStatusUI();
  if (typeof startScheduleAlarmWatcher === 'function') startScheduleAlarmWatcher();
  const dateChip = document.getElementById('topbar-date');
  if (dateChip) dateChip.textContent = formatDateID(getTodayISO());
  const role = typeof getAccountPortalRole === 'function' ? getAccountPortalRole(account) : 'guru';
  if (role === 'kepsek') {
    navigateTo('kepsek-dashboard');
  } else if (role === 'admin_sekolah') {
    navigateTo('sadmin-dashboard');
  } else {
    navigateTo('dashboard');
  }

  // Untuk Paket Sekolah (non-demo): sinkronisasi roster guru + data siswa otomatis
  if (typeof isSchoolLicenseAccount === 'function' && isSchoolLicenseAccount(account)) {
    const sc = getSchoolCodeForAccount(account);
    if (role === 'guru') {
      if (typeof syncSchoolTeacherStudentsOnLogin === 'function') {
        syncSchoolTeacherStudentsOnLogin(account).catch(() => {});
      } else if (typeof syncCurrentTeacherStudentsToSchoolHub === 'function') {
        syncCurrentTeacherStudentsToSchoolHub(true);
      }
    } else if ((role === 'admin_sekolah' || role === 'kepsek') && !(typeof isDemoMode === 'function' && isDemoMode(account))) {
      Promise.all([
        typeof syncSchoolRosterFromCloud === 'function' ? syncSchoolRosterFromCloud(sc) : Promise.resolve(),
        typeof syncAllSchoolStudentsFromCloud === 'function' ? syncAllSchoolStudentsFromCloud(sc) : Promise.resolve(),
        typeof syncAllSchoolSchedulesFromCloud === 'function' ? syncAllSchoolSchedulesFromCloud(sc) : Promise.resolve(),
        typeof syncSchoolHomeroomDataFromCloud === 'function' ? syncSchoolHomeroomDataFromCloud(sc) : Promise.resolve()
      ]).then(() => {
        if (typeof migrateLegacySchoolSubAccounts === 'function') {
          return migrateLegacySchoolSubAccounts(sc);
        }
      }).then(() => {
        if (typeof renderCurrentView === 'function' && (
          currentView === 'sadmin-dashboard' ||
          currentView === 'sadmin-accounts' ||
          currentView === 'sadmin-students' ||
          currentView === 'sadmin-schedule' ||
          currentView === 'sadmin-reports' ||
          currentView === 'kepsek-dashboard' ||
          currentView === 'kepsek-supervision'
        )) {
          renderCurrentView();
        }
      }).catch(() => {});
    }
  }
  return true;
}

function logoutToPortal() {
  const prevAcc = activeAccount;
  const isSchoolTeacher = Boolean(
    prevAcc &&
    typeof isSchoolLicenseAccount === 'function' &&
    isSchoolLicenseAccount(prevAcc) &&
    typeof getAccountPortalRole === 'function' &&
    getAccountPortalRole(prevAcc) === 'guru'
  );
  const prevSchoolCode = isSchoolTeacher && typeof getSchoolCodeForAccount === 'function'
    ? getSchoolCodeForAccount(prevAcc)
    : '';

  confirmAction(
    isSchoolTeacher ? 'Keluar dari Portal Guru Sekolah' : 'Keluar ke Portal Halaman Depan',
    'Anda akan keluar dari sesi saat ini. Seluruh data administrasi Anda tetap tersimpan aman.',
    () => {
      if (typeof stopScheduleAlarmWatcher === 'function') stopScheduleAlarmWatcher();
      setActiveSessionAccount(null);
      activeAccount = null;
      showToast('Anda telah keluar dari aplikasi.', 'info');
      if (isSchoolTeacher && prevSchoolCode) {
        openDedicatedSchoolTeacherLogin(prevSchoolCode);
      } else {
        showPortalView('masuk');
      }
    },
    'Ya, Keluar',
    false
  );
}

function returnToPortalKeepSession() {
  showPortalView('beranda');
}

function renderPortal() {
  const root = document.getElementById('portal-shell');
  if (!root) return;
  const loggedInAcc = getActiveSessionAccount();
  const isDedicatedTeacherLogin = portalActiveSection === 'guru-sekolah';

  root.innerHTML = `
    <div class="portal-page">
      <!-- Portal Top Navigation -->
      <header class="portal-navbar">
        <div class="portal-container portal-nav-inner">
          <a href="#" class="portal-brand" onclick="event.preventDefault(); ${isDedicatedTeacherLogin ? `openDedicatedSchoolTeacherLogin('${escapeHtml(activeSchoolLoginCode)}')` : `showPortalView('beranda')`};">
            <div class="brand-logo" aria-hidden="true">
              <img src="assets/logo-tut-wuri.png" alt="Logo Tut Wuri Handayani" class="brand-logo-img" />
            </div>
            <div>
              <div class="portal-brand-title">Aplikasi Administrasi Guru</div>
              <div class="portal-brand-sub">${isDedicatedTeacherLogin ? 'Portal Login Khusus Guru Sekolah' : 'Administrasi Kelas Digital'}</div>
            </div>
          </a>

          ${isDedicatedTeacherLogin ? `
            <div class="portal-nav-actions">
              ${typeof renderThemeToggleButton === 'function' ? renderThemeToggleButton() : ''}
              <button class="btn btn-outline btn-sm" onclick="showPortalView('beranda')">
                Beranda Utama
              </button>
            </div>
          ` : `
            <nav class="portal-nav-links" aria-label="Menu Portal">
              <button class="portal-nav-link ${portalActiveSection === 'beranda' ? 'active' : ''}" onclick="showPortalView('beranda')">Beranda</button>
              <button class="portal-nav-link" onclick="scrollToPortalAnchor('portal-fitur')">Fitur</button>
              <button class="portal-nav-link" onclick="scrollToPortalAnchor('portal-paket')">Paket</button>
              <button class="portal-nav-link ${portalActiveSection === 'pesan' ? 'active' : ''}" onclick="showPortalView('pesan')">Pesan Aplikasi</button>
              <button class="portal-nav-link portal-nav-wa" onclick="contactAdminViaWa()">
                ${icon('wa')} Hubungi Admin
              </button>
            </nav>

            <div class="portal-nav-actions">
              ${typeof renderThemeToggleButton === 'function' ? renderThemeToggleButton() : ''}
              ${loggedInAcc ? `
                <button class="btn btn-primary btn-sm" onclick="enterAppWithAccount(getActiveSessionAccount())">
                  ${icon('dashboard')} Dashboard (${escapeHtml((loggedInAcc.teacherName || 'Guru').split(' ')[0])})
                </button>
              ` : `
                <button class="btn btn-outline btn-sm" onclick="showPortalView('masuk')">
                  Masuk
                </button>
                <button class="btn btn-primary btn-sm" onclick="showPortalView('pesan')">
                  Pesan Aplikasi
                </button>
              `}
            </div>
          `}
        </div>
      </header>

      <!-- Active Portal Body -->
      <main class="portal-main">
        ${portalActiveSection === 'beranda' ? renderPortalHomeSection(loggedInAcc) : ''}
        ${portalActiveSection === 'pesan' ? renderPortalOrderSection() : ''}
        ${portalActiveSection === 'masuk' ? renderPortalLoginSection() : ''}
        ${portalActiveSection === 'guru-sekolah' ? renderSchoolTeacherPortalLoginSection(activeSchoolLoginCode) : ''}
      </main>

      <!-- Portal Footer -->
      <footer class="portal-footer">
        <div class="portal-container portal-footer-inner">
          <div class="portal-footer-brand">
            <strong>Aplikasi Administrasi Guru</strong>
            <div class="portal-footer-desc">Administrasi kelas, absensi, nilai, rapor PDF, WhatsApp wali murid &amp; Excel dalam satu tempat.</div>
          </div>
          ${isDedicatedTeacherLogin ? '' : `
            <div class="portal-footer-actions">
              <button class="btn btn-wa-soft btn-sm" onclick="contactAdminViaWa()">${icon('wa')} Hubungi Admin</button>
              <button class="btn btn-outline btn-sm" onclick="showPortalView('pesan')">Pesan Aplikasi</button>
              <button class="btn btn-primary btn-sm" onclick="showPortalView('masuk')">Masuk Guru</button>
            </div>
          `}
        </div>
        <div class="portal-footer-bottom">
          <div class="portal-container">
            &copy; 2026 Aplikasi Administrasi Guru &bull; Hak Cipta Dilindungi Undang-Undang
          </div>
        </div>
      </footer>
    </div>
  `;
}

function scrollToPortalAnchor(anchorId) {
  if (portalActiveSection !== 'beranda') {
    showPortalView('beranda');
  }
  setTimeout(() => {
    const el = document.getElementById(anchorId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 40);
}

/* ============================================================================
   HALAMAN 1: BERANDA PORTAL
   ============================================================================ */
function renderEduSectionBackdrop(variant = 'mint') {
  const motifsByVariant = {
    mint: `
      <svg class="edu-motif sec-motif-tl" viewBox="0 0 130 130" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <rect x="26" y="18" width="76" height="94" rx="10" fill="currentColor" fill-opacity="0.11"/>
        <path d="M44 18V112"/>
        <path d="M56 42H86M56 58H86M56 74H78"/>
        <circle cx="35" cy="40" r="3" fill="currentColor"/>
        <circle cx="35" cy="64" r="3" fill="currentColor"/>
        <circle cx="35" cy="88" r="3" fill="currentColor"/>
      </svg>
      <svg class="edu-motif sec-motif-br" viewBox="0 0 130 130" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 98L98 22L108 32L32 108L22 98Z" fill="currentColor" fill-opacity="0.12"/>
        <path d="M42 78L48 84M56 64L62 70M70 50L76 56M84 36L90 42"/>
        <circle cx="36" cy="36" r="14" fill="currentColor" fill-opacity="0.1"/>
        <path d="M36 28V44M28 36H44"/>
      </svg>
    `,
    sky: `
      <svg class="edu-motif sec-motif-tr" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <path d="M60 20L108 42L60 64L12 42L60 20Z" fill="currentColor" fill-opacity="0.13"/>
        <path d="M28 50V76C28 85 42 92 60 92C78 92 92 85 92 76V50" fill="currentColor" fill-opacity="0.08"/>
        <path d="M102 45V78"/>
        <circle cx="102" cy="82" r="4.5" fill="currentColor" fill-opacity="0.25"/>
      </svg>
      <svg class="edu-motif sec-motif-bl" viewBox="0 0 130 120" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <rect x="20" y="24" width="90" height="72" rx="10" fill="currentColor" fill-opacity="0.11"/>
        <path d="M36 46H74M36 60H64M36 74H56"/>
        <circle cx="88" cy="64" r="12" fill="currentColor" fill-opacity="0.16"/>
        <path d="M83 64L87 68L94 60"/>
      </svg>
    `,
    ivory: `
      <svg class="edu-motif sec-motif-tl" viewBox="0 0 140 120" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <path d="M70 32C56 22 34 20 18 26V88C34 82 56 84 70 94C84 84 106 82 122 88V26C106 20 84 22 70 32Z" fill="currentColor" fill-opacity="0.12"/>
        <path d="M70 32V94"/>
        <path d="M32 43H56M32 55H56M32 67H50"/>
        <path d="M84 43H108M84 55H108M84 67H102"/>
      </svg>
      <svg class="edu-motif sec-motif-tr" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 96H98" />
        <path d="M30 96V48L60 24L90 48V96" fill="currentColor" fill-opacity="0.1"/>
        <rect x="50" y="66" width="20" height="30" fill="currentColor" fill-opacity="0.14"/>
        <circle cx="60" cy="48" r="6"/>
      </svg>
      <svg class="edu-motif sec-motif-bl" viewBox="0 0 110 110" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="55" cy="44" r="24" fill="currentColor" fill-opacity="0.13"/>
        <circle cx="55" cy="44" r="14"/>
        <path d="M43 65L35 96L55 86L75 96L67 65" fill="currentColor" fill-opacity="0.09"/>
      </svg>
      <svg class="edu-motif sec-motif-br" viewBox="0 0 130 130" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="65" cy="58" r="34" fill="currentColor" fill-opacity="0.11"/>
        <ellipse cx="65" cy="58" rx="16" ry="34"/>
        <path d="M31 58H99"/>
        <path d="M37 41H93M37 75H93"/>
        <path d="M49 104H81M65 92V104"/>
      </svg>
    `
  };

  return `
    <div class="section-edu-bg" aria-hidden="true">
      <div class="section-edu-grid"></div>
      <div class="section-edu-orb orb-a"></div>
      <div class="section-edu-orb orb-b"></div>
      ${motifsByVariant[variant] || motifsByVariant.mint}
    </div>
  `;
}

function renderPortalHomeSection(loggedInAcc) {
  const features = [
    { icon: 'school', tone: 'teal', title: 'Profil Guru & Sekolah', desc: 'Identitas guru, sekolah, bobot nilai, dan KKM otomatis tampil di kop rapor.' },
    { icon: 'users', tone: 'sky', title: 'Data Siswa & WA Ortu', desc: 'Biodata siswa dan nomor WhatsApp wali murid rapi, siap dihubungi 1 klik.' },
    { icon: 'checkSquare', tone: 'emerald', title: 'Absensi + Notif WA', desc: 'Catat kehadiran harian, rekap bulanan, dan kirim info otomatis ke orang tua.' },
    { icon: 'calendar', tone: 'indigo', title: 'Jadwal & Jurnal Mengajar', desc: 'Kelola jadwal Senin–Sabtu serta jurnal materi dan evaluasi harian kelas.' },
    { icon: 'award', tone: 'amber', title: 'Rekap Nilai Otomatis', desc: 'Hitung nilai akhir, predikat, ketuntasan KKM, dan peringkat secara otomatis.' },
    { icon: 'fileText', tone: 'violet', title: 'Rapor & Cetak PDF A4', desc: 'Laporan belajar per siswa siap cetak lengkap dengan kop sekolah & tanda tangan.' },
    { icon: 'clipboard', tone: 'rose', title: 'Ekskul & Buku Catatan', desc: 'Catat prestasi, ekstrakurikuler, bimbingan, dan checklist administrasi kelas.' },
    { icon: 'sheet', tone: 'green', title: 'Terhubung ke Excel', desc: 'Export seluruh data ke 1 file Excel (.xlsx) 7 sheet dan impor data massal.' }
  ];

  const facilityIcons = ['school', 'dashboard', 'users', 'clipboard', 'fileText'];

  return `
    <!-- Hero Portal -->
    <section class="portal-hero">
      <!-- Background Tematik Pendidikan (Grid Buku Catatan, Ilustrasi Akademik & Cahaya Lembut) -->
      <div class="hero-edu-bg" aria-hidden="true">
        <div class="hero-edu-grid-pattern"></div>
        <div class="hero-edu-orb orb-teal"></div>
        <div class="hero-edu-orb orb-navy"></div>
        <div class="hero-edu-orb orb-gold"></div>
        <div class="hero-device-halo"></div>

        <!-- Motif Pendidikan: Topi Toga (Kiri Atas) -->
        <svg class="edu-motif motif-cap" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M60 20L108 42L60 64L12 42L60 20Z" fill="currentColor" fill-opacity="0.14"/>
          <path d="M28 50V76C28 85 42 92 60 92C78 92 92 85 92 76V50" fill="currentColor" fill-opacity="0.08"/>
          <path d="M102 45V78"/>
          <circle cx="102" cy="82" r="4.5" fill="currentColor" fill-opacity="0.28"/>
        </svg>

        <!-- Motif Pendidikan: Buku Terbuka (Kiri Bawah) -->
        <svg class="edu-motif motif-book" viewBox="0 0 140 120" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M70 32C56 22 34 20 18 26V88C34 82 56 84 70 94C84 84 106 82 122 88V26C106 20 84 22 70 32Z" fill="currentColor" fill-opacity="0.12"/>
          <path d="M70 32V94"/>
          <path d="M32 43H56M32 55H56M32 67H50"/>
          <path d="M84 43H108M84 55H108M84 67H102"/>
        </svg>

        <!-- Motif Pendidikan: Bola Dunia Akademik (Kanan Atas) -->
        <svg class="edu-motif motif-globe" viewBox="0 0 130 130" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="65" cy="58" r="36" fill="currentColor" fill-opacity="0.12"/>
          <ellipse cx="65" cy="58" rx="17" ry="36"/>
          <path d="M29 58H101"/>
          <path d="M35 40H95M35 76H95"/>
          <path d="M48 106H82M65 94V106"/>
          <path d="M96 24A45 45 0 0 1 65 103"/>
        </svg>

        <!-- Motif Pendidikan: Pena & Rumus Tengah Atas -->
        <svg class="edu-motif motif-pencil" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M78 18L102 42L44 100L18 104L22 78L78 18Z" fill="currentColor" fill-opacity="0.12"/>
          <path d="M68 28L92 52"/>
          <path d="M22 78L44 100"/>
          <path d="M18 32H38M28 22V42"/>
        </svg>

        <!-- Motif Pendidikan: Lencana Prestasi (Kanan Bawah) -->
        <svg class="edu-motif motif-award" viewBox="0 0 110 110" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="55" cy="44" r="24" fill="currentColor" fill-opacity="0.14"/>
          <circle cx="55" cy="44" r="14"/>
          <path d="M43 65L35 96L55 86L75 96L67 65" fill="currentColor" fill-opacity="0.09"/>
        </svg>

        <!-- Gelombang Halus Pemisah Bawah Hero -->
        <svg class="hero-edu-wave" viewBox="0 0 1440 72" preserveAspectRatio="none">
          <path d="M0,36 C320,76 680,4 1080,42 C1260,58 1360,46 1440,34 L1440,72 L0,72 Z" fill="currentColor"/>
        </svg>
      </div>

      <div class="portal-container portal-hero-grid">
        <div class="portal-hero-copy">
          <span class="portal-pill">
            <svg class="pill-sparkle" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2l2.2 6.4L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.6L12 2zm7.5 13l1 2.8 2.8 1-2.8 1-1 2.7-1-2.7-2.7-1 2.7-1 1-2.8z"/>
            </svg>
            Solusi Digitalisasi Administrasi Sekolah &amp; Guru
          </span>
          <h1 class="portal-hero-title">
            Urus Administrasi Mengajar Lebih Cepat, Rapi, &amp; Siap Cetak
          </h1>
          <p class="portal-hero-desc">
            Kelola absensi, jurnal mengajar, daftar nilai, dan perangkat ajar Kurikulum Merdeka dalam satu aplikasi praktis dari HP &amp; laptop. Dirancang khusus untuk guru Indonesia.
          </p>
          <div class="portal-hero-cta">
            <button class="btn btn-primary portal-btn-lg" onclick="${loggedInAcc ? 'enterAppWithAccount(getActiveSessionAccount())' : 'quickDemoLogin()'}">
              ${loggedInAcc ? 'Buka Dashboard Guru' : 'Coba Gratis 7 Hari'}
            </button>
            <button class="btn btn-outline portal-btn-lg" onclick="consultSchoolViaWa()">
              Konsultasi Paket Sekolah
            </button>
          </div>
          <div class="portal-trust-row">
            <span><strong class="trust-check">✓</strong> Tanpa kartu kredit</span>
            <span class="trust-sep">•</span>
            <span>Akses HP &amp; Laptop</span>
            <span class="trust-sep">•</span>
            <span>Sesuai Kurikulum Merdeka</span>
          </div>
          <div class="portal-rating-row">
            <svg class="rating-star" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2.5l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.4l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.5z"/>
            </svg>
            <strong>4.9/5</strong>
            <span>Rating oleh 2.500+ Guru di Indonesia</span>
          </div>
        </div>

        <!-- Laptop + Smartphone Interactive Device Showcase -->
        <div class="hero-device-stage" aria-label="Pratinjau Aplikasi Administrasi Guru di Laptop dan HP">
          <!-- Floating Feature Pills -->
          <div class="hero-float-pill float-pill-top">
            <span class="float-check">✓</span> Kurikulum Merdeka
          </div>
          <div class="hero-float-pill float-pill-mid">
            <span class="float-check">✓</span> Jurnal Mengajar
          </div>
          <div class="hero-float-pill float-pill-low">
            <span class="float-check">✓</span> Rekap Nilai Otomatis
          </div>

          <!-- Realistic Laptop Mockup -->
          <div class="hero-laptop" onclick="quickDemoLogin()" title="Klik untuk mencoba Demo Aplikasi">
            <div class="laptop-lid">
              <div class="laptop-cam" aria-hidden="true"></div>
              <div class="laptop-screen">
                <!-- Laptop App Topbar -->
                <div class="mock-topbar">
                  <div class="mock-brand">
                    <span class="mock-brand-icon" aria-hidden="true"><img src="assets/logo-tut-wuri.png" alt="" class="mock-brand-logo-img" /></span>
                    <span>Aplikasi Administrasi Guru</span>
                  </div>
                  <div class="mock-top-right">
                    <span class="mock-bell" aria-hidden="true"></span>
                    <span class="mock-avatar">SR</span>
                  </div>
                </div>

                <!-- Laptop App Body -->
                <div class="mock-body">
                  <!-- Deep Navy Sidebar -->
                  <div class="mock-sidebar">
                    <div class="mock-nav active"><span class="mock-nav-dot"></span>Dashboard</div>
                    <div class="mock-nav"><span class="mock-nav-dot"></span>Kehadiran</div>
                    <div class="mock-nav"><span class="mock-nav-dot"></span>Penilaian</div>
                    <div class="mock-nav"><span class="mock-nav-dot"></span>Jurnal</div>
                    <div class="mock-nav"><span class="mock-nav-dot"></span>Data Siswa</div>
                    <div class="mock-nav"><span class="mock-nav-dot"></span>Laporan</div>
                  </div>

                  <!-- Main Content -->
                  <div class="mock-main">
                    <div class="mock-page-title">Dashboard</div>
                    <div class="mock-kpi-row">
                      <div class="mock-kpi">
                        <div class="mock-kpi-label">Total Siswa</div>
                        <div class="mock-kpi-val navy">35</div>
                        <div class="mock-kpi-sub">Siswa Aktif</div>
                      </div>
                      <div class="mock-kpi">
                        <div class="mock-kpi-label">Kehadiran</div>
                        <div class="mock-kpi-val teal">97%</div>
                        <div class="mock-kpi-sub">Hari Ini</div>
                      </div>
                      <div class="mock-kpi">
                        <div class="mock-kpi-label">Jurnal Mengajar</div>
                        <div class="mock-kpi-val emerald">Selesai</div>
                        <div class="mock-kpi-sub">Terupdate</div>
                      </div>
                    </div>

                    <div class="mock-bottom-grid">
                      <!-- Mini Bar Chart -->
                      <div class="mock-widget">
                        <div class="mock-widget-title">Absensi Mingguan</div>
                        <div class="mock-bars" aria-hidden="true">
                          <span class="bar navy" style="height:68%"></span>
                          <span class="bar gold" style="height:48%"></span>
                          <span class="bar navy" style="height:82%"></span>
                          <span class="bar gold" style="height:60%"></span>
                          <span class="bar navy" style="height:92%"></span>
                          <span class="bar gold" style="height:74%"></span>
                          <span class="bar navy" style="height:86%"></span>
                          <span class="bar gold" style="height:64%"></span>
                        </div>
                      </div>

                      <!-- Mini Attendance List + Export Pills -->
                      <div class="mock-widget">
                        <div class="mock-widget-title">Rekap Kehadiran</div>
                        <div class="mock-mini-list">
                          <div class="mock-mini-row"><span class="mini-av av1"></span><span>Alya Putri</span><span class="mini-ok">✓</span></div>
                          <div class="mock-mini-row"><span class="mini-av av2"></span><span>Budi Pratama</span><span class="mini-ok">✓</span></div>
                          <div class="mock-mini-row"><span class="mini-av av3"></span><span>Citra Dewi</span><span class="mini-ok">✓</span></div>
                        </div>
                        <div class="mock-mini-btns">
                          <span class="mock-pill-btn indigo">Cetak PDF</span>
                          <span class="mock-pill-btn green">Export Excel</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div class="laptop-base">
              <div class="laptop-notch"></div>
            </div>
            <div class="laptop-shadow"></div>
          </div>

          <!-- Overlapping Smartphone Mockup -->
          <div class="hero-phone" onclick="quickDemoLogin()" title="Akses praktis dari HP">
            <div class="phone-notch" aria-hidden="true"></div>
            <div class="phone-screen">
              <div class="phone-header">
                <span>Absensi &amp; Jurnal Kelas</span>
              </div>
              <div class="phone-body">
                <div class="phone-select">Kelas VII-A • Matematika ▾</div>
                <div class="phone-list">
                  <div class="phone-row"><span class="mini-av av1"></span><div class="phone-row-info"><strong>Alya Putri</strong><span>Hadir · 07:15</span></div><span class="phone-dot">✓</span></div>
                  <div class="phone-row"><span class="mini-av av2"></span><div class="phone-row-info"><strong>Budi Pratama</strong><span>Hadir · 07:16</span></div><span class="phone-dot">✓</span></div>
                  <div class="phone-row"><span class="mini-av av3"></span><div class="phone-row-info"><strong>Citra Dewi</strong><span>Hadir · 07:18</span></div><span class="phone-dot">✓</span></div>
                  <div class="phone-row"><span class="mini-av av4"></span><div class="phone-row-info"><strong>Dimas Akbar</strong><span>Hadir · 07:19</span></div><span class="phone-dot">✓</span></div>
                </div>
              </div>
              <div class="phone-tabbar" aria-hidden="true">
                <span class="active">Beranda</span>
                <span>Absen</span>
                <span>Nilai</span>
                <span>Profil</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Strip Ringkasan Pilar Pendidikan -->
      <div class="portal-container">
        <div class="edu-highlights-bar">
          <div class="edu-hl-item">
            <span class="edu-hl-icon tone-navy">${ICONS.school || ''}</span>
            <div>
              <strong>Semua Jenjang Sekolah</strong>
              <span>SD/MI, SMP/MTs, SMA &amp; SMK</span>
            </div>
          </div>
          <div class="edu-hl-item">
            <span class="edu-hl-icon tone-teal">${ICONS.wa || ''}</span>
            <div>
              <strong>Notifikasi WA Wali Murid</strong>
              <span>Kirim info absensi &amp; nilai 1 klik</span>
            </div>
          </div>
          <div class="edu-hl-item">
            <span class="edu-hl-icon tone-gold">${ICONS.sheet || ''}</span>
            <div>
              <strong>Siap Cetak &amp; Excel</strong>
              <span>Rapor PDF A4 &amp; Workbook 7 Sheet</span>
            </div>
          </div>
          <div class="edu-hl-item">
            <span class="edu-hl-icon tone-indigo">${ICONS.award || ''}</span>
            <div>
              <strong>Kurikulum Merdeka</strong>
              <span>Rapi, otomatis, dan mudah dipahami</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Fitur Utama -->
    <section id="portal-fitur" class="portal-section portal-section-edu edu-theme-mint">
      ${renderEduSectionBackdrop('mint')}
      <div class="portal-container">
        <div class="portal-section-head">
          <span class="portal-eyebrow">Fitur Utama</span>
          <h2>Semua Kebutuhan Mengajar dalam Satu Aplikasi</h2>
          <p>Ringkas, terstruktur, dan memudahkan guru fokus mendidik tanpa repot administrasi manual.</p>
        </div>

        <div class="portal-feature-grid">
          ${features.map(f => `
            <div class="portal-feature-card">
              <div class="feature-icon-wrap tone-${f.tone || 'teal'}">${ICONS[f.icon] || ''}</div>
              <h3>${f.title}</h3>
              <p>${f.desc}</p>
            </div>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- Alur Penggunaan -->
    <section class="portal-section portal-section-alt portal-section-edu edu-theme-sky">
      ${renderEduSectionBackdrop('sky')}
      <div class="portal-container">
        <div class="portal-section-head">
          <span class="portal-eyebrow">Cara Mulai</span>
          <h2>Aktif dalam 3 Langkah Sederhana</h2>
          <p>Proses pendaftaran cepat, tanpa instalasi rumit di HP maupun laptop.</p>
        </div>
        <div class="grid-3 portal-steps-grid">
          <div class="portal-step-card">
            <div class="step-num">01</div>
            <h3>Pilih Paket &amp; Pesan</h3>
            <p>Pilih paket Individu atau Sekolah melalui menu <strong>Pesan Aplikasi</strong> lalu lengkapi data guru.</p>
          </div>
          <div class="portal-step-card">
            <div class="step-num">02</div>
            <h3>Konfirmasi ke Admin</h3>
            <p>Selesaikan pembayaran via <strong>BRI, BSI, atau QRIS</strong> dan konfirmasi langsung ke WhatsApp Admin.</p>
          </div>
          <div class="portal-step-card">
            <div class="step-num">03</div>
            <h3>Masuk &amp; Kelola Kelas</h3>
            <p>Setelah akun diaktifkan, klik <strong>Masuk</strong> dan seluruh fitur administrasi langsung siap digunakan.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Paket & Harga -->
    <section id="portal-paket" class="portal-section portal-section-edu edu-theme-ivory">
      ${renderEduSectionBackdrop('ivory')}
      <div class="portal-container">
        <div class="portal-section-head">
          <span class="portal-eyebrow">Daftar Paket &amp; Harga</span>
          <h2>Investasi Praktis untuk Administrasi Rapi</h2>
          <p>Tersedia lisensi personal untuk guru individu maupun lisensi terpusat untuk sekolah.</p>
        </div>

        ${(() => {
          const allPkgs = getPackagesList();
          const individuPkgs = allPkgs.filter(p => (p.category || 'individu') === 'individu');
          const facilities = getSchoolFacilities();
          const cfg = portalConfig || loadPortalConfig();
          const schoolRows = getSchoolPricingRows();

          return `
            <!-- 1. Paket Guru Individu (Lisensi Personal) -->
            <div class="pricing-group">
              <div class="pricing-group-head">
                <h3>1. Paket Guru Individu (Lisensi Personal)</h3>
                <p>Untuk guru yang ingin mengelola administrasi kelas mandiri lewat HP maupun laptop.</p>
              </div>
              <div class="grid-3">
                ${individuPkgs.map((pkg, i) => {
                  const isFeatured = pkg.featured || pkg.id === 'individu_semester' || (individuPkgs.length === 3 && i === 1);
                  return `
                    <div class="pricing-card">
                      <div class="pricing-card-top">
                        <span class="badge ${isFeatured ? 'badge-teal' : 'badge-neutral'}">${escapeHtml(pkg.badge || pkg.duration || 'Personal')}</span>
                        ${pkg.duration ? `<span class="pricing-duration">${escapeHtml(pkg.duration)}</span>` : ''}
                      </div>
                      <h4 class="pricing-title">${escapeHtml(pkg.name)}</h4>
                      <div class="pricing-price">${escapeHtml(pkg.price)}</div>
                      <div class="pricing-period">${escapeHtml(pkg.period)}</div>
                      <p class="pricing-desc">${escapeHtml(pkg.desc)}</p>
                      <div class="pricing-divider"></div>
                      <ul class="pricing-features">
                        ${(pkg.features || []).map(ft => `<li><span class="check-dot" aria-hidden="true">✓</span><span>${escapeHtml(ft)}</span></li>`).join('')}
                      </ul>
                      <div class="pricing-card-actions">
                        <button class="btn btn-outline btn-block pricing-cta-btn" onclick="showPortalView('pesan', '${escapeHtml(pkg.id)}')">
                          Pesan ${escapeHtml(pkg.name)}
                        </button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- 2. Paket Sekolah (Lisensi Instansi) -->
            ${schoolRows.length > 0 ? `
              <div id="school-pricing-group" class="pricing-group pricing-group-spaced">
                ${renderSchoolPricingContent(schoolRows)}
              </div>
            ` : ''}

            <!-- 3. Fasilitas Khusus Paket Sekolah -->
            <div class="pricing-group pricing-group-spaced">
              <div class="pricing-group-head">
                <h3>3. Fasilitas Khusus Paket Sekolah</h3>
                <p>Dukungan penuh untuk kelancaran penerapan aplikasi bagi seluruh dewan guru.</p>
              </div>
              <div class="school-facilities-grid">
                ${facilities.map((f, idx) => `
                  <div class="facility-card">
                    <div class="facility-icon">${ICONS[facilityIcons[idx % facilityIcons.length]] || ''}</div>
                    <div>
                      <h4>${escapeHtml(f.title)}</h4>
                      <p>${escapeHtml(f.desc)}</p>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Luxury CTA Banner: Demo & Hubungi Admin -->
            <div class="luxury-cta-card">
              <div class="luxury-cta-content">
                <span class="luxury-cta-eyebrow">Coba Gratis 7 Hari &amp; Bantuan Langsung</span>
                <h3>Ingin Mencoba Dulu atau Konsultasi Paket Sekolah?</h3>
                <p>${escapeHtml(cfg.trialNote || 'Coba langsung seluruh fitur aplikasi sebelum berlangganan, atau hubungi admin kami via WhatsApp untuk bantuan cepat.')}</p>
              </div>
              <div class="luxury-cta-actions">
                <button class="btn btn-white portal-btn-lg" onclick="quickDemoLogin()">Coba Demo Gratis</button>
                <button class="btn btn-wa portal-btn-lg" onclick="contactAdminViaWa()">${icon('wa')} Hubungi Admin</button>
              </div>
            </div>
          `;
        })()}
      </div>
    </section>
  `;
}

/* ============================================================================
   HALAMAN 2: MENU PESAN APLIKASI
   ============================================================================ */
function renderPortalOrderSection() {
  const packagesList = getPackagesList();
  const paymentInfo = getPaymentInfo();
  const individuPkgs = packagesList.filter(p => (p.category || 'individu') === 'individu');
  const sekolahPkgs = packagesList.filter(p => p.category === 'sekolah');
  const pkgObj = packagesList.find(p => p.id === selectedOrderPackage)
    || packagesList.find(p => p.featured)
    || packagesList[0];
  if (pkgObj && pkgObj.id !== selectedOrderPackage) selectedOrderPackage = pkgObj.id;

  const liveOrderAcc = lastCreatedOrder && portalDb
    ? portalDb.accounts.find(a => a.orderCode === lastCreatedOrder.orderCode)
    : null;
  const isLastOrderActive = liveOrderAcc && liveOrderAcc.status === 'Aktif';

  const paymentOptions = [
    ...(paymentInfo.banks || []).map(b => ({
      value: `Transfer ${b.bank} (${b.number})`,
      label: `Transfer ${b.bank} — ${b.number}`
    })),
    ...(paymentInfo.qris?.merchant ? [{
      value: `Scan QRIS (${paymentInfo.qris.merchant})`,
      label: `Scan QRIS — ${paymentInfo.qris.merchant}`
    }] : []),
    {
      value: 'Pembayaran Instansi (Kwitansi / Invoice Resmi)',
      label: 'Pembayaran Instansi — Kwitansi / Invoice Resmi (Paket Sekolah)'
    }
  ];

  return `
    <section class="portal-section portal-section-edu edu-theme-sky">
      ${renderEduSectionBackdrop('sky')}
      <div class="portal-container">
        <div class="row-between" style="margin-bottom:18px;">
          <div>
            <span class="badge badge-teal">Pemesanan Aplikasi</span>
            <h2 style="margin:6px 0 4px;font-size:24px;">Pesan Aplikasi Administrasi Guru</h2>
            <p class="text-muted" style="margin:0;">Isi formulir di bawah ini untuk memesan aplikasi sekaligus membuat akun masuk guru Anda.</p>
          </div>
          <button class="btn btn-outline btn-sm" onclick="showPortalView('masuk')">Sudah memesan? Masuk di sini →</button>
        </div>

        ${lastCreatedOrder ? (isLastOrderActive ? `
          <div class="card order-banner order-banner-active">
            <div class="card-body">
              <div class="row-between" style="gap:16px;">
                <div>
                  <span class="badge badge-success" style="margin-bottom:6px;">✓ Akun Sudah Diaktifkan Admin</span>
                  <h3 class="order-banner-title">Selamat, ${escapeHtml(liveOrderAcc.teacherName)}! Akun Anda Kini Aktif!</h3>
                  <p class="order-banner-text">
                    Pesanan <strong>${escapeHtml(liveOrderAcc.packageName)}</strong> (${escapeHtml(liveOrderAcc.packagePrice || pkgObj.price)}) dengan Kode Akses <code class="code-pill">${escapeHtml(liveOrderAcc.orderCode)}</code> telah diverifikasi dan diaktifkan oleh Admin.<br/>
                    Anda dapat langsung masuk ke Dashboard Aplikasi Administrasi Guru sekarang juga.
                  </p>
                </div>
                <div class="row">
                  <button class="btn btn-primary btn-sm" onclick="loginByOrderCode('${escapeHtml(liveOrderAcc.orderCode)}')">
                    ${icon('dashboard')} Masuk ke Dashboard Sekarang →
                  </button>
                </div>
              </div>
            </div>
          </div>
        ` : `
          <div class="card order-banner order-banner-pending">
            <div class="card-body">
              <div class="row-between" style="gap:16px;">
                <div>
                  <span class="badge badge-warning" style="margin-bottom:6px;">Menunggu Aktivasi Admin</span>
                  <h3 class="order-banner-title">Pesanan Berhasil Dikirim, ${escapeHtml(lastCreatedOrder.teacherName)}!</h3>
                  <p class="order-banner-text">
                    Pesanan <strong>${escapeHtml(lastCreatedOrder.packageName)}</strong> (${escapeHtml(lastCreatedOrder.packagePrice || '-')}) untuk <strong>${escapeHtml(lastCreatedOrder.schoolName)}</strong> telah masuk ke Panel Admin dengan status <strong>Menunggu Aktivasi Admin</strong>.<br/>
                    Kode Pesanan Anda: <code class="code-pill">${escapeHtml(lastCreatedOrder.orderCode)}</code> • Metode: <strong>${escapeHtml(lastCreatedOrder.paymentMethod || '-')}</strong><br/>
                    Silakan selesaikan pembayaran lalu klik tombol konfirmasi di samping. Begitu Admin mengaktifkan akun Anda, status di halaman ini otomatis berubah menjadi Aktif!
                  </p>
                </div>
                <div class="row">
                  <button class="btn btn-wa btn-sm" onclick="confirmOrderViaWa('${escapeHtml(lastCreatedOrder.orderCode)}')">
                    ${icon('wa')} Konfirmasi &amp; Kirim Bukti ke WA Admin
                  </button>
                </div>
              </div>
            </div>
          </div>
        `) : ''}

        <div class="portal-order-grid">
          <!-- Form Pemesanan -->
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Formulir Pemesanan &amp; Pembuatan Akun Guru</h3>
                <p class="card-subtitle">Data Nama Guru &amp; Nama Sekolah otomatis diisikan ke dalam aplikasi setelah Anda masuk</p>
              </div>
            </div>
            <div class="card-body">
              <form id="portal-order-form" class="form-grid" onsubmit="submitPortalOrder(event)">
                <div class="form-group full">
                  <label class="form-label" for="ord-package">Pilihan Paket Aplikasi *</label>
                  <select id="ord-package" class="select" onchange="selectedOrderPackage=this.value; renderPortalPreservingForm();">
                    ${individuPkgs.length > 0 ? `
                      <optgroup label="1. Paket Guru Individu (Lisensi Personal)">
                        ${individuPkgs.map(p => `<option value="${escapeHtml(p.id)}" ${p.id === selectedOrderPackage ? 'selected' : ''}>${escapeHtml(p.name)}${p.duration ? ` (${escapeHtml(p.duration)})` : ''} — ${escapeHtml(p.price)} (${escapeHtml(p.period)})</option>`).join('')}
                      </optgroup>
                    ` : ''}
                    ${sekolahPkgs.length > 0 ? `
                      <optgroup label="2. Paket Sekolah (Lisensi Instansi)">
                        ${sekolahPkgs.map(p => `<option value="${escapeHtml(p.id)}" ${p.id === selectedOrderPackage ? 'selected' : ''}>${escapeHtml(p.name)} — ${escapeHtml(p.price)} (${escapeHtml(p.period)})</option>`).join('')}
                      </optgroup>
                    ` : ''}
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label" for="ord-teacher">Nama Lengkap Guru (beserta Gelar) *</label>
                  <input id="ord-teacher" class="input" required placeholder="Contoh: Bpk. Budi Santoso, S.Pd." />
                </div>

                <div class="form-group">
                  <label class="form-label" for="ord-school">Nama Sekolah / Instansi *</label>
                  <input id="ord-school" class="input" required placeholder="Contoh: SDN 01 Nusantara / SMPN 2" />
                </div>

                <div class="form-group">
                  <label class="form-label" for="ord-level">Jenjang Pendidikan</label>
                  <select id="ord-level" class="select">
                    <option value="SD / MI">SD / MI</option>
                    <option value="SMP / MTs" selected>SMP / MTs</option>
                    <option value="SMA / MA">SMA / MA</option>
                    <option value="SMK">SMK</option>
                    <option value="PAUD / TK">PAUD / TK</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label" for="ord-subject">Mata Pelajaran / Wali Kelas</label>
                  <input id="ord-subject" class="input" placeholder="Contoh: Guru Kelas 5 / Matematika" value="Matematika" />
                </div>

                <div class="form-group">
                  <label class="form-label" for="ord-email">Email Guru (Untuk Masuk) *</label>
                  <input id="ord-email" type="email" class="input" required placeholder="nama.guru@sekolah.sch.id" />
                </div>

                <div class="form-group">
                  <label class="form-label" for="ord-phone">Nomor WhatsApp Aktif *</label>
                  <input id="ord-phone" class="input" required placeholder="081234567890" />
                </div>

                <div class="form-group">
                  <label class="form-label" for="ord-password">Buat Kata Sandi Masuk *</label>
                  <input id="ord-password" type="password" minlength="4" class="input" required placeholder="Minimal 4 karakter" />
                  <span class="form-hint">Gunakan sandi ini saat login melalui menu "Masuk".</span>
                </div>

                <div class="form-group">
                  <label class="form-label" for="ord-payment">Metode Pembayaran *</label>
                  <select id="ord-payment" class="select">
                    ${paymentOptions.map(opt => `<option value="${escapeHtml(opt.value)}">${escapeHtml(opt.label)}</option>`).join('')}
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label" for="ord-demo">Isi Awal Aplikasi</label>
                  <select id="ord-demo" class="select">
                    <option value="yes">Sertakan data contoh (mudah dipelajari)</option>
                    <option value="no">Mulai kosong (langsung isi data saya)</option>
                  </select>
                </div>

                <div class="form-group full">
                  <label class="form-label" for="ord-notes">Catatan / Permintaan Khusus (Opsional)</label>
                  <textarea id="ord-notes" class="textarea" rows="2" placeholder="Misal: Jumlah kelas, kebutuhan format rapor khusus, atau bukti transfer..."></textarea>
                </div>

                <div class="form-group full" style="margin-top:4px;">
                  <button type="submit" class="btn btn-primary portal-btn-lg btn-block">
                    ${icon('checkSquare')} Kirim Pesanan Aplikasi
                  </button>
                  <div class="form-hint" style="text-align:center;margin-top:4px;">Pesanan langsung masuk ke Panel Admin untuk verifikasi &amp; aktivasi.</div>
                </div>
              </form>
            </div>
          </div>

          <!-- Ringkasan Paket, Detail Pembayaran & Daftar Pesanan -->
          <div class="stack">
            <!-- Detail Pembayaran Bank & QRIS -->
            <div class="payment-card">
              <div class="payment-title">Rekening Bank Tujuan:</div>
              <ul class="bank-list">
                ${(paymentInfo.banks || []).map(b => `
                  <li class="bank-item">
                    <div>
                      <strong>${escapeHtml(b.bank)}:</strong>
                      <span class="bank-number">${escapeHtml(b.number)}</span>
                      <span class="bank-holder">(a.n. ${escapeHtml(b.holder)})</span>
                    </div>
                    <button type="button" class="btn btn-outline btn-xs" onclick="copyBankNumber('${escapeHtml(b.number)}', '${escapeHtml(b.bank)}')">Salin</button>
                  </li>
                `).join('')}
              </ul>

              <div class="qris-box">
                <div class="qris-subtitle">Alternatif Scan QRIS:</div>
                <div class="qris-merchant">${escapeHtml(paymentInfo.qris?.merchant || 'edutech')}</div>
                <div class="qris-frame">
                  <img src="${escapeHtml(paymentInfo.qris?.imagePath || 'assets/qris-edutech.png')}" alt="QRIS ${escapeHtml(paymentInfo.qris?.merchant || 'edutech')}" class="qris-img" />
                </div>
                <a href="${escapeHtml(paymentInfo.qris?.imagePath || 'assets/qris-edutech.png')}" download="${escapeHtml(paymentInfo.qris?.downloadName || 'QRIS_edutech_SiAdmin_Guru.png')}" class="btn btn-qris btn-sm">
                  ${icon('download')} Unduh QR
                </a>
              </div>
              <div class="payment-note">
                Setelah melakukan pembayaran via rekening di atas atau QRIS, kirim pesanan lalu klik <strong>Konfirmasi via WA Admin</strong> beserta bukti transfer.
                ${paymentInfo.bosNote ? `<div style="margin-top:6px;padding-top:6px;border-top:1px dashed var(--border);"><strong>Administrasi Pembayaran Resmi:</strong> ${escapeHtml(paymentInfo.bosNote)}</div>` : ''}
              </div>
            </div>

            <div class="card">
              <div class="card-header">
                <h3 class="card-title">Ringkasan Paket Dipilih</h3>
              </div>
              <div class="card-body">
                <div class="row-between" style="margin-bottom:6px;">
                  <span class="badge badge-teal">${escapeHtml(pkgObj.badge)}</span>
                  ${pkgObj.duration ? `<span class="text-muted" style="font-size:12px;font-weight:600;">${escapeHtml(pkgObj.duration)}</span>` : ''}
                </div>
                <div style="font-weight:700;font-size:17px;">${escapeHtml(pkgObj.name)}</div>
                <div style="font-size:24px;font-weight:800;color:var(--primary);margin:4px 0;">${escapeHtml(pkgObj.price)}</div>
                <div class="text-muted" style="font-size:12px;margin-bottom:12px;">${escapeHtml(pkgObj.period)}</div>
                <ul class="pricing-features" style="margin-bottom:0;">
                  ${(pkgObj.features || []).map(ft => `<li><span class="check-dot" aria-hidden="true">✓</span><span>${escapeHtml(ft)}</span></li>`).join('')}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

async function submitPortalOrder(e) {
  e.preventDefault();
  if (isPortalCloudConfigured()) {
    await syncPortalFromCloud(true);
  }
  loadPortalDb();
  loadPortalConfig();
  const packagesList = getPackagesList();
  const packageId = document.getElementById('ord-package').value;
  const pkg = packagesList.find(p => p.id === packageId) || packagesList[0];
  const teacherName = document.getElementById('ord-teacher').value.trim();
  const schoolName = document.getElementById('ord-school').value.trim();
  const schoolLevel = document.getElementById('ord-level').value;
  const mainSubject = document.getElementById('ord-subject').value.trim() || 'Matematika';
  const email = document.getElementById('ord-email').value.trim().toLowerCase();
  const phone = document.getElementById('ord-phone').value.trim();
  const password = document.getElementById('ord-password').value;
  const paymentMethod = document.getElementById('ord-payment')?.value || 'Transfer Bank / QRIS';
  const includeDemoData = document.getElementById('ord-demo').value === 'yes';
  const notes = document.getElementById('ord-notes').value.trim();

  if (portalDb.accounts.some(a => a.email.toLowerCase() === email)) {
    showToast('Email ini sudah terdaftar. Silakan masuk melalui menu Masuk atau gunakan email lain.', 'error');
    return;
  }

  const orderCode = generateOrderCode();
  const nowIso = new Date().toISOString();
  const isSchoolPkg = pkg.category === 'sekolah' || /^sekolah_/i.test(pkg.id || '');
  const newAccount = {
    id: generateId('acc'),
    orderCode,
    schoolCode: isSchoolPkg ? orderCode : '',
    isSchoolLicense: isSchoolPkg,
    portalRole: isSchoolPkg ? 'admin_sekolah' : 'guru',
    teacherQuota: isSchoolPkg ? (typeof getSchoolQuotaLimit === 'function' ? getSchoolQuotaLimit({ packageId: pkg.id, packageName: pkg.name }) : 20) : 1,
    teacherName,
    schoolName,
    schoolLevel,
    mainSubject,
    email,
    phone,
    password,
    packageId: pkg.id,
    packageName: pkg.name,
    packagePrice: pkg.price,
    durationLabel: pkg.duration || getPackageDurationSpec({ packageId: pkg.id, packageName: pkg.name }).label,
    paymentMethod,
    notes,
    status: 'Menunggu Aktivasi',
    activatedAt: '',
    expiresAt: '',
    includeDemoData,
    createdAt: getTodayISO(),
    updatedAt: nowIso
  };

  const newOrder = {
    orderCode,
    teacherName,
    schoolName,
    schoolLevel,
    email,
    phone,
    packageName: pkg.name,
    packagePrice: pkg.price,
    paymentMethod,
    notes,
    status: 'Menunggu Aktivasi',
    createdAt: getTodayISO()
  };

  portalDb.accounts.unshift(newAccount);
  portalDb.orders = portalDb.orders || [];
  portalDb.orders.unshift(newOrder);
  savePortalDb(true);
  lastCreatedOrder = newOrder;

  if (isPortalCloudConfigured()) {
    try {
      await window.SiAdminCloud.upsertAccount(newAccount);
    } catch (err) {
      console.warn('Gagal kirim pesanan ke Cloud:', err);
      showToast('Pesanan tersimpan lokal, namun gagal kirim ke server Cloud. Coba periksa koneksi internet.', 'error');
    }
  }

  showToast(`Pesanan terkirim (${orderCode}) dan otomatis masuk ke Panel Admin!`, 'success');
  renderPortal();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function confirmOrderViaWa(orderCode) {
  loadPortalDb();
  loadPortalConfig();
  const order = (portalDb.orders || []).find(o => o.orderCode === orderCode)
    || (portalDb.accounts || []).find(a => a.orderCode === orderCode);
  if (!order) return;
  const msg = `Halo Admin Aplikasi Administrasi Guru,\n\nSaya ingin mengonfirmasi pemesanan Aplikasi Administrasi Guru:\n• Kode Pesanan: *${order.orderCode}*\n• Nama Guru: *${order.teacherName}*\n• Sekolah: *${order.schoolName}* (${order.schoolLevel || '-'})\n• Paket: *${order.packageName}* (${order.packagePrice || '-'})\n• Metode Pembayaran: *${order.paymentMethod || 'Transfer Bank / QRIS'}*\n• Email: ${order.email}\n• No. WA: ${order.phone}\n${order.notes ? `• Catatan: ${order.notes}\n` : ''}\nSaya akan melampirkan bukti pembayaran. Mohon konfirmasinya. Terima kasih.`;
  window.open(buildWaLink(getPortalAdminWa(), msg), '_blank', 'noopener,noreferrer');
  showToast('Membuka WhatsApp Admin untuk konfirmasi pesanan...', 'success');
}

function copyBankNumber(number, bankName) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(number).then(() => {
      showToast(`Nomor rekening ${bankName} (${number}) disalin!`, 'success');
    }).catch(() => {
      fallbackCopyText(number, bankName);
    });
  } else {
    fallbackCopyText(number, bankName);
  }
}

function fallbackCopyText(text, label) {
  const tmp = document.createElement('textarea');
  tmp.value = text;
  document.body.appendChild(tmp);
  tmp.select();
  document.execCommand('copy');
  tmp.remove();
  showToast(`Nomor rekening ${label} (${text}) disalin!`, 'success');
}

async function loginByOrderCode(orderCode) {
  if (isPortalCloudConfigured()) {
    await syncPortalFromCloud(true);
  }
  loadPortalDb();
  enforceAllAccountExpirations(true);
  const acc = portalDb.accounts.find(a => a.orderCode === orderCode);
  if (!acc) {
    showToast('Akun tidak ditemukan.', 'error');
    return;
  }
  const sub = getAccountSubscriptionStatus(acc);
  if (sub.isExpired) {
    showToast(`Masa aktif paket "${sub.packageName}" berakhir pada ${formatShortDateID(sub.expiresDateISO)}. Akun otomatis nonaktif.`, 'error');
    return;
  }
  if (!sub.isActive) {
    showToast('Akun ini belum aktif. Mohon tunggu aktivasi oleh Admin.', 'error');
    return;
  }
  showToast(`Selamat datang, ${acc.teacherName}!`, 'success');
  enterAppWithAccount(acc);
}

/* ============================================================================
   HALAMAN 3: MENU MASUK (UNTUK GURU YANG SUDAH MEMESAN)
   ============================================================================ */
function renderPortalLoginSection() {
  return `
    <section class="portal-section portal-section-edu edu-theme-mint">
      ${renderEduSectionBackdrop('mint')}
      <div class="portal-container">
        <div class="portal-login-wrap">
          <div class="card" style="overflow:hidden;">
            <div class="portal-login-hero">
              <span class="badge" style="background:rgba(255,255,255,0.18);color:#fff;margin-bottom:8px;">Akses Guru Terdaftar</span>
              <h2 style="margin:0 0 4px;font-size:21px;">Masuk ke Aplikasi Administrasi Guru</h2>
              <p style="margin:0;font-size:13px;color:#ccfbf1;">Khusus bagi Bapak/Ibu guru yang sudah memesan Aplikasi Administrasi Guru.</p>
            </div>

            <div class="card-body">
              <form id="portal-login-form" class="stack" style="gap:14px;" onsubmit="submitPortalLogin(event)">
                <div class="form-group">
                  <label class="form-label" for="login-identifier">Email, Nomor WA, atau Kode Akses *</label>
                  <input id="login-identifier" class="input" required placeholder="Contoh: guru@siadmin.id atau GURU-2026" />
                </div>

                <div class="form-group">
                  <label class="form-label" for="login-password">Kata Sandi *</label>
                  <input id="login-password" type="password" class="input" required placeholder="Masukkan kata sandi Anda" />
                </div>

                <div id="login-error-box" class="alert alert-warning" style="display:none;background:var(--danger-soft);color:#991b1b;border-color:#fecaca;"></div>

                <button type="submit" class="btn btn-primary portal-btn-lg btn-block">
                  ${icon('checkSquare')} Masuk ke Dashboard Guru
                </button>
              </form>

              <hr style="border:none;border-top:1px solid var(--border);margin:18px 0;" />

              <!-- Info Akun Demo Guru Individu -->
              <div class="alert alert-info" style="flex-direction:column;gap:8px;margin-bottom:12px;">
                <div style="font-weight:700;">Coba Demo Paket Guru Individu (Lisensi Personal):</div>
                <div style="font-size:12.5px;">
                  Email / Kode Akses: <code class="code-pill">guru@siadmin.id</code> atau <code class="code-pill">GURU-2026</code> • Sandi: <code class="code-pill">123456</code>
                </div>
                <div class="row" style="gap:8px;">
                  <button type="button" class="btn btn-outline btn-xs" onclick="fillDemoLoginForm()">Isi Otomatis</button>
                  <button type="button" class="btn btn-primary btn-xs" onclick="quickDemoLogin()">Masuk Demo Guru →</button>
                </div>
              </div>

              <!-- Info Akun Demo Paket Sekolah (Portal Kepsek & Portal Admin Sekolah) -->
              <div class="alert alert-info" style="flex-direction:column;gap:8px;background:var(--primary-tint);border-color:rgba(15,118,110,0.28);">
                <div style="font-weight:700;color:var(--primary);">Coba Demo Paket Sekolah (Portal Kepala Sekolah &amp; Portal Admin Sekolah):</div>
                <div style="font-size:12px;color:var(--text-muted);">
                  Kepsek: <code class="code-pill">kepsek@sekolah.id</code> • Admin: <code class="code-pill">admin@sekolah.id</code> (Sandi: <code class="code-pill">123456</code>).
                  <br/>Khusus <strong>Portal Guru Sekolah</strong> memiliki link tersendiri di dalam Portal Admin Sekolah (login menggunakan <strong>Nama Guru &amp; Kata Sandi</strong> dari Admin).
                </div>
                <div class="row" style="gap:7px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-primary btn-xs" onclick="quickSchoolDemoLogin('kepsek')">Portal Kepala Sekolah →</button>
                  <button type="button" class="btn btn-outline btn-xs" onclick="quickSchoolDemoLogin('admin_sekolah')">Portal Admin Sekolah →</button>
                </div>
              </div>

              <div style="text-align:center;margin-top:16px;font-size:13px;color:var(--text-muted);">
                Belum memesan Aplikasi Administrasi Guru?
                <a href="#" style="color:var(--primary);font-weight:700;" onclick="event.preventDefault(); showPortalView('pesan');">Pesan Aplikasi Sekarang</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

/* ============================================================================
   HALAMAN KHUSUS: LOGIN PORTAL GURU SEKOLAH (DARI LINK ADMIN SEKOLAH)
   Guru wajib memasukkan Nama Guru & Kata Sandi yang persis dibuat Admin Sekolah
   ============================================================================ */
function resolveSchoolInfoByCode(schoolCode) {
  const code = String(schoolCode || '').trim();
  if (!portalDb || code !== 'SEKOLAH-DEMO-2026') {
    loadPortalDb();
  }
  ensureDemoSchoolAccountsInDb();
  const hub = typeof loadSchoolHub === 'function' ? loadSchoolHub(code) : null;
  const matchingAccounts = typeof getSchoolManagedAccounts === 'function'
    ? getSchoolManagedAccounts(code)
    : (portalDb.accounts || []).filter(a => a && a.id !== 'acc_demo' && getSchoolCodeForAccount(a) === code);
  const teacherAccounts = matchingAccounts.filter(a => (a.portalRole || getAccountPortalRole(a)) === 'guru');
  const parentAcc = getSchoolParentLicenseAccount(code);
  const schoolName = (hub?.schoolProfile?.schoolName && hub.schoolProfile.schoolName !== 'Sekolah / Madrasah Anda' ? hub.schoolProfile.schoolName : '')
    || parentAcc?.schoolName
    || matchingAccounts[0]?.schoolName
    || 'Sekolah Terdaftar';
  const schoolLevel = hub?.schoolProfile?.schoolLevel || parentAcc?.schoolLevel || matchingAccounts[0]?.schoolLevel || '';
  return {
    schoolCode: code,
    schoolName,
    schoolLevel,
    exists: matchingAccounts.length > 0 || Boolean(parentAcc) || code === 'SEKOLAH-DEMO-2026',
    isDemoSchool: code === 'SEKOLAH-DEMO-2026',
    matchingAccounts,
    teacherAccounts
  };
}

function fillSchoolDemoTeacherLogin(teacherName, password = '123456') {
  const nameEl = document.getElementById('school-teacher-login-name');
  const pwEl = document.getElementById('school-teacher-login-password');
  if (nameEl) nameEl.value = teacherName;
  if (pwEl) pwEl.value = password;
  showToast(`Data login "${teacherName}" terisi. Klik Masuk ke Portal Guru Sekolah!`, 'info');
}

function renderSchoolTeacherPortalLoginSection(schoolCode) {
  const info = resolveSchoolInfoByCode(schoolCode);
  const demoTeachers = info.isDemoSchool
    ? info.teacherAccounts.filter(t => t.status === 'Aktif').slice(0, 3)
    : [];

  return `
    <section class="portal-section portal-section-edu edu-theme-mint">
      ${renderEduSectionBackdrop('mint')}
      <div class="portal-container">
        <div class="portal-login-wrap">
          <div class="card" style="overflow:hidden;">
            <div class="portal-login-hero">
              <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
                <img src="assets/logo-tut-wuri.png" alt="Logo Tut Wuri Handayani" style="width:42px;height:42px;object-fit:contain;background:rgba(255,255,255,0.92);padding:4px;border-radius:10px;" />
                <div>
                  <span class="badge" style="background:rgba(255,255,255,0.2);color:#fff;margin-bottom:4px;">Link Khusus Portal Guru Sekolah</span>
                  <h2 style="margin:0;font-size:19px;">${escapeHtml(info.schoolName)}</h2>
                </div>
              </div>
              <p style="margin:0;font-size:12.5px;color:#ccfbf1;">
                Kode Instansi: <strong>${escapeHtml(info.schoolCode)}</strong> • Masuk menggunakan <strong>Nama Guru</strong> dan <strong>Kata Sandi</strong> yang telah dibuatkan oleh Admin Sekolah.
              </p>
            </div>

            <div class="card-body">
              ${!info.exists ? `
                <div class="alert alert-warning" style="background:var(--danger-soft);color:#991b1b;border-color:#fecaca;margin-bottom:14px;">
                  Link Portal Guru dengan kode sekolah <strong>${escapeHtml(info.schoolCode)}</strong> belum ditemukan di perangkat ini. Pastikan Anda membuka link resmi dari Admin Sekolah Anda.
                </div>
              ` : ''}

              <form id="school-teacher-login-form" class="stack" style="gap:14px;" autocomplete="off" onsubmit="submitSchoolTeacherPortalLogin(event, '${escapeHtml(info.schoolCode)}')">
                <div class="form-group">
                  <label class="form-label" for="school-teacher-login-name">Nama Guru (Sesuai Data Admin Sekolah) *</label>
                  <input id="school-teacher-login-name" name="teacher_display_name" type="text" class="input" required autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" data-lpignore="true" data-1p-ignore="true" placeholder="Contoh: Ibu Siti Rahmawati, S.Pd." />
                </div>

                <div class="form-group">
                  <label class="form-label" for="school-teacher-login-password">Kata Sandi *</label>
                  <div class="password-input-wrap">
                    <input id="school-teacher-login-password" name="school_access_pin" type="password" class="input" required autocomplete="new-password" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" placeholder="Masukkan kata sandi dari Admin Sekolah" />
                    <button type="button" class="password-toggle-btn" onclick="toggleSchoolTeacherPasswordVisibility(this)" aria-label="Tampilkan atau sembunyikan kata sandi">Lihat</button>
                  </div>
                </div>

                <div id="school-teacher-login-error" class="alert alert-warning" style="display:none;background:var(--danger-soft);color:#991b1b;border-color:#fecaca;"></div>

                <button type="submit" class="btn btn-primary portal-btn-lg btn-block">
                  ${icon('checkSquare')} Masuk ke Portal Guru Sekolah
                </button>
              </form>

              <div class="alert alert-info" style="margin-top:16px;font-size:12.5px;">
                <div>
                  <strong>Keamanan Akun Sekolah:</strong> Jika <strong>Nama Guru</strong> atau <strong>Kata Sandi</strong> tidak sama dengan data yang didaftarkan di Portal Admin Sekolah, sistem akan menolak akses masuk. Hubungi Admin Sekolah jika lupa sandi atau nama belum terdaftar.
                </div>
              </div>

              ${info.isDemoSchool && demoTeachers.length > 0 ? `
                <div class="alert alert-info" style="flex-direction:column;gap:8px;margin-top:12px;background:var(--primary-tint);border-color:rgba(15,118,110,0.25);">
                  <div style="font-weight:700;color:var(--primary);font-size:12.5px;">Akun Guru Terdaftar di Mode Demo (${escapeHtml(info.schoolName)}):</div>
                  <div style="display:flex;flex-direction:column;gap:6px;width:100%;">
                    ${demoTeachers.map(t => `
                      <div class="row-between" style="gap:8px;flex-wrap:wrap;font-size:12px;background:var(--surface);padding:7px 10px;border-radius:8px;border:1px solid var(--border);">
                        <div>
                          <strong>${escapeHtml(t.teacherName)}</strong>
                          <span class="text-muted"> • Sandi: </span><code class="code-pill">${escapeHtml(t.password)}</code>
                        </div>
                        <button type="button" class="btn btn-outline btn-xs" onclick="fillSchoolDemoTeacherLogin('${escapeHtml(t.teacherName)}', '${escapeHtml(t.password)}')">Isi Otomatis</button>
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

function toggleSchoolTeacherPasswordVisibility(btn) {
  const pwEl = document.getElementById('school-teacher-login-password');
  if (!pwEl) return;
  const show = pwEl.type === 'password';
  pwEl.type = show ? 'text' : 'password';
  if (btn) btn.textContent = show ? 'Sembunyikan' : 'Lihat';
  pwEl.focus();
}

function normalizeSchoolTeacherLoginName(name) {
  return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

async function submitSchoolTeacherPortalLogin(e, schoolCode) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const code = String(schoolCode || activeSchoolLoginCode || '').trim();
  if (code !== 'SEKOLAH-DEMO-2026' && isPortalCloudConfigured()) {
    await Promise.all([
      syncPortalFromCloud(true),
      typeof syncSchoolRosterFromCloud === 'function' ? syncSchoolRosterFromCloud(code) : Promise.resolve()
    ]);
  }
  if (!portalDb || code !== 'SEKOLAH-DEMO-2026') {
    loadPortalDb();
  }
  ensureDemoSchoolAccountsInDb();
  enforceAllAccountExpirations(true);

  const rawName = (document.getElementById('school-teacher-login-name')?.value || '').trim();
  const password = String(document.getElementById('school-teacher-login-password')?.value || '');
  const errBox = document.getElementById('school-teacher-login-error');

  const showLoginErr = (htmlMsg, toastMsg) => {
    if (errBox) {
      errBox.style.display = 'flex';
      errBox.style.flexDirection = 'column';
      errBox.style.gap = '6px';
      errBox.style.background = 'var(--danger-soft)';
      errBox.style.color = '#991b1b';
      errBox.style.borderColor = '#fecaca';
      errBox.innerHTML = htmlMsg;
    }
    if (toastMsg) showToast(toastMsg, 'error');
  };

  if (!rawName || !password) {
    showLoginErr('<strong>Data belum lengkap:</strong> Masukkan Nama Guru dan Kata Sandi yang telah dibuatkan oleh Admin Sekolah.', 'Nama Guru dan Kata Sandi wajib diisi.');
    return false;
  }

  const normName = normalizeSchoolTeacherLoginName(rawName);
  const schoolAccounts = typeof getSchoolManagedAccounts === 'function'
    ? getSchoolManagedAccounts(code)
    : (portalDb.accounts || []).filter(acc => acc && acc.id !== 'acc_demo' && getSchoolCodeForAccount(acc) === code);
  const schoolTeachers = schoolAccounts.filter(acc => (acc.portalRole || getAccountPortalRole(acc)) === 'guru');

  const matched = schoolTeachers.find(acc =>
    normalizeSchoolTeacherLoginName(acc.teacherName) === normName &&
    String(acc.password || '') === password
  );

  if (!matched) {
    showLoginErr(
      `<strong>Login Ditolak:</strong> Nama Guru atau Kata Sandi tidak sama dengan data yang dibuat di Portal Admin Sekolah (<strong>${escapeHtml(code)}</strong>). Periksa kembali penulisan Nama Guru dan Kata Sandi Anda.`,
      'Login ditolak! Nama Guru atau Kata Sandi tidak cocok dengan data Admin Sekolah.'
    );
    return false;
  }

  // Cek status aktif akun guru + masa aktif 1 pembayaran Paket Sekolah induknya
  const isDemoSchool = code === 'SEKOLAH-DEMO-2026' || Boolean(matched.isDemo);
  const parentAdmin = getSchoolParentLicenseAccount(code);
  const parentSub = parentAdmin ? getAccountSubscriptionStatus(parentAdmin) : getAccountSubscriptionStatus(matched);

  if (!isDemoSchool && parentSub.isExpired) {
    const expDate = parentSub.expiresDateISO || '';
    showLoginErr(
      `<strong>Masa Aktif Paket Sekolah Habis:</strong> Langganan sekolah berakhir${expDate ? ` pada <strong>${formatDateID(expDate)}</strong>` : ''}. Silakan hubungi Admin Sekolah untuk perpanjangan paket.`,
      'Masa aktif Paket Sekolah telah habis.'
    );
    return false;
  }

  if (matched.status !== 'Aktif' || (!isDemoSchool && parentAdmin && !parentSub.isActive)) {
    showLoginErr(
      `<strong>Akun Guru Nonaktif:</strong> Akun atas nama <strong>${escapeHtml(matched.teacherName)}</strong> saat ini berstatus <strong>${escapeHtml(matched.status || 'Nonaktif')}</strong>. Hubungi Admin Sekolah untuk mengaktifkan kembali.`,
      'Akun guru Anda sedang dinonaktifkan oleh Admin Sekolah.'
    );
    return false;
  }

  if (errBox) errBox.style.display = 'none';
  const sessionTeacher = {
    ...matched,
    schoolCode: code,
    isSchoolLicense: true,
    isSchoolSubAccount: true,
    billingIncludedInSchool: true,
    portalRole: 'guru',
    activatedAt: parentAdmin?.activatedAt || matched.activatedAt || '',
    expiresAt: parentAdmin?.expiresAt || matched.expiresAt || '',
    packageName: parentAdmin?.packageName || matched.packageName || 'Paket Sekolah'
  };
  delete sessionTeacher.activeViewRole;
  showToast(`Selamat datang di Portal Guru, ${sessionTeacher.teacherName}!`, 'success');
  enterAppWithAccount(sessionTeacher);
  return true;
}

function fillDemoLoginForm() {
  const idEl = document.getElementById('login-identifier');
  const pwEl = document.getElementById('login-password');
  if (idEl) idEl.value = 'guru@siadmin.id';
  if (pwEl) pwEl.value = '123456';
  showToast('Akun demo terisi. Klik "Masuk ke Dashboard Guru"!', 'info');
}

function quickDemoLogin() {
  if (!portalDb) loadPortalDb();
  const demoAcc = portalDb.accounts.find(a => a.id === 'acc_demo') || portalDb.accounts[0];
  if (demoAcc) {
    enterAppWithAccount(demoAcc);
    showToast('Mode Demo aktif! Anda bisa mencoba semua fitur, namun data yang diinput tidak tersimpan.', 'info');
  }
}

function quickSchoolDemoLogin(role = 'kepsek') {
  if (!portalDb) loadPortalDb();
  ensureDemoSchoolAccountsInDb();
  if (role === 'guru') {
    openDedicatedSchoolTeacherLogin('SEKOLAH-DEMO-2026');
    return;
  }
  const idMap = {
    kepsek: 'acc_school_demo_kepsek',
    admin_sekolah: 'acc_school_demo_admin'
  };
  const acc = portalDb.accounts.find(a => a.id === (idMap[role] || idMap.kepsek));
  if (acc) {
    enterAppWithAccount(acc);
    const lbl = role === 'admin_sekolah' ? 'Portal Admin Sekolah' : 'Portal Kepala Sekolah';
    showToast(`Mode Demo Paket Sekolah (${lbl}) aktif! Data yang diinput tidak disimpan permanen.`, 'info');
  }
}

async function submitPortalLogin(e) {
  e.preventDefault();
  if (isPortalCloudConfigured()) {
    await syncPortalFromCloud(true);
  }
  loadPortalDb();
  enforceAllAccountExpirations(true);
  const rawId = document.getElementById('login-identifier').value.trim();
  const password = document.getElementById('login-password').value;
  const errBox = document.getElementById('login-error-box');

  const normInput = rawId.toLowerCase();
  const normPhoneInput = normalizeWaNumber(rawId);

  const matched = portalDb.accounts.find(acc => {
    const emailMatch = acc.email && acc.email.toLowerCase() === normInput;
    const codeMatch = acc.orderCode && acc.orderCode.toLowerCase() === normInput;
    const phoneMatch = normPhoneInput && normalizeWaNumber(acc.phone) === normPhoneInput;
    return (emailMatch || codeMatch || phoneMatch) && acc.password === password;
  });

  if (!matched) {
    if (errBox) {
      errBox.style.display = 'flex';
      errBox.style.background = 'var(--danger-soft)';
      errBox.style.color = '#991b1b';
      errBox.style.borderColor = '#fecaca';
      errBox.innerHTML = 'Email / Kode Akses atau Kata Sandi tidak cocok. Pastikan Anda sudah memesan aplikasi atau gunakan Akun Demo.';
    }
    showToast('Login gagal. Periksa kembali akun atau kode akses Anda.', 'error');
    return;
  }

  // Khusus Guru Paket Sekolah wajib login lewat Link Khusus Portal Guru dari Admin Sekolah (Nama Guru + Password)
  if (typeof isSchoolLicenseAccount === 'function' && isSchoolLicenseAccount(matched) && (matched.portalRole || getAccountPortalRole(matched)) === 'guru') {
    if (errBox) {
      errBox.style.display = 'flex';
      errBox.style.flexDirection = 'column';
      errBox.style.gap = '6px';
      errBox.style.background = 'var(--warning-soft)';
      errBox.style.color = '#92400e';
      errBox.style.borderColor = '#fde68a';
      errBox.innerHTML = '<strong>Khusus Guru Paket Sekolah:</strong> Silakan masuk melalui <strong>Link Portal Guru</strong> yang diberikan oleh Admin Sekolah Anda menggunakan <strong>Nama Guru</strong> &amp; <strong>Kata Sandi</strong> yang telah didaftarkan Admin.';
    }
    showToast('Guru Paket Sekolah wajib login melalui Link Portal Guru dari Admin Sekolah.', 'info');
    return;
  }

  const sub = getAccountSubscriptionStatus(matched);
  if (sub.isExpired) {
    if (errBox) {
      errBox.style.display = 'flex';
      errBox.style.flexDirection = 'column';
      errBox.style.gap = '8px';
      errBox.style.background = 'var(--danger-soft)';
      errBox.style.color = '#991b1b';
      errBox.style.borderColor = '#fecaca';
      errBox.innerHTML = `
        <div><strong>Akun Otomatis Nonaktif (Masa Aktif Habis):</strong> Masa aktif paket <strong>${escapeHtml(sub.packageName)}</strong> (${escapeHtml(sub.durationSpec.label)}) untuk akun <code class="code-pill">${escapeHtml(matched.orderCode)}</code> telah berakhir pada <strong>${formatDateID(sub.expiresDateISO)}</strong>.</div>
        <div><button type="button" class="btn btn-wa btn-xs" onclick="renewAccountViaWa('${escapeHtml(matched.orderCode)}')">${icon('wa')} Perpanjang Paket via WA Admin</button></div>
      `;
    }
    showToast('Masa aktif paket Anda telah habis. Akun otomatis dinonaktifkan.', 'error');
    return;
  }

  if (sub.isPending) {
    if (errBox) {
      errBox.style.display = 'flex';
      errBox.style.flexDirection = 'column';
      errBox.style.gap = '8px';
      errBox.style.background = 'var(--warning-soft)';
      errBox.style.color = '#92400e';
      errBox.style.borderColor = '#fde68a';
      errBox.innerHTML = `
        <div><strong>Akun Menunggu Aktivasi Admin:</strong> Pesanan Anda (Kode <code class="code-pill">${escapeHtml(matched.orderCode)}</code>) belum diaktifkan oleh Admin. Silakan selesaikan pembayaran dan konfirmasi via WhatsApp Admin.</div>
        <div><button type="button" class="btn btn-wa btn-xs" onclick="confirmOrderViaWa('${escapeHtml(matched.orderCode)}')">${icon('wa')} Konfirmasi via WA Admin</button></div>
      `;
    }
    showToast('Akun Anda masih menunggu aktivasi oleh Admin.', 'error');
    return;
  }

  if (!sub.isActive) {
    if (errBox) {
      errBox.style.display = 'flex';
      errBox.style.flexDirection = 'column';
      errBox.style.gap = '8px';
      errBox.style.background = 'var(--danger-soft)';
      errBox.style.color = '#991b1b';
      errBox.style.borderColor = '#fecaca';
      errBox.innerHTML = `
        <div><strong>Akun Nonaktif:</strong> Akun Anda (<code class="code-pill">${escapeHtml(matched.orderCode)}</code>) saat ini berstatus <strong>${escapeHtml(matched.status)}</strong>. Silakan hubungi Admin untuk mengaktifkan kembali.</div>
        <div><button type="button" class="btn btn-wa btn-xs" onclick="renewAccountViaWa('${escapeHtml(matched.orderCode)}')">${icon('wa')} Hubungi Admin via WA</button></div>
      `;
    }
    showToast('Akun Anda sedang dinonaktifkan.', 'error');
    return;
  }

  if (errBox) errBox.style.display = 'none';
  showToast(`Selamat datang kembali, ${matched.teacherName}!`, 'success');
  enterAppWithAccount(matched);
}

/* ============================================================================
   SINKRONISASI 2 ARAH DENGAN PANEL ADMIN (LOKAL + CLOUD SUPABASE ANTAR PERANGKAT)
   ============================================================================ */
function isPortalCloudConfigured() {
  return Boolean(window.SiAdminCloud && window.SiAdminCloud.isConfigured());
}

/* Saat guru mengubah Profil Guru & Sekolah di aplikasi, otomatis sinkron ke Admin yang tepat */
function syncTeacherProfileToAdmin(profile) {
  if (!activeAccount || !profile || isDemoMode(activeAccount)) return;

  // Khusus guru Paket Sekolah (dari link Admin Sekolah): sinkron HANYA ke roster internal sekolah, BUKAN ke Panel Admin Owner!
  if (activeAccount.isSchoolSubAccount || activeAccount.billingIncludedInSchool ||
    (typeof isSchoolSubAccountRecord === 'function' && isSchoolSubAccountRecord(activeAccount))) {
    const sc = typeof getSchoolCodeForAccount === 'function' ? getSchoolCodeForAccount(activeAccount) : activeAccount.schoolCode;
    if (!sc || typeof loadSchoolHub !== 'function') return;
    const hub = loadSchoolHub(sc);
    const subAcc = (hub.managedAccounts || []).find(a => a.id === activeAccount.id);
    if (!subAcc) return;
    const nowIso = new Date().toISOString();
    subAcc.teacherName = profile.teacherName || subAcc.teacherName;
    subAcc.mainSubject = profile.mainSubject || subAcc.mainSubject;
    subAcc.updatedAt = nowIso;
    activeAccount = { ...activeAccount, teacherName: subAcc.teacherName, mainSubject: subAcc.mainSubject, updatedAt: nowIso };
    setActiveSessionAccount(activeAccount);
    saveSchoolHub(hub, sc);
    if (typeof pushSchoolRosterToCloud === 'function') {
      pushSchoolRosterToCloud(sc, hub).catch(() => {});
    }
    return;
  }

  loadPortalDb();
  const acc = (portalDb.accounts || []).find(a => a.id === activeAccount.id);
  if (!acc) return;

  const nowIso = new Date().toISOString();
  acc.teacherName = profile.teacherName || acc.teacherName;
  acc.schoolName = profile.schoolName || acc.schoolName;
  acc.mainSubject = profile.mainSubject || acc.mainSubject;
  acc.updatedAt = nowIso;
  activeAccount = { ...acc };
  if (appState) {
    appState._lastAccountSyncAt = nowIso;
    saveState(false);
  }

  const ord = (portalDb.orders || []).find(o => o.orderCode === acc.orderCode);
  if (ord) {
    ord.teacherName = acc.teacherName;
    ord.schoolName = acc.schoolName;
  }

  savePortalDb(true);
  if (isPortalCloudConfigured()) {
    window.SiAdminCloud.upsertAccount(acc).catch(err => {
      console.warn('Gagal sinkron profil guru ke Cloud:', err);
    });
  }
}

/* Terapkan perbaikan dari Panel Admin (profil guru / status nonaktif / masa aktif habis) ke sesi guru yang sedang aktif */
function applyAdminAccountUpdatesToActiveSession() {
  if (!activeAccount || !portalDb || !Array.isArray(portalDb.accounts)) return;
  enforceAllAccountExpirations(true);

  // Khusus guru Paket Sekolah: cek status dari roster internal sekolah + masa aktif paket sekolah induknya
  if (activeAccount.isSchoolSubAccount || activeAccount.billingIncludedInSchool) {
    const sc = typeof getSchoolCodeForAccount === 'function' ? getSchoolCodeForAccount(activeAccount) : activeAccount.schoolCode;
    const parentLicense = getSchoolParentLicenseAccount(sc);
    const parentSub = parentLicense ? getAccountSubscriptionStatus(parentLicense) : null;
    const hub = typeof loadSchoolHub === 'function' ? loadSchoolHub(sc) : null;
    const latestSub = (hub?.managedAccounts || []).find(a => a.id === activeAccount.id) || activeAccount;
    const appShell = document.getElementById('app-shell');
    const isInDashboard = appShell && !appShell.classList.contains('hidden');

    if (latestSub.status !== 'Aktif' || (parentSub && !parentSub.isDemo && !parentSub.isActive)) {
      setActiveSessionAccount(null);
      activeAccount = null;
      if (isInDashboard) {
        if (parentSub?.isExpired) {
          showToast(`Masa aktif Paket Sekolah telah habis (${formatShortDateID(parentSub.expiresDateISO)}). Hubungi Admin Sekolah.`, 'error');
        } else {
          showToast('Akun guru Anda sedang dinonaktifkan oleh Admin Sekolah.', 'error');
        }
        openDedicatedSchoolTeacherLogin(sc);
      }
    }
    return;
  }

  const latestAcc = portalDb.accounts.find(a => a.id === activeAccount.id);
  if (!latestAcc) return;

  const appShell = document.getElementById('app-shell');
  const isInDashboard = appShell && !appShell.classList.contains('hidden');
  const sub = getAccountSubscriptionStatus(latestAcc);

  // Jika masa aktif paket sudah habis atau Admin menonaktifkan akun ini (selain akun demo)
  if (!sub.isDemo && !sub.isActive) {
    setActiveSessionAccount(null);
    activeAccount = null;
    if (isInDashboard) {
      if (sub.isExpired) {
        showToast(`Masa aktif paket "${sub.packageName}" Anda telah habis (${formatShortDateID(sub.expiresDateISO)}). Akun otomatis dinonaktifkan.`, 'error');
      } else {
        showToast('Akun Anda sedang dinonaktifkan oleh Admin. Silakan hubungi Admin.', 'error');
      }
      showPortalView('masuk');
    }
    return;
  }

  // Jika Admin memperbaiki nama guru / sekolah / mata pelajaran di Panel Admin
  const profileChanged = appState && appState.profile && (
    (latestAcc.teacherName && latestAcc.teacherName !== appState.profile.teacherName) ||
    (latestAcc.schoolName && latestAcc.schoolName !== appState.profile.schoolName) ||
    (latestAcc.mainSubject && latestAcc.mainSubject !== appState.profile.mainSubject)
  );

  activeAccount = { ...latestAcc };
  if (profileChanged && latestAcc.updatedAt && latestAcc.updatedAt !== appState._lastAccountSyncAt) {
    if (latestAcc.teacherName) appState.profile.teacherName = latestAcc.teacherName;
    if (latestAcc.schoolName) appState.profile.schoolName = latestAcc.schoolName;
    if (latestAcc.mainSubject) appState.profile.mainSubject = latestAcc.mainSubject;
    appState._lastAccountSyncAt = latestAcc.updatedAt;
    saveState(false);
    if (isInDashboard) {
      if (typeof updateSidebarSummary === 'function') updateSidebarSummary();
      if (typeof currentView !== 'undefined' && (currentView === 'dashboard' || currentView === 'profile')) {
        if (typeof renderCurrentView === 'function') renderCurrentView();
      }
      showToast('Data profil guru Anda diperbarui langsung oleh Admin.', 'info');
    }
  }
}

function renderPortalPreservingForm() {
  // Jangan ganggu / render ulang DOM saat pengguna sedang mengisi form login guru sekolah atau login umum
  const activeTag = (document.activeElement?.tagName || '').toUpperCase();
  const isTypingInForm = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
  if (portalActiveSection === 'guru-sekolah') {
    const nameEl = document.getElementById('school-teacher-login-name');
    const pwEl = document.getElementById('school-teacher-login-password');
    if (isTypingInForm || (nameEl && nameEl.value) || (pwEl && pwEl.value)) {
      return;
    }
  }
  if (portalActiveSection === 'masuk' && isTypingInForm) {
    return;
  }

  const formIds = [
    'ord-teacher', 'ord-school', 'ord-level', 'ord-subject', 'ord-email',
    'ord-phone', 'ord-password', 'ord-payment', 'ord-demo', 'ord-notes',
    'login-identifier', 'login-password',
    'school-teacher-login-name', 'school-teacher-login-password'
  ];
  const snapshot = {};
  const activeElId = document.activeElement?.id || null;
  formIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) snapshot[id] = el.value;
  });

  renderPortal();

  formIds.forEach(id => {
    if (snapshot[id] !== undefined) {
      const el = document.getElementById(id);
      if (!el) return;
      if (el.tagName === 'SELECT') {
        const hasOpt = Array.from(el.options).some(o => o.value === snapshot[id]);
        if (hasOpt) el.value = snapshot[id];
      } else {
        el.value = snapshot[id];
      }
    }
  });
  if (activeElId) {
    const el = document.getElementById(activeElId);
    if (el && typeof el.focus === 'function') el.focus();
  }
}

function checkPortalSyncUpdates() {
  const rawAcc = localStorage.getItem(PORTAL_STORAGE_KEY) || '';
  const rawCfg = localStorage.getItem(PORTAL_CONFIG_KEY) || '';
  const accChanged = rawAcc && rawAcc !== lastKnownPortalAccRaw;
  const cfgChanged = rawCfg && rawCfg !== lastKnownPortalCfgRaw;

  if (!accChanged && !cfgChanged) return;

  const prevLastAcc = lastCreatedOrder && portalDb
    ? (portalDb.accounts || []).find(a => a.orderCode === lastCreatedOrder.orderCode)
    : null;
  const wasPending = prevLastAcc && prevLastAcc.status !== 'Aktif';

  if (accChanged) loadPortalDb();
  if (cfgChanged) loadPortalConfig();

  const portalRoot = document.getElementById('portal-shell');
  const isPortalVisible = portalRoot && !portalRoot.classList.contains('hidden');

  if (isPortalVisible) {
    renderPortalPreservingForm();
  }
  if (accChanged) {
    applyAdminAccountUpdatesToActiveSession();
  }

  if (accChanged && lastCreatedOrder) {
    const newLastAcc = (portalDb.accounts || []).find(a => a.orderCode === lastCreatedOrder.orderCode);
    if (wasPending && newLastAcc && newLastAcc.status === 'Aktif') {
      showToast(`Selamat! Akun Anda (${newLastAcc.orderCode}) telah DIAKTIFKAN oleh Admin!`, 'success');
    }
  }
  if (cfgChanged && isPortalVisible) {
    showToast('Informasi paket, biaya & pembayaran diperbarui oleh Admin.', 'info');
  }
}

let portalCloudSyncBusy = false;
async function syncPortalFromCloud(silent = true) {
  if (!isPortalCloudConfigured() || portalCloudSyncBusy) return false;
  portalCloudSyncBusy = true;
  try {
    const [cloudAccounts, cloudConfig] = await Promise.all([
      window.SiAdminCloud.fetchAllAccounts(),
      window.SiAdminCloud.fetchPortalConfig()
    ]);

    const prevLastAcc = lastCreatedOrder && portalDb
      ? (portalDb.accounts || []).find(a => a.orderCode === lastCreatedOrder.orderCode)
      : null;
    const wasPending = prevLastAcc && prevLastAcc.status !== 'Aktif';
    let accChanged = false;
    let cfgChanged = false;

    if (Array.isArray(cloudAccounts) && cloudAccounts.length > 0) {
      const mergedAccounts = [...cloudAccounts];
      getDemoSchoolPortalAccounts().forEach(demoAcc => {
        if (!mergedAccounts.some(a => a.id === demoAcc.id)) {
          mergedAccounts.push(demoAcc);
        }
      });
      const nextDb = {
        accounts: mergedAccounts,
        orders: cloudAccounts.map(a => ({
          orderCode: a.orderCode,
          teacherName: a.teacherName,
          schoolName: a.schoolName,
          schoolLevel: a.schoolLevel,
          email: a.email,
          phone: a.phone,
          packageName: a.packageName,
          packagePrice: a.packagePrice,
          paymentMethod: a.paymentMethod,
          notes: a.notes,
          status: a.status === 'Aktif' ? 'Aktif & Terverifikasi' : a.status,
          createdAt: a.createdAt
        }))
      };
      const nextRaw = JSON.stringify(nextDb);
      if (nextRaw !== lastKnownPortalAccRaw) {
        portalDb = nextDb;
        localStorage.setItem(PORTAL_STORAGE_KEY, nextRaw);
        lastKnownPortalAccRaw = nextRaw;
        accChanged = true;
      }
      enforceAllAccountExpirations(true);
    }

    if (cloudConfig && Array.isArray(cloudConfig.packages) && cloudConfig.packages.length > 0) {
      const def = createDefaultPortalConfig();
      const mergedCfg = sanitizePortalConfig({
        adminWa: cloudConfig.adminWa || def.adminWa,
        consultUrl: cloudConfig.consultUrl || def.consultUrl,
        trialNote: cloudConfig.trialNote || def.trialNote,
        payment: {
          banks: Array.isArray(cloudConfig.payment?.banks) ? cloudConfig.payment.banks : def.payment.banks,
          qris: { ...def.payment.qris, ...(cloudConfig.payment?.qris || {}) },
          bosNote: cloudConfig.payment?.bosNote || def.payment.bosNote
        },
        schoolFacilities: Array.isArray(cloudConfig.schoolFacilities) && cloudConfig.schoolFacilities.length > 0
          ? cloudConfig.schoolFacilities
          : def.schoolFacilities,
        packages: cloudConfig.packages,
        updatedAt: cloudConfig.updatedAt || def.updatedAt
      });
      const nextCfgRaw = JSON.stringify(mergedCfg);
      if (nextCfgRaw !== lastKnownPortalCfgRaw) {
        portalConfig = mergedCfg;
        localStorage.setItem(PORTAL_CONFIG_KEY, nextCfgRaw);
        lastKnownPortalCfgRaw = nextCfgRaw;
        cfgChanged = true;
      }
    }

    const portalRoot = document.getElementById('portal-shell');
    const isPortalVisible = portalRoot && !portalRoot.classList.contains('hidden');

    if ((accChanged || cfgChanged) && isPortalVisible) {
      renderPortalPreservingForm();
    }
    if (accChanged) {
      applyAdminAccountUpdatesToActiveSession();
    }
    if (accChanged && lastCreatedOrder) {
      const newLastAcc = (portalDb.accounts || []).find(a => a.orderCode === lastCreatedOrder.orderCode);
      if (wasPending && newLastAcc && newLastAcc.status === 'Aktif') {
        showToast(`Selamat! Akun Anda (${newLastAcc.orderCode}) telah DIAKTIFKAN oleh Admin!`, 'success');
      }
    }
    if (cfgChanged && isPortalVisible && !silent) {
      showToast('Informasi paket & biaya diperbarui oleh Admin.', 'info');
    }
    return true;
  } catch (err) {
    console.warn('Sinkron Cloud Aplikasi Guru gagal:', err);
    return false;
  } finally {
    portalCloudSyncBusy = false;
  }
}

window.addEventListener('storage', e => {
  if (e.key === PORTAL_STORAGE_KEY || e.key === PORTAL_CONFIG_KEY) {
    checkPortalSyncUpdates();
  }
});

if (portalSyncChannel) {
  portalSyncChannel.onmessage = ev => {
    if (ev.data && ev.data.source === 'panel-admin') {
      checkPortalSyncUpdates();
    }
  };
}

window.addEventListener('focus', () => {
  checkPortalSyncUpdates();
  if (isPortalCloudConfigured()) syncPortalFromCloud(true);
});

// Polling ringan setiap 2 detik lokal, 5 detik Cloud, & cek masa aktif otomatis setiap 15 detik
setInterval(() => {
  if (!document.hidden) {
    checkPortalSyncUpdates();
  }
}, 2000);

setInterval(() => {
  if (!document.hidden && isPortalCloudConfigured()) {
    syncPortalFromCloud(true);
  }
}, 5000);

setInterval(() => {
  if (!document.hidden && activeAccount && typeof isDemoMode === 'function' && !isDemoMode(activeAccount)) {
    applyAdminAccountUpdatesToActiveSession();
  }
}, 15000);
