import "server-only"

import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID?.trim() &&
      process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      (process.env.R2_BUCKET_NAME?.trim() || process.env.R2_BUCKET?.trim())
  )
}

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() || ""
  const bucket = process.env.R2_BUCKET_NAME?.trim() || process.env.R2_BUCKET?.trim() || ""
  const endpoint =
    process.env.R2_ENDPOINT?.trim() || `https://${accountId}.r2.cloudflarestorage.com`
  const prefix = (process.env.R2_PREFIX?.trim() || "bo2-digital/").replace(/^\/+/, "")
  return { accountId, bucket, endpoint, prefix }
}

const globalForR2 = globalThis as unknown as { r2Client?: S3Client }

export function getR2Client() {
  if (globalForR2.r2Client) return globalForR2.r2Client
  const { endpoint } = getR2Config()
  const client = new S3Client({
    region: "auto",
    endpoint,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID?.trim() || "",
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY?.trim() || "",
    },
  })
  globalForR2.r2Client = client
  return client
}

export function getR2Prefix(): string {
  const { prefix } = getR2Config()
  return prefix.endsWith("/") ? prefix : `${prefix}/`
}

export function resolveProjectFileUrl(
  fileKey?: string | null,
  fileUrl?: string | null
): string | null {
  if (fileKey && !fileKey.startsWith("inline://")) {
    return `/api/projects/files?key=${encodeURIComponent(fileKey)}`
  }
  return fileUrl || null
}

export function buildPrefixedKey(subPath: string): string {
  const { prefix } = getR2Config()
  const normalizedPrefix = prefix.endsWith("/") ? prefix : `${prefix}/`
  return `${normalizedPrefix}${subPath.replace(/^\/+/, "")}`
}

export async function putObjectWithFallback(
  subPath: string,
  buffer: Buffer,
  contentType: string
): Promise<{ key: string; url: string; storedIn: "r2" | "inline" }> {
  const objectKey = buildPrefixedKey(subPath)

  if (isR2Configured()) {
    const { bucket } = getR2Config()
    await getR2Client().send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: objectKey,
        Body: buffer,
        ContentType: contentType,
      })
    )
    const url = await getSignedViewUrl(objectKey)
    return { key: objectKey, url, storedIn: "r2" }
  }

  // Safe local/dev fallback for files under 2MB when R2 is not configured yet
  if (buffer.length > 2 * 1024 * 1024) {
    throw new Error(
      "Cloudflare R2 is not configured and file exceeds 2MB local fallback limit."
    )
  }

  const base64 = buffer.toString("base64")
  return {
    key: `inline://${objectKey}`,
    url: `data:${contentType};base64,${base64}`,
    storedIn: "inline",
  }
}

export async function getSignedViewUrl(objectKey: string): Promise<string> {
  if (objectKey.startsWith("inline://")) {
    return ""
  }
  const publicDomain =
    process.env.R2_PUBLIC_DOMAIN?.trim() ||
    process.env.R2_PUBLIC_URL?.trim() ||
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.trim()
  if (publicDomain) {
    return `${publicDomain.replace(/\/+$/, "")}/${objectKey}`
  }
  const { bucket } = getR2Config()
  return getSignedUrl(
    getR2Client(),
    new GetObjectCommand({ Bucket: bucket, Key: objectKey }),
    { expiresIn: 3600 }
  )
}

export async function readObjectBuffer(objectKey: string): Promise<Buffer> {
  const { bucket } = getR2Config()
  const response = await getR2Client().send(
    new GetObjectCommand({ Bucket: bucket, Key: objectKey })
  )
  if (!response.Body) throw new Error("Object has no body")
  return Buffer.from(await response.Body.transformToByteArray())
}

export async function deleteObjectSafe(objectKey: string): Promise<void> {
  if (!isR2Configured() || objectKey.startsWith("inline://")) return
  const { bucket } = getR2Config()
  await getR2Client().send(new DeleteObjectCommand({ Bucket: bucket, Key: objectKey }))
}
