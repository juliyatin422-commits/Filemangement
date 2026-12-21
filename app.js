// Ganti sesuai domain .my.id kamu saat sudah dihosting
const PUBLIC_DOMAIN = 'zamzfilehost.my.id';

// Membuat contoh gambar preview inline SVG
function makeSampleSvgDataUrl(title, subtitle, accent1, accent2) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${accent1}"/>
        <stop offset="100%" stop-color="${accent2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="450" fill="url(#g)"/>
    <circle cx="660" cy="110" r="150" fill="rgba(56,189,248,0.22)"/>
    <circle cx="140" cy="380" r="180" fill="rgba(99,102,241,0.22)"/>
    <rect x="64" y="128" width="672" height="194" rx="28" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.18)" stroke-width="2"/>
    <text x="400" y="218" text-anchor="middle" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="800">${title}</text>
    <text x="400" y="268" text-anchor="middle" fill="rgba(228,228,231,0.85)" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="500">${subtitle}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

const sampleBannerDataUrl = makeSampleSvgDataUrl(
  'ZAMZFILEHOST',
  'Contoh Preview Gambar • 800 × 450',
  '#090D16',
  '#131C31'
);

const sampleReadmeContent = 'Selamat datang di zamzfilehost!\nIni adalah berkas contoh untuk mengetes halaman download zamzfilehost.my.id/(nama-berkas).';
const sampleReadmeBlob = new Blob([sampleReadmeContent], { type: 'text/plain;charset=utf-8' });

const files = [
  {
    id: 'sample-1',
    slug: 'banner-zamzfilehost',
    name: 'banner-zamzfilehost.svg',
    size: 1024 * 18,
    type: 'image/svg+xml',
    ext: 'SVG',
    isImage: true,
    previewUrl: sampleBannerDataUrl,
    downloadUrl: sampleBannerDataUrl,
    uploadedAt: Date.now() - 1000 * 60 * 14,
    downloads: 12
  },
  {
    id: 'sample-2',
    slug: 'panduan-berkas',
    name: 'panduan-berkas.txt',
    size: sampleReadmeBlob.size,
    type: 'text/plain',
    ext: 'TXT',
    isImage: false,
    previewUrl: null,
    downloadUrl: URL.createObjectURL(sampleReadmeBlob),
    uploadedAt: Date.now() - 1000 * 60 * 48,
    downloads: 5
  }
];

let lastUploadedId = null;
let activeDownloadId = null;

// ---------- Utilities ----------
function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return (bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1) + ' ' + units[i];
}

function timeAgo(ts) {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return 'Baru saja';
  if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
  return `${Math.floor(diff / 86400)} hari lalu`;
}

function slugify(filename) {
  const base = filename.replace(/\.[^/.]+$/, '');
  const clean = base
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'berkas-' + Math.floor(Math.random() * 9000 + 1000);
}

function uniqueSlug(desired, excludeId = null) {
  let s = desired;
  let counter = 2;
  while (files.some(f => f.slug === s && f.id !== excludeId)) {
    s = `${desired}-${counter}`;
    counter++;
  }
  return s;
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
  if (['PNG', 'JPG', 'JPEG', 'GIF', 'WEBP', 'SVG', 'BMP'].includes(e)) return { icon: 'image', bg: 'bg-sky-500/15 border border-sky-400/25', text: 'text-sky-300' };
  if (['ZIP', 'RAR', '7Z', 'TAR', 'GZ'].includes(e)) return { icon: 'file-archive', bg: 'bg-amber-500/15 border border-amber-400/25', text: 'text-amber-300' };
  if (['PDF'].includes(e)) return { icon: 'file-text', bg: 'bg-rose-500/15 border border-rose-400/25', text: 'text-rose-300' };
  if (['MP4', 'MKV', 'WEBM', 'MOV', 'AVI'].includes(e)) return { icon: 'film', bg: 'bg-purple-500/15 border border-purple-400/25', text: 'text-purple-300' };
  if (['MP3', 'WAV', 'OGG', 'M4A'].includes(e)) return { icon: 'music', bg: 'bg-pink-500/15 border border-pink-400/25', text: 'text-pink-300' };
  if (['APK', 'EXE', 'DMG', 'MSI'].includes(e)) return { icon: 'package', bg: 'bg-emerald-500/15 border border-emerald-400/25', text: 'text-emerald-300' };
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

function copyText(text, successMsg = 'Link berhasil disalin!') {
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
      showToast(successMsg, 'success');
    } catch (err) {
      showToast('Gagal menyalin link', 'error');
    }
    document.body.removeChild(ta);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(
      () => showToast(successMsg, 'success'),
      fallback
    );
  } else {
    fallback();
  }
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  const style = type === 'error'
    ? 'bg-rose-500/20 border-rose-400/35 text-rose-100'
    : 'bg-zinc-900/85 border-white/15 text-white';
  toast.className = `toast-enter pointer-events-auto backdrop-blur-xl border flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-2xl text-xs sm:text-sm font-semibold ${style}`;
  toast.innerHTML = `<i data-lucide="${type === 'error' ? 'alert-circle' : 'check-circle-2'}" class="w-4 h-4 shrink-0 ${type === 'error' ? 'text-rose-300' : 'text-emerald-400'}"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  lucide.createIcons({ root: toast });
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.2s ease';
    setTimeout(() => toast.remove(), 220);
  }, 2400);
}

// ---------- Routing (mendukung path asli /nama-berkas di hosting .my.id) ----------
function getCurrentSlugFromUrl() {
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (path && path !== 'index.html' && path !== 'berkas') {
    return decodeURIComponent(path);
  }
  const h = window.location.hash || '';
  if (h.startsWith('#/')) {
    return decodeURIComponent(h.slice(2));
  }
  return null;
}

function switchView(viewName, slug = null, pushUrl = true) {
  const views = {
    upload: document.getElementById('viewUpload'),
    download: document.getElementById('viewDownload'),
    files: document.getElementById('viewFiles')
  };
  Object.values(views).forEach(el => el.classList.add('hidden'));

  const tabUpload = document.getElementById('tabUpload');
  const tabFiles = document.getElementById('tabFiles');
  tabUpload.className = 'px-3.5 sm:px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-1.5 text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent';
  tabFiles.className = 'px-3.5 sm:px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-1.5 text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent';

  if (viewName === 'upload') {
    views.upload.classList.remove('hidden');
    tabUpload.className = 'px-3.5 sm:px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-1.5 bg-white/10 text-white border border-white/15';
    activeDownloadId = null;
    if (pushUrl && window.location.protocol.startsWith('http')) {
      try { history.pushState(null, '', '/'); } catch (e) {}
    }
    renderRecentFiles();
  } else if (viewName === 'files') {
    views.files.classList.remove('hidden');
    tabFiles.className = 'px-3.5 sm:px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-1.5 bg-white/10 text-white border border-white/15';
    activeDownloadId = null;
    if (pushUrl && window.location.protocol.startsWith('http')) {
      try { history.pushState(null, '', '/berkas'); } catch (e) {}
    }
    renderAllFiles();
  } else if (viewName === 'download') {
    views.download.classList.remove('hidden');
    renderDownloadPage(slug);
    if (pushUrl && window.location.protocol.startsWith('http')) {
      try { history.pushState(null, '', '/' + encodeURIComponent(slug)); } catch (e) {}
    }
  }

  document.getElementById('fileCountBadge').textContent = files.length;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  lucide.createIcons();
}

// ---------- Upload Handler ----------
function handleFileUpload(file) {
  if (!file) return;

  const progressBox = document.getElementById('uploadProgressBox');
  const successBox = document.getElementById('uploadSuccessBox');
  const bar = document.getElementById('uploadBar');
  const percentEl = document.getElementById('uploadPercent');
  const nameEl = document.getElementById('uploadingFileName');

  successBox.classList.add('hidden');
  progressBox.classList.remove('hidden');
  nameEl.textContent = file.name;
  bar.style.width = '12%';
  percentEl.textContent = '12%';

  let pct = 12;
  const timer = setInterval(() => {
    pct = Math.min(100, pct + Math.floor(Math.random() * 28 + 20));
    bar.style.width = pct + '%';
    percentEl.textContent = pct + '%';

    if (pct >= 100) {
      clearInterval(timer);
      setTimeout(() => finalizeUpload(file), 160);
    }
  }, 85);
}

function finalizeUpload(file) {
  const objectUrl = URL.createObjectURL(file);
  const isImage = file.type && file.type.startsWith('image/');
  const ext = getExt(file.name);
  const slug = uniqueSlug(slugify(file.name));

  const record = {
    id: 'f-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    slug,
    name: file.name,
    size: file.size,
    type: file.type || 'application/octet-stream',
    ext,
    isImage,
    previewUrl: isImage ? objectUrl : null,
    downloadUrl: objectUrl,
    uploadedAt: Date.now(),
    downloads: 0
  };

  files.unshift(record);
  lastUploadedId = record.id;

  document.getElementById('uploadProgressBox').classList.add('hidden');
  document.getElementById('successFileMeta').textContent = `${record.name} • ${formatBytes(record.size)}`;
  document.getElementById('generatedLinkText').textContent = getShareUrl(record.slug);
  document.getElementById('renameSlugInput').value = record.slug;
  document.getElementById('uploadSuccessBox').classList.remove('hidden');
  document.getElementById('fileCountBadge').textContent = files.length;

  renderRecentFiles();
  showToast('Berkas berhasil dikonfirmasi & link siap!', 'success');
  lucide.createIcons();
}

// ---------- Render Lists ----------
function renderRecentFiles() {
  const container = document.getElementById('recentFilesList');
  const items = files.slice(0, 4);
  container.innerHTML = items.map(f => {
    const iconInfo = getFileIconInfo(f.ext);
    const thumb = f.isImage && f.previewUrl
      ? `<img src="${f.previewUrl}" alt="${escapeHtml(f.name)}" class="w-11 h-11 rounded-xl object-cover border border-white/15 shrink-0" />`
      : `<div class="w-11 h-11 rounded-xl ${iconInfo.bg} ${iconInfo.text} flex items-center justify-center shrink-0"><i data-lucide="${iconInfo.icon}" class="w-5 h-5"></i></div>`;

    return `
      <div class="glass-soft glass-card-hover rounded-2xl p-3 flex items-center gap-3 cursor-pointer group" data-open-slug="${escapeHtml(f.slug)}">
        ${thumb}
        <div class="min-w-0 flex-1">
          <p class="text-sm font-semibold text-zinc-100 truncate group-hover:text-sky-300 transition">${escapeHtml(f.name)}</p>
          <p class="text-[11px] text-zinc-500 truncate">/${escapeHtml(f.slug)} • ${formatBytes(f.size)}</p>
        </div>
        <i data-lucide="chevron-right" class="w-4 h-4 text-zinc-600 group-hover:text-sky-400 shrink-0 transition"></i>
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
      ? `<img src="${f.previewUrl}" alt="${escapeHtml(f.name)}" class="w-12 h-12 rounded-xl object-cover border border-white/15 shrink-0" />`
      : `<div class="w-12 h-12 rounded-xl ${iconInfo.bg} ${iconInfo.text} flex items-center justify-center shrink-0"><i data-lucide="${iconInfo.icon}" class="w-6 h-6"></i></div>`;

    return `
      <div class="glass-soft glass-card-hover rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div class="flex items-center gap-3 min-w-0 flex-1 cursor-pointer" data-open-slug="${escapeHtml(f.slug)}">
          ${thumb}
          <div class="min-w-0 flex-1">
            <p class="font-bold text-sm text-white truncate hover:text-sky-300 transition">${escapeHtml(f.name)}</p>
            <p class="text-xs text-zinc-400 truncate">${PUBLIC_DOMAIN}/<span class="font-semibold text-zinc-200">${escapeHtml(f.slug)}</span></p>
            <p class="text-[11px] text-zinc-500 mt-0.5">${formatBytes(f.size)} • ${f.downloads} unduhan • ${timeAgo(f.uploadedAt)}</p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 sm:shrink-0">
          <button type="button" data-copy-slug="${escapeHtml(f.slug)}" class="flex-1 sm:flex-none px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 text-zinc-100 text-xs font-semibold flex items-center justify-center gap-1 transition">
            <i data-lucide="copy" class="w-3.5 h-3.5"></i> Salin
          </button>
          <button type="button" data-open-slug="${escapeHtml(f.slug)}" class="flex-1 sm:flex-none px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/25 text-sky-300 text-xs font-semibold flex items-center justify-center gap-1 transition">
            <i data-lucide="external-link" class="w-3.5 h-3.5"></i> Buka
          </button>
          <button type="button" data-delete-id="${escapeHtml(f.id)}" title="Hapus berkas" class="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('[data-open-slug]').forEach(el => {
    el.addEventListener('click', () => switchView('download', el.dataset.openSlug));
  });
  container.querySelectorAll('[data-copy-slug]').forEach(el => {
    el.addEventListener('click', () => copyText(getShareUrl(el.dataset.copySlug)));
  });
  container.querySelectorAll('[data-delete-id]').forEach(el => {
    el.addEventListener('click', () => {
      const idx = files.findIndex(item => item.id === el.dataset.deleteId);
      if (idx > -1) {
        files.splice(idx, 1);
        document.getElementById('fileCountBadge').textContent = files.length;
        renderAllFiles();
        renderRecentFiles();
        showToast('Berkas dihapus');
      }
    });
  });
  lucide.createIcons({ root: container });
}

// ---------- Render Download Page ----------
function renderDownloadPage(slug) {
  const card = document.getElementById('downloadCard');
  const notFound = document.getElementById('downloadNotFound');
  const f = files.find(item => item.slug === slug);

  if (!f) {
    activeDownloadId = null;
    card.classList.add('hidden');
    notFound.classList.remove('hidden');
    document.getElementById('simulatedAddressBar').textContent = getShareUrl(slug || 'tidak-ditemukan');
    return;
  }

  activeDownloadId = f.id;
  card.classList.remove('hidden');
  notFound.classList.add('hidden');

  const shareUrl = getShareUrl(f.slug);
  document.getElementById('simulatedAddressBar').textContent = shareUrl;
  document.getElementById('dlShareInput').value = shareUrl;
  document.getElementById('dlFileName').textContent = f.name;
  document.getElementById('dlFileBadge').textContent = f.ext;
  document.getElementById('dlUploadTime').textContent = timeAgo(f.uploadedAt);
  document.getElementById('dlBtnSize').textContent = formatBytes(f.size);
  document.getElementById('dlMetaSize').textContent = formatBytes(f.size);
  document.getElementById('dlMetaDownloads').textContent = `${f.downloads} kali`;

  const previewArea = document.getElementById('downloadPreviewArea');
  if (f.isImage && f.previewUrl) {
    previewArea.className = 'w-full min-h-[220px] sm:min-h-[300px] max-h-[420px] flex items-center justify-center border-b border-white/10 p-4 dark-checker overflow-hidden';
    previewArea.innerHTML = `<img src="${f.previewUrl}" alt="${escapeHtml(f.name)}" class="max-w-full max-h-[380px] h-auto rounded-2xl shadow-2xl border border-white/10 object-contain" />`;
  } else {
    const iconInfo = getFileIconInfo(f.ext);
    previewArea.className = 'w-full py-12 sm:py-16 flex flex-col items-center justify-center border-b border-white/10 bg-black/25 px-4';
    previewArea.innerHTML = `
      <div class="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl ${iconInfo.bg} ${iconInfo.text} flex items-center justify-center shadow-2xl mb-3">
        <i data-lucide="${iconInfo.icon}" class="w-12 h-12 sm:w-14 sm:h-14"></i>
      </div>
      <span class="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-zinc-200 text-xs font-bold tracking-wider">${escapeHtml(f.ext)} FILE</span>
    `;
  }
  lucide.createIcons({ root: previewArea });
}

// ---------- Events ----------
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
document.getElementById('btnSeeAllFiles').addEventListener('click', () => switchView('files'));
document.getElementById('btnGoUploadFromFiles').addEventListener('click', () => switchView('upload'));
document.getElementById('btnBackFromDownload').addEventListener('click', () => switchView('upload'));
document.getElementById('btnNotFoundHome').addEventListener('click', () => switchView('upload'));

document.getElementById('btnCopySuccessLink').addEventListener('click', () => {
  const f = files.find(item => item.id === lastUploadedId);
  if (f) copyText(getShareUrl(f.slug));
});

document.getElementById('btnSaveSlug').addEventListener('click', () => {
  const f = files.find(item => item.id === lastUploadedId);
  if (!f) return;
  const raw = document.getElementById('renameSlugInput').value;
  const clean = uniqueSlug(slugify(raw + '.tmp'), f.id);
  f.slug = clean;
  document.getElementById('renameSlugInput').value = clean;
  document.getElementById('generatedLinkText').textContent = getShareUrl(clean);
  renderRecentFiles();
  showToast('Nama link diperbarui!');
});

document.getElementById('btnOpenUploadedPage').addEventListener('click', () => {
  const f = files.find(item => item.id === lastUploadedId);
  if (f) switchView('download', f.slug);
});

document.getElementById('btnUploadAnother').addEventListener('click', () => {
  document.getElementById('uploadSuccessBox').classList.add('hidden');
  fileInput.click();
});

document.getElementById('btnDownloadFile').addEventListener('click', () => {
  const f = files.find(item => item.id === activeDownloadId);
  if (!f) return;
  f.downloads += 1;
  document.getElementById('dlMetaDownloads').textContent = `${f.downloads} kali`;

  const a = document.createElement('a');
  a.href = f.downloadUrl;
  a.download = f.name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  showToast(`Mengunduh ${f.name}...`, 'success');
});

document.getElementById('btnCopyDlShare').addEventListener('click', () => {
  const f = files.find(item => item.id === activeDownloadId);
  if (f) copyText(getShareUrl(f.slug));
});

document.getElementById('btnCopyDownloadBarLink').addEventListener('click', () => {
  const f = files.find(item => item.id === activeDownloadId);
  if (f) copyText(getShareUrl(f.slug));
});

document.getElementById('searchFilesInput').addEventListener('input', renderAllFiles);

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

// Restore URL dari 404.html saat dihosting di GitHub Pages
try {
  const savedRedirect = sessionStorage.getItem('zamz_redirect');
  if (savedRedirect) {
    sessionStorage.removeItem('zamz_redirect');
    history.replaceState(null, '', savedRedirect);
  }
} catch (e) {}

// Init
document.getElementById('fileCountBadge').textContent = files.length;
syncFromUrl();
lucide.createIcons();
