import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'

export interface UploadedProofFile {
  fileUrl: string
  fileName: string
}

const S3_ENDPOINT = process.env.S3_ENDPOINT
const S3_REGION = process.env.S3_REGION ?? 'auto'
const S3_BUCKET = process.env.S3_BUCKET
const S3_ACCESS_KEY_ID = process.env.S3_ACCESS_KEY_ID
const S3_SECRET_ACCESS_KEY = process.env.S3_SECRET_ACCESS_KEY
const S3_PUBLIC_URL = process.env.S3_PUBLIC_URL

export const isS3Configured = Boolean(
  S3_BUCKET && S3_ACCESS_KEY_ID && S3_SECRET_ACCESS_KEY,
)

const s3Client = isS3Configured
  ? new S3Client({
      region: S3_REGION,
      endpoint: S3_ENDPOINT,
      forcePathStyle: Boolean(S3_ENDPOINT),
      credentials: {
        accessKeyId: S3_ACCESS_KEY_ID!,
        secretAccessKey: S3_SECRET_ACCESS_KEY!,
      },
    })
  : null

const LOCAL_UPLOAD_DIR = join(process.cwd(), 'uploads')

export async function uploadProofFile(file: File): Promise<UploadedProofFile> {
  const safeExt = extname(file.name) || '.jpg'
  const uniqueName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${safeExt}`
  const bytes = new Uint8Array(await file.arrayBuffer())

  if (s3Client && S3_BUCKET) {
    const objectKey = `bukti-transfer/${uniqueName}`
    await s3Client.send(
      new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: objectKey,
        Body: bytes,
        ContentType: file.type || 'image/jpeg',
      }),
    )

    const basePublicUrl = S3_PUBLIC_URL?.replace(/\/$/, '')
    const fileUrl = basePublicUrl
      ? `${basePublicUrl}/${objectKey}`
      : `/api/storage/${objectKey}`

    return { fileUrl, fileName: file.name || uniqueName }
  }

  await mkdir(LOCAL_UPLOAD_DIR, { recursive: true })
  const destPath = join(LOCAL_UPLOAD_DIR, uniqueName)
  await writeFile(destPath, bytes)

  return {
    fileUrl: `/uploads/${uniqueName}`,
    fileName: file.name || uniqueName,
  }
}

export async function fetchS3Object(
  objectKey: string,
): Promise<{ body: Uint8Array; contentType: string } | null> {
  if (s3Client && S3_BUCKET) {
    try {
      const res = await s3Client.send(
        new GetObjectCommand({
          Bucket: S3_BUCKET,
          Key: objectKey,
        }),
      )
      if (!res.Body) return null
      const bytes = await res.Body.transformToByteArray()
      return {
        body: bytes,
        contentType: res.ContentType || 'image/jpeg',
      }
    } catch {
      return null
    }
  }

  const filename = objectKey.split('/').pop()
  if (!filename) return null
  try {
    const data = await readFile(join(LOCAL_UPLOAD_DIR, filename))
    return { body: new Uint8Array(data), contentType: 'image/jpeg' }
  } catch {
    return null
  }
}
