# Ngekos Yuk: Website Pengelolaan Kos

Website untuk satu usaha kos. Pengunjung bisa melihat kamar dan memesan tanpa akun. Pemilik dan penghuni masuk ke dashboard masing-masing.

## Link Hosting

- **Frontend:** `https://ISI-LINK-FRONTEND.vercel.app`
- **Backend (API):** `https://ISI-LINK-BACKEND.onrender.com/api`

## Teknologi

React + Vite + Tailwind CSS, Node.js + Express.js, PostgreSQL (Supabase), Postman.

## Struktur

```text
ngekos-yuk/
├── database/schema.sql   Skema 7 tabel PostgreSQL
├── backend/              Express.js REST API + data dummy
├── frontend/             React + Vite
├── postman/              Koleksi Postman
└── README.md
```

## Cara Menjalankan

**Prasyarat:** Node.js 18+, database PostgreSQL (Supabase atau lokal), Postman.

**1. Backend**

```bash
cd backend
cp .env.example .env     # Windows CMD: copy .env.example .env
```

Isi `backend/.env`:

```env
PORT=4000
DATABASE_URL=postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres
JWT_SECRET=isi_dengan_kata_rahasia_yang_panjang
```

```bash
npm install
npm run db:setup         # membuat tabel + data dummy
npm run dev              # API di http://localhost:4000/api
```

> `db:setup` menghapus lalu membuat ulang semua tabel dan mengosongkan `backend/uploads`. Jangan dijalankan jika data yang ada masih dibutuhkan.

**2. Frontend** (terminal baru)

```bash
cd frontend
npm install
npm run dev              # http://localhost:5173
```

Saat hosting, atur `VITE_API_URL` ke URL backend.

## Akun Uji

| Peran | Email | Kata sandi |
|---|---|---|
| Pemilik | `ownerku1@gmail.com` | `owner123` |
| Penghuni | `budisantosoo@gmail.com` | `tenant123` |
| Penghuni lain | `siti.nur@mail.com`, `ahmad.fauzi@mail.com`, dll. | `tenant123` |

## Data Dummy

1 pemilik, 10 penghuni, 12 kamar (Standar Rp 1.000.000, Deluxe Rp 1.500.000, Premium Rp 2.000.000), 50 booking, 23 tagihan (Oktober sampai Desember 2026), pembayaran beserta bukti JPG, dan 6 keluhan.

## Fitur Utama

- **Pengunjung:** lihat kamar dan pesan tanpa login.
- **Pemilik:** dashboard, CRUD kamar, kelola booking, penghuni, tagihan bulanan, verifikasi pembayaran, keluhan, dan laporan pemasukan.
- **Penghuni:** lihat kamar dan tagihan, bayar (wajib berurutan dari bulan terlama), riwayat pembayaran, keluhan, dan profil.

## Pembayaran

- Metode: **Transfer Bank**, **QRIS**, dan **Tunai**, diverifikasi manual oleh pemilik.
- Bukti (gambar atau PDF, maks. 5 MB) disimpan di `backend/uploads/`, dan nama berkasnya di kolom `proof_payment`. Akses lewat `GET /api/bukti/:file` hanya untuk pemilik atau penghuni terkait.
- Info rekening dan gambar QRIS diatur di konstanta `INFO_PEMBAYARAN` pada `frontend/src/pages/Tenant.jsx` (tidak disimpan di database). Gambar QRIS ada di `frontend/public/images/`.
- Di hosting dengan disk sementara (misalnya Render gratis), berkas bukti bisa hilang setelah deploy ulang.

## Uji API dengan Postman

1. **Import** `postman/ngekos-yuk.postman_collection.json`.
2. Jalankan **Login pemilik**. Token tersimpan otomatis.
3. Jalankan folder **3. Pemilik** atau **4. Penghuni**.
4. Ubah variabel `baseUrl` untuk menguji server hosting.

## Endpoint Utama

| Akses | Path | Fungsi |
|---|---|---|
| Publik | `GET /api/rooms`, `POST /api/bookings` | Daftar kamar, pesan kamar |
| Publik | `POST /api/auth/register`, `/login` | Daftar dan masuk (JWT) |
| Pemilik | `/api/owner/rooms`, `bookings`, `tenants`, `invoices`, `payments`, `complaints` | Kelola data kos |
| Pemilik | `/api/owner/reports/*`, `/api/owner/analytics` | Laporan dan 13 query analitik |
| Penghuni | `/api/tenant/dashboard`, `room`, `invoices`, `payments`, `complaints`, `profile` | Data penghuni |
| Login | `GET /api/bukti/:file` | Lihat bukti pembayaran |

Daftar lengkap ada di koleksi Postman.

## Catatan

- Listrik dan air sudah termasuk dalam harga sewa, jadi total tagihan sama dengan harga sewa.
- Ganti akun dan kata sandi uji sebelum dipakai sungguhan. Jangan unggah `.env` ke GitHub.
