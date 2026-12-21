// =======================================================
// KONFIGURASI DOMAIN & DATABASE (SUPABASE)
// =======================================================
const PUBLIC_DOMAIN = 'zamzfilehost.my.id';

// Isi 2 baris ini dari Supabase (Settings -> API) agar file tersimpan di database nyata
// dan bisa didownload dari HP/komputer mana saja.
// Jika dibiarkan kosong, web otomatis berjalan dalam mode pratinjau lokal.
const SUPABASE_URL = 'https://vwbbhxuyleesjtpezxet.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_k9ahJ6BlcoaPWi7Fj5IaQw_zkxYOvr-';
const SUPABASE_BUCKET = 'files';

const db = (SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// =======================================================
// SAMPLE DATA (Hanya tampil jika database belum dihubungkan)
// =======================================================
function makeSampleSvgDataUrl(title, subtitle) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0A0F1C"/>
        <stop offset="100%" stop-color="#132038"/>
      </linearGradient>
    </defs>
    <rect width="800" height="450" fill="url(#g)"/>
    <circle cx="650" cy="110" r="150" fill="rgba(56,189,248,0.20)"/>
    <circle cx="150" cy="370" r="170" fill="rgba(16,185,129,0.16)"/>
    <text x="400" y="218" text-anchor="middle" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="800">${title}</text>
    <text x="400" y="266" text-anchor="middle" fill="rgba(228,228,231,0.8)" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="500">${subtitle}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

const sampleApkBlob = new Blob(['Demo APK file placeholder'], { type: 'application/vnd.android.package-archive' });
const sampleBannerUrl = makeSampleSvgDataUrl('ZAMZFILEHOST', 'Contoh Preview Gambar');

let files = [];

let lastUploaded = null;
let activeDownload = null;

// =======================================================
// HELPERS
// =======================================================
function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return (bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1) + ' ' + units[i];
}

function randomCode(len = 5) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

function slugify(filename) {
  const base = filename.replace(/\.[^/.]+$/, '');
  const clean = base
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${randomCode(5)}.${clean || 'file'}`;
}

function getExt(filename) {
  const parts = filename.split('.');
  return parts.length > 1 ? parts.pop().toUpperCase().slice(0, 5) : 'FILE';
}

function getShareUrl(slug) {
  return `https://${PUBLIC_DOMAIN}/${slug}`;
}

function getFileIconInfo(ext) {
  const e = (ext || '').toUpperCase();
  if (['PNG', 'JPG', 'JPEG', 'GIF', 'WEBP', 'SVG', 'BMP'].includes(e)) return { icon: 'image', bg: 'bg-sky-500/15 border border-sky-400/20', text: 'text-sky-300' };
  if (['ZIP', 'RAR', '7Z', 'TAR', 'GZ'].includes(e)) return { icon: 'file-archive', bg: 'bg-amber-500/15 border border-amber-400/20', text: 'text-amber-300' };
  if (['PDF'].includes(e)) return { icon: 'file-text', bg: 'bg-rose-500/15 border border-rose-400/20', text: 'text-rose-300' };
  if (['MP4', 'MKV', 'WEBM', 'MOV', 'AVI'].includes(e)) return { icon: 'film', bg: 'bg-purple-500/15 border border-purple-400/20', text: 'text-purple-300' };
  if (['MP3', 'WAV', 'OGG', 'M4A'].includes(e)) return { icon: 'music', bg: 'bg-pink-500/15 border border-pink-400/20', text: 'text-pink-300' };
  if (['APK', 'EXE', 'DMG', 'MSI'].includes(e)) return { icon: 'package', bg: 'bg-emerald-500/15 border border-emerald-400/20', text: 'text-emerald-300' };
  return { icon: 'file', bg: 'bg-white/10 border border-white/15', text: 'text-zinc-200' };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function copyText(text, successMsg = 'Link disalin!') {
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch (e) {
      showToast('Gagal menyalin', 'error');
    }
    document.body.removeChild(ta);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(successMsg), fallback);
  } else {
    fallback();
  }
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  const style = type === 'error'
    ? 'bg-rose-500/20 border-rose-400/35 text-rose-100'
    : 'bg-zinc-900/90 border-white/15 text-white';
  toast.className = `toast-enter pointer-events-auto backdrop-blur-xl border flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-2xl text-xs font-semibold ${style}`;
  toast.innerHTML = `<i data-lucide="${type === 'error' ? 'alert-circle' : 'check'}" class="w-3.5 h-3.5 shrink-0 ${type === 'error' ? 'text-rose-300' : 'text-emerald-400'}"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  lucide.createIcons({ root: toast });
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.2s ease';
    setTimeout(() => toast.remove(), 220);
  }, 2200);
}

// =======================================================
// DATABASE (SUPABASE) FUNCTIONS
// =======================================================
function rowToRecord(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    size: Number(row.size || 0),
    ext: row.ext || getExt(row.name),
    isImage: Boolean(row.is_image),
    previewUrl: row.is_image ? row.public_url : null,
    downloadUrl: row.public_url,
    storagePath: row.storage_path,
    uploadedAt: new Date(row.created_at).getTime()
  };
}

async function fetchAllFilesFromDb() {
  if (!db) return files;
  const { data, error } = await db
    .from('files')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) {
    showToast('Gagal memuat database', 'error');
    return [];
  }
  files = (data || []).map(rowToRecord);
  return files;
}

async function fetchFileBySlug(slug) {
  if (!db) return files.find(item => item.slug === slug) || null;
  const { data, error } = await db
    .from('files')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();
  if (error || !data) return null;
  return rowToRecord(data);
}

async function uploadToDb(file) {
  let finalSlug = slugify(file.name);
  const { data: existing } = await db.from('files').select('slug').eq('slug', finalSlug).maybeSingle();
  if (existing) finalSlug = slugify(file.name);

  const ext = getExt(file.name);
  const storagePath = `${finalSlug}-${Date.now()}.${ext.toLowerCase()}`;

  const { error: uploadErr } = await db.storage
    .from(SUPABASE_BUCKET)
    .upload(storagePath, file, { upsert: false, contentType: file.type || 'application/octet-stream' });
  if (uploadErr) throw uploadErr;

  const { data: pub } = db.storage.from(SUPABASE_BUCKET).getPublicUrl(storagePath);
  const publicUrl = pub.publicUrl;
  const isImage = Boolean(file.type && file.type.startsWith('image/'));

  const { data: inserted, error: dbErr } = await db
    .from('files')
    .insert({
      slug: finalSlug,
      name: file.name,
      size: file.size,
      ext,
      is_image: isImage,
      storage_path: storagePath,
      public_url: publicUrl
    })
    .select('*')
    .single();
  if (dbErr) throw dbErr;

  return rowToRecord(inserted);
}

// =======================================================
// ROUTING
// =======================================================
function getCurrentSlugFromUrl() {
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (path && path !== 'index.html' && path !== 'berkas') {
    return decodeURIComponent(path);
  }
  const h = window.location.hash || '';
  if (h.startsWith('#/')) return decodeURIComponent(h.slice(2));
  return null;
}

async function switchView(viewName, slug = null, pushUrl = true) {
  const views = {
    upload: document.getElementById('viewUpload'),
    download: document.getElementById('viewDownload'),
    files: document.getElementById('viewFiles')
  };
  Object.values(views).forEach(el => el.classList.add('hidden'));

  const tabUpload = document.getElementById('tabUpload');
  const tabFiles = document.getElementById('tabFiles');
  tabUpload.className = 'px-3.5 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-1.5 text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent';
  tabFiles.className = 'px-3.5 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-1.5 text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent';

  const appHeader = document.getElementById('appHeader');
  if (appHeader) {
    appHeader.classList.toggle('hidden', viewName === 'download');
  }

  if (viewName === 'upload') {
    document.title = 'zamzfilehost — Upload & Bagikan Berkas';
    views.upload.classList.remove('hidden');
    tabUpload.className = 'px-3.5 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-1.5 bg-white/10 text-white border border-white/15';
    activeDownload = null;
    if (pushUrl && window.location.protocol.startsWith('http')) {
      try { history.pushState(null, '', '/'); } catch (e) {}
    }
    if (db) await fetchAllFilesFromDb();
    renderRecentFiles();
  } else if (viewName === 'files') {
    views.files.classList.remove('hidden');
    tabFiles.className = 'px-3.5 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-1.5 bg-white/10 text-white border border-white/15';
    activeDownload = null;
    if (pushUrl && window.location.protocol.startsWith('http')) {
      try { history.pushState(null, '', '/berkas'); } catch (e) {}
    }
    if (db) await fetchAllFilesFromDb();
    renderAllFiles();
  } else if (viewName === 'download') {
    views.download.classList.remove('hidden');
    if (pushUrl && window.location.protocol.startsWith('http')) {
      try { history.pushState(null, '', '/' + encodeURIComponent(slug)); } catch (e) {}
    }
    await renderDownloadPage(slug);
  }

  lucide.createIcons();
}

// =======================================================
// UPLOAD HANDLER
// =======================================================
async function handleFileUpload(file) {
  if (!file) return;
  const progressBox = document.getElementById('uploadProgressBox');
  const successBox = document.getElementById('uploadSuccessBox');
  const bar = document.getElementById('uploadBar');
  const percentEl = document.getElementById('uploadPercent');
  const nameEl = document.getElementById('uploadingFileName');

  successBox.classList.add('hidden');
  progressBox.classList.remove('hidden');
  nameEl.textContent = file.name;
  bar.style.width = '30%';
  percentEl.textContent = '30%';

  try {
    let record;
    if (db) {
      bar.style.width = '65%';
      percentEl.textContent = '65%';
      record = await uploadToDb(file);
      files.unshift(record);
    } else {
      await new Promise(r => setTimeout(r, 260));
      bar.style.width = '100%';
      percentEl.textContent = '100%';
      const objectUrl = URL.createObjectURL(file);
      let s = slugify(file.name);
      let n = 2;
      while (files.some(f => f.slug === s)) { s = `${slugify(file.name)}-${n++}`; }
      record = {
        id: 'f-' + Date.now(),
        slug: s,
        name: file.name,
        size: file.size,
        ext: getExt(file.name),
        isImage: Boolean(file.type && file.type.startsWith('image/')),
        previewUrl: file.type && file.type.startsWith('image/') ? objectUrl : null,
        downloadUrl: objectUrl,
        uploadedAt: Date.now()
      };
      files.unshift(record);
    }

    lastUploaded = record;
    bar.style.width = '100%';
    percentEl.textContent = '100%';
    setTimeout(() => {
      progressBox.classList.add('hidden');
      document.getElementById('successFileMeta').textContent = `${record.name} • ${formatBytes(record.size)}`;
      document.getElementById('generatedLinkText').textContent = getShareUrl(record.slug);
      successBox.classList.remove('hidden');
      renderRecentFiles();
      showToast('Link unduhan siap!');
      lucide.createIcons();
    }, 150);
  } catch (err) {
    progressBox.classList.add('hidden');
    showToast(err.message || 'Upload gagal', 'error');
  }
}

// =======================================================
// RENDERERS
// =======================================================
function renderRecentFiles() {
  const container = document.getElementById('recentFilesList');
  const items = files.slice(0, 4);
  if (items.length === 0) {
    container.className = 'glass-soft rounded-2xl p-6 text-center';
    container.innerHTML = '<p class="text-sm font-medium text-zinc-400">Belum ada file diupload</p>';
    return;
  }
  container.className = 'grid grid-cols-1 sm:grid-cols-2 gap-2.5';
  container.innerHTML = items.map(f => {
    const iconInfo = getFileIconInfo(f.ext);
    const thumb = f.isImage && f.previewUrl
      ? `<img src="${f.previewUrl}" alt="${escapeHtml(f.name)}" class="w-10 h-10 rounded-xl object-cover border border-white/10 shrink-0" />`
      : `<div class="w-10 h-10 rounded-xl ${iconInfo.bg} ${iconInfo.text} flex items-center justify-center shrink-0"><i data-lucide="${iconInfo.icon}" class="w-5 h-5"></i></div>`;

    return `
      <div class="glass-soft glass-card-hover rounded-2xl p-3 flex items-center gap-3 cursor-pointer" data-open-slug="${escapeHtml(f.slug)}">
        ${thumb}
        <div class="min-w-0 flex-1">
          <p class="text-sm font-semibold text-zinc-100 truncate">${escapeHtml(f.name)}</p>
          <p class="text-[11px] text-zinc-500 truncate">/${escapeHtml(f.slug)}</p>
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('[data-open-slug]').forEach(el => {
    el.addEventListener('click', () => switchView('download', el.dataset.openSlug));
  });
  lucide.createIcons({ root: container });
}

function renderAllFiles() {
  const query = (document.getElementById('searchFilesInput').value || '').trim().toLowerCase();
  const filtered = files.filter(f =>
    f.name.toLowerCase().includes(query) || f.slug.toLowerCase().includes(query)
  );
  const container = document.getElementById('allFilesContainer');
  const empty = document.getElementById('emptyFilesState');

  if (filtered.length === 0) {
    container.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');
  container.innerHTML = filtered.map(f => {
    const iconInfo = getFileIconInfo(f.ext);
    const thumb = f.isImage && f.previewUrl
      ? `<img src="${f.previewUrl}" alt="${escapeHtml(f.name)}" class="w-11 h-11 rounded-xl object-cover border border-white/10 shrink-0" />`
      : `<div class="w-11 h-11 rounded-xl ${iconInfo.bg} ${iconInfo.text} flex items-center justify-center shrink-0"><i data-lucide="${iconInfo.icon}" class="w-5 h-5"></i></div>`;
    return `
      <div class="glass-soft glass-card-hover rounded-2xl p-3 flex items-center gap-3">
        <div class="flex items-center gap-3 min-w-0 flex-1 cursor-pointer" data-open-slug="${escapeHtml(f.slug)}">
          ${thumb}
          <div class="min-w-0 flex-1">
            <p class="text-sm font-bold text-white truncate">${escapeHtml(f.name)}</p>
            <p class="text-xs text-zinc-400 truncate">${formatBytes(f.size)} • /${escapeHtml(f.slug)}</p>
          </div>
        </div>
        <button type="button" data-copy-slug="${escapeHtml(f.slug)}" class="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white shrink-0 transition">Salin</button>
      </div>
    `;
  }).join('');

  container.querySelectorAll('[data-open-slug]').forEach(el => {
    el.addEventListener('click', () => switchView('download', el.dataset.openSlug));
  });
  container.querySelectorAll('[data-copy-slug]').forEach(el => {
    el.addEventListener('click', () => copyText(getShareUrl(el.dataset.copySlug)));
  });
  lucide.createIcons({ root: container });
}

async function renderDownloadPage(slug) {
  const card = document.getElementById('downloadCard');
  const notFound = document.getElementById('downloadNotFound');
  const f = await fetchFileBySlug(slug);

  if (!f) {
    activeDownload = null;
    card.classList.add('hidden');
    notFound.classList.remove('hidden');
    return;
  }

  activeDownload = f;
  card.classList.remove('hidden');
  notFound.classList.add('hidden');

  document.title = `${f.name} — zamzfilehost`;
  document.getElementById('dlFileName').textContent = f.name;
  document.getElementById('dlFileSub').textContent = `${f.ext} • ${formatBytes(f.size)}`;

  const previewArea = document.getElementById('downloadPreviewArea');
  if (f.isImage && f.previewUrl) {
    previewArea.className = 'w-full p-4 pb-2';
    previewArea.innerHTML = `<img src="${f.previewUrl}" alt="${escapeHtml(f.name)}" class="w-full max-h-72 object-contain rounded-2xl border border-white/10 bg-black/40" />`;
  } else {
    const iconInfo = getFileIconInfo(f.ext);
    previewArea.className = 'w-full pt-10 pb-3 flex items-center justify-center';
    previewArea.innerHTML = `
      <div class="w-20 h-20 rounded-3xl ${iconInfo.bg} ${iconInfo.text} flex items-center justify-center shadow-lg">
        <i data-lucide="${iconInfo.icon}" class="w-10 h-10"></i>
      </div>
    `;
  }
  lucide.createIcons({ root: previewArea });
}

// =======================================================
// EVENTS
// =======================================================
const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('fileInput');

document.getElementById('btnPickFile').addEventListener('click', (e) => {
  e.stopPropagation();
  fileInput.click();
});
dropzone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) {
    handleFileUpload(e.target.files[0]);
    e.target.value = '';
  }
});

['dragenter', 'dragover'].forEach(evt => {
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.add('dropzone-active');
  });
});
['dragleave', 'drop'].forEach(evt => {
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.remove('dropzone-active');
  });
});
dropzone.addEventListener('drop', (e) => {
  if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
    handleFileUpload(e.dataTransfer.files[0]);
  }
});

document.getElementById('navLogo').addEventListener('click', () => switchView('upload'));
document.getElementById('tabUpload').addEventListener('click', () => switchView('upload'));
document.getElementById('tabFiles').addEventListener('click', () => switchView('files'));
document.getElementById('btnNotFoundHome').addEventListener('click', () => switchView('upload'));

document.getElementById('btnCopySuccessLink').addEventListener('click', () => {
  if (lastUploaded) copyText(getShareUrl(lastUploaded.slug));
});
document.getElementById('btnOpenUploadedPage').addEventListener('click', () => {
  if (lastUploaded) switchView('download', lastUploaded.slug);
});
document.getElementById('btnUploadAnother').addEventListener('click', () => {
  document.getElementById('uploadSuccessBox').classList.add('hidden');
  fileInput.click();
});

document.getElementById('btnDownloadFile').addEventListener('click', () => {
  if (!activeDownload) return;
  const a = document.createElement('a');
  a.href = activeDownload.downloadUrl;
  a.download = activeDownload.name;
  a.target = '_blank';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  showToast(`Mengunduh ${activeDownload.name}...`);
});

document.getElementById('btnCopyDlShare').addEventListener('click', () => {
  if (activeDownload) copyText(getShareUrl(activeDownload.slug));
});

document.getElementById('searchFilesInput').addEventListener('input', renderAllFiles);

// Restore URL dari 404.html di GitHub Pages
try {
  const savedRedirect = sessionStorage.getItem('zamz_redirect');
  if (savedRedirect) {
    sessionStorage.removeItem('zamz_redirect');
    history.replaceState(null, '', savedRedirect);
  }
} catch (e) {}

function syncFromUrl() {
  const slug = getCurrentSlugFromUrl();
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (slug) {
    switchView('download', slug, false);
  } else if (path === 'berkas' || window.location.hash === '#berkas') {
    switchView('files', null, false);
  } else {
    switchView('upload', null, false);
  }
}

window.addEventListener('popstate', syncFromUrl);
window.addEventListener('hashchange', syncFromUrl);

syncFromUrl();
lucide.createIcons();
