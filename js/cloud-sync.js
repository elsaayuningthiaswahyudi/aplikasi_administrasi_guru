/* ============================================================================
   cloud-sync.js — Sinkronisasi Cloud 2 Arah via Supabase REST API (Zero-Build)
   Dipakai bersama oleh Panel Admin & Aplikasi Administrasi Guru agar sinkron
   real-time antar perangkat (HP Guru <-> Laptop Admin / Vercel / GitHub Pages).
   ============================================================================ */

(function (global) {
  const CLOUD_OVERRIDE_KEY = 'siadmin_cloud_settings_v1';

  // Kredensial proyek Supabase (otomatis menghubungkan semua HP Guru & Laptop Admin)
  const DEFAULT_CLOUD_CONFIG = {
    supabaseUrl: 'https://ocquqmnfewicbnqthdda.supabase.co',
    supabaseAnonKey: 'sb_publishable_Dp_J-bdj5HnK8JG9Sl0SxQ_r_Dgsmhm'
  };

  const SCHEMA_SQL = `-- Jalankan sekali di Supabase Dashboard -> SQL Editor -> Run
create table if not exists public.siadmin_accounts (
  id text primary key,
  order_code text not null,
  teacher_name text not null,
  school_name text not null,
  school_level text default 'SMP / MTs',
  main_subject text default 'Matematika',
  email text not null,
  phone text not null,
  password text not null,
  package_id text default 'individu',
  package_name text default 'Paket Guru Individu',
  package_price text default 'Rp 99.000',
  payment_method text default '',
  notes text default '',
  status text not null default 'Menunggu Aktivasi',
  include_demo_data boolean default true,
  activated_at text default '',
  expires_at text default '',
  created_at text default '',
  updated_at timestamptz not null default now()
);

alter table public.siadmin_accounts add column if not exists activated_at text default '';
alter table public.siadmin_accounts add column if not exists expires_at text default '';

create table if not exists public.siadmin_config (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.siadmin_accounts to anon, authenticated;
grant select, insert, update, delete on table public.siadmin_config to anon, authenticated;

alter table public.siadmin_accounts enable row level security;
alter table public.siadmin_config enable row level security;

drop policy if exists "siadmin_accounts_public_all" on public.siadmin_accounts;
create policy "siadmin_accounts_public_all" on public.siadmin_accounts for all to anon, authenticated using (true) with check (true);

drop policy if exists "siadmin_config_public_all" on public.siadmin_config;
create policy "siadmin_config_public_all" on public.siadmin_config for all to anon, authenticated using (true) with check (true);`;

  let lastSyncError = '';
  let lastSyncOkAt = '';

  function normalizeUrl(url) {
    return String(url || '')
      .trim()
      .replace(/\/+$/, '')
      .replace(/\/rest\/v1$/i, '');
  }

  function getConfig() {
    let override = null;
    try {
      const raw = localStorage.getItem(CLOUD_OVERRIDE_KEY);
      if (raw) override = JSON.parse(raw);
    } catch (e) {}

    const base = global.SIADMIN_CLOUD_CONFIG || DEFAULT_CLOUD_CONFIG;
    const supabaseUrl = normalizeUrl(override?.supabaseUrl || base.supabaseUrl || '');
    const supabaseAnonKey = String(override?.supabaseAnonKey || base.supabaseAnonKey || '').trim();
    return { supabaseUrl, supabaseAnonKey };
  }

  function setOverrideConfig(supabaseUrl, supabaseAnonKey) {
    const cleanUrl = normalizeUrl(supabaseUrl);
    const cleanKey = String(supabaseAnonKey || '').trim();
    if (!cleanUrl && !cleanKey) {
      localStorage.removeItem(CLOUD_OVERRIDE_KEY);
    } else {
      localStorage.setItem(CLOUD_OVERRIDE_KEY, JSON.stringify({
        supabaseUrl: cleanUrl,
        supabaseAnonKey: cleanKey
      }));
    }
    lastSyncError = '';
  }

  function isConfigured() {
    const cfg = getConfig();
    return Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey);
  }

  function getHeaders(extra = {}) {
    const cfg = getConfig();
    const headers = {
      apikey: cfg.supabaseAnonKey,
      'Content-Type': 'application/json',
      ...extra
    };
    if (cfg.supabaseAnonKey && cfg.supabaseAnonKey.startsWith('eyJ')) {
      headers.Authorization = `Bearer ${cfg.supabaseAnonKey}`;
    }
    return headers;
  }

  const LICENSE_META_REGEX = /\s*\[LISENSI:([^|\]]*)\|([^|\]]*)(?:\|([^|\]]*))?(?:\|([^\]]*))?\]\s*/;

  function parseLicenseMetaFromNotes(rawNotes) {
    const str = String(rawNotes || '');
    const m = str.match(LICENSE_META_REGEX);
    if (!m) return { cleanNotes: str, activatedAt: '', expiresAt: '', portalRole: '', schoolCode: '' };
    return {
      cleanNotes: str.replace(LICENSE_META_REGEX, '').trim(),
      activatedAt: (m[1] || '').trim(),
      expiresAt: (m[2] || '').trim(),
      portalRole: (m[3] || '').trim(),
      schoolCode: (m[4] || '').trim()
    };
  }

  function embedLicenseMetaInNotes(notes, activatedAt, expiresAt, portalRole = '', schoolCode = '') {
    const clean = parseLicenseMetaFromNotes(notes).cleanNotes;
    if (!activatedAt && !expiresAt && !portalRole && !schoolCode) return clean;
    const tag = `[LISENSI:${activatedAt || ''}|${expiresAt || ''}|${portalRole || ''}|${schoolCode || ''}]`;
    return clean ? `${clean}\n${tag}` : tag;
  }

  function toDbRow(acc, includeExpiryCols = true) {
    const cleanNotes = parseLicenseMetaFromNotes(acc.notes).cleanNotes;
    const needsRoleTag = Boolean(acc.portalRole || acc.schoolCode);
    const notesVal = (!includeExpiryCols || needsRoleTag)
      ? embedLicenseMetaInNotes(cleanNotes, acc.activatedAt || '', acc.expiresAt || '', acc.portalRole || '', acc.schoolCode || '')
      : cleanNotes;
    const row = {
      id: acc.id,
      order_code: acc.orderCode || '',
      teacher_name: acc.teacherName || '',
      school_name: acc.schoolName || '',
      school_level: acc.schoolLevel || 'SMP / MTs',
      main_subject: acc.mainSubject || 'Matematika',
      email: (acc.email || '').toLowerCase(),
      phone: acc.phone || '',
      password: acc.password || '',
      package_id: acc.packageId || 'individu',
      package_name: acc.packageName || 'Paket Guru Individu',
      package_price: acc.packagePrice || '',
      payment_method: acc.paymentMethod || '',
      notes: notesVal,
      status: acc.status || 'Menunggu Aktivasi',
      include_demo_data: acc.includeDemoData !== false,
      created_at: acc.createdAt || '',
      updated_at: acc.updatedAt || new Date().toISOString()
    };
    if (includeExpiryCols) {
      row.activated_at = acc.activatedAt || '';
      row.expires_at = acc.expiresAt || '';
    }
    return row;
  }

  function fromDbRow(row) {
    const parsedMeta = parseLicenseMetaFromNotes(row.notes);
    return {
      id: row.id,
      orderCode: row.order_code,
      teacherName: row.teacher_name,
      schoolName: row.school_name,
      schoolLevel: row.school_level || 'SMP / MTs',
      mainSubject: row.main_subject || 'Matematika',
      email: row.email,
      phone: row.phone,
      password: row.password,
      packageId: row.package_id || 'individu',
      packageName: row.package_name || 'Paket Guru Individu',
      packagePrice: row.package_price || '',
      paymentMethod: row.payment_method || '',
      notes: parsedMeta.cleanNotes,
      status: row.status || 'Menunggu Aktivasi',
      includeDemoData: row.include_demo_data !== false,
      portalRole: row.portal_role || parsedMeta.portalRole || '',
      schoolCode: row.school_code || parsedMeta.schoolCode || '',
      isSchoolLicense: Boolean(parsedMeta.schoolCode || /^sekolah_/i.test(row.package_id || '') || /sekolah/i.test(row.package_name || '')),
      activatedAt: row.activated_at || parsedMeta.activatedAt || '',
      expiresAt: row.expires_at || parsedMeta.expiresAt || '',
      createdAt: row.created_at || '',
      updatedAt: row.updated_at || ''
    };
  }

  async function request(path, options = {}) {
    const cfg = getConfig();
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
      throw new Error('Cloud Sync belum dikonfigurasi.');
    }
    const res = await fetch(`${cfg.supabaseUrl}/rest/v1/${path}`, {
      ...options,
      headers: getHeaders(options.headers || {})
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      lastSyncError = `HTTP ${res.status}: ${errText.slice(0, 140)}`;
      throw new Error(lastSyncError);
    }
    lastSyncError = '';
    lastSyncOkAt = new Date().toISOString();
    if (res.status === 204) return null;
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  async function fetchAllAccounts() {
    const rows = await request('siadmin_accounts?select=*&order=updated_at.desc');
    return Array.isArray(rows) ? rows.map(fromDbRow) : [];
  }

  let cloudSupportsExpiryCols = true;

  async function upsertAccount(acc) {
    const payloadAcc = { ...acc, updatedAt: new Date().toISOString() };
    try {
      const row = toDbRow(payloadAcc, cloudSupportsExpiryCols);
      const res = await request('siadmin_accounts?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify(row)
      });
      return Array.isArray(res) && res[0] ? fromDbRow(res[0]) : payloadAcc;
    } catch (err) {
      if (cloudSupportsExpiryCols && /activated_at|expires_at|schema cache|column/i.test(String(err?.message || ''))) {
        cloudSupportsExpiryCols = false;
        const fallbackRow = toDbRow(payloadAcc, false);
        const res = await request('siadmin_accounts?on_conflict=id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify(fallbackRow)
        });
        return Array.isArray(res) && res[0] ? fromDbRow(res[0]) : payloadAcc;
      }
      throw err;
    }
  }

  async function upsertAccountsBatch(accounts) {
    if (!Array.isArray(accounts) || accounts.length === 0) return [];
    try {
      const rows = accounts.map(a => toDbRow({ ...a, updatedAt: a.updatedAt || new Date().toISOString() }, cloudSupportsExpiryCols));
      const res = await request('siadmin_accounts?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify(rows)
      });
      return Array.isArray(res) ? res.map(fromDbRow) : accounts;
    } catch (err) {
      if (cloudSupportsExpiryCols && /activated_at|expires_at|schema cache|column/i.test(String(err?.message || ''))) {
        cloudSupportsExpiryCols = false;
        const rows = accounts.map(a => toDbRow({ ...a, updatedAt: a.updatedAt || new Date().toISOString() }, false));
        const res = await request('siadmin_accounts?on_conflict=id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify(rows)
        });
        return Array.isArray(res) ? res.map(fromDbRow) : accounts;
      }
      throw err;
    }
  }

  async function deleteAccount(accId) {
    await request(`siadmin_accounts?id=eq.${encodeURIComponent(accId)}`, {
      method: 'DELETE'
    });
    return true;
  }

  async function fetchPortalConfig() {
    const rows = await request('siadmin_config?id=eq.main&select=data,updated_at&limit=1');
    if (Array.isArray(rows) && rows[0] && rows[0].data) {
      return {
        ...rows[0].data,
        updatedAt: rows[0].updated_at || rows[0].data.updatedAt || new Date().toISOString()
      };
    }
    return null;
  }

  async function savePortalConfig(configData) {
    const now = new Date().toISOString();
    const payload = {
      id: 'main',
      data: { ...configData, updatedAt: now },
      updated_at: now
    };
    await request('siadmin_config?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(payload)
    });
    return payload.data;
  }

  /* Roster internal Guru & Staf Paket Sekolah disimpan terpisah di siadmin_config
     (id = school_roster_<schoolCode>) agar TIDAK masuk ke tabel siadmin_accounts
     milik Owner di "Panel Admin — SiAdmin Guru" (1 pembayaran Paket Sekolah di awal). */
  function getSchoolRosterConfigId(schoolCode) {
    const safe = String(schoolCode || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    return `school_roster_${safe || 'default'}`;
  }

  async function fetchSchoolRoster(schoolCode) {
    if (!schoolCode || !isConfigured()) return null;
    const id = getSchoolRosterConfigId(schoolCode);
    const rows = await request(`siadmin_config?id=eq.${encodeURIComponent(id)}&select=data,updated_at&limit=1`);
    if (Array.isArray(rows) && rows[0] && rows[0].data) {
      return {
        ...rows[0].data,
        updatedAt: rows[0].updated_at || rows[0].data.updatedAt || new Date().toISOString()
      };
    }
    return null;
  }

  async function saveSchoolRoster(schoolCode, rosterData) {
    if (!schoolCode || !isConfigured()) return null;
    const now = new Date().toISOString();
    const id = getSchoolRosterConfigId(schoolCode);
    const payload = {
      id,
      data: {
        schoolCode: String(schoolCode).trim(),
        schoolProfile: rosterData?.schoolProfile || null,
        accounts: Array.isArray(rosterData?.accounts) ? rosterData.accounts : [],
        customAdminItems: Array.isArray(rosterData?.customAdminItems) ? rosterData.customAdminItems : [],
        supervisionNotesByTeacher: rosterData?.supervisionNotesByTeacher || {},
        updatedAt: now
      },
      updated_at: now
    };
    await request('siadmin_config?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(payload)
    });
    return payload.data;
  }

  /* Sinkronisasi Data Siswa Lengkap per Guru ke Portal Admin Sekolah via siadmin_config
     (id = school_students_<schoolCode>__<teacherId>) agar setiap guru punya baris sendiri
     (bebas konflik antar guru) & TIDAK masuk ke siadmin_accounts milik Owner. */
  function getSchoolStudentsPrefix(schoolCode) {
    const safeSchool = String(schoolCode || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    return `school_students_${safeSchool || 'default'}__`;
  }

  function getSchoolStudentsConfigId(schoolCode, teacherId) {
    const safeTeacher = String(teacherId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    return `${getSchoolStudentsPrefix(schoolCode)}${safeTeacher || 'guru'}`;
  }

  async function saveSchoolTeacherStudents(schoolCode, teacherId, snapshot) {
    if (!schoolCode || !teacherId || !isConfigured()) return null;
    const now = new Date().toISOString();
    const id = getSchoolStudentsConfigId(schoolCode, teacherId);
    const payload = {
      id,
      data: {
        schoolCode: String(schoolCode).trim(),
        teacherId: String(teacherId).trim(),
        teacherName: snapshot?.teacherName || '',
        teacherSubject: snapshot?.teacherSubject || '',
        teacherProfile: snapshot?.teacherProfile || null,
        students: Array.isArray(snapshot?.students) ? snapshot.students : [],
        reportsByStudentId: snapshot?.reportsByStudentId || {},
        competencyTargets: snapshot?.competencyTargets || {},
        teachingMaterials: Array.isArray(snapshot?.teachingMaterials) ? snapshot.teachingMaterials : [],
        journals: Array.isArray(snapshot?.journals) ? snapshot.journals : [],
        customAdminSubmissions: Array.isArray(snapshot?.customAdminSubmissions) ? snapshot.customAdminSubmissions : [],
        updatedAt: now
      },
      updated_at: now
    };
    await request('siadmin_config?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(payload)
    });
    return payload.data;
  }

  async function fetchAllSchoolStudents(schoolCode) {
    if (!schoolCode || !isConfigured()) return [];
    const prefix = getSchoolStudentsPrefix(schoolCode);
    const rows = await request(`siadmin_config?id=like.${encodeURIComponent(prefix + '*')}&select=id,data,updated_at`);
    if (!Array.isArray(rows)) return [];
    return rows
      .filter(r => r && r.data && Array.isArray(r.data.students))
      .map(r => ({
        ...r.data,
        updatedAt: r.updated_at || r.data.updatedAt || ''
      }));
  }

  /* Sinkronisasi 2 Arah Jadwal Mengajar per Guru (Portal Guru <-> Portal Admin Sekolah)
     via siadmin_config (id = school_schedule_<schoolCode>__<teacherId>) — terpisah dari siadmin_accounts Owner */
  function getSchoolSchedulePrefix(schoolCode) {
    const safeSchool = String(schoolCode || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    return `school_schedule_${safeSchool || 'default'}__`;
  }

  function getSchoolScheduleConfigId(schoolCode, teacherId) {
    const safeTeacher = String(teacherId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    return `${getSchoolSchedulePrefix(schoolCode)}${safeTeacher || 'guru'}`;
  }

  async function saveSchoolTeacherSchedule(schoolCode, teacherId, snapshot) {
    if (!schoolCode || !teacherId || !isConfigured()) return null;
    const now = new Date().toISOString();
    const id = getSchoolScheduleConfigId(schoolCode, teacherId);
    const payload = {
      id,
      data: {
        schoolCode: String(schoolCode).trim(),
        teacherId: String(teacherId).trim(),
        teacherName: snapshot?.teacherName || '',
        teacherSubject: snapshot?.teacherSubject || '',
        schedule: Array.isArray(snapshot?.schedule) ? snapshot.schedule : [],
        updatedBy: snapshot?.updatedBy || 'guru',
        updatedAt: now
      },
      updated_at: now
    };
    await request('siadmin_config?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(payload)
    });
    return payload.data;
  }

  async function fetchAllSchoolSchedules(schoolCode) {
    if (!schoolCode || !isConfigured()) return [];
    const prefix = getSchoolSchedulePrefix(schoolCode);
    const rows = await request(`siadmin_config?id=like.${encodeURIComponent(prefix + '*')}&select=id,data,updated_at`);
    if (!Array.isArray(rows)) return [];
    return rows
      .filter(r => r && r.data && Array.isArray(r.data.schedule))
      .map(r => ({
        ...r.data,
        updatedAt: r.updated_at || r.data.updatedAt || ''
      }));
  }

  /* Data Nilai Gabungan & Catatan Wali Kelas per Sekolah via siadmin_config
     (id = school_homeroom_<schoolCode>) — sinkron 2 arah Wali Kelas <-> Portal Admin Sekolah,
     TIDAK masuk ke siadmin_accounts milik Owner */
  function getSchoolHomeroomConfigId(schoolCode) {
    const safeSchool = String(schoolCode || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    return `school_homeroom_${safeSchool || 'default'}`;
  }

  async function fetchSchoolHomeroomData(schoolCode) {
    if (!schoolCode || !isConfigured()) return null;
    const id = getSchoolHomeroomConfigId(schoolCode);
    const rows = await request(`siadmin_config?id=eq.${encodeURIComponent(id)}&select=data,updated_at&limit=1`);
    if (Array.isArray(rows) && rows[0] && rows[0].data) {
      return {
        ...rows[0].data,
        updatedAt: rows[0].updated_at || rows[0].data.updatedAt || ''
      };
    }
    return null;
  }

  async function saveSchoolHomeroomData(schoolCode, homeroomData) {
    if (!schoolCode || !isConfigured()) return null;
    const now = new Date().toISOString();
    const id = getSchoolHomeroomConfigId(schoolCode);
    const payload = {
      id,
      data: {
        schoolCode: String(schoolCode).trim(),
        gradeOverrides: homeroomData?.gradeOverrides || {},
        reportMeta: homeroomData?.reportMeta || {},
        updatedAt: now
      },
      updated_at: now
    };
    await request('siadmin_config?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(payload)
    });
    return payload.data;
  }

  /* Penyimpanan Lampiran File Perangkat Ajar per Dokumen via siadmin_config
     Mendukung file hingga 20 MB dengan pemecahan chunk 900 KB otomatis agar tidak
     terkena batas payload HTTP/PostgREST, dan TIDAK menyentuh siadmin_accounts Owner */
  const MATERIAL_CLOUD_CHUNK_CHARS = 900000;

  function getSchoolMaterialFileConfigId(schoolCode, materialId) {
    const safeSchool = String(schoolCode || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeMat = String(materialId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    return `school_matfile_${safeSchool || 'default'}__${safeMat || 'doc'}`;
  }

  async function saveSchoolMaterialFile(schoolCode, materialId, filePayload, onProgress = null) {
    if (!schoolCode || !materialId || !filePayload?.dataUrl || !isConfigured()) return null;
    const now = new Date().toISOString();
    const baseId = getSchoolMaterialFileConfigId(schoolCode, materialId);
    const dataUrl = String(filePayload.dataUrl);

    if (dataUrl.length <= MATERIAL_CLOUD_CHUNK_CHARS) {
      const payload = {
        id: baseId,
        data: {
          schoolCode: String(schoolCode).trim(),
          materialId: String(materialId).trim(),
          fileName: filePayload.fileName || 'dokumen',
          fileType: filePayload.fileType || 'application/octet-stream',
          fileSize: Number(filePayload.fileSize) || 0,
          chunked: false,
          chunkCount: 0,
          dataUrl,
          updatedAt: now
        },
        updated_at: now
      };
      await request('siadmin_config?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(payload)
      });
      if (typeof onProgress === 'function') onProgress(1, 1);
      return true;
    }

    // Pecah dataUrl besar (hingga 20 MB) menjadi chunk ~900 KB agar unggah aman & stabil
    const chunks = [];
    for (let i = 0; i < dataUrl.length; i += MATERIAL_CLOUD_CHUNK_CHARS) {
      chunks.push(dataUrl.slice(i, i + MATERIAL_CLOUD_CHUNK_CHARS));
    }

    for (let idx = 0; idx < chunks.length; idx++) {
      const chunkPayload = {
        id: `${baseId}__c${idx}`,
        data: { chunk: chunks[idx], idx, updatedAt: now },
        updated_at: now
      };
      await request('siadmin_config?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(chunkPayload)
      });
      if (typeof onProgress === 'function') onProgress(idx + 1, chunks.length);
    }

    const manifestPayload = {
      id: baseId,
      data: {
        schoolCode: String(schoolCode).trim(),
        materialId: String(materialId).trim(),
        fileName: filePayload.fileName || 'dokumen',
        fileType: filePayload.fileType || 'application/octet-stream',
        fileSize: Number(filePayload.fileSize) || 0,
        chunked: true,
        chunkCount: chunks.length,
        totalLength: dataUrl.length,
        updatedAt: now
      },
      updated_at: now
    };
    await request('siadmin_config?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(manifestPayload)
    });
    return true;
  }

  async function hasSchoolMaterialFile(schoolCode, materialId) {
    if (!schoolCode || !materialId || !isConfigured()) return false;
    const baseId = getSchoolMaterialFileConfigId(schoolCode, materialId);
    const rows = await request(`siadmin_config?id=eq.${encodeURIComponent(baseId)}&select=id&limit=1`);
    return Array.isArray(rows) && rows.length > 0;
  }

  async function fetchSchoolMaterialFile(schoolCode, materialId, onProgress = null) {
    if (!schoolCode || !materialId || !isConfigured()) return null;
    const baseId = getSchoolMaterialFileConfigId(schoolCode, materialId);
    const rows = await request(`siadmin_config?id=eq.${encodeURIComponent(baseId)}&select=data,updated_at&limit=1`);
    const meta = Array.isArray(rows) && rows[0] && rows[0].data ? rows[0].data : null;
    if (!meta) return null;
    if (!meta.chunked && meta.dataUrl) return meta;

    if (meta.chunked && Number(meta.chunkCount) > 0) {
      const total = Number(meta.chunkCount);
      const parts = new Array(total);
      const batchSize = 4;
      for (let start = 0; start < total; start += batchSize) {
        const batchIndices = [];
        for (let i = start; i < Math.min(total, start + batchSize); i++) batchIndices.push(i);
        await Promise.all(batchIndices.map(async idx => {
          const cid = `${baseId}__c${idx}`;
          const cRows = await request(`siadmin_config?id=eq.${encodeURIComponent(cid)}&select=data&limit=1`);
          const cStr = Array.isArray(cRows) && cRows[0]?.data?.chunk ? cRows[0].data.chunk : '';
          parts[idx] = cStr;
        }));
        if (typeof onProgress === 'function') onProgress(Math.min(total, start + batchSize), total);
      }
      if (parts.some(p => !p)) return null;
      return { ...meta, dataUrl: parts.join('') };
    }
    return null;
  }

  async function deleteSchoolMaterialFile(schoolCode, materialId) {
    if (!schoolCode || !materialId || !isConfigured()) return false;
    const baseId = getSchoolMaterialFileConfigId(schoolCode, materialId);
    await request(`siadmin_config?id=like.${encodeURIComponent(baseId + '*')}`, { method: 'DELETE' });
    return true;
  }

  async function testConnection() {
    if (!isConfigured()) {
      return { ok: false, message: 'URL atau Anon Key Supabase belum diisi.' };
    }
    try {
      await request('siadmin_accounts?select=id&limit=1');
      await request('siadmin_config?select=id&limit=1');
      return { ok: true, message: 'Terhubung ke Supabase! Kedua tabel sinkronisasi siap digunakan.' };
    } catch (err) {
      return {
        ok: false,
        message: `Gagal terhubung: ${err.message}. Pastikan URL, Anon Key, dan SQL tabel sudah dijalankan di Supabase.`
      };
    }
  }

  function getStatus() {
    return {
      configured: isConfigured(),
      lastSyncError,
      lastSyncOkAt
    };
  }

  global.SiAdminCloud = {
    SCHEMA_SQL,
    getConfig,
    setOverrideConfig,
    isConfigured,
    getStatus,
    testConnection,
    fetchAllAccounts,
    upsertAccount,
    upsertAccountsBatch,
    deleteAccount,
    fetchPortalConfig,
    savePortalConfig,
    fetchSchoolRoster,
    saveSchoolRoster,
    saveSchoolTeacherStudents,
    fetchAllSchoolStudents,
    saveSchoolTeacherSchedule,
    fetchAllSchoolSchedules,
    fetchSchoolHomeroomData,
    saveSchoolHomeroomData,
    saveSchoolMaterialFile,
    hasSchoolMaterialFile,
    fetchSchoolMaterialFile,
    deleteSchoolMaterialFile
  };
})(window);
