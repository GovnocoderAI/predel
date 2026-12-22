import { SubjectPackSchema, type SubjectPack, type Task } from '../content/schema'
import type { SubjectId } from './subjects'

const packLoaders = import.meta.glob('../content/packs/*.json', { eager: false })
const cache = new Map<SubjectId, SubjectPack>()

export async function loadSubjectPack(subject: SubjectId): Promise<SubjectPack> {
  const cached = cache.get(subject)
  if (cached) return cached

  const loader = packLoaders[`../content/packs/${subject}.json`]
  if (!loader) throw new Error(`Не найден пакет контента для предмета ${subject}`)

  const module = (await loader()) as { default: unknown }
  const parsed = SubjectPackSchema.parse(module.default)
  cache.set(subject, parsed)
  return parsed
}

export async function loadTask(subject: SubjectId, taskId: string): Promise<Task | null> {
  const pack = await loadSubjectPack(subject)
  return pack.tasks.find((task) => task.id === taskId) ?? null
}

export function clearContentCache() {
  cache.clear()
}
