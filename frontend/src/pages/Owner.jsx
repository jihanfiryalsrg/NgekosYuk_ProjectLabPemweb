import { useState } from 'react';
import { api } from '../api.js';
import { bulan, rupiah, tgl } from '../constants.js';
import {
  BTN, BTN_GHOST, BTN_KECIL, INPUT, INPUT_LABEL, Kartu, Layout, Pesan, Stat, Status, Tabel, useAksi, useApi,
} from '../components/ui.jsx';

const MENU = [
  ['dashboard', 'fa-table-cells-large', 'Dashboard'],
  ['kamar', 'fa-house', 'Kelola Kamar'],
  ['booking', 'fa-calendar-days', 'Kelola Booking'],
  ['penghuni', 'fa-users', 'Kelola Penghuni'],
  ['tagihan', 'fa-file-invoice-dollar', 'Tagihan Bulanan'],
  ['verifikasi', 'fa-circle-check', 'Verifikasi Pembayaran'],
  ['keluhan', 'fa-comment-dots', 'Kelola Keluhan'],
];

// Periode bulan berjalan dalam format YYYY-MM (default untuk tagihan)
const periodeSekarang = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const KOSONG = { nomor: '', lantai: '1', tipe: 'Standar', harga: '', fasilitas: '', status: 'available' };

export default function Owner({ user, onLogout }) {
  const [aktif, setAktif] = useState('dashboard');
  const views = {
    dashboard: <ODashboard />,
    kamar: <OKamar />,
    booking: <OBooking />,
    penghuni: <OPenghuni />,
    tagihan: <OTagihan />,
    verifikasi: <OVerifikasi />,
    keluhan: <OKeluhan />,
  };
  return (
    <Layout judul="Dashboard Pemilik" menu={MENU} aktif={aktif} setAktif={setAktif}
      onLogout={onLogout} nama={user?.nama}>
      {views[aktif]}
    </Layout>
  );
}

// Dashboard: kartu statistik dan laporan dari database
function ODashboard() {
  const ringkas = useApi('/owner/dashboard');
  const bulanan = useApi('/owner/reports/monthly');
  const r = ringkas.data || {};
  const totalPendapatan = (bulanan.data || []).reduce((a, b) => a + Number(b.total_pendapatan || 0), 0);
  const totalTransaksi = (bulanan.data || []).reduce((a, b) => a + Number(b.jumlah_transaksi || 0), 0);
  const gagal = ringkas.err || bulanan.err;

  return (
    <>
      {gagal && <p className="text-sm text-red-600">Sebagian data belum bisa dimuat: {gagal}</p>}
      <Kartu judul="Ringkasan Kos">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <Stat label="Total kamar" nilai={r.total_kamar ?? '-'} warna="bg-sky-50 border-sky-100 text-sky-800" />
          <Stat label="Kamar tersedia" nilai={r.kamar_tersedia ?? '-'} warna="bg-green-50 border-green-100 text-green-800" />
          <Stat label="Kamar terisi" nilai={r.kamar_terisi ?? '-'} warna="bg-blue-50 border-blue-100 text-blue-800" />
          <Stat label="Total penghuni aktif" nilai={r.total_penghuni ?? '-'} warna="bg-indigo-50 border-indigo-100 text-indigo-800" />
          <Stat label="Booking menunggu" nilai={r.booking_menunggu ?? '-'} warna="bg-amber-50 border-amber-100 text-amber-800" />
          <Stat label="Tagihan belum dibayar" nilai={r.tagihan_belum_dibayar ?? '-'} warna="bg-red-50 border-red-100 text-red-800" />
          <Stat label="Pembayaran menunggu verifikasi" nilai={r.pembayaran_menunggu ?? '-'} warna="bg-violet-50 border-violet-100 text-violet-800" />
        </div>
      </Kartu>

      <Kartu judul="Pendapatan (pembayaran terverifikasi)">
        <div className="grid sm:grid-cols-2 gap-5">
          <Stat label="Total pendapatan" nilai={rupiah(totalPendapatan)} warna="bg-green-50 border-green-100 text-green-800" />
          <Stat label="Jumlah transaksi" nilai={totalTransaksi} warna="bg-sky-50 border-sky-100 text-sky-800" />
        </div>
      </Kartu>

    </>
  );
}

// Kelola kamar: tambah, ubah (termasuk status), dan hapus
function OKamar() {
  const kamar = useApi('/owner/rooms');
  const [msg, jalankan, setMsg] = useAksi(kamar.reload);
  const [form, setForm] = useState(KOSONG);
  const [editId, setEditId] = useState(null);

  const ubah = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function mulaiUbah(k) {
    setEditId(k.id);
    setForm({ nomor: k.nomor, lantai: String(k.lantai), tipe: k.tipe, harga: String(k.harga),
      fasilitas: k.fasilitas || '', status: k.status });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function batal() { setEditId(null); setForm(KOSONG); }

  async function simpan(e) {
    e.preventDefault();
    const body = { ...form, lantai: Number(form.lantai), harga: Number(form.harga) };
    const ok = editId
      ? await jalankan(() => api(`/owner/rooms/${editId}`, { method: 'PUT', body }))
      : await jalankan(() => api('/owner/rooms', { method: 'POST', body }));
    if (ok) batal();
  }

  async function hapus(k) {
    if (!window.confirm(`Hapus kamar ${k.nomor}?`)) return;
    await jalankan(() => api(`/owner/rooms/${k.id}`, { method: 'DELETE' }));
  }

  async function ubahStatus(k, status) {
    // Kirim data lengkap, karena server memvalidasi semua field kamar
    await jalankan(() => api(`/owner/rooms/${k.id}`, { method: 'PUT', body: {
      nomor: k.nomor, lantai: k.lantai, tipe: k.tipe, harga: k.harga, fasilitas: k.fasilitas, status } }));
  }

  return (
    <>
      <Kartu judul={editId ? 'Ubah Kamar' : 'Tambah Kamar'}>
        <form onSubmit={simpan} className="grid md:grid-cols-3 gap-5">
          <div>
            <label className={INPUT_LABEL}>Nomor kamar</label>
            <input name="nomor" value={form.nomor} onChange={ubah} className={INPUT} placeholder="contoh: C01" required />
          </div>
          <div>
            <label className={INPUT_LABEL}>Lantai</label>
            <input name="lantai" type="number" min="1" value={form.lantai} onChange={ubah} className={INPUT} required />
          </div>
          <div>
            <label className={INPUT_LABEL}>Tipe</label>
            <select name="tipe" value={form.tipe} onChange={ubah} className={INPUT}>
              <option value="Standar">Standar</option>
              <option value="Deluxe">Deluxe</option>
              <option value="Premium">Premium</option>
            </select>
          </div>
          <div>
            <label className={INPUT_LABEL}>Harga sewa per bulan (Rp)</label>
            <input name="harga" type="number" min="1" value={form.harga} onChange={ubah} className={INPUT} required />
          </div>
          <div>
            <label className={INPUT_LABEL}>Status</label>
            <select name="status" value={form.status} onChange={ubah} className={INPUT}>
              <option value="available">Tersedia</option>
              <option value="occupied">Terisi</option>
              <option value="maintenance">Perbaikan</option>
            </select>
          </div>
          <div>
            <label className={INPUT_LABEL}>Fasilitas (pisahkan dengan koma)</label>
            <input name="fasilitas" value={form.fasilitas} onChange={ubah} className={INPUT} placeholder="Kasur, Lemari, Kamar mandi dalam" />
          </div>
          <div className="md:col-span-3 flex gap-3">
            <button type="submit" className={BTN}>{editId ? 'Simpan Perubahan' : 'Tambah Kamar'}</button>
            {editId && <button type="button" onClick={batal} className={BTN_GHOST}>Batal</button>}
          </div>
        </form>
        <Pesan msg={msg} />
      </Kartu>

      <Kartu judul="Daftar Kamar">
        {kamar.err && <p className="text-sm text-red-600">Daftar kamar belum bisa dimuat: {kamar.err}</p>}
        <Tabel
          kolom={['Nomor', 'Lantai', 'Tipe', 'Harga', 'Fasilitas', 'Status', 'Aksi']}
          baris={(kamar.data || []).map((k) => [
            <b>{k.nomor}</b>,
            k.lantai,
            k.tipe,
            rupiah(k.harga),
            k.fasilitas,
            <select value={k.status} onChange={(e) => ubahStatus(k, e.target.value)}
              aria-label={`Status kamar ${k.nomor}`} className="border border-gray-200 rounded-lg px-2 py-1 text-xs bg-white">
              <option value="available">Tersedia</option>
              <option value="occupied">Terisi</option>
              <option value="maintenance">Perbaikan</option>
            </select>,
            <div className="flex gap-2">
              <button type="button" onClick={() => mulaiUbah(k)} className={BTN_KECIL}>Ubah</button>
              <button type="button" onClick={() => hapus(k)}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100">Hapus</button>
            </div>,
          ])}
          kosong="Belum ada kamar"
        />
      </Kartu>
    </>
  );
}

// Kelola booking: terima atau tolak
function OBooking() {
  const [filter, setFilter] = useState('pending');
  const booking = useApi(`/owner/bookings${filter ? `?status=${filter}` : ''}`);
  const [msg, jalankan] = useAksi(booking.reload);

  const aksi = (id, endpoint) => jalankan(() => api(`/owner/bookings/${id}/${endpoint}`, { method: 'PATCH' }));

  return (
    <Kartu judul="Daftar Booking">
      <div className="flex flex-wrap gap-2">
        {[['pending', 'Menunggu'], ['accepted', 'Diterima'], ['rejected', 'Ditolak'], ['', 'Semua']].map(([v, l]) => (
          <button key={v || 'semua'} type="button" onClick={() => setFilter(v)}
            className={`px-4 py-2 rounded-xl text-sm font-medium border ${filter === v ? 'bg-sky-500 text-white border-sky-500' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
            {l}
          </button>
        ))}
      </div>
      <Pesan msg={msg} />
      {booking.err && <p className="text-sm text-red-600">Data booking belum bisa dimuat: {booking.err}</p>}
      <Tabel
        kolom={['Nama', 'Kontak', 'Kamar', 'Rencana Masuk', 'Catatan', 'Status', 'Aksi']}
        baris={(booking.data || []).map((b) => [
          b.nama,
          <span>{b.hp}<br /><span className="text-xs text-gray-500">{b.email}</span></span>,
          <span>{b.kamar} <span className="text-xs text-gray-500">({b.tipe})</span></span>,
          tgl(b.rencana_masuk),
          b.catatan || '-',
          <Status s={b.status} />,
          b.status === 'pending' ? (
            <div className="flex gap-2">
              <button type="button" onClick={() => aksi(b.id, 'accept')} className={BTN_KECIL}>Terima</button>
              <button type="button" onClick={() => aksi(b.id, 'reject')}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100">Tolak</button>
            </div>
          ) : '-',
        ])}
        kosong="Tidak ada booking"
      />
    </Kartu>
  );
}

// Kelola penghuni: hapus penghuni permanen (akun dan data di database ikut terhapus)
function OPenghuni() {
  const penghuni = useApi('/owner/tenants');
  const [msg, jalankan] = useAksi(penghuni.reload);

  const hapusPenghuni = (t) => {
    if (!window.confirm(`Hapus penghuni ${t.nama} secara permanen? Akun, tagihan, pembayaran, dan keluhannya ikut terhapus dan tidak bisa dikembalikan.`)) return;
    jalankan(() => api(`/owner/tenants/${t.id}`, { method: 'DELETE' }));
  };

  return (
    <Kartu judul="Daftar Penghuni">
      <Pesan msg={msg} />
      {penghuni.err && <p className="text-sm text-red-600">Data penghuni belum bisa dimuat: {penghuni.err}</p>}
      <Tabel
        kolom={['Nama', 'Email', 'No. HP', 'Kamar', 'Harga', 'Mulai Tinggal', 'Status', 'Aksi']}
        baris={(penghuni.data || []).map((t) => [
          t.nama, t.email, t.hp,
          <span>{t.kamar} <span className="text-xs text-gray-500">({t.tipe})</span></span>,
          rupiah(t.harga), tgl(t.mulai), <Status s={t.status} />,
          <button type="button" onClick={() => hapusPenghuni(t)}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100">
            Hapus
          </button>,
        ])}
        kosong="Belum ada penghuni"
      />
    </Kartu>
  );
}

// Tagihan bulanan: buat tagihan untuk semua penghuni aktif (total = sewa, sesuai dokumen)
function OTagihan() {
  const [filter, setFilter] = useState('');
  const [periode, setPeriode] = useState(periodeSekarang());
  const tagihan = useApi(`/owner/invoices${filter ? `?status=${filter}` : ''}`);
  const [msg, jalankan] = useAksi(tagihan.reload);

  const buat = () => jalankan(() => api('/owner/invoices/generate', { method: 'POST', body: { periode } }));

  return (
    <>
      <Kartu judul="Buat Tagihan Bulanan">
        <p className="text-sm text-gray-600">Tagihan dibuat untuk semua penghuni aktif. Total tagihan = harga sewa kamar, karena listrik dan air sudah termasuk.</p>
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className={INPUT_LABEL}>Periode</label>
            <input type="month" value={periode} onChange={(e) => setPeriode(e.target.value)} className={INPUT} />
          </div>
          <button type="button" onClick={buat} disabled={!periode} className={BTN}>Buat Tagihan</button>
        </div>
        <Pesan msg={msg} />
      </Kartu>

      <Kartu judul="Daftar Tagihan">
        <div className="flex flex-wrap gap-2">
          {[['', 'Semua'], ['unpaid', 'Belum Dibayar'], ['waiting_verification', 'Menunggu Verifikasi'], ['paid', 'Lunas']].map(([v, l]) => (
            <button key={l} type="button" onClick={() => setFilter(v)}
              className={`px-4 py-2 rounded-xl text-sm font-medium border ${filter === v ? 'bg-sky-500 text-white border-sky-500' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              {l}
            </button>
          ))}
        </div>
        {tagihan.err && <p className="text-sm text-red-600">Data tagihan belum bisa dimuat: {tagihan.err}</p>}
        <Tabel
          kolom={['Penghuni', 'Kamar', 'Periode', 'Total', 'Jatuh Tempo', 'Status']}
          baris={(tagihan.data || []).map((i) => [i.nama, i.kamar, bulan(i.periode), rupiah(i.total), tgl(i.jatuh_tempo), <Status s={i.status} />])}
          kosong="Belum ada tagihan"
        />
      </Kartu>
    </>
  );
}

// Verifikasi pembayaran: terima atau tolak bukti dari penghuni
function OVerifikasi() {
  const bayar = useApi('/owner/payments?status=pending');
  const [msg, jalankan] = useAksi(bayar.reload);

  const verifikasi = (id, terima) => jalankan(() => api(`/owner/payments/${id}/verify`, { method: 'PATCH', body: { terima } }));

  // Bukti dibuka lewat API dengan token (tidak bisa diakses tanpa login)
  async function bukaBukti(file) {
    try {
      const res = await fetch(`/api/bukti/${encodeURIComponent(file)}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('ny_token')}` },
      });
      if (!res.ok) throw new Error('Bukti tidak bisa dibuka');
      window.open(URL.createObjectURL(await res.blob()), '_blank');
    } catch (ex) {
      alert(ex.message);
    }
  }

  return (
    <Kartu judul="Pembayaran Menunggu Verifikasi">
      <Pesan msg={msg} />
      {bayar.err && <p className="text-sm text-red-600">Data pembayaran belum bisa dimuat: {bayar.err}</p>}
      <Tabel
        kolom={['Penghuni', 'Kamar', 'Periode', 'Metode', 'Jumlah', 'Bukti', 'Dikirim', 'Aksi']}
        baris={(bayar.data || []).map((p) => [
          p.nama, p.kamar, bulan(p.periode), p.metode, rupiah(p.jumlah),
          <button type="button" onClick={() => bukaBukti(p.bukti)} className="text-sky-600 hover:underline break-all text-left">{p.bukti}</button>,
          tgl(p.dibayar_pada),
          <div className="flex gap-2">
            <button type="button" onClick={() => verifikasi(p.id, true)} className={BTN_KECIL}>Terima</button>
            <button type="button" onClick={() => verifikasi(p.id, false)}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100">Tolak</button>
          </div>,
        ])}
        kosong="Tidak ada pembayaran yang menunggu"
      />
    </Kartu>
  );
}

// Kelola keluhan: ubah status Menunggu, Diproses, Selesai
function OKeluhan() {
  const keluhan = useApi('/owner/complaints');
  const [msg, jalankan] = useAksi(keluhan.reload);

  const ubahStatus = (id, status) => jalankan(() => api(`/owner/complaints/${id}`, { method: 'PATCH', body: { status } }));

  return (
    <Kartu judul="Daftar Keluhan">
      <Pesan msg={msg} />
      {keluhan.err && <p className="text-sm text-red-600">Data keluhan belum bisa dimuat: {keluhan.err}</p>}
      <Tabel
        kolom={['Penghuni', 'Kamar', 'Judul', 'Deskripsi', 'Tanggal', 'Status']}
        baris={(keluhan.data || []).map((k) => [
          k.nama, k.kamar, <b>{k.judul}</b>, k.deskripsi, tgl(k.dibuat),
          <select value={k.status} onChange={(e) => ubahStatus(k.id, e.target.value)}
            className="border border-gray-200 rounded-lg px-2 py-1 text-sm bg-white">
            <option value="pending">Menunggu</option>
            <option value="in_progress">Diproses</option>
            <option value="done">Selesai</option>
          </select>,
        ])}
        kosong="Belum ada keluhan"
      />
    </Kartu>
  );
}