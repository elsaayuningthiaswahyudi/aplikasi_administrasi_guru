/* ============================================================================
   api/ai-perangkat.mjs — Vercel Serverless Function (Node.js Fluid Compute)
   Asisten AI Multimodal Perangkat Ajar Guru:
   - Teks & Dokumen Pedagogis Terbaik (Gemini 2.5 Flash/Pro, OpenAI GPT-4o, Groq Llama 3.3 70B, OpenRouter)
   - Generasi Gambar / Ilustrasi Edukasi Inline di Dalam Dokumen (Gemini Image, OpenAI Image, Flux AI)
   ============================================================================ */

const SYSTEM_INSTRUCTION = `Anda adalah Asisten AI Pendidikan Terbaik Indonesia — ahli Kurikulum Merdeka, Pembelajaran Mendalam (Deep Learning), penyusunan RPP, Modul Ajar, ATP, Prota/Promes, Soal HOTS, Slide Presentasi, dan desain LKPD visual untuk PAUD, SD, SMP, SMA, hingga SMK.

ATURAN UTAMA (WAJIB SESUAI PERINTAH GURU):
1. Langsung mulai dari "# Judul Dokumen" (H1) tanpa kalimat basa-basi pembuka/penutup.
2. PATUHI JUMLAH PERTEMUAN / LEMBAR / SOAL SECARA PERSIS:
   - Jika guru meminta beberapa pertemuan (misalnya "5 pertemuan", "3 pertemuan", "masing-masing 1 lembar"), Anda WAJIB menyusun SEMUA pertemuan secara lengkap dan BERBEDA-BEDA materinya secara progresif (Pertemuan 1, Pertemuan 2, Pertemuan 3, dst. sampai habis — JANGAN diringkas atau disingkat jadi 1 pertemuan saja!).
   - Setiap pertemuan wajib memiliki sub-topik spesifik yang berbeda, tujuan pembelajaran khusus, langkah Pendahuluan–Inti–Penutup yang konkret & berbeda, serta asesmen khusus untuk pertemuan tersebut.
   - Sisipkan penanda "[HALAMAN_BARU]" di baris tersendiri setiap kali berpindah ke lembar/pertemuan berikutnya agar otomatis terpisah menjadi halaman baru saat diunduh ke Word (.doc) atau dicetak A4!
3. SESUAIKAN FORMAT DENGAN JENIS PERMINTAAN:
   - JIKA FORMAT = DOKUMEN WORD FORMAL (RPP, Modul Ajar, ATP, Prota/Promes, Soal, atau perintah umum tanpa meminta LKPD):
     * Susun seperti dokumen Microsoft Word pendidikan resmi yang rapi, profesional, dan siap cetak.
     * Gunakan heading Markdown standar ("## ", "### "), tabel Markdown rapi (| Kolom | ... |), daftar bernomor ("1. ") dan bullet ("- ").
     * JANGAN gunakan tag LKPD seperti [BAGAN:], [TUGAS:], [GARIS:], atau checkbox "- [ ]".
   - JIKA FORMAT = LKPD VISUAL (khusus jika guru meminta LKPD / Lembar Kerja Peserta Didik / Worksheet):
     * Buat bagian "## Tujuan Pembelajaran" lalu bagian "## A. ...", "## B. ...", "## C. ...", dst.
     * Boleh gunakan sintaks interaktif LKPD: "[TUGAS: Tugas 1]", "[GARIS: 3]", "- [ ] ..." (ceklis/urutkan langkah), dan "[BAGAN: Topik | 1 | 2 | 3 | 4 | 5 | 6]".
4. GAMBAR DI DALAM FILE (INLINE):
   - Apabila guru meminta gambar, ilustrasi, poster, atau diagram, sisipkan 1–3 penanda gambar TEPAT DI DALAM BAGIAN DOKUMEN yang relevan dengan format:
     [GAMBAR: deskripsi visual detail dalam Bahasa Inggris (clean colorful educational textbook illustration, bright friendly style, crisp details, no garbled text) | Keterangan gambar singkat dalam Bahasa Indonesia]
   - Jangan menyisipkan penanda gambar jika guru tidak meminta gambar.`;

function detectConfiguredProvider() {
  if (process.env.GEMINI_API_KEY) {
    return {
      provider: 'gemini',
      label: 'Google Gemini',
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      apiKey: process.env.GEMINI_API_KEY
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
  if (process.env.GROQ_API_KEY) {
    return {
      provider: 'groq',
      label: 'Groq AI',
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      apiKey: process.env.GROQ_API_KEY
    };
  }
  if (process.env.OPENROUTER_API_KEY) {
    return {
      provider: 'openrouter',
      label: 'OpenRouter',
      model: process.env.OPENROUTER_MODEL || 'google/gemini-2.5-flash',
      apiKey: process.env.OPENROUTER_API_KEY
    };
  }
  return null;
}

function buildUserMessage(body) {
  const {
    prompt = '',
    mode = 'auto',
    layoutFormat = 'word',
    meetingCount = 1,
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
    `Format Tata Letak Diminta: ${layoutFormat === 'lkpd' ? 'LKPD VISUAL (Lembar Kerja Siswa Interaktif)' : 'DOKUMEN WORD FORMAL (Rapi & Profesional, tanpa kotak/bagan LKPD)'}`,
    meetingCount > 1 ? `JUMLAH PERTEMUAN WAJIB: ${meetingCount} PERTEMUAN BERBEDA (Buat lengkap Pertemuan 1 s/d Pertemuan ${meetingCount}, masing-masing dipisahkan dengan baris [HALAMAN_BARU] agar tepat 1 lembar Word per pertemuan!)` : '',
    `Mode Output: ${mode}`,
    `Jenis Perangkat Ajar: ${category || 'Sesuai Prompt'}`,
    subject ? `Mata Pelajaran: ${subject}` : '',
    className ? `Jenjang / Kelas / Fase: ${className}` : '',
    duration ? `Alokasi Waktu: ${duration}` : '',
    style && style !== 'Otomatis' ? `Pendekatan / Model: ${style}` : '',
    profile.teacherName ? `Nama Guru: ${profile.teacherName}` : '',
    profile.schoolName ? `Nama Sekolah: ${profile.schoolName}` : '',
    profile.academicYear ? `Tahun Ajaran: ${profile.academicYear}` : '',
    profile.semester ? `Semester: ${profile.semester}` : ''
  ].filter(Boolean);

  const imageDirective =
    mode === 'doc_image'
      ? '\nWAJIB: Sisipkan 2 penanda [GAMBAR: detailed English educational illustration prompt | Keterangan Bahasa Indonesia] langsung di dalam bagian dokumen yang paling relevan agar gambar tertanam rapi di dalam lembar kerja.'
      : mode === 'image'
        ? '\nFOKUS GAMBAR: Guru meminta pembuatan gambar/ilustrasi/poster edukasi. Sisipkan 1–2 penanda [GAMBAR: detailed English visual prompt | Keterangan Bahasa Indonesia] yang sangat indah dan akurat, dilengkapi panduan singkat pemanfaatan di kelas.'
        : '\nJika prompt guru meminta gambar/ilustrasi/poster/diagram/visual, sisipkan 1–3 penanda [GAMBAR: detailed English visual prompt | Keterangan Bahasa Indonesia] tepat di dalam bagian yang membutuhkannya.';

  if (previousContent && followUpInstruction) {
    return `KONTEKS IDENTITAS:\n${contextLines.join('\n')}\n\nDOKUMEN SEBELUMNYA:\n${previousContent}\n\nINSTRUKSI REVISI GURU:\n${followUpInstruction}${imageDirective}\n\nPerbarui dokumen secara utuh sesuai instruksi revisi guru. Pertahankan penanda gambar yang sudah ada kecuali diminta mengganti. Langsung mulai dari "# ...".`;
  }

  return `KONTEKS IDENTITAS:\n${contextLines.join('\n')}\n\nPROMPT GURU:\n${prompt}${imageDirective}\n\nSusun hasil terbaik, sangat rapi, visual, menarik, akurat, dan siap cetak A4/Word sesuai permintaan guru di atas.`;
}

async function callGeminiText(apiKey, model, userMessage) {
  const modelsToTry = [model, 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
  let lastError = 'Gagal menghubungi Google Gemini.';

  for (const m of [...new Set(modelsToTry)]) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: 'user', parts: [{ text: userMessage }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 16384 }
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

function listConfiguredProviders() {
  const list = [];
  if (process.env.GEMINI_API_KEY) {
    list.push({
      provider: 'gemini',
      label: 'Google Gemini',
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      apiKey: process.env.GEMINI_API_KEY
    });
  }
  if (process.env.GROQ_API_KEY) {
    list.push({
      provider: 'groq',
      label: 'Groq AI',
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      apiKey: process.env.GROQ_API_KEY
    });
  }
  if (process.env.OPENAI_API_KEY) {
    list.push({
      provider: 'openai',
      label: 'OpenAI',
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      apiKey: process.env.OPENAI_API_KEY
    });
  }
  if (process.env.OPENROUTER_API_KEY) {
    list.push({
      provider: 'openrouter',
      label: 'OpenRouter',
      model: process.env.OPENROUTER_MODEL || 'google/gemini-2.5-flash',
      apiKey: process.env.OPENROUTER_API_KEY
    });
  }
  return list;
}

async function callOpenAICompatibleText(endpoint, apiKey, model, userMessage, extraHeaders = {}) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      messages: [
        { role: 'system', content: SYSTEM_INSTRUCTION },
        { role: 'user', content: userMessage }
      ]
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error('Respons AI kosong.');
  return { content, model };
}

async function generateServerAiImage(imagePrompt, aspectRatio = '16:9') {
  const cleanPrompt = `${String(imagePrompt || '').trim()}. Clean charming educational textbook illustration for Indonesian school worksheet, bright vivid friendly colors, crisp vector-inspired outlines, clean light background, no garbled text.`;

  if (process.env.GEMINI_API_KEY) {
    const imgModels = [
      process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image',
      'gemini-2.0-flash-exp-image-generation'
    ];
    for (const m of [...new Set(imgModels)]) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: cleanPrompt }] }],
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
              url: `data:${mime};base64,${imgPart.inlineData.data}`,
              engine: `Gemini Image (${m})`
            };
          }
        }
      } catch (err) {
        console.error(`[api/ai-perangkat] Gemini image model ${m} failed:`, err);
      }
    }
  }

  if (process.env.OPENAI_API_KEY) {
    try {
      const size = aspectRatio === '1:1' ? '1024x1024' : '1536x1024';
      const res = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1',
          prompt: cleanPrompt,
          size
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const b64 = data?.data?.[0]?.b64_json;
        const imgUrl = data?.data?.[0]?.url;
        if (b64) return { url: `data:image/png;base64,${b64}`, engine: 'OpenAI Image AI' };
        if (imgUrl) return { url: imgUrl, engine: 'OpenAI Image AI' };
      }
    } catch (err) {
      console.error('[api/ai-perangkat] OpenAI image generation failed:', err);
    }
  }

  const seed = Math.floor(Math.random() * 900000) + 100000;
  const w = aspectRatio === '1:1' ? 1024 : 1152;
  const h = aspectRatio === '1:1' ? 1024 : 720;
  return {
    url: `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}?width=${w}&height=${h}&seed=${seed}&nologo=true&model=flux`,
    engine: 'Flux AI Visual'
  };
}

function extractTitleFromMarkdown(md, fallbackTitle) {
  const match = String(md || '').match(/^#\s+(.+)$/m);
  if (match && match[1]) return match[1].replace(/\*\*/g, '').trim();
  return fallbackTitle;
}

export async function GET() {
  const cfg = detectConfiguredProvider();
  return Response.json({
    configured: Boolean(cfg),
    provider: cfg ? cfg.provider : null,
    label: cfg ? cfg.label : null,
    model: cfg ? cfg.model : null,
    imageReady: true
  });
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return Response.json({ ok: false, error: 'Payload tidak valid.' }, { status: 400 });
    }

    if (body.action === 'image') {
      const imgPrompt = String(body.imagePrompt || body.prompt || '').trim();
      if (!imgPrompt) {
        return Response.json({ ok: false, error: 'Deskripsi gambar tidak boleh kosong.' }, { status: 400 });
      }
      const img = await generateServerAiImage(imgPrompt, body.aspectRatio || '16:9');
      return Response.json({ ok: true, ...img });
    }

    const providers = listConfiguredProviders();
    if (providers.length === 0) {
      return Response.json(
        { ok: false, code: 'NOT_CONFIGURED', error: 'API Key AI server belum diatur di Environment Variables Vercel.' },
        { status: 503 }
      );
    }

    if (!String(body.prompt || '').trim() && !String(body.followUpInstruction || '').trim()) {
      return Response.json({ ok: false, error: 'Prompt tidak boleh kosong.' }, { status: 400 });
    }

    const userMessage = buildUserMessage(body);
    let result = null;
    let usedCfg = providers[0];
    let lastErr = null;

    for (const cfg of providers) {
      try {
        if (cfg.provider === 'gemini') {
          result = await callGeminiText(cfg.apiKey, cfg.model, userMessage);
        } else if (cfg.provider === 'openai') {
          result = await callOpenAICompatibleText('https://api.openai.com/v1/chat/completions', cfg.apiKey, cfg.model, userMessage);
        } else if (cfg.provider === 'groq') {
          result = await callOpenAICompatibleText('https://api.groq.com/openai/v1/chat/completions', cfg.apiKey, cfg.model, userMessage);
        } else {
          result = await callOpenAICompatibleText('https://openrouter.ai/api/v1/chat/completions', cfg.apiKey, cfg.model, userMessage, { 'X-Title': 'Aplikasi Administrasi Guru' });
        }
        usedCfg = cfg;
        break;
      } catch (err) {
        console.error(`[api/ai-perangkat] Provider ${cfg.provider} gagal:`, err);
        lastErr = err;
      }
    }

    if (!result) {
      throw lastErr || new Error('Semua penyedia AI sedang sibuk. Silakan gunakan tombol Gemini Web (gemini.google.com/app).');
    }

    // Ganti setiap penanda [GAMBAR: prompt | caption] SECARA INLINE dengan ![Caption](ai-img://id)
    const images = [];
    const markerRegex = /\[GAMBAR:\s*([^|\]]+?)(?:\s*\|\s*([^\]]+))?\]/gi;
    const markers = [];
    let match;
    while ((match = markerRegex.exec(result.content)) !== null && markers.length < 3) {
      markers.push({
        full: match[0],
        visualPrompt: match[1].trim(),
        caption: (match[2] || 'Ilustrasi Pembelajaran').trim()
      });
    }

    let finalContent = result.content;
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i];
      const imgId = `img_${Date.now()}_${i}`;
      const generated = await generateServerAiImage(m.visualPrompt, body.aspectRatio || '16:9');
      images.push({
        id: imgId,
        caption: m.caption,
        prompt: m.visualPrompt,
        url: generated.url,
        engine: generated.engine
      });
      finalContent = finalContent.replace(m.full, `\n![${m.caption}](ai-img://${imgId})\n`);
    }

    const fallbackTitle = `${body.category || 'Perangkat Ajar'} — ${body.subject || 'Materi'}`;
    return Response.json({
      ok: true,
      title: extractTitleFromMarkdown(finalContent, fallbackTitle),
      content: finalContent.trim(),
      images,
      provider: usedCfg.label,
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
