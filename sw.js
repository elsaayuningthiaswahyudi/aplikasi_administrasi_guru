/* ============================================================================
   sw.js — Service Worker PWA & Notifikasi Latar Belakang Alarm Jadwal Mengajar
   Menampilkan notifikasi sistem (termasuk saat tab di belakang / PWA terpasang),
   menangani tombol "Buka Absensi" & "Tunda 5 Menit" dari layar kunci HP,
   serta mendukung Periodic Background Sync saat browser mengizinkan.
   ============================================================================ */

const SW_VERSION = 'siadmin-sw-v1';
let swScheduleCache = [];
let swAlarmConfig = { enabled: true, leadMinutes: 0 };
const swFiredKeys = new Set();

self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

function getTodayDayNameIDSW(dateObj = new Date()) {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return days[dateObj.getDay()];
}

function getTodayISOSW(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseMinutesSW(hhmm) {
  const m = String(hhmm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

async function showSwAlarmNotification(slot, leadMinutes = 0, isSnooze = false) {
  const title = isSnooze
    ? `⏰ Pengingat Tunda: ${slot.subject || 'Mengajar'}`
    : (leadMinutes > 0
      ? `⏰ ${leadMinutes} Menit Lagi Mengajar: ${slot.subject || 'Jadwal'}`
      : `🔔 Waktunya Mengajar: ${slot.subject || 'Jadwal'}`);

  const body = `Kelas ${slot.className || '-'} • Jam ${slot.startTime || ''}${slot.endTime ? `–${slot.endTime}` : ''}${slot.room ? ` • ${slot.room}` : ''}${slot.note ? `\n${slot.note}` : ''}`;

  await self.registration.showNotification(title, {
    body,
    icon: './assets/logo-tut-wuri.png',
    badge: './assets/logo-tut-wuri.png',
    tag: `siadmin-alarm-${slot.id || 'slot'}`,
    renotify: true,
    requireInteraction: true,
    vibrate: [300, 150, 300, 150, 450],
    data: {
      slot,
      url: './index.html#attendance'
    },
    actions: [
      { action: 'open_attendance', title: 'Buka Absensi' },
      { action: 'snooze_5', title: 'Tunda 5 Menit' }
    ]
  });
}

async function checkSwBackgroundSchedules() {
  if (!swAlarmConfig || !swAlarmConfig.enabled || !Array.isArray(swScheduleCache) || swScheduleCache.length === 0) {
    return;
  }
  const now = new Date();
  const todayDay = getTodayDayNameIDSW(now);
  const todayIso = getTodayISOSW(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const lead = Number(swAlarmConfig.leadMinutes) || 0;

  for (const slot of swScheduleCache) {
    if (!slot || slot.day !== todayDay || slot.alarmEnabled === false) continue;
    const startMin = parseMinutesSW(slot.startTime);
    if (startMin === null) continue;
    const targetMin = Math.max(0, startMin - lead);
    if (Math.abs(nowMin - targetMin) <= 2) {
      const key = `${todayIso}__${slot.id}__${targetMin}`;
      if (!swFiredKeys.has(key)) {
        swFiredKeys.add(key);
        await showSwAlarmNotification(slot, lead, false);
      }
    }
  }
}

self.addEventListener('message', event => {
  const data = event.data || {};
  if (data.type === 'SYNC_SCHEDULE_ALARMS') {
    swScheduleCache = Array.isArray(data.schedule) ? data.schedule : [];
    swAlarmConfig = data.config || { enabled: true, leadMinutes: 0 };
  } else if (data.type === 'SHOW_ALARM_NOTIFICATION' && data.slot) {
    event.waitUntil(showSwAlarmNotification(data.slot, Number(data.leadMinutes) || 0, Boolean(data.isSnooze)));
  }
});

self.addEventListener('periodicsync', event => {
  if (event.tag === 'siadmin-schedule-alarm-check') {
    event.waitUntil(checkSwBackgroundSchedules());
  }
});

self.addEventListener('notificationclick', event => {
  const notif = event.notification;
  const payload = notif?.data || {};
  const action = event.action;
  notif.close();

  if (action === 'snooze_5' && payload.slot) {
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
        if (clients.length > 0) {
          clients[0].postMessage({ type: 'SW_SNOOZE_ALARM', slot: payload.slot, minutes: 5 });
        }
      })
    );
    return;
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
      for (const client of clients) {
        if ('focus' in client) {
          client.postMessage({ type: 'SW_OPEN_ATTENDANCE' });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('./index.html');
      }
      return undefined;
    })
  );
});
