import { STAGE_INDEX } from './constants'

export function getDropStageBarState(dropStatus: string, stageIndex: number) {
  if (dropStatus === 'dropped') return { done: true, active: false }
  const activeByStatus: Record<string, number> = { ideation: 0, development: 1, finalization: 3 }
  const active = activeByStatus[dropStatus] ?? 0
  const done = stageIndex < active && !(stageIndex === 2 && dropStatus === 'finalization')
  return { done, active: stageIndex === active }
}

export function getItemStageBarState(itemStage: string, stageIndex: number) {
  const cur = STAGE_INDEX[itemStage] ?? 0
  return { done: stageIndex < cur, active: stageIndex === cur }
}
