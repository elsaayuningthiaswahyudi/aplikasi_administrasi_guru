/* ============================================================================
   ui-core.js — Ikon SVG, Toast, Modal, Dialog WhatsApp & Cetak A4
   ============================================================================ */

const ICONS = {
  dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>`,
  school: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  checkSquare: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  award: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>`,
  fileText: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  clipboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>`,
  sheet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8"/><path d="M8 17h8"/><path d="M12 13v4"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`,
  wa: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
  printer: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
  alert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  camera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
  bookOpen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
  sparkles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/></svg>`,
  copy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`,
  bellOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5"/><path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`,
  volume: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`
};

const THEME_STORAGE_KEY = 'siadmin_theme_v1';

function getCurrentTheme() {
  const attr = document.documentElement?.dataset?.theme;
  if (attr === 'dark' || attr === 'light') return attr;
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch (e) {}
  return 'light';
}

function renderThemeToggleButton(compact = false) {
  const isDark = getCurrentTheme() === 'dark';
  const label = isDark ? 'Cerah' : 'Gelap';
  const title = isDark ? 'Ganti ke Mode Cerah' : 'Ganti ke Mode Gelap';
  return `
    <button type="button" class="theme-toggle-btn ${compact ? 'compact' : ''}" onclick="toggleTheme()" aria-label="${title}" title="${title}">
      <span class="theme-toggle-icon" aria-hidden="true">${isDark ? ICONS.sun : ICONS.moon}</span>
      ${compact ? '' : `<span class="theme-toggle-label">${label}</span>`}
    </button>
  `;
}

function syncThemeToggleButtons() {
  const isDark = getCurrentTheme() === 'dark';
  const title = isDark ? 'Ganti ke Mode Cerah' : 'Ganti ke Mode Gelap';
  const label = isDark ? 'Cerah' : 'Gelap';
  document.querySelectorAll('.theme-toggle-btn').forEach(btn => {
    btn.setAttribute('aria-label', title);
    btn.setAttribute('title', title);
    const iconEl = btn.querySelector('.theme-toggle-icon');
    if (iconEl) iconEl.innerHTML = isDark ? ICONS.sun : ICONS.moon;
    const labelEl = btn.querySelector('.theme-toggle-label');
    if (labelEl) labelEl.textContent = label;
  });
}

function applyTheme(theme, persist = true) {
  const next = theme === 'dark' ? 'dark' : 'light';
  if (document.documentElement) {
    document.documentElement.dataset.theme = next;
  }
  if (persist) {
    try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch (e) {}
  }
  syncThemeToggleButtons();
}

function toggleTheme() {
  const next = getCurrentTheme() === 'dark' ? 'light' : 'dark';
  applyTheme(next, true);
  showToast(next === 'dark' ? 'Mode Gelap diaktifkan' : 'Mode Cerah diaktifkan', 'info');
}

function icon(name) {
  return `<span class="btn-icon" aria-hidden="true">${ICONS[name] || ''}</span>`;
}

function hydrateStaticIcons() {
  document.querySelectorAll('[data-icon]').forEach(el => {
    const key = el.getAttribute('data-icon');
    if (ICONS[key]) el.innerHTML = ICONS[key];
  });
}

/* Toast Notification */
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  let displayMsg = String(message || '');
  const appShell = document.getElementById('app-shell');
  const isInApp = appShell && !appShell.classList.contains('hidden');
  if (
    isInApp &&
    typeof isDemoMode === 'function' &&
    isDemoMode() &&
    /simpan|disimpan|tersimpan|ditambah|diperbarui|dihapus|diimpor|direset|dipulihkan/i.test(displayMsg) &&
    !/mode demo/i.test(displayMsg)
  ) {
    displayMsg += ' (Mode Demo: data tidak tersimpan permanen)';
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${escapeHtml(displayMsg)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'all 0.2s ease';
    setTimeout(() => toast.remove(), 220);
  }, 3400);
}

/* Modal System */
function openModal({ title, bodyHtml, footerHtml = '', wide = false }) {
  const overlay = document.getElementById('modal-overlay');
  const dialog = document.getElementById('modal-dialog');
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;
  document.getElementById('modal-footer').innerHTML = footerHtml;
  dialog.classList.toggle('wide', !!wide);
  overlay.classList.remove('hidden');
}

function closeModal() {
  if (typeof stopStudentModalCamera === 'function') stopStudentModalCamera();
  document.getElementById('modal-overlay').classList.add('hidden');
}

function handleModalOverlayClick(e) {
  if (e.target && e.target.id === 'modal-overlay') closeModal();
}

function confirmAction(title, message, onConfirm, confirmLabel = 'Ya, Lanjutkan', danger = true) {
  openModal({
    title,
    bodyHtml: `<p style="margin:0;color:var(--text-muted);line-height:1.6;">${escapeHtml(message)}</p>`,
    footerHtml: `
      <button class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button id="modal-confirm-btn" class="btn ${danger ? 'btn-danger' : 'btn-primary'}">${escapeHtml(confirmLabel)}</button>
    `
  });
  document.getElementById('modal-confirm-btn').onclick = () => {
    closeModal();
    onConfirm();
  };
}

/* Dialog Komposer WhatsApp Orang Tua (Bisa edit pesan sebelum kirim!) */
function openWaComposer(studentId, initialMessage = '', contextTitle = 'Kirim Pesan WhatsApp ke Orang Tua') {
  const student = appState.students.find(s => s.id === studentId);
  if (!student) {
    showToast('Data siswa tidak ditemukan.', 'error');
    return;
  }

  const normPhone = normalizeWaNumber(student.parentWa);
  if (!normPhone) {
    showToast(`Nomor WA orang tua ${student.name} belum diisi. Silakan lengkapi di Data Siswa.`, 'error');
    return;
  }

  const p = appState.profile;
  const defaultMsg = initialMessage || `Assalamu'alaikum / Selamat pagi ${student.parentName || 'Bapak/Ibu'},\n\nSaya *${p.teacherName || 'Guru'}* dari *${p.schoolName || 'Sekolah'}* ingin menyampaikan informasi terkait ananda *${student.name}* (Kelas ${student.className || '-'}).\n\n...\n\nTerima kasih atas perhatiannya.`;

  const templates = {
    umum: `Assalamu'alaikum / Selamat pagi ${student.parentName || 'Bapak/Ibu'},\n\nSaya *${p.teacherName || 'Guru'}* dari *${p.schoolName || 'Sekolah'}* ingin menyampaikan informasi terkait ananda *${student.name}* (Kelas ${student.className || '-'}).\n\n[Tulis informasi di sini]\n\nTerima kasih atas perhatian dan kerja sama Bapak/Ibu.`,
    apresiasi: `Assalamu'alaikum / Selamat pagi ${student.parentName || 'Bapak/Ibu'},\n\nSaya *${p.teacherName || 'Guru'}* (${p.schoolName || 'Sekolah'}) ingin menyampaikan apresiasi atas perkembangan dan prestasi positif ananda *${student.name}* (Kelas ${student.className || '-'}) di kelas hari ini.\n\nSemoga terus semangat belajar. Terima kasih atas dukungan Bapak/Ibu di rumah.`,
    tugas: `Assalamu'alaikum / Selamat pagi ${student.parentName || 'Bapak/Ibu'},\n\nSaya *${p.teacherName || 'Guru'}* (${p.schoolName || 'Sekolah'}) menginformasikan bahwa ananda *${student.name}* (Kelas ${student.className || '-'}) memiliki tugas/PR yang perlu segera diselesaikan.\n\nMohon bantuan Bapak/Ibu untuk mengingatkan ananda belajar di rumah. Terima kasih.`,
    panggilan: `Assalamu'alaikum / Selamat pagi ${student.parentName || 'Bapak/Ibu'},\n\nSaya *${p.teacherName || 'Guru'}* dari *${p.schoolName || 'Sekolah'}* mengundang Bapak/Ibu untuk berdiskusi singkat terkait perkembangan belajar ananda *${student.name}* (Kelas ${student.className || '-'}).\n\nMohon informasi waktu luang Bapak/Ibu. Terima kasih.`
  };

  openModal({
    title: contextTitle,
    bodyHtml: `
      <div class="stack" style="gap:12px;">
        <div class="alert alert-success" style="align-items:center;">
          <div>
            <strong>Tujuan:</strong> ${escapeHtml(student.parentName || 'Orang Tua/Wali')} (Wali dari <strong>${escapeHtml(student.name)}</strong> — ${escapeHtml(student.className || '-')})<br/>
            <span class="font-mono" style="font-size:12.5px;">WhatsApp: ${escapeHtml(formatWaDisplay(student.parentWa))}</span>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Pilih Template Cepat (Opsional)</label>
          <div class="row" style="gap:6px;">
            <button type="button" class="btn btn-outline btn-xs" id="tpl-umum">Info Umum</button>
            <button type="button" class="btn btn-outline btn-xs" id="tpl-apresiasi">Apresiasi</button>
            <button type="button" class="btn btn-outline btn-xs" id="tpl-tugas">Pengingat Tugas</button>
            <button type="button" class="btn btn-outline btn-xs" id="tpl-panggilan">Konsultasi Ortu</button>
            <button type="button" class="btn btn-outline btn-xs" id="tpl-rapor">Laporan Lengkap</button>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="wa-message-input">Isi Pesan WhatsApp (Dapat Diedit)</label>
          <textarea id="wa-message-input" class="textarea" rows="8">${escapeHtml(defaultMsg)}</textarea>
          <div class="form-hint">Saat klik "Buka WhatsApp", pesan akan langsung terbuka di aplikasi WhatsApp / WhatsApp Web siap kirim.</div>
        </div>
      </div>
    `,
    footerHtml: `
      <button class="btn btn-outline" onclick="closeModal()">Tutup</button>
      <button id="wa-copy-btn" class="btn btn-outline">Salin Teks</button>
      <button id="wa-send-btn" class="btn btn-wa">${icon('wa')} Buka WhatsApp</button>
    `
  });

  const ta = document.getElementById('wa-message-input');
  document.getElementById('tpl-umum').onclick = () => { ta.value = templates.umum; };
  document.getElementById('tpl-apresiasi').onclick = () => { ta.value = templates.apresiasi; };
  document.getElementById('tpl-tugas').onclick = () => { ta.value = templates.tugas; };
  document.getElementById('tpl-panggilan').onclick = () => { ta.value = templates.panggilan; };
  document.getElementById('tpl-rapor').onclick = () => { ta.value = generateFullReportWaMessage(student); };

  document.getElementById('wa-copy-btn').onclick = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(ta.value).then(() => showToast('Pesan disalin ke clipboard!', 'success'));
    } else {
      ta.select();
      document.execCommand('copy');
      showToast('Pesan disalin!', 'success');
    }
  };

  document.getElementById('wa-send-btn').onclick = () => {
    const url = buildWaLink(student.parentWa, ta.value);
    window.open(url, '_blank', 'noopener,noreferrer');
    showToast(`Membuka WhatsApp ${student.parentName || student.name}...`, 'success');
  };
}

/* Cetak Dokumen A4 Rapi */
function printDocumentHtml(htmlContent) {
  const printArea = document.getElementById('print-area');
  printArea.innerHTML = htmlContent;
  window.print();
}

/* Unduh Dokumen Laporan Belajar sebagai Microsoft Word (.doc) Siap Cetak A4 */
function downloadReportHtmlAsWord(bodyHtml, filename = 'Laporan_Belajar_Siswa.doc') {
  const safeFile = String(filename || 'Laporan_Belajar_Siswa.doc').endsWith('.doc')
    ? filename
    : `${filename}.doc`;

  const wordDoc = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40" lang="id">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(safeFile)}</title>
<!--[if gte mso 9]>
<xml>
  <w:WordDocument>
    <w:View>Print</w:View>
    <w:Zoom>100</w:Zoom>
    <w:DoNotOptimizeForBrowser/>
  </w:WordDocument>
</xml>
<![endif]-->
<style>
  @page Section1 {
    size: 21cm 29.7cm;
    margin: 1.4cm 1.5cm 1.4cm 1.5cm;
  }
  div.Section1 { page: Section1; }
  body {
    font-family: Arial, Calibri, sans-serif;
    font-size: 10.5pt;
    color: #111111;
    line-height: 1.4;
    margin: 0;
  }
  table { border-collapse: collapse; width: 100%; }
  .km-table th, .km-table td {
    border: 1px solid #222222;
    padding: 5px 7px;
    font-size: 9.5pt;
    vertical-align: middle;
  }
  .km-table th {
    background: #f3f4f6;
    font-weight: bold;
    text-align: center;
  }
  .km-att-table { width: 240px; border-collapse: collapse; margin: 12px 0 14px; }
  .km-att-table td { border: 1px solid #222222; padding: 4px 7px; font-size: 9.5pt; }
  .km-note-box {
    border: 1px solid #222222;
    padding: 8px 10px;
    min-height: 44px;
    font-size: 9.5pt;
    font-style: italic;
    font-weight: bold;
    margin-bottom: 18px;
  }
  .kop-word {
    text-align: center;
    border-bottom: 2px solid #111111;
    padding-bottom: 8px;
    margin-bottom: 12px;
  }
  .text-center { text-align: center; }
</style>
</head>
<body>
<div class="Section1">
${bodyHtml}
</div>
</body>
</html>`;

  try {
    const blob = new Blob(['\ufeff' + wordDoc], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeFile;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try { document.body.removeChild(a); } catch (e) {}
      try { URL.revokeObjectURL(url); } catch (e) {}
    }, 150);
    showToast(`Laporan berhasil diunduh sebagai Word (${safeFile})!`, 'success');
    return true;
  } catch (err) {
    showToast(`Gagal menyimpan Word: ${err.message}`, 'error');
    return false;
  }
}

function buildKopSekolahHtml() {
  const p = appState.profile;
  return `
    <div class="kop-surat">
      <h2>${escapeHtml(p.schoolName || 'NAMA SEKOLAH BELUM DIISI')}</h2>
      <p>${escapeHtml(p.schoolAddress || 'Alamat sekolah belum diisi')}${p.schoolNpsn ? ` • NPSN: ${escapeHtml(p.schoolNpsn)}` : ''}</p>
      <p>Tahun Ajaran ${escapeHtml(p.academicYear || '-')} • Semester ${escapeHtml(p.semester || '-')}</p>
    </div>
  `;
}
