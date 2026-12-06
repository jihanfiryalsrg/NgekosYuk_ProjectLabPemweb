// Daftar query analitik untuk dashboard pemilik (syarat: minimal 10 query).
// Setiap query punya: komponen, judul, masalah yang dijawab, dan SQL (sesuai PostgreSQL / backend ini).
// Dipakai oleh endpoint GET /api/owner/analytics.

export const QUERIES = [
  // ---------- OVERVIEW (ringkasan kondisi saat ini) ----------
  {
    id: 'Q1', komponen: 'Overview', judul: 'Pendapatan bulan berjalan',
    masalah: 'Berapa uang yang sudah masuk (terverifikasi) di bulan ini?',
    sql: `select coalesce(sum(amount_payment), 0) as pendapatan_bulan_ini,
       count(*) as jumlah_transaksi
from payments
where status_payment = 'verified'
  and date_trunc('month', paid_at_payment) = date_trunc('month', current_date)`,
  },
  {
    id: 'Q2', komponen: 'Overview', judul: 'Tingkat hunian kos',
    masalah: 'Berapa persen kamar yang sedang terisi?',
    sql: `select count(*) as total_kamar,
       count(*) filter (where status_room = 'occupied') as kamar_terisi,
       round(100.0 * count(*) filter (where status_room = 'occupied') / nullif(count(*), 0), 1) as persen_hunian
from rooms`,
  },
  {
    id: 'Q3', komponen: 'Overview', judul: 'Penghuni aktif dan rata-rata sewa',
    masalah: 'Berapa penghuni aktif, dan berapa rata-rata harga sewa kamar mereka?',
    sql: `select count(*) as penghuni_aktif,
       round(avg(r.price_room)) as rata_rata_sewa
from tenants t
join rooms r on r.id_room = t.id_room
where t.status_tenant = 'active'`,
  },

  // ---------- TREND (perubahan dari waktu ke waktu) ----------
  {
    id: 'Q4', komponen: 'Trend', judul: 'Jumlah booking per bulan',
    masalah: 'Bagaimana tren jumlah calon penghuni yang memesan dari bulan ke bulan?',
    sql: `select date_trunc('month', created_at_booking)::date as bulan,
       count(*) as jumlah_booking,
       count(*) filter (where status_booking = 'accepted') as diterima
from bookings
group by 1
order by 1`,
  },
  {
    id: 'Q5', komponen: 'Trend', judul: 'Pendapatan per bulan (SUM dan AVG)',
    masalah: 'Bagaimana tren total dan rata-rata pembayaran terverifikasi per bulan?',
    sql: `select date_trunc('month', paid_at_payment)::date as bulan,
       count(*) as jumlah_transaksi,
       sum(amount_payment) as total_pendapatan,
       round(avg(amount_payment)) as rata_rata_pembayaran
from payments
where status_payment = 'verified'
group by 1
order by 1`,
  },

  // ---------- CATEGORY (perbandingan antarkategori: tipe kamar) ----------
  {
    id: 'Q6', komponen: 'Category', judul: 'Pendapatan per tipe kamar',
    masalah: 'Tipe kamar mana yang paling banyak menghasilkan pendapatan?',
    sql: `select r.type_room as kategori,
       count(p.id_payment) as jumlah_transaksi,
       sum(p.amount_payment) as pendapatan
from payments p
join invoices i on i.id_invoice = p.id_invoice
join tenants t on t.id_tenant = i.id_tenant
join rooms r on r.id_room = t.id_room
where p.status_payment = 'verified'
group by r.type_room
order by pendapatan desc`,
  },
  {
    id: 'Q7', komponen: 'Category', judul: 'Ketersediaan kamar per tipe',
    masalah: 'Berapa kamar tiap tipe yang tersedia, terisi, dan sedang diperbaiki?',
    sql: `select type_room as kategori,
       count(*) filter (where status_room = 'available') as tersedia,
       count(*) filter (where status_room = 'occupied') as terisi,
       count(*) filter (where status_room = 'maintenance') as perbaikan
from rooms
group by type_room
order by type_room`,
  },

  // ---------- PERFORMANCE (perbandingan antarobjek) ----------
  {
    id: 'Q8', komponen: 'Performance', judul: '5 penghuni dengan total pembayaran terbesar',
    masalah: 'Siapa penghuni yang paling banyak membayar sewa (terverifikasi)?',
    sql: `select u.name_user as penghuni,
       r.number_room as kamar,
       count(p.id_payment) as jumlah_pembayaran,
       sum(p.amount_payment) as total_dibayar
from payments p
join invoices i on i.id_invoice = p.id_invoice
join tenants t on t.id_tenant = i.id_tenant
join users u on u.id_user = t.id_user
join rooms r on r.id_room = t.id_room
where p.status_payment = 'verified'
group by u.name_user, r.number_room
order by total_dibayar desc
limit 5`,
  },
  {
    id: 'Q9', komponen: 'Performance', judul: '5 kamar dengan booking terbanyak',
    masalah: 'Kamar mana yang paling diminati calon penghuni?',
    sql: `select r.number_room as kamar,
       r.type_room as tipe,
       count(b.id_booking) as jumlah_booking,
       count(b.id_booking) filter (where b.status_booking = 'accepted') as diterima
from rooms r
join bookings b on b.id_room = r.id_room
group by r.number_room, r.type_room
order by jumlah_booking desc, r.number_room
limit 5`,
  },

  // ---------- STATUS OPERASIONAL (hal yang perlu segera ditindaklanjuti) ----------
  {
    id: 'Q10', komponen: 'Status Operasional', judul: 'Tagihan lewat jatuh tempo',
    masalah: 'Tagihan mana yang sudah lewat jatuh tempo dan belum lunas?',
    sql: `select u.name_user as penghuni,
       r.number_room as kamar,
       i.billing_period_invoice as periode,
       i.total_amount_invoice as total,
       i.due_date_invoice as jatuh_tempo,
       (current_date - i.due_date_invoice) as hari_terlambat,
       i.status_invoice as status
from invoices i
join tenants t on t.id_tenant = i.id_tenant
join users u on u.id_user = t.id_user
join rooms r on r.id_room = t.id_room
where i.status_invoice <> 'paid'
  and i.due_date_invoice < current_date
order by hari_terlambat desc`,
  },
  {
    id: 'Q11', komponen: 'Status Operasional', judul: 'Booking menunggu lebih dari 2 hari',
    masalah: 'Booking mana yang belum diproses pemilik lebih dari 2 hari?',
    sql: `select b.name_booking as calon_penghuni,
       r.number_room as kamar,
       b.created_at_booking as dibuat,
       (current_date - b.created_at_booking::date) as hari_menunggu
from bookings b
join rooms r on r.id_room = b.id_room
where b.status_booking = 'pending'
  and b.created_at_booking < now() - interval '2 days'
order by b.created_at_booking`,
  },
  {
    id: 'Q12', komponen: 'Status Operasional', judul: 'Keluhan belum selesai lebih dari 2 hari',
    masalah: 'Keluhan penghuni mana yang belum selesai dan sudah lebih dari 2 hari?',
    sql: `select u.name_user as penghuni,
       c.title_complaint as judul,
       c.status_complaint as status,
       c.created_at_complaint as dibuat
from complaints c
join tenants t on t.id_tenant = c.id_tenant
join users u on u.id_user = t.id_user
where c.status_complaint <> 'done'
  and c.created_at_complaint < now() - interval '2 days'
order by c.created_at_complaint`,
  },

  // ---------- NUMERIK (MIN dan MAX) ----------
  {
    id: 'Q13', komponen: 'Numerik', judul: 'Nilai terkecil dan terbesar (MIN dan MAX)',
    masalah: 'Berapa pembayaran terkecil dan terbesar, serta harga sewa termurah dan termahal?',
    sql: `select (select min(amount_payment) from payments where status_payment = 'verified') as pembayaran_terkecil,
       (select max(amount_payment) from payments where status_payment = 'verified') as pembayaran_terbesar,
       (select min(price_room) from rooms) as sewa_termurah,
       (select max(price_room) from rooms) as sewa_termahal`,
  },
];