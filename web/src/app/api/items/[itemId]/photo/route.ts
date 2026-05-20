import { NextRequest, NextResponse } from 'next/server'
import { mkdir, readFile, unlink, writeFile } from 'fs/promises'
import path from 'path'
import { prisma } from '@/lib/db'
import { revalidatePath } from 'next/cache'

/** Вне public/: при standalone next start не отдаёт файлы, залитые после build. */
const UPLOAD_ROOT = path.join(process.cwd(), 'data', 'uploads', 'items')
const ALLOWED = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif'])

const MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
}

function mimeFor(filename: string) {
  const ext = filename.split('.').pop()?.toLowerCase() || 'jpeg'
  return MIME[ext] ?? 'application/octet-stream'
}

async function removePhotoFile(itemId: string, filename: string | null) {
  if (!filename) return
  try {
    await unlink(path.join(UPLOAD_ROOT, itemId, filename))
  } catch {
    /* ignore */
  }
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ itemId: string }> },
) {
  const { itemId } = await params
  const item = await prisma.item.findUnique({ where: { id: itemId } })
  if (!item?.photo) return new NextResponse(null, { status: 404 })

  const filePath = path.join(UPLOAD_ROOT, itemId, item.photo)
  try {
    const buf = await readFile(filePath)
    return new NextResponse(buf, {
      headers: {
        'Content-Type': mimeFor(item.photo),
        'Cache-Control': 'private, max-age=3600',
      },
    })
  } catch {
    return new NextResponse(null, { status: 404 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ itemId: string }> },
) {
  const { itemId } = await params
  const item = await prisma.item.findUnique({ where: { id: itemId } })
  if (!item) return NextResponse.json({ error: 'not found' }, { status: 404 })

  const form = await request.formData()
  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'no file' }, { status: 400 })
  }
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'too large' }, { status: 400 })
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  if (!ALLOWED.has(ext)) return NextResponse.json({ error: 'bad type' }, { status: 400 })

  const filename = `photo.${ext}`
  const dir = path.join(UPLOAD_ROOT, itemId)
  await mkdir(dir, { recursive: true })
  await removePhotoFile(itemId, item.photo)

  const buf = Buffer.from(await file.arrayBuffer())
  await writeFile(path.join(dir, filename), buf)

  await prisma.item.update({ where: { id: itemId }, data: { photo: filename } })
  revalidatePath(`/drops/${item.dropId}`)
  revalidatePath(`/drops/${item.dropId}/items/${itemId}`)

  return NextResponse.json({ ok: true })
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ itemId: string }> },
) {
  const { itemId } = await params
  const item = await prisma.item.findUnique({ where: { id: itemId } })
  if (!item) return NextResponse.json({ error: 'not found' }, { status: 404 })

  await removePhotoFile(itemId, item.photo)
  await prisma.item.update({ where: { id: itemId }, data: { photo: null } })
  revalidatePath(`/drops/${item.dropId}`)
  revalidatePath(`/drops/${item.dropId}/items/${itemId}`)

  return NextResponse.json({ ok: true })
}
