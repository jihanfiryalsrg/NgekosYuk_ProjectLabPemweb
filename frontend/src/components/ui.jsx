import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { KOS, STATUS } from '../constants.js';

export const INPUT =
  'w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100 transition';

export const INPUT_LABEL = 'block text-sm font-medium text-gray-700 mb-2';

export const BTN =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-semibold text-sm px-5 py-2.5 shadow-sm transition cursor-pointer';

export const BTN_GHOST =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-medium text-xs px-3 py-1.5 transition cursor-pointer';

export const BTN_KECIL =
  'inline-flex items-center justify-center gap-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs px-3 py-1.5 transition cursor-pointer';

const TONE_MAP = {
  green: 'bg-green-50 text-green-700 border-green-200',
  blue: 'bg-sky-50 text-sky-700 border-sky-200',
  yellow: 'bg-amber-50 text-amber-700 border-amber-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  gray: 'bg-gray-100 text-gray-600 border-gray-200',
};

export function Pesan({ msg }) {
  if (!msg || !msg.text) return null;
  const ok = Boolean(msg.ok);
  return (
    <div
      role="alert"
      className={`rounded-xl border px-4 py-3 text-sm font-medium ${
        ok
          ? 'bg-green-50 border-green-200 text-green-800'
          : 'bg-red-50 border-red-200 text-red-800'
      }`}
    >
      {msg.text}
    </div>
  );
}

export function Status({ s }) {
  const key = String(s || '').trim();
  const info = STATUS[key] || { label: key || '-', tone: 'gray' };
  const toneClass = TONE_MAP[info.tone] || TONE_MAP.gray;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${toneClass}`}
    >
      {info.label}
    </span>
  );
}

export function useApi(path) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    setErr('');
    try {
      const res = await api(path);
      setData(res);
    } catch (ex) {
      setErr(ex?.message || 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, err, loading, reload: load };
}

// Menjalankan satu aksi API. Pesan sukses atau gagal disimpan di `msg` (ditampilkan dengan <Pesan />).
// Mengembalikan true jika berhasil, false jika gagal.
export function useAksi(onSuccess) {
  const [msg, setMsg] = useState(null);

  async function jalankan(fn) {
    setMsg(null);
    try {
      const res = await fn();
      setMsg({ ok: true, text: res?.message || 'Berhasil.' });
      if (typeof onSuccess === 'function') await onSuccess();
      return true;
    } catch (ex) {
      setMsg({ ok: false, text: ex?.message || 'Terjadi kesalahan. Coba lagi.' });
      return false;
    }
  }

  return [msg, jalankan, setMsg];
}

export function Kartu({ judul, children }) {
  return (
    <div className="bg-white border border-sky-100 rounded-3xl p-5 sm:p-6 md:p-7 shadow-sm space-y-5">
      {judul && <h2 className="text-lg font-bold text-[#14285A]">{judul}</h2>}
      {children}
    </div>
  );
}

export function Stat({ label, nilai, warna = 'bg-sky-50 border-sky-100 text-sky-800' }) {
  return (
    <div className={`rounded-2xl border p-5 ${warna}`}>
      <div className="text-xs font-semibold opacity-80">{label}</div>
      <div className="mt-2 text-2xl font-extrabold">{nilai}</div>
    </div>
  );
}

export function Tabel({ kolom = [], baris = [], kosong = 'Belum ada data' }) {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-gray-100">
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="bg-sky-50/70 border-b border-gray-100 text-xs uppercase tracking-wider text-gray-600">
            {kolom.map((k, idx) => (
              <th key={idx} className="py-3 px-4 font-semibold whitespace-nowrap">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {baris.length === 0 ? (
            <tr>
              <td colSpan={Math.max(kolom.length, 1)} className="py-8 px-4 text-center text-gray-400">
                {kosong}
              </td>
            </tr>
          ) : (
            baris.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-sky-50/30 transition">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="py-3.5 px-4 text-gray-700 align-middle">
                    {cell}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Layout({ judul, menu = [], aktif, setAktif, onLogout, nama, children }) {
  const [menuBuka, setMenuBuka] = useState(false);
  const itemAktif = menu.find(([key]) => key === aktif);

  function pilihMenu(key) {
    setAktif(key);
    setMenuBuka(false); // Otomatis tutup hamburger menu saat pilihan diklik
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 w-full flex-grow overflow-x-hidden">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#14285A]">{judul}</h1>
          {nama && <p className="text-sm text-gray-500 mt-0.5">Halo, {nama}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
        <aside className="min-w-0 lg:col-span-3 bg-white border border-sky-100 rounded-3xl p-4 shadow-sm">
          {/* Tombol Hamburger Menu untuk layar HP/Tablet (< 1024px) */}
          <button
            type="button"
            onClick={() => setMenuBuka((buka) => !buka)}
            aria-expanded={menuBuka}
            className="lg:hidden w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm font-bold text-[#14285A] hover:bg-sky-50 transition cursor-pointer"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <i className={`fa-solid ${itemAktif?.[1] || 'fa-bars'} text-sky-600 w-4 text-center shrink-0`} />
              <span className="truncate">{itemAktif?.[2] || 'Menu Dashboard'}</span>
            </span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-sky-100 bg-sky-50 text-sky-700 shrink-0 ml-2">
              <i className={`fa-solid ${menuBuka ? 'fa-xmark' : 'fa-bars'}`} />
            </span>
          </button>

          {/* Daftar Menu (di HP terbuka saat hamburger diklik, di desktop selalu tampil) */}
          <div className={`${menuBuka ? 'block mt-3 pt-3 border-t border-sky-100' : 'hidden'} lg:block space-y-1`}>
            {menu.map(([key, icon, label]) => {
              const isAktif = aktif === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => pilihMenu(key)}
                  className={`w-full flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-left transition cursor-pointer ${
                    isAktif
                      ? 'bg-sky-600 text-white font-semibold shadow-sm'
                      : 'text-gray-700 hover:bg-sky-50 hover:text-sky-700'
                  }`}
                >
                  <i className={`fa-solid ${icon} w-4 text-center shrink-0 ${isAktif ? 'text-white' : 'text-sky-600'}`} />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="min-w-0 lg:col-span-9 space-y-6">{children}</section>
      </div>
    </main>
  );
}

export function ModalBukti({ preview, onClose }) {
  if (!preview) return null;

  function unduhJpg() {
    const namaJpg = preview.nama.replace(/\.[^.]+$/, '') + '.jpg';
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 460;
      canvas.height = img.naturalHeight || 620;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => {
          if (!blob) return;
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = namaJpg;
          link.click();
          URL.revokeObjectURL(link.href);
        },
        'image/jpeg',
        0.95
      );
    };
    img.src = preview.url;
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-xl max-w-lg w-full overflow-hidden border border-sky-100"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
          <h3 className="font-bold text-[#14285A] text-sm truncate pr-4">
            Bukti Pembayaran — {preview.nama}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-xl font-bold px-2 cursor-pointer"
          >
            &times;
          </button>
        </div>
        <div className="p-4 bg-sky-50/40 flex justify-center max-h-[75vh] overflow-auto">
          {preview.isPdf ? (
            <iframe
              src={preview.url}
              title={preview.nama}
              className="w-full h-[65vh] rounded-xl border border-gray-200 bg-white"
            />
          ) : (
            <img
              src={preview.url}
              alt={preview.nama}
              className="max-h-[68vh] w-auto rounded-xl shadow-sm bg-white"
            />
          )}
        </div>
        <div className="px-5 py-3 bg-white border-t border-gray-100 flex justify-end gap-2">
          {!preview.isPdf && (
            <button type="button" onClick={unduhJpg} className={BTN_GHOST}>
              <i className="fa-solid fa-download" />
              <span>Download JPG</span>
            </button>
          )}
          <button type="button" onClick={onClose} className={BTN_KECIL}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

export function Footer() {
  const namaKos = KOS?.nama || 'Ngekos Yuk';
  const alamatKos =
    KOS?.alamat || 'Jalan Teratai No 12, Padang Bulan, Medan, Sumatra Utara';
  const waHref = 'https://wa.me/6287886040770';

  return (
    <footer className="bg-white border-t border-sky-100 mt-auto">
      <div className="max-w-5xl mx-auto px-6 py-10 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-24 text-sm text-gray-600 items-start">
        <div className="max-w-sm text-left">
          <div className="text-base font-bold text-[#14285A] mb-2">Tentang {namaKos}</div>
          <p className="leading-relaxed">
            Kos bersih, nyaman, dan aman untuk mahasiswa maupun pekerja. Lihat detail kamar dan pesan dengan mudah tanpa perlu datang langsung.
          </p>
        </div>

        <div className="text-left space-y-4">
          <div>
            <div className="text-base font-bold text-[#14285A] mb-1">Alamat Kos</div>
            <p className="leading-relaxed">{alamatKos}</p>
          </div>
          <div>
            <div className="text-base font-bold text-[#14285A] mb-1">WhatsApp</div>
            <p>
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 hover:text-sky-600 font-medium text-gray-700 transition"
              >
                <i className="fa-brands fa-whatsapp text-green-600 text-base" />
                <span>WhatsApp</span>
              </a>
            </p>
          </div>
        </div>
      </div>

      <div className="text-center text-xs text-gray-500 py-4 border-t border-gray-100">
        &copy; 2026 {namaKos}
      </div>
    </footer>
  );
}