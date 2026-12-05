import { useState } from 'react';
import { api } from '../api.js';
import { BTN, INPUT, Pesan, useApi } from '../components/ui.jsx';
import RoomCard from '../components/RoomCard.jsx';

const FORM_KOSONG = { nama: '', hp: '', email: '', id_room: '', tanggal: '', catatan: '' };

const FASILITAS_BERSAMA = [
  { nama: 'CCTV', icon: 'fa-video' },
  { nama: 'Dapur', icon: 'fa-kitchen-set' },
  { nama: 'Dispenser', icon: 'fa-bottle-water' },
  { nama: 'Ruang Tamu', icon: 'fa-couch' },
  { nama: 'Ruang Jemur', icon: 'fa-sun' },
];

function formatRupiah(angka) {
  const nilai = Number(angka || 0);
  return `Rp${nilai.toLocaleString('id-ID')}`;
}

function labelStatus(status) {
  if (status === 'available') return 'Tersedia';
  if (status === 'maintenance') return 'Perbaikan';
  return 'Terisi';
}

function badgeStatusClass(status) {
  if (status === 'available') return 'bg-emerald-100 text-emerald-700';
  if (status === 'maintenance') return 'bg-amber-100 text-amber-700';
  return 'bg-rose-100 text-rose-700';
}

function normalisasiNomorKamar(raw) {
  return String(raw || '').trim().toUpperCase();
}

// Fasilitas kamar dibaca dari database (kolom facilities_room, dipisah koma)
function getFasilitasKamar(room) {
  return String(room?.fasilitas || '')
    .split(',')
    .map((f) => f.trim())
    .filter(Boolean);
}

function getIconFasilitasKamar(namaFasilitas) {
  const key = String(namaFasilitas || '').trim().toLowerCase();
  if (key === 'ac' || key.includes('ac ')) return 'fa-wind';
  if (key.includes('kasur')) return 'fa-bed';
  if (key.includes('lemari')) return 'fa-archive';
  if (key.includes('meja')) return 'fa-laptop';
  if (key.includes('kulkas')) return 'fa-snowflake';
  if (key.includes('kamar mandi dalam') || key.includes('mandi dalam')) return 'fa-bath';
  if (key.includes('kamar mandi luar') || key.includes('mandi luar') || key.includes('kamar mandi')) {
    return 'fa-shower';
  }
  return 'fa-check';
}

export default function Home() {
  const { data: roomsApi, err: errRooms } = useApi('/rooms');
  const kamarDb = Array.isArray(roomsApi) ? roomsApi : [];
  const [filter, setFilter] = useState('');
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState(FORM_KOSONG);
  const [msg, setMsg] = useState(null);
  const [kirim, setKirim] = useState(false);

  const daftar = kamarDb.filter((k) => !filter || k.status === filter);
  const tersedia = kamarDb.filter((k) => k.status === 'available');
  const hariIni = new Date().toISOString().slice(0, 10);

  const ubah = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setKirim(true);
    setMsg(null);
    try {
      const r = await api('/bookings', {
        method: 'POST',
        body: {
          nama: form.nama,
          hp: form.hp,
          email: form.email,
          id_room: Number(form.id_room),
          tanggal: form.tanggal,
          catatan: form.catatan,
        },
      });
      setMsg({ ok: true, text: r.message || 'Pemesanan berhasil dikirim.' });
      setForm(FORM_KOSONG);
    } catch (ex) {
      setMsg({ ok: false, text: ex.message });
    } finally {
      setKirim(false);
    }
  }

  function pesanKamar(k) {
    setDetail(null);
    setForm((f) => ({ ...f, id_room: String(k.id) }));
    document.getElementById('pesan')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const detailNomor = detail ? `Kamar ${normalisasiNomorKamar(detail.nomor)}` : '';
  const detailTipe = detail?.tipe ?? 'Standar';
  const detailLantai = detail?.lantai ?? 1;
  const detailFasilitas = detail ? getFasilitasKamar(detail) : [];

  return (
    <main className="max-w-7xl mx-auto px-6 pb-16 pt-6 w-full flex-grow space-y-14">
      {/* Banner */}
      <section className="relative overflow-hidden rounded-[2rem] border border-sky-100 bg-gradient-to-br from-white via-sky-50 to-sky-200/70 shadow-sm">
        <div className="grid lg:grid-cols-2 gap-10 p-8 md:p-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-sky-100 px-4 py-2 text-sm font-semibold text-sky-700">
              <i className="fa-solid fa-wand-magic-sparkles" />Cari kos jadi lebih mudah!
            </span>
            <h1 className="mt-6 text-4xl md:text-5xl font-extrabold leading-tight tracking-tight text-[#14285A]">
              Kos nyaman untuk mahasiswa, tinggal pesan.
            </h1>
            <p className="mt-6 max-w-lg leading-relaxed text-[#14285A]/80">
              Ngekos Yuk menyediakan kamar bersih dengan harga bersahabat. Lihat kamar yang tersedia dan pesan dengan mudah.
            </p>
            <ul className="mt-8 flex flex-wrap gap-6">
              <li className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-sky-100 text-sky-600">
                  <i className="fa-solid fa-shield-halved" />
                </span>
                <span className="text-sm font-medium text-[#14285A]">Aman 24 jam</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-sky-100 text-sky-600">
                  <i className="fa-solid fa-wifi" />
                </span>
                <span className="text-sm font-medium text-[#14285A]">Wi-Fi gratis</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-sky-100 text-sky-600">
                  <i className="fa-solid fa-location-dot" />
                </span>
                <span className="text-sm font-medium text-[#14285A]">Lokasi strategis</span>
              </li>
            </ul>
            <a
              href="#kamar"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('kamar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-sky-600 hover:bg-sky-700 px-7 py-3.5 text-sm font-semibold text-white shadow-lg"
            >
              <i className="fa-solid fa-magnifying-glass" />Lihat Kamar<i className="fa-solid fa-arrow-right" />
            </a>
          </div>
          <img
            src="/images/kos-depan.jpeg"
            alt="Tampak depan kos Ngekos Yuk"
            className="w-full h-[320px] md:h-[400px] object-cover rounded-3xl shadow-xl"
          />
        </div>
      </section>

      {/* Daftar kamar */}
      <section id="kamar" className="scroll-mt-24">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <h2 className="text-2xl font-bold text-[#14285A]">Cari Kamar</h2>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className={`${INPUT} md:w-56`}
            aria-label="Saring status kamar"
          >
            <option value="">Semua kamar</option>
            <option value="available">Tersedia</option>
            <option value="occupied">Terisi</option>
            <option value="maintenance">Perbaikan</option>
          </select>
        </div>

        {errRooms && <p className="text-red-600 text-sm mb-4">Daftar kamar belum bisa dimuat: {errRooms}</p>}
        {!errRooms && roomsApi && kamarDb.length === 0 && (
          <p className="text-gray-500 text-sm mb-4">Belum ada kamar.</p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {daftar.map((k) => {
            const kodeBersih = normalisasiNomorKamar(k.nomor);
            const roomMapped = {
              ...k,
              nomor: kodeBersih,
              nama: `Kamar ${kodeBersih}`,
            };

            return (
              <RoomCard
                key={k.id}
                room={roomMapped}
                onSelectDetail={() => setDetail(k)}
              />
            );
          })}
        </div>
      </section>

      {/* Form pemesanan */}
      <section id="pesan" className="scroll-mt-24 bg-white/90 border border-sky-100 rounded-3xl p-8 md:p-10 shadow-sm space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-[#14285A]">Pesan Kamar</h2>
        </div>
        {tersedia.length === 0 ? (
          <p className="text-gray-500">Saat ini tidak ada kamar yang tersedia.</p>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <div className="grid md:grid-cols-3 gap-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nama lengkap</label>
                <input name="nama" value={form.nama} onChange={ubah} required className={INPUT} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nomor HP</label>
                <input
                  name="hp"
                  value={form.hp}
                  onChange={ubah}
                  required
                  pattern="[0-9]{9,15}"
                  inputMode="numeric"
                  title="Nomor HP harus 9 sampai 15 digit angka"
                  className={INPUT}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input name="email" type="email" value={form.email} onChange={ubah} required className={INPUT} />
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Kamar yang dipilih</label>
                <select name="id_room" value={form.id_room} onChange={ubah} required className={INPUT}>
                  <option value="">Pilih kamar</option>
                  {tersedia.map((k) => {
                    const kodeBersih = normalisasiNomorKamar(k.nomor);
                    return (
                      <option key={k.id} value={k.id}>
                        Kamar {kodeBersih} ({k.tipe})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal rencana masuk</label>
                <input
                  name="tanggal"
                  type="date"
                  min={hariIni}
                  value={form.tanggal}
                  onChange={ubah}
                  required
                  className={INPUT}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Catatan (opsional)</label>
              <textarea name="catatan" rows="3" value={form.catatan} onChange={ubah} className={INPUT} />
            </div>
            <Pesan msg={msg} />
            <button disabled={kirim} className={`${BTN} w-full py-3.5`}>
              {kirim ? 'Mengirim...' : 'Kirim Pemesanan'}
            </button>
          </form>
        )}
      </section>

      {/* Detail kamar */}
      {detail && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={() => setDetail(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-2xl font-bold text-[#14285A]">{detailNomor}</h3>
                <p className="text-sm text-gray-500">
                  Tipe {detailTipe} (Lantai {detailLantai})
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeStatusClass(detail.status)}`}>
                {labelStatus(detail.status)}
              </span>
            </div>

            <div className="text-sky-700 font-bold text-lg">
              {formatRupiah(detail.harga)}{' '}
              <span className="text-sm font-normal text-gray-500">/ bulan</span>
            </div>

            <div>
              <div className="font-semibold text-gray-900 mb-2">Fasilitas dalam kamar</div>
              <div className="grid grid-cols-2 gap-2">
                {detailFasilitas.map((f) => (
                  <div
                    key={f}
                    className="flex items-center gap-2 rounded-xl bg-sky-50 px-3 py-2 text-xs font-medium text-sky-800"
                  >
                    <i className={`fa-solid ${getIconFasilitasKamar(f)} text-sky-600 w-4 text-center`} />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="font-semibold text-gray-900 mb-2">Fasilitas bersama</div>
              <div className="grid grid-cols-2 gap-2">
                {FASILITAS_BERSAMA.map((f) => (
                  <div key={f.nama} className="flex items-center gap-2 text-sm text-gray-700">
                    <i className={`fa-solid ${f.icon} text-sky-600 w-5 text-center`} />
                    <span>{f.nama}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              {detail.status === 'available' && (
                <button type="button" onClick={() => pesanKamar(detail)} className={`${BTN} flex-1`}>
                  Pesan kamar ini
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-medium hover:bg-gray-50"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
