import type { OrderRecord } from '../types/novella'

function csvEscape(val: string | number): string {
  const s = String(val ?? '')
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export function buildOrdersCsvContent(orders: OrderRecord[]): string {
  const headers = [
    'No',
    'Tanggal Masuk',
    'Pembawa Naskah',
    'Nama Penulis',
    'Judul',
    'Jumlah Halaman',
    'Ukuran',
    'Jumlah Cetak',
    'Cover Request',
    'Layout Request',
    'Revisi Layout',
    'Revisi Cover',
    'Cetak Dummy',
    'Sertifikat',
    'Merchandise',
    'Lain-lain',
    'Riwayat DP',
    'Total Tagihan Sementara',
    'Total Terbayar',
    'Kekurangan',
    'Status Pembayaran',
    'Riwayat Pelunasan',
  ]

  const rows = orders.map((o) => {
    const coverReq = o.requests
      .filter((r) => r.kategori === 'COVER')
      .map((r, i) => `${i + 1}. ${r.deskripsi}`)
      .join(' | ')
    const layoutReq = o.requests
      .filter((r) => r.kategori === 'LAYOUT')
      .map((r, i) => `${i + 1}. ${r.deskripsi}`)
      .join(' | ')
    const revLayout = o.revisions
      .filter((r) => r.kategori === 'LAYOUT')
      .map((r) => `Revisi ${r.revisiKe} (${r.tanggalRevisi})`)
      .join(' | ')
    const revCover = o.revisions
      .filter((r) => r.kategori === 'COVER')
      .map((r) => `Revisi ${r.revisiKe} (${r.tanggalRevisi})`)
      .join(' | ')
    const merch = o.merchandise.map((m) => `${m.namaItem} ${m.jumlah} ${m.satuan}`).join(' | ')
    const dpInfo = o.payments
      .filter((p) => p.jenis === 'DP')
      .map((p) => `Rp${p.nominal} (${p.tanggalBayar})`)
      .join(' | ')
    const pelunasanInfo = o.payments
      .filter((p) => p.jenis === 'PELUNASAN')
      .map((p) => `Rp${p.nominal} (${p.tanggalBayar})`)
      .join(' | ')

    return [
      o.noUrut,
      o.tanggalMasuk,
      o.pembawaNaskah,
      o.namaPenulis,
      o.judul,
      o.jumlahHalaman,
      o.ukuran,
      o.jumlahCetak,
      coverReq,
      layoutReq,
      revLayout,
      revCover,
      `${o.cetakDummyQty} pcs`,
      o.sertifikatKet,
      merch,
      o.lainLain,
      dpInfo,
      o.totalTagihanSementara,
      o.totalTerbayar,
      o.kekurangan,
      o.statusPembayaran,
      pelunasanInfo,
    ]
      .map(csvEscape)
      .join(',')
  })

  return '\uFEFF' + [headers.map(csvEscape).join(','), ...rows].join('\n')
}

export async function exportOrdersToCsv(orders: OrderRecord[]): Promise<void> {
  const csvContent = buildOrdersCsvContent(orders)
  const defaultName = `novella-tagihan-${new Date().toISOString().slice(0, 10)}.csv`

  // 1. Tauri Desktop: tampilkan dialog Save As native
  if ('__TAURI_INTERNALS__' in window) {
    const { save } = await import('@tauri-apps/plugin-dialog')
    const { writeTextFile } = await import('@tauri-apps/plugin-fs')
    const targetPath = await save({
      defaultPath: defaultName,
      filters: [{ name: 'CSV (Excel)', extensions: ['csv'] }],
    })
    if (!targetPath) return
    await writeTextFile(targetPath, csvContent)
    return
  }

  // 2. Chromium Browser: File System Access API (pilih lokasi simpan)
  type SavePickerFn = (opts: {
    suggestedName: string
    types: Array<{ description: string; accept: Record<string, string[]> }>
  }) => Promise<{
    createWritable: () => Promise<{ write: (d: string) => Promise<void>; close: () => Promise<void> }>
  }>

  const picker = (window as unknown as { showSaveFilePicker?: SavePickerFn }).showSaveFilePicker
  if (picker) {
    try {
      const handle = await picker({
        suggestedName: defaultName,
        types: [{ description: 'CSV (Excel)', accept: { 'text/csv': ['.csv'] } }],
      })
      const writable = await handle.createWritable()
      await writable.write(csvContent)
      await writable.close()
      return
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
    }
  }

  // 3. Fallback Browser lainnya
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = defaultName
  link.click()
  URL.revokeObjectURL(url)
}
