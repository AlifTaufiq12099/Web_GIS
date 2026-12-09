/**
 * Fitur CRUD (Tambah, Edit, Hapus) hanya aktif di lingkungan lokal (dev)
 * atau saat env VITE_ENABLE_CRUD="true" diaktifkan secara eksplisit.
 * Pada deploy publik (Vercel), aplikasi berjalan dalam mode baca-saja (read-only).
 */
export const CRUD_ENABLED =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_CRUD === 'true'
