const GAMBAR_PER_TIPE = {
  standar: '/images/room-a.jpeg',
  deluxe: '/images/room-b.png',
  premium: '/images/room-c.jpeg',
};

function getGambarKamar(room) {
  const tipe = String(room?.tipe ?? room?.room_type ?? 'Standar')
    .trim()
    .toLowerCase();
  if (tipe.includes('premium')) return GAMBAR_PER_TIPE.premium;
  if (tipe.includes('deluxe')) return GAMBAR_PER_TIPE.deluxe;
  return GAMBAR_PER_TIPE.standar;
}

function formatNamaKamar(raw) {
  // Nomor kamar ditampilkan apa adanya dari database (contoh: A01)
  const kode = String(raw || '').replace(/^kamar\s*/i, '').trim().toUpperCase() || 'A01';
  return `Kamar ${kode}`;
}

function formatRupiah(angka) {
  const nilai = Number(angka || 0);
  return `Rp${nilai.toLocaleString('id-ID')}`;
}

function getBadgeStatus(status) {
  const s = String(status || '').trim().toLowerCase();
  if (s === 'available') {
    return { label: 'Tersedia', className: 'bg-emerald-100 text-emerald-700' };
  }
  if (s === 'maintenance') {
    return { label: 'Perbaikan', className: 'bg-amber-100 text-amber-700' };
  }
  return { label: 'Terisi', className: 'bg-rose-100 text-rose-700' };
}

export default function RoomCard({ room, onSelectDetail }) {
  const namaKamar = formatNamaKamar(
    room?.nama || room?.nomor || room?.number_room || 'A1'
  );
  const tipeKamar = room?.tipe ?? room?.room_type ?? 'Standar';
  const lantaiKamar = room?.lantai ?? room?.floor_room ?? 1;
  const hargaKamar = room?.harga ?? room?.price_room ?? 0;
  const statusKamar = room?.status ?? room?.status_room ?? 'available';
  const badge = getBadgeStatus(statusKamar);

  return (
    <article className="bg-white border border-sky-100 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col">
      <img
        src={getGambarKamar(room)}
        alt={`${namaKamar} - Tipe ${tipeKamar}`}
        className="w-full h-48 object-cover"
      />
      <div className="p-6 flex flex-col flex-grow justify-between space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-lg font-bold text-[#14285A]">{namaKamar}</h3>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.className}`}>
              {badge.label}
            </span>
          </div>
          <p className="text-sm text-gray-500">
            Tipe {tipeKamar} (Lantai {lantaiKamar})
          </p>
        </div>

        <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-3">
          <div className="text-sky-700 font-bold text-base">
            {formatRupiah(hargaKamar)}{' '}
            <span className="text-xs font-normal text-gray-500">/ bulan</span>
          </div>
          <button
            type="button"
            onClick={() => onSelectDetail?.(room)}
            className="rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-sky-700 text-xs font-semibold px-3.5 py-2 transition cursor-pointer"
          >
            Lihat Detail
          </button>
        </div>
      </div>
    </article>
  );
}
