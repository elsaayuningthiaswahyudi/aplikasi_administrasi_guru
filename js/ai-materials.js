/* ============================================================================
   ai-materials.js — Studio AI Perangkat Ajar & Lembar Kerja Visual (LKPD Style)
   Fitur Utama:
   1. Tampilan lembar dokumen visual bergaya LKPD/Modul modern (header berilustrasi,
      pita judul, kotak Identitas + Tujuan Pembelajaran, kartu bagian A/B/C/D/E,
      bagan peta konsep, kotak ceklis pastel, garis isian tulis, & footer motivasi)
   2. Gambar ilustrasi AI TERTANAM LANGSUNG DI DALAM FILE (inline di dalam bagian
      dokumen, ikut tampil di Pratinjau, Arsip, Cetak A4/PDF, & file Word .doc!)
   3. 4 Tema Warna Lembar (Biru Sains, Hijau Merdeka, Ungu Kreatif, Hangat Ceria)
   4. Jalur AI fleksibel: Server Vercel -> API Key Pribadi -> Smart Visual Engine
   ============================================================================ */

const AI_CONFIG_STORAGE_KEY = 'siadmin_ai_config_v1';

const AI_SHEET_THEMES = [
  { id: 'science-blue', label: 'Biru Sains', dot: '#1e3a8a' },
  { id: 'merdeka-teal', label: 'Hijau Merdeka', dot: '#0f766e' },
  { id: 'creative-indigo', label: 'Ungu Kreatif', dot: '#4f46e5' },
  { id: 'warm-amber', label: 'Hangat Ceria', dot: '#b45309' }
];

const AI_SYSTEM_PROMPT = `Anda adalah Asisten AI Pendidikan Terbaik Indonesia — ahli Kurikulum Merdeka, Pembelajaran Mendalam (Deep Learning), penyusunan RPP, Modul Ajar, ATP, Prota/Promes, Soal HOTS, Slide Presentasi, dan desain LKPD visual untuk jenjang PAUD, SD, SMP, SMA, hingga SMK.

ATURAN WAJIB (SESUAIKAN DENGAN FORMAT YANG DIMINTA):
1. Langsung mulai dari "# Judul Dokumen" (H1) tanpa kalimat basa-basi pembuka/penutup.
2. PATUHI JUMLAH PERTEMUAN / LEMBAR / SOAL SECARA PERSIS:
   - Jika guru meminta beberapa pertemuan (mis. "5 pertemuan", "3 pertemuan", "masing-masing 1 lembar"), susun SEMUA pertemuan secara lengkap dan BERBEDA materinya secara progresif (Pertemuan 1, Pertemuan 2, ..., Pertemuan N — JANGAN disingkat menjadi 1 pertemuan saja).
   - Pisahkan setiap pertemuan/lembar baru dengan penanda "[HALAMAN_BARU]" di baris tersendiri agar otomatis menjadi halaman terpisah di Word (.doc) dan Cetak A4!
3. Jika diminta FORMAT DOKUMEN WORD FORMAL (RPP, Modul Ajar, ATP, Prota/Promes, Soal, atau permintaan umum selain LKPD):
   - Tulis seperti dokumen Microsoft Word pendidikan resmi yang rapi, terstruktur, dan formal.
   - Gunakan heading standar ("## ", "### "), tabel Markdown rapi, dan daftar bernomor/bullet biasa.
   - JANGAN gunakan tag [BAGAN:], [TUGAS:], [GARIS:], atau checkbox "- [ ]".
4. Jika diminta FORMAT LKPD VISUAL (khusus saat guru meminta LKPD / Lembar Kerja Peserta Didik / Worksheet):
   - Buat "## Tujuan Pembelajaran" lalu bagian "## A. ...", "## B. ...", dst.
   - Boleh gunakan "[TUGAS: Tugas 1]", "[GARIS: 3]", "- [ ] ..." (ceklis/urutkan langkah), dan "[BAGAN: Topik | 1 | 2 | 3 | 4 | 5 | 6]".
5. Jika guru meminta gambar/ilustrasi/poster/diagram, sisipkan 1–3 penanda gambar inline di bagian yang tepat:
   [GAMBAR: deskripsi visual detail Bahasa Inggris (clean colorful educational textbook illustration, bright friendly style, crisp details, no garbled text) | Keterangan gambar Bahasa Indonesia]
   Jangan sisipkan penanda gambar jika guru tidak meminta gambar.`;

const AI_PROMPT_PRESETS = [
  {
    label: 'LKPD Visual + Gambar',
    mode: 'doc_image',
    category: 'LKPD / Bahan Ajar',
    build: (subj, cls) =>
      `Buatkan LKPD (Lembar Kerja Peserta Didik) yang sangat menarik, bergambar, dan siap cetak untuk mata pelajaran ${subj} kelas ${cls || 'VII-A'}. Sertakan tujuan pembelajaran, bagian A (pengertian + tugas uraian bergaris), bagian B (bagan/peta konsep isian), bagian C (mengurutkan langkah dengan kotak ceklis + gambar ilustrasi), bagian D (tabel pengamatan + aturan/sikap ceklis + gambar ilustrasi), dan bagian E (latihan soal).`
  },
  {
    label: 'Modul Ajar + Gambar',
    mode: 'doc_image',
    category: 'Modul Ajar',
    build: (subj, cls) =>
      `Buatkan Modul Ajar Kurikulum Merdeka lengkap dan menarik untuk mata pelajaran ${subj} kelas ${cls || 'VII-A'} (4 JP / 2 pertemuan) dengan pendekatan Deep Learning & Problem Based Learning. Masukkan gambar ilustrasi materi di dalam dokumen, pertanyaan pemantik, ice breaking, LKPD, 5 soal HOTS + kunci jawaban, dan rubrik penilaian.`
  },
  {
    label: 'Gambar / Poster Edukasi',
    mode: 'image',
    category: 'Media / Presentasi',
    build: (subj, cls) =>
      `Buatkan gambar ilustrasi poster edukasi yang cerah, modern, dan ramah siswa untuk materi ${subj} kelas ${cls || 'VII-A'}, lengkap dengan poin ringkas materi dan panduan singkat guru di dalam lembarnya.`
  },
  {
    label: 'RPP 1 Lembar Interaktif',
    mode: 'document',
    category: 'RPP',
    build: (subj, cls) =>
      `Buatkan RPP 1 lembar yang rapi, operasional, dan menyenangkan untuk mata pelajaran ${subj} kelas ${cls || 'VII-A'} (2 x 40 menit). Sertakan tujuan pembelajaran, ice breaking 5 menit, langkah Pendahuluan-Inti-Penutup, dan rubrik asesmen.`
  },
  {
    label: 'Slide Presentasi + Gambar',
    mode: 'doc_image',
    category: 'Media / Presentasi',
    build: (subj, cls) =>
      `Buatkan rancangan 8 Slide Presentasi yang menarik dan visual untuk mengajar ${subj} kelas ${cls || 'VII-A'}. Masukkan gambar ilustrasi pembuka di dalam file, poin singkat tiap slide, kuis interaktif, dan catatan presenter guru.`
  },
  {
    label: '10 Soal PG & HOTS + Kunci',
    mode: 'document',
    category: 'Kisi-Kisi & Soal',
    build: (subj, cls) =>
      `Buatkan kisi-kisi penilaian beserta 10 soal evaluasi (7 pilihan ganda A-D + 3 uraian HOTS) untuk ${subj} kelas ${cls || 'VII-A'}. Sertakan garis jawaban siswa, kunci jawaban, pembahasan singkat, dan pedoman penskoran.`
  }
];

const AI_FOLLOWUP_CHIPS = [
  'Tambahkan gambar ilustrasi yang menarik di dalam bagian materi',
  'Tambahkan bagian bagan / peta konsep isian siswa',
  'Tambahkan 5 soal pilihan ganda A-D + kunci jawaban',
  'Tambahkan bagian daftar ceklis / urutan langkah siswa',
  'Tambahkan rubrik penilaian tabel skor 1-4',
  'Buat bahasa lebih sederhana & ceria agar mudah dipahami siswa'
];

let memoryAiClientConfig = {
  provider: 'gemini',
  apiKey: '',
  model: ''
};

window.aiMaterialsState = {
  prompt: '',
  mode: 'auto',
  sheetTheme: 'science-blue',
  aspectRatio: '16:9',
  category: '',
  subject: '',
  className: '',
  duration: '2 x 40 Menit (1 Pertemuan)',
  style: 'Otomatis',
  followUp: '',
  chatMessages: [], // [{ role: 'user', text: '...' }]
  pendingPromptImage: null, // { id, caption, url, engine }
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
    try { localStorage.setItem(AI_CONFIG_STORAGE_KEY, JSON.stringify(memoryAiClientConfig)); } catch (err) {}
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
      text: `AI Multimodal Aktif • ${srv.label || 'Server AI'} (${srv.model || 'Pro'}) + Gambar Inline`
    };
  }
  if (localCfg.apiKey) {
    const labels = { gemini: 'Google Gemini', openai: 'OpenAI', groq: 'Groq AI', openrouter: 'OpenRouter' };
    return {
      tone: 'live',
      text: `AI Multimodal Aktif • ${labels[localCfg.provider] || localCfg.provider} + Gambar Inline`
    };
  }
  return {
    tone: 'smart',
    text: 'Studio Visual LKPD & Perangkat Ajar Siap Pakai (Gambar Tertanam di Dalam File)'
  };
}

/* ============================================================================
   DETEKSI INTENT PROMPT GURU
   ============================================================================ */
function detectPromptIntent(prompt, selectedMode) {
  const text = String(prompt || '').toLowerCase();
  const asksImage = /\b(gambar|bergambar|ilustrasi|poster|infografis|komik|kartun|sketsa|lukis|visual|foto|mewarnai|diagram|flashcard|image|illustration)/i.test(text);
  const asksDoc = /\b(lkpd|lembar kerja|modul ajar|rpp|atp|silabus|prota|promes|kisi|soal|evaluasi|ulangan|ujian|slide|presentasi|rubrik|asesmen|materi|skenario|rencana pembelajaran|bab)/i.test(text);

  if (selectedMode === 'image') return { mode: 'image', wantDoc: false, wantImage: true };
  if (selectedMode === 'doc_image') return { mode: 'doc_image', wantDoc: true, wantImage: true };
  if (selectedMode === 'document') return { mode: 'document', wantDoc: true, wantImage: false };

  if (asksImage && asksDoc) return { mode: 'doc_image', wantDoc: true, wantImage: true };
  if (asksImage && !asksDoc) return { mode: 'image', wantDoc: false, wantImage: true };
  return { mode: 'document', wantDoc: true, wantImage: false };
}

/* ============================================================================
   RENDER STUDIO ASISTEN AI PERANGKAT AJAR (1 TEMPAT PROMPT SEPERTI GEMINI WEB)
   ============================================================================ */
function startNewAiChat() {
  const st = window.aiMaterialsState;
  st.prompt = '';
  st.followUp = '';
  st.chatMessages = [];
  st.pendingPromptImage = null;
  st.generatedTitle = '';
  st.generatedContent = '';
  st.generatedImages = [];
  st.generatedMeta = null;
  st.editMode = false;
  st.isGenerating = false;
  renderCurrentView();
  setTimeout(() => document.getElementById('ai-prompt-input')?.focus(), 40);
}

function getShortTeacherGreetingName() {
  const raw = (appState?.profile?.teacherName || '').trim();
  if (!raw) return 'Bapak/Ibu Guru';
  return raw.split(',')[0].trim();
}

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
  if (!st.subject) st.subject = p.mainSubject || subjects[0] || 'IPA';
  if (!st.className && classes.length > 0) st.className = classes[0];
  if (!st.serverStatus) checkAiServerAvailability();

  const connInfo = getAiConnectionBadgeInfo();
  const cfg = getAiClientConfig();
  const hasConversation = Boolean(st.generatedContent || st.generatedImages.length > 0 || (st.chatMessages && st.chatMessages.length > 0) || st.isGenerating);

  return `
    <div class="ai-gemini-shell">
      <!-- Bar Atas Ringkas (Seperti Header Gemini Web) -->
      <div class="ai-gemini-topbar">
        <div class="row" style="gap:10px;">
          <div class="ai-gemini-brand-dot">${ICONS.sparkles}</div>
          <div>
            <div class="row" style="gap:8px;">
              <strong style="font-size:15.5px;color:var(--text);">Asisten AI Perangkat Ajar</strong>
              <span class="ai-status-pill ${connInfo.tone}">${escapeHtml(connInfo.text)}</span>
            </div>
          </div>
        </div>
        <div class="row" style="gap:8px;">
          ${hasConversation ? `
            <button type="button" class="btn btn-outline btn-xs" onclick="startNewAiChat()">
              ${icon('plus')} Chat Baru
            </button>
          ` : ''}
          <button type="button" class="btn btn-outline btn-xs" onclick="window.aiMaterialsState.showSettings = !window.aiMaterialsState.showSettings; renderCurrentView();">
            ${icon('edit')} ${st.showSettings ? 'Tutup Pengaturan' : 'Pengaturan AI'}
          </button>
        </div>
      </div>

      ${st.showSettings ? renderAiSettingsPanel(cfg) : ''}

      <!-- Area Percakapan & Hasil (1 Ruang Utama) -->
      <div class="ai-gemini-canvas">
        ${!hasConversation ? `
          <div class="ai-gemini-welcome">
            <div class="ai-gemini-welcome-icon">${ICONS.sparkles}</div>
            <h2 class="ai-gemini-welcome-title">Halo, ${escapeHtml(getShortTeacherGreetingName())}</h2>
            <p class="ai-gemini-welcome-sub">
              Tulis permintaan perangkat ajar apa saja di kotak bawah (LKPD bergambar, Modul Ajar, RPP, Slide, Soal, atau Gambar Ilustrasi), lalu tekan <strong>Kirim</strong>.
            </p>
          </div>
        ` : `
          <div class="ai-gemini-thread">
            <!-- Riwayat Chat Prompt Guru -->
            ${(st.chatMessages || []).map(msg => `
              <div class="ai-chat-user-row">
                <div class="ai-chat-user-bubble">${escapeHtml(msg.text)}</div>
              </div>
            `).join('')}

            ${st.isGenerating ? `
              <div class="ai-chat-ai-row">
                <div class="ai-chat-avatar">${ICONS.sparkles}</div>
                <div class="ai-chat-loading-box">
                  <div class="ai-spinner" style="width:24px;height:24px;border-width:3px;margin:0;"></div>
                  <div>
                    <div style="font-weight:700;font-size:13.5px;color:var(--text);">Gemini sedang menyusun perangkat ajar &amp; ilustrasi Anda...</div>
                    <div class="text-muted" style="font-size:12px;">Mohon tunggu beberapa detik, hasil akan tampil dalam format lembar visual siap pakai.</div>
                  </div>
                </div>
              </div>
            ` : ''}

            ${(st.generatedContent || st.generatedImages.length > 0) && !st.isGenerating ? renderAiResultCard(st) : ''}
          </div>
        `}
      </div>

      <!-- SATU Kotak Prompt Utama Bergaya Gemini Web -->
      <div class="ai-gemini-dock" onpaste="handleSinglePromptImagePaste(event)">
        ${st.pendingPromptImage ? `
          <div class="ai-pending-img-pill">
            <img src="${escapeHtml(st.pendingPromptImage.url)}" alt="Lampiran" />
            <span>Gambar terlampir: <strong>${escapeHtml(st.pendingPromptImage.caption)}</strong></span>
            <button type="button" class="btn btn-danger-soft btn-xs" onclick="window.aiMaterialsState.pendingPromptImage=null; renderCurrentView();" title="Hapus lampiran">&times;</button>
          </div>
        ` : ''}

        <div class="ai-gemini-input-box">
          <textarea
            id="ai-prompt-input"
            class="ai-gemini-textarea"
            rows="2"
            placeholder="${hasConversation
              ? 'Tulis lanjutan untuk menyempurnakan hasil di atas... (Enter untuk kirim)'
              : 'Tulis prompt perangkat ajar di sini... Contoh: Buatkan LKPD IPA kelas 7 materi alat laboratorium beserta gambarnya'}"
            oninput="window.aiMaterialsState.prompt = this.value; autoResizeAiTextarea(this);"
            onkeydown="if(event.key === 'Enter' && !event.shiftKey){ event.preventDefault(); submitSingleAiPrompt(); }"
          >${escapeHtml(st.prompt)}</textarea>

          <div class="ai-gemini-input-footer">
            <div class="row" style="gap:6px;">
              <button type="button" class="ai-dock-tool-btn" onclick="document.getElementById('ai-prompt-img-upload').click()" title="Lampirkan gambar untuk dimasukkan ke file">
                ${icon('upload')} <span>Lampirkan Gambar</span>
              </button>
              <input id="ai-prompt-img-upload" type="file" accept="image/*" style="display:none;" onchange="handleSinglePromptImagePick(event)" />
            </div>

            <button
              type="button"
              class="btn btn-primary ai-gemini-send-btn"
              ${st.isGenerating ? 'disabled' : ''}
              onclick="submitSingleAiPrompt()"
            >
              ${icon('sparkles')} <span>${st.isGenerating ? 'Memproses...' : 'Kirim'}</span>
            </button>
          </div>
        </div>
      </div>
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
              ? `Server Vercel sudah aktif menggunakan ${escapeHtml(srv.label)} (${escapeHtml(srv.model)}). Semua guru langsung menikmati AI Live + Gambar AI tertanam otomatis.`
              : 'Hubungkan API Key gratis Google Gemini 2.5 Flash (aistudio.google.com) atau OpenAI / Groq untuk hasil AI super mendalam & kreatif. Admin juga bisa menaruh GEMINI_API_KEY di Environment Variables Vercel.'}
          </p>
        </div>
      </div>
      <div class="card-body">
        <form class="form-grid" onsubmit="saveAiClientConfigFromForm(event)">
          <div class="form-group">
            <label class="form-label" for="ai-cfg-provider">Penyedia AI</label>
            <select id="ai-cfg-provider" class="select select-sm">
              <option value="gemini" ${cfg.provider === 'gemini' ? 'selected' : ''}>Google Gemini 2.5 Flash (Direkomendasikan • Teks &amp; Gambar AI)</option>
              <option value="openai" ${cfg.provider === 'openai' ? 'selected' : ''}>OpenAI (GPT-4o / GPT-Image)</option>
              <option value="groq" ${cfg.provider === 'groq' ? 'selected' : ''}>Groq AI — Llama 3.3 70B (Gratis &amp; Super Cepat)</option>
              <option value="openrouter" ${cfg.provider === 'openrouter' ? 'selected' : ''}>OpenRouter (Multi-Model)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="ai-cfg-model">Nama Model (Opsional)</label>
            <input id="ai-cfg-model" class="input input-sm" value="${escapeHtml(cfg.model)}" placeholder="Kosongkan = default terbaik otomatis" />
          </div>
          <div class="form-group full">
            <label class="form-label" for="ai-cfg-key">API Key Pribadi (Disimpan di browser Anda)</label>
            <input id="ai-cfg-key" type="password" class="input input-sm" value="${escapeHtml(cfg.apiKey)}" placeholder="Tempel API Key (AIza... / sk-... / gsk_...)" autocomplete="off" />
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

function resolveAiLayoutFormat(prompt = '', category = '', title = '', explicitFormat = '') {
  if (explicitFormat === 'lkpd' || explicitFormat === 'word') return explicitFormat;
  const promptAndTitle = `${prompt || ''} ${title || ''}`.toLowerCase();
  if (/\b(lkpd|lembar\s+kerja|worksheet|poster\s+edukasi)\b/i.test(promptAndTitle)) {
    return 'lkpd';
  }
  if (!prompt && /\blkpd\b/i.test(String(category || ''))) {
    return 'lkpd';
  }
  return 'word';
}

function detectMeetingCountFromPrompt(text) {
  const s = String(text || '');
  const mPert = s.match(/\b(\d{1,2})\s*pertemuan\b/i);
  if (mPert && Number(mPert[1]) >= 2) {
    return Math.min(Number(mPert[1]), 12);
  }
  const mLembar = s.match(/\b(\d{1,2})\s*(?:lembar|halaman)\b/i);
  if (mLembar && Number(mLembar[1]) >= 2) {
    return Math.min(Number(mLembar[1]), 12);
  }
  return 1;
}

function detectSemesterFromPrompt(text) {
  const s = String(text || '').toLowerCase();
  if (/semester\s*(?:1|i\b|ganjil)/i.test(s)) return 'Ganjil';
  if (/semester\s*(?:2|ii\b|genap)/i.test(s)) return 'Genap';
  return '';
}

function renderAiFormalWordDocumentHtml({
  title = '',
  markdown = '',
  images = [],
  interactive = true,
  forWordExport = false
}) {
  const p = appState?.profile || {};
  const usedImgIds = new Set();
  const imgById = new Map();
  (images || []).forEach((img, idx) => {
    const id = img.id || `img_${idx}`;
    imgById.set(id, { ...img, _idx: idx });
  });

  // Pisahkan menjadi beberapa halaman Word jika terdapat penanda [HALAMAN_BARU]
  const rawPages = String(markdown || '')
    .split(/\n?\s*(?:\[HALAMAN_BARU\]|---PAGEBREAK---)\s*\n?/i)
    .map(pg => pg.trim())
    .filter(Boolean);
  const pages = rawPages.length > 0 ? rawPages : [''];

  const pageHtmlList = pages.map((pageMd, pageIdx) => {
    const isLast = pageIdx === pages.length - 1;
    const bodyHtml = renderAiMarkdownToHtml(pageMd, {
      images,
      imgById,
      usedImgIds,
      interactive
    });

    let extraImgsHtml = '';
    if (isLast) {
      const unreferenced = (images || []).filter((img, idx) => !usedImgIds.has(img.id || `img_${idx}`));
      extraImgsHtml = unreferenced.map((img, i) => {
        const realIdx = (images || []).indexOf(img);
        return renderInlineAiFigureHtml(img, realIdx >= 0 ? realIdx : i, interactive, true);
      }).join('');
    }

    const pageBreakPrefix = pageIdx > 0
      ? (forWordExport ? '<br clear="all" style="page-break-before:always;" />' : '')
      : '';

    return `
      ${pageBreakPrefix}
      <article class="ws-word-paper ${pageIdx > 0 ? 'ws-page-break-print' : ''}">
        ${pages.length > 1 && !forWordExport ? `
          <div class="ws-page-indicator">
            <span>Lembar ${pageIdx + 1} dari ${pages.length}</span>
            <span>Format Dokumen Word A4</span>
          </div>
        ` : ''}
        ${buildKopSekolahHtml()}
        <div class="ws-word-body">
          ${bodyHtml}
          ${extraImgsHtml}
        </div>
        ${isLast || pages.length > 1 ? `
          <div class="signature-grid">
            <div><div>Mengetahui,<br/>Kepala Sekolah</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(p.principalName || '...........................')}</div><div>NIP. ${escapeHtml(p.principalNip || '-')}</div></div>
            <div></div>
            <div><div>${escapeHtml(p.schoolCity || 'Kota')}, ${formatShortDateID(getTodayISO())}<br/>Guru Mata Pelajaran</div><div class="sig-space"></div><div class="sig-name">${escapeHtml(p.teacherName || '...........................')}</div><div>NIP. ${escapeHtml(p.teacherNip || '-')}</div></div>
          </div>
        ` : ''}
      </article>
    `;
  });

  if (pages.length === 1) return pageHtmlList[0];
  return `<div class="ws-word-pages-stack">${pageHtmlList.join('\n')}</div>`;
}

function renderAiDocumentByLayout(opts = {}) {
  const layout = resolveAiLayoutFormat(opts.prompt, opts.category, opts.title, opts.layoutFormat);
  if (layout === 'lkpd') {
    return renderAiWorksheetSheetHtml(opts);
  }
  return renderAiFormalWordDocumentHtml(opts);
}

function renderAiResultCard(st) {
  const meta = st.generatedMeta || {};
  const layout = resolveAiLayoutFormat(st.chatMessages?.[0]?.text || '', meta.category || st.category, st.generatedTitle, meta.layoutFormat);
  return `
    <div class="ai-chat-ai-row">
      <div class="ai-chat-avatar">${ICONS.sparkles}</div>
      <div class="ai-chat-ai-content">
        <!-- Toolbar Aksi Ringkas di Atas Lembar -->
        <div class="ai-sheet-toolbar">
          <div class="row" style="gap:7px;">
            <span class="badge ${meta.isLiveAi ? 'badge-success' : 'badge-info'}">${escapeHtml(meta.engine || 'Gemini AI')}</span>
            <span class="badge badge-neutral">${layout === 'lkpd' ? 'Format LKPD Visual' : 'Format Dokumen Word'}</span>
            ${layout === 'lkpd' ? `
              <div class="ai-theme-dots-bar" title="Ganti tema warna lembar LKPD">
                ${AI_SHEET_THEMES.map(th => `
                  <button
                    type="button"
                    class="ai-theme-dot-btn ${st.sheetTheme === th.id ? 'active' : ''}"
                    style="background:${th.dot};"
                    title="Tema ${escapeHtml(th.label)}"
                    onclick="window.aiMaterialsState.sheetTheme='${th.id}'; renderCurrentView();"
                  ></button>
                `).join('')}
              </div>
            ` : ''}
          </div>

          <div class="row" style="gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-xs" onclick="openInsertImageIntoSheetModal()">
              ${icon('upload')} + Gambar
            </button>
            <button type="button" class="btn btn-outline btn-xs" onclick="window.aiMaterialsState.editMode = !window.aiMaterialsState.editMode; renderCurrentView();">
              ${icon('edit')} ${st.editMode ? 'Pratinjau' : 'Edit'}
            </button>
            <button type="button" class="btn btn-outline btn-xs" onclick="copyAiMaterialText()">
              ${icon('copy')} Salin
            </button>
            <button type="button" class="btn btn-outline btn-xs" onclick="downloadAiMaterialWord()">
              ${icon('download')} Word
            </button>
            <button type="button" class="btn btn-outline btn-xs" onclick="printAiMaterial()">
              ${icon('printer')} Cetak A4
            </button>
            <button type="button" class="btn btn-primary btn-xs" onclick="saveAiResultToArchive()">
              ${icon('plus')} Simpan ke Arsip
            </button>
          </div>
        </div>

        ${st.editMode ? `
          <div class="card" style="padding:14px;">
            <div class="stack" style="gap:10px;">
              <div class="form-group">
                <label class="form-label" for="ai-edit-title">Judul Lembar / Dokumen</label>
                <input id="ai-edit-title" class="input" value="${escapeHtml(st.generatedTitle)}" oninput="window.aiMaterialsState.generatedTitle = this.value" />
              </div>
              <div class="form-group">
                <label class="form-label" for="ai-edit-content">Isi Dokumen</label>
                <textarea id="ai-edit-content" class="textarea" rows="16" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;line-height:1.6;" oninput="window.aiMaterialsState.generatedContent = this.value">${escapeHtml(st.generatedContent)}</textarea>
              </div>
            </div>
          </div>
        ` : `
          <div class="ai-sheet-stage">
            ${renderAiDocumentByLayout({
              title: st.generatedTitle,
              markdown: st.generatedContent,
              images: st.generatedImages,
              category: meta.category || st.category,
              subject: meta.subject || st.subject,
              className: meta.className || st.className,
              duration: st.duration,
              theme: st.sheetTheme || 'science-blue',
              layoutFormat: layout,
              interactive: true
            })}
          </div>
        `}
      </div>
    </div>
  `;
}

/* ============================================================================
   RENDERER LEMBAR KERJA VISUAL BERGAYA LKPD MODERN (PRATINJAU, ARSIP, CETAK A4)
   ============================================================================ */
function parseMarkdownIntoVisualSections(markdown) {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  let docTitle = '';
  let tujuanLines = [];
  const sections = [];
  let current = null;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!docTitle && /^#\s+(.+)$/.test(trimmed)) {
      docTitle = trimmed.replace(/^#\s+/, '').replace(/\*\*/g, '').trim();
      continue;
    }

    if (/^##\s+(.+)$/.test(trimmed)) {
      const heading = trimmed.replace(/^##\s+/, '').replace(/\*\*/g, '').trim();
      if (/^tujuan\s+pembelajaran/i.test(heading)) {
        current = { isTujuan: true, title: heading, lines: [] };
      } else {
        current = { isTujuan: false, title: heading, lines: [] };
        sections.push(current);
      }
      continue;
    }

    if (current) {
      if (current.isTujuan) {
        if (trimmed) tujuanLines.push(raw);
      } else {
        current.lines.push(raw);
      }
    } else if (trimmed) {
      current = { isTujuan: false, title: 'Pengantar Materi', lines: [raw] };
      sections.push(current);
    }
  }

  return { docTitle, tujuanLines, sections };
}

function getHeaderBadgeInfo(category, title) {
  const combined = `${category || ''} ${title || ''}`.toLowerCase();
  if (/lkpd|lembar kerja/i.test(combined)) {
    return { main: 'LKPD', sub: 'LEMBAR KERJA PESERTA DIDIK', isStudentSheet: true };
  }
  if (/rpp/i.test(combined)) {
    return { main: 'RPP', sub: 'RENCANA PELAKSANAAN PEMBELAJARAN', isStudentSheet: false };
  }
  if (/modul/i.test(combined)) {
    return { main: 'MODUL AJAR', sub: 'PERANGKAT PEMBELAJARAN KURIKULUM MERDEKA', isStudentSheet: false };
  }
  if (/soal|kisi|evaluasi|ulangan|ujian/i.test(combined)) {
    return { main: 'EVALUASI', sub: 'LEMBAR SOAL & ASESMEN PESERTA DIDIK', isStudentSheet: true };
  }
  if (/slide|presentasi/i.test(combined)) {
    return { main: 'BAHAN TAYANG', sub: 'RANCANGAN SLIDE PRESENTASI PEMBELAJARAN', isStudentSheet: false };
  }
  if (/atp|silabus/i.test(combined)) {
    return { main: 'ATP / SILABUS', sub: 'ALUR TUJUAN PEMBELAJARAN', isStudentSheet: false };
  }
  if (/prota|promes/i.test(combined)) {
    return { main: 'PROTA & PROMES', sub: 'PROGRAM TAHUNAN & PROGRAM SEMESTER', isStudentSheet: false };
  }
  if (/poster|visual|media|gambar/i.test(combined)) {
    return { main: 'MEDIA VISUAL', sub: 'POSTER & ILUSTRASI PEMBELAJARAN', isStudentSheet: false };
  }
  return { main: (category || 'PERANGKAT AJAR').toUpperCase(), sub: 'DOKUMEN ADMINISTRASI PEMBELAJARAN', isStudentSheet: false };
}

function buildHeaderAccentSvg(side = 'left') {
  if (side === 'left') {
    return `<svg viewBox="0 0 110 100" class="ws-accent-svg" aria-hidden="true">
      <circle cx="24" cy="22" r="14" fill="#bae6fd" opacity="0.7"/>
      <circle cx="88" cy="18" r="8" fill="#fde68a" opacity="0.85"/>
      <rect x="26" y="42" width="54" height="44" rx="8" fill="#ffffff" stroke="#1e3a8a" stroke-width="2.5"/>
      <path d="M53 42v44" stroke="#1e3a8a" stroke-width="2"/>
      <path d="M33 54h13M33 63h13M33 72h10M60 54h13M60 63h13M60 72h10" stroke="#0d9488" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="78" cy="34" r="12" fill="#fef3c7" stroke="#d97706" stroke-width="2.2"/>
      <path d="M78 27v14M71 34h14" stroke="#d97706" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 110 100" class="ws-accent-svg" aria-hidden="true">
    <circle cx="82" cy="24" r="14" fill="#c7d2fe" opacity="0.7"/>
    <ellipse cx="42" cy="26" rx="18" ry="8" fill="none" stroke="#0f766e" stroke-width="2" transform="rotate(-25 42 26)"/>
    <ellipse cx="42" cy="26" rx="18" ry="8" fill="none" stroke="#2563eb" stroke-width="2" transform="rotate(35 42 26)"/>
    <circle cx="42" cy="26" r="4" fill="#f59e0b"/>
    <path d="M58 46l18 0l10 34a4 4 0 0 1-3.8 5.2H51.8A4 4 0 0 1 48 80z" fill="#e0f2fe" stroke="#1e3a8a" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M53 68h28l5 12a3 3 0 0 1-2.8 4H50.8a3 3 0 0 1-2.8-4z" fill="#38bdf8" opacity="0.8"/>
    <circle cx="67" cy="61" r="2.5" fill="#0284c7"/>
    <circle cx="72" cy="54" r="2" fill="#0284c7"/>
  </svg>`;
}

function renderAiWorksheetSheetHtml({
  title = '',
  markdown = '',
  images = [],
  category = 'LKPD / Bahan Ajar',
  subject = '',
  className = '',
  duration = '',
  theme = 'science-blue',
  interactive = true
}) {
  const p = appState?.profile || {};
  const parsed = parseMarkdownIntoVisualSections(markdown);
  const fullTitle = title || parsed.docTitle || `${category} — ${subject || 'Materi'}`;
  const cleanRibbon = fullTitle
    .replace(/^(LKPD|Modul Ajar|RPP|Slide Presentasi|Kisi-Kisi & Soal Evaluasi|Visual Edukasi)\s*[—:-]\s*/i, '')
    .trim() || fullTitle;

  const badge = getHeaderBadgeInfo(category, fullTitle);
  const subjUpper = `${(subject || p.mainSubject || 'MATA PELAJARAN').toUpperCase()}${className ? ` • ${className.toUpperCase()}` : ''}`;

  // Kumpulkan gambar yang sudah direferensikan di dalam markdown agar gambar tak terduplikasi
  const usedImgIds = new Set();
  const imgById = new Map();
  (images || []).forEach((img, idx) => {
    const id = img.id || `img_${idx}`;
    imgById.set(id, { ...img, _idx: idx });
  });

  // Render tiap bagian dokumen menjadi kartu-kartu visual rapi
  const renderedSections = parsed.sections.map((sec, sIdx) => {
    const bodyHtml = renderAiMarkdownToHtml(sec.lines.join('\n'), {
      images,
      imgById,
      usedImgIds,
      interactive
    });
    // Bagian pendek tanpa tabel lebar & tanpa bagan lebar bisa duduk 2 kolom berdampingan
    const hasWideBlock = /<table|ws-bagan-wrap|ws-inline-img-full/i.test(bodyHtml) || sec.lines.length > 10;
    return {
      title: sec.title,
      bodyHtml,
      isWide: hasWideBlock,
      index: sIdx
    };
  });

  // Jika ada gambar hasil AI yang belum tertanam di markdown, tanamkan otomatis di dalam bagian pertama yang relevan!
  const unreferencedImages = (images || []).filter((img, idx) => !usedImgIds.has(img.id || `img_${idx}`));
  let extraEmbeddedBlock = '';
  if (unreferencedImages.length > 0) {
    const figs = unreferencedImages.map((img, i) => {
      const realIdx = (images || []).indexOf(img);
      return renderInlineAiFigureHtml(img, realIdx >= 0 ? realIdx : i, interactive, true);
    }).join('');
    if (renderedSections.length > 0) {
      renderedSections[0].bodyHtml = `${figs}${renderedSections[0].bodyHtml}`;
      renderedSections[0].isWide = true;
    } else {
      extraEmbeddedBlock = `<div class="ws-section-card ws-span-2"><div class="ws-section-pill">Ilustrasi Visual Pembelajaran</div><div class="ws-section-body">${figs}</div></div>`;
    }
  }

  // Susun Tujuan Pembelajaran (dari section Tujuan Pembelajaran jika ada, atau fallback ringkas)
  let tujuanHtml = '';
  if (parsed.tujuanLines.length > 0) {
    tujuanHtml = renderAiMarkdownToHtml(parsed.tujuanLines.join('\n'), { images, imgById, usedImgIds, interactive });
  } else {
    tujuanHtml = `<ul class="ai-doc-list">
      <li>Memahami konsep inti <strong>${escapeHtml(cleanRibbon)}</strong> secara tepat.</li>
      <li>Menganalisis contoh penerapan materi dalam kehidupan sehari-hari.</li>
      <li>Menyelesaikan aktivitas dan refleksi pembelajaran secara mandiri maupun kolaboratif.</li>
    </ul>`;
  }

  // Kotak Identitas kiri (Siswa untuk LKPD/Soal; Guru & Sekolah untuk Modul/RPP/ATP)
  const identityBoxHtml = badge.isStudentSheet ? `
    <div class="ws-identity-card">
      <div class="ws-id-row"><span>Nama</span><span class="ws-dots">: ....................................................</span></div>
      <div class="ws-id-row"><span>Kelas</span><span class="ws-dots">: ${escapeHtml(className || '....................................................')}</span></div>
      <div class="ws-id-row"><span>No. Absen</span><span class="ws-dots">: ....................................................</span></div>
      <div class="ws-id-row"><span>Tanggal</span><span class="ws-dots">: ....................................................</span></div>
    </div>
  ` : `
    <div class="ws-identity-card">
      <div class="ws-id-row"><span>Sekolah</span><span class="ws-id-val">: <strong>${escapeHtml(p.schoolName || 'Satuan Pendidikan')}</strong></span></div>
      <div class="ws-id-row"><span>Guru</span><span class="ws-id-val">: ${escapeHtml(p.teacherName || 'Guru Mata Pelajaran')}</span></div>
      <div class="ws-id-row"><span>Kelas / Sem</span><span class="ws-id-val">: ${escapeHtml(className || '-')} • Sem. ${escapeHtml(p.semester || 'Ganjil')} (${escapeHtml(p.academicYear || '2026/2027')})</span></div>
      <div class="ws-id-row"><span>Alokasi</span><span class="ws-id-val">: ${escapeHtml(duration || '2 x 40 Menit')}</span></div>
    </div>
  `;

  // Pasangkan bagian non-wide agar terlihat seperti layout majalah/LKPD 2 kolom
  const cardsHtml = renderedSections.map(sec => `
    <section class="ws-section-card ${sec.isWide ? 'ws-span-2' : ''}">
      <div class="ws-section-pill">${escapeHtml(sec.title)}</div>
      <div class="ws-section-body">
        ${sec.bodyHtml}
      </div>
    </section>
  `).join('');

  return `
    <article class="ws-sheet ws-theme-${escapeHtml(theme)}">
      <!-- Header Visual Berilustrasi + Pita Judul -->
      <header class="ws-header">
        <div class="ws-header-side left">${buildHeaderAccentSvg('left')}</div>
        <div class="ws-header-center">
          <div class="ws-header-main">${escapeHtml(badge.main)}</div>
          <div class="ws-header-sub">${escapeHtml(badge.sub)}</div>
          <div class="ws-header-meta">${escapeHtml(subjUpper)}</div>
          <div class="ws-ribbon"><span>${escapeHtml(cleanRibbon.toUpperCase())}</span></div>
        </div>
        <div class="ws-header-side right">${buildHeaderAccentSvg('right')}</div>
      </header>

      <!-- Baris Identitas & Tujuan Pembelajaran -->
      <div class="ws-top-grid">
        ${identityBoxHtml}
        <div class="ws-tujuan-card">
          <div class="ws-tujuan-pill">Tujuan Pembelajaran</div>
          <div class="ws-tujuan-body">${tujuanHtml}</div>
        </div>
      </div>

      <!-- Grid Kartu Bagian A, B, C, D, E... (Gambar Tertanam Langsung di Dalamnya) -->
      <div class="ws-sections-grid">
        ${cardsHtml}
        ${extraEmbeddedBlock}
      </div>

      <!-- Pita Footer Motivasi -->
      <footer class="ws-footer-bar">
        <div class="ws-footer-ribbon">
          ${badge.isStudentSheet
            ? 'Kerjakan dengan teliti, jujur, dan penuh semangat. Selamat belajar!'
            : `${escapeHtml(p.schoolName || 'Aplikasi Administrasi Guru')} • Disusun oleh ${escapeHtml(p.teacherName || 'Guru Mata Pelajaran')}`}
        </div>
      </footer>
    </article>
  `;
}

function renderInlineAiFigureHtml(img, idx, interactive = true, fullWidth = false) {
  if (!img || !img.url) return '';
  const st = window.aiMaterialsState || {};
  const isRegen = interactive && st.regeneratingImgId && st.regeneratingImgId === img.id;
  return `
    <figure class="ws-inline-figure ${fullWidth ? 'ws-inline-img-full' : ''}">
      <div class="ws-inline-img-box" ${interactive ? `onclick="previewAiImageModal(${idx})"` : ''}>
        <img
          src="${escapeHtml(img.url)}"
          alt="${escapeHtml(img.caption || 'Ilustrasi Pembelajaran')}"
          ${interactive ? `onerror="handleAiImageFallback(this, ${idx})"` : ''}
        />
        ${isRegen ? `
          <div class="ai-img-overlay-loading">
            <div class="ai-spinner"></div>
            <span>Membuat variasi gambar...</span>
          </div>
        ` : ''}
      </div>
      <figcaption class="ws-inline-caption">
        <span>${escapeHtml(img.caption || 'Ilustrasi Materi Pembelajaran')}</span>
        ${interactive ? `
          <div class="ws-inline-img-actions">
            <button type="button" class="btn btn-outline btn-xs" ${isRegen ? 'disabled' : ''} onclick="regenerateAiImage(${idx})" title="Buat ulang variasi gambar">
              ${icon('sparkles')} Ganti Variasi
            </button>
            <button type="button" class="btn btn-primary btn-xs" onclick="downloadAiImage(${idx})" title="Unduh gambar">
              ${icon('download')} Unduh
            </button>
          </div>
        ` : ''}
      </figcaption>
    </figure>
  `;
}

function renderBaganVisualHtml(rawArgs) {
  const parts = String(rawArgs || '').split('|').map(s => s.trim()).filter(Boolean);
  const centerLabel = parts[0] || 'Topik Utama';
  const nodes = parts.slice(1);
  while (nodes.length < 6) nodes.push('...........................');
  const leftNodes = nodes.slice(0, 3);
  const rightNodes = nodes.slice(3, 6);

  return `
    <div class="ws-bagan-wrap">
      <div class="ws-bagan-col">
        ${leftNodes.map((txt, i) => `
          <div class="ws-bagan-node">
            <span class="ws-bagan-num">${i + 1}.</span>
            <span class="ws-bagan-text">${formatInlineMarkdown(txt)}</span>
          </div>
        `).join('')}
      </div>
      <div class="ws-bagan-connector" aria-hidden="true"><span>&#8592;</span><span>&#8592;</span><span>&#8592;</span></div>
      <div class="ws-bagan-center">${formatInlineMarkdown(centerLabel)}</div>
      <div class="ws-bagan-connector" aria-hidden="true"><span>&#8594;</span><span>&#8594;</span><span>&#8594;</span></div>
      <div class="ws-bagan-col">
        ${rightNodes.map((txt, i) => `
          <div class="ws-bagan-node">
            <span class="ws-bagan-num">${i + 4}.</span>
            <span class="ws-bagan-text">${formatInlineMarkdown(txt)}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

/* ============================================================================
   INTEGRASI LANGSUNG GOOGLE GEMINI WEB (https://gemini.google.com/app)
   1-Klik Salin Master Prompt -> Buka Gemini Web -> Tempel Hasil & Gambar -> Jadi LKPD Visual!
   ============================================================================ */
function buildGeminiWebMasterPrompt() {
  const st = window.aiMaterialsState;
  const p = appState?.profile || {};
  const userPrompt = (document.getElementById('ai-prompt-input')?.value ?? st.prompt ?? '').trim();
  const cat = document.getElementById('ai-param-cat')?.value || st.category || 'LKPD / Bahan Ajar';
  const subj = (document.getElementById('ai-param-subj')?.value ?? st.subject ?? '').trim() || p.mainSubject || 'IPA';
  const cls = (document.getElementById('ai-param-class')?.value ?? st.className ?? '').trim() || 'Kelas VII';
  const duration = (document.getElementById('ai-param-duration')?.value ?? st.duration ?? '').trim() || '2 x 40 Menit';
  const style = document.getElementById('ai-param-style')?.value || st.style || 'Otomatis';
  const intent = detectPromptIntent(userPrompt, st.mode);

  const coreReq = userPrompt || `Buatkan ${cat} yang lengkap, menarik, operasional, dan siap cetak untuk mata pelajaran ${subj} ${cls}.`;

  return `Anda adalah Ahli Kurikulum Pendidikan Indonesia (Kurikulum Merdeka & Pembelajaran Mendalam).

IDENTITAS PERANGKAT AJAR:
- Jenis Dokumen: ${cat}
- Mata Pelajaran: ${subj}
- Jenjang / Kelas / Fase: ${cls}
- Alokasi Waktu: ${duration}
- Pendekatan / Model: ${style}
- Guru / Sekolah: ${p.teacherName || 'Guru Mata Pelajaran'} — ${p.schoolName || 'Satuan Pendidikan'} (TA ${p.academicYear || '2026/2027'}, Sem. ${p.semester || 'Ganjil'})

PERMINTAAN UTAMA GURU:
${coreReq}

FORMAT OUTPUT (AGAR OTOMATIS TERBENTUK MENJADI LEMBAR VISUAL RAPI DI APLIKASI ADMINISTRASI GURU):
1. Langsung mulai dari "# Judul Utama" tanpa kalimat pembuka/penutup.
2. Buat bagian "## Tujuan Pembelajaran" berisi 3–4 poin bullet ("- ").
3. Susun bagian-bagian materi secara jelas dengan "## A. ...", "## B. ...", "## C. ...", "## D. ...", dst.
4. Gunakan elemen interaktif berikut bila sesuai:
   - Badge tugas: tulis [TUGAS: Tugas 1] pada baris tersendiri.
   - Garis isian jawaban siswa: tulis [GARIS: 3] di bawah pertanyaan uraian.
   - Peta konsep / bagan isian: tulis [BAGAN: Topik Tengah | Cabang 1 | Cabang 2 | Cabang 3 | Cabang 4 | Cabang 5 | Cabang 6].
   - Ceklis / urutan langkah siswa: gunakan format "- [ ] Pernyataan atau langkah...".
   - Tabel rapi: gunakan tabel Markdown (| Kolom 1 | Kolom 2 | ... |).
${intent.wantImage ? '5. Jika saya meminta gambar/ilustrasi, sertakan juga saran penanda [GAMBAR: deskripsi visual dalam Bahasa Inggris | Keterangan gambar Bahasa Indonesia] di bagian yang tepat (dan Anda juga dapat membuatkan gambar ilustrasinya langsung di Gemini untuk saya sisipkan ke dalam lembar).' : ''}`;
}

function copyTextToClipboardSafe(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(() => {
      fallbackCopyText(text);
    });
  }
  fallbackCopyText(text);
  return Promise.resolve();
}

function openPromptInGeminiWeb() {
  const st = window.aiMaterialsState;
  const promptEl = document.getElementById('ai-prompt-input');
  if (promptEl) st.prompt = promptEl.value;

  const masterPrompt = buildGeminiWebMasterPrompt();
  st.lastCopiedGeminiPrompt = masterPrompt;
  st.showGeminiImport = true;

  copyTextToClipboardSafe(masterPrompt);
  try {
    window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
  } catch (e) {}

  showToast('Prompt Pro otomatis tersalin & Gemini Web (gemini.google.com/app) dibuka! Tinggal Paste (Ctrl+V / Cmd+V) di Gemini, lalu tempel hasilnya di sini.', 'success');
  renderCurrentView();
}

function renderGeminiWebImportPanel(st) {
  const imgs = Array.isArray(st.geminiImportImages) ? st.geminiImportImages : [];
  return `
    <div class="card gemini-import-card" onpaste="handleGeminiImportPaste(event)">
      <div class="card-header">
        <div>
          <div class="row" style="gap:8px;margin-bottom:4px;">
            <span class="badge badge-indigo">Terhubung ke gemini.google.com/app</span>
            <span class="badge badge-success">Pakai Akun Google Guru • Tanpa Kuota API Aplikasi</span>
          </div>
          <h3 class="card-title">Jembatan 1-Klik Google Gemini Web → Lembar LKPD Visual</h3>
          <p class="card-subtitle">Dapatkan kualitas penuh Google Gemini langsung dari akun Anda, lalu ubah otomatis menjadi lembar kerja visual siap cetak A4 &amp; Word (.doc).</p>
        </div>
        <div class="row" style="gap:7px;">
          <button type="button" class="btn btn-outline btn-xs" onclick="copyTextToClipboardSafe(buildGeminiWebMasterPrompt()); showToast('Master Prompt disalin ulang ke clipboard!', 'success');">
            ${icon('copy')} Salin Ulang Prompt
          </button>
          <a href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer" class="btn btn-gemini btn-xs">
            ${icon('sparkles')} Buka gemini.google.com/app
          </a>
        </div>
      </div>

      <div class="card-body">
        <div class="gemini-steps-bar">
          <div class="gemini-step"><span class="gemini-step-num">1</span><span>Klik <strong>Buka &amp; Prompt di Gemini Web</strong> (Master Prompt otomatis tersalin)</span></div>
          <div class="gemini-step"><span class="gemini-step-num">2</span><span>Tekan <strong>Ctrl+V / Cmd+V</strong> di Gemini, lalu salin jawaban (dan gambar jika ada)</span></div>
          <div class="gemini-step"><span class="gemini-step-num">3</span><span>Tempel di kotak bawah → otomatis jadi <strong>Lembar LKPD Visual + Cetak A4 &amp; Word</strong></span></div>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <div class="row" style="justify-content:space-between;margin-bottom:6px;">
            <label class="form-label" for="gemini-import-textarea" style="margin:0;">Tempel Hasil Teks dari Google Gemini *</label>
            <button type="button" class="btn btn-outline btn-xs" onclick="pasteGeminiTextFromClipboard()">
              ${icon('copy')} Tempel Otomatis dari Clipboard
            </button>
          </div>
          <textarea
            id="gemini-import-textarea"
            class="textarea"
            rows="7"
            placeholder="Tempel (Ctrl+V / Cmd+V) hasil jawaban dari gemini.google.com/app di sini... Anda juga bisa langsung menekan Ctrl+V gambar yang disalin dari Gemini!"
            oninput="window.aiMaterialsState.geminiImportText = this.value"
          >${escapeHtml(st.geminiImportText)}</textarea>
        </div>

        <!-- Upload / Paste Gambar dari Gemini Web -->
        <div class="gemini-img-upload-bar">
          <div style="flex:1;min-width:220px;">
            <div class="form-label" style="margin-bottom:3px;">Gambar dari Gemini Web / Perangkat (Opsional — Tertanam di Dalam File)</div>
            <div class="form-hint">Jika Gemini membuatkan gambar, salin/unduh gambarnya lalu klik tombol di samping atau tekan <strong>Ctrl+V</strong> langsung di panel ini.</div>
          </div>
          <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('gemini-import-img-input').click()">
            ${icon('upload')} + Tambah Gambar dari Gemini
          </button>
          <input id="gemini-import-img-input" type="file" accept="image/*" multiple style="display:none;" onchange="handleGeminiImportImagePick(event)" />
        </div>

        ${imgs.length > 0 ? `
          <div class="gemini-import-thumbs">
            ${imgs.map((im, idx) => `
              <div class="gemini-import-thumb-item">
                <img src="${escapeHtml(im.url)}" alt="${escapeHtml(im.caption)}" />
                <input
                  type="text"
                  class="input input-sm"
                  value="${escapeHtml(im.caption)}"
                  placeholder="Keterangan gambar..."
                  oninput="window.aiMaterialsState.geminiImportImages[${idx}].caption = this.value"
                />
                <button type="button" class="btn btn-danger-soft btn-xs" onclick="window.aiMaterialsState.geminiImportImages.splice(${idx}, 1); renderCurrentView();" title="Hapus gambar">
                  ${icon('trash')}
                </button>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="btn btn-outline btn-sm" onclick="window.aiMaterialsState.geminiImportText=''; window.aiMaterialsState.geminiImportImages=[]; renderCurrentView();">
            Kosongkan
          </button>
          <button type="button" class="btn btn-primary" onclick="importGeminiWebResult()">
            ${icon('sparkles')} Ubah Jadi Lembar Perangkat Ajar Visual
          </button>
        </div>
      </div>
    </div>
  `;
}

async function pasteGeminiTextFromClipboard() {
  if (!navigator.clipboard || !navigator.clipboard.readText) {
    showToast('Browser tidak mendukung baca clipboard otomatis. Tekan Ctrl+V / Cmd+V di kotak teks.', 'info');
    document.getElementById('gemini-import-textarea')?.focus();
    return;
  }
  try {
    const text = await navigator.clipboard.readText();
    if (!text || !text.trim()) {
      showToast('Clipboard teks masih kosong. Salin dulu jawaban dari Gemini Web.', 'warning');
      return;
    }
    window.aiMaterialsState.geminiImportText = text;
    const ta = document.getElementById('gemini-import-textarea');
    if (ta) ta.value = text;
    showToast('Hasil dari Gemini berhasil ditempel! Klik "Ubah Jadi Lembar Perangkat Ajar Visual".', 'success');
  } catch (e) {
    showToast('Izin clipboard ditolak browser. Silakan tekan Ctrl+V / Cmd+V di kotak teks.', 'info');
    document.getElementById('gemini-import-textarea')?.focus();
  }
}

function compressUploadedImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof Image === 'undefined' || typeof document === 'undefined') {
        resolve(dataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        try {
          const maxDim = 960;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        } catch (err) {
          resolve(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

async function handleGeminiImportImagePick(e) {
  const files = Array.from(e?.target?.files || []);
  if (files.length === 0) return;
  for (const file of files) {
    if (!file.type.startsWith('image/')) continue;
    try {
      const url = await compressUploadedImageFile(file);
      const caption = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Ilustrasi dari Gemini';
      window.aiMaterialsState.geminiImportImages.push({
        id: `gimg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        caption,
        url,
        engine: 'Gambar Gemini Web'
      });
    } catch (err) {}
  }
  if (e?.target) e.target.value = '';
  showToast(`${files.length} gambar berhasil ditambahkan untuk ditanamkan di dalam lembar.`, 'success');
  renderCurrentView();
}

async function handleGeminiImportPaste(e) {
  const items = Array.from(e?.clipboardData?.items || []);
  const imgItems = items.filter(it => it.type && it.type.startsWith('image/'));
  if (imgItems.length === 0) return;
  e.preventDefault();
  for (const it of imgItems) {
    const file = it.getAsFile();
    if (!file) continue;
    const url = await compressUploadedImageFile(file);
    window.aiMaterialsState.geminiImportImages.push({
      id: `gimg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      caption: `Ilustrasi Gemini ${window.aiMaterialsState.geminiImportImages.length + 1}`,
      url,
      engine: 'Gambar Gemini Web'
    });
  }
  showToast('Gambar dari clipboard berhasil ditempel! Gambar akan tertanam di dalam lembar.', 'success');
  renderCurrentView();
}

async function importGeminiWebResult() {
  const st = window.aiMaterialsState;
  const raw = (document.getElementById('gemini-import-textarea')?.value ?? st.geminiImportText ?? '').trim();
  const pastedImgs = Array.isArray(st.geminiImportImages) ? [...st.geminiImportImages] : [];

  if (!raw && pastedImgs.length === 0) {
    showToast('Tempel hasil teks atau gambar dari Gemini Web terlebih dahulu.', 'warning');
    return;
  }

  // Bersihkan kalimat pembuka basa-basi jika ada sebelum "# Judul"
  let content = raw;
  const firstH1 = content.search(/^#\s+/m);
  if (firstH1 > 0 && firstH1 < 220) {
    content = content.slice(firstH1);
  }

  const images = pastedImgs.map((im, i) => ({
    ...im,
    id: im.id || `gimg_${Date.now()}_${i}`,
    fallbackSvg: im.url
  }));

  // Jika teks Gemini menyertakan penanda [GAMBAR: prompt | caption], ubah otomatis menjadi gambar AI inline!
  const markerRx = /\[GAMBAR:\s*([^|\]]+?)(?:\s*\|\s*([^\]]+))?\]/gi;
  const foundMarkers = [];
  let m;
  while ((m = markerRx.exec(content)) !== null && foundMarkers.length < 3) {
    foundMarkers.push({ full: m[0], visualPrompt: m[1].trim(), caption: (m[2] || 'Ilustrasi Pembelajaran').trim() });
  }
  for (let i = 0; i < foundMarkers.length; i++) {
    const mk = foundMarkers[i];
    // Jika guru sudah mengupload/menempel gambar dari Gemini, pasangkan dulu gambar guru ke slot [GAMBAR:]!
    if (images[i] && !content.includes(`ai-img://${images[i].id}`)) {
      images[i].caption = images[i].caption || mk.caption;
      content = content.replace(mk.full, `\n![${images[i].caption}](ai-img://${images[i].id})\n`);
    } else {
      const genImg = await createAiImageObject(mk.visualPrompt, mk.caption, st.aspectRatio || '16:9', null, null);
      genImg.fallbackSvg = buildEducationalFallbackSvgDataUri(mk.caption, st.subject, st.className, mk.visualPrompt);
      images.push(genImg);
      content = content.replace(mk.full, `\n![${mk.caption}](ai-img://${genImg.id})\n`);
    }
  }

  // Pastikan semua gambar yang diupload/ditempel guru tertanam di dalam konten
  images.forEach(img => {
    if (!content.includes(`ai-img://${img.id}`)) {
      content = `${content}\n\n## Ilustrasi Visual\n![${img.caption}](ai-img://${img.id})`;
    }
  });

  const cat = document.getElementById('ai-param-cat')?.value || st.category || 'LKPD / Bahan Ajar';
  const subj = (document.getElementById('ai-param-subj')?.value ?? st.subject ?? '').trim() || appState?.profile?.mainSubject || 'IPA';
  const cls = (document.getElementById('ai-param-class')?.value ?? st.className ?? '').trim() || 'Semua Kelas';

  st.generatedTitle = extractAiDocTitle(content, `${cat} — ${subj}`);
  st.generatedContent = content.trim();
  st.generatedImages = images;
  st.generatedMeta = {
    engine: 'Google Gemini Web (gemini.google.com/app)',
    model: 'gemini-web',
    isLiveAi: true,
    category: cat,
    subject: subj,
    className: cls,
    updatedAt: getTodayISO()
  };
  st.showGeminiImport = false;
  st.editMode = false;

  st.history.unshift({
    title: st.generatedTitle,
    content: st.generatedContent,
    images: [...images],
    meta: st.generatedMeta
  });
  if (st.history.length > 6) st.history.pop();

  showToast('Hasil Google Gemini berhasil diubah menjadi Lembar Perangkat Ajar Visual siap cetak & Word!', 'success');
  renderCurrentView();
}

/* Modal Sisipkan Gambar (dari Gemini / Perangkat / Generator AI) ke Bagian Tertentu di File */
function openInsertImageIntoSheetModal() {
  const st = window.aiMaterialsState;
  const parsed = parseMarkdownIntoVisualSections(st.generatedContent || '');
  const sectionOpts = parsed.sections.map((s, idx) => `<option value="${idx}">Di dalam bagian: ${escapeHtml(s.title)}</option>`).join('');

  openModal({
    title: 'Sisipkan Gambar ke Dalam Lembar Dokumen',
    wide: false,
    bodyHtml: `
      <div class="stack" style="gap:12px;">
        <div class="form-group">
          <label class="form-label" for="ins-img-target">Posisi Penempatan Gambar di File</label>
          <select id="ins-img-target" class="select select-sm">
            ${sectionOpts}
            <option value="NEW_SECTION">Buat bagian baru "Ilustrasi Visual Materi"</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="ins-img-caption">Keterangan / Judul Gambar *</label>
          <input id="ins-img-caption" class="input input-sm" placeholder="Contoh: Gambar Alat-Alat Laboratorium IPA" />
        </div>
        <div class="card" style="background:var(--surface-alt);">
          <div class="card-body">
            <div class="form-label" style="margin-bottom:6px;">Opsi 1: Upload Gambar (dari Gemini Web / Perangkat Anda)</div>
            <input id="ins-img-file" type="file" accept="image/*" class="input input-sm" />
          </div>
        </div>
        <div class="card" style="background:var(--surface-alt);">
          <div class="card-body">
            <div class="form-label" style="margin-bottom:6px;">Opsi 2: Atau Buat Gambar Otomatis dengan AI dari Deskripsi</div>
            <input id="ins-img-ai-prompt" class="input input-sm" placeholder="Contoh: Ilustrasi alat laboratorium mikroskop dan tabung reaksi gaya buku pelajaran anak" />
          </div>
        </div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button type="button" class="btn btn-primary" onclick="confirmInsertImageIntoSheet()">${icon('plus')} Sisipkan ke File</button>
    `
  });
}

async function confirmInsertImageIntoSheet() {
  const st = window.aiMaterialsState;
  const targetVal = document.getElementById('ins-img-target')?.value || 'NEW_SECTION';
  const caption = (document.getElementById('ins-img-caption')?.value || '').trim() || 'Ilustrasi Pembelajaran';
  const file = document.getElementById('ins-img-file')?.files?.[0] || null;
  const aiPrompt = (document.getElementById('ins-img-ai-prompt')?.value || '').trim();

  if (!file && !aiPrompt) {
    showToast('Pilih file gambar atau tuliskan deskripsi gambar AI terlebih dahulu.', 'warning');
    return;
  }

  let newImg = null;
  if (file) {
    const dataUrl = await compressUploadedImageFile(file);
    newImg = {
      id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      caption,
      prompt: caption,
      url: dataUrl,
      engine: 'Gambar Upload / Gemini',
      fallbackSvg: dataUrl
    };
  } else {
    const visPrompt = buildEducationalImagePrompt(aiPrompt, caption, st.subject, st.className);
    newImg = await createAiImageObject(visPrompt, caption, st.aspectRatio || '16:9', getAiClientConfig(), st.serverStatus);
    newImg.fallbackSvg = buildEducationalFallbackSvgDataUri(caption, st.subject, st.className, aiPrompt);
  }

  st.generatedImages.push(newImg);
  const mdTag = `\n![${newImg.caption}](ai-img://${newImg.id})\n`;

  if (targetVal === 'NEW_SECTION') {
    st.generatedContent = `${(st.generatedContent || '').trim()}\n\n## Ilustrasi Visual: ${newImg.caption}${mdTag}`;
  } else {
    const targetIdx = Number(targetVal);
    const lines = String(st.generatedContent || '').replace(/\r\n/g, '\n').split('\n');
    let secCount = -1;
    let insertAt = lines.length;
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim();
      if (/^##\s+/.test(t) && !/^##\s+tujuan\s+pembelajaran/i.test(t)) {
        secCount++;
        if (secCount === targetIdx + 1) {
          insertAt = i;
          break;
        }
      }
    }
    lines.splice(insertAt, 0, mdTag.trim());
    st.generatedContent = lines.join('\n');
  }

  closeModal();
  showToast(`Gambar "${newImg.caption}" berhasil ditanamkan di dalam dokumen!`, 'success');
  renderCurrentView();
}

/* ============================================================================
   HANDLER 1 KOTAK PROMPT UNIFIKASI (SEPERTI CHAT DI GEMINI WEB)
   ============================================================================ */
function autoResizeAiTextarea(el) {
  if (!el || !el.style) return;
  el.style.height = 'auto';
  el.style.height = `${Math.min(el.scrollHeight || 56, 160)}px`;
}

function detectSubjectAndClassFromPrompt(text) {
  const s = String(text || '');
  const detected = {};

  const clsMatch = s.match(/\b(kelas\s+(?:[0-9]{1,2}|[ivx]{1,4})(?:\s*[-–]?\s*[a-z0-9]{1,3})?(?:\s+(?:sd|mi|smp|mts|sma|ma|smk))?)\b/i);
  if (clsMatch && clsMatch[1]) {
    detected.className = clsMatch[1].replace(/\s+/g, ' ').trim();
  }

  const knownSubjects = [
    'Bahasa Indonesia', 'Bahasa Inggris', 'Pendidikan Pancasila', 'Seni Budaya',
    'Matematika', 'IPAS', 'IPA', 'IPS', 'PPKn', 'PAI', 'PJOK',
    'Informatika', 'Prakarya', 'Fisika', 'Kimia', 'Biologi',
    'Sejarah', 'Geografi', 'Ekonomi', 'Sosiologi', 'Akuntansi'
  ];
  for (const subj of knownSubjects) {
    const rx = new RegExp(`\\b${subj.replace(/\s+/g, '\\s+')}\\b`, 'i');
    if (rx.test(s)) {
      detected.subject = subj;
      break;
    }
  }
  return detected;
}

async function handleSinglePromptImagePick(e) {
  const file = e?.target?.files?.[0];
  if (!file || !file.type.startsWith('image/')) return;
  const url = await compressUploadedImageFile(file);
  const caption = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Gambar Lampiran Guru';
  window.aiMaterialsState.pendingPromptImage = {
    id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    caption,
    prompt: caption,
    url,
    engine: 'Gambar Lampiran Guru',
    fallbackSvg: url
  };
  if (e?.target) e.target.value = '';
  renderCurrentView();
}

async function handleSinglePromptImagePaste(e) {
  const items = Array.from(e?.clipboardData?.items || []);
  const imgItem = items.find(it => it.type && it.type.startsWith('image/'));
  if (!imgItem) return;
  const file = imgItem.getAsFile();
  if (!file) return;
  e.preventDefault();
  const url = await compressUploadedImageFile(file);
  window.aiMaterialsState.pendingPromptImage = {
    id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    caption: 'Gambar dari Clipboard',
    prompt: 'Gambar dari Clipboard',
    url,
    engine: 'Gambar Tempelan Guru',
    fallbackSvg: url
  };
  showToast('Gambar ditempel ke kotak prompt! Kirim prompt untuk memasukkannya ke dalam file.', 'success');
  renderCurrentView();
}

function sendQuickRefinePrompt(idx) {
  const text = AI_FOLLOWUP_CHIPS[idx];
  if (!text) return;
  window.aiMaterialsState.prompt = text;
  const inp = document.getElementById('ai-prompt-input');
  if (inp) inp.value = text;
  submitSingleAiPrompt();
}

function submitSingleAiPrompt() {
  const st = window.aiMaterialsState;
  const inputEl = document.getElementById('ai-prompt-input');
  const text = (inputEl ? inputEl.value : st.prompt || '').trim();
  if (!text) {
    showToast('Ketik permintaan perangkat ajar Anda terlebih dahulu.', 'warning');
    inputEl?.focus();
    return;
  }

  // Otomatis deteksi mapel & kelas dari teks prompt guru agar header akurat
  const autoMeta = detectSubjectAndClassFromPrompt(text);
  if (autoMeta.subject) {
    st.subject = autoMeta.subject;
    const subjEl = document.getElementById('ai-param-subj');
    if (subjEl) subjEl.value = autoMeta.subject;
  }
  if (autoMeta.className) {
    st.className = autoMeta.className;
    const clsEl = document.getElementById('ai-param-class');
    if (clsEl) clsEl.value = autoMeta.className;
  }

  const hasActiveDoc = Boolean(st.generatedContent || st.generatedImages.length > 0);
  const asksBrandNew = /^(buatkan baru|buat baru|mulai baru|ganti topik|buatkan\s+(lkpd|modul ajar|rpp|slide|soal|prota|promes|atp)\s+baru)/i.test(text);
  const isFollowUp = hasActiveDoc && !asksBrandNew;

  if (!Array.isArray(st.chatMessages)) st.chatMessages = [];
  if (!isFollowUp) {
    st.chatMessages = [{ role: 'user', text }];
    st.prompt = text;
    st.followUp = '';
  } else {
    st.chatMessages.push({ role: 'user', text });
    st.followUp = text;
  }

  // Kosongkan kotak input seperti chat Gemini Web
  st.prompt = '';
  if (inputEl) inputEl.value = '';

  // Lampirkan gambar pilihan guru jika ada
  const attachedImg = st.pendingPromptImage;
  st.pendingPromptImage = null;

  return runAiMaterialGenerator(isFollowUp, text, attachedImg);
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
  st.mode = 'auto';
  const subj = st.subject || appState.profile?.mainSubject || 'IPA';
  const cls = st.className || getUniqueClasses()[0] || 'Kelas VII';
  st.prompt = preset.build(subj, cls);
  renderCurrentView();
  const ta = document.getElementById('ai-prompt-input');
  if (ta) {
    ta.focus();
    autoResizeAiTextarea(ta);
  }
}

function applyAiFollowUpChip(idx) {
  sendQuickRefinePrompt(idx);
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

async function runAiMaterialGenerator(isFollowUp = false, explicitText = '', attachedImg = null) {
  const st = window.aiMaterialsState;
  if (st.isGenerating) return;

  const promptVal = (explicitText || (isFollowUp ? st.followUp : (document.getElementById('ai-prompt-input')?.value ?? st.prompt ?? ''))).trim();
  const followUpVal = isFollowUp ? promptVal : '';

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
  const intent = detectPromptIntent(activeText, 'auto');
  const rootPrompt = isFollowUp ? (st.chatMessages?.[0]?.text || promptVal) : promptVal;
  const layoutFormat = resolveAiLayoutFormat(`${rootPrompt} ${activeText}`, '', '', isFollowUp ? (st.generatedMeta?.layoutFormat || '') : '');
  const meetingCount = detectMeetingCountFromPrompt(`${rootPrompt} ${activeText}`);
  const promptSemester = detectSemesterFromPrompt(`${rootPrompt} ${activeText}`);

  const payload = {
    prompt: rootPrompt,
    mode: intent.mode,
    layoutFormat,
    meetingCount,
    aspectRatio: st.aspectRatio || '16:9',
    category: document.getElementById('ai-param-cat')?.value || st.category || 'Modul Ajar',
    subject: (document.getElementById('ai-param-subj')?.value || st.subject || '').trim() || 'IPA',
    className: (document.getElementById('ai-param-class')?.value || st.className || '').trim() || 'Kelas VII',
    duration: (document.getElementById('ai-param-duration')?.value || st.duration || '').trim() || '2 x 40 Menit',
    style: document.getElementById('ai-param-style')?.value || st.style || 'Otomatis',
    previousContent: isFollowUp ? st.generatedContent : '',
    followUpInstruction: isFollowUp ? followUpVal : '',
    profile: {
      teacherName: appState.profile?.teacherName || '',
      schoolName: appState.profile?.schoolName || '',
      academicYear: appState.profile?.academicYear || '2026/2027',
      semester: promptSemester || appState.profile?.semester || 'Ganjil'
    }
  };

  if (!isFollowUp) {
    const low = promptVal.toLowerCase();
    const cats = getMaterialCategories();
    if (/\blkpd\b|lembar kerja/i.test(low) && cats.includes('LKPD / Bahan Ajar')) payload.category = 'LKPD / Bahan Ajar';
    else if (/\brpp\b/i.test(low) && cats.includes('RPP')) payload.category = 'RPP';
    else if (/modul ajar/i.test(low) && cats.includes('Modul Ajar')) payload.category = 'Modul Ajar';
    else if (/\bslide\b|presentasi|poster/i.test(low) && cats.includes('Media / Presentasi')) payload.category = 'Media / Presentasi';
    else if (/kisi-kisi|soal/i.test(low) && !/modul|rpp|lkpd/i.test(low) && cats.includes('Kisi-Kisi & Soal')) payload.category = 'Kisi-Kisi & Soal';
  }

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

    if (srv && srv.configured) {
      try {
        result = await callVercelAiEndpoint(payload);
      } catch (srvErr) {
        console.warn('AI Server gagal, mencoba jalur cadangan:', srvErr);
        showToast(`Server AI sedang sibuk (${srvErr?.message || 'error'}), mencoba jalur cadangan...`, 'warning');
      }
    }

    if (!result && localCfg.apiKey) {
      try {
        result = await callDirectAiProvider(localCfg, payload, intent);
      } catch (directErr) {
        showToast(`Koneksi ${localCfg.provider.toUpperCase()} gagal: ${directErr.message}. Menggunakan Studio Visual Cerdas.`, 'warning');
      }
    }

    if (!result) {
      result = await generateSmartMultimodalFallback(payload, intent, isFollowUp ? st.generatedImages : []);
    }

    let finalContent = result.content || '';
    let finalImages = Array.isArray(result.images) ? [...result.images] : [];
    if (isFollowUp && st.generatedImages.length > 0) {
      const existingIds = new Set(finalImages.map(x => x.id));
      st.generatedImages.forEach(oldImg => {
        if (!existingIds.has(oldImg.id)) finalImages.unshift(oldImg);
      });
    }

    // Jika guru melampirkan gambar sendiri di kotak prompt, tanamkan langsung di dalam file!
    if (attachedImg) {
      finalImages.push(attachedImg);
      if (!finalContent.includes(`ai-img://${attachedImg.id}`)) {
        finalContent = `${finalContent}\n\n## Gambar Lampiran Guru\n![${attachedImg.caption}](ai-img://${attachedImg.id})`;
      }
    }

    if (intent.wantImage && finalImages.length === 0) {
      const topic = inferTopicFromPrompt(activeText || promptVal, payload.subject);
      const visPrompt = buildEducationalImagePrompt(activeText || promptVal, topic, payload.subject, payload.className);
      const imgObj = await createAiImageObject(visPrompt, `Ilustrasi: ${topic}`, payload.aspectRatio, localCfg, srv);
      finalImages.push(imgObj);
      finalContent = `${finalContent}\n\n## Ilustrasi Visual Materi\n![${imgObj.caption}](ai-img://${imgObj.id})`;
    }

    finalImages = finalImages.map((img, i) => ({
      ...img,
      id: img.id || `img_${Date.now()}_${i}`,
      fallbackSvg: img.fallbackSvg || buildEducationalFallbackSvgDataUri(img.caption || result.title, payload.subject, payload.className, img.prompt || promptVal)
    }));

    st.generatedTitle = result.title;
    st.generatedContent = finalContent;
    st.generatedImages = finalImages;
    st.generatedMeta = {
      engine: result.engine,
      model: result.model || '',
      isLiveAi: Boolean(result.isLiveAi),
      layoutFormat,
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
        ? 'Lembar perangkat ajar berhasil disempurnakan!'
        : `Berhasil dirancang${finalImages.length > 0 ? ` (${finalImages.length} gambar tertanam di dalam file)` : ''} — ${result.engine}`,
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
   PEMBUATAN GAMBAR AI INLINE (GEMINI IMAGE -> OPENAI IMAGE -> FLUX AI -> SVG)
   ============================================================================ */
function buildEducationalImagePrompt(rawPrompt, topic, subject, className) {
  return `Charming colorful educational textbook worksheet illustration about "${rawPrompt}" (topic: ${topic}, subject: ${subject}, grade: ${className}). Clean bright white/soft pastel background, crisp modern cartoon-vector art style suitable for Indonesian school LKPD worksheet, friendly engaging details, no garbled text or watermarks`;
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
            return { id, caption, prompt: visualPrompt, url: `data:${mime};base64,${imgPart.inlineData.data}`, engine: `Gemini Image (${m})` };
          }
        }
      } catch (e) {}
    }
  }

  if (cfg.apiKey && cfg.provider === 'openai' && typeof fetch === 'function') {
    try {
      const res = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
        body: JSON.stringify({ model: 'dall-e-3', prompt: visualPrompt, size: aspectRatio === '1:1' ? '1024x1024' : '1792x1024' })
      });
      const data = await res.json().catch(() => ({}));
      const imgUrl = data?.data?.[0]?.url;
      if (res.ok && imgUrl) return { id, caption, prompt: visualPrompt, url: imgUrl, engine: 'OpenAI DALL-E 3' };
    } catch (e) {}
  }

  return {
    id,
    caption,
    prompt: visualPrompt,
    url: buildPollinationsFluxUrl(visualPrompt, aspectRatio),
    engine: 'Flux AI Visual'
  };
}

function buildEducationalFallbackSvgDataUri(titleText, subject, className, detailText = '') {
  const safeTitle = escapeXml(String(titleText || 'Ilustrasi Pembelajaran').slice(0, 56));
  const safeSubj = escapeXml(String(subject || 'Pendidikan').slice(0, 28));
  const safeCls = escapeXml(String(className || 'Kelas').slice(0, 20));
  const safeDetail = escapeXml(String(detailText || '').replace(/\s+/g, ' ').slice(0, 90));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#e0f2fe"/>
      <stop offset="50%" stop-color="#f0fdfa"/>
      <stop offset="100%" stop-color="#fef3c7"/>
    </linearGradient>
  </defs>
  <rect width="960" height="540" rx="24" fill="url(#sky)"/>
  <circle cx="95" cy="95" r="70" fill="#bae6fd" opacity="0.5"/>
  <circle cx="870" cy="450" r="95" fill="#fde68a" opacity="0.5"/>
  <rect x="44" y="38" width="872" height="464" rx="22" fill="#ffffff" stroke="#93c5fd" stroke-width="3"/>
  <rect x="78" y="72" width="220" height="36" rx="18" fill="#1e3a8a"/>
  <text x="188" y="96" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#ffffff">${safeSubj} • ${safeCls}</text>
  <text x="78" y="160" font-family="system-ui, sans-serif" font-size="34" font-weight="800" fill="#0f172a">${safeTitle}</text>
  <text x="78" y="196" font-family="system-ui, sans-serif" font-size="16" fill="#475569">${safeDetail}</text>
  <g transform="translate(78, 232)">
    <rect x="0" y="0" width="246" height="196" rx="18" fill="#eff6ff" stroke="#93c5fd" stroke-width="2"/>
    <circle cx="123" cy="56" r="28" fill="#1e3a8a"/>
    <text x="123" y="65" text-anchor="middle" font-family="system-ui, sans-serif" font-size="24" font-weight="800" fill="#fff">1</text>
    <text x="123" y="118" text-anchor="middle" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="#1e3a8a">Amati &amp; Kenali</text>
    <text x="123" y="148" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" fill="#475569">Identifikasi konsep utama</text>
    <rect x="279" y="0" width="246" height="196" rx="18" fill="#ecfdf5" stroke="#6ee7b7" stroke-width="2"/>
    <circle cx="402" cy="56" r="28" fill="#0f766e"/>
    <text x="402" y="65" text-anchor="middle" font-family="system-ui, sans-serif" font-size="24" font-weight="800" fill="#fff">2</text>
    <text x="402" y="118" text-anchor="middle" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="#0f766e">Uji &amp; Diskusikan</text>
    <text x="402" y="148" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" fill="#475569">Eksplorasi &amp; kolaborasi</text>
    <rect x="558" y="0" width="246" height="196" rx="18" fill="#fffbeb" stroke="#fcd34d" stroke-width="2"/>
    <circle cx="681" cy="56" r="28" fill="#d97706"/>
    <text x="681" y="65" text-anchor="middle" font-family="system-ui, sans-serif" font-size="24" font-weight="800" fill="#fff">3</text>
    <text x="681" y="118" text-anchor="middle" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="#b45309">Simpulkan Hasil</text>
    <text x="681" y="148" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" fill="#475569">Sajikan karya &amp; refleksi</text>
  </g>
  <path d="M326 330h28M605 330h28" stroke="#64748b" stroke-width="3" stroke-linecap="round"/>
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
  item.engine = 'Visual Edukasi SVG';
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
      id: target.id, // pertahankan ID agar posisi inline ![Caption](ai-img://id) tetap sinkron!
      fallbackSvg: target.fallbackSvg
    };
    showToast('Variasi gambar baru berhasil diperbarui di dalam dokumen!', 'success');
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
  const isLkpd = payload.layoutFormat === 'lkpd';
  const lines = [
    `Format Dokumen: ${isLkpd ? 'LKPD VISUAL (Lembar Kerja Siswa Interaktif)' : 'DOKUMEN WORD FORMAL (Rapi, resmi, tanpa kotak/bagan/checkbox LKPD)'}`,
    payload.meetingCount > 1 ? `JUMLAH PERTEMUAN WAJIB: ${payload.meetingCount} PERTEMUAN BERBEDA & LENGKAP (Pertemuan 1 s/d Pertemuan ${payload.meetingCount}, pisahkan setiap pertemuan dengan baris [HALAMAN_BARU] agar tepat 1 lembar Word per pertemuan!)` : '',
    `Mode Output: ${intent.mode}`,
    `Jenis Perangkat Ajar: ${payload.category}`,
    `Mata Pelajaran: ${payload.subject}`,
    `Jenjang / Kelas / Fase: ${payload.className}`,
    `Alokasi Waktu: ${payload.duration}`,
    payload.style && payload.style !== 'Otomatis' ? `Pendekatan / Model: ${payload.style}` : '',
    payload.profile?.teacherName ? `Nama Guru: ${payload.profile.teacherName}` : '',
    payload.profile?.schoolName ? `Sekolah: ${payload.profile.schoolName}` : '',
    payload.profile?.semester ? `Semester: ${payload.profile.semester} (TA ${payload.profile.academicYear || '2026/2027'})` : ''
  ].filter(Boolean);

  const imgHint = intent.wantImage
    ? '\nWAJIB: Sisipkan 1–2 penanda [GAMBAR: deskripsi visual edukasi detail dalam Bahasa Inggris | Keterangan singkat Bahasa Indonesia] LANGSUNG DI DALAM BAGIAN DOKUMEN yang relevan.'
    : '\nJANGAN menyisipkan penanda [GAMBAR:] karena guru tidak meminta gambar.';

  if (payload.previousContent && payload.followUpInstruction) {
    return `KONTEKS:\n${lines.join('\n')}\n\nDOKUMEN SEBELUMNYA:\n${payload.previousContent}\n\nINSTRUKSI REVISI GURU:\n${payload.followUpInstruction}${imgHint}\n\nTulis ulang dokumen lengkap mulai dari "# ...".`;
  }
  return `KONTEKS:\n${lines.join('\n')}\n\nPROMPT GURU:\n${payload.prompt}${imgHint}\n\nSusun hasil terbaik sesuai permintaan guru.`;
}

async function callDirectAiProvider(cfg, payload, intent) {
  const userText = buildDirectAiUserPrompt(payload, intent);
  const provider = cfg.provider || 'gemini';
  let content = '';
  let engineLabel = '';
  let usedModel = '';

  if (provider === 'gemini') {
    const modelsToTry = [...new Set([cfg.model || 'gemini-2.5-flash', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'])];
    let lastErr = 'Gagal menghubungi Google Gemini.';
    for (const model of modelsToTry) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: AI_SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: userText }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 16384 }
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const text = data?.candidates?.[0]?.content?.parts?.map(x => x.text || '').join('').trim() || '';
        if (text) {
          content = text;
          engineLabel = `Google Gemini (${model})`;
          usedModel = model;
          break;
        }
      }
      lastErr = data?.error?.message || `HTTP ${res.status}`;
    }
    if (!content) throw new Error(lastErr);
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
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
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

  // Ganti penanda [GAMBAR: prompt | caption] SECARA INLINE dengan ![Caption](ai-img://id)
  const images = [];
  const rx = /\[GAMBAR:\s*([^|\]]+?)(?:\s*\|\s*([^\]]+))?\]/gi;
  let m;
  const found = [];
  while ((m = rx.exec(content)) !== null && found.length < 3) {
    found.push({ full: m[0], visualPrompt: m[1].trim(), caption: (m[2] || 'Ilustrasi Pembelajaran').trim() });
  }
  for (const f of found) {
    const imgObj = await createAiImageObject(f.visualPrompt, f.caption, payload.aspectRatio || '16:9', cfg, null);
    images.push(imgObj);
    content = content.replace(f.full, `\n![${f.caption}](ai-img://${imgObj.id})\n`);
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
   SMART VISUAL GENERATOR (LKPD BERGAMBAR, MODUL, SLIDE, SOAL — TANPA API KEY)
   Menghasilkan struktur LKPD visual A/B/C/D/E + bagan + ceklis + garis isian
   + gambar ilustrasi AI tertanam langsung di dalam bagian dokumen!
   ============================================================================ */
function inferTopicFromPrompt(prompt, subject) {
  const clean = String(prompt || '').replace(/\s+/g, ' ').trim();
  // Prioritaskan kata kunci topik eksplisit ("tentang ...", "mengenai ...", "materi ...", "topik ...", "tema ...") DULU!
  const patterns = [
    /(?:tentang|mengenai|materi|topik|tema)\s+([^.,;\n()]{3,90})/i,
    /(?:ilustrasi|gambar|poster)\s+(?:tentang\s+)?([^.,;\n()]{3,85})/i,
    /(?:bab\s*\d+\s*[-–:]\s*)([^.,;\n()]{4,85})/i,
    /(?:lkpd|modul ajar|rpp|soal|slide|presentasi|atp|silabus|prota|promes)\s+(?:kurikulum\s+merdeka\s+)?(?:untuk\s+)?(?:mata pelajaran\s+)?([^.,;\n()]{3,85})/i
  ];
  for (const rx of patterns) {
    const m = clean.match(rx);
    if (m && m[1]) {
      const candidate = m[1]
        .replace(/^(kurikulum\s+merdeka|kurikulum\s+2013|ringkas|lengkap|interaktif|menarik|edukasi|yang\s+cerah|yang\s+sangat\s+menarik)\s*/i, '')
        .replace(/\b(?:semester\s*(?:1|2|ganjil|genap)|bab\s*\d+|buatkan\s+\d+\s*(?:lembar|halaman|pertemuan)|untuk\s+\d+\s*(?:pertemuan|lembar))\b/gi, '')
        .replace(/\s+(dengan|yang|untuk|kelas|fase|lengkap|lengkapi|sertakan|masukkan|namun|sangat|agar|di\s+dalam|beserta).*$/i, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (candidate.length >= 3 && !/^(yang|untuk|dan|di|ke|dari|ini|itu|buatkan)$/i.test(candidate)) {
        return candidate.charAt(0).toUpperCase() + candidate.slice(1);
      }
    }
  }
  return `Pembelajaran ${subject}`;
}

async function generateSmartMultimodalFallback(payload, intent, existingImages = []) {
  const prompt = String(payload.prompt || '').trim();
  const followUp = String(payload.followUpInstruction || '').trim();
  const cat = payload.category || 'LKPD / Bahan Ajar';
  const subj = payload.subject || 'IPA';
  const cls = payload.className || 'VII-A';
  const duration = payload.duration || '2 x 40 Menit';
  const combinedIntent = `${prompt} ${followUp}`.toLowerCase();
  const topic = inferTopicFromPrompt(prompt, subj);
  const images = [];

  // Mode Fokus Gambar / Poster Edukasi
  if (intent.mode === 'image' && !payload.previousContent) {
    const visPrompt = buildEducationalImagePrompt(prompt || topic, topic, subj, cls);
    const imgObj = await createAiImageObject(visPrompt, `Ilustrasi Visual: ${topic}`, payload.aspectRatio || '16:9', null, null);
    images.push(imgObj);

    const title = `Visual Edukasi — ${topic}`;
    const content = `# ${title}

## Tujuan Pembelajaran
- Mengamati dan memahami konsep inti **${topic}** melalui media gambar visual.
- Mengaitkan ilustrasi pembelajaran dengan contoh nyata di lingkungan sekitar.

## A. Ilustrasi Visual Utama
![${imgObj.caption}](ai-img://${imgObj.id})

## B. Panduan Diskusi Kelas (Guru & Siswa)
[TUGAS: Aktivitas Pengamatan Visual]
1. Amati gambar ilustrasi **${topic}** di atas bersama teman sebangkumu selama 2 menit.
2. Tuliskan 3 hal penting yang kamu temukan dari gambar tersebut!
[GARIS: 3]

## C. Ceklis Pemahaman Siswa
- [ ] Saya dapat menjelaskan konsep utama pada gambar **${topic}**
- [ ] Saya dapat menyebutkan contoh nyata **${topic}** dalam kehidupan sehari-hari
- [ ] Saya siap mempresentasikan hasil pengamatan di depan kelas`;

    return { title, content, images, engine: 'Studio AI Visual', model: 'flux-visual-v3', isLiveAi: false };
  }

  // Revisi lanjutan di Studio Cerdas
  if (payload.previousContent && followUp) {
    let updated = payload.previousContent.trim();
    const additions = [];
    if (/gambar|ilustrasi|poster|visual/i.test(followUp)) {
      const visPrompt = buildEducationalImagePrompt(`${followUp} — ${topic}`, topic, subj, cls);
      const imgObj = await createAiImageObject(visPrompt, `Ilustrasi: ${inferTopicFromPrompt(followUp, topic)}`, payload.aspectRatio || '16:9', null, null);
      images.push(imgObj);
      additions.push(`## Ilustrasi Pendukung Materi\n![${imgObj.caption}](ai-img://${imgObj.id})\nPerhatikan gambar di atas, lalu diskusikan hubungannya dengan materi **${topic}**!\n[GARIS: 2]`);
    }
    if (/bagan|peta konsep|mind\s*map/i.test(followUp)) {
      additions.push(`## Bagan / Peta Konsep Isian\nLengkapilah bagan konsep **${topic}** berikut ini!\n[BAGAN: ${topic} | .................... | .................... | .................... | .................... | .................... | ....................]`);
    }
    if (/soal|hots|pilihan ganda|pg\b|uraian|kuis|evaluasi/i.test(followUp)) {
      additions.push(buildSmartHotsSection(topic, subj, followUp));
    }
    if (/ceklis|urutkan|langkah/i.test(followUp)) {
      additions.push(`## Daftar Ceklis & Urutan Langkah\nBerilah tanda centang (✓) pada pernyataan yang tepat terkait **${topic}**:\n- [ ] Mengamati permasalahan nyata secara teliti\n- [ ] Merumuskan pertanyaan dan dugaan sementara\n- [ ] Melakukan eksplorasi / percobaan sesuai petunjuk\n- [ ] Mencatat data dan menarik kesimpulan secara jujur`);
    }
    if (/rubrik|penilaian|skor/i.test(followUp)) {
      additions.push(buildSmartRubricSection(topic));
    }
    if (additions.length === 0) {
      additions.push(`## Catatan Tambahan Sesuai Permintaan Guru\n- **Fokus Revisi:** ${followUp}\n- Materi **${topic}** (${subj} — ${cls}) telah diperkaya agar lebih menarik dan operasional di kelas.`);
    }
    updated = `${updated}\n\n${additions.join('\n\n')}`;
    return {
      title: extractAiDocTitle(updated, `${cat} — ${topic}`),
      content: updated,
      images,
      engine: 'Studio AI Visual',
      model: 'smart-visual-v3',
      isLiveAi: false
    };
  }

  // Tentukan jenis dokumen visual yang diminta
  const isLkpd = /\blkpd\b|lembar kerja/i.test(combinedIntent) || /lkpd/i.test(cat);
  const isSlide = /\b(slide|presentasi|powerpoint|ppt)\b/i.test(combinedIntent);
  const isSoalOnly = (/\b(soal|kisi-kisi|ulangan|ujian|pilihan ganda)\b/i.test(combinedIntent) || /soal|kisi/i.test(cat)) && !/\b(modul ajar|rpp|lkpd)\b/i.test(combinedIntent);

  // Siapkan gambar inline jika diminta (atau jika LKPD/Modul + Gambar)
  let img1 = null;
  let img2 = null;
  if (intent.wantImage) {
    const p1 = buildEducationalImagePrompt(`Visual educational diagram and steps of ${topic} for ${subj} ${cls}`, topic, subj, cls);
    img1 = await createAiImageObject(p1, `Ilustrasi Proses & Konsep ${topic}`, payload.aspectRatio || '16:9', null, null);
    images.push(img1);

    if (isLkpd || /modul/i.test(combinedIntent)) {
      const p2 = buildEducationalImagePrompt(`Classroom tools, practical objects, or real-life examples of ${topic} in ${subj} for students`, topic, subj, cls);
      img2 = await createAiImageObject(p2, `Contoh Nyata & Pengamatan ${topic}`, payload.aspectRatio || '16:9', null, null);
      images.push(img2);
    }
  }

  if (isLkpd) {
    const title = `LKPD — ${topic}`;
    const content = `# ${title}

## Tujuan Pembelajaran
- Memahami konsep inti dan unsur-unsur penting pada materi **${topic}**.
- Mengurutkan langkah kerja/proses terkait **${topic}** dengan tepat.
- Menganalisis contoh pengamatan dan penerapannya dalam kehidupan sehari-hari.
- Menyelesaikan latihan soal secara teliti, mandiri, dan jujur.

## A. Pengertian & Konsep Dasar
**${topic}** merupakan salah satu konsep penting dalam pelajaran **${subj}** yang dipelajari melalui pengamatan, penalaran, dan penerapan nyata di sekitar kita.
[TUGAS: Tugas 1]
Tuliskan menurut pendapatmu sendiri, apa yang dimaksud dengan **${topic}** dan berikan 1 contohnya dalam kehidupan sehari-hari!
[GARIS: 3]

## B. Peta Konsep / Cabang Materi
**${topic}** memiliki beberapa unsur atau bagian penting. Lengkapilah bagan berikut dengan teliti!
[BAGAN: ${topic.slice(0, 24)} | .................... | .................... | .................... | .................... | .................... | ....................]

## C. Urutan Langkah & Eksplorasi
Urutkan atau beri tanda centang (✓) pada langkah-langkah utama memahami **${topic}** berikut ini:
- [ ] Mengamati fenomena atau contoh nyata di lingkungan sekitar
- [ ] Merumuskan pertanyaan kunci terkait ${topic}
- [ ] Menyusun dugaan awal (hipotesis) bersama kelompok
- [ ] Melakukan eksplorasi / percobaan dengan teliti
- [ ] Mengumpulkan data dan mencatat hasil pengamatan
- [ ] Menarik kesimpulan dan mempresentasikan hasil belajar
${img1 ? `\n![${img1.caption}](ai-img://${img1.id})` : ''}

## D. Pengamatan & Tabel Analisis
Perhatikan contoh/objek terkait **${topic}** berikut ini, lalu lengkapi tabel pengamatan dengan benar!
${img2 ? `![${img2.caption}](ai-img://${img2.id})\n` : ''}| No | Objek / Contoh Pengamatan | Ciri Utama | Fungsi / Manfaat |
| :---: | :--- | :--- | :--- |
| 1 | Contoh 1 (${topic}) | ........................... | ........................... |
| 2 | Contoh 2 (${topic}) | ........................... | ........................... |
| 3 | Contoh 3 (${topic}) | ........................... | ........................... |

## E. Sikap Ilmiah & Keselamatan Belajar
Berilah tanda centang (✓) pada pernyataan yang mencerminkan sikap belajar yang baik dan aman:
- [ ] Membaca petunjuk kerja dengan teliti sebelum memulai tugas
- [ ] Bekerja sama dan menghargai pendapat teman sekelompok
- [ ] Menjaga kebersihan dan kerapian alat/bahan belajar
- [ ] Mencatat hasil pengamatan secara jujur apa adanya

## F. Latihan Penguatan & Refleksi
[TUGAS: Tugas Akhir]
1. Sebutkan 3 hal utama yang harus diperhatikan saat mempelajari **${topic}**!
[GARIS: 3]
2. Tuliskan kesimpulan singkat dari kegiatan LKPD hari ini!
[GARIS: 2]`;

    return {
      title,
      content,
      images,
      engine: images.length > 0 ? 'Studio LKPD Visual + Gambar AI' : 'Studio LKPD Visual',
      model: 'lkpd-visual-v3',
      isLiveAi: false
    };
  }

  if (isSlide) {
    const title = `Slide Presentasi — ${topic}`;
    const content = `# ${title}

## Tujuan Pembelajaran
- Menyajikan materi **${topic}** secara visual, ringkas, dan mudah diikuti seluruh siswa.
- Mendorong partisipasi aktif kelas melalui pertanyaan pemantik dan kuis cepat.

## A. Ilustrasi Pembuka Slide
${img1 ? `![${img1.caption}](ai-img://${img1.id})\n` : ''}Gunakan tampilan visual pembuka ini pada **Slide 1** untuk menarik perhatian siswa sebelum menjelaskan konsep inti **${topic}**.

## B. Rancangan 8 Slide Presentasi Siap Tayang
| Slide | Judul Slide | Poin Utama di Layar | Catatan Presenter (Guru) |
| :---: | :--- | :--- | :--- |
| **1** | **Sampul: ${topic}** | Judul utama, ${subj} (${cls}), ilustrasi visual pembuka | Ajak siswa menebak isi pelajaran dari gambar sampul. |
| **2** | **Pertanyaan Pemantik** | 2 pertanyaan kontekstual dari keseharian siswa | Beri waktu 1 menit diskusi berpasangan (*Think-Pair-Share*). |
| **3** | **Tujuan Belajar** | 3 target belajar singkat dengan ikon checklist | Sampaikan manfaat nyata materi bagi kehidupan siswa. |
| **4** | **Konsep Inti** | Definisi ringkas + 3 kata kunci utama | Gunakan analogi sederhana agar cepat dipahami. |
| **5** | **Peta Konsep & Contoh** | Bagan alur + contoh langkah penyelesaian | Libatkan siswa menjawab langkah selanjutnya. |
| **6** | **Tantangan Kelompok** | 1 kasus nyata + timer diskusi 10 menit | Keliling mendampingi kelompok yang perlu bantuan. |
| **7** | **Kuis Cepat Interaktif** | 3 soal pilihan A/B/C/D untuk cek pemahaman | Ajak siswa menjawab serentak dengan acungan jari. |
| **8** | **Kesimpulan & Refleksi** | 3 poin rangkuman + kalimat motivasi penutup | Minta 2 siswa menyimpulkan dengan bahasa sendiri. |`;

    return { title, content, images, engine: images.length > 0 ? 'Studio Slide + Gambar AI' : 'Studio Slide Visual', model: 'slide-visual-v3', isLiveAi: false };
  }

  if (isSoalOnly) {
    const title = `Kisi-Kisi & Soal Evaluasi — ${topic}`;
    const content = `# ${title}

## Tujuan Pembelajaran
- Mengukur pencapaian pemahaman konsep, penerapan, dan penalaran kritis (HOTS) siswa pada materi **${topic}**.
- Memberikan umpan balik terukur untuk tindak lanjut pengayaan maupun remedial.

${img1 ? `## A. Stimulus Visual Soal\n![${img1.caption}](ai-img://${img1.id})\n` : ''}${buildSmartHotsSection(topic, subj, prompt)}`;

    return { title, content, images, engine: 'Studio Asesmen Visual', model: 'soal-visual-v3', isLiveAi: false };
  }

  // Default: Dokumen Word Formal (mendukung 1 pertemuan maupun multi-pertemuan — mis. 5 pertemuan = 5 lembar Word berbeda!)
  const p = payload.profile || {};
  const isRpp = /\brpp\b/i.test(combinedIntent) || /^rpp$/i.test(cat);
  const docLabel = isRpp ? 'RENCANA PELAKSANAAN PEMBELAJARAN (RPP)' : `${cat.toUpperCase()}`;
  const meetingCount = Math.max(1, Number(payload.meetingCount) || detectMeetingCountFromPrompt(prompt));
  const title = meetingCount > 1
    ? `${isRpp ? 'RPP' : cat} (${meetingCount} Pertemuan) — ${topic}`
    : `${isRpp ? 'RPP' : cat} — ${topic}`;
  const modelBelajar = payload.style && payload.style !== 'Otomatis' ? payload.style : 'Problem Based Learning (PBL)';

  if (meetingCount > 1) {
    const meetingPlans = [
      {
        subTitle: `Pengenalan Konsep Dasar & Klasifikasi ${topic}`,
        goal1: `Mengidentifikasi pengertian, jenis-jenis utama, dan pengelompokan dasar terkait **${topic}**.`,
        goal2: `Menjelaskan fungsi pokok masing-masing komponen/unsur pada **${topic}** dengan bahasa sendiri.`,
        apersepsi: `Tanya jawab pemantik mengenai pengalaman siswa melihat atau menemui **${topic}** di lingkungan sekolah maupun rumah.`,
        inti: [
          `**Stimulasi Visual & Pengamatan:** Guru memperkenalkan gambar/contoh nyata jenis-jenis **${topic}** dan meminta siswa mencatat ciri khasnya.`,
          `**Eksplorasi Klasifikasi Kelompok:** Dalam kelompok (3–4 orang), siswa mengelompokkan berbagai jenis **${topic}** berdasarkan bentuk dan fungsinya.`,
          `**Diskusi & Konfirmasi Konsep:** Tiap kelompok menyampaikan hasil klasifikasi; guru menegaskan istilah baku dan fungsi penting masing-masing.`
        ],
        asesmen: `Asesmen diagnostik awal & kuis lisan identifikasi cepat (menyebutkan nama dan fungsi dasar **${topic}**).`
      },
      {
        subTitle: `Prinsip Kerja, Prosedur Penggunaan & Keselamatan ${topic}`,
        goal1: `Menguraikan langkah-langkah prosedur penggunaan **${topic}** secara benar, urut, dan aman.`,
        goal2: `Menerapkan aturan keselamatan kerja serta cara perawatan dasar terkait **${topic}**.`,
        apersepsi: `Review singkat Pertemuan 1 melalui permainan *Tebak Fungsi Cepat* (3 menit) untuk menyegarkan ingatan siswa.`,
        inti: [
          `**Demonstrasi Terbimbing:** Guru mendemonstrasikan cara kerja dan prosedur tepat terkait **${topic}** sekaligus menunjukkan kesalahan umum yang harus dihindari.`,
          `**Simulasi Prosedural:** Siswa secara bergantian mempraktikkan simulasi langkah penggunaan dan aturan keselamatan **${topic}** dengan panduan daftar cek.`,
          `**Analisis Risiko & Solusi:** Kelompok mendiskusikan 2 skenario kesalahan penggunaan dan merumuskan tindakan pencegahannya.`
        ],
        asesmen: `Observasi praktik simulasi prosedur & tes singkat aturan keselamatan kerja **${topic}**.`
      },
      {
        subTitle: `Praktik Terbimbing & Eksplorasi Berbasis Masalah (${topic})`,
        goal1: `Melaksanakan kegiatan praktik/pengamatan terbimbing menggunakan prinsip **${topic}** dengan teliti.`,
        goal2: `Mencatat data hasil pengamatan secara sistematis dan jujur pada tabel kerja.`,
        apersepsi: `Guru menyajikan studi kasus nyata yang membutuhkan keterampilan praktik **${topic}** untuk memecahkannya.`,
        inti: [
          `**Orientasi Tugas Praktik:** Guru membagikan lembar panduan praktik dan memastikan setiap anggota kelompok memahami perannya.`,
          `**Pelaksanaan Praktik / Eksperimen:** Siswa melakukan pengamatan langsung terkait **${topic}**, mengukur/mencatat temuan secara rapi dan teliti.`,
          `**Verifikasi Data:** Guru berkeliling mendampingi kelompok, mengecek ketepatan langkah, dan membimbing analisis awal data.`
        ],
        asesmen: `Penilaian kinerja praktik (ketelitian, kerja sama, kepatuhan prosedur) & kelengkapan tabel data pengamatan.`
      },
      {
        subTitle: `Analisis Data, Studi Kasus Kontekstual & Presentasi (${topic})`,
        goal1: `Menganalisis hasil pengamatan atau studi kasus nyata terkait **${topic}** secara kritis (HOTS).`,
        goal2: `Mempresentasikan kesimpulan kelompok secara runtut, jelas, dan komunikatif di depan kelas.`,
        apersepsi: `Kelompok membuka kembali catatan data Pertemuan 3 dan menandai 1 temuan paling menarik untuk dibahas.`,
        inti: [
          `**Pengolahan & Analisis Data:** Kelompok menafsirkan data hasil pengamatan dan menjawab pertanyaan analisis tingkat lanjut (HOTS) tentang **${topic}**.`,
          `**Presentasi Kelas & Tanya Jawab:** Perwakilan kelompok mempresentasikan hasil kerjanya; kelompok lain memberi tanggapan dan pertanyaan konstruktif.`,
          `**Penguatan & Pengayaan Konsep:** Guru meluruskan miskonsepsi dan mengaitkan temuan siswa dengan penerapannya di dunia nyata.`
        ],
        asesmen: `Rubrik presentasi & komunikasi ilmiah + penilaian hasil analisis studi kasus kelompok.`
      },
      {
        subTitle: `Review Menyeluruh, Evaluasi Sumatif & Refleksi Bab (${topic})`,
        goal1: `Merangkum seluruh konsep, prosedur, dan penerapan penting mengenai **${topic}** secara utuh.`,
        goal2: `Menyelesaikan soal evaluasi sumatif (pemahaman hingga HOTS) dengan mandiri dan jujur.`,
        apersepsi: `Permainan kuis cepat 5 menit (*Cepat Tepat Konsep*) merangkum poin kunci Pertemuan 1 hingga Pertemuan 4.`,
        inti: [
          `**Pemantapan Peta Materi:** Guru dan siswa menyusun rangkuman poin kunci keseluruhan bab **${topic}** di papan tulis.`,
          `**Asesmen Sumatif Tertulis:** Peserta didik mengerjakan soal evaluasi mandiri (pilihan ganda & uraian HOTS) secara tertib dan jujur.`,
          `**Pembahasan & Tindak Lanjut:** Pembahasan soal kunci, pemetaan siswa untuk program pengayaan/remedial, serta refleksi pembelajaran bab.`
        ],
        asesmen: `Tes sumatif akhir bab (KKTP ≥ 75), program remedial bagi yang belum tuntas, & pengayaan proyek mini bagi siswa mahir.`
      }
    ];

    const meetingPages = [];
    for (let idx = 0; idx < meetingCount; idx++) {
      const plan = meetingPlans[idx % meetingPlans.length];
      const no = idx + 1;
      const subHeading = idx < meetingPlans.length
        ? plan.subTitle
        : `Pengembangan Lanjutan & Proyek Kontekstual ${topic} (Bagian ${no})`;

      const imgLine = (idx === 0 && img1)
        ? `\n![${img1.caption}](ai-img://${img1.id})\n`
        : (idx === 2 && img2 ? `\n![${img2.caption}](ai-img://${img2.id})\n` : '');

      meetingPages.push(`# ${docLabel} — PERTEMUAN KE-${no} (${topic})

## Identitas Pertemuan ${no} dari ${meetingCount}
| Komponen | Keterangan |
| :--- | :--- |
| **Satuan Pendidikan** | ${p.schoolName || 'Satuan Pendidikan'} |
| **Mata Pelajaran / Kelas** | ${subj} / ${cls} |
| **Semester / Tahun Ajaran** | ${p.semester || 'Ganjil'} / ${p.academicYear || '2026/2027'} |
| **Materi Pokok / Sub-Topik** | ${topic} — *${subHeading}* |
| **Pertemuan / Alokasi Waktu** | Pertemuan ${no} dari ${meetingCount} (${duration}) |
| **Model / Guru Pengampu** | ${modelBelajar} • ${p.teacherName || 'Guru Mata Pelajaran'} |

## A. Tujuan Pembelajaran (Pertemuan ${no})
1. ${plan.goal1}
2. ${plan.goal2}

## B. Langkah-Langkah Kegiatan Pembelajaran (Pertemuan ${no})
### 1. Kegiatan Pendahuluan (15 Menit)
- Salam, doa bersama, cek kehadiran, dan pengkondisian kelas yang siap belajar.
- **Apersepsi:** ${plan.apersepsi}
- Guru menyampaikan tujuan pembelajaran khusus Pertemuan ${no}: **${subHeading}**.

### 2. Kegiatan Inti (50 Menit)
1. ${plan.inti[0]}
2. ${plan.inti[1]}
3. ${plan.inti[2]}
${imgLine}
### 3. Kegiatan Penutup (15 Menit)
- Guru bersama siswa menyimpulkan materi inti Pertemuan ${no} (*${subHeading}*).
- Refleksi singkat siswa dan penyampaian gambaran singkat untuk ${no < meetingCount ? `Pertemuan ${no + 1}` : 'materi bab berikutnya'}.

## C. Asesmen Pertemuan ${no}
- **Teknik & Instrumen:** ${plan.asesmen}
- **Kriteria Ketuntasan:** Peserta didik menunjukkan penguasaan konsep, ketelitian kerja, dan partisipasi aktif (skor minimal 75).`);
    }

    return {
      title,
      content: meetingPages.join('\n\n[HALAMAN_BARU]\n\n'),
      images,
      engine: `AI Dokumen Word (${meetingCount} Lembar / Pertemuan)`,
      model: 'word-multi-meeting-v3',
      isLiveAi: false
    };
  }

  const content = `# ${docLabel}: ${topic}

## Identitas Pembelajaran
| Komponen | Keterangan |
| :--- | :--- |
| **Satuan Pendidikan** | ${p.schoolName || 'Satuan Pendidikan'} |
| **Mata Pelajaran** | ${subj} |
| **Kelas / Semester** | ${cls} / ${p.semester || 'Ganjil'} (TA ${p.academicYear || '2026/2027'}) |
| **Materi Pokok** | ${topic} |
| **Alokasi Waktu** | ${duration} |
| **Model Pembelajaran** | ${modelBelajar} |
| **Guru Mata Pelajaran** | ${p.teacherName || 'Guru Pengampu'} |

## A. Tujuan Pembelajaran
Setelah mengikuti proses pembelajaran ini, peserta didik diharapkan mampu:
1. Menjelaskan konsep inti **${topic}** secara tepat dan operasional.
2. Menganalisis contoh serta penerapan **${topic}** dalam kehidupan sehari-hari melalui diskusi kelompok.
3. Menyajikan hasil pengamatan atau penyelesaian masalah terkait **${topic}** dengan percaya diri dan bertanggung jawab.

## B. Langkah-Langkah Kegiatan Pembelajaran (${duration})
### 1. Kegiatan Pendahuluan (15 Menit)
- Guru membuka pembelajaran dengan salam, doa bersama, dan memeriksa kehadiran serta kesiapan belajar peserta didik.
- **Apersepsi & Motivasi:** Guru mengaitkan materi sebelumnya dengan topik **${topic}** melalui pertanyaan pemantik yang dekat dengan keseharian siswa.
- **Ice Breaking (5 Menit):** Permainan cepat *Tebak Kata Kunci* terkait **${topic}** untuk membangun fokus dan suasana belajar yang menyenangkan.
- Guru menyampaikan tujuan pembelajaran, cakupan materi, serta teknik penilaian hari ini.

### 2. Kegiatan Inti (50 Menit)
1. **Stimulasi & Orientasi Masalah:** Guru menampilkan contoh kasus nyata terkait **${topic}** dan mengajak siswa mengajukan pertanyaan kritis.
2. **Diskusi & Eksplorasi Kelompok:** Peserta didik dibagi dalam kelompok kecil (3–4 orang) untuk mendiskusikan permasalahan dan mengidentifikasi konsep kunci **${topic}**.
3. **Pendampingan Guru:** Guru memfasilitasi jalannya diskusi, memberi bimbingan bagi kelompok yang membutuhkan bantuan, serta mendorong penalaran kritis.
4. **Presentasi & Penguatan Konsep:** Perwakilan kelompok mempresentasikan hasil diskusi; kelompok lain memberi tanggapan, lalu guru memberikan penguatan dan meluruskan miskonsepsi.
${img1 ? `\n![${img1.caption}](ai-img://${img1.id})` : ''}

### 3. Kegiatan Penutup (15 Menit)
- Guru bersama peserta didik menyimpulkan poin-poin penting materi **${topic}**.
- Peserta didik melakukan refleksi singkat mengenai hal yang telah dipahami dan bagian yang masih perlu diperdalam.
- Guru memberikan umpan balik, informasi rencana pertemuan berikutnya, serta menutup pelajaran dengan doa dan salam.
${img2 ? `\n![${img2.caption}](ai-img://${img2.id})` : ''}

${/soal|hots|pilihan ganda|pg\b/i.test(combinedIntent) ? `${buildSmartHotsSection(topic, subj, prompt)}\n\n` : ''}## C. Asesmen & Rubrik Penilaian
- **Asesmen Formatif:** Observasi keaktifan diskusi kelompok, tanya jawab lisan, dan lembar refleksi singkat.
- **Asesmen Sumatif:** Tes tertulis singkat / unjuk kerja sesuai indikator pencapaian.

${buildSmartRubricSection(topic).replace(/^## Rubrik Penilaian.*$/m, '### Rubrik Penilaian')}`;

  return {
    title,
    content,
    images,
    engine: images.length > 0 ? 'AI Dokumen Word + Gambar' : 'AI Dokumen Word',
    model: 'word-doc-v3',
    isLiveAi: false
  };
}

function buildSmartHotsSection(topic, subj, hintText) {
  const numMatch = String(hintText || '').match(/\b(\d{1,2})\s*soal/i);
  const totalSoal = numMatch ? Math.min(Math.max(Number(numMatch[1]), 3), 10) : 5;
  const wantsPg = /pilihan ganda|\bpg\b|a-d|a, b, c/i.test(String(hintText || ''));

  const kisi = `| No | Indikator Pencapaian | Level | Bentuk | Bobot |
| :---: | :--- | :---: | :---: | :---: |
| 1 | Memahami konsep dasar ${topic} | C2 | ${wantsPg ? 'Pilihan Ganda' : 'Uraian'} | 15 |
| 2 | Menerapkan ${topic} pada konteks nyata | C3 | ${wantsPg ? 'Pilihan Ganda' : 'Uraian'} | 20 |
| 3 | Menganalisis permasalahan terkait ${topic} | C4 (HOTS) | Uraian | 25 |
| 4 | Mengevaluasi ketepatan strategi penyelesaian | C5 (HOTS) | Uraian | 20 |
| 5 | Merancang solusi kreatif berbasis ${topic} | C6 (HOTS) | Studi Kasus | 20 |`;

  const questions = [];
  if (wantsPg) {
    questions.push(`1. **(PG — C2)** Pernyataan paling tepat mengenai konsep inti **${topic}** dalam ${subj} adalah...\n   - A. Sekadar hafalan istilah tanpa penerapan\n   - B. Konsep sistematis yang membantu memahami & memecahkan masalah nyata terkait ${topic}\n   - C. Tidak berkaitan dengan kehidupan sehari-hari\n   - D. Hanya berlaku pada satu contoh tunggal\n   *(Kunci: **B**)*`);
    questions.push(`2. **(PG — C3)** Langkah awal paling tepat saat menyelesaikan studi kasus tentang **${topic}** adalah...\n   - A. Menebak hasil akhir secara acak\n   - B. Mengabaikan data pendukung\n   - C. Mengidentifikasi informasi kunci dan unsur utama ${topic}\n   - D. Menyalin jawaban tanpa analisis\n   *(Kunci: **C**)*`);
    questions.push(`3. **(PG — C4 HOTS)** Jika hasil praktik **${topic}** tidak sesuai dugaan awal, sikap ilmiah yang tepat adalah...\n   - A. Memeriksa ulang setiap tahapan kerja dan mencari letak kekeliruan\n   - B. Mengubah data agar terlihat sesuai\n   - C. Menghentikan percobaan tanpa catatan\n   - D. Mengabaikan ketidaksesuaian\n   *(Kunci: **A**)*`);
  }

  const uraianBank = [
    `Jelaskan pengertian **${topic}** dengan bahasamu sendiri beserta 1 contoh nyata!\n[GARIS: 2]`,
    `*(HOTS — Analisis)* Bandingkan dua cara penyelesaian masalah terkait **${topic}**, mana yang paling efektif?\n[GARIS: 2]`,
    `*(HOTS — Evaluasi)* Jika terjadi kesalahan pada langkah pertama **${topic}**, apa dampaknya dan bagaimana memperbaikinya?\n[GARIS: 2]`,
    `*(HOTS — Kreasi)* Buatlah 1 contoh masalah kontekstual beserta solusi lengkapnya mengenai **${topic}**!\n[GARIS: 2]`,
    `Tuliskan 3 poin kunci penting yang kamu pelajari dari materi **${topic}**!\n[GARIS: 2]`
  ];

  let idx = 0;
  while (questions.length < totalSoal) {
    questions.push(`${questions.length + 1}. ${uraianBank[idx % uraianBank.length]}`);
    idx++;
  }

  return `## Kisi-Kisi & Soal Evaluasi (${totalSoal} Soal)
### Kisi-Kisi Penilaian
${kisi}

### Butir Soal & Kunci Jawaban
${questions.join('\n\n')}`;
}

function buildSmartRubricSection(topic) {
  return `## Rubrik Penilaian Kinerja & Pemahaman
| Kriteria | Sangat Baik (4) | Baik (3) | Cukup (2) | Perlu Bimbingan (1) |
| :--- | :--- | :--- | :--- | :--- |
| **Pemahaman ${topic}** | Sangat akurat, lengkap, & memberi contoh nyata | Benar dan cukup lengkap | Memahami sebagian konsep | Belum memahami konsep dasar |
| **Analisis & Ketelitian** | Runtut, kritis, & hasil tepat 100% | Langkah benar, detail cukup | Perlu arahan agar runtut | Perlu pendampingan penuh |
| **Kolaborasi & Sikap** | Sangat aktif, jujur, & komunikatif | Aktif dan bekerja sama baik | Terlibat terbatas | Belum aktif berkontribusi |`;
}

/* ============================================================================
   KONVERTER MARKDOWN + SINTAKS VISUAL LKPD -> HTML (TERMASUK GAMBAR INLINE)
   ============================================================================ */
function formatInlineMarkdown(text) {
  let s = escapeHtml(text);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return s;
}

const WS_CHECKLIST_COLORS = ['pastel-rose', 'pastel-amber', 'pastel-lime', 'pastel-sky', 'pastel-violet', 'pastel-teal', 'pastel-peach'];

function renderAiMarkdownToHtml(markdown, opts = {}) {
  const images = opts.images || window.aiMaterialsState?.generatedImages || [];
  const imgById = opts.imgById || new Map(images.map((im, idx) => [im.id || `img_${idx}`, { ...im, _idx: idx }]));
  const usedImgIds = opts.usedImgIds || new Set();
  const interactive = opts.interactive !== false;

  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) { i++; continue; }

    // 1. Inline Image Markdown: ![Caption](url or ai-img://id)
    const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const cap = imgMatch[1].trim();
      const src = imgMatch[2].trim();
      let imgObj = null;
      let idx = -1;
      if (src.startsWith('ai-img://')) {
        const id = src.slice('ai-img://'.length);
        const found = imgById.get(id);
        if (found) {
          imgObj = found;
          idx = found._idx;
          usedImgIds.add(id);
        }
      } else {
        imgObj = { id: `ext_${i}`, caption: cap || 'Ilustrasi Materi', url: src, engine: 'Gambar Tertanam' };
      }
      if (imgObj) {
        out.push(renderInlineAiFigureHtml(imgObj, idx >= 0 ? idx : 0, interactive && idx >= 0, false));
      }
      i++;
      continue;
    }

    // 2. [TUGAS: Label] -> Badge amber cantik
    const tugasMatch = line.match(/^\[TUGAS:\s*([^\]]+)\]$/i);
    if (tugasMatch) {
      out.push(`<div class="ws-task-badge">${escapeHtml(tugasMatch[1].trim())}</div>`);
      i++;
      continue;
    }

    // 3. [GARIS: N] -> Garis tulis jawaban siswa
    const garisMatch = line.match(/^\[GARIS:\s*(\d+)\]$/i);
    if (garisMatch) {
      const count = Math.min(Math.max(Number(garisMatch[1]) || 3, 1), 8);
      out.push(`<div class="ws-writing-lines">${'<div class="ws-line"></div>'.repeat(count)}</div>`);
      i++;
      continue;
    }

    // 4. [BAGAN: Pusat | 1 | 2 | 3 | 4 | 5 | 6] -> Peta konsep visual
    const baganMatch = line.match(/^\[BAGAN:\s*([^\]]+)\]$/i);
    if (baganMatch) {
      out.push(renderBaganVisualHtml(baganMatch[1]));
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
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(parseRow(lines[i]));
        i++;
      }
      out.push(`
        <div class="table-wrap" style="margin:8px 0 12px;">
          <table class="report-table ws-table">
            <thead><tr>${headers.map(h => `<th>${formatInlineMarkdown(h)}</th>`).join('')}</tr></thead>
            <tbody>${bodyRows.map(r => `<tr>${headers.map((_, idx) => `<td>${formatInlineMarkdown(r[idx] || '')}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
      `);
      continue;
    }

    // Visual Checklist (- [ ] ...) -> Baris ceklis pastel seperti LKPD!
    if (/^[-*]\s+\[\s?[xX✓]?\s?\]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+\[\s?[xX✓]?\s?\]\s+/.test(lines[i].trim())) {
        const rawItem = lines[i].trim();
        const checked = /^[-*]\s+\[[xX✓]\]/.test(rawItem);
        const text = rawItem.replace(/^[-*]\s+\[\s?[xX✓]?\s?\]\s+/, '');
        items.push({ checked, text });
        i++;
      }
      out.push(`
        <div class="ws-checklist">
          ${items.map((it, idx) => `
            <div class="ws-check-row">
              <span class="ws-check-box ${it.checked ? 'checked' : ''}">${it.checked ? '✓' : ''}</span>
              <span class="ws-check-bar ${WS_CHECKLIST_COLORS[idx % WS_CHECKLIST_COLORS.length]}">${formatInlineMarkdown(it.text)}</span>
            </div>
          `).join('')}
        </div>
      `);
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim()) && !/^[-*]\s+\[\s?[xX✓]?\s?\]\s+/.test(lines[i].trim())) {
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
      !/^!\[([^\]]*)\]\(([^)]+)\)$/.test(lines[i].trim()) &&
      !/^\[(TUGAS|GARIS|BAGAN):/i.test(lines[i].trim()) &&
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
   SIMPAN KE ARSIP, SALIN, CETAK A4 & UNDUH WORD (.DOC) DENGAN GAMBAR TERTANAM
   ============================================================================ */
function saveAiResultToArchive() {
  const st = window.aiMaterialsState;
  if (!st.generatedContent && st.generatedImages.length === 0) {
    showToast('Belum ada hasil untuk disimpan.', 'warning');
    return;
  }

  if (!Array.isArray(appState.teachingMaterials)) appState.teachingMaterials = [];
  const meta = st.generatedMeta || {};
  const category = meta.category || st.category || 'LKPD / Bahan Ajar';
  const cats = getMaterialCategories();
  if (!cats.includes(category)) cats.push(category);

  const storedImages = (st.generatedImages || []).map(img => ({
    id: img.id,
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
    aiTheme: st.sheetTheme || 'science-blue',
    aiLayoutFormat: meta.layoutFormat || resolveAiLayoutFormat(st.chatMessages?.[0]?.text || '', category, st.generatedTitle),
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
    showToast('Gagal menyalin otomatis. Gunakan mode Edit Teks.', 'warning');
  }
}

function buildPrintableAiDocumentHtml(title, markdownContent, images = [], meta = {}) {
  const layout = resolveAiLayoutFormat(meta.prompt || '', meta.category || '', title, meta.layoutFormat || '');
  const innerHtml = renderAiDocumentByLayout({
    title,
    markdown: markdownContent,
    images,
    category: meta.category || window.aiMaterialsState?.category || 'Modul Ajar',
    subject: meta.subject || window.aiMaterialsState?.subject || appState?.profile?.mainSubject || '',
    className: meta.className || window.aiMaterialsState?.className || '',
    duration: meta.duration || window.aiMaterialsState?.duration || '',
    theme: meta.theme || window.aiMaterialsState?.sheetTheme || 'science-blue',
    layoutFormat: layout,
    interactive: false
  });
  return `<div class="report-paper ws-print-wrapper">${innerHtml}</div>`;
}

function printAiMaterial() {
  const st = window.aiMaterialsState;
  if (!st.generatedContent && st.generatedImages.length === 0) return;
  const meta = st.generatedMeta || {};
  printDocumentHtml(buildPrintableAiDocumentHtml(st.generatedTitle, st.generatedContent, st.generatedImages, {
    category: meta.category || st.category,
    subject: meta.subject || st.subject,
    className: meta.className || st.className,
    duration: st.duration,
    theme: st.sheetTheme,
    layoutFormat: meta.layoutFormat || resolveAiLayoutFormat(st.chatMessages?.[0]?.text || '', meta.category || st.category, st.generatedTitle)
  }));
}

async function resolveImageToDataUriForWord(img) {
  if (!img || !img.url) return img;
  if (img.url.startsWith('data:')) return img;
  try {
    const res = await fetch(img.url);
    if (!res.ok) return img;
    const blob = await res.blob();
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    if (typeof dataUrl === 'string' && dataUrl.startsWith('data:')) {
      return { ...img, url: dataUrl };
    }
  } catch (e) {}
  return img;
}

async function downloadAiMaterialWord() {
  const st = window.aiMaterialsState;
  if (!st.generatedContent && st.generatedImages.length === 0) return;
  const meta = st.generatedMeta || {};
  const safeName = (st.generatedTitle || 'Perangkat_Ajar_AI')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 60) || 'Perangkat_Ajar_AI';

  showToast('Menyiapkan file Word (.doc) lengkap dengan gambar tertanam...', 'info');
  const embeddedImages = await Promise.all((st.generatedImages || []).map(resolveImageToDataUriForWord));

  const layout = meta.layoutFormat || resolveAiLayoutFormat(st.chatMessages?.[0]?.text || '', meta.category || st.category, st.generatedTitle);
  const bodySheetHtml = renderAiDocumentByLayout({
    title: st.generatedTitle,
    markdown: st.generatedContent,
    images: embeddedImages,
    category: meta.category || st.category,
    subject: meta.subject || st.subject,
    className: meta.className || st.className,
    duration: st.duration,
    theme: st.sheetTheme || 'science-blue',
    layoutFormat: layout,
    interactive: false,
    forWordExport: true
  });

  const docHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(st.generatedTitle || 'Perangkat Ajar')}</title>
<style>
  body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #0f172a; margin: 18mm; }
  .kop-header { text-align: center; border-bottom: 3px double #0f172a; padding-bottom: 8px; margin-bottom: 14px; }
  .kop-school { font-size: 14.5pt; font-weight: bold; text-transform: uppercase; }
  .kop-sub { font-size: 9.5pt; color: #334155; margin-top: 2px; }
  h2.ai-doc-h1 { text-align: center; font-size: 13.5pt; font-weight: bold; color: #0f172a; margin: 8px 0 12px; text-transform: uppercase; }
  h3.ai-doc-h2 { font-size: 11.5pt; font-weight: bold; color: #0f172a; margin: 14px 0 6px; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; }
  h4.ai-doc-h3 { font-size: 11pt; font-weight: bold; color: #1e293b; margin: 10px 0 4px; }
  p { margin: 0 0 8px; }
  ul, ol { margin: 4px 0 10px 22px; }
  li { margin-bottom: 4px; }
  .signature-grid { display: table; width: 100%; margin-top: 28px; }
  .signature-grid > div { display: table-cell; width: 33%; text-align: center; vertical-align: top; font-size: 10.5pt; }
  .sig-space { height: 54px; }
  .sig-name { font-weight: bold; text-decoration: underline; }
  .ws-header { text-align: center; background: #eff6ff; border: 1.5px solid #93c5fd; border-radius: 12px; padding: 14px; margin-bottom: 12px; }
  .ws-header-side { display: none; }
  .ws-header-main { font-size: 22pt; font-weight: 800; color: #1e3a8a; }
  .ws-header-sub { font-size: 9pt; font-weight: 700; color: #334155; letter-spacing: 0.5px; }
  .ws-header-meta { font-size: 13pt; font-weight: 800; color: #0f766e; margin-top: 3px; }
  .ws-ribbon { display: inline-block; background: #1e3a8a; color: #ffffff; font-weight: 700; padding: 5px 16px; border-radius: 6px; margin-top: 6px; font-size: 10pt; }
  .ws-identity-card, .ws-tujuan-card, .ws-section-card { border: 1.5px solid #94a3b8; border-radius: 10px; padding: 10px 12px; margin-bottom: 10px; background: #ffffff; }
  .ws-tujuan-pill, .ws-section-pill { display: inline-block; background: #1e3a8a; color: #ffffff; font-weight: 700; padding: 3px 12px; border-radius: 999px; font-size: 9.5pt; margin-bottom: 6px; }
  .ws-task-badge { display: inline-block; background: #fef3c7; color: #92400e; font-weight: 700; padding: 2px 10px; border-radius: 6px; margin: 4px 0; }
  .ws-line { border-bottom: 1px dotted #64748b; height: 18px; }
  .ws-check-row { margin-bottom: 5px; }
  .ws-check-box { display: inline-block; width: 13px; height: 13px; border: 1.5px solid #334155; margin-right: 6px; text-align: center; }
  .ws-check-bar { background: #f1f5f9; padding: 2px 8px; border-radius: 4px; }
  .ws-inline-figure { text-align: center; margin: 10px 0; }
  .ws-inline-figure img { max-width: 100%; height: auto; border: 1px solid #cbd5e1; border-radius: 8px; }
  .ws-inline-caption { font-size: 9pt; color: #475569; font-style: italic; margin-top: 4px; }
  .ws-bagan-center { text-align: center; font-weight: 800; background: #dcfce7; border: 1.5px solid #15803d; padding: 6px; border-radius: 999px; margin: 6px 0; }
  .ws-bagan-node { border: 1px solid #94a3b8; border-radius: 999px; padding: 4px 10px; margin: 4px 0; }
  table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; font-size: 10pt; }
  th, td { border: 1px solid #64748b; padding: 5px 7px; text-align: left; vertical-align: top; }
  th { background: ${layout === 'lkpd' ? '#dbeafe' : '#f1f5f9'}; color: #0f172a; font-weight: 700; }
  .ws-footer-ribbon { text-align: center; background: #fde68a; color: #78350f; font-weight: 700; padding: 6px 14px; border-radius: 999px; margin-top: 12px; }
</style>
</head>
<body>
  ${bodySheetHtml}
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
  showToast(`File "${safeName}.doc" (dengan gambar tertanam di dalamnya) berhasil diunduh!`, 'success');
}
