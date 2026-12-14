-- HEMOSYS — 0003: seed konten edukasi PLACEHOLDER (status draft).
-- Bukan materi kesehatan final: wajib diganti dan ditinjau tenaga medis
-- sebelum diubah ke approved/published (constraint review_required menjaga ini).
-- Tidak ada data responden nyata yang di-seed.

begin;

insert into public.educational_contents
  (title, slug, content_type, body, source_reference, status)
values
  (
    'Contoh Materi: Mengenal Anemia (DRAFT — belum ditinjau)',
    'contoh-mengenal-anemia-draft',
    'article',
    'Teks contoh sistem. Bukan materi edukasi final dan tidak boleh tampil ke pengguna sebelum diganti serta ditinjau tenaga medis.',
    'PLACEHOLDER — sumber resmi wajib diisi saat tinjauan',
    'draft'
  ),
  (
    'Contoh Poster: Tablet Tambah Darah (DRAFT — belum ditinjau)',
    'contoh-poster-ttd-draft',
    'poster',
    null,
    'PLACEHOLDER — sumber resmi wajib diisi saat tinjauan',
    'draft'
  )
on conflict (slug) do nothing;

commit;
