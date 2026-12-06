import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { bulan, rupiah, tgl } from '../constants.js';
import { BTN, INPUT, INPUT_LABEL, Kartu, Layout, Pesan, Stat, Status, Tabel, useAksi, useApi } from '../components/ui.jsx';

const MENU = [
  ['dashboard', 'fa-table-cells-large', 'Dashboard'],
  ['kamar-saya', 'fa-house', 'Kamar Saya'],
  ['tagihan', 'fa-file-invoice-dollar', 'Tagihan & Bayar'],
  ['riwayat', 'fa-clock-rotate-left', 'Riwayat Pembayaran'],
  ['keluhan', 'fa-comment-dots', 'Keluhan'],
  ['aturan', 'fa-scale-balanced', 'Aturan Kos'],
  ['profil', 'fa-user', 'Profil'],
];

const ATURAN_KOS = [
  'Jam tamu sampai pukul 22.00 WIB.',
  'Dilarang membawa hewan peliharaan ke dalam area kos.',
  'Pembayaran sewa bulanan dilakukan sesuai jatuh tempo.',
  'Jaga ketenangan dan kebersihan fasilitas bersama (dapur, koridor, dan area jemuran).',
];

// Info pembayaran pemilik kos. Ubah nilai di sini jika rekening/QRIS berganti.
// Kosongkan qris ('') jika QRIS belum tersedia.
const INFO_PEMBAYARAN = {
  bank: 'BCA',
  noRekening: '1234567890',
  atasNama: 'Manusia  Kaya Raya Sejagat Raya',
  qris: '/images/qris.jpeg',
};

const FOTO_TIPE = { Standar: '/images/room-a.jpeg', Deluxe: '/images/room-b.png', Premium: '/images/room-c.jpeg' };

// Menampilkan error jika data gagal dimuat (bukan data palsu)
function Gagal({ err, nama }) {
  if (!err) return null;
  return <p className="text-sm text-red-600">Data {nama} belum bisa dimuat: {err}</p>;
}

export default function Tenant({ user, onLogout }) {
  const [aktif, setAktif] = useState('dashboard');
  const dash = useApi('/tenant/dashboard');
  const kamar = useApi('/tenant/room');
  const tagihan = useApi('/tenant/invoices');
  const riwayat = useApi('/tenant/payments');
  const keluhan = useApi('/tenant/complaints');
  const profil = useApi('/tenant/profile');

  const views = {
    dashboard: <TDashboard dash={dash} keBagian={setAktif} />,
    'kamar-saya': <TKamarSaya kamar={kamar} />,
    tagihan: <TTagihan tagihan={tagihan} riwayat={riwayat} />,
    riwayat: <TRiwayat riwayat={riwayat} />,
    keluhan: <TKeluhan keluhan={keluhan} />,
    aturan: <TAturan />,
    profil: <TProfil profil={profil} />,
  };

  return (
    <Layout judul="Dashboard Penghuni" menu={MENU} aktif={aktif} setAktif={setAktif}
      onLogout={onLogout} nama={dash.data?.nama || user?.nama}>
      {views[aktif]}
    </Layout>
  );
}

// 1. Dashboard: nomor kamar, status, harga sewa, dan tagihan terbaru dari database
function TDashboard({ dash, keBagian }) {
  const d = dash.data;
  const t = d?.tagihan_terbaru;
  return (
    <Kartu judul={d ? `Halo, ${d.nama}` : 'Dashboard'}>
      <Gagal err={dash.err} nama="dashboard" />
      {d && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <button type="button" onClick={() => keBagian('kamar-saya')} className="text-left cursor-pointer">
            <Stat label="Nomor kamar" nilai={d.kamar} warna="bg-sky-50 border-sky-100 text-sky-800" />
          </button>
          <button type="button" onClick={() => keBagian('kamar-saya')} className="text-left cursor-pointer">
            <Stat label="Harga sewa per bulan" nilai={rupiah(d.harga)} warna="bg-indigo-50 border-indigo-100 text-indigo-800" />
          </button>
          <button type="button" onClick={() => keBagian('tagihan')} className="text-left cursor-pointer">
            <Stat label={t ? `Tagihan ${bulan(t.periode)}` : 'Tagihan'} nilai={t ? rupiah(t.total) : 'Belum ada'}
              warna="bg-blue-50 border-blue-100 text-blue-800" />
          </button>
          <button type="button" onClick={() => keBagian('tagihan')} className="text-left cursor-pointer">
            <Stat label="Status pembayaran" nilai={t ? (t.status === 'paid' ? 'Lunas' : t.status === 'waiting_verification' ? 'Menunggu verifikasi' : 'Belum dibayar') : '-'}
              warna="bg-violet-50 border-violet-100 text-violet-800" />
          </button>
        </div>
      )}
    </Kartu>
  );
}

// 2. Kamar saya: data kamar penghuni yang login
function TKamarSaya({ kamar }) {
  const k = kamar.data;
  return (
    <Kartu judul={k ? `Kamar ${k.nomor}` : 'Kamar Saya'}>
      <Gagal err={kamar.err} nama="kamar" />
      {k && (
        <div className="space-y-6">
          <img src={FOTO_TIPE[k.tipe] || FOTO_TIPE.Standar} alt={`Kamar ${k.nomor}`}
            className="w-full h-64 object-cover rounded-2xl border border-sky-100" />
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div><dt className="text-gray-500">Tipe</dt><dd className="font-semibold">{k.tipe}</dd></div>
            <div><dt className="text-gray-500">Lantai</dt><dd className="font-semibold">{k.lantai}</dd></div>
            <div><dt className="text-gray-500">Harga sewa</dt><dd className="font-semibold text-sky-700">{rupiah(k.harga)} / bulan</dd></div>
            <div><dt className="text-gray-500">Status kamar</dt><dd><Status s={k.status} /></dd></div>
            <div className="sm:col-span-2"><dt className="text-gray-500">Fasilitas</dt><dd className="font-semibold">{k.fasilitas || '-'}</dd></div>
            <div><dt className="text-gray-500">Mulai tinggal</dt><dd className="font-semibold">{tgl(k.mulai_tinggal)}</dd></div>
          </dl>
        </div>
      )}
    </Kartu>
  );
}

// 3. Tagihan dan kirim bukti pembayaran (wajib berurutan dari bulan terlama)
function TTagihan({ tagihan, riwayat }) {
  const daftar = tagihan.data || [];
  const belumBayar = [...daftar]
    .filter((t) => t.status === 'unpaid')
    .sort((a, b) => String(a.periode).localeCompare(String(b.periode)));

  const menungguVerifikasi = daftar.find((t) => t.status === 'waiting_verification');

  const [metode, setMetode] = useState('Transfer Bank');
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [msg, jalankan, setMsg] = useAksi(() => { tagihan.reload(); riwayat.reload(); });

  const tagihanWajib = belumBayar[0] || null;
  const pilihan = tagihanWajib ? String(tagihanWajib.id) : '';

  function keFormBayar() {
    document.getElementById('form-bayar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function kirim(e) {
    e.preventDefault();
    if (!file) { setMsg({ ok: false, text: 'Pilih berkas bukti pembayaran terlebih dahulu.' }); return; }
    const fd = new FormData();
    fd.append('id_invoice', pilihan);
    fd.append('metode', metode);
    fd.append('bukti', file);
    const ok = await jalankan(() => api('/tenant/payments', { method: 'POST', body: fd }));
    if (ok) { setFile(null); setFileKey((k) => k + 1); }
  }

  return (
    <>
      <Kartu judul="Tagihan Saya">
        <Gagal err={tagihan.err} nama="tagihan" />
        <Tabel
          kolom={['Periode', 'Sewa', 'Total', 'Jatuh Tempo', 'Status', 'Aksi']}
          baris={daftar.map((t) => [
            bulan(t.periode), rupiah(t.sewa), <b>{rupiah(t.total)}</b>, tgl(t.jatuh_tempo), <Status s={t.status} />,
            t.id === tagihanWajib?.id && !menungguVerifikasi
              ? <button type="button" onClick={keFormBayar} className={BTN}>Bayar</button>
              : '-',
          ])}
          kosong="Belum ada tagihan"
        />
      </Kartu>

      <Kartu judul="Kirim Bukti Pembayaran">
        {belumBayar.length === 0 ? (
          <p className="text-sm text-gray-500">Tidak ada tagihan yang perlu dibayar.</p>
        ) : menungguVerifikasi ? (
          <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-4">
            Tagihan periode <b>{bulan(menungguVerifikasi.periode)}</b> sedang menunggu verifikasi pemilik. Selesaikan verifikasi tersebut sebelum membayar periode berikutnya.
          </p>
        ) : (
          <form id="form-bayar" onSubmit={kirim} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={INPUT_LABEL}>Tagihan (wajib berurutan)</label>
                <select value={pilihan} disabled className={`${INPUT} bg-gray-50 cursor-not-allowed`}>
                  {belumBayar.map((t, idx) => (
                    <option key={t.id} value={t.id}>
                      {bulan(t.periode)} - {rupiah(t.total)} {idx > 0 ? '(Bayar bulan sebelumnya dulu)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={INPUT_LABEL}>Metode pembayaran</label>
                <select value={metode} onChange={(e) => setMetode(e.target.value)} className={INPUT}>
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="QRIS">QRIS</option>
                  <option value="Tunai">Tunai</option>
                </select>
              </div>

              {metode === 'Transfer Bank' && (
                <div className="md:col-span-2 p-4 border rounded-xl bg-gray-50 space-y-3">
                  <p className="text-sm font-semibold text-gray-700">Transfer ke rekening pemilik kos</p>
                  <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
                    <dt className="text-gray-500">Nama bank</dt><dd className="font-semibold">{INFO_PEMBAYARAN.bank}</dd>
                    <dt className="text-gray-500">Nomor rekening</dt><dd className="font-semibold tracking-wide">{INFO_PEMBAYARAN.noRekening}</dd>
                    <dt className="text-gray-500">Atas nama</dt><dd className="font-semibold">{INFO_PEMBAYARAN.atasNama}</dd>
                  </dl>
                  <p className="text-xs text-gray-500">Transfer sesuai total tagihan, lalu unggah bukti di bawah.</p>
                </div>
              )}

              {metode === 'QRIS' && (
                <div className="md:col-span-2 flex flex-col items-center gap-2 p-4 border rounded-xl bg-gray-50">
                  {INFO_PEMBAYARAN.qris ? (
                    <>
                      <img src={INFO_PEMBAYARAN.qris} alt="QRIS Ngekos Yuk" className="w-56 h-56 object-contain" />
                      <p className="text-xs text-gray-500">Scan, bayar sesuai total tagihan, lalu unggah bukti di bawah.</p>
                    </>
                  ) : (
                    <p className="text-sm text-gray-500">QRIS belum tersedia. Silakan pilih metode lain.</p>
                  )}
                </div>
              )}
            </div>
            <div>
              <label className={INPUT_LABEL}>Bukti pembayaran (gambar atau PDF, maks. 5 MB)</label>
              <input key={fileKey} type="file" accept="image/*,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className={INPUT} required />
            </div>
            <button type="submit" className={BTN}>Kirim Bukti</button>
          </form>
        )}
        <Pesan msg={msg} />
      </Kartu>
    </>
  );
}

// 4. Riwayat pembayaran dari database (tanggal = paid_at_payment)
function TRiwayat({ riwayat }) {
  return (
    <Kartu judul="Riwayat Pembayaran">
      <Gagal err={riwayat.err} nama="riwayat" />
      <Tabel
        kolom={['Periode', 'Jumlah', 'Metode', 'Tanggal', 'Bukti', 'Status']}
        baris={(riwayat.data || []).map((p) => [bulan(p.periode), rupiah(p.jumlah), p.metode, tgl(p.tanggal), p.bukti, <Status s={p.status} />])}
        kosong="Belum ada riwayat pembayaran"
      />
    </Kartu>
  );
}

// 5. Keluhan: buat keluhan dan lihat statusnya
function TKeluhan({ keluhan }) {
  const [judul, setJudul] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [msg, jalankan] = useAksi(keluhan.reload);

  async function kirim(e) {
    e.preventDefault();
    const ok = await jalankan(() => api('/tenant/complaints', { method: 'POST', body: { judul: judul.trim(), deskripsi: deskripsi.trim() } }));
    if (ok) { setJudul(''); setDeskripsi(''); }
  }

  return (
    <>
      <Kartu judul="Ajukan Keluhan">
        <form onSubmit={kirim} className="space-y-5">
          <div>
            <label className={INPUT_LABEL}>Judul</label>
            <input type="text" value={judul} onChange={(e) => setJudul(e.target.value)} className={INPUT} required />
          </div>
          <div>
            <label className={INPUT_LABEL}>Deskripsi</label>
            <textarea rows={4} value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} className={INPUT} required />
          </div>
          <button type="submit" className={BTN}>Kirim Keluhan</button>
        </form>
        <Pesan msg={msg} />
      </Kartu>
      <Kartu judul="Keluhan Saya">
        <Gagal err={keluhan.err} nama="keluhan" />
        <Tabel
          kolom={['Judul', 'Deskripsi', 'Tanggal', 'Status']}
          baris={(keluhan.data || []).map((k) => [<b>{k.judul}</b>, k.deskripsi, tgl(k.dibuat), <Status s={k.status} />])}
          kosong="Belum ada keluhan"
        />
      </Kartu>
    </>
  );
}

// 6. Aturan kos (informasi statis)
function TAturan() {
  return (
    <Kartu judul="Aturan Kos">
      <ul className="list-disc pl-6 space-y-2 text-sm text-gray-700">
        {ATURAN_KOS.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </Kartu>
  );
}

// 7. Profil: nama dan nomor HP bisa diubah, email tidak bisa diubah
function TProfil({ profil }) {
  const p = profil.data;
  const [nama, setNama] = useState('');
  const [noHp, setNoHp] = useState('');
  const [msg, jalankan] = useAksi(profil.reload);

  useEffect(() => {
    if (p) { setNama(p.nama || ''); setNoHp(p.no_hp || ''); }
  }, [p]);

  async function simpan(e) {
    e.preventDefault();
    await jalankan(() => api('/tenant/profile', { method: 'PUT', body: { nama: nama.trim(), no_hp: noHp.trim() } }));
  }

  return (
    <Kartu judul="Profil">
      <Gagal err={profil.err} nama="profil" />
      {p && (
        <form onSubmit={simpan} className="space-y-5">
          <div>
            <label className={INPUT_LABEL}>Nama lengkap</label>
            <input type="text" value={nama} onChange={(e) => setNama(e.target.value)} className={INPUT} required />
          </div>
          <div>
            <label className={INPUT_LABEL}>Email</label>
            <input type="email" value={p.email || ''} disabled className={`${INPUT} bg-gray-50 text-gray-500 cursor-not-allowed`} />
          </div>
          <div>
            <label className={INPUT_LABEL}>Nomor HP</label>
            <input type="text" inputMode="numeric" pattern="[0-9]{9,15}" title="9 sampai 15 digit angka"
              value={noHp} onChange={(e) => setNoHp(e.target.value)} className={INPUT} required />
          </div>
          <button type="submit" className={BTN}>Simpan Profil</button>
        </form>
      )}
      <Pesan msg={msg} />
    </Kartu>
  );
}