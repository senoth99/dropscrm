'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AppShell from './AppShell'
import Badge from './Badge'
import Modal from './Modal'
import { DROP_STAGES, STATUS_CONFIG, DROP_TYPES } from '@/lib/constants'
import { getDropStageBarState } from '@/lib/stageUtils'
import { createDropAction } from '@/app/actions'

const STAGE_DONE_COLOR = '#0E9A56'
const STAGE_ACTIVE_COLOR = '#14C97A'
const STAGE_UPCOMING_COLOR = '#3A5248'

type Drop = {
  id: string
  name: string
  type: string
  dropDate: Date | null
  status: string
  createdAt: Date
}

export default function DashboardView({
  drops,
  stats,
  archived = false,
}: {
  drops: Drop[]
  stats: Record<string, { itemCount: number; tasksDone: number; tasksTotal: number }>
  archived?: boolean
}) {
  const router = useRouter()
  const [modal, setModal] = useState(false)
  const [name, setName] = useState('')
  const [type, setType] = useState('collection')
  const [creating, setCreating] = useState(false)
  const visibleDrops = drops.filter(drop => archived ? drop.status === 'dropped' : drop.status !== 'dropped')

  const totals = visibleDrops.reduce(
    (acc, d) => {
      const s = stats[d.id]
      if (s) {
        acc.items += s.itemCount
        acc.done += s.tasksDone
        acc.total += s.tasksTotal
      }
      return acc
    },
    { drops: visibleDrops.length, items: 0, done: 0, total: 0, pending: 0 },
  )
  totals.pending = totals.total - totals.done

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setCreating(true)
    const drop = await createDropAction(name.trim(), type, null)
    router.refresh()
    router.push(`/drops/${drop.id}`)
  }

  const sorted = [...visibleDrops].sort((a, b) => {
    const order: Record<string, number> = { ideation: 0, development: 1, finalization: 2, dropped: 3 }
    return (order[a.status] ?? 4) - (order[b.status] ?? 4)
  })

  return (
    <AppShell
      title={archived ? 'АРХИВ' : 'ДРОПЫ'}
      tabs={[
        { label: 'ДРОПЫ', href: '/', active: !archived },
        { label: 'АРХИВ', href: '/archive', active: archived },
      ]}
      actions={!archived && (
        <button type="button" className="btn-green" onClick={() => setModal(true)}>+ НОВЫЙ ДРОП</button>
      )}
    >
      {!archived && (
        <>
          <p className="label-caps mb-4">Ключевые показатели</p>
          <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Всего дропов', totals.drops],
              ['Позиций', totals.items],
              ['Задач выполнено', totals.done],
              ['Задач осталось', totals.pending],
            ].map(([label, val]) => (
              <div key={label as string} className="card p-4">
                <p className="label-caps">{label}</p>
                <p className="mt-2 text-3xl font-semibold text-white">{val}</p>
              </div>
            ))}
          </div>
        </>
      )}

      <p className="label-caps mb-4 mt-8">{archived ? 'Архив' : 'Все дропы'}</p>
      {sorted.length === 0 ? (
        <p className="text-center text-[#C8C8C8]">{archived ? 'Архив пуст.' : 'Нет активных дропов. Создай первый.'}</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {sorted.map(drop => {
            const s = stats[drop.id] ?? { itemCount: 0, tasksDone: 0, tasksTotal: 0 }
            const status = STATUS_CONFIG[drop.status] ?? STATUS_CONFIG.ideation
            const progress = s.tasksTotal > 0 ? Math.round((s.tasksDone / s.tasksTotal) * 100) : 0
            return (
              <Link key={drop.id} href={`/drops/${drop.id}`} className="card block cursor-pointer p-5">
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="label-caps mb-1">{DROP_TYPES[drop.type]}</p>
                    <h3 className="truncate font-semibold text-white">{drop.name}</h3>
                  </div>
                  <Badge label={status.label} color={status.color} small />
                </div>
                <p className="label-caps text-xs">Позиций: {s.itemCount} · Задач: {s.tasksDone}/{s.tasksTotal}</p>
                <div className="mt-3 flex gap-1">
                  {DROP_STAGES.map((st, i) => {
                    const { done, active } = getDropStageBarState(drop.status, i)
                    return (
                      <div key={st.key} className={st.key === 'approval' ? 'flex-[0.55]' : 'flex-1'}>
                        <div
                          className="h-0.5"
                          style={{
                            backgroundColor: active ? STAGE_ACTIVE_COLOR : done ? STAGE_DONE_COLOR : STAGE_UPCOMING_COLOR,
                          }}
                        />
                      </div>
                    )
                  })}
                </div>
                {s.tasksTotal > 0 && (
                  <p className="label-caps mt-2 text-[#14C97A]">{progress}%</p>
                )}
              </Link>
            )
          })}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="НОВЫЙ ДРОП">
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <div>
            <label className="label-caps mb-2 block">Название</label>
            <input className="input-field" value={name} onChange={e => setName(e.target.value)} autoFocus />
          </div>
          <div>
            <label className="label-caps mb-2 block">Тип</label>
            <select className="input-field" value={type} onChange={e => setType(e.target.value)}>
              <option value="collection">Коллекция / Капсула</option>
              <option value="single">Единичный дроп</option>
            </select>
          </div>
          <button type="submit" disabled={creating || !name.trim()} className="btn-green disabled:cursor-not-allowed">
            {creating ? 'СОЗДАНИЕ...' : 'СОЗДАТЬ'}
          </button>
        </form>
      </Modal>

    </AppShell>
  )
}
