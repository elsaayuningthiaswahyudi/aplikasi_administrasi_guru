/* ============================================================================
   portal.js — Portal Halaman Depan, Menu Pesan Aplikasi & Menu Masuk Guru
   ============================================================================ */

const PAYMENT_INFO = {
  banks: [
    { id: 'bri', bank: 'Bank BRI', number: '356101021986505', holder: 'ELSA AYUNINGTHIAS WAHYUDI' },
    { id: 'bsi', bank: 'Bank BSI', number: '7380851638', holder: 'ELSA AYUNINGTHIAS WAHYUDI' }
  ],
  qris: {
    merchant: 'edutech',
    imagePath: 'assets/qris-edutech.png',
    downloadName: 'QRIS_edutech_SiAdmin_Guru.png'
  }
};

const PACKAGES_LIST = [
  {
    id: 'individu',
    name: 'Paket Guru Individu',
    price: 'Rp 99.000',
    period: 'sekali bayar / aktif selamanya',
    badge: 'Paling Populer',
    desc: 'Cocok untuk wali kelas & guru mata pelajaran yang ingin administrasi kelas rapi setiap hari.',
    features: [
      'Absensi Harian & Rekap Bulanan otomatis',
      'Terhubung langsung ke WhatsApp Orang Tua',
      'Rekap Nilai Harian, UTS, UAS & Ranking',
      'Laporan Belajar Siswa siap Cetak PDF A4',
      'Export & Import Microsoft Excel (.xlsx) 7 Sheet'
    ]
  },
  {
    id: 'sekolah',
    name: 'Paket Sekolah (Multi-Guru)',
    price: 'Rp 450.000',
    period: 'lisensi 1 sekolah / hingga 30 guru',
    badge: 'Hemat Sekolah',
    desc: 'Ideal untuk SD, SMP, SMA/SMK yang ingin menyeragamkan format administrasi seluruh guru.',
    features: [
      'Semua fitur Paket Guru Individu',
      'Akses hingga 30 akun guru & wali kelas',
      'Template Kop Sekolah & Logo Instansi resmi',
      'Pendampingan migrasi data siswa dari Excel',
      'Pembaruan fitur & bantuan teknis prioritas'
    ]
  },
  {
    id: 'custom',
    name: 'Paket Custom / Yayasan',
    price: 'Hubungi Kami',
    period: 'penyesuaian khusus kurikulum & integrasi',
    badge: 'Khusus Instansi',
    desc: 'Untuk yayasan pendidikan atau sekolah dengan kebutuhan fitur khusus & integrasi server.',
    features: [
      'Kustomisasi format Rapor & Kurikulum Merdeka',
      'Integrasi Cloud / Database Sekolah terpusat',
      'Pelatihan online untuk seluruh dewan guru',
      'Dukungan teknis khusus via WhatsApp'
    ]
  }
];

function createDefaultPortalDb() {
  return {
    accounts: [
      {
        id: 'acc_demo',
        orderCode: 'GURU-2026',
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
      }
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
let portalActiveSection = 'beranda'; // 'beranda' | 'pesan' | 'masuk'
let selectedOrderPackage = 'individu';
let lastCreatedOrder = null;

function loadPortalDb() {
  try {
    const raw = localStorage.getItem(PORTAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.accounts) && parsed.accounts.length > 0) {
        portalDb = parsed;
        return portalDb;
      }
    }
  } catch (e) {
    console.warn('Gagal membaca portalDb:', e);
  }
  portalDb = createDefaultPortalDb();
  savePortalDb();
  return portalDb;
}

function savePortalDb() {
  try {
    localStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(portalDb));
  } catch (e) {
    console.error('Gagal menyimpan portalDb:', e);
  }
}

function getActiveSessionAccount() {
  try {
    const accId = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!accId) return null;
    if (!portalDb) loadPortalDb();
    return portalDb.accounts.find(a => a.id === accId) || null;
  } catch (e) {
    return null;
  }
}

function setActiveSessionAccount(account) {
  if (account && account.id) {
    localStorage.setItem(SESSION_STORAGE_KEY, account.id);
  } else {
    localStorage.removeItem(SESSION_STORAGE_KEY);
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
function showPortalView(section = 'beranda', packageId = null) {
  if (!portalDb) loadPortalDb();
  portalActiveSection = section;
  if (packageId) selectedOrderPackage = packageId;

  const portalRoot = document.getElementById('portal-shell');
  const appShell = document.getElementById('app-shell');
  if (portalRoot) portalRoot.classList.remove('hidden');
  if (appShell) appShell.classList.add('hidden');

  renderPortal();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function enterAppWithAccount(account) {
  setActiveSessionAccount(account);
  loadState(account);

  const portalRoot = document.getElementById('portal-shell');
  const appShell = document.getElementById('app-shell');
  if (portalRoot) portalRoot.classList.add('hidden');
  if (appShell) appShell.classList.remove('hidden');

  hydrateStaticIcons();
  const dateChip = document.getElementById('topbar-date');
  if (dateChip) dateChip.textContent = formatDateID(getTodayISO());
  navigateTo('dashboard');
}

function logoutToPortal() {
  confirmAction(
    'Keluar ke Portal Halaman Depan',
    'Anda akan keluar dari sesi guru saat ini dan kembali ke Portal Halaman Depan. Seluruh data administrasi Anda tetap tersimpan aman.',
    () => {
      setActiveSessionAccount(null);
      activeAccount = null;
      showToast('Anda telah keluar dari aplikasi.', 'info');
      showPortalView('masuk');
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

  root.innerHTML = `
    <div class="portal-page">
      <!-- Portal Top Navigation -->
      <header class="portal-navbar">
        <div class="portal-container portal-nav-inner">
          <a href="#" class="portal-brand" onclick="event.preventDefault(); showPortalView('beranda');">
            <div class="brand-logo" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
                <path d="M6 12v5c3 3 9 3 12 0v-5"/>
              </svg>
            </div>
            <div>
              <div class="portal-brand-title">SiAdmin Guru</div>
              <div class="portal-brand-sub">Portal Administrasi Guru Indonesia</div>
            </div>
          </a>

          <nav class="portal-nav-links" aria-label="Menu Portal">
            <button class="portal-nav-link ${portalActiveSection === 'beranda' ? 'active' : ''}" onclick="showPortalView('beranda')">Beranda</button>
            <button class="portal-nav-link" onclick="scrollToPortalAnchor('portal-fitur')">Fitur Utama</button>
            <button class="portal-nav-link" onclick="scrollToPortalAnchor('portal-paket')">Paket</button>
            <button class="portal-nav-link ${portalActiveSection === 'pesan' ? 'active' : ''}" onclick="showPortalView('pesan')">Pesan Aplikasi</button>
          </nav>

          <div class="portal-nav-actions">
            ${loggedInAcc ? `
              <button class="btn btn-primary btn-sm" onclick="enterAppWithAccount(getActiveSessionAccount())">
                ${icon('dashboard')} Buka Dashboard (${escapeHtml((loggedInAcc.teacherName || 'Guru').split(' ')[0])})
              </button>
            ` : `
              <button class="btn btn-outline btn-sm" onclick="showPortalView('masuk')">
                ${icon('users')} Masuk
              </button>
              <button class="btn btn-primary btn-sm" onclick="showPortalView('pesan')">
                ${icon('checkSquare')} Pesan Aplikasi
              </button>
            `}
          </div>
        </div>
      </header>

      <!-- Active Portal Body -->
      <main class="portal-main">
        ${portalActiveSection === 'beranda' ? renderPortalHomeSection(loggedInAcc) : ''}
        ${portalActiveSection === 'pesan' ? renderPortalOrderSection() : ''}
        ${portalActiveSection === 'masuk' ? renderPortalLoginSection() : ''}
      </main>

      <!-- Portal Footer -->
      <footer class="portal-footer">
        <div class="portal-container portal-footer-inner">
          <div>
            <strong>SiAdmin Guru</strong> — Portal Aplikasi Absensi &amp; Administrasi Guru Digital.
            <div class="text-muted" style="font-size:12px;margin-top:2px;">Mempermudah absensi kelas, rekap nilai, laporan belajar, WhatsApp wali murid, dan ekspor Excel.</div>
          </div>
          <div class="row" style="gap:10px;">
            <button class="btn btn-outline btn-xs" onclick="showPortalView('pesan')">Pesan Aplikasi</button>
            <button class="btn btn-primary btn-xs" onclick="showPortalView('masuk')">Masuk Guru</button>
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
function renderPortalHomeSection(loggedInAcc) {
  const features = [
    { icon: 'school', title: 'Profil Guru & Sekolah', desc: 'Atur identitas guru, sekolah, kepala sekolah, bobot nilai, dan KKM yang otomatis tampil di kop rapor & Excel.' },
    { icon: 'users', title: 'Data Siswa & WA Orang Tua', desc: 'Simpan biodata siswa lengkap beserta nomor WA wali murid yang otomatis terformat dan siap dihubungi 1 klik.' },
    { icon: 'checkSquare', title: 'Absensi Kelas + Notif WA', desc: 'Catat Hadir, Sakit, Izin, Alfa, Terlambat harian, rekap bulanan, dan kirim pemberitahuan otomatis ke WA orang tua.' },
    { icon: 'calendar', title: 'Jadwal & Jurnal Mengajar', desc: 'Susun jadwal mengajar Senin–Sabtu serta jurnal materi harian dan evaluasi kelas secara terstruktur.' },
    { icon: 'award', title: 'Rekap Nilai Otomatis', desc: 'Input nilai Harian, UTS, UAS, dan Praktik dengan kalkulasi otomatis Nilai Akhir, Predikat, KKM, & Ranking kelas.' },
    { icon: 'fileText', title: 'Laporan Belajar & Cetak PDF', desc: 'Rapor ringkas per siswa siap cetak A4 dengan kop sekolah & tanda tangan resmi, atau kirim langsung via WhatsApp.' },
    { icon: 'clipboard', title: 'Ekskul & Buku Catatan', desc: 'Dokumentasikan nilai ekstrakurikuler, prestasi, bimbingan belajar, kasus kedisiplinan, dan checklist administrasi.' },
    { icon: 'sheet', title: 'Terhubung Penuh ke Excel', desc: 'Export seluruh administrasi ke 1 workbook Excel (.xlsx) 7 sheet sekaligus & impor massal data siswa dari Excel.' }
  ];

  return `
    <!-- Hero Portal -->
    <section class="portal-hero">
      <div class="portal-container portal-hero-grid">
        <div>
          <span class="portal-pill">Portal Administrasi Guru Digital • Siap Pakai &amp; Terhubung Excel + WA</span>
          <h1 class="portal-hero-title">Kelola Absensi, Nilai, &amp; Administrasi Kelas Lebih Cepat dan Rapi</h1>
          <p class="portal-hero-desc">
            Dirancang khusus untuk mempermudah pekerjaan guru SD, SMP, dan SMA/SMK. Catat kehadiran siswa, rekap nilai Harian/UTS/UAS, cetak laporan belajar, hubungi WhatsApp orang tua otomatis, hingga ekspor langsung ke Microsoft Excel.
          </p>
          <div class="portal-hero-cta">
            <button class="btn btn-primary portal-btn-lg" onclick="showPortalView('pesan')">
              ${icon('checkSquare')} Pesan Aplikasi Sekarang
            </button>
            <button class="btn btn-outline portal-btn-lg" onclick="${loggedInAcc ? 'enterAppWithAccount(getActiveSessionAccount())' : "showPortalView('masuk')"}">
              ${icon('users')} ${loggedInAcc ? 'Lanjut ke Dashboard' : 'Masuk (Sudah Memesan)'}
            </button>
          </div>
          <div class="portal-trust-row">
            <span>✓ Tanpa instalasi rumit</span>
            <span>✓ Data tersimpan aman</span>
            <span>✓ Export Excel (.xlsx) 7 Sheet</span>
            <span>✓ Koneksi WhatsApp Wali Murid</span>
          </div>
        </div>

        <!-- Preview Card Mockup -->
        <div class="portal-preview-card">
          <div class="preview-header">
            <div class="preview-dots"><span></span><span></span><span></span></div>
            <span class="preview-badge">Pratinjau Aplikasi SiAdmin Guru</span>
          </div>
          <div class="preview-body">
            <div class="preview-mini-hero">
              <div>
                <div style="font-size:11px;opacity:.85;">Dashboard Administrasi</div>
                <div style="font-weight:700;font-size:15px;">Ibu Siti Rahmawati, S.Pd.</div>
                <div style="font-size:11.5px;color:#99f6e4;">SMPN 1 Harapan Nusantara • TA 2026/2027</div>
              </div>
              <span class="badge badge-success">Online / Offline</span>
            </div>
            <div class="preview-stats">
              <div class="preview-stat">
                <div class="text-muted" style="font-size:11px;">Kehadiran</div>
                <div style="font-weight:800;font-size:18px;color:var(--primary);">96%</div>
              </div>
              <div class="preview-stat">
                <div class="text-muted" style="font-size:11px;">WA Ortu</div>
                <div style="font-weight:800;font-size:18px;color:var(--wa);">Terhubung</div>
              </div>
              <div class="preview-stat">
                <div class="text-muted" style="font-size:11px;">File Excel</div>
                <div style="font-weight:800;font-size:18px;color:var(--excel);">7 Sheet</div>
              </div>
            </div>
            <div class="preview-list">
              <div class="preview-list-item">
                <span><strong>Absensi Kelas VII-A</strong> — 1 klik notif WA wali murid</span>
                <span class="badge badge-success">Otomatis</span>
              </div>
              <div class="preview-list-item">
                <span><strong>Rekap Nilai</strong> — Harian, UTS, UAS + Ranking</span>
                <span class="badge badge-indigo">Tuntas/Rem.</span>
              </div>
              <div class="preview-list-item">
                <span><strong>Laporan Belajar</strong> — Cetak PDF A4 &amp; Kirim WA</span>
                <span class="badge badge-teal">Siap Cetak</span>
              </div>
            </div>
            <button class="btn btn-wa-soft btn-block btn-sm" style="margin-top:12px;" onclick="quickDemoLogin()">
              ${icon('dashboard')} Coba Masuk dengan Akun Demo
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Fitur Utama -->
    <section id="portal-fitur" class="portal-section">
      <div class="portal-container">
        <div class="portal-section-head">
          <span class="badge badge-teal">Fitur Lengkap Administrasi Guru</span>
          <h2>Semua Kebutuhan Administrasi Mengajar dalam Satu Aplikasi</h2>
          <p>Dirancang agar guru dapat fokus mendidik siswa tanpa direpotkan pekerjaan administrasi manual yang berulang.</p>
        </div>

        <div class="portal-feature-grid">
          ${features.map(f => `
            <div class="portal-feature-card">
              <div class="stat-icon teal" style="margin-bottom:12px;">${ICONS[f.icon] || ''}</div>
              <h3>${f.title}</h3>
              <p>${f.desc}</p>
            </div>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- Alur Penggunaan -->
    <section class="portal-section portal-section-alt">
      <div class="portal-container">
        <div class="portal-section-head">
          <span class="badge badge-indigo">Cara Mulai Menggunakan</span>
          <h2>3 Langkah Mudah Mengaktifkan Aplikasi</h2>
        </div>
        <div class="grid-3">
          <div class="portal-step-card">
            <div class="step-num">1</div>
            <h3>Pesan Aplikasi</h3>
            <p>Pilih paket sesuai kebutuhan Anda (Individu atau Sekolah) melalui menu <strong>Pesan Aplikasi</strong> dan isi data guru serta nama sekolah.</p>
          </div>
          <div class="portal-step-card">
            <div class="step-num">2</div>
            <h3>Konfirmasi &amp; Aktivasi Admin</h3>
            <p>Lakukan pembayaran melalui <strong>BRI, BSI, atau QRIS</strong> lalu konfirmasi ke WhatsApp admin untuk proses verifikasi &amp; aktivasi akun.</p>
          </div>
          <div class="portal-step-card">
            <div class="step-num">3</div>
            <h3>Masuk &amp; Kelola Kelas</h3>
            <p>Setelah akun diaktifkan admin, klik menu <strong>Masuk</strong> dengan email/kode akses Anda dan seluruh modul administrasi siap digunakan.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Paket & Harga -->
    <section id="portal-paket" class="portal-section">
      <div class="portal-container">
        <div class="portal-section-head">
          <span class="badge badge-success">Pilihan Paket</span>
          <h2>Pilih Paket Pemesanan Aplikasi</h2>
          <p>Sekali pesan, siap membantu pekerjaan administrasi guru sepanjang tahun ajaran.</p>
        </div>

        <div class="grid-3">
          ${PACKAGES_LIST.map((pkg, i) => `
            <div class="pricing-card ${i === 0 ? 'featured' : ''}">
              <div class="row-between" style="margin-bottom:10px;">
                <span class="badge ${i === 0 ? 'badge-teal' : 'badge-neutral'}">${pkg.badge}</span>
              </div>
              <h3 style="margin:0 0 6px;font-size:18px;">${pkg.name}</h3>
              <div class="pricing-price">${pkg.price}</div>
              <div class="text-muted" style="font-size:12px;margin-bottom:12px;">${pkg.period}</div>
              <p style="font-size:13px;color:var(--text-muted);margin:0 0 14px;">${pkg.desc}</p>
              <ul class="pricing-features">
                ${pkg.features.map(ft => `<li>✓ ${ft}</li>`).join('')}
              </ul>
              <button class="btn ${i === 0 ? 'btn-primary' : 'btn-outline'} btn-block" onclick="showPortalView('pesan', '${pkg.id}')">
                Pesan ${pkg.name}
              </button>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

/* ============================================================================
   HALAMAN 2: MENU PESAN APLIKASI
   ============================================================================ */
function renderPortalOrderSection() {
  const pkgObj = PACKAGES_LIST.find(p => p.id === selectedOrderPackage) || PACKAGES_LIST[0];

  return `
    <section class="portal-section">
      <div class="portal-container">
        <div class="row-between" style="margin-bottom:18px;">
          <div>
            <span class="badge badge-teal">Pemesanan Aplikasi</span>
            <h2 style="margin:6px 0 4px;font-size:24px;">Pesan Aplikasi SiAdmin Guru</h2>
            <p class="text-muted" style="margin:0;">Isi formulir di bawah ini untuk memesan aplikasi sekaligus membuat akun masuk guru Anda.</p>
          </div>
          <button class="btn btn-outline btn-sm" onclick="showPortalView('masuk')">Sudah memesan? Masuk di sini →</button>
        </div>

        ${lastCreatedOrder ? `
          <div class="card" style="border:1.5px solid #f59e0b;margin-bottom:20px;background:#fffbeb;">
            <div class="card-body">
              <div class="row-between" style="gap:16px;">
                <div>
                  <span class="badge badge-warning" style="margin-bottom:6px;">Menunggu Aktivasi Admin</span>
                  <h3 style="margin:0 0 6px;color:#92400e;">Pesanan Berhasil Dikirim, ${escapeHtml(lastCreatedOrder.teacherName)}!</h3>
                  <p style="margin:0;font-size:13.5px;color:#78350f;line-height:1.6;">
                    Pesanan <strong>${escapeHtml(lastCreatedOrder.packageName)}</strong> untuk <strong>${escapeHtml(lastCreatedOrder.schoolName)}</strong> telah dicatat dengan status <strong>Menunggu Aktivasi Admin</strong>.<br/>
                    Kode Pesanan Anda: <code class="code-pill">${escapeHtml(lastCreatedOrder.orderCode)}</code> • Metode: <strong>${escapeHtml(lastCreatedOrder.paymentMethod || '-')}</strong><br/>
                    Silakan selesaikan pembayaran melalui <strong>BRI, BSI, atau QRIS</strong> lalu klik tombol konfirmasi di samping agar admin segera mengaktifkan akun Anda.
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
        ` : ''}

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
                  <select id="ord-package" class="select" onchange="selectedOrderPackage=this.value; renderPortal();">
                    ${PACKAGES_LIST.map(p => `<option value="${p.id}" ${p.id === selectedOrderPackage ? 'selected' : ''}>${p.name} — ${p.price} (${p.period})</option>`).join('')}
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
                    <option value="Transfer Bank BRI (356101021986505)">Transfer Bank BRI — 356101021986505</option>
                    <option value="Transfer Bank BSI (7380851638)">Transfer Bank BSI — 7380851638</option>
                    <option value="Scan QRIS (edutech)">Scan QRIS — edutech</option>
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
                  <div class="form-hint" style="text-align:center;margin-top:4px;">Akun Anda akan diaktifkan oleh admin setelah pembayaran dikonfirmasi.</div>
                </div>
              </form>
            </div>
          </div>

          <!-- Ringkasan Paket, Detail Pembayaran & Daftar Pesanan -->
          <div class="stack">
            <!-- Detail Pembayaran BRI, BSI & QRIS -->
            <div class="payment-card">
              <div class="payment-title">Rekening Bank Tujuan:</div>
              <ul class="bank-list">
                ${PAYMENT_INFO.banks.map(b => `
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
                <div class="qris-merchant">${escapeHtml(PAYMENT_INFO.qris.merchant)}</div>
                <div class="qris-frame">
                  <img src="${PAYMENT_INFO.qris.imagePath}" alt="QRIS ${escapeHtml(PAYMENT_INFO.qris.merchant)}" class="qris-img" />
                </div>
                <a href="${PAYMENT_INFO.qris.imagePath}" download="${PAYMENT_INFO.qris.downloadName}" class="btn btn-qris btn-sm">
                  ${icon('download')} Unduh QR
                </a>
              </div>
              <div class="payment-note">Setelah melakukan pembayaran via BRI, BSI, atau QRIS, kirim pesanan lalu klik <strong>Konfirmasi via WA Admin</strong> beserta bukti transfer.</div>
            </div>

            <div class="card">
              <div class="card-header">
                <h3 class="card-title">Ringkasan Paket Dipilih</h3>
              </div>
              <div class="card-body">
                <span class="badge badge-teal" style="margin-bottom:6px;">${pkgObj.badge}</span>
                <div style="font-weight:700;font-size:17px;">${pkgObj.name}</div>
                <div style="font-size:24px;font-weight:800;color:var(--primary);margin:4px 0;">${pkgObj.price}</div>
                <div class="text-muted" style="font-size:12px;margin-bottom:12px;">${pkgObj.period}</div>
                <ul class="pricing-features" style="margin-bottom:0;">
                  ${pkgObj.features.map(ft => `<li>✓ ${ft}</li>`).join('')}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

function submitPortalOrder(e) {
  e.preventDefault();
  const packageId = document.getElementById('ord-package').value;
  const pkg = PACKAGES_LIST.find(p => p.id === packageId) || PACKAGES_LIST[0];
  const teacherName = document.getElementById('ord-teacher').value.trim();
  const schoolName = document.getElementById('ord-school').value.trim();
  const schoolLevel = document.getElementById('ord-level').value;
  const mainSubject = document.getElementById('ord-subject').value.trim() || 'Matematika';
  const email = document.getElementById('ord-email').value.trim().toLowerCase();
  const phone = document.getElementById('ord-phone').value.trim();
  const password = document.getElementById('ord-password').value;
  const paymentMethod = document.getElementById('ord-payment')?.value || 'Transfer Bank BRI (356101021986505)';
  const includeDemoData = document.getElementById('ord-demo').value === 'yes';
  const notes = document.getElementById('ord-notes').value.trim();

  if (portalDb.accounts.some(a => a.email.toLowerCase() === email)) {
    showToast('Email ini sudah terdaftar. Silakan masuk melalui menu Masuk atau gunakan email lain.', 'error');
    return;
  }

  const orderCode = generateOrderCode();
  const newAccount = {
    id: generateId('acc'),
    orderCode,
    teacherName,
    schoolName,
    schoolLevel,
    mainSubject,
    email,
    phone,
    password,
    packageId: pkg.id,
    packageName: pkg.name,
    paymentMethod,
    notes,
    status: 'Menunggu Aktivasi',
    includeDemoData,
    createdAt: getTodayISO()
  };

  const newOrder = {
    orderCode,
    teacherName,
    schoolName,
    schoolLevel,
    email,
    phone,
    packageName: pkg.name,
    paymentMethod,
    notes,
    status: 'Menunggu Aktivasi',
    createdAt: getTodayISO()
  };

  portalDb.accounts.unshift(newAccount);
  portalDb.orders.unshift(newOrder);
  savePortalDb();
  lastCreatedOrder = newOrder;

  showToast(`Pesanan terkirim (${orderCode}). Menunggu verifikasi & aktivasi oleh Admin.`, 'info');
  renderPortal();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function confirmOrderViaWa(orderCode) {
  const order = portalDb.orders.find(o => o.orderCode === orderCode);
  if (!order) return;
  const msg = `Halo Admin SiAdmin Guru,\n\nSaya ingin mengonfirmasi pemesanan Aplikasi Administrasi Guru:\n• Kode Pesanan: *${order.orderCode}*\n• Nama Guru: *${order.teacherName}*\n• Sekolah: *${order.schoolName}* (${order.schoolLevel || '-'})\n• Paket: *${order.packageName}*\n• Metode Pembayaran: *${order.paymentMethod || 'Transfer Bank / QRIS'}*\n• Email: ${order.email}\n• No. WA: ${order.phone}\n${order.notes ? `• Catatan: ${order.notes}\n` : ''}\nSaya akan melampirkan bukti pembayaran. Mohon konfirmasinya. Terima kasih.`;
  window.open(buildWaLink(PORTAL_ADMIN_WA, msg), '_blank', 'noopener,noreferrer');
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

function loginByOrderCode(orderCode) {
  const acc = portalDb.accounts.find(a => a.orderCode === orderCode);
  if (!acc) {
    showToast('Akun tidak ditemukan.', 'error');
    return;
  }
  if (acc.status !== 'Aktif') {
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
    <section class="portal-section">
      <div class="portal-container">
        <div class="portal-login-wrap">
          <div class="card" style="overflow:hidden;">
            <div style="background:linear-gradient(135deg,#0f766e,#115e59);color:#fff;padding:22px 24px;">
              <span class="badge" style="background:rgba(255,255,255,0.18);color:#fff;margin-bottom:8px;">Akses Guru Terdaftar</span>
              <h2 style="margin:0 0 4px;font-size:21px;">Masuk ke Aplikasi Administrasi Guru</h2>
              <p style="margin:0;font-size:13px;color:#ccfbf1;">Khusus bagi Bapak/Ibu guru yang sudah memesan aplikasi SiAdmin Guru.</p>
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

              <!-- Info Akun Demo agar mudah dicoba -->
              <div class="alert alert-info" style="flex-direction:column;gap:8px;">
                <div style="font-weight:700;">Ingin mencoba dulu? Gunakan Akun Demo Terdaftar:</div>
                <div style="font-size:12.5px;">
                  Email / Kode Akses: <code class="code-pill">guru@siadmin.id</code> atau <code class="code-pill">GURU-2026</code><br/>
                  Kata Sandi: <code class="code-pill">123456</code>
                </div>
                <div class="row" style="gap:8px;">
                  <button type="button" class="btn btn-outline btn-xs" onclick="fillDemoLoginForm()">Isi Otomatis Akun Demo</button>
                  <button type="button" class="btn btn-primary btn-xs" onclick="quickDemoLogin()">Langsung Masuk Demo →</button>
                </div>
              </div>

              <div style="text-align:center;margin-top:16px;font-size:13px;color:var(--text-muted);">
                Belum memesan aplikasi SiAdmin Guru?
                <a href="#" style="color:var(--primary);font-weight:700;" onclick="event.preventDefault(); showPortalView('pesan');">Pesan Aplikasi Sekarang</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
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
    showToast(`Masuk sebagai ${demoAcc.teacherName}`, 'success');
    enterAppWithAccount(demoAcc);
  }
}

function submitPortalLogin(e) {
  e.preventDefault();
  if (!portalDb) loadPortalDb();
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

  if (matched.status !== 'Aktif') {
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

  if (errBox) errBox.style.display = 'none';
  showToast(`Selamat datang kembali, ${matched.teacherName}!`, 'success');
  enterAppWithAccount(matched);
}
