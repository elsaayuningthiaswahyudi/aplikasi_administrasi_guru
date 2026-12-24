/* ============================================================================
   face-attendance.js — Absensi Scan Wajah Siswa Berbasis Browser (face-api.js)
   100% client-side, model AI dimuat on-demand dari CDN (0 MB di Git / Vercel)
   ============================================================================ */

const FACE_API_CDN_SCRIPTS = [
  'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.14/dist/face-api.js',
  'https://unpkg.com/@vladmandic/face-api@1.7.14/dist/face-api.js'
];

const FACE_API_MODEL_URLS = [
  'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.14/model',
  'https://unpkg.com/@vladmandic/face-api@1.7.14/model'
];

window.faceScanState = {
  scriptLoaded: false,
  modelsLoaded: false,
  loading: false,
  running: false,
  facingMode: 'user', // 'user' (depan) | 'environment' (belakang)
  cutoffTime: '07:30', // Lewat jam ini otomatis tercatat Terlambat (T)
  threshold: 0.52, // Batas jarak Euclidean (semakin kecil semakin ketat)
  stream: null,
  loopTimer: null,
  matcher: null,
  matchedCount: 0,
  statusText: 'Kamera belum aktif. Klik "Mulai Scan Wajah" untuk memulai.',
  statusTone: 'neutral', // 'neutral' | 'loading' | 'active' | 'success' | 'error'
  recentCooldown: {}, // { studentId: timestampMs }
  recentLogs: [], // [{ studentId, name, className, time, status, confidence }]
  studentCamStream: null
};

/* Bunyi konfirmasi halus saat wajah dikenali (Web Audio API, tanpa file MP3) */
function playFaceScanSuccessBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1175, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.23);
  } catch (e) {}
}

function setFaceScanStatus(text, tone = 'neutral') {
  window.faceScanState.statusText = text;
  window.faceScanState.statusTone = tone;
  const badge = document.getElementById('face-scan-status-pill');
  if (badge) {
    badge.className = `face-status-pill tone-${tone}`;
    badge.textContent = text;
  }
}

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-face-src="${src}"]`);
    if (existing) {
      if (window.faceapi) return resolve();
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Gagal memuat ' + src)), { once: true });
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.dataset.faceSrc = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Gagal memuat ' + src));
    document.head.appendChild(s);
  });
}

async function ensureFaceApiLoaded() {
  if (window.faceScanState.modelsLoaded && window.faceapi) return true;
  if (window.faceScanState.loading) return false;
  window.faceScanState.loading = true;

  try {
    if (!window.faceapi) {
      setFaceScanStatus('Memuat library AI pengenalan wajah...', 'loading');
      let loaded = false;
      for (const url of FACE_API_CDN_SCRIPTS) {
        try {
          await loadScriptOnce(url);
          if (window.faceapi) {
            loaded = true;
            break;
          }
        } catch (err) {
          console.warn(err);
        }
      }
      if (!loaded || !window.faceapi) {
        throw new Error('Gagal memuat library face-api.js. Pastikan perangkat terhubung ke internet.');
      }
      window.faceScanState.scriptLoaded = true;
    }

    setFaceScanStatus('Mengunduh model AI wajah (~5 MB, sekali saja)...', 'loading');
    let modelOk = false;
    for (const modelUrl of FACE_API_MODEL_URLS) {
      try {
        await Promise.all([
          window.faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl),
          window.faceapi.nets.faceLandmark68TinyNet.loadFromUri(modelUrl),
          window.faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl)
        ]);
        modelOk = true;
        break;
      } catch (err) {
        console.warn('Model CDN fallback:', modelUrl, err);
      }
    }
    if (!modelOk) {
      throw new Error('Gagal memuat model AI wajah dari CDN. Periksa koneksi internet Anda.');
    }

    window.faceScanState.modelsLoaded = true;
    return true;
  } finally {
    window.faceScanState.loading = false;
  }
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal membaca foto siswa'));
    img.src = src;
  });
}

async function extractDescriptorFromDataUrl(dataUrl) {
  if (!window.faceapi || !dataUrl) return null;
  const img = await loadImageElement(dataUrl);
  const det = await window.faceapi
    .detectSingleFace(img, new window.faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.35 }))
    .withFaceLandmarks(true)
    .withFaceDescriptor();
  if (!det || !det.descriptor) return null;
  return Array.from(det.descriptor).map(n => Math.round(n * 10000) / 10000);
}

async function buildClassFaceMatcher(classFilter) {
  const candidates = appState.students.filter(s =>
    (classFilter === 'ALL' || s.className === classFilter) && s.photo
  );

  if (candidates.length === 0) {
    return { matcher: null, readyCount: 0, totalWithPhoto: 0, failedNames: [] };
  }

  const labeledDescriptors = [];
  const failedNames = [];
  let changed = false;

  for (let i = 0; i < candidates.length; i++) {
    const stu = candidates[i];
    setFaceScanStatus(`Menyiapkan data wajah siswa (${i + 1}/${candidates.length})...`, 'loading');
    let descArr = Array.isArray(stu.faceDescriptor) && stu.faceDescriptor.length === 128
      ? stu.faceDescriptor
      : null;

    if (!descArr) {
      try {
        descArr = await extractDescriptorFromDataUrl(stu.photo);
        if (descArr) {
          stu.faceDescriptor = descArr;
          changed = true;
        } else {
          failedNames.push(stu.name);
        }
      } catch (err) {
        console.warn('Gagal ekstrak wajah:', stu.name, err);
        failedNames.push(stu.name);
      }
    }

    if (descArr) {
      labeledDescriptors.push(
        new window.faceapi.LabeledFaceDescriptors(stu.id, [new Float32Array(descArr)])
      );
    }
  }

  if (changed) saveState(false);

  if (labeledDescriptors.length === 0) {
    return { matcher: null, readyCount: 0, totalWithPhoto: candidates.length, failedNames };
  }

  const matcher = new window.faceapi.FaceMatcher(labeledDescriptors, window.faceScanState.threshold);
  return {
    matcher,
    readyCount: labeledDescriptors.length,
    totalWithPhoto: candidates.length,
    failedNames
  };
}

async function startFaceScanner() {
  if (window.faceScanState.running) return;

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast('Browser atau perangkat ini tidak mendukung akses kamera (pastikan situs dibuka melalui HTTPS).', 'error');
    setFaceScanStatus('Kamera tidak tersedia (gunakan HTTPS atau browser modern).', 'error');
    return;
  }

  const st = window.attendanceViewState;
  const studentsWithPhoto = appState.students.filter(s =>
    (st.className === 'ALL' || s.className === st.className) && s.photo
  );
  if (studentsWithPhoto.length === 0) {
    showToast('Belum ada siswa dengan Foto Profil di kelas ini. Upload foto siswa terlebih dahulu di menu Data Siswa.', 'error');
    setFaceScanStatus('Belum ada foto referensi siswa di kelas ini.', 'error');
    return;
  }

  try {
    const ok = await ensureFaceApiLoaded();
    if (!ok) return;

    const built = await buildClassFaceMatcher(st.className);
    if (!built.matcher) {
      showToast('Wajah tidak terdeteksi pada foto profil siswa. Gunakan foto wajah yang terang dan menghadap depan.', 'error');
      setFaceScanStatus('Wajah tidak terbaca pada foto profil siswa.', 'error');
      return;
    }

    if (built.failedNames.length > 0) {
      showToast(`${built.readyCount} wajah siap. Foto kurang jelas pada: ${built.failedNames.slice(0, 3).join(', ')}`, 'info');
    }

    window.faceScanState.matcher = built.matcher;
    window.faceScanState.matchedCount = built.readyCount;

    setFaceScanStatus('Membuka kamera perangkat...', 'loading');
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: window.faceScanState.facingMode,
        width: { ideal: 640 },
        height: { ideal: 480 }
      },
      audio: false
    });

    window.faceScanState.stream = stream;
    window.faceScanState.running = true;

    const video = document.getElementById('face-scan-video');
    if (video) {
      video.srcObject = stream;
      await video.play();
    }

    updateFaceScanControlButtons();
    setFaceScanStatus(`Memindai aktif (${built.readyCount} wajah siswa siap)`, 'active');
    runFaceScanLoop();
  } catch (err) {
    console.error('Face scan start error:', err);
    stopFaceScanner(false);
    const msg = err?.name === 'NotAllowedError'
      ? 'Izin kamera ditolak. Mohon izinkan akses kamera pada browser Anda.'
      : (err?.message || 'Gagal mengaktifkan kamera.');
    setFaceScanStatus(msg, 'error');
    showToast(msg, 'error');
  }
}

function stopFaceScanner(resetStatus = true) {
  if (window.faceScanState.loopTimer) {
    clearTimeout(window.faceScanState.loopTimer);
    window.faceScanState.loopTimer = null;
  }
  if (window.faceScanState.stream) {
    window.faceScanState.stream.getTracks().forEach(t => {
      try { t.stop(); } catch (e) {}
    });
    window.faceScanState.stream = null;
  }
  window.faceScanState.running = false;

  const video = document.getElementById('face-scan-video');
  if (video) video.srcObject = null;
  const overlay = document.getElementById('face-scan-overlay');
  if (overlay) {
    const ctx = overlay.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, overlay.width, overlay.height);
  }
  updateFaceScanControlButtons();
  if (resetStatus) {
    setFaceScanStatus('Kamera dihentikan. Klik "Mulai Scan Wajah" untuk memindai lagi.', 'neutral');
  }
}

async function switchFaceCamera() {
  window.faceScanState.facingMode = window.faceScanState.facingMode === 'user' ? 'environment' : 'user';
  const label = window.faceScanState.facingMode === 'user' ? 'Kamera Depan' : 'Kamera Belakang';
  const wasRunning = window.faceScanState.running;
  if (wasRunning) {
    stopFaceScanner(false);
    await startFaceScanner();
  }
  showToast(`Beralih ke ${label}.`, 'info');
  updateFaceScanControlButtons();
}

async function refreshFaceDescriptorsAndRestart() {
  const st = window.attendanceViewState;
  appState.students.forEach(s => {
    if (st.className === 'ALL' || s.className === st.className) {
      delete s.faceDescriptor;
    }
  });
  const wasRunning = window.faceScanState.running;
  if (wasRunning) {
    stopFaceScanner(false);
    await startFaceScanner();
  } else {
    showToast('Cache data wajah dibersihkan. Akan dipindai ulang saat kamera dimulai.', 'info');
  }
}

function updateFaceScanControlButtons() {
  const startBtn = document.getElementById('face-start-btn');
  const stopBtn = document.getElementById('face-stop-btn');
  const camBtn = document.getElementById('face-switch-btn');
  const placeholder = document.getElementById('face-camera-placeholder');
  const running = window.faceScanState.running;

  if (startBtn) startBtn.classList.toggle('hidden', running);
  if (stopBtn) stopBtn.classList.toggle('hidden', !running);
  if (placeholder) placeholder.classList.toggle('hidden', running);
  if (camBtn) {
    const modeLabel = window.faceScanState.facingMode === 'user' ? 'Depan' : 'Belakang';
    camBtn.innerHTML = `${icon('camera')} Kamera: ${modeLabel}`;
  }
}

function getCurrentTimeHHMM() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function recordFaceAttendanceMatch(studentId, confidencePct) {
  const nowMs = Date.now();
  const lastMs = window.faceScanState.recentCooldown[studentId] || 0;
  if (nowMs - lastMs < 4500) return; // Cooldown 4,5 detik agar tidak dobel
  window.faceScanState.recentCooldown[studentId] = nowMs;

  const stu = appState.students.find(s => s.id === studentId);
  if (!stu) return;

  const st = window.attendanceViewState;
  const dateIso = st.date || getTodayISO();
  const timeStr = getCurrentTimeHHMM();
  const cutoff = window.faceScanState.cutoffTime || '07:30';
  const isLate = cutoff && timeStr > cutoff;
  const statusCode = isLate ? 'T' : 'H';

  if (!appState.attendance[dateIso]) appState.attendance[dateIso] = {};
  const existing = appState.attendance[dateIso][studentId];
  const alreadyPresent = existing && (existing.status === 'H' || existing.status === 'T');

  if (!alreadyPresent) {
    appState.attendance[dateIso][studentId] = {
      status: statusCode,
      note: isLate
        ? `Scan wajah pukul ${timeStr} (Terlambat > ${cutoff})`
        : `Scan wajah pukul ${timeStr}`
    };
    saveState();
    playFaceScanSuccessBeep();

    window.faceScanState.recentLogs.unshift({
      studentId: stu.id,
      name: stu.name,
      className: stu.className,
      photo: stu.photo || '',
      date: dateIso,
      time: timeStr,
      status: statusCode,
      confidence: confidencePct
    });
    if (window.faceScanState.recentLogs.length > 20) {
      window.faceScanState.recentLogs.length = 20;
    }

    showToast(
      `${stu.name} tercatat ${isLate ? 'Terlambat' : 'Hadir'} (${timeStr}) • Cocok ${confidencePct}%`,
      isLate ? 'info' : 'success'
    );
    setFaceScanStatus(`Berhasil: ${stu.name} (${isLate ? 'Terlambat' : 'Hadir'} ${timeStr})`, 'success');
    refreshFaceScanSidePanel();
  } else {
    setFaceScanStatus(`Sudah absen: ${stu.name} (${ATTENDANCE_STATUS[existing.status]?.label || existing.status})`, 'active');
  }
}

async function runFaceScanLoop() {
  if (!window.faceScanState.running) return;
  const video = document.getElementById('face-scan-video');
  const overlay = document.getElementById('face-scan-overlay');
  if (!video || !overlay || !window.faceapi || !window.faceScanState.matcher) {
    stopFaceScanner(false);
    return;
  }

  try {
    if (video.readyState >= 2 && video.videoWidth > 0) {
      const displayW = video.clientWidth || video.videoWidth;
      const displayH = video.clientHeight || video.videoHeight;
      if (overlay.width !== displayW || overlay.height !== displayH) {
        overlay.width = displayW;
        overlay.height = displayH;
      }

      const detections = await window.faceapi
        .detectAllFaces(video, new window.faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.45 }))
        .withFaceLandmarks(true)
        .withFaceDescriptors();

      const ctx = overlay.getContext('2d');
      ctx.clearRect(0, 0, overlay.width, overlay.height);

      const scaleX = displayW / video.videoWidth;
      const scaleY = displayH / video.videoHeight;

      detections.forEach(det => {
        const box = det.detection.box;
        const x = box.x * scaleX;
        const y = box.y * scaleY;
        const w = box.width * scaleX;
        const h = box.height * scaleY;

        const match = window.faceScanState.matcher.findBestMatch(det.descriptor);
        const isKnown = match && match.label !== 'unknown';
        const confidencePct = Math.max(0, Math.min(99, Math.round((1 - (match?.distance || 1)) * 100)));
        const stu = isKnown ? appState.students.find(s => s.id === match.label) : null;

        ctx.lineWidth = 3;
        ctx.strokeStyle = isKnown ? '#10b981' : '#f59e0b';
        ctx.strokeRect(x, y, w, h);

        const labelText = stu ? `${stu.name} (${confidencePct}%)` : 'Wajah belum dikenali';
        ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
        const textW = ctx.measureText(labelText).width;
        const pillY = Math.max(22, y - 8);
        ctx.fillStyle = isKnown ? 'rgba(15, 118, 110, 0.92)' : 'rgba(180, 83, 9, 0.9)';
        ctx.fillRect(x, pillY - 20, textW + 16, 24);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(labelText, x + 8, pillY - 4);

        if (stu) {
          recordFaceAttendanceMatch(stu.id, confidencePct);
        }
      });
    }
  } catch (err) {
    console.warn('Face scan loop frame error:', err);
  }

  if (window.faceScanState.running) {
    window.faceScanState.loopTimer = setTimeout(runFaceScanLoop, 420);
  }
}

function refreshFaceScanSidePanel() {
  const panel = document.getElementById('face-scan-side-panel');
  if (panel) {
    panel.innerHTML = renderFaceScanSidePanelContent();
  }
}

function renderFaceScanSidePanelContent() {
  const st = window.attendanceViewState;
  const dateMap = appState.attendance[st.date] || {};
  const classStudents = appState.students.filter(s => st.className === 'ALL' || s.className === st.className);
  const withPhoto = classStudents.filter(s => !!s.photo);
  const withoutPhoto = classStudents.filter(s => !s.photo);
  const presentToday = classStudents.filter(s => {
    const code = dateMap[s.id]?.status;
    return code === 'H' || code === 'T';
  });
  const pendingToday = classStudents.filter(s => {
    const code = dateMap[s.id]?.status;
    return !code || (code !== 'H' && code !== 'T');
  });

  const logsForDate = window.faceScanState.recentLogs.filter(l => l.date === st.date);

  return `
    <!-- Kesiapan Foto Siswa -->
    <div class="face-readiness-box">
      <div class="row-between" style="margin-bottom:6px;">
        <strong>Kesiapan Foto Wajah</strong>
        <span class="badge ${withPhoto.length > 0 ? 'badge-teal' : 'badge-warning'}">${withPhoto.length} / ${classStudents.length} Siswa</span>
      </div>
      <div class="text-muted" style="font-size:12px;line-height:1.5;">
        ${withPhoto.length === 0
          ? 'Belum ada foto profil siswa di kelas ini. Upload atau ambil foto siswa dari kamera di menu <strong>Data Siswa</strong>.'
          : withoutPhoto.length > 0
            ? `${withPhoto.length} siswa siap discan. ${withoutPhoto.length} siswa belum memiliki foto profil.`
            : 'Semua siswa di kelas ini sudah memiliki foto referensi dan siap discan!'}
      </div>
      ${withoutPhoto.length > 0 ? `
        <button type="button" class="btn btn-outline btn-xs" style="margin-top:8px;" onclick="stopFaceScanner(); navigateTo('students');">
          ${icon('users')} Lengkapi Foto Siswa
        </button>
      ` : ''}
    </div>

    <!-- Progres Kehadiran Hari Ini -->
    <div class="face-progress-box">
      <div class="row-between" style="margin-bottom:6px;">
        <span style="font-size:12.5px;font-weight:700;">Kehadiran (${formatShortDateID(st.date)})</span>
        <strong style="color:var(--primary);font-size:13px;">${presentToday.length} / ${classStudents.length} Hadir</strong>
      </div>
      <div class="face-progress-bar">
        <div class="face-progress-fill" style="width:${classStudents.length > 0 ? Math.round((presentToday.length / classStudents.length) * 100) : 0}%;"></div>
      </div>
    </div>

    <!-- Riwayat Scan Wajah -->
    <div>
      <div class="font-bold" style="font-size:13px;margin-bottom:8px;">Hasil Scan Wajah Terbaru</div>
      ${logsForDate.length === 0 ? `
        <div class="face-empty-log">
          Belum ada siswa yang terpindai pada tanggal ini. Arahkan wajah siswa ke kamera.
        </div>
      ` : `
        <div class="face-log-list">
          ${logsForDate.map(l => `
            <div class="face-log-item">
              <div class="student-avatar ${l.status === 'T' ? 'female' : 'male'}" style="width:34px;height:34px;cursor:default;">
                ${l.photo ? `<img src="${escapeHtml(l.photo)}" alt="" />` : `<span>${escapeHtml((l.name || 'S').slice(0, 2).toUpperCase())}</span>`}
              </div>
              <div style="flex:1;min-width:0;">
                <div class="font-bold" style="font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(l.name)}</div>
                <div class="text-muted" style="font-size:11px;">${escapeHtml(l.className)} • Pukul ${escapeHtml(l.time)} • Cocok ${l.confidence}%</div>
              </div>
              <span class="badge ${l.status === 'T' ? 'badge-indigo' : 'badge-success'}">${l.status === 'T' ? 'Terlambat' : 'Hadir'}</span>
            </div>
          `).join('')}
        </div>
      `}
    </div>

    <!-- Siswa Belum Hadir -->
    ${pendingToday.length > 0 ? `
      <div>
        <div class="font-bold" style="font-size:12.5px;margin-bottom:6px;color:var(--text-muted);">Belum Terabsen (${pendingToday.length})</div>
        <div class="face-pending-chips">
          ${pendingToday.slice(0, 12).map(s => `<span class="badge badge-neutral">${escapeHtml(s.name)}</span>`).join('')}
          ${pendingToday.length > 12 ? `<span class="badge badge-neutral">+${pendingToday.length - 12} lainnya</span>` : ''}
        </div>
      </div>
    ` : ''}
  `;
}

function renderFaceAttendanceTab(classes) {
  const st = window.attendanceViewState;
  const f = window.faceScanState;

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Absensi Scan Wajah Siswa — ${formatDateID(st.date)}</h3>
          <p class="card-subtitle">Arahkan kamera ke wajah siswa untuk mencatat kehadiran otomatis berdasarkan Foto Profil Siswa</p>
        </div>
        <div class="row">
          <button type="button" class="btn btn-outline btn-sm" onclick="refreshFaceDescriptorsAndRestart()">Segarkan Data Wajah</button>
          <button type="button" class="btn btn-excel btn-sm" onclick="exportAttendanceToExcel()">${icon('sheet')} Export Excel</button>
        </div>
      </div>

      <div class="card-body">
        <div class="toolbar">
          <div class="toolbar-group">
            <label class="form-label">Tanggal:</label>
            <input type="date" class="input input-sm" style="width:auto;" value="${st.date}" onchange="window.attendanceViewState.date=this.value; refreshFaceScanSidePanel();" />
            <select class="select select-sm" style="width:auto;" onchange="stopFaceScanner(); window.attendanceViewState.className=this.value; renderCurrentView();">
              <option value="ALL" ${st.className === 'ALL' ? 'selected' : ''}>Semua Kelas</option>
              ${classes.map(c => `<option value="${escapeHtml(c)}" ${st.className === c ? 'selected' : ''}>Kelas ${escapeHtml(c)}</option>`).join('')}
            </select>
            <label class="form-label" style="margin-left:4px;">Batas Masuk:</label>
            <input type="time" class="input input-sm" style="width:auto;" value="${escapeHtml(f.cutoffTime)}" title="Lewat jam ini otomatis tercatat Terlambat (T)" onchange="window.faceScanState.cutoffTime=this.value;" />
          </div>
          <span class="form-hint">Lewat jam masuk otomatis tercatat <strong>Terlambat (T)</strong></span>
        </div>

        <div class="face-scan-grid">
          <!-- Kolom Kamera Live -->
          <div class="face-camera-column">
            <div class="face-viewport">
              <video id="face-scan-video" autoplay muted playsinline></video>
              <canvas id="face-scan-overlay"></canvas>
              <div id="face-scan-status-pill" class="face-status-pill tone-${escapeHtml(f.statusTone)}">
                ${escapeHtml(f.statusText)}
              </div>
              <div id="face-camera-placeholder" class="face-camera-placeholder ${f.running ? 'hidden' : ''}">
                <div class="face-placeholder-icon">${ICONS.camera || ''}</div>
                <div class="face-placeholder-title">Kamera Scan Wajah Siap</div>
                <div class="face-placeholder-sub">Pastikan pencahayaan cukup &amp; siswa sudah memiliki Foto Profil di menu Data Siswa.</div>
              </div>
            </div>

            <div class="face-camera-actions">
              <button id="face-start-btn" type="button" class="btn btn-primary ${f.running ? 'hidden' : ''}" onclick="startFaceScanner()">
                ${icon('camera')} Mulai Scan Wajah
              </button>
              <button id="face-stop-btn" type="button" class="btn btn-danger-soft ${f.running ? '' : 'hidden'}" onclick="stopFaceScanner()">
                Hentikan Kamera
              </button>
              <button id="face-switch-btn" type="button" class="btn btn-outline" onclick="switchFaceCamera()">
                ${icon('camera')} Kamera: ${f.facingMode === 'user' ? 'Depan' : 'Belakang'}
              </button>
            </div>

            <div class="alert alert-info" style="font-size:12px;">
              <div>
                <strong>Privasi &amp; Hemat Memori:</strong> Video kamera diproses langsung di browser perangkat Anda (tidak direkam dan tidak diunggah ke server).
              </div>
            </div>
          </div>

          <!-- Kolom Status & Riwayat Scan -->
          <div id="face-scan-side-panel" class="face-side-panel stack" style="gap:14px;">
            ${renderFaceScanSidePanelContent()}
          </div>
        </div>
      </div>
    </div>
  `;
}

/* ============================================================================
   AMBIL FOTO SISWA LANGSUNG DARI KAMERA (DI MODAL TAMBAH / EDIT SISWA)
   ============================================================================ */
async function startStudentModalCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast('Browser tidak mendukung akses kamera. Gunakan tombol Upload Foto.', 'error');
    return;
  }
  const box = document.getElementById('stu-cam-box');
  const video = document.getElementById('stu-cam-video');
  if (!box || !video) return;

  try {
    stopStudentModalCamera();
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } },
      audio: false
    });
    window.faceScanState.studentCamStream = stream;
    video.srcObject = stream;
    await video.play();
    box.classList.remove('hidden');
  } catch (err) {
    showToast('Gagal membuka kamera. Pastikan izin kamera diizinkan.', 'error');
  }
}

function captureStudentModalCamera() {
  const video = document.getElementById('stu-cam-video');
  if (!video || !video.videoWidth) return;
  const size = 220;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const minSide = Math.min(video.videoWidth, video.videoHeight);
  const sx = (video.videoWidth - minSide) / 2;
  const sy = (video.videoHeight - minSide) / 2;
  ctx.drawImage(video, sx, sy, minSide, minSide, 0, 0, size, size);
  window.studentModalPhotoDraft = canvas.toDataURL('image/jpeg', 0.84);
  stopStudentModalCamera();
  if (typeof refreshStudentModalPhotoPreview === 'function') {
    refreshStudentModalPhotoPreview();
  }
  showToast('Foto siswa berhasil diambil dari kamera! Klik "Simpan Perubahan" untuk menyimpan.', 'success');
}

function stopStudentModalCamera() {
  if (window.faceScanState.studentCamStream) {
    window.faceScanState.studentCamStream.getTracks().forEach(t => {
      try { t.stop(); } catch (e) {}
    });
    window.faceScanState.studentCamStream = null;
  }
  const box = document.getElementById('stu-cam-box');
  const video = document.getElementById('stu-cam-video');
  if (video) video.srcObject = null;
  if (box) box.classList.add('hidden');
}
