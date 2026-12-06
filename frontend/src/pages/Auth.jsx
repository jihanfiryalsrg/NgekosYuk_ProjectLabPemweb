import { useState } from 'react';
import { api } from '../api.js';
import { BTN, INPUT, INPUT_LABEL, Kartu, Pesan } from '../components/ui.jsx';

// Masuk hanya lewat API. Tidak ada fallback lokal: jika gagal, pesan error dari server yang ditampilkan.
export function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const res = await api('/auth/login', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), password },
      });
      onLogin?.(res.user, res.token);
    } catch (ex) {
      setMsg({ ok: false, text: ex.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-12">
      <Kartu judul="Masuk ke Ngekos Yuk">
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className={INPUT_LABEL}>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT} required />
          </div>
          <div>
            <label className={INPUT_LABEL}>Kata Sandi</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={INPUT} required />
          </div>
          <Pesan msg={msg} />
          <button type="submit" disabled={loading} className={`${BTN} w-full`}>
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>
        <p className="text-sm text-gray-500 text-center">
          Belum punya akun?{' '}
          <a href="#/daftar" className="font-semibold text-sky-600 hover:underline">Daftar di sini</a>
        </p>
      </Kartu>
    </div>
  );
}

// Daftar akun penghuni baru. Jika email sama dengan booking yang sudah diterima, server menghubungkannya otomatis.
export function Register({ onLogin }) {
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [no_hp, setNoHp] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const res = await api('/auth/register', {
        method: 'POST',
        body: { nama: nama.trim(), email: email.trim().toLowerCase(), no_hp: no_hp.trim(), password },
      });
      onLogin?.(res.user, res.token);
    } catch (ex) {
      setMsg({ ok: false, text: ex.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-12">
      <Kartu judul="Daftar Akun Penghuni">
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className={INPUT_LABEL}>Nama Lengkap</label>
            <input type="text" value={nama} onChange={(e) => setNama(e.target.value)} className={INPUT} required />
          </div>
          <div>
            <label className={INPUT_LABEL}>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT} required />
          </div>
          <div>
            <label className={INPUT_LABEL}>No. HP</label>
            <input type="text" inputMode="numeric" pattern="[0-9]{9,15}" title="9 sampai 15 digit angka"
              value={no_hp} onChange={(e) => setNoHp(e.target.value)} className={INPUT} required />
          </div>
          <div>
            <label className={INPUT_LABEL}>Kata Sandi (minimal 6 karakter)</label>
            <input type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className={INPUT} required />
          </div>
          <Pesan msg={msg} />
          <button type="submit" disabled={loading} className={`${BTN} w-full`}>
            {loading ? 'Mendaftarkan...' : 'Daftar'}
          </button>
        </form>
        <p className="text-sm text-gray-500 text-center">
          Sudah punya akun?{' '}
          <a href="#/masuk" className="font-semibold text-sky-600 hover:underline">Masuk di sini</a>
        </p>
      </Kartu>
    </div>
  );
}