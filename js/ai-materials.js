/* ============================================================================
   ai-materials.js — Sub Menu Asisten AI Pembuat Perangkat Ajar Guru
   Mendukung:
   1. AI Server Vercel otomatis (/api/ai-perangkat) jika Env Var aktif
   2. Koneksi AI Pribadi opsional (Gemini / Groq / OpenAI / OpenRouter)
   3. Generator Cerdas Kurikulum Merdeka otomatis (fallback tanpa API Key)
   + Revisi dengan prompt lanjutan, Simpan ke Arsip, Cetak A4, & Unduh Word (.doc)
   ============================================================================ */

const AI_CONFIG_STORAGE_KEY = 'siadmin_ai_config_v1';

const AI_SYSTEM_PROMPT = `Anda adalah Asisten Ahli Kurikulum Pendidikan Indonesia (Kurikulum Merdeka, Pembelajaran Mendalam / Deep Learning, dan Kurikulum 2013) yang sangat teliti, kreatif, dan berpengalaman menyusun perangkat ajar siap pakai untuk guru SD, SMP, SMA, dan SMK.

ATURAN WAJIB:
1. Tulis dalam Bahasa Indonesia yang rapi, operasional, menarik, dan siap diterapkan di kelas.
2. Ikuti secara akurat semua instruksi pada prompt guru (topik, jenjang/kelas, durasi, model pembelajaran, jumlah soal, kunci jawaban, LKPD, rubrik, ice breaking, diferensiasi, dll.).
3. Gunakan format Markdown terstruktur: "# Judul" (H1), "## Bagian" (H2), "### Sub-bagian" (H3), tabel Markdown (| Kolom | ... |) untuk identitas, kisi-kisi, rubrik, atau prota/promes, serta daftar poin yang konkret.
4. Jangan tambahkan basa-basi pembuka/penutup di luar dokumen. Langsung mulai dari "# Judul Perangkat Ajar".`;

const AI_PROMPT_PRESETS = [
  {
    label: 'Modul Ajar Kurikulum Merdeka',
    category: 'Modul Ajar',
    build: (subj, cls) =>
      `Buatkan Modul Ajar Kurikulum Merdeka yang lengkap, menarik, dan siap pakai untuk mata pelajaran ${subj} kelas ${cls || 'VII-A'} dengan pendekatan Pembelajaran Mendalam (Deep Learning) dan model Problem Based Learning (4 JP / 2 pertemuan). Sertakan pertanyaan pemantik, kegiatan ice breaking singkat, diferensiasi belajar, LKPD diskusi kelompok, 5 soal asesmen HOTS beserta kunci jawaban, dan rubrik penilaian.`
  },
  {
    label: 'RPP 1 Lembar + Ice Breaking',
    category: 'RPP',
    build: (subj, cls) =>
      `Buatkan RPP ringkas namun sangat operasional untuk mata pelajaran ${subj} kelas ${cls || 'VII-A'} (2 x 40 menit). Sertakan tujuan pembelajaran terukur (ABCD), ice breaking 5 menit yang relevan, langkah kegiatan pendahuluan-inti-penutup yang interaktif, serta instrumen penilaian sikap, pengetahuan, dan keterampilan.`
  },
  {
    label: 'LKPD Interaktif + Rubrik',
    category: 'LKPD / Bahan Ajar',
    build: (subj, cls) =>
      `Buatkan LKPD (Lembar Kerja Peserta Didik) yang menarik dan kontekstual untuk mata pelajaran ${subj} kelas ${cls || 'VII-A'}. Sertakan petunjuk pengerjaan, stimulus masalah sehari-hari, aktivitas eksplorasi bertahap (mudah, sedang, HOTS), ruang refleksi siswa, kunci jawaban untuk guru, dan rubrik penskoran 0-100.`
  },
  {
    label: 'Kisi-Kisi & 10 Soal HOTS + Kunci',
    category: 'Kisi-Kisi & Soal',
    build: (subj, cls) =>
      `Buatkan kisi-kisi penilaian (dalam bentuk tabel) beserta 10 soal evaluasi (7 pilihan ganda + 3 uraian HOTS level C4-C6) untuk mata pelajaran ${subj} kelas ${cls || 'VII-A'}. Lengkapi dengan kunci jawaban, pembahasan singkat, dan pedoman penskoran.`
  },
  {
    label: 'ATP & Silabus 1 Semester',
    category: 'ATP / Silabus',
    build: (subj, cls) =>
      `Susun Alur Tujuan Pembelajaran (ATP) / Silabus lengkap untuk 1 semester mata pelajaran ${subj} kelas ${cls || 'VII-A'}. Sajikan dalam bentuk tabel terstruktur berisi Elemen, Capaian Pembelajaran, Tujuan Pembelajaran, Materi Pokok, Alokasi Waktu (JP), Dimensi Profil Lulusan, dan Jenis Asesmen.`
  },
  {
    label: 'Prota & Promes',
    category: 'Prota & Promes',
    build: (subj, cls) =>
      `Buatkan Program Tahunan (Prota) dan Program Semester (Promes) yang rapi dalam bentuk tabel untuk mata pelajaran ${subj} kelas ${cls || 'VII-A'}, lengkap dengan pembagian bab/materi pokok, estimasi alokasi JP per semester, serta jadwal pekan efektif dan asesmen tengah/akhir semester.`
  }
];

const AI_FOLLOWUP_CHIPS = [
  'Tambahkan 5 soal latihan HOTS beserta kunci jawaban & pembahasan',
  'Tambahkan LKPD kerja kelompok yang interaktif',
  'Tambahkan kegiatan ice breaking 5 menit di awal pelajaran',
  'Tambahkan rubrik penilaian dalam bentuk tabel skor 1-4',
  'Sederhanakan bahasa agar mudah dipahami siswa & buat lebih ringkas'
];

let memoryAiClientConfig = {
  provider: 'gemini',
  apiKey: '',
  model: ''
};

window.aiMaterialsState = {
  prompt: '',
  category: '',
  subject: '',
  className: '',
  duration: '2 x 40 Menit (1 Pertemuan)',
  style: 'Otomatis',
  followUp: '',
  isGenerating: false,
  editMode: false,
  showSettings: false,
  generatedTitle: '',
  generatedContent: '',
  generatedMeta: null, // { engine, model, isLiveAi, category, subject, className, updatedAt }
  history: [],
  serverStatus: null // { checked, configured, provider, label, model }
};

/* ============================================================================
   PENGATURAN KONEKSI AI (SERVER VERCEL + OPSIONAL API KEY PRIBADI)
   ============================================================================ */
function getAiClientConfig() {
  if (typeof isDemoMode === 'function' && isDemoMode()) {
    return { ...memoryAiClientConfig };
  }
  try {
    const raw = localStorage.getItem(AI_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        provider: parsed.provider || 'gemini',
        apiKey: String(parsed.apiKey || '').trim(),
        model: String(parsed.model || '').trim()
      };
    }
  } catch (e) {}
  return { ...memoryAiClientConfig };
}

function saveAiClientConfigFromForm(e) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const provider = document.getElementById('ai-cfg-provider')?.value || 'gemini';
  const apiKey = (document.getElementById('ai-cfg-key')?.value || '').trim();
  const model = (document.getElementById('ai-cfg-model')?.value || '').trim();

  memoryAiClientConfig = { provider, apiKey, model };
  if (!(typeof isDemoMode === 'function' && isDemoMode())) {
    try {
      localStorage.setItem(AI_CONFIG_STORAGE_KEY, JSON.stringify(memoryAiClientConfig));
    } catch (err) {}
  }

  window.aiMaterialsState.showSettings = false;
  showToast(
    apiKey
      ? `Koneksi AI (${provider.toUpperCase()}) siap digunakan${typeof isDemoMode === 'function' && isDemoMode() ? ' pada sesi demo ini' : ''}.`
      : 'API Key pribadi dikosongkan. Sistem akan menggunakan AI Server atau Mode Cerdas.',
    'success'
  );
  renderCurrentView();
}

function clearAiClientConfig() {
  memoryAiClientConfig = { provider: 'gemini', apiKey: '', model: '' };
  if (!(typeof isDemoMode === 'function' && isDemoMode())) {
    try { localStorage.removeItem(AI_CONFIG_STORAGE_KEY); } catch (e) {}
  }
  showToast('API Key pribadi dihapus.', 'info');
  renderCurrentView();
}

async function checkAiServerAvailability() {
  const st = window.aiMaterialsState;
  if (st.serverStatus && st.serverStatus.checked) return st.serverStatus;
  if (typeof fetch !== 'function' || !window.location || !/^https?:/i.test(window.location.protocol || '')) {
    st.serverStatus = { checked: true, configured: false, provider: null, label: null, model: null };
    return st.serverStatus;
  }
  try {
    const res = await fetch('/api/ai-perangkat', { method: 'GET' });
    if (res.ok) {
      const data = await res.json();
      st.serverStatus = {
        checked: true,
        configured: Boolean(data?.configured),
        provider: data?.provider || null,
        label: data?.label || null,
        model: data?.model || null
      };
      if (currentView === 'materials' && window.materialsViewState?.tab === 'ai') {
        renderCurrentView();
      }
      return st.serverStatus;
    }
  } catch (e) {}
  st.serverStatus = { checked: true, configured: false, provider: null, label: null, model: null };
  return st.serverStatus;
}

function getAiConnectionBadgeInfo() {
  const srv = window.aiMaterialsState.serverStatus;
  const localCfg = getAiClientConfig();
  if (srv && srv.configured) {
    return {
      tone: 'live',
      text: `AI Live Aktif • ${srv.label || 'Server AI'} (${srv.model || 'Auto'})`
    };
  }
  if (localCfg.apiKey) {
    const labels = { gemini: 'Google Gemini', groq: 'Groq AI', openai: 'OpenAI', openrouter: 'OpenRouter' };
    return {
      tone: 'live',
      text: `AI Live Aktif • ${labels[localCfg.provider] || localCfg.provider}`
    };
  }
  return {
    tone: 'smart',
    text: 'Mode AI Cerdas Kurikulum Siap Pakai (Bisa hubungkan Gemini/OpenAI di Pengaturan AI)'
  };
}

/* ============================================================================
   RENDER SUB MENU ASISTEN AI PERANGKAT AJAR
   ============================================================================ */
function renderAiMaterialsTab() {
  const st = window.aiMaterialsState;
  const p = appState.profile || {};
  const cats = getMaterialCategories();
  const subjects = Array.from(new Set([
    ...(appState.subjects || []),
    p.mainSubject || ''
  ].filter(Boolean)));
  const classes = getUniqueClasses();

  if (!st.category || !cats.includes(st.category)) {
    const activeCat = window.materialsViewState?.category;
    st.category = (activeCat && activeCat !== 'ALL' && cats.includes(activeCat))
      ? activeCat
      : (cats[0] || 'Modul Ajar');
  }
  if (!st.subject) {
    st.subject = p.mainSubject || subjects[0] || 'Matematika';
  }
  if (!st.className && classes.length > 0) {
    st.className = classes[0];
  }

  // Cek status AI server di latar belakang 1 kali
  if (!st.serverStatus) {
    checkAiServerAvailability();
  }

  const connInfo = getAiConnectionBadgeInfo();
  const cfg = getAiClientConfig();

  return `
    <div class="stack">
      <!-- Banner Utama Asisten AI -->
      <div class="ai-hero-banner">
        <div class="ai-hero-main">
          <div class="ai-hero-icon">${ICONS.sparkles}</div>
          <div>
            <div class="row" style="gap:8px;margin-bottom:4px;">
              <h3 class="ai-hero-title">Asisten AI Pembuat Perangkat Ajar</h3>
              <span class="ai-status-pill ${connInfo.tone}">${escapeHtml(connInfo.text)}</span>
            </div>
            <p class="ai-hero-desc">
              Cukup masukkan prompt sesuai keinginan Anda — AI akan menyusun Modul Ajar, RPP, ATP, LKPD, Kisi-Kisi &amp; Soal HOTS, hingga Rubrik Penilaian secara akurat, lengkap, dan langsung siap simpan ke Arsip, cetak A4, atau unduh Word.
            </p>
          </div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" onclick="window.aiMaterialsState.showSettings = !window.aiMaterialsState.showSettings; renderCurrentView();">
          ${icon('edit')} ${st.showSettings ? 'Tutup Pengaturan AI' : 'Pengaturan Koneksi AI'}
        </button>
      </div>

      ${st.showSettings ? renderAiSettingsPanel(cfg) : ''}

      <!-- Panel Input Prompt Guru -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Masukkan Prompt Perangkat Ajar Anda</h3>
            <p class="card-subtitle">Tuliskan materi, tujuan, model belajar, jumlah soal, atau permintaan khusus — atau pilih inspirasi cepat di bawah</p>
          </div>
          ${st.history.length > 0 ? `
            <span class="badge badge-neutral">${st.history.length} riwayat sesi ini</span>
          ` : ''}
        </div>

        <div class="card-body">
          <!-- Inspirasi Prompt 1-Klik -->
          <div class="ai-presets-wrap">
            <span class="ai-presets-label">Inspirasi cepat:</span>
            ${AI_PROMPT_PRESETS.map((preset, idx) => `
              <button type="button" class="quick-fill-chip" onclick="applyAiPromptPreset(${idx})">
                ${escapeHtml(preset.label)}
              </button>
            `).join('')}
          </div>

          <!-- Kotak Prompt Utama -->
          <div class="ai-prompt-wrap">
            <label class="form-label" for="ai-prompt-input">Prompt / Permintaan Guru *</label>
            <textarea
              id="ai-prompt-input"
              class="textarea ai-prompt-box"
              rows="4"
              placeholder="Contoh: Buatkan Modul Ajar Matematika Kelas VII-A materi Operasi Hitung Bentuk Aljabar (4 JP, 2 pertemuan) dengan model Problem Based Learning, lengkapi dengan pertanyaan pemantik, ice breaking 5 menit, LKPD kelompok, 5 soal HOTS beserta kunci jawaban, dan rubrik penilaian..."
              oninput="window.aiMaterialsState.prompt = this.value"
            >${escapeHtml(st.prompt)}</textarea>
          </div>

          <!-- Parameter Ringkas Opsional -->
          <div class="ai-params-grid">
            <div class="form-group">
              <label class="form-label" for="ai-param-cat">Jenis Perangkat Ajar</label>
              <select id="ai-param-cat" class="select select-sm" onchange="window.aiMaterialsState.category = this.value">
                ${cats.map(c => `<option value="${escapeHtml(c)}" ${st.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="ai-param-subj">Mata Pelajaran</label>
              <input id="ai-param-subj" class="input input-sm" value="${escapeHtml(st.subject)}" placeholder="Matematika, IPA, Bahasa Indonesia..." oninput="window.aiMaterialsState.subject = this.value" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ai-param-class">Jenjang / Kelas / Fase</label>
              <input id="ai-param-class" class="input input-sm" value="${escapeHtml(st.className)}" placeholder="Kelas 5 SD, VII-A / Fase D, X IPA 1..." oninput="window.aiMaterialsState.className = this.value" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ai-param-duration">Alokasi Waktu</label>
              <input id="ai-param-duration" class="input input-sm" value="${escapeHtml(st.duration)}" placeholder="2 x 40 Menit / 4 JP..." oninput="window.aiMaterialsState.duration = this.value" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ai-param-style">Pendekatan / Model</label>
              <select id="ai-param-style" class="select select-sm" onchange="window.aiMaterialsState.style = this.value">
                ${[
                  'Otomatis',
                  'Deep Learning (Berkesadaran, Bermakna, Menggembirakan)',
                  'Problem Based Learning (PBL)',
                  'Project Based Learning (PjBL)',
                  'Discovery / Inquiry Learning',
                  'Pembelajaran Berdiferensiasi',
                  'Gamifikasi & Interaktif'
                ].map(opt => `<option value="${escapeHtml(opt)}" ${st.style === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="ai-action-row">
            <span class="form-hint">Identitas sekolah (<strong>${escapeHtml(p.schoolName || 'Sekolah Anda')}</strong>) &amp; nama guru (<strong>${escapeHtml(p.teacherName || 'Guru')}</strong>) disisipkan otomatis.</span>
            <div class="row" style="gap:8px;">
              ${st.prompt ? `
                <button type="button" class="btn btn-outline btn-sm" ${st.isGenerating ? 'disabled' : ''} onclick="window.aiMaterialsState.prompt=''; renderCurrentView();">
                  Bersihkan
                </button>
              ` : ''}
              <button type="button" class="btn btn-primary" ${st.isGenerating ? 'disabled' : ''} onclick="runAiMaterialGenerator(false)">
                ${icon('sparkles')} ${st.isGenerating ? 'Sedang Menyusun Perangkat Ajar...' : 'Buat Perangkat Ajar dengan AI'}
              </button>
            </div>
          </div>
        </div>
      </div>

      ${st.isGenerating ? `
        <div class="card ai-loading-card">
          <div class="card-body" style="text-align:center;padding:34px 20px;">
            <div class="ai-spinner"></div>
            <h4 style="margin:14px 0 6px;font-size:16px;">AI sedang menyusun perangkat ajar sesuai prompt Anda...</h4>
            <p class="text-muted" style="margin:0;font-size:13px;">Menyesuaikan struktur Kurikulum Merdeka, langkah kegiatan, LKPD, asesmen, dan rubrik penilaian.</p>
          </div>
        </div>
      ` : ''}

      ${st.generatedContent && !st.isGenerating ? renderAiResultCard(st) : ''}
    </div>
  `;
}

function renderAiSettingsPanel(cfg) {
  const srv = window.aiMaterialsState.serverStatus;
  return `
    <div class="card ai-settings-panel">
      <div class="card-header">
        <div>
          <h3 class="card-title">Pengaturan Koneksi AI Live (Opsional)</h3>
          <p class="card-subtitle">
            ${srv?.configured
              ? `Server Vercel sudah terhubung otomatis ke ${escapeHtml(srv.label)} (${escapeHtml(srv.model)}). Anda tidak perlu mengisi API Key lagi.`
              : 'Hubungkan API Key gratis dari Google AI Studio (Gemini) atau Groq agar AI menghasilkan perangkat ajar super kreatif. Admin juga dapat menaruh GEMINI_API_KEY di Environment Variables Vercel agar otomatis aktif untuk semua guru.'}
          </p>
        </div>
      </div>
      <div class="card-body">
        <form class="form-grid" onsubmit="saveAiClientConfigFromForm(event)">
          <div class="form-group">
            <label class="form-label" for="ai-cfg-provider">Penyedia AI</label>
            <select id="ai-cfg-provider" class="select select-sm">
              <option value="gemini" ${cfg.provider === 'gemini' ? 'selected' : ''}>Google Gemini (Gratis di aistudio.google.com)</option>
              <option value="groq" ${cfg.provider === 'groq' ? 'selected' : ''}>Groq AI — Llama 3.3 70B (Gratis &amp; Sangat Cepat)</option>
              <option value="openai" ${cfg.provider === 'openai' ? 'selected' : ''}>OpenAI (GPT-4o Mini)</option>
              <option value="openrouter" ${cfg.provider === 'openrouter' ? 'selected' : ''}>OpenRouter</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="ai-cfg-model">Nama Model (Opsional / Kosongkan = Default Terbaik)</label>
            <input id="ai-cfg-model" class="input input-sm" value="${escapeHtml(cfg.model)}" placeholder="Contoh: gemini-2.5-flash / gpt-4o-mini" />
          </div>
          <div class="form-group full">
            <label class="form-label" for="ai-cfg-key">API Key Pribadi (Disimpan hanya di browser Anda)</label>
            <input id="ai-cfg-key" type="password" class="input input-sm" value="${escapeHtml(cfg.apiKey)}" placeholder="Tempel API Key di sini (mis. AIza... / gsk_... / sk-...)" autocomplete="off" />
          </div>
          <div class="form-group full">
            <div class="row" style="justify-content:flex-end;gap:8px;">
              ${cfg.apiKey ? `<button type="button" class="btn btn-danger-soft btn-sm" onclick="clearAiClientConfig()">Hapus Key</button>` : ''}
              <button type="submit" class="btn btn-primary btn-sm">Simpan Pengaturan AI</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderAiResultCard(st) {
  const meta = st.generatedMeta || {};
  return `
    <div class="card ai-result-card">
      <div class="card-header">
        <div style="flex:1;min-width:240px;">
          <div class="row" style="gap:7px;margin-bottom:6px;">
            <span class="badge ${getMaterialCategoryBadgeClass(meta.category || st.category)}">${escapeHtml(meta.category || st.category)}</span>
            <span class="badge ${meta.isLiveAi ? 'badge-success' : 'badge-info'}">${escapeHtml(meta.engine || 'Asisten AI')}</span>
            <span class="badge badge-neutral">${escapeHtml(meta.subject || st.subject)} • ${escapeHtml(meta.className || st.className || 'Semua Kelas')}</span>
          </div>
          <h3 class="card-title">${escapeHtml(st.generatedTitle || 'Hasil Perangkat Ajar AI')}</h3>
        </div>
        <div class="row" style="gap:7px;">
          <button type="button" class="btn btn-outline btn-xs" onclick="window.aiMaterialsState.editMode = !window.aiMaterialsState.editMode; renderCurrentView();">
            ${icon('edit')} ${st.editMode ? 'Lihat Pratinjau Rapi' : 'Edit Manual'}
          </button>
          <button type="button" class="btn btn-outline btn-xs" onclick="copyAiMaterialText()">
            ${icon('copy')} Salin
          </button>
          <button type="button" class="btn btn-outline btn-xs" onclick="downloadAiMaterialWord()">
            ${icon('download')} Word (.doc)
          </button>
          <button type="button" class="btn btn-outline btn-xs" onclick="printAiMaterial()">
            ${icon('printer')} Cetak A4
          </button>
          <button type="button" class="btn btn-primary btn-xs" onclick="saveAiResultToArchive()">
            ${icon('plus')} Simpan ke Arsip
          </button>
        </div>
      </div>

      <div class="card-body">
        ${!meta.isLiveAi ? `
          <div class="ai-offline-notice">
            <span><strong>Mode AI Cerdas Standar:</strong> Dokumen disusun otomatis dari prompt Anda tanpa API Key. Ingin hasil lebih mendalam &amp; dinamis dengan Google Gemini / Groq / OpenAI?</span>
            <button type="button" class="btn btn-outline btn-xs" onclick="window.aiMaterialsState.showSettings=true; renderCurrentView();">Hubungkan AI Live</button>
          </div>
        ` : ''}

        ${st.editMode ? `
          <div class="stack" style="gap:10px;">
            <div class="form-group">
              <label class="form-label" for="ai-edit-title">Judul Dokumen</label>
              <input id="ai-edit-title" class="input" value="${escapeHtml(st.generatedTitle)}" oninput="window.aiMaterialsState.generatedTitle = this.value" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ai-edit-content">Isi Perangkat Ajar (Format Markdown / Teks)</label>
              <textarea id="ai-edit-content" class="textarea" rows="18" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;line-height:1.6;" oninput="window.aiMaterialsState.generatedContent = this.value">${escapeHtml(st.generatedContent)}</textarea>
            </div>
          </div>
        ` : `
          <div class="ai-doc-render">
            ${renderAiMarkdownToHtml(st.generatedContent)}
          </div>
        `}

        <!-- Kotak Revisi / Prompt Lanjutan -->
        <div class="ai-followup-section">
          <div class="form-label" style="margin-bottom:6px;">Sempurnakan / Revisi dengan Prompt Lanjutan</div>
          <div class="ai-presets-wrap" style="margin-bottom:8px;">
            ${AI_FOLLOWUP_CHIPS.map((chip, idx) => `
              <button type="button" class="quick-fill-chip" onclick="applyAiFollowUpChip(${idx})">${escapeHtml(chip)}</button>
            `).join('')}
          </div>
          <div class="ai-followup-bar">
            <input
              id="ai-followup-input"
              class="input input-sm"
              value="${escapeHtml(st.followUp)}"
              placeholder="Contoh: Tambahkan 5 soal pilihan ganda HOTS + kunci jawaban, atau buat bahasa lebih sederhana..."
              oninput="window.aiMaterialsState.followUp = this.value"
              onkeydown="if(event.key==='Enter'){ event.preventDefault(); runAiMaterialGenerator(true); }"
            />
            <button type="button" class="btn btn-primary btn-sm" onclick="runAiMaterialGenerator(true)">
              ${icon('sparkles')} Revisi AI
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

/* ============================================================================
   AKSI PRESET & EKSEKUSI GENERATOR AI (SERVER -> BYOK -> SMART GENERATOR)
   ============================================================================ */
function applyAiPromptPreset(idx) {
  const preset = AI_PROMPT_PRESETS[idx];
  if (!preset) return;
  const st = window.aiMaterialsState;
  const cats = getMaterialCategories();
  if (cats.includes(preset.category)) {
    st.category = preset.category;
  }
  const subj = st.subject || appState.profile?.mainSubject || 'Matematika';
  const cls = st.className || getUniqueClasses()[0] || 'VII-A';
  st.prompt = preset.build(subj, cls);
  renderCurrentView();
  const ta = document.getElementById('ai-prompt-input');
  if (ta) {
    ta.focus();
    ta.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function applyAiFollowUpChip(idx) {
  const text = AI_FOLLOWUP_CHIPS[idx];
  if (!text) return;
  window.aiMaterialsState.followUp = text;
  const inp = document.getElementById('ai-followup-input');
  if (inp) {
    inp.value = text;
    inp.focus();
  }
}

async function runAiMaterialGenerator(isFollowUp = false) {
  const st = window.aiMaterialsState;
  if (st.isGenerating) return;

  const promptVal = (document.getElementById('ai-prompt-input')?.value ?? st.prompt ?? '').trim();
  const followUpVal = (document.getElementById('ai-followup-input')?.value ?? st.followUp ?? '').trim();
  st.prompt = promptVal;
  st.followUp = followUpVal;

  if (isFollowUp) {
    if (!followUpVal) {
      showToast('Tulis instruksi revisi terlebih dahulu.', 'warning');
      return;
    }
    if (!st.generatedContent) {
      showToast('Buat perangkat ajar terlebih dahulu sebelum merevisi.', 'warning');
      return;
    }
  } else if (!promptVal) {
    showToast('Masukkan prompt perangkat ajar yang ingin dibuat terlebih dahulu.', 'warning');
    document.getElementById('ai-prompt-input')?.focus();
    return;
  }

  const payload = {
    prompt: promptVal,
    category: document.getElementById('ai-param-cat')?.value || st.category || 'Modul Ajar',
    subject: (document.getElementById('ai-param-subj')?.value ?? st.subject ?? '').trim() || 'Umum',
    className: (document.getElementById('ai-param-class')?.value ?? st.className ?? '').trim() || 'Semua Kelas',
    duration: (document.getElementById('ai-param-duration')?.value ?? st.duration ?? '').trim() || '2 x 40 Menit',
    style: document.getElementById('ai-param-style')?.value || st.style || 'Otomatis',
    previousContent: isFollowUp ? st.generatedContent : '',
    followUpInstruction: isFollowUp ? followUpVal : '',
    profile: {
      teacherName: appState.profile?.teacherName || '',
      schoolName: appState.profile?.schoolName || '',
      academicYear: appState.profile?.academicYear || '2026/2027',
      semester: appState.profile?.semester || 'Ganjil'
    }
  };

  st.category = payload.category;
  st.subject = payload.subject;
  st.className = payload.className;
  st.duration = payload.duration;
  st.style = payload.style;
  st.isGenerating = true;
  st.editMode = false;
  renderCurrentView();

  try {
    let result = null;
    const localCfg = getAiClientConfig();

    // 1. Coba AI Server Vercel jika aktif
    const srv = await checkAiServerAvailability();
    if (srv && srv.configured) {
      try {
        result = await callVercelAiEndpoint(payload);
      } catch (srvErr) {
        console.warn('AI Server gagal, mencoba jalur cadangan:', srvErr);
      }
    }

    // 2. Jika belum berhasil & guru punya API Key pribadi, panggil provider langsung
    if (!result && localCfg.apiKey) {
      try {
        result = await callDirectAiProvider(localCfg, payload);
      } catch (directErr) {
        showToast(`Koneksi ${localCfg.provider.toUpperCase()} gagal: ${directErr.message}. Menggunakan Mode AI Cerdas.`, 'warning');
      }
    }

    // 3. Fallback otomatis: Generator Cerdas Kurikulum Merdeka (selalu berhasil & akurat struktur)
    if (!result) {
      result = generateSmartOfflineMaterial(payload);
    }

    st.generatedTitle = result.title;
    st.generatedContent = result.content;
    st.generatedMeta = {
      engine: result.engine,
      model: result.model || '',
      isLiveAi: Boolean(result.isLiveAi),
      category: payload.category,
      subject: payload.subject,
      className: payload.className,
      updatedAt: getTodayISO()
    };
    if (isFollowUp) st.followUp = '';

    st.history.unshift({
      title: result.title,
      content: result.content,
      meta: st.generatedMeta
    });
    if (st.history.length > 5) st.history.pop();

    showToast(
      isFollowUp
        ? 'Perangkat ajar berhasil disempurnakan!'
        : `Perangkat ajar berhasil disusun (${result.engine}).`,
      'success'
    );
  } catch (err) {
    showToast(`Gagal memproses AI: ${err?.message || 'Kesalahan tak terduga'}`, 'error');
  } finally {
    st.isGenerating = false;
    renderCurrentView();
  }
}

async function callVercelAiEndpoint(payload) {
  const res = await fetch('/api/ai-perangkat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok || !data?.content) {
    throw new Error(data?.error || `HTTP ${res.status}`);
  }
  return {
    title: data.title || extractAiDocTitle(data.content, `${payload.category} — ${payload.subject}`),
    content: data.content,
    engine: `${data.provider || 'AI Server'} (${data.model || 'Live'})`,
    model: data.model || '',
    isLiveAi: true
  };
}

function buildDirectAiUserPrompt(payload) {
  const lines = [
    `Jenis Perangkat Ajar: ${payload.category}`,
    `Mata Pelajaran: ${payload.subject}`,
    `Jenjang / Kelas / Fase: ${payload.className}`,
    `Alokasi Waktu: ${payload.duration}`,
    payload.style && payload.style !== 'Otomatis' ? `Pendekatan / Model: ${payload.style}` : '',
    payload.profile?.teacherName ? `Nama Guru: ${payload.profile.teacherName}` : '',
    payload.profile?.schoolName ? `Sekolah: ${payload.profile.schoolName}` : '',
    payload.profile?.academicYear ? `Tahun Ajaran: ${payload.profile.academicYear} (Semester ${payload.profile.semester || 'Ganjil'})` : ''
  ].filter(Boolean);

  if (payload.previousContent && payload.followUpInstruction) {
    return `KONTEKS IDENTITAS:\n${lines.join('\n')}\n\nDOKUMEN SEBELUMNYA:\n${payload.previousContent}\n\nINSTRUKSI REVISI GURU:\n${payload.followUpInstruction}\n\nTulis ulang dokumen lengkap yang sudah disempurnakan mulai dari judul "# ...".`;
  }
  return `KONTEKS IDENTITAS:\n${lines.join('\n')}\n\nPROMPT GURU:\n${payload.prompt}\n\nSusun perangkat ajar yang lengkap, akurat, menarik, dan langsung siap dipakai mengajar.`;
}

async function callDirectAiProvider(cfg, payload) {
  const userText = buildDirectAiUserPrompt(payload);
  const provider = cfg.provider || 'gemini';

  if (provider === 'gemini') {
    const model = cfg.model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: AI_SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: userText }] }],
        generationConfig: { temperature: 0.65, maxOutputTokens: 8192 }
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
    const content = data?.candidates?.[0]?.content?.parts?.map(x => x.text || '').join('').trim();
    if (!content) throw new Error('Respons Gemini kosong.');
    return {
      title: extractAiDocTitle(content, `${payload.category} — ${payload.subject}`),
      content,
      engine: `Google Gemini (${model})`,
      model,
      isLiveAi: true
    };
  }

  const endpointMap = {
    groq: { url: 'https://api.groq.com/openai/v1/chat/completions', model: 'llama-3.3-70b-versatile', label: 'Groq AI' },
    openai: { url: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini', label: 'OpenAI' },
    openrouter: { url: 'https://openrouter.ai/api/v1/chat/completions', model: 'google/gemini-2.0-flash-001', label: 'OpenRouter' }
  };
  const target = endpointMap[provider] || endpointMap.openai;
  const model = cfg.model || target.model;
  const res = await fetch(target.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`
    },
    body: JSON.stringify({
      model,
      temperature: 0.65,
      messages: [
        { role: 'system', content: AI_SYSTEM_PROMPT },
        { role: 'user', content: userText }
      ]
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error('Respons AI kosong.');
  return {
    title: extractAiDocTitle(content, `${payload.category} — ${payload.subject}`),
    content,
    engine: `${target.label} (${model})`,
    model,
    isLiveAi: true
  };
}

function extractAiDocTitle(md, fallback) {
  const m = String(md || '').match(/^#\s+(.+)$/m);
  return m && m[1] ? m[1].replace(/\*\*/g, '').trim() : fallback;
}

/* ============================================================================
   SMART GENERATOR KURIKULUM MERDEKA (FALLBACK OTOMATIS TANPA API KEY)
   Menganalisis prompt guru secara cerdas agar tetap akurat, relevan & siap pakai
   ============================================================================ */
function inferTopicFromPrompt(prompt, subject) {
  const clean = String(prompt || '').replace(/\s+/g, ' ').trim();
  const patterns = [
    /(?:materi|topik|tema|bab|tentang|mengenai)\s+([^.,;\n()]{4,85})/i,
    /(?:modul ajar|rpp|lkpd|soal|atp|silabus|prota|promes)\s+(?:kurikulum\s+merdeka\s+)?(?:untuk\s+)?(?:mata pelajaran\s+)?([^.,;\n()]{4,85})/i
  ];
  for (const rx of patterns) {
    const m = clean.match(rx);
    if (m && m[1]) {
      const candidate = m[1]
        .replace(/^(kurikulum\s+merdeka|kurikulum\s+2013|ringkas|lengkap|interaktif|menarik)\s*/i, '')
        .replace(/\s+(dengan|yang|untuk|kelas|fase|lengkap|lengkapi|sertakan|namun|sangat).*$/i, '')
        .trim();
      if (candidate.length >= 4 && !/^(yang|untuk|dan|di|ke|dari)$/i.test(candidate)) {
        return candidate;
      }
    }
  }
  return `Pembelajaran ${subject}`;
}

function inferPhaseFromClass(cls) {
  const s = String(cls || '').toUpperCase();
  if (/FASE\s*[A-F]/.test(s)) return s.match(/FASE\s*[A-F]/)[0];
  if (/\b(1|2|I|II)\b/.test(s) && /SD/i.test(s)) return 'Fase A';
  if (/\b(3|4|III|IV)\b/.test(s)) return 'Fase B';
  if (/\b(5|6|V|VI)\b/.test(s)) return 'Fase C';
  if (/\b(7|8|9|VII|VIII|IX)\b/.test(s)) return 'Fase D';
  if (/\b(10|X)\b/.test(s)) return 'Fase E';
  if (/\b(11|12|XI|XII)\b/.test(s)) return 'Fase F';
  return 'Sesuai Jenjang';
}

function generateSmartOfflineMaterial(payload) {
  const prompt = String(payload.prompt || '').trim();
  const followUp = String(payload.followUpInstruction || '').trim();
  const cat = payload.category || 'Modul Ajar';
  const subj = payload.subject || 'Mata Pelajaran';
  const cls = payload.className || 'Semua Kelas';
  const phase = inferPhaseFromClass(cls);
  const duration = payload.duration || '2 x 40 Menit (1 Pertemuan)';
  const p = payload.profile || {};
  const teacher = p.teacherName || 'Guru Mata Pelajaran';
  const school = p.schoolName || 'Satuan Pendidikan';
  const year = p.academicYear || '2026/2027';
  const sem = p.semester || 'Ganjil';

  const combinedIntent = `${prompt} ${followUp}`.toLowerCase();
  const topic = inferTopicFromPrompt(prompt, subj);

  // Jika revisi lanjutan di mode cerdas, tambahkan/perbarui bagian sesuai instruksi revisi
  if (payload.previousContent && followUp) {
    let updated = payload.previousContent.trim();
    const additions = [];
    if (/soal|hots|pilihan ganda|uraian|kuis|evaluasi/i.test(followUp)) {
      additions.push(buildSmartHotsSection(topic, subj, followUp));
    }
    if (/lkpd|lembar kerja|kelompok/i.test(followUp)) {
      additions.push(buildSmartLkpdSection(topic, subj));
    }
    if (/ice\s*breaking|permainan|games|semangat/i.test(followUp)) {
      additions.push(`## Tambahan Kegiatan Ice Breaking (5 Menit)\n- **Nama Aktivitas:** *Tebak Cepat & Koneksi Konsep ${topic}*\n- **Langkah:** Guru menyebutkan 1 kata kunci terkait **${topic}**, siswa secara estafet (atau kelompok) menyebutkan 1 contoh nyata di sekitar mereka dalam 5 detik. Kelompok paling kompak mendapat poin apresiasi.\n- **Tujuan:** Membangun suasana belajar yang menggembirakan (*joyful*) dan fokus sebelum masuk materi inti.`);
    }
    if (/rubrik|penilaian|skor/i.test(followUp)) {
      additions.push(buildSmartRubricSection(topic));
    }
    if (additions.length === 0) {
      additions.push(`## Catatan Penyempurnaan Sesuai Instruksi Guru\n- **Fokus Revisi:** ${followUp}\n- **Penyesuaian Implementasi:** Materi **${topic}** (${subj} — ${cls}) telah disesuaikan agar lebih aplikatif, komunikatif, dan mudah diterapkan sesuai kebutuhan kelas Anda.`);
    }
    updated = `${updated}\n\n---\n\n${additions.join('\n\n')}`;
    return {
      title: extractAiDocTitle(updated, `${cat} — ${topic}`),
      content: updated,
      engine: 'AI Cerdas Kurikulum (Mode Standar)',
      model: 'smart-kurikulum-v1',
      isLiveAi: false
    };
  }

  let modelBelajar = payload.style && payload.style !== 'Otomatis' ? payload.style : 'Problem Based Learning (PBL) & Pembelajaran Mendalam';
  if (/pjbl|proyek|project/i.test(combinedIntent)) modelBelajar = 'Project Based Learning (PjBL)';
  else if (/discovery/i.test(combinedIntent)) modelBelajar = 'Discovery Learning';
  else if (/inquiry|inkuiri/i.test(combinedIntent)) modelBelajar = 'Inquiry Learning';
  else if (/diferensiasi/i.test(combinedIntent)) modelBelajar = 'Pembelajaran Berdiferensiasi';
  else if (/deep learning|mendalam/i.test(combinedIntent)) modelBelajar = 'Pembelajaran Mendalam (Berkesadaran, Bermakna, Menggembirakan)';

  const wantsLkpd = /lkpd|lembar kerja/i.test(combinedIntent) || /lkpd/i.test(cat);
  const wantsSoal = /soal|hots|kisi|evaluasi|ujian|ulangan/i.test(combinedIntent) || /soal|kisi/i.test(cat);
  const wantsIce = /ice\s*breaking|pemantik|menarik|interaktif/i.test(combinedIntent);
  const isAtp = /atp|silabus/i.test(cat) || /atp|silabus/i.test(combinedIntent);
  const isProta = /prota|promes/i.test(cat) || /prota|promes/i.test(combinedIntent);

  const title = `${cat} — ${topic}`;
  const sections = [];

  sections.push(`# ${title}`);
  sections.push(`## 1. Identitas Perangkat Ajar
| Komponen | Keterangan |
| :--- | :--- |
| **Satuan Pendidikan** | ${school} |
| **Guru Pengampu** | ${teacher} |
| **Mata Pelajaran** | ${subj} |
| **Jenjang / Kelas / Fase** | ${cls} (${phase}) |
| **Semester / Tahun Ajaran** | ${sem} / ${year} |
| **Materi / Topik Utama** | ${topic} |
| **Alokasi Waktu** | ${duration} |
| **Model / Pendekatan** | ${modelBelajar} |`);

  if (isProta) {
    sections.push(`## 2. Program Tahunan (Prota) — ${subj} (${cls})
| No | Semester | Materi Pokok / Bab | Alokasi Waktu | Keterangan |
| :---: | :---: | :--- | :---: | :--- |
| 1 | Ganjil | Pengantar & Konsep Dasar ${topic} | 8 JP | Asesmen Awal & Formatif |
| 2 | Ganjil | Penerapan & Pemecahan Masalah ${topic} | 10 JP | Proyek / LKPD Kelompok |
| 3 | Ganjil | Evaluasi Tengah Semester (UTS) & Penguatan | 4 JP | Remedial & Pengayaan |
| 4 | Genap | Pengembangan Lanjutan & Studi Kasus ${subj} | 12 JP | Praktik & Presentasi |
| 5 | Genap | Asesmen Sumatif Akhir Semester (UAS) | 4 JP | Refleksi & Portofolio |`);

    sections.push(`## 3. Program Semester (Promes) — Semester ${sem}
| No | Tujuan Pembelajaran / Materi | JP | Bln 1 | Bln 2 | Bln 3 | Bln 4 | Bln 5 |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | Memahami konsep inti ${topic} | 4 | ✓ | | | | |
| 2 | Menganalisis contoh kontekstual ${topic} | 4 | | ✓ | | | |
| 3 | Menyelesaikan masalah kolaboratif (LKPD) | 6 | | | ✓ | | |
| 4 | Asesmen Formatif & Umpan Balik | 2 | | | | ✓ | |
| 5 | Asesmen Sumatif & Refleksi Akhir | 2 | | | | | ✓ |`);
  } else if (isAtp) {
    sections.push(`## 2. Alur Tujuan Pembelajaran (ATP) / Silabus — ${subj} (${cls})
| No | Elemen | Tujuan Pembelajaran (TP) | Materi Pokok | Alokasi | Dimensi Profil Lulusan | Asesmen |
| :---: | :--- | :--- | :--- | :---: | :--- | :--- |
| 1 | Pemahaman Konsep | Peserta didik mampu menjelaskan konsep dasar **${topic}** dengan bahasa sendiri secara tepat. | Konsep Dasar ${topic} | 2 JP | Penalaran Kritis, Mandiri | Diagnostik & Kuis Singkat |
| 2 | Analisis & Aplikasi | Peserta didik mampu menganalisis dan menyelesaikan persoalan sehari-hari terkait **${topic}**. | Studi Kasus ${topic} | 4 JP | Kreativitas, Kolaborasi | LKPD & Observasi |
| 3 | Komunikasi & Refleksi | Peserta didik mampu mempresentasikan hasil pemecahan masalah **${topic}** secara runtut. | Presentasi & Evaluasi | 2 JP | Komunikasi, Kewargaan | Rubrik Presentasi & Sumatif |`);
  } else {
    sections.push(`## 2. Tujuan Pembelajaran & Pemahaman Bermakna
### Tujuan Pembelajaran
1. Peserta didik mampu mengidentifikasi konsep inti **${topic}** dengan tepat melalui kegiatan eksplorasi terbimbing.
2. Peserta didik mampu menganalisis permasalahan kontekstual yang berkaitan dengan **${topic}** secara kolaboratif dan kritis.
3. Peserta didik mampu menyajikan solusi atau karya sederhana terkait **${topic}** dengan percaya diri dan bertanggung jawab.

### Pemahaman Bermakna & Pertanyaan Pemantik
- **Pemahaman Bermakna:** Memahami **${topic}** membantu peserta didik berpikir sistematis dan memecahkan persoalan nyata dalam kehidupan sehari-hari.
- **Pertanyaan Pemantik 1:** *Pernahkah kalian menemui situasi sehari-hari yang berkaitan dengan ${topic}?*
- **Pertanyaan Pemantik 2:** *Bagaimana cara paling efektif untuk menyelesaikan masalah pada ${topic} agar hasilnya akurat?*

### Dimensi Profil Lulusan / Profil Pelajar Pancasila
- **Penalaran Kritis:** Menganalisis informasi dan menarik kesimpulan logis.
- **Kolaborasi:** Bekerja sama aktif dalam diskusi kelompok kecil.
- **Kemandirian & Kreativitas:** Mengajukan strategi penyelesaian yang orisinal.`);

    sections.push(`## 3. Sarana, Media & Diferensiasi Pembelajaran
- **Media & Alat:** Papan tulis, slide presentasi visual, LKPD cetak/digital, serta benda/contoh kontekstual di lingkungan sekolah.
- **Diferensiasi Konten:** Menyediakan ringkasan visual (infografis/diagram) bagi siswa visual, penjelasan lisan singkat bagi siswa auditori, dan latihan praktik bertahap bagi siswa kinestetik.
- **Diferensiasi Proses:** Pendampingan intensif (scaffolding) untuk kelompok yang memerlukan bimbingan dan tantangan soal HOTS untuk kelompok mahir.`);

    sections.push(`## 4. Langkah-Langkah Kegiatan Pembelajaran (${duration})
### A. Kegiatan Pendahuluan (15 Menit)
1. Guru membuka kelas dengan salam, doa bersama, dan mengecek kehadiran serta kesiapan belajar siswa.
2. **Apersepsi:** Mengaitkan materi sebelumnya dengan topik **${topic}** melalui pertanyaan pemantik.
${wantsIce ? `3. **Ice Breaking (5 Menit):** Permainan *Tebak Kata Kunci* terkait **${topic}** untuk membangkitkan fokus dan semangat belajar (*joyful learning*).\n` : ''}4. Guru menyampaikan tujuan pembelajaran, manfaat materi, dan alur kegiatan hari ini.

### B. Kegiatan Inti — Sintaks ${modelBelajar} (50 Menit)
1. **Orientasi pada Masalah / Eksplorasi:** Guru menampilkan fenomena atau studi kasus nyata mengenai **${topic}**. Siswa mengamati dan merumuskan pertanyaan awal.
2. **Organisasi Belajar & Diskusi Kelompok:** Siswa dibagi menjadi kelompok heterogen (3–4 orang) untuk mengerjakan aktivitas pada LKPD secara kolaboratif.
3. **Penyelidikan Terbimbing:** Guru berkeliling memfasilitasi diskusi, memberi pertanyaan pancingan, serta mendampingi siswa yang mengalami kesulitan.
4. **Presentasi & Penguatan Konsep:** Perwakilan kelompok mempresentasikan hasil kerjanya; kelompok lain memberi tanggapan konstruktif, lalu guru meluruskan dan menegaskan konsep kunci.

### C. Kegiatan Penutup & Refleksi (15 Menit)
1. Guru dan peserta didik bersama-sama menyimpulkan poin-poin penting materi **${topic}**.
2. **Refleksi Siswa:** Setiap siswa menuliskan 1 hal baru yang dipahami dan 1 hal yang masih ingin ditanyakan.
3. Guru memberikan asesmen formatif singkat, menyampaikan rencana pertemuan berikutnya, dan menutup pembelajaran dengan doa.`);
  }

  if (wantsLkpd) {
    sections.push(buildSmartLkpdSection(topic, subj));
  }
  if (wantsSoal) {
    sections.push(buildSmartHotsSection(topic, subj, prompt));
  }

  sections.push(buildSmartRubricSection(topic));
  sections.push(`## Pengayaan & Remedial
- **Pengayaan:** Siswa yang telah mencapai KKTP diberikan proyek mini atau soal tantangan HOTS berbasis studi kasus kontekstual tentang **${topic}**.
- **Remedial:** Siswa yang belum mencapai KKTP mengikuti bimbingan ulang menggunakan contoh bertahap (tutor sebaya / latihan terstruktur) lalu mengerjakan evaluasi ulang.`);

  const content = sections.join('\n\n');
  return {
    title,
    content,
    engine: 'AI Cerdas Kurikulum (Mode Standar)',
    model: 'smart-kurikulum-v1',
    isLiveAi: false
  };
}

function buildSmartLkpdSection(topic, subj) {
  return `## Lampiran: LKPD (Lembar Kerja Peserta Didik)
**Topik:** ${topic} (${subj}) • **Nama Kelompok:** ...........................

### Petunjuk Pengerjaan
1. Bacalah studi kasus di bawah ini bersama anggota kelompok Anda.
2. Diskusikan langkah penyelesaian secara runtut dan tuliskan alasan di balik setiap jawaban.
3. Siapkan 1 perwakilan untuk mempresentasikan hasil diskusi di depan kelas.

### Aktivitas Eksplorasi Bertahap
1. **[Tingkat Dasar — Pemahaman]:** Tuliskan kembali pengertian dan 2 ciri utama dari **${topic}** menggunakan bahasa kelompok Anda sendiri.
2. **[Tingkat Menengah — Aplikasi]:** Berikan 1 contoh penerapan **${topic}** dalam kehidupan sehari-hari di lingkungan rumah atau sekolah, lalu uraikan langkah kerjanya.
3. **[Tingkat Lanjut — HOTS / Analisis]:** Jika terjadi kesalahan pada langkah pertama dalam menyelesaikan persoalan **${topic}**, bagaimana dampaknya pada hasil akhir? Jelaskan cara memperbaikinya!
4. **[Refleksi Kelompok]:** Bagian mana yang paling menarik dan bagian mana yang paling menantang dari aktivitas hari ini?`;
}

function buildSmartHotsSection(topic, subj, hintText) {
  const numMatch = String(hintText || '').match(/\b(\d{1,2})\s*soal/i);
  const requestedCount = numMatch ? Math.min(Math.max(Number(numMatch[1]), 3), 10) : 5;

  const kisiRows = [
    `| 1 | Mengidentifikasi konsep dasar ${topic} | C2 (Memahami) | Pilihan Ganda / Isian | 15 |`,
    `| 2 | Menerapkan prinsip ${topic} pada konteks nyata | C3 (Menerapkan) | Pilihan Ganda / Uraian | 20 |`,
    `| 3 | Menganalisis permasalahan terkait ${topic} | C4 (Menganalisis) | Uraian HOTS | 25 |`,
    `| 4 | Mengevaluasi ketepatan strategi penyelesaian | C5 (Mengevaluasi) | Uraian HOTS | 20 |`,
    `| 5 | Merancang solusi kreatif berbasis ${topic} | C6 (Mencipta) | Studi Kasus | 20 |`
  ].join('\n');

  const qList = [];
  const bank = [
    `Jelaskan secara ringkas konsep inti **${topic}** dalam mata pelajaran ${subj} dan berikan 1 contoh penerapannya di kehidupan sehari-hari!`,
    `Sebuah kasus di lingkungan sekolah melibatkan penerapan **${topic}**. Langkah sistematis apa saja yang harus dilakukan untuk menyelesaikannya secara tepat?`,
    `*(HOTS — Analisis)* Bandingkan dua pendekatan berbeda dalam menyelesaikan persoalan **${topic}**. Pendekatan mana yang lebih efektif dan mengapa?`,
    `*(HOTS — Evaluasi)* Seorang siswa menyatakan kesimpulan yang kurang tepat mengenai **${topic}**. Identifikasi letak kekeliruan logikanya dan tuliskan perbaikan yang benar!`,
    `*(HOTS — Kreasi)* Rancanglah 1 contoh masalah kontekstual beserta langkah penyelesaian lengkapnya mengenai **${topic}** untuk didiskusikan teman sekelasmu!`,
    `Sebutkan faktor-faktor penting yang perlu diperhatikan agar tidak terjadi kesalahan saat mempraktikkan **${topic}**.`,
    `Bagaimana keterkaitan antara **${topic}** dengan materi lain dalam ${subj} yang sudah pernah kalian pelajari?`,
    `Analisislah manfaat penguasaan **${topic}** bagi pengembangan keterampilan berpikir kritis di era modern.`,
    `Buatlah ringkasan poin kunci (3–5 butir) yang paling penting diingat dari materi **${topic}**.`,
    `Berikan evaluasi terhadap hasil pemecahan masalah **${topic}** yang telah dikerjakan kelompokmu: apa kelebihannya dan apa yang masih dapat ditingkatkan?`
  ];
  for (let i = 0; i < requestedCount; i++) {
    qList.push(`${i + 1}. ${bank[i % bank.length]}`);
  }

  return `## Lampiran: Kisi-Kisi & Soal Evaluasi (${requestedCount} Soal)
### Kisi-Kisi Penilaian
| No | Indikator Pencapaian | Level Kognitif | Bentuk Soal | Bobot Skor |
| :---: | :--- | :---: | :---: | :---: |
${kisiRows}

### Daftar Soal Latihan / Evaluasi
${qList.join('\n')}

### Pedoman Kunci Jawaban & Penskoran
- **Skor Penuh (100% bobot):** Jawaban tepat, sistematis, memuat konsep inti **${topic}**, serta disertai alasan/contoh kontekstual yang jelas.
- **Skor Sebagian (60–80% bobot):** Konsep utama benar namun langkah penjelasan atau contoh pendukung masih kurang lengkap.
- **Skor Awal (20–50% bobot):** Baru menyebutkan sebagian istilah/konsep tanpa uraian analisis yang tepat.
- **Nilai Akhir:** \`(Total Skor Diperoleh / Total Skor Maksimal) × 100\`.`;
}

function buildSmartRubricSection(topic) {
  return `## Rubrik Penilaian Kinerja & Pemahaman
| Kriteria | Sangat Baik (4) | Baik (3) | Cukup (2) | Perlu Bimbingan (1) |
| :--- | :--- | :--- | :--- | :--- |
| **Pemahaman Konsep (${topic})** | Menjelaskan konsep sangat tepat, lengkap, dan memberi contoh nyata | Menjelaskan konsep dengan benar dan cukup lengkap | Memahami sebagian konsep namun masih kurang tepat | Belum mampu menjelaskan konsep dasar secara mandiri |
| **Ketepatan Analisis / Solusi** | Langkah runtut, kritis, dan hasil akhir akurat 100% | Langkah benar dengan kekeliruan kecil pada detail | Langkah masih belum runtut dan perlu arahan | Membutuhkan pendampingan penuh untuk menyelesaikan tugas |
| **Kolaborasi & Komunikasi** | Sangat aktif, menghargai pendapat teman, dan presentasi percaya diri | Aktif berdiskusi dan mampu menyampaikan hasil dengan baik | Terlibat terbatas dalam diskusi kelompok | Pasif dan belum berkontribusi dalam kerja kelompok |`;
}

/* ============================================================================
   KONVERTER MARKDOWN -> HTML RAPI (UNTUK PRATINJAU, CETAK A4 & EKSPOR WORD)
   ============================================================================ */
function formatInlineMarkdown(text) {
  let s = escapeHtml(text);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return s;
}

function renderAiMarkdownToHtml(markdown) {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(line)) {
      out.push('<hr class="ai-doc-hr" />');
      i++;
      continue;
    }

    // Headings
    const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const tag = level === 1 ? 'h2' : (level === 2 ? 'h3' : 'h4');
      out.push(`<${tag} class="ai-doc-h${level}">${formatInlineMarkdown(hMatch[2])}</${tag}>`);
      i++;
      continue;
    }

    // Markdown Table
    if (line.startsWith('|') && i + 1 < lines.length && /^\|?[\s:|-]+\|?$/.test(lines[i + 1].trim())) {
      const parseRow = rowStr =>
        rowStr.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim());

      const headers = parseRow(line);
      i += 2; // skip header & separator
      const bodyRows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(parseRow(lines[i]));
        i++;
      }

      out.push(`
        <div class="table-wrap" style="margin:10px 0 14px;">
          <table class="report-table ai-doc-table">
            <thead>
              <tr>${headers.map(h => `<th>${formatInlineMarkdown(h)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${bodyRows.map(r => `<tr>${headers.map((_, idx) => `<td>${formatInlineMarkdown(r[idx] || '')}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        </div>
      `);
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      out.push(`<ul class="ai-doc-list">${items.map(it => `<li>${formatInlineMarkdown(it)}</li>`).join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      out.push(`<ol class="ai-doc-list">${items.map(it => `<li>${formatInlineMarkdown(it)}</li>`).join('')}</ol>`);
      continue;
    }

    // Blockquote
    if (line.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      out.push(`<blockquote class="ai-doc-quote">${quoteLines.map(formatInlineMarkdown).join('<br/>')}</blockquote>`);
      continue;
    }

    // Paragraph
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^[-*_]{3,}$/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('|') &&
      !lines[i].trim().startsWith('>')
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    out.push(`<p class="ai-doc-p">${paraLines.map(formatInlineMarkdown).join('<br/>')}</p>`);
  }

  return out.join('\n');
}

/* ============================================================================
   SIMPAN KE ARSIP, SALIN, CETAK A4 & UNDUH WORD (.DOC)
   ============================================================================ */
function saveAiResultToArchive() {
  const st = window.aiMaterialsState;
  if (!st.generatedContent) {
    showToast('Belum ada hasil perangkat ajar untuk disimpan.', 'warning');
    return;
  }

  if (!Array.isArray(appState.teachingMaterials)) appState.teachingMaterials = [];
  const meta = st.generatedMeta || {};
  const category = meta.category || st.category || 'Modul Ajar';
  const cats = getMaterialCategories();
  if (!cats.includes(category)) {
    cats.push(category);
  }

  const nowIso = getTodayISO();
  const newItem = {
    id: generateId('mat'),
    title: (st.generatedTitle || `${category} — ${meta.subject || st.subject || 'Materi'}`).trim(),
    category,
    subject: meta.subject || st.subject || appState.profile?.mainSubject || 'Umum',
    className: meta.className || st.className || 'Semua Kelas',
    semester: appState.profile?.semester || 'Ganjil',
    academicYear: appState.profile?.academicYear || '2026/2027',
    status: 'Final',
    summary: st.generatedContent,
    linkUrl: '',
    fileName: '',
    fileSize: 0,
    fileType: '',
    isAiGenerated: true,
    createdAt: nowIso,
    updatedAt: nowIso
  };

  appState.teachingMaterials.unshift(newItem);
  saveState();
  showToast(`"${newItem.title}" berhasil disimpan ke Arsip Perangkat Ajar!`, 'success');
  window.materialsViewState.tab = 'archive';
  window.materialsViewState.category = 'ALL';
  renderCurrentView();
}

function copyAiMaterialText() {
  const text = window.aiMaterialsState.generatedContent || '';
  if (!text) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => showToast('Teks perangkat ajar berhasil disalin ke clipboard.', 'success'))
      .catch(() => fallbackCopyText(text));
  } else {
    fallbackCopyText(text);
  }
}

function fallbackCopyText(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('Teks perangkat ajar berhasil disalin.', 'success');
  } catch (e) {
    showToast('Gagal menyalin otomatis. Silakan gunakan mode Edit Manual untuk menyalin.', 'warning');
  }
}

function buildPrintableAiDocumentHtml(title, markdownContent) {
  const p = appState.profile || {};
  return `
    <div class="report-paper">
      ${buildKopSekolahHtml()}
      <div class="ai-doc-render ai-doc-print">
        ${renderAiMarkdownToHtml(markdownContent)}
      </div>
      <div class="signature-grid">
        <div><div>Mengetahui,<br/>Kepala Sekolah</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(p.principalName || '...........................')}</div><div>NIP. ${escapeHtml(p.principalNip || '-')}</div></div>
        <div></div>
        <div><div>${escapeHtml(p.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Guru Mata Pelajaran</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(p.teacherName || '...........................')}</div><div>NIP. ${escapeHtml(p.teacherNip || '-')}</div></div>
      </div>
    </div>
  `;
}

function printAiMaterial() {
  const st = window.aiMaterialsState;
  if (!st.generatedContent) return;
  printDocumentHtml(buildPrintableAiDocumentHtml(st.generatedTitle, st.generatedContent));
}

function downloadAiMaterialWord() {
  const st = window.aiMaterialsState;
  if (!st.generatedContent) return;
  const p = appState.profile || {};
  const safeName = (st.generatedTitle || 'Perangkat_Ajar_AI')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 60) || 'Perangkat_Ajar_AI';

  const docHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(st.generatedTitle || 'Perangkat Ajar')}</title>
<style>
  body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #111827; margin: 20mm; }
  .kop-header { text-align: center; border-bottom: 3px double #0f172a; padding-bottom: 10px; margin-bottom: 16px; }
  .kop-school { font-size: 15pt; font-weight: bold; text-transform: uppercase; }
  .kop-addr { font-size: 9.5pt; color: #475569; margin-top: 3px; }
  h2 { font-size: 14pt; color: #0f766e; margin: 14px 0 8px; }
  h3 { font-size: 12pt; color: #0f172a; margin: 14px 0 6px; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; }
  h4 { font-size: 11pt; color: #1e293b; margin: 10px 0 4px; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0 12px; font-size: 10pt; }
  th, td { border: 1px solid #64748b; padding: 6px 8px; vertical-align: top; text-align: left; }
  th { background: #f1f5f9; font-weight: bold; }
  ul, ol { margin: 4px 0 10px 20px; }
  li { margin-bottom: 4px; }
  .sig-table { width: 100%; border: none; margin-top: 28px; }
  .sig-table td { border: none; width: 45%; text-align: center; vertical-align: top; }
</style>
</head>
<body>
  <div class="kop-header">
    <div class="kop-school">${escapeHtml(p.schoolName || 'SEKOLAH / MADRASAH')}</div>
    <div class="kop-addr">${escapeHtml(p.schoolAddress || '')}${p.schoolNpsn ? ` • NPSN: ${escapeHtml(p.schoolNpsn)}` : ''}</div>
  </div>
  ${renderAiMarkdownToHtml(st.generatedContent)}
  <table class="sig-table">
    <tr>
      <td>Mengetahui,<br/>Kepala Sekolah<br/><br/><br/><br/><strong>${escapeHtml(p.principalName || '...........................')}</strong><br/>NIP. ${escapeHtml(p.principalNip || '-')}</td>
      <td>${escapeHtml(p.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Guru Mata Pelajaran<br/><br/><br/><br/><strong>${escapeHtml(p.teacherName || '...........................')}</strong><br/>NIP. ${escapeHtml(p.teacherNip || '-')}</td>
    </tr>
  </table>
</body>
</html>`;

  const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  showToast(`File "${safeName}.doc" berhasil diunduh (siap dibuka di Microsoft Word / Google Docs).`, 'success');
}
