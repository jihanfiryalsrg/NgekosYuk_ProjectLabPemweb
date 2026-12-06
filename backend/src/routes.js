import path from 'path';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { pool } from './db.js';
import { auth, wrap, httpError, tx } from './middleware.js';
import { QUERIES } from './analytics.js';

const r = Router();

const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `bukti-${Date.now()}-${Math.round(Math.random() * 1e4)}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

const TIPE_KAMAR = ['Standar', 'Deluxe', 'Premium'];
const STATUS_KAMAR = ['available', 'occupied', 'maintenance'];
const METODE = ['Transfer Bank', 'Tunai', 'QRIS'];

const sign = (u) => jwt.sign({ id: u.id_user, role: u.role_user }, process.env.JWT_SECRET, { expiresIn: '1d' });
const userOut = (u) => ({ id: u.id_user, nama: u.name_user, email: u.email_user, no_hp: u.phone_user, role: u.role_user });

// Potongan SQL yang dipakai berulang untuk mengambil nama, kamar, dan kontak penghuni
const JOIN_RUMAH = `join rooms r on r.id_room = t.id_room
  left join users u on u.id_user = t.id_user
  left join bookings b on b.id_booking = t.id_booking`;
const SQL_KAMAR = `select id_room as id, number_room as nomor, floor_room as lantai, type_room as tipe,
  price_room as harga, facilities_room as fasilitas, status_room as status from rooms`;

function validasiKamar(b) {
  const k = {
    nomor: (b.nomor || '').trim(),
    lantai: Number(b.lantai),
    tipe: b.tipe,
    harga: Number(b.harga),
    fasilitas: (b.fasilitas || '').trim(),
    status: b.status || 'available',
  };
  if (!k.nomor) return { error: 'Nomor kamar wajib diisi' };
  if (!TIPE_KAMAR.includes(k.tipe)) return { error: 'Tipe kamar tidak valid' };
  if (!STATUS_KAMAR.includes(k.status)) return { error: 'Status kamar tidak valid' };
  if (!(k.harga > 0) || !(k.lantai > 0)) return { error: 'Harga dan lantai harus berupa angka positif' };
  return k;
}

async function penghuniSaya(userId) {
  const { rows } = await pool.query(
    `select t.id_tenant, t.status_tenant, t.start_date_tenant,
       r.number_room, r.floor_room, r.type_room, r.price_room, r.facilities_room, r.status_room
     from tenants t join rooms r on r.id_room = t.id_room
     where t.id_user = $1`, [userId]);
  if (!rows[0]) throw httpError(404, 'Akun ini belum terhubung dengan data penghuni');
  return rows[0];
}

// =====================================================
// AUTH (login, daftar, profil)
// =====================================================
r.post('/auth/register', wrap(async (req, res) => {
  const { nama, email, password, no_hp } = req.body;
  if (!nama || !email || !password) return res.status(400).json({ message: 'Nama, email, dan kata sandi wajib diisi' });
  if (password.length < 6) return res.status(400).json({ message: 'Kata sandi minimal 6 karakter' });
  const hash = await bcrypt.hash(password, 10);
  try {
    const user = await tx(pool, async (c) => {
      const { rows } = await c.query(
        `insert into users (name_user, email_user, password_user, phone_user, role_user)
         values ($1, lower($2), $3, $4, 'tenant') returning *`,
        [nama.trim(), email.trim(), hash, no_hp || null]);
      // Hubungkan dengan booking yang sudah diterima atas email yang sama
      await c.query(
        `update tenants t set id_user = $1 from bookings b
         where b.id_booking = t.id_booking and t.id_user is null and lower(b.email_booking) = lower($2)`,
        [rows[0].id_user, email.trim()]);
      return rows[0];
    });
    res.status(201).json({ token: sign(user), user: userOut(user) });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ message: 'Email sudah terdaftar' });
    throw e;
  }
}));

r.post('/auth/login', wrap(async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await pool.query('select * from users where email_user = lower($1)', [email || '']);
  const u = rows[0];
  if (!u || !(await bcrypt.compare(password || '', u.password_user))) {
    return res.status(401).json({ message: 'Email atau kata sandi salah' });
  }
  res.json({ token: sign(u), user: userOut(u) });
}));

r.get('/auth/me', auth(), wrap(async (req, res) => {
  const { rows } = await pool.query('select * from users where id_user = $1', [req.user.id]);
  if (!rows[0]) throw httpError(404, 'Akun tidak ditemukan');
  res.json(userOut(rows[0]));
}));

// =====================================================
// PUBLIK (tanpa login)
// =====================================================
r.get('/rooms', wrap(async (req, res) => {
  const { rows } = await pool.query(`${SQL_KAMAR} order by number_room`);
  res.json(rows);
}));

r.post('/bookings', wrap(async (req, res) => {
  const { nama, hp, email, id_room, tanggal, catatan } = req.body;
  if (!nama || !hp || !email || !id_room || !tanggal) throw httpError(400, 'Lengkapi semua data booking');
  if (!/^[0-9]{9,15}$/.test(hp)) throw httpError(400, 'Nomor HP harus berupa 9 sampai 15 digit angka');
  const room = await pool.query('select status_room from rooms where id_room = $1', [id_room]);
  if (!room.rows[0] || room.rows[0].status_room !== 'available') {
    throw httpError(409, 'Kamar ini sedang tidak tersedia untuk dipesan');
  }
  const { rows } = await pool.query(
    `insert into bookings (name_booking, phone_booking, email_booking, id_room, planned_checkin, notes_booking)
     values ($1, $2, $3, $4, $5, $6) returning id_booking`,
    [nama.trim(), hp, email.trim(), id_room, tanggal, catatan || null]);
  res.status(201).json({ message: 'Booking terkirim. Pemilik akan menghubungi Anda.', id: rows[0].id_booking });
}));

// =====================================================
// PEMILIK (role owner)
// =====================================================
r.use('/owner', auth(['owner']));

r.get('/owner/dashboard', wrap(async (req, res) => {
  const { rows } = await pool.query(`select
    (select count(*) from rooms) as total_kamar,
    (select count(*) from rooms where status_room = 'available') as kamar_tersedia,
    (select count(*) from rooms where status_room = 'occupied') as kamar_terisi,
    (select count(*) from tenants where status_tenant = 'active') as total_penghuni,
    (select count(*) from bookings where status_booking = 'pending') as booking_menunggu,
    (select count(*) from invoices where status_invoice = 'unpaid') as tagihan_belum_dibayar,
    (select count(*) from payments where status_payment = 'pending') as pembayaran_menunggu`);
  res.json(rows[0]);
}));

// --- Kelola kamar ---
r.get('/owner/rooms', wrap(async (req, res) => {
  const { rows } = await pool.query(`${SQL_KAMAR} order by number_room`);
  res.json(rows);
}));

r.post('/owner/rooms', wrap(async (req, res) => {
  const k = validasiKamar(req.body);
  if (k.error) throw httpError(400, k.error);
  const { rows } = await pool.query(
    `insert into rooms (number_room, floor_room, type_room, price_room, facilities_room, status_room)
     values ($1, $2, $3, $4, $5, $6) returning id_room as id`,
    [k.nomor, k.lantai, k.tipe, k.harga, k.fasilitas, k.status]);
  res.status(201).json({ message: 'Kamar ditambahkan', ...rows[0] });
}));

r.put('/owner/rooms/:id', wrap(async (req, res) => {
  const k = validasiKamar(req.body);
  if (k.error) throw httpError(400, k.error);
  const { rowCount } = await pool.query(
    `update rooms set number_room = $1, floor_room = $2, type_room = $3, price_room = $4,
       facilities_room = $5, status_room = $6 where id_room = $7`,
    [k.nomor, k.lantai, k.tipe, k.harga, k.fasilitas, k.status, req.params.id]);
  if (!rowCount) throw httpError(404, 'Kamar tidak ditemukan');
  res.json({ message: 'Data kamar diperbarui' });
}));

r.delete('/owner/rooms/:id', wrap(async (req, res) => {
  const { rowCount } = await pool.query('delete from rooms where id_room = $1', [req.params.id]);
  if (!rowCount) throw httpError(404, 'Kamar tidak ditemukan');
  res.json({ message: 'Kamar dihapus' });
}));

// --- Kelola booking ---
r.get('/owner/bookings', wrap(async (req, res) => {
  const params = [];
  let where = '';
  if (req.query.status) { params.push(req.query.status); where = 'where b.status_booking = $1'; }
  const { rows } = await pool.query(
    `select b.id_booking as id, b.name_booking as nama, b.phone_booking as hp, b.email_booking as email,
       r.number_room as kamar, r.type_room as tipe, b.planned_checkin as rencana_masuk,
       b.notes_booking as catatan, b.status_booking as status, b.created_at_booking as dibuat
     from bookings b join rooms r on r.id_room = b.id_room
     ${where} order by b.created_at_booking desc`, params);
  res.json(rows);
}));

// Terima booking: buat data penghuni dan ubah kamar menjadi Terisi
r.patch('/owner/bookings/:id/accept', wrap(async (req, res) => {
  const hasil = await tx(pool, async (c) => {
    const b = (await c.query('select * from bookings where id_booking = $1 for update', [req.params.id])).rows[0];
    if (!b) throw httpError(404, 'Booking tidak ditemukan');
    if (b.status_booking !== 'pending') throw httpError(400, 'Booking sudah diproses sebelumnya');
    const kamar = (await c.query('select status_room from rooms where id_room = $1 for update', [b.id_room])).rows[0];
    if (kamar.status_room !== 'available') throw httpError(409, 'Kamar sudah tidak tersedia');

    // Jika calon penghuni sudah punya akun dengan email yang sama, langsung dihubungkan
    const user = (await c.query(
      "select id_user from users where lower(email_user) = lower($1) and role_user = 'tenant'",
      [b.email_booking])).rows[0];

    await c.query(
      `insert into tenants (id_user, id_room, id_booking, start_date_tenant, status_tenant)
       values ($1, $2, $3, $4, 'active')`,
      [user ? user.id_user : null, b.id_room, b.id_booking, b.planned_checkin]);
    await c.query("update bookings set status_booking = 'accepted' where id_booking = $1", [b.id_booking]);
    await c.query("update rooms set status_room = 'occupied' where id_room = $1", [b.id_room]);
    return { message: 'Booking diterima. Data penghuni dibuat dan kamar menjadi Terisi.' };
  });
  res.json(hasil);
}));

r.patch('/owner/bookings/:id/reject', wrap(async (req, res) => {
  const { rowCount } = await pool.query(
    "update bookings set status_booking = 'rejected' where id_booking = $1 and status_booking = 'pending'",
    [req.params.id]);
  if (!rowCount) throw httpError(400, 'Booking tidak ditemukan atau sudah diproses');
  res.json({ message: 'Booking ditolak' });
}));

// --- Kelola penghuni ---
r.get('/owner/tenants', wrap(async (req, res) => {
  const { rows } = await pool.query(
    `select t.id_tenant as id, coalesce(u.name_user, b.name_booking) as nama,
       coalesce(u.email_user, b.email_booking) as email, coalesce(u.phone_user, b.phone_booking) as hp,
       r.number_room as kamar, r.type_room as tipe, r.price_room as harga,
       t.start_date_tenant as mulai, t.status_tenant as status
     from tenants t ${JOIN_RUMAH}
     where t.status_tenant = 'active'
     order by t.id_tenant`);
  res.json(rows);
}));

// Nonaktifkan penghuni: kamar kembali Tersedia
r.patch('/owner/tenants/:id', wrap(async (req, res) => {
  const status = req.body.status;
  if (!['active', 'inactive'].includes(status)) throw httpError(400, 'Status penghuni tidak valid');
  const hasil = await tx(pool, async (c) => {
    const t = (await c.query(
      'update tenants set status_tenant = $2::text where id_tenant = $1 returning id_room', [req.params.id, status])).rows[0];
    if (!t) throw httpError(404, 'Penghuni tidak ditemukan');
    await c.query(
      "update rooms set status_room = case when $2::text = 'inactive' then 'available' else 'occupied' end where id_room = $1",
      [t.id_room, status]);
    return { message: status === 'inactive' ? 'Penghuni dinonaktifkan, kamar kembali Tersedia' : 'Penghuni diaktifkan kembali' };
  });
  res.json(hasil);
}));

// Hapus penghuni permanen: akun login, tagihan, pembayaran, keluhan, dan data booking ikut terhapus. Kamar kembali Tersedia.
r.delete('/owner/tenants/:id', wrap(async (req, res) => {
  const hasil = await tx(pool, async (c) => {
    const t = (await c.query(
      'select id_room, id_user, id_booking from tenants where id_tenant = $1', [req.params.id])).rows[0];
    if (!t) throw httpError(404, 'Penghuni tidak ditemukan');
    await c.query(
      'delete from payments where id_invoice in (select id_invoice from invoices where id_tenant = $1)', [req.params.id]);
    await c.query('delete from invoices where id_tenant = $1', [req.params.id]);
    await c.query('delete from complaints where id_tenant = $1', [req.params.id]);
    await c.query('delete from tenants where id_tenant = $1', [req.params.id]);
    if (t.id_user) await c.query("delete from users where id_user = $1 and role_user = 'tenant'", [t.id_user]);
    if (t.id_booking) await c.query('delete from bookings where id_booking = $1', [t.id_booking]);
    await c.query("update rooms set status_room = 'available' where id_room = $1", [t.id_room]);
    return { message: 'Penghuni dan akunnya dihapus permanen, kamar kembali Tersedia' };
  });
  res.json(hasil);
}));

// --- Tagihan bulanan ---
r.get('/owner/invoices', wrap(async (req, res) => {
  const params = [];
  let where = '';
  if (req.query.status) { params.push(req.query.status); where = 'where i.status_invoice = $1'; }
  const { rows } = await pool.query(
    `select i.id_invoice as id, coalesce(u.name_user, b.name_booking) as nama, r.number_room as kamar,
       i.billing_period_invoice as periode, i.room_fee_invoice as sewa, i.total_amount_invoice as total,
       i.due_date_invoice as jatuh_tempo, i.status_invoice as status
     from invoices i join tenants t on t.id_tenant = i.id_tenant ${JOIN_RUMAH}
     ${where} order by i.billing_period_invoice desc, i.id_invoice`, params);
  res.json(rows);
}));

// Buat tagihan untuk semua penghuni aktif. Total = sewa (listrik dan air sudah termasuk).
r.post('/owner/invoices/generate', wrap(async (req, res) => {
  const periode = req.body.periode;
  if (!/^\d{4}-\d{2}$/.test(periode || '')) throw httpError(400, 'Format periode harus YYYY-MM');
  const { rowCount } = await pool.query(
    `insert into invoices (id_tenant, billing_period_invoice, room_fee_invoice, total_amount_invoice, due_date_invoice)
     select t.id_tenant, $1::date, r.price_room, r.price_room, $1::date + 9
     from tenants t join rooms r on r.id_room = t.id_room
     where t.status_tenant = 'active'
     on conflict (id_tenant, billing_period_invoice) do nothing`,
    [`${periode}-01`]);
  res.json({ message: `${rowCount} tagihan dibuat untuk periode ${periode}` });
}));

// --- Verifikasi pembayaran ---
r.get('/owner/payments', wrap(async (req, res) => {
  const params = [];
  let where = '';
  if (req.query.status) { params.push(req.query.status); where = 'where p.status_payment = $1'; }
  const { rows } = await pool.query(
    `select p.id_payment as id, coalesce(u.name_user, b.name_booking) as nama, r.number_room as kamar,
       i.billing_period_invoice as periode, p.method_payment as metode, p.amount_payment as jumlah,
       p.proof_payment as bukti, p.status_payment as status, p.paid_at_payment as dibayar_pada
     from payments p join invoices i on i.id_invoice = p.id_invoice
     join tenants t on t.id_tenant = i.id_tenant ${JOIN_RUMAH}
     ${where} order by p.paid_at_payment desc`, params);
  res.json(rows);
}));

r.patch('/owner/payments/:id/verify', wrap(async (req, res) => {
  const terima = req.body.terima === true;
  const hasil = await tx(pool, async (c) => {
    const p = (await c.query(
      `update payments set status_payment = $2::text, verified_at_payment = now()
       where id_payment = $1 and status_payment = 'pending' returning id_invoice`,
      [req.params.id, terima ? 'verified' : 'rejected'])).rows[0];
    if (!p) throw httpError(400, 'Pembayaran tidak ditemukan atau sudah diproses');
    await c.query('update invoices set status_invoice = $2::text where id_invoice = $1',
      [p.id_invoice, terima ? 'paid' : 'unpaid']);
    return { message: terima ? 'Pembayaran diverifikasi, tagihan Lunas' : 'Pembayaran ditolak, tagihan kembali Belum Dibayar' };
  });
  res.json(hasil);
}));

// --- Kelola keluhan ---
r.get('/owner/complaints', wrap(async (req, res) => {
  const { rows } = await pool.query(
    `select c.id_complaint as id, coalesce(u.name_user, b.name_booking) as nama, r.number_room as kamar,
       c.title_complaint as judul, c.description_complaint as deskripsi,
       c.status_complaint as status, c.created_at_complaint as dibuat
     from complaints c join tenants t on t.id_tenant = c.id_tenant ${JOIN_RUMAH}
     order by c.created_at_complaint desc`);
  res.json(rows);
}));

r.patch('/owner/complaints/:id', wrap(async (req, res) => {
  const status = req.body.status;
  if (!['pending', 'in_progress', 'done'].includes(status)) throw httpError(400, 'Status keluhan tidak valid');
  const { rowCount } = await pool.query('update complaints set status_complaint = $2 where id_complaint = $1', [req.params.id, status]);
  if (!rowCount) throw httpError(404, 'Keluhan tidak ditemukan');
  res.json({ message: 'Status keluhan diperbarui' });
}));

// --- Laporan (SUM, AVG, GROUP BY) ---
r.get('/owner/reports/monthly', wrap(async (req, res) => {
  const { rows } = await pool.query(
    `select date_trunc('month', paid_at_payment)::date as bulan,
       count(*) as jumlah_transaksi,
       sum(amount_payment) as total_pendapatan,
       round(avg(amount_payment)) as rata_rata_pembayaran
     from payments where status_payment = 'verified'
     group by 1 order by 1`);
  res.json(rows);
}));

r.get('/owner/reports/by-type', wrap(async (req, res) => {
  const { rows } = await pool.query(
    `select r.type_room as tipe,
       (select count(*) from bookings b join rooms x using (id_room) where x.type_room = r.type_room) as pesanan,
       (select count(*) from tenants t join rooms x using (id_room)
          where x.type_room = r.type_room and t.status_tenant = 'active') as penghuni_aktif,
       (select coalesce(sum(p.amount_payment), 0) from payments p
          join invoices i using (id_invoice) join tenants t using (id_tenant) join rooms x using (id_room)
          where x.type_room = r.type_room and p.status_payment = 'verified') as pendapatan
     from (values ('Standar'), ('Deluxe'), ('Premium')) r(type_room)
     order by r.type_room`);
  res.json(rows);
}));

r.get('/owner/reports/by-status', wrap(async (req, res) => {
  const booking = await pool.query(
    'select status_booking as status, count(*) as jumlah from bookings group by 1 order by 1');
  const tagihan = await pool.query(
    'select status_invoice as status, count(*) as jumlah from invoices group by 1 order by 1');
  res.json({ booking: booking.rows, tagihan: tagihan.rows });
}));

// --- Analitik: 13 query didokumentasikan (judul, masalah, SQL, hasil) ---
r.get('/owner/analytics', wrap(async (req, res) => {
  const hasil = [];
  for (const q of QUERIES) {
    const { rows } = await pool.query(q.sql);
    hasil.push({ id: q.id, komponen: q.komponen, judul: q.judul, masalah: q.masalah, sql: q.sql, hasil: rows });
  }
  res.json(hasil);
}));

// =====================================================
// PENGHUNI (role tenant)
// =====================================================
r.use('/tenant', auth(['tenant']));

r.get('/tenant/dashboard', wrap(async (req, res) => {
  const t = await penghuniSaya(req.user.id);
  const { rows: u } = await pool.query('select name_user from users where id_user = $1', [req.user.id]);
  const { rows: tagihan } = await pool.query(
    `select billing_period_invoice as periode, total_amount_invoice as total,
       due_date_invoice as jatuh_tempo, status_invoice as status
     from invoices where id_tenant = $1 order by billing_period_invoice desc limit 1`, [t.id_tenant]);
  res.json({
    nama: u[0].name_user,
    kamar: t.number_room,
    status_kamar: t.status_room,
    harga: t.price_room,
    tagihan_terbaru: tagihan[0] || null,
  });
}));

r.get('/tenant/room', wrap(async (req, res) => {
  const t = await penghuniSaya(req.user.id);
  res.json({
    nomor: t.number_room, lantai: t.floor_room, tipe: t.type_room, harga: t.price_room,
    fasilitas: t.facilities_room, status: t.status_room, mulai_tinggal: t.start_date_tenant,
  });
}));

r.get('/tenant/invoices', wrap(async (req, res) => {
  const t = await penghuniSaya(req.user.id);
  const { rows } = await pool.query(
    `select id_invoice as id, billing_period_invoice as periode, room_fee_invoice as sewa,
       total_amount_invoice as total, due_date_invoice as jatuh_tempo, status_invoice as status
     from invoices where id_tenant = $1 order by billing_period_invoice desc`, [t.id_tenant]);
  res.json(rows);
}));

// Unggah bukti pembayaran untuk tagihan yang belum lunas (wajib berurutan dari bulan terlama)
r.post('/tenant/payments', upload.single('bukti'), wrap(async (req, res) => {
  const t = await penghuniSaya(req.user.id);
  const { id_invoice, metode } = req.body;
  if (!req.file) throw httpError(400, 'Bukti pembayaran wajib diunggah');
  if (!METODE.includes(metode)) throw httpError(400, 'Metode pembayaran tidak valid');
  await tx(pool, async (c) => {
    const inv = (await c.query(
      `select * from invoices where id_invoice = $1 and id_tenant = $2 and status_invoice = 'unpaid' for update`,
      [id_invoice, t.id_tenant])).rows[0];
    if (!inv) throw httpError(400, 'Tagihan tidak valid atau sudah lunas');

    // Cek apakah masih ada tagihan bulan sebelumnya yang belum lunas
    const belumLunas = (await c.query(
      `select to_char(billing_period_invoice, 'YYYY-MM') as periode
       from invoices
       where id_tenant = $1
         and billing_period_invoice < $2
         and status_invoice <> 'paid'
       order by billing_period_invoice asc
       limit 1`,
      [t.id_tenant, inv.billing_period_invoice])).rows[0];
    if (belumLunas) {
      throw httpError(400, `Harap selesaikan tagihan periode ${belumLunas.periode} terlebih dahulu`);
    }

    await c.query(
      'insert into payments (id_invoice, method_payment, amount_payment, proof_payment) values ($1, $2, $3, $4)',
      [inv.id_invoice, metode, inv.total_amount_invoice, req.file.filename]);
    await c.query("update invoices set status_invoice = 'waiting_verification' where id_invoice = $1", [inv.id_invoice]);
  });
  res.status(201).json({ message: 'Bukti pembayaran terkirim, menunggu verifikasi pemilik' });
}));

r.get('/tenant/payments', wrap(async (req, res) => {
  const t = await penghuniSaya(req.user.id);
  const { rows } = await pool.query(
    `select p.id_payment as id, i.billing_period_invoice as periode, p.amount_payment as jumlah,
       p.method_payment as metode, p.paid_at_payment as tanggal, p.proof_payment as bukti,
       p.status_payment as status
     from payments p join invoices i on i.id_invoice = p.id_invoice
     where i.id_tenant = $1 order by p.paid_at_payment desc`, [t.id_tenant]);
  res.json(rows);
}));

r.get('/tenant/complaints', wrap(async (req, res) => {
  const t = await penghuniSaya(req.user.id);
  const { rows } = await pool.query(
    `select id_complaint as id, title_complaint as judul, description_complaint as deskripsi,
       status_complaint as status, created_at_complaint as dibuat
     from complaints where id_tenant = $1 order by created_at_complaint desc`, [t.id_tenant]);
  res.json(rows);
}));

r.post('/tenant/complaints', wrap(async (req, res) => {
  const t = await penghuniSaya(req.user.id);
  const { judul, deskripsi } = req.body;
  if (!judul || !deskripsi) throw httpError(400, 'Judul dan deskripsi keluhan wajib diisi');
  await pool.query(
    'insert into complaints (id_tenant, title_complaint, description_complaint) values ($1, $2, $3)',
    [t.id_tenant, judul.trim(), deskripsi.trim()]);
  res.status(201).json({ message: 'Keluhan terkirim' });
}));

r.get('/tenant/profile', wrap(async (req, res) => {
  const { rows } = await pool.query('select * from users where id_user = $1', [req.user.id]);
  res.json(userOut(rows[0]));
}));

r.put('/tenant/profile', wrap(async (req, res) => {
  const { nama, no_hp } = req.body;
  if (!nama) throw httpError(400, 'Nama wajib diisi');
  if (no_hp && !/^[0-9]{9,15}$/.test(no_hp)) throw httpError(400, 'Nomor HP harus 9 sampai 15 digit angka');
  const { rows } = await pool.query(
    'update users set name_user = $2, phone_user = $3 where id_user = $1 returning *',
    [req.user.id, nama.trim(), no_hp || null]);
  res.json({ message: 'Profil diperbarui', user: userOut(rows[0]) });
}));

// Bukti pembayaran: hanya pemilik kos, atau penghuni yang memiliki tagihan tersebut
r.get('/bukti/:file', auth(), wrap(async (req, res) => {
  const file = path.basename(req.params.file);
  const { rows } = await pool.query(
    'select i.id_tenant from payments p join invoices i using (id_invoice) where p.proof_payment = $1', [file]);
  if (rows.length === 0) throw httpError(404, 'Bukti tidak ditemukan');
  if (req.user.role !== 'owner') {
    const { rows: t } = await pool.query('select id_tenant from tenants where id_user = $1', [req.user.id]);
    if (!t[0] || t[0].id_tenant !== rows[0].id_tenant) throw httpError(403, 'Akses ditolak untuk bukti ini');
  }
  res.sendFile(path.resolve('uploads', file));
}));

export default r;