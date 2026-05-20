import { notFound } from 'next/navigation'
import { getDropPageData } from '@/lib/data'
import DropView from '@/components/DropView'

export default async function DropPage({ params }: { params: Promise<{ dropId: string }> }) {
  const { dropId } = await params
  const data = await getDropPageData(dropId)
  if (!data) notFound()
  return (
    <DropView
      drop={data.drop}
      items={data.items}
      itemTasks={data.itemTasks}
      collectionTasks={data.collectionTasks}
      dropIdeationTasks={data.dropIdeationTasks}
      ideationMoments={data.ideationMoments}
    />
  )
}
