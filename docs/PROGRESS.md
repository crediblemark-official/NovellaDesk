# Progress & Architecture Log — Novella Pricing

## Ruang Lingkup
Aplikasi lintas platform (**Tauri v2 Desktop** & **Capacitor Android**) dengan **Hono + Bun API**, **Drizzle PostgreSQL**, dan **S3-Compatible Object Storage** untuk mengelola harga, spesifikasi naskah, revisi, merchandise, DP, pelunasan, serta multi-foto bukti transfer Penerbit Novella.

## Keputusan Arsitektur (ADR)
1. **No Database Foreign Keys**: [server/schema.ts](../server/schema.ts) menggunakan kolom `order_id` dan `payment_id` terindeks tanpa `FOREIGN KEY` / `.references()` agar integritas referensial dikelola atomik di application layer.
2. **S3 Object Storage + Local Fallback**: [server/storage.ts](../server/storage.ts) mengunggah banyak foto bukti transfer ke S3/R2/Neon Object Storage saat kredensial `.env` tersedia, dan fallback otomatis ke `./uploads/` saat lokal.
3. **UI/UX Anti-Slop (Mobile & Desktop)**:
   - Mobile menggunakan **Horizontal Snap KPI Rail** dan **Bottom Sheet Drawer** ([src/components/OrderDetailDrawer.tsx](../src/components/OrderDetailDrawer.tsx)).
   - Desktop menggunakan **Hairline Grid** (`divide-x`, `border-stone-200`) dengan tombol ringkas (`Tambah`, `Ekspor`).

## Hasil Uji Mutu
- `bun run typecheck` (`tsc --noEmit`): **0 error**
- `bun test`: **7 pass, 0 fail** (17 assertions di [server/__tests__/store.test.ts](../server/__tests__/store.test.ts))
- `bun run build` (`tsc -b && vite build`): **0 error**
- `cargo check` (`src-tauri/`): **0 error**
- Modularitas frontend (`src/`): seluruh file berada di bawah 265 baris ([src/App.tsx](../src/App.tsx) 225 baris, [src/components/OrderDetailDrawer.tsx](../src/components/OrderDetailDrawer.tsx) 172 baris)
- Adapter PostgreSQL transaksi atomik (`db.transaction`): tersedia di [server/pgStore.ts](../server/pgStore.ts) saat `DATABASE_URL` diisi

## Langkah Berikutnya
- Sambungkan `DATABASE_URL` dan kredensial `S3_*` di `.env` saat siap deploy ke server online.
- Jalankan `npx cap add android && npx cap sync android` untuk menghasilkan proyek Android Studio.
