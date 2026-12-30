# FlipPlay

FlipPlay adalah aplikasi katalog hiburan dengan **Laravel REST API** dan **frontend single-page**. Pengguna dapat menjelajahi film, serial, anime, dokumenter, dan konten lainnya; menyimpan pilihan ke koleksi; serta, dengan akun creator, mengelola konten dan thumbnail.

## Fitur

- **Katalog konten** dengan pencarian berdasarkan judul.
- **Akun dan autentikasi JWT**: daftar, login, validasi sesi, dan logout.
- **Koleksi pribadi**: pengguna yang login dapat menyimpan dan menghapus konten dari koleksi.
- **Creator Studio**: creator dapat menambah, mengedit, dan menghapus konten.
- **Unggah thumbnail** JPG, PNG, atau WEBP hingga 2 MB, termasuk pratinjau gambar.
- **Menu navigasi ringkas** di tombol hamburger, dengan pilihan sesuai status login dan role.
- **Pemeriksaan sesi** melalui tombol **Cek sesi** di footer. Notifikasi aplikasi hilang otomatis setelah 5 detik.
- **Tampilan responsif** dengan tema biru gelap, card navy, dan aksen biru.
- Penanganan status loading, validasi formulir, serta respons API seperti `401`, `403`, dan `422`.

## Teknologi

- PHP 8.2 atau lebih baru, Laravel 12
- MySQL atau SQLite
- Node.js dan npm, Vite 7
- Tailwind CSS 4, Axios
- JWT untuk autentikasi API

## Menjalankan aplikasi

Pastikan PHP, Composer, Node.js, npm, dan ekstensi PHP yang dibutuhkan Laravel sudah tersedia.

### 1. Pasang dependensi

Dari folder proyek:

```bash
composer install
npm install
```

### 2. Siapkan konfigurasi lokal

Salin `.env.example` menjadi `.env`, lalu buat application key:

```powershell
Copy-Item .env.example .env
php artisan key:generate
```

Konfigurasi contoh memakai SQLite. Jika file database belum ada, buat terlebih dahulu:

```powershell
if (!(Test-Path database\database.sqlite)) {
    New-Item database\database.sqlite -ItemType File
}
```

Pastikan `.env` berisi konfigurasi database yang sesuai. Untuk alamat API lokal, gunakan:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

Jika `VITE_API_BASE_URL` tidak diisi, frontend menggunakan alamat `/api` pada origin yang sama. Sesuaikan `CORS_ALLOWED_ORIGINS` untuk domain frontend yang digunakan, terutama di luar lingkungan lokal.

### 3. Siapkan database dan penyimpanan gambar

```bash
php artisan migrate --seed
php artisan storage:link
```

Seeder membuat akun demo di bawah. Simpan gambar yang diunggah pada storage publik agar thumbnail dapat ditampilkan.

### 4. Jalankan aplikasi

Untuk penggunaan lokal, jalankan backend:

```bash
php artisan serve
```

Kemudian buka `http://127.0.0.1:8000`.

Untuk pengembangan dengan hot reload, jalankan Vite di terminal lain:

```bash
npm run dev
```

Untuk membangun aset produksi, jalankan:

```bash
npm run build
```

## Akun demo

| Role | Email | Password |
|---|---|---|
| Creator | `creator@example.com` | `password` |
| User | `test@example.com` | `password` |

Pendaftaran publik membuat akun dengan role `user`. Akun creator demo dibuat oleh seeder.

## Alur penggunaan

1. Buka katalog FlipPlay untuk melihat dan mencari konten.
2. Login menggunakan akun demo atau daftar akun baru.
3. Buka menu hamburger di kanan atas. Setelah login, menu menyediakan **Katalog**, **Koleksi Saya**, dan **Logout**.
4. Pilih **Simpan ke Koleksi** pada konten untuk menambahkannya ke koleksi pribadi.
5. Login sebagai creator untuk membuka **Creator Studio** dari menu. Tambahkan konten melalui formulir, lalu publikasikan; konten dapat diedit atau dihapus dari daftar.
6. Klik **Cek sesi** di footer untuk menguji endpoint terlindungi `/api/auth/me`. Jika berhasil, aplikasi menampilkan konfirmasi validitas token dan nama pengguna selama 5 detik.

## Pengujian akses dan sesi

- Buka `http://127.0.0.1:8000/#/studio` tanpa login atau sebagai user. Akses Creator Studio dibatasi.
- Login dengan akun creator untuk mengakses fitur pengelolaan konten.
- Gunakan **Cek sesi** untuk menguji token. Jika token tidak berlaku, aplikasi menangani respons `401` dan mengarahkan pengguna untuk login kembali.
- Coba kirim formulir Creator Studio dengan input tidak valid untuk melihat pesan validasi.

## Dokumentasi API dan Postman

- [Dokumentasi endpoint API](docs/api-documentation.md)
- [Postman Collection](postman/FlipPlay.postman_collection.json)
- [Panduan pengujian Creator Studio dengan Postman](docs/creator-studio-postman.md)

Base URL API lokal: `http://127.0.0.1:8000/api`. Endpoint yang memerlukan autentikasi menggunakan token JWT.

## Pengujian otomatis

Jalankan pengujian backend Laravel:

```bash
php artisan test
```
