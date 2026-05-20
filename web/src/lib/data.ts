import { prisma } from './db'

export async function getDropsWithStats() {
  const drops = await prisma.drop.findMany({ orderBy: { createdAt: 'desc' } })
  const stats: Record<string, { itemCount: number; tasksDone: number; tasksTotal: number }> = {}

  for (const drop of drops) {
    const items = await prisma.item.findMany({ where: { dropId: drop.id }, select: { id: true } })
    const dropTasks = await prisma.task.findMany({
      where: { scope: 'drop', scopeId: drop.id },
      select: { completed: true },
    })
    let itemTasksDone = 0
    let itemTasksTotal = 0
    for (const item of items) {
      const it = await prisma.task.findMany({
        where: { scope: 'item', scopeId: item.id },
        select: { completed: true },
      })
      itemTasksDone += it.filter(t => t.completed).length
      itemTasksTotal += it.length
    }
    stats[drop.id] = {
      itemCount: items.length,
      tasksDone: dropTasks.filter(t => t.completed).length + itemTasksDone,
      tasksTotal: dropTasks.length + itemTasksTotal,
    }
  }

  return { drops, stats }
}

export async function getDropPageData(dropId: string) {
  const drop = await prisma.drop.findUnique({ where: { id: dropId } })
  if (!drop) return null
  const items = await prisma.item.findMany({ where: { dropId }, orderBy: { createdAt: 'asc' } })
  const itemTasks: Record<string, { id: string; title: string; completed: boolean }[]> = {}
  const taskStage = drop.status === 'dropped' ? 'finalization' : drop.status
  for (const item of items) {
    itemTasks[item.id] = await prisma.task.findMany({
      where: { scope: 'item', scopeId: item.id, stage: taskStage },
      select: { id: true, title: true, completed: true },
      orderBy: { createdAt: 'asc' },
    })
  }
  const collectionTasks = await prisma.task.findMany({
    where: { scope: 'drop', scopeId: dropId, stage: taskStage },
    orderBy: { createdAt: 'asc' },
  })
  const dropMoments = await prisma.moment.findMany({
    where: { scope: 'drop', scopeId: dropId, stage: taskStage },
  })
  const ideationMoments = await prisma.moment.findMany({
    where: { scope: 'drop', scopeId: dropId, stage: 'ideation' },
  })
  const dropIdeationTasks =
    drop.status === 'ideation'
      ? await prisma.task.findMany({
          where: { scope: 'drop', scopeId: dropId, stage: 'ideation' },
          select: { id: true, title: true, completed: true },
          orderBy: { createdAt: 'asc' },
        })
      : []
  return { drop, items, itemTasks, collectionTasks, taskStage, dropMoments, dropIdeationTasks, ideationMoments }
}

export async function getItemPageData(dropId: string, itemId: string) {
  const item = await prisma.item.findUnique({ where: { id: itemId } })
  if (!item || item.dropId !== dropId) return null
  const drop = await prisma.drop.findUnique({ where: { id: dropId } })
  if (!drop) return null

  const tasksByStage: Record<string, Awaited<ReturnType<typeof prisma.task.findMany>>> = {}

  for (const stage of ['ideation', 'development', 'finalization']) {
    tasksByStage[stage] = await prisma.task.findMany({
      where: { scope: 'item', scopeId: itemId, stage },
      orderBy: { createdAt: 'asc' },
    })
  }

  return { drop, item, tasksByStage }
}
