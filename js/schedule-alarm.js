/* ============================================================================
   schedule-alarm.js — Alarm Jadwal Mengajar Otomatis di Perangkat Guru
   Bunyi bel sekolah / nada alarm tepat sesuai jam mulai mengajar (Web Audio API,
   0 KB file audio), suara pengumuman Bahasa Indonesia, notifikasi perangkat,
   tombol Tunda 5 Menit (Snooze), & Ekspor Kalender HP (.ics) dengan alarm rutin.
   ============================================================================ */

const SCHEDULE_ALARM_STORAGE_KEY = 'siadmin_schedule_alarm_v1';

let memoryAlarmSettings = {
  enabled: true,
  leadMinutes: 0, // 0 = tepat jam mulai mengajar
  soundType: 'bell_school', // 'bell_school' | 'chime_gentle' | 'alarm_ring'
  useVoice: true,
  useBrowserNotif: true
};

let alarmAudioCtx = null;
let alarmCheckInterval = null;
let alarmRingRepeatTimer = null;
let alarmAutoStopTimer = null;
let activeRingingAlarm = null; // { slot, isTest, isSnooze }
let alarmSwRegistration = null;
let deferredPwaInstallPrompt = null;
const firedAlarmKeys = new Set();
const snoozedAlarms = []; // [{ id, triggerMs, slot }]

/* ============================================================================
   SERVICE WORKER (PWA) & SINKRONISASI ALARM LATAR BELAKANG
   ============================================================================ */
async function registerScheduleAlarmServiceWorker() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  if (!window.location || !/^https?:$/i.test(window.location.protocol || '')) return null;
  try {
    const reg = await navigator.serviceWorker.register('./sw.js');
    alarmSwRegistration = reg;
    syncScheduleToServiceWorker();
    // Daftarkan Periodic Background Sync jika didukung browser (Chrome Android / Desktop PWA)
    if ('periodicSync' in reg && navigator.permissions && navigator.permissions.query) {
      try {
        const perm = await navigator.permissions.query({ name: 'periodic-background-sync' });
        if (perm.state === 'granted') {
          await reg.periodicSync.register('siadmin-schedule-alarm-check', { minInterval: 15 * 60 * 1000 });
        }
      } catch (e) {}
    }
    return reg;
  } catch (err) {
    console.warn('Registrasi Service Worker alarm dilewati:', err);
    return null;
  }
}

function syncScheduleToServiceWorker() {
  try {
    const ctrl = navigator?.serviceWorker?.controller || alarmSwRegistration?.active;
    if (!ctrl || !appState) return;
    ctrl.postMessage({
      type: 'SYNC_SCHEDULE_ALARMS',
      schedule: Array.isArray(appState.schedule) ? appState.schedule : [],
      config: getAlarmSettings()
    });
  } catch (e) {}
}

async function installTeacherPwaApp() {
  if (!deferredPwaInstallPrompt) {
    showToast('Untuk memasang di HP: ketuk menu browser (⋮ di Chrome Android atau tombol Bagikan di Safari iPhone) lalu pilih "Tambahkan ke Layar Utama".', 'info');
    return;
  }
  try {
    deferredPwaInstallPrompt.prompt();
    const choice = await deferredPwaInstallPrompt.userChoice;
    deferredPwaInstallPrompt = null;
    if (choice && choice.outcome === 'accepted') {
      showToast('Aplikasi Administrasi Guru berhasil dipasang ke perangkat Anda!', 'success');
    }
    if (typeof renderCurrentView === 'function') renderCurrentView();
  } catch (e) {}
}

function getAlarmSettings() {
  if (typeof isDemoMode === 'function' && isDemoMode()) {
    return { ...memoryAlarmSettings };
  }
  try {
    const raw = localStorage.getItem(SCHEDULE_ALARM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        enabled: parsed.enabled !== false,
        leadMinutes: Number(parsed.leadMinutes) >= 0 ? Number(parsed.leadMinutes) : 0,
        soundType: parsed.soundType || 'bell_school',
        useVoice: parsed.useVoice !== false,
        useBrowserNotif: parsed.useBrowserNotif !== false
      };
    }
  } catch (e) {}
  return { ...memoryAlarmSettings };
}

function saveAlarmSettings(nextSettings) {
  const merged = { ...getAlarmSettings(), ...nextSettings };
  memoryAlarmSettings = merged;
  if (!(typeof isDemoMode === 'function' && isDemoMode())) {
    try {
      localStorage.setItem(SCHEDULE_ALARM_STORAGE_KEY, JSON.stringify(merged));
    } catch (e) {}
  }
  return merged;
}

/* ============================================================================
   WEB AUDIO SYNTHESIZER (BEL SEKOLAH, NADA LEMBUT, ALARM NYARING — ZERO MP3)
   ============================================================================ */
function unlockAlarmAudioContext() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!alarmAudioCtx) {
      alarmAudioCtx = new AudioCtx();
    }
    if (alarmAudioCtx.state === 'suspended') {
      alarmAudioCtx.resume().catch(() => {});
    }
    return alarmAudioCtx;
  } catch (e) {
    return null;
  }
}

function playToneNote(ctx, freq, startOffset, duration, type = 'sine', peakGain = 0.32) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

function playAlarmSoundOnce(soundType = 'bell_school') {
  const ctx = unlockAlarmAudioContext();
  if (!ctx) return;

  if (soundType === 'chime_gentle') {
    // Nada lembut harmonis C5 -> E5 -> G5 -> C6
    playToneNote(ctx, 523.25, 0.0, 0.45, 'sine', 0.25);
    playToneNote(ctx, 659.25, 0.22, 0.45, 'sine', 0.25);
    playToneNote(ctx, 783.99, 0.44, 0.55, 'sine', 0.28);
    playToneNote(ctx, 1046.5, 0.68, 0.85, 'sine', 0.26);
  } else if (soundType === 'alarm_ring') {
    // Alarm digital nyaring 4 ketukan cepat
    for (let i = 0; i < 4; i++) {
      playToneNote(ctx, 880, i * 0.26, 0.16, 'triangle', 0.35);
      playToneNote(ctx, 1174.66, i * 0.26 + 0.08, 0.14, 'triangle', 0.25);
    }
  } else {
    // Bel Sekolah Klasik (Ding-Dong 2x hangat & jelas)
    playToneNote(ctx, 659.25, 0.0, 0.55, 'sine', 0.35);
    playToneNote(ctx, 1318.5, 0.0, 0.35, 'sine', 0.12);
    playToneNote(ctx, 523.25, 0.45, 0.8, 'sine', 0.35);
    playToneNote(ctx, 1046.5, 0.45, 0.45, 'sine', 0.1);

    playToneNote(ctx, 659.25, 1.35, 0.55, 'sine', 0.35);
    playToneNote(ctx, 1318.5, 1.35, 0.35, 'sine', 0.12);
    playToneNote(ctx, 523.25, 1.8, 0.9, 'sine', 0.35);
  }
}

function speakTeachingReminder(slot, leadMinutes = 0) {
  try {
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
    window.speechSynthesis.cancel();
    const prefix = leadMinutes > 0
      ? `Pengingat ${leadMinutes} menit lagi waktunya mengajar`
      : 'Perhatian! Waktunya mulai mengajar';
    const roomPart = slot.room ? `, di ruang ${slot.room}` : '';
    const msg = `${prefix} mata pelajaran ${slot.subject}, kelas ${slot.className}${roomPart}, pukul ${slot.startTime}.`;
    const utter = new SpeechSynthesisUtterance(msg);
    utter.lang = 'id-ID';
    utter.rate = 0.96;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  } catch (e) {}
}

/* ============================================================================
   PEMANTAUAN JADWAL REAL-TIME & PEMICU ALARM
   ============================================================================ */
function parseTimeToMinutes(hhmm) {
  const m = String(hhmm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function getNextTeachingScheduleInfo(now = new Date()) {
  if (!appState || !Array.isArray(appState.schedule)) return null;
  const todayDay = getTodayDayNameID();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const todaySlots = appState.schedule
    .filter(s => s.day === todayDay && s.alarmEnabled !== false && parseTimeToMinutes(s.startTime) !== null)
    .map(s => ({ slot: s, startMin: parseTimeToMinutes(s.startTime) }))
    .sort((a, b) => a.startMin - b.startMin);

  const upcoming = todaySlots.find(x => x.startMin >= nowMinutes);
  if (!upcoming) return { todayCount: todaySlots.length, next: null, diffMinutes: null };

  return {
    todayCount: todaySlots.length,
    next: upcoming.slot,
    diffMinutes: upcoming.startMin - nowMinutes
  };
}

function formatCountdownMinutesID(diffMin) {
  if (diffMin === null || diffMin === undefined) return '';
  if (diffMin <= 0) return 'Sekarang!';
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  if (h > 0 && m > 0) return `${h} jam ${m} menit lagi`;
  if (h > 0) return `${h} jam lagi`;
  return `${m} menit lagi`;
}

function checkScheduleAlarmsNow(now = new Date()) {
  const appShell = document.getElementById('app-shell');
  if (appShell && appShell.classList.contains('hidden')) return;
  if (!appState || !Array.isArray(appState.schedule)) return;

  const cfg = getAlarmSettings();
  if (!cfg.enabled) return;

  const nowMs = now.getTime();

  // 1. Cek alarm tunda (Snooze)
  for (let i = snoozedAlarms.length - 1; i >= 0; i--) {
    if (nowMs >= snoozedAlarms[i].triggerMs) {
      const due = snoozedAlarms.splice(i, 1)[0];
      triggerTeachingAlarm(due.slot, { isSnooze: true, leadMinutes: 0 });
      return;
    }
  }

  // 2. Cek jadwal hari ini berdasarkan jam mulai mengajar - leadMinutes
  const todayIso = getTodayISO();
  const todayDay = getTodayDayNameID();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  for (const slot of appState.schedule) {
    if (!slot || slot.day !== todayDay || slot.alarmEnabled === false) continue;
    const startMin = parseTimeToMinutes(slot.startTime);
    if (startMin === null) continue;

    const targetMin = Math.max(0, startMin - (cfg.leadMinutes || 0));
    if (currentMinutes === targetMin) {
      const fireKey = `${todayIso}__${slot.id}__${targetMin}`;
      if (!firedAlarmKeys.has(fireKey)) {
        firedAlarmKeys.add(fireKey);
        triggerTeachingAlarm(slot, { isTest: false, isSnooze: false, leadMinutes: cfg.leadMinutes || 0 });
        break;
      }
    }
  }
}

function triggerTeachingAlarm(slot, opts = {}) {
  if (!slot) return;
  stopTeachingAlarm(false);

  const cfg = getAlarmSettings();
  const lead = opts.leadMinutes ?? cfg.leadMinutes ?? 0;
  activeRingingAlarm = { slot, isTest: Boolean(opts.isTest), isSnooze: Boolean(opts.isSnooze) };

  // 1. Bunyikan nada alarm (ulang setiap 4 detik hingga dimatikan atau maksimal 40 detik)
  playAlarmSoundOnce(cfg.soundType);
  if (cfg.useVoice) {
    setTimeout(() => {
      if (activeRingingAlarm) speakTeachingReminder(slot, lead);
    }, 1100);
  }
  alarmRingRepeatTimer = setInterval(() => {
    if (!activeRingingAlarm) return;
    playAlarmSoundOnce(cfg.soundType);
  }, 4500);
  alarmAutoStopTimer = setTimeout(() => {
    stopAlarmSoundOnly();
  }, 40000);

  // 2. Getar perangkat (HP Android)
  try {
    if (navigator && typeof navigator.vibrate === 'function') {
      navigator.vibrate([300, 150, 300, 150, 450]);
    }
  } catch (e) {}

  // 3. Notifikasi Native Browser / Service Worker (tampil meski guru membuka tab lain / layar terkunci)
  if (!opts.isTest && cfg.useBrowserNotif && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    const swTarget = navigator?.serviceWorker?.controller || alarmSwRegistration?.active;
    if (swTarget) {
      try {
        swTarget.postMessage({
          type: 'SHOW_ALARM_NOTIFICATION',
          slot,
          leadMinutes: lead,
          isSnooze: Boolean(opts.isSnooze)
        });
      } catch (e) {}
    } else {
      try {
        const notifTitle = lead > 0
          ? `⏰ ${lead} Menit Lagi Mengajar: ${slot.subject}`
          : `🔔 Waktunya Mengajar: ${slot.subject}`;
        const notifBody = `Kelas ${slot.className || '-'} • Jam ${slot.startTime}–${slot.endTime}${slot.room ? ` • ${slot.room}` : ''}${slot.note ? `\n${slot.note}` : ''}`;
        const notif = new Notification(notifTitle, {
          body: notifBody,
          icon: 'assets/logo-tut-wuri.png',
          tag: `siadmin_alarm_${slot.id}`
        });
        notif.onclick = () => {
          try { window.focus(); } catch (e) {}
          notif.close();
        };
      } catch (e) {}
    }
  }

  // 4. Tampilkan Modal Alarm Mencolok di Layar Aplikasi
  showTeachingAlarmModal(slot, opts);
}

function stopAlarmSoundOnly() {
  if (alarmRingRepeatTimer) {
    clearInterval(alarmRingRepeatTimer);
    alarmRingRepeatTimer = null;
  }
  if (alarmAutoStopTimer) {
    clearTimeout(alarmAutoStopTimer);
    alarmAutoStopTimer = null;
  }
  try {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  } catch (e) {}
}

function stopTeachingAlarm(closeDialog = true) {
  stopAlarmSoundOnly();
  activeRingingAlarm = null;
  if (closeDialog && typeof closeModal === 'function') {
    closeModal();
  }
}

function snoozeTeachingAlarm(minutes = 5) {
  if (!activeRingingAlarm || !activeRingingAlarm.slot) {
    stopTeachingAlarm(true);
    return;
  }
  const slot = activeRingingAlarm.slot;
  snoozedAlarms.push({
    id: `snooze_${Date.now()}`,
    triggerMs: Date.now() + minutes * 60000,
    slot
  });
  stopTeachingAlarm(true);
  showToast(`Alarm "${slot.subject} (${slot.className})" ditunda ${minutes} menit.`, 'info');
}

function showTeachingAlarmModal(slot, opts = {}) {
  if (typeof openModal !== 'function') return;
  const lead = opts.leadMinutes || 0;
  const headline = opts.isTest
    ? 'Tes Alarm Jadwal Mengajar'
    : (opts.isSnooze
      ? 'Pengingat Tunda — Waktunya Mengajar!'
      : (lead > 0 ? `Pengingat ${lead} Menit Menuju Jam Mengajar` : 'Waktunya Mulai Mengajar!'));

  openModal({
    title: headline,
    bodyHtml: `
      <div class="alarm-ring-modal">
        <div class="alarm-ring-bell-wrap">${ICONS.bell || ''}</div>
        <div class="alarm-ring-time">${escapeHtml(slot.startTime || '')}${slot.endTime ? ` – ${escapeHtml(slot.endTime)}` : ''}</div>
        <h3 class="alarm-ring-subject">${escapeHtml(slot.subject || 'Jadwal Mengajar')}</h3>
        <div class="alarm-ring-meta">
          <span class="badge badge-teal">Kelas ${escapeHtml(slot.className || '-')}</span>
          ${slot.room ? `<span class="badge badge-indigo">${escapeHtml(slot.room)}</span>` : ''}
          ${slot.period ? `<span class="badge badge-neutral">${escapeHtml(slot.period)}</span>` : ''}
        </div>
        ${slot.note ? `<p class="alarm-ring-note">${escapeHtml(slot.note)}</p>` : ''}
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" onclick="snoozeTeachingAlarm(5)">Tunda 5 Menit</button>
      <button type="button" class="btn btn-outline" onclick="stopTeachingAlarm(true); navigateTo('attendance');">Buka Absensi Kelas</button>
      <button type="button" class="btn btn-primary" onclick="stopTeachingAlarm(true)">Matikan Alarm</button>
    `
  });
}

function startScheduleAlarmWatcher() {
  registerScheduleAlarmServiceWorker();
  syncScheduleToServiceWorker();
  if (alarmCheckInterval) clearInterval(alarmCheckInterval);
  alarmCheckInterval = setInterval(() => {
    checkScheduleAlarmsNow(new Date());
  }, 5000);
}

function stopScheduleAlarmWatcher() {
  if (alarmCheckInterval) {
    clearInterval(alarmCheckInterval);
    alarmCheckInterval = null;
  }
  stopTeachingAlarm(false);
}

/* ============================================================================
   KONTROL UI ALARM DI HALAMAN JADWAL MENGAJAR + EKSPOR KALENDER HP (.ICS)
   ============================================================================ */
async function toggleMasterScheduleAlarm(enabled) {
  unlockAlarmAudioContext();
  const cfg = saveAlarmSettings({ enabled: Boolean(enabled) });

  if (cfg.enabled) {
    if (cfg.useBrowserNotif && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch (e) {}
    }
    playAlarmSoundOnce(cfg.soundType);
    startScheduleAlarmWatcher();
    showToast('Alarm jadwal mengajar AKTIF di perangkat ini! Akan berbunyi otomatis sesuai jam mulai mengajar.', 'success');
  } else {
    stopTeachingAlarm(false);
    showToast('Alarm jadwal mengajar dinonaktifkan di perangkat ini.', 'info');
  }
  if (typeof renderCurrentView === 'function') renderCurrentView();
}

function updateScheduleAlarmSetting(field, value) {
  unlockAlarmAudioContext();
  const next = {};
  if (field === 'leadMinutes') next.leadMinutes = Number(value) || 0;
  else if (field === 'soundType') next.soundType = String(value || 'bell_school');
  else if (field === 'useVoice') next.useVoice = Boolean(value);
  else if (field === 'useBrowserNotif') next.useBrowserNotif = Boolean(value);
  saveAlarmSettings(next);
  syncScheduleToServiceWorker();

  if (field === 'soundType') {
    playAlarmSoundOnce(next.soundType);
  }
  if (field === 'useBrowserNotif' && next.useBrowserNotif && typeof Notification !== 'undefined' && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }
  if (typeof renderCurrentView === 'function') renderCurrentView();
}

function testScheduleAlarmNow() {
  unlockAlarmAudioContext();
  const nextInfo = getNextTeachingScheduleInfo();
  const sampleSlot = nextInfo?.next || appState?.schedule?.[0] || {
    id: 'test_slot',
    day: getTodayDayNameID(),
    period: 'Jam 1–2',
    startTime: '07:30',
    endTime: '08:50',
    className: 'VII-A',
    subject: appState?.profile?.mainSubject || 'Matematika',
    room: 'Ruang 7A',
    note: 'Tes bunyi alarm jadwal mengajar'
  };
  triggerTeachingAlarm(sampleSlot, { isTest: true, leadMinutes: getAlarmSettings().leadMinutes });
}

function toggleSlotAlarm(slotId) {
  const slot = (appState.schedule || []).find(s => s.id === slotId);
  if (!slot) return;
  slot.alarmEnabled = slot.alarmEnabled === false ? true : false;
  saveState();
  syncScheduleToServiceWorker();
  showToast(
    slot.alarmEnabled
      ? `Alarm untuk ${slot.subject} (${slot.day} ${slot.startTime}) diaktifkan.`
      : `Alarm untuk ${slot.subject} (${slot.day} ${slot.startTime}) dimatikan.`,
    'info'
  );
  if (typeof renderCurrentView === 'function') renderCurrentView();
}

function buildGoogleCalendarRecurringUrl(slot) {
  const dayToByDay = { Senin: 'MO', Selasa: 'TU', Rabu: 'WE', Kamis: 'TH', Jumat: 'FR', Sabtu: 'SA' };
  const dayToJs = { Minggu: 0, Senin: 1, Selasa: 2, Rabu: 3, Kamis: 4, Jumat: 5, Sabtu: 6 };
  const pad2 = n => String(n).padStart(2, '0');
  const fmt = d => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}00`;

  const now = new Date();
  const targetDow = dayToJs[slot.day] ?? 1;
  const diffDays = (targetDow - now.getDay() + 7) % 7;
  const startMin = parseTimeToMinutes(slot.startTime) || 450;
  const endMin = parseTimeToMinutes(slot.endTime) || (startMin + 80);

  const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffDays, Math.floor(startMin / 60), startMin % 60, 0);
  const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffDays, Math.floor(endMin / 60), endMin % 60, 0);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Mengajar: ${slot.subject} (${slot.className || '-'})`,
    dates: `${fmt(startDate)}/${fmt(endDate)}`,
    recur: `RRULE:FREQ=WEEKLY;BYDAY=${dayToByDay[slot.day] || 'MO'}`,
    location: slot.room || appState?.profile?.schoolName || 'Sekolah',
    details: `${slot.period ? slot.period + ' • ' : ''}${slot.note || 'Alarm jadwal mengajar dari Aplikasi Administrasi Guru'}`
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function openBackgroundAlarmSetupModal() {
  const activeSlots = (appState.schedule || []).filter(s => s.alarmEnabled !== false && parseTimeToMinutes(s.startTime) !== null);
  const notifPerm = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';

  openModal({
    title: 'Aktifkan Alarm Tetap Hidup Walau Web Ditutup',
    wide: true,
    bodyHtml: `
      <div class="stack" style="gap:14px;">
        <div class="alert alert-info" style="font-size:12.5px;">
          <div>
            <strong>Agar alarm berbunyi keras di HP/Laptop meski web aplikasi sudah ditutup atau layar mati:</strong>
            pasang jadwal mengajar Anda ke <strong>Alarm Kalender Perangkat (.ics)</strong> sekali saja — sistem kalender bawaan HP (Android / iPhone / Mac / Windows) akan otomatis membunyikan alarm rutin setiap minggu sesuai jam mulai mengajar Anda!
          </div>
        </div>

        <!-- Langkah 1: Pasang Semua Jadwal Sekaligus via .ICS -->
        <div class="bg-alarm-option-card primary">
          <div class="bg-alarm-option-head">
            <div>
              <span class="badge badge-teal" style="margin-bottom:5px;">Paling Direkomendasikan • 100% Bunyi Walau Web Ditutup &amp; Offline</span>
              <h4 style="margin:0;font-size:15px;">1. Pasang Semua Jadwal ke Alarm Kalender HP / Laptop (.ics)</h4>
              <p class="text-muted" style="margin:4px 0 0;font-size:12.5px;">
                Sekali unduh &amp; buka file <code>.ics</code>, seluruh <strong>${activeSlots.length} sesi jadwal mengajar mingguan</strong> Anda otomatis masuk ke Kalender bawaan HP (Google Calendar / Apple Calendar) lengkap dengan alarm rutin setiap minggu.
              </p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" onclick="exportScheduleToCalendarIcs()">
              ${icon('calendar')} Unduh &amp; Pasang Semua (${activeSlots.length} Jadwal)
            </button>
          </div>
        </div>

        <!-- Langkah 2: Install Aplikasi PWA & Notifikasi Latar Belakang -->
        <div class="bg-alarm-option-card">
          <div class="bg-alarm-option-head">
            <div>
              <h4 style="margin:0;font-size:14.5px;">2. Pasang Aplikasi ke Layar Utama HP (PWA) &amp; Izin Notifikasi</h4>
              <p class="text-muted" style="margin:4px 0 0;font-size:12.5px;">
                Memasang aplikasi ke layar utama HP dan mengizinkan notifikasi memungkinkan Service Worker menampilkan pengingat sistem beserta tombol <em>Buka Absensi</em> &amp; <em>Tunda 5 Menit</em>.
              </p>
            </div>
            <div class="row" style="gap:8px;flex-wrap:wrap;">
              ${notifPerm !== 'granted' && notifPerm !== 'unsupported' ? `
                <button type="button" class="btn btn-outline btn-sm" onclick="Notification.requestPermission().then(()=>{ syncScheduleToServiceWorker(); openBackgroundAlarmSetupModal(); })">
                  ${icon('bell')} Izinkan Notifikasi
                </button>
              ` : `<span class="badge badge-success">Notifikasi Aktif ✓</span>`}
              <button type="button" class="btn btn-outline btn-sm" onclick="installTeacherPwaApp()">
                ${icon('download')} Pasang Aplikasi ke HP
              </button>
            </div>
          </div>
        </div>

        <!-- Langkah 3: Tambah Langsung ke Google Calendar Per Sesi -->
        ${activeSlots.length > 0 ? `
          <div class="bg-alarm-option-card">
            <h4 style="margin:0 0 8px;font-size:14.5px;">3. Atau Klik Langsung ke Google Calendar Per Jadwal</h4>
            <div class="bg-alarm-gcal-list">
              ${activeSlots.map(slot => `
                <div class="bg-alarm-gcal-row">
                  <div>
                    <strong>${escapeHtml(slot.day)}, ${escapeHtml(slot.startTime)}–${escapeHtml(slot.endTime)}</strong>
                    <span> • ${escapeHtml(slot.subject)} (Kelas ${escapeHtml(slot.className || '-')}${slot.room ? `, ${escapeHtml(slot.room)}` : ''})</span>
                  </div>
                  <a href="${escapeHtml(buildGoogleCalendarRecurringUrl(slot))}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">
                    + Google Calendar
                  </a>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-primary" onclick="closeModal()">Selesai</button>
    `
  });
}

/* Ekspor Jadwal Mingguan ke File Kalender HP (.ics) dengan Alarm Rutin Bawaan Perangkat */
function exportScheduleToCalendarIcs() {
  const slots = (appState.schedule || []).filter(s => s.alarmEnabled !== false && parseTimeToMinutes(s.startTime) !== null);
  if (slots.length === 0) {
    showToast('Belum ada jadwal mengajar aktif untuk dimasukkan ke Kalender HP.', 'warning');
    return;
  }

  const cfg = getAlarmSettings();
  const lead = cfg.leadMinutes || 0;
  const dayToByDay = { Senin: 'MO', Selasa: 'TU', Rabu: 'WE', Kamis: 'TH', Jumat: 'FR', Sabtu: 'SA' };
  const dayToJs = { Minggu: 0, Senin: 1, Selasa: 2, Rabu: 3, Kamis: 4, Jumat: 5, Sabtu: 6 };

  const pad2 = n => String(n).padStart(2, '0');
  const formatIcsLocal = d =>
    `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}00`;

  const now = new Date();
  const events = slots.map(slot => {
    const targetDow = dayToJs[slot.day] ?? 1;
    const diffDays = (targetDow - now.getDay() + 7) % 7;
    const startMin = parseTimeToMinutes(slot.startTime) || 450;
    const endMin = parseTimeToMinutes(slot.endTime) || (startMin + 80);

    const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffDays, Math.floor(startMin / 60), startMin % 60, 0);
    const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffDays, Math.floor(endMin / 60), endMin % 60, 0);
    const byDay = dayToByDay[slot.day] || 'MO';
    const summary = `Mengajar: ${slot.subject} (${slot.className || '-'})`;
    const location = slot.room || appState?.profile?.schoolName || 'Sekolah';
    const desc = `${slot.period ? slot.period + ' - ' : ''}${slot.note || 'Jadwal mengajar Aplikasi Administrasi Guru'}`;

    return [
      'BEGIN:VEVENT',
      `UID:siadmin-${slot.id}@aplikasi-administrasi-guru`,
      `DTSTAMP:${formatIcsLocal(now)}`,
      `DTSTART:${formatIcsLocal(startDate)}`,
      `DTEND:${formatIcsLocal(endDate)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
      `SUMMARY:${summary.replace(/[,;\\]/g, ' ')}`,
      `LOCATION:${location.replace(/[,;\\]/g, ' ')}`,
      `DESCRIPTION:${desc.replace(/[,;\\]/g, ' ')}`,
      'BEGIN:VALARM',
      `TRIGGER:-PT${lead}M`,
      'ACTION:DISPLAY',
      `DESCRIPTION:Waktunya mengajar ${slot.subject} di kelas ${slot.className || '-'}`,
      'END:VALARM',
      ...(lead > 0 ? [
        'BEGIN:VALARM',
        'TRIGGER:-PT0M',
        'ACTION:DISPLAY',
        `DESCRIPTION:Bel masuk! Mulai mengajar ${slot.subject} di kelas ${slot.className || '-'} sekarang`,
        'END:VALARM'
      ] : []),
      'END:VEVENT'
    ].join('\r\n');
  });

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Aplikasi Administrasi Guru//Jadwal Mengajar//ID',
    'CALSCALE:GREGORIAN',
    ...events,
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Alarm_Jadwal_Mengajar_Guru.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  showToast('File kalender alarm (.ics) diunduh! Buka file ini di HP/Laptop agar alarm tetap berbunyi meski browser ditutup.', 'success');
}

function renderScheduleAlarmPanel() {
  const cfg = getAlarmSettings();
  const nextInfo = getNextTeachingScheduleInfo();
  const notifState = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';

  let nextTextHtml = '<span class="text-muted">Tidak ada jadwal mengajar tersisa untuk hari ini.</span>';
  if (nextInfo && nextInfo.next) {
    const s = nextInfo.next;
    const countdown = formatCountdownMinutesID(nextInfo.diffMinutes);
    nextTextHtml = `
      Jadwal berikutnya hari ini: <strong>${escapeHtml(s.startTime)} — ${escapeHtml(s.subject)}</strong>
      (Kelas ${escapeHtml(s.className)}${s.room ? `, ${escapeHtml(s.room)}` : ''})
      <span class="badge badge-teal" style="margin-left:6px;">${escapeHtml(countdown)}</span>
    `;
  }

  return `
    <div class="card alarm-control-card ${cfg.enabled ? 'is-on' : 'is-off'}">
      <div class="card-body">
        <div class="alarm-panel-top">
          <div class="alarm-panel-title-wrap">
            <div class="alarm-icon-badge ${cfg.enabled ? 'active' : ''}">${cfg.enabled ? ICONS.bell : ICONS.bellOff}</div>
            <div>
              <div class="row" style="gap:8px;">
                <h4 style="margin:0;font-size:15px;">Alarm Jadwal Mengajar di Perangkat Ini</h4>
                <span class="badge ${cfg.enabled ? 'badge-success' : 'badge-neutral'}">${cfg.enabled ? 'Alarm Aktif' : 'Nonaktif'}</span>
              </div>
              <div class="alarm-next-line">${nextTextHtml}</div>
            </div>
          </div>

          <div class="row" style="gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn ${cfg.enabled ? 'btn-outline' : 'btn-primary'} btn-sm" onclick="toggleMasterScheduleAlarm(${!cfg.enabled})">
              ${cfg.enabled ? icon('bellOff') : icon('bell')} ${cfg.enabled ? 'Matikan Alarm' : 'Aktifkan Alarm'}
            </button>
            <button type="button" class="btn btn-outline btn-sm" onclick="testScheduleAlarmNow()">
              ${icon('volume')} Tes Bunyi
            </button>
            <button type="button" class="btn btn-primary btn-sm" onclick="openBackgroundAlarmSetupModal()">
              ${icon('calendar')} Alarm Walau Web Ditutup
            </button>
          </div>
        </div>

        <div class="alarm-settings-row">
          <div class="alarm-setting-item">
            <label for="alarm-lead-select">Bunyi Alarm:</label>
            <select id="alarm-lead-select" class="select select-sm" style="width:auto;" onchange="updateScheduleAlarmSetting('leadMinutes', this.value)">
              <option value="0" ${cfg.leadMinutes === 0 ? 'selected' : ''}>Tepat pada jam mulai mengajar</option>
              <option value="5" ${cfg.leadMinutes === 5 ? 'selected' : ''}>5 menit sebelum jam mulai</option>
              <option value="10" ${cfg.leadMinutes === 10 ? 'selected' : ''}>10 menit sebelum jam mulai</option>
              <option value="15" ${cfg.leadMinutes === 15 ? 'selected' : ''}>15 menit sebelum jam mulai</option>
            </select>
          </div>

          <div class="alarm-setting-item">
            <label for="alarm-sound-select">Nada Dering:</label>
            <select id="alarm-sound-select" class="select select-sm" style="width:auto;" onchange="updateScheduleAlarmSetting('soundType', this.value)">
              <option value="bell_school" ${cfg.soundType === 'bell_school' ? 'selected' : ''}>Bel Sekolah (Ding-Dong)</option>
              <option value="chime_gentle" ${cfg.soundType === 'chime_gentle' ? 'selected' : ''}>Nada Lembut Modern</option>
              <option value="alarm_ring" ${cfg.soundType === 'alarm_ring' ? 'selected' : ''}>Alarm Nyaring</option>
            </select>
          </div>

          <label class="alarm-check-toggle">
            <input type="checkbox" ${cfg.useVoice ? 'checked' : ''} onchange="updateScheduleAlarmSetting('useVoice', this.checked)" />
            <span>Suara Pengumuman (Bahasa Indonesia)</span>
          </label>

          ${notifState === 'default' ? `
            <button type="button" class="btn btn-outline btn-xs" onclick="Notification.requestPermission().then(()=>renderCurrentView())">
              Izinkan Notifikasi Perangkat
            </button>
          ` : notifState === 'granted' ? `
            <span class="form-hint" style="color:var(--success);font-weight:600;">Notifikasi perangkat diizinkan ✓</span>
          ` : ''}
        </div>
      </div>
    </div>
  `;
}

// Buka kunci audio otomatis pada interaksi klik pertama guru + dengarkan event PWA & Service Worker
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('pointerdown', () => {
    if (getAlarmSettings().enabled) unlockAlarmAudioContext();
  }, { once: true });

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPwaInstallPrompt = e;
  });

  if (typeof navigator !== 'undefined' && navigator.serviceWorker && typeof navigator.serviceWorker.addEventListener === 'function') {
    navigator.serviceWorker.addEventListener('message', ev => {
      const msg = ev.data || {};
      if (msg.type === 'SW_SNOOZE_ALARM' && msg.slot) {
        snoozedAlarms.push({
          id: `sw_snooze_${Date.now()}`,
          triggerMs: Date.now() + (Number(msg.minutes) || 5) * 60000,
          slot: msg.slot
        });
        showToast(`Alarm "${msg.slot.subject}" ditunda ${msg.minutes || 5} menit.`, 'info');
      } else if (msg.type === 'SW_OPEN_ATTENDANCE' && typeof navigateTo === 'function') {
        stopTeachingAlarm(true);
        navigateTo('attendance');
      }
    });
  }
}
