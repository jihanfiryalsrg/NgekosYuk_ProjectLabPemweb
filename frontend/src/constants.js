export const KOS = {
  nama: 'Ngekos Yuk',
  alamat: 'Jalan Teratai No 12, Padang Bulan, Medan, Sumatra Utara',
  whatsapp: '6287886040770',
  waTampil: '087886040770',
  email: 'syilaaa99@gmail.com',
};

// Fasilitas bersama tampil di detail setiap kamar, lengkap dengan ikon
export const FASILITAS_BERSAMA = [
  { nama: 'CCTV', icon: 'fa-video' },
  { nama: 'Dapur', icon: 'fa-kitchen-set' },
  { nama: 'Dispenser', icon: 'fa-bottle-water' },
  { nama: 'Ruang Tamu', icon: 'fa-couch' },
  { nama: 'Ruang Jemur', icon: 'fa-sun' },
];

// Fasilitas dalam kamar baku per tipe kamar
export const FASILITAS_PER_TIPE = {
  standar: ['Kasur', 'Lemari', 'Kamar mandi luar'],
  deluxe: ['Kasur', 'Lemari', 'Meja belajar', 'Kamar mandi dalam'],
  premium: ['Kasur', 'Lemari', 'Meja belajar', 'Kulkas', 'Kamar mandi dalam'],
};

// Label dan warna untuk setiap status dari database
export const STATUS = {
  available: { label: 'Tersedia', tone: 'green' },
  occupied: { label: 'Terisi', tone: 'blue' },
  maintenance: { label: 'Perbaikan', tone: 'yellow' },
  pending: { label: 'Menunggu', tone: 'yellow' },
  accepted: { label: 'Diterima', tone: 'green' },
  rejected: { label: 'Ditolak', tone: 'red' },
  unpaid: { label: 'Belum Dibayar', tone: 'red' },
  waiting_verification: { label: 'Menunggu Verifikasi', tone: 'yellow' },
  paid: { label: 'Lunas', tone: 'green' },
  verified: { label: 'Terverifikasi', tone: 'green' },
  in_progress: { label: 'Diproses', tone: 'blue' },
  done: { label: 'Selesai', tone: 'green' },
  active: { label: 'Aktif', tone: 'green' },
  inactive: { label: 'Nonaktif', tone: 'gray' },
};

export const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
export const tgl = (d) =>
  d
    ? new Date(d).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '-';
export const bulan = (d) =>
  d
    ? new Date(d).toLocaleDateString('id-ID', {
        month: 'long',
        year: 'numeric',
      })
    : '-';