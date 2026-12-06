// Membuat tabel dan mengisi data dummy beserta file bukti JPG asli.
// Jalankan: npm run db:setup
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import jpeg from 'jpeg-js';
import { pool } from './db.js';

const addDays = (iso, n) => {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const ts = (tanggal, jam = '10:00:00') => `${tanggal} ${jam}`;

const jatuhTempo = (periode, tanggalMasuk) => {
  const [y, m] = periode.split('-').map(Number);
  const hariTerakhir = new Date(y, m, 0).getDate();
  const hari = Math.min(Number(tanggalMasuk.slice(8, 10)), hariTerakhir);
  return `${periode.slice(0, 8)}${String(hari).padStart(2, '0')}`;
};

// Membuat buffer gambar JPEG asli (400x520 px)
function buatGambarJpgDummy() {
  const width = 400;
  const height = 520;
  const frameData = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (width * y + x) << 2;
      const isBorder = x < 16 || x >= width - 16 || y < 16 || y >= height - 16;
      const isHeader = y >= 16 && y < 100 && x >= 16 && x < width - 16;
      const isLine = (y === 180 || y === 420) && x >= 40 && x < width - 40;
      if (isBorder) {
        frameData[idx] = 226; frameData[idx + 1] = 232; frameData[idx + 2] = 240;
      } else if (isHeader) {
        frameData[idx] = 2; frameData[idx + 1] = 132; frameData[idx + 2] = 199;
      } else if (isLine) {
        frameData[idx] = 148; frameData[idx + 1] = 163; frameData[idx + 2] = 184;
      } else {
        frameData[idx] = 255; frameData[idx + 1] = 255; frameData[idx + 2] = 255;
      }
      frameData[idx + 3] = 255;
    }
  }
  return jpeg.encode({ data: frameData, width, height }, 90).data;
}

const FASILITAS = {
  Standar: 'Kasur, Lemari, Kamar mandi luar',
  Deluxe: 'Kasur, Lemari, Kamar mandi dalam',
  Premium: 'Kasur, Lemari, Meja belajar, Kulkas, Kamar mandi dalam',
};
const HARGA = { Standar: 1000000, Deluxe: 1500000, Premium: 2000000 };

const KAMAR = [
  ['A01', 1, 'Standar', 'occupied'], ['A02', 1, 'Standar', 'occupied'], ['A03', 1, 'Standar', 'maintenance'],
  ['A04', 1, 'Deluxe', 'occupied'], ['A05', 1, 'Deluxe', 'occupied'], ['A06', 1, 'Deluxe', 'occupied'],
  ['B01', 2, 'Premium', 'occupied'], ['B02', 2, 'Premium', 'occupied'], ['B03', 2, 'Premium', 'occupied'],
  ['B04', 2, 'Premium', 'occupied'], ['B05', 2, 'Premium', 'occupied'], ['B06', 2, 'Premium', 'available'],
].map(([nomor, lantai, tipe, status]) => ({ nomor, lantai, tipe, status, harga: HARGA[tipe], fasilitas: FASILITAS[tipe] }));
const kamarMap = Object.fromEntries(KAMAR.map((k) => [k.nomor, k]));

const PENGHUNI = [
  ['Budi Santoso', 'budisantosoo@gmail.com', '081200000002', 'A01', '2026-10-10'],
  ['Siti Nurhaliza', 'siti.nur@mail.com', '081311112222', 'A02', '2026-10-15'],
  ['Ahmad Fauzi', 'ahmad.fauzi@mail.com', '081322223333', 'A04', '2026-10-20'],
  ['Dewi Lestari', 'dewi.lestari@mail.com', '081333334444', 'A05', '2026-10-25'],
  ['Rizky Pratama', 'rizky.p@mail.com', '081344445555', 'A06', '2026-11-01'],
  ['Nadia Putri', 'nadia.putri@mail.com', '081355556666', 'B01', '2026-11-05'],
  ['Fajar Ramadhan', 'fajar.r@mail.com', '081366667777', 'B02', '2026-11-10'],
  ['Maya Sari', 'maya.sari@mail.com', '081377778888', 'B03', '2026-11-15'],
  ['Hendra Wijaya', 'hendra.w@mail.com', '081388889999', 'B04', '2026-11-20'],
  ['Lina Marlina', 'lina.m@mail.com', '081399990000', 'B05', '2026-12-01'],
];

const NAMA_CALON = ['Andi Pratama', 'Rina Wulandari', 'Kevin Saputra', 'Tiara Ananda', 'Yoga Prasetyo',
  'Salsa Maharani', 'Dimas Firmansyah', 'Putri Anggraini', 'Rafi Hidayat', 'Clara Gunawan'];

const PERIODE = ['2026-10-01', '2026-11-01', '2026-12-01'];

const KELUHAN = [
  [0, 'Lampu kamar mati', 'Lampu utama tidak menyala sejak kemarin.', 'in_progress', '2026-11-10'],
  [1, 'AC tidak dingin', 'AC kamar tidak mengeluarkan udara dingin.', 'done', '2026-11-02'],
  [2, 'Air kamar mandi lambat', 'Tekanan air di kamar mandi dalam terasa kecil.', 'pending', '2026-12-03'],
  [3, 'Kunci pintu rusak', 'Kunci pintu sulit diputar.', 'done', '2026-11-18'],
  [5, 'Wi-Fi sering putus', 'Koneksi Wi-Fi sering terputus pada malam hari.', 'pending', '2026-12-06'],
  [6, 'Kebersihan dapur', 'Area dapur bersama perlu dibersihkan lebih rutin.', 'in_progress', '2026-11-25'],
];

async function main() {
  const schema = fs.readFileSync(new URL('../../database/schema.sql', import.meta.url), 'utf8');
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query(schema);

    const hashOwner = await bcrypt.hash('owner123', 10);
    const hashTenant = await bcrypt.hash('tenant123', 10);

    await client.query(
      `insert into users (name_user, email_user, password_user, phone_user, role_user)
       values ('Pemilik Ngekos Yuk', 'ownerku1@gmail.com', $1, '081200000001', 'owner')`, [hashOwner]);

    const roomId = {};
    for (const k of KAMAR) {
      const { rows } = await client.query(
        `insert into rooms (number_room, floor_room, type_room, price_room, facilities_room, status_room)
         values ($1, $2, $3, $4, $5, $6) returning id_room`,
        [k.nomor, k.lantai, k.tipe, k.harga, k.fasilitas, k.status]);
      roomId[k.nomor] = rows[0].id_room;
    }

    const penghuni = [];
    for (const [i, [nama, email, hp, nomor, start]] of PENGHUNI.entries()) {
      const user = await client.query(
        `insert into users (name_user, email_user, password_user, phone_user, role_user)
         values ($1, $2, $3, $4, 'tenant') returning id_user`, [nama, email, hashTenant, hp]);
      const booking = await client.query(
        `insert into bookings (name_booking, phone_booking, email_booking, id_room, planned_checkin, status_booking, created_at_booking)
         values ($1, $2, $3, $4, $5, 'accepted', $6) returning id_booking`,
        [nama, hp, email, roomId[nomor], start, ts(addDays(start, -9))]);
      const tenant = await client.query(
        `insert into tenants (id_user, id_room, id_booking, start_date_tenant, status_tenant)
         values ($1, $2, $3, $4, 'active') returning id_tenant`,
        [user.rows[0].id_user, roomId[nomor], booking.rows[0].id_booking, start]);
      penghuni.push({ id: tenant.rows[0].id_tenant, start, harga: kamarMap[nomor].harga, index: i });
    }

    for (let i = 10; i < 50; i++) {
      const dibuat = addDays('2026-10-01', Math.floor(((i - 10) * 90) / 40));
      const nomor = KAMAR[i % KAMAR.length].nomor;
      await client.query(
        `insert into bookings (name_booking, phone_booking, email_booking, id_room, planned_checkin, notes_booking, status_booking, created_at_booking)
         values ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [NAMA_CALON[i % NAMA_CALON.length], '08579' + String(i).padStart(5, '0'), `calon${i}@mail.com`,
         roomId[nomor], addDays(dibuat, 14), i % 4 === 0 ? 'Mohon kamar yang tenang' : null,
         i < 35 ? 'rejected' : 'pending', ts(dibuat)]);
    }

    const uploadDir = path.resolve('uploads');
    fs.mkdirSync(uploadDir, { recursive: true });
    for (const f of fs.readdirSync(uploadDir)) {
      if (f !== '.gitkeep') fs.unlinkSync(path.join(uploadDir, f));
    }
    const jpgBuffer = buatGambarJpgDummy();

    for (const t of penghuni) {
      let ada_tunggakan = false;
      for (const [mi, p] of PERIODE.entries()) {
        if (p.slice(0, 7) < t.start.slice(0, 7)) continue;
        let status;
        if (ada_tunggakan) status = 'unpaid';
        else if (mi === 0) status = 'paid';
        else if (mi === 1) status = t.index % 3 === 0 ? 'unpaid' : 'paid';
        else status = t.index % 2 === 0 ? 'waiting_verification' : 'paid';
        if (status !== 'paid') ada_tunggakan = true;

        const inv = await client.query(
          `insert into invoices (id_tenant, billing_period_invoice, room_fee_invoice, total_amount_invoice, due_date_invoice, status_invoice, created_at_invoice)
           values ($1, $2::date, $3, $3, $4, $5, $2::date) returning id_invoice`,
          [t.id, p, t.harga, jatuhTempo(p, t.start), status]);
        if (status === 'unpaid') continue;

        const verified = status === 'paid';
        const namaFile = `bukti-${inv.rows[0].id_invoice}.jpg`;
        fs.writeFileSync(path.join(uploadDir, namaFile), jpgBuffer);

        await client.query(
          `insert into payments (id_invoice, method_payment, amount_payment, proof_payment, status_payment, paid_at_payment, verified_at_payment)
           values ($1, $2, $3, $4, $5, $6, $7)`,
          [inv.rows[0].id_invoice, ['Transfer Bank', 'Tunai'][(t.index + mi) % 2], t.harga,
           namaFile, verified ? 'verified' : 'pending',
           ts(addDays(p, 6), '09:00:00'), verified ? ts(addDays(p, 7), '09:00:00') : null]);
      }
    }

    for (const [idx, judul, deskripsi, status, tanggal] of KELUHAN) {
      await client.query(
        `insert into complaints (id_tenant, title_complaint, description_complaint, status_complaint, created_at_complaint)
         values ($1, $2, $3, $4, $5)`, [penghuni[idx].id, judul, deskripsi, status, ts(tanggal)]);
    }

    await client.query('commit');
    console.log('Database berhasil dibuat dan diisi data dummy beserta gambar JPG asli.');
  } catch (e) {
    await client.query('rollback');
    console.error('Gagal membuat database:', e.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main();