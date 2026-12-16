import { NextRequest, NextResponse } from "next/server"
import { getAccessInfo } from "@/lib/access"
import { getR2Client, getR2Prefix, isR2Configured } from "@/lib/r2"
import { GetObjectCommand } from "@aws-sdk/client-s3"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const access = await getAccessInfo()
  if (!access) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const key = req.nextUrl.searchParams.get("key")?.trim() || ""
  const download = req.nextUrl.searchParams.get("download") === "1"

  if (!key || key.includes("..")) {
    return NextResponse.json({ error: "Invalid file key." }, { status: 400 })
  }

  const expectedPrefix = `${getR2Prefix()}projects/`
  if (!key.startsWith(expectedPrefix)) {
    return NextResponse.json({ error: "Forbidden file path." }, { status: 403 })
  }

  if (!isR2Configured()) {
    return NextResponse.json({ error: "Cloudflare R2 is not configured." }, { status: 503 })
  }

  try {
    const bucket = process.env.R2_BUCKET_NAME?.trim() || process.env.R2_BUCKET?.trim() || ""
    const response = await getR2Client().send(
      new GetObjectCommand({ Bucket: bucket, Key: key })
    )

    if (!response.Body) {
      return NextResponse.json({ error: "File not found." }, { status: 404 })
    }

    const bytes = await response.Body.transformToByteArray()
    const rawFileName = key.split("/").pop() || "document"
    const cleanFileName = rawFileName.replace(/^\d+-/, "").replace(/"/g, "")
    const contentType = response.ContentType || "application/octet-stream"

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${cleanFileName}"`,
        "Cache-Control": "private, max-age=300",
      },
    })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to fetch file."
    return NextResponse.json({ error: msg }, { status: 404 })
  }
}
