'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AppShell from './AppShell'
import Modal from './Modal'
import {
  deleteProductAction,
  linkProductToDropAction,
  unlinkProductFromDropAction,
  updateProductNotesAction,
  updateItemNameAction,
  toggleItemSampleAction,
} from '@/app/actions'
import { getItemPhotoDownloadUrl } from '@/lib/items'

type Photo = { id: string; filename: string; originalName: string | null }
type Item = {
  id: string
  name: string
  notes: string
  dropId: string | null
  samplePrinted: boolean
  photos: Photo[]
  drop: { id: string; name: string; status: string } | null
}
type DropOption = { id: string; name: string; status: string }

export default function ProductCatalogView({
  item,
  drops,
}: {
  item: Item
  drops: DropOption[]
}) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(item.name)
  const [notes, setNotes] = useState(item.notes)
  const [savingNotes, setSavingNotes] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [linkDropId, setLinkDropId] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function uploadPhotos(files: FileList | null) {
    if (!files?.length) return
    setUploading(true)
    setError(null)
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData()
        fd.append('file', file)
        const res = await fetch(`/api/items/${item.id}/photos`, { method: 'POST', body: fd })
        if (!res.ok) throw new Error('upload')
      }
      router.refresh()
    } catch {
      setError('Не удалось загрузить фото.')
    } finally {
      setUploading(false)
    }
  }

  async function removePhoto(photoId: string) {
    setError(null)
    try {
      const res = await fetch(`/api/items/${item.id}/photos/${photoId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('delete')
      router.refresh()
    } catch {
      setError('Не удалось удалить фото.')
    }
  }

  return (
    <AppShell
      title={item.name}
      actions={
        <div className="flex flex-wrap gap-2">
          {item.dropId && (
            <Link href={`/drops/${item.dropId}/items/${item.id}`} className="btn-ghost">
              ОТКРЫТЬ ПОЗИЦИЮ
            </Link>
          )}
          <button type="button" className="btn-ghost text-[#F0B429]" onClick={() => setDeleteOpen(true)}>
            УДАЛИТЬ
          </button>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <p className="label-caps mb-4 text-[#14C97A]">Основное</p>
          <form
            className="mb-4 flex flex-col gap-3"
            onSubmit={async e => {
              e.preventDefault()
              await updateItemNameAction(item.id, item.dropId, name)
              router.refresh()
            }}
          >
            <div>
              <label className="label-caps mb-1.5 block">Название</label>
              <input value={name} onChange={e => setName(e.target.value)} />
            </div>
            <button type="submit" className="btn-outline w-full" disabled={!name.trim()}>
              СОХРАНИТЬ НАЗВАНИЕ
            </button>
          </form>

          <p className="label-caps mb-2 text-[#14C97A]">Дроп</p>
          {item.drop ? (
            <div className="flex flex-col gap-2">
              <Link href={`/drops/${item.drop.id}`} className="text-[15px] text-white hover:text-[#14C97A]">
                {item.drop.name}
              </Link>
              <button
                type="button"
                className="btn-ghost w-full"
                onClick={async () => {
                  await unlinkProductFromDropAction(item.id)
                  router.refresh()
                }}
              >
                ОТВЯЗАТЬ ОТ ДРОПА
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-[#C8C8C8]">Не привязан</p>
              <select value={linkDropId} onChange={e => setLinkDropId(e.target.value)}>
                <option value="">Выберите дроп</option>
                {drops.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn-outline w-full"
                disabled={!linkDropId}
                onClick={async () => {
                  const res = await linkProductToDropAction(item.id, linkDropId)
                  if (res?.error) setError(res.error)
                  else router.refresh()
                }}
              >
                ПРИВЯЗАТЬ К ДРОПУ
              </button>
            </div>
          )}

          <div className="mt-5">
            <p className="label-caps mb-2 text-[#14C97A]">Семпл</p>
            <button
              type="button"
              className={`w-full border px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider ${
                item.samplePrinted
                  ? 'border-[#14C97A] bg-[#0E7A45] text-[#050505]'
                  : 'border-[#14C97A] bg-transparent text-[#14C97A]'
              }`}
              onClick={async () => {
                await toggleItemSampleAction(item.id, item.dropId, !item.samplePrinted)
                router.refresh()
              }}
            >
              {item.samplePrinted ? '✓ СЕМПЛ ОТПЕЧАТАН' : 'ОТМЕТИТЬ: СЕМПЛ ОТПЕЧАТАН'}
            </button>
          </div>
        </div>

        <div className="card p-5">
          <p className="label-caps mb-4 text-[#14C97A]">Заметки</p>
          <textarea rows={8} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Заметки по продукту..." />
          <button
            type="button"
            className="btn-outline mt-3 w-full"
            disabled={savingNotes}
            onClick={async () => {
              setSavingNotes(true)
              await updateProductNotesAction(item.id, notes)
              setSavingNotes(false)
              router.refresh()
            }}
          >
            {savingNotes ? 'СОХРАНЕНИЕ...' : 'СОХРАНИТЬ ЗАМЕТКИ'}
          </button>
        </div>
      </div>

      <div className="card mt-4 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="label-caps text-[#14C97A]">Фото ({item.photos.length})</p>
          <div className="flex gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              className="hidden"
              onChange={e => {
                uploadPhotos(e.target.files)
                e.target.value = ''
              }}
            />
            <button type="button" className="btn-ghost" disabled={uploading} onClick={() => fileRef.current?.click()}>
              {uploading ? 'ЗАГРУЗКА...' : '+ ДОБАВИТЬ ФОТО'}
            </button>
          </div>
        </div>

        {item.photos.length === 0 ? (
          <p className="text-sm text-[#C8C8C8]">Нет фото</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {item.photos.map(photo => {
              const url = getItemPhotoDownloadUrl(item.id, photo.id)
              const download = `${url}?download=1`
              return (
                <div key={photo.id} className="border border-[#3D5248] p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="mb-2 aspect-square w-full object-cover" />
                  <div className="flex flex-col gap-1">
                    <a href={download} className="btn-ghost text-center text-[10px]">
                      СКАЧАТЬ
                    </a>
                    <button
                      type="button"
                      className="btn-ghost text-[10px] text-[#C8C8C8]"
                      onClick={() => removePhoto(photo.id)}
                    >
                      УДАЛИТЬ
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {error && <p className="mt-3 text-[11px] text-[#F0B429]">{error}</p>}

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="УДАЛИТЬ ПРОДУКТ?">
        <p className="mb-4 text-sm text-[#C8C8C8]">
          Продукт и все фото будут удалены безвозвратно.
          {item.drop && ' Связь с дропом тоже исчезнет.'}
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            className="btn-outline flex-1"
            onClick={async () => {
              await deleteProductAction(item.id)
              router.push('/products')
            }}
          >
            УДАЛИТЬ
          </button>
          <button type="button" className="btn-ghost flex-1" onClick={() => setDeleteOpen(false)}>
            ОТМЕНА
          </button>
        </div>
      </Modal>
    </AppShell>
  )
}
