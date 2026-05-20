'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import AppShell from './AppShell'
import { STAGES, STAGE_INDEX, NEXT_STAGE } from '@/lib/constants'
import { toggleTaskAction, advanceItemStageAction } from '@/app/actions'

type Task = { id: string; title: string; completed: boolean }
type Item = { id: string; name: string; stage: string; dropId: string }
type Drop = { id: string; name: string }

export default function ItemView({
  drop,
  item,
  tasksByStage,
}: {
  drop: Drop
  item: Item
  tasksByStage: Record<string, Task[]>
}) {
  const path = `/drops/${drop.id}/items/${item.id}`
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const nextStageKey = NEXT_STAGE[item.stage]
  const nextStageLabel = STAGES.find(s => s.key === nextStageKey)?.label
  const currentTasks = tasksByStage[item.stage] ?? []
  const canAdvanceItem = currentTasks.length === 0 || currentTasks.every(t => t.completed)

  return (
    <AppShell
      title={item.name}
      tabs={[
        { label: 'ДРОПЫ', href: '/', active: false },
        { label: drop.name.toUpperCase(), href: `/drops/${drop.id}`, active: false },
        { label: 'ПОЗИЦИЯ', href: path, active: true },
      ]}
    >
      <a href={`/drops/${drop.id}`} className="btn-ghost mb-4 inline-flex">
        ← В ДРОП
      </a>
      <p className="mt-2 text-sm text-[#C8C8C8]">{drop.name}</p>

      <div className="mt-6 space-y-2">
        {STAGES.map(s => {
          const tasks = tasksByStage[s.key] ?? []
          const isCurrent = s.key === item.stage
          const isPast = STAGE_INDEX[item.stage] > STAGE_INDEX[s.key]
          const showFinalOnly = isCurrent && s.key === 'finalization' && tasks.length === 0

          if (!isCurrent && !tasks.length) return null

          return (
            <div
              key={s.key}
              className={`card p-5 ${isPast ? 'opacity-70' : ''}`}
            >
              <p className="label-caps mb-4">
                {s.label}
                {isPast && <span className="ml-2 text-[#14C97A]">✓</span>}
              </p>
              {tasks.length > 0 && (
                <div className="space-y-1">
                  {tasks.map(task => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => startTransition(() => toggleTaskAction(task.id, !task.completed, path))}
                      className={`flex w-full cursor-pointer items-start gap-2 p-2 text-left text-sm text-white ${task.completed ? 'line-through text-[#535454]' : ''}`}
                    >
                      <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border-2 ${task.completed ? 'border-[#14C97A] bg-[#14C97A]' : 'border-[#3A5248]'}`}>
                        {task.completed && <span className="text-[10px] text-[#030303]">✓</span>}
                      </span>
                      {task.title}
                    </button>
                  ))}
                </div>
              )}
              {showFinalOnly && (
                <p className="label-caps text-center text-[#14C97A]">Позиция на финальном этапе</p>
              )}
            </div>
          )
        })}
      </div>

      {item.stage !== 'finalization' && nextStageLabel && (
        <button
          type="button"
          className="btn-primary mt-6 w-full"
          disabled={pending || !canAdvanceItem}
          title={canAdvanceItem ? 'Перейти к следующему этапу' : 'Сначала отметь все задачи текущего этапа'}
          onClick={() => startTransition(async () => {
            const r = await advanceItemStageAction(item.id, drop.id)
            if (r?.error) alert(r.error)
            else router.refresh()
          })}
        >
          → {nextStageLabel}
        </button>
      )}
    </AppShell>
  )
}
