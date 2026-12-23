import type { Attempt, SavedVariant } from './variants'
import type { TaskProgress } from '../stores/progress'
import type { SubjectId } from './subjects'
import { THEMES, useSettings, type ThemeId } from '../stores/settings'
import { useProgress } from '../stores/progress'
import { useVariants } from '../stores/variants'

export type ExportedAppData = {
  app: 'predel'
  version: 1
  exportedAt: string
  settings: { theme: ThemeId; lastSubject: SubjectId }
  progress: { tasks: Record<string, TaskProgress>; cart: Record<SubjectId, string[]> }
  variants: { variants: SavedVariant[]; attempts: Attempt[]; activeAttemptId: string | null }
}

function isSubject(value: unknown): value is SubjectId {
  return value === 'math' || value === 'physics' || value === 'informatics'
}

export function exportAppData(): ExportedAppData {
  const settings = useSettings.getState()
  const progress = useProgress.getState()
  const variants = useVariants.getState()
  return {
    app: 'predel',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: { theme: settings.theme, lastSubject: settings.lastSubject },
    progress: { tasks: progress.tasks, cart: progress.cart },
    variants: { variants: variants.variants, attempts: variants.attempts, activeAttemptId: variants.activeAttemptId },
  }
}

export function parseImportedData(raw: unknown): ExportedAppData | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Partial<ExportedAppData>
  if (data.app !== 'predel' || data.version !== 1) return null

  const theme: ThemeId = THEMES.includes(data.settings?.theme as ThemeId) ? (data.settings!.theme as ThemeId) : 'light'
  const lastSubject: SubjectId = isSubject(data.settings?.lastSubject) ? data.settings!.lastSubject : 'math'

  const tasks: Record<string, TaskProgress> = {}
  const rawTasks = data.progress?.tasks
  if (rawTasks && typeof rawTasks === 'object') {
    for (const [id, value] of Object.entries(rawTasks)) {
      const item = value as Partial<TaskProgress>
      if (typeof item?.attempts !== 'number' || typeof item?.lastAt !== 'number' || !Array.isArray(item?.history)) continue
      tasks[id] = {
        attempts: Math.max(0, Math.floor(item.attempts)),
        solved: Boolean(item.solved),
        lastStatus: item.lastStatus ?? 'incorrect',
        lastAnswer: typeof item.lastAnswer === 'string' ? item.lastAnswer : undefined,
        lastAt: item.lastAt,
        selfScore: typeof item.selfScore === 'number' ? item.selfScore : undefined,
        maxScore: typeof item.maxScore === 'number' ? item.maxScore : undefined,
        history: item.history.slice(-30),
      }
    }
  }

  const cart: Record<SubjectId, string[]> = { math: [], physics: [], informatics: [] }
  const rawCart = data.progress?.cart
  if (rawCart && typeof rawCart === 'object') {
    for (const subject of ['math', 'physics', 'informatics'] as SubjectId[]) {
      const list = rawCart[subject]
      if (Array.isArray(list)) cart[subject] = list.filter((item): item is string => typeof item === 'string')
    }
  }

  const variants = Array.isArray(data.variants?.variants)
    ? data.variants!.variants.filter(
        (item): item is SavedVariant =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          isSubject(item.subject) &&
          typeof item.name === 'string' &&
          Array.isArray(item.taskIds) &&
          item.taskIds.every((taskId) => typeof taskId === 'string'),
      )
    : []

  const attempts = Array.isArray(data.variants?.attempts)
    ? data.variants!.attempts.filter(
        (item): item is Attempt =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          isSubject(item.subject) &&
          typeof item.name === 'string' &&
          Array.isArray(item.taskIds) &&
          item.taskIds.every((taskId) => typeof taskId === 'string') &&
          (item.status === 'in_progress' || item.status === 'finished') &&
          typeof item.startedAt === 'number' &&
          typeof item.durationMinutes === 'number',
      )
    : []

  const activeAttemptId =
    typeof data.variants?.activeAttemptId === 'string' &&
    attempts.some((attempt) => attempt.id === data.variants!.activeAttemptId && attempt.status === 'in_progress')
      ? data.variants!.activeAttemptId
      : null

  return {
    app: 'predel',
    version: 1,
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : new Date().toISOString(),
    settings: { theme, lastSubject },
    progress: { tasks, cart },
    variants: { variants, attempts, activeAttemptId },
  }
}

export function applyImportedData(data: ExportedAppData): void {
  useSettings.setState({ theme: data.settings.theme, lastSubject: data.settings.lastSubject })
  useProgress.setState({ tasks: data.progress.tasks, cart: data.progress.cart })
  useVariants.setState({
    variants: data.variants.variants,
    attempts: data.variants.attempts,
    activeAttemptId: data.variants.activeAttemptId,
  })
}
