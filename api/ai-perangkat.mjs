/* ============================================================================
   api/ai-perangkat.mjs — Vercel Serverless Function untuk Asisten AI Perangkat Ajar
   Mendukung GEMINI_API_KEY, GROQ_API_KEY, OPENAI_API_KEY, atau OPENROUTER_API_KEY
   dari Environment Variables Vercel (tanpa dependency eksternal).
   ============================================================================ */

const SYSTEM_INSTRUCTION = `Anda adalah Asisten Ahli Kurikulum Pendidikan Indonesia (Kurikulum Merdeka, Pembelajaran Mendalam / Deep Learning, dan Kurikulum 2013) yang sangat teliti, kreatif, dan berpengalaman menyusun perangkat ajar siap pakai untuk guru SD, SMP, SMA, dan SMK.

ATURAN WAJIB PENYUSUNAN:
1. Tulis seluruh output dalam Bahasa Indonesia yang rapi, profesional, operasional, dan langsung siap diterapkan di kelas.
2. Ikuti secara akurat SEMUA permintaan khusus pada prompt guru (materi, jenjang/kelas, alokasi waktu, jumlah pertemuan, model pembelajaran, jumlah soal, kunci jawaban, LKPD, rubrik, ice breaking, diferensiasi, dll.).
3. Gunakan format Markdown yang rapi dan terstruktur:
   - Judul utama diawali dengan "# " (H1) yang jelas dan spesifik.
   - Bagian-bagian utama menggunakan "## " (H2) dan sub-bagian "### " (H3).
   - Gunakan tabel Markdown (| Kolom | ... |) untuk Identitas Dokumen, Kisi-Kisi, Rubrik Penilaian, Matriks Prota/Promes, atau Rincian Kegiatan agar rapi saat dicetak A4 atau diunduh ke Word.
   - Gunakan poin bernomor/bullet yang konkret dan aplikatif (bukan sekadar teori umum).
4. Untuk Modul Ajar / RPP, pastikan memuat komponen inti yang kuat: Identitas, Capaian & Tujuan Pembelajaran, Pemahaman Bermakna & Pertanyaan Pemantik, Dimensi Profil Lulusan / Profil Pelajar Pancasila, Sarana/Media, Langkah Pembelajaran rinci (Pendahuluan + apersepsi/ice breaking, Kegiatan Inti sesuai sintaks model pembelajaran, Penutup + refleksi), Asesmen (Formatif/Sumatif + Rubrik/Kriteria), Pengayaan & Remedial, serta LKPD atau Soal Latihan sesuai kebutuhan.
5. Jangan menulis basa-basi pembuka atau penutup di luar dokumen (seperti "Tentu, berikut ini..."). Langsung mulai dari "# Judul Perangkat Ajar".`;

function detectConfiguredProvider() {
  if (process.env.GEMINI_API_KEY) {
    return {
      provider: 'gemini',
      label: 'Google Gemini',
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      apiKey: process.env.GEMINI_API_KEY
    };
  }
  if (process.env.GROQ_API_KEY) {
    return {
      provider: 'groq',
      label: 'Groq AI',
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      apiKey: process.env.GROQ_API_KEY
    };
  }
  if (process.env.OPENAI_API_KEY) {
    return {
      provider: 'openai',
      label: 'OpenAI',
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      apiKey: process.env.OPENAI_API_KEY
    };
  }
  if (process.env.OPENROUTER_API_KEY) {
    return {
      provider: 'openrouter',
      label: 'OpenRouter',
      model: process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-001',
      apiKey: process.env.OPENROUTER_API_KEY
    };
  }
  return null;
}

function buildUserMessage(body) {
  const {
    prompt = '',
    category = 'Modul Ajar',
    subject = '',
    className = '',
    duration = '',
    style = '',
    previousContent = '',
    followUpInstruction = '',
    profile = {}
  } = body || {};

  const contextLines = [
    `Jenis Perangkat Ajar: ${category || 'Modul Ajar'}`,
    subject ? `Mata Pelajaran: ${subject}` : '',
    className ? `Jenjang / Kelas / Fase: ${className}` : '',
    duration ? `Alokasi Waktu: ${duration}` : '',
    style && style !== 'Otomatis' ? `Pendekatan / Model Pembelajaran: ${style}` : '',
    profile.teacherName ? `Nama Guru: ${profile.teacherName}` : '',
    profile.schoolName ? `Nama Sekolah: ${profile.schoolName}` : '',
    profile.academicYear ? `Tahun Ajaran: ${profile.academicYear}` : '',
    profile.semester ? `Semester: ${profile.semester}` : ''
  ].filter(Boolean);

  if (previousContent && followUpInstruction) {
    return `KONTEKS IDENTITAS:\n${contextLines.join('\n')}\n\nDOKUMEN PERANGKAT AJAR SEBELUMNYA:\n${previousContent}\n\nINSTRUKSI REVISI / PENYEMPURNAAN DARI GURU:\n${followUpInstruction}\n\nPerbarui dan sempurnakan dokumen di atas secara utuh sesuai instruksi revisi guru. Langsung tulis hasil lengkapnya mulai dari judul "# ...".`;
  }

  return `KONTEKS IDENTITAS:\n${contextLines.join('\n')}\n\nPERMINTAAN / PROMPT GURU:\n${prompt}\n\nSusun perangkat ajar yang sangat akurat, lengkap, menarik, operasional, dan siap cetak A4/Word sesuai prompt di atas.`;
}

async function callGemini(apiKey, model, userMessage) {
  const modelsToTry = [model, 'gemini-2.0-flash'];
  let lastError = 'Gagal menghubungi Google Gemini.';

  for (const m of [...new Set(modelsToTry)]) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: 'user', parts: [{ text: userMessage }] }],
        generationConfig: {
          temperature: 0.65,
          maxOutputTokens: 8192
        }
      })
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
      if (text) return { content: text, model: m };
    }
    lastError = data?.error?.message || `HTTP ${res.status}`;
  }
  throw new Error(lastError);
}

async function callOpenAICompatible(endpoint, apiKey, model, userMessage, extraHeaders = {}) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders
    },
    body: JSON.stringify({
      model,
      temperature: 0.65,
      messages: [
        { role: 'system', content: SYSTEM_INSTRUCTION },
        { role: 'user', content: userMessage }
      ]
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `HTTP ${res.status}`);
  }
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error('Respons AI kosong.');
  return { content, model };
}

function extractTitleFromMarkdown(md, fallbackTitle) {
  const match = String(md || '').match(/^#\s+(.+)$/m);
  if (match && match[1]) {
    return match[1].replace(/\*\*/g, '').trim();
  }
  return fallbackTitle;
}

export async function GET() {
  const cfg = detectConfiguredProvider();
  return Response.json({
    configured: Boolean(cfg),
    provider: cfg ? cfg.provider : null,
    label: cfg ? cfg.label : null,
    model: cfg ? cfg.model : null
  });
}

export async function POST(request) {
  try {
    const cfg = detectConfiguredProvider();
    if (!cfg) {
      return Response.json(
        {
          ok: false,
          code: 'NOT_CONFIGURED',
          error: 'API Key AI server belum diatur di Environment Variables Vercel.'
        },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || (!String(body.prompt || '').trim() && !String(body.followUpInstruction || '').trim())) {
      return Response.json(
        { ok: false, error: 'Prompt tidak boleh kosong.' },
        { status: 400 }
      );
    }

    const userMessage = buildUserMessage(body);
    let result;

    if (cfg.provider === 'gemini') {
      result = await callGemini(cfg.apiKey, cfg.model, userMessage);
    } else if (cfg.provider === 'groq') {
      result = await callOpenAICompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        cfg.apiKey,
        cfg.model,
        userMessage
      );
    } else if (cfg.provider === 'openai') {
      result = await callOpenAICompatible(
        'https://api.openai.com/v1/chat/completions',
        cfg.apiKey,
        cfg.model,
        userMessage
      );
    } else {
      result = await callOpenAICompatible(
        'https://openrouter.ai/api/v1/chat/completions',
        cfg.apiKey,
        cfg.model,
        userMessage,
        { 'X-Title': 'Aplikasi Administrasi Guru' }
      );
    }

    const fallbackTitle = `${body.category || 'Perangkat Ajar'} — ${body.subject || 'Materi'}`;
    return Response.json({
      ok: true,
      title: extractTitleFromMarkdown(result.content, fallbackTitle),
      content: result.content,
      provider: cfg.label,
      model: result.model
    });
  } catch (err) {
    console.error('[api/ai-perangkat] Error:', err);
    return Response.json(
      { ok: false, error: err?.message || 'Terjadi kesalahan saat memproses AI.' },
      { status: 500 }
    );
  }
}
