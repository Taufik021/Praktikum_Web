# FlipPlay — Platform Streaming & Creator Studio

Aplikasi web **FlipPlay** yang menghubungkan **REST API Laravel (JWT Authentication, Role-Based Access Control, File Upload, dan CORS)** dengan **Frontend SPA** berbasis Vite, Tailwind CSS, dan Axios.

## Fitur Utama

- **Autentikasi JWT**: Registrasi (otomatis role `user`), Login, penyimpanan token JWT di `localStorage`, lampiran header `Authorization: Bearer <token>` otomatis pada setiap request terproteksi, dan Logout dengan revokasi token.
- **Role-Based UI**:
  - Pengguna umum (`user`) melihat katalog FlipPlay dan dapat mengelola **Koleksi Saya**.
  - Menu & halaman **Creator Studio** hanya ditampilkan kepada pengguna dengan role `creator` dan dilindungi di sisi frontend maupun backend (`401`/`403`).
- **Upload File (`FormData`)**: Creator dapat mengunggah dan memperbarui cover/thumbnail gambar (`JPG`, `PNG`, `WEBP`, maks. 2 MB) menggunakan `FormData`, dengan pratinjau langsung dan tampilan file melalui URL publik dari API.
- **Loading State & Error Handling**: Indikator loading pada setiap proses fetch/submit dan penanganan pesan error terstruktur termasuk error validasi (`422`), `401`, dan `403`.
- **Konfigurasi Terpusat**: Base URL API dikonfigurasi melalui environment variable `VITE_API_BASE_URL` pada `resources/js/config/api.js`.

---

## Persyaratan Sistem

- PHP >= 8.2 & Composer
- Node.js >= 20 & npm
- Database MySQL atau SQLite

---

## Cara Menjalankan Project

1. **Clone repository & masuk ke direktori project**
   ```bash
   git clone <url-repository>
   cd Demo_4_5_6
   ```

2. **Install dependensi backend & frontend**
   ```bash
   composer install
   npm install
   ```

3. **Salin dan sesuaikan file environment**
   ```bash
   cp .env.example .env
   php artisan key:generate
   ```
   Jika memakai SQLite dan file database belum tersedia, buat `database/database.sqlite` terlebih dahulu (`New-Item database/database.sqlite -ItemType File` di PowerShell atau `touch database/database.sqlite` di macOS/Linux).
   Pastikan variabel berikut disesuaikan pada `.env`:
   - Konfigurasi database (`DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`)
   - `VITE_API_BASE_URL=http://127.0.0.1:8000/api`
   - `CORS_ALLOWED_ORIGINS=*` (isi dengan domain frontend saat production)
   - `JWT_SECRET=` (opsional; jika kosong menggunakan `APP_KEY`)

4. **Jalankan migrasi, seeder, dan storage link**
   ```bash
   php artisan migrate --seed
   php artisan storage:link
   ```

5. **Build aset frontend & jalankan server**
   ```bash
   npm run build
   php artisan serve
   ```
   Untuk mode pengembangan dengan hot-reload Vite:
   ```bash
   npm run dev
   ```
   Akses aplikasi di `http://127.0.0.1:8000`.

---

## Akun Demo

Seeder menyediakan akun Creator bawaan:
- **Email**: `creator@example.com`
- **Password**: `password`
- **Role**: `creator`

Seeder juga menyediakan akun pengguna:
- **Email**: `test@example.com`
- **Password**: `password`
- **Role**: `user`

Untuk menguji pendaftaran pengguna baru, daftar melalui halaman **Register** di frontend atau endpoint `POST /api/auth/register`. Pendaftaran publik selalu menghasilkan role `user`.

## Langkah Verifikasi Demo

1. Jalankan backend dan frontend sesuai langkah di atas, lalu buka `http://127.0.0.1:8000`.
2. Daftar akun baru atau login sebagai `test@example.com`. Katalog dimuat dari API dan menu **Creator Studio** tidak ditampilkan.
3. Buka URL `http://127.0.0.1:8000/#/studio`. Akun tanpa login atau dengan role `user` diarahkan ke halaman login dengan pesan akses.
4. Logout, lalu login dengan akun `creator@example.com`. Menu **Creator Studio** akan tersedia.
5. Tambahkan konten dari form Creator Studio. Coba kirim data tidak valid untuk melihat pesan validasi per field.
6. Pilih cover JPG, PNG, atau WEBP (maks. 2 MB) dan publikasikan. Upload dikirim sebagai `FormData`; thumbnail ditampilkan menggunakan `thumbnail_url` dari API. Konten baru juga muncul di katalog.
7. Gunakan tombol **Edit** atau **Hapus** pada daftar konten untuk memverifikasi perubahan.
8. Untuk menguji sesi berakhir, hapus `flipplay_jwt_token` dari `localStorage` melalui DevTools, lalu pilih **Uji Aksi Protected (/auth/me)**. Aplikasi menghapus sesi lokal dan mengarahkan ke login dengan pesan 401.
9. Login kembali, lalu logout. Logout memanggil endpoint API dan menghapus token serta data user dari `localStorage`.

---

## Dokumentasi API & Postman

- **Dokumentasi Endpoint API** (Method, Endpoint, Auth, Role, Deskripsi): [`docs/api-documentation.md`](docs/api-documentation.md)
- **Postman Collection**: [`postman/FlipPlay.postman_collection.json`](postman/FlipPlay.postman_collection.json)
- **Panduan Pengujian Postman**: [`docs/creator-studio-postman.md`](docs/creator-studio-postman.md)

---

## Pengujian Otomatis

```bash
php artisan test
```
