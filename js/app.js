/* ============================================================================
   app.js — Router Utama, Navigasi Sidebar & Inisialisasi Aplikasi
   ============================================================================ */

let currentView = 'dashboard';

const VIEW_META = {
  dashboard: { title: 'Dashboard Administrasi Guru', subtitle: 'Ringkasan kehadiran, jadwal mengajar, dan status kelas hari ini' },
  profile: { title: 'Profil Guru & Identitas Sekolah', subtitle: 'Atur nama guru, nama sekolah, kepala sekolah, bobot nilai, dan KKM' },
  students: { title: 'Data Siswa & WhatsApp Orang Tua', subtitle: 'Kelola biodata siswa lengkap beserta nomor WA wali murid otomatis' },
  materials: { title: 'Perangkat Ajar Guru', subtitle: 'Kelola Modul Ajar, RPP, ATP/Silabus, Prota/Promes, LKPD, & lampiran materi mengajar' },
  attendance: { title: 'Absensi Kelas', subtitle: 'Catat kehadiran harian, rekap bulanan, dan kirim notifikasi WA ke orang tua' },
  schedule: { title: 'Jadwal & Jurnal Mengajar', subtitle: 'Susun jadwal mengajar mingguan serta jurnal materi harian kelas' },
  grades: { title: 'Rekap Nilai Siswa', subtitle: 'Input nilai harian, UTS, UAS, praktik dengan perhitungan akhir & ranking otomatis' },
  competencies: { title: 'Capaian Kompetensi', subtitle: 'Atur capaian kompetensi per mata pelajaran & jenjang kelas — otomatis masuk Laporan Belajar Siswa & Portal Admin' },
  reports: { title: 'Laporan Belajar Siswa', subtitle: 'Pratinjau rapor ringkas, cetak PDF A4, dan kirim langsung ke WhatsApp wali murid' },
  notes: { title: 'Ekstrakurikuler & Catatan Lain', subtitle: 'Catat ekstrakurikuler, prestasi, bimbingan konseling, dan checklist administrasi' },
  'walikelas-grades': { title: 'Nilai Semua Mapel — Anak Wali Kelas', subtitle: 'Akses, pantau, dan ubah nilai keseluruhan seluruh mata pelajaran untuk siswa kelas perwalian Anda' },
  'walikelas-reports': { title: 'Laporan Belajar Anak Wali Kelas', subtitle: 'Pratinjau & cetak Laporan Hasil Belajar 2 lembar untuk seluruh siswa kelas perwalian Anda (sinkron ke Portal Admin)' },
  'guru-custom-admin': { title: 'Administrasi Tambahan Sekolah', subtitle: 'Isi dan unggah dokumen administrasi yang ditetapkan oleh Admin Sekolah (otomatis tersinkron)' },
  excel: { title: 'Integrasi Excel & Backup Data', subtitle: 'Export workbook Excel (.xlsx), impor siswa dari Excel, serta backup/restore data' },
  'kepsek-dashboard': { title: 'Dashboard Kepala Sekolah', subtitle: 'Ringkasan sekolah, kelengkapan administrasi guru, dan monitoring pembelajaran' },
  'kepsek-school': { title: 'Profil & Identitas Sekolah', subtitle: 'Kelola identitas resmi sekolah, kepala sekolah, tahun ajaran, dan visi misi' },
  'kepsek-supervision': { title: 'Monitoring & Isi Administrasi Guru', subtitle: 'Periksa siswa, absensi, perangkat ajar, jadwal, jurnal, dan nilai seluruh guru' },
  'sadmin-dashboard': { title: 'Dashboard Admin Sekolah', subtitle: 'Kelola kuota lisensi paket sekolah dan seluruh akun guru serta kepala sekolah' },
  'sadmin-accounts': { title: 'Kelola Akun Guru & Kepala Sekolah', subtitle: 'Buat akun baru, aktifkan/nonaktifkan akses, dan kirim login via WhatsApp' },
  'sadmin-students': { title: 'Data Siswa Sekolah', subtitle: 'Seluruh data siswa lengkap otomatis tersinkron dari Portal Guru & dapat dikelola Admin' },
  'sadmin-schedule': { title: 'Administrasi Guru', subtitle: 'Kelola jadwal mengajar, jurnal, perangkat ajar, dan atur administrasi yang tampil di Portal Guru' },
  'sadmin-reports': { title: 'Laporan Belajar Siswa', subtitle: 'Lihat pratinjau dan cetak laporan belajar siswa secara sinkron dari Portal Guru' },
  'sadmin-settings': { title: 'Pengaturan & Kop Surat Sekolah', subtitle: 'Atur identitas resmi sekolah yang berlaku bagi seluruh akun instansi' },
  'sadmin-backup': { title: 'Backup & Export Data Sekolah', subtitle: 'Unduh rekap seluruh guru dan laporan kelengkapan administrasi sekolah' }
};

function handleSidebarProfileClick() {
  const role = typeof getAccountPortalRole === 'function' ? getAccountPortalRole(activeAccount) : 'guru';
  if (role === 'kepsek') navigateTo('kepsek-school');
  else if (role === 'admin_sekolah') navigateTo('sadmin-settings');
  else navigateTo('profile');
}

function isSchoolGuruAccount(account = activeAccount) {
  return Boolean(
    account &&
    typeof isSchoolLicenseAccount === 'function' &&
    isSchoolLicenseAccount(account) &&
    typeof getAccountPortalRole === 'function' &&
    getAccountPortalRole(account) === 'guru'
  );
}

function applyRoleBasedShellUI(account = activeAccount) {
  const role = typeof getAccountPortalRole === 'function' ? getAccountPortalRole(account) : 'guru';
  const navGuru = document.getElementById('sidebar-nav-guru');
  const navKepsek = document.getElementById('sidebar-nav-kepsek');
  const navSadmin = document.getElementById('sidebar-nav-sadmin');
  if (navGuru) navGuru.classList.toggle('hidden', role !== 'guru');
  if (navKepsek) navKepsek.classList.toggle('hidden', role !== 'kepsek');
  if (navSadmin) navSadmin.classList.toggle('hidden', role !== 'admin_sekolah');

  const isGuru = role === 'guru';
  const isSchoolGuru = isSchoolGuruAccount(account);
  const navLabelMat = document.getElementById('nav-label-materials');
  const navLabelSch = document.getElementById('nav-label-schedule');
  if (navLabelMat) navLabelMat.textContent = isSchoolGuru ? 'Administrasi' : 'Perangkat Ajar';
  if (navLabelSch) navLabelSch.textContent = isSchoolGuru ? 'Jadwal Mengajar' : 'Jadwal & Jurnal Mengajar';
  const guruExcelSide = document.getElementById('sidebar-guru-excel-btn');
  const guruAttTop = document.getElementById('topbar-guru-att-btn');
  const guruExcelTop = document.getElementById('topbar-guru-excel-btn');
  const kepsekPrintTop = document.getElementById('topbar-kepsek-print-btn');
  const sadminAddTop = document.getElementById('topbar-sadmin-add-btn');

  if (guruExcelSide) guruExcelSide.classList.toggle('hidden', !isGuru);
  if (guruAttTop) guruAttTop.classList.toggle('hidden', !isGuru);
  if (guruExcelTop) guruExcelTop.classList.toggle('hidden', !isGuru);
  if (kepsekPrintTop) kepsekPrintTop.classList.toggle('hidden', role !== 'kepsek');
  if (sadminAddTop) sadminAddTop.classList.toggle('hidden', role !== 'admin_sekolah');

  // Menu tambahan khusus Guru yang terdaftar sebagai Wali Kelas di Portal Admin Sekolah
  // (Guru Mapel biasa & Paket Guru Individu tetap sama persis tanpa perubahan)
  const wkGroup = document.getElementById('sidebar-walikelas-group');
  const wkLabel = document.getElementById('sidebar-walikelas-class-label');
  if (wkGroup) {
    const isWaliKelas = Boolean(
      isGuru &&
      typeof isActiveUserSchoolHomeroomTeacher === 'function' &&
      isActiveUserSchoolHomeroomTeacher(account)
    );
    wkGroup.classList.toggle('hidden', !isWaliKelas);
    if (wkLabel) wkLabel.textContent = isWaliKelas ? (account.homeroomClass || '-') : '-';
  }

  // Menu Administrasi Tambahan dari Admin Sekolah (otomatis muncul di Portal Guru sekolah)
  if (typeof renderGuruCustomAdminSidebarGroup === 'function') {
    renderGuruCustomAdminSidebarGroup(account);
  }

  // Switcher khusus 2 Portal di Paket Sekolah (Hanya Kepsek & Admin — Portal Guru dibuka via Link Khusus di Portal Admin)
  const switcher = document.getElementById('sidebar-role-switcher');
  if (switcher) {
    const baseRole = account?.portalRole || (typeof isSchoolLicenseAccount === 'function' && isSchoolLicenseAccount(account) ? 'admin_sekolah' : 'guru');
    const isSchoolManager = Boolean(
      typeof isSchoolLicenseAccount === 'function' &&
      isSchoolLicenseAccount(account) &&
      (baseRole === 'admin_sekolah' || baseRole === 'kepsek')
    );

    if (isSchoolManager) {
      switcher.classList.remove('hidden');
      switcher.innerHTML = `
        <div class="role-switcher-label">Portal Paket Sekolah:</div>
        <div class="role-switcher-pills cols-2">
          <button type="button" class="role-sw-btn ${role === 'kepsek' ? 'active' : ''}" onclick="switchSchoolPortalRole('kepsek')">Kepsek</button>
          <button type="button" class="role-sw-btn ${role === 'admin_sekolah' ? 'active' : ''}" onclick="switchSchoolPortalRole('admin_sekolah')">Admin</button>
        </div>
      `;
    } else {
      switcher.classList.add('hidden');
      switcher.innerHTML = '';
    }
  }
}

function navigateTo(viewName) {
  if (typeof stopFaceScanner === 'function') stopFaceScanner(false);
  if (!VIEW_META[viewName]) viewName = 'dashboard';
  currentView = viewName;

  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-view') === viewName);
  });

  const meta = VIEW_META[viewName];
  let pageTitle = meta.title;
  let pageSubtitle = meta.subtitle;
  if (viewName === 'materials' && isSchoolGuruAccount(activeAccount)) {
    pageTitle = 'Administrasi';
    pageSubtitle = 'Kelola Perangkat Ajar, Jurnal Mengajar, dan seluruh administrasi dari Admin Sekolah dalam satu menu';
  } else if (viewName === 'schedule' && isSchoolGuruAccount(activeAccount)) {
    pageTitle = 'Jadwal Mengajar';
    pageSubtitle = 'Susun jadwal mengajar mingguan dan aktifkan alarm pengingat jadwal di perangkat Anda';
  } else if (viewName === 'guru-custom-admin' && typeof getActiveGuruCustomAdminItem === 'function') {
    const activeCustom = getActiveGuruCustomAdminItem();
    if (activeCustom) {
      pageTitle = activeCustom.title || meta.title;
      pageSubtitle = activeCustom.description || 'Isi dan unggah data administrasi yang ditetapkan Admin Sekolah (otomatis tersinkron)';
    }
  }
  document.getElementById('page-title').textContent = pageTitle;
  document.getElementById('page-subtitle').textContent = pageSubtitle;

  toggleSidebar(false);
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'instant' });

  // Segarkan otomatis data terbaru dari Cloud saat Admin/Kepsek/Guru membuka menu sinkron
  if (typeof isDemoMode === 'function' && !isDemoMode()) {
    if ((viewName === 'sadmin-students' || viewName === 'sadmin-reports' || viewName === 'sadmin-schedule' || viewName === 'kepsek-dashboard' || viewName === 'kepsek-supervision' || viewName === 'walikelas-grades' || viewName === 'walikelas-reports') &&
        typeof syncAllSchoolStudentsFromCloud === 'function') {
      Promise.all([
        typeof syncSchoolRosterFromCloud === 'function' ? syncSchoolRosterFromCloud() : Promise.resolve(),
        syncAllSchoolStudentsFromCloud(),
        typeof syncSchoolHomeroomDataFromCloud === 'function' ? syncSchoolHomeroomDataFromCloud() : Promise.resolve()
      ]).then(() => {
        if (currentView === viewName) renderCurrentView();
      }).catch(() => {});
    }
    if ((viewName === 'sadmin-schedule' || viewName === 'kepsek-dashboard' || viewName === 'kepsek-supervision') &&
        typeof syncAllSchoolSchedulesFromCloud === 'function') {
      syncAllSchoolSchedulesFromCloud().then(hub => {
        if (hub && currentView === viewName) renderCurrentView();
      }).catch(() => {});
    }
    if ((viewName === 'schedule' || viewName === 'materials' || viewName === 'dashboard' || viewName === 'guru-custom-admin') && typeof syncSchoolTeacherStudentsOnLogin === 'function' &&
        isSchoolGuruAccount(activeAccount)) {
      syncSchoolTeacherStudentsOnLogin(activeAccount).then(() => {
        if (currentView === 'materials') renderCurrentView();
      }).catch(() => {});
    }
  }
}

function renderCurrentView() {
  const container = document.getElementById('app-content');
  if (!container) return;

  let html = '';
  switch (currentView) {
    case 'dashboard': html = renderDashboardView(); break;
    case 'profile': html = renderProfileView(); break;
    case 'students': html = renderStudentsView(); break;
    case 'materials':
      html = isSchoolGuruAccount(activeAccount) && typeof renderSchoolGuruUnifiedAdminView === 'function'
        ? renderSchoolGuruUnifiedAdminView()
        : renderMaterialsView();
      break;
    case 'attendance': html = renderAttendanceView(); break;
    case 'schedule': html = renderScheduleView(); break;
    case 'grades': html = renderGradesView(); break;
    case 'competencies': html = renderCompetenciesView(); break;
    case 'reports': html = renderReportsView(); break;
    case 'notes': html = renderNotesView(); break;
    case 'walikelas-grades': html = renderWaliKelasGradesView(); break;
    case 'walikelas-reports': html = renderWaliKelasReportsView(); break;
    case 'guru-custom-admin': html = renderGuruCustomAdminView(); break;
    case 'excel': html = renderExcelView(); break;
    case 'kepsek-dashboard': html = renderKepsekDashboardView(); break;
    case 'kepsek-school': html = renderKepsekSchoolProfileView(); break;
    case 'kepsek-supervision': html = renderKepsekSupervisionView(); break;
    case 'sadmin-dashboard': html = renderSchoolAdminDashboardView(); break;
    case 'sadmin-accounts': html = renderSchoolAdminAccountsView(); break;
    case 'sadmin-students': html = renderSchoolAdminStudentsView(); break;
    case 'sadmin-schedule': html = renderSchoolAdminScheduleView(); break;
    case 'sadmin-reports': html = renderSchoolAdminReportsView(); break;
    case 'sadmin-settings': html = renderKepsekSchoolProfileView(); break;
    case 'sadmin-backup': html = renderSchoolAdminBackupView(); break;
    default: html = renderDashboardView();
  }
  container.innerHTML = html;
  updateSidebarSummary();
}

function updateSubscriptionTopBanner() {
  const banner = document.getElementById('subscription-top-banner');
  if (!banner) return;

  const sub = typeof getAccountSubscriptionStatus === 'function' && activeAccount
    ? getAccountSubscriptionStatus(activeAccount)
    : null;

  if (!sub || sub.isDemo || !sub.isActive || !sub.expiresDateISO) {
    banner.className = 'subscription-top-banner hidden';
    banner.innerHTML = '';
    return;
  }

  const expDateFull = typeof formatDateID === 'function' ? formatDateID(sub.expiresDateISO) : sub.expiresDateISO;
  const orderCode = escapeHtml(activeAccount?.orderCode || '');
  const pkgName = escapeHtml(sub.packageName || 'Paket Guru');
  const isSchoolTeacherSub = Boolean(
    activeAccount && (
      activeAccount.isSchoolSubAccount ||
      activeAccount.billingIncludedInSchool ||
      (typeof isSchoolLicenseAccount === 'function' && isSchoolLicenseAccount(activeAccount) &&
       typeof getAccountPortalRole === 'function' && getAccountPortalRole(activeAccount) === 'guru')
    )
  );

  // Guru dari Link Admin Sekolah sudah termasuk 1 pembayaran Paket Sekolah (tidak perlu bayar sendiri)
  if (isSchoolTeacherSub) {
    banner.className = 'subscription-top-banner active';
    banner.innerHTML = `
      <div class="sub-top-left">
        <span class="sub-top-badge">LISENSI PAKET SEKOLAH</span>
        <span class="sub-top-msg">Akses Portal Guru Anda ditanggung oleh <strong>${escapeHtml(activeAccount.schoolName || 'Sekolah')}</strong> (${pkgName}, aktif s/d <strong>${escapeHtml(expDateFull)}</strong>).</span>
      </div>
    `;
    return;
  }

  let tone = 'active';
  let badgeLabel = 'MASA AKTIF LANGGANAN';
  let messageHtml = `<strong>${pkgName}</strong> aktif sampai <strong>${escapeHtml(expDateFull)}</strong> <span class="sub-days-chip">Sisa ${sub.remainingDays} hari</span>`;
  let btnLabel = 'Perpanjang / Bayar';
  let btnClass = 'btn btn-outline btn-xs';

  if (sub.remainingDays <= 1) {
    tone = 'urgent';
    badgeLabel = 'PERINGATAN PEMBAYARAN';
    messageHtml = `Batas langganan <strong>${pkgName}</strong> berakhir <strong>hari ini (${escapeHtml(expDateFull)})</strong>! Segera lakukan pembayaran agar akun tidak nonaktif otomatis.`;
    btnLabel = 'Bayar & Perpanjang Sekarang';
    btnClass = 'btn btn-wa btn-xs';
  } else if (sub.isExpiringSoon) {
    tone = 'warning';
    badgeLabel = 'PERINGATAN PEMBAYARAN';
    messageHtml = `Batas langganan <strong>${pkgName}</strong> berlaku sampai <strong>${escapeHtml(expDateFull)}</strong> (<strong>sisa ${sub.remainingDays} hari lagi</strong>). Segera perpanjang sebelum akun otomatis nonaktif.`;
    btnLabel = 'Perpanjang Sekarang';
    btnClass = 'btn btn-wa btn-xs';
  }

  banner.className = `subscription-top-banner ${tone}`;
  banner.innerHTML = `
    <div class="sub-top-left">
      <span class="sub-top-badge">${badgeLabel}</span>
      <span class="sub-top-msg">${messageHtml}</span>
    </div>
    <button type="button" class="${btnClass}" onclick="renewAccountViaWa('${orderCode}')">
      ${icon('wa')} ${btnLabel}
    </button>
  `;
}

function updateSidebarSummary() {
  const p = appState.profile;
  const card = document.getElementById('sidebar-profile-card');
  if (card) {
    const initials = typeof getTeacherInitials === 'function' ? getTeacherInitials(p.teacherName) : 'GR';
    const subInfo = typeof getAccountSubscriptionStatus === 'function' && activeAccount
      ? getAccountSubscriptionStatus(activeAccount)
      : null;

    let licensePillHtml = '';
    if (subInfo) {
      const isSchoolTeacherSub = Boolean(
        activeAccount && (
          activeAccount.isSchoolSubAccount ||
          activeAccount.billingIncludedInSchool ||
          (typeof isSchoolLicenseAccount === 'function' && isSchoolLicenseAccount(activeAccount) &&
           typeof getAccountPortalRole === 'function' && getAccountPortalRole(activeAccount) === 'guru')
        )
      );
      if (subInfo.isDemo) {
        licensePillHtml = `<div class="spc-license-pill demo">Mode Demo • Tidak tersimpan</div>`;
      } else if (isSchoolTeacherSub && subInfo.isActive) {
        const expText = subInfo.expiresDateISO && typeof formatShortDateID === 'function' ? formatShortDateID(subInfo.expiresDateISO) : '';
        licensePillHtml = `<div class="spc-license-pill active" title="Sudah termasuk dalam lisensi Paket Sekolah">Lisensi Sekolah${expText ? ` • s/d ${escapeHtml(expText)}` : ''}</div>`;
      } else if (subInfo.isActive && subInfo.expiresDateISO) {
        const expText = typeof formatShortDateID === 'function' ? formatShortDateID(subInfo.expiresDateISO) : subInfo.expiresDateISO;
        if (subInfo.isExpiringSoon) {
          licensePillHtml = `<div class="spc-license-pill warning" onclick="event.stopPropagation(); renewAccountViaWa('${escapeHtml(activeAccount.orderCode || '')}')" title="Klik untuk perpanjang paket via WA Admin">Sisa ${subInfo.remainingDays} hari (s/d ${escapeHtml(expText)}) • Perpanjang</div>`;
        } else {
          licensePillHtml = `<div class="spc-license-pill active" title="${escapeHtml(subInfo.packageName || 'Paket Aktif')}">${escapeHtml(subInfo.packageName || 'Paket Aktif')} • s/d ${escapeHtml(expText)}</div>`;
        }
      }
    }

    card.innerHTML = `
      <div class="spc-row">
        <div class="spc-avatar">
          ${p.teacherPhoto ? `<img src="${escapeHtml(p.teacherPhoto)}" alt="Foto Guru" />` : `<span>${escapeHtml(initials)}</span>`}
        </div>
        <div class="spc-info">
          <div class="spc-teacher">${escapeHtml(p.teacherName || 'Isi Nama Guru →')}</div>
          <div class="spc-school">${escapeHtml(p.schoolName || 'Isi Nama Sekolah')}</div>
          <div class="spc-meta">TA ${escapeHtml(p.academicYear || '-')} • Sem. ${escapeHtml(p.semester || '-')}</div>
        </div>
      </div>
      ${licensePillHtml}
    `;
  }
  updateSubscriptionTopBanner();
  const badge = document.getElementById('badge-students');
  if (badge) badge.textContent = String(appState.students.length);
  const matBadge = document.getElementById('badge-materials');
  if (matBadge) {
    if (isSchoolGuruAccount(activeAccount)) {
      const totalAdm = (appState.teachingMaterials || []).length +
        (appState.journals || []).length +
        (appState.customAdminSubmissions || []).length;
      matBadge.textContent = String(totalAdm);
    } else {
      matBadge.textContent = String((appState.teachingMaterials || []).length);
    }
  }
  if (typeof getAccountPortalRole === 'function' && activeAccount) {
    const role = getAccountPortalRole(activeAccount);
    if (role === 'kepsek' && typeof getSchoolTeachersDirectory === 'function') {
      const kb = document.getElementById('badge-kepsek-teachers');
      if (kb) kb.textContent = String(getSchoolTeachersDirectory().length);
    } else if (role === 'admin_sekolah' && typeof getSchoolManagedAccounts === 'function') {
      const ab = document.getElementById('badge-sadmin-accounts');
      if (ab) ab.textContent = String(getSchoolManagedAccounts().length);
      if (typeof getSchoolAggregatedStudents === 'function') {
        const sb = document.getElementById('badge-sadmin-students');
        if (sb) sb.textContent = String(getSchoolAggregatedStudents().length);
      }
      if (typeof getSchoolAggregatedReports === 'function') {
        const rb = document.getElementById('badge-sadmin-reports');
        if (rb) rb.textContent = String(getSchoolAggregatedReports().length);
      }
      if (typeof getSchoolAdminGuruTotalBadgeCount === 'function') {
        const schb = document.getElementById('badge-sadmin-schedule');
        if (schb) schb.textContent = String(getSchoolAdminGuruTotalBadgeCount());
      } else if (typeof getSchoolAggregatedSchedules === 'function') {
        const schb = document.getElementById('badge-sadmin-schedule');
        if (schb) schb.textContent = String(getSchoolAggregatedSchedules().length);
      }
    } else if (role === 'guru' && typeof renderGuruCustomAdminSidebarGroup === 'function') {
      renderGuruCustomAdminSidebarGroup(activeAccount);
    }
  }
}

function toggleSidebar(open) {
  const sb = document.getElementById('sidebar');
  const bd = document.getElementById('sidebar-backdrop');
  if (!sb || !bd) return;
  sb.classList.toggle('open', open);
  bd.classList.toggle('show', open);
}

/* Bootstrap on DOM Ready */
document.addEventListener('DOMContentLoaded', () => {
  if (typeof applyTheme === 'function') applyTheme(getCurrentTheme(), false);
  loadPortalConfig();
  loadPortalDb();
  hydrateStaticIcons();

  // Cek apakah guru membuka Link Khusus Portal Guru Sekolah (?portal=guru-sekolah&school=...)
  const urlParams = typeof URLSearchParams !== 'undefined' && window.location?.search
    ? new URLSearchParams(window.location.search)
    : null;
  const linkPortal = urlParams ? urlParams.get('portal') : '';
  const linkSchool = urlParams ? urlParams.get('school') : '';

  if (linkPortal === 'guru-sekolah' && linkSchool && typeof openDedicatedSchoolTeacherLogin === 'function') {
    const sessionAcc = getActiveSessionAccount();
    if (sessionAcc && getAccountPortalRole(sessionAcc) === 'guru' && getSchoolCodeForAccount(sessionAcc) === linkSchool) {
      enterAppWithAccount(sessionAcc);
    } else {
      openDedicatedSchoolTeacherLogin(linkSchool);
    }
  } else {
    const sessionAcc = getActiveSessionAccount();
    if (sessionAcc) {
      enterAppWithAccount(sessionAcc);
    } else {
      showPortalView('beranda');
    }
  }
  if (typeof syncThemeToggleButtons === 'function') syncThemeToggleButtons();
  if (typeof syncPortalFromCloud === 'function' && typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured()) {
    syncPortalFromCloud(true);
  }
});
