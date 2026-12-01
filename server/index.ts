import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import type { OrderFilters } from '../src/types/novella'
import { fetchS3Object, isS3Configured, uploadProofFile } from './storage'
import {
  addPaymentToOrder,
  createOrder,
  deleteOrder,
  deletePaymentFromOrder,
  listOrders,
  updateOrder,
} from './store'

const app = new Hono()

app.use(
  '*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  }),
)

app.get('/api/health', (c) => {
  return c.json({
    ok: true,
    mode: process.env.DATABASE_URL ? 'postgres' : 'local-json',
    storageMode: isS3Configured ? 's3' : 'local',
    timestamp: new Date().toISOString(),
  })
})

app.get('/api/orders', async (c) => {
  const q = c.req.query()
  const filters: OrderFilters = {
    search: q.search,
    judul: q.judul,
    penulis: q.penulis,
    pembawaNaskah: q.pembawaNaskah,
    granularity: (q.granularity as OrderFilters['granularity']) || 'all',
    dateTarget: (q.dateTarget as OrderFilters['dateTarget']) || 'tanggalMasuk',
    dateValue: q.dateValue,
    dpFilter: (q.dpFilter as OrderFilters['dpFilter']) || 'all',
    pelunasanFilter: (q.pelunasanFilter as OrderFilters['pelunasanFilter']) || 'all',
    kekuranganFilter: (q.kekuranganFilter as OrderFilters['kekuranganFilter']) || 'all',
    minCetak: q.minCetak ? Number(q.minCetak) : null,
    maxCetak: q.maxCetak ? Number(q.maxCetak) : null,
    sortBy: (q.sortBy as OrderFilters['sortBy']) || 'newest',
  }

  const result = await listOrders(filters)
  return c.json({
    ...result,
    mode: process.env.DATABASE_URL ? 'postgres' : 'local-json',
    storageMode: isS3Configured ? 's3' : 'local',
  })
})

app.post('/api/orders', async (c) => {
  const body = await c.req.json()
  const created = await createOrder(body)
  return c.json(created, 201)
})

app.patch('/api/orders/:id', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json()
  const updated = await updateOrder(id, body)
  if (!updated) return c.json({ error: 'Order tidak ditemukan' }, 404)
  return c.json(updated)
})

app.delete('/api/orders/:id', async (c) => {
  const id = c.req.param('id')
  const ok = await deleteOrder(id)
  if (!ok) return c.json({ error: 'Order tidak ditemukan' }, 404)
  return c.json({ ok: true })
})

app.post('/api/orders/:id/payments', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json()
  const updated = await addPaymentToOrder(id, body)
  if (!updated) return c.json({ error: 'Order tidak ditemukan' }, 404)
  return c.json(updated, 201)
})

app.delete('/api/orders/:id/payments/:paymentId', async (c) => {
  const id = c.req.param('id')
  const paymentId = c.req.param('paymentId')
  const updated = await deletePaymentFromOrder(id, paymentId)
  if (!updated) return c.json({ error: 'Order tidak ditemukan' }, 404)
  return c.json(updated)
})

app.post('/api/uploads', async (c) => {
  const formData = await c.req.formData()
  const files = formData.getAll('files').filter((item): item is File => item instanceof File)
  if (files.length === 0) {
    return c.json({ error: 'Tidak ada file yang diunggah' }, 400)
  }

  const uploaded = await Promise.all(files.map((file) => uploadProofFile(file)))
  return c.json({
    storageMode: isS3Configured ? 's3' : 'local',
    files: uploaded.map((u) => ({
      ...u,
      id: `prf-${crypto.randomUUID().slice(0, 8)}`,
      uploadedAt: new Date().toISOString(),
    })),
  })
})

app.get('/api/storage/*', async (c) => {
  const objectKey = c.req.path.replace(/^\/api\/storage\//, '')
  if (!objectKey || objectKey.includes('..')) {
    return c.json({ error: 'Invalid key' }, 400)
  }
  const obj = await fetchS3Object(objectKey)
  if (!obj) return c.json({ error: 'File tidak ditemukan' }, 404)
  return new Response(Buffer.from(obj.body), {
    headers: {
      'Content-Type': obj.contentType,
      'Cache-Control': 'public, max-age=31536000',
    },
  })
})

app.get('/uploads/:filename', async (c) => {
  const filename = c.req.param('filename')
  if (filename.includes('..') || filename.includes('/')) {
    return c.json({ error: 'Invalid path' }, 400)
  }
  const filePath = join(process.cwd(), 'uploads', filename)
  try {
    const data = await readFile(filePath)
    const ext = extname(filename).toLowerCase()
    const mime =
      ext === '.png'
        ? 'image/png'
        : ext === '.webp'
          ? 'image/webp'
          : ext === '.pdf'
            ? 'application/pdf'
            : 'image/jpeg'
    return new Response(data, {
      headers: { 'Content-Type': mime, 'Cache-Control': 'public, max-age=31536000' },
    })
  } catch {
    return c.json({ error: 'File tidak ditemukan' }, 404)
  }
})

const port = Number(process.env.PORT || 8787)
console.log(`[Novella API] Running on http://localhost:${port} (storage: ${isS3Configured ? 'S3' : 'local'})`)

export default {
  port,
  fetch: app.fetch,
}
