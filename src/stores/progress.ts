import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SubjectId } from '../lib/subjects'

export type AttemptStatus = 'correct' | 'incorrect' | 'manual' | 'self'

export type HistoryRecord = {
  at: number
  status: AttemptStatus
  answer?: string
  score?: number
  maxScore?: number
}

export type TaskProgress = {
  attempts: number
  solved: boolean
  lastStatus: AttemptStatus
  lastAnswer?: string
  lastAt: number
  selfScore?: number
  maxScore?: number
  history: HistoryRecord[]
}

type ProgressState = {
  tasks: Record<string, TaskProgress>
  cart: Record<SubjectId, string[]>
  recordAttempt: (taskId: string, input: { status: 'correct' | 'incorrect'; answer?: string }) => void
  recordSelfScore: (taskId: string, score: number, maxScore: number) => void
  toggleCart: (subject: SubjectId, taskId: string) => void
  clearCart: (subject: SubjectId) => void
  resetTask: (taskId: string) => void
  resetProgress: () => void
}

const emptyCart: Record<SubjectId, string[]> = { math: [], physics: [], informatics: [] }
const HISTORY_LIMIT = 30

function pushHistory(history: HistoryRecord[], record: HistoryRecord): HistoryRecord[] {
  return [...history, record].slice(-HISTORY_LIMIT)
}

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      tasks: {},
      cart: { ...emptyCart },
      recordAttempt: (taskId, input) =>
        set((state) => {
          const now = Date.now()
          const previous = state.tasks[taskId]
          const record: HistoryRecord = { at: now, status: input.status, answer: input.answer }
          const next: TaskProgress = {
            attempts: (previous?.attempts ?? 0) + 1,
            solved: Boolean(previous?.solved) || input.status === 'correct',
            lastStatus: input.status,
            lastAnswer: input.answer,
            lastAt: now,
            selfScore: previous?.selfScore,
            maxScore: previous?.maxScore,
            history: pushHistory(previous?.history ?? [], record),
          }
          return { tasks: { ...state.tasks, [taskId]: next } }
        }),
      recordSelfScore: (taskId, score, maxScore) =>
        set((state) => {
          const now = Date.now()
          const previous = state.tasks[taskId]
          const safeMax = Math.max(1, Math.round(maxScore))
          const safeScore = Math.min(safeMax, Math.max(0, Math.round(score)))
          const record: HistoryRecord = { at: now, status: 'self', score: safeScore, maxScore: safeMax }
          const next: TaskProgress = {
            attempts: (previous?.attempts ?? 0) + 1,
            solved: Boolean(previous?.solved) || safeScore >= safeMax,
            lastStatus: 'self',
            lastAnswer: `${safeScore}/${safeMax}`,
            lastAt: now,
            selfScore: safeScore,
            maxScore: safeMax,
            history: pushHistory(previous?.history ?? [], record),
          }
          return { tasks: { ...state.tasks, [taskId]: next } }
        }),
      toggleCart: (subject, taskId) =>
        set((state) => {
          const current = state.cart[subject] ?? []
          const exists = current.includes(taskId)
          const next = exists ? current.filter((id) => id !== taskId) : [...current, taskId].slice(-80)
          return { cart: { ...state.cart, [subject]: next } }
        }),
      clearCart: (subject) => set((state) => ({ cart: { ...state.cart, [subject]: [] } })),
      resetTask: (taskId) =>
        set((state) => {
          const next = { ...state.tasks }
          delete next[taskId]
          return { tasks: next }
        }),
      resetProgress: () => set({ tasks: {}, cart: { ...emptyCart } }),
    }),
    {
      name: 'predel-progress',
      version: 1,
      partialize: (state) => ({ tasks: state.tasks, cart: state.cart }),
      merge: (persisted, current) => {
        const raw = (persisted ?? {}) as Partial<ProgressState>
        const tasks = raw.tasks && typeof raw.tasks === 'object' ? raw.tasks : {}
        const cart = { ...emptyCart }
        if (raw.cart && typeof raw.cart === 'object') {
          for (const subject of ['math', 'physics', 'informatics'] as SubjectId[]) {
            const list = raw.cart[subject]
            if (Array.isArray(list)) cart[subject] = list.filter((item): item is string => typeof item === 'string')
          }
        }
        return { ...current, tasks, cart }
      },
    },
  ),
)

export function isSolved(progress: TaskProgress | undefined): boolean {
  return Boolean(progress?.solved)
}
