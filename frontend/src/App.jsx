import { useEffect, useState } from 'react';
import { api } from './api.js';
import { Footer } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import { Login, Register } from './pages/Auth.jsx';
import Tenant from './pages/Tenant.jsx';
import Owner from './pages/Owner.jsx';

// Routing sederhana berbasis hash (#/masuk, #/penghuni, dst.)
const ambilHalaman = () => window.location.hash.replace(/^#\/?/, '');

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const tersimpan = localStorage.getItem('ny_user');
      return tersimpan ? JSON.parse(tersimpan) : null;
    } catch {
      return null;
    }
  });
  const [siap, setSiap] = useState(() => !localStorage.getItem('ny_token'));
  const [halaman, setHalaman] = useState(ambilHalaman());
  const [menuTerbuka, setMenuTerbuka] = useState(false);
  const [konfirmasiKeluar, setKonfirmasiKeluar] = useState(false);
  const [notif, setNotif] = useState(null);

  const tampilkanNotif = (teks, tipe = 'info') => {
    setNotif({ teks, tipe });
  };

  useEffect(() => {
    if (!notif) return;
    const timer = setTimeout(() => setNotif(null), 2600);
    return () => clearTimeout(timer);
  }, [notif]);

  useEffect(() => {
    const saatHash = () => {
      setHalaman(ambilHalaman());
      setMenuTerbuka(false);
    };
    window.addEventListener('hashchange', saatHash);

    const token = localStorage.getItem('ny_token');
    if (token) {
      Promise.resolve()
        .then(() => api('/auth/me'))
        .then((res) => {
          const profil = res?.user ?? res;
          if (profil && profil.role) {
            setUser(profil);
            localStorage.setItem('ny_user', JSON.stringify(profil));
          } else {
            localStorage.removeItem('ny_token');
            localStorage.removeItem('ny_user');
          }
        })
        .catch(() => {
          // Token tidak valid atau kedaluwarsa: keluarkan dari sesi
          localStorage.removeItem('ny_token');
          localStorage.removeItem('ny_user');
          setUser(null);
        })
        .finally(() => {
          setSiap(true);
        });
    }

    return () => {
      window.removeEventListener('hashchange', saatHash);
    };
  }, []);

  const masuk = (u, token) => {
    const dataUser = u?.user ?? u;
    if (token) {
      localStorage.setItem('ny_token', token);
    }
    if (dataUser) {
      localStorage.setItem('ny_user', JSON.stringify(dataUser));
    }
    setUser(dataUser);
    setMenuTerbuka(false);
    setKonfirmasiKeluar(false);
    window.location.hash = dataUser?.role === 'owner' ? '#/pemilik' : '#/penghuni';
  };

  const mintaKeluar = () => {
    setMenuTerbuka(false);
    setKonfirmasiKeluar(true);
  };

  const batalKeluar = () => {
    setKonfirmasiKeluar(false);
    tampilkanNotif('Keluar dibatalkan.', 'info');
  };

  const keluar = () => {
    setKonfirmasiKeluar(false);
    localStorage.removeItem('ny_token');
    localStorage.removeItem('ny_user');
    setUser(null);
    setMenuTerbuka(false);
    window.location.hash = '#/';
    tampilkanNotif('Anda berhasil keluar.', 'success');
  };

  const keBagianBeranda = (e, sectionId) => {
    e.preventDefault();
    setMenuTerbuka(false);
    if (halaman !== '') {
      window.location.hash = '#/';
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const isBerandaAktif = halaman === '';

  let isi;
  if (!siap) {
    isi = <div className="p-10 text-center text-gray-500">Memuat...</div>;
  } else if (halaman === 'masuk') {
    isi = <Login onLogin={masuk} />;
  } else if (halaman === 'daftar') {
    isi = <Register onLogin={masuk} />;
  } else if (halaman === 'penghuni') {
    if (!user) {
      isi = <Login onLogin={masuk} />;
    } else if (user.role === 'tenant') {
      isi = <Tenant user={user} onLogout={keluar} />;
    } else {
      isi = (
        <div className="p-10 text-center">
          Halaman ini khusus penghuni.{' '}
          <a className="font-semibold text-sky-600 hover:underline" href="#/pemilik">Ke dashboard pemilik</a>
        </div>
      );
    }
  } else if (halaman === 'pemilik') {
    if (!user) {
      isi = <Login onLogin={masuk} />;
    } else if (user.role === 'owner') {
      isi = <Owner user={user} onLogout={keluar} />;
    } else {
      isi = (
        <div className="p-10 text-center">
          Halaman ini tidak tersedia untuk akun Anda.{' '}
          <a className="font-semibold text-sky-600 hover:underline" href="#/">
            Kembali
          </a>
        </div>
      );
    }
  } else {
    isi = <Home user={user} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-sky-100 via-sky-50 to-blue-100">
      {notif && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold shadow-lg border transition ${
            notif.tipe === 'success'
              ? 'bg-emerald-600 text-white border-emerald-500'
              : 'bg-white text-slate-800 border-sky-200'
          }`}
        >
          <i
            className={`fa-solid ${
              notif.tipe === 'success'
                ? 'fa-circle-check text-white'
                : 'fa-circle-info text-[#1D5FD6]'
            }`}
          />
          <span>{notif.teks}</span>
        </div>
      )}

      <header className="bg-white/95 backdrop-blur border-b border-slate-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between gap-4">
          <a
            href="#/"
            onClick={() => {
              setMenuTerbuka(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2.5 text-xl md:text-2xl font-extrabold tracking-tight text-[#14285A] shrink-0"
          >
            <i className="fa-solid fa-house text-[#1D5FD6] text-xl md:text-2xl" />
            <span>Ngekos Yuk</span>
          </a>

          {/* Navigasi Desktop */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold">
            <a
              href="#/"
              className={`inline-flex items-center gap-2 transition whitespace-nowrap ${
                isBerandaAktif
                  ? 'text-[#1D5FD6]'
                  : 'text-slate-700 hover:text-[#1D5FD6]'
              }`}
            >
              <i className="fa-solid fa-house text-sm" />
              <span>Beranda</span>
            </a>

            <a
              href="#kamar"
              onClick={(e) => keBagianBeranda(e, 'kamar')}
              className="inline-flex items-center gap-2 text-slate-700 hover:text-[#1D5FD6] transition whitespace-nowrap"
            >
              <i className="fa-solid fa-magnifying-glass text-sm" />
              <span>Cari Kamar</span>
            </a>

            <a
              href="#pesan"
              onClick={(e) => keBagianBeranda(e, 'pesan')}
              className="inline-flex items-center gap-2 text-slate-700 hover:text-[#1D5FD6] transition whitespace-nowrap"
            >
              <i className="fa-regular fa-calendar text-sm" />
              <span>Pesan Kamar</span>
            </a>

            {user ? (
              <>
                <a
                  href={user.role === 'owner' ? '#/pemilik' : '#/penghuni'}
                  className="inline-flex items-center gap-2 rounded-full bg-[#1D5FD6] hover:bg-[#174EB5] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition whitespace-nowrap"
                >
                  <i className="fa-regular fa-user text-sm" />
                  <span>Dashboard</span>
                </a>
                <button
                  type="button"
                  onClick={mintaKeluar}
                  className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition whitespace-nowrap cursor-pointer"
                >
                  Keluar
                </button>
              </>
            ) : (
              <a
                href="#/masuk"
                className="inline-flex items-center gap-2 rounded-full bg-[#1D5FD6] hover:bg-[#174EB5] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition whitespace-nowrap"
              >
                <i className="fa-regular fa-user text-sm" />
                <span>Masuk</span>
              </a>
            )}
          </nav>

          {/* Tombol Hamburger Mobile */}
          <button
            type="button"
            onClick={() => setMenuTerbuka((prev) => !prev)}
            aria-expanded={menuTerbuka}
            aria-label={menuTerbuka ? 'Tutup menu' : 'Buka menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-slate-200 bg-white text-[#14285A] hover:bg-sky-50 transition cursor-pointer"
          >
            <i className={`fa-solid ${menuTerbuka ? 'fa-xmark' : 'fa-bars'} text-lg`} />
          </button>
        </div>

        {/* Dropdown Menu Mobile */}
        {menuTerbuka && (
          <nav className="md:hidden border-t border-slate-100 bg-white px-6 py-4 space-y-2 text-sm font-semibold shadow-sm">
            <a
              href="#/"
              onClick={() => setMenuTerbuka(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                isBerandaAktif
                  ? 'bg-sky-50 text-[#1D5FD6]'
                  : 'text-slate-700 hover:bg-slate-50 hover:text-[#1D5FD6]'
              }`}
            >
              <i className="fa-solid fa-house w-4 text-center" />
              <span>Beranda</span>
            </a>

            <a
              href="#kamar"
              onClick={(e) => keBagianBeranda(e, 'kamar')}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-slate-700 hover:bg-slate-50 hover:text-[#1D5FD6] transition"
            >
              <i className="fa-solid fa-magnifying-glass w-4 text-center" />
              <span>Cari Kamar</span>
            </a>

            <a
              href="#pesan"
              onClick={(e) => keBagianBeranda(e, 'pesan')}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-slate-700 hover:bg-slate-50 hover:text-[#1D5FD6] transition"
            >
              <i className="fa-regular fa-calendar w-4 text-center" />
              <span>Pesan Kamar</span>
            </a>

            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              {user ? (
                <>
                  <a
                    href={user.role === 'owner' ? '#/pemilik' : '#/penghuni'}
                    onClick={() => setMenuTerbuka(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1D5FD6] hover:bg-[#174EB5] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition"
                  >
                    <i className="fa-regular fa-user text-sm" />
                    <span>Dashboard</span>
                  </a>
                  <button
                    type="button"
                    onClick={mintaKeluar}
                    className="w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                  >
                    Keluar
                  </button>
                </>
              ) : (
                <a
                  href="#/masuk"
                  onClick={() => setMenuTerbuka(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1D5FD6] hover:bg-[#174EB5] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition"
                >
                  <i className="fa-regular fa-user text-sm" />
                  <span>Masuk</span>
                </a>
              )}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{isi}</main>

      <Footer />

      {konfirmasiKeluar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="judul-konfirmasi-keluar"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl border border-slate-100 text-center space-y-5">
            <h3 id="judul-konfirmasi-keluar" className="text-base font-semibold text-slate-800">
              Apakah Anda yakin keluar?
            </h3>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={batalKeluar}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={keluar}
                className="rounded-full bg-red-600 hover:bg-red-700 px-5 py-2 text-sm font-semibold text-white transition cursor-pointer"
              >
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}