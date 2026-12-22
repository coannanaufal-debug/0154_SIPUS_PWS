/*
 * app.js — logika frontend SIPUS (perpustakaan sekolah).
 * Vanilla JS tanpa build. Semua teks antarmuka memakai bahasa Indonesia.
 */

'use strict';

/* ===== Konstanta dan keadaan ===== */

// Base API mengikuti origin yang sama dengan halaman (disajikan di /web/).
const API = new URL('/api', location.origin).toString().replace(/\/$/, '');

const KEY = {
  access: 'sipus.accessToken',
  refresh: 'sipus.refreshToken',
  user: 'sipus.user',
};

// Akun demo sesuai seeder, dipakai untuk mengisi formulir masuk dengan sekali klik.
const DEMO = [
  { role: 'Admin', email: 'admin@sipus.test', password: 'Admin123!' },
  { role: 'Petugas', email: 'petugas@sipus.test', password: 'Petugas123!' },
  { role: 'Siswa', email: 'siswa@sipus.test', password: 'Siswa123!' },
];

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const state = {
  user: null,
  page: 'dashboard',
  catalog: {
    search: '',
    category_id: '',
    available: false,
    sort: 'created_at',
    order: 'desc',
    page: 1,
    limit: 12,
  },
  categoriesCache: null,
  authorsCache: null,
  booksById: {},
  docFilled: false,
  searchTimer: null,
  chat: {
    messages: [],
    busy: false,
    loaded: false,
  },
};

/* ===== Pembantu umum ===== */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

// Bangun elemen dari teks saja, sehingga data API tidak pernah menjadi HTML.
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.keys(attrs).forEach((key) => {
    const value = attrs[key];
    if (value === null || value === undefined || value === false) return;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'style' && typeof value === 'object') Object.assign(node.style, value);
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (['value', 'checked', 'disabled', 'placeholder'].includes(key)) node[key] = value;
    else node.setAttribute(key, value);
  });
  children.flat(Infinity).forEach((child) => {
    if (child === null || child === undefined || child === false) return;
    node.appendChild(child.nodeType ? child : document.createTextNode(String(child)));
  });
  return node;
}

function clear(node) {
  if (!node) return;
  while (node.firstChild) node.removeChild(node.firstChild);
}

function onClick(selector, handler) {
  const node = $(selector);
  if (node) node.addEventListener('click', handler);
}

function qs(params) {
  const u = new URLSearchParams();
  Object.keys(params).forEach((key) => {
    const value = params[key];
    if (value === '' || value === null || value === undefined || value === false) return;
    u.set(key, value);
  });
  const text = u.toString();
  return text ? '?' + text : '';
}

// Respons API kadang membungkus data, kadang tidak; ini menjaga rendering tetap aman.
function dataOf(payload) {
  if (!payload) return null;
  return payload.data !== undefined ? payload.data : payload;
}

function listOf(payload) {
  const data = dataOf(payload);
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.rows)) return data.rows;
  if (data && Array.isArray(data.data)) return data.data;
  return [];
}

function pageOf(payload) {
  return (payload && payload.pagination) || {};
}

function isAdmin() {
  return !!state.user && state.user.role === 'admin';
}

function isStaf() {
  return !!state.user && (state.user.role === 'admin' || state.user.role === 'petugas');
}

function formatRupiah(value) {
  const number = Number(value) || 0;
  return 'Rp' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(number);
}

function formatTanggal(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.getDate() + ' ' + BULAN[date.getMonth()] + ' ' + date.getFullYear();
}

function todayISO() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function statusLabel(status) {
  const map = {
    borrowed: 'Dipinjam',
    returned: 'Dikembalikan',
    overdue: 'Terlambat',
    lost: 'Hilang',
    unpaid: 'Belum bayar',
    partial: 'Sebagian',
    paid: 'Lunas',
    waiting: 'Menunggu',
    ready: 'Siap diambil',
    fulfilled: 'Selesai',
    cancelled: 'Dibatalkan',
    active: 'Aktif',
    inactive: 'Nonaktif',
    admin: 'Admin',
    petugas: 'Petugas',
    siswa: 'Siswa',
  };
  return map[status] || status || '-';
}

function statusKind(status) {
  if (['returned', 'paid', 'fulfilled', 'ready', 'active'].includes(status)) return 'ok';
  if (['borrowed', 'partial', 'waiting'].includes(status)) return 'warn';
  if (['overdue', 'lost', 'unpaid'].includes(status)) return 'danger';
  return 'neutral';
}

function badge(label, kind = 'neutral') {
  return el('span', { class: 'badge badge--' + kind }, label);
}

function skeleton(mount, count = 4) {
  if (!mount) return;
  clear(mount);
  for (let i = 0; i < count; i += 1) {
    const block = el('div', { class: 'skeleton' });
    block.style.minHeight = '18px';
    mount.appendChild(block);
  }
}

function empty(mount, message) {
  if (!mount) return;
  clear(mount);
  mount.appendChild(el('div', { class: 'empty-state' }, message));
}

// #book-table dan #user-table adalah <tbody>, jadi isinya harus <tr>/<td>.
function tableSkeleton(tbody, columns) {
  if (!tbody) return;
  clear(tbody);
  const block = el('div', { class: 'skeleton' });
  block.style.minHeight = '18px';
  const cell = el('td', { colspan: columns }, block);
  tbody.appendChild(el('tr', {}, cell));
}

function tableEmpty(tbody, message, columns) {
  if (!tbody) return;
  clear(tbody);
  const cell = el('td', { colspan: columns }, el('div', { class: 'empty-state' }, message));
  tbody.appendChild(el('tr', {}, cell));
}

function toast(message, type = 'info') {
  const container = $('#toast-container');
  if (!container) return;
  const node = el('div', { class: 'toast toast--' + type });
  node.appendChild(el('span', { class: 'toast__message' }, message));
  const close = el('button', { class: 'toast__close', type: 'button', 'aria-label': 'Tutup notifikasi' }, '×');
  close.addEventListener('click', () => node.remove());
  node.appendChild(close);
  container.appendChild(node);
  window.setTimeout(() => {
    node.classList.add('hidden');
    node.hidden = true;
    window.setTimeout(() => node.remove(), 250);
  }, 4000);
}

function showError(error) {
  let message = (error && error.message) || 'Terjadi kesalahan';
  const details = error && error.details;
  if (Array.isArray(details) && details.length) {
    message += ' — ' + details
      .map((item) => (item.message ? (item.field ? item.field + ': ' + item.message : item.message) : String(item)))
      .join('; ');
  }
  toast(message, 'error');
}

// Simpan node asli agar label berisi file input tidak rusak saat spinner dimatikan.
const loadingNodes = new WeakMap();

function setLoading(node, active) {
  if (!node) return;
  if (active) {
    if (node.dataset.loading === '1') return;
    node.dataset.loading = '1';
    loadingNodes.set(node, Array.from(node.childNodes));
    if ('disabled' in node) node.disabled = true;
    clear(node);
    node.appendChild(el('span', { class: 'spinner' }));
    node.appendChild(document.createTextNode(' Memproses...'));
  } else {
    if (node.dataset.loading !== '1') return;
    node.dataset.loading = '0';
    if ('disabled' in node) node.disabled = false;
    clear(node);
    (loadingNodes.get(node) || []).forEach((child) => node.appendChild(child));
    loadingNodes.delete(node);
  }
}

/* ===== Formulir dan modal ===== */

function field(labelText, control, hint) {
  const wrap = el('div', { class: 'field' });
  wrap.appendChild(el('label', {}, labelText));
  wrap.appendChild(control);
  if (hint) wrap.appendChild(el('small', {}, hint));
  return wrap;
}

function makeInput(name, labelText, options = {}) {
  const tag = options.tag || 'input';
  const attrs = { 'data-field': name };
  if (tag !== 'select' && tag !== 'textarea') attrs.type = options.type || 'text';
  if (options.placeholder) attrs.placeholder = options.placeholder;
  if (options.required) attrs.required = true;
  if (options.min !== undefined) attrs.min = options.min;
  if (options.max !== undefined) attrs.max = options.max;
  if (options.step !== undefined) attrs.step = options.step;
  if (tag === 'input') attrs.value = options.value === undefined || options.value === null ? '' : options.value;
  const control = el(tag, attrs);

  if (tag === 'select') {
    (options.options || []).forEach((item) => {
      control.appendChild(el('option', { value: item.value }, item.label));
    });
    if (options.value !== undefined && options.value !== null) control.value = String(options.value);
  } else if (tag === 'textarea') {
    control.value = options.value || '';
  }
  return field(labelText, control, options.hint);
}

function collectForm(root) {
  const result = {};
  $$('[data-field]', root).forEach((node) => {
    const key = node.dataset.field;
    if (node.type === 'checkbox') result[key] = node.checked;
    else result[key] = typeof node.value === 'string' ? node.value.trim() : node.value;
  });
  return result;
}

let modalCleanup = null;

function closeModal() {
  if (modalCleanup) {
    modalCleanup();
    modalCleanup = null;
  }
  const root = $('#modal-root');
  if (root) clear(root);
}

function openModal(title, bodyNode, onSubmit, submitLabel = 'Simpan') {
  closeModal();
  const root = $('#modal-root');
  if (!root) return null;

  const backdrop = el('div', { class: 'modal-backdrop' });
  const modal = el('div', { class: 'modal' });
  const closeButton = el('button', { class: 'btn btn--ghost btn--sm', type: 'button' }, 'Tutup');
  const header = el('div', { class: 'modal__header' }, el('h2', {}, title), closeButton);
  const body = el('div', { class: 'modal__body' });
  body.appendChild(bodyNode);
  const cancel = el('button', { class: 'btn btn--ghost', type: 'button' }, 'Batal');
  const submit = el('button', { class: 'btn btn--primary', type: 'button' }, submitLabel);
  const footer = el('div', { class: 'modal__footer' }, cancel, submit);

  modal.appendChild(header);
  modal.appendChild(body);
  modal.appendChild(footer);
  backdrop.appendChild(modal);
  root.appendChild(backdrop);

  const onKey = (event) => {
    if (event.key === 'Escape') closeModal();
  };
  document.addEventListener('keydown', onKey);
  closeButton.addEventListener('click', closeModal);
  cancel.addEventListener('click', closeModal);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) closeModal();
  });
  submit.addEventListener('click', async () => {
    if (!onSubmit) {
      closeModal();
      return;
    }
    setLoading(submit, true);
    try {
      const keepOpen = (await onSubmit(submit)) === false;
      if (!keepOpen) closeModal();
    } catch (error) {
      showError(error);
    } finally {
      setLoading(submit, false);
    }
  });

  modalCleanup = () => document.removeEventListener('keydown', onKey);
  const first = $('input, select, textarea', body);
  if (first) first.focus();
  return { body, submit, close: closeModal };
}

function confirmAction(title, message, onYes) {
  const dialog = openModal(title, el('p', {}, message), async () => {
    await onYes();
  }, 'Ya, lanjutkan');
  if (dialog) dialog.submit.className = 'btn btn--danger';
}

/* ===== Jaringan dan sesi ===== */

// Satu attempt refresh saja; token lama diputar sehingga tidak boleh dipakai ulang.
async function tryRefresh() {
  const refreshToken = localStorage.getItem(KEY.refresh);
  if (!refreshToken) return false;
  try {
    const response = await fetch(API + '/auth/refresh-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!response.ok) return false;
    const payload = await response.json();
    if (!payload.success || !payload.data || !payload.data.accessToken) return false;
    localStorage.setItem(KEY.access, payload.data.accessToken);
    if (payload.data.refreshToken) localStorage.setItem(KEY.refresh, payload.data.refreshToken);
    return true;
  } catch (_) {
    return false;
  }
}

async function api(path, options = {}, retried = false) {
  const { method = 'GET', body, form = false } = options;
  const headers = {};
  const token = localStorage.getItem(KEY.access);
  if (token) headers.Authorization = 'Bearer ' + token;

  const init = { method, headers };
  if (body !== undefined && body !== null) {
    if (form) {
      init.body = body; // FormData: Content-Type diatur browser agar boundary benar.
    } else {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
  }

  let response;
  try {
    response = await fetch(API + path, init);
  } catch (_) {
    const error = new Error('Tidak dapat terhubung ke server');
    error.status = 0;
    throw error;
  }

  let payload = {};
  try {
    payload = await response.json();
  } catch (_) {
    // Respons bukan JSON; pesan default tetap dipakai di bawah.
  }

  const isAuthCall = path.indexOf('/auth/login') !== -1 || path.indexOf('/auth/register') !== -1;
  if (response.status === 401 && !retried && !isAuthCall && path !== '/auth/refresh-token') {
    if (await tryRefresh()) return api(path, options, true);
    clearSession();
    showAuth();
    const error = new Error(payload.message || 'Sesi berakhir. Silakan masuk lagi.');
    error.status = 401;
    error.details = payload.details;
    throw error;
  }

  if (!response.ok || payload.success === false) {
    const error = new Error(payload.message || 'Permintaan gagal (' + response.status + ')');
    error.status = response.status;
    error.details = payload.details;
    throw error;
  }
  return payload;
}

function saveSession(data) {
  if (!data) return;
  if (data.accessToken) localStorage.setItem(KEY.access, data.accessToken);
  if (data.refreshToken) localStorage.setItem(KEY.refresh, data.refreshToken);
  const user = data.user || state.user;
  if (user) {
    state.user = user;
    localStorage.setItem(KEY.user, JSON.stringify(user));
  }
}

function clearSession() {
  localStorage.removeItem(KEY.access);
  localStorage.removeItem(KEY.refresh);
  localStorage.removeItem(KEY.user);
  state.user = null;
}

function showAuth() {
  const auth = $('#auth-view');
  const app = $('#app-view');
  if (auth) auth.hidden = false;
  if (app) app.hidden = true;
}

function showApp() {
  const auth = $('#auth-view');
  const app = $('#app-view');
  if (auth) auth.hidden = true;
  if (app) app.hidden = false;
  const chip = $('#user-chip');
  if (chip) {
    clear(chip);
    chip.appendChild(el('span', {}, (state.user && state.user.name) || 'Pengguna'));
    chip.appendChild(el('span', {}, ' (' + statusLabel(state.user && state.user.role) + ')'));
  }
  applyRoleGating();
  navigate('dashboard');
}

function applyRoleGating() {
  const stafOnly = ['kelola-buku', 'kelola-penulis'];
  const adminOnly = ['kelola-pengguna'];
  const staf = isStaf();
  const admin = isAdmin();

  $$('[data-nav]').forEach((link) => {
    const value = link.dataset.nav;
    const hide = (!staf && (stafOnly.includes(value) || adminOnly.includes(value))) || (!admin && adminOnly.includes(value));
    link.hidden = hide;
    link.classList.toggle('hidden', hide);
  });

  const gate = (selector, allowed) => {
    const node = $(selector);
    if (!node) return;
    node.hidden = !allowed;
    node.classList.toggle('hidden', !allowed);
  };
  gate('#add-book-btn', staf);
  gate('#add-user-btn', admin);
  gate('#add-author-btn', staf);
  gate('#add-category-btn', staf);
}

/* ===== Navigasi dan laci sidebar ===== */

let sidebarOverlay = null;

function ensureOverlay() {
  if (sidebarOverlay && sidebarOverlay.isConnected) return sidebarOverlay;
  sidebarOverlay = $('#nav-overlay') || $('#sidebar-overlay') || $('.sidebar-overlay');
  if (!sidebarOverlay) {
    sidebarOverlay = el('div', { class: 'nav-overlay' });
    document.body.appendChild(sidebarOverlay);
  }
  sidebarOverlay.addEventListener('click', () => setSidebar(false));
  return sidebarOverlay;
}

function setSidebar(open) {
  const sidebar = $('#sidebar');
  if (sidebar) sidebar.classList.toggle('open', !!open);
  const overlay = ensureOverlay();
  if (overlay) {
    // CSS membuka sidebar lewat selector :has(.nav-overlay:not([hidden])).
    overlay.hidden = !open;
    overlay.classList.toggle('open', !!open);
  }
}

function navigate(page) {
  const halaman = [
    'dashboard', 'katalog', 'peminjaman', 'denda', 'antrean',
    'kelola-buku', 'kelola-pengguna', 'kelola-penulis', 'chat', 'dokumentasi',
  ];
  const target = halaman.includes(page) ? page : 'dashboard';
  state.page = target;

  $$('[id^="page-"]').forEach((section) => {
    section.hidden = section.id !== 'page-' + target;
  });
  $$('[data-nav]').forEach((link) => {
    link.classList.toggle('is-active', link.dataset.nav === target);
  });
  setSidebar(false);

  const loaders = {
    dashboard: loadDashboard,
    katalog: loadKatalog,
    peminjaman: loadPeminjaman,
    denda: loadDenda,
    antrean: loadAntrean,
    'kelola-buku': loadKelolaBuku,
    'kelola-pengguna': loadKelolaPengguna,
    'kelola-penulis': () => Promise.all([loadKelolaPenulis(), loadKelolaKategori()]),
    chat: loadChat,
    dokumentasi: loadDokumentasi,
  };
  const loader = loaders[target];
  if (loader) Promise.resolve().then(loader).catch(showError);
}

/* ===== Maskulasi dan gambar ===== */

function coverNode(book, initial = '?') {
  const wrap = el('div', { class: 'book-cover' });
  const path = book && book.cover_path;
  const fallback = () => {
    clear(wrap);
    wrap.classList.add('book-cover--empty');
    wrap.appendChild(el('span', {}, String((book && book.title) || initial).charAt(0).toUpperCase()));
  };
  if (path) {
    const image = el('img', { src: location.origin + path, alt: (book && book.title) || 'Cover buku' });
    image.style.cssText = 'display:block;width:100%;height:100%;object-fit:cover;';
    image.addEventListener('error', fallback);
    wrap.appendChild(image);
  } else {
    fallback();
  }
  return wrap;
}

/* ===== Dasbor ===== */

async function loadDashboard() {
  const cards = $('#dashboard-cards');
  const recent = $('#recent-loans');
  if (!cards || !recent) return;
  skeleton(cards, 4);
  skeleton(recent, 3);

  try {
    // Limit 1 cukup karena yang dipakai hanya angka total dari pagination.
    const jobs = [
      api('/books?limit=1'),
      api('/loans?status=borrowed&limit=1'),
      api('/fines?status=unpaid&limit=1'),
      api('/reservations?limit=1'),
    ];
    if (isAdmin()) jobs.push(api('/users?limit=1'));
    const results = await Promise.all(jobs.map((job) => job.catch(() => null)));

    const definitions = [
      { label: 'Total buku', value: pageOf(results[0]).total || 0 },
      { label: 'Sedang dipinjam', value: pageOf(results[1]).total || 0 },
      { label: 'Denda belum lunas', value: pageOf(results[2]).total || 0 },
      { label: 'Antrean buku', value: pageOf(results[3]).total || 0 },
    ];
    if (isAdmin()) definitions.push({ label: 'Total pengguna', value: pageOf(results[4]).total || 0 });

    clear(cards);
    definitions.forEach((item) => {
      cards.appendChild(el('article', { class: 'stat-card' },
        el('span', { class: 'stat-card__label' }, item.label),
        el('span', { class: 'stat-card__value' }, String(item.value)),
        el('span', { class: 'stat-card__meta' }, 'Data terkini')));
    });

    const res = await api('/loans?limit=3').catch(() => null);
    const rows = listOf(res);
    if (!rows.length) {
      empty(recent, 'Belum ada peminjaman.');
      return;
    }
    clear(recent);
    rows.forEach((loan) => {
      const book = loan.book || {};
      const member = loan.member || {};
      const item = el('div', { class: 'list-item' });
      const main = el('div', { class: 'list-item__main' });
      main.appendChild(el('p', { class: 'list-item__title' }, book.title || 'Buku'));
      main.appendChild(el('div', { class: 'list-item__meta' }, 'Peminjam: ' + (member.name || '-')));
      main.appendChild(el('div', { class: 'list-item__meta' }, 'Jatuh tempo: ' + formatTanggal(loan.due_date)));
      item.appendChild(main);
      const actions = el('div', { class: 'list-item__actions' });
      actions.appendChild(badge(statusLabel(loan.status), statusKind(loan.status)));
      item.appendChild(actions);
      recent.appendChild(item);
    });
  } catch (error) {
    showError(error);
    empty(cards, 'Gagal memuat ringkasan.');
    empty(recent, 'Gagal memuat peminjaman.');
  }
}

/* ===== Katalog ===== */

function readAvailable() {
  const node = $('#filter-available');
  if (!node) return false;
  if (node.type === 'checkbox') return node.checked;
  // Opsi HTML memakai nilai "available" / "unavailable".
  return node.value === 'available' || node.value === 'true';
}

function parseSort(value) {
  // Opsi HTML: title, newest, popular — semua diterjemahkan ke kolom yang diizinkan API.
  const map = {
    title: { sort: 'title', order: 'asc' },
    newest: { sort: 'created_at', order: 'desc' },
    popular: { sort: 'stock_available', order: 'desc' },
  };
  if (map[value]) return map[value];
  if (!value) return { sort: 'created_at', order: 'desc' };
  if (value.indexOf(':') !== -1) {
    const parts = value.split(':');
    return { sort: parts[0], order: parts[1] === 'asc' ? 'asc' : 'desc' };
  }
  if (value.endsWith('_asc')) return { sort: value.slice(0, -4), order: 'asc' };
  if (value.endsWith('_desc')) return { sort: value.slice(0, -5), order: 'desc' };
  return { sort: value, order: state.catalog.order };
}

// Filter boleh memakai label Indonesia; API memakai status bahasa Inggris.
function normalizeStatus(value) {
  const map = {
    active: 'borrowed',
    dipinjam: 'borrowed',
    dikembalikan: 'returned',
    terlambat: 'overdue',
    hilang: 'lost',
    'belum bayar': 'unpaid',
    lunas: 'paid',
    menunggu: 'waiting',
    siap: 'ready',
    selesai: 'fulfilled',
    dibatalkan: 'cancelled',
  };
  return map[value] || value;
}

async function loadCategoriesIntoFilter() {
  const select = $('#filter-category');
  if (!select) return;
  let categories = state.categoriesCache;
  if (!categories) {
    try {
      categories = listOf(await api('/categories?limit=100'));
      state.categoriesCache = categories;
    } catch (_) {
      categories = [];
    }
  }
  clear(select);
  select.appendChild(el('option', { value: '' }, 'Semua kategori'));
  categories.forEach((category) => {
    select.appendChild(el('option', { value: category.id }, category.name || '-'));
  });
  if (state.catalog.category_id) select.value = String(state.catalog.category_id);
}

async function loadKatalog() {
  const detail = $('#book-detail');
  if (detail) detail.hidden = true;
  await loadCategoriesIntoFilter();
  await fetchBooks();
}

async function fetchBooks() {
  const grid = $('#book-grid');
  if (!grid) return;
  skeleton(grid, 6);

  const filter = state.catalog;
  const params = {
    search: filter.search,
    category_id: filter.category_id,
    available: filter.available ? 'true' : '',
    sort: filter.sort,
    order: filter.order,
    page: filter.page,
    limit: filter.limit,
  };

  try {
    const res = await api('/books' + qs(params));
    const books = listOf(res);
    if (!books.length) {
      empty(grid, 'Buku tidak ditemukan.');
      renderPagination(pageOf(res));
      return;
    }
    clear(grid);
    books.forEach((book) => grid.appendChild(bookCard(book)));
    renderPagination(pageOf(res));
  } catch (error) {
    showError(error);
    empty(grid, 'Gagal memuat daftar buku.');
  }
}

function bookCard(book) {
  const card = el('article', { class: 'book-card', 'data-id': book.id, tabindex: '0' });
  card.appendChild(coverNode(book));
  const body = el('div', { class: 'book-card__body' });
  body.appendChild(el('h3', { class: 'book-card__title' }, book.title || 'Tanpa judul'));
  body.appendChild(el('div', { class: 'book-card__meta' }, (book.author && book.author.name) || 'Penulis tidak diketahui'));
  body.appendChild(el('div', { class: 'book-card__meta' }, (book.category && book.category.name) || '-'));
  const stock = Number(book.stock_available) || 0;
  const footer = el('div', { class: 'book-card__footer' });
  footer.appendChild(badge(stock > 0 ? 'Stok ' + stock : 'Stok habis', stock > 0 ? 'ok' : 'warn'));
  body.appendChild(footer);
  card.appendChild(body);
  return card;
}

function pageButton(label, page, disabled, active) {
  const button = el('button', {
    class: 'btn btn--sm' + (active ? ' is-active' : ''),
    type: 'button',
    'data-page': page,
  }, label);
  if (disabled) button.disabled = true;
  return button;
}

function renderPagination(pagination) {
  const mount = $('#pagination');
  if (!mount) return;
  clear(mount);
  const total = Number(pagination.total_pages) || 0;
  const current = Number(pagination.page) || state.catalog.page;
  if (total <= 1) return;

  mount.appendChild(pageButton('Sebelumnya', current - 1, current <= 1, false));
  for (let i = 1; i <= total; i += 1) {
    const jauh = total > 7 && i > 2 && i < total - 1 && Math.abs(i - current) > 1;
    if (jauh) continue;
    mount.appendChild(pageButton(String(i), i, false, i === current));
  }
  mount.appendChild(pageButton('Berikutnya', current + 1, current >= total, false));
}

async function openBookDetail(id) {
  const mount = $('#book-detail');
  if (!mount) return;
  mount.hidden = false;
  skeleton(mount, 5);

  try {
    const [bookRes, summaryRes, reviewRes] = await Promise.all([
      api('/books/' + encodeURIComponent(id)),
      api('/reviews/summary/' + encodeURIComponent(id)),
      api('/reviews?book_id=' + encodeURIComponent(id) + '&limit=20'),
    ]);
    const book = dataOf(bookRes) || {};
    const summary = dataOf(summaryRes) || {};
    const reviews = listOf(reviewRes);

    clear(mount);
    // Elemen berikutnya dibuat lewat full() supaya tidak bertabrakan dengan grid dua kolom.
    const full = (node) => {
      node.style.gridColumn = '1 / -1';
      mount.appendChild(node);
      return node;
    };
    mount.appendChild(coverNode(book));

    const info = el('div', {});
    info.appendChild(el('h2', {}, book.title || 'Buku'));
    info.appendChild(el('p', {}, 'Penulis: ' + ((book.author && book.author.name) || '-')));
    info.appendChild(el('p', {}, 'Kategori: ' + ((book.category && book.category.name) || '-')));
    info.appendChild(el('p', {}, 'Penerbit: ' + (book.publisher || '-') + ' · Tahun: ' + (book.publish_year || '-')));
    info.appendChild(el('p', {}, 'ISBN: ' + (book.isbn || '-') + ' · Rak: ' + (book.shelf_code || '-')));
    const stock = Number(book.stock_available) || 0;
    info.appendChild(badge(stock > 0 ? 'Tersedia ' + stock : 'Stok habis', stock > 0 ? 'ok' : 'warn'));

    const average = Number(summary.average_rating) || 0;
    const totalReview = Number(summary.total_reviews) || 0;
    const ratingBox = el('div', { class: 'card' });
    ratingBox.appendChild(el('div', {}, 'Rating: ' + average.toFixed(2) + ' dari 5 (' + totalReview + ' ulasan)'));
    const rounded = Math.round(average);
    ratingBox.appendChild(el('div', { class: 'stars' }, '★'.repeat(rounded) + '☆'.repeat(5 - rounded)));
    const distribution = summary.distribution || {};
    for (let star = 5; star >= 1; star -= 1) {
      const amount = Number(distribution[star]) || 0;
      const row = el('div', {});
      row.appendChild(el('span', {}, star + ' bintang · ' + amount + ' ulasan'));
      const track = el('div', { class: 'rating-bar' });
      const fill = el('div', { class: 'rating-bar__fill' });
      fill.style.width = (totalReview ? Math.round((amount / totalReview) * 100) : 0) + '%';
      track.appendChild(fill);
      row.appendChild(track);
      ratingBox.appendChild(row);
    }
    info.appendChild(ratingBox);

    const actions = el('div', { class: 'list-item__actions' });
    actions.appendChild(el('button', {
      class: 'btn btn--sm btn--ghost',
      type: 'button',
      'data-action': 'back',
    }, 'Kembali ke katalog'));
    if (stock > 0) {
      actions.appendChild(el('button', { class: 'btn btn--primary', type: 'button', 'data-action': 'pinjam', 'data-id': book.id }, 'Pinjam'));
    } else {
      actions.appendChild(el('button', { class: 'btn btn--primary', type: 'button', 'data-action': 'antrean', 'data-id': book.id }, 'Masuk antrean'));
    }
    info.appendChild(actions);
    mount.appendChild(info);

    full(el('h3', {}, 'Sinopsis'));
    full(el('p', {}, book.synopsis || 'Belum ada sinopsis.'));

    if (state.user) {
      const form = el('form', {});
      form.appendChild(el('label', {}, 'Beri ulasan'));
      const ratingSelect = el('select', { 'data-field': 'rating' });
      for (let star = 5; star >= 1; star -= 1) {
        ratingSelect.appendChild(el('option', { value: star }, star + ' bintang'));
      }
      form.appendChild(ratingSelect);
      const comment = el('textarea', { 'data-field': 'comment', placeholder: 'Tulis komentar (opsional)' });
      form.appendChild(comment);
      const submit = el('button', { class: 'btn btn--primary btn--sm', type: 'submit' }, 'Kirim ulasan');
      form.appendChild(submit);
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        setLoading(submit, true);
        try {
          await api('/reviews', {
            method: 'POST',
            body: {
              book_id: Number(book.id),
              rating: Number(ratingSelect.value),
              comment: comment.value.trim(),
            },
          });
          toast('Ulasan berhasil ditambahkan', 'success');
          openBookDetail(book.id);
          fetchBooks();
        } catch (error) {
          showError(error);
        } finally {
          setLoading(submit, false);
        }
      });
      full(form);
    }

    full(el('h3', {}, 'Ulasan pembaca'));
    if (!reviews.length) {
      full(el('div', { class: 'empty-state' }, 'Belum ada ulasan.'));
    } else {
      reviews.forEach((review) => {
        const item = el('div', { class: 'list-item' });
        const value = Number(review.rating) || 0;
        const main = el('div', { class: 'list-item__main' });
        main.appendChild(el('div', { class: 'stars' }, '★'.repeat(value) + '☆'.repeat(5 - value)));
        main.appendChild(el('div', { class: 'list-item__meta' }, ((review.member && review.member.name) || 'Pembaca') + ' · ' + formatTanggal(review.created_at)));
        main.appendChild(el('p', {}, review.comment || ''));
        item.appendChild(main);
        full(item);
      });
    }
  } catch (error) {
    showError(error);
    clear(mount);
    mount.appendChild(el('div', { class: 'empty-state' }, 'Gagal memuat detail buku.'));
  }
}

/* ===== Peminjaman ===== */

async function getBooksForSelect() {
  try {
    return listOf(await api('/books?limit=100'));
  } catch (_) {
    return [];
  }
}

async function ensureLoanStaffForm() {
  if (!isStaf()) return;
  const list = $('#loan-list');
  if (!list || !list.parentElement || $('[data-staff-form]', list.parentElement)) return;

  const wrap = el('div', { class: 'card', 'data-staff-form': '1' });
  wrap.appendChild(el('strong', {}, 'Pinjam untuk siswa'));
  const form = el('form', {});
  const userWrapper = makeInput('user_id', 'ID siswa', { type: 'number', required: true, placeholder: 'Masukkan ID siswa' });
  const bookWrapper = makeInput('book_id', 'Buku', {
    tag: 'select',
    required: true,
    options: [{ value: '', label: 'Pilih buku' }],
  });
  form.appendChild(el('div', { class: 'form-grid' }, userWrapper, bookWrapper));
  const submit = el('button', { class: 'btn btn--primary btn--sm', type: 'submit' }, 'Pinjamkan');
  form.appendChild(submit);

  const userIdInput = $('[data-field="user_id"]', userWrapper);
  const bookSelect = $('select', bookWrapper);
  if (isAdmin()) {
    const dataList = el('datalist', { id: 'loan-user-options' });
    userIdInput.setAttribute('list', 'loan-user-options');
    wrap.appendChild(dataList);
    api('/users?role=siswa&limit=100').then((res) => {
      listOf(res).forEach((user) => dataList.appendChild(el('option', { value: user.id }, user.name || '')));
    }).catch(() => {});
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setLoading(submit, true);
    try {
      await api('/loans', {
        method: 'POST',
        body: { book_id: Number(bookSelect.value), user_id: Number(userIdInput.value) },
      });
      toast('Buku berhasil dipinjamkan', 'success');
      loadPeminjaman();
    } catch (error) {
      showError(error);
    } finally {
      setLoading(submit, false);
    }
  });

  wrap.appendChild(form);
  list.parentElement.insertBefore(wrap, list);

  const books = await getBooksForSelect();
  books.forEach((book) => bookSelect.appendChild(el('option', { value: book.id }, book.title || '-')));
}

async function loadPeminjaman() {
  const list = $('#loan-list');
  if (!list) return;
  await ensureLoanStaffForm();

  const filter = $('#loan-status-filter');
  const status = filter ? normalizeStatus(filter.value) : '';
  skeleton(list, 4);
  try {
    const res = await api('/loans?limit=100' + (status ? '&status=' + encodeURIComponent(status) : ''));
    const rows = listOf(res);
    if (!rows.length) {
      empty(list, 'Tidak ada peminjaman.');
      return;
    }
    clear(list);
    rows.forEach((loan) => list.appendChild(loanRow(loan)));
  } catch (error) {
    showError(error);
    empty(list, 'Gagal memuat peminjaman.');
  }
}

function loanRow(loan) {
  const row = el('div', { class: 'list-item', 'data-id': loan.id });
  const book = loan.book || {};
  const member = loan.member || {};
  const officer = loan.officer || {};
  const aktif = loan.status === 'borrowed' || loan.status === 'overdue';
  const terlambat = aktif && loan.due_date && String(loan.due_date) < todayISO();
  if (terlambat) row.style.borderLeft = '4px solid var(--color-danger)';

  const main = el('div', { class: 'list-item__main' });
  main.appendChild(el('p', { class: 'list-item__title' }, book.title || 'Buku'));
  main.appendChild(el('div', { class: 'list-item__meta' }, 'Peminjam: ' + (member.name || '-')));
  main.appendChild(el('div', { class: 'list-item__meta' }, 'Dipinjam: ' + formatTanggal(loan.loan_date) + ' · Jatuh tempo: ' + formatTanggal(loan.due_date)));
  main.appendChild(el('div', { class: 'list-item__meta' }, 'Petugas: ' + (officer.name || '-')));
  if (loan.notes) main.appendChild(el('p', {}, 'Catatan: ' + loan.notes));
  row.appendChild(main);

  const actions = el('div', { class: 'list-item__actions' });
  actions.appendChild(badge(statusLabel(loan.status), statusKind(loan.status)));
  if (terlambat) actions.appendChild(badge('Terlambat', 'danger'));
  if (aktif) {
    actions.appendChild(el('button', { class: 'btn btn--sm btn--primary', type: 'button', 'data-action': 'return', 'data-id': loan.id }, 'Kembalikan'));
  }
  if (isStaf() && aktif) {
    actions.appendChild(el('button', { class: 'btn btn--sm btn--ghost', type: 'button', 'data-action': 'lost', 'data-id': loan.id }, 'Tandai hilang'));
  }
  if (isAdmin()) {
    actions.appendChild(el('button', { class: 'btn btn--sm btn--danger', type: 'button', 'data-action': 'delete', 'data-id': loan.id }, 'Hapus'));
  }
  row.appendChild(actions);
  return row;
}

/* ===== Denda ===== */

async function ensureFineStaffForm() {
  if (!isStaf()) return;
  const list = $('#fine-list');
  if (!list || !list.parentElement || $('[data-staff-form]', list.parentElement)) return;

  const wrap = el('div', { class: 'card', 'data-staff-form': '1' });
  wrap.appendChild(el('strong', {}, 'Buat denda baru'));
  const form = el('form', {});
  const loanWrapper = makeInput('loan_id', 'ID pinjaman', { type: 'number', required: true, placeholder: 'Masukkan ID pinjaman' });
  const daysWrapper = makeInput('days_late', 'Hari keterlambatan', { type: 'number', required: true, min: 1, value: 1 });
  const amountWrapper = makeInput('amount', 'Jumlah denda', { type: 'number', required: true, min: 0, step: 'any' });
  form.appendChild(el('div', { class: 'form-grid' }, loanWrapper, daysWrapper, amountWrapper));
  const submit = el('button', { class: 'btn btn--primary btn--sm', type: 'submit' }, 'Buat denda');
  form.appendChild(submit);

  const loanInput = $('[data-field="loan_id"]', loanWrapper);
  const dataList = el('datalist', { id: 'fine-loan-options' });
  loanInput.setAttribute('list', 'fine-loan-options');
  wrap.appendChild(dataList);
  api('/loans?limit=100').then((res) => {
    listOf(res).forEach((loan) => {
      const book = loan.book || {};
      dataList.appendChild(el('option', { value: loan.id }, (book.title || 'Pinjaman') + ' #' + loan.id));
    });
  }).catch(() => {});

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setLoading(submit, true);
    try {
      await api('/fines', {
        method: 'POST',
        body: {
          loan_id: Number(loanInput.value),
          days_late: Number($('[data-field="days_late"]', daysWrapper).value),
          amount: Number($('[data-field="amount"]', amountWrapper).value),
        },
      });
      toast('Denda berhasil dibuat', 'success');
      loadDenda();
    } catch (error) {
      showError(error);
    } finally {
      setLoading(submit, false);
    }
  });

  wrap.appendChild(form);
  list.parentElement.insertBefore(wrap, list);
}

async function loadDenda() {
  const list = $('#fine-list');
  if (!list) return;
  await ensureFineStaffForm();
  skeleton(list, 4);
  try {
    const res = await api('/fines?limit=100');
    const rows = listOf(res);
    if (!rows.length) {
      empty(list, 'Tidak ada denda.');
      return;
    }
    clear(list);
    rows.forEach((fine) => list.appendChild(fineRow(fine)));
  } catch (error) {
    showError(error);
    empty(list, 'Gagal memuat denda.');
  }
}

function fineRow(fine) {
  const row = el('div', { class: 'list-item', 'data-id': fine.id });
  const loan = fine.loan || {};
  const member = fine.member || {};
  const amount = Number(fine.amount) || 0;
  const paid = Number(fine.paid_amount) || 0;
  const sisa = Math.max(0, amount - paid);

  const main = el('div', { class: 'list-item__main' });
  main.appendChild(el('p', { class: 'list-item__title' }, 'Pinjaman #' + fine.id + ' · ' + ((loan.book && loan.book.title) || 'Buku')));
  main.appendChild(el('div', { class: 'list-item__meta' }, 'Peminjam: ' + (member.name || '-')));
  main.appendChild(el('div', { class: 'list-item__meta' }, 'Terlambat: ' + (Number(fine.days_late) || 0) + ' hari'));
  main.appendChild(el('div', { class: 'list-item__meta' }, 'Jumlah: ' + formatRupiah(amount) + ' · Dibayar: ' + formatRupiah(paid) + ' · Sisa: ' + formatRupiah(sisa)));
  if (fine.paid_at) main.appendChild(el('div', { class: 'list-item__meta' }, 'Dibayar pada: ' + formatTanggal(fine.paid_at)));
  row.appendChild(main);

  const actions = el('div', { class: 'list-item__actions' });
  actions.appendChild(badge(statusLabel(fine.status), statusKind(fine.status)));
  if (fine.status === 'unpaid' || fine.status === 'partial') {
    actions.appendChild(el('button', {
      class: 'btn btn--sm btn--primary',
      type: 'button',
      'data-action': 'pay',
      'data-id': fine.id,
      'data-sisa': sisa,
    }, 'Bayar'));
  }
  row.appendChild(actions);
  return row;
}

function openBayarModal(fine) {
  const sisa = Number(fine.dataset.sisa) || 0;
  const body = el('div', {});
  body.appendChild(el('p', {}, 'Sisa denda: ' + formatRupiah(sisa)));
  const amountWrapper = makeInput('amount', 'Jumlah bayar', {
    type: 'number',
    value: sisa,
    min: 1,
    max: sisa,
    step: 'any',
    required: true,
  });
  body.appendChild(amountWrapper);
  openModal('Bayar denda', body, async () => {
    const amount = Number($('[data-field="amount"]', amountWrapper).value);
    await api('/fines/' + fine.dataset.id + '/pay', { method: 'PUT', body: { amount } });
    toast('Pembayaran berhasil', 'success');
    loadDenda();
  }, 'Bayar');
}

/* ===== Antrean ===== */

async function loadAntrean() {
  const list = $('#reservation-list');
  if (!list) return;
  skeleton(list, 4);
  try {
    const res = await api('/reservations?limit=100');
    const rows = listOf(res);
    if (!rows.length) {
      empty(list, 'Tidak ada antrean.');
      return;
    }
    clear(list);
    rows.forEach((item) => list.appendChild(reservationRow(item)));
  } catch (error) {
    showError(error);
    empty(list, 'Gagal memuat antrean.');
  }
}

function reservationRow(item) {
  const row = el('div', { class: 'list-item', 'data-id': item.id });
  const book = item.book || {};
  const member = item.member || {};

  const main = el('div', { class: 'list-item__main' });
  main.appendChild(el('p', { class: 'list-item__title' }, book.title || 'Buku'));
  main.appendChild(el('div', { class: 'list-item__meta' }, 'Peminjam: ' + (member.name || '-')));
  main.appendChild(el('div', { class: 'list-item__meta' }, 'Diajukan: ' + formatTanggal(item.createdAt)));
  row.appendChild(main);

  const actions = el('div', { class: 'list-item__actions' });
  actions.appendChild(badge(statusLabel(item.status), statusKind(item.status)));
  if (!isStaf()) {
    actions.appendChild(el('button', {
      class: 'btn btn--sm btn--danger',
      type: 'button',
      'data-action': 'cancel',
      'data-id': item.id,
    }, 'Batal'));
  } else {
    actions.appendChild(el('button', {
      class: 'btn btn--sm btn--primary',
      type: 'button',
      'data-action': 'status',
      'data-id': item.id,
      'data-status': item.status,
    }, 'Ubah status'));
  }
  row.appendChild(actions);
  return row;
}

function openResStatusModal(button) {
  const body = el('div', {});
  const statusWrapper = makeInput('status', 'Status antrean', {
    tag: 'select',
    value: button.dataset.status,
    options: ['waiting', 'ready', 'fulfilled', 'cancelled'].map((value) => ({ value, label: statusLabel(value) })),
  });
  body.appendChild(statusWrapper);
  openModal('Ubah status antrean', body, async () => {
    const status = $('select', statusWrapper).value;
    await api('/reservations/' + button.dataset.id, { method: 'PUT', body: { status } });
    toast('Status antrean diperbarui', 'success');
    loadAntrean();
  });
}

/* ===== Kelola buku ===== */

async function getAuthors() {
  if (!state.authorsCache) state.authorsCache = listOf(await api('/authors?limit=100'));
  return state.authorsCache;
}

async function getCategories() {
  if (!state.categoriesCache) state.categoriesCache = listOf(await api('/categories?limit=100'));
  return state.categoriesCache;
}

async function loadKelolaBuku() {
  const tbody = $('#book-table');
  if (!tbody) return;
  tableSkeleton(tbody, 5);
  try {
    const res = await api('/books?limit=100');
    const rows = listOf(res);
    state.booksById = {};
    clear(tbody);
    if (!rows.length) {
      tableEmpty(tbody, 'Belum ada buku.', 5);
      return;
    }

    rows.forEach((book) => {
      state.booksById[String(book.id)] = book;
      const tr = el('tr', { 'data-id': book.id });

      const titleCell = el('td', { 'data-label': 'Judul' });
      if (book.cover_path) {
        const thumb = el('img', { src: location.origin + book.cover_path, alt: '' });
        thumb.style.cssText = 'width:32px;height:44px;object-fit:cover;border-radius:4px;margin-right:8px;vertical-align:middle;';
        thumb.addEventListener('error', () => thumb.remove());
        titleCell.appendChild(thumb);
      }
      titleCell.appendChild(document.createTextNode(book.title || '-'));
      tr.appendChild(titleCell);
      tr.appendChild(el('td', { 'data-label': 'Penulis' }, (book.author && book.author.name) || '-'));
      tr.appendChild(el('td', { 'data-label': 'Kategori' }, (book.category && book.category.name) || '-'));
      tr.appendChild(el('td', { 'data-label': 'Stok' }, String(book.stock_available !== undefined ? book.stock_available : '-')));

      const actionCell = el('td', { 'data-label': 'Aksi', class: 'data-table__actions' });
      actionCell.appendChild(el('button', {
        class: 'btn btn--sm btn--ghost',
        type: 'button',
        'data-action': 'edit',
        'data-id': book.id,
      }, 'Edit'));

      const coverLabel = el('label', { class: 'btn btn--sm btn--ghost' }, 'Cover');
      coverLabel.appendChild(el('input', {
        type: 'file',
        accept: 'image/*',
        hidden: true,
        'data-cover-id': book.id,
      }));
      actionCell.appendChild(coverLabel);

      if (isAdmin()) {
        actionCell.appendChild(el('button', {
          class: 'btn btn--sm btn--danger',
          type: 'button',
          'data-action': 'delete',
          'data-id': book.id,
        }, 'Hapus'));
      }
      tr.appendChild(actionCell);
      tbody.appendChild(tr);
    });
  } catch (error) {
    showError(error);
    tableEmpty(tbody, 'Gagal memuat buku.', 5);
  }
}

async function openBookModal(book) {
  try {
    const [authors, categories] = await Promise.all([getAuthors(), getCategories()]);
    const body = el('div', { class: 'form-grid' });
    body.appendChild(makeInput('title', 'Judul', { value: book ? book.title : '', required: true }));
    body.appendChild(makeInput('author_id', 'Penulis', {
      tag: 'select',
      required: true,
      value: book ? book.author_id : '',
      options: [{ value: '', label: 'Pilih penulis' }].concat(authors.map((item) => ({ value: item.id, label: item.name || '-' }))),
    }));
    body.appendChild(makeInput('category_id', 'Kategori', {
      tag: 'select',
      required: true,
      value: book ? book.category_id : '',
      options: [{ value: '', label: 'Pilih kategori' }].concat(categories.map((item) => ({ value: item.id, label: item.name || '-' }))),
    }));
    body.appendChild(makeInput('isbn', 'ISBN', { value: book ? book.isbn || '' : '' }));
    body.appendChild(makeInput('publisher', 'Penerbit', { value: book ? book.publisher || '' : '' }));
    body.appendChild(makeInput('publish_year', 'Tahun terbit', { type: 'number', value: book ? book.publish_year || '' : '' }));
    body.appendChild(makeInput('shelf_code', 'Kode rak', { value: book ? book.shelf_code || '' : '' }));
    body.appendChild(makeInput('stock_total', 'Stok total', {
      type: 'number',
      min: 1,
      value: book ? book.stock_total || 1 : 1,
    }));
    body.appendChild(makeInput('synopsis', 'Sinopsis', {
      tag: 'textarea',
      value: book ? book.synopsis || '' : '',
    }));
    if (book) {
      body.appendChild(makeInput('is_active', 'Status', {
        tag: 'select',
        value: book.is_active ? '1' : '0',
        options: [{ value: '1', label: 'Aktif' }, { value: '0', label: 'Nonaktif' }],
      }));
    }

    openModal(book ? 'Edit buku' : 'Tambah buku', body, async () => {
      const data = collectForm(body);
      const payload = {
        title: data.title,
        author_id: data.author_id,
        category_id: data.category_id,
        isbn: data.isbn || null,
        publisher: data.publisher || null,
        publish_year: data.publish_year ? Number(data.publish_year) : null,
        shelf_code: data.shelf_code || null,
        synopsis: data.synopsis || null,
        stock_total: data.stock_total ? Number(data.stock_total) : 1,
      };
      if (book) {
        payload.is_active = data.is_active === '1';
        await api('/books/' + book.id, { method: 'PUT', body: payload });
        toast('Data buku diperbarui', 'success');
      } else {
        await api('/books', { method: 'POST', body: payload });
        toast('Buku berhasil ditambahkan', 'success');
      }
      loadKelolaBuku();
    });
  } catch (error) {
    showError(error);
  }
}

/* ===== Kelola pengguna ===== */

async function loadKelolaPengguna() {
  const tbody = $('#user-table');
  if (!tbody) return;
  tableSkeleton(tbody, 5);
  try {
    const res = await api('/users?limit=100');
    const rows = listOf(res);
    state.usersById = {};
    clear(tbody);
    if (!rows.length) {
      tableEmpty(tbody, 'Belum ada pengguna.', 5);
      return;
    }

    rows.forEach((user) => {
      state.usersById[String(user.id)] = user;
      const tr = el('tr', { 'data-id': user.id });
      const nameCell = el('td', { 'data-label': 'Nama' });
      nameCell.appendChild(document.createTextNode(user.name || '-'));
      if (user.nisn) nameCell.appendChild(el('div', { class: 'list-item__meta' }, 'NISN: ' + user.nisn));
      tr.appendChild(nameCell);
      tr.appendChild(el('td', { 'data-label': 'Email' }, user.email || '-'));
      tr.appendChild(el('td', { 'data-label': 'Peran' }, statusLabel(user.role)));
      tr.appendChild(badgeCell(user.is_active));

      const actions = el('td', { 'data-label': 'Aksi', class: 'data-table__actions' });
      actions.appendChild(el('button', {
        class: 'btn btn--sm btn--ghost',
        type: 'button',
        'data-action': 'edit',
        'data-id': user.id,
      }, 'Edit'));
      actions.appendChild(el('button', {
        class: 'btn btn--sm ' + (user.is_active ? 'btn--danger' : 'btn--primary'),
        type: 'button',
        'data-action': 'toggle',
        'data-id': user.id,
        'data-active': user.is_active ? '1' : '0',
      }, user.is_active ? 'Nonaktifkan' : 'Aktifkan'));
      tr.appendChild(actions);
      tbody.appendChild(tr);
    });
  } catch (error) {
    showError(error);
    tableEmpty(tbody, 'Gagal memuat pengguna.', 5);
  }
}

function badgeCell(active) {
  const cell = el('td', { 'data-label': 'Status' });
  cell.appendChild(badge(active ? 'Aktif' : 'Nonaktif', active ? 'ok' : 'danger'));
  return cell;
}

function openUserModal(user) {
  const body = el('div', { class: 'form-grid' });
  body.appendChild(makeInput('name', 'Nama', { value: user ? user.name : '', required: true }));
  body.appendChild(makeInput('email', 'Email', { type: 'email', value: user ? user.email : '', required: true }));
  body.appendChild(makeInput('password', user ? 'Password baru (kosongkan bila tidak diubah)' : 'Password', {
    type: 'password',
    required: !user,
  }));
  body.appendChild(makeInput('role', 'Role', {
    tag: 'select',
    value: user ? user.role : 'siswa',
    options: ['siswa', 'petugas', 'admin'].map((value) => ({ value, label: statusLabel(value) })),
  }));
  body.appendChild(makeInput('nisn', 'NISN', { value: user ? user.nisn || '' : '' }));
  body.appendChild(makeInput('phone', 'Telepon', { value: user ? user.phone || '' : '' }));

  openModal(user ? 'Edit pengguna' : 'Tambah pengguna', body, async () => {
    const data = collectForm(body);
    const payload = {
      name: data.name,
      email: data.email,
      role: data.role,
      nisn: data.nisn || null,
      phone: data.phone || null,
    };
    if (data.password) payload.password = data.password;
    if (user) {
      await api('/users/' + user.id, { method: 'PUT', body: payload });
      toast('Data pengguna diperbarui', 'success');
    } else {
      await api('/users', { method: 'POST', body: Object.assign({ password: data.password }, payload) });
      toast('Pengguna berhasil ditambahkan', 'success');
    }
    loadKelolaPengguna();
  });
}

/* ===== Kelola penulis dan kategori ===== */

async function loadKelolaPenulis() {
  const mount = $('#author-list');
  if (!mount) return;
  skeleton(mount, 4);
  try {
    const rows = listOf(await api('/authors?limit=100'));
    state.authorsById = {};
    if (!rows.length) {
      empty(mount, 'Belum ada penulis.');
      return;
    }
    clear(mount);
    rows.forEach((item) => {
      state.authorsById[String(item.id)] = item;
      const row = el('div', { class: 'entity-row', 'data-id': item.id });
      const main = el('div', { class: 'entity-row__name' });
      main.appendChild(el('strong', {}, item.name || '-'));
      const meta = [item.nationality, item.birth_year ? String(item.birth_year) : '', 'Jumlah buku: ' + (item.total_books !== undefined ? item.total_books : '0')]
        .filter(Boolean).join(' · ');
      main.appendChild(el('div', { class: 'list-item__meta' }, meta));
      row.appendChild(main);
      const actions = el('div', { class: 'list-item__actions' });
      actions.appendChild(el('button', {
        class: 'btn btn--sm btn--ghost',
        type: 'button',
        'data-action': 'edit',
        'data-id': item.id,
      }, 'Edit'));
      if (isAdmin()) {
        actions.appendChild(el('button', {
          class: 'btn btn--sm btn--danger',
          type: 'button',
          'data-action': 'delete',
          'data-id': item.id,
        }, 'Hapus'));
      }
      row.appendChild(actions);
      mount.appendChild(row);
    });
  } catch (error) {
    showError(error);
    empty(mount, 'Gagal memuat penulis.');
  }
}

function openAuthorModal(author) {
  const body = el('div', { class: 'form-grid' });
  body.appendChild(makeInput('name', 'Nama penulis', { value: author ? author.name : '', required: true }));
  body.appendChild(makeInput('nationality', 'Kebangsaan', { value: author ? author.nationality || '' : '' }));
  body.appendChild(makeInput('birth_year', 'Tahun lahir', { type: 'number', value: author ? author.birth_year || '' : '' }));
  body.appendChild(makeInput('bio', 'Biografi', { tag: 'textarea', value: author ? author.bio || '' : '' }));
  openModal(author ? 'Edit penulis' : 'Tambah penulis', body, async () => {
    const data = collectForm(body);
    const payload = {
      name: data.name,
      nationality: data.nationality || null,
      birth_year: data.birth_year ? Number(data.birth_year) : null,
      bio: data.bio || null,
    };
    if (author) {
      await api('/authors/' + author.id, { method: 'PUT', body: payload });
      toast('Data penulis diperbarui', 'success');
    } else {
      await api('/authors', { method: 'POST', body: payload });
      toast('Penulis berhasil ditambahkan', 'success');
    }
    state.authorsCache = null;
    loadKelolaPenulis();
  });
}

async function loadKelolaKategori() {
  const mount = $('#category-list');
  if (!mount) return;
  skeleton(mount, 4);
  try {
    state.categoriesCache = null;
    const rows = listOf(await api('/categories?limit=100'));
    state.categoriesById = {};
    if (!rows.length) {
      empty(mount, 'Belum ada kategori.');
      return;
    }
    clear(mount);
    rows.forEach((item) => {
      state.categoriesById[String(item.id)] = item;
      const row = el('div', { class: 'entity-row', 'data-id': item.id });
      const main = el('div', { class: 'entity-row__name' });
      main.appendChild(el('strong', {}, item.name || '-'));
      const meta = [item.slug, item.description, 'Jumlah buku: ' + (item.total_books !== undefined ? item.total_books : '0')]
        .filter(Boolean).join(' · ');
      main.appendChild(el('div', { class: 'list-item__meta' }, meta));
      row.appendChild(main);
      const actions = el('div', { class: 'list-item__actions' });
      actions.appendChild(el('button', {
        class: 'btn btn--sm btn--ghost',
        type: 'button',
        'data-action': 'edit',
        'data-id': item.id,
      }, 'Edit'));
      if (isAdmin()) {
        actions.appendChild(el('button', {
          class: 'btn btn--sm btn--danger',
          type: 'button',
          'data-action': 'delete',
          'data-id': item.id,
        }, 'Hapus'));
      }
      row.appendChild(actions);
      mount.appendChild(row);
    });
  } catch (error) {
    showError(error);
    empty(mount, 'Gagal memuat kategori.');
  }
}

function openCategoryModal(category) {
  const body = el('div', { class: 'form-grid' });
  body.appendChild(makeInput('name', 'Nama kategori', { value: category ? category.name : '', required: true }));
  body.appendChild(makeInput('description', 'Deskripsi', { tag: 'textarea', value: category ? category.description || '' : '' }));
  openModal(category ? 'Edit kategori' : 'Tambah kategori', body, async () => {
    const data = collectForm(body);
    const payload = { name: data.name, description: data.description || null };
    if (category) {
      await api('/categories/' + category.id, { method: 'PUT', body: payload });
      toast('Data kategori diperbarui', 'success');
    } else {
      await api('/categories', { method: 'POST', body: payload });
      toast('Kategori berhasil ditambahkan', 'success');
    }
    state.categoriesCache = null;
    loadKelolaKategori();
  });
}

/* ===== SIPUS Bot ===== */

const CHAT_KEY = 'sipus.chatHistory';
const CHAT_MAX_STORED = 40;
const CHAT_HISTORY_SENT = 6;
const CHAT_SUGGESTIONS = [
  'Stok buku Laskar Pelangi berapa?',
  'Kapan jatuh tempo pinjaman saya?',
  'Denda saya berapa?',
  'Bagaimana aturan meminjam buku?',
];

function loadChatMessages() {
  try {
    const raw = localStorage.getItem(CHAT_KEY);
    const data = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(data)) return [];
    return data
      .filter((item) => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string')
      .slice(-CHAT_MAX_STORED);
  } catch (_) {
    return [];
  }
}

function saveChatMessages() {
  try {
    localStorage.setItem(CHAT_KEY, JSON.stringify(state.chat.messages.slice(-CHAT_MAX_STORED)));
  } catch (_) {
    // Penyimpanan penuh atau diblokir: riwayat tetap ada di memori selama halaman terbuka.
  }
}

function clearStoredChat() {
  state.chat.messages = [];
  state.chat.loaded = false;
  try {
    localStorage.removeItem(CHAT_KEY);
  } catch (_) {
    // Abaikan bila localStorage tidak tersedia.
  }
}

function scrollChatToBottom() {
  const log = $('#chat-log');
  if (log) log.scrollTop = log.scrollHeight;
}

// Maskot SIPUS Bot: robot kecil yang sedang memegang buku terbuka.
// Ditulis sebagai SVG statis (bukan data pengguna) supaya mudah dianimasikan CSS.
const MASCOT_SVG = `
<svg class="mascot" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
  <ellipse class="mascot__shadow" cx="60" cy="112" rx="28" ry="4"></ellipse>
  <g class="mascot__antenna">
    <path class="mascot__antenna-stem" d="M60 28V15"></path>
    <circle class="mascot__antenna-light" cx="60" cy="11" r="6"></circle>
    <circle class="mascot__antenna-shine" cx="58" cy="9" r="1.8"></circle>
  </g>
  <rect class="mascot__ear" x="21" y="44" width="9" height="15" rx="4.5"></rect>
  <rect class="mascot__ear" x="90" y="44" width="9" height="15" rx="4.5"></rect>
  <rect class="mascot__head" x="28" y="26" width="64" height="48" rx="18"></rect>
  <rect class="mascot__glint" x="38" y="30" width="44" height="7" rx="3.5"></rect>
  <rect class="mascot__face" x="36" y="35" width="48" height="31" rx="12"></rect>
  <g class="mascot__eye mascot__eye--left">
    <ellipse class="mascot__pupil" cx="50" cy="48" rx="4.4" ry="5.4"></ellipse>
    <circle class="mascot__eye-shine" cx="48.4" cy="46" r="1.5"></circle>
  </g>
  <g class="mascot__eye mascot__eye--right">
    <ellipse class="mascot__pupil" cx="70" cy="48" rx="4.4" ry="5.4"></ellipse>
    <circle class="mascot__eye-shine" cx="68.4" cy="46" r="1.5"></circle>
  </g>
  <circle class="mascot__cheek" cx="41.5" cy="57" r="2.5"></circle>
  <circle class="mascot__cheek" cx="78.5" cy="57" r="2.5"></circle>
  <path class="mascot__mouth" d="M54 57.5c2.2 3 9.8 3 12 0"></path>
  <rect class="mascot__neck" x="52" y="70" width="16" height="8" rx="3"></rect>
  <rect class="mascot__body" x="41" y="73" width="38" height="20" rx="10"></rect>
  <path class="mascot__arm" d="M40 77c-11 2-16 11-12 19"></path>
  <path class="mascot__arm" d="M80 77c11 2 16 11 12 19"></path>
  <g class="mascot__book">
    <path class="mascot__cover" d="M60 89c-10-6-22-6-34-2v18c12-4 24-4 34 2 10-6 22-6 34-2V87c-12-4-24-4-34 2z"></path>
    <g class="mascot__page mascot__page--left">
      <path class="mascot__paper" d="M60 88c-10-5-21-5-30-2v15c9-3 20-3 30 2z"></path>
      <path class="mascot__page-line" d="M37 91c5-1.8 11-1.8 17 0M37 95c5-1.8 11-1.8 17 0"></path>
    </g>
    <g class="mascot__page mascot__page--right">
      <path class="mascot__paper" d="M60 88c10-5 21-5 30-2v15c-9-3-20-3-30 2z"></path>
      <path class="mascot__page-line" d="M66 91c6-1.8 12-1.8 17 0M66 95c6-1.8 12-1.8 17 0"></path>
    </g>
    <path class="mascot__spine" d="M60 88v15"></path>
    <path class="mascot__bookmark" d="M82 98v8l2.6-2 2.6 2v-8"></path>
  </g>
  <circle class="mascot__hand" cx="28.5" cy="99" r="6.2"></circle>
  <circle class="mascot__hand" cx="91.5" cy="99" r="6.2"></circle>
</svg>`;

function chatAvatar() {
  const avatar = el('span', { class: 'chat-avatar', 'aria-hidden': 'true' });
  avatar.innerHTML = MASCOT_SVG;
  return avatar;
}

function botRow(bubble, extraAttrs) {
  const row = el('div', Object.assign({ class: 'chat-line chat-line--bot' }, extraAttrs || {}));
  row.appendChild(chatAvatar());
  row.appendChild(bubble);
  return row;
}

function chatBubble(role, text) {
  const isUser = role === 'user';
  const bubble = el('div', { class: 'chat-msg chat-msg--' + (isUser ? 'user' : 'bot') });
  bubble.appendChild(el('span', { class: 'chat-msg__label' }, isUser ? 'Anda' : 'SIPUS Bot'));
  bubble.appendChild(el('div', { class: 'chat-msg__text' }, text));
  return isUser ? bubble : botRow(bubble);
}

function renderChatLog() {
  const log = $('#chat-log');
  if (!log) return;
  clear(log);

  if (!state.chat.messages.length) {
    const welcome = el('div', { class: 'chat-msg chat-msg--bot chat-msg--welcome' });
    welcome.appendChild(el('span', { class: 'chat-msg__label' }, 'SIPUS Bot'));
    welcome.appendChild(el('div', {
      class: 'chat-msg__text',
    }, 'Halo! Saya SIPUS Bot, asisten perpustakaan SIPUS. Saya bisa bantu cek stok buku, jatuh tempo pinjaman, denda, antrean, dan aturan perpustakaan.'));
    const chips = el('div', { class: 'chat-suggestions' });
    CHAT_SUGGESTIONS.forEach((question) => {
      chips.appendChild(el('button', {
        type: 'button',
        class: 'chat-suggestion',
        'data-chat-suggestion': question,
      }, question));
    });
    welcome.appendChild(chips);
    log.appendChild(botRow(welcome));
  } else {
    state.chat.messages.forEach((item) => log.appendChild(chatBubble(item.role, item.content)));
  }
  scrollChatToBottom();
}

function loadChat() {
  if (!$('#chat-log')) return;
  if (!state.chat.loaded) {
    state.chat.messages = loadChatMessages();
    state.chat.loaded = true;
  }
  renderChatLog();
}

function showChatTyping() {
  const log = $('#chat-log');
  if (!log) return null;
  const bubble = el('div', { class: 'chat-msg chat-msg--bot' });
  bubble.appendChild(el('span', { class: 'chat-msg__label' }, 'SIPUS Bot'));
  const dots = el('span', { class: 'chat-typing', 'aria-label': 'SIPUS Bot sedang mengetik' });
  dots.appendChild(el('i'));
  dots.appendChild(el('i'));
  dots.appendChild(el('i'));
  bubble.appendChild(dots);
  const row = botRow(bubble, { 'data-typing': '1' });
  log.appendChild(row);
  scrollChatToBottom();
  return row;
}

function setChatBusy(busy) {
  state.chat.busy = busy;
  const input = $('#chat-input');
  const button = $('#chat-send');
  if (input) input.disabled = busy;
  if (button) {
    button.disabled = busy;
    button.textContent = busy ? 'Menjawab…' : 'Kirim';
  }
}

function autoGrowChatInput() {
  const input = $('#chat-input');
  if (!input) return;
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 140) + 'px';
}

async function sendChat(raw) {
  const text = String(raw || '').trim();
  if (!text || state.chat.busy) return;
  if (text.length < 2) {
    toast('Pesan terlalu pendek', 'error');
    return;
  }

  const input = $('#chat-input');
  if (!state.chat.loaded) {
    state.chat.messages = loadChatMessages();
    state.chat.loaded = true;
  }

  // Hanya 6 pesan terakhir yang dikirim sebagai konteks percakapan.
  const history = state.chat.messages.slice(-CHAT_HISTORY_SENT).map((item) => ({
    role: item.role,
    content: item.content,
  }));
  const userEntry = { role: 'user', content: text };

  state.chat.messages.push(userEntry);
  saveChatMessages();
  renderChatLog();
  if (input) {
    input.value = '';
    autoGrowChatInput();
  }

  setChatBusy(true);
  const typing = showChatTyping();

  try {
    const response = await api('/chat', { method: 'POST', body: { message: text, history } });
    const data = dataOf(response) || {};
    if (typing) typing.remove();
    state.chat.messages.push({
      role: 'assistant',
      content: data.reply || 'Maaf, SIPUS Bot belum bisa menjawab pertanyaan itu.',
    });
    saveChatMessages();
    renderChatLog();
  } catch (error) {
    if (typing) typing.remove();
    // Kembalikan pesan yang gagal supaya pengguna bisa mencoba lagi.
    state.chat.messages = state.chat.messages.filter((item) => item !== userEntry);
    saveChatMessages();
    renderChatLog();
    if (input && !input.value) {
      input.value = text;
      autoGrowChatInput();
    }
    showError(error);
  } finally {
    setChatBusy(false);
    const node = $('#chat-input');
    if (node && state.page === 'chat') node.focus();
  }
}

function onChatSubmit(event) {
  event.preventDefault();
  const input = $('#chat-input');
  if (input) sendChat(input.value);
}

function resetChat() {
  clearStoredChat();
  state.chat.loaded = true;
  renderChatLog();
  toast('Riwayat SIPUS Bot dihapus', 'info');
}

/* ===== Dokumentasi ===== */

function loadDokumentasi() {
  const page = $('#page-dokumentasi');
  if (!page || state.docFilled) return;
  state.docFilled = true;
  // HTML sudah memuat penjelasan statis; cukup tambahkan tautan JSON bila belum ada.
  const prose = $('.prose', page);
  if (!prose || $('a[href="/api-docs.json"]', prose)) return;
  const paragraph = el('p', {}, 'Spesifikasi API dalam format JSON: ');
  paragraph.appendChild(el('a', {
    href: '/api-docs.json',
    target: '_blank',
    rel: 'noopener',
  }, '/api-docs.json'));
  prose.appendChild(paragraph);
}

/* ===== Akun: masuk, daftar, demo, keluar ===== */

function formField(form, name) {
  if (!form) return null;
  let node = form.elements && form.elements[name];
  if (!node) node = $('[name="' + name + '"]', form);
  if (!node) {
    const prefix = (form.id || '').replace(/-form$/, '') + '-';
    node = $('#' + prefix + name, form) || $('#' + name, form);
  }
  return node;
}

function formVal(form, name, trim = true) {
  const node = formField(form, name);
  if (!node) return '';
  const value = node.value || '';
  return trim ? String(value).trim() : String(value);
}

function fillCredentials(email, password) {
  [$('#login-form'), $('#register-form')].forEach((form) => {
    if (!form) return;
    const emailNode = formField(form, 'email');
    const passwordNode = formField(form, 'password');
    if (emailNode) emailNode.value = email;
    if (passwordNode) passwordNode.value = password;
  });
}

function renderDemoAccounts() {
  const mount = $('#demo-accounts');
  if (!mount) return;
  // HTML sudah menyediakan chip demo; hanya buat cadangan bila belum ada.
  if ($('[data-email]', mount)) return;
  const list = $('.demo-accounts__list', mount) || mount;
  DEMO.forEach((account) => {
    list.appendChild(el('button', {
      type: 'button',
      class: 'chip',
      'data-email': account.email,
      'data-password': account.password,
    }, account.role + ' · ' + account.email));
  });
}

async function onLogin(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = $('button[type="submit"]', form);
  setLoading(button, true);
  try {
    const response = await api('/auth/login', {
      method: 'POST',
      body: { email: formVal(form, 'email'), password: formVal(form, 'password', false) },
    });
    saveSession(dataOf(response));
    showApp();
    toast('Selamat datang, ' + ((state.user && state.user.name) || 'pengguna') + '!', 'success');
  } catch (error) {
    showError(error);
  } finally {
    setLoading(button, false);
  }
}

async function onRegister(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = $('button[type="submit"]', form);
  setLoading(button, true);
  try {
    const body = {
      name: formVal(form, 'name'),
      email: formVal(form, 'email'),
      password: formVal(form, 'password', false),
    };
    const nisn = formVal(form, 'nisn');
    const phone = formVal(form, 'phone');
    if (nisn) body.nisn = nisn;
    if (phone) body.phone = phone;

    const response = await api('/auth/register', { method: 'POST', body });
    saveSession(dataOf(response));
    // Pendaftaran hanya memberi access token; data user disegarkan lewat /me.
    try {
      const me = await api('/auth/me');
      if (dataOf(me)) {
        state.user = dataOf(me);
        localStorage.setItem(KEY.user, JSON.stringify(state.user));
      }
    } catch (_) {
      // Token sudah tersimpan, jadi gagal /me tidak membatalkan pendaftaran.
    }
    showApp();
    toast('Akun berhasil dibuat. Selamat datang!', 'success');
  } catch (error) {
    showError(error);
  } finally {
    setLoading(button, false);
  }
}

async function onLogout() {
  try {
    await api('/auth/logout', { method: 'POST' });
  } catch (_) {
    // Logout lokal tetap dilakukan meski server menolak/token kedaluwarsa.
  }
  clearSession();
  clearStoredChat();
  showAuth();
  toast('Anda telah keluar', 'info');
}

/* ===== Penanganan klik pada baris dinamis ===== */

async function handleLoanAction(button) {
  const action = button.dataset.action;
  const id = button.dataset.id;
  if (action === 'delete') {
    confirmAction('Hapus peminjaman', 'Yakin menghapus riwayat peminjaman ini?', async () => {
      await api('/loans/' + id, { method: 'DELETE' });
      toast('Riwayat peminjaman dihapus', 'success');
      loadPeminjaman();
    });
    return;
  }
  setLoading(button, true);
  try {
    if (action === 'return') {
      await api('/loans/' + id + '/return', { method: 'PUT' });
      toast('Buku berhasil dikembalikan', 'success');
    } else if (action === 'lost') {
      await api('/loans/' + id, { method: 'PUT', body: { status: 'lost' } });
      toast('Buku ditandai hilang', 'success');
    }
    loadPeminjaman();
  } catch (error) {
    showError(error);
  } finally {
    setLoading(button, false);
  }
}

function handleBookTableAction(button) {
  const action = button.dataset.action;
  const id = button.dataset.id;
  if (action === 'edit') {
    openBookModal(state.booksById[String(id)]);
  } else if (action === 'delete') {
    confirmAction('Hapus buku', 'Yakin menghapus buku ini?', async () => {
      await api('/books/' + id, { method: 'DELETE' });
      toast('Buku berhasil dihapus', 'success');
      loadKelolaBuku();
    });
  }
}

function handleUserTableAction(button) {
  const action = button.dataset.action;
  const id = button.dataset.id;
  if (action === 'edit') {
    openUserModal(state.usersById[String(id)]);
  } else if (action === 'toggle') {
    const active = button.dataset.active === '1';
    const run = async () => {
      if (active) await api('/users/' + id, { method: 'DELETE' });
      else await api('/users/' + id + '/activate', { method: 'PUT' });
      toast(active ? 'Pengguna dinonaktifkan' : 'Pengguna diaktifkan', 'success');
      loadKelolaPengguna();
    };
    if (active) confirmAction('Nonaktifkan pengguna', 'Yakin menonaktifkan akun ini?', run);
    else run();
  }
}

function handleCatalogAction(button) {
  if (button.dataset.action === 'back') {
    const detail = $('#book-detail');
    if (detail) detail.hidden = true;
    fetchBooks();
    return;
  }
  const id = button.dataset.id;
  setLoading(button, true);
  (async () => {
    try {
      if (button.dataset.action === 'pinjam') {
        await api('/loans', { method: 'POST', body: { book_id: Number(id) } });
        toast('Buku berhasil dipinjam', 'success');
      } else {
        await api('/reservations', { method: 'POST', body: { book_id: Number(id) } });
        toast('Anda masuk antrean peminjaman', 'success');
      }
      await fetchBooks();
      openBookDetail(id);
    } catch (error) {
      showError(error);
    } finally {
      setLoading(button, false);
    }
  })();
}

/* ===== Pemasangan event sekali saat awal ===== */

function wireEvents() {
  const login = $('#login-form');
  if (login) login.addEventListener('submit', onLogin);
  const register = $('#register-form');
  if (register) register.addEventListener('submit', onRegister);

  const demo = $('#demo-accounts');
  if (demo) {
    demo.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-email]');
      if (!chip) return;
      fillCredentials(chip.dataset.email, chip.dataset.password);
      toast('Akun demo dipilih', 'info');
    });
  }

  onClick('#logout-btn', onLogout);
  onClick('#nav-toggle', () => {
    const sidebar = $('#sidebar');
    if (sidebar) setSidebar(!sidebar.classList.contains('open'));
  });

  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-nav]');
    if (link) {
      event.preventDefault();
      navigate(link.dataset.nav);
      return;
    }
    const toggle = event.target.closest('[data-auth-toggle]');
    if (toggle) {
      const target = toggle.dataset.authToggle;
      const loginForm = $('#login-form');
      const registerForm = $('#register-form');
      if (loginForm) loginForm.hidden = target !== 'login';
      if (registerForm) registerForm.hidden = target !== 'register';
      $$('.field-error').forEach((node) => { node.textContent = ''; });
    }
  });

  const search = $('#search-input');
  if (search) {
    search.addEventListener('input', () => {
      window.clearTimeout(state.searchTimer);
      state.searchTimer = window.setTimeout(() => {
        state.catalog.search = search.value.trim();
        state.catalog.page = 1;
        if (state.page === 'katalog') fetchBooks();
      }, 300);
    });
  }

  const category = $('#filter-category');
  if (category) {
    category.addEventListener('change', () => {
      state.catalog.category_id = category.value;
      state.catalog.page = 1;
      fetchBooks();
    });
  }
  const available = $('#filter-available');
  if (available) {
    available.addEventListener('change', () => {
      state.catalog.available = readAvailable();
      state.catalog.page = 1;
      fetchBooks();
    });
  }
  const sort = $('#sort-books');
  if (sort) {
    sort.addEventListener('change', () => {
      const parsed = parseSort(sort.value);
      state.catalog.sort = parsed.sort;
      state.catalog.order = parsed.order;
      state.catalog.page = 1;
      fetchBooks();
    });
  }

  const pagination = $('#pagination');
  if (pagination) {
    pagination.addEventListener('click', (event) => {
      const button = event.target.closest('[data-page]');
      if (!button || button.disabled) return;
      state.catalog.page = Number(button.dataset.page) || 1;
      fetchBooks();
    });
  }

  const loanFilter = $('#loan-status-filter');
  if (loanFilter) loanFilter.addEventListener('change', loadPeminjaman);

  onClick('#add-book-btn', () => openBookModal(null));
  onClick('#add-user-btn', () => openUserModal(null));
  onClick('#add-author-btn', () => openAuthorModal(null));
  onClick('#add-category-btn', () => openCategoryModal(null));

  const grid = $('#book-grid');
  if (grid) {
    const openFromCard = (event) => {
      const card = event.target.closest('[data-id]');
      if (card) openBookDetail(card.dataset.id);
    };
    grid.addEventListener('click', openFromCard);
    grid.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') openFromCard(event);
    });
  }

  const detail = $('#book-detail');
  if (detail) {
    detail.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (button) handleCatalogAction(button);
    });
  }

  const loans = $('#loan-list');
  if (loans) {
    loans.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (button) handleLoanAction(button);
    });
  }

  const fines = $('#fine-list');
  if (fines) {
    fines.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action="pay"]');
      if (button) openBayarModal(button);
    });
  }

  const reservations = $('#reservation-list');
  if (reservations) {
    reservations.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      if (button.dataset.action === 'status') {
        openResStatusModal(button);
        return;
      }
      if (button.dataset.action === 'cancel') {
        setLoading(button, true);
        try {
          await api('/reservations/' + button.dataset.id, { method: 'DELETE' });
          toast('Antrean dibatalkan', 'success');
          loadAntrean();
        } catch (error) {
          showError(error);
        } finally {
          setLoading(button, false);
        }
      }
    });
  }

  const bookTable = $('#book-table');
  if (bookTable) {
    bookTable.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (button) handleBookTableAction(button);
    });
    bookTable.addEventListener('change', async (event) => {
      const input = event.target.closest('[data-cover-id]');
      if (!input || !input.files || !input.files[0]) return;
      const label = input.closest('label');
      const data = new FormData();
      data.append('cover', input.files[0]);
      setLoading(label, true);
      try {
        await api('/books/' + input.dataset.coverId + '/cover', { method: 'POST', body: data, form: true });
        toast('Cover buku berhasil diunggah', 'success');
        loadKelolaBuku();
      } catch (error) {
        showError(error);
      } finally {
        setLoading(label, false);
      }
    });
  }

  const userTable = $('#user-table');
  if (userTable) {
    userTable.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (button) handleUserTableAction(button);
    });
  }

  const authorList = $('#author-list');
  if (authorList) {
    authorList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      const item = state.authorsById[String(button.dataset.id)];
      if (button.dataset.action === 'edit') openAuthorModal(item);
      else if (button.dataset.action === 'delete') {
        confirmAction('Hapus penulis', 'Yakin menghapus penulis ini?', async () => {
          await api('/authors/' + button.dataset.id, { method: 'DELETE' });
          toast('Penulis berhasil dihapus', 'success');
          state.authorsCache = null;
          loadKelolaPenulis();
        });
      }
    });
  }

  const categoryList = $('#category-list');
  if (categoryList) {
    categoryList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      const item = state.categoriesById[String(button.dataset.id)];
      if (button.dataset.action === 'edit') openCategoryModal(item);
      else if (button.dataset.action === 'delete') {
        confirmAction('Hapus kategori', 'Yakin menghapus kategori ini?', async () => {
          await api('/categories/' + button.dataset.id, { method: 'DELETE' });
          toast('Kategori berhasil dihapus', 'success');
          state.categoriesCache = null;
          loadKelolaKategori();
        });
      }
    });
  }

  const chatForm = $('#chat-form');
  if (chatForm) chatForm.addEventListener('submit', onChatSubmit);

  const chatInput = $('#chat-input');
  if (chatInput) {
    chatInput.addEventListener('input', autoGrowChatInput);
    chatInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendChat(chatInput.value);
      }
    });
  }

  const chatLog = $('#chat-log');
  if (chatLog) {
    chatLog.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-chat-suggestion]');
      if (chip) sendChat(chip.dataset.chatSuggestion);
    });
  }

  onClick('#chat-reset', resetChat);
}

/* ===== Awal aplikasi ===== */

async function start() {
  // Toast dan modal dipindahkan ke body supaya tetap tampil saat auth-view aktif.
  ['#toast-container', '#modal-root'].forEach((selector) => {
    const node = $(selector);
    if (node) document.body.appendChild(node);
  });
  wireEvents();
  renderDemoAccounts();
  ensureOverlay();
  const headerMascot = $('[data-mascot="header"]');
  if (headerMascot) headerMascot.innerHTML = MASCOT_SVG;
  showAuth();

  const cached = localStorage.getItem(KEY.user);
  if (cached) {
    try {
      state.user = JSON.parse(cached);
    } catch (_) {
      localStorage.removeItem(KEY.user);
    }
  }

  const token = localStorage.getItem(KEY.access);
  if (!token) return;

  // Token lama diverifikasi dulu; kalau tidak valid, sesi dibersihkan.
  try {
    const me = await api('/auth/me');
    if (dataOf(me)) {
      state.user = dataOf(me);
      localStorage.setItem(KEY.user, JSON.stringify(state.user));
    }
    showApp();
  } catch (error) {
    clearSession();
    showAuth();
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
