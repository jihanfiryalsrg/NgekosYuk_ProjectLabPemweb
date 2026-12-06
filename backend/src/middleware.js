import jwt from 'jsonwebtoken';

// Membungkus handler async agar error diteruskan ke error handler
export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const httpError = (status, message) => Object.assign(new Error(message), { status });

// Memeriksa token JWT dan peran (role) pengguna
export function auth(roles = []) {
  return (req, res, next) => {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!token) return res.status(401).json({ message: 'Silakan masuk terlebih dahulu' });
    try {
      const user = jwt.verify(token, process.env.JWT_SECRET);
      if (roles.length && !roles.includes(user.role)) {
        return res.status(403).json({ message: 'Akses ditolak untuk akun ini' });
      }
      req.user = user;
      next();
    } catch {
      res.status(401).json({ message: 'Sesi tidak valid, silakan masuk ulang' });
    }
  };
}

// Menjalankan beberapa query dalam satu transaksi
export async function tx(pool, fn) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const hasil = await fn(client);
    await client.query('commit');
    return hasil;
  } catch (e) {
    await client.query('rollback');
    throw e;
  } finally {
    client.release();
  }
}
