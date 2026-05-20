'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AppShell from './AppShell'
import Badge from './Badge'
import Modal from './Modal'
import { STAGES, DROP_STAGES, STATUS_CONFIG, DROP_TYPES, MOMENTS, MOMENTS_DROP } from '@/lib/constants'
import { getDropStageBarState, getItemStageBarState } from '@/lib/stageUtils'
import {
  createItemAction,
  deleteDropAction,
  deleteItemAction,
  updateDropDateAction,
  updateDropStatusAction,
  toggleTaskAction,
  advanceDropStageAction,
  updateDropInfoAction,
  upsertMomentAction,
} from '@/app/actions'

type Drop = { id: string; name: string; type: string; dropDate: Date | null; status: string }
type Item = { id: string; name: string; stage: string }
type Task = { id: string; title: string; completed: boolean }
type Moment = { key: string; value: string }

const NEXT_DROP_STATUS: Record<string, string> = { ideation: 'development', development: 'finalization' }
const NEXT_DROP_LABEL: Record<string, string> = { ideation: 'ПРОРАБОТКА', development: 'ФИНАЛ' }
const STAGE_DONE_COLOR = '#0E9A56'
const STAGE_ACTIVE_COLOR = '#14C97A'
const STAGE_UPCOMING_COLOR = '#3A5248'

function DropMomentField({
  dropId,
  stage,
  moment,
  value,
  onValueChange,
  path,
}: {
  dropId: string
  stage: string
  moment: { key: string; label: string }
  value: string
  onValueChange: (value: string) => void
  path: string
}) {
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  async function save(val: string) {
    setStatus('saving')
    try {
      await upsertMomentAction(dropId, stage, moment.key, val, path, 'drop')
      setStatus('saved')
      setTimeout(() => setStatus('idle'), 2000)
    } catch {
      setStatus('error')
    }
  }

  return (
    <div>
      <div className="mb-2 flex justify-between gap-3">
        <div>
          <p className="label-caps mb-1">Вопрос</p>
          <p className="text-sm text-white">{moment.label}</p>
        </div>
        {status === 'saving' && <span className="label-caps">сохраняю...</span>}
        {status === 'saved' && <span className="label-caps text-[#14C97A]">✓</span>}
        {status === 'error' && <span className="label-caps text-[#14C97A]">ошибка</span>}
      </div>
      <label className="label-caps mb-1 block">Ответ</label>
      <textarea
        className="input-field min-h-[80px]"
        value={value}
        onChange={e => onValueChange(e.target.value)}
        onBlur={() => save(value)}
        rows={2}
      />
    </div>
  )
}

export default function DropView({
  drop,
  items,
  itemTasks,
  collectionTasks,
  dropMoments,
}: {
  drop: Drop
  items: Item[]
  itemTasks: Record<string, { completed: boolean }[]>
  collectionTasks: Task[]
  dropMoments: Moment[]
}) {
  const router = useRouter()
  const path = `/drops/${drop.id}`
  const [pending, startTransition] = useTransition()
  const [addModal, setAddModal] = useState(false)
  const [dateModal, setDateModal] = useState(false)
  const [editModal, setEditModal] = useState(false)
  const [momentsModal, setMomentsModal] = useState(false)
  const [momentStep, setMomentStep] = useState(0)
  const [momentDrafts, setMomentDrafts] = useState<Record<string, string>>({})
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null)
  const [itemName, setItemName] = useState('')
  const [dateVal, setDateVal] = useState('')
  const [editName, setEditName] = useState(drop.name)
  const [editType, setEditType] = useState(drop.type)

  const status = STATUS_CONFIG[drop.status] ?? STATUS_CONFIG.ideation
  const nextDropStatus = NEXT_DROP_STATUS[drop.status]
  const nextDropLabel = NEXT_DROP_LABEL[drop.status]
  const momentStage = drop.status === 'dropped' ? 'finalization' : drop.status
  const stageMoments =
    momentStage === 'ideation' ? MOMENTS_DROP.ideation : (MOMENTS[momentStage] ?? [])
  const answeredMoments = stageMoments
    .map(moment => ({ moment, saved: dropMoments.find(f => f.key === moment.key) }))
    .filter(({ saved }) => saved?.value?.trim())
  const stageTaskGroups = [
    collectionTasks,
    ...items.map(item => itemTasks[item.id] ?? []),
  ]
  const flatStageTasks = stageTaskGroups.flat()
  const canAdvanceDrop = flatStageTasks.length === 0 || flatStageTasks.every(t => t.completed)

  function toLocalInput(d: Date | null) {
    if (!d) return ''
    const x = new Date(d)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}T${pad(x.getHours())}:${pad(x.getMinutes())}`
  }

  function openMomentsModal() {
    const drafts = Object.fromEntries(
      stageMoments.map(moment => [
        moment.key,
        dropMoments.find(saved => saved.key === moment.key)?.value ?? '',
      ]),
    )
    const firstEmpty = stageMoments.findIndex(moment => !drafts[moment.key]?.trim())

    setMomentDrafts(drafts)
    setMomentStep(firstEmpty === -1 ? 0 : firstEmpty)
    setMomentsModal(true)
  }

  function closeMomentsModal() {
    setMomentsModal(false)
    router.refresh()
  }

  return (
    <AppShell
      title={drop.name}
      tabs={[
        { label: 'ДРОПЫ', href: '/', active: false },
        { label: drop.name.toUpperCase(), href: path, active: true },
      ]}
      actions={
        <>
          <button type="button" className="btn-ghost" onClick={() => { setEditName(drop.name); setEditType(drop.type); setEditModal(true) }}>
            ИЗМЕНИТЬ
          </button>
          <button type="button" className="btn-ghost" onClick={() => { setDateVal(toLocalInput(drop.dropDate)); setDateModal(true) }}>
            {drop.dropDate ? 'ИЗМЕНИТЬ ДАТУ' : '+ ДАТА ДРОПА'}
          </button>
          {nextDropStatus && (
            <button
              type="button"
              className="btn-ghost"
              disabled={pending || !canAdvanceDrop}
              title={canAdvanceDrop ? 'Перейти к следующему этапу' : 'Сначала закрой все задачи текущего этапа'}
              onClick={() => startTransition(async () => {
                const r = await advanceDropStageAction(drop.id)
                if (r?.error) alert(r.error)
                else router.refresh()
              })}
            >
              {pending ? '...' : `→ ${nextDropLabel}`}
            </button>
          )}
          {drop.status === 'finalization' && (
            <button
              type="button"
              className="btn-green"
              disabled={pending || !canAdvanceDrop}
              title={canAdvanceDrop ? 'Отметить дроп как выпущенный' : 'Сначала закрой все задачи финального этапа'}
              onClick={async () => {
                const r = await updateDropStatusAction(drop.id, 'dropped')
                if (r?.error) alert(r.error)
                else router.refresh()
              }}
            >
              ✓ ЗАДРОПАЛИ
            </button>
          )}
        </>
      }
    >
      <div className="card mb-6 p-6">
        <p className="label-caps mb-2">{DROP_TYPES[drop.type]}</p>
        <Badge label={status.label} color={status.color} />
        {drop.dropDate && (
          <p className="mt-2 text-sm text-[#C8C8C8]">{new Date(drop.dropDate).toLocaleString('ru-RU')}</p>
        )}
        <div className="mt-4 flex gap-2">
          {DROP_STAGES.map((s, i) => {
            const { done, active } = getDropStageBarState(drop.status, i)
            return (
              <div key={s.key} className={s.key === 'approval' ? 'flex-[0.55]' : 'flex-1'}>
                <div
                  className="mb-1 h-1"
                  style={{
                    backgroundColor: active ? STAGE_ACTIVE_COLOR : done ? STAGE_DONE_COLOR : STAGE_UPCOMING_COLOR,
                  }}
                />
                <p className={`label-caps text-[8px] ${active ? 'text-[#14C97A]' : ''}`}>{s.short}</p>
              </div>
            )
          })}
        </div>
      </div>

      {stageMoments.length > 0 && (
        <div className="card mb-6 p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="label-caps">ИДЕЙНОСТЬ ДРОПА</p>
            <button type="button" className="btn-ghost" onClick={openMomentsModal}>
              {answeredMoments.length ? 'РЕДАКТИРОВАТЬ' : 'ЗАПОЛНИТЬ'}
            </button>
          </div>
          {answeredMoments.length > 0 && (
            <div className="flex flex-col gap-4">
              {answeredMoments.map(({ moment, saved }) => (
                <div key={moment.key}>
                  <p className="label-caps mb-1">{moment.label}</p>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-white">{saved?.value}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="label-caps">Позиции ({items.length})</h2>
            <button type="button" className="btn-ghost" onClick={() => setAddModal(true)}>+ ПОЗИЦИЯ</button>
          </div>
          {items.length === 0 ? (
            <p className="border border-dashed border-[#3A5248] p-10 text-center text-[#C8C8C8]">Добавь позиции</p>
          ) : (
            <div className="flex flex-col gap-2">
              {items.map(item => {
                const tasks = itemTasks[item.id] ?? []
                const done = tasks.filter(t => t.completed).length
                return (
                  <Link key={item.id} href={`${path}/items/${item.id}`} className="card flex cursor-pointer items-center gap-4 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-white">{item.name}</p>
                      <div className="mt-2 flex gap-1">
                        {STAGES.map((s, i) => {
                          const { done: d, active } = getItemStageBarState(item.stage, i)
                          return (
                            <div
                              key={s.key}
                              className="h-0.5 flex-1"
                              style={{
                                backgroundColor: active ? STAGE_ACTIVE_COLOR : d ? STAGE_DONE_COLOR : STAGE_UPCOMING_COLOR,
                              }}
                            />
                          )
                        })}
                      </div>
                      {tasks.length > 0 && <p className="label-caps mt-1">Задачи {done}/{tasks.length}</p>}
                    </div>
                    <button
                      type="button"
                      className="cursor-pointer border-0 bg-transparent text-[#C8C8C8]"
                      onClick={e => { e.preventDefault(); setDeleteItemId(item.id) }}
                    >×</button>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
        <div>
          <h2 className="label-caps mb-3">Задачи дропа</h2>
          {collectionTasks.length === 0 ? (
            <p className="text-sm text-[#C8C8C8]">—</p>
          ) : (
            <div className="card flex flex-col gap-1 p-4">
              {collectionTasks.map(task => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleTaskAction(task.id, !task.completed, path)}
                  className={`flex cursor-pointer items-start gap-2 p-2 text-left text-sm text-white ${task.completed ? 'line-through text-[#535454]' : ''}`}
                >
                  <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border-2 ${task.completed ? 'border-[#14C97A] bg-[#14C97A]' : 'border-[#3A5248]'}`}>
                    {task.completed && <span className="text-[10px] text-[#030303]">✓</span>}
                  </span>
                  {task.title}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal open={addModal} onClose={() => setAddModal(false)} title="НОВАЯ ПОЗИЦИЯ">
        <form
          onSubmit={async e => {
            e.preventDefault()
            await createItemAction(drop.id, itemName)
            setAddModal(false)
            setItemName('')
            router.refresh()
          }}
          className="flex flex-col gap-4"
        >
          <input className="input-field" value={itemName} onChange={e => setItemName(e.target.value)} autoFocus />
          <button type="submit" className="btn-green" disabled={!itemName.trim()}>ДОБАВИТЬ</button>
        </form>
      </Modal>

      <Modal open={dateModal} onClose={() => setDateModal(false)} title="ДАТА ДРОПА">
        <form
          onSubmit={async e => {
            e.preventDefault()
            await updateDropDateAction(drop.id, dateVal || null)
            setDateModal(false)
            router.refresh()
          }}
          className="flex flex-col gap-4"
        >
          <input type="datetime-local" className="input-field" value={dateVal} onChange={e => setDateVal(e.target.value)} />
          <button type="submit" className="btn-green">СОХРАНИТЬ</button>
        </form>
      </Modal>

      <Modal open={editModal} onClose={() => setEditModal(false)} title="РЕДАКТИРОВАТЬ ДРО">
        <form
          onSubmit={async e => {
            e.preventDefault()
            await updateDropInfoAction(drop.id, editName, editType)
            setEditModal(false)
            router.refresh()
          }}
          className="flex flex-col gap-4"
        >
          <div>
            <label className="label-caps mb-2 block">Название</label>
            <input className="input-field" value={editName} onChange={e => setEditName(e.target.value)} autoFocus />
          </div>
          <div>
            <label className="label-caps mb-2 block">Тип</label>
            <select className="input-field" value={editType} onChange={e => setEditType(e.target.value)}>
              <option value="collection">Коллекция / Капсула</option>
              <option value="single">Единичный дроп</option>
            </select>
          </div>
          <button type="submit" className="btn-green" disabled={!editName.trim()}>СОХРАНИТЬ</button>
          <button
            type="button"
            className="btn-ghost"
            onClick={async () => {
              if (!confirm('Удалить дроп? Это действие нельзя отменить.')) return
              await deleteDropAction(drop.id)
            }}
          >
            УДАЛИТЬ ДРОП
          </button>
        </form>
      </Modal>

      <Modal open={momentsModal} onClose={closeMomentsModal} title="ИДЕЙНОСТЬ ДРОПА">
        {stageMoments[momentStep] && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <p className="label-caps">Шаг {momentStep + 1} / {stageMoments.length}</p>
              <div className="flex flex-1 gap-1">
                {stageMoments.map((moment, i) => (
                  <span
                    key={moment.key}
                    className="h-0.5 flex-1"
                    style={{ backgroundColor: i === momentStep ? STAGE_ACTIVE_COLOR : momentDrafts[moment.key]?.trim() ? STAGE_DONE_COLOR : STAGE_UPCOMING_COLOR }}
                  />
                ))}
              </div>
            </div>

            <DropMomentField
              key={stageMoments[momentStep].key}
              dropId={drop.id}
              stage={momentStage}
              moment={stageMoments[momentStep]}
              value={momentDrafts[stageMoments[momentStep].key] ?? ''}
              onValueChange={value => setMomentDrafts(prev => ({ ...prev, [stageMoments[momentStep].key]: value }))}
              path={path}
            />

            <div className="flex gap-3">
              <button
                type="button"
                className="btn-ghost flex-1 disabled:cursor-not-allowed"
                disabled={momentStep === 0}
                onClick={() => setMomentStep(step => Math.max(0, step - 1))}
              >
                НАЗАД
              </button>
              {momentStep < stageMoments.length - 1 ? (
                <button
                  type="button"
                  className="btn-green flex-1"
                  onClick={() => setMomentStep(step => Math.min(stageMoments.length - 1, step + 1))}
                >
                  ДАЛЕЕ
                </button>
              ) : (
                <button type="button" className="btn-green flex-1" onClick={closeMomentsModal}>
                  ГОТОВО
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={deleteItemId !== null} onClose={() => setDeleteItemId(null)} title="УДАЛИТЬ ПОЗИЦИЮ?">
        <p className="mb-4 text-sm text-[#C8C8C8]">Это действие нельзя отменить.</p>
        <div className="flex gap-3">
          <button
            type="button"
            className="btn-green flex-1"
            onClick={async () => {
              if (deleteItemId) await deleteItemAction(drop.id, deleteItemId)
              setDeleteItemId(null)
              router.refresh()
            }}
          >
            УДАЛИТЬ
          </button>
          <button type="button" className="btn-ghost flex-1" onClick={() => setDeleteItemId(null)}>ОТМЕНА</button>
        </div>
      </Modal>
    </AppShell>
  )
}
