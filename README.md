# Ngekos Yuk: Website Fullstack Pengelolaan Kos

Website untuk satu usaha kos. Pengunjung bisa melihat kamar dan memesan tanpa akun. Pemilik dan penghuni masuk ke dashboard masing-masing.

## Struktur Proyek

```
ngekos-yuk/
├── database/schema.sql    Skema tabel PostgreSQL (sesuai rancangan PDF)
├── backend/               Express.js + PostgreSQL (API dan data dummy)
├── frontend/              React + Vite + Tailwind CSS (tampilan)
├── postman/               Koleksi Postman untuk menguji API
└── README.md
```

Stack sesuai dokumen syarat: HTML dan CSS (Tailwind), JavaScript, React dan Vite, Express.js, PostgreSQL.

## 1. Prasyarat

- Node.js versi 18 atau lebih baru
- PostgreSQL versi 14 atau lebih baru, beserta pgAdmin
- Postman (untuk menguji API)

## 2. Buat database di pgAdmin

1. Buka pgAdmin dan hubungkan ke server PostgreSQL lokal (gunakan password yang dibuat saat instalasi).
2. Klik kanan **Databases → Create → Database**, lalu isi nama `ngekos_yuk`.
3. Klik **Save**. Tabel tidak perlu dibuat manual, karena script akan membuatnya otomatis.

## 3. Konfigurasi backend

Masuk ke folder `backend`, lalu salin file `.env.example` menjadi `.env`.

Windows (Command Prompt): `copy .env.example .env`
macOS/Linux: `cp .env.example .env`

Buka `.env` dan isi:
- `DATABASE_URL` dengan password PostgreSQL Anda, contoh: `postgres://postgres:PASSWORD_ANDA@localhost:5432/ngekos_yuk`
- `JWT_SECRET` dengan kata rahasia yang panjang dan acak

## 4. Buat tabel dan isi data dummy

Di folder `backend`, jalankan:

```bash
npm install
npm run db:setup
```

Script ini membuat semua tabel dan mengisi data dummy: 12 kamar, 10 penghuni, 50 booking (Oktober sampai Desember 2026), tagihan, pembayaran, dan keluhan.

Cek hasilnya di pgAdmin: **ngekos_yuk → Schemas → public → Tables**. Klik kanan tabel lalu pilih **View/Edit Data → All Rows**.

## 5. Jalankan backend

```bash
npm run dev
```

API berjalan di `http://localhost:4000/api`. Biarkan terminal ini tetap terbuka.

## 6. Jalankan frontend

Buka terminal baru, lalu:

```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:5173` di browser. Permintaan ke `/api` diteruskan otomatis ke backend (lihat `vite.config.js`).

## 7. Akun uji

| Peran | Email | Kata sandi |
|---|---|---|
| Pemilik | ownerku1@gmail.com | owner123 |
| Penghuni | budisantosoo@gmail.com | tenant123 |
| Penghuni dummy lain | siti.nur@mail.com, ahmad.fauzi@mail.com, dan lainnya | tenant123 |

Pendaftaran baru bisa dilakukan di menu **Masuk → Daftar**. Jika emailnya sama dengan booking yang sudah diterima, akun otomatis terhubung ke kamar tersebut.

## 8. Uji API dengan Postman

1. Buka Postman, lalu **Import** file `postman/ngekos-yuk.postman_collection.json`.
2. Buka request **Login pemilik** lalu klik **Send**. Token tersimpan otomatis.
3. Jalankan request di folder **3. Pemilik**, atau login sebagai penghuni lalu jalankan folder **4. Penghuni**.
4. Jika baseUrl berbeda, ubah variabel `baseUrl` di tab **Variables** collection.

Untuk request yang memakai ID, sesuaikan dengan data di database. Contoh: ID booking pending pertama adalah 36, dan ID pembayaran bisa dilihat di request **Pembayaran menunggu verifikasi**.

## 9. Alur demo lengkap

1. **Pengunjung**: buka beranda, pilih kamar yang tersedia, lalu klik **Pesan kamar ini** dan kirim pemesanan.
2. **Pemilik**: login, buka **Kelola Booking**, lalu klik **Terima**. Kamar berubah menjadi Terisi.
3. **Penghuni baru**: daftar dengan email yang sama dengan saat memesan. Dashboard langsung menampilkan kamar.
4. **Pemilik**: buka **Tagihan Bulanan**, pilih periode, lalu klik **Buat Tagihan**.
5. **Penghuni**: buka **Tagihan & Bayar**, pilih tagihan, unggah bukti pembayaran.
6. **Pemilik**: buka **Verifikasi Pembayaran**, klik **Terima**. Tagihan menjadi Lunas dan angka di **Laporan** bertambah.
7. **Penghuni**: buka **Keluhan**, ajukan keluhan. Pemilik bisa mengubah statusnya di **Kelola Keluhan**.

## 10. Daftar endpoint utama

| Akses | Method dan path | Fungsi |
|---|---|---|
| Publik | `GET /api/rooms` | Daftar kamar dan statusnya |
| Publik | `POST /api/bookings` | Pesan kamar tanpa login |
| Publik | `POST /api/auth/register`, `POST /api/auth/login` | Daftar dan masuk |
| Pemilik | `GET /api/owner/dashboard` | Statistik kos |
| Pemilik | `GET/POST/PUT/DELETE /api/owner/rooms` | Kelola kamar |
| Pemilik | `PATCH /api/owner/bookings/:id/accept` atau `/reject` | Terima atau tolak booking |
| Pemilik | `PATCH /api/owner/tenants/:id` | Aktifkan atau nonaktifkan penghuni |
| Pemilik | `POST /api/owner/invoices/generate` | Buat tagihan bulanan |
| Pemilik | `PATCH /api/owner/payments/:id/verify` | Verifikasi pembayaran |
| Pemilik | `GET /api/owner/reports/monthly`, `by-type`, `by-status` | Laporan (SUM, AVG, GROUP BY) |
| Penghuni | `GET /api/tenant/dashboard`, `room`, `invoices`, `payments` | Data penghuni |
| Penghuni | `POST /api/tenant/payments` | Unggah bukti pembayaran (multipart) |
| Penghuni | `GET/POST /api/tenant/complaints` | Keluhan |
| Penghuni | `GET/PUT /api/tenant/profile` | Profil |

## Catatan

- **Listrik dan air dihapus.** Total tagihan sama dengan harga sewa kamar, karena sudah termasuk.
- **Tipe kamar**: Standar (Rp 1.000.000), Deluxe (Rp 1.500.000), dan Premium (Rp 2.000.000).
- **Foto kamar** tidak dipakai di dashboard pemilik. Halaman beranda tetap menampilkan foto kos dari folder `frontend/public/images`.
- **Bukti pembayaran dummy** hanya berupa nama file, tidak ada file aslinya. Bukti yang diunggah lewat aplikasi akan tersimpan di folder `backend/uploads`.
- **Kolom `notes_booking`** ditambahkan pada tabel `bookings`, karena form booking memiliki kolom catatan opsional.
- Untuk ganti data dummy, jalankan lagi `npm run db:setup`. Script ini menghapus dan membuat ulang seluruh tabel.
