-- Jalankan sekali di Supabase -> SQL Editor -> New Query -> Run

CREATE TABLE IF NOT EXISTS public.sites (
  id BIGSERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  altitude DOUBLE PRECISION NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '',
  timestamp TEXT NOT NULL,
  photo TEXT NOT NULL DEFAULT '',
  thumb TEXT NOT NULL DEFAULT '',
  source_photo TEXT NOT NULL DEFAULT '',
  is_custom INTEGER NOT NULL DEFAULT 1,
  kawasan_kode TEXT NOT NULL DEFAULT '',
  kondisi TEXT NOT NULL DEFAULT 'Belum dinilai',
  nilai_wi INTEGER NOT NULL DEFAULT 0,
  kelas_wi TEXT NOT NULL DEFAULT '',
  k1 INTEGER NOT NULL DEFAULT 0,
  k2 INTEGER NOT NULL DEFAULT 0,
  k3 INTEGER NOT NULL DEFAULT 0,
  k4 INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  dataset TEXT NOT NULL DEFAULT 'custom',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sites_category ON public.sites (category);

-- Buat bucket publik untuk foto hasil upload survei
INSERT INTO storage.buckets (id, name, public)
VALUES ('survey-photos', 'survey-photos', true)
ON CONFLICT (id) DO UPDATE SET public = true;
