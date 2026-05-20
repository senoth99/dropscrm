export type ItemPhotoFields = { id: string; photo?: string | null }

export function getItemPhotoUrl(item: ItemPhotoFields): string | null {
  if (!item.photo) return null
  return `/uploads/items/${item.id}/${item.photo}`
}
