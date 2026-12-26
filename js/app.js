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
  reports: { title: 'Laporan Belajar Siswa', subtitle: 'Pratinjau rapor ringkas, cetak PDF A4, dan kirim langsung ke WhatsApp wali murid' },
  notes: { title: 'Ekstrakurikuler & Catatan Lain', subtitle: 'Catat ekstrakurikuler, prestasi, bimbingan konseling, dan checklist administrasi' },
  excel: { title: 'Integrasi Excel & Backup Data', subtitle: 'Export workbook Excel (.xlsx), impor siswa dari Excel, serta backup/restore data' }
};

function navigateTo(viewName) {
  if (typeof stopFaceScanner === 'function') stopFaceScanner(false);
  if (!VIEW_META[viewName]) viewName = 'dashboard';
  currentView = viewName;

  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-view') === viewName);
  });

  const meta = VIEW_META[viewName];
  document.getElementById('page-title').textContent = meta.title;
  document.getElementById('page-subtitle').textContent = meta.subtitle;

  toggleSidebar(false);
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderCurrentView() {
  const container = document.getElementById('app-content');
  if (!container) return;

  let html = '';
  switch (currentView) {
    case 'dashboard': html = renderDashboardView(); break;
    case 'profile': html = renderProfileView(); break;
    case 'students': html = renderStudentsView(); break;
    case 'materials': html = renderMaterialsView(); break;
    case 'attendance': html = renderAttendanceView(); break;
    case 'schedule': html = renderScheduleView(); break;
    case 'grades': html = renderGradesView(); break;
    case 'reports': html = renderReportsView(); break;
    case 'notes': html = renderNotesView(); break;
    case 'excel': html = renderExcelView(); break;
    default: html = renderDashboardView();
  }
  container.innerHTML = html;
  updateSidebarSummary();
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
      if (subInfo.isDemo) {
        licensePillHtml = `<div class="spc-license-pill demo">Mode Demo • Tidak tersimpan</div>`;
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
  const badge = document.getElementById('badge-students');
  if (badge) badge.textContent = String(appState.students.length);
  const matBadge = document.getElementById('badge-materials');
  if (matBadge) matBadge.textContent = String((appState.teachingMaterials || []).length);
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
  const sessionAcc = getActiveSessionAccount();
  if (sessionAcc) {
    enterAppWithAccount(sessionAcc);
  } else {
    showPortalView('beranda');
  }
  if (typeof syncThemeToggleButtons === 'function') syncThemeToggleButtons();
  if (typeof syncPortalFromCloud === 'function' && typeof isPortalCloudConfigured === 'function' && isPortalCloudConfigured()) {
    syncPortalFromCloud(true);
  }
});
