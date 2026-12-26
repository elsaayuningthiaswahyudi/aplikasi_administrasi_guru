/* ============================================================================
   ai-materials.js — Studio Asisten AI Multimodal Perangkat Ajar Guru
   Mendukung:
   1. Teks & Dokumen Pedagogis Terbaik (Modul Ajar, RPP, Slide Presentasi, Soal PG/HOTS,
      LKPD, ATP, Prota/Promes, Peta Konsep, Poster, dll.) sesuai prompt guru
   2. Pembuatan Gambar / Ilustrasi / Poster Edukasi AI otomatis (Gemini Image, OpenAI Image,
      Flux AI Visual gratis tanpa API Key, + SVG Edukasi fallback anti-gagal)
   3. Revisi prompt lanjutan, Riwayat sesi, Simpan ke Arsip, Cetak A4, & Unduh Word (.doc)
   ============================================================================ */

const AI_CONFIG_STORAGE_KEY = 'siadmin_ai_config_v1';

const AI_SYSTEM_PROMPT = `Anda adalah Asisten AI Pendidikan Terbaik Indonesia — ahli Kurikulum Merdeka, Pembelajaran Mendalam (Deep Learning: Berkesadaran, Bermakna, Menggembirakan), desain media belajar visual, dan asesmen untuk jenjang PAUD, SD, SMP, SMA, hingga SMK.

ATURAN WAJIB:
1. IKUTI PROMPT GURU SECARA PRESISI:
   - Modul Ajar / RPP -> lengkap, operasional, konkret, siap mengajar.
   - Soal Pilihan Ganda (A-D) / Uraian HOTS -> tulis soal lengkap beserta opsi A, B, C, D nyata, kunci jawaban, dan pembahasan.
   - Slide Presentasi -> susun Slide 1 s/d Slide N dengan judul, poin visual ringkas, dan catatan presenter guru.
   - LKPD -> lembar kerja siap cetak dengan stimulus nyata, langkah bertahap, kolom pengerjaan, dan rubrik.
   - Gambar / Poster / Ilustrasi / Peta Konsep -> sertakan penanda [GAMBAR: deskripsi visual sangat detail dalam Bahasa Inggris (clean modern educational classroom illustration, bright vivid colors, high quality, no garbled text) | Keterangan gambar dalam Bahasa Indonesia].
2. Mulai langsung dari "# Judul" (H1) tanpa basa-basi pembuka/penutup. Gunakan "## ", "### ", dan tabel Markdown rapi.`;

const AI_PROMPT_PRESETS = [
  {
    label: 'Modul Ajar + Gambar',
    mode: 'doc_image',
    category: 'Modul Ajar',
    build: (subj, cls) =>
      `Buatkan Modul Ajar Kurikulum Merdeka yang lengkap, kreatif, dan menarik untuk mata pelajaran ${subj} kelas ${cls || 'VII-A'} dengan pendekatan Deep Learning (4 JP / 2 pertemuan). Lengkapi dengan gambar ilustrasi materi, pertanyaan pemantik, ice breaking 5 menit, LKPD kelompok, 5 soal HOTS + kunci jawaban, dan rubrik penilaian.`
  },
  {
    label: 'Gambar / Poster Edukasi',
    mode: 'image',
    category: 'Media / Presentasi',
    build: (subj, cls) =>
      `Buatkan gambar ilustrasi edukasi yang cerah, modern, dan menarik untuk membantu siswa kelas ${cls || 'VII-A'} memahami konsep inti mata pelajaran ${subj}, lengkap dengan panduan singkat cara guru menjelaskan gambar tersebut di kelas.`
  },
  {
    label: 'RPP 1 Lembar Interaktif',
    mode: 'document',
    category: 'RPP',
    build: (subj, cls) =>
      `Buatkan RPP 1 lembar yang ringkas, sangat operasional, dan menyenangkan untuk mata pelajaran ${subj} kelas ${cls || 'VII-A'} (2 x 40 menit). Sertakan tujuan terukur, ice breaking relevan, langkah Pendahuluan-Inti-Penutup yang aktif, serta instrumen penilaian.`
  },
  {
    label: 'Slide Presentasi Materi',
    mode: 'doc_image',
    category: 'Media / Presentasi',
    build: (subj, cls) =>
      `Buatkan rancangan Slide Presentasi (8 slide) yang menarik, padat, dan visual untuk mengajar mata pelajaran ${subj} kelas ${cls || 'VII-A'}. Sertakan gambar ilustrasi utama, poin singkat tiap slide, pertanyaan interaksi kelas, dan catatan presenter untuk guru.`
  },
  {
    label: '10 Soal PG & HOTS + Kunci',
    mode: 'document',
    category: 'Kisi-Kisi & Soal',
    build: (subj, cls) =>
      `Buatkan kisi-kisi penilaian dalam tabel beserta 10 soal evaluasi (7 soal pilihan ganda A-D + 3 soal uraian HOTS level C4-C6) untuk mata pelajaran ${subj} kelas ${cls || 'VII-A'}. Wajib sertakan kunci jawaban, pembahasan singkat, dan pedoman penskoran.`
  },
  {
    label: 'LKPD Kelompok + Rubrik',
    mode: 'document',
    category: 'LKPD / Bahan Ajar',
    build: (subj, cls) =>
      `Buatkan LKPD (Lembar Kerja Peserta Didik) yang kontekstual dan siap cetak untuk mata pelajaran ${subj} kelas ${cls || 'VII-A'}. Sertakan stimulus masalah nyata, aktivitas bertahap (dasar, menengah, HOTS), ruang refleksi siswa, kunci guru, dan rubrik skor 1-4.`
  }
];

const AI_FOLLOWUP_CHIPS = [
  'Buatkan gambar ilustrasi pendukung yang menarik untuk materi ini',
  'Tambahkan 5 soal pilihan ganda A-D beserta kunci jawaban & pembahasan',
  'Tambahkan LKPD kerja kelompok siap cetak',
  'Tambahkan kegiatan ice breaking 5 menit di awal pelajaran',
  'Tambahkan rubrik penilaian tabel skor 1-4',
  'Buat bahasa lebih sederhana & ringkas agar mudah dipahami siswa'
];

let memoryAiClientConfig = {
  provider: 'gemini',
  apiKey: '',
  model: ''
};

window.aiMaterialsState = {
  prompt: '',
  mode: 'auto', // 'auto' | 'document' | 'doc_image' | 'image'
  aspectRatio: '16:9',
  category: '',
  subject: '',
  className: '',
  duration: '2 x 40 Menit (1 Pertemuan)',
  style: 'Otomatis',
  followUp: '',
  isGenerating: false,
  regeneratingImgId: null,
  editMode: false,
  showSettings: false,
  showAdvancedParams: false,
  generatedTitle: '',
  generatedContent: '',
  generatedImages: [], // [{ id, caption, prompt, url, engine, fallbackSvg }]
  generatedMeta: null,
  history: [],
  serverStatus: null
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
      ? `Koneksi AI Live (${provider.toUpperCase()}) aktif${typeof isDemoMode === 'function' && isDemoMode() ? ' pada sesi demo ini' : ''}.`
      : 'API Key pribadi dikosongkan.',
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
      text: `AI Multimodal Aktif • ${srv.label || 'Server AI'} (${srv.model || 'Pro'}) + Gambar AI`
    };
  }
  if (localCfg.apiKey) {
    const labels = { gemini: 'Google Gemini', openai: 'OpenAI', groq: 'Groq AI', openrouter: 'OpenRouter' };
    return {
      tone: 'live',
      text: `AI Multimodal Aktif • ${labels[localCfg.provider] || localCfg.provider} + Gambar AI`
    };
  }
  return {
    tone: 'smart',
    text: 'AI Siap Pakai (Dokumen + Generator Gambar AI) • Opsional hubungkan Gemini/OpenAI'
  };
}

/* ============================================================================
   DETEKSI INTENT PROMPT GURU (TEKS / GAMBAR / DOKUMEN + GAMBAR)
   ============================================================================ */
function detectPromptIntent(prompt, selectedMode) {
  const text = String(prompt || '').toLowerCase();
  const asksImage = /\b(gambar|ilustrasi|poster|infografis|komik|kartun|sketsa|gambarlah|gambarkan|lukiskan|visual|foto|mewarnai|diagram gambar|peta pikiran bergambar|flashcard bergambar|image|illustration|drawing)\b/i.test(text);
  const asksDoc = /\b(modul ajar|rpp|atp|silabus|prota|promes|lkpd|lembar kerja|kisi|soal|evaluasi|ulangan|ujian|slide|presentasi|rubrik|asesmen|materi lengkap|skenario|rencana pembelajaran)\b/i.test(text);

  if (selectedMode === 'image') return { mode: 'image', wantDoc: false, wantImage: true };
  if (selectedMode === 'doc_image') return { mode: 'doc_image', wantDoc: true, wantImage: true };
  if (selectedMode === 'document') return { mode: 'document', wantDoc: true, wantImage: false };

  // Mode Otomatis: deteksi cerdas dari isi prompt guru
  if (asksImage && asksDoc) return { mode: 'doc_image', wantDoc: true, wantImage: true };
  if (asksImage && !asksDoc) return { mode: 'image', wantDoc: false, wantImage: true };
  return { mode: 'document', wantDoc: true, wantImage: false };
}

/* ============================================================================
   RENDER STUDIO ASISTEN AI PERANGKAT AJAR
   ============================================================================ */
function renderAiMaterialsTab() {
  const st = window.aiMaterialsState;
  const p = appState.profile || {};
  const cats = getMaterialCategories();
  const subjects = Array.from(new Set([...(appState.subjects || []), p.mainSubject || ''].filter(Boolean)));
  const classes = getUniqueClasses();

  if (!st.category || !cats.includes(st.category)) {
    const activeCat = window.materialsViewState?.category;
    st.category = (activeCat && activeCat !== 'ALL' && cats.includes(activeCat))
      ? activeCat
      : (cats[0] || 'Modul Ajar');
  }
  if (!st.subject) st.subject = p.mainSubject || subjects[0] || 'Matematika';
  if (!st.className && classes.length > 0) st.className = classes[0];
  if (!st.serverStatus) checkAiServerAvailability();

  const connInfo = getAiConnectionBadgeInfo();
  const cfg = getAiClientConfig();

  const modeOptions = [
    { key: 'auto', label: 'Otomatis (Sesuai Prompt)' },
    { key: 'document', label: 'Dokumen Ajar' },
    { key: 'doc_image', label: 'Dokumen + Gambar AI' },
    { key: 'image', label: 'Gambar / Poster AI' }
  ];

  return `
    <div class="stack">
      <!-- Header Studio AI yang Rapi & Elegan -->
      <div class="ai-hero-banner">
        <div class="ai-hero-main">
          <div class="ai-hero-icon">${ICONS.sparkles}</div>
          <div>
            <div class="row" style="gap:8px;margin-bottom:4px;">
              <h3 class="ai-hero-title">Studio AI Perangkat Ajar &amp; Visual</h3>
              <span class="ai-status-pill ${connInfo.tone}">${escapeHtml(connInfo.text)}</span>
            </div>
            <p class="ai-hero-desc">
              Tuliskan prompt apa saja — mulai dari <strong>Modul Ajar, RPP, Slide Presentasi, LKPD, Soal PG &amp; HOTS</strong>, hingga <strong>Gambar Ilustrasi &amp; Poster Edukasi</strong>. AI menyesuaikan 100% sesuai permintaan Anda.
            </p>
          </div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" onclick="window.aiMaterialsState.showSettings = !window.aiMaterialsState.showSettings; renderCurrentView();">
          ${icon('edit')} ${st.showSettings ? 'Tutup Pengaturan' : 'Pengaturan AI'}
        </button>
      </div>

      ${st.showSettings ? renderAiSettingsPanel(cfg) : ''}

      <!-- Composer Prompt Utama -->
      <div class="card ai-composer-card">
        <div class="card-body">
          <!-- Mode Output Segmented Bar -->
          <div class="ai-composer-top">
            <div class="ai-mode-bar" role="group" aria-label="Mode hasil AI">
              ${modeOptions.map(opt => `
                <button
                  type="button"
                  class="ai-mode-pill ${st.mode === opt.key ? 'active' : ''}"
                  onclick="window.aiMaterialsState.mode='${opt.key}'; renderCurrentView();"
                >${escapeHtml(opt.label)}</button>
              `).join('')}
            </div>

            <button
              type="button"
              class="btn btn-outline btn-xs"
              onclick="window.aiMaterialsState.showAdvancedParams = !window.aiMaterialsState.showAdvancedParams; renderCurrentView();"
            >
              ${st.showAdvancedParams ? 'Sembunyikan Detail Kelas' : `Detail: ${escapeHtml(st.subject)} • ${escapeHtml(st.className || 'Semua Kelas')}`}
            </button>
          </div>

          <!-- Kotak Prompt Utama -->
          <div class="ai-prompt-wrap">
            <textarea
              id="ai-prompt-input"
              class="textarea ai-prompt-box"
              rows="4"
              placeholder="Ketik permintaan Anda di sini... Contoh:&#10;• Buatkan gambar ilustrasi siklus air yang cerah dan mudah dipahami siswa kelas 5 SD&#10;• Buatkan Modul Ajar IPA Kelas VII tentang Tata Surya lengkap dengan gambar planet, LKPD, dan 5 soal PG + kunci jawaban&#10;• Buatkan 8 slide presentasi materi Teks Deskripsi Bahasa Indonesia yang menarik"
              oninput="window.aiMaterialsState.prompt = this.value"
              onkeydown="if((event.metaKey || event.ctrlKey) && event.key === 'Enter'){ event.preventDefault(); runAiMaterialGenerator(false); }"
            >${escapeHtml(st.prompt)}</textarea>
          </div>

          <!-- Inspirasi Prompt Cepat -->
          <div class="ai-presets-wrap">
            <span class="ai-presets-label">Contoh cepat:</span>
            ${AI_PROMPT_PRESETS.map((preset, idx) => `
              <button type="button" class="quick-fill-chip" onclick="applyAiPromptPreset(${idx})">
                ${escapeHtml(preset.label)}
              </button>
            `).join('')}
          </div>

          <!-- Parameter Tambahan (Ringkas & Bisa Dibuka/Tutup) -->
          ${st.showAdvancedParams ? `
            <div class="ai-params-drawer">
              <div class="ai-params-grid">
                <div class="form-group">
                  <label class="form-label" for="ai-param-cat">Kategori Arsip</label>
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
                  <input id="ai-param-class" class="input input-sm" value="${escapeHtml(st.className)}" placeholder="Kelas 5 SD, VII-A, X IPA 1..." oninput="window.aiMaterialsState.className = this.value" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="ai-param-duration">Alokasi Waktu</label>
                  <input id="ai-param-duration" class="input input-sm" value="${escapeHtml(st.duration)}" placeholder="2 x 40 Menit / 4 JP..." oninput="window.aiMaterialsState.duration = this.value" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="ai-param-style">Model Belajar</label>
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
                <div class="form-group">
                  <label class="form-label" for="ai-param-ratio">Rasio Gambar AI</label>
                  <select id="ai-param-ratio" class="select select-sm" onchange="window.aiMaterialsState.aspectRatio = this.value">
                    <option value="16:9" ${st.aspectRatio === '16:9' ? 'selected' : ''}>Lanskap 16:9 (Slide / Materi)</option>
                    <option value="1:1" ${st.aspectRatio === '1:1' ? 'selected' : ''}>Persegi 1:1 (Poster / Kartu)</option>
                  </select>
                </div>
              </div>
            </div>
          ` : ''}

          <!-- Baris Aksi Generate -->
          <div class="ai-action-row">
            <span class="form-hint">
              Tips: Ketik kata <strong>"gambar"</strong> / <strong>"ilustrasi"</strong> / <strong>"poster"</strong> di prompt untuk otomatis membuat gambar AI. Tekan <code>Ctrl+Enter</code> untuk kirim cepat.
            </span>
            <div class="row" style="gap:8px;">
              ${st.prompt ? `
                <button type="button" class="btn btn-outline btn-sm" ${st.isGenerating ? 'disabled' : ''} onclick="window.aiMaterialsState.prompt=''; renderCurrentView();">
                  Bersihkan
                </button>
              ` : ''}
              <button type="button" class="btn btn-primary" ${st.isGenerating ? 'disabled' : ''} onclick="runAiMaterialGenerator(false)">
                ${icon('sparkles')} ${st.isGenerating ? 'AI Sedang Berkarya...' : 'Buat dengan AI'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Riwayat Cepat Sesi Ini -->
      ${st.history.length > 1 && !st.isGenerating ? `
        <div class="ai-history-bar">
          <span class="ai-presets-label">Riwayat sesi:</span>
          ${st.history.map((h, idx) => `
            <button
              type="button"
              class="quick-fill-chip ${h.title === st.generatedTitle && h.content === st.generatedContent ? 'active' : ''}"
              onclick="loadAiHistoryItem(${idx})"
            >${escapeHtml(h.title.length > 42 ? h.title.slice(0, 42) + '...' : h.title)}</button>
          `).join('')}
        </div>
      ` : ''}

      ${st.isGenerating ? `
        <div class="card ai-loading-card">
          <div class="card-body" style="text-align:center;padding:38px 20px;">
            <div class="ai-spinner"></div>
            <h4 style="margin:14px 0 6px;font-size:16px;">AI sedang menyusun perangkat ajar &amp; visual sesuai prompt Anda...</h4>
            <p class="text-muted" style="margin:0;font-size:13px;">Mohon tunggu beberapa detik, hasil akan tampil rapi dan langsung siap digunakan.</p>
          </div>
        </div>
      ` : ''}

      ${(st.generatedContent || st.generatedImages.length > 0) && !st.isGenerating ? renderAiResultCard(st) : ''}
    </div>
  `;
}

function renderAiSettingsPanel(cfg) {
  const srv = window.aiMaterialsState.serverStatus;
  return `
    <div class="card ai-settings-panel">
      <div class="card-header">
        <div>
          <h3 class="card-title">Pengaturan Koneksi AI Terbaik (Opsional)</h3>
          <p class="card-subtitle">
            ${srv?.configured
              ? `Server Vercel sudah aktif menggunakan ${escapeHtml(srv.label)} (${escapeHtml(srv.model)}). Semua guru langsung menikmati AI Live + Gambar AI tanpa pengaturan tambahan.`
              : 'Hubungkan API Key gratis dari Google AI Studio (Gemini 2.5 Flash — mendukung Teks & Gambar AI) atau OpenAI / Groq. Untuk aktif otomatis bagi semua guru, admin cukup menambah GEMINI_API_KEY di Environment Variables Vercel.'}
          </p>
        </div>
      </div>
      <div class="card-body">
        <form class="form-grid" onsubmit="saveAiClientConfigFromForm(event)">
          <div class="form-group">
            <label class="form-label" for="ai-cfg-provider">Penyedia AI</label>
            <select id="ai-cfg-provider" class="select select-sm">
              <option value="gemini" ${cfg.provider === 'gemini' ? 'selected' : ''}>Google Gemini 2.5 Flash (Direkomendasikan • Gratis di aistudio.google.com)</option>
              <option value="openai" ${cfg.provider === 'openai' ? 'selected' : ''}>OpenAI (GPT-4o / GPT-Image)</option>
              <option value="groq" ${cfg.provider === 'groq' ? 'selected' : ''}>Groq AI — Llama 3.3 70B (Gratis &amp; Super Cepat)</option>
              <option value="openrouter" ${cfg.provider === 'openrouter' ? 'selected' : ''}>OpenRouter (Multi-Model Terbaik)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="ai-cfg-model">Nama Model (Opsional — Kosongkan = Terbaik Otomatis)</label>
            <input id="ai-cfg-model" class="input input-sm" value="${escapeHtml(cfg.model)}" placeholder="Contoh: gemini-2.5-flash / gemini-2.5-pro / gpt-4o" />
          </div>
          <div class="form-group full">
            <label class="form-label" for="ai-cfg-key">API Key (Disimpan lokal di browser Anda)</label>
            <input id="ai-cfg-key" type="password" class="input input-sm" value="${escapeHtml(cfg.apiKey)}" placeholder="Tempel API Key di sini (mis. AIza... / sk-... / gsk_...)" autocomplete="off" />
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

function renderAiImagesGallery(images) {
  if (!Array.isArray(images) || images.length === 0) return '';
  const st = window.aiMaterialsState;
  return `
    <div class="ai-images-section">
      <div class="ai-images-header">
        <span class="form-label" style="margin:0;">Visual / Gambar Ilustrasi Hasil AI (${images.length})</span>
        <span class="form-hint">Klik gambar untuk memperbesar, unduh PNG, atau buat variasi baru</span>
      </div>
      <div class="ai-images-grid ${images.length === 1 ? 'single' : ''}">
        ${images.map((img, idx) => `
          <figure class="ai-image-card">
            <div class="ai-image-frame" onclick="previewAiImageModal(${idx})">
              <img
                src="${escapeHtml(img.url)}"
                alt="${escapeHtml(img.caption || 'Ilustrasi AI')}"
                loading="eager"
                onerror="handleAiImageFallback(this, ${idx})"
              />
              ${st.regeneratingImgId === img.id ? `
                <div class="ai-img-overlay-loading">
                  <div class="ai-spinner"></div>
                  <span>Membuat variasi gambar baru...</span>
                </div>
              ` : ''}
            </div>
            <figcaption class="ai-image-caption">
              <div class="ai-image-caption-text">
                <strong>${escapeHtml(img.caption || 'Ilustrasi Pembelajaran')}</strong>
                <span>${escapeHtml(img.engine || 'AI Visual')}</span>
              </div>
              <div class="row" style="gap:6px;">
                <button type="button" class="btn btn-outline btn-xs" ${st.regeneratingImgId === img.id ? 'disabled' : ''} onclick="regenerateAiImage(${idx})" title="Buat variasi gambar baru">
                  ${icon('sparkles')} Variasi Baru
                </button>
                <button type="button" class="btn btn-primary btn-xs" onclick="downloadAiImage(${idx})" title="Unduh gambar">
                  ${icon('download')} Unduh
                </button>
              </div>
            </figcaption>
          </figure>
        `).join('')}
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
            ${st.generatedImages.length > 0 ? `<span class="badge badge-indigo">${st.generatedImages.length} Gambar AI</span>` : ''}
            <span class="badge badge-neutral">${escapeHtml(meta.subject || st.subject)} • ${escapeHtml(meta.className || st.className || 'Semua Kelas')}</span>
          </div>
          <h3 class="card-title">${escapeHtml(st.generatedTitle || 'Hasil Perangkat Ajar AI')}</h3>
        </div>
        <div class="row" style="gap:7px;">
          <button type="button" class="btn btn-outline btn-xs" onclick="window.aiMaterialsState.editMode = !window.aiMaterialsState.editMode; renderCurrentView();">
            ${icon('edit')} ${st.editMode ? 'Lihat Pratinjau' : 'Edit Manual'}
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
            <span><strong>Mode AI Cepat Standar:</strong> Dokumen &amp; visual langsung dibuat sesuai prompt. Untuk kecerdasan AI paling mendalam (Gemini 2.5 / GPT-4o), hubungkan API Key gratis di Pengaturan AI.</span>
            <button type="button" class="btn btn-outline btn-xs" onclick="window.aiMaterialsState.showSettings=true; renderCurrentView();">Hubungkan Gemini / OpenAI</button>
          </div>
        ` : ''}

        <!-- Galeri Gambar AI (jika ada) -->
        ${renderAiImagesGallery(st.generatedImages)}

        <!-- Konten Dokumen Rapi / Mode Edit -->
        ${st.editMode ? `
          <div class="stack" style="gap:10px;">
            <div class="form-group">
              <label class="form-label" for="ai-edit-title">Judul Dokumen</label>
              <input id="ai-edit-title" class="input" value="${escapeHtml(st.generatedTitle)}" oninput="window.aiMaterialsState.generatedTitle = this.value" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ai-edit-content">Isi Perangkat Ajar (Format Markdown)</label>
              <textarea id="ai-edit-content" class="textarea" rows="18" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;line-height:1.6;" oninput="window.aiMaterialsState.generatedContent = this.value">${escapeHtml(st.generatedContent)}</textarea>
            </div>
          </div>
        ` : (st.generatedContent ? `
          <div class="ai-doc-render">
            ${renderAiMarkdownToHtml(st.generatedContent)}
          </div>
        ` : '')}

        <!-- Kotak Revisi / Prompt Lanjutan -->
        <div class="ai-followup-section">
          <div class="form-label" style="margin-bottom:6px;">Sempurnakan / Tambahkan dengan Prompt Lanjutan</div>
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
              placeholder="Contoh: Buatkan gambar ilustrasinya, tambahkan 5 soal PG A-D + kunci, atau ubah untuk kelas 4 SD..."
              oninput="window.aiMaterialsState.followUp = this.value"
              onkeydown="if(event.key==='Enter'){ event.preventDefault(); runAiMaterialGenerator(true); }"
            />
            <button type="button" class="btn btn-primary btn-sm" onclick="runAiMaterialGenerator(true)">
              ${icon('sparkles')} Sempurnakan
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

/* ============================================================================
   PRESET, RIWAYAT & EKSEKUSI GENERATOR AI MULTIMODAL
   ============================================================================ */
function applyAiPromptPreset(idx) {
  const preset = AI_PROMPT_PRESETS[idx];
  if (!preset) return;
  const st = window.aiMaterialsState;
  const cats = getMaterialCategories();
  if (cats.includes(preset.category)) st.category = preset.category;
  st.mode = preset.mode || 'auto';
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

function loadAiHistoryItem(idx) {
  const item = window.aiMaterialsState.history[idx];
  if (!item) return;
  const st = window.aiMaterialsState;
  st.generatedTitle = item.title;
  st.generatedContent = item.content;
  st.generatedImages = Array.isArray(item.images) ? [...item.images] : [];
  st.generatedMeta = item.meta || null;
  st.editMode = false;
  renderCurrentView();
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
      showToast('Tulis instruksi penyempurnaan terlebih dahulu.', 'warning');
      return;
    }
    if (!st.generatedContent && st.generatedImages.length === 0) {
      showToast('Buat perangkat ajar terlebih dahulu sebelum merevisi.', 'warning');
      return;
    }
  } else if (!promptVal) {
    showToast('Masukkan prompt permintaan Anda terlebih dahulu.', 'warning');
    document.getElementById('ai-prompt-input')?.focus();
    return;
  }

  const activeText = isFollowUp ? followUpVal : promptVal;
  const intent = detectPromptIntent(activeText, isFollowUp ? 'auto' : st.mode);

  const payload = {
    prompt: promptVal,
    mode: intent.mode,
    aspectRatio: st.aspectRatio || '16:9',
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
    const srv = await checkAiServerAvailability();

    // 1. Jalur Utama: Server AI Vercel (terbaik & otomatis)
    if (srv && srv.configured) {
      try {
        result = await callVercelAiEndpoint(payload);
      } catch (srvErr) {
        console.warn('AI Server gagal, mencoba jalur cadangan:', srvErr);
      }
    }

    // 2. Jalur Kedua: API Key pribadi guru (Gemini / OpenAI / Groq / OpenRouter)
    if (!result && localCfg.apiKey) {
      try {
        result = await callDirectAiProvider(localCfg, payload, intent);
      } catch (directErr) {
        showToast(`Koneksi ${localCfg.provider.toUpperCase()} gagal: ${directErr.message}. Menggunakan Mode AI Cepat.`, 'warning');
      }
    }

    // 3. Jalur Ketiga: Smart Generator Cerdas + Generator Gambar AI (Flux AI + SVG Fallback)
    if (!result) {
      result = await generateSmartMultimodalFallback(payload, intent);
    }

    // Jika guru meminta gambar (mode image / doc_image / follow-up minta gambar) tapi belum ada gambar, buatkan otomatis!
    let finalImages = Array.isArray(result.images) ? [...result.images] : [];
    if (isFollowUp && st.generatedImages.length > 0 && finalImages.length === 0) {
      finalImages = [...st.generatedImages];
    }
    if (intent.wantImage && finalImages.length === 0) {
      const topic = inferTopicFromPrompt(activeText || promptVal, payload.subject);
      const visPrompt = buildEducationalImagePrompt(activeText || promptVal, topic, payload.subject, payload.className);
      const imgObj = await createAiImageObject(visPrompt, `Ilustrasi: ${topic}`, payload.aspectRatio, localCfg, srv);
      finalImages.push(imgObj);
    }

    // Pastikan setiap gambar punya fallback SVG anti-rusak
    finalImages = finalImages.map((img, i) => ({
      ...img,
      id: img.id || `img_${Date.now()}_${i}`,
      fallbackSvg: img.fallbackSvg || buildEducationalFallbackSvgDataUri(img.caption || result.title, payload.subject, payload.className, img.prompt || promptVal)
    }));

    st.generatedTitle = result.title;
    st.generatedContent = result.content;
    st.generatedImages = finalImages;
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
      title: st.generatedTitle,
      content: st.generatedContent,
      images: [...finalImages],
      meta: st.generatedMeta
    });
    if (st.history.length > 6) st.history.pop();

    showToast(
      isFollowUp
        ? 'Perangkat ajar berhasil disempurnakan!'
        : `Berhasil dibuat${finalImages.length > 0 ? ` (${finalImages.length} gambar AI)` : ''} — ${result.engine}`,
      'success'
    );
  } catch (err) {
    showToast(`Gagal memproses AI: ${err?.message || 'Kesalahan tak terduga'}`, 'error');
  } finally {
    st.isGenerating = false;
    renderCurrentView();
  }
}

/* ============================================================================
   PEMBUATAN GAMBAR AI (GEMINI IMAGE -> OPENAI IMAGE -> FLUX AI -> SVG FALLBACK)
   ============================================================================ */
function buildEducationalImagePrompt(rawPrompt, topic, subject, className) {
  return `High-quality educational classroom illustration about "${rawPrompt}" (topic: ${topic}, subject: ${subject}, level: ${className}). Clean modern textbook diagram and colorful vector-inspired artwork, friendly inviting educational aesthetic, clear visual storytelling, crisp lighting, rich details, balanced composition, no garbled text or watermarks`;
}

function buildPollinationsFluxUrl(visualPrompt, aspectRatio = '16:9', seed = null) {
  const s = seed || (Math.floor(Math.random() * 900000) + 100000);
  const w = aspectRatio === '1:1' ? 1024 : 1152;
  const h = aspectRatio === '1:1' ? 1024 : 720;
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(visualPrompt)}?width=${w}&height=${h}&seed=${s}&nologo=true&model=flux`;
}

async function createAiImageObject(visualPrompt, caption, aspectRatio = '16:9', localCfg = null, srv = null) {
  const id = `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const cfg = localCfg || getAiClientConfig();

  // 1. Jika Server Vercel aktif, panggil /api/ai-perangkat action:'image'
  if (srv && srv.configured && typeof fetch === 'function') {
    try {
      const res = await fetch('/api/ai-perangkat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'image', imagePrompt: visualPrompt, aspectRatio })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok && data?.url) {
        return { id, caption, prompt: visualPrompt, url: data.url, engine: data.engine || 'AI Visual Server' };
      }
    } catch (e) {}
  }

  // 2. Jika guru punya Gemini API Key pribadi -> Gemini Native Image Generation
  if (cfg.apiKey && cfg.provider === 'gemini' && typeof fetch === 'function') {
    for (const m of ['gemini-2.5-flash-image', 'gemini-2.0-flash-exp-image-generation']) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: visualPrompt }] }],
            generationConfig: { responseModalities: ['IMAGE', 'TEXT'] }
          })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          const parts = data?.candidates?.[0]?.content?.parts || [];
          const imgPart = parts.find(p => p.inlineData && p.inlineData.data);
          if (imgPart) {
            const mime = imgPart.inlineData.mimeType || 'image/png';
            return {
              id,
              caption,
              prompt: visualPrompt,
              url: `data:${mime};base64,${imgPart.inlineData.data}`,
              engine: `Gemini Image (${m})`
            };
          }
        }
      } catch (e) {}
    }
  }

  // 3. Jika guru punya OpenAI API Key pribadi -> OpenAI Image
  if (cfg.apiKey && cfg.provider === 'openai' && typeof fetch === 'function') {
    try {
      const res = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.apiKey}`
        },
        body: JSON.stringify({
          model: 'dall-e-3',
          prompt: visualPrompt,
          size: aspectRatio === '1:1' ? '1024x1024' : '1792x1024'
        })
      });
      const data = await res.json().catch(() => ({}));
      const imgUrl = data?.data?.[0]?.url;
      if (res.ok && imgUrl) {
        return { id, caption, prompt: visualPrompt, url: imgUrl, engine: 'OpenAI DALL-E 3' };
      }
    } catch (e) {}
  }

  // 4. Generator Gambar AI Gratis Berkualitas Tinggi (Flux AI via Pollinations)
  return {
    id,
    caption,
    prompt: visualPrompt,
    url: buildPollinationsFluxUrl(visualPrompt, aspectRatio),
    engine: 'Flux AI Visual'
  };
}

/* Fallback Poster/Infografis Edukasi SVG Berkualitas Tinggi jika jaringan gambar eksternal terblokir */
function buildEducationalFallbackSvgDataUri(titleText, subject, className, detailText = '') {
  const safeTitle = escapeXml(String(titleText || 'Ilustrasi Pembelajaran').slice(0, 56));
  const safeSubj = escapeXml(String(subject || 'Pendidikan').slice(0, 32));
  const safeCls = escapeXml(String(className || 'Kelas').slice(0, 24));
  const safeDetail = escapeXml(String(detailText || '').replace(/\s+/g, ' ').slice(0, 95));
  const school = escapeXml((appState?.profile?.schoolName || 'Aplikasi Administrasi Guru').slice(0, 48));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1152" height="720" viewBox="0 0 1152 720">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f766e"/>
      <stop offset="55%" stop-color="#0d9488"/>
      <stop offset="100%" stop-color="#1d4ed8"/>
    </linearGradient>
    <linearGradient id="card" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.96"/>
      <stop offset="100%" stop-color="#f0fdfa" stop-opacity="0.96"/>
    </linearGradient>
  </defs>
  <rect width="1152" height="720" fill="url(#bg)"/>
  <circle cx="130" cy="110" r="140" fill="#ffffff" fill-opacity="0.08"/>
  <circle cx="1040" cy="610" r="190" fill="#ffffff" fill-opacity="0.09"/>
  <circle cx="960" cy="130" r="75" fill="#fde68a" fill-opacity="0.22"/>
  <rect x="64" y="56" width="1024" height="608" rx="30" fill="url(#card)"/>
  <rect x="108" y="100" width="240" height="40" rx="20" fill="#ccfbf1"/>
  <text x="228" y="126" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" fill="#0f766e">${safeSubj} • ${safeCls}</text>
  <text x="108" y="210" font-family="system-ui, -apple-system, sans-serif" font-size="40" font-weight="800" fill="#0f172a">${safeTitle}</text>
  <text x="108" y="256" font-family="system-ui, -apple-system, sans-serif" font-size="19" fill="#475569">${safeDetail}</text>
  <g transform="translate(108, 305)">
    <rect x="0" y="0" width="290" height="225" rx="20" fill="#ecfdf5" stroke="#99f6e4" stroke-width="2"/>
    <circle cx="52" cy="54" r="24" fill="#0f766e"/>
    <text x="52" y="61" text-anchor="middle" font-family="system-ui, sans-serif" font-size="20" font-weight="800" fill="#fff">1</text>
    <text x="28" y="118" font-family="system-ui, sans-serif" font-size="22" font-weight="700" fill="#0f172a">Amati &amp; Pahami</text>
    <text x="28" y="150" font-family="system-ui, sans-serif" font-size="16" fill="#475569">Eksplorasi konsep inti</text>
    <text x="28" y="176" font-family="system-ui, sans-serif" font-size="16" fill="#475569">melalui contoh nyata.</text>
    <rect x="322" y="0" width="290" height="225" rx="20" fill="#eff6ff" stroke="#bfdbfe" stroke-width="2"/>
    <circle cx="374" cy="54" r="24" fill="#2563eb"/>
    <text x="374" y="61" text-anchor="middle" font-family="system-ui, sans-serif" font-size="20" font-weight="800" fill="#fff">2</text>
    <text x="350" y="118" font-family="system-ui, sans-serif" font-size="22" font-weight="700" fill="#0f172a">Diskusi &amp; Analisis</text>
    <text x="350" y="150" font-family="system-ui, sans-serif" font-size="16" fill="#475569">Kolaborasi kelompok</text>
    <text x="350" y="176" font-family="system-ui, sans-serif" font-size="16" fill="#475569">memecahkan tantangan.</text>
    <rect x="644" y="0" width="290" height="225" rx="20" fill="#fef3c7" stroke="#fde68a" stroke-width="2"/>
    <circle cx="696" cy="54" r="24" fill="#d97706"/>
    <text x="696" y="61" text-anchor="middle" font-family="system-ui, sans-serif" font-size="20" font-weight="800" fill="#fff">3</text>
    <text x="672" y="118" font-family="system-ui, sans-serif" font-size="22" font-weight="700" fill="#0f172a">Karya &amp; Refleksi</text>
    <text x="672" y="150" font-family="system-ui, sans-serif" font-size="16" fill="#475569">Presentasikan solusi</text>
    <text x="672" y="176" font-family="system-ui, sans-serif" font-size="16" fill="#475569">dan simpulkan manfaat.</text>
  </g>
  <text x="108" y="615" font-family="system-ui, sans-serif" font-size="16" font-weight="600" fill="#64748b">${school} • Media Visual Pembelajaran</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function handleAiImageFallback(imgEl, idx) {
  const item = window.aiMaterialsState.generatedImages[idx];
  if (!item || imgEl.dataset.fallbackApplied === '1') return;
  imgEl.dataset.fallbackApplied = '1';
  const fallback = item.fallbackSvg || buildEducationalFallbackSvgDataUri(item.caption, window.aiMaterialsState.subject, window.aiMaterialsState.className, item.prompt);
  item.url = fallback;
  item.engine = 'Visual Infografis Edukasi';
  imgEl.src = fallback;
}

async function regenerateAiImage(idx) {
  const st = window.aiMaterialsState;
  const target = st.generatedImages[idx];
  if (!target) return;
  st.regeneratingImgId = target.id;
  renderCurrentView();
  try {
    const localCfg = getAiClientConfig();
    const srv = await checkAiServerAvailability();
    const nextImg = await createAiImageObject(target.prompt, target.caption, st.aspectRatio || '16:9', localCfg, srv);
    st.generatedImages[idx] = {
      ...nextImg,
      fallbackSvg: target.fallbackSvg
    };
    showToast('Variasi gambar AI baru berhasil dibuat!', 'success');
  } catch (err) {
    showToast('Gagal membuat variasi gambar baru.', 'error');
  } finally {
    st.regeneratingImgId = null;
    renderCurrentView();
  }
}

function previewAiImageModal(idx) {
  const img = window.aiMaterialsState.generatedImages[idx];
  if (!img) return;
  openModal({
    title: img.caption || 'Pratinjau Gambar AI',
    wide: true,
    bodyHtml: `
      <div class="stack" style="gap:12px;">
        <div style="text-align:center;background:var(--surface-alt);border-radius:12px;padding:10px;border:1px solid var(--border);">
          <img src="${escapeHtml(img.url)}" alt="${escapeHtml(img.caption)}" style="max-width:100%;max-height:66vh;border-radius:10px;display:inline-block;" />
        </div>
        <div class="form-hint">Engine: <strong>${escapeHtml(img.engine || 'AI Visual')}</strong></div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" onclick="closeModal()">Tutup</button>
      <button type="button" class="btn btn-primary" onclick="downloadAiImage(${idx})">${icon('download')} Unduh Gambar</button>
    `
  });
}

async function downloadAiImage(idx) {
  const img = window.aiMaterialsState.generatedImages[idx];
  if (!img || !img.url) return;
  const safeName = (img.caption || 'gambar_ai_pembelajaran')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 50) || 'gambar_ai';

  try {
    if (img.url.startsWith('data:')) {
      const ext = img.url.includes('svg+xml') ? 'svg' : 'png';
      const a = document.createElement('a');
      a.href = img.url;
      a.download = `${safeName}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast(`Gambar "${safeName}.${ext}" berhasil diunduh.`, 'success');
      return;
    }
    const res = await fetch(img.url);
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = `${safeName}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(objUrl), 10000);
    showToast(`Gambar "${safeName}.png" berhasil diunduh.`, 'success');
  } catch (e) {
    window.open(img.url, '_blank', 'noopener,noreferrer');
    showToast('Gambar dibuka di tab baru (klik kanan -> Simpan Gambar).', 'info');
  }
}

/* ============================================================================
   KONEKSI KE SERVER VERCEL & PROVIDER AI LANGSUNG
   ============================================================================ */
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
    images: Array.isArray(data.images) ? data.images : [],
    engine: `${data.provider || 'AI Server'} (${data.model || 'Live'})`,
    model: data.model || '',
    isLiveAi: true
  };
}

function buildDirectAiUserPrompt(payload, intent) {
  const lines = [
    `Mode Output: ${intent.mode}`,
    `Jenis Perangkat Ajar: ${payload.category}`,
    `Mata Pelajaran: ${payload.subject}`,
    `Jenjang / Kelas / Fase: ${payload.className}`,
    `Alokasi Waktu: ${payload.duration}`,
    payload.style && payload.style !== 'Otomatis' ? `Pendekatan / Model: ${payload.style}` : '',
    payload.profile?.teacherName ? `Nama Guru: ${payload.profile.teacherName}` : '',
    payload.profile?.schoolName ? `Sekolah: ${payload.profile.schoolName}` : '',
    payload.profile?.academicYear ? `Tahun Ajaran: ${payload.profile.academicYear} (Semester ${payload.profile.semester || 'Ganjil'})` : ''
  ].filter(Boolean);

  const imgHint = intent.wantImage
    ? '\nWAJIB sertakan 1–2 penanda [GAMBAR: deskripsi visual rinci dalam Bahasa Inggris untuk gambar edukasi | Keterangan singkat Bahasa Indonesia].'
    : '';

  if (payload.previousContent && payload.followUpInstruction) {
    return `KONTEKS IDENTITAS:\n${lines.join('\n')}\n\nDOKUMEN SEBELUMNYA:\n${payload.previousContent}\n\nINSTRUKSI REVISI GURU:\n${payload.followUpInstruction}${imgHint}\n\nTulis ulang dokumen lengkap yang sudah disempurnakan mulai dari judul "# ...".`;
  }
  return `KONTEKS IDENTITAS:\n${lines.join('\n')}\n\nPROMPT GURU:\n${payload.prompt}${imgHint}\n\nSusun hasil terbaik, lengkap, akurat, menarik, dan siap pakai.`;
}

async function callDirectAiProvider(cfg, payload, intent) {
  const userText = buildDirectAiUserPrompt(payload, intent);
  const provider = cfg.provider || 'gemini';
  let content = '';
  let engineLabel = '';
  let usedModel = '';

  if (provider === 'gemini') {
    const model = cfg.model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: AI_SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: userText }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 8192 }
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
    content = data?.candidates?.[0]?.content?.parts?.map(x => x.text || '').join('').trim() || '';
    engineLabel = `Google Gemini (${model})`;
    usedModel = model;
  } else {
    const endpointMap = {
      openai: { url: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini', label: 'OpenAI' },
      groq: { url: 'https://api.groq.com/openai/v1/chat/completions', model: 'llama-3.3-70b-versatile', label: 'Groq AI' },
      openrouter: { url: 'https://openrouter.ai/api/v1/chat/completions', model: 'google/gemini-2.5-flash', label: 'OpenRouter' }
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
        temperature: 0.7,
        messages: [
          { role: 'system', content: AI_SYSTEM_PROMPT },
          { role: 'user', content: userText }
        ]
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
    content = data?.choices?.[0]?.message?.content?.trim() || '';
    engineLabel = `${target.label} (${model})`;
    usedModel = model;
  }

  if (!content) throw new Error('Respons AI kosong.');

  // Parse penanda [GAMBAR: ... | ...] dan buat gambarnya
  const images = [];
  const rx = /\[GAMBAR:\s*([^|\]]+?)(?:\s*\|\s*([^\]]+))?\]/gi;
  let m;
  const found = [];
  while ((m = rx.exec(content)) !== null && found.length < 2) {
    found.push({ full: m[0], visualPrompt: m[1].trim(), caption: (m[2] || 'Ilustrasi Pembelajaran').trim() });
  }
  for (const f of found) {
    const imgObj = await createAiImageObject(f.visualPrompt, f.caption, payload.aspectRatio || '16:9', cfg, null);
    images.push(imgObj);
    content = content.replace(f.full, '').replace(/\n{3,}/g, '\n\n');
  }

  return {
    title: extractAiDocTitle(content, `${payload.category} — ${payload.subject}`),
    content: content.trim(),
    images,
    engine: engineLabel,
    model: usedModel,
    isLiveAi: true
  };
}

function extractAiDocTitle(md, fallback) {
  const m = String(md || '').match(/^#\s+(.+)$/m);
  return m && m[1] ? m[1].replace(/\*\*/g, '').trim() : fallback;
}

/* ============================================================================
   SMART GENERATOR MULTIMODAL (FALLBACK CERDAS & LENGKAP TANPA API KEY)
   Menyesuaikan format dengan jenis permintaan guru: Gambar/Poster, Slide,
   Soal PG A-D, LKPD, ATP, Prota/Promes, RPP, Modul Ajar, dll.
   ============================================================================ */
function inferTopicFromPrompt(prompt, subject) {
  const clean = String(prompt || '').replace(/\s+/g, ' ').trim();
  const patterns = [
    /(?:materi|topik|tema|bab|tentang|mengenai|ilustrasi|gambar|poster)\s+([^.,;\n()]{3,85})/i,
    /(?:modul ajar|rpp|lkpd|soal|slide|presentasi|atp|silabus|prota|promes)\s+(?:kurikulum\s+merdeka\s+)?(?:untuk\s+)?(?:mata pelajaran\s+)?([^.,;\n()]{3,85})/i
  ];
  for (const rx of patterns) {
    const m = clean.match(rx);
    if (m && m[1]) {
      const candidate = m[1]
        .replace(/^(kurikulum\s+merdeka|kurikulum\s+2013|ringkas|lengkap|interaktif|menarik|edukasi|yang\s+cerah)\s*/i, '')
        .replace(/\s+(dengan|yang|untuk|kelas|fase|lengkap|lengkapi|sertakan|namun|sangat|agar).*$/i, '')
        .trim();
      if (candidate.length >= 3 && !/^(yang|untuk|dan|di|ke|dari|ini|itu)$/i.test(candidate)) {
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

async function generateSmartMultimodalFallback(payload, intent) {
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
  const images = [];

  // Jika meminta gambar (mode image / doc_image / revisi minta gambar)
  if (intent.wantImage) {
    const imgPromptSource = followUp && /gambar|ilustrasi|poster|visual/i.test(followUp)
      ? `${followUp} — ${topic}`
      : (prompt || topic);
    const visualPrompt = buildEducationalImagePrompt(imgPromptSource, topic, subj, cls);
    const imgObj = await createAiImageObject(visualPrompt, `Ilustrasi Visual: ${topic}`, payload.aspectRatio || '16:9', null, null);
    images.push(imgObj);
  }

  // Mode Fokus Gambar / Poster Edukasi
  if (intent.mode === 'image' && !payload.previousContent) {
    const title = `Visual Edukasi — ${topic}`;
    const content = `# ${title}

## Deskripsi & Manfaat Media Visual
- **Topik Visual:** ${topic} (${subj} — ${cls})
- **Tujuan Penggunaan:** Mempermudah peserta didik memahami konsep **${topic}** secara visual, konkret, dan menyenangkan di kelas maupun pada slide/LKPD.
- **Saran Pemanfaatan Guru:**
  1. Tampilkan gambar di layar proyektor atau cetak pada lembar LKPD siswa.
  2. Ajukan pertanyaan pemantik: *"Bagian apa yang paling menarik perhatian kalian pada gambar ini, dan apa hubungannya dengan ${topic}?"*
  3. Minta siswa menjelaskan ulang alur/makna gambar dengan bahasa mereka sendiri secara berpasangan.`;

    return {
      title,
      content,
      images,
      engine: 'AI Visual & Kurikulum',
      model: 'flux-smart-v2',
      isLiveAi: false
    };
  }

  // Revisi lanjutan di Mode Cerdas
  if (payload.previousContent && followUp) {
    let updated = payload.previousContent.trim();
    const additions = [];
    if (/soal|hots|pilihan ganda|pg\b|uraian|kuis|evaluasi/i.test(followUp)) {
      additions.push(buildSmartHotsSection(topic, subj, followUp));
    }
    if (/lkpd|lembar kerja|kelompok/i.test(followUp)) {
      additions.push(buildSmartLkpdSection(topic, subj));
    }
    if (/ice\s*breaking|permainan|games|semangat/i.test(followUp)) {
      additions.push(`## Tambahan Kegiatan Ice Breaking (5 Menit)\n- **Nama Aktivitas:** *Estafet Kata Kunci ${topic}*\n- **Aturan Main:** Guru menyebutkan 1 konsep inti **${topic}**, siswa bergantian menyebutkan 1 contoh nyata di sekitar mereka dalam 5 detik.\n- **Manfaat:** Membangun suasana kelas yang fokus, aktif, dan menggembirakan.`);
    }
    if (/rubrik|penilaian|skor/i.test(followUp)) {
      additions.push(buildSmartRubricSection(topic));
    }
    if (/slide|presentasi/i.test(followUp)) {
      additions.push(buildSmartSlideSection(topic, subj, cls));
    }
    if (additions.length === 0 && images.length === 0) {
      additions.push(`## Catatan Penyempurnaan Sesuai Prompt Guru\n- **Instruksi:** ${followUp}\n- **Penyesuaian:** Struktur dan penjelasan materi **${topic}** (${subj} — ${cls}) telah disesuaikan agar lebih jelas, komunikatif, dan mudah langsung diterapkan.`);
    }
    if (additions.length > 0) {
      updated = `${updated}\n\n---\n\n${additions.join('\n\n')}`;
    }
    return {
      title: extractAiDocTitle(updated, `${cat} — ${topic}`),
      content: updated,
      images,
      engine: 'AI Cerdas Kurikulum',
      model: 'smart-kurikulum-v2',
      isLiveAi: false
    };
  }

  // Deteksi tipe dokumen khusus dari prompt
  const isSlide = /\b(slide|presentasi|powerpoint|ppt)\b/i.test(combinedIntent);
  const isProta = /prota|promes/i.test(cat) || /prota|promes/i.test(combinedIntent);
  const isAtp = /atp|silabus/i.test(cat) || /atp|silabus/i.test(combinedIntent);
  const isSoalOnly = (/\b(soal|kisi-kisi|ulangan|ujian|pilihan ganda)\b/i.test(combinedIntent) || /soal|kisi/i.test(cat)) && !/\b(modul ajar|rpp)\b/i.test(combinedIntent);

  const title = isSlide
    ? `Slide Presentasi — ${topic}`
    : isSoalOnly
      ? `Kisi-Kisi & Soal Evaluasi — ${topic}`
      : `${cat} — ${topic}`;

  const sections = [`# ${title}`];
  sections.push(`## 1. Identitas Perangkat Ajar
| Komponen | Keterangan |
| :--- | :--- |
| **Satuan Pendidikan** | ${school} |
| **Guru Pengampu** | ${teacher} |
| **Mata Pelajaran** | ${subj} |
| **Jenjang / Kelas / Fase** | ${cls} (${phase}) |
| **Semester / Tahun Ajaran** | ${sem} / ${year} |
| **Materi / Topik Utama** | ${topic} |
| **Alokasi Waktu** | ${duration} |`);

  if (isSlide) {
    sections.push(buildSmartSlideSection(topic, subj, cls));
  } else if (isSoalOnly) {
    sections.push(buildSmartHotsSection(topic, subj, prompt));
  } else if (isProta) {
    sections.push(`## 2. Program Tahunan (Prota) — ${subj} (${cls})
| No | Semester | Materi Pokok / Bab | Alokasi | Keterangan |
| :---: | :---: | :--- | :---: | :--- |
| 1 | Ganjil | Konsep Dasar ${topic} | 8 JP | Asesmen Awal & Formatif |
| 2 | Ganjil | Penerapan & Studi Kasus ${topic} | 10 JP | LKPD & Proyek Kelompok |
| 3 | Ganjil | Penilaian Tengah Semester (UTS) | 4 JP | Remedial & Pengayaan |
| 4 | Genap | Pengayaan & Aplikasi Lanjutan ${subj} | 12 JP | Praktik & Presentasi |
| 5 | Genap | Asesmen Sumatif Akhir (UAS) | 4 JP | Refleksi & Portofolio |`);
  } else if (isAtp) {
    sections.push(`## 2. Alur Tujuan Pembelajaran (ATP) — ${subj} (${cls})
| No | Elemen | Tujuan Pembelajaran | Materi Pokok | JP | Profil Lulusan | Asesmen |
| :---: | :--- | :--- | :--- | :---: | :--- | :--- |
| 1 | Pemahaman | Menjelaskan konsep dasar **${topic}** secara tepat | Konsep ${topic} | 2 JP | Penalaran Kritis | Kuis Awal |
| 2 | Penerapan | Memecahkan masalah kontekstual terkait **${topic}** | Aplikasi ${topic} | 4 JP | Kolaborasi, Kreatif | LKPD & Observasi |
| 3 | Refleksi | Mempresentasikan solusi **${topic}** dengan runtut | Evaluasi ${topic} | 2 JP | Komunikasi | Rubrik & Sumatif |`);
  } else {
    let modelBelajar = payload.style && payload.style !== 'Otomatis' ? payload.style : 'Problem Based Learning (PBL) & Pembelajaran Mendalam';
    if (/pjbl|proyek|project/i.test(combinedIntent)) modelBelajar = 'Project Based Learning (PjBL)';
    else if (/discovery/i.test(combinedIntent)) modelBelajar = 'Discovery Learning';
    else if (/diferensiasi/i.test(combinedIntent)) modelBelajar = 'Pembelajaran Berdiferensiasi';

    sections.push(`## 2. Tujuan Pembelajaran & Pemahaman Bermakna
1. Peserta didik mampu menjelaskan konsep utama **${topic}** dengan bahasa sendiri secara akurat.
2. Peserta didik mampu menganalisis dan memecahkan permasalahan nyata terkait **${topic}** melalui kerja kelompok.
3. Peserta didik mampu mempresentasikan hasil karya/solusi **${topic}** dengan percaya diri.

- **Pertanyaan Pemantik:** *Bagaimana ${topic} memengaruhi aktivitas kita sehari-hari, dan cara apa yang paling tepat untuk memanfaatkannya?*
- **Dimensi Profil Lulusan:** Penalaran Kritis, Kolaborasi, Kreativitas, dan Kemandirian.`);

    sections.push(`## 3. Langkah Pembelajaran (${modelBelajar} • ${duration})
### A. Pendahuluan (15 Menit)
1. Salam, doa, cek kehadiran, dan pengkondisian suasana belajar yang positif.
2. **Apersepsi & Ice Breaking (5 Menit):** Tanya jawab cepat / permainan *Tebak Kata Kunci* terkait **${topic}** untuk membangkitkan fokus siswa.
3. Penyampaian tujuan pembelajaran dan alur aktivitas kelas hari ini.

### B. Kegiatan Inti (50 Menit)
1. **Orientasi Masalah / Visual:** Guru menampilkan stimulus masalah (atau ilustrasi visual) mengenai **${topic}** lalu memancing rasa ingin tahu siswa.
2. **Eksplorasi & Diskusi Kelompok:** Siswa dalam kelompok heterogen (3–4 orang) mengerjakan LKPD bertahap (dasar → analisis → HOTS).
3. **Pendampingan Terdiferensiasi:** Guru memberi *scaffolding* bagi kelompok yang memerlukan bantuan dan tantangan ekstra bagi kelompok mahir.
4. **Presentasi & Penguatan:** Perwakilan kelompok memaparkan hasil diskusi; guru menegaskan konsep kunci dan meluruskan miskonsepsi.

### C. Penutup & Refleksi (15 Menit)
1. Siswa bersama guru merangkum 3 poin inti materi **${topic}**.
2. Refleksi singkat (*1 hal yang sudah dipahami & 1 hal yang ingin diperdalam*) dan asesmen formatif singkat.`);

    if (/lkpd|lembar kerja/i.test(combinedIntent) || /lkpd/i.test(cat)) {
      sections.push(buildSmartLkpdSection(topic, subj));
    }
    if (/soal|hots|pilihan ganda|pg\b|kisi|evaluasi/i.test(combinedIntent)) {
      sections.push(buildSmartHotsSection(topic, subj, prompt));
    }
    sections.push(buildSmartRubricSection(topic));
  }

  return {
    title,
    content: sections.join('\n\n'),
    images,
    engine: images.length > 0 ? 'AI Visual + Kurikulum Cerdas' : 'AI Cerdas Kurikulum',
    model: 'smart-kurikulum-v2',
    isLiveAi: false
  };
}

function buildSmartSlideSection(topic, subj, cls) {
  return `## Rancangan Slide Presentasi (8 Slide Siap Tayang)
| Slide | Judul Slide | Poin Utama di Layar | Catatan Presenter (Guru) |
| :---: | :--- | :--- | :--- |
| **1** | **Sampul: ${topic}** | Judul besar, Mata Pelajaran ${subj}, Kelas ${cls}, visual ilustrasi pembuka | Sapa siswa dengan antusias dan ajak menebak isi materi dari gambar sampul. |
| **2** | **Pertanyaan Pemantik** | 2 pertanyaan kontekstual dari kehidupan sehari-hari siswa | Beri waktu 1 menit diskusi berpasangan (*Think-Pair-Share*). |
| **3** | **Tujuan Belajar Hari Ini** | 3 target capaian singkat dengan ikon checklist | Jelaskan manfaat nyata menguasai materi ini. |
| **4** | **Konsep Inti ${topic}** | Definisi ringkas + 3 kata kunci penting (hindari teks panjang) | Berikan analogi sederhana yang dekat dengan dunia siswa. |
| **5** | **Contoh Nyata & Ilustrasi** | Gambar/diagram + langkah pemecahan masalah bertahap | Tanyakan langkah berikutnya kepada siswa agar kelas aktif. |
| **6** | **Tantangan Kelompok (Mini LKPD)** | 1 studi kasus singkat + timer 10 menit | Bagi kelas menjadi kelompok 3–4 siswa, keliling memantau. |
| **7** | **Kuis Cepat Interaktif (3 Soal)** | 3 soal singkat pilihan A/B/C/D untuk cek pemahaman | Ajak siswa menjawab serentak dengan acungan jari/kartu huruf. |
| **8** | **Kesimpulan & Refleksi** | 3 poin rangkuman + 1 kalimat motivasi penutup | Minta 2 siswa menyimpulkan materi dengan kata-kata sendiri. |`;
}

function buildSmartLkpdSection(topic, subj) {
  return `## Lampiran: LKPD (Lembar Kerja Peserta Didik)
**Topik:** ${topic} (${subj}) • **Nama / Kelompok:** ...........................

### Petunjuk Pengerjaan
1. Amati studi kasus / ilustrasi yang diberikan guru bersama kelompokmu.
2. Jawablah setiap tahapan soal secara runtut dan sertakan alasannya.
3. Siapkan 1 perwakilan untuk berbagi hasil diskusi di depan kelas.

### Aktivitas Bertahap
1. **[Level 1 — Pemahaman]:** Jelaskan pengertian dan 2 ciri utama dari **${topic}** menggunakan bahasamu sendiri!
2. **[Level 2 — Penerapan]:** Berikan 1 contoh nyata **${topic}** di rumah atau sekolah, lalu uraikan proses/langkah kerjanya!
3. **[Level 3 — HOTS / Analisis]:** Jika salah satu langkah pada **${topic}** dilewati atau keliru, apa dampak yang terjadi? Bagaimana cara memperbaikinya?
4. **[Refleksi Diri]:** Hal paling menarik apa yang kamu pelajari hari ini?`;
}

function buildSmartHotsSection(topic, subj, hintText) {
  const numMatch = String(hintText || '').match(/\b(\d{1,2})\s*soal/i);
  const totalSoal = numMatch ? Math.min(Math.max(Number(numMatch[1]), 3), 10) : 5;
  const wantsPg = /pilihan ganda|\bpg\b|a-d|a, b, c/i.test(String(hintText || ''));

  const kisi = `| No | Indikator Pencapaian | Level | Bentuk | Bobot |
| :---: | :--- | :---: | :---: | :---: |
| 1 | Memahami konsep dasar ${topic} | C2 | ${wantsPg ? 'Pilihan Ganda' : 'Uraian'} | 15 |
| 2 | Menerapkan ${topic} dalam situasi nyata | C3 | ${wantsPg ? 'Pilihan Ganda' : 'Uraian'} | 20 |
| 3 | Menganalisis hubungan sebab-akibat pada ${topic} | C4 (HOTS) | Uraian | 25 |
| 4 | Mengevaluasi ketepatan strategi penyelesaian | C5 (HOTS) | Uraian | 20 |
| 5 | Merancang solusi kontekstual berbasis ${topic} | C6 (HOTS) | Studi Kasus | 20 |`;

  const questions = [];
  if (wantsPg) {
    questions.push(`1. **(Pilihan Ganda — C2)** Manakah pernyataan yang paling tepat menggambarkan konsep inti **${topic}** dalam pelajaran ${subj}?\n   - A. Hanya berupa hafalan istilah tanpa penerapan nyata\n   - B. Konsep sistematis yang membantu memahami dan memecahkan masalah sehari-hari terkait ${topic}\n   - C. Tidak memiliki keterkaitan dengan materi lain di kelas\n   - D. Hanya berlaku pada satu contoh tunggal\n   *(Kunci: **B** — konsep ${topic} bersifat aplikatif dan terstruktur.)*`);
    questions.push(`2. **(Pilihan Ganda — C3)** Langkah awal yang paling tepat sebelum menyelesaikan studi kasus tentang **${topic}** adalah...\n   - A. Langsung menebak hasil akhir tanpa membaca informasi\n   - B. Mengabaikan data pendukung pada soal\n   - C. Mengidentifikasi informasi penting dan unsur utama ${topic} pada permasalahan\n   - D. Menyalin jawaban tanpa memahami langkahnya\n   *(Kunci: **C** — identifikasi data kunci menjamin ketepatan analisis.)*`);
    questions.push(`3. **(Pilihan Ganda — C4 HOTS)** Apabila dalam sebuah praktik **${topic}** ditemukan hasil yang tidak sesuai harapan, tindakan ilmiah/kritis yang sebaiknya dilakukan siswa adalah...\n   - A. Memeriksa ulang setiap tahapan langkah kerja dan mengidentifikasi letak kekeliruan\n   - B. Menghentikan kegiatan dan mengganti topik lain\n   - C. Mengubah data agar terlihat benar\n   - D. Mengabaikan ketidaksesuaian hasil\n   *(Kunci: **A** — evaluasi proses adalah inti berpikir kritis HOTS.)*`);
  }

  const uraianBank = [
    `Jelaskan konsep dasar **${topic}** dengan bahasamu sendiri serta berikan 1 contoh konkret di lingkungan sekitar!`,
    `*(HOTS — Analisis)* Bandingkan dua cara penyelesaian masalah terkait **${topic}**. Cara mana yang lebih efektif dan jelaskan alasanmu!`,
    `*(HOTS — Evaluasi)* Seorang teman menarik kesimpulan yang kurang tepat tentang **${topic}**. Temukan kekeliruannya dan tuliskan perbaikan yang tepat!`,
    `*(HOTS — Kreasi)* Buatlah 1 contoh persoalan nyata mengenai **${topic}** beserta langkah penyelesaian lengkapnya!`,
    `Sebutkan 3 hal penting yang harus diperhatikan agar tidak terjadi miskonsepsi saat mempelajari **${topic}**!`,
    `Bagaimana manfaat penguasaan **${topic}** bagi kehidupan sehari-hari di era digital saat ini?`,
    `Tuliskan rangkuman 3 poin kunci yang wajib diingat dari materi **${topic}**!`
  ];

  let idx = 0;
  while (questions.length < totalSoal) {
    questions.push(`${questions.length + 1}. ${uraianBank[idx % uraianBank.length]}`);
    idx++;
  }

  return `## Lampiran: Kisi-Kisi & Soal Evaluasi (${totalSoal} Soal)
### Kisi-Kisi Penilaian
${kisi}

### Butir Soal & Kunci Jawaban
${questions.join('\n\n')}

### Pedoman Penskoran
- **Skor Penuh:** Jawaban tepat, runtut, disertai alasan logis atau contoh nyata.
- **Nilai Akhir:** \`(Skor Diperoleh / Skor Maksimal) × 100\`.`;
}

function buildSmartRubricSection(topic) {
  return `## Rubrik Penilaian Kinerja & Pemahaman
| Kriteria | Sangat Baik (4) | Baik (3) | Cukup (2) | Perlu Bimbingan (1) |
| :--- | :--- | :--- | :--- | :--- |
| **Pemahaman ${topic}** | Sangat akurat, lengkap, dan memberi contoh nyata | Benar dan cukup lengkap | Memahami sebagian konsep | Belum memahami konsep dasar |
| **Analisis & Solusi** | Langkah runtut, kritis, hasil tepat 100% | Langkah benar dengan sedikit kekurangan detail | Perlu arahan agar runtut | Memerlukan pendampingan penuh |
| **Kolaborasi & Presentasi** | Sangat aktif, komunikatif, percaya diri | Aktif dan mampu menjelaskan hasil | Terlibat terbatas | Belum aktif berkontribusi |`;
}

/* ============================================================================
   KONVERTER MARKDOWN -> HTML RAPI (PRATINJAU, CETAK A4 & EKSPOR WORD)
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
    const line = lines[i].trim();
    if (!line) { i++; continue; }

    if (/^[-*_]{3,}$/.test(line)) {
      out.push('<hr class="ai-doc-hr" />');
      i++;
      continue;
    }

    const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const tag = level === 1 ? 'h2' : (level === 2 ? 'h3' : 'h4');
      out.push(`<${tag} class="ai-doc-h${level}">${formatInlineMarkdown(hMatch[2])}</${tag}>`);
      i++;
      continue;
    }

    if (line.startsWith('|') && i + 1 < lines.length && /^\|?[\s:|-]+\|?$/.test(lines[i + 1].trim())) {
      const parseRow = rowStr =>
        rowStr.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim());
      const headers = parseRow(line);
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(parseRow(lines[i]));
        i++;
      }
      out.push(`
        <div class="table-wrap" style="margin:10px 0 14px;">
          <table class="report-table ai-doc-table">
            <thead><tr>${headers.map(h => `<th>${formatInlineMarkdown(h)}</th>`).join('')}</tr></thead>
            <tbody>${bodyRows.map(r => `<tr>${headers.map((_, idx) => `<td>${formatInlineMarkdown(r[idx] || '')}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
      `);
      continue;
    }

    if (/^[-*•]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      out.push(`<ul class="ai-doc-list">${items.map(it => `<li>${formatInlineMarkdown(it)}</li>`).join('')}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      out.push(`<ol class="ai-doc-list">${items.map(it => `<li>${formatInlineMarkdown(it)}</li>`).join('')}</ol>`);
      continue;
    }

    if (line.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      out.push(`<blockquote class="ai-doc-quote">${quoteLines.map(formatInlineMarkdown).join('<br/>')}</blockquote>`);
      continue;
    }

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
   SIMPAN KE ARSIP, SALIN, CETAK A4 & UNDUH WORD (.DOC) — TERMASUK GAMBAR AI
   ============================================================================ */
function saveAiResultToArchive() {
  const st = window.aiMaterialsState;
  if (!st.generatedContent && st.generatedImages.length === 0) {
    showToast('Belum ada hasil untuk disimpan.', 'warning');
    return;
  }

  if (!Array.isArray(appState.teachingMaterials)) appState.teachingMaterials = [];
  const meta = st.generatedMeta || {};
  const category = meta.category || st.category || 'Modul Ajar';
  const cats = getMaterialCategories();
  if (!cats.includes(category)) cats.push(category);

  // Simpan gambar ringan (URL atau data URI < 220 KB agar localStorage aman)
  const storedImages = (st.generatedImages || []).map(img => ({
    caption: img.caption || 'Ilustrasi AI',
    engine: img.engine || 'AI Visual',
    url: (img.url && img.url.length < 220000) ? img.url : (img.fallbackSvg || '')
  })).filter(img => img.url);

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
    summary: st.generatedContent || '',
    aiImages: storedImages,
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
    showToast('Gagal menyalin otomatis. Gunakan mode Edit Manual untuk menyalin.', 'warning');
  }
}

function renderPrintableAiImagesHtml(images) {
  if (!Array.isArray(images) || images.length === 0) return '';
  return `
    <div style="margin:12px 0 16px;text-align:center;">
      ${images.map(img => `
        <div style="margin-bottom:12px;">
          <img src="${escapeHtml(img.url)}" alt="${escapeHtml(img.caption || 'Ilustrasi')}" style="max-width:100%;max-height:320px;border-radius:8px;border:1px solid #cbd5e1;" />
          ${img.caption ? `<div style="font-size:11.5px;color:#475569;margin-top:4px;font-style:italic;">${escapeHtml(img.caption)}</div>` : ''}
        </div>
      `).join('')}
    </div>
  `;
}

function buildPrintableAiDocumentHtml(title, markdownContent, images = []) {
  const p = appState.profile || {};
  return `
    <div class="report-paper">
      ${buildKopSekolahHtml()}
      ${renderPrintableAiImagesHtml(images)}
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
  if (!st.generatedContent && st.generatedImages.length === 0) return;
  printDocumentHtml(buildPrintableAiDocumentHtml(st.generatedTitle, st.generatedContent, st.generatedImages));
}

function downloadAiMaterialWord() {
  const st = window.aiMaterialsState;
  if (!st.generatedContent && st.generatedImages.length === 0) return;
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
  ${renderPrintableAiImagesHtml(st.generatedImages)}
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
