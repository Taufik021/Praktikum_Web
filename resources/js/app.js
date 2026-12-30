import './bootstrap';
import { API_BASE_URL } from './config/api';
import { parseApiError } from './services/apiClient';
import {
    clearSession,
    fetchMe,
    getStoredToken,
    getStoredUser,
    login,
    logout,
    register,
} from './services/authService';
import {
    attachUserMedia,
    createCreatorMedia,
    deleteCreatorMedia,
    detachUserMedia,
    fetchMedia,
    fetchUserMedia,
    updateCreatorMedia,
} from './services/mediaService';

const state = {
    view: getViewFromHash(),
    user: getStoredUser(),
    token: getStoredToken(),
    media: [],
    collection: [],
    searchQuery: '',
    editingMedia: null,
    studioForm: { title: '', type: 'Movie', genre: '' },
    thumbnailPreviewUrl: null,
    selectedFile: null,

    loading: {
        init: false,
        media: false,
        collection: false,
        auth: false,
        logout: false,
        studioSubmit: false,
        studioDeleteId: null,
        collectionToggleId: null,
        protectedCheck: false,
    },

    alert: null, // { type: 'success' | 'error' | 'info', message: string }
    formErrors: {}, // { field: [messages] }
};

function getViewFromHash() {
    const hash = window.location.hash.replace(/^#\/?/, '').trim();
    if (['login', 'register', 'studio', 'collection'].includes(hash)) {
        return hash;
    }
    return 'home';
}

function navigate(view) {
    view = guardRoute(view);
    state.view = view;
    state.formErrors = {};
    window.location.hash = view === 'home' ? '#/' : `#/${view}`;
    render();
}

function guardRoute(view) {
    if (view !== 'studio') return view;

    if (!state.user || !state.token) {
        setAlert('info', 'Silakan login dengan akun creator untuk membuka Creator Studio.');
        return 'login';
    }

    if (state.user.role !== 'creator') {
        setAlert('error', 'Creator Studio hanya dapat diakses oleh akun dengan role creator.');
        return 'login';
    }

    return view;
}

function syncRouteGuard() {
    const requestedView = state.view;
    state.view = guardRoute(requestedView);
    if (state.view !== requestedView) {
        window.history.replaceState(null, '', `#/${state.view}`);
    }
}

function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function setAlert(type, message) {
    state.alert = { type, message };
}

function clearAlert() {
    state.alert = null;
}

function spinnerSvg(sizeClass = 'w-4 h-4') {
    return `<svg class="animate-spin ${sizeClass}" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
    </svg>`;
}

function renderFieldErrors(field) {
    const errs = state.formErrors?.[field];
    if (!errs || !errs.length) return '';
    return `<div class="mt-1.5 space-y-0.5">
        ${errs.map((msg) => `<p class="text-xs text-rose-400">${escapeHtml(msg)}</p>`).join('')}
    </div>`;
}

function isMediaInCollection(mediaId) {
    return state.collection.some((item) => item.id === mediaId);
}

async function loadMedia() {
    state.loading.media = true;
    render();
    try {
        state.media = await fetchMedia(state.searchQuery);
    } catch (error) {
        const parsed = parseApiError(error);
        setAlert('error', `Gagal memuat katalog: ${parsed.message}`);
    } finally {
        state.loading.media = false;
        render();
    }
}

async function loadCollection() {
    if (!state.user || !state.token) {
        state.collection = [];
        return;
    }
    state.loading.collection = true;
    render();
    try {
        state.collection = await fetchUserMedia(state.user.id);
    } catch (error) {
        const parsed = parseApiError(error);
        if (parsed.status === 401) {
            handleUnauthorized();
        }
        setAlert('error', `Gagal memuat koleksi: ${parsed.message}`);
    } finally {
        state.loading.collection = false;
        render();
    }
}

function handleUnauthorized() {
    clearSession();
    state.user = null;
    state.token = null;
    state.collection = [];
    state.view = 'login';
    if (window.location.hash !== '#/login') {
        window.location.hash = '#/login';
    }
}

async function initApp() {
    syncRouteGuard();
    state.loading.init = true;
    render();

    if (state.token) {
        try {
            state.user = await fetchMe();
            syncRouteGuard();
        } catch (error) {
            const parsed = parseApiError(error);
            if (parsed.status === 401) {
                handleUnauthorized();
                setAlert('info', 'Sesi Anda telah berakhir. Silakan login kembali.');
            }
        }
    }

    state.loading.init = false;
    await loadMedia();
    if (state.user) {
        await loadCollection();
    }
}

function renderNavbar() {
    const isCreator = state.user?.role === 'creator';

    return `
    <header class="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div class="flex items-center gap-6">
                <a href="#/" data-nav="home" class="flex items-center gap-2.5 group">
                    <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                        <svg class="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 010 1.972l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z" />
                        </svg>
                    </div>
                    <div>
                        <span class="text-lg font-bold tracking-tight text-white group-hover:text-cyan-300 transition">FlipPlay</span>
                        <span class="hidden sm:inline-block ml-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 border border-slate-700">JWT Studio</span>
                    </div>
                </a>

                <nav class="hidden md:flex items-center gap-1">
                    <button type="button" data-nav="home"
                        class="px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${state.view === 'home' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-900'}">
                        Katalog
                    </button>
                    ${state.user ? `
                        <button type="button" data-nav="collection"
                            class="px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${state.view === 'collection' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-900'}">
                            Koleksi Saya
                        </button>
                    ` : ''}
                    ${isCreator ? `
                        <button type="button" data-nav="studio"
                            class="px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer flex items-center gap-1.5 ${state.view === 'studio' ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40' : 'text-indigo-300 hover:bg-indigo-950/60 border border-transparent'}">
                            <span class="w-2 h-2 rounded-full bg-indigo-400"></span>
                            Creator Studio
                        </button>
                    ` : ''}
                </nav>
            </div>

            <div class="flex items-center gap-3">
                ${state.loading.init ? `
                    <div class="flex items-center gap-2 text-xs text-slate-400">
                        ${spinnerSvg('w-3.5 h-3.5')}
                        <span>Memeriksa sesi...</span>
                    </div>
                ` : state.user ? `
                    <div class="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800">
                        <div class="text-right">
                            <p class="text-xs font-semibold text-white leading-tight">${escapeHtml(state.user.name)}</p>
                            <p class="text-[11px] text-slate-400 leading-tight">${escapeHtml(state.user.email)}</p>
                        </div>
                        <span class="px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide rounded-md ${isCreator ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'}">
                            ${escapeHtml(state.user.role)}
                        </span>
                    </div>
                    <button type="button" id="btn-logout" ${state.loading.logout ? 'disabled' : ''}
                        class="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-rose-600/15 text-rose-300 hover:bg-rose-600/25 border border-rose-500/30 transition cursor-pointer disabled:opacity-50">
                        ${state.loading.logout ? `${spinnerSvg('w-4 h-4')} Keluar...` : 'Logout'}
                    </button>
                ` : `
                    <button type="button" data-nav="login"
                        class="px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${state.view === 'login' ? 'bg-slate-800 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-900'}">
                        Login
                    </button>
                    <button type="button" data-nav="register"
                        class="px-4 py-2 rounded-lg text-sm font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition cursor-pointer shadow-md shadow-cyan-500/20">
                        Register
                    </button>
                `}
            </div>
        </div>

        <!-- Mobile nav -->
        <div class="md:hidden border-t border-slate-800/80 px-4 py-2 flex items-center gap-2 overflow-x-auto">
            <button type="button" data-nav="home" class="px-3 py-1.5 rounded-lg text-xs font-medium ${state.view === 'home' ? 'bg-slate-800 text-white' : 'text-slate-400'}">Katalog</button>
            ${state.user ? `<button type="button" data-nav="collection" class="px-3 py-1.5 rounded-lg text-xs font-medium ${state.view === 'collection' ? 'bg-slate-800 text-white' : 'text-slate-400'}">Koleksi Saya</button>` : ''}
            ${isCreator ? `<button type="button" data-nav="studio" class="px-3 py-1.5 rounded-lg text-xs font-medium ${state.view === 'studio' ? 'bg-indigo-600/20 text-indigo-300' : 'text-indigo-300'}">Creator Studio</button>` : ''}
        </div>
    </header>`;
}

function renderAlert() {
    if (!state.alert) return '';
    const styles = {
        success: 'bg-emerald-950/70 border-emerald-500/40 text-emerald-200',
        error: 'bg-rose-950/70 border-rose-500/40 text-rose-200',
        info: 'bg-cyan-950/70 border-cyan-500/40 text-cyan-200',
    };
    const cls = styles[state.alert.type] || styles.info;
    return `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <div class="flex items-start justify-between gap-4 px-4 py-3 rounded-xl border ${cls}">
            <p class="text-sm font-medium">${escapeHtml(state.alert.message)}</p>
            <button type="button" id="btn-dismiss-alert" class="text-xs opacity-75 hover:opacity-100 cursor-pointer">Tutup</button>
        </div>
    </div>`;
}

function renderMediaCard(item, { showCollectionButton = true } = {}) {
    const inCollection = isMediaInCollection(item.id);
    const isToggling = state.loading.collectionToggleId === item.id;
    const thumbnailUrl = item.thumbnail_url;

    return `
    <article class="group rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 overflow-hidden flex flex-col transition shadow-sm hover:shadow-xl hover:shadow-black/30">
        <div class="relative aspect-video bg-slate-800/80 overflow-hidden">
            ${thumbnailUrl ? `
                <img src="${escapeHtml(thumbnailUrl)}" alt="${escapeHtml(item.title)}"
                    class="w-full h-full object-cover group-hover:scale-105 transition duration-300" loading="lazy" />
                <div class="thumbnail-fallback absolute inset-0 hidden items-center justify-center bg-slate-800 text-slate-400 text-xs" aria-hidden="true">
                    Gambar tidak dapat dimuat
                </div>
                <a href="${escapeHtml(thumbnailUrl)}" target="_blank" rel="noopener noreferrer"
                    class="absolute bottom-2.5 right-2.5 z-10 px-2.5 py-1 rounded-lg bg-slate-950/85 hover:bg-slate-950 text-[11px] font-medium text-cyan-300 border border-slate-700/80 backdrop-blur-sm transition">
                    Buka File
                </a>
            ` : `
                <div class="w-full h-full flex flex-col items-center justify-center text-slate-500 gap-1.5">
                    <svg class="w-8 h-8 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                    </svg>
                    <span class="text-xs">Tanpa Thumbnail</span>
                </div>
            `}
            <span class="absolute top-2.5 left-2.5 z-10 px-2.5 py-1 rounded-lg bg-slate-950/85 text-[11px] font-semibold text-white border border-slate-700/70 backdrop-blur-sm">
                ${escapeHtml(item.type)}
            </span>
        </div>

        <div class="p-4 flex-1 flex flex-col justify-between gap-3">
            <div>
                <h3 class="text-base font-semibold text-white line-clamp-1">${escapeHtml(item.title)}</h3>
                <p class="text-xs text-slate-400 mt-1">Genre: <span class="text-slate-300">${escapeHtml(item.genre)}</span></p>
            </div>

            ${showCollectionButton && state.user ? `
                <button type="button" data-toggle-collection="${item.id}" ${isToggling ? 'disabled' : ''}
                    class="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${inCollection
                ? 'bg-slate-800 hover:bg-rose-950/70 text-slate-200 hover:text-rose-300 border border-slate-700 hover:border-rose-500/40'
                : 'bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30'}">
                    ${isToggling ? `${spinnerSvg('w-3.5 h-3.5')} Memproses...` : (inCollection ? 'Hapus dari Koleksi' : '+ Simpan ke Koleksi')}
                </button>
            ` : ''}
        </div>
    </article>`;
}
function renderHomeView() {
    return `
    <section class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
                <h1 class="text-2xl sm:text-3xl font-bold text-white tracking-tight">Katalog FlipPlay</h1>
                <p class="text-sm text-slate-400 mt-1">Jelajahi film, serial, dan konten pilihan dari kreator FlipPlay.</p>
            </div>

            <form id="form-search" class="flex items-center gap-2 w-full sm:w-auto">
                <input type="text" id="input-search" value="${escapeHtml(state.searchQuery)}"
                    placeholder="Cari judul konten..."
                    class="w-full sm:w-64 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500" />
                <button type="submit" ${state.loading.media ? 'disabled' : ''}
                    class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-medium text-white transition cursor-pointer disabled:opacity-50">
                    Cari
                </button>
            </form>
        </div>

        ${state.loading.media ? `
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                ${[1, 2, 3].map(() => `
                    <div class="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden animate-pulse">
                        <div class="aspect-video bg-slate-800"></div>
                        <div class="p-4 space-y-2.5">
                            <div class="h-4 bg-slate-800 rounded w-2/3"></div>
                            <div class="h-3 bg-slate-800 rounded w-1/3"></div>
                        </div>
                    </div>
                `).join('')}
            </div>
        ` : state.media.length === 0 ? `
            <div class="rounded-2xl bg-slate-900/50 border border-slate-800 p-10 text-center">
                <p class="text-slate-300 font-medium">Belum ada konten media ditemukan.</p>
                <p class="text-xs text-slate-500 mt-1">Creator dapat menambahkan konten baru melalui Creator Studio.</p>
            </div>
        ` : `
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                ${state.media.map((item) => renderMediaCard(item)).join('')}
            </div>
        `}
    </section>`;
}

function renderLoginView() {
    return `
    <section class="max-w-md mx-auto">
        <div class="rounded-2xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 shadow-2xl">
            <h1 class="text-2xl font-bold text-white">Masuk ke FlipPlay</h1>
            <p class="text-sm text-slate-400 mt-1">Login dengan akun Anda untuk mendapatkan token JWT.</p>

            <form id="form-login" class="mt-6 space-y-4">
                <div>
                    <label for="login-email" class="block text-xs font-medium text-slate-300 mb-1.5">Email</label>
                    <input type="email" id="login-email" name="email" required placeholder="nama@example.com"
                        class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500" />
                    ${renderFieldErrors('email')}
                </div>

                <div>
                    <label for="login-password" class="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
                    <input type="password" id="login-password" name="password" required placeholder="••••••••"
                        class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500" />
                    ${renderFieldErrors('password')}
                </div>

                <button type="submit" ${state.loading.auth ? 'disabled' : ''}
                    class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition cursor-pointer disabled:opacity-50">
                    ${state.loading.auth ? `${spinnerSvg('w-4 h-4')} Memproses Login...` : 'Login'}
                </button>
            </form>

            <div class="mt-5 pt-5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span>Belum punya akun?</span>
                <button type="button" data-nav="register" class="text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer">Daftar di sini</button>
            </div>
        </div>
    </section>`;
}

function renderRegisterView() {
    return `
    <section class="max-w-md mx-auto">
        <div class="rounded-2xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 shadow-2xl">
            <h1 class="text-2xl font-bold text-white">Daftar Akun Baru</h1>
            <p class="text-sm text-slate-400 mt-1">Pendaftaran publik otomatis mendapatkan role <span class="text-emerald-300 font-medium">user</span>.</p>

            <form id="form-register" class="mt-6 space-y-4">
                <div>
                    <label for="reg-name" class="block text-xs font-medium text-slate-300 mb-1.5">Nama Lengkap</label>
                    <input type="text" id="reg-name" name="name" required placeholder="Nama Anda"
                        class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500" />
                    ${renderFieldErrors('name')}
                </div>

                <div>
                    <label for="reg-email" class="block text-xs font-medium text-slate-300 mb-1.5">Email</label>
                    <input type="email" id="reg-email" name="email" required placeholder="nama@example.com"
                        class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500" />
                    ${renderFieldErrors('email')}
                </div>

                <div>
                    <label for="reg-password" class="block text-xs font-medium text-slate-300 mb-1.5">Password (min. 8 karakter)</label>
                    <input type="password" id="reg-password" name="password" required placeholder="••••••••"
                        class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500" />
                    ${renderFieldErrors('password')}
                </div>

                <div>
                    <label for="reg-password-confirmation" class="block text-xs font-medium text-slate-300 mb-1.5">Konfirmasi Password</label>
                    <input type="password" id="reg-password-confirmation" name="password_confirmation" required placeholder="••••••••"
                        class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500" />
                </div>

                <button type="submit" ${state.loading.auth ? 'disabled' : ''}
                    class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition cursor-pointer disabled:opacity-50">
                    ${state.loading.auth ? `${spinnerSvg('w-4 h-4')} Mendaftarkan...` : 'Daftar Sekarang'}
                </button>
            </form>

            <div class="mt-5 pt-5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span>Sudah punya akun?</span>
                <button type="button" data-nav="login" class="text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer">Login di sini</button>
            </div>
        </div>
    </section>`;
}

function renderCollectionView() {
    if (!state.user) {
        return `
        <section class="max-w-lg mx-auto rounded-2xl bg-slate-900/80 border border-rose-500/30 p-8 text-center space-y-4">
            <h1 class="text-xl font-bold text-white">Autentikasi Diperlukan (401)</h1>
            <p class="text-sm text-slate-400">Anda harus login terlebih dahulu untuk melihat koleksi pribadi Anda.</p>
            <button type="button" data-nav="login" class="px-5 py-2 rounded-xl bg-cyan-500 text-slate-950 text-sm font-semibold cursor-pointer">Login Sekarang</button>
        </section>`;
    }

    return `
    <section class="space-y-6">
        <div class="flex items-center justify-between gap-4">
            <div>
                <h1 class="text-2xl font-bold text-white">Koleksi Saya</h1>
                <p class="text-sm text-slate-400 mt-1">Daftar media yang Anda simpan ke akun ${escapeHtml(state.user.name)}.</p>
            </div>
            <button type="button" id="btn-refresh-collection" ${state.loading.collection ? 'disabled' : ''}
                class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white cursor-pointer disabled:opacity-50">
                ${state.loading.collection ? `${spinnerSvg('w-3.5 h-3.5')} Memuat...` : 'Muat Ulang'}
            </button>
        </div>

        ${state.loading.collection ? `
            <div class="flex items-center gap-3 text-sm text-slate-400 py-8">
                ${spinnerSvg('w-5 h-5')}
                <span>Mengambil koleksi Anda...</span>
            </div>
        ` : state.collection.length === 0 ? `
            <div class="rounded-2xl bg-slate-900/50 border border-slate-800 p-10 text-center space-y-3">
                <p class="text-slate-300 font-medium">Koleksi Anda masih kosong.</p>
                <button type="button" data-nav="home" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white cursor-pointer">Jelajahi Katalog</button>
            </div>
        ` : `
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                ${state.collection.map((item) => renderMediaCard(item)).join('')}
            </div>
        `}
    </section>`;
}

function renderStudioView() {
    if (!state.user) {
        return `
        <section class="max-w-lg mx-auto rounded-2xl bg-slate-900/80 border border-rose-500/30 p-8 text-center space-y-4">
            <span class="inline-block px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 text-xs font-semibold">401 Unauthorized</span>
            <h1 class="text-xl font-bold text-white">Akses Creator Studio Ditolak</h1>
            <p class="text-sm text-slate-400">Anda belum login. Silakan login menggunakan akun dengan role <code class="text-indigo-300">creator</code>.</p>
            <button type="button" data-nav="login" class="px-5 py-2 rounded-xl bg-cyan-500 text-slate-950 text-sm font-semibold cursor-pointer">Ke Halaman Login</button>
        </section>`;
    }

    if (state.user.role !== 'creator') {
        return `
        <section class="max-w-lg mx-auto rounded-2xl bg-slate-900/80 border border-amber-500/30 p-8 text-center space-y-4">
            <span class="inline-block px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-semibold">403 Forbidden</span>
            <h1 class="text-xl font-bold text-white">Hak Akses Tidak Mencukupi</h1>
            <p class="text-sm text-slate-400">Akun Anda memiliki role <code class="text-emerald-300">${escapeHtml(state.user.role)}</code>. Creator Studio hanya dapat diakses oleh role <code class="text-indigo-300">creator</code>.</p>
            <button type="button" data-nav="home" class="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold cursor-pointer">Kembali ke Katalog</button>
        </section>`;
    }

    const editing = state.editingMedia;
    const previewUrl = state.thumbnailPreviewUrl || editing?.thumbnail_url || null;

    return `
    <section class="space-y-8">
        <div>
            <span class="inline-block px-2.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-500/30 mb-2">Role: Creator</span>
            <h1 class="text-2xl sm:text-3xl font-bold text-white">Creator Studio</h1>
            <p class="text-sm text-slate-400 mt-1">Kelola konten FlipPlay dan unggah thumbnail menggunakan FormData.</p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <!-- Form Create / Edit -->
            <div class="lg:col-span-5 rounded-2xl bg-slate-900/90 border border-slate-800 p-6">
                <div class="flex items-center justify-between mb-4">
                    <h2 class="text-lg font-semibold text-white">${editing ? 'Edit Konten Media' : 'Tambah Konten Baru'}</h2>
                    ${editing ? `<button type="button" id="btn-cancel-edit" class="text-xs text-slate-400 hover:text-white cursor-pointer">Batal Edit</button>` : ''}
                </div>

                <form id="form-studio" class="space-y-4">
                    <div>
                        <label for="studio-title" class="block text-xs font-medium text-slate-300 mb-1.5">Judul Konten</label>
                        <input type="text" id="studio-title" name="title" required value="${escapeHtml(state.studioForm.title)}"
                            placeholder="Contoh: Nebula Horizon"
                            class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500" />
                        ${renderFieldErrors('title')}
                    </div>

                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label for="studio-type" class="block text-xs font-medium text-slate-300 mb-1.5">Tipe</label>
                            <select id="studio-type" name="type" required
                                class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500">
                                ${['Movie', 'Series', 'Anime', 'Documentary', 'Music', 'Short'].map((t) => `
                                    <option value="${t}" ${state.studioForm.type === t ? 'selected' : ''}>${t}</option>
                                `).join('')}
                            </select>
                            ${renderFieldErrors('type')}
                        </div>

                        <div>
                            <label for="studio-genre" class="block text-xs font-medium text-slate-300 mb-1.5">Genre</label>
                            <input type="text" id="studio-genre" name="genre" required value="${escapeHtml(state.studioForm.genre)}"
                                placeholder="Contoh: Sci-Fi"
                                class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500" />
                            ${renderFieldErrors('genre')}
                        </div>
                    </div>

                    <div>
                        <label for="studio-thumbnail" class="block text-xs font-medium text-slate-300 mb-1.5">
                            Cover / Thumbnail (JPG, PNG, WEBP, maks. 2 MB)
                        </label>
                        <input type="file" id="studio-thumbnail" name="thumbnail" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                            class="block w-full text-xs text-slate-400 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-500/20 file:text-indigo-300 hover:file:bg-indigo-500/30 cursor-pointer" />
                        ${renderFieldErrors('thumbnail')}

                        ${previewUrl ? `
                            <div class="mt-3 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 aspect-video">
                                <img src="${escapeHtml(previewUrl)}" alt="Preview Thumbnail" class="w-full h-full object-cover" />
                            </div>
                        ` : ''}
                    </div>

                    <button type="submit" ${state.loading.studioSubmit ? 'disabled' : ''}
                        class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-sm transition cursor-pointer disabled:opacity-50">
                        ${state.loading.studioSubmit
            ? `${spinnerSvg('w-4 h-4')} Mengunggah & Menyimpan...`
            : (editing ? 'Simpan Perubahan' : 'Publikasikan Konten')}
                    </button>
                </form>
            </div>

            <!-- List Content -->
            <div class="lg:col-span-7 space-y-4">
                <div class="flex items-center justify-between">
                    <h2 class="text-lg font-semibold text-white">Daftar Konten (${state.media.length})</h2>
                    <button type="button" id="btn-refresh-studio" ${state.loading.media ? 'disabled' : ''}
                        class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer disabled:opacity-50">
                        Refresh
                    </button>
                </div>

                ${state.loading.media ? `
                    <div class="flex items-center gap-2.5 text-sm text-slate-400 py-6">
                        ${spinnerSvg('w-4 h-4')}
                        <span>Memuat daftar konten...</span>
                    </div>
                ` : state.media.length === 0 ? `
                    <div class="rounded-2xl bg-slate-900/50 border border-slate-800 p-8 text-center text-sm text-slate-400">
                        Belum ada konten. Gunakan formulir di sebelah kiri untuk menambahkan konten pertama.
                    </div>
                ` : `
                    <div class="space-y-3">
                        ${state.media.map((item) => {
                const isDeleting = state.loading.studioDeleteId === item.id;
                return `
                            <div class="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5 flex items-center justify-between gap-4">
                                <div class="flex items-center gap-3.5 min-w-0">
                                    <div class="w-20 h-12 rounded-lg bg-slate-800 overflow-hidden shrink-0">
                                        ${item.thumbnail_url
                        ? `<img src="${escapeHtml(item.thumbnail_url)}" alt="${escapeHtml(item.title)}" class="w-full h-full object-cover" onerror="this.replaceWith(Object.assign(document.createElement('div'), { className: 'w-full h-full flex items-center justify-center text-[10px] text-slate-500', textContent: 'No Img' }))" />`
                        : `<div class="w-full h-full flex items-center justify-center text-[10px] text-slate-500">No Img</div>`}
                                    </div>
                                    <div class="min-w-0">
                                        <h3 class="text-sm font-semibold text-white truncate">${escapeHtml(item.title)}</h3>
                                        <p class="text-xs text-slate-400">${escapeHtml(item.type)} • ${escapeHtml(item.genre)}</p>

                                    </div>
                                </div>

                                <div class="flex items-center gap-2 shrink-0">
                                    <button type="button" data-edit-media="${item.id}"
                                        class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer">
                                        Edit
                                    </button>
                                    <button type="button" data-delete-media="${item.id}" ${isDeleting ? 'disabled' : ''}
                                        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600/15 hover:bg-rose-600/25 text-xs font-medium text-rose-300 border border-rose-500/30 cursor-pointer disabled:opacity-50">
                                        ${isDeleting ? `${spinnerSvg('w-3 h-3')} Hapus...` : 'Hapus'}
                                    </button>
                                </div>
                            </div>`;
            }).join('')}
                    </div>
                `}
            </div>
        </div>
    </section>`;
}

function renderFooter() {
    return `
    <footer class="border-t border-slate-800/80 mt-12">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div class="flex flex-col items-center sm:items-start gap-1.5 min-w-0">
                <span class="text-xs font-semibold text-slate-300">FlipPlay</span>
                <div class="flex items-center justify-center sm:justify-start gap-2 min-w-0 text-xs text-slate-500">
                    <span class="shrink-0">API</span>
                    <code class="max-w-full truncate rounded-md border border-slate-800 bg-slate-900/80 px-2 py-1 text-slate-400">${escapeHtml(API_BASE_URL)}</code>
                </div>
            </div>
            <button type="button" id="btn-test-protected" ${state.loading.protectedCheck ? 'disabled' : ''}
                class="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-950/30 transition hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 cursor-pointer disabled:cursor-wait disabled:opacity-60">
                ${state.loading.protectedCheck
        ? `${spinnerSvg('w-3.5 h-3.5')} Memeriksa...`
        : `<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" class="w-4 h-4">
                    <path d="M10 2.5 4 5v4.3c0 3.7 2.6 6.3 6 8.2 3.4-1.9 6-4.5 6-8.2V5l-6-2.5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                    <path d="m7.5 9.8 1.7 1.7 3.4-3.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg> Cek sesi`}
            </button>
        </div>
    </footer>`;
}

function render() {
    const app = document.getElementById('app');
    if (!app) return;

    let mainContent = '';
    if (state.view === 'login') {
        mainContent = renderLoginView();
    } else if (state.view === 'register') {
        mainContent = renderRegisterView();
    } else if (state.view === 'collection') {
        mainContent = renderCollectionView();
    } else if (state.view === 'studio') {
        mainContent = renderStudioView();
    } else {
        mainContent = renderHomeView();
    }

    app.innerHTML = `
        ${renderNavbar()}
        ${renderAlert()}
        <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
            ${mainContent}
        </main>
        ${renderFooter()}
    `;

    bindEvents();
}

function bindEvents() {
    document.querySelectorAll('.thumbnail-fallback').forEach((fallback) => {
        const image = fallback.previousElementSibling;
        image?.addEventListener('error', () => {
            fallback.classList.remove('hidden');
            fallback.classList.add('flex');
        }, { once: true });
    });

    document.querySelectorAll('[data-nav]').forEach((el) => {
        el.addEventListener('click', (e) => {
            e.preventDefault();
            clearAlert();
            navigate(el.getAttribute('data-nav'));
        });
    });

    document.getElementById('btn-dismiss-alert')?.addEventListener('click', () => {
        clearAlert();
        render();
    });

    document.getElementById('btn-logout')?.addEventListener('click', async () => {
        state.loading.logout = true;
        render();
        try {
            await logout();
            state.user = null;
            state.token = null;
            state.collection = [];
            state.editingMedia = null;
            setAlert('info', 'Anda telah logout dan token JWT telah dihapus.');
            navigate('home');
        } catch (error) {
            const parsed = parseApiError(error);
            state.user = null;
            state.token = null;
            state.collection = [];
            if (parsed.status === 401) {
                setAlert('info', `Sesi tidak valid atau telah berakhir. Silakan login kembali. ${parsed.message}`);
                navigate('login');
            } else {
                setAlert('info', `Logout selesai (${parsed.message}).`);
                navigate('home');
            }
        } finally {
            state.loading.logout = false;
            render();
        }
    });

    document.getElementById('btn-test-protected')?.addEventListener('click', async () => {
        state.loading.protectedCheck = true;
        render();
        try {
            const user = await fetchMe();
            state.user = user;
            setAlert('success', `Token valid sebagai ${user.name}`);
            const successAlert = state.alert;
            window.setTimeout(() => {
                if (state.alert === successAlert) {
                    clearAlert();
                    render();
                }
            }, 5000);
        } catch (error) {
            const parsed = parseApiError(error);
            if (parsed.status === 401) {
                handleUnauthorized();
            }
            setAlert('error', `Aksi protected ditolak (HTTP ${parsed.status || 'ERR'}): ${parsed.message}`);
        } finally {
            state.loading.protectedCheck = false;
            render();
        }
    });

    document.getElementById('form-search')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        state.searchQuery = document.getElementById('input-search')?.value || '';
        await loadMedia();
    });

    document.getElementById('form-login')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        state.formErrors = {};
        clearAlert();
        state.loading.auth = true;
        render();

        const form = e.target;
        const payload = {
            email: form.email.value,
            password: form.password.value,
        };

        try {
            const data = await login(payload);
            state.token = data?.token?.access_token || getStoredToken();
            state.user = data?.user || getStoredUser();
            setAlert('success', `Selamat datang kembali, ${state.user.name}!`);
            await loadCollection();
            navigate(state.user?.role === 'creator' ? 'studio' : (state.user ? 'home' : 'login'));
        } catch (error) {
            const parsed = parseApiError(error);
            state.formErrors = parsed.errors;
            setAlert('error', parsed.message);
        } finally {
            state.loading.auth = false;
            render();
        }
    });

    document.getElementById('form-register')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        state.formErrors = {};
        clearAlert();
        state.loading.auth = true;
        render();

        const form = e.target;
        const payload = {
            name: form.name.value,
            email: form.email.value,
            password: form.password.value,
            password_confirmation: form.password_confirmation.value,
        };

        try {
            const data = await register(payload);
            state.token = data?.token?.access_token || getStoredToken();
            state.user = data?.user || getStoredUser();
            setAlert('success', `Registrasi berhasil! Anda login sebagai ${state.user.name} (${state.user.role}).`);
            await loadCollection();
            navigate(state.user ? 'home' : 'login');
        } catch (error) {
            const parsed = parseApiError(error);
            state.formErrors = parsed.errors;
            setAlert('error', parsed.message);
        } finally {
            state.loading.auth = false;
            render();
        }
    });

    document.querySelectorAll('[data-toggle-collection]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            if (!state.user) {
                setAlert('error', 'Silakan login untuk mengelola koleksi.');
                render();
                return;
            }
            const mediaId = Number(btn.getAttribute('data-toggle-collection'));
            state.loading.collectionToggleId = mediaId;
            render();

            try {
                if (isMediaInCollection(mediaId)) {
                    await detachUserMedia(state.user.id, mediaId);
                    setAlert('info', 'Media dihapus dari koleksi Anda.');
                } else {
                    await attachUserMedia(state.user.id, mediaId);
                    setAlert('success', 'Media ditambahkan ke koleksi Anda.');
                }
                await loadCollection();
            } catch (error) {
                const parsed = parseApiError(error);
                if (parsed.status === 401) {
                    handleUnauthorized();
                }
                setAlert('error', parsed.message);
            } finally {
                state.loading.collectionToggleId = null;
                render();
            }
        });
    });

    document.getElementById('btn-refresh-collection')?.addEventListener('click', loadCollection);
    document.getElementById('btn-refresh-studio')?.addEventListener('click', loadMedia);

    document.getElementById('studio-title')?.addEventListener('input', (e) => {
        state.studioForm.title = e.target.value;
    });
    document.getElementById('studio-type')?.addEventListener('change', (e) => {
        state.studioForm.type = e.target.value;
    });
    document.getElementById('studio-genre')?.addEventListener('input', (e) => {
        state.studioForm.genre = e.target.value;
    });

    document.getElementById('studio-thumbnail')?.addEventListener('change', (e) => {
        const file = e.target.files?.[0] || null;
        state.selectedFile = file;
        if (state.thumbnailPreviewUrl) {
            URL.revokeObjectURL(state.thumbnailPreviewUrl);
            state.thumbnailPreviewUrl = null;
        }
        if (file) {
            state.thumbnailPreviewUrl = URL.createObjectURL(file);
        }
        render();
    });

    document.getElementById('btn-cancel-edit')?.addEventListener('click', () => {
        state.editingMedia = null;
        state.studioForm = { title: '', type: 'Movie', genre: '' };
        state.selectedFile = null;
        state.formErrors = {};
        if (state.thumbnailPreviewUrl) {
            URL.revokeObjectURL(state.thumbnailPreviewUrl);
            state.thumbnailPreviewUrl = null;
        }
        render();
    });

    document.getElementById('form-studio')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        state.formErrors = {};
        clearAlert();
        state.loading.studioSubmit = true;
        render();

        const form = e.target;
        const payload = {
            title: form.title.value,
            type: form.type.value,
            genre: form.genre.value,
            thumbnailFile: state.selectedFile || form.thumbnail?.files?.[0] || null,
        };

        try {
            if (state.editingMedia) {
                await updateCreatorMedia(state.editingMedia.id, payload);
                setAlert('success', 'Konten media berhasil diperbarui.');
                state.editingMedia = null;
            } else {
                await createCreatorMedia(payload);
                setAlert('success', 'Konten baru berhasil dipublikasikan ke katalog FlipPlay!');
            }
            state.studioForm = { title: '', type: 'Movie', genre: '' };
            state.selectedFile = null;
            if (state.thumbnailPreviewUrl) {
                URL.revokeObjectURL(state.thumbnailPreviewUrl);
                state.thumbnailPreviewUrl = null;
            }
            await loadMedia();
        } catch (error) {
            const parsed = parseApiError(error);
            if (parsed.status === 401) {
                handleUnauthorized();
            }
            state.formErrors = parsed.errors;
            setAlert('error', parsed.message);
        } finally {
            state.loading.studioSubmit = false;
            render();
        }
    });

    document.querySelectorAll('[data-edit-media]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const id = Number(btn.getAttribute('data-edit-media'));
            const item = state.media.find((m) => m.id === id) || null;
            state.editingMedia = item;
            state.studioForm = item
                ? { title: item.title, type: item.type, genre: item.genre }
                : { title: '', type: 'Movie', genre: '' };
            state.selectedFile = null;
            state.formErrors = {};
            if (state.thumbnailPreviewUrl) {
                URL.revokeObjectURL(state.thumbnailPreviewUrl);
                state.thumbnailPreviewUrl = null;
            }
            render();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    });

    document.querySelectorAll('[data-delete-media]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const id = Number(btn.getAttribute('data-delete-media'));
            state.loading.studioDeleteId = id;
            render();
            try {
                await deleteCreatorMedia(id);
                setAlert('info', 'Konten media berhasil dihapus.');
                if (state.editingMedia?.id === id) {
                    state.editingMedia = null;
                }
                await loadMedia();
            } catch (error) {
                const parsed = parseApiError(error);
                if (parsed.status === 401) {
                    handleUnauthorized();
                }
                setAlert('error', parsed.message);
            } finally {
                state.loading.studioDeleteId = null;
                render();
            }
        });
    });
}

window.addEventListener('hashchange', () => {
    const requestedView = getViewFromHash();
    state.view = guardRoute(requestedView);
    state.formErrors = {};
    if (state.view !== requestedView) {
        window.history.replaceState(null, '', `#/${state.view}`);
    }
    render();
});

initApp();
